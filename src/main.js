// AURORA ZERO — ponto de entrada e orquestração do jogo.
import * as THREE from '../vendor/three.module.min.js';
import { WAVE_LINES, ENEMIES } from './config.js';
import { getChapter, getResumeChapterIndex, CHAPTERS } from './campaign.js';
import { emit } from './utils.js';
import { SaveStore, getLoadoutStats } from './core/save.js';
import { Engine } from './core/engine.js';
import { Input } from './core/input.js';
import { AudioEngine } from './core/audio.js';
import { WorldColliders } from './world/colliders.js';
import { createArena } from './world/arena.js';
import { PlayerController } from './player/controller.js';
import { WeaponSystem } from './player/weapons.js';
import { CombatSystem } from './systems/combat.js';
import { AbilitiesSystem } from './systems/abilities.js';
import { PickupSystem } from './systems/pickups.js';
import { Effects } from './systems/effects.js';
import { EnemySystem } from './systems/enemies.js';
import { WaveDirector } from './systems/director.js';
import { Interface } from './ui/interface.js';

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.save = new SaveStore();
    this.engine = new Engine(canvas, this.save.profile.settings);
    this.input = new Input(canvas, {
      onPauseRequest: () => {
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused') this.resume();
      },
      onLockLost: () => {
        if (this.state === 'playing' && !this.input.fallback) this.pause();
      },
      onFallback: () => {
        if (this.state === 'playing' && !this._fallbackNotified) {
          this._fallbackNotified = true;
          this.notify('Mouse livre', 'Modo alternativo ativo — mova o mouse para mirar.', 'info');
        }
      },
    });
    this.audio = new AudioEngine(this.save.profile.settings);
    this.colliders = new WorldColliders();
    const qualityForArena = this.engine.software ? 'baixa' : this.profile.settings.quality;
    this.arena = createArena(this.engine.scene, this.colliders, qualityForArena);
    this.arena.snow.setCount(this.engine.quality.snow);
    this.effects = new Effects(this.engine.scene, this.engine);
    this.effects.refreshPixelRatio();
    this.combat = new CombatSystem(this);
    this.loadout = getLoadoutStats(this.profile);
    this.player = new PlayerController({
      camera: this.engine.camera,
      engine: this.engine,
      input: this.input,
      world: { colliders: this.colliders },
      audio: this.audio,
      settings: this.profile.settings,
      hooks: {
        onFootstep: (sprint) => {
          this.effects.footstepPuff(this.player.position, sprint);
        },
      },
    });
    this.player.setLoadout(this.loadout);
    this.weapons = new WeaponSystem(this);
    this.abilities = new AbilitiesSystem(this);
    this.pickups = new PickupSystem(this);
    this.enemies = new EnemySystem(this);
    this.director = new WaveDirector(this);
    this.spawnPoint = new THREE.Vector3(0, 0, 18);

    this.state = 'menu';
    this.mode = 'arena';
    this.chapter = null;
    this.briefing = false;
    this._playbackActive = false;
    this.time = 0;
    this.menuTime = 0;
    this.stateTime = 0;
    this.wind = 0.35;
    this.run = this._emptyRun();
    this.lastResult = null;
    this.lastRun = null;
    this.resultCamera = { center: new THREE.Vector3(), angle: 0 };
    this.fps = 60;
    this._fpsAcc = 0;
    this._fpsFrames = 0;
    this._lowHealthCooldown = 0;
    this._lowHealthWarned = false;
    this._fallbackNotified = false;

    this.ui = new Interface(this);

    window.addEventListener('resize', () => this._onResize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.pause();
    });

    this._lastTimestamp = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);

    window.__AURORA__ = this;
    const boot = document.getElementById('boot');
    if (boot) {
      boot.classList.add('boot-done');
      setTimeout(() => boot.remove(), 700);
    }
  }

  get profile() {
    return this.save.profile;
  }

  _emptyRun() {
    return {
      time: 0,
      kills: 0,
      bossKills: 0,
      wave: 0,
      wavesCleared: 0,
      score: 0,
      xpEarned: 0,
      crystalsEarned: 0,
      headshots: 0,
      combo: 0,
      comboTimer: 0,
      comboBest: 0,
      lastKillTime: -10,
      killsByType: {},
      damageTaken: 0,
      mode: 'arena',
      chapterId: null,
      chapterName: null,
      waveName: '',
      victory: false,
      chapterReward: null,
    };
  }

  _resolveRunSelection(options = {}) {
    const chapterId = options.chapterId ?? options.chapter ?? null;
    const mode = options.mode || (chapterId ? 'campaign' : 'arena');
    if (mode === 'campaign') {
      const p = this.profile;
      const unlocked = Math.max(1, Math.min(CHAPTERS.length, p.campaign?.unlocked || 1));
      let chapter = chapterId ? getChapter(chapterId) : null;
      if (!chapter) chapter = getChapter(getResumeChapterIndex(p));
      if (!chapter || chapter.index > unlocked) chapter = getChapter(unlocked) || CHAPTERS[0];
      return { mode: 'campaign', chapter };
    }
    return { mode: 'arena', chapter: null };
  }

  // ---- Fluxo de estados -----------------------------------------------------
  startRun(options = {}) {
    const selection = this._resolveRunSelection(options);
    const chapter = selection.chapter;
    this.mode = selection.mode;
    this.chapter = chapter;

    this.audio.init();
    this.audio.resume();
    this.loadout = getLoadoutStats(this.profile);
    this.player.setSettings(this.profile.settings);
    this.player.setLoadout(this.loadout);
    this.arena.setEnvironment(chapter ? chapter.env : 'vale');
    this.player.reset(this.spawnPoint);
    this.abilities.loadout = this.loadout;
    this.abilities.reset();
    this.pickups.reset();
    this.enemies.reset();
    this.effects.clear();
    this.director.reset();
    this.weapons.reset();
    this.weapons.setVisible(true);
    this.run = this._emptyRun();
    this.run.mode = this.mode;
    this.run.chapterId = chapter?.id || null;
    this.run.chapterName = chapter?.title || null;
    this.lastResult = null;
    this.lastRun = null;
    this.time = 0;
    this.stateTime = 0;
    this._lowHealthCooldown = 0;
    this._lowHealthWarned = false;
    this.briefing = Boolean(chapter?.intro);
    this._playbackActive = false;

    this.state = 'playing';
    this.ui.closeDialogue();
    this.ui.showScreen(null);
    this.ui.setHudDim(false);
    this.ui.showHUD(true);
    this.ui.resetHudForRun();
    this.ui.setEnvironmentLabel(chapter ? chapter.envLabel : 'VALE SETENTRIÃO');

    if (this.briefing) {
      // O briefing acontece com a cena já montada, mas sem atualizar ondas ou aceitar entrada.
      this.input.disable();
      this.audio.setScene('playing', 0);
      this.ui.showDialogue(chapter.intro, {
        kind: 'intro',
        chapter,
        onComplete: () => this._beginRunPlayback(),
      });
    } else {
      this._beginRunPlayback();
    }
    emit('run:start', { profile: this.profile, mode: this.mode, chapter });
  }

  _beginRunPlayback() {
    if (this.state !== 'playing' || this._playbackActive) return;
    this._playbackActive = true;
    this.briefing = false;
    this.input.enable();
    this.input.requestLock();
    this.audio.setScene('playing', 0);
    this.director.start();
    const chapter = this.chapter;
    if (chapter) {
      this.ui.announce(chapter.envLabel, `${chapter.title} · ${chapter.waves[0]?.name || 'Prepare-se'}`, 'info', 2.8);
    } else {
      this.ui.announce('VALE SETENTRIÃO', WAVE_LINES.start, 'info', 2.7);
    }
  }

  pause() {
    if (this.state !== 'playing' || this.briefing || this.ui?.dialogueOpen) return;
    this.state = 'paused';
    this.stateTime = 0;
    this.input.releaseAll();
    this.weapons.ads = false;
    this.player.ads = false;
    this.player.adsBlocked = false;
    this.player.zoom = 1;
    this.audio.setScene('paused', 0);
    if (document.pointerLockElement === this.canvas) {
      try {
        document.exitPointerLock();
      } catch (error) {
        /* ignora */
      }
    }
    this.ui.setHudDim(true);
    this.ui.showScreen('pause');
    emit('game:paused', {});
  }

  resume() {
    if (this.state !== 'paused') return;
    this.ui.closeSettings();
    this.state = 'playing';
    this.stateTime = 0;
    this.ui.showScreen(null);
    this.ui.setHudDim(false);
    this.input.enable();
    this.input.requestLock();
    this.audio.resume();
    this.audio.setScene('playing', this.director.bossWave && this.enemies.getBoss() ? 2 : 1);
    emit('game:resumed', {});
  }

  _snapshotRun() {
    const run = { ...this.run, killsByType: { ...this.run.killsByType } };
    run.time = Math.max(1, Math.round(run.time));
    return run;
  }

  _enterEndState() {
    const wasPaused = this.state === 'paused';
    this.state = 'gameover';
    this.stateTime = 0;
    this.briefing = false;
    this._playbackActive = false;
    if (wasPaused) this.ui.closeSettings();
    this.input.disable();
    this.audio.setScene('gameover', 0);
    this.weapons.ads = false;
    this.weapons.setVisible(false);
    this.ui.setHudDim(false);
    this.ui.showHUD(false);
    this.ui.closeDialogue();

    // Câmera orbital de encerramento
    this.engine.camera.fov = this.profile.settings.fov || 82;
    this.engine.camera.updateProjectionMatrix();
    this.resultCamera.center.copy(this.player.position);
    this.resultCamera.angle = this.player.yaw;
  }

  endRun(reason = 'death') {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    this._enterEndState();
    const run = this._snapshotRun();
    const result = this.save.commitRun({
      xpEarned: run.xpEarned,
      crystalsEarned: run.crystalsEarned,
      kills: run.kills,
      bossKills: run.bossKills,
      wave: run.wave,
      wavesCleared: run.wavesCleared,
      score: run.score,
      time: run.time,
      headshots: run.headshots,
    });
    if (result.levelsGained > 0) this.audio.play('levelUp');
    if (result.newlyUnlocked.length > 0) this.audio.play('unlock');
    this.lastRun = run;
    this.lastResult = result;
    this.ui.showResults({ run, result, reason, mode: this.mode, chapter: this.chapter });
    emit('run:end', { reason, run, result, mode: this.mode, chapter: this.chapter });
  }

  /** Chamado pelo diretor quando a última onda de um capítulo da campanha é limpa. */
  onCampaignComplete() {
    if (this.state !== 'playing' || this.mode !== 'campaign' || !this.chapter) return;
    const chapter = this.chapter;
    const firstClear = !this.profile.campaign?.cleared?.[chapter.id];
    const reward = chapter.reward || { xp: 0, crystals: 0, score: 0 };
    this._enterEndState();

    const run = this._snapshotRun();
    run.victory = true;
    run.mode = 'campaign';
    run.chapterId = chapter.id;
    run.chapterName = chapter.title;
    if (firstClear) {
      run.score += reward.score || 0;
      run.xpEarned += reward.xp || 0;
      run.crystalsEarned += reward.crystals || 0;
      run.chapterReward = { xp: reward.xp || 0, crystals: reward.crystals || 0, score: reward.score || 0 };
    }

    const result = this.save.commitRun({
      xpEarned: run.xpEarned,
      crystalsEarned: run.crystalsEarned,
      kills: run.kills,
      bossKills: run.bossKills,
      wave: run.wave,
      wavesCleared: run.wavesCleared,
      score: run.score,
      time: run.time,
      headshots: run.headshots,
    }, { chapterId: chapter.id, victory: true });
    result.chapterReward = run.chapterReward || null;
    if (result.levelsGained > 0) this.audio.play('levelUp');
    if (result.newlyUnlocked.length > 0 || result.chapter?.firstClear) this.audio.play('unlock');
    this.lastRun = run;
    this.lastResult = result;

    const payload = { run, result, reason: 'victory', mode: 'campaign', chapter };
    const showPanel = () => this.ui.showResults(payload);
    if (chapter.outro) {
      this.ui.showDialogue(chapter.outro, {
        kind: 'outro',
        chapter,
        result,
        run,
        nextLabel: result.chapter?.campaignCompleted ? 'VER DESFECHO' : 'CONTINUAR',
        onComplete: showPanel,
      });
    } else {
      showPanel();
    }
    emit('run:end', { reason: 'victory', ...payload });
    emit('campaign:chapter-clear', { chapter, firstClear, result });
  }

  toMenu() {
    this.state = 'menu';
    this.stateTime = 0;
    this.menuTime = 0;
    this.mode = 'arena';
    this.chapter = null;
    this.briefing = false;
    this._playbackActive = false;
    this.input.disable();
    this.enemies.reset();
    this.abilities.reset();
    this.pickups.reset();
    this.effects.clear();
    this.director.reset();
    this.weapons.setVisible(false);
    this.weapons.ads = false;
    this.arena.setEnvironment('vale');
    this.engine.camera.fov = this.profile.settings.fov || 82;
    this.engine.camera.updateProjectionMatrix();
    this.audio.setScene('menu', 0);
    this.ui.setHudDim(false);
    this.ui.closeSettings();
    this.ui.closeDialogue();
    this.ui.showHUD(false);
    this.ui.setEnvironmentLabel('VALE SETENTRIÃO');
    this.ui.showScreen('menu');
    emit('game:menu', {});
  }

  // ---- Configurações --------------------------------------------------------
  applySettings(patch) {
    this.save.updateSettings(patch);
    const s = this.profile.settings;
    this.engine.applyQuality(s.quality);
    this.arena.snow.setCount(this.engine.quality.snow);
    this.effects.refreshPixelRatio();
    this.player.setSettings(s);
    this.audio.applySettings(s);
    emit('settings:changed', { settings: s });
  }

  notify(title, text, type = 'info') {
    this.ui?.notify(title, text, type);
  }

  // ---- Combate e recompensas -----------------------------------------------
  damagePlayer(amount, opts = {}) {
    if (this.state !== 'playing' || !this.player.alive) return;
    const info = this.player.applyDamage(amount);
    if (info.amount <= 0) return;
    this.run.damageTaken += info.amount;
    if (info.shieldBroke) this.audio.play('shieldBreak');
    else if (info.shieldDamage > 0) this.audio.play('shieldHit');
    if (info.hpDamage > 0) this.audio.play('hurt');
    this.player.addShake(Math.min(0.6, 0.14 + info.amount * 0.013));
    emit('player:damaged', {
      ...info,
      kind: opts.kind || 'hit',
      source: opts.source?.type || null,
      x: opts.x,
      z: opts.z,
    });
    if (info.dead) {
      this.endRun('death');
    }
  }

  onEnemyKilled(enemy, info = {}) {
    if (this.state !== 'playing') return;
    const run = this.run;
    const def = enemy.def;
    run.kills += 1;
    if (def.isBoss) run.bossKills += 1;

    if (run.time - run.lastKillTime <= 3.6) run.combo += 1;
    else run.combo = 1;
    run.lastKillTime = run.time;
    run.comboTimer = 3.6;
    run.comboBest = Math.max(run.comboBest, run.combo);

    const comboMult = 1 + Math.min(run.combo - 1, 15) * 0.065;
    const crystalMult = 1 + Math.min(run.combo - 1, 10) * 0.05 + (info.shattered ? 0.15 : 0);
    const score = Math.round(def.score * comboMult);
    const crystals = Math.round(def.crystals * crystalMult);
    const xp = Math.round(def.xp * (1 + Math.max(0, run.wave - 1) * 0.025));
    run.score += score;
    run.crystalsEarned += crystals;
    run.xpEarned += xp;
    run.killsByType[enemy.type] = (run.killsByType[enemy.type] || 0) + 1;

    // Núcleos de vida
    const px = enemy.position.x;
    const py = enemy.position.y;
    const pz = enemy.position.z;
    const ai = enemy.ai || def.ai || enemy.type;
    if (def.isBoss) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        this.pickups.drop(px + Math.cos(a) * 2.2, py + 1, pz + Math.sin(a) * 2.2, 'health', 28);
      }
    } else {
      let chance = ai === 'brute' ? 0.5 : ai === 'shaman' ? 0.2 : ai === 'ranger' ? 0.11 : 0.075;
      const hpFrac = this.player.hp / Math.max(1, this.player.maxHp);
      chance += Math.max(0, 0.55 - hpFrac) * 0.3;
      if (Math.random() < chance) this.pickups.drop(px, py + 1, pz, 'health', 22);
    }

    emit('kill', {
      type: enemy.type,
      name: def.name,
      color: def.color,
      score,
      crystals,
      xp,
      combo: run.combo,
      headshot: Boolean(info.headshot),
      frozen: Boolean(info.shattered),
      boss: Boolean(def.isBoss),
    });
  }

  onWaveStart(wave, bossWave, info = {}) {
    this.run.wave = wave;
    this.run.waveName = info?.waveDef?.name || '';
    this.audio.setScene('playing', bossWave ? 2 : 1);
    if (info?.campaign) {
      const total = info.totalWaves || 0;
      const tag = total
        ? `ONDA ${String(wave).padStart(2, '0')}/${String(total).padStart(2, '0')}`
        : `ONDA ${String(wave).padStart(2, '0')}`;
      const name = info.waveDef?.name || '';
      const envLabel = info.chapter?.envLabel || '';
      if (bossWave) {
        this.audio.play('bossRoar');
        const bossDef = ENEMIES[info.waveDef?.boss];
        const sub = bossDef ? `${bossDef.name}${envLabel ? ` · ${envLabel}` : ''}` : WAVE_LINES.boss;
        this.ui.announce(`${tag} · CHEFE`, sub, 'danger', 4.4);
      } else {
        this.audio.play('wave');
        this.ui.announce(`${tag} · ${String(name).toUpperCase()}`, envLabel ? `${envLabel} · Defenda o setor` : WAVE_LINES.start, 'info', 2.8);
      }
    } else if (bossWave) {
      this.audio.play('bossRoar');
      this.ui.announce(`ONDA ${String(wave).padStart(2, '0')} · CHEFE`, WAVE_LINES.boss, 'danger', 4.4);
    } else {
      this.audio.play('wave');
      this.ui.announce(`ONDA ${String(wave).padStart(2, '0')}`, WAVE_LINES.start, 'info', 2.8);
    }
    emit('wave:start', { wave, bossWave, mode: this.mode, chapter: this.chapter });
  }

  onWaveClear(wave, bossWave) {
    const run = this.run;
    run.wavesCleared += 1;
    const bonus = {
      xp: 24 + wave * 9,
      crystals: 16 + wave * 7,
      score: 180 + wave * 130,
    };
    run.xpEarned += bonus.xp;
    run.crystalsEarned += bonus.crystals;
    run.score += bonus.score;
    this.audio.play('reward');
    this.ui.announce('SETOR LIMPO', WAVE_LINES.clear, 'good', 3.0);
    this.notify('Bônus de onda', `+${bonus.score} pts · +${bonus.crystals} cristais · +${bonus.xp} XP`, 'good');
    emit('wave:clear', { wave, bossWave, bonus });
  }

  // ---- Loop -----------------------------------------------------------------
  _onResize() {
    this.engine.resize();
    this.effects.refreshPixelRatio();
  }

  _loop(now) {
    requestAnimationFrame(this._loop);
    let dt = (now - this._lastTimestamp) / 1000;
    this._lastTimestamp = now;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.05);
    this._fpsAcc += dt;
    this._fpsFrames += 1;
    if (this._fpsAcc >= 0.5) {
      this.fps = this._fpsFrames / this._fpsAcc;
      this._fpsAcc = 0;
      this._fpsFrames = 0;
    }
    this.stateTime += dt;

    if (this.state === 'menu') this._updateMenu(dt);
    else if (this.state === 'playing') this._updatePlaying(dt);
    else if (this.state === 'gameover') this._updateGameover(dt);

    this.audio.update();
    this.ui.updateHUD(dt);
    this.input.endFrame();
  }

  _updateMenu(dt) {
    this.menuTime += dt;
    PlayerController.menuTween(this.menuTime, _camPos, _camLook);
    this.engine.camera.position.copy(_camPos);
    this.engine.camera.lookAt(_camLook);
    if (Math.abs(this.engine.camera.fov - (this.profile.settings.fov || 82)) > 0.01) {
      this.engine.camera.fov = this.profile.settings.fov || 82;
      this.engine.camera.updateProjectionMatrix();
    }
    this.arena.update(dt, this.menuTime, this.engine.camera.position, 0.35);
    this.effects.update(dt);
    this.engine.render(dt);
  }

  _updatePlaying(dt) {
    if (this.briefing) {
      this.time += dt;
      this.player.update(dt, false);
      this.effects.update(dt);
      this.arena.update(dt, this.time, this.engine.camera.position, this.wind);
      this.engine.render(dt);
      return;
    }
    this.time += dt;
    const run = this.run;
    run.time += dt;
    if (run.combo > 0) {
      run.comboTimer -= dt;
      if (run.comboTimer <= 0) run.combo = 0;
    }

    this.player.update(dt, true);
    if (this.state !== 'playing') return;
    this.weapons.update(dt, true);
    this.abilities.update(dt, true);
    this.enemies.update(dt);
    if (this.state !== 'playing') return;
    this.pickups.update(dt);
    this.director.update(dt);
    if (this.state !== 'playing') return;
    this.effects.update(dt);

    // Aviso de vida crítica
    this._lowHealthCooldown = Math.max(0, this._lowHealthCooldown - dt);
    const hpFrac = this.player.hp / Math.max(1, this.player.maxHp);
    if (hpFrac < 0.3 && !this._lowHealthWarned && this._lowHealthCooldown <= 0) {
      this._lowHealthWarned = true;
      this._lowHealthCooldown = 14;
      this.notify('Sinais vitais críticos', WAVE_LINES.lowHealth, 'danger');
    } else if (hpFrac > 0.48) {
      this._lowHealthWarned = false;
    }

    this.wind = 0.35 + Math.min(1.2, this.player.speed * 0.08);
    this.arena.update(dt, this.time, this.engine.camera.position, this.wind);
    this.engine.render(dt);
  }

  _updateGameover(dt) {
    const t = this.stateTime;
    const c = this.resultCamera.center;
    const a = this.resultCamera.angle + t * 0.16;
    const dist = 7.8;
    const cam = this.engine.camera;
    cam.position.set(c.x + Math.sin(a) * dist, c.y + 3.7, c.z + Math.cos(a) * dist);
    cam.lookAt(c.x, c.y + 1.35, c.z);
    this.effects.update(dt * 0.55);
    this.arena.update(dt, this.time + t, cam.position, 0.25);
    this.engine.render(dt);
  }
}

const canvas = document.getElementById('game-canvas');
if (canvas) {
  try {
    new Game(canvas);
  } catch (error) {
    console.error('[Aurora Zero] Falha ao iniciar:', error);
    const boot = document.getElementById('boot');
    if (boot) {
      boot.classList.add('boot-error');
      const msg = boot.querySelector('.boot-status');
      if (msg) msg.textContent = 'Falha ao iniciar o WebGL. Verifique o suporte do navegador.';
    }
  }
}
