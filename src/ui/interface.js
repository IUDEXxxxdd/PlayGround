// Interface: menus, HUD, loja, arsenal, progressão, códex, ajustes, pausa e resultados.
import {
  WEAPONS,
  WEAPON_ORDER,
  ABILITIES,
  ABILITY_ORDER,
  ENEMIES,
  ENEMY_CODEX_ORDER,
  UPGRADES,
  UPGRADE_MAP,
  UPGRADE_CATEGORIES,
  FIELD_TIPS,
  DEFAULT_SETTINGS,
  ARENA_RADIUS,
  xpProgress,
  MAX_LEVEL,
  xpForLevel,
} from '../config.js';
import { getNextUnlock, getUnlockTimeline } from '../core/save.js';
import {
  CHAPTERS,
  CHARACTERS,
  getChapter,
  getResumeChapterIndex,
  getDialogue,
} from '../campaign.js';
import { formatTime, formatNumber, escapeHTML, clamp } from '../utils.js';

const ICONS = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  weapon: '<path d="M3 9.5h13.5l2.5 2.5h2v3h-5.2l-2.1 4h-3.4l-1.4-4H3z"/><path d="M7 9.5V7h6v2.5"/>',
  shop: '<path d="M5 8h14l-1.2 11.5H6.2z"/><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z"/>',
  book: '<path d="M4 5.5c2.7-.9 5.4-.9 8 .5 2.6-1.4 5.3-1.4 8-.5v13c-2.7-.9-5.4-.9-8 .5-2.6-1.4-5.3-1.4-8-.5z"/><path d="M12 6v13"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M18.4 5.6l-1.9 1.9M7.5 16.5l-1.9 1.9"/>',
  back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  wall: '<path d="M4 19V8l4-3 4 3v11M12 19V8l4-3 4 3v11"/><path d="M4 12h16M8 8v11M16 8v11"/>',
  nova: '<circle cx="12" cy="12" r="2.8"/><path d="M12 3v3.2M12 17.8V21M3 12h3.2M17.8 12H21M5.6 5.6l2.3 2.3M16.1 16.1l2.3 2.3M18.4 5.6l-2.3 2.3M7.9 16.1l-2.3 2.3"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 7.8 4 4 0 0 1 19 10.5C19 15.6 12 20 12 20z"/>',
  shield: '<path d="M12 3.5l7 2.6v5.5c0 4.5-3.1 7.5-7 9-3.9-1.5-7-4.5-7-9V6.1z"/>',
  bolt: '<path d="M13.5 3L6 13.5h5L10.5 21 18 10.5h-5z"/>',
  move: '<path d="M12 3l3 4h-2v4h4V9l4 3-4 3v-2h-4v4h2l-3 4-3-4h2v-4H7v2l-4-3 4-3v2h4V7H9z"/>',
  refresh: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4.5V9h-4.5"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  check: '<path d="M5 12.5l4.3 4.3L19 7"/>',
  gem: '<path d="M12 3.5l6 5-6 12-6-12z"/><path d="M6 8.5h12"/>',
  target: '<circle cx="12" cy="12" r="7.5"/><path d="M12 2.5V7M12 17v4.5M2.5 12H7M17 12h4.5"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5V8a3 3 0 0 0 3 3M17 5.5h2.5V8a3 3 0 0 1-3 3M12 14v4M8.5 20h7"/>',
  skull: '<path d="M5.5 11a6.5 6.5 0 1 1 13 0c0 2.2-1 3.6-2 4.5V19h-9v-3.5c-1-.9-2-2.3-2-4.5z"/><circle cx="9.3" cy="11" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.7" cy="11" r="1.3" fill="currentColor" stroke="none"/><path d="M10.5 19v-2.2M13.5 19v-2.2"/>',
  claw: '<path d="M5 19c2.5-2 3-6 3-11M10 20c2.5-2 3-6 3-11M15 20c2.5-2 3-6 3-11"/>',
  flame: '<path d="M12 3.5c1.2 3 4.5 4.6 4.5 9a4.5 4.5 0 0 1-9 0c0-1.7.8-3 1.8-4.2.4 1.2 1 1.9 1.7 2.2-.2-2.5 0-5 1-7z"/>',
  crown: '<path d="M4 18h16l1-11-5 4-4-6-4 6-5-4z"/><path d="M5 20h14"/>',
  layers: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
};

function iconSvg(name, cls = '') {
  const body = ICONS[name] || ICONS.star;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const ENEMY_GLYPH = {
  stalker: 'claw',
  ranger: 'target',
  shaman: 'flame',
  brute: 'shield',
  boss: 'crown',
};

const RANK_NAMES = [
  'Recruta do Degelo',
  'Sentinela do Vale',
  'Guardião Aurora',
  'Vanguarda Setentrional',
  'Mestre Criogênico',
  'Lenda do Reator',
];

function rankName(level) {
  if (level >= MAX_LEVEL) return RANK_NAMES[RANK_NAMES.length - 1];
  if (level >= 25) return RANK_NAMES[4];
  if (level >= 16) return RANK_NAMES[3];
  if (level >= 9) return RANK_NAMES[2];
  if (level >= 4) return RANK_NAMES[1];
  return RANK_NAMES[0];
}

export class Interface {
  constructor(game) {
    this.game = game;
    this.currentScreen = 'menu';
    this.loadoutView = game.profile.selectedWeapon || 'vulcan';
    this.shopCategory = 'all';
    this.toasts = [];
    this.feedItems = [];
    this.announceTimer = 0;
    this.hitTimer = 0;
    this.fxDamageTimer = 0;
    this.fxShieldTimer = 0;
    this.tipTimer = 9;
    this.minimapAcc = 0;
    this.fpsAcc = 0;
    this.resetConfirm = false;
    this.resetConfirmTimer = null;
    this.lastLevel = game.profile.level;
    this.hudCache = {};
    this.slotsKey = '';
    this.dialogueOpen = false;
    this.dialogueState = null;

    this.dom = {};
    const ids = [
      'hud', 'fx-frost', 'fx-low', 'fx-damage', 'fx-shield',
      'hud-wave', 'hud-wave-state', 'hud-score', 'hud-crystals',
      'hud-combo', 'hud-combo-mult', 'hud-combo-fill',
      'hud-boss', 'hud-boss-name', 'hud-boss-status', 'hud-boss-fill',
      'hud-announce', 'announce-kicker', 'announce-title', 'announce-sub',
      'hud-timer', 'hud-hostiles', 'hud-fps-chip', 'hud-fps', 'hud-minimap', 'hud-feed',
      'hud-toasts', 'crosshair', 'hitmarker',
      'hud-level', 'hud-callsign', 'hud-hp-text', 'hud-hp-max', 'hud-hp-fill',
      'hud-shield-fill', 'hud-shield-text', 'hud-stamina-fill',
      'hud-ability-wall', 'ability-wall-text', 'ability-wall-fill',
      'hud-ability-nova', 'ability-nova-text', 'ability-nova-fill',
      'hud-weapon-role', 'hud-weapon-name', 'hud-weapon-state',
      'hud-reload-bar', 'hud-reload-fill', 'hud-ammo', 'hud-ammo-max', 'hud-slots', 'hud-hint',
      'profile-rank', 'profile-level', 'profile-xp-fill', 'profile-xp-text', 'profile-crystals',
      'callsign-input', 'menu-loadout-line', 'menu-tip', 'btn-play', 'btn-play-sub',
      'btn-campaign-select', 'btn-arena', 'menu-campaign-line',
      'campaign-crystals', 'campaign-body',
      'dialogue-overlay', 'dialogue-kicker', 'dialogue-title', 'dialogue-skip',
      'dialogue-avatar', 'dialogue-speaker', 'dialogue-role', 'dialogue-tag',
      'dialogue-text', 'dialogue-progress', 'dialogue-next', 'dialogue-next-label',
      'hud-env-label', 'hud-kicker',
      'loadout-crystals', 'loadout-body', 'shop-crystals', 'shop-tabs', 'shop-grid',
      'progress-crystals', 'progress-body', 'codex-grid',
      'pause-stats', 'btn-resume', 'btn-pause-settings', 'btn-pause-restart', 'btn-pause-abandon',
      'results-body',
      'modal-settings', 'settings-close', 'settings-reset',
      'val-sens', 'set-sens', 'val-fov', 'set-fov', 'set-invert',
      'val-vol', 'set-vol', 'val-music', 'set-music', 'val-sfx', 'set-sfx',
      'quality-select', 'set-fps', 'set-shake', 'toasts',
    ];
    for (const id of ids) this.dom[id] = document.getElementById(id);
    this.screens = {
      menu: document.getElementById('screen-menu'),
      campaign: document.getElementById('screen-campaign'),
      loadout: document.getElementById('screen-loadout'),
      shop: document.getElementById('screen-shop'),
      progress: document.getElementById('screen-progress'),
      codex: document.getElementById('screen-codex'),
      pause: document.getElementById('screen-pause'),
      results: document.getElementById('screen-results'),
    };
    this.minimapCtx = this.dom['hud-minimap'] ? this.dom['hud-minimap'].getContext('2d') : null;

    this._injectIcons();
    this._bind();
    this.syncSettings();
    this.renderProfile();
    this.renderMenuLoadout();
    this.renderAllPages();
    this._rotateTip(true);
    this.updateSlots();
  }

  // ---- Helpers --------------------------------------------------------------
  _injectIcons() {
    document.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      if (name) el.innerHTML = iconSvg(name);
    });
  }

  playSound(name, opts) {
    try {
      this.game.audio?.play(name, opts);
    } catch (error) {
      /* áudio é opcional */
    }
  }

  _setText(el, value) {
    if (el && el.textContent !== value) el.textContent = value;
  }

  _setStyle(el, prop, value) {
    if (!el) return;
    if (prop.startsWith('--')) {
      if (el.style.getPropertyValue(prop).trim() !== String(value)) el.style.setProperty(prop, value);
    } else if (el.style[prop] !== value) {
      el.style[prop] = value;
    }
  }

  _setClass(el, name, on) {
    if (el) el.classList.toggle(name, Boolean(on));
  }

  showScreen(name) {
    this.currentScreen = name;
    for (const [key, section] of Object.entries(this.screens)) {
      if (!section) continue;
      const active = key === name;
      section.classList.toggle('active', active);
      section.setAttribute('aria-hidden', active ? 'false' : 'true');
    }
    if (name === 'menu') {
      this.renderProfile();
      this.renderMenuLoadout();
      this._rotateTip(true);
    } else if (name === 'campaign') {
      this.renderCampaign();
    } else if (name === 'loadout') {
      this.renderLoadout();
    } else if (name === 'shop') {
      this.renderShop();
    } else if (name === 'progress') {
      this.renderProgress();
    } else if (name === 'codex') {
      this.renderCodex();
    } else if (name === 'pause') {
      this.renderPauseStats();
    }
  }

  showHUD(visible) {
    this.dom.hud?.classList.toggle('visible', Boolean(visible));
    this.dom.hud?.setAttribute('aria-hidden', visible ? 'false' : 'true');
  }

  setHudDim(dim) {
    this.dom.hud?.classList.toggle('dimmed', Boolean(dim));
  }

  resetHudForRun() {
    this.hudCache = {};
    this.slotsKey = '';
    this.dialogueOpen = false;
    this.dialogueState = null;
    this.announceTimer = 0;
    this.hitTimer = 0;
    this.fxDamageTimer = 0;
    this.fxShieldTimer = 0;
    this.dom['hud-announce']?.classList.remove('show');
    this.dom.hitmarker?.classList.remove('show', 'head', 'kill', 'cryo');
    this.dom['fx-damage']?.classList.remove('hit');
    this.dom['fx-shield']?.classList.remove('hit');
    this.dom['fx-low']?.classList.remove('active');
    this.dom['fx-frost']?.classList.remove('active');
    this.dom['hud-feed'].innerHTML = '';
    this.dom['hud-toasts'].innerHTML = '';
    this.dom.toasts.innerHTML = '';
    this.toasts = [];
    this.feedItems = [];
    this.updateSlots();
  }

  // ---- Binding --------------------------------------------------------------
  _bind() {
    this.dom['btn-play']?.addEventListener('click', () => {
      this.playSound('uiClick');
      this.game.startRun({ mode: 'campaign' });
    });

    this.dom['btn-arena']?.addEventListener('click', () => {
      this.playSound('uiClick');
      this.game.startRun({ mode: 'arena' });
    });

    this.dom['btn-campaign-select']?.addEventListener('click', () => {
      this.playSound('uiClick');
      this.showScreen('campaign');
    });

    this.dom['campaign-body']?.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-start-chapter]');
      if (!btn || btn.disabled) return;
      const id = btn.getAttribute('data-start-chapter');
      const chapter = getChapter(id);
      const unlocked = this.game.profile.campaign?.unlocked || 1;
      if (!chapter || chapter.index > unlocked) {
        this.playSound('denied');
        return;
      }
      this.playSound('uiClick');
      this.game.startRun({ mode: 'campaign', chapterId: id });
    });

    document.querySelectorAll('[data-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const page = btn.getAttribute('data-open');
        this.playSound('uiClick');
        if (page === 'settings') this.openSettings();
        else this.showScreen(page);
      });
      btn.addEventListener('mouseenter', () => this.playSound('uiHover'));
    });

    document.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playSound('uiBack');
        this.showScreen('menu');
      });
    });

    this.dom['btn-resume']?.addEventListener('click', () => {
      this.playSound('uiClick');
      this.game.resume();
    });

    this.dom['btn-pause-settings']?.addEventListener('click', () => {
      this.playSound('uiClick');
      this.openSettings();
    });

    this.dom['btn-pause-restart']?.addEventListener('click', () => {
      this.playSound('uiClick');
      this.closeSettings();
      this.game.startRun();
    });

    this.dom['btn-pause-abandon']?.addEventListener('click', () => {
      this.playSound('uiBack');
      this.game.endRun('abandon');
    });

    // Callsign
    const callsign = this.dom['callsign-input'];
    if (callsign) {
      callsign.addEventListener('input', () => {
        const clean = callsign.value.replace(/\s+/g, ' ').slice(0, 18);
        this.game.profile.callsign = clean.trim() || 'SENTINELA-07';
        this.game.save.save();
        this._setText(this.dom['hud-callsign'], this.game.profile.callsign);
      });
      callsign.addEventListener('change', () => {
        const clean = callsign.value.trim().slice(0, 18) || 'SENTINELA-07';
        callsign.value = clean;
        this.game.profile.callsign = clean;
        this.game.save.save();
        this._setText(this.dom['hud-callsign'], clean);
      });
      callsign.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') callsign.blur();
      });
    }

    // Loadout & results delegation
    this.dom['loadout-body']?.addEventListener('click', (event) => {
      const equip = event.target.closest('[data-equip]');
      if (equip) {
        const id = equip.getAttribute('data-equip');
        if (equip.classList.contains('locked') || !this.game.save.isWeaponUnlocked(id)) {
          this.playSound('denied');
          return;
        }
        if (this.game.save.selectWeapon(id)) {
          this.playSound('uiClick');
          this.loadoutView = id;
          this.renderLoadout();
          this.renderMenuLoadout();
          this.notify('Arsenal atualizado', `${WEAPONS[id].name} equipada para a próxima expedição.`, 'good');
        }
        return;
      }
      const view = event.target.closest('[data-view-weapon]');
      if (view) {
        const id = view.getAttribute('data-view-weapon');
        if (WEAPONS[id]) {
          this.playSound('uiClick');
          this.loadoutView = id;
          this.renderLoadout();
        }
      }
    });

    this.dom['shop-tabs']?.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-cat]');
      if (!tab) return;
      this.shopCategory = tab.getAttribute('data-cat');
      this.playSound('uiClick');
      this.renderShop();
    });

    this.dom['shop-grid']?.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-buy]');
      if (!btn) return;
      const id = btn.getAttribute('data-buy');
      const result = this.game.save.purchaseUpgrade(id);
      if (result.ok) {
        this.playSound('unlock');
        this.notify('Melhoria instalada', `${result.upgrade.name} — nível ${result.level}.`, 'good');
        this.renderShop();
        this.renderProfile();
      } else {
        this.playSound('denied');
        this.notify('Compra recusada', result.reason || 'Cristais insuficientes.', 'warn');
      }
    });

    this.dom['results-body']?.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-results]');
      if (!btn) return;
      const action = btn.getAttribute('data-results');
      const mode = btn.getAttribute('data-mode') || this.game.mode;
      const chapterId = btn.getAttribute('data-chapter') || null;
      this.playSound('uiClick');
      if (action === 'again') {
        if (mode === 'campaign') this.game.startRun({ mode: 'campaign', chapterId });
        else this.game.startRun({ mode: 'arena' });
      } else if (action === 'next') {
        if (chapterId) this.game.startRun({ mode: 'campaign', chapterId });
      } else if (action === 'campaign') {
        this.game.toMenu();
        this.showScreen('campaign');
      } else if (action === 'shop') {
        this.game.toMenu();
        this.showScreen('shop');
      } else if (action === 'menu') {
        this.game.toMenu();
      }
    });

    // Diálogo narrativo
    this.dom['dialogue-next']?.addEventListener('click', () => {
      this.playSound('uiClick');
      this.advanceDialogue();
    });
    this.dom['dialogue-skip']?.addEventListener('click', () => {
      this.playSound('uiBack');
      this.finishDialogue();
    });
    window.addEventListener('keydown', (event) => {
      if (!this.dialogueOpen) return;
      if (event.code === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.playSound('uiBack');
        this.finishDialogue();
      } else if (event.code === 'Enter' || event.code === 'Space' || event.code === 'NumpadEnter') {
        event.preventDefault();
        event.stopPropagation();
        this.playSound('uiClick');
        this.advanceDialogue();
      }
    }, true);

    // Settings modal
    this.dom['settings-close']?.addEventListener('click', () => {
      this.playSound('uiBack');
      this.closeSettings();
    });
    this.dom['modal-settings']?.addEventListener('click', (event) => {
      if (event.target === this.dom['modal-settings']) this.closeSettings();
    });
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.code === 'Escape' && this.dom['modal-settings']?.classList.contains('active')) {
          event.preventDefault();
          event.stopPropagation();
          this.closeSettings();
        }
      },
      true,
    );

    const sliders = [
      ['set-sens', 'sensitivity', 'val-sens', (v) => Number(v).toFixed(2)],
      ['set-fov', 'fov', 'val-fov', (v) => `${Math.round(v)}°`],
      ['set-vol', 'volume', 'val-vol', (v) => `${Math.round(v * 100)}%`],
      ['set-music', 'music', 'val-music', (v) => `${Math.round(v * 100)}%`],
      ['set-sfx', 'sfx', 'val-sfx', (v) => `${Math.round(v * 100)}%`],
    ];
    for (const [inputId, key, labelId, fmt] of sliders) {
      const input = this.dom[inputId];
      const label = this.dom[labelId];
      input?.addEventListener('input', () => {
        const value = Number(input.value);
        if (label) label.textContent = fmt(value);
        this.game.applySettings({ [key]: value });
      });
    }

    const toggles = [
      ['set-invert', 'invertY'],
      ['set-fps', 'showFps'],
      ['set-shake', 'screenShake'],
    ];
    for (const [inputId, key] of toggles) {
      const input = this.dom[inputId];
      input?.addEventListener('change', () => {
        this.game.applySettings({ [key]: input.checked });
        if (key === 'showFps') this.dom['hud-fps-chip']?.classList.toggle('show', input.checked);
      });
    }

    this.dom['quality-select']?.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-quality]');
      if (!btn) return;
      this.playSound('uiClick');
      this.game.applySettings({ quality: btn.getAttribute('data-quality') });
    });

    this.dom['settings-reset']?.addEventListener('click', () => {
      const btn = this.dom['settings-reset'];
      if (!this.resetConfirm) {
        this.resetConfirm = true;
        btn.textContent = 'CONFIRMAR APAGAR';
        this.playSound('denied');
        clearTimeout(this.resetConfirmTimer);
        this.resetConfirmTimer = setTimeout(() => {
          this.resetConfirm = false;
          if (btn) btn.textContent = 'APAGAR SAVE';
        }, 3500);
        return;
      }
      clearTimeout(this.resetConfirmTimer);
      this.resetConfirm = false;
      btn.textContent = 'APAGAR SAVE';
      this.game.save.resetAll();
      this.game.loadout = this.game.loadout ? this.game.loadout : null;
      this.game.applySettings({ ...this.game.profile.settings });
      this.lastLevel = this.game.profile.level;
      this.loadoutView = this.game.profile.selectedWeapon;
      this.syncSettings();
      this.renderProfile();
      this.renderMenuLoadout();
      this.renderAllPages();
      if (this.currentScreen === 'campaign') this.renderCampaign();
      this.playSound('reward');
      this.notify('Save apagado', 'Novo perfil iniciado com os valores padrão.', 'info');
    });

    // Global events
    window.addEventListener('profile:changed', () => {
      const level = this.game.profile.level;
      if (level > this.lastLevel) {
        this.notify('Nível aumentado', `Você alcançou o nível ${level}.`, 'good');
      }
      this.lastLevel = level;
      this.renderProfile();
      this.renderMenuLoadout();
      if (this.currentScreen === 'loadout') this.renderLoadout();
      else if (this.currentScreen === 'shop') this.renderShop();
      else if (this.currentScreen === 'progress') this.renderProgress();
      else if (this.currentScreen === 'campaign') this.renderCampaign();
    });
    window.addEventListener('settings:changed', (event) => {
      this.syncSettings(event.detail?.settings);
    });
    window.addEventListener('hitmarker', (event) => this.showHitmarker(event.detail || {}));
    window.addEventListener('kill', (event) => this.pushKill(event.detail || {}));
    window.addEventListener('pickup', (event) => {
      const detail = event.detail || {};
      if (detail.value > 0) {
        this.notify('Núcleo de vida', `+${detail.value} de vida recuperada.`, 'good');
      }
    });
    window.addEventListener('player:damaged', (event) => this.onPlayerDamaged(event.detail || {}));
  }

  // ---- Menu / Perfil --------------------------------------------------------
  syncSettings(settings) {
    const s = { ...DEFAULT_SETTINGS, ...(settings || this.game.profile.settings) };
    const setVal = (id, value) => {
      const el = this.dom[id];
      if (el) el.value = String(value);
    };
    setVal('set-sens', s.sensitivity);
    setVal('set-fov', s.fov);
    setVal('set-vol', s.volume);
    setVal('set-music', s.music);
    setVal('set-sfx', s.sfx);
    if (this.dom['val-sens']) this.dom['val-sens'].textContent = Number(s.sensitivity).toFixed(2);
    if (this.dom['val-fov']) this.dom['val-fov'].textContent = `${Math.round(s.fov)}°`;
    if (this.dom['val-vol']) this.dom['val-vol'].textContent = `${Math.round(s.volume * 100)}%`;
    if (this.dom['val-music']) this.dom['val-music'].textContent = `${Math.round(s.music * 100)}%`;
    if (this.dom['val-sfx']) this.dom['val-sfx'].textContent = `${Math.round(s.sfx * 100)}%`;
    if (this.dom['set-invert']) this.dom['set-invert'].checked = Boolean(s.invertY);
    if (this.dom['set-fps']) this.dom['set-fps'].checked = Boolean(s.showFps);
    if (this.dom['set-shake']) this.dom['set-shake'].checked = Boolean(s.screenShake);
    this.dom['hud-fps-chip']?.classList.toggle('show', Boolean(s.showFps));
    this.dom['quality-select']?.querySelectorAll('[data-quality]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-quality') === s.quality);
    });
  }

  openSettings() {
    const modal = this.dom['modal-settings'];
    if (!modal) return;
    this.syncSettings();
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
  }

  closeSettings() {
    const modal = this.dom['modal-settings'];
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
  }

  renderProfile() {
    const p = this.game.profile;
    const prog = xpProgress(p.level, p.xp);
    this._setText(this.dom['profile-rank'], String(p.level).padStart(2, '0'));
    this._setText(this.dom['profile-level'], `NÍVEL ${p.level}`);
    this._setText(this.dom['profile-xp-text'], `${Math.floor(p.xp)} / ${prog.need} XP`);
    this._setText(this.dom['profile-crystals'], formatNumber(p.crystals));
    this._setStyle(this.dom['profile-xp-fill'], 'width', `${(prog.pct * 100).toFixed(1)}%`);
    this._setText(this.dom['loadout-crystals'], formatNumber(p.crystals));
    this._setText(this.dom['shop-crystals'], formatNumber(p.crystals));
    this._setText(this.dom['progress-crystals'], formatNumber(p.crystals));
    this._setText(this.dom['hud-level'], String(p.level).padStart(2, '0'));
    this._setText(this.dom['hud-callsign'], p.callsign || 'SENTINELA-07');
    const callsign = this.dom['callsign-input'];
    if (callsign && document.activeElement !== callsign) callsign.value = p.callsign || 'SENTINELA-07';
    this._setText(this.dom['campaign-crystals'], formatNumber(p.crystals));
    this.renderMenuCampaign();
  }

  renderMenuCampaign() {
    const p = this.game.profile;
    const camp = p.campaign || { unlocked: 1, cleared: {} };
    const cleared = CHAPTERS.filter((ch) => camp.cleared?.[ch.id]).length;
    const resumeIndex = getResumeChapterIndex(p);
    const resume = getChapter(resumeIndex) || CHAPTERS[0];
    const completed = cleared >= CHAPTERS.length;
    const sub = this.dom['btn-play-sub'];
    if (sub) {
      this._setText(
        sub,
        completed
          ? 'REJOGAR PROTOCOLO AURORA'
          : cleared > 0
            ? `CAPÍTULO ${resume.index} · ${resume.title.toUpperCase()}`
            : 'INICIAR PROTOCOLO AURORA',
      );
    }
    const line = this.dom['menu-campaign-line'];
    if (line) {
      const dots = CHAPTERS.map((ch) => {
        const isCleared = Boolean(camp.cleared?.[ch.id]);
        const isUnlocked = ch.index <= (camp.unlocked || 1);
        return `<i class="mc-dot ${isCleared ? 'done' : isUnlocked ? 'open' : 'locked'}" style="--cc:${ch.color}"></i>`;
      }).join('');
      line.innerHTML = `<span class="mc-label">CAMPANHA</span><span class="mc-dots">${dots}</span><span class="mc-text">${cleared}/${CHAPTERS.length} capítulos concluídos${completed ? ' · Protocolo encerrado' : ` · próximo: ${escapeHTML(resume.title)}`}</span>`;
    }
  }

  // ---- Campanha ---------------------------------------------------------------
  renderCampaign() {
    const body = this.dom['campaign-body'];
    if (!body) return;
    const p = this.game.profile;
    const camp = p.campaign || { unlocked: 1, cleared: {} };
    const unlocked = camp.unlocked || 1;
    const clearedCount = CHAPTERS.filter((ch) => camp.cleared?.[ch.id]).length;
    const allDone = clearedCount >= CHAPTERS.length;
    const cards = CHAPTERS.map((ch) => {
      const done = Boolean(camp.cleared?.[ch.id]);
      const open = ch.index <= unlocked;
      const current = open && !done && ch.index === Math.max(1, Math.min(...CHAPTERS.filter((c) => c.index <= unlocked && !camp.cleared?.[c.id]).map((c) => c.index), 99));
      const objectives = (ch.objectives || []).map((o) => `<li>${escapeHTML(o)}</li>`).join('');
      const waveNames = (ch.waves || []).map((w) => escapeHTML(w.name)).join(' · ');
      const status = done ? 'CONCLUÍDO' : open ? 'DISPONÍVEL' : 'BLOQUEADO';
      return `
        <article class="chapter-card ${done ? 'done' : ''} ${open ? 'open' : 'locked'} ${current ? 'current' : ''}" style="--chc:${ch.color}">
          <div class="chapter-top">
            <div class="chapter-index">0${ch.index}</div>
            <div class="chapter-heading">
              <div class="chapter-env">${escapeHTML(ch.envLabel)} · ${escapeHTML(ch.location)}</div>
              <h3>${escapeHTML(ch.title)}</h3>
              <div class="chapter-sub">${escapeHTML(ch.subtitle)}</div>
            </div>
            <span class="chapter-status ${done ? 'done' : open ? 'open' : 'locked'}">${status}</span>
          </div>
          <p class="chapter-summary">${escapeHTML(ch.summary)}</p>
          <div class="chapter-meta">
            <div><small>OBJETIVOS</small><ul>${objectives}</ul></div>
            <div class="chapter-info">
              <div><small>COMANDO</small><b>${escapeHTML(ch.command || '—')}</b></div>
              <div><small>ONDAS</small><b>${(ch.waves || []).length} ondas · ${(ch.waves || []).filter((w) => w.boss).length} chefe</b></div>
              <div><small>RECOMPENSA</small><b>+${ch.reward?.xp || 0} XP · +${ch.reward?.crystals || 0} cristais</b></div>
            </div>
          </div>
          <div class="chapter-waves">${waveNames}</div>
          <div class="chapter-foot">
            <span class="chapter-progress">${done ? 'Capítulo concluído — pode ser rejogado.' : open ? 'Expedição disponível.' : `Conclua o capítulo 0${ch.index - 1} para desbloquear.`}</span>
            <button class="btn ${done ? 'btn-ghost' : 'btn-primary'} btn-sm" data-start-chapter="${ch.id}" ${open ? '' : 'disabled'}>
              <span class="btn-ico">${iconSvg(open ? 'play' : 'lock')}</span>${done ? 'REJOGAR' : open ? 'INICIAR CAPÍTULO' : 'BLOQUEADO'}
            </button>
          </div>
        </article>`;
    }).join('');
    body.innerHTML = `
      <div class="campaign-banner ${allDone ? 'complete' : ''}">
        <div>
          <strong>${allDone ? 'PROTOCOLO AURORA CONCLUÍDO' : 'PROTOCOLO AURORA EM ANDAMENTO'}</strong>
          <span>${clearedCount} de ${CHAPTERS.length} capítulos concluídos · ${allDone ? 'o sinal do Degelo foi silenciado na origem.' : 'avance do Vale Setentrião até a Colmeia de Nyx.'}</span>
        </div>
        <div class="campaign-progress-dots">${CHAPTERS.map((ch) => `<i class="${camp.cleared?.[ch.id] ? 'done' : ch.index <= unlocked ? 'open' : 'locked'}" style="--cc:${ch.color}"></i>`).join('')}</div>
      </div>
      <div class="chapter-list">${cards}</div>
      <div class="campaign-note">A Arena Livre é um modo separado: ondas infinitas e chefes a cada cinco ondas não afetam o progresso da campanha.</div>`;
  }

  // ---- Diálogo narrativo ------------------------------------------------------
  setEnvironmentLabel(label, kicker) {
    const text = label || 'VALE SETENTRIÃO';
    this._setText(this.dom['hud-env-label'], text);
    const k = kicker || (this.game.mode === 'campaign' ? `PROTOCOLO AURORA · ${text}` : 'PROTOCOLO SETENTRIÃO');
    this._setText(this.dom['hud-kicker'], k);
  }

  showDialogue(dialogueId, opts = {}) {
    const data = getDialogue(dialogueId);
    if (!data || !data.lines?.length) {
      opts.onComplete?.();
      return;
    }
    this.dialogueState = { data, index: 0, opts };
    this.dialogueOpen = true;
    const overlay = this.dom['dialogue-overlay'];
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }
    const kickerMap = { intro: 'TRANSMISSÃO DE ENTRADA', outro: 'TRANSMISSÃO FINAL' };
    this._setText(this.dom['dialogue-kicker'], kickerMap[opts.kind] || 'TRANSMISSÃO');
    this._setText(this.dom['dialogue-title'], data.title || '—');
    this.renderDialogueLine();
  }

  renderDialogueLine() {
    const st = this.dialogueState;
    if (!st) return;
    const { data, index, opts } = st;
    const line = data.lines[index] || data.lines[0];
    const ch = CHARACTERS[line.who] || { name: line.who || 'Transmissão', role: '', tag: '', color: '#73e8ff' };
    const overlay = this.dom['dialogue-overlay'];
    if (overlay) overlay.style.setProperty('--dc', ch.color);
    const avatar = this.dom['dialogue-avatar'];
    if (avatar) {
      const initials = (ch.name || '?').replace(/["']/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
      avatar.textContent = initials || '?';
      avatar.style.setProperty('--dc', ch.color);
    }
    this._setText(this.dom['dialogue-speaker'], ch.name || '—');
    this._setText(this.dom['dialogue-role'], ch.role || '');
    this._setText(this.dom['dialogue-tag'], ch.tag || '');
    this._setText(this.dom['dialogue-text'], line.text || '');
    const prog = this.dom['dialogue-progress'];
    if (prog) {
      prog.innerHTML = data.lines
        .map((_, i) => `<i class="${i < index ? 'done' : i === index ? 'active' : ''}"></i>`)
        .join('');
    }
    const isLast = index >= data.lines.length - 1;
    const nextLabel = isLast ? opts.nextLabel || 'CONTINUAR' : 'PRÓXIMA LINHA';
    this._setText(this.dom['dialogue-next-label'], nextLabel);
    const skip = this.dom['dialogue-skip'];
    if (skip) skip.style.visibility = isLast ? 'hidden' : 'visible';
    const next = this.dom['dialogue-next'];
    if (next) next.focus({ preventScroll: true });
  }

  advanceDialogue() {
    const st = this.dialogueState;
    if (!st || !this.dialogueOpen) return;
    if (st.index >= st.data.lines.length - 1) {
      this.finishDialogue();
      return;
    }
    st.index += 1;
    this.renderDialogueLine();
  }

  finishDialogue() {
    if (!this.dialogueOpen) return;
    const cb = this.dialogueState?.opts?.onComplete;
    this.closeDialogue();
    if (typeof cb === 'function') cb();
  }

  closeDialogue() {
    this.dialogueOpen = false;
    this.dialogueState = null;
    const overlay = this.dom['dialogue-overlay'];
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  renderMenuLoadout() {
    const el = this.dom['menu-loadout-line'];
    if (!el) return;
    const p = this.game.profile;
    const w = WEAPONS[p.selectedWeapon] || WEAPONS.vulcan;
    const unlocked = this.game.save.unlockedWeaponIds().length;
    const next = getNextUnlock(p);
    const nextTxt = next
      ? `<span>PRÓXIMO DESBLOQUEIO: <b>${escapeHTML(next.name)}</b> · NV ${next.level}</span>`
      : '<span>TODOS OS DESBLOQUEIOS CONCLUÍDOS</span>';
    el.innerHTML = `<span>ARSENAL ATIVO</span><b>${escapeHTML(w.name)}</b><i></i><span>${unlocked}/4 ARMAS</span><i></i>${nextTxt}`;
  }

  _rotateTip(force = false) {
    const el = this.dom['menu-tip'];
    if (!el) return;
    if (!force && this.tipTimer > 0) return;
    const idx = Math.floor(Math.random() * FIELD_TIPS.length);
    el.textContent = FIELD_TIPS[idx];
    this.tipTimer = 9;
  }

  // ---- Arsenal --------------------------------------------------------------
  renderAllPages() {
    this.renderLoadout();
    this.renderShop();
    this.renderProgress();
    this.renderCodex();
  }

  renderLoadout() {
    const body = this.dom['loadout-body'];
    if (!body) return;
    const p = this.game.profile;
    if (!WEAPONS[this.loadoutView]) this.loadoutView = p.selectedWeapon || 'vulcan';

    const list = WEAPON_ORDER.map((id) => {
      const w = WEAPONS[id];
      const unlocked = p.level >= w.unlockLevel;
      const selected = p.selectedWeapon === id;
      const viewing = this.loadoutView === id;
      return `
        <button class="weapon-item ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}" data-view-weapon="${id}" style="--wc:${w.color}">
          <span class="w-ico" data-icon="${w.id}">${iconSvg(w.id === 'glacier' ? 'nova' : w.id === 'rail' ? 'bolt' : 'weapon')}</span>
          <span class="w-txt">
            <strong>${escapeHTML(w.name)}</strong>
            <small>${escapeHTML(w.role)} · ${unlocked ? 'Nível ' + w.unlockLevel : 'Bloqueada'}</small>
          </span>
          ${selected ? '<span class="w-badge equipped">EQUIPADA</span>' : unlocked ? `<span class="w-badge">${viewing ? 'VER' : 'NV ' + w.unlockLevel}</span>` : `<span class="w-badge lock">NV ${w.unlockLevel}</span>`}
        </button>`;
    }).join('');

    const w = WEAPONS[this.loadoutView];
    const unlocked = p.level >= w.unlockLevel;
    const equipped = p.selectedWeapon === w.id;
    const masteryLvl = p.upgrades[`mastery_${w.id}`] || 0;
    const masteryCfg = UPGRADE_MAP[`mastery_${w.id}`];
    const masteryMax = masteryCfg?.max || 3;
    const statRows = Object.entries(w.stats)
      .map(
        ([label, value]) => `
        <div class="stat-row">
          <span>${escapeHTML(label)}</span>
          <div class="stat-track"><i style="width:${clamp(value, 0, 100)}%"></i></div>
          <b>${value}</b>
        </div>`,
      )
      .join('');
    const specs = [
      ['Dano base', w.pellets > 1 ? `${w.damage} × ${w.pellets}` : `${w.damage}${w.chargeBonus ? ` +${w.chargeBonus}` : ''}`],
      ['Cadência', `${w.fireRate.toFixed(1)}/s`],
      ['Pente', `${w.mag}`],
      ['Recarga', `${w.reload.toFixed(2)} s`],
      ['Alcance', `${w.range} m`],
      ['Perfuração', `${w.pierce}`],
    ]
      .map(([k, v]) => `<div class="spec-box"><small>${k}</small><b>${v}</b></div>`)
      .join('');
    const pips = Array.from({ length: masteryMax }, (_, i) => `<i class="${i < masteryLvl ? 'on' : ''}"></i>`).join('');

    const abilityCards = ABILITY_ORDER.map((id) => {
      const a = ABILITIES[id];
      const abUnlocked = p.level >= a.unlockLevel;
      const keys = id === 'wall'
        ? [a.key, `${a.maxCharges} cargas`, `Recarga ${a.cooldown}s`, `Duração ${a.duration}s`, `Resistência ${a.hp}`]
        : [a.key, `Recarga ${a.cooldown}s`, `Raio ${a.radius}m`, `Dano ${a.damage}`, `Congela ${a.freeze}s`];
      const tags = keys.map((k) => `<span class="tag ${abUnlocked ? 'ice' : ''}">${escapeHTML(k)}</span>`).join('');
      return `
        <div class="panel ability-card ${abUnlocked ? '' : 'locked'}" style="--ac:${a.color}">
          <div class="a-ico">${iconSvg(a.icon)}</div>
          <div class="a-body">
            <div class="a-top">
              <h4>${escapeHTML(a.name)}</h4>
              <span class="tag ${abUnlocked ? 'mint' : 'ember'}">${abUnlocked ? 'DESBLOQUEADA' : `NÍVEL ${a.unlockLevel}`}</span>
            </div>
            <p>${escapeHTML(a.description)}</p>
            <div class="ability-meta">${tags}</div>
          </div>
        </div>`;
    }).join('');

    body.innerHTML = `
      <div class="loadout-layout">
        <div class="weapon-list">${list}</div>
        <div class="panel weapon-detail" style="--wc:${w.color}">
          <div class="detail-head">
            <div class="detail-title">
              <span class="detail-role">${escapeHTML(w.role)}</span>
              <h3>${escapeHTML(w.name)}</h3>
              <span class="detail-tagline">${escapeHTML(w.tagline)}</span>
            </div>
            <button class="btn ${equipped ? 'btn-ghost' : 'btn-primary'} btn-sm ${unlocked ? '' : 'locked'}" data-equip="${w.id}" ${equipped ? 'disabled' : ''}>
              ${equipped ? 'EQUIPADA' : unlocked ? 'EQUIPAR' : `NÍVEL ${w.unlockLevel}`}
            </button>
          </div>
          <p class="detail-desc">${escapeHTML(w.description)}</p>
          <div class="detail-grid">
            <div class="stat-bars">${statRows}</div>
            <div class="detail-specs">${specs}</div>
          </div>
          <div class="mastery-box" style="--pc:${w.color}">
            <div class="mastery-top">
              <span>${escapeHTML(w.masteryName)}</span>
              <span class="pips">${pips}</span>
            </div>
            <p>${escapeHTML(w.masteryDesc)} Aprimore na Loja com Cristais.</p>
          </div>
          ${unlocked ? '' : `<div class="lock-note">${iconSvg('lock')}<span>Alcance o nível ${w.unlockLevel} para desbloquear esta arma.</span></div>`}
        </div>
      </div>
      <div class="abilities-section">
        <div class="section-label">HABILIDADES ELEMENTAIS</div>
        <div class="ability-grid">${abilityCards}</div>
      </div>`;
  }

  // ---- Loja -----------------------------------------------------------------
  renderShop() {
    const tabs = this.dom['shop-tabs'];
    const grid = this.dom['shop-grid'];
    if (!tabs || !grid) return;
    const p = this.game.profile;
    tabs.innerHTML = Object.entries(UPGRADE_CATEGORIES)
      .map(
        ([id, label]) =>
          `<button class="tab ${this.shopCategory === id ? 'active' : ''}" data-cat="${id}">${escapeHTML(label.toUpperCase())}</button>`,
      )
      .join('');

    const items = UPGRADES.filter((u) => this.shopCategory === 'all' || u.category === this.shopCategory);
    grid.innerHTML = items
      .map((u) => {
        const lvl = p.upgrades[u.id] || 0;
        const maxed = lvl >= u.max;
        const cost = maxed ? 0 : u.costs[lvl];
        const canBuy = !maxed && p.crystals >= cost;
        const pips = Array.from({ length: u.max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
        const catLabel = u.category === 'traje' ? 'Traje' : u.category === 'arsenal' ? 'Arsenal' : 'Habilidade';
        return `
          <div class="upgrade-card ${maxed ? 'maxed' : ''}" style="--uc:${u.color}">
            <div class="up-head">
              <div class="up-ico">${iconSvg(u.icon)}</div>
              <div class="up-title">
                <h4>${escapeHTML(u.name)}</h4>
                <small>${catLabel}</small>
              </div>
              <span class="pips" style="--pc:${u.color}">${pips}</span>
            </div>
            <p class="up-desc">${escapeHTML(u.desc)}</p>
            <div class="up-perk">${escapeHTML(u.perLevel)}</div>
            <div class="up-foot">
              <div class="up-level"><span>NÍVEL ${lvl} / ${u.max}</span></div>
              <button class="buy-btn ${maxed ? 'maxed' : canBuy ? '' : 'cant'}" data-buy="${u.id}">
                ${maxed ? 'MÁXIMO' : `<span class="gem"></span>${formatNumber(cost)}`}
              </button>
            </div>
          </div>`;
      })
      .join('');
  }

  // ---- Progressão -----------------------------------------------------------
  renderProgress() {
    const body = this.dom['progress-body'];
    if (!body) return;
    const p = this.game.profile;
    const prog = xpProgress(p.level, p.xp);
    const next = getNextUnlock(p);
    const stats = p.stats;
    const cards = [
      ['Abates', formatNumber(stats.kills), false],
      ['Chefes', formatNumber(stats.bosses), true],
      ['Melhor onda', formatNumber(stats.bestWave), false],
      ['Recorde', formatNumber(stats.bestScore), true],
      ['Expedições', formatNumber(stats.matches), false],
      ['Tempo em campo', formatTime(stats.playtimeSec), false],
      ['XP total', formatNumber(stats.totalXp), false],
      ['Cristais totais', formatNumber(stats.totalCrystals), false],
      ['Ondas limpas', formatNumber(stats.wavesCleared), false],
      ['Abates críticos', formatNumber(stats.headshots), false],
    ]
      .map(
        ([label, value, ember]) =>
          `<div class="stat-card ${ember ? 'ember' : ''}"><small>${label}</small><b>${value}</b></div>`,
      )
      .join('');

    const timeline = getUnlockTimeline()
      .map((item) => {
        const on = p.level >= item.level;
        const glyph = item.kind === 'weapon' ? 'weapon' : 'nova';
        return `
          <div class="timeline-item" style="--tc:${item.color}">
            <span class="timeline-lvl">NV ${item.level}</span>
            <span class="timeline-dot">${iconSvg(glyph)}</span>
            <div class="timeline-txt">
              <strong>${escapeHTML(item.name)}</strong>
              <small>${escapeHTML(item.role)} — ${escapeHTML(item.desc)}</small>
            </div>
            <span class="timeline-state ${on ? 'on' : ''}">${on ? 'DESBLOQUEADO' : `NÍVEL ${item.level}`}</span>
          </div>`;
      })
      .join('');

    const nextHtml = next
      ? `<b>Próximo desbloqueio:</b> ${escapeHTML(next.name)} no nível ${next.level}.`
      : '<b>Trilha completa:</b> todos os equipamentos foram desbloqueados.';

    body.innerHTML = `
      <div class="progress-layout">
        <div class="level-card panel">
          <div class="level-ring" style="--p:${(prog.pct * 100).toFixed(1)}">
            <div class="level-ring-inner">
              <small>NÍVEL</small>
              <b>${p.level}</b>
            </div>
          </div>
          <div class="level-name">${escapeHTML(rankName(p.level))}</div>
          <div class="level-xp">${Math.floor(p.xp)} / ${prog.need} XP para o próximo nível</div>
          <div class="xp-bar" style="width:100%"><i style="width:${(prog.pct * 100).toFixed(1)}%"></i></div>
          <div class="level-next">${nextHtml}</div>
        </div>
        <div class="progress-right">
          <div class="stats-grid">${cards}</div>
          <div class="panel timeline">${timeline}</div>
        </div>
      </div>`;
  }

  // ---- Códex ----------------------------------------------------------------
  renderCodex() {
    const grid = this.dom['codex-grid'];
    if (!grid) return;
    grid.innerHTML = ENEMY_CODEX_ORDER.map((id) => {
      const def = ENEMIES[id];
      if (!def) return '';
      const attacks = [];
      if (def.melee) attacks.push('Golpe corpo a corpo');
      if (def.ranged) attacks.push('Orbes de fusão');
      if (def.mortar) attacks.push(`Meteoros ×${def.mortar.count}`);
      if (def.slam) attacks.push('Impacto sísmico');
      if (def.fan) attacks.push('Leque incandescente');
      if (def.isBoss) attacks.push('Invoca reforços');
      const tags = attacks.map((a) => `<span class="tag danger">${escapeHTML(a)}</span>`).join('');
      const glyph = ENEMY_GLYPH[id] || 'skull';
      return `
        <div class="codex-card" style="--ec:${def.color}">
          <div class="codex-head">
            <div class="codex-glyph">${iconSvg(glyph)}</div>
            <div class="codex-name">
              <h3>${escapeHTML(def.name)}</h3>
              <span class="tag ${def.isBoss ? 'danger' : 'ember'}">${escapeHTML(def.role)}</span>
            </div>
          </div>
          <p>${escapeHTML(def.description)}</p>
          <div class="codex-stats">
            <div class="codex-stat"><small>Vida</small><b>${formatNumber(def.hp)}</b></div>
            <div class="codex-stat"><small>Veloc.</small><b>${def.speed.toFixed(1)}</b></div>
            <div class="codex-stat"><small>XP</small><b>${def.xp}</b></div>
            <div class="codex-stat"><small>Cristais</small><b>${def.crystals}</b></div>
          </div>
          <div class="codex-attacks">${tags}</div>
        </div>`;
    }).join('');
  }

  // ---- Pausa ----------------------------------------------------------------
  renderPauseStats() {
    const el = this.dom['pause-stats'];
    if (!el) return;
    const run = this.game.run;
    const items = [
      ['ONDA', String(Math.max(run.wave, 0)).padStart(2, '0')],
      ['PONTOS', formatNumber(run.score)],
      ['ABATES', formatNumber(run.kills)],
      ['TEMPO', formatTime(run.time)],
    ];
    el.innerHTML = items
      .map(([k, v]) => `<div class="pause-stat"><small>${k}</small><b>${v}</b></div>`)
      .join('');
  }

  // ---- Resultados -----------------------------------------------------------
  showResults(payload) {
    this.renderResults(payload);
    this.showScreen('results');
  }

  renderResults({ run, result, reason = 'death', mode = 'arena', chapter = null }) {
    const body = this.dom['results-body'];
    if (!body) return;
    const isVictory = reason === 'victory';
    const isAbandon = reason === 'abandon';
    const campaignMode = mode === 'campaign' || run.mode === 'campaign';
    const chInfo = result?.chapter || null;
    const chapterDef = chapter || (run.chapterId ? getChapter(run.chapterId) : null);
    const campaignCompleted = Boolean(chInfo?.campaignCompleted);
    const nextChapter = chapterDef ? CHAPTERS.find((c) => c.index === chapterDef.index + 1) : null;
    const nextOpen = Boolean(nextChapter && (chInfo?.unlocked || 0) >= nextChapter.index);

    let title;
    let kicker;
    let sub;
    let titleClass;
    if (isVictory) {
      title = campaignCompleted ? 'PROTOCOLO ENCERRADO' : 'CAPÍTULO CONCLUÍDO';
      kicker = campaignCompleted ? 'CAMPANHA AURORA · CONCLUÍDA' : `CAPÍTULO 0${chapterDef?.index || 1} · CONCLUÍDO`;
      titleClass = 'victory';
      if (campaignCompleted) {
        sub = 'A Soberana Nyx foi derrotada e o sinal do Degelo silenciou. O Vale Setentrião respira — e a Aurora-1 segue de prontidão.';
      } else if (chInfo?.firstClear) {
        sub = `${chapterDef?.title || 'Capítulo'} foi assegurado. A rota para o próximo capítulo está aberta.`;
      } else {
        sub = `${chapterDef?.title || 'Capítulo'} concluído novamente. A recompensa de conclusão já havia sido creditada.`;
      }
    } else {
      title = isAbandon ? 'EXPEDIÇÃO ABANDONADA' : 'EXPEDIÇÃO ENCERRADA';
      kicker = isAbandon ? 'RETIRADA REGISTRADA' : 'SINAL PERDIDO';
      titleClass = isAbandon ? 'abandon' : 'death';
      sub = isAbandon
        ? 'A retirada foi registrada. Suas recompensas parciais já estão no perfil.'
        : campaignMode
          ? `${chapterDef ? `Capítulo ${chapterDef.index} · ${chapterDef.title}` : 'Campanha Aurora'} interrompido. Reorganize o arsenal e tente novamente.`
          : 'O Vale Setentrião ainda precisa de você. Reorganize o arsenal e tente novamente.';
    }

    const xpAfter = result ? xpProgress(result.afterLevel, result.xpRemaining) : null;
    const levelsTxt = result?.levelsGained > 0 ? `+${result.levelsGained} NÍVEL${result.levelsGained > 1 ? 'IS' : ''}` : 'NÍVEL MANTIDO';
    const unlocks = (result?.newlyUnlocked || [])
      .map(
        (u) => `
        <div class="unlock-row">
          <span class="u-ico">${iconSvg(u.kind === 'weapon' ? 'weapon' : 'nova')}</span>
          <b>${escapeHTML(u.name)}</b>
          <span>${u.kind === 'weapon' ? `Nova arma desbloqueada · slot ${u.slot}` : `Nova habilidade desbloqueada · tecla ${u.key}`}</span>
        </div>`,
      )
      .join('');
    const stats = [
      ['ABATES', formatNumber(run.kills)],
      ['ONDA', String(Math.max(run.wave, 1)).padStart(2, '0')],
      ['TEMPO', formatTime(run.time)],
      ['CRÍTICOS', formatNumber(run.headshots)],
      ['CHEFES', formatNumber(run.bossKills)],
    ]
      .map(([k, v]) => `<div class="result-stat"><small>${k}</small><b>${v}</b></div>`)
      .join('');

    const chapterBanner = chapterDef
      ? `<div class="results-chapter" style="--chc:${chapterDef.color}">
          <span class="rc-index">CAPÍTULO 0${chapterDef.index}</span>
          <b>${escapeHTML(chapterDef.title)}</b>
          <em>${escapeHTML(chapterDef.envLabel)} · ${escapeHTML(chapterDef.location)}</em>
        </div>`
      : '';

    let campaignBox = '';
    if (isVictory && chapterDef) {
      const reward = run.chapterReward;
      const rewardRow = reward
        ? `<div class="chapter-reward-row">
            <small>RECOMPENSA DE CONCLUSÃO</small>
            <b>+${formatNumber(reward.xp)} XP · +${formatNumber(reward.crystals)} cristais · +${formatNumber(reward.score)} pts</b>
          </div>`
        : `<div class="chapter-reward-row muted">
            <small>RECOMPENSA DE CONCLUSÃO</small>
            <b>Já creditada em uma conclusão anterior.</b>
          </div>`;
      let nextRow = '';
      if (campaignCompleted) {
        nextRow = `<div class="chapter-next completed">Protocolo Aurora concluído · 4 de 4 capítulos assegurados.</div>`;
      } else if (nextChapter && nextOpen) {
        nextRow = `<div class="chapter-next">Próximo capítulo desbloqueado: <b>0${nextChapter.index} · ${escapeHTML(nextChapter.title)}</b> <span>${escapeHTML(nextChapter.envLabel)}</span></div>`;
      }
      campaignBox = `<div class="chapter-reward-box" style="--chc:${chapterDef.color}">${rewardRow}${nextRow}</div>`;
    }

    const modeAttr = campaignMode ? 'campaign' : 'arena';
    const chapterAttr = chapterDef ? ` data-chapter="${chapterDef.id}"` : '';
    let primary = '';
    if (isVictory && campaignMode) {
      if (nextChapter && nextOpen) {
        primary = `<button class="btn btn-primary" data-results="next" data-mode="campaign" data-chapter="${nextChapter.id}"><span class="btn-ico">${iconSvg('play')}</span>PRÓXIMO CAPÍTULO</button>`;
      } else {
        primary = `<button class="btn btn-primary" data-results="campaign"><span class="btn-ico">${iconSvg('book')}</span>VER CAPÍTULOS</button>`;
      }
    } else if (campaignMode) {
      primary = `<button class="btn btn-primary" data-results="again" data-mode="campaign"${chapterAttr}><span class="btn-ico">${iconSvg('refresh')}</span>TENTAR NOVAMENTE</button>`;
    } else {
      primary = `<button class="btn btn-primary" data-results="again" data-mode="arena"><span class="btn-ico">${iconSvg('play')}</span>JOGAR NOVAMENTE</button>`;
    }
    const replayBtn = isVictory && campaignMode && chapterDef && !(nextChapter && nextOpen)
      ? `<button class="btn btn-ghost" data-results="again" data-mode="campaign"${chapterAttr}><span class="btn-ico">${iconSvg('refresh')}</span>REJOGAR</button>`
      : isVictory && campaignMode && chapterDef
        ? `<button class="btn btn-ghost" data-results="again" data-mode="campaign"${chapterAttr}><span class="btn-ico">${iconSvg('refresh')}</span>REJOGAR CAPÍTULO</button>`
        : '';
    const campaignBtn = campaignMode
      ? `<button class="btn btn-ghost" data-results="campaign"><span class="btn-ico">${iconSvg('book')}</span>CAPÍTULOS</button>`
      : '';

    body.innerHTML = `
      <div class="results-head">
        <div>
          <div class="results-kicker">${kicker}</div>
          <h2 class="${titleClass}">${title}</h2>
          <p class="results-sub">${escapeHTML(sub)}</p>
        </div>
        <div class="results-score">
          <small>PONTUAÇÃO</small>
          <b>${formatNumber(run.score)}</b>
        </div>
      </div>
      ${chapterBanner}
      <div class="results-grid">${stats}</div>
      <div class="rewards-box">
        <div class="reward-item xp"><small>XP GANHO</small><b>+${formatNumber(result?.xpGain || 0)}</b></div>
        <div class="reward-item cr"><small>CRISTAIS</small><b>+${formatNumber(result?.crystalGain || 0)}</b></div>
        <div class="level-transfer">
          <div class="level-transfer-top">
            <span>NÍVEL <b>${result?.levelBefore ?? this.game.profile.level}</b> → <b class="${result?.levelsGained > 0 ? 'up' : ''}">${result?.levelAfter ?? this.game.profile.level}</b></span>
            <span>${levelsTxt}</span>
          </div>
          <div class="xp-bar"><i style="width:${xpAfter ? (xpAfter.pct * 100).toFixed(1) : 0}%"></i></div>
        </div>
      </div>
      ${campaignBox}
      ${unlocks ? `<div class="new-unlocks">${unlocks}</div>` : ''}
      <div class="results-actions">
        ${primary}
        ${replayBtn}
        <button class="btn btn-ghost" data-results="shop"><span class="btn-ico">${iconSvg('shop')}</span>LOJA</button>
        ${campaignBtn}
        <button class="btn btn-ghost" data-results="menu"><span class="btn-ico">${iconSvg('back')}</span>MENU</button>
      </div>`;
  }

  // ---- Avisos, feed e feedback ---------------------------------------------
  announce(title, sub, tone = 'info', duration = 2.8) {
    const el = this.dom['hud-announce'];
    if (!el) return;
    const kicker = tone === 'danger' ? 'ALERTA CRÍTICO' : tone === 'good' ? 'SETOR SEGURO' : 'TRANSMISSÃO';
    this._setText(this.dom['announce-kicker'], kicker);
    this._setText(this.dom['announce-title'], title || '');
    this._setText(this.dom['announce-sub'], sub || '');
    el.classList.remove('info', 'danger', 'good');
    el.classList.add(tone, 'show');
    this.announceTimer = duration;
  }

  notify(title, text, type = 'info') {
    const inGame = this.game.state === 'playing' || this.game.state === 'paused';
    const host = inGame ? this.dom['hud-toasts'] : this.dom.toasts;
    if (!host) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span class="toast-mark"></span><div class="toast-body"><strong>${escapeHTML(title)}</strong><span>${escapeHTML(text)}</span></div>`;
    host.appendChild(toast);
    const entry = { el: toast, host, life: 3.6, leaving: false };
    this.toasts.push(entry);
    // Mantém no máximo 4 avisos visíveis por host
    const sameHost = this.toasts.filter((t) => t.host === host);
    while (sameHost.length > 4) {
      const old = sameHost.shift();
      old.el.remove();
      const idx = this.toasts.indexOf(old);
      if (idx >= 0) this.toasts.splice(idx, 1);
    }
  }

  pushKill(detail) {
    const feed = this.dom['hud-feed'];
    if (!feed) return;
    const row = document.createElement('div');
    row.className = 'feed-row';
    row.style.setProperty('--fc', detail.color || '#73e8ff');
    const tags = [];
    if (detail.frozen) tags.push('<em>ESTILHAÇADO</em>');
    else if (detail.headshot) tags.push('<em>CRÍTICO</em>');
    if (detail.combo >= 3) tags.push(`<em class="combo">×${detail.combo}</em>`);
    row.innerHTML = `<span class="feed-dot"></span><span class="feed-name">${escapeHTML(detail.name || 'Alvo')}</span>${tags.join('')}<b>+${formatNumber(detail.score || 0)}</b>`;
    feed.prepend(row);
    while (feed.children.length > 5) feed.removeChild(feed.lastChild);
    this.feedItems.push({ el: row, life: 4.2, leaving: false });
    if (detail.boss) {
      this.notify('Chefe destruído', `${detail.name} foi derrotado. +${formatNumber(detail.crystals || 0)} cristais.`, 'good');
    }
  }

  showHitmarker(detail) {
    const el = this.dom.hitmarker;
    if (!el) return;
    el.classList.remove('head', 'kill', 'cryo');
    if (detail.headshot) el.classList.add('head');
    if (detail.kill) el.classList.add('kill');
    if (detail.cryo) el.classList.add('cryo');
    el.classList.add('show');
    this.hitTimer = detail.kill ? 0.3 : 0.2;
  }

  onPlayerDamaged(detail) {
    if (detail.shieldDamage > 0) {
      const shield = this.dom['fx-shield'];
      shield?.classList.add('hit');
      this.fxShieldTimer = 0.22;
    }
    if (detail.hpDamage > 0) {
      const dmg = this.dom['fx-damage'];
      dmg?.classList.add('hit');
      this.fxDamageTimer = 0.32;
    }
  }

  // ---- HUD ------------------------------------------------------------------
  updateSlots() {
    const host = this.dom['hud-slots'];
    if (!host || !this.game.weapons) return;
    const p = this.game.profile;
    const key = `${p.level}:${WEAPON_ORDER.map((id) => (p.level >= WEAPONS[id].unlockLevel ? '1' : '0')).join('')}`;
    if (this.slotsKey !== key) {
      this.slotsKey = key;
      host.innerHTML = WEAPON_ORDER.map((id, i) => {
        const w = WEAPONS[id];
        const unlocked = p.level >= w.unlockLevel;
        return `
          <div class="weapon-slot ${unlocked ? '' : 'locked'}" data-slot="${id}" style="--wc:${w.color}">
            <span class="slot-key">${i + 1}</span>
            <span class="slot-name">${escapeHTML(w.short)}</span>
            <span class="slot-ammo">${unlocked ? '' : '🔒'}</span>
          </div>`;
      }).join('');
    }
    const weapons = this.game.weapons;
    host.querySelectorAll('.weapon-slot').forEach((el) => {
      const id = el.getAttribute('data-slot');
      const st = weapons.states?.[id];
      el.classList.toggle('active', weapons.activeId === id);
      const ammo = el.querySelector('.slot-ammo');
      if (ammo && st) ammo.textContent = p.level >= WEAPONS[id].unlockLevel ? String(st.ammo) : 'NV' + WEAPONS[id].unlockLevel;
    });
  }

  updateHUD(dt) {
    // Timers de interface (sempre ativos)
    this._updateTimers(dt);

    const game = this.game;
    if (game.state === 'menu') {
      this.tipTimer -= dt;
      if (this.tipTimer <= 0) this._rotateTip(true);
      return;
    }
    if (game.state !== 'playing' && game.state !== 'paused') return;

    const player = game.player;
    const run = game.run;
    const director = game.director;
    const weapons = game.weapons;
    const abilities = game.abilities;

    // Onda / estado
    const waveNum = Math.max(director.wave || run.wave || 0, 0);
    const campaignTotal = game.mode === 'campaign' && director.campaign ? director.totalWaves : 0;
    const waveLabel = `ONDA ${String(Math.max(waveNum, 1)).padStart(2, '0')}${campaignTotal ? `/${String(campaignTotal).padStart(2, '0')}` : ''}`;
    this._setText(this.dom['hud-wave'], waveLabel);
    let waveState = 'PREPARANDO';
    if (director.state === 'combat') waveState = director.bossWave ? 'CHEFE' : 'COMBATE';
    else if (director.state === 'intermission' && waveNum > 0) waveState = `PRÓXIMA EM ${Math.max(0, Math.ceil(director.timer))}s`;
    else if (director.state === 'complete') waveState = 'CONCLUÍDO';
    this._setText(this.dom['hud-wave-state'], waveState);
    this._setClass(this.dom['hud-wave-state'], 'danger', director.bossWave && director.state === 'combat');

    this._setText(this.dom['hud-score'], formatNumber(run.score));
    this._setText(this.dom['hud-crystals'], formatNumber(run.crystalsEarned));
    this._setText(this.dom['hud-timer'], formatTime(run.time));
    const hostiles = Math.max(0, director.remainingCount ? director.remainingCount() : game.enemies.aliveCount());
    this._setText(this.dom['hud-hostiles'], String(hostiles));

    // Combo
    const comboOn = run.combo >= 2;
    this._setClass(this.dom['hud-combo'], 'active', comboOn);
    if (comboOn) {
      const mult = 1 + Math.min(run.combo - 1, 15) * 0.065;
      this._setText(this.dom['hud-combo-mult'], `COMBO ${run.combo} · ×${mult.toFixed(2)}`);
      this._setStyle(this.dom['hud-combo-fill'], 'width', `${clamp((run.comboTimer / 3.6) * 100, 0, 100).toFixed(1)}%`);
    }

    // Chefe
    const boss = game.enemies.getBoss();
    this._setClass(this.dom['hud-boss'], 'active', Boolean(boss));
    if (boss) {
      const frac = clamp(boss.hp / Math.max(1, boss.maxHp), 0, 1);
      this._setText(this.dom['hud-boss-name'], boss.def.name);
      this._setText(this.dom['hud-boss-status'], `${Math.ceil(frac * 100)}%`);
      this._setStyle(this.dom['hud-boss-fill'], 'width', `${(frac * 100).toFixed(1)}%`);
      this._setClass(this.dom['hud-boss'], 'enraged', Boolean(boss.enraged));
    }

    // Sinais vitais
    const hp = Math.max(0, Math.ceil(player.hp));
    const hpMax = Math.max(1, Math.round(player.maxHp));
    const hpFrac = clamp(player.hp / hpMax, 0, 1);
    this._setText(this.dom['hud-hp-text'], String(hp));
    this._setText(this.dom['hud-hp-max'], String(hpMax));
    this._setStyle(this.dom['hud-hp-fill'], 'width', `${(hpFrac * 100).toFixed(1)}%`);
    this._setClass(this.dom['hud-hp-fill'].parentElement, 'low', hpFrac < 0.3);
    this._setClass(this.dom['hud-hp-text'].parentElement, 'low', hpFrac < 0.3);
    const shieldFrac = clamp(player.shield / Math.max(1, player.maxShield), 0, 1);
    this._setStyle(this.dom['hud-shield-fill'], 'width', `${(shieldFrac * 100).toFixed(1)}%`);
    this._setText(this.dom['hud-shield-text'], String(Math.ceil(Math.max(0, player.shield))));
    const staminaFrac = clamp(player.stamina / Math.max(1, player.staminaMax), 0, 1);
    this._setStyle(this.dom['hud-stamina-fill'], 'width', `${(staminaFrac * 100).toFixed(1)}%`);
    this._setClass(this.dom['hud-stamina-fill'].parentElement, 'low', staminaFrac < 0.2);

    // Overlays de tela
    const low = hpFrac < 0.3 && player.alive && game.state === 'playing';
    this._setClass(this.dom['fx-low'], 'active', low);
    const activeWeapon = WEAPONS[weapons.activeId];
    const frosting = Boolean(activeWeapon?.continuous && game.input.mouse.left && game.state === 'playing');
    this._setClass(this.dom['fx-frost'], 'active', frosting);

    // Arma atual
    const st = weapons.states[weapons.activeId];
    if (activeWeapon && st) {
      this._setText(this.dom['hud-weapon-role'], activeWeapon.role.toUpperCase());
      this._setText(this.dom['hud-weapon-name'], activeWeapon.name);
      this._setStyle(this.dom['hud-weapon-name'].parentElement.parentElement, '--wc', activeWeapon.color);
      let stateTxt = 'PRONTA';
      let reloading = false;
      let reloadPct = 0;
      if (weapons.switchState) stateTxt = 'TROCANDO';
      else if (st.reloading) {
        stateTxt = 'RECARREGANDO';
        reloading = true;
        reloadPct = clamp(1 - st.reloadTimer / Math.max(0.001, st.reloadTotal), 0, 1);
      } else if (st.charging) {
        stateTxt = st.chargeReady ? 'CARGA MÁXIMA' : `CARREGANDO ${Math.round(st.charge * 100)}%`;
      } else if (st.ammo <= 0) stateTxt = 'VAZIA';
      this._setText(this.dom['hud-weapon-state'], stateTxt);
      this._setClass(this.dom['hud-weapon-state'], 'reloading', reloading);
      this._setClass(this.dom['hud-reload-bar'], 'active', reloading);
      if (reloading) this._setStyle(this.dom['hud-reload-fill'], 'width', `${(reloadPct * 100).toFixed(1)}%`);
      this._setText(this.dom['hud-ammo'], String(Math.max(0, st.ammo)));
      this._setText(this.dom['hud-ammo-max'], String(activeWeapon.mag));
      this._setClass(this.dom['hud-ammo'], 'low', st.ammo <= Math.max(1, Math.ceil(activeWeapon.mag * 0.2)));
      this.updateSlots();
    }

    // Habilidades
    const ab = abilities.getState ? abilities.getState() : null;
    if (ab) {
      const wallEl = this.dom['hud-ability-wall'];
      this._setClass(wallEl, 'locked', !ab.wall.unlocked);
      this._setClass(wallEl, 'ready', ab.wall.unlocked && ab.wall.charges > 0);
      this._setText(
        this.dom['ability-wall-text'],
        !ab.wall.unlocked
          ? `NV ${ABILITIES.wall.unlockLevel}`
          : ab.wall.charges > 0
            ? `${ab.wall.charges}/${ab.wall.maxCharges}`
            : `${Math.ceil(ab.wall.remaining)}s`,
      );
      this._setStyle(this.dom['ability-wall-fill'], 'width', `${(clamp(ab.wall.cooldownFrac, 0, 1) * 100).toFixed(1)}%`);

      const novaEl = this.dom['hud-ability-nova'];
      this._setClass(novaEl, 'locked', !ab.nova.unlocked);
      this._setClass(novaEl, 'ready', ab.nova.unlocked && ab.nova.ready);
      this._setText(
        this.dom['ability-nova-text'],
        !ab.nova.unlocked ? `NV ${ABILITIES.nova.unlockLevel}` : ab.nova.ready ? 'PRONTA' : `${Math.ceil(ab.nova.remaining)}s`,
      );
      this._setStyle(this.dom['ability-nova-fill'], 'width', `${(clamp(ab.nova.cooldownFrac, 0, 1) * 100).toFixed(1)}%`);
    }

    // FPS
    this.fpsAcc += dt;
    if (this.fpsAcc >= 0.25) {
      this.fpsAcc = 0;
      this._setText(this.dom['hud-fps'], String(Math.round(game.fps || 0)));
    }

    // Mira
    const gap = clamp((player.ads ? 3 : 7) + Math.min(8, player.speed * 0.7), 2, 18);
    this._setStyle(this.dom.crosshair, '--gap', `${gap.toFixed(1)}px`);
    this._setClass(this.dom.crosshair, 'hidden', !player.alive || weapons.switchState !== null || Boolean(st?.reloading));

    // Minimapa
    this.minimapAcc += dt;
    if (this.minimapAcc >= 0.05) {
      this.minimapAcc = 0;
      this._drawMinimap();
    }
  }

  _updateTimers(dt) {
    if (this.announceTimer > 0) {
      this.announceTimer -= dt;
      if (this.announceTimer <= 0) this.dom['hud-announce']?.classList.remove('show');
    }
    if (this.hitTimer > 0) {
      this.hitTimer -= dt;
      if (this.hitTimer <= 0) this.dom.hitmarker?.classList.remove('show', 'head', 'kill', 'cryo');
    }
    if (this.fxDamageTimer > 0) {
      this.fxDamageTimer -= dt;
      if (this.fxDamageTimer <= 0) this.dom['fx-damage']?.classList.remove('hit');
    }
    if (this.fxShieldTimer > 0) {
      this.fxShieldTimer -= dt;
      if (this.fxShieldTimer <= 0) this.dom['fx-shield']?.classList.remove('hit');
    }
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      const t = this.toasts[i];
      if (t.leaving) {
        t.life -= dt;
        if (t.life <= 0) {
          t.el.remove();
          this.toasts.splice(i, 1);
        }
        continue;
      }
      t.life -= dt;
      if (t.life <= 0) {
        t.leaving = true;
        t.life = 0.25;
        t.el.classList.add('leaving');
      }
    }
    for (let i = this.feedItems.length - 1; i >= 0; i--) {
      const f = this.feedItems[i];
      if (f.leaving) {
        f.life -= dt;
        if (f.life <= 0) {
          f.el.remove();
          this.feedItems.splice(i, 1);
        }
        continue;
      }
      f.life -= dt;
      if (f.life <= 0) {
        f.leaving = true;
        f.life = 0.25;
        f.el.classList.add('leaving');
      }
    }
  }

  _drawMinimap() {
    const ctx = this.minimapCtx;
    const canvas = this.dom['hud-minimap'];
    if (!ctx || !canvas) return;
    const game = this.game;
    const size = canvas.width;
    const c = size / 2;
    const radius = c - 7;
    const scale = radius / (ARENA_RADIUS + 1);

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, radius, 0, Math.PI * 2);
    ctx.clip();

    // Fundo
    const bg = ctx.createRadialGradient(c, c, 4, c, c, radius);
    bg.addColorStop(0, 'rgba(18, 52, 78, 0.72)');
    bg.addColorStop(1, 'rgba(4, 13, 24, 0.86)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Anéis e eixos
    ctx.strokeStyle = 'rgba(115, 232, 255, 0.12)';
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66]) {
      ctx.beginPath();
      ctx.arc(c, c, radius * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(c, 4);
    ctx.lineTo(c, size - 4);
    ctx.moveTo(4, c);
    ctx.lineTo(size - 4, c);
    ctx.stroke();

    // Estruturas
    const zones = game.arena?.zones || [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      ctx.fillStyle = i === 0 ? 'rgba(255, 173, 92, 0.16)' : 'rgba(115, 232, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(c + z.x * scale, c + z.z * scale, z.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Reator central
    ctx.fillStyle = 'rgba(255, 173, 92, 0.72)';
    ctx.beginPath();
    ctx.arc(c, c, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Muralhas glaciais
    const walls = game.abilities?.walls || [];
    ctx.strokeStyle = 'rgba(140, 240, 255, 0.85)';
    ctx.lineWidth = 2;
    for (const w of walls) {
      if (!w.alive) continue;
      const len = 2.4;
      const dx = Math.cos(w.rot) * len;
      const dz = Math.sin(w.rot) * len;
      ctx.beginPath();
      ctx.moveTo(c + (w.x - dx) * scale, c + (w.z - dz) * scale);
      ctx.lineTo(c + (w.x + dx) * scale, c + (w.z + dz) * scale);
      ctx.stroke();
    }

    // Núcleos de vida
    const pickups = game.pickups?.items || [];
    ctx.fillStyle = 'rgba(126, 247, 200, 0.9)';
    for (const it of pickups) {
      if (it.collected) continue;
      ctx.beginPath();
      ctx.arc(c + it.x * scale, c + it.z * scale, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inimigos
    const enemies = game.enemies?.list || [];
    for (const e of enemies) {
      if (!e.alive) continue;
      const ex = c + e.position.x * scale;
      const ez = c + e.position.z * scale;
      const isBoss = Boolean(e.def?.isBoss);
      ctx.fillStyle = isBoss ? '#ff4b7d' : e.frozen > 0 ? '#8ff1ff' : e.def?.color || '#ff5a8c';
      ctx.beginPath();
      ctx.arc(ex, ez, isBoss ? 4.5 : e.type === 'brute' ? 3 : 2.1, 0, Math.PI * 2);
      ctx.fill();
      if (isBoss) {
        ctx.strokeStyle = 'rgba(255, 90, 130, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ez, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Jogador
    const p = game.player;
    if (p) {
      const px = c + p.position.x * scale;
      const pz = c + p.position.z * scale;
      const fx = -Math.sin(p.yaw);
      const fz = -Math.cos(p.yaw);
      const ang = Math.atan2(fz, fx);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = '#eafcff';
      ctx.shadowColor = 'rgba(115, 232, 255, 0.9)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(0, 2.6);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Borda
    ctx.strokeStyle = 'rgba(130, 210, 255, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c, c, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}
