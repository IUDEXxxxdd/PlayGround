// Diretor de ondas: composição progressiva, spawns, chefes e intervalos.
import { ENEMIES, ENEMY_CAP, ARENA_RADIUS, WAVE_LINES } from '../config.js';
import { terrainHeight } from '../world/terrain.js';
import { rand } from '../utils.js';

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class WaveDirector {
  constructor(game) {
    this.game = game;
    this.reset();
  }

  reset() {
    this.wave = 0;
    this.state = 'idle';
    this.timer = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.time = 0;
    this.waveStartTime = 0;
    this.bossWave = false;
    this.lastEnemyWarned = false;
    this.hpMult = 1;
    this.dmgMult = 1;
    this.maxAlive = 8;
    this.campaign = null;
    this.totalWaves = 0;
    this.waveDef = null;
    this.waveName = '';
  }

  start() {
    this.reset();
    const chapter = this.game.mode === 'campaign' ? this.game.chapter : null;
    this.campaign = chapter && Array.isArray(chapter.waves) ? chapter : null;
    this.totalWaves = this.campaign ? this.campaign.waves.length : 0;
    this.state = 'intermission';
    this.timer = 2.4;
    this.game.run.wave = 0;
  }

  remainingCount() {
    return this.queue.length + this.game.enemies.aliveCount();
  }

  bossWaveNumber(n) {
    return n > 0 && n % 5 === 0;
  }

  _buildWave(n) {
    const queue = [];
    const boss = this.bossWaveNumber(n);
    if (boss) {
      const tier = Math.max(1, Math.floor(n / 5));
      queue.push('boss');
      const stalkers = Math.min(8, 3 + tier);
      const rangers = Math.min(4, 1 + Math.floor(tier / 2));
      const shamans = tier >= 2 ? Math.min(2, tier - 1) : 0;
      const brutes = tier >= 2 ? Math.min(2, Math.floor(tier / 2)) : 0;
      for (let i = 0; i < stalkers; i++) queue.push('stalker');
      for (let i = 0; i < rangers; i++) queue.push('ranger');
      for (let i = 0; i < shamans; i++) queue.push('shaman');
      for (let i = 0; i < brutes; i++) queue.push('brute');
      return queue;
    }

    const stalkers = Math.min(11, 4 + Math.floor(n * 0.95));
    const rangers = n >= 2 ? Math.min(6, Math.floor((n - 1) * 0.72)) : 0;
    const shamans = n >= 3 ? Math.min(4, 1 + Math.floor((n - 3) / 2)) : 0;
    const brutes = n >= 4 ? Math.min(4, 1 + Math.floor((n - 4) / 3)) : 0;

    queue.push(...Array(stalkers).fill('stalker'));
    queue.push(...Array(rangers).fill('ranger'));
    queue.push(...Array(shamans).fill('shaman'));
    queue.push(...Array(brutes).fill('brute'));
    // Mantém os primeiros da fila como inimigos básicos e mistura o restante
    if (queue.length > 3) {
      const head = queue.splice(0, 3);
      shuffle(queue);
      return [...head, ...queue];
    }
    return shuffle(queue);
  }

  _buildCampaignWave(n) {
    const def = this.campaign?.waves?.[n - 1];
    if (!def) return [];
    const queue = [];
    if (def.boss && ENEMIES[def.boss]) queue.push(def.boss);
    const adds = [];
    for (const [type, count] of Object.entries(def.composition || {})) {
      if (!ENEMIES[type] || type === def.boss) continue;
      for (let i = 0; i < Math.max(0, Math.round(count)); i++) adds.push(type);
    }
    if (!def.boss && adds.length > 3) {
      const head = adds.splice(0, 3);
      shuffle(adds);
      return [...head, ...adds];
    }
    return [...queue, ...shuffle(adds)];
  }

  _findSpawnPos(radius, isBoss) {
    const game = this.game;
    const player = game.player.position;
    let fallback = null;
    for (let attempt = 0; attempt < 46; attempt++) {
      const angle = rand(0, Math.PI * 2);
      const minDist = isBoss ? 24 : 19 + Math.min(8, this.wave * 0.35);
      const maxDist = isBoss ? 40 : 47;
      let dist = rand(minDist, maxDist);
      let x = Math.cos(angle) * dist;
      let z = Math.sin(angle) * dist;
      const rr = Math.hypot(x, z);
      const maxR = ARENA_RADIUS - 5.5 - radius;
      if (rr > maxR) {
        const s = maxR / rr;
        x *= s;
        z *= s;
      }
      if (Math.hypot(x - player.x, z - player.z) < (isBoss ? 19 : 14)) continue;
      if (Math.hypot(x, z) < 9.5) continue;
      const y = terrainHeight(x, z);
      if (game.colliders.overlapAt(x, z, radius + 0.8, y, 0.9, 'enemy')) continue;
      const pos = { x, z };
      if (!fallback) fallback = pos;
      if (Math.hypot(x - player.x, z - player.z) > (isBoss ? 22 : 17)) return pos;
    }
    if (fallback) return fallback;
    // Último recurso: anel externo
    const a = rand(0, Math.PI * 2);
    return { x: Math.cos(a) * (ARENA_RADIUS - 12), z: Math.sin(a) * (ARENA_RADIUS - 12) };
  }

  _startWave() {
    this.wave += 1;
    if (this.campaign) {
      const def = this.campaign.waves[this.wave - 1];
      this.waveDef = def || null;
      this.waveName = def?.name || '';
      this.bossWave = Boolean(def?.boss);
      this.queue = this._buildCampaignWave(this.wave);
      this.state = 'combat';
      this.waveStartTime = this.time;
      this.lastEnemyWarned = false;
      this.spawnTimer = this.bossWave ? 0 : rand(0.35, 0.7);
      this.hpMult = (this.campaign.hpMult ?? 1) * (def?.hpMult ?? 1) * (1 + (this.wave - 1) * 0.04);
      this.dmgMult = (this.campaign.dmgMult ?? 1) * (1 + (this.wave - 1) * 0.025);
      this.maxAlive = Math.min(ENEMY_CAP - 1, def?.maxAlive ?? 8);
      this.game.run.wave = this.wave;
      this.game.run.waveName = this.waveName;
      this.game.onWaveStart(this.wave, this.bossWave, {
        campaign: true,
        waveDef: def,
        totalWaves: this.totalWaves,
        chapter: this.campaign,
      });
      return;
    }

    this.waveDef = null;
    this.waveName = '';
    this.bossWave = this.bossWaveNumber(this.wave);
    this.queue = this._buildWave(this.wave);
    this.state = 'combat';
    this.waveStartTime = this.time;
    this.lastEnemyWarned = false;
    this.spawnTimer = this.bossWave ? 0 : rand(0.35, 0.7);
    this.hpMult = 1 + (this.wave - 1) * 0.07;
    this.dmgMult = Math.min(2.3, 1 + (this.wave - 1) * 0.034);
    this.maxAlive = this.bossWave ? Math.min(ENEMY_CAP - 1, 8 + Math.floor(this.wave * 0.5)) : Math.min(ENEMY_CAP - 2, 7 + Math.floor(this.wave * 0.85));
    this.game.run.wave = this.wave;
    this.game.onWaveStart(this.wave, this.bossWave);
  }

  _clearWave() {
    if (this.campaign && this.wave >= this.totalWaves) {
      this.state = 'complete';
      this.game.onWaveClear(this.wave, this.bossWave);
      this.game.onCampaignComplete?.();
      return;
    }
    this.state = 'intermission';
    this.timer = this.bossWave ? 8.5 : 5.5;
    this.game.onWaveClear(this.wave, this.bossWave);
  }

  update(dt) {
    const game = this.game;
    if (game.state !== 'playing' || this.state === 'idle') return;
    this.time += dt;
    if (this.state !== 'intermission' && this.state !== 'combat') return;

    if (this.state === 'intermission') {
      this.timer -= dt;
      if (this.timer <= 0) this._startWave();
      return;
    }

    const enemies = game.enemies;
    if (this.queue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && enemies.aliveCount() < this.maxAlive) {
        const type = this.queue[0];
        const cfg = ENEMIES[type];
        const isBoss = Boolean(cfg?.isBoss);
        const pos = this._findSpawnPos(cfg?.radius || 0.6, isBoss);
        const spawned = enemies.spawn(type, pos.x, pos.z, {
          wave: this.wave,
          hpMult: this.hpMult,
          damageMult: this.dmgMult,
        });
        if (spawned) {
          this.queue.shift();
          this.spawnTimer = isBoss ? 1.1 : rand(0.4, 0.82);
        } else {
          this.spawnTimer = 0.25;
        }
      }
    }

    const remaining = this.remainingCount();
    if (!this.lastEnemyWarned && remaining === 1 && this.wave >= 2) {
      this.lastEnemyWarned = true;
      game.notify?.('Último contato', WAVE_LINES.lastEnemy, 'info');
    }

    if (this.queue.length === 0 && enemies.aliveCount() === 0 && this.time - this.waveStartTime > 0.6) {
      this._clearWave();
    }
  }

}
