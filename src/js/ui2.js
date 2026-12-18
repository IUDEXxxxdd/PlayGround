// ===== ECLIPSE: MENUS, INVENTÁRIO, MISSÕES, GUILDA E OPÇÕES =====
const UI_TABS = [
  ['char', 'Personagem'], ['inv', 'Inventário'], ['quests', 'Missões'], ['guild', 'Guilda'],
  ['map', 'Mapa'], ['help', 'Ajuda'], ['settings', 'Opções'],
];

Object.assign(UI, {
  openMenu(tab = 'char') {
    if (!gameState.player) return;
    this.modalTab = tab;
    this.modalKind = 'menu';
    const titles = { char: 'Personagem', inv: 'Inventário', quests: 'Missões', guild: 'Guilda', map: 'Mapa de Aurélia', help: 'Como jogar', settings: 'Opções' };
    const p = gameState.player;
    const tabs = UI_TABS.map(([id, name]) => `<button class="tab ${id === tab ? 'on' : ''}" data-act="tab" data-tab="${id}">${name}</button>`).join('');
    const body = this.panelHTML(tab);
    this.setModalHTML(`<div class="modal">
      <div class="modal-head"><h2>${titles[tab]}</h2><span class="sub">${esc(p.name)} · Nível ${p.level}</span><button class="modal-close" data-act="close">✕</button></div>
      <div class="tabs">${tabs}</div>
      <div class="modal-body">${body}</div>
      <div class="modal-foot"><span class="chip gold">${p.gold} ◈</span><span class="small muted">${p.guild ? esc(GUILDS[p.guild].name) : 'Sem guilda'} · ${p.quests.length}/4 missões</span><span style="flex:1"></span><button class="btn small" data-act="save">Salvar</button><button class="btn small ghost" data-act="close">Fechar</button></div>
    </div>`);
    if (tab === 'map') this.drawBigMap();
  },
  refreshModal() {
    switch (this.modalKind) {
      case 'menu': this.openMenu(this.modalTab); break;
      case 'diary': this.openDiary(); break;
      case 'shop': this.openShop(this.modalPayload.mode || 'buy', this.modalPayload.village); break;
      case 'craft': this.openCraft(this.modalPayload.village); break;
      case 'stables': this.openStables(this.modalPayload.village); break;
      case 'board': this.openBoard(this.modalPayload.village); break;
      case 'dialog': break;
      default: break;
    }
  },
  panelHTML(tab) {
    if (tab === 'char') return this.panelChar();
    if (tab === 'inv') return this.panelInv();
    if (tab === 'quests') return this.panelQuests();
    if (tab === 'guild') return this.panelGuild();
    if (tab === 'map') return this.panelMap();
    if (tab === 'help') return this.panelHelp();
    return this.panelSettings();
  },

  itemName(it) {
    if (!it) return '';
    if (it.type === 'weapon' && WEAPON_NAMES[it.id]) return WEAPON_NAMES[it.id][gameState.player?.classId] || it.name;
    return it.name;
  },
  itemStatsHTML(it) {
    const st = it.stats || {};
    const names = { atk: 'Ataque', def: 'Defesa', hp: 'Vida máx.', mp: 'Mana máx.', crit: 'Crítico', atkPct: 'Dano físico', skillPct: 'Dano de habilidade', healPct: 'Cura', speed: 'Velocidade' };
    let out = '';
    for (const [k, v] of Object.entries(st)) {
      const pct = ['crit', 'atkPct', 'skillPct', 'healPct', 'speed'].includes(k);
      out += `<div class="kv"><span>${names[k] || k}</span><b class="up">+${pct ? Math.round(v * 100) + '%' : v}</b></div>`;
    }
    return out;
  },
  itemTypeLabel(it) {
    return { weapon: 'Arma', armor: 'Armadura', ring: 'Anel', consumable: 'Consumível', material: 'Material' }[it.type] || it.type;
  },
  slotHTML(entry, selected) {
    const it = ITEMS[entry.id]; if (!it) return '<div class="slot"></div>';
    return `<button class="slot ${it.type} ${selected ? 'sel' : ''}" title="${esc(this.itemName(it))}" data-act="invsel" data-id="${entry.id}">
      <span class="ico">${it.icon}</span>${entry.qty > 1 ? `<span class="qty">${entry.qty}</span>` : ''}</button>`;
  },

  panelChar() {
    const p = gameState.player;
    const eq = ['weapon', 'armor', 'ring'].map(slot => {
      const id = p.equip[slot], it = id ? ITEMS[id] : null;
      const labels = { weapon: 'Arma', armor: 'Armadura', ring: 'Anel' };
      return `<button class="equip-slot" data-act="${it ? 'unequip' : 'none'}" data-slot="${slot}"><span>${labels[slot]}</span><b>${it ? esc(this.itemName(it)) : '— vazio —'}</b></button>`;
    }).join('');
    const skills = p.skills.map((s, i) => {
      const rank = p.skillRank(i);
      const maxed = rank >= SKILL_MAX_RANK;
      const cost = p.skillCost(i), cdT = p.skillCooldown(i);
      const rankStats = s.ult
        ? `Posto ${rank}/${SKILL_MAX_RANK} · +${rank * 12}% poder · +${rank * 5}% duração`
        : `Posto ${rank}/${SKILL_MAX_RANK} · +${rank * 12}% dano · ${cdT.toFixed(1)}s recarga · ${cost} MP`;
      return `<div class="recipe">
        <div class="tn-icon" style="background:${s.icon.color}22;border-color:${s.icon.color}55;color:${s.icon.color}">${i + 1}</div>
        <div class="rinfo"><b>${esc(s.name)}</b><small>${esc(s.desc)}</small><small class="gold">${rankStats}</small></div>
        <button class="btn small ${maxed ? 'ghost' : 'primary'}" data-act="skillup" data-i="${i}" ${maxed || p.skillPoints < 1 ? 'disabled' : ''}>${maxed ? 'Máximo' : 'Evoluir'}</button>
      </div>`;
    }).join('');
    const rep = p.guild ? p.rep[p.guild] || 0 : 0;
    const mainDefeated = MAIN_BOSS_KEYS.filter(k => p.bossesDefeated[k]).length;
    const secretDefeated = SECRET_BOSS_KEYS.filter(k => p.bossesDefeated[k]).length;
    const talentCols = TALENT_COLUMNS.map(col => {
      const nodes = Object.values(TALENTS).filter(t => t.col === col.id).map(t => {
        const rank = p.talentRanks?.[t.id] || 0;
        const maxed = rank >= t.max;
        const locked = maxed || p.talentPoints < 1;
        return `<button class="tnode ${maxed ? 'maxed' : ''} ${locked ? 'locked' : ''}" data-act="talent" data-id="${t.id}" ${locked ? 'disabled' : ''}>
          <span class="tn-icon">${t.icon}</span>
          <span><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></span>
          <span class="ranks">${rank}/${t.max}</span>
        </button>`;
      }).join('');
      return `<div class="talent-col"><h3>${esc(col.name)}</h3><div class="tsub">${esc(col.sub)}</div>${nodes}</div>`;
    }).join('');
    return `<div class="grid2">
      <div class="panel"><h3>Equipamento</h3><div class="equip-row">${eq}</div>
        <div style="height:9px"></div>
        <div class="kv"><span>Ataque</span><b>${p.atk}</b></div>
        <div class="kv"><span>Defesa</span><b>${p.def}</b></div>
        <div class="kv"><span>Crítico</span><b>${Math.round(p.crit * 100)}%</b></div>
        <div class="kv"><span>Velocidade</span><b>${p.speed.toFixed(1)}</b></div>
        <div class="kv"><span>Dano de habilidade</span><b>+${Math.round(p.skillPct * 100)}%</b></div>
        <div class="kv"><span>Bônus de cura</span><b>+${Math.round(p.healPct * 100)}%</b></div>
      </div>
      <div class="panel"><h3>${esc(p.cls.name)}</h3>
        <p class="small" style="color:#cfd5e4;margin:0 0 7px">${esc(p.cls.desc)}</p>
        <div class="kv"><span>Vida</span><b>${Math.ceil(p.hp)} / ${p.maxHp}</b></div>
        <div class="kv"><span>Mana</span><b>${Math.ceil(p.mp)} / ${p.maxMp}</b></div>
        <div class="kv"><span>Experiência</span><b>${p.xp} / ${xpNeeded(p.level)}</b></div>
        <div class="kv"><span>Guilda</span><b style="color:${p.guild ? GUILDS[p.guild].color : ''}">${p.guild ? esc(GUILDS[p.guild].name) : 'Nenhuma'}</b></div>
        <div class="kv"><span>Reputação</span><b>${p.guild ? guildRank(rep).name + ' · ' + rep : '—'}</b></div>
        <div class="kv"><span>Montaria</span><b>${p.mounts.length ? esc(MOUNTS[p.activeMount]?.name || '—') : 'Nenhuma'}</b></div>
        <div class="kv"><span>Abates / mortes</span><b>${p.stats.kills} / ${p.stats.deaths}</b></div>
      </div>
    </div>
    <div class="grid2" style="margin-top:11px">
      <div class="panel"><h3>Habilidades</h3>
        <div class="small muted" style="margin:-4px 0 8px">Pontos de habilidade: <b class="gold">${p.skillPoints}</b> · cada posto aumenta dano, cura e reduz recarga.</div>
        <div class="recipes">${skills}</div>
      </div>
      <div class="panel"><h3>Bênçãos e dicas</h3>
        <div class="kv"><span>Guilda</span><b>${p.guild ? esc(GUILDS[p.guild].perk) : 'Entre em uma guilda para ganhar bônus.'}</b></div>
        <div class="kv"><span>Despertar</span><b>${Math.floor(p.awakening)}% — tecla 4</b></div>
        <div class="kv"><span>Missões</span><b>Quadros de contratos nas 4 vilas</b></div>
        <div class="kv"><span>Chefes</span><b>${mainDefeated} / ${MAIN_BOSS_KEYS.length} derrotados</b></div>
        <div class="kv"><span>Chefes secretos</span><b>${secretDefeated} / ${SECRET_BOSS_KEYS.length} derrotados</b></div>
        <p class="small muted" style="margin:9px 0 0">Equipamentos de guilda exigem 30 de reputação. Chefes secretos surgem no mapa após derrotar os guardiões certos e rendem Núcleos do Eclipse para receitas míticas.</p>
      </div>
    </div>
    <div class="panel" style="margin-top:11px">
      <h3>Talentos</h3>
      <div class="small muted" style="margin:-4px 0 8px">Pontos de talento: <b class="gold">${p.talentPoints}</b> · cada talento tem 5 postos. Você ganha 1 ponto de habilidade e 1 de talento por nível.</div>
      <div class="talent-cols">${talentCols}</div>
    </div>`;
  },

  panelInv() {
    const p = gameState.player;
    const first = p.inventory[0]?.id || null;
    if (!this.selectedItem || !p.inventory.find(s => s.id === this.selectedItem)) this.selectedItem = first;
    const entries = p.inventory.slice(0, 40);
    let slots = '';
    for (let i = 0; i < 40; i++) {
      const entry = entries[i];
      slots += entry ? this.slotHTML(entry, entry.id === this.selectedItem) : '<div class="slot"></div>';
    }
    const sel = this.selectedItem ? ITEMS[this.selectedItem] : null;
    let detail = '<div class="item-detail"><h4 class="muted">Nenhum item</h4><div class="idesc">Colete materiais, poções e equipamentos pelo mundo.</div></div>';
    if (sel) {
      const canEquip = !!sel.slot && (!sel.reqLevel || p.level >= sel.reqLevel) && (!sel.guild || p.guild === sel.guild);
      detail = `<div class="item-detail">
        <h4 style="color:${rarityColor(sel)}">${esc(this.itemName(sel))}</h4>
        <div class="muted tiny">${rarityName(sel)} · ${this.itemTypeLabel(sel)}${sel.price ? ' · valor ' + sel.price + ' ◈' : ''}${sel.reqLevel ? ' · Nv ' + sel.reqLevel : ''}</div>
        <div class="idesc">${esc(sel.desc || '')}</div>
        ${this.itemStatsHTML(sel)}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">
          ${sel.slot ? `<button class="btn small primary" data-act="equip" data-id="${sel.id}" ${canEquip ? '' : 'disabled'}>Equipar</button>` : ''}
          ${sel.type === 'consumable' ? `<button class="btn small primary" data-act="useitem" data-id="${sel.id}">Usar</button>` : ''}
          <button class="btn small ghost" data-act="drop" data-id="${sel.id}">Descartar</button>
        </div>
        ${sel.guild && p.guild !== sel.guild ? `<div class="small rose" style="margin-top:6px">Exclusivo de ${GUILDS[sel.guild].name}.</div>` : ''}
        ${sel.reqLevel && p.level < sel.reqLevel ? `<div class="small rose" style="margin-top:6px">Requer nível ${sel.reqLevel}.</div>` : ''}
      </div>`;
    }
    const eq = ['weapon', 'armor', 'ring'].map(slot => {
      const id = p.equip[slot], it = id ? ITEMS[id] : null;
      return `<button class="equip-slot" data-act="${it ? 'unequip' : 'none'}" data-slot="${slot}"><span>${{ weapon: 'Arma', armor: 'Armadura', ring: 'Anel' }[slot]}</span><b>${it ? esc(this.itemName(it)) : '—'}</b></button>`;
    }).join('');
    return `<div class="inv-layout">
      <div><div class="equip-row" style="margin:0 0 9px">${eq}</div><div class="inv-grid">${slots}</div>
        <div class="small muted" style="margin-top:8px">${p.inventory.length} tipos de item · ouro: ${p.gold} ◈</div></div>
      <div class="inv-side">${detail}
        <div class="panel"><h3>Como conseguir</h3><div class="small muted">Abata monstros, complete contratos, forje na bigorna e compre nos mercadores das vilas. Poções são consumidas com <b>Q</b>.</div></div>
      </div>
    </div>`;
  },

  questCard(q, active) {
    const prog = Math.min(100, q.have / q.need * 100);
    return `<div class="quest-card ${active ? 'off' : ''}">
      <div class="qh"><b>${esc(q.title)}</b><span class="qtype ${q.type}">${QUEST_TYPES[q.type] || q.type}</span></div>
      <p>${esc(q.desc)}</p>
      <div class="qprog"><i style="width:${prog}%"></i></div>
      <div class="qt-obj"><span>${esc(this.questTargetName(q))}</span><b>${q.have}/${q.need}</b></div>
      <div class="qrewards"><span>+${q.rewards.xp} XP</span><span>+${q.rewards.gold} ◈</span><span>+${q.rewards.rep} reputação</span></div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        ${active ? `<button class="btn small primary" data-act="turnin" data-id="${q.id}" ${q.have >= q.need ? '' : 'disabled'}>Entregar</button>
          <button class="btn small ghost" data-act="abandon" data-id="${q.id}">Abandonar</button>`
        : `<button class="btn small primary" data-act="accept" data-id="${q.id}">Aceitar contrato</button>`}
      </div>
    </div>`;
  },
  panelQuests() {
    const p = gameState.player;
    let active = '';
    if (!p.quests.length) active = '<div class="panel"><div class="muted">Nenhuma missão ativa. Visite um quadro de contratos nas vilas.</div></div>';
    for (const q of p.quests) active += this.questCard(q, true);
    return `<div class="grid2">
      <div><h3 style="font-family:var(--serif);font-size:18px;margin:0 0 8px">Missões ativas <span class="muted small">(${p.quests.length}/4)</span></h3>${active}</div>
      <div class="panel"><h3>Onde encontrar contratos</h3>
        ${Object.values(VILLAGES).map(v => `<div class="kv"><span>${esc(v.name)}</span><b style="color:${GUILDS[v.guild].color}">${esc(GUILDS[v.guild].short)}</b></div>`).join('')}
        <p class="small muted" style="margin:9px 0 0">Os contratos rendem XP, ouro e reputação com a guilda da vila. Ao completar, volte ao mesmo quadro para entregar.</p>
        <p class="small muted">Missões de coleta consomem os materiais na entrega.</p>
        <div class="kv" style="margin-top:8px"><span>Missões concluídas</span><b>${p.stats.quests}</b></div>
      </div>
    </div>`;
  },

  panelGuild() {
    const p = gameState.player;
    const rep = p.guild ? p.rep[p.guild] || 0 : 0;
    const rank = guildRank(rep);
    let html = '';
    if (p.guild) {
      const g = GUILDS[p.guild];
      const next = GUILD_RANKS.find(r => r.min > rep);
      const pct = clamp(rep / (next ? next.min : 60) * 100, 0, 100);
      html += `<div class="guild-banner" style="border-color:${g.color}66;background:linear-gradient(135deg,${g.color}18,rgba(255,255,255,.03))">
        <h3 style="color:${g.color}">${g.icon} ${esc(g.name)}</h3><p><i>${esc(g.motto)}</i></p><p>${esc(g.desc)}</p>
        <div class="kv"><span>Bônus de guilda</span><b>${esc(g.perk)}</b></div>
        <div class="kv"><span>Patente</span><b style="color:${g.color}">${rank.name} · ${rep} reputação</b></div>
        <div class="rep-bar"><i style="width:${pct}%;background:${g.color}"></i></div>
        <div class="small muted">${next ? `${next.min - rep} de reputação para ${next.name}` : 'Patente máxima alcançada'}</div>
      </div>`;
    } else {
      html += `<div class="panel" style="margin-bottom:9px"><b>Você ainda não tem guilda.</b> <span class="small muted">Escolha uma facção para ganhar bônus permanentes, contratos e equipamentos exclusivos. Você pode trocar depois.</span></div>`;
    }
    html += `<div class="grid3">`;
    for (const g of Object.values(GUILDS)) {
      const member = p.guild === g.id;
      const item = ITEMS[GUILD_GOODS[g.id]];
      html += `<div class="guild-banner" style="border-color:${g.color}44">
        <h3 style="color:${g.color}">${g.icon} ${esc(g.name)}</h3>
        <p class="small">${esc(g.desc)}</p>
        <div class="kv"><span>Bônus</span><b>${esc(g.perk)}</b></div>
        <div class="kv"><span>Sua reputação</span><b>${p.rep[g.id] || 0}</b></div>
        ${member ? '<div class="tag gold" style="display:inline-block;margin-top:5px">Sua guilda</div>' : `<button class="btn small wide" data-act="joinguild" data-id="${g.id}" style="margin-top:7px">${p.guild ? 'Trocar para esta guilda' : 'Ingressar'}</button>`}
        <div style="margin-top:8px;border-top:1px dashed rgba(255,255,255,.1);padding-top:7px">
          <div class="small"><b style="color:${g.color}">${esc(this.itemName(item))}</b></div>
          <div class="small muted">${esc(item.desc)}</div>
          <button class="btn small ghost wide" style="margin-top:5px" data-act="buy" data-id="${item.id}" ${((p.rep[g.id] || 0) < item.reqRep || p.gold < item.price) ? 'disabled' : ''}>${((p.rep[g.id] || 0) < item.reqRep) ? `Requer ${item.reqRep} rep.` : `Comprar · ${item.price} ◈`}</button>
        </div>
      </div>`;
    }
    html += `</div><p class="small muted" style="margin-top:9px">Ganhe reputação entregando contratos e derrotando chefes. Equipamentos exclusivos ficam disponíveis com 30 de reputação.</p>`;
    return html;
  },

  panelHelp() {
    return `<div class="grid2"><div class="panel"><h3>Controles e sistemas</h3>${HELP_HTML}</div>
      <div class="panel"><h3>Objetivos do mundo</h3>
        <div class="kv"><span>Vale da Aurora</span><b>Nv 1–4 · Lumen</b></div>
        <div class="kv"><span>Floresta dos Sussurros</span><b>Nv 4–8 · Sylva</b></div>
        <div class="kv"><span>Pico de Cristal</span><b>Nv 8–12 · Glacial</b></div>
        <div class="kv"><span>Terras de Cinza</span><b>Nv 12–16 · Brasa</b></div>
        <p class="small muted">Explore os pontos de interesse e derrote os chefes de cada região para completar a jornada. Guardiões secretos opcionais surgem no mapa após certas vitórias.</p>
        <div class="kv"><span>Chefes derrotados</span><b>${MAIN_BOSS_KEYS.filter(k => gameState.player?.bossesDefeated?.[k]).length} / ${MAIN_BOSS_KEYS.length}</b></div>
        <div class="kv"><span>Chefes secretos</span><b>${SECRET_BOSS_KEYS.filter(k => gameState.player?.bossesDefeated?.[k]).length} / ${SECRET_BOSS_KEYS.length}</b></div>
      </div></div>`;
  },
  panelSettings() {
    const s = gameState.settings;
    return `<div class="grid2">
      <div class="panel"><h3>Áudio e câmera</h3>
        <div class="kv"><span>Controle</span><b>${typeof GAMEPAD !== 'undefined' && GAMEPAD.connected ? 'Conectado · ' + esc(GAMEPAD.label()) : 'Nenhum detectado'}</b></div>
        <div class="kv"><span>Som</span><button class="btn small" data-act="toggleaudio">${s.audio ? 'Ligado' : 'Desligado'}</button></div>
        <div class="kv"><span>Números de dano</span><button class="btn small" data-act="toggledmg">${s.damageNumbers ? 'Ligados' : 'Desligados'}</button></div>
        <div class="kv"><span>Inverter eixo Y</span><button class="btn small" data-act="toggleinvert">${s.invertY ? 'Sim' : 'Não'}</button></div>
        <div class="attr-row"><span class="an">Sens.</span><input id="sens" type="range" min="0.3" max="2" step="0.05" value="${s.sensitivity}" style="flex:1"><b id="sens-val" style="width:38px;text-align:right">${s.sensitivity.toFixed(2)}</b></div>
        <div class="kv"><span>Qualidade</span><button class="btn small" data-act="togglequality">${s.quality === 'low' ? 'Baixa' : 'Alta'}</button></div>
      </div>
      <div class="panel"><h3>Progresso</h3>
        <div class="kv"><span>Tempo de jogo</span><b>${Math.floor(gameState.time / 60)} min</b></div>
        <div class="kv"><span>Abates</span><b>${gameState.player?.stats.kills || 0}</b></div>
        <div class="kv"><span>Missões</span><b>${gameState.player?.stats.quests || 0}</b></div>
        <div class="kv"><span>Chefes</span><b>${MAIN_BOSS_KEYS.filter(k => gameState.player?.bossesDefeated?.[k]).length} / ${MAIN_BOSS_KEYS.length}</b></div>
        <div class="kv"><span>Chefes secretos</span><b>${SECRET_BOSS_KEYS.filter(k => gameState.player?.bossesDefeated?.[k]).length} / ${SECRET_BOSS_KEYS.length}</b></div>
        <p class="small muted">O jogo salva automaticamente a cada 30 segundos. Use o botão abaixo para salvar agora.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
          <button class="btn small primary" data-act="save">Salvar agora</button>
          <button class="btn small ghost" data-act="exit">Voltar ao título</button>
          <button class="btn small danger" data-act="deletesave">Apagar save</button>
        </div>
      </div>
    </div>`;
  },
  panelMap() {
    return `<div class="map-layout"><div><canvas id="big-map" width="640" height="640"></canvas><div class="small muted" style="margin-top:5px">Clique no mapa para marcar um destino. A bússola e o minimapa mostram a distância.</div></div>
      <div><div class="panel"><h3>Legenda</h3><div class="map-legend">
        <span><i style="background:#ffe08a"></i>Vilas</span><span><i style="background:#c3b6ff"></i>Chefes</span><span><i style="background:#ff8fa3"></i>Secretos</span><span><i style="background:#8fe9ff"></i>Destino</span><span><i style="background:#ff6158"></i>Inimigos</span><span><i style="background:#ffe9a8"></i>Baús</span><span><i style="background:#8fe0a8"></i>Viajantes</span>
      </div></div>
      <div class="panel" style="margin-top:9px"><h3>Regiões</h3>
        ${Object.values(REGIONS).map(r => `<div class="kv"><span style="color:${r.colors[1]}">${esc(r.name)}</span><b>Nv ${r.level[0]}–${r.level[1]}</b></div>`).join('')}
      </div>
      <div class="panel" style="margin-top:9px"><h3>Destino</h3><div id="waypoint-info" class="small muted">${WORLD.waypoint ? 'Destino marcado.' : 'Nenhum destino marcado.'}</div>
        <button class="btn small ghost wide" style="margin-top:7px" data-act="clearwaypoint">Limpar destino</button>
        <p class="small muted" style="margin-top:8px">Chefes secretos aparecem no mapa depois que você derrota os guardiões exigidos.</p></div>
      </div></div>`;
  },
});
