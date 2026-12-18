// ===== ECLIPSE: SUPORTE A CONTROLE (GAMEPAD API) =====
// Funciona com qualquer controle mapeado como gamepad padrão (Xbox, PlayStation, Switch etc.).
const GAMEPAD = {
  active: null,
  id: '',
  connected: false,
  prevButtons: [],
  focusEl: null,
  wantKey: '',
  uiDir: '',
  uiNext: 0,

  button(pad, i) {
    const b = pad && pad.buttons ? pad.buttons[i] : null;
    if (b == null) return { pressed: false, value: 0 };
    if (typeof b === 'number') return { pressed: b > .5, value: b };
    const value = typeof b.value === 'number' ? b.value : (b.pressed ? 1 : 0);
    return { pressed: !!b.pressed || value > .5, value };
  },

  axis(pad, i) {
    const v = pad && pad.axes && typeof pad.axes[i] === 'number' ? pad.axes[i] : 0;
    const dz = .2, a = Math.abs(v);
    if (a < dz) return 0;
    return Math.sign(v) * Math.min(1, (a - dz) / (1 - dz));
  },

  label() {
    const id = this.id || '';
    if (/xbox/i.test(id)) return 'Xbox';
    if (/dualsense|dualshock|playstation/i.test(id)) return 'PlayStation';
    if (/switch|pro controller/i.test(id)) return 'Nintendo Switch';
    if (/gamepad|controller|controle/i.test(id)) return 'Gamepad';
    return id.split(' ').slice(0, 3).join(' ') || 'Controle';
  },

  isTitleActive() {
    const t = document.getElementById('title-screen');
    return gameState.phase === 'title' && !gameState.modal && t && !t.classList.contains('hidden');
  },

  // ---------- NAVEGAÇÃO DE INTERFACE (título e menus) ----------
  candidates() {
    const root = gameState.modal ? document.getElementById('modal-layer') : document.getElementById('title-screen');
    if (!root) return [];
    const els = root.querySelectorAll('button, [data-act], [role="button"], .class-card');
    const out = [];
    for (const el of els) {
      if (el.disabled) continue;
      if (el.dataset && el.dataset.act === 'none') continue;
      if (el.getAttribute('aria-disabled') === 'true') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
      if (out.indexOf(el) < 0) out.push(el);
    }
    // Remove elementos que contenham outro candidato (ex.: wrapper com data-act em volta de botão)
    return out.filter(el => !out.some(other => other !== el && el.contains(other)));
  },

  focusKey(el) {
    if (!el) return '';
    const d = el.dataset || {};
    return [el.tagName, el.id || '', d.act || '', d.tab || '', d.id || '', d.menu || '', d.class || ''].join('|');
  },

  isCloseControl(el) {
    if (!el) return false;
    const act = el.dataset ? el.dataset.act : '';
    return act === 'close' || act === 'dlgclose' || el.classList.contains('modal-close');
  },

  preferredFocus(list) {
    return list.find(el => !this.isCloseControl(el)) || list[0] || null;
  },

  setFocus(el) {
    if (this.focusEl === el) return;
    if (this.focusEl) this.focusEl.classList.remove('gp-focus');
    this.focusEl = el || null;
    this.wantKey = '';
    if (this.focusEl) {
      this.focusEl.classList.add('gp-focus');
      try { this.focusEl.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
    }
  },

  releaseUI() {
    if (this.focusEl) this.focusEl.classList.remove('gp-focus');
    this.focusEl = null;
    this.wantKey = '';
    this.uiDir = '';
    this.uiNext = 0;
  },

  ensureFocus() {
    const list = this.candidates();
    if (!list.length) { this.setFocus(null); return; }
    if (!this.focusEl || !this.focusEl.isConnected || list.indexOf(this.focusEl) < 0) {
      let next = null;
      if (this.wantKey) next = list.find(el => this.focusKey(el) === this.wantKey) || null;
      if (!next) next = this.preferredFocus(list);
      this.setFocus(next);
    } else if (!this.focusEl.classList.contains('gp-focus')) {
      this.focusEl.classList.add('gp-focus');
    }
  },

  moveFocus(dx, dy) {
    const list = this.candidates();
    if (!list.length) { this.setFocus(null); return; }
    if (!this.focusEl || !this.focusEl.isConnected || list.indexOf(this.focusEl) < 0) {
      this.setFocus(list[0]);
      return;
    }
    const cur = this.focusEl.getBoundingClientRect();
    const cx = cur.left + cur.width / 2, cy = cur.top + cur.height / 2;
    let best = null, bestScore = Infinity;
    for (const el of list) {
      if (el === this.focusEl) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2, ey = r.top + r.height / 2;
      const ddx = ex - cx, ddy = ey - cy;
      const along = ddx * dx + ddy * dy;
      if (along <= 4) continue;
      const perp = Math.abs(ddx * dy - ddy * dx);
      const dist = Math.hypot(ddx, ddy);
      const score = along + perp * 2.2 + dist * .15;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) {
      this.setFocus(best);
      SFX.play('ui');
    }
  },

  updateUI(dt, pressed, down, lx, ly) {
    this.ensureFocus();

    // B / Start fecham a janela atual
    if (gameState.modal) {
      if (UI.modalKind !== 'death' && (down(1) || down(9))) {
        UI.closeModal();
        SFX.play('ui');
        this.releaseUI();
        return;
      }
      if (down(0) && this.focusEl) {
        this.wantKey = this.focusKey(this.focusEl);
        this.focusEl.click();
        SFX.play('ui');
        return;
      }
    } else if (down(0) && this.focusEl) {
      this.wantKey = this.focusKey(this.focusEl);
      this.focusEl.click();
      SFX.play('ui');
      return;
    }

    let dx = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0);
    let dy = (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0);
    if (!dx && Math.abs(lx) > .55) dx = Math.sign(lx);
    if (!dy && Math.abs(ly) > .55) dy = Math.sign(ly);
    if (dx && dy) { if (Math.abs(lx) > Math.abs(ly)) dy = 0; else dx = 0; }
    if (!dx && !dy) { this.uiDir = ''; this.uiNext = 0; return; }

    const dir = dx + ',' + dy;
    const now = performance.now();
    if (dir !== this.uiDir) {
      this.uiDir = dir; this.uiNext = now + 320;
      this.moveFocus(dx, dy);
      // Roda de classes no título: focar já pré-seleciona para mostrar os detalhes
      if (!gameState.modal && this.focusEl && this.focusEl.classList.contains('class-card')) this.focusEl.click();
    } else if (now >= this.uiNext) {
      this.uiNext = now + 140;
      this.moveFocus(dx, dy);
    }
  },

  // ---------- LOOP PRINCIPAL ----------
  update(dt) {
    let pad = null;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const g of pads) {
        if (g && g.connected !== false && g.buttons && g.buttons.length) { pad = g; break; }
      }
    } catch (e) { pad = null; }

    const was = this.connected;
    this.connected = !!pad;
    this.active = pad;
    if (!pad) {
      if (was) {
        UI.toast('Controle desconectado.', '');
        if (typeof SFX !== 'undefined') SFX.play('blocked');
      }
      this.prevButtons = [];
      this.releaseUI();
      Input.padX = 0; Input.padY = 0; Input.padRun = false; Input.flyUp = false; Input.flyDown = false;
      return;
    }

    this.id = pad.id || 'Controle';
    const buttons = [];
    const nBtn = Math.max(16, pad.buttons.length);
    for (let i = 0; i < nBtn; i++) buttons[i] = this.button(pad, i);
    const prev = this.prevButtons;
    const pressed = i => !!(buttons[i] && buttons[i].pressed);
    const value = i => buttons[i] ? buttons[i].value : 0;
    const down = i => pressed(i) && !(prev[i] && prev[i].pressed);

    if (!was) {
      UI.toast(`<b>Controle conectado:</b> ${esc(this.label())}. Pressione <b>Start</b> para abrir o menu.`, 'good');
      if (typeof SFX !== 'undefined') SFX.play('ui');
      // Evita disparar ações com botões que já estavam pressionados ao conectar
      for (let i = 0; i < buttons.length; i++) prev[i] = buttons[i];
    }

    const lx = this.axis(pad, 0), ly = this.axis(pad, 1);
    const rx = this.axis(pad, 2), ry = this.axis(pad, 3);
    Input.padX = 0; Input.padY = 0; Input.padRun = false; Input.flyUp = false; Input.flyDown = false;

    // 1) Menus e tela inicial
    if (gameState.modal || this.isTitleActive()) {
      this.updateUI(dt, pressed, down, lx, ly);
      this.prevButtons = buttons;
      return;
    }

    // 2) Jogo ativo
    const p = gameState.player;
    const playing = gameState.phase === 'play' && !gameState.paused && p && !p.dead;
    if (playing) {
      this.releaseUI();
      Input.padX = lx;
      Input.padY = -ly;
      Input.padRun = pressed(10); // L3 corre

      // Câmera pelo analógico direito
      if (rx || ry) {
        const sens = gameState.settings.sensitivity || 1;
        ENGINE.yaw -= rx * 2.7 * sens * dt;
        ENGINE.pitch = clamp(ENGINE.pitch - ry * 1.9 * sens * dt * (gameState.settings.invertY ? -1 : 1), -.08, 1.18);
      }

      const flying = p.isFlyingMount();
      if (flying) {
        Input.flyUp = pressed(0);   // A sobe
        Input.flyDown = pressed(1); // B desce
      }

      // Ataque / baforada (gatilho direito)
      if (value(7) > .35) {
        if (flying) p.dragonBreath(); else p.attack();
      }
      // A interage no chão; B esquiva no chão
      if (!flying && down(0)) interact();
      if (!flying && down(1)) p.dodge();
      // Habilidades: X, Y, LB, RB
      if (down(2)) p.useSkill(0);
      if (down(3)) p.useSkill(1);
      if (down(4)) p.useSkill(2);
      if (down(5)) p.useSkill(3);
      // Gatilho esquerdo: poção
      if (down(6)) p.usePotion();
      // D-pad: cima poção/baforada, baixo montaria, esquerda diário, direita mapa
      if (down(12)) { if (flying) p.dragonBreath(); else p.usePotion(); }
      if (down(13)) p.toggleMount();
      if (down(14)) UI.openDiary();
      if (down(15)) UI.openMenu('map');
      // Back: missões / Start: menu de opções
      if (down(8)) UI.openMenu('quests');
      if (down(9)) UI.openMenu('settings');
    } else {
      this.releaseUI();
    }

    this.prevButtons = buttons;
  },
};
