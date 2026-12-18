// ===== ECLIPSE: SISTEMAS DE MISSÃO, GUILDA, LOJA, CRAFTING E SAVE =====
let QUEST_SEQ = 1;
const GUILD_RANKS = [
  { min: 0, name: 'Iniciado' }, { min: 10, name: 'Adepto' }, { min: 30, name: 'Guardião' }, { min: 60, name: 'Mestre' },
];
function guildRank(rep) { let r = GUILD_RANKS[0]; for (const g of GUILD_RANKS) if (rep >= g.min) r = g; return r; }

const SYS = {
  offers: {},
  newGame(classId, name) {
    if (gameState.player) { try { disposeModel(gameState.player.model); } catch (e) { } }
    Enemies.reset(); Projectiles.clear(); Pickups.clear(); FX.clear(); Timers.clear();
    gameState.player = new Player(classId, name);
    gameState.phase = 'play';
    gameState.paused = false;
    gameState.started = true;
    gameState.time = 0;
    gameState.walked = 0;
    gameState.tutorial = { move: false, attack: false, skill: false, talk: false, quest: false };
    gameState.tutorialDone = false;
    gameState.player.pos.set(34, terrainHeight(34, 122), 122);
    gameState.player.model.position.copy(gameState.player.pos);
    WORLD.setWaypoint(null);
    Enemies.populateStart();
    if (typeof LIVING !== 'undefined' && LIVING.ready) LIVING.reset(false);
    ENGINE.yaw = Math.PI; ENGINE.pitch = .36; ENGINE.dist = ENGINE.targetDist = 7.4;
    ENGINE.camPos.set(0, 0, 0);
    ENGINE.updateCamera(0, true);
    this.save();
    return gameState.player;
  },
  flag(id) {
    if (!gameState.tutorial || gameState.tutorial[id]) return;
    gameState.tutorial[id] = true;
    UI.refreshTutorial();
    if (TUTORIAL_STEPS.every(s => gameState.tutorial[s.id])) {
      gameState.tutorialDone = true;
      Timers.after(1.2, () => { UI.refreshTutorial(); UI.toast('Tutorial concluído. Boa sorte, andarilho!', 'quest'); });
    }
  },

  // ---------- MISSÕES ----------
  makeQuest(guildId, kind, level) {
    const pool = QUEST_POOLS[guildId]; if (!pool) return null;
    const list = kind === 'collect' ? pool.collect : pool.kill;
    const entry = pick(list);
    const [target, baseNeed, title, desc] = entry;
    const need = Math.max(2, Math.round(baseNeed * (1 + level * .06)));
    return {
      id: 'q' + (QUEST_SEQ++),
      guild: guildId, type: kind, target, need, have: 0,
      title, desc,
      rewards: { xp: Math.round(50 + level * 20 + need * 5), gold: Math.round(30 + level * 7 + need * 3), rep: 10 + Math.floor(need / 3) },
      accepted: false, completed: false,
    };
  },
  getOffers(guildId) {
    if (!this.offers[guildId]) {
      const lv = gameState.player?.level || 1;
      const used = new Set();
      const makeUnique = kind => {
        for (let i = 0; i < 16; i++) {
          const q = this.makeQuest(guildId, kind, lv);
          if (q && !used.has(q.title)) { used.add(q.title); return q; }
        }
        return this.makeQuest(guildId, kind, lv);
      };
      this.offers[guildId] = [makeUnique('kill'), makeUnique('kill'), makeUnique('collect')].filter(Boolean);
    }
    return this.offers[guildId];
  },
  refreshOffers(guildId) { this.offers[guildId] = null; return this.getOffers(guildId); },
  acceptQuest(q) {
    const p = gameState.player;
    if (p.quests.length >= 4) { UI.toast('Você já tem 4 missões ativas.', 'bad'); return false; }
    if (p.quests.find(x => x.title === q.title)) { UI.toast('Você já aceitou esta missão.', 'bad'); return false; }
    const copy = JSON.parse(JSON.stringify(q));
    copy.have = q.type === 'collect' ? Math.min(copy.need, p.countItem(q.target)) : 0;
    copy.accepted = true;
    p.quests.push(copy);
    this.flag('quest');
    UI.toast(`Missão aceita: <b>${q.title}</b>`, 'quest');
    SFX.play('quest');
    UI.refreshHUD();
    return true;
  },
  onKill(key) {
    const p = gameState.player; if (!p) return;
    for (const q of p.quests) {
      if (q.completed) continue;
      if (q.type === 'kill' && q.target === key) {
        q.have = Math.min(q.need, q.have + 1);
        if (q.have >= q.need) { q.completed = true; UI.toast(`Missão pronta: <b>${q.title}</b> — volte ao quadro.`, 'quest'); SFX.play('quest'); }
        UI.refreshHUD();
      }
    }
    if (typeof LIVING !== 'undefined') LIVING.onKill(key);
  },
  onCollect(id, qty) {
    const p = gameState.player; if (!p) return;
    for (const q of p.quests) {
      if (q.completed) continue;
      if (q.type === 'collect' && q.target === id) {
        q.have = Math.min(q.need, q.have + qty);
        if (q.have >= q.need) { q.completed = true; UI.toast(`Missão pronta: <b>${q.title}</b> — volte ao quadro.`, 'quest'); SFX.play('quest'); }
        UI.refreshHUD();
      }
    }
    if (typeof LIVING !== 'undefined') LIVING.onCollect(id, qty);
  },
  turnIn(q) {
    const p = gameState.player;
    if (!q.completed && q.have < q.need) return false;
    if (q.type === 'collect') {
      if (p.countItem(q.target) < q.need) { UI.toast('Você não tem todos os materiais.', 'bad'); return false; }
      p.removeItem(q.target, q.need);
    }
    p.addXP(q.rewards.xp);
    p.addGold(q.rewards.gold);
    p.rep[q.guild] = (p.rep[q.guild] || 0) + q.rewards.rep;
    p.stats.quests++;
    p.quests.splice(p.quests.indexOf(q), 1);
    UI.toast(`Missão completa: <b>${q.title}</b> +${q.rewards.gold} ouro +${q.rewards.rep} reputação.`, 'good');
    SFX.play('quest');
    UI.refreshHUD();
    return true;
  },
  abandon(q) {
    const p = gameState.player;
    const i = p.quests.indexOf(q); if (i >= 0) p.quests.splice(i, 1);
    UI.toast(`Missão abandonada: ${q.title}`, 'bad');
    UI.refreshHUD();
  },
  questTargetName(q) {
    if (q.type === 'collect') return ITEMS[q.target]?.name || q.target;
    return getMobDef(q.target)?.name || q.target;
  },

  // ---------- GUILDA ----------
  joinGuild(id) {
    const p = gameState.player; if (!p) return;
    if (p.guild === id) { UI.toast('Você já pertence a esta guilda.', 'bad'); return; }
    if (p.level < 2) { UI.toast('Alcance o nível 2 para ingressar em uma guilda.', 'bad'); return; }
    p.guild = id;
    p.recalc();
    UI.toast(`Bem-vindo à <b>${GUILDS[id].name}</b>! ${GUILDS[id].perk}`, 'good');
    SFX.play('quest');
    UI.refreshHUD();
  },
  addRep(guildId, n) {
    const p = gameState.player; p.rep[guildId] = (p.rep[guildId] || 0) + n;
  },
  onBoss(key) {
    const p = gameState.player; if (!p) return;
    const def = BOSSES[key]; if (!def) return;
    if (p.guild) {
      p.rep[p.guild] += 20;
      UI.toast(`+20 reputação com ${GUILDS[p.guild].name}.`, 'good');
    }
    p.addItem('poeira_estelar', 2);
    p.secretSeen = p.secretSeen || {};
    for (const poi of Object.values(POIS)) {
      if (!poi.secret || !poiUnlocked(poi) || p.secretSeen[poi.id]) continue;
      p.secretSeen[poi.id] = true;
      UI.toast(`<b>Segredo revelado:</b> ${poi.name} surgiu no mapa.`, 'quest');
      SFX.play('quest');
    }
    if (typeof LIVING !== 'undefined') LIVING.onBoss(key);
    UI.refreshHUD();
  },

  // ---------- LOJA / OFICINA ----------
  buyItem(id, priceOverride = null) {
    const p = gameState.player; const it = ITEMS[id];
    if (!it) return false;
    if (it.guild && p.guild !== it.guild) { UI.toast('Exclusivo da guilda ' + GUILDS[it.guild].short + '.', 'bad'); return false; }
    if (it.guild && (p.rep[it.guild] || 0) < (it.reqRep || 0)) { UI.toast(`Requer ${it.reqRep} de reputação.`, 'bad'); return false; }
    if (it.reqLevel && p.level < it.reqLevel) { UI.toast(`Requer nível ${it.reqLevel}.`, 'bad'); return false; }
    const price = priceOverride != null ? Math.max(1, Math.round(priceOverride)) : it.price;
    if (!p.spendGold(price)) { UI.toast('Ouro insuficiente.', 'bad'); SFX.play('blocked'); return false; }
    p.addItem(id, 1);
    UI.toast(`Comprou ${it.name} por ${price} ◈.`, 'good');
    SFX.play('coin');
    return true;
  },
  sellItem(id) {
    const p = gameState.player; const it = ITEMS[id];
    if (!it || it.type === 'weapon' && p.equip.weapon === id && !p.hasItem(id)) return false;
    if (!p.removeItem(id, 1)) return false;
    const price = Math.max(1, Math.floor((it.price || 5) * .35));
    p.addGold(price);
    UI.toast(`Vendeu ${it.name} por ${price} ouro.`, 'good');
    SFX.play('coin');
    return true;
  },
  canCraft(r) {
    const p = gameState.player;
    if (r.reqBoss && !(p.bossesDefeated && p.bossesDefeated[r.reqBoss])) return false;
    if (p.gold < (r.gold || 0)) return false;
    for (const [id, qty] of Object.entries(r.mats)) if (p.countItem(id) < qty) return false;
    return true;
  },
  craft(r) {
    const p = gameState.player;
    if (!this.canCraft(r)) { UI.toast('Materiais ou ouro insuficientes.', 'bad'); return false; }
    for (const [id, qty] of Object.entries(r.mats)) p.removeItem(id, qty);
    p.spendGold(r.gold || 0);
    p.addItem(r.out, r.qty || 1);
    if (typeof LIVING !== 'undefined') LIVING.onCraft();
    UI.toast(`Criou ${r.qty || 1}x ${ITEMS[r.out].name}.`, 'good');
    SFX.play('coin');
    return true;
  },
  buyMount(id) {
    const p = gameState.player; const m = MOUNTS[id];
    if (!m) return false;
    if (p.mounts.includes(id)) { p.activeMount = id; UI.toast(`${m.name} já é sua.`, 'good'); return true; }
    if (!p.spendGold(m.price)) { UI.toast('Ouro insuficiente.', 'bad'); return false; }
    p.mounts.push(id); p.activeMount = id;
    UI.toast(`Comprou ${m.name}! Pressione <b>H</b> para montar.`, 'good');
    SFX.play('mount');
    return true;
  },
  setMount(id) {
    const p = gameState.player;
    if (!p.mounts.includes(id)) return;
    if (p.mounted) p.toggleMount();
    p.activeMount = id;
    UI.toast(`Montaria ativa: ${MOUNTS[id].name}.`, 'good');
  },

  // ---------- SAVE / LOAD ----------
  hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  },
  save(silent = false) {
    const p = gameState.player; if (!p) return;
    try {
      const data = {
        v: 2, savedAt: Date.now(),
        name: p.name, classId: p.classId, level: p.level, xp: p.xp, gold: p.gold,
        hp: p.hp, mp: p.mp, awakening: p.awakening,
        equip: p.equip, inventory: p.inventory,
        quests: p.quests, guild: p.guild, rep: p.rep, mounts: p.mounts, activeMount: p.activeMount,
        discovered: p.discovered, bossesDefeated: p.bossesDefeated, stats: p.stats,
        talentPoints: p.talentPoints, skillPoints: p.skillPoints, talentRanks: p.talentRanks, skillRanks: p.skillRanks,
        secretSeen: p.secretSeen || {},
        pos: { x: p.pos.x, z: p.pos.z }, settings: gameState.settings, tutorial: gameState.tutorial,
        waypoint: WORLD.waypoint, time: gameState.time,
        living: typeof LIVING !== 'undefined' ? LIVING.saveData() : null,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      if (!silent) UI.toast('Jogo salvo.', 'good');
      gameState.lastSave = gameState.time;
      return true;
    } catch (e) { if (!silent) UI.toast('Não foi possível salvar (armazenamento indisponível).', 'bad'); return false; }
  },
  autosave(dt) {
    if (gameState.phase !== 'play') return;
    if (gameState.time - (gameState.lastSave || 0) > 30) this.save(true);
  },
  load() {
    let data;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { data = null; }
    if (!data) return false;
    try {
      Enemies.reset(); Projectiles.clear(); Pickups.clear(); FX.clear(); Timers.clear();
      gameState.player = new Player(data.classId, data.name);
      const p = gameState.player;
      Object.assign(p, {
        level: data.level || 1, xp: data.xp || 0, gold: data.gold || 0,
        equip: data.equip || p.equip, inventory: data.inventory || p.inventory,
        quests: (data.quests || []).map(q => Object.assign({ completed: false }, q)), guild: data.guild || null,
        rep: data.rep || { astral: 0, ferro: 0, veu: 0 }, mounts: data.mounts || [], activeMount: data.activeMount || null,
        discovered: data.discovered || {}, bossesDefeated: data.bossesDefeated || {}, stats: data.stats || p.stats,
        awakening: data.awakening || 0, dead: false,
        talentRanks: Object.assign({}, p.talentRanks, data.talentRanks || {}),
        skillRanks: Array.isArray(data.skillRanks) ? data.skillRanks.slice(0, 4) : p.skillRanks,
        secretSeen: data.secretSeen || {},
      });
      if (data.talentPoints == null) {
        const spent = Object.values(p.talentRanks).reduce((a, b) => a + (b || 0), 0);
        p.talentPoints = Math.max(0, p.level - spent);
      } else p.talentPoints = data.talentPoints;
      if (data.skillPoints == null) {
        const spent = p.skillRanks.reduce((a, b) => a + (b || 0), 0);
        p.skillPoints = Math.max(0, p.level - spent);
      } else p.skillPoints = data.skillPoints;
      p.recalc();
      p.hp = clamp(data.hp || p.maxHp, 1, p.maxHp);
      p.mp = clamp(data.mp || p.maxMp, 0, p.maxMp);
      const x = data.pos?.x ?? 34, z = data.pos?.z ?? 122;
      p.pos.set(x, terrainHeight(x, z), z);
      p.model.position.copy(p.pos); p.model.rotation.z = 0;
      gameState.settings = Object.assign({}, gameState.settings, data.settings || {});
      ENGINE.applyQuality();
      gameState.tutorial = data.tutorial || { move: false, attack: false, skill: false, talk: false, quest: false };
      gameState.tutorialDone = TUTORIAL_STEPS.every(s => gameState.tutorial[s.id]);
      gameState.time = data.time || 0;
      gameState.phase = 'play'; gameState.started = true; gameState.paused = false;
      ENGINE.yaw = Math.PI; ENGINE.pitch = .36;
      if (data.waypoint) WORLD.setWaypoint(data.waypoint.x, data.waypoint.z);
      if (typeof LIVING !== 'undefined' && LIVING.ready) LIVING.restore(data.living);
      ENGINE.updateCamera(0, true);
      Enemies.populateStart();
      gameState.lastSave = gameState.time;
      return true;
    } catch (e) { console.warn('Falha ao carregar save', e); return false; }
  },
  deleteSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } },
};
