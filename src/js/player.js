// ===== ECLIPSE: JOGADOR, COMBATE, HABILIDADES E PROGRESSÃO =====
class Player {
  constructor(classId, name) {
    this.classId = classId;
    this.cls = CLASSES[classId];
    this.name = name || 'Andarilho';
    this.level = 1;
    this.xp = 0;
    this.gold = 45;
    this.awakening = 0;
    this.ultReadyNotified = false;
    this.equip = { weapon: this.cls.startWeapon, armor: null, ring: null };
    this.inventory = [
      { id: 'pocao_vida', qty: 3 },
      { id: 'pocao_mana', qty: 2 },
    ];
    this.cooldowns = [0, 0, 0, 0];
    this.talentPoints = 1; this.skillPoints = 1;
    this.talentRanks = {};
    for (const id of Object.keys(TALENTS)) this.talentRanks[id] = 0;
    this.skillRanks = [0, 0, 0, 0];
    this.attackCd = 0; this.attackAnimT = 0; this.attackDur = .3;
    this.combo = 0; this.comboTimer = 0;
    this.dodgeCd = 0; this.dodgeT = 0; this.dodgeDir = new THREE.Vector3();
    this.invuln = 0; this.counterTimer = 0; this.castAnim = 0; this.channel = null;
    this.hitFlash = 0; this.combatTimer = 9; this.slowT = 0; this.poison = null;
    this.critBuff = 0;
    this.moving = false; this.running = false; this.speedNow = 0;
    this.mounted = false; this.activeMount = null; this.mountModel = null;
    this.mountAltitude = 0; this.flying = false; this.flyPitch = 0; this.breathCd = 0;
    this.dead = false;
    this.quests = []; this.guild = null;
    this.rep = { astral: 0, ferro: 0, veu: 0 };
    this.mounts = []; this.discovered = {}; this.bossesDefeated = {};
    this.stats = { kills: 0, deaths: 0, attacks: 0, skills: 0, quests: 0 };
    this.lastShrine = null;
    this.pos = new THREE.Vector3(34, terrainHeight(34, 122), 122);
    this.yaw = 0;
    this.model = makePlayerModel(classId);
    this.model.position.copy(this.pos);
    this.model.rotation.y = this.yaw;
    ENGINE.scene.add(this.model);
    this._setupAnimeFX();
    this.recalc();
    this.hp = this.maxHp; this.mp = this.maxMp;
  }

  // Círculo mágico giratório (magia/aura) e orbes arcanos — visual anime/isekai
  _setupAnimeFX() {
    const colors = { arcanista: '#7fe8ff', cleriga: '#ffe28a', arqueira: '#9ff07e', espadachim: '#ffd27a' };
    const color = colors[this.classId] || '#ffd27a';
    const baseOp = this.classId === 'arcanista' ? .44 : this.classId === 'cleriga' ? .34 : 0;
    const mat = new THREE.MeshBasicMaterial({
      map: makeMagicCircleTexture(color), transparent: true, opacity: baseOp,
      depthWrite: false, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = .07; mesh.renderOrder = 2;
    this.model.add(mesh);
    this.magicAura = { mesh, mat, baseOp, color };
    this.arcaneOrbs = [];
    if (this.classId === 'arcanista') {
      for (let i = 0; i < 3; i++) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), glowMat('#9ff4ff', .95));
        orb.userData.ph = i * TAU / 3;
        this.model.add(orb);
        this.arcaneOrbs.push(orb);
      }
    }
  }

  get skills() { return this.cls.skills; }
  skillRank(i) { return (this.skillRanks && this.skillRanks[i]) || 0; }
  skillPower(i) { return 1 + this.skillRank(i) * .12; }
  skillCost(i) { const s = this.skills[i]; if (!s || s.ult) return 0; return Math.max(1, Math.round(s.mp * Math.max(.65, 1 - this.skillRank(i) * .04))); }
  skillCooldown(i) { const s = this.skills[i]; if (!s) return 0; return s.cd * Math.max(.7, 1 - this.skillRank(i) * .04); }
  upgradeSkill(i) {
    const s = this.skills[i]; if (!s) return false;
    const rank = this.skillRank(i);
    if (rank >= SKILL_MAX_RANK) { UI.toast('Esta habilidade já está no posto máximo.', 'bad'); return false; }
    if (this.skillPoints < 1) { UI.toast('Sem pontos de habilidade. Suba de nível para ganhar mais.', 'bad'); SFX.play('blocked'); return false; }
    this.skillPoints--;
    this.skillRanks[i] = rank + 1;
    UI.toast(`<b>${esc(s.name)}</b> evoluiu para o posto ${rank + 1}/${SKILL_MAX_RANK}!`, 'good');
    SFX.play('level');
    UI.refreshHUD();
    return true;
  }
  upgradeTalent(id) {
    const t = TALENTS[id]; if (!t) return false;
    const rank = this.talentRanks[id] || 0;
    if (rank >= t.max) { UI.toast('Este talento já está maximizado.', 'bad'); return false; }
    if (this.talentPoints < 1) { UI.toast('Sem pontos de talento. Suba de nível para ganhar mais.', 'bad'); SFX.play('blocked'); return false; }
    this.talentPoints--;
    this.talentRanks[id] = rank + 1;
    this.recalc();
    UI.toast(`Talento aprimorado: <b>${esc(t.name)}</b> (${rank + 1}/${t.max}).`, 'good');
    SFX.play('ui');
    UI.refreshHUD();
    return true;
  }
  get skillPct() { return this._skillPct || 0; }
  get healPct() { return this._healPct || 0; }
  get crit() { return this._crit || .05; }
  get critDmg() { return this._critDmg || 1.7; }
  get maxHp() { return this._maxHp || 100; }
  get maxMp() { return this._maxMp || 50; }
  get atk() { return this._atk || 10; }
  get def() { return this._def || 5; }
  get speed() { return this._speed || 6; }

  recalc() {
    const c = this.cls;
    let hp = 0, mp = 0, atk = 0, def = 0, crit = .05, speedPct = 0, atkPct = 0, skillPct = 0, healPct = 0;
    for (const slot of ['weapon', 'armor', 'ring']) {
      const id = this.equip[slot]; if (!id) continue;
      const st = ITEMS[id]?.stats; if (!st) continue;
      hp += st.hp || 0; mp += st.mp || 0; atk += st.atk || 0; def += st.def || 0;
      crit += st.crit || 0; atkPct += st.atkPct || 0; skillPct += st.skillPct || 0;
      healPct += st.healPct || 0; speedPct += st.speed || 0;
    }
    // Talentos passivos (painel de Personagem)
    const tr = this.talentRanks || {};
    atkPct += (tr.lamina || 0) * (TALENTS.lamina?.per || 0);
    crit += (tr.instinto || 0) * (TALENTS.instinto?.per || 0);
    def += (tr.couraca || 0) * (TALENTS.couraca?.per || 0);
    skillPct += (tr.canalizacao || 0) * (TALENTS.canalizacao?.per || 0);
    const hpPct = (tr.vitalidade || 0) * (TALENTS.vitalidade?.per || 0);
    const mpPct = (tr.fluxo || 0) * (TALENTS.fluxo?.per || 0);
    if (this.guild === 'ferro') { atkPct += .1; def = def * 1.1; }
    if (this.guild === 'veu') { crit += .08; speedPct += .1; }
    if (this.guild === 'astral') { skillPct += .08; }
    if (this.critBuff > 0) crit += .25;
    const lv = this.level - 1;
    this._maxHp = Math.round((c.hp + lv * 15 + hp) * (1 + hpPct));
    this._maxMp = Math.round((c.mp + lv * 8 + mp) * (1 + mpPct));
    this._atk = Math.round((c.atk + lv * 2.5 + atk) * (1 + atkPct));
    this._def = Math.round((c.def + lv * 1.6 + def));
    this._crit = crit;
    this._critDmg = 1.7;
    this._skillPct = skillPct;
    this._healPct = healPct;
    this._speed = c.speed * (1 + speedPct);
    this.hp = Math.min(this.hp ?? this._maxHp, this._maxHp);
    this.mp = Math.min(this.mp ?? this._maxMp, this._maxMp);
  }

  forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  aimTarget(range, coneDeg = 110) {
    const f = this.forward(), cosA = Math.cos(coneDeg * DEG);
    let best = null, bs = -1e9;
    for (const e of Enemies.list) {
      if (!e.alive) continue;
      const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > range || d < .01) continue;
      const dot = (dx * f.x + dz * f.z) / d;
      if (dot < cosA) continue;
      const score = dot * 6 - d / Math.max(1, range);
      if (score > bs) { bs = score; best = e; }
    }
    if (best) this.yaw = Math.atan2(best.pos.x - this.pos.x, best.pos.z - this.pos.z);
    return best;
  }
  calcDamage(mult, skill = false) {
    let d = this.atk * mult;
    if (skill) d *= 1 + this.skillPct;
    const crit = Math.random() < this.crit;
    if (crit) d *= this.critDmg;
    d *= .92 + Math.random() * .16;
    return { dmg: Math.max(1, Math.round(d)), crit };
  }
  gainAwakening(n) {
    if (this.dead) return;
    this.awakening = clamp(this.awakening + n, 0, 100);
    if (this.awakening >= 100 && !this.ultReadyNotified) {
      this.ultReadyNotified = true;
      UI.toast('Despertar carregado! Pressione <b>4</b>.', 'quest');
      SFX.play('quest');
    }
  }

  update(dt) {
    if (this.dead) {
      this.model.rotation.z = lerp(this.model.rotation.z, 1.45, 1 - Math.exp(-dt * 4));
      return;
    }
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.breathCd = Math.max(0, this.breathCd - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.counterTimer = Math.max(0, this.counterTimer - dt);
    this.castAnim = Math.max(0, this.castAnim - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.critBuff > 0) { this.critBuff = Math.max(0, this.critBuff - dt); if (this.critBuff === 0) this.recalc(); }
    this.slowT = Math.max(0, this.slowT - dt);
    this.combatTimer += dt;
    if (this.comboTimer <= 0) this.combo = 0;
    for (let i = 0; i < this.cooldowns.length; i++) this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt);
    if (this.attackAnimT > 0) this.attackAnimT = Math.max(0, this.attackAnimT - dt);

    // veneno
    if (this.poison) {
      this.poison.t -= dt;
      this.poison.tick -= dt;
      if (this.poison.tick <= 0) {
        this.poison.tick += 1;
        this.hp -= this.poison.dps;
        damageText(this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), Math.round(this.poison.dps), 'hurt');
        if (this.hp <= 0) { this.die(); return; }
      }
      if (this.poison.t <= 0) this.poison = null;
    }
    // regeneração
    this.mp = Math.min(this.maxMp, this.mp + this.maxMp * .022 * dt);
    if (this.combatTimer > 5) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .014 * dt);
    // canalização de ultimate
    if (this.channel) {
      const ch = this.channel;
      ch.t -= dt; ch.tick -= dt;
      while (ch.tick <= 0 && ch.t > -1) { ch.tick += ch.interval; this.channelTick(ch); }
      if (ch.t <= 0) this.channel = null;
    }
    // movimento
    const ax = Input.axis();
    let dir = new THREE.Vector3();
    const camYaw = ENGINE.yaw;
    const fw = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const rt = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
    dir.addScaledVector(fw, ax.y).addScaledVector(rt, ax.x);
    const hasInput = dir.lengthSq() > .001;
    if (hasInput) dir.normalize();
    this.running = ax.run && hasInput && !this.mounted;
    const mountDef = this.mounted ? MOUNTS[this.activeMount] : null;
    const flyingMount = !!(mountDef && mountDef.flying);
    let speed = this.speed * (this.mounted ? (mountDef?.speed || 1.5) : 1) * (this.running ? 1.38 : 1);
    if (this.channel) speed *= .65;
    if (this.slowT > 0) speed *= .55;
    if (this.dodgeT > 0) {
      this.dodgeT -= dt;
      const dd = this.dodgeDir;
      this.pos.addScaledVector(dd, 18 * dt);
      this.yaw = Math.atan2(dd.x, dd.z);
      speed = 0;
    } else if (hasInput) {
      this.pos.addScaledVector(dir, speed * dt);
      const wantYaw = Math.atan2(dir.x, dir.z);
      this.yaw = angleLerp(this.yaw, wantYaw, 1 - Math.exp(-dt * 14));
    }
    this.speedNow = hasInput || this.dodgeT > 0 ? speed : 0;
    this.moving = hasInput || this.dodgeT > 0;
    if (flyingMount) {
      const up = !!(Input.keys.Space || Input.flyUp);
      const down = !!(Input.keys.KeyC || Input.keys.ShiftLeft || Input.keys.ShiftRight || Input.keys.ControlLeft || Input.flyDown);
      if (up && !down) this.mountAltitude = Math.min(mountDef.maxAltitude || 16, this.mountAltitude + 9 * dt);
      else if (down && !up) this.mountAltitude = Math.max(0, this.mountAltitude - 11 * dt);
      if (this.mountAltitude <= .02) { this.mountAltitude = 0; this.flying = false; } else this.flying = true;
      if (this.mountAltitude < 1.4) WORLD.collide(this.pos, .55);
      else { const rr = Math.hypot(this.pos.x, this.pos.z); if (rr > 458) { this.pos.x *= 458 / rr; this.pos.z *= 458 / rr; } }
      this.pos.y = terrainHeight(this.pos.x, this.pos.z) + this.mountAltitude;
      const targetPitch = up && !down ? -.16 : down && !up ? .14 : 0;
      this.flyPitch = lerp(this.flyPitch, targetPitch, 1 - Math.exp(-dt * 6));
    } else {
      this.mountAltitude = 0; this.flying = false;
      this.flyPitch = lerp(this.flyPitch, 0, 1 - Math.exp(-dt * 8));
      WORLD.collide(this.pos, .55);
      this.pos.y = terrainHeight(this.pos.x, this.pos.z);
    }
    // poeira
    if (this.moving && !this.mounted && Math.random() < dt * 8) {
      FX.burst(new THREE.Vector3(this.pos.x, this.pos.y + .12, this.pos.z), this.running ? '#e8dcc1' : '#d9c9a8', 2, 1.4, .1, .45, -2);
    }
    // modelo
    this.model.visible = !this.mounted;
    if (!this.mounted) {
      this.model.position.copy(this.pos);
      this.model.rotation.y = this.yaw;
      this.model.rotation.z = lerp(this.model.rotation.z, 0, 1 - Math.exp(-dt * 8));
      const atkProg = this.attackAnimT > 0 ? 1 - this.attackAnimT / this.attackDur : 0;
      animateModel(this.model, gameState.time, this.moving ? (this.mounted ? 0 : this.speedNow) : 0, atkProg, { cast: this.castAnim > 0 });
    }
    // montaria
    if (this.mounted) {
      if (!this.mountModel) {
        this.mountModel = makeMountModel(this.activeMount || 'corcel');
        ENGINE.scene.add(this.mountModel);
      }
      const bob = this.flying ? Math.sin(gameState.time * 3.2) * .14 : 0;
      this.mountModel.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
      this.mountModel.rotation.y = this.yaw;
      this.mountModel.rotation.x = this.flyPitch;
      animateModel(this.mountModel, gameState.time, this.moving ? 6 : 0, 0);
    } else if (this.mountModel) {
      disposeModel(this.mountModel); this.mountModel = null;
    }
    // círculo mágico e orbes arcanos
    if (this.magicAura) {
      const m = this.magicAura;
      const active = this.castAnim > 0 || !!this.channel || this.attackAnimT > 0;
      const targetOp = active ? .92 : m.baseOp;
      m.mat.opacity = lerp(m.mat.opacity, targetOp, 1 - Math.exp(-dt * 10));
      m.mesh.rotation.z += (active ? 2.6 : .55) * dt;
      const sc = active ? 1.14 : 1;
      m.mesh.scale.setScalar(lerp(m.mesh.scale.x, sc, 1 - Math.exp(-dt * 9)));
      m.mesh.visible = !this.mounted && m.mat.opacity > .012;
    }
    for (let i = 0; i < this.arcaneOrbs.length; i++) {
      const orb = this.arcaneOrbs[i], ot = gameState.time * 1.8 + orb.userData.ph;
      const rad = this.castAnim > 0 ? 1.14 : .9;
      orb.position.set(Math.cos(ot) * rad, 1.05 + Math.sin(ot * 1.6 + i) * .32, Math.sin(ot) * rad);
      orb.visible = !this.mounted;
    }
    // interação com santuário próximo (marca)
    this.nearShrine = WORLD.shrines.find(s => dist2D(this.pos.x, this.pos.z, s.pos.x, s.pos.z) < 5) || null;
  }

  channelTick(ch) {
    const p = this.pos;
    const pw = ch.power || 1;
    if (ch.kind === 'blade_storm') {
      const d = this.calcDamage(.75 * pw, true);
      damageAround(p, 4.6, d.dmg, { skill: true, crit: d.crit, from: p, knock: 1.2 });
      FX.slash(p, this.yaw + Math.random() * 2, '#ffcf6a', 2.4, .3);
      if (Math.random() < .5) FX.burst(new THREE.Vector3(p.x, p.y + 1, p.z), '#ffcf6a', 5, 5, .13, .4);
    } else if (ch.kind === 'meteor') {
      let target = null, bd = 18;
      for (const e of Enemies.list) { if (!e.alive) continue; const d = dist2D(p.x, p.z, e.pos.x, e.pos.z); if (d < bd) { bd = d; target = e; } }
      let tp;
      if (target) tp = new THREE.Vector3(target.pos.x, target.pos.y, target.pos.z);
      else { const a = Math.random() * TAU, r = 3 + Math.random() * 8; tp = new THREE.Vector3(p.x + Math.cos(a) * r, terrainHeight(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r), p.z + Math.sin(a) * r); }
      const d = this.calcDamage(1.8 * pw, true);
      FX.meteor(tp, '#ff8d4f', 3.4, .5, () => damageAround(tp, 3.4, d.dmg, { skill: true, crit: d.crit, element: 'fire', from: p }));
      SFX.play('fire');
    } else if (ch.kind === 'arrow_rain') {
      const d = this.calcDamage(.8 * pw, true);
      damageAround(p, 11, d.dmg, { skill: true, crit: d.crit, from: p });
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * TAU, r = 2 + Math.random() * 9;
        const tp = new THREE.Vector3(p.x + Math.cos(a) * r, terrainHeight(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r), p.z + Math.sin(a) * r);
        FX.pillar(tp, '#c8ff6e', 5, .35, .12);
      }
      FX.ring(p, '#c8ff6e', 10, .45);
    } else if (ch.kind === 'judgment') {
      const list = Enemies.list.filter(e => e.alive && dist2D(p.x, p.z, e.pos.x, e.pos.z) < 13).sort((a, b) => dist2D(p.x, p.z, a.pos.x, a.pos.z) - dist2D(p.x, p.z, b.pos.x, b.pos.z)).slice(0, 5);
      if (!list.length) return;
      for (const e of list) {
        const d = this.calcDamage(1.3 * pw, true);
        FX.pillar(e.pos, '#ffe98c', 10, .6, .6);
        damageEnemy(e, d.dmg, { skill: true, crit: d.crit, element: 'holy', from: p });
        this.heal(this.maxHp * .03, true);
      }
      SFX.play('holy');
    }
  }

  attack() {
    if (this.dead || this.attackCd > 0 || this.attackAnimT > 0 || gameState.paused) return;
    if (this.mounted) { this.toggleMount(); return; }
    const c = this.cls;
    this.attackCd = c.atkCd;
    this.attackAnimT = this.attackDur = c.ranged ? .26 : .32;
    this.combo = this.comboTimer > 0 ? (this.combo + 1) % 3 : 0;
    this.comboTimer = 1.05;
    this.stats.attacks++;
    this.combatTimer = 0;
    this.gainAwakening(2.2);
    if (SYS) SYS.flag('attack');
    const mult = [1, 1.14, 1.4][this.combo];
    const element = this.classId === 'cleriga' ? 'holy' : 'physical';
    if (c.ranged) {
      const target = this.aimTarget(c.range, 100);
      const dir = target ? new THREE.Vector3(target.pos.x - this.pos.x, .5, target.pos.z - this.pos.z).normalize() : this.forward();
      const d = this.calcDamage(mult, false);
      const color = this.classId === 'arcanista' ? '#8f9bff' : '#c8ff6e';
      Projectiles.spawn({
        from: this.pos.clone().add(new THREE.Vector3(0, 1.35, 0)).addScaledVector(dir, .7),
        dir, speed: this.classId === 'arqueira' ? 34 : 22, color, dmg: d.dmg, crit: d.crit,
        owner: 'player', element, radius: .45, life: 1.5, homing: this.classId === 'arcanista' ? .6 : .15,
        kind: this.classId === 'arqueira' ? 'arrow' : 'orb', size: .22, explode: 0, target: this.classId === 'arcanista' ? target : null
      });
      SFX.play(this.classId === 'arqueira' ? 'swing' : 'fire');
    } else {
      const target = this.aimTarget(c.range + 3, 110);
      const f = this.forward();
      const hitPos = new THREE.Vector3(this.pos.x + f.x * 1.4, this.pos.y, this.pos.z + f.z * 1.4);
      FX.slash(hitPos, this.yaw, element === 'holy' ? '#ffe98c' : '#fff3d0', 1.5 + this.combo * .18, .25);
      SFX.play('swing');
      let hit = false;
      for (const e of Enemies.list) {
        if (!e.alive) continue;
        const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d > c.range + e.radius) continue;
        if (d > .01 && (dx * f.x + dz * f.z) / d < .25) continue;
        const dm = this.calcDamage(mult, false);
        damageEnemy(e, dm.dmg, { crit: dm.crit, element, from: this.pos, knock: 1.4 + this.combo * .5 });
        hit = true;
      }
      if (hit) { SFX.play('hit'); this.gainAwakening(1.5); }
    }
    if (this.classId === 'cleriga') this.gainAwakening(1);
  }

  dodge() {
    if (this.dead || this.dodgeCd > 0 || gameState.paused) return;
    if (this.mounted) {
      if (this.isFlyingMount()) return; // no dragão, Espaço é usado para subir/descer
      this.toggleMount();
    }
    const ax = Input.axis();
    const camYaw = ENGINE.yaw;
    let dir = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)).multiplyScalar(ax.y).add(new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw)).multiplyScalar(ax.x));
    if (dir.lengthSq() < .01) dir = this.forward();
    dir.normalize();
    this.dodgeDir.copy(dir);
    this.dodgeT = .3;
    this.dodgeCd = 1.6;
    this.invuln = .48;
    this.attackCd = Math.max(this.attackCd, .2);
    FX.burst(new THREE.Vector3(this.pos.x, this.pos.y + .2, this.pos.z), '#d9e8ff', 9, 4, .12, .45, -3);
    SFX.play('wind');
  }

  useSkill(i) {
    if (this.dead || gameState.paused) return;
    const s = this.skills[i]; if (!s) return;
    const rank = this.skillRank(i);
    const mult = (s.mult || 0) * this.skillPower(i);
    const cost = this.skillCost(i);
    const cdMax = this.skillCooldown(i);
    if (this.channel) { UI.denySkill(i); return; }
    if (s.ult) {
      if (this.awakening < 100) { UI.denySkill(i); UI.toast('O Despertar ainda não está carregado.', 'bad'); return; }
    } else {
      if (this.cooldowns[i] > 0) { UI.denySkill(i); return; }
      if (this.mp < cost) { UI.denySkill(i); UI.toast('Mana insuficiente.', 'bad'); SFX.play('blocked'); return; }
    }
    if (this.mounted) this.toggleMount();
    this.stats.skills++;
    this.combatTimer = 0;
    this.castAnim = .5;
    if (SYS) SYS.flag('skill');
    const color = s.icon?.color || '#ffcf6a';
    if (s.ult) {
      this.awakening = 0; this.ultReadyNotified = false;
      UI.toast('DESPERTAR — ' + s.name, 'quest');
      SFX.play('boss');
      ENGINE.shake(.3);
      FX.runeCircle(this.pos, color, 4, 1.2);
      FX.pillar(this.pos, color, 12, 1, 1.2);
      const kindMap = { blade_storm: 'blade_storm', meteor: 'meteor', arrow_rain: 'arrow_rain', judgment: 'judgment' };
      const dur = ({ blade_storm: 5, meteor: 4.5, arrow_rain: 5, judgment: 4 }[s.kind] || 4) * Math.min(1.25, 1 + rank * .05);
      const interval = { blade_storm: .26, meteor: .5, arrow_rain: .3, judgment: .42 }[s.kind] || .4;
      this.channel = { kind: kindMap[s.kind], t: dur, tick: 0, interval, power: this.skillPower(i) };
      FX.aura(this, color, 2.2, dur);
      return;
    }
    this.cooldowns[i] = cdMax;
    this.mp -= cost;
    const target = this.aimTarget(20, 120);
    const f = this.forward();
    switch (s.kind) {
      case 'dash_slash': {
        const start = this.pos.clone();
        this.pos.addScaledVector(f, 5.2);
        WORLD.collide(this.pos, .55);
        this.pos.y = terrainHeight(this.pos.x, this.pos.z);
        const d = this.calcDamage(mult, true);
        for (const e of Enemies.list) {
          if (!e.alive) continue;
          const t = new THREE.Vector3(e.pos.x - start.x, 0, e.pos.z - start.z);
          const along = clamp(t.dot(f), 0, 5.2);
          const proj = new THREE.Vector3(start.x + f.x * along, 0, start.z + f.z * along);
          if (dist2D(e.pos.x, e.pos.z, proj.x, proj.z) < 2.4 + e.radius) {
            damageEnemy(e, d.dmg, { skill: true, crit: d.crit, from: start, knock: 2 });
          }
        }
        FX.slash(start, this.yaw, color, 2.2, .35);
        FX.slash(this.pos, this.yaw, color, 2.2, .35);
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, .8, 0)), color, 12, 6, .14, .5);
        SFX.play('wind');
        break;
      }
      case 'wave': {
        const d = this.calcDamage(mult, true);
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).addScaledVector(f, .8), dir: f.clone(), speed: 22, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'physical', radius: 1.3, pierce: 12, life: 1.1, kind: 'wave', size: .8, knock: 3, skill: true });
        SFX.play('wind');
        break;
      }
      case 'counter': {
        const counterDur = 4 + rank * .4;
        this.counterPower = this.skillPower(i);
        this.counterTimer = counterDur;
        FX.aura(this, color, 1.7, counterDur);
        SFX.play('holy');
        UI.toast(`Postura de Guardia ativa por ${counterDur.toFixed(1)}s.`, 'good');
        break;
      }
      case 'fireball': {
        const d = this.calcDamage(mult, true);
        const dir = target ? new THREE.Vector3(target.pos.x - this.pos.x, .4, target.pos.z - this.pos.z).normalize() : f.clone();
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(dir, .7), dir, speed: 20, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'fire', radius: .5, life: 1.6, explode: 2.7, size: .34, homing: .5, target, skill: true });
        SFX.play('fire');
        break;
      }
      case 'frost': {
        const tp = target ? target.pos.clone() : this.pos.clone().addScaledVector(f, 7);
        tp.y = terrainHeight(tp.x, tp.z);
        const d = this.calcDamage(mult, true);
        damageAround(tp, 3.2, d.dmg, { skill: true, crit: d.crit, element: 'ice', from: this.pos });
        for (const e of Enemies.list) if (e.alive && dist2D(e.pos.x, e.pos.z, tp.x, tp.z) < 3.6) applySlow(e, .5, 2.5);
        FX.runeCircle(tp, color, 3.2, .6);
        FX.explosion(tp, color, 2.8, .8);
        SFX.play('ice');
        break;
      }
      case 'blink': {
        const from = this.pos.clone();
        this.pos.addScaledVector(f, 7);
        WORLD.collide(this.pos, .55);
        this.pos.y = terrainHeight(this.pos.x, this.pos.z);
        this.invuln = .5;
        FX.burst(from.clone().add(new THREE.Vector3(0, 1, 0)), color, 14, 5, .16, .55);
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), color, 14, 5, .16, .55);
        SFX.play('portal');
        break;
      }
      case 'pierce': {
        const d = this.calcDamage(mult, true);
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(f, .7), dir: f.clone(), speed: 38, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'physical', radius: .55, pierce: 5, life: 1.4, kind: 'arrow', size: .24, knock: 3, skill: true });
        SFX.play('swing');
        break;
      }
      case 'triple': {
        for (let k = -1; k <= 1; k++) {
          const dir = f.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * .17);
          const d = this.calcDamage(mult, true);
          Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(f, .7), dir, speed: 34, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'physical', radius: .4, pierce: 1, life: 1.2, kind: 'arrow', size: .2, slow: .35, skill: true });
        }
        SFX.play('swing');
        break;
      }
      case 'evade': {
        const from = this.pos.clone();
        this.pos.addScaledVector(f, 5.5);
        WORLD.collide(this.pos, .55);
        this.pos.y = terrainHeight(this.pos.x, this.pos.z);
        const buffDur = 3 + rank * .4;
        this.invuln = .4; this.critBuff = buffDur; this.recalc();
        FX.burst(from, color, 10, 4, .13, .5);
        FX.burst(this.pos, color, 10, 4, .13, .5);
        UI.toast(`Passo do Vento: +25% crítico por ${buffDur.toFixed(1)}s.`, 'good');
        SFX.play('wind');
        break;
      }
      case 'holy_bolt': {
        const d = this.calcDamage(mult, true);
        const dir = target ? new THREE.Vector3(target.pos.x - this.pos.x, .6, target.pos.z - this.pos.z).normalize() : f.clone();
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(dir, .6), dir, speed: 26, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'holy', radius: .5, life: 1.6, kind: 'bolt', size: .24, homing: 1.2, target, skill: true });
        SFX.play('holy');
        break;
      }
      case 'heal': {
        this.heal(this.maxHp * .3 * (1 + this.healPct) * this.skillPower(i), true);
        this.poison = null;
        FX.pillar(this.pos, color, 8, .9, 1);
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), color, 18, 3.5, .14, .8, -2);
        SFX.play('heal');
        break;
      }
      case 'nova': {
        const d = this.calcDamage(mult, true);
        damageAround(this.pos, 4.8, d.dmg, { skill: true, crit: d.crit, element: 'holy', from: this.pos, knock: 2 });
        FX.ring(this.pos, color, 5, .6);
        FX.explosion(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), color, 3.4, .8);
        FX.pillar(this.pos, color, 10, .7, 1.2);
        SFX.play('holy');
        break;
      }
    }
  }

  heal(amount, silent = false) {
    if (this.dead) return;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    const gained = Math.round(this.hp - before);
    if (gained > 0) {
      damageText(this.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+' + gained, 'heal');
      if (!silent) UI.toast(`+${gained} HP`, 'good');
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#8ef0a1', 6, 2.5, .12, .7, -2);
    }
  }

  takeDamage(amount, opts = {}) {
    if (this.dead || this.invuln > 0) return 0;
    if (this.counterTimer > 0 && !opts.dot) {
      this.counterTimer = 0;
      const d = this.calcDamage(2.6 * (this.counterPower || 1), true);
      damageAround(this.pos, 4.2, d.dmg, { skill: true, crit: d.crit, element: 'physical', from: this.pos, knock: 3, stun: .8 });
      FX.explosion(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#ffd06e', 3.2, 1);
      UI.toast('Contra-ataque perfeito!', 'good');
      SFX.play('crit');
      return 0;
    }
    let dmg = opts.trueDamage ? amount : amount * 100 / (100 + this.def * 5);
    dmg = Math.max(1, Math.round(dmg));
    this.hp -= dmg;
    this.combatTimer = 0;
    this.hitFlash = .25;
    this.gainAwakening(2.5);
    damageText(this.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '-' + dmg, 'hurt');
    UI.hurt();
    SFX.play('hurt');
    if (this.hp <= 0) { this.hp = 0; this.die(); }
    return dmg;
  }

  die() {
    if (this.dead) return;
    this.dead = true; this.hp = 0;
    this.stats.deaths++;
    this.channel = null;
    if (this.mounted) this.toggleMount();
    UI.showDeath();
    SFX.play('boss');
  }

  respawn() {
    const shrines = WORLD.shrines;
    let best = shrines[0], bd = Infinity;
    for (const s of shrines) { const d = dist2D(this.pos.x, this.pos.z, s.pos.x, s.pos.z); if (d < bd) { bd = d; best = s; } }
    const lost = Math.floor(this.gold * .1);
    this.gold = Math.max(0, this.gold - lost);
    this.pos.set(best.pos.x, terrainHeight(best.pos.x, best.pos.z), best.pos.z + 4);
    this.hp = Math.round(this.maxHp * .6); this.mp = Math.round(this.maxMp * .5);
    this.dead = false; this.invuln = 3; this.poison = null; this.slowT = 0; this.channel = null;
    this.model.rotation.z = 0;
    this.model.position.copy(this.pos);
    Enemies.clearAggro();
    ENGINE.updateCamera(0, true);
    UI.hideDeath();
    UI.toast(`Você renasceu no ${best.name}. -${lost} ouro.`, 'quest');
    if (lost > 0) UI.toast(`Perdeu ${lost} de ouro.`, 'bad');
  }

  addItem(id, qty = 1) {
    const it = ITEMS[id]; if (!it) return;
    if (it.stack) {
      const slot = this.inventory.find(s => s.id === id);
      if (slot) slot.qty += qty; else this.inventory.push({ id, qty });
    } else {
      for (let i = 0; i < qty; i++) this.inventory.push({ id, qty: 1 });
    }
    if (SYS && SYS.onCollect) SYS.onCollect(id, qty);
    UI.refreshHUD();
  }
  removeItem(id, qty = 1) {
    const slot = this.inventory.find(s => s.id === id);
    if (!slot || slot.qty < qty) return false;
    slot.qty -= qty;
    if (slot.qty <= 0) this.inventory.splice(this.inventory.indexOf(slot), 1);
    UI.refreshHUD();
    return true;
  }
  countItem(id) { return this.inventory.filter(s => s.id === id).reduce((a, s) => a + s.qty, 0); }
  hasItem(id, qty = 1) { return this.countItem(id) >= qty; }

  equipItem(id) {
    const it = ITEMS[id]; if (!it || !it.slot) return false;
    if (it.reqLevel && this.level < it.reqLevel) { UI.toast(`Requer nível ${it.reqLevel}.`, 'bad'); return false; }
    if (it.guild && this.guild !== it.guild) { UI.toast('Equipamento exclusivo de guilda.', 'bad'); return false; }
    if (!this.removeItem(id, 1)) return false;
    const old = this.equip[it.slot];
    this.equip[it.slot] = id;
    if (old) this.addItem(old, 1);
    this.recalc();
    UI.toast(`Equipado: ${ITEMS[id].name}`, 'good');
    SFX.play('ui');
    return true;
  }
  unequip(slot) {
    const id = this.equip[slot]; if (!id) return;
    this.equip[slot] = null;
    this.addItem(id, 1);
    this.recalc();
    UI.toast(`Desequipado: ${ITEMS[id].name}`);
  }
  useItem(id) {
    const it = ITEMS[id]; if (!it) return false;
    if (it.type === 'consumable') {
      if (it.reqLevel && this.level < it.reqLevel) { UI.toast(`Requer nível ${it.reqLevel}.`, 'bad'); return false; }
      if (it.use.hp && this.hp >= this.maxHp && !it.use.mp) { UI.toast('Sua vida já está cheia.', 'bad'); return false; }
      if (!this.removeItem(id, 1)) return false;
      if (it.use.hp) this.heal(Math.min(it.use.hp, this.maxHp));
      if (it.use.mp) { this.mp = Math.min(this.maxMp, this.mp + it.use.mp); damageText(this.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+' + it.use.mp + ' MP', 'mana'); }
      if (it.use.cleanse) { this.poison = null; this.slowT = 0; }
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), it.color, 12, 3, .12, .7, -2);
      SFX.play('heal');
      UI.toast(`Usou ${it.name}.`, 'good');
      return true;
    }
    if (it.slot) return this.equipItem(id);
    return false;
  }
  usePotion() {
    if (this.dead) return;
    let id = null;
    if (this.hp < this.maxHp * .55) {
      if (this.hasItem('pocao_maior')) id = 'pocao_maior';
      else if (this.hasItem('pocao_vida')) id = 'pocao_vida';
    }
    if (!id) {
      if (this.hasItem('pocao_vida')) id = 'pocao_vida';
      else if (this.hasItem('pocao_maior')) id = 'pocao_maior';
    }
    if (id) this.useItem(id);
    else if (this.hasItem('pocao_mana') && this.mp < this.maxMp * .5) this.useItem('pocao_mana');
    else UI.toast('Sem poções de vida.', 'bad');
  }
  addGold(n) { this.gold = Math.max(0, this.gold + n); UI.refreshHUD(); }
  spendGold(n) { if (this.gold < n) return false; this.gold -= n; UI.refreshHUD(); return true; }

  addXP(n) {
    if (n <= 0) return;
    if (this.guild === 'astral') n = Math.round(n * 1.1);
    this.xp += n;
    UI.toast(`+${n} XP`, 'quest');
    while (this.xp >= xpNeeded(this.level)) {
      this.xp -= xpNeeded(this.level);
      this.level++;
      this.talentPoints = (this.talentPoints || 0) + 1;
      this.skillPoints = (this.skillPoints || 0) + 1;
      this.recalc();
      this.hp = this.maxHp; this.mp = this.maxMp;
      this.gainAwakening(20);
      FX.pillar(this.pos, '#ffe08a', 14, 1.2, 1.4);
      FX.runeCircle(this.pos, '#ffe08a', 4, 1.5);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffe08a', 26, 6, .16, 1, -3);
      SFX.play('level');
      UI.toast(`<b>Nível ${this.level}!</b> Vida e mana restauradas. +1 talento e +1 habilidade.`, 'good');
      if (this.level === 2) UI.toast('Dica: seu Despertar (4) fica mais forte a cada nível.', 'quest');
    }
    UI.refreshHUD();
  }

  isFlyingMount() { return !!(this.mounted && this.activeMount && MOUNTS[this.activeMount]?.flying); }

  dragonBreath() {
    if (this.dead || !this.isFlyingMount() || gameState.paused) return false;
    if (this.breathCd > 0) return false;
    this.breathCd = 1.1;
    this.castAnim = .4;
    const f = this.forward();
    const target = this.aimTarget(18, 100);
    const base = target
      ? new THREE.Vector3(target.pos.x - this.pos.x, (target.pos.y + 1) - (this.pos.y + 1.8), target.pos.z - this.pos.z)
      : new THREE.Vector3(f.x, -.16, f.z);
    base.normalize();
    const origin = this.pos.clone().add(new THREE.Vector3(0, 1.75, 0)).addScaledVector(f, 1.5);
    const dmgBase = this.calcDamage(1.6, true);
    for (let i = -1; i <= 1; i++) {
      const dir = base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), i * .2);
      dir.y -= .04 + Math.abs(i) * .03; dir.normalize();
      Projectiles.spawn({
        from: origin.clone(), dir, speed: 26, color: i === 0 ? '#ffb347' : '#ff7a45',
        dmg: Math.round(dmgBase.dmg * (i === 0 ? 1 : .7)), crit: dmgBase.crit,
        owner: 'player', element: 'fire', radius: .8, life: 1.35, explode: 3.0, size: .42, skill: true, knock: 2
      });
    }
    FX.burst(origin, '#ffb347', 20, 8, .17, .55);
    FX.ring(this.pos.clone().add(new THREE.Vector3(0, -.25, 0)), '#ff8a45', 2.2, .35);
    ENGINE.shake(.14);
    SFX.play('fire');
    return true;
  }

  toggleMount() {
    if (this.dead) return;
    if (!this.mounts.length) { UI.toast('Visite o estabulário de uma vila para comprar uma montaria.', 'bad'); return; }
    if (!this.activeMount) this.activeMount = this.mounts[0];
    this.mounted = !this.mounted;
    this.mountAltitude = 0; this.flying = false; this.flyPitch = 0;
    Input.flyUp = false; Input.flyDown = false;
    this.pos.y = terrainHeight(this.pos.x, this.pos.z);
    if (this.mounted) {
      this.channel = null;
      const md = MOUNTS[this.activeMount];
      UI.toast(md?.flying
        ? `${md.name} montado. Segure <b>Espaço</b> para subir, <b>C</b>/<b>Shift</b> para descer e <b>Q</b> para cuspir fogo. <b>H</b> desmonta.`
        : `${md?.name || 'Montaria'} montado. Pressione H para desmontar.`, 'good');
      SFX.play('mount');
      FX.burst(this.pos, '#e8dcc1', 10, 3, .12, .6, -2);
    } else {
      UI.toast('Desmontou.', '');
      if (this.mountModel) { disposeModel(this.mountModel); this.mountModel = null; }
    }
    UI.refreshHUD();
  }
}

function xpNeeded(level) { return Math.floor(70 * Math.pow(level, 1.62)); }
function damageAround(center, radius, dmg, opts = {}) {
  for (const e of Enemies.list) {
    if (!e.alive) continue;
    if (dist2D(e.pos.x, e.pos.z, center.x, center.z) <= radius + e.radius) {
      damageEnemy(e, dmg, Object.assign({}, opts, { from: opts.from || center }));
    }
  }
}
function dealDamageToPlayer(amount, opts = {}) {
  if (!gameState.player) return;
  return gameState.player.takeDamage(amount, opts);
}
