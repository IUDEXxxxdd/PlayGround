// ===== ECLIPSE: INIMIGOS, CHEFES E SPAWNER =====
let ENEMY_ID = 1;

class Enemy {
  constructor(key, level, pos, opts = {}) {
    const def = getMobDef(key);
    if (!def) throw new Error('Monstro desconhecido: ' + key);
    this.id = ENEMY_ID++;
    this.key = key; this.def = def; this.name = def.name;
    this.isBoss = !!def.boss;
    this.level = Math.max(1, Math.round(level || def.level || 1));
    this.minion = !!opts.minion;
    this.scale = def.scale || 1;
    this.model = makeEnemyModel(def.model, def.color);
    this.model.scale.setScalar(this.scale);
    this.radius = (this.model.userData.radius || .6) * this.scale;
    this.height = (this.model.userData.height || 1.6) * this.scale;
    this.pos = new THREE.Vector3(pos.x, terrainHeight(pos.x, pos.z), pos.z);
    this.model.position.copy(this.pos);
    this.spawnPos = this.pos.clone();
    this.yaw = Math.random() * TAU;
    this.model.rotation.y = this.yaw;
    const lv = this.level - 1;
    this.maxHp = Math.round(def.hp * (1 + lv * (this.isBoss ? .2 : .16)));
    this.hp = this.maxHp;
    this.dmg = def.dmg * (1 + lv * .145);
    this.speed = def.speed * (1 + lv * .012);
    this.range = def.range;
    this.aggroRange = def.aggro;
    this.atkCd = def.atkCd;
    this.atkTimer = .4 + Math.random();
    this.xp = Math.round(def.xp * (1 + lv * .12));
    this.gold = def.gold;
    this.loot = def.loot || [];
    this.aggroed = false; this.alive = true; this.deathT = 0; this.remove = false;
    this.slowT = 0; this.slowAmt = 0; this.stunT = 0; this.burnT = 0; this.burnDps = 0;
    this.animAttack = 0; this.hitFlash = 0;
    this.wanderT = 0; this.wanderTarget = this.pos.clone();
    this.orbit = Math.random() < .5 ? 1 : -1;
    this.leash = 95;
    this.patternCd = 3 + Math.random() * 2;
    this.chargeWind = 0; this.charging = 0; this.chargeDir = new THREE.Vector3();
    this.chargeHitCd = 0;
    this.summoned = false;
    ENGINE.scene.add(this.model);
  }

  update(dt) {
    const t = gameState.time;
    if (!this.alive) {
      this.deathT += dt;
      this.model.rotation.z = lerp(this.model.rotation.z, 1.5, 1 - Math.exp(-dt * 4));
      this.model.position.y = this.pos.y - Math.min(.9, this.deathT * .35);
      if (this.deathT > 1.9) {
        this.remove = true;
        ENGINE.scene.remove(this.model);
        disposeModel(this.model);
        UI.removePlate(this);
      }
      return;
    }
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.animAttack = Math.max(0, this.animAttack - dt);
    this.atkTimer = Math.max(0, this.atkTimer - dt);
    this.chargeHitCd = Math.max(0, this.chargeHitCd - dt);
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slowAmt = 0; }
    if (this.stunT > 0) { this.stunT -= dt; animateModel(this.model, t, 0, 0); return; }
    if (this.burnT > 0) {
      this.burnT -= dt;
      this.burnTick = (this.burnTick || 0) + dt;
      if (this.burnTick > .8) { this.burnTick = 0; damageEnemy(this, this.burnDps, { element: 'fire', crit: false, dot: true }); if (!this.alive) return; }
    }
    const pl = gameState.player;
    const d = pl && !pl.dead ? dist2D(this.pos.x, this.pos.z, pl.pos.x, pl.pos.z) : 999;
    // agressividade
    if (!this.aggroed && d < this.aggroRange && pl && !pl.dead) {
      this.aggroed = true;
      if (this.isBoss) { UI.toast(`<b>${this.name}</b> despertou!`, 'bad'); SFX.play('roar'); ENGINE.shake(.2); }
    }
    if (this.aggroed && d > this.leash && !this.isBoss) { this.aggroed = false; }
    let moveTarget = null;
    if (this.aggroed && pl && !pl.dead) {
      if (this.isBoss) this.updateBoss(dt, d, pl);
      if (this.def.floats) this.pos.y = terrainHeight(this.pos.x, this.pos.z) + 1.2 + Math.sin(t * 2 + this.id) * .25;
      if (this.def.keepDist) {
        if (d > this.def.keepDist + 2) moveTarget = pl.pos;
        else if (d < this.def.keepDist - 2.5) {
          const away = new THREE.Vector3(this.pos.x - pl.pos.x, 0, this.pos.z - pl.pos.z).normalize();
          moveTarget = this.pos.clone().addScaledVector(away, 4);
        } else if (this.atkTimer <= 0) {
          this.shootAtPlayer(this.def.projectile || 'orb', this.def.element || 'physical');
          this.atkTimer = this.atkCd;
          this.animAttack = .4;
        }
      } else {
        if (d > this.range * .9 + this.radius) moveTarget = pl.pos;
        else if (this.atkTimer <= 0) this.meleeAttack(pl);
      }
      if (this.def.fleeAt && this.hp < this.maxHp * this.def.fleeAt) {
        const away = new THREE.Vector3(this.pos.x - pl.pos.x, 0, this.pos.z - pl.pos.z).normalize();
        moveTarget = this.pos.clone().addScaledVector(away, 8);
      }
      if (moveTarget && this.def.keepDist && this.atkTimer > 0) {
        // pequena órbita para não ficar parado
        const perp = new THREE.Vector3(-(pl.pos.z - this.pos.z), 0, pl.pos.x - this.pos.x).normalize().multiplyScalar(this.orbit * 1.6);
        moveTarget = moveTarget.clone().add(perp);
      }
      if (moveTarget) {
        const dx = moveTarget.x - this.pos.x, dz = moveTarget.z - this.pos.z;
        this.yaw = angleLerp(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 7));
      } else if (d > .1) {
        this.yaw = angleLerp(this.yaw, Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z), 1 - Math.exp(-dt * 6));
      }
    } else {
      // vadiagem
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        this.wanderT = 2.5 + Math.random() * 4;
        const a = Math.random() * TAU, r = Math.random() * 9;
        this.wanderTarget.set(this.spawnPos.x + Math.cos(a) * r, 0, this.spawnPos.z + Math.sin(a) * r);
      }
      if (dist2D(this.pos.x, this.pos.z, this.wanderTarget.x, this.wanderTarget.z) > .8) moveTarget = this.wanderTarget;
      if (moveTarget) {
        const dx = moveTarget.x - this.pos.x, dz = moveTarget.z - this.pos.z;
        this.yaw = angleLerp(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 4));
      }
    }
    // carregada do chefe
    if (this.charging > 0) {
      this.charging -= dt;
      this.pos.addScaledVector(this.chargeDir, this.speed * 4.2 * dt);
      if (pl && this.chargeHitCd <= 0 && dist2D(this.pos.x, this.pos.z, pl.pos.x, pl.pos.z) < this.radius + 1.3) {
        dealDamageToPlayer(this.dmg * 1.3, { source: 'charge' });
        this.chargeHitCd = 1;
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#ffb36b', 12, 6, .16, .5);
      }
      FX.burst(new THREE.Vector3(this.pos.x, this.pos.y + .4, this.pos.z), this.def.color || '#ffb36b', 2, 2, .14, .4, -3);
    } else if (this.chargeWind > 0) {
      this.chargeWind -= dt;
      if (this.chargeWind <= 0) { this.charging = .5; SFX.play('roar'); }
    }
    if (moveTarget && this.charging <= 0 && this.chargeWind <= 0) {
      const dx = moveTarget.x - this.pos.x, dz = moveTarget.z - this.pos.z;
      const len = Math.hypot(dx, dz);
      if (len > .2) {
        let sp = this.speed * (this.slowT > 0 ? (1 - this.slowAmt) : 1);
        if (this.isBoss && this.def.keepDist && d < 8) sp *= .7;
        this.pos.x += dx / len * sp * dt;
        this.pos.z += dz / len * sp * dt;
      }
    }
    WORLD.collide(this.pos, this.radius * .65);
    if (!this.def.floats) this.pos.y = terrainHeight(this.pos.x, this.pos.z);
    this.model.position.copy(this.pos);
    this.model.rotation.y = this.yaw;
    const atkProg = this.animAttack > 0 ? 1 - this.animAttack / .4 : 0;
    animateModel(this.model, t, moveTarget ? (this.slowT > 0 ? this.speed * (1 - this.slowAmt) : this.speed) : 0, clamp(atkProg, 0, 1));
    if (this.isBoss && this.aggroed) UI.setBoss(this);
  }

  updateBoss(dt, d, pl) {
    this.patternCd -= dt;
    if (this.patternCd <= 0 && d < 26 && this.charging <= 0 && this.chargeWind <= 0) {
      this.patternCd = 4.2 + Math.random() * 2.6;
      this.doPattern(pl);
    }
    if (this.def.keepDist && d > this.def.keepDist + 2 && d > 14 && this.atkTimer <= 0) {
      // chefes à distância também avançam
    }
  }

  doPattern(pl) {
    const patterns = this.def.patterns || ['slam'];
    const p = pick(patterns);
    const color = this.def.element === 'fire' ? '#ff8a4f' : this.def.element === 'ice' ? '#8fe9ff' : '#c3b6ff';
    if (p === 'charge') {
      this.chargeWind = .55;
      this.chargeDir.set(pl.pos.x - this.pos.x, 0, pl.pos.z - this.pos.z).normalize();
      FX.runeCircle(this.pos, color, 3.4, .7);
      UI.toast(`${this.name} prepara uma investida!`, 'bad');
      SFX.play('roar');
    } else if (p === 'howl') {
      FX.ring(this.pos, color, 8, .9);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), color, 20, 7, .18, .8);
      if (pl) applyPlayerSlow(.5, 2.5);
      SFX.play('roar');
      const type = this.def.summonType || 'wolf';
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * TAU;
        Enemies.spawn(type, Math.max(1, this.level - 2), { x: this.pos.x + Math.cos(a) * 4, z: this.pos.z + Math.sin(a) * 4 }, { minion: true });
      }
    } else if (p === 'fan') {
      const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
      for (let i = -2; i <= 2; i++) this.shootAngle(base + i * .16, color, this.def.element || 'physical', this.dmg * .7);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, this.height * .6, 0)), color, 12, 5, .15, .5);
      SFX.play('fire');
    } else if (p === 'teleport') {
      const old = this.pos.clone();
      const a = Math.random() * TAU;
      this.pos.set(pl.pos.x + Math.cos(a) * 6, terrainHeight(pl.pos.x + Math.cos(a) * 6, pl.pos.z + Math.sin(a) * 6), pl.pos.z + Math.sin(a) * 6);
      FX.burst(old.clone().add(new THREE.Vector3(0, 1, 0)), color, 16, 5, .16, .6);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), color, 16, 5, .16, .6);
      SFX.play('portal');
    } else if (p === 'summon') {
      const type = this.def.summonType || 'skeleton';
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * TAU;
        Enemies.spawn(type, Math.max(1, this.level - 3), { x: this.pos.x + Math.cos(a) * 5, z: this.pos.z + Math.sin(a) * 5 }, { minion: true });
        FX.pillar({ x: this.pos.x + Math.cos(a) * 5, y: terrainHeight(this.pos.x + Math.cos(a) * 5, this.pos.z + Math.sin(a) * 5), z: this.pos.z + Math.sin(a) * 5 }, color, 6, .8, .6);
      }
      SFX.play('summon');
    } else if (p === 'slam') {
      const tp = new THREE.Vector3(pl.pos.x, pl.pos.y, pl.pos.z);
      FX.runeCircle(tp, '#ff6b4a', 4.5, .8);
      UI.toast('Saia da área marcada!', 'bad');
      Timers.after(.75, () => {
        if (!this.alive) return;
        FX.explosion(tp, color, 4.2, 1.2);
        if (gameState.player && !gameState.player.dead && dist2D(gameState.player.pos.x, gameState.player.pos.z, tp.x, tp.z) < 4.4) dealDamageToPlayer(this.dmg * 1.35, { source: 'slam' });
        SFX.play('hit');
      });
      SFX.play('roar');
    } else if (p === 'breath') {
      const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
      for (let i = 0; i < 9; i++) Timers.after(i * .07, () => {
        if (!this.alive) return;
        this.shootAngle(base + (Math.random() - .5) * .5, color, this.def.element || 'fire', this.dmg * .6, 18 + Math.random() * 4);
      });
      SFX.play('fire');
      UI.toast(`${this.name} cospe chamas!`, 'bad');
    }
  }

  meleeAttack(pl) {
    this.atkTimer = this.atkCd;
    this.animAttack = .4;
    this.yaw = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
    const color = this.def.element === 'fire' ? '#ff8a4f' : this.def.undead ? '#d8d2c2' : '#ff9b8a';
    FX.slash(this.pos, this.yaw, color, 1.5 + this.scale * .3, .28);
    Timers.after(.26, () => {
      if (!this.alive || !gameState.player || gameState.player.dead) return;
      const dd = dist2D(this.pos.x, this.pos.z, gameState.player.pos.x, gameState.player.pos.z);
      if (dd < this.range + 1.4 + this.radius) {
        dealDamageToPlayer(this.dmg, { source: this.key });
        if (this.def.poison) applyPlayerPoison(4 + this.level, 6);
        if (this.def.heavy) ENGINE.shake(.18);
      }
    });
    SFX.play('swing');
  }

  shootAtPlayer(kind, element, dmgMult = 1) {
    if (!gameState.player) return;
    const pl = gameState.player;
    const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
    this.shootAngle(base, this.projectileColor(kind, element), element, this.dmg * dmgMult);
    SFX.play(element === 'ice' ? 'ice' : element === 'fire' ? 'fire' : 'shadow');
  }
  projectileColor(kind, element) {
    if (element === 'ice') return '#a9e8ff';
    if (element === 'fire') return '#ff8a4f';
    if (element === 'holy') return '#ffe98c';
    if (kind === 'wraith') return '#c3b6ff';
    return this.def.color || '#ff9b8a';
  }
  shootAngle(base, color, element, dmg, speed = 16) {
    const dir = new THREE.Vector3(Math.sin(base), .06, Math.cos(base));
    Projectiles.spawn({
      from: this.pos.clone().add(new THREE.Vector3(0, this.height * .62, 0)),
      dir, speed, color, dmg, owner: 'enemy', element, radius: .5, life: 2.8,
      kind: 'orb', size: this.isBoss ? .42 : .28
    });
  }

  takeDamage(amount, opts = {}) {
    this.hp -= amount;
    this.aggroed = true;
    this.hitFlash = .15;
    const pos = this.pos.clone().add(new THREE.Vector3(0, this.height * .82, 0));
    damageText(pos, String(amount), opts.crit ? 'crit' : '');
    SFX.play(opts.crit ? 'crit' : 'hit');
    if (opts.knock && !this.isBoss) {
      const f = opts.from ? new THREE.Vector3(this.pos.x - opts.from.x, 0, this.pos.z - opts.from.z).normalize() : new THREE.Vector3(0, 0, 1);
      this.pos.addScaledVector(f, Math.min(2.2, opts.knock * .35));
      WORLD.collide(this.pos, this.radius * .6);
    }
    if (opts.stun && !this.isBoss) this.stunT = Math.max(this.stunT, opts.stun);
    if (this.isBoss) UI.setBoss(this);
    if (this.hp <= 0) this.die();
  }

  die() {
    if (!this.alive) return;
    this.alive = false; this.hp = 0; this.aggroed = false; this.deathT = 0;
    UI.removePlate(this);
    const pl = gameState.player;
    const gold = Math.floor(this.gold[0] + Math.random() * (this.gold[1] - this.gold[0] + 1));
    if (pl) {
      pl.addXP(this.xp);
      pl.addGold(gold);
      pl.stats.kills++;
      damageText(this.pos.clone().add(new THREE.Vector3(0, this.height * .9, 0)), `+${this.xp} XP`, 'combo');
    }
    for (const [id, chance, min, max] of this.loot) {
      if (Math.random() < chance) {
        const qty = min + Math.floor(Math.random() * (max - min + 1));
        Pickups.spawn(id, this.pos, qty);
      }
    }
    FX.burst(this.pos.clone().add(new THREE.Vector3(0, this.height * .5, 0)), this.def.color || '#ffd27a', this.isBoss ? 40 : 16, this.isBoss ? 10 : 6, .16, this.isBoss ? 1.2 : .7);
    if (this.isBoss) {
      FX.ring(this.pos, '#ffd27a', 12, 1.4);
      ENGINE.shake(.5);
      SFX.play('boss');
      UI.toast(`<b>${this.name} derrotado!</b> +${gold} ouro, +${this.xp} XP.`, 'good');
      if (pl) pl.bossesDefeated[this.key] = true;
      SYS.onBoss(this.key);
      Enemies.boss = null;
    } else {
      SFX.play('hit');
    }
    SYS.onKill(this.key);
  }
}

function damageEnemy(e, amount, opts = {}) {
  if (!e || !e.alive) return 0;
  let dmg = amount;
  const pl = gameState.player;
  if (opts.element === 'holy' && e.def.undead) dmg *= 2;
  if (opts.crit === undefined) opts.crit = Math.random() < (pl ? pl.crit : .05);
  dmg = Math.max(1, Math.round(dmg));
  if (opts.element === 'holy' && e.def.undead) {
    // feedback visual do dano dobrado
    FX.burst(e.pos.clone().add(new THREE.Vector3(0, e.height * .8, 0)), '#ffe98c', 6, 4, .13, .5);
  }
  e.takeDamage(dmg, opts);
  if (pl && e.alive) pl.gainAwakening(Math.min(3.2, dmg * .022));
  return dmg;
}

function applySlow(e, pct, dur) { if (!e.alive) return; e.slowAmt = Math.max(e.slowAmt, pct); e.slowT = Math.max(e.slowT, dur); }
function applyStun(e, dur) { if (!e.isBoss) e.stunT = Math.max(e.stunT, dur); }
function applyBurn(e, dps, dur) { e.burnDps = Math.max(e.burnDps, dps); e.burnT = Math.max(e.burnT, dur); }
function applyPlayerSlow(pct, dur) { if (gameState.player) gameState.player.slowT = Math.max(gameState.player.slowT, dur); }
function applyPlayerPoison(dps, dur) { if (gameState.player) gameState.player.poison = { dps, t: dur, tick: 0 }; }

const Enemies = {
  list: [], boss: null, spawnTimer: 1.5, bossCheck: 0, poiCheck: 0,
  spawn(key, level, pos, opts = {}) {
    try {
      const e = new Enemy(key, level, pos, opts);
      this.list.push(e);
      if (e.isBoss) this.boss = e;
      return e;
    } catch (err) { console.warn(err); return null; }
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.update(dt);
      if (e.remove || (e.alive && !e.isBoss && dist2D(e.pos.x, e.pos.z, gameState.player?.pos.x || 0, gameState.player?.pos.z || 0) > 155)) {
        if (!e.remove) { ENGINE.scene.remove(e.model); disposeModel(e.model); UI.removePlate(e); }
        if (this.boss === e) this.boss = null;
        this.list.splice(i, 1);
      }
    }
    if (!gameState.player || gameState.player.dead) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 2.4;
      this.trySpawn();
    }
    this.bossCheck -= dt;
    if (this.bossCheck <= 0) {
      this.bossCheck = 1.2;
      this.checkBoss();
      this.checkPOIs();
    }
  },
  trySpawn() {
    const pl = gameState.player;
    const region = regionAt(pl.pos.x, pl.pos.z);
    const aliveNear = this.list.filter(e => e.alive && !e.isBoss && dist2D(e.pos.x, e.pos.z, pl.pos.x, pl.pos.z) < 80).length;
    if (aliveNear >= 11) return;
    let pos = null;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * TAU, r = 34 + Math.random() * 34;
      const x = pl.pos.x + Math.cos(a) * r, z = pl.pos.z + Math.sin(a) * r;
      if (Math.hypot(x, z) > 445) continue;
      if (WORLD.nearPlace(x, z, 8)) continue;
      pos = { x, z }; break;
    }
    if (!pos) return;
    const key = pick(region.monsters);
    const lv = region.level[0] + Math.floor(Math.random() * (region.level[1] - region.level[0] + 1));
    this.spawn(key, lv, pos);
  },
  checkBoss() {
    const pl = gameState.player;
    if (!pl) return;
    for (const poi of Object.values(POIS)) {
      if (pl.bossesDefeated[poi.boss]) continue;
      if (poi.secret && !poiUnlocked(poi)) continue;
      const d = dist2D(pl.pos.x, pl.pos.z, poi.pos[0], poi.pos[1]);
      if (d < 32) {
        if (!this.boss || !this.boss.alive) {
          const existing = this.list.find(e => e.isBoss && e.key === poi.boss && e.alive);
          if (!existing) {
            const b = this.spawn(poi.boss, poi.level, { x: poi.pos[0], z: poi.pos[1] + 3 });
            if (b) { UI.toast(`<b>${b.name}</b> aguarda no ${poi.name}.`, 'bad'); SFX.play('boss'); }
          }
        }
      }
    }
    if (this.boss && !this.boss.alive) this.boss = null;
    if (this.boss && this.boss.alive && dist2D(this.boss.pos.x, this.boss.pos.z, pl.pos.x, pl.pos.z) > 130) {
      const b = this.boss;
      ENGINE.scene.remove(b.model); disposeModel(b.model); UI.removePlate(b);
      this.list.splice(this.list.indexOf(b), 1);
      this.boss = null;
    }
  },
  checkPOIs() {
    const pl = gameState.player;
    if (!pl) return;
    for (const poi of Object.values(POIS)) {
      if (poi.secret && !poiUnlocked(poi)) continue;
      if (dist2D(pl.pos.x, pl.pos.z, poi.pos[0], poi.pos[1]) >= 40) continue;
      if (typeof LIVING !== 'undefined') LIVING.onVisit(poi.id);
      if (pl.discovered[poi.id]) continue;
      pl.discovered[poi.id] = true;
      UI.toast(`Descoberto: <b>${poi.name}</b> — ${poi.desc}`, 'quest');
      SFX.play('quest');
    }
  },
  populateStart() {
    const spots = [
      ['slime', 1, 30, 148], ['slime', 1, 44, 145], ['slime', 2, 20, 154],
      ['wolf', 2, 52, 162], ['wolf', 2, 16, 166], ['goblin', 3, 58, 140],
    ];
    for (const [key, lv, x, z] of spots) this.spawn(key, lv, { x, z });
  },
  findNearest(pos, range = 30) {
    let best = null, bd = range;
    for (const e of this.list) {
      if (!e.alive) continue;
      const d = dist2D(pos.x, pos.z, e.pos.x, e.pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  },
  clearAggro() {
    for (const e of this.list) if (e.alive) { e.aggroed = false; e.atkTimer = Math.max(e.atkTimer, 1); }
  },
  reset() {
    for (const e of this.list) { ENGINE.scene.remove(e.model); disposeModel(e.model); UI.removePlate(e); }
    this.list.length = 0; this.boss = null; this.spawnTimer = 1.5;
  }
};
