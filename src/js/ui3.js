// ===== ECLIPSE: LOJAS, OFICINA, ESTABULÁRIO, CONTRATOS E DIÁLOGOS =====
Object.assign(UI, {
  openShop(mode = 'buy', village = null) {
    const p = gameState.player;
    this.modalKind = 'shop'; this.modalPayload = { mode, village }; this.shopMode = mode;
    const vname = village ? ' — ' + village.name : '';
    let list = '';
    if (mode === 'buy') {
      for (const id of SHOP_GOODS) {
        const it = ITEMS[id]; if (!it) continue;
        const name = this.itemName(it);
        const locked = (it.reqLevel && p.level < it.reqLevel) || (it.guild && p.guild !== it.guild);
        list += `<div class="shop-item">
          <span class="si-ico ${it.type}">${it.icon}</span>
          <div class="si-info"><b>${esc(name)}</b><small>${esc(it.desc || '')}${it.reqLevel ? ' · Nv ' + it.reqLevel : ''}</small></div>
          <div class="si-price"><b>${it.price} ◈</b>${locked ? '<s>bloqueado</s>' : ''}</div>
          <button class="si-buy" data-act="buy" data-id="${id}" ${locked || p.gold < it.price ? 'disabled' : ''}>Comprar</button>
        </div>`;
      }
    } else {
      if (!p.inventory.length) list = '<div class="panel muted">Seu inventário está vazio.</div>';
      for (const entry of p.inventory) {
        const it = ITEMS[entry.id]; if (!it) continue;
        const price = Math.max(1, Math.floor((it.price || 5) * .35));
        list += `<div class="shop-item">
          <span class="si-ico ${it.type}">${it.icon}</span>
          <div class="si-info"><b>${esc(this.itemName(it))}</b><small>${entry.qty}x · ${esc(it.desc || '')}</small></div>
          <div class="si-price"><b>${price} ◈</b><s>por unidade</s></div>
          <button class="si-buy" data-act="sell" data-id="${entry.id}">Vender</button>
        </div>`;
      }
    }
    this.setModalHTML(`<div class="modal mid">
      <div class="modal-head"><h2>Mercado${vname}</h2><span class="sub">${p.gold} ◈ disponíveis</span><button class="modal-close" data-act="close">✕</button></div>
      <div class="tabs"><button class="tab ${mode === 'buy' ? 'on' : ''}" data-act="shopmode" data-mode="buy">Comprar</button><button class="tab ${mode === 'sell' ? 'on' : ''}" data-act="shopmode" data-mode="sell">Vender</button></div>
      <div class="modal-body"><div class="shop-layout">
        <div class="shop-list">${list}</div>
        <div><div class="panel"><h3>Conselhos do mercador</h3>
          <p class="small muted">“Poções salvam vidas. Equipamentos salvam viagens. Não economize antes de enfrentar um chefe.”</p>
          <div class="kv"><span>Poções de vida</span><b>${p.countItem('pocao_vida')}</b></div>
          <div class="kv"><span>Poções de mana</span><b>${p.countItem('pocao_mana')}</b></div>
          <div class="kv"><span>Elixires</span><b>${p.countItem('elixir')}</b></div>
        </div>
        <div class="panel" style="margin-top:9px"><h3>Venda</h3><div class="small muted">Itens vendem por 35% do valor de loja. Materiais de monstros são a melhor fonte de ouro no início.</div></div>
        </div>
      </div></div>
      <div class="modal-foot"><span class="chip gold">${p.gold} ◈</span><span style="flex:1"></span><button class="btn small ghost" data-act="close">Fechar</button></div>
    </div>`);
  },

  openCraft(village = null) {
    const p = gameState.player;
    this.modalKind = 'craft'; this.modalPayload = { village };
    let list = '';
    for (const r of RECIPES) {
      const it = ITEMS[r.out];
      const mats = Object.entries(r.mats).map(([id, qty]) => {
        const have = p.countItem(id);
        return `<span style="color:${have >= qty ? 'var(--green)' : '#ff9e95'}">${ITEMS[id].icon} ${ITEMS[id].name} ${have}/${qty}</span>`;
      }).join(' · ');
      const ok = SYS.canCraft(r);
      list += `<div class="recipe">
        <div class="tn-icon">${it.icon}</div>
        <div class="rinfo"><b>${esc(r.name)}</b><small>${mats}${r.gold ? ' · ' + r.gold + ' ◈' : ''}</small><small class="${ok ? 'ok' : 'no'}">${ok ? 'Pronto para forjar' : 'Faltam materiais'}</small></div>
        <button class="btn small primary" data-act="craft" data-id="${r.id}" ${ok ? '' : 'disabled'}>Forjar</button>
      </div>`;
    }
    this.setModalHTML(`<div class="modal mid">
      <div class="modal-head"><h2>Forja${village ? ' de ' + village.name : ''}</h2><span class="sub">${p.gold} ◈</span><button class="modal-close" data-act="close">✕</button></div>
      <div class="modal-body"><div class="grid2">
        <div><h3 style="font-family:var(--serif);font-size:18px;margin:0 0 8px">Receitas</h3><div class="recipes">${list}</div></div>
        <div class="panel"><h3>Materiais</h3>
          ${MATS.map(([id, name, icon, color]) => `<div class="kv"><span>${icon} ${name}</span><b>${p.countItem(id)}</b></div>`).join('')}
          <p class="small muted" style="margin-top:8px">Materiais caem de monstros e chefes. Venda o excedente no mercado.</p>
        </div>
      </div></div>
      <div class="modal-foot"><span class="chip gold">${p.gold} ◈</span><span style="flex:1"></span><button class="btn small ghost" data-act="close">Fechar</button></div>
    </div>`);
  },

  openStables(village = null) {
    const p = gameState.player;
    this.modalKind = 'stables'; this.modalPayload = { village };
    let list = '';
    for (const id of MOUNT_LIST) {
      const m = MOUNTS[id];
      const owned = p.mounts.includes(id), active = p.activeMount === id;
      list += `<div class="guild-banner" style="border-color:${owned ? 'rgba(255,209,122,.45)' : 'var(--line)'}">
        <div style="display:flex;gap:10px;align-items:center">
          <div style="font-size:34px;filter:drop-shadow(0 4px 8px #000)">${id === 'corcel' ? '♞' : id === 'lobo' ? '🐺' : '🐉'}</div>
          <div style="flex:1"><h3 style="color:${m.color}">${esc(m.name)}</h3><p class="small" style="margin:0">${esc(m.desc)}</p></div>
          <div style="text-align:right"><div class="gold"><b>${m.price} ◈</b></div><div class="tiny muted">+${Math.round((m.speed - 1) * 100)}% velocidade</div></div>
        </div>
        <div style="display:flex;gap:6px;margin-top:7px">
          ${owned ? (active ? '<span class="tag gold">Montaria ativa</span>' : `<button class="btn small" data-act="setmount" data-id="${id}">Ativar</button>`) : `<button class="btn small primary" data-act="buymount" data-id="${id}" ${p.gold < m.price ? 'disabled' : ''}>Comprar</button>`}
          ${owned ? `<button class="btn small ghost" data-act="mountnow" data-id="${id}">Montar agora</button>` : ''}
        </div>
      </div>`;
    }
    this.setModalHTML(`<div class="modal mid">
      <div class="modal-head"><h2>Estabulário${village ? ' de ' + village.name : ''}</h2><span class="sub">${p.mounts.length} montarias suas</span><button class="modal-close" data-act="close">✕</button></div>
      <div class="modal-body">${list}<p class="small muted">Atacar, esquivar ou usar habilidades desmonta automaticamente. Pressione <b>H</b> para montar ou desmontar.</p></div>
      <div class="modal-foot"><span class="chip gold">${p.gold} ◈</span><span style="flex:1"></span><button class="btn small ghost" data-act="close">Fechar</button></div>
    </div>`);
  },

  openBoard(village) {
    const p = gameState.player;
    village = village || Object.values(VILLAGES)[0];
    this.modalKind = 'board'; this.modalPayload = { village };
    const guildId = village.guild;
    const g = GUILDS[guildId];
    const offers = SYS.getOffers(guildId);
    let offerHTML = offers.map(q => this.questCard(q, false)).join('');
    if (!offers.length) offerHTML = '<div class="panel muted">Nenhum contrato disponível agora.</div>';
    let activeHTML = '';
    for (const q of p.quests) activeHTML += this.questCard(q, true);
    if (!activeHTML) activeHTML = '<div class="panel muted">Nenhuma missão ativa. Aceite um contrato ao lado.</div>';
    this.setModalHTML(`<div class="modal">
      <div class="modal-head"><h2>Quadro de Contratos</h2><span class="sub" style="color:${g.color}">${g.icon} ${esc(g.name)} · ${esc(village.name)}</span><button class="modal-close" data-act="close">✕</button></div>
      <div class="modal-body"><div class="grid2">
        <div><h3 style="font-family:var(--serif);font-size:18px;margin:0 0 8px">Ofertas <span class="muted small">(${offers.length})</span></h3>${offerHTML}
          <button class="btn small ghost wide" data-act="refreshboard" style="margin-top:4px">Renovar contratos</button></div>
        <div><h3 style="font-family:var(--serif);font-size:18px;margin:0 0 8px">Suas missões <span class="muted small">(${p.quests.length}/4)</span></h3>${activeHTML}</div>
      </div></div>
      <div class="modal-foot"><span class="chip gold">${p.gold} ◈</span><span class="small muted">Reputação: ${p.rep[guildId] || 0} com ${esc(g.short)}</span><span style="flex:1"></span><button class="btn small ghost" data-act="close">Fechar</button></div>
    </div>`);
  },

  openDialog(opts) {
    this.modalKind = 'dialog'; this.modalPayload = { npc: opts.npc || null };
    const options = (opts.options || []).map(o => `<button class="dlg-opt ${o.special ? 'special' : ''}" data-act="${o.act}" data-id="${o.id || ''}" data-cost="${o.cost || ''}" data-text="${esc(o.text || '')}">${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('');
    const hasClose = (opts.options || []).some(o => o.act === 'dlgclose');
    this.setModalHTML(`<div class="dlg-paper">
      <div class="dlg-top"><div class="dlg-portrait"><canvas id="dlg-portrait" width="128" height="128"></canvas></div>
        <div class="dlg-who"><b>${esc(opts.who)}</b><small>${esc(opts.sub || '')}</small></div></div>
      <div class="dlg-text">${opts.text}</div>
      <div class="dlg-actions">${options}${hasClose ? '' : '<button class="dlg-opt" data-act="dlgclose">Adeus.<small>Fechar</small></button>'}</div>
    </div>`);
    const cv = document.getElementById('dlg-portrait');
    if (cv) drawSkillIcon(cv, opts.icon || { shape: 'bless', color: '#ffd27a', color2: '#fff3d0' });
    if (opts.npc) SYS.flag('talk');
  },

  npcDialog(npc) {
    const p = gameState.player;
    const village = npc.village;
    if (npc.type === 'merchant') {
      this.openDialog({
        who: npc.name, sub: 'Comerciante · ' + village.name, npc,
        icon: { shape: 'coin', color: '#ffd27a', color2: '#fff3d0' },
        text: '“Poções frescas, lâminas afiadas e histórias de viajantes. O que a aurora traz para você hoje?”',
        options: [
          { label: 'Ver mercadorias', sub: 'Comprar', act: 'dlgshop', special: true },
          { label: 'Vender itens', sub: 'Mercado', act: 'dlgsell' },
          { label: 'Perguntar sobre a região', sub: 'Conversa', act: 'flavor', id: 'merchant' },
          { label: 'Adeus', act: 'dlgclose' },
        ]
      });
    } else if (npc.type === 'blacksmith') {
      this.openDialog({
        who: npc.name, sub: 'Ferreiro · ' + village.name, npc,
        icon: { shape: 'slash', color: '#ff9b5c', color2: '#fff3d0' },
        text: '“O fogo não mente e o aço não perdoa. Traga materiais e eu transformo em algo que mantém você vivo.”',
        options: [
          { label: 'Abrir a forja', sub: 'Criar equipamentos', act: 'dlgcraft', special: true },
          { label: 'Perguntar sobre os chefes', sub: 'Conselho', act: 'flavor', id: 'smith' },
          { label: 'Adeus', act: 'dlgclose' },
        ]
      });
    } else if (npc.type === 'stable') {
      this.openDialog({
        who: npc.name, sub: 'Estabulário · ' + village.name, npc,
        icon: { shape: 'wind', color: '#8fe9d0', color2: '#f2fffb' },
        text: '“Um bom corcel vale mais que dez espadas. Tenho corcéis, lobos do crepúsculo e... bem, você verá.”',
        options: [
          { label: 'Ver montarias', sub: 'Comprar / ativar', act: 'dlgstables', special: true },
          { label: 'Como montar?', sub: 'Dica', act: 'flavor', id: 'stable' },
          { label: 'Adeus', act: 'dlgclose' },
        ]
      });
    } else if (npc.type === 'guild') {
      const g = GUILDS[npc.guild];
      this.openDialog({
        who: npc.name, sub: g.name, npc,
        icon: g.icon === '☼' ? { shape: 'bless', color: g.color, color2: '#fffbe8' } : g.icon === '⚔' ? { shape: 'slash', color: g.color, color2: '#fff3d0' } : { shape: 'wind', color: g.color, color2: '#f2fffb' },
        text: `“${g.motto}”<br><span class="small muted">${g.desc} ${g.perk}</span>`,
        options: [
          { label: 'Abrir painel da guilda', sub: 'Reputação e recompensas', act: 'dlgguild', special: true },
          ...(p.guild !== npc.guild ? [{ label: p.guild ? 'Trocar para ' + g.name : 'Ingressar na ' + g.name, sub: g.perk, act: 'dlgjoin', id: npc.guild }] : []),
          { label: 'Perguntar sobre reputação', sub: 'Como funciona', act: 'flavor', id: 'guild' },
          { label: 'Adeus', act: 'dlgclose' },
        ]
      });
    } else if (npc.type === 'healer') {
      const cost = 8 * p.level;
      this.openDialog({
        who: npc.name, sub: 'Sacerdotisa · ' + village.name, npc,
        icon: { shape: 'heal', color: '#8ff0a5', color2: '#f2fff5' },
        text: '“A luz da aurora ainda aquece este vale. Deixe-me cuidar de suas feridas, andarilho.”',
        options: [
          { label: `Restaurar vida e mana`, sub: cost + ' ◈', act: 'heal', cost, special: true },
          { label: 'O santuário é gratuito?', sub: 'Dica', act: 'flavor', id: 'healer' },
          { label: 'Adeus', act: 'dlgclose' },
        ]
      });
    } else {
      this.openDialog({
        who: npc.name, sub: 'Guarda · ' + village.name, npc,
        icon: { shape: 'shield', color: '#9aa9b8', color2: '#f0f4fa' },
        text: '“Mantenha a lâmina perto e os olhos longe do eclipse. As estradas não são mais seguras como antes.”',
        options: [
          { label: 'Onde ficam os chefes?', sub: 'Direções', act: 'flavor', id: 'guard' },
          { label: 'Adeus', act: 'dlgclose' },
        ]
      });
    }
  },

  flavor(id) {
    const lines = {
      merchant: '“Goblins ao sul, lobos nas colinas e slimes em toda parte. Compre poções antes de sair.”',
      smith: '“Fenrir ronda a Clareira Lunar; o Rei Espectro assombra as Ruínas do Eclipse. Ambos odeiam aço bem temperado.”',
      stable: '“Pressione H para montar. Atacar desmonta. Um dragão de cristal? Só os loucos ou os ricos.”',
      guild: '“Contratos rendem reputação. Com 30, os equipamentos exclusivos da guilda se abrem para você.”',
      healer: '“O santuário de cada vila restaura sua vida e mana de graça. Use-o sempre que passar.”',
      guard: '“Clareira Lunar a oeste, Ruínas ao sul, Altar de Cristal ao nordeste e a Caldeira ao sudeste. Não vá sozinho.”',
    };
    this.toast(lines[id] || '“Que a aurora ilumine seu caminho.”', 'quest');
  },

  bindModal() {
    this.modalLayer.addEventListener('click', e => {
      if (e.target.id === 'big-map') { this.mapClick(e); return; }
      const b = e.target.closest('[data-act]');
      if (!b) {
        if (e.target.classList.contains('modal-backdrop')) this.closeModal();
        return;
      }
      const act = b.dataset.act;
      if (act === 'none') return;
      this.act(act, b.dataset, b);
    });
    this.modalLayer.addEventListener('input', e => {
      if (e.target.id === 'sens') {
        gameState.settings.sensitivity = +e.target.value;
        const v = document.getElementById('sens-val'); if (v) v.textContent = (+e.target.value).toFixed(2);
      }
    });
  },

  act(act, d, el) {
    const p = gameState.player;
    switch (act) {
      case 'close': case 'dlgclose': this.closeModal(); break;
      case 'tab': this.openMenu(d.tab); break;
      case 'menu': this.openMenu(d.menu || 'char'); break;
      case 'help': this.openHelp(); break;
      case 'save': if (SYS.save()) { if (this.modalKind === 'menu') this.openMenu(this.modalTab); } break;
      case 'deletesave': if (confirm('Apagar o save e recomeçar?')) { SYS.deleteSave(); location.reload(); } break;
      case 'exit': if (confirm('Salvar e voltar ao título?')) { SYS.save(true); location.reload(); } break;
      case 'respawn': if (p) p.respawn(); break;
      case 'invsel': this.selectedItem = d.id; this.openMenu('inv'); break;
      case 'equip': if (p) { p.equipItem(d.id); this.openMenu('inv'); } break;
      case 'unequip': if (p) { p.unequip(d.slot); this.openMenu(this.modalTab); } break;
      case 'useitem': if (p) { p.useItem(d.id); this.openMenu('inv'); } break;
      case 'drop': if (p && confirm('Descartar este item?')) { p.removeItem(d.id, 1); this.selectedItem = null; this.openMenu('inv'); } break;
      case 'buy':
        if (SYS.buyItem(d.id)) {
          if (this.modalKind === 'shop') this.openShop(this.modalPayload.mode, this.modalPayload.village);
          else if (this.modalKind === 'menu') this.openMenu(this.modalTab);
        }
        break;
      case 'sell':
        if (SYS.sellItem(d.id)) this.openShop('sell', this.modalPayload.village);
        break;
      case 'shopmode': this.openShop(d.mode, this.modalPayload.village); break;
      case 'craft': {
        const r = RECIPES.find(x => x.id === d.id);
        if (r && SYS.craft(r)) this.openCraft(this.modalPayload.village);
        break;
      }
      case 'buymount':
        if (SYS.buyMount(d.id)) this.openStables(this.modalPayload.village);
        break;
      case 'setmount': SYS.setMount(d.id); this.openStables(this.modalPayload.village); break;
      case 'mountnow': SYS.setMount(d.id); this.closeModal(); if (p && !p.mounted) p.toggleMount(); break;
      case 'accept': {
        const guildId = this.modalPayload.village?.guild;
        const offers = SYS.getOffers(guildId);
        const q = offers.find(x => x.id === d.id);
        if (q) SYS.acceptQuest(q);
        this.openBoard(this.modalPayload.village);
        break;
      }
      case 'turnin': {
        const q = p.quests.find(x => x.id === d.id);
        if (q && SYS.turnIn(q)) {
          if (this.modalKind === 'board') this.openBoard(this.modalPayload.village);
          else this.openMenu('quests');
        }
        break;
      }
      case 'abandon': {
        const q = p.quests.find(x => x.id === d.id);
        if (q && confirm('Abandonar esta missão?')) {
          SYS.abandon(q);
          if (this.modalKind === 'board') this.openBoard(this.modalPayload.village);
          else this.openMenu('quests');
        }
        break;
      }
      case 'refreshboard': SYS.refreshOffers(this.modalPayload.village?.guild); this.openBoard(this.modalPayload.village); break;
      case 'joinguild': SYS.joinGuild(d.id); this.openMenu('guild'); break;
      case 'dlgjoin': SYS.joinGuild(d.id); this.openMenu('guild'); break;
      case 'dlgguild': this.openMenu('guild'); break;
      case 'dlgshop': this.openShop('buy', this.modalPayload.npc?.village); break;
      case 'dlgsell': this.openShop('sell', this.modalPayload.npc?.village); break;
      case 'dlgcraft': this.openCraft(this.modalPayload.npc?.village); break;
      case 'dlgstables': this.openStables(this.modalPayload.npc?.village); break;
      case 'dlgboard': this.openBoard(this.modalPayload.npc?.village); break;
      case 'flavor': this.flavor(d.id); break;
      case 'heal': {
        const cost = +d.cost || 0;
        if (p.gold < cost) { this.toast('Ouro insuficiente.', 'bad'); break; }
        p.spendGold(cost);
        p.hp = p.maxHp; p.mp = p.maxMp; p.poison = null;
        FX.pillar(p.pos, '#8ff0a5', 8, .9, 1);
        FX.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#8ff0a5', 18, 3.5, .14, .8, -2);
        SFX.play('heal');
        this.toast('Vida e mana restauradas.', 'good');
        this.closeModal();
        break;
      }
      case 'toggleaudio': gameState.settings.audio = !gameState.settings.audio; if (gameState.settings.audio) { SFX.init(); SFX.play('ui'); } this.openMenu('settings'); break;
      case 'toggledmg': gameState.settings.damageNumbers = !gameState.settings.damageNumbers; this.openMenu('settings'); break;
      case 'toggleinvert': gameState.settings.invertY = !gameState.settings.invertY; this.openMenu('settings'); break;
      case 'togglequality':
        gameState.settings.quality = gameState.settings.quality === 'low' ? 'high' : 'low';
        ENGINE.applyQuality();
        this.openMenu('settings');
        break;
      case 'clearwaypoint': WORLD.setWaypoint(null); this.toast('Destino removido.', ''); this.openMenu('map'); break;
      default: break;
    }
  },
});
