// ===== ECLIPSE: MINIMAPA, MAPA-MÚNDI, RÓTULOS, BARRA DE CHEFE E VITÓRIA =====
Object.assign(UI, {
  plateMap: new Map(),
  npcTagMap: new Map(),
  mapCanvasCache: null,

  ensureLabels() {
    if (this.labelsEl && this.labelsEl.isConnected) return this.labelsEl;
    const hud = document.getElementById('hud');
    if (!hud) return null;
    const d = document.createElement('div');
    d.id = 'world-labels';
    d.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2';
    hud.appendChild(d);
    this.labelsEl = d;
    return d;
  },

  projectPoint(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(ENGINE.camera);
    return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, ok: v.z > -1 && v.z < 1 };
  },

  // ---------- RÓTULOS DE INIMIGOS ----------
  updatePlates() {
    const layer = this.ensureLabels();
    if (!layer) return;
    const p = gameState.player;
    if (!p || p.dead) { this.clearPlates(); return; }
    const seen = new Set();
    for (const e of Enemies.list) {
      if (!e.alive || e.isBoss) continue;
      const d = dist2D(p.pos.x, p.pos.z, e.pos.x, e.pos.z);
      if (d > 45) continue;
      const s = this.projectPoint(e.pos.x, e.pos.y + e.height + .35, e.pos.z);
      if (!s.ok) continue;
      let el = this.plateMap.get(e.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'enemy-plate';
        el.innerHTML = '<div class="ename"></div><div class="ebar"><i></i></div><div class="estat"></div>';
        layer.appendChild(el);
        this.plateMap.set(e.id, el);
      }
      seen.add(e.id);
      el.style.left = s.x + 'px';
      el.style.top = s.y + 'px';
      el.style.opacity = d > 38 ? String(clamp((45 - d) / 7, 0, 1)) : '1';
      const nameEl = el.firstChild;
      const label = e.name + ' · Nv ' + e.level;
      if (nameEl.textContent !== label) nameEl.textContent = label;
      nameEl.className = 'ename' + (e.level >= (p.level + 4) ? ' elite' : '');
      el.children[1].firstChild.style.width = clamp(e.hp / e.maxHp, 0, 1) * 100 + '%';
      const stat = Math.ceil(e.hp) + ' / ' + e.maxHp;
      if (el.children[2].textContent !== stat) el.children[2].textContent = stat;
    }
    for (const [id, el] of this.plateMap) {
      if (!seen.has(id)) { el.remove(); this.plateMap.delete(id); }
    }
  },
  clearPlates() {
    for (const [, el] of this.plateMap) el.remove();
    this.plateMap.clear();
  },
  removePlate(e) {
    const el = this.plateMap.get(e.id);
    if (el) { el.remove(); this.plateMap.delete(e.id); }
    if (this.bossEl === e) this.hideBoss();
  },

  // ---------- RÓTULOS DE NPC / SANTUÁRIO / QUADRO ----------
  updateNpcTags() {
    const layer = this.ensureLabels();
    if (!layer) return;
    const p = gameState.player;
    if (!p || p.dead) { return; }
    const seen = new Set();
    for (const it of WORLD.interactables) {
      const key = it.name + '|' + it.type;
      const d = dist2D(p.pos.x, p.pos.z, it.pos.x, it.pos.z);
      if (d > 26) continue;
      const yOff = it.type === 'shrine' ? 4.2 : it.type === 'questboard' ? 2.9 : 2.45;
      const s = this.projectPoint(it.pos.x, it.pos.y + yOff, it.pos.z);
      if (!s.ok) continue;
      let el = this.npcTagMap.get(key);
      if (!el) {
        el = document.createElement('div');
        el.className = 'npc-tag';
        el.innerHTML = '<span></span><small></small>';
        layer.appendChild(el);
        this.npcTagMap.set(key, el);
      }
      seen.add(key);
      el.style.left = s.x + 'px';
      el.style.top = s.y + 'px';
      el.style.opacity = d > 20 ? String(clamp((26 - d) / 6, 0, 1)) : '1';
      const nm = el.firstChild, sb = el.lastChild;
      const short = it.name.length > 26 ? it.name.slice(0, 24) + '…' : it.name;
      if (nm.textContent !== short) nm.textContent = short;
      if (sb.textContent !== (it.sub || '')) sb.textContent = it.sub || '';
    }
    for (const [key, el] of this.npcTagMap) {
      if (!seen.has(key)) { el.remove(); this.npcTagMap.delete(key); }
    }
  },

  // ---------- BARRA DE CHEFE ----------
  setBoss(e) { this.bossEl = e; },
  updateBossBar() {
    const bar = document.getElementById('boss-bar');
    if (!bar) return;
    const b = this.bossEl && this.bossEl.alive ? this.bossEl : (Enemies.boss && Enemies.boss.alive ? Enemies.boss : null);
    const p = gameState.player;
    if (!b || !p || p.dead || dist2D(p.pos.x, p.pos.z, b.pos.x, b.pos.z) > 85) { this.hideBoss(); return; }
    bar.classList.remove('hidden');
    document.getElementById('boss-name').textContent = b.name;
    document.getElementById('boss-fill').style.width = clamp(b.hp / b.maxHp, 0, 1) * 100 + '%';
    document.getElementById('boss-sub').textContent = 'Nível ' + b.level + ' · ' + Math.ceil(b.hp) + ' / ' + b.maxHp + (b.def.undead ? ' · morto-vivo' : b.def.element === 'fire' ? ' · ígneo' : b.def.element === 'ice' ? ' · gélido' : '');
  },
  hideBoss() {
    const bar = document.getElementById('boss-bar');
    if (bar) bar.classList.add('hidden');
  },

  // ---------- MAPA-MÚNDI PRÉ-RENDERIZADO ----------
  worldMapCanvas() {
    if (this.mapCanvasCache) return this.mapCanvasCache;
    const N = 180;
    const c = makeCanvas(N, N);
    const g = c.getContext('2d');
    const img = g.createImageData(N, N);
    const radius = WORLD_RADIUS;
    const tmp = new THREE.Color();
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const wx = (x / (N - 1) * 2 - 1) * radius;
        const wz = (y / (N - 1) * 2 - 1) * radius;
        const i = (y * N + x) * 4;
        const d = Math.hypot(wx, wz);
        if (d > radius) { img.data[i + 3] = 0; continue; }
        const h = terrainHeight(wx, wz);
        tmp.copy(terrainColorAt(wx, wz, h, .35));
        const shade = clamp(.78 + h * .008, .55, 1.2);
        img.data[i] = clamp(tmp.r * 255 * shade, 0, 255);
        img.data[i + 1] = clamp(tmp.g * 255 * shade, 0, 255);
        img.data[i + 2] = clamp(tmp.b * 255 * shade, 0, 255);
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    this.mapCanvasCache = c;
    return c;
  },

  drawMinimap() {
    const cv = document.getElementById('minimap');
    if (!cv || !gameState.player) return;
    const g = cv.getContext('2d');
    const W = cv.width, C = W / 2, R = C - 5;
    const p = gameState.player;
    const VIEW = 150;
    g.clearRect(0, 0, W, W);
    g.save();
    g.beginPath(); g.arc(C, C, R, 0, TAU); g.clip();
    g.fillStyle = '#0a0f18'; g.fillRect(0, 0, W, W);
    const map = this.worldMapCanvas();
    const size = map.width;
    const sx = ((p.pos.x + WORLD_RADIUS) / (WORLD_RADIUS * 2)) * size - (VIEW / (WORLD_RADIUS * 2)) * size;
    const sy = ((p.pos.z + WORLD_RADIUS) / (WORLD_RADIUS * 2)) * size - (VIEW / (WORLD_RADIUS * 2)) * size;
    const sw = (VIEW * 2 / (WORLD_RADIUS * 2)) * size;
    g.imageSmoothingEnabled = true;
    g.drawImage(map, sx, sy, sw, sw, 0, 0, W, W);
    // escurecimento e vinheta
    const vg = g.createRadialGradient(C, C, R * .5, C, C, R);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,7,12,.55)');
    g.fillStyle = vg; g.fillRect(0, 0, W, W);

    const toMap = (wx, wz) => ({ x: C + (wx - p.pos.x) / VIEW * R, y: C + (wz - p.pos.z) / VIEW * R });
    // pontos de interesse
    for (const poi of Object.values(POIS)) {
      const q = toMap(poi.pos[0], poi.pos[1]);
      if (Math.hypot(q.x - C, q.y - C) > R + 8) continue;
      const done = p.bossesDefeated[poi.boss];
      g.save();
      g.translate(q.x, q.y);
      g.fillStyle = done ? 'rgba(140,150,170,.85)' : (poi.boss === 'dragao_cinza' ? '#ff8a4f' : poi.boss === 'guardiao_cristal' ? '#8fe9ff' : '#c3b6ff');
      g.beginPath(); g.moveTo(0, -6); g.lineTo(6, 0); g.lineTo(0, 6); g.lineTo(-6, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; g.stroke();
      g.restore();
    }
    // vilas
    for (const v of Object.values(VILLAGES)) {
      const q = toMap(v.pos[0], v.pos[1]);
      if (Math.hypot(q.x - C, q.y - C) > R + 6) continue;
      g.fillStyle = '#ffe08a';
      g.beginPath(); g.arc(q.x, q.y, 4.4, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(60,40,10,.9)'; g.lineWidth = 1.5; g.stroke();
      g.font = '700 11px Trebuchet MS'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,240,200,.95)';
      g.shadowColor = '#000'; g.shadowBlur = 4;
      g.fillText(v.name.replace('Vila ', ''), q.x, q.y - 8);
      g.shadowBlur = 0;
    }
    // inimigos
    for (const e of Enemies.list) {
      if (!e.alive) continue;
      const q = toMap(e.pos.x, e.pos.z);
      if (Math.hypot(q.x - C, q.y - C) > R - 3) continue;
      g.fillStyle = e.isBoss ? '#ff5a4f' : 'rgba(255,110,90,.8)';
      g.beginPath(); g.arc(q.x, q.y, e.isBoss ? 3.6 : 1.8, 0, TAU); g.fill();
    }
    // waypoint
    if (WORLD.waypoint) {
      const q = toMap(WORLD.waypoint.x, WORLD.waypoint.z);
      const dd = Math.hypot(q.x - C, q.y - C);
      if (dd > R - 8) { q.x = C + (q.x - C) / dd * (R - 12); q.y = C + (q.y - C) / dd * (R - 12); }
      g.fillStyle = '#8fe9ff';
      g.beginPath(); g.moveTo(q.x, q.y - 6); g.lineTo(q.x + 5, q.y); g.lineTo(q.x, q.y + 6); g.lineTo(q.x - 5, q.y); g.closePath(); g.fill();
    }
    // jogador
    g.save();
    g.translate(C, C);
    g.rotate(Math.atan2(Math.sin(p.yaw), -Math.cos(p.yaw)));
    g.fillStyle = '#ffffff';
    g.strokeStyle = 'rgba(20,30,50,.9)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath();
    g.fill(); g.stroke();
    g.restore();
    g.restore();
    // anel externo
    g.strokeStyle = 'rgba(246,198,107,.55)'; g.lineWidth = 3;
    g.beginPath(); g.arc(C, C, R, 0, TAU); g.stroke();
  },

  drawBigMap() {
    const cv = document.getElementById('big-map');
    if (!cv) return;
    const g = cv.getContext('2d');
    const W = cv.width, C = W / 2, R = C - 14;
    const p = gameState.player;
    g.clearRect(0, 0, W, W);
    g.save();
    g.beginPath(); g.arc(C, C, R, 0, TAU); g.clip();
    g.fillStyle = '#0a1018'; g.fillRect(0, 0, W, W);
    const map = this.worldMapCanvas();
    g.imageSmoothingEnabled = true;
    g.drawImage(map, 0, 0, map.width, map.height, C - R, C - R, R * 2, R * 2);
    const vg = g.createRadialGradient(C, C, R * .55, C, C, R);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,7,12,.5)');
    g.fillStyle = vg; g.fillRect(0, 0, W, W);
    const toMap = (wx, wz) => ({ x: C + (wx / WORLD_RADIUS) * R, y: C + (wz / WORLD_RADIUS) * R });
    // regiões
    for (const r of Object.values(REGIONS)) {
      const q = toMap(r.center[0], r.center[1]);
      g.font = 'italic 700 17px Georgia'; g.textAlign = 'center';
      g.fillStyle = 'rgba(255,255,255,.30)';
      g.fillText(r.name, q.x, q.y);
      g.font = '600 11px Trebuchet MS';
      g.fillStyle = 'rgba(255,255,255,.22)';
      g.fillText('Nv ' + r.level[0] + '–' + r.level[1], q.x, q.y + 15);
    }
    // POIs
    for (const poi of Object.values(POIS)) {
      const q = toMap(poi.pos[0], poi.pos[1]);
      const done = p?.bossesDefeated[poi.boss];
      const col = done ? '#9aa6ba' : (poi.boss === 'dragao_cinza' ? '#ff8a4f' : poi.boss === 'guardiao_cristal' ? '#8fe9ff' : '#c3b6ff');
      g.save(); g.translate(q.x, q.y);
      g.fillStyle = col;
      g.beginPath(); g.moveTo(0, -9); g.lineTo(9, 0); g.lineTo(0, 9); g.lineTo(-9, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 2; g.stroke();
      g.restore();
      g.font = '700 12px Trebuchet MS'; g.textAlign = 'center'; g.fillStyle = col;
      g.shadowColor = '#000'; g.shadowBlur = 5;
      g.fillText(poi.name, q.x, q.y - 14);
      g.shadowBlur = 0;
      if (done) { g.font = '11px Trebuchet MS'; g.fillStyle = 'rgba(200,220,200,.8)'; g.fillText('derrotado', q.x, q.y + 20); }
    }
    // vilas
    for (const v of Object.values(VILLAGES)) {
      const q = toMap(v.pos[0], v.pos[1]);
      g.fillStyle = '#ffe08a';
      g.beginPath(); g.arc(q.x, q.y, 6, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(60,40,10,.9)'; g.lineWidth = 2; g.stroke();
      g.font = '700 13px Trebuchet MS'; g.textAlign = 'center'; g.fillStyle = '#fff0c8';
      g.shadowColor = '#000'; g.shadowBlur = 5;
      g.fillText(v.name, q.x, q.y - 12);
      g.shadowBlur = 0;
    }
    // waypoint
    if (WORLD.waypoint) {
      const q = toMap(WORLD.waypoint.x, WORLD.waypoint.z);
      g.fillStyle = '#8fe9ff';
      g.beginPath(); g.moveTo(q.x, q.y - 10); g.lineTo(q.x + 8, q.y); g.lineTo(q.x, q.y + 10); g.lineTo(q.x - 8, q.y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(10,30,40,.8)'; g.lineWidth = 2; g.stroke();
    }
    // jogador
    if (p) {
      const q = toMap(p.pos.x, p.pos.z);
      g.save(); g.translate(q.x, q.y); g.rotate(Math.atan2(Math.sin(p.yaw), -Math.cos(p.yaw)));
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(20,30,50,.9)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(0, -12); g.lineTo(9, 9); g.lineTo(0, 4); g.lineTo(-9, 9); g.closePath();
      g.fill(); g.stroke();
      g.restore();
    }
    g.restore();
    // moldura
    g.strokeStyle = 'rgba(246,198,107,.5)'; g.lineWidth = 4;
    g.beginPath(); g.arc(C, C, R, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
    g.beginPath(); g.arc(C, C, R * .66, 0, TAU); g.stroke();
    g.beginPath(); g.arc(C, C, R * .33, 0, TAU); g.stroke();
    g.font = '700 14px Trebuchet MS'; g.textAlign = 'center'; g.fillStyle = 'rgba(246,198,107,.85)';
    g.fillText('N', C, 20);
  },

  mapClick(e) {
    const cv = document.getElementById('big-map');
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * cv.width;
    const y = (e.clientY - r.top) / r.height * cv.height;
    const C = cv.width / 2, R = C - 14;
    if (Math.hypot(x - C, y - C) > R) return;
    const wx = (x - C) / R * WORLD_RADIUS;
    const wz = (y - C) / R * WORLD_RADIUS;
    if (Math.hypot(wx, wz) > WORLD_RADIUS) return;
    WORLD.setWaypoint(wx, wz);
    SFX.play('ui');
    this.toast('Destino marcado no mapa.', 'good');
    this.drawBigMap();
    const info = document.getElementById('waypoint-info');
    if (info) info.textContent = 'Destino marcado. Siga a estrela no minimapa.';
  },

  openHelp() {
    if (!gameState.player) {
      this.modalKind = 'help-title';
      this.setModalHTML(`<div class="modal narrow">
        <div class="modal-head"><h2>Como jogar</h2><span class="sub">ECLIPSE · O Despertar dos Mundos</span><button class="modal-close" data-act="close">✕</button></div>
        <div class="modal-body">${HELP_HTML}</div>
        <div class="modal-foot"><span style="flex:1"></span><button class="btn small ghost" data-act="close">Fechar</button></div>
      </div>`);
    } else {
      this.openMenu('help');
    }
  },

  showVictory() {
    const p = gameState.player; if (!p) return;
    this.modalKind = 'victory';
    gameState.modal = true; gameState.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    this.setModalHTML(`<div class="dlg-paper" style="text-align:center;border-color:rgba(246,198,107,.55);max-width:560px">
      <div style="padding:26px 22px 12px">
        <div style="font-size:44px;filter:drop-shadow(0 0 24px rgba(255,207,106,.8))">✦</div>
        <h2 style="font-family:var(--serif);font-size:30px;margin:8px 0 4px;color:#ffe08a">O Eclipse se rompe</h2>
        <p class="muted" style="margin:0 0 14px">Os quatro guardiões caíram. A luz volta a correr por Aurélia — e seu nome será lembrado.</p>
        <div class="grid3" style="margin:0 auto 14px">
          <div class="panel"><div class="muted tiny">Nível</div><b>${p.level}</b></div>
          <div class="panel"><div class="muted tiny">Abates</div><b>${p.stats.kills}</b></div>
          <div class="panel"><div class="muted tiny">Missões</div><b>${p.stats.quests}</b></div>
        </div>
        <p class="small muted">Continue explorando: ainda há contratos, guildas, montarias e segredos esperando por você em Aurélia.</p>
        <button class="btn primary wide" data-act="close" style="max-width:320px;margin:10px auto 0">Continuar explorando</button>
      </div>
    </div>`);
    SFX.play('level');
  },
});
