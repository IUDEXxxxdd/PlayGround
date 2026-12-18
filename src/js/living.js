// ===== ECLIPSE: VIDA DO MUNDO — CLIMA, DIA/NOITE, DIÁRIO, VIAJANTES E BAÚS =====
// Este módulo adiciona a camada "viva" da Etapa 3 sem tocar no que já funcionava:
// ciclo de clima, eventos noturnos, tarefas diárias, mercadores em rota e baús sazonais.

const DAILY_BONUS = { xp: 320, gold: 220, item: 'chave_tesouro' };
const DAILY_TYPES = { kill: 'Caçada', collect: 'Coleta', chest: 'Baús', visit: 'Exploração', trade: 'Mercado', craft: 'Ofício', boss: 'Chefe' };
const CHEST_RARE = ['arma_cristal', 'armadura_cristal', 'anel_lunar', 'anel_igneo', 'lamina_goblin', 'coroa_goblin', 'arma_tempestade', 'armadura_tempestade', 'anel_tempestade'];
const KILL_TARGETS = [
  ['slime', 1], ['wolf', 1], ['goblin', 2], ['bandido', 2], ['spider', 4], ['skeleton', 4],
  ['golem', 8], ['ice_wisp', 8], ['espectro_gelo', 8], ['scorpion', 12], ['cultist', 12],
  ['dragon_whelp', 12], ['golem_obsidiana', 12],
];
const COLLECT_TARGETS = [
  ['slime_gel', 1], ['wolf_pelt', 1], ['presa_goblin', 2], ['osso_antigo', 4], ['seda_sombria', 4],
  ['cristal_gelido', 8], ['ferrao_igneo', 12], ['brasa_cultista', 12], ['erva_lunar', 1],
  ['erva_solar', 1], ['flor_eclipse', 4], ['poeira_estelar', 8],
];

const LIVING = {
  ready: false,
  weather: { id: 'clear', timer: 95, flash: 0, nextFlash: 0 },
  daily: { day: -1, tasks: [], bonusClaimed: false },
  chests: {},
  chestMeshes: [],
  travelers: [],
  rain: null,
  events: { nightDay: -1, invasion: false, nightMarket: false, lastWave: 0 },
  _c1: null, _c2: null, _c3: null,

  // ---------- TEMPO ----------
  dayIndex() { return Math.floor(gameState.time / DAY_LENGTH); },
  dayPhase() { return ((gameState.time / DAY_LENGTH) + .30) % 1; },
  daylight() {
    const s = Math.sin((this.dayPhase() - .25) * TAU);
    return clamp(s * 1.35 + .10, 0, 1);
  },
  isNight() { return this.daylight() < .22; },
  clock() {
    const h = (this.dayPhase() * 24) % 24;
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  },
  timeLabel() {
    if (this.daylight() < .18) return 'Noite';
    if (this.daylight() < .45) return this.dayPhase() < .5 ? 'Amanhecer' : 'Crepúsculo';
    return 'Dia';
  },
  weatherDef() { return WEATHERS[this.weather.id] || WEATHERS.clear; },
  nightMarketDiscount() { return this.events.nightMarket && this.isNight() ? .15 : 0; },

  // ---------- INICIALIZAÇÃO / SAVE ----------
  init() {
    this.ready = true;
    this._c1 = new THREE.Color(); this._c2 = new THREE.Color(); this._c3 = new THREE.Color();
    this.buildWeatherFX();
    this.buildChests();
    this.buildTravelers();
    this.reset(false);
  },
  reset(showToast = true) {
    this.chests = {};
    this.weather = { id: 'clear', timer: 80 + Math.random() * 40, flash: 0, nextFlash: 0 };
    this.events = { nightDay: -1, invasion: false, nightMarket: false, lastWave: 0 };
    this.daily = { day: -1, tasks: [], bonusClaimed: false };
    this.rollDaily(this.dayIndex());
    this.refreshChestVisuals();
    if (showToast && gameState.player) UI.toast('Um novo dia começa em Aurélia. Confira o <b>Diário (J)</b>.', 'quest');
  },
  saveData() {
    return {
      weather: { id: this.weather.id, timer: this.weather.timer },
      daily: JSON.parse(JSON.stringify(this.daily)),
      chests: Object.assign({}, this.chests),
      events: { nightDay: this.events.nightDay },
    };
  },
  restore(data) {
    if (!data) { this.reset(false); return; }
    if (data.chests && typeof data.chests === 'object') this.chests = data.chests;
    if (data.weather && WEATHERS[data.weather.id]) {
      this.weather.id = data.weather.id;
      this.weather.timer = Math.max(8, +data.weather.timer || 70);
    }
    if (data.daily && Array.isArray(data.daily.tasks)) {
      this.daily = data.daily;
      if (this.daily.day !== this.dayIndex() || !this.daily.tasks.length) this.rollDaily(this.dayIndex());
    } else {
      this.rollDaily(this.dayIndex());
    }
    if (data.events && Number.isFinite(data.events.nightDay)) this.events.nightDay = data.events.nightDay;
    this.refreshChestVisuals();
  },

  // ---------- DIÁRIO / MISSÕES DIÁRIAS ----------
  rollDaily(day = this.dayIndex()) {
    const p = gameState.player;
    const level = p?.level || 1;
    const rnd = rng((day + 1) * 7919 + level * 131 + 17);
    const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const eligibleKills = KILL_TARGETS.filter(([, min]) => min <= level + 3);
    const eligibleCollect = COLLECT_TARGETS.filter(([, min]) => min <= level + 3);
    const kill = pick(eligibleKills.length ? eligibleKills : KILL_TARGETS, rnd);
    const collect = pick(eligibleCollect.length ? eligibleCollect : COLLECT_TARGETS, rnd);
    const pois = Object.values(POIS);
    const poi = pick(pois, rnd);
    const bosses = Object.values(BOSSES).filter(b => !b.secret && (b.level || 1) <= level + 3);
    const boss = bosses.length ? pick(bosses, rnd) : null;
    const make = (i, o) => Object.assign({ id: 'd' + day + '_' + i, have: 0, claimed: false }, o);
    const templates = [
      () => {
        const def = getMobDef(kill[0]);
        const need = Math.max(4, Math.round(5 + level * .25 + rnd() * 3));
        return make(0, { type: 'kill', target: kill[0], need, title: 'Caçada diária: ' + def.name, desc: 'A guilda paga por abates limpos. Cace ' + def.name + ' pelas estradas de Aurélia.', rewards: { xp: 70 + level * 18 + need * 5, gold: 35 + level * 6 + need * 3 } });
      },
      () => {
        const item = ITEMS[collect[0]];
        const need = Math.max(3, Math.round(3 + level * .18 + rnd() * 3));
        return make(1, { type: 'collect', target: collect[0], need, title: 'Coleta: ' + item.name, desc: 'Reúna ' + item.name + ' para os artesãos e alquimistas do continente.', rewards: { xp: 65 + level * 15 + need * 6, gold: 30 + level * 5 + need * 4 } });
      },
      () => make(2, { type: 'chest', target: 'chest', need: 2, title: 'Baús do dia', desc: 'Abra baús espalhados pelo mapa. Baús trancados exigem uma Chave de Tesouro.', rewards: { xp: 90 + level * 18, gold: 55 + level * 8 } }),
      () => make(3, { type: 'visit', target: poi.id, need: 1, title: 'Explorar: ' + poi.name, desc: poi.desc, rewards: { xp: 80 + level * 20, gold: 45 + level * 7 } }),
      () => make(4, { type: 'trade', target: 'traveler', need: 1, title: 'Mercado viajante', desc: 'Compre ou venda com um mercador viajante nas estradas.', rewards: { xp: 60 + level * 14, gold: 40 + level * 6 } }),
      () => make(5, { type: 'craft', target: 'craft', need: 1, title: 'Artesão do dia', desc: 'Forje qualquer receita na bigorna de um ferreiro.', rewards: { xp: 70 + level * 16, gold: 35 + level * 6 } }),
    ];
    if (boss) templates.push(() => make(6, { type: 'boss', target: boss.key, need: 1, title: 'Chefe: ' + boss.name, desc: 'Enfrente o chefe de uma região e sobreviva para contar a história.', rewards: { xp: 180 + level * 26, gold: 120 + level * 12 } }));
    const chosen = shuffle(templates).slice(0, 3).map(fn => fn());
    this.daily = { day, tasks: chosen, bonusClaimed: false };
    if (this.ready && gameState.player) UI.toast('Novas tarefas no <b>Diário (J)</b>.', 'quest');
  },
  dailyReadyCount() { return this.daily.tasks.filter(t => t.have >= t.need).length; },
  allClaimed() { return this.daily.tasks.length > 0 && this.daily.tasks.every(t => t.claimed); },
  taskTargetName(t) {
    if (!t) return '';
    if (t.type === 'kill') return getMobDef(t.target)?.name || t.target;
    if (t.type === 'collect') return ITEMS[t.target]?.name || t.target;
    if (t.type === 'chest') return 'Baús abertos hoje';
    if (t.type === 'visit') return POIS[t.target]?.name || t.target;
    if (t.type === 'trade') return 'Negociar com um mercador viajante';
    if (t.type === 'craft') return 'Forjar uma receita na bigorna';
    if (t.type === 'boss') return BOSSES[t.target]?.name || getMobDef(t.target)?.name || t.target;
    return t.target || '';
  },
  claimDaily(i) {
    const t = this.daily.tasks[i]; if (!t) return false;
    if (t.claimed) { UI.toast('Esta tarefa já foi resgatada.', 'bad'); return false; }
    if (t.have < t.need) { UI.toast('A tarefa ainda não foi concluída.', 'bad'); return false; }
    t.claimed = true;
    const p = gameState.player;
    p.addXP(t.rewards.xp);
    p.addGold(t.rewards.gold);
    UI.toast(`Diário: <b>${esc(t.title)}</b> +${t.rewards.gold} ouro +${t.rewards.xp} XP.`, 'good');
    SFX.play('quest');
    if (this.allClaimed() && !this.daily.bonusClaimed) {
      this.daily.bonusClaimed = true;
      p.addXP(DAILY_BONUS.xp); p.addGold(DAILY_BONUS.gold);
      p.addItem(DAILY_BONUS.item, 1);
      UI.toast(`Bônus diário completo! +${DAILY_BONUS.gold} ouro, +${DAILY_BONUS.xp} XP e 1 Chave de Tesouro.`, 'good');
      SFX.play('level');
      FX.pillar(p.pos, '#ffe08a', 12, 1.2, 1.2);
    }
    UI.refreshHUD();
    return true;
  },
  onKill(key) {
    if (!this.ready || !gameState.player) return;
    for (const t of this.daily.tasks) {
      if (t.type !== 'kill' || t.claimed || t.have >= t.need) continue;
      if (t.target === key) {
        t.have++;
        if (t.have >= t.need) UI.toast(`Diário pronto: <b>${esc(t.title)}</b>.`, 'quest');
      }
    }
  },
  onCollect(id, qty = 1) {
    if (!this.ready || !gameState.player) return;
    for (const t of this.daily.tasks) {
      if (t.type !== 'collect' || t.claimed || t.have >= t.need) continue;
      if (t.target === id) t.have = Math.min(t.need, t.have + qty);
    }
  },
  onChest() {
    if (!this.ready) return;
    for (const t of this.daily.tasks) {
      if (t.type === 'chest' && !t.claimed && t.have < t.need) t.have++;
    }
  },
  onVisit(poiId) {
    if (!this.ready) return;
    for (const t of this.daily.tasks) {
      if (t.type === 'visit' && !t.claimed && t.target === poiId) t.have = t.need;
    }
  },
  onTrade() {
    if (!this.ready) return;
    for (const t of this.daily.tasks) if (t.type === 'trade' && !t.claimed) t.have = t.need;
  },
  onCraft() {
    if (!this.ready) return;
    for (const t of this.daily.tasks) if (t.type === 'craft' && !t.claimed) t.have = t.need;
  },
  onBoss(key) {
    if (!this.ready) return;
    for (const t of this.daily.tasks) {
      if (t.type === 'boss' && !t.claimed && t.target === key) t.have = t.need;
    }
  },

  // ---------- CLIMA ----------
  changeWeather() {
    const r = gameState.player ? regionAt(gameState.player.pos.x, gameState.player.pos.z) : REGIONS.aurora;
    const bag = r.id === 'cinzas' ? ['ash', 'clear', 'cloudy', 'ash', 'storm']
      : r.id === 'cristal' ? ['fog', 'clear', 'cloudy', 'fog', 'rain']
        : r.id === 'sussurro' ? ['fog', 'rain', 'cloudy', 'clear', 'fog']
          : ['clear', 'clear', 'cloudy', 'rain', 'fog'];
    let id = pick(bag);
    if (id === this.weather.id) id = pick(bag.filter(x => x !== id).length ? bag.filter(x => x !== id) : bag);
    this.weather.id = id;
    this.weather.timer = 65 + Math.random() * 75;
    const w = this.weatherDef();
    if (gameState.player) UI.toast(`Clima: <b>${w.icon} ${w.name}</b> — ${w.desc}`, '');
    SFX.play(id === 'storm' ? 'roar' : 'wind');
  },
  updateWeather(dt) {
    this.weather.timer -= dt;
    if (this.weather.timer <= 0) this.changeWeather();
    if (this.weather.flash > 0) this.weather.flash -= dt;
    if (this.weather.id === 'storm') {
      this.weather.nextFlash -= dt;
      if (this.weather.nextFlash <= 0) {
        this.weather.nextFlash = 3 + Math.random() * 6;
        this.weather.flash = .14;
        if (gameState.player) SFX.play('roar');
      }
    }
  },
  buildWeatherFX() {
    const N = 650;
    const arr = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      arr[i * 3] = (Math.random() - .5) * 60;
      arr[i * 3 + 1] = Math.random() * 34;
      arr[i * 3 + 2] = (Math.random() - .5) * 60;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color: 0xbfe6ff, size: .13, transparent: true, opacity: .62, depthWrite: false, sizeAttenuation: true });
    this.rain = new THREE.Points(geo, mat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    ENGINE.scene.add(this.rain);
  },
  updateWeatherFX(dt) {
    if (!this.rain) return;
    const w = this.weatherDef();
    const active = w.rain > 0;
    this.rain.visible = active;
    if (!active) return;
    const p = gameState.player;
    if (p) this.rain.position.set(p.pos.x, p.pos.y, p.pos.z);
    this.rain.material.color.set(w.id === 'ash' ? '#d8a57a' : '#bfe6ff');
    this.rain.material.size = w.id === 'ash' ? .1 : .13;
    this.rain.material.opacity = w.id === 'ash' ? .42 : .58;
    const pos = this.rain.geometry.attributes.position;
    const speed = w.id === 'ash' ? 2.2 : 19;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - speed * dt;
      let x = pos.getX(i) + (w.id === 'ash' ? Math.sin(gameState.time * .7 + i) * .08 : .3) * dt;
      if (y < -2) { y = 30 + Math.random() * 6; x = (Math.random() - .5) * 60; pos.setZ(i, (Math.random() - .5) * 60); }
      pos.setY(i, y); pos.setX(i, x);
    }
    pos.needsUpdate = true;
  },
  applyEnvironment(dt) {
    if (!this.ready || !ENGINE.scene) return;
    const w = this.weatherDef();
    const day = this.daylight();
    const night = 1 - day;
    const p = gameState.player;
    const region = p ? regionAt(p.pos.x, p.pos.z) : REGIONS.aurora;
    const k = 1 - Math.exp(-dt * 1.4);

    // Cor do horizonte/neblina: bioma + clima + noite.
    const regionColor = this._c1.set(region.fog);
    const weatherColor = this._c2.set(w.color);
    regionColor.lerp(weatherColor, w.rain > 0 ? .55 : .28);
    const nightColor = this._c3.set('#0a1024');
    regionColor.lerp(nightColor, night * .62);
    if (ENGINE.scene.fog) {
      ENGINE.scene.fog.color.lerp(regionColor, k);
      ENGINE.scene.fog.near = lerp(ENGINE.scene.fog.near, w.fog[0], k);
      ENGINE.scene.fog.far = lerp(ENGINE.scene.fog.far, w.fog[1] * (.72 + .28 * day), k);
    }
    if (ENGINE.scene.background) ENGINE.scene.background.lerp(regionColor, k * .8);

    // Céu: azul de dia, violeta profundo à noite.
    if (ENGINE.sky) {
      const top = this._c1.set('#4d8fc4').lerp(this._c2.set('#0b1026'), night * .88);
      top.lerp(this._c3.set(w.color), .18);
      const bottom = this._c1.set('#ffe0b3').lerp(this._c2.set('#1a2440'), night * .9);
      bottom.lerp(this._c3.set(w.color), .25);
      ENGINE.sky.material.uniforms.top.value.lerp(top, k * .7);
      ENGINE.sky.material.uniforms.bottom.value.lerp(bottom, k * .7);
    }

    // Luzes.
    const flash = this.weather.flash > 0 ? .8 : 0;
    if (ENGINE.sun) {
      ENGINE.sun.intensity = lerp(ENGINE.sun.intensity, (2.15 * w.light) * (.22 + .78 * day) + flash, k * 2);
      const sunCol = this._c1.set('#8ea7ff').lerp(this._c2.set('#fff1cf'), day);
      ENGINE.sun.color.lerp(sunCol, k);
    }
    if (ENGINE.hemi) ENGINE.hemi.intensity = lerp(ENGINE.hemi.intensity, (.38 + 1.25 * day) * w.light + flash * .5, k * 2);
    if (ENGINE.ambient) ENGINE.ambient.intensity = lerp(ENGINE.ambient.intensity, .12 + .2 * day + flash * .4, k * 2);
    if (ENGINE.stars) ENGINE.stars.material.opacity = lerp(ENGINE.stars.material.opacity, night * .85 * (w.rain > 0 ? .25 : 1), k * 2);
    if (ENGINE.renderer) ENGINE.renderer.toneMappingExposure = lerp(ENGINE.renderer.toneMappingExposure, .92 + day * .22 + flash * .25, k * 2);
    for (const c of ENGINE.clouds) c.material.opacity = lerp(c.material.opacity, .16 + w.rain * .2 + night * .08, k);
  },

  // ---------- EVENTOS NOTURNOS ----------
  updateNightEvents() {
    const night = this.isNight();
    const day = this.dayIndex();
    if (night && this.events.nightDay !== day) {
      this.events.nightDay = day;
      const market = day % 2 === 0;
      this.events.nightMarket = market;
      this.events.invasion = !market;
      if (market) {
        UI.toast('<b>Mercado Noturno</b> — mercadores viajantes oferecem 15% de desconto enquanto a noite durar.', 'quest');
        SFX.play('quest');
      } else {
        UI.toast('<b>Invasão Noturna!</b> Criaturas sombrias avançam sobre as estradas.', 'bad');
        SFX.play('roar');
        this.spawnInvasion();
      }
    }
    if (!night) { this.events.nightMarket = false; this.events.invasion = false; }
  },
  spawnInvasion() {
    const p = gameState.player; if (!p) return;
    const region = regionAt(p.pos.x, p.pos.z);
    let spawned = 0;
    for (let i = 0; i < 5; i++) {
      let pos = null;
      for (let tries = 0; tries < 10; tries++) {
        const a = Math.random() * TAU, r = 17 + Math.random() * 15;
        const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r;
        if (Math.hypot(x, z) > 442 || WORLD.nearPlace(x, z, 8)) continue;
        pos = { x, z }; break;
      }
      if (!pos) continue;
      const key = pick(region.monsters);
      const e = Enemies.spawn(key, region.level[1] + 2, pos);
      if (e) { spawned++; FX.runeCircle(new THREE.Vector3(pos.x, terrainHeight(pos.x, pos.z), pos.z), '#c3b6ff', 2.4, .8); }
    }
    if (spawned) UI.toast(`${spawned} criaturas invadiram a região.`, 'bad');
  },

  // ---------- BAÚS ----------
  buildChests() {
    for (const spot of CHEST_SPOTS) {
      const x = spot.pos[0], z = spot.pos[1];
      const y = terrainHeight(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = Math.atan2(-x, -z);
      const base = boxM(1.15, .62, .78, '#6b4a2a', 0, .31, 0); g.add(base);
      const trim = boxM(1.22, .12, .84, '#b08a58', 0, .58, 0); g.add(trim);
      const lid = new THREE.Group(); lid.position.set(0, .62, -.39); g.add(lid);
      const lidMesh = boxM(1.18, .32, .8, '#8a5a32', 0, .16, .4); lid.add(lidMesh);
      const band = boxM(1.24, .06, .84, '#d9b45c', 0, .3, .4); lid.add(band);
      const lock = boxM(.2, .24, .1, '#ffd27a', 0, .52, .82); g.add(lock);
      const glow = glowSprite('#ffd27a', 2.2, .55); glow.position.y = .95; g.add(glow);
      WORLD.group.add(g);
      const it = {
        type: 'chest', name: spot.name, sub: 'Baú ' + (spot.locked ? 'trancado' : 'perdido') + ' · ' + (REGIONS[spot.region]?.name || 'Aurélia'),
        pos: new THREE.Vector3(x, y, z), radius: 2.9, chest: spot, model: g, lid, glow, baseY: y,
      };
      WORLD.interactables.push(it);
      this.chestMeshes.push(it);
      WORLD.colliders.push({ x, z, r: .8 });
    }
    this.refreshChestVisuals();
  },
  chestOpenedToday(it) { return this.chests[it.chest.id] === this.dayIndex(); },
  refreshChestVisuals() {
    for (const it of this.chestMeshes) {
      const opened = this.chestOpenedToday(it);
      it.opened = opened;
      if (it.lid) it.lid.rotation.x = opened ? -1.12 : 0;
      if (it.glow) { it.glow.visible = !opened; it.glow.material.opacity = opened ? 0 : .55; }
      it.sub = 'Baú ' + (it.chest.locked ? 'trancado' : 'perdido') + ' · ' + (REGIONS[it.chest.region]?.name || 'Aurélia') + (opened ? ' · saqueado hoje' : '');
    }
  },
  openChest(it) {
    const p = gameState.player; if (!p || !it?.chest) return false;
    if (this.chestOpenedToday(it)) { UI.toast('Este baú já foi saqueado hoje. Volte amanhã.', ''); SFX.play('blocked'); return false; }
    if (it.chest.locked) {
      if (!p.hasItem('chave_tesouro')) { UI.toast('Baú trancado: requer <b>Chave de Tesouro</b>.', 'bad'); SFX.play('blocked'); return false; }
      p.removeItem('chave_tesouro', 1);
      UI.toast('A Chave de Tesouro range na fechadura.', '');
    }
    const tier = it.chest.tier || 1;
    const gold = Math.round((26 + tier * 26) * (1 + Math.random() * .6) * (1 + p.level * .05));
    p.addGold(gold);
    const loot = CHEST_LOOT[tier] || CHEST_LOOT[1];
    const picks = 2 + tier;
    for (let i = 0; i < picks; i++) {
      const id = pick(loot);
      const qty = ITEMS[id]?.stack ? 1 + Math.floor(Math.random() * (1 + tier)) : 1;
      p.addItem(id, qty);
    }
    if (Math.random() < .06 + tier * .05) {
      const rare = pick(CHEST_RARE);
      p.addItem(rare, 1);
      UI.toast(`Item raro do baú: <b style="color:${rarityColor(ITEMS[rare])}">${esc(ITEMS[rare].name)}</b>!`, 'good');
      SFX.play('level');
    }
    this.chests[it.chest.id] = this.dayIndex();
    this.refreshChestVisuals();
    FX.burst(it.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#ffd27a', 22, 5, .14, .9, -2);
    FX.pillar(it.pos, '#ffd27a', 6, .7, .6);
    SFX.play('coin');
    UI.toast(`Baú aberto: +${gold} ouro e ${picks} itens.`, 'good');
    this.onChest();
    UI.refreshHUD();
    return true;
  },
  nearestChest() {
    const p = gameState.player; if (!p) return null;
    let best = null, bd = Infinity;
    for (const it of this.chestMeshes) {
      const d = dist2D(p.pos.x, p.pos.z, it.pos.x, it.pos.z);
      if (d < bd) { bd = d; best = it; }
    }
    return best ? { chest: best, dist: bd } : null;
  },

  // ---------- MERCADORES VIAJANTES ----------
  buildTravelers() {
    for (const t of TRAVELER_DATA) {
      const model = makeNPCModel('merchant', t.color);
      const glow = glowSprite(t.color, 2.6, .45); glow.position.y = 2.2; model.add(glow);
      WORLD.group.add(model);
      const npc = {
        type: 'traveler', name: t.name, sub: t.title, role: 'merchant', traveler: t,
        pos: new THREE.Vector3(), model, height: model.userData.height || 1.9, radius: 3.4,
        label: t.name, village: VILLAGES[t.route[0]],
      };
      this.travelers.push(npc);
      WORLD.interactables.push(npc);
      WORLD.npcs.push(npc);
      this.placeTraveler(npc, gameState.time);
    }
  },
  placeTraveler(npc, time) {
    const t = npc.traveler;
    const route = t.route;
    const segDur = 38, dwell = 20;
    const total = route.length * (segDur + dwell);
    let phase = (time + (t.startIdx || 0) * (segDur + dwell) + (t.angleShift || 0) * 7) % total;
    if (phase < 0) phase += total;
    const idx = Math.floor(phase / (segDur + dwell));
    const local = phase % (segDur + dwell);
    const a = VILLAGES[route[idx]];
    const b = VILLAGES[route[(idx + 1) % route.length]];
    let x, z, traveling = false, village = a;
    if (local < segDur) {
      const k = smoothstep(0, 1, local / segDur);
      x = lerp(a.pos[0], b.pos[0], k);
      z = lerp(a.pos[1], b.pos[1], k);
      const dx = b.pos[0] - a.pos[0], dz = b.pos[1] - a.pos[1], len = Math.hypot(dx, dz) || 1;
      const off = 3.2 + (t.angleShift || 0) * 1.6;
      x += -dz / len * off; z += dx / len * off;
      traveling = true;
      village = k < .5 ? a : b;
    } else {
      const ang = idx * 2.1 + (t.angleShift || 0);
      x = b.pos[0] + Math.cos(ang) * 7.5;
      z = b.pos[1] + Math.sin(ang) * 7.5;
      village = b;
    }
    const y = terrainHeight(x, z);
    npc.pos.set(x, y, z);
    npc.model.position.set(x, y, z);
    npc.village = village;
    npc.traveling = traveling;
    npc.sub = t.title + (traveling ? ' · em viagem' : ' · ' + village.name);
    return { x, z, traveling, village };
  },
  updateTravelers(dt) {
    const p = gameState.player;
    for (const npc of this.travelers) {
      this.placeTraveler(npc, gameState.time);
      if (p && !p.dead) {
        const d = dist2D(p.pos.x, p.pos.z, npc.pos.x, npc.pos.z);
        if (d < 8) {
          const want = Math.atan2(p.pos.x - npc.pos.x, p.pos.z - npc.pos.z);
          npc.model.rotation.y = angleLerp(npc.model.rotation.y, want, 1 - Math.exp(-dt * 3));
        } else if (npc.traveling) {
          npc.model.rotation.y = angleLerp(npc.model.rotation.y, Math.atan2(npc.pos.x, npc.pos.z), 1 - Math.exp(-dt * 2));
        }
      }
      animateModel(npc.model, gameState.time, npc.traveling ? 3 : 0, 0);
    }
  },
  travelerStock(t) {
    const rnd = rng(this.dayIndex() * 97 + t.id.length * 31 + (t.startIdx || 0) * 13 + 5);
    const rotating = TRAVELER_ROTATING.slice();
    for (let i = rotating.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rotating[i], rotating[j]] = [rotating[j], rotating[i]]; }
    const ids = TRAVELER_BASE_GOODS.concat(rotating.slice(0, 3));
    return ids.filter((id, i) => ids.indexOf(id) === i && ITEMS[id]);
  },
  travelerPrice(t, itemId) {
    const it = ITEMS[itemId]; if (!it) return 0;
    const discount = this.nightMarketDiscount();
    return Math.max(1, Math.round((it.price || 5) * (1 - discount)));
  },
  nearestTraveler() {
    const p = gameState.player; if (!p) return null;
    let best = null, bd = Infinity;
    for (const t of this.travelers) {
      const d = dist2D(p.pos.x, p.pos.z, t.pos.x, t.pos.z);
      if (d < bd) { bd = d; best = t; }
    }
    return best ? { traveler: best, dist: bd } : null;
  },

  // ---------- LOOP ----------
  update(dt) {
    if (!this.ready || !gameState.player) return;
    const day = this.dayIndex();
    if (this.daily.day !== day) {
      this.rollDaily(day);
      this.refreshChestVisuals();
    }
    this.updateWeather(dt);
    this.updateNightEvents();
    this.updateTravelers(dt);
    this.updateWeatherFX(dt);
    this.applyEnvironment(dt);
    // brilho suave dos baús fechados
    for (const it of this.chestMeshes) {
      if (!it.opened && it.glow) it.glow.material.opacity = .42 + Math.sin(gameState.time * 2 + it.pos.x) * .16;
    }
  },
};
