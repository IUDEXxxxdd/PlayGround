// ===== ECLIPSE: INTERFACE, HUD, TÍTULO E NÚCLEO =====
const UI = {
  selectedClass: 'espadachim', modalTab: 'char', modalKind: null, modalPayload: {},
  selectedItem: null, hot: [], mobSkills: [], zone: null, lastMinimap: 0, qtTimer: 0,
  hintShown: false, hudReady: false, shopMode: 'buy',

  init() {
    const root = document.getElementById('ui-root');
    root.innerHTML = `
      <div id="loading">
        <div class="rune">✦</div>
        <h2>ECLIPSE</h2>
        <p id="loading-text">Tecendo o continente de Aurélia…</p>
        <div style="width:min(340px,70vw);height:5px;margin-top:18px;background:rgba(255,255,255,.1);border-radius:5px;overflow:hidden"><i id="loading-bar" style="display:block;height:100%;width:4%;background:linear-gradient(90deg,#f6c66b,#ff8a4f);transition:width .3s"></i></div>
      </div>
      <div id="title-screen" class="hidden">
        <div class="title-left">
          <div class="eyebrow">RPG de mundo aberto · combate em tempo real</div>
          <h1 class="logo"><span>ECLIPSE</span><em>O Despertar</em><small>dos Mundos</small></h1>
          <p class="tagline">Quando a última luz do sol se apagar, quatro herdeiros escolherão o destino de Aurélia.</p>
          <div class="class-grid" id="class-grid"></div>
          <div class="class-detail" id="class-detail"></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center">
            <input id="hero-name" maxlength="16" value="Aurora" aria-label="Nome do herói"
              style="flex:1;min-width:170px;background:rgba(11,14,23,.9);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:10px 13px;color:#f6ecd7;font-size:14px;font-weight:700;outline:none">
            <button class="btn primary" id="btn-start">Iniciar jornada</button>
            <button class="btn" id="btn-continue" style="display:none">Continuar</button>
          </div>
          <div class="title-actions">
            <button class="btn ghost small" id="btn-title-help">Como jogar</button>
            <button class="btn ghost small" id="btn-title-audio">Som: ligado</button>
          </div>
        </div>
        <div class="title-right-note">Um mundo aberto de <b>4 regiões</b><br>4 classes · 4 chefes · guildas e montarias</div>
      </div>
      <div id="hud" class="hidden">
        <div class="hud-tl">
          <div class="minimap-wrap"><canvas id="minimap" width="300" height="300"></canvas><div class="compass-n">N</div><div class="region-chip" id="region-chip">Vale da Aurora</div></div>
          <div class="vitals">
            <div class="v-top"><span class="v-name" id="hud-name">Andarilho</span><span class="v-lvl" id="hud-level">Nv 1</span><span class="rank-badge" id="hud-guild">Sem guilda</span></div>
            <div class="bar hp"><i id="hp-fill"></i><span id="hp-text">100 / 100</span></div>
            <div class="bar mp"><i id="mp-fill"></i><span id="mp-text">50 / 50</span></div>
            <div class="bar st"><i id="xp-fill"></i></div>
            <div class="bar st" style="height:7px"><i id="ult-fill" style="background:linear-gradient(90deg,#b8563e,#ffd27a)"></i></div>
          </div>
        </div>
        <div class="hud-tr">
          <div class="tr-row">
            <span class="chip gold" id="gold-chip">0 ◈</span>
            <button class="icon-btn" data-menu="char" title="Personagem (C)">C</button>
            <button class="icon-btn" data-menu="inv" title="Inventário (I)">I</button>
            <button class="icon-btn" data-menu="diary" title="Diário (J)">J</button>
            <button class="icon-btn" data-menu="quests" title="Missões (K)">K</button>
            <button class="icon-btn" data-menu="map" title="Mapa (M)">M</button>
          </div>
          <div class="tr-row">
            <button class="icon-btn" data-menu="guild" title="Guilda (G)">⚑</button>
            <button class="icon-btn" data-menu="help" title="Ajuda (F1)">?</button>
            <button class="icon-btn" data-menu="settings" title="Opções (Tab)">⚙</button>
            <button class="icon-btn" id="btn-audio-hud" title="Ligar/desligar som">♪</button>
          </div>
        </div>
        <div id="quest-tracker"><h4>Missões</h4><div id="quest-list"><div class="qt-obj muted">Sem missões ativas.</div></div></div>
        <div id="boss-bar" class="hidden"><div class="boss-name" id="boss-name"></div><div class="bar"><i id="boss-fill"></i></div><div class="boss-sub" id="boss-sub"></div></div>
        <div id="tutorial-box"><h4>Tutorial <span id="tut-count">0/5</span></h4><div id="tut-list"></div></div>
        <div id="prompt" class="hidden"></div>
        <div id="zone-title"><b></b><span></span></div>
        <div id="hotbar"></div>
        <div class="basic-hint" id="basic-hint"><b>Clique</b> atacar · <b>Shift</b> correr · <b>Espaço</b> esquivar</div>
        <div id="vignette"></div>
        <div id="damage-layer"></div>
        <div id="mobile-controls">
          <div id="joy-zone"><div id="joy-base"><div id="joy-knob"></div></div></div>
          <div id="look-zone"></div>
          <div class="mob-btns" id="mob-btns"></div>
        </div>
      </div>
      <div id="toasts"></div>
      <div id="modal-layer"></div>`;
    this.root = root;
    this.loading = document.getElementById('loading');
    this.title = document.getElementById('title-screen');
    this.hud = document.getElementById('hud');
    this.modalLayer = document.getElementById('modal-layer');
    this.toastsEl = document.getElementById('toasts');
    this.damageLayer = document.getElementById('damage-layer');
    this.detectTouch();
    this.bindCore();
    this.buildClassCards();
    this.selectClass('espadachim');
    if (this.bindModal) this.bindModal();
  },

  detectTouch() {
    if (isTouchDevice()) document.body.classList.add('touch');
  },
  bindCore() {
    document.getElementById('btn-start').addEventListener('click', () => {
      const name = (document.getElementById('hero-name').value || '').trim() || 'Andarilho';
      SFX.init(); SFX.play('ui');
      this.startGame(this.selectedClass, name);
    });
    document.getElementById('hero-name').addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('btn-start').click();
    });
    const cont = document.getElementById('btn-continue');
    cont.addEventListener('click', () => { SFX.init(); this.continueGame(); });
    document.getElementById('btn-title-help').addEventListener('click', () => { this.openHelp(); });
    document.getElementById('btn-title-audio').addEventListener('click', e => {
      gameState.settings.audio = !gameState.settings.audio;
      e.currentTarget.textContent = 'Som: ' + (gameState.settings.audio ? 'ligado' : 'desligado');
      if (gameState.settings.audio) { SFX.init(); SFX.play('ui'); }
    });
    document.getElementById('btn-audio-hud').addEventListener('click', () => {
      gameState.settings.audio = !gameState.settings.audio;
      this.toast('Som ' + (gameState.settings.audio ? 'ligado' : 'desligado') + '.', 'good');
      if (gameState.settings.audio) SFX.play('ui');
    });
    this.root.querySelectorAll('[data-menu]').forEach(b => {
      b.addEventListener('click', () => {
        if (b.dataset.menu === 'diary') this.openDiary();
        else this.openMenu(b.dataset.menu);
      });
    });
    addEventListener('resize', () => { if (this.modalKind === 'menu' && this.modalTab === 'map') this.drawBigMap(); });
  },

  buildClassCards() {
    const grid = document.getElementById('class-grid');
    grid.innerHTML = '';
    for (const id of CLASS_IDS) {
      const c = CLASSES[id];
      const b = document.createElement('button');
      b.className = 'class-card' + (id === this.selectedClass ? ' sel' : '');
      b.dataset.class = id;
      const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
      drawSkillIcon(cv, c.icon);
      b.appendChild(cv);
      const name = document.createElement('b'); name.textContent = c.short; b.appendChild(name);
      const role = document.createElement('small'); role.textContent = c.ranged ? 'Distância' : 'Corpo a corpo'; b.appendChild(role);
      b.addEventListener('click', () => this.selectClass(id));
      grid.appendChild(b);
    }
  },
  selectClass(id) {
    this.selectedClass = id;
    this.root.querySelectorAll('.class-card').forEach(b => b.classList.toggle('sel', b.dataset.class === id));
    const c = CLASSES[id];
    const detail = document.getElementById('class-detail');
    detail.innerHTML = '';
    const h = document.createElement('h3');
    h.innerHTML = `${esc(c.name)} <small>${esc(c.role)}</small>`;
    detail.appendChild(h);
    const p = document.createElement('p'); p.textContent = c.desc; detail.appendChild(p);
    const tags = document.createElement('div'); tags.className = 'class-tags';
    for (const t of c.tags) { const s = document.createElement('span'); s.className = 'tag' + (t.includes('Dano') || t.includes('Cura') ? ' gold' : ''); s.textContent = t; tags.appendChild(s); }
    detail.appendChild(tags);
    const stats = document.createElement('div'); stats.className = 'class-stats';
    for (const [label, val, max] of [['Vida', c.hp, 150], ['Mana', c.mp, 100], ['Ataque', c.atk, 20], ['Defesa', c.def, 14]]) {
      const d = document.createElement('div'); d.className = 'stat-mini';
      d.innerHTML = `<span>${label}</span><b>${val}</b><div class="stat-bar"><i style="width:${Math.min(100, val / max * 100)}%"></i></div>`;
      stats.appendChild(d);
    }
    detail.appendChild(stats);
    const sk = document.createElement('div');
    sk.style.cssText = 'display:flex;gap:7px;margin-top:9px;align-items:center;flex-wrap:wrap';
    for (const s of c.skills) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;align-items:center;gap:5px;font-size:10px;color:#c9d0e0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:7px;padding:3px 7px 3px 3px';
      const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32; cv.style.cssText = 'width:22px;height:22px;border-radius:5px';
      drawSkillIcon(cv, s.icon);
      wrap.appendChild(cv);
      const span = document.createElement('span'); span.textContent = s.name; wrap.appendChild(span);
      sk.appendChild(wrap);
    }
    detail.appendChild(sk);
  },

  setLoading(text, pct) {
    const t = document.getElementById('loading-text'); if (t) t.textContent = text;
    const b = document.getElementById('loading-bar'); if (b) b.style.width = Math.max(4, Math.min(100, pct)) + '%';
  },
  finishLoading() {
    if (this.loading) this.loading.classList.add('done');
    setTimeout(() => { if (this.loading) this.loading.style.display = 'none'; }, 700);
  },
  showTitle() {
    this.title.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.finishLoading();
    document.getElementById('btn-continue').style.display = SYS.hasSave() ? '' : 'none';
  },

  startGame(classId, name) {
    SYS.newGame(classId, name);
    this.enterGameUI();
    this.toast(`Bem-vindo a Aurélia, <b>${esc(gameState.player.name)}</b>.`, 'quest');
    this.toast('Clique no mundo para travar a câmera e atacar.', '');
  },
  continueGame() {
    if (!SYS.load()) { this.toast('Nenhum save válido encontrado.', 'bad'); return; }
    this.enterGameUI();
    this.toast(`Jornada restaurada. Nível ${gameState.player.level}, ${esc(gameState.player.name)}.`, 'good');
  },
  enterGameUI() {
    this.title.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.hudReady = true;
    gameState.phase = 'play';
    gameState.paused = false;
    this.buildHotbar();
    this.buildMobile();
    this.refreshHUD();
    this.refreshQuests();
    this.refreshTutorial();
    this.zone = null;
    this.updateRegion(true);
    this.lastMinimap = 0;
    document.getElementById('btn-continue').style.display = 'none';
    if (document.pointerLockElement) document.exitPointerLock();
  },

  buildHotbar() {
    const bar = document.getElementById('hotbar');
    if (!bar) return;
    bar.innerHTML = '';
    this.hot = []; this.mobSkills = [];
    const p = gameState.player; if (!p) return;
    const util = (icon, key, color, title, fn, extra = '') => {
      const d = document.createElement('div');
      d.className = 'skill';
      d.title = title;
      d.innerHTML = `<span style="display:grid;place-items:center;height:100%;font-size:24px;color:${color};text-shadow:0 2px 6px #000">${icon}</span><span class="key">${key}</span>${extra}`;
      d.addEventListener('click', fn);
      bar.appendChild(d);
      return d;
    };
    this.potionEl = util('✚', 'Q', '#ff8f9a', 'Poção de vida (Q)', () => p.usePotion(), '<span class="cost" id="potion-count">3</span>');
    this.dodgeEl = util('↻', 'Espaço', '#cfe3ff', 'Esquiva (Espaço)', () => p.dodge());
    for (let i = 0; i < 4; i++) {
      const s = p.skills[i];
      const d = document.createElement('div');
      d.className = 'skill' + (s.ult ? ' ult' : '');
      d.title = `${s.name} — ${s.desc}`;
      d.innerHTML = `<canvas width="96" height="96"></canvas><span class="key">${i + 1}</span><span class="cost">${s.ult ? 'DESPERTAR' : s.mp}</span><div class="cdmask"></div><div class="cdnum"></div>${s.ult ? '<div class="ultg"><i></i></div>' : ''}`;
      drawSkillIcon(d.querySelector('canvas'), s.icon);
      d.addEventListener('click', () => p.useSkill(i));
      bar.appendChild(d);
      this.hot.push({ el: d, mask: d.querySelector('.cdmask'), num: d.querySelector('.cdnum'), ultBar: d.querySelector('.ultg i'), skill: s, index: i });
    }
    this.mountEl = util('♞', 'H', '#ffd27a', 'Montaria (H)', () => p.toggleMount());
  },

  buildMobile() {
    const wrap = document.getElementById('mob-btns');
    if (!wrap) return;
    wrap.innerHTML = '';
    this.mobSkills = [];
    const p = gameState.player; if (!p) return;
    const mk = (cls, icon, fn, key) => {
      const b = document.createElement('div');
      b.className = 'mbtn ' + cls;
      b.innerHTML = `<span style="font-size:20px;display:grid;place-items:center;height:100%">${icon}</span>${key ? `<span class="mk">${key}</span>` : ''}`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
      wrap.appendChild(b);
      return b;
    };
    for (let i = 0; i < 4; i++) {
      const s = p.skills[i];
      const b = document.createElement('div');
      b.className = 'mbtn s' + i + (s.ult ? ' ult' : '');
      b.innerHTML = `<canvas width="96" height="96"></canvas><span class="mk">${i + 1}</span><div class="cdmask"></div><div class="cdnum"></div>`;
      drawSkillIcon(b.querySelector('canvas'), s.icon);
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); p.useSkill(i); });
      wrap.appendChild(b);
      this.mobSkills.push({ el: b, mask: b.querySelector('.cdmask'), num: b.querySelector('.cdnum'), skill: s, index: i });
    }
    mk('attack', '⚔', () => p.attack(), '');
    mk('dodge', '↻', () => p.dodge(), '');
    mk('interact', 'E', () => interact(), '');
    mk('eat', '✚', () => p.usePotion(), '');
    mk('med', '♞', () => p.toggleMount(), '');
    this.bindTouch();
  },
  bindTouch() {
    const zone = document.getElementById('joy-zone'), knob = document.getElementById('joy-knob');
    const base = document.getElementById('joy-base');
    let joyId = null;
    const moveJoy = e => {
      const r = base.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * .42, len = Math.hypot(dx, dy);
      if (len > max) { dx *= max / len; dy *= max / len; }
      Input.joy.x = dx / max; Input.joy.y = -dy / max; Input.joyActive = true;
      knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
    };
    zone.addEventListener('pointerdown', e => { joyId = e.pointerId; zone.setPointerCapture(e.pointerId); moveJoy(e); });
    zone.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
    const end = e => { if (e.pointerId !== joyId) return; joyId = null; Input.joy.x = 0; Input.joy.y = 0; Input.joyActive = false; knob.style.transform = 'translate(-50%,-50%)'; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    const look = document.getElementById('look-zone');
    let lookId = null, lx = 0, ly = 0;
    look.addEventListener('pointerdown', e => { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; look.setPointerCapture(e.pointerId); });
    look.addEventListener('pointermove', e => {
      if (e.pointerId !== lookId) return;
      ENGINE.rotate((e.clientX - lx) * 1.6, (e.clientY - ly) * 1.6);
      lx = e.clientX; ly = e.clientY;
    });
    const lend = e => { if (e.pointerId === lookId) lookId = null; };
    look.addEventListener('pointerup', lend); look.addEventListener('pointercancel', lend);
  },

  refreshHUD() {
    const p = gameState.player; if (!p || !this.hudReady) return;
    document.getElementById('hud-name').textContent = p.name;
    document.getElementById('hud-level').textContent = 'Nv ' + p.level;
    const g = document.getElementById('hud-guild');
    if (p.guild) { g.textContent = GUILDS[p.guild].short; g.style.color = GUILDS[p.guild].color; }
    else { g.textContent = 'Sem guilda'; g.style.color = ''; }
    document.getElementById('gold-chip').innerHTML = `${p.gold} ◈`;
    this.updateBars();
    this.updateHotbar();
  },
  updateBars() {
    const p = gameState.player; if (!p) return;
    const hp = clamp(p.hp / p.maxHp, 0, 1), mp = clamp(p.mp / p.maxMp, 0, 1);
    const xp = clamp(p.xp / xpNeeded(p.level), 0, 1);
    const hf = document.getElementById('hp-fill'), mf = document.getElementById('mp-fill'), xf = document.getElementById('xp-fill'), uf = document.getElementById('ult-fill');
    if (!hf) return;
    hf.style.width = hp * 100 + '%'; mf.style.width = mp * 100 + '%'; xf.style.width = xp * 100 + '%'; uf.style.width = p.awakening + '%';
    document.getElementById('hp-text').textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    document.getElementById('mp-text').textContent = `${Math.ceil(p.mp)} / ${p.maxMp}`;
    const gold = document.getElementById('gold-chip'); if (gold) gold.innerHTML = `${p.gold} ◈`;
    const pot = document.getElementById('potion-count'); if (pot) pot.textContent = p.countItem('pocao_vida') + p.countItem('pocao_maior');
    if (this.mountEl) this.mountEl.style.borderColor = p.mounted ? 'var(--gold)' : '';
  },
  updateHotbar() {
    const p = gameState.player; if (!p) return;
    for (const h of this.hot) {
      const s = h.skill, i = h.index;
      if (s.ult) {
        const charge = p.awakening / 100;
        if (h.ultBar) h.ultBar.style.width = (charge * 100) + '%';
        h.el.classList.toggle('ready', charge >= 1);
        h.mask.style.display = charge < 1 ? 'block' : 'none';
        h.mask.style.setProperty('--p', ((1 - charge) * 100) + '%');
        h.num.textContent = charge < 1 ? Math.ceil(p.awakening) + '%' : '';
      } else {
        const cd = p.cooldowns[i] || 0;
        h.mask.style.display = cd > 0 ? 'block' : 'none';
        h.mask.style.setProperty('--p', (cd / s.cd * 100) + '%');
        h.num.textContent = cd > 0 ? cd.toFixed(1) : '';
      }
      h.el.classList.toggle('locked', p.mp < s.mp && !s.ult);
    }
    for (const h of this.mobSkills) {
      const s = h.skill;
      if (s.ult) {
        const charge = p.awakening / 100;
        h.el.classList.toggle('ready', charge >= 1);
        h.mask.style.display = charge < 1 ? 'block' : 'none';
        h.mask.style.setProperty('--p', ((1 - charge) * 100) + '%');
        h.num.textContent = charge < 1 ? Math.ceil(p.awakening) + '%' : '';
      } else {
        const cd = p.cooldowns[h.index] || 0;
        h.mask.style.display = cd > 0 ? 'block' : 'none';
        h.mask.style.setProperty('--p', (cd / s.cd * 100) + '%');
        h.num.textContent = cd > 0 ? cd.toFixed(1) : '';
      }
    }
  },
  refreshQuests() {
    const p = gameState.player; if (!p) return;
    const list = document.getElementById('quest-list'); if (!list) return;
    let html = '';
    if (!p.quests.length) html += '<div class="qt-obj muted">Sem missões ativas. Procure um quadro de contratos nas vilas.</div>';
    for (const q of p.quests.slice(0, 3)) {
      html += `<div class="qt-item"><div class="qt-title"><span>${esc(q.title)}</span><span style="color:${q.completed ? 'var(--green)' : 'var(--teal)'}">${q.have}/${q.need}</span></div>
        <div class="qt-obj"><span>${esc(this.questTargetName(q))}</span><span class="qt-guild">${esc(GUILDS[q.guild]?.short || 'Contrato')}</span></div></div>`;
    }
    if (WORLD.waypoint) {
      const d = Math.round(dist2D(p.pos.x, p.pos.z, WORLD.waypoint.x, WORLD.waypoint.z));
      html += `<div class="qt-item"><div class="qt-title"><span style="color:#8fe9ff">◆ Destino</span><span>${d} m</span></div><div class="qt-obj"><span>Marcado no mapa</span></div></div>`;
    }
    list.innerHTML = html;
  },
  refreshTutorial() {
    const box = document.getElementById('tutorial-box'); if (!box) return;
    if (!gameState.player || gameState.tutorialDone) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    const tut = gameState.tutorial || {};
    const done = TUTORIAL_STEPS.filter(s => tut[s.id]).length;
    document.getElementById('tut-count').textContent = done + '/' + TUTORIAL_STEPS.length;
    let html = '';
    let current = true;
    for (const s of TUTORIAL_STEPS) {
      const isDone = !!tut[s.id];
      const isCur = !isDone && current;
      if (!isDone) current = false;
      html += `<div class="tut-step ${isDone ? 'done' : isCur ? 'cur' : ''}"><i>${isDone ? '✓' : ''}</i><span>${s.text} <span class="muted" style="font-size:10px">${s.hint}</span></span></div>`;
    }
    document.getElementById('tut-list').innerHTML = html;
  },
  updateRegion(force = false) {
    const p = gameState.player; if (!p) return;
    const r = regionAt(p.pos.x, p.pos.z);
    if (force || !this.zone || this.zone !== r.id) {
      this.zone = r.id;
      const zt = document.getElementById('zone-title');
      zt.querySelector('b').textContent = r.name;
      zt.querySelector('span').textContent = r.sub;
      zt.classList.add('show');
      clearTimeout(this.zoneT);
      this.zoneT = setTimeout(() => zt.classList.remove('show'), 2800);
      document.getElementById('region-chip').textContent = r.name;
    }
  },
  updatePrompt() {
    const p = gameState.player; if (!p || p.dead || gameState.modal) { document.getElementById('prompt').classList.add('hidden'); return; }
    const it = WORLD.nearestInteractable(p.pos);
    const prompt = document.getElementById('prompt');
    if (!it) { prompt.classList.add('hidden'); return; }
    const action = it.type === 'shrine' ? 'Descansar' : it.type === 'questboard' ? 'Ver contratos' : it.type === 'merchant' ? 'Negociar' : it.type === 'blacksmith' ? 'Forjar' : it.type === 'stable' ? 'Montarias' : it.type === 'guild' ? 'Guilda' : it.type === 'healer' ? 'Falar' : it.type === 'chest' ? 'Abrir baú' : it.type === 'traveler' ? 'Negociar' : 'Falar';
    prompt.innerHTML = `<kbd>E</kbd><span>${action} · <b>${esc(it.name)}</b></span>`;
    prompt.classList.remove('hidden');
  },
  updateVignette() {
    const p = gameState.player; const v = document.getElementById('vignette');
    if (!p || !v) return;
    const low = p.hp / p.maxHp;
    v.classList.toggle('on', low < .35 && !p.dead);
    v.classList.toggle('max', low < .16 && !p.dead);
  },
  update(dt) {
    if (gameState.phase !== 'play' || !gameState.player) return;
    this.updateBars();
    this.updateHotbar();
    this.updatePrompt();
    this.updateRegion();
    this.updateVignette();
    if (this.updatePlates) this.updatePlates();
    if (this.updateNpcTags) this.updateNpcTags();
    if (this.updateBossBar) this.updateBossBar();
    this.qtTimer -= dt;
    if (this.qtTimer <= 0) { this.qtTimer = 1; this.refreshQuests(); }
    this.lastMinimap -= dt;
    if (this.lastMinimap <= 0) { this.lastMinimap = .09; if (this.drawMinimap) this.drawMinimap(); }
  },

  project(v) {
    const p = v.clone().project(ENGINE.camera);
    return { x: (p.x * .5 + .5) * innerWidth, y: (-p.y * .5 + .5) * innerHeight, ok: p.z > -1 && p.z < 1 };
  },
  damage(pos, text, cls = '') {
    if (!this.damageLayer) return;
    if (!gameState.settings.damageNumbers && cls !== 'heal') return;
    const s = this.project(pos);
    if (!s.ok) return;
    const d = document.createElement('div');
    d.className = 'dmg ' + cls;
    d.textContent = text;
    d.style.left = (s.x + (Math.random() - .5) * 26) + 'px';
    d.style.top = s.y + 'px';
    this.damageLayer.appendChild(d);
    setTimeout(() => d.remove(), 980);
  },
  toast(html, type = '') {
    if (!this.toastsEl) return;
    while (this.toastsEl.children.length > 5) this.toastsEl.firstChild.remove();
    const d = document.createElement('div');
    d.className = 'toast ' + type;
    d.innerHTML = html;
    this.toastsEl.appendChild(d);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 320); }, 3800);
  },
  hurt() {
    const v = document.getElementById('vignette'); if (!v) return;
    v.classList.add('on');
    clearTimeout(this.hurtT);
    this.hurtT = setTimeout(() => { if (!gameState.player || gameState.player.hp / gameState.player.maxHp > .35) v.classList.remove('on'); }, 240);
  },
  denySkill(i) {
    const h = this.hot.find(x => x.index === i);
    if (h) { h.el.classList.remove('deny'); void h.el.offsetWidth; h.el.classList.add('deny'); }
    SFX.play('blocked');
  },
  hintLock(show) {
    if (show || this.hintShown) return;
    this.hintShown = true;
    this.toast('Câmera livre. Clique no mundo para travá-la.', '');
  },
  questTargetName(q) { return SYS.questTargetName(q); },

  setModalHTML(html, cls = '') {
    this.modalLayer.innerHTML = `<div class="modal-backdrop">${html}</div>`;
    this.modalLayer.classList.add('open');
    gameState.modal = true;
    gameState.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
  },
  closeModal() {
    if (this.modalKind === 'death') return;
    this.modalLayer.classList.remove('open');
    this.modalLayer.innerHTML = '';
    this.modalKind = null; this.modalPayload = {};
    gameState.modal = false;
    if (gameState.phase === 'play' && !gameState.player?.dead) gameState.paused = false;
  },
  showDeath() {
    const p = gameState.player; if (!p) return;
    this.modalKind = 'death';
    gameState.modal = true; gameState.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    this.setModalHTML(`<div class="dlg-paper" style="text-align:center;border-color:rgba(255,97,88,.5)">
      <div style="padding:26px 22px 8px">
        <div style="font-size:42px;filter:drop-shadow(0 0 20px rgba(255,80,70,.7))">☠</div>
        <h2 style="font-family:var(--serif);font-size:30px;margin:8px 0 2px;color:#ffb1a0">Você caiu</h2>
        <p class="muted" style="margin:0 0 12px">A aurora ainda não desistiu de você.</p>
        <div class="grid3" style="max-width:420px;margin:0 auto 14px">
          <div class="panel"><div class="muted tiny">Nível</div><b>${p.level}</b></div>
          <div class="panel"><div class="muted tiny">Abates</div><b>${p.stats.kills}</b></div>
          <div class="panel"><div class="muted tiny">Mortes</div><b>${p.stats.deaths}</b></div>
        </div>
        <p class="small muted">Você renascerá no santuário mais próximo e perderá 10% do ouro.</p>
        <button class="btn primary wide" data-act="respawn" style="max-width:320px;margin:10px auto 0">Renascer na aurora</button>
      </div>
    </div>`);
  },
  hideDeath() {
    this.modalKind = null;
    this.modalLayer.classList.remove('open');
    this.modalLayer.innerHTML = '';
    gameState.modal = false; gameState.paused = false;
  },
};
