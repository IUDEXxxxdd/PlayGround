// Persistência local (localStorage) + regras de progressão e melhorias.
import {
  SAVE_KEY,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  WEAPONS,
  ABILITIES,
  UPGRADE_MAP,
  UPGRADES,
  applyXP,
  xpForLevel,
  MAX_LEVEL,
} from '../config.js';
import { emit, clamp } from '../utils.js';
import { CHAPTERS, getChapter } from '../campaign.js';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function clampInt(value, min, max, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeProfile(raw) {
  const base = clone(DEFAULT_PROFILE);
  if (!raw || typeof raw !== 'object') return base;

  base.callsign = typeof raw.callsign === 'string' && raw.callsign.trim() ? raw.callsign.trim().slice(0, 18) : base.callsign;
  base.level = clampInt(raw.level, 1, MAX_LEVEL, 1);
  base.xp = Math.max(0, Number.isFinite(Number(raw.xp)) ? Number(raw.xp) : 0);
  if (base.level >= MAX_LEVEL) base.xp = Math.min(base.xp, xpForLevel(MAX_LEVEL));
  base.crystals = Math.max(0, Math.round(Number.isFinite(Number(raw.crystals)) ? Number(raw.crystals) : base.crystals));

  // Melhorias
  if (raw.upgrades && typeof raw.upgrades === 'object') {
    for (const up of UPGRADES) {
      const lvl = clampInt(raw.upgrades[up.id], 0, up.max, 0);
      if (lvl > 0) base.upgrades[up.id] = lvl;
    }
  }

  // Arma selecionada
  if (typeof raw.selectedWeapon === 'string' && WEAPONS[raw.selectedWeapon] && WEAPONS[raw.selectedWeapon].unlockLevel <= base.level) {
    base.selectedWeapon = raw.selectedWeapon;
  }

  // Configurações
  if (raw.settings && typeof raw.settings === 'object') {
    const s = raw.settings;
    const d = DEFAULT_SETTINGS;
    base.settings.sensitivity = clamp(Number.isFinite(Number(s.sensitivity)) ? Number(s.sensitivity) : d.sensitivity, 0.25, 2.5);
    base.settings.fov = clamp(Number.isFinite(Number(s.fov)) ? Number(s.fov) : d.fov, 65, 100);
    base.settings.volume = clamp(Number.isFinite(Number(s.volume)) ? Number(s.volume) : d.volume, 0, 1);
    base.settings.music = clamp(Number.isFinite(Number(s.music)) ? Number(s.music) : d.music, 0, 1);
    base.settings.sfx = clamp(Number.isFinite(Number(s.sfx)) ? Number(s.sfx) : d.sfx, 0, 1);
    base.settings.invertY = Boolean(s.invertY);
    base.settings.quality = ['baixa', 'media', 'alta'].includes(s.quality) ? s.quality : d.quality;
    base.settings.showFps = Boolean(s.showFps);
    base.settings.screenShake = s.screenShake !== undefined ? Boolean(s.screenShake) : d.screenShake;
  }

  // Estatísticas
  if (raw.stats && typeof raw.stats === 'object') {
    for (const key of Object.keys(base.stats)) {
      const value = Number(raw.stats[key]);
      base.stats[key] = Number.isFinite(value) && value > 0 ? value : 0;
    }
  }

  if (raw.unlockedSeen && typeof raw.unlockedSeen === 'object') {
    for (const key of Object.keys(base.unlockedSeen)) base.unlockedSeen[key] = Boolean(raw.unlockedSeen[key]);
  }
  base.tipsSeen = clampInt(raw.tipsSeen, 0, 9999, 0);

  // Campanha "Protocolo Aurora": capítulos desbloqueados e concluídos.
  if (raw.campaign && typeof raw.campaign === 'object') {
    const c = raw.campaign;
    base.campaign.unlocked = clampInt(c.unlocked, 1, CHAPTERS.length, 1);
    if (c.cleared && typeof c.cleared === 'object') {
      for (const ch of CHAPTERS) {
        if (c.cleared[ch.id] === true) {
          base.campaign.cleared[ch.id] = true;
          // Um capítulo concluído garante o próximo desbloqueado.
          const next = Math.min(CHAPTERS.length, ch.index + 1);
          if (next > base.campaign.unlocked) base.campaign.unlocked = next;
        }
      }
    }
  }
  return base;
}

export class SaveStore {
  constructor() {
    this.available = true;
    this.profile = this._load();
    this.lastSavedAt = 0;
  }

  _load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return clone(DEFAULT_PROFILE);
      return sanitizeProfile(JSON.parse(raw));
    } catch (error) {
      console.warn('[Aurora Zero] Save corrompido ou indisponível; iniciando perfil novo.', error);
      return clone(DEFAULT_PROFILE);
    }
  }

  save(immediate = true) {
    if (!this.available) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.profile));
      this.lastSavedAt = Date.now();
    } catch (error) {
      this.available = false;
      console.warn('[Aurora Zero] Não foi possível salvar localmente.', error);
    }
  }

  emitChange() {
    this.save();
    emit('profile:changed', { profile: this.profile });
  }

  // ---- Progressão ---------------------------------------------------------
  upgradeLevel(id) {
    return this.profile.upgrades[id] || 0;
  }

  isWeaponUnlocked(id) {
    const w = WEAPONS[id];
    return Boolean(w && this.profile.level >= w.unlockLevel);
  }

  isAbilityUnlocked(id) {
    const a = ABILITIES[id];
    return Boolean(a && this.profile.level >= a.unlockLevel);
  }

  unlockedWeaponIds() {
    return Object.values(WEAPONS)
      .filter((w) => this.profile.level >= w.unlockLevel)
      .sort((a, b) => a.order - b.order)
      .map((w) => w.id);
  }

  selectWeapon(id) {
    if (!this.isWeaponUnlocked(id)) return false;
    this.profile.selectedWeapon = id;
    this.emitChange();
    return true;
  }

  addCrystals(amount) {
    this.profile.crystals = Math.max(0, this.profile.crystals + Math.round(amount));
    this.emitChange();
  }

  purchaseUpgrade(id) {
    const upgrade = UPGRADE_MAP[id];
    if (!upgrade) return { ok: false, reason: 'Melhoria inexistente.' };
    const current = this.upgradeLevel(id);
    if (current >= upgrade.max) return { ok: false, reason: 'Nível máximo atingido.' };
    const cost = upgrade.costs[current];
    if (this.profile.crystals < cost) return { ok: false, reason: 'Cristais insuficientes.' };
    this.profile.crystals -= cost;
    this.profile.upgrades[id] = current + 1;
    this.emitChange();
    return { ok: true, upgrade, level: current + 1, cost };
  }

  /** Registra o resultado de uma expedição e devolve um resumo das recompensas. */
  commitRun(run, meta = {}) {
    const p = this.profile;
    const beforeLevel = p.level;
    const xpGain = Math.max(0, Math.round(run.xpEarned || 0));
    const crystalGain = Math.max(0, Math.round(run.crystalsEarned || 0));

    const xpResult = applyXP(p.level, p.xp, xpGain);
    const levelBefore = p.level;
    p.level = xpResult.level;
    p.xp = xpResult.xp;

    const previouslyUnlocked = new Set([
      ...Object.values(WEAPONS).filter((w) => levelBefore >= w.unlockLevel).map((w) => w.id),
      ...Object.values(ABILITIES).filter((a) => levelBefore >= a.unlockLevel).map((a) => a.id),
    ]);
    const newlyUnlocked = [];
    for (const w of Object.values(WEAPONS)) {
      if (p.level >= w.unlockLevel && !previouslyUnlocked.has(w.id)) {
        newlyUnlocked.push({ kind: 'weapon', id: w.id, name: w.name, slot: w.slot });
      }
    }
    for (const a of Object.values(ABILITIES)) {
      if (p.level >= a.unlockLevel && !previouslyUnlocked.has(a.id)) {
        newlyUnlocked.push({ kind: 'ability', id: a.id, name: a.name, key: a.key });
      }
    }

    if (!p.campaign || typeof p.campaign !== 'object') p.campaign = { unlocked: 1, cleared: {} };
    if (!p.campaign.cleared || typeof p.campaign.cleared !== 'object') p.campaign.cleared = {};
    let chapter = null;
    if (meta.chapterId && meta.victory) {
      const ch = getChapter(meta.chapterId);
      if (ch) {
        const c = p.campaign;
        const firstClear = !c.cleared[ch.id];
        c.cleared[ch.id] = true;
        let unlockedNext = null;
        const next = CHAPTERS.find((item) => item.index === ch.index + 1);
        if (next && c.unlocked < next.index) {
          c.unlocked = next.index;
          unlockedNext = next.index;
        }
        c.unlocked = clampInt(c.unlocked, 1, CHAPTERS.length, 1);
        const campaignCompleted = CHAPTERS.every((item) => c.cleared[item.id] === true);
        chapter = {
          chapterId: ch.id,
          index: ch.index,
          title: ch.title,
          firstClear,
          unlockedNext,
          unlocked: c.unlocked,
          campaignCompleted,
        };
      }
    }

    p.crystals += crystalGain;
    const stats = p.stats;
    stats.matches += 1;
    stats.kills += Math.max(0, Math.round(run.kills || 0));
    stats.bosses += Math.max(0, Math.round(run.bossKills || 0));
    stats.bestWave = Math.max(stats.bestWave, Math.round(run.wave || 0));
    stats.bestScore = Math.max(stats.bestScore, Math.round(run.score || 0));
    stats.playtimeSec += Math.max(0, Math.round(run.time || 0));
    stats.totalXp += xpGain;
    stats.totalCrystals += crystalGain;
    stats.wavesCleared += Math.max(0, Math.round(run.wavesCleared || 0));
    stats.headshots += Math.max(0, Math.round(run.headshots || 0));

    this.save();
    emit('profile:changed', { profile: p });

    return {
      beforeLevel,
      afterLevel: p.level,
      levelsGained: xpResult.gained,
      levelBefore,
      levelAfter: p.level,
      xpGain,
      crystalGain,
      newlyUnlocked,
      xpRemaining: p.xp,
      chapter,
    };
  }

  updateSettings(patch) {
    Object.assign(this.profile.settings, patch);
    this.save();
    emit('settings:changed', { settings: this.profile.settings });
  }

  resetAll() {
    this.profile = clone(DEFAULT_PROFILE);
    this.emitChange();
  }

  markUnlockSeen(key) {
    if (key in this.profile.unlockedSeen) {
      this.profile.unlockedSeen[key] = true;
      this.save();
    }
  }
}

// ---------------------------------------------------------------------------
// Estatísticas derivadas (aplicadas no início de cada expedição)
// ---------------------------------------------------------------------------
export function getLoadoutStats(profile) {
  const lvl = (id) => profile.upgrades[id] || 0;
  const vitality = lvl('vitality');
  const shield = lvl('shield');
  const stamina = lvl('stamina');
  const mobility = lvl('mobility');
  const wall = lvl('wall');
  const nova = lvl('nova');

  const result = {
    hpMax: 100 + vitality * 20,
    shieldMax: 50 + shield * 15,
    shieldDelay: Math.max(2.4, 5.2 - shield * 0.45),
    shieldRegen: 14 + shield * 3,
    staminaMax: 100 + stamina * 18,
    sprintDrain: 16 * (1 - stamina * 0.055),
    speedMult: 1 + mobility * 0.035,
    jumpMult: 1 + mobility * 0.02,
    slideMult: 1 + stamina * 0.04,
    wall: {
      cooldown: Math.max(6.4, ABILITIES.wall.cooldown - wall * 0.8),
      charges: ABILITIES.wall.maxCharges,
      duration: ABILITIES.wall.duration + wall * 2,
      hp: ABILITIES.wall.hp * (1 + wall * 0.25),
    },
    nova: {
      cooldown: Math.max(11, ABILITIES.nova.cooldown - nova * 1.5),
      radius: ABILITIES.nova.radius + nova * 0.8,
      damage: ABILITIES.nova.damage * (1 + nova * 0.15),
      freeze: ABILITIES.nova.freeze + nova * 0.25,
    },
    weapon: {},
  };

  for (const id of Object.keys(WEAPONS)) {
    const w = WEAPONS[id];
    const m = lvl(`mastery_${id}`);
    result.weapon[id] = {
      damageMult: 1 + m * 0.12,
      reloadMult: Math.max(0.62, 1 - m * 0.08),
      mag: w.mag,
    };
  }
  return result;
}

/** Lista de desbloqueios futuros (para o painel de próximo desbloqueio). */
export function getNextUnlock(profile) {
  const all = [
    ...Object.values(WEAPONS).map((w) => ({ kind: 'weapon', id: w.id, name: w.name, level: w.unlockLevel, role: w.role, color: w.color })),
    ...Object.values(ABILITIES).map((a) => ({ kind: 'ability', id: a.id, name: a.name, level: a.unlockLevel, role: 'Habilidade elemental', color: a.color })),
  ]
    .filter((x) => x.level > profile.level)
    .sort((a, b) => a.level - b.level);
  return all[0] || null;
}

export function getUnlockTimeline() {
  const items = [
    ...Object.values(WEAPONS).map((w) => ({ kind: 'weapon', id: w.id, name: w.name, role: w.role, level: w.unlockLevel, color: w.color, desc: w.tagline })),
    ...Object.values(ABILITIES).map((a) => ({ kind: 'ability', id: a.id, name: a.name, role: 'Habilidade · Tecla ' + a.key, level: a.unlockLevel, color: a.color, desc: a.description })),
  ];
  return items.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}
