// Sistema de armas: munição, recarga, troca, carga da railgun, espalhamento, recuo e viewmodel.
import * as THREE from '../../vendor/three.module.min.js';
import { WEAPONS, WEAPON_ORDER, QUALITY_PRESETS } from '../config.js';
import { clamp, damp, rand } from '../utils.js';
import { createViewModels } from './viewmodels.js';

export class WeaponSystem {
  constructor(game) {
    this.game = game;
    this.engine = game.engine;
    this.camera = game.engine.camera;
    this.player = game.player;
    this.input = game.input;
    this.audio = game.audio;
    this.root = new THREE.Group();
    this.root.name = 'viewmodels';
    this.root.visible = false;
    this.camera.add(this.root);

    this.models = createViewModels();
    for (const id of WEAPON_ORDER) this.root.add(this.models[id].group);

    this.activeId = 'vulcan';
    this.states = {};
    this.ads = false;
    this.adsT = 0;
    this.switchState = null;
    this.kickZ = 0;
    this.kickRot = 0;
    this.flashTime = 0;
    this.lastCryoFx = -1;
    this.cryoSoundTimer = 0;
    this.cryoParticleBudget = 0;
    this.chargeGlow = 0;
    this.time = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.onChanged = null;
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._origin = new THREE.Vector3();
    this._muzzle = new THREE.Vector3();
    this._dir = new THREE.Vector3();

    for (const id of WEAPON_ORDER) {
      const w = WEAPONS[id];
      this.states[id] = {
        ammo: w.mag,
        cooldown: 0,
        reloading: false,
        reloadTimer: 0,
        reloadTotal: 1,
        charging: false,
        charge: 0,
        chargeReady: false,
        shots: 0,
      };
    }
  }

  hasWeapon(id) {
    const w = WEAPONS[id];
    return Boolean(w && this.game.profile.level >= w.unlockLevel);
  }

  unlockedIds() {
    return WEAPON_ORDER.filter((id) => this.hasWeapon(id));
  }

  isBusy() {
    return Boolean(this.switchState);
  }

  setVisible(visible) {
    this.root.visible = visible;
  }

  reset() {
    const preferred = this.hasWeapon(this.game.profile.selectedWeapon) ? this.game.profile.selectedWeapon : this.unlockedIds()[0] || 'vulcan';
    this.activeId = preferred;
    this.ads = false;
    this.adsT = 0;
    this.switchState = null;
    this.kickZ = 0;
    this.kickRot = 0;
    this.flashTime = 0;
    this.lastCryoFx = -1;
    this.chargeGlow = 0;
    for (const id of WEAPON_ORDER) {
      const w = WEAPONS[id];
      const st = this.states[id];
      st.ammo = w.mag;
      st.cooldown = 0;
      st.reloading = false;
      st.reloadTimer = 0;
      st.charging = false;
      st.charge = 0;
      st.chargeReady = false;
      st.shots = 0;
    }
    for (const id of WEAPON_ORDER) this.models[id].group.visible = id === this.activeId;
    this._applyModelBase(0, true);
    this.onChanged?.();
  }

  _applyModelBase(dt, snap = false) {
    const w = WEAPONS[this.activeId];
    const model = this.models[this.activeId];
    if (!model) return;
    this.adsT = snap ? (this.ads ? 1 : 0) : damp(this.adsT, this.ads ? 1 : 0, 15, dt);
    const x = model.hip.x + (model.ads.x - model.hip.x) * this.adsT;
    const y = model.hip.y + (model.ads.y - model.hip.y) * this.adsT;
    const z = model.hip.z + (model.ads.z - model.hip.z) * this.adsT;
    model.group.position.set(x, y, z);
    void w;
  }

  startReload() {
    const w = WEAPONS[this.activeId];
    const st = this.states[this.activeId];
    if (st.reloading || this.switchState || st.ammo >= w.mag) return false;
    const mult = this.game.loadout.weapon[this.activeId]?.reloadMult || 1;
    st.reloading = true;
    st.reloadTotal = w.reload * mult;
    st.reloadTimer = st.reloadTotal;
    st.charging = false;
    st.charge = 0;
    st.chargeReady = false;
    this.audio?.play('reloadStart');
    this.onChanged?.();
    return true;
  }

  _finishReload() {
    const w = WEAPONS[this.activeId];
    const st = this.states[this.activeId];
    st.reloading = false;
    st.reloadTimer = 0;
    st.ammo = w.mag;
    st.cooldown = Math.min(st.cooldown, 0.08);
    this.audio?.play('reloadEnd');
    this.onChanged?.();
  }

  switchTo(id) {
    if (!WEAPONS[id]) return;
    if (!this.hasWeapon(id)) {
      this.audio?.play('denied');
      const w = WEAPONS[id];
      this.game.notify?.('Arma bloqueada', `${w.name} — desbloqueia no nível ${w.unlockLevel}`, 'warn');
      return;
    }
    if (id === this.activeId && !this.switchState) return;
    if (this.switchState && this.switchState.to === id) return;
    const cur = this.states[this.activeId];
    cur.reloading = false;
    cur.reloadTimer = 0;
    cur.charging = false;
    cur.charge = 0;
    cur.chargeReady = false;
    this.switchState = { to: id, t: 0, dur: 0.46, swap: 0.17, swapped: false };
  }

  cycle(dir = 1) {
    const ids = this.unlockedIds();
    if (ids.length <= 1) return;
    const idx = ids.indexOf(this.switchState ? this.switchState.to : this.activeId);
    const next = ids[(idx + dir + ids.length) % ids.length];
    this.switchTo(next);
  }

  handleInput(dt) {
    const input = this.input;
    const player = this.player;

    // Troca de arma por número
    for (let i = 0; i < WEAPON_ORDER.length; i++) {
      if (input.wasPressed(`Digit${i + 1}`)) this.switchTo(WEAPON_ORDER[i]);
    }
    if (input.wheel !== 0) this.cycle(input.wheel > 0 ? 1 : -1);

    // Mira (ADS)
    const st = this.states[this.activeId];
    this.ads = Boolean(input.mouse.right) && !st.reloading && !this.switchState && !player.sliding && player.grounded;
    player.ads = this.ads && !this.switchState;
    player.adsBlocked = player.ads;
    player.zoom = player.ads ? WEAPONS[this.activeId].zoom : 1;
  }

  update(dt, allowInput = true) {
    this.time += dt;
    const input = this.input;
    const player = this.player;
    for (const id of WEAPON_ORDER) {
      const s = this.states[id];
      s.cooldown = Math.max(0, s.cooldown - dt);
    }

    if (!allowInput) {
      this.ads = false;
      player.ads = false;
      player.zoom = 1;
      this._animate(dt, 0);
      return;
    }

    this.handleInput(dt);

    // Troca de arma (abaixa, troca, levanta)
    if (this.switchState) {
      const sw = this.switchState;
      sw.t += dt;
      if (!sw.swapped && sw.t >= sw.swap) {
        sw.swapped = true;
        this.models[this.activeId].group.visible = false;
        this.activeId = sw.to;
        this.models[this.activeId].group.visible = true;
        this.audio?.play('equip');
        this.onChanged?.();
      }
      if (sw.t >= sw.dur) this.switchState = null;
    }

    const w = WEAPONS[this.activeId];
    const st = this.states[this.activeId];

    if (st.reloading) {
      st.reloadTimer -= dt;
      if (st.reloadTimer <= 0) this._finishReload();
    } else if (!this.switchState) {
      // Recarga manual
      if (input.wasPressed('KeyR')) this.startReload();

      if (w.charge) {
        this._updateChargeWeapon(dt, w, st);
      } else if (w.continuous) {
        this._updateCryo(dt, w, st);
      } else if (w.auto) {
        if (input.mouse.left && st.cooldown <= 0) {
          if (st.ammo > 0) this._fire(w, st, 0);
          else this._autoReload(w, st);
        }
      } else {
        // Semiautomática
        if (input.mousePressed.left && st.cooldown <= 0) {
          if (st.ammo > 0) this._fire(w, st, 0);
          else if (this.game.time - this.lastEmptyToast > 0.4) {
            this.lastEmptyToast = this.game.time;
            this.audio?.play('empty');
            this.startReload();
          }
        }
      }
    }

    this._animate(dt, 1);
  }

  get lastEmptyToast() {
    return this._lastEmptyToast || 0;
  }
  set lastEmptyToast(v) {
    this._lastEmptyToast = v;
  }

  _autoReload(w, st) {
    if (this.time - this.lastEmptyToast > 0.35) {
      this.lastEmptyToast = this.time;
      this.audio?.play('empty');
      this.startReload();
    }
  }

  _updateChargeWeapon(dt, w, st) {
    const input = this.input;
    if (st.charging) {
      if (input.mouse.left) {
        st.charge = Math.min(1, st.charge + dt / w.chargeTime);
        this.chargeGlow = st.charge;
        if (st.charge >= 1 && !st.chargeReady) {
          st.chargeReady = true;
          this.audio?.play('railReady');
        }
      }
      // Dispara ao soltar (ou se a munição acabar por algum motivo)
      if (!input.mouse.left || input.mouseReleased.left) {
        if (st.ammo > 0) {
          this._fire(w, st, st.charge);
        }
        st.charging = false;
        st.charge = 0;
        st.chargeReady = false;
        this.chargeGlow = 0;
      }
    } else if (input.mouse.left && st.cooldown <= 0 && !st.reloading) {
      if (st.ammo > 0) {
        st.charging = true;
        st.charge = 0;
        st.chargeReady = false;
        this.audio?.play('railCharge');
      } else {
        this._autoReload(w, st);
      }
    }
  }

  _updateCryo(dt, w, st) {
    const input = this.input;
    if (!input.mouse.left) {
      this.cryoSoundTimer = 0;
      return;
    }
    if (st.ammo <= 0) {
      this._autoReload(w, st);
      return;
    }
    if (st.cooldown > 0) return;
    st.cooldown = 1 / w.fireRate;
    st.ammo = Math.max(0, st.ammo - 1);
    // Som do jato a cada ~0,14 s
    this.cryoSoundTimer -= 1 / w.fireRate;
    if (this.cryoSoundTimer <= 0) {
      this.cryoSoundTimer = 0.14;
      this.audio?.play('cryo', { pitch: rand(0.94, 1.08) });
    }
    this._emitShot(w, st, 0, 1);
    if (st.ammo <= 0) {
      st.reloading = true;
      st.reloadTotal = w.reload * (this.game.loadout.weapon[this.activeId]?.reloadMult || 1);
      st.reloadTimer = st.reloadTotal;
      this.audio?.play('reloadStart');
      this.onChanged?.();
    }
  }

  _fire(w, st, charge) {
    st.ammo -= 1;
    st.cooldown = 1 / w.fireRate;
    st.shots += 1;
    this._emitShot(w, st, charge, 1);
    if (st.ammo <= 0) {
      st.cooldown = Math.max(st.cooldown, 0.18);
    }
  }

  _computeSpread(w, extra = 1) {
    const player = this.player;
    const base = this.ads ? w.adsSpread : w.spread;
    let mult = 1 + clamp(player.speed / 8.8, 0, 1) * 0.55;
    if (!player.grounded) mult *= 1.75;
    if (player.crouching && player.grounded) mult *= 0.72;
    if (this.ads) mult = 1 + (mult - 1) * 0.35;
    return base * mult * extra;
  }

  _emitShot(w, st, charge, muzzleScale) {
    const player = this.player;
    const camera = this.camera;
    const input = this.input;
    const adsFactor = this.adsT;
    const ammoMult = 0; // reservado
    void ammoMult;

    // Base ortonormal da câmera (sem tremor) para o disparo
    const fwd = player.getForward(this._forward);
    const right = this._right.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const up = this._up.crossVectors(right, fwd).normalize();
    const origin = this._origin.copy(camera.position).addScaledVector(right, 0.06 * adsFactor).addScaledVector(fwd, 0.1);
    // Garante que o raio parte da posição dos olhos (sem deslocamento de viewmodel)
    origin.set(camera.position.x, camera.position.y, camera.position.z);

    // Posição visual da boca do cano
    this._muzzle
      .copy(camera.position)
      .addScaledVector(fwd, 0.66 - adsFactor * 0.1)
      .addScaledVector(right, 0.23 - adsFactor * 0.21)
      .addScaledVector(up, -0.155 + adsFactor * 0.065);

    const pellets = w.pellets || 1;
    const chargeFrac = w.charge ? clamp(charge, 0, 1) : 0;
    const spread = this._computeSpread(w) * (w.charge ? 1 - chargeFrac * 0.4 : 1);
    const chargePower = chargeFrac;

    let firstEnd = null;
    let totalHits = 0;
    let totalKills = 0;
    let anyHead = false;
    let anyEnemy = false;

    for (let p = 0; p < pellets; p++) {
      const dir = this._dir.copy(fwd);
      if (spread > 0) {
        const rx = (Math.random() + Math.random() - 1) * spread;
        const ry = (Math.random() + Math.random() - 1) * spread;
        dir.addScaledVector(right, rx).addScaledVector(up, ry).normalize();
      }
      const result = this.game.combat.hitscan({
        origin,
        dir,
        weapon: w,
        charge: chargePower,
        pellet: p,
        maxRange: w.range,
        isCryo: Boolean(w.continuous),
      });
      const end = result.endPoint;
      if (!firstEnd) firstEnd = end.clone();
      totalHits += result.hits.length;
      totalKills += result.kills;
      if (result.gotHead) anyHead = true;
      if (result.hits.length > 0) anyEnemy = true;

      // Rastreadores visuais
      if (w.continuous) {
        // Jato criogênico: feixe curto e partículas
        if (this.time - this.lastCryoFx > 0.045) {
          this.lastCryoFx = this.time;
          this.game.effects.tracer(this._muzzle, end, { color: 0x8ff1ff, width: 0.07, life: 0.13, opacity: 0.42, glow: true, kind: 'cryo' });
          this.game.effects.cryoStream(this._muzzle, fwd, end, 2);
        }
      } else if (w.charge) {
        this.game.effects.tracer(this._muzzle, end, {
          color: 0x9ff7ff,
          width: 0.05 + chargeFrac * 0.1,
          life: 0.32 + chargeFrac * 0.16,
          opacity: 1,
          glow: true,
          kind: 'rail',
          width2: 0.26 + chargeFrac * 0.24,
        });
      } else if (w.pellets > 1) {
        // Espingarda: nem todos os pelotes precisam de rastro visual
        if (p % 2 === 0 || totalHits > 0) {
          this.game.effects.tracer(this._muzzle, end, { color: 0xffbf7a, width: 0.022, life: 0.085, opacity: 0.75, glow: false, kind: 'pellet' });
        }
      } else {
        this.game.effects.tracer(this._muzzle, end, { color: 0xffb46b, width: 0.028, life: 0.075, opacity: 0.92, glow: true, kind: 'pulse' });
      }
      if (p === 0) {
        this.game.effects.impactSparks(end, result.normal, result.worldHit, w.continuous ? 0x8ff1ff : result.hits.length ? 0xffc27a : 0xbfe3ff, w.continuous ? 2 : 3);
      }
    }

    // Efeitos de disparo / recuo
    const shakeScale = this.ads ? 0.72 : 1;
    if (w.charge) {
      const power = 0.4 + chargeFrac * 0.6;
      player.applyRecoil(-0.022 - chargeFrac * 0.052, rand(-1, 1) * (0.003 + chargeFrac * 0.006));
      player.addShake(0.24 * power);
      this.kickZ += 0.1 * power;
      this.kickRot += 0.07 * power;
      this.audio?.play('rail');
      this.engineFlash(w.glow, 1.3 + chargeFrac);
      this._triggerFlash(1 + chargeFrac * 0.7);
      this.game.effects.impactPulse(this._muzzle, 0x9ff7ff, 0.6 + chargeFrac * 0.5);
      st.charge = 0;
      this.chargeGlow = 0;
    } else if (w.continuous) {
      player.applyRecoil(0.0012, rand(-1, 1) * 0.0009);
      this.kickZ += 0.007;
      this.kickRot += 0.003;
      this.engineFlash(0x7fe9ff, 0.22);
      st.charge = 0;
    } else if (w.pellets > 1) {
      const perPelletKick = 0.0011;
      player.applyRecoil(-(w.recoil + perPelletKick * pellets) * shakeScale, rand(-1, 1) * 0.016);
      player.addShake(0.32 * shakeScale);
      this.kickZ += w.recoil * 2.2;
      this.kickRot += w.recoil * 1.6;
      this.audio?.play('kraken');
      this.engineFlash(w.glow, 1.7);
      this._triggerFlash(1.65);
      this.game.effects.impactPulse(this._muzzle, 0xffb066, 0.8);
      st.charge = 0;
    } else {
      player.applyRecoil(-(w.recoil + 0.0022) * shakeScale, rand(-1, 1) * 0.0048 * shakeScale);
      player.addShake(0.055 * shakeScale);
      this.kickZ += w.recoil * 1.55;
      this.kickRot += w.recoil * 1.15;
      this.audio?.play('vulcan');
      this.engineFlash(w.glow, 0.95);
      this._triggerFlash(1.0);
      st.charge = 0;
    }

    // Se o disparo acertou, o HUD já foi notificado pelo Combat; guarda estatísticas
    this.lastShotInfo = { hit: anyEnemy, kills: totalKills, headshot: anyHead, end: firstEnd, totalHits };
    void input;
    void muzzleScale;
  }

  engineFlash(color, strength) {
    this.game.engine.flashMuzzle(color, strength);
    this.flashColor = color;
    this.flashTime = 0.055;
    const model = this.models[this.activeId];
    if (model) {
      model.flash.material.color.setHex(color);
      model.flash.visible = true;
      const s = 0.24 + strength * 0.16 + Math.random() * 0.08;
      model.flash.scale.set(s, s, 1);
      model.flash.material.rotation = Math.random() * Math.PI * 2;
      model.flash.material.opacity = 1;
      model.flash.position.copy(model.muzzle);
    }
  }

  _triggerFlash(strength) {
    this.flashTime = Math.max(this.flashTime, 0.05 + strength * 0.015);
    const model = this.models[this.activeId];
    if (model) {
      const s = 0.26 + strength * 0.2 + Math.random() * 0.1;
      model.flash.scale.set(s, s, 1);
      model.flash.material.rotation = Math.random() * Math.PI * 2;
    }
  }

  _animate(dt, allowInput) {
    for (const id of WEAPON_ORDER) {
      if (id !== this.activeId) {
        // Garante que apenas a arma ativa esteja visível (exceto durante a troca)
        if (!this.switchState) this.models[id].group.visible = false;
      }
    }
    const w = WEAPONS[this.activeId];
    const st = this.states[this.activeId];
    const model = this.models[this.activeId];
    if (!model) return;
    if (!this.switchState) model.group.visible = true;

    this._applyModelBase(dt, false);
    const baseX = model.group.position.x;
    const baseY = model.group.position.y;
    const baseZ = model.group.position.z;
    const player = this.player;
    const swayScale = 1 - this.adsT * 0.82;
    const speedK = clamp(player.speed / 8.8, 0, 1);

    // Balanço suave + inércia do mouse
    const targetSwayX = clamp(-this.input.lookX * 0.00055, -0.025, 0.025);
    const targetSwayY = clamp(this.input.lookY * 0.00045, -0.02, 0.02);
    this.swayX = damp(this.swayX, targetSwayX, 14, dt);
    this.swayY = damp(this.swayY, targetSwayY, 14, dt);

    const bobK = (player.grounded ? 1 : 0.15) * swayScale;
    const bobSpeed = player.sprinting ? 1.45 : 1;
    const bobX = Math.sin(player.bobPhase) * 0.011 * bobK * speedK * bobSpeed;
    const bobY = Math.abs(Math.cos(player.bobPhase)) * -0.011 * bobK * speedK * bobSpeed;
    const idleY = Math.sin(this.time * 1.6) * 0.0035 * swayScale;
    const idleX = Math.sin(this.time * 1.1 + 1) * 0.0025 * swayScale;

    // Recuo visual
    this.kickZ = damp(this.kickZ, 0, 13, dt);
    this.kickRot = damp(this.kickRot, 0, 12, dt);

    // Recarga: arma abaixa e gira
    let reloadDrop = 0;
    let reloadProg = 0;
    if (st.reloading) {
      reloadProg = 1 - st.reloadTimer / Math.max(0.001, st.reloadTotal);
      reloadDrop = Math.sin(clamp(reloadProg, 0, 1) * Math.PI);
    }
    // Troca: abaixa
    let switchDrop = 0;
    if (this.switchState) {
      const sw = this.switchState;
      if (sw.t < sw.swap) switchDrop = sw.t / sw.swap;
      else switchDrop = 1 - (sw.t - sw.swap) / (sw.dur - sw.swap);
      switchDrop = clamp(switchDrop, 0, 1);
    }
    const drop = Math.max(reloadDrop, switchDrop);

    // Movimento lateral/vertical do viewmodel
    const strafe = (this.input.keys.has('KeyD') ? 1 : 0) - (this.input.keys.has('KeyA') ? 1 : 0);
    const slideTilt = player.sliding ? 0.12 : 0;

    model.group.position.set(
      baseX + bobX + idleX + this.swayX * swayScale + (strafe * 0.008) * swayScale,
      baseY + bobY + idleY - this.swayY * swayScale - drop * 0.2 - this.kickZ * 0.09 - (player.landingDip * 0.3),
      baseZ + this.kickZ * 0.72 + drop * 0.03,
    );
    model.group.rotation.set(
      this.kickRot + this.swayY * 2.4 * swayScale + drop * 0.62 - 0.02 * speedK * swayScale,
      this.swayX * 2.8 * swayScale - strafe * 0.02 * swayScale + drop * 0.18,
      strafe * -0.028 * swayScale + slideTilt * (1 - this.adsT) + drop * 0.45 + this.swayX * 1.5 * swayScale,
    );

    // Flash: decai e some
    if (this.flashTime > 0) {
      this.flashTime -= dt;
      const alpha = clamp(this.flashTime / 0.055, 0, 1);
      for (const id of WEAPON_ORDER) {
        const m = this.models[id];
        if (m.flash.visible) {
          m.flash.material.opacity = alpha;
          if (alpha <= 0.01) m.flash.visible = false;
        }
      }
    }

    // Brilho das bobinas da railgun durante a carga (via escala do flash do modelo não; ajusta luz)
    if (w.charge && st.charging) {
      const pulse = 0.72 + 0.28 * Math.sin(this.time * 18);
      this.flashTime = 0;
      this.engine.muzzleLight.color.setHex(0x7fe9ff);
      this.engine.muzzleLight.intensity = Math.max(this.engine.muzzleLight.intensity, (0.25 + st.charge * 0.7) * pulse);
    }
    void allowInput;
    void reloadProg;
    void QUALITY_PRESETS;
  }
}
