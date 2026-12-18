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
        ${this.titleArtSVG()}
        <div class="title-left">
          <div class="title-kicker"><i></i>Entre em Aurélia<i></i></div>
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
        <div class="title-right-note">Um mundo aberto de <b>4 regiões</b><br>4 classes · ${MAIN_BOSS_KEYS.length} guardiões · ${SECRET_BOSS_KEYS.length} segredos</div>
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
        <div id="flight-hud" class="hidden"></div>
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

  // Pôster anime/isekai da tela inicial: lua de eclipse, castelo, ilhas flutuantes e maga com círculo arcano
  titleArtSVG() {
    const stars = [];
    let seed = 7;
    for (let i = 0; i < 85; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const x = (seed % 1200), y = ((seed >> 9) % 470), r = .5 + ((seed >> 17) % 100) / 70;
      const o = .25 + ((seed >> 5) % 60) / 100;
      stars.push(`<circle cx='${x}' cy='${y}' r='${r.toFixed(1)}' fill='#dcecff' opacity='${o.toFixed(2)}' class='t-star' style='animation-delay:-${((seed >> 3) % 40) / 10}s'/>`);
    }
    const ticks = [], runes = [], glyphs = ['✦', 'ᚠ', '✧', 'ᚱ', '◈', 'ᛟ', '✦', 'ᛉ', '✧', 'ᚦ'];
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * TAU;
      ticks.push(`<line x1='${(Math.cos(a) * 170).toFixed(1)}' y1='${(Math.sin(a) * 170).toFixed(1)}' x2='${(Math.cos(a) * 186).toFixed(1)}' y2='${(Math.sin(a) * 186).toFixed(1)}'/>`);
      if (i % 3 === 0) {
        const gx = Math.cos(a + .1) * 158, gy = Math.sin(a + .1) * 158;
        runes.push(`<text x='${gx.toFixed(1)}' y='${gy.toFixed(1)}' transform='rotate(${(a * 180 / Math.PI + 90).toFixed(0)} ${gx.toFixed(1)} ${gy.toFixed(1)})'>${glyphs[(i / 3) % glyphs.length]}</text>`);
      }
    }
    const motes = [];
    for (let i = 0; i < 26; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const x = 560 + (seed % 560), y = 150 + ((seed >> 9) % 520);
      const r = 1 + ((seed >> 17) % 30) / 12;
      motes.push(`<circle cx='${x}' cy='${y}' r='${r.toFixed(1)}' fill='#9ff4ff' opacity='${(.25 + ((seed >> 5) % 50) / 100).toFixed(2)}' class='t-mote' style='animation-delay:-${((seed >> 3) % 60) / 10}s'/>`);
    }
    const hem = [];
    for (let i = 0; i < 11; i++) {
      const x = 678 + i * 38;
      hem.push(`<path d='M${x} 778 l8 -14 l8 14 l-8 14 z' fill='none' stroke='#ffe2a0' stroke-width='2.2'/><circle cx='${x + 8}' cy='778' r='2.2' fill='#ffe2a0'/>`);
    }
    const windows = [];
    const winPos = [[756, 420], [764, 452], [760, 500], [742, 540], [778, 540], [676, 480], [686, 520], [840, 486], [852, 524], [628, 520], [900, 530], [704, 570], [820, 574]];
    for (const [x, y] of winPos) windows.push(`<rect x='${x}' y='${y}' width='7' height='13' rx='3' fill='#ffd893' opacity='${.55 + ((x + y) % 4) / 10}'/>`);
    return `<svg class='title-art' viewBox='0 0 1200 800' preserveAspectRatio='xMidYMid slice' aria-hidden='true'>
      <defs>
        <linearGradient id='taSky' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stop-color='#050818'/><stop offset='.42' stop-color='#101b3c'/><stop offset='.72' stop-color='#2e3d6d'/><stop offset='1' stop-color='#4c3d63'/>
        </linearGradient>
        <radialGradient id='taMoonGlow' cx='.5' cy='.5' r='.5'>
          <stop offset='0' stop-color='#ff7a5c' stop-opacity='.78'/><stop offset='.42' stop-color='#ff4a48' stop-opacity='.3'/><stop offset='1' stop-color='#ff4a48' stop-opacity='0'/>
        </radialGradient>
        <radialGradient id='taMoon' cx='.42' cy='.4' r='.62'>
          <stop offset='0' stop-color='#fff0d4'/><stop offset='.22' stop-color='#ffb688'/><stop offset='.5' stop-color='#ff6855'/><stop offset='.78' stop-color='#d02d40'/><stop offset='1' stop-color='#7e1228'/>
        </radialGradient>
        <linearGradient id='taCastle' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stop-color='#20305e'/><stop offset='1' stop-color='#0a1024'/>
        </linearGradient>
        <linearGradient id='taRobe' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stop-color='#c0364c'/><stop offset='.55' stop-color='#96203a'/><stop offset='1' stop-color='#5f1126'/>
        </linearGradient>
        <linearGradient id='taHair' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stop-color='#2a2742'/><stop offset='.45' stop-color='#16131f'/><stop offset='1' stop-color='#0b0912'/>
        </linearGradient>
        <linearGradient id='taSkin' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stop-color='#fdece2'/><stop offset='1' stop-color='#f0c7bb'/>
        </linearGradient>
        <linearGradient id='taSilver' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stop-color='#dfe7f2'/><stop offset='.5' stop-color='#98a6bd'/><stop offset='1' stop-color='#5a6884'/>
        </linearGradient>
        <radialGradient id='taIris' cx='.5' cy='.35' r='.7'>
          <stop offset='0' stop-color='#ffc27a'/><stop offset='.5' stop-color='#d9465a'/><stop offset='1' stop-color='#6d162c'/>
        </radialGradient>
        <radialGradient id='taOrb' cx='.5' cy='.5' r='.5'>
          <stop offset='0' stop-color='#ffffff'/><stop offset='.28' stop-color='#b9f8ff'/><stop offset='.6' stop-color='#4fd8ff' stop-opacity='.55'/><stop offset='1' stop-color='#2a9fff' stop-opacity='0'/>
        </radialGradient>
        <radialGradient id='taCircleGlow' cx='.5' cy='.5' r='.5'>
          <stop offset='0' stop-color='#66dcff' stop-opacity='.3'/><stop offset='.72' stop-color='#3fb6ff' stop-opacity='.1'/><stop offset='1' stop-color='#3fb6ff' stop-opacity='0'/>
        </radialGradient>
        <clipPath id='taSkirtClip'><path d='M 832 490 L 928 490 L 1124 830 L 636 830 Z'/></clipPath>
        <filter id='taGlow' x='-40%' y='-40%' width='180%' height='180%'>
          <feGaussianBlur stdDeviation='5' result='b'/><feMerge><feMergeNode in='b'/><feMergeNode in='SourceGraphic'/></feMerge>
        </filter>
      </defs>
      <rect width='1200' height='800' fill='url(#taSky)'/>
      <g>${stars.join('')}</g>
      <circle cx='762' cy='170' r='236' fill='url(#taMoonGlow)' class='t-moon-glow'/>
      <circle cx='762' cy='170' r='96' fill='url(#taMoon)'/>
      <circle cx='762' cy='170' r='96' fill='none' stroke='#ffd9b0' stroke-width='1.5' opacity='.6'/>
      <g opacity='.42' fill='#86152c'>
        <circle cx='742' cy='146' r='14'/><circle cx='790' cy='132' r='9'/><circle cx='802' cy='190' r='17'/><circle cx='736' cy='196' r='11'/><circle cx='770' cy='168' r='7'/>
      </g>
      <g stroke='#ffd9b8' stroke-width='2' opacity='.5'>
        <line x1='762' y1='38' x2='762' y2='98'/><line x1='762' y1='242' x2='762' y2='302'/>
        <line x1='638' y1='170' x2='698' y2='170'/><line x1='826' y1='170' x2='886' y2='170'/>
      </g>
      <g fill='#0c1228' opacity='.72'>
        <path d='M 560 232 C 640 206 720 214 790 226 C 860 238 930 224 1010 240 C 950 262 840 258 760 250 C 690 244 620 252 560 232 Z'/>
        <path d='M 500 150 C 560 134 620 140 668 150 C 620 164 550 166 500 150 Z' opacity='.7'/>
        <path d='M 860 112 C 940 96 1010 104 1080 118 C 1000 132 920 130 860 112 Z' opacity='.6'/>
      </g>
      <g fill='#3a4d7c' opacity='.28'>
        <path d='M 590 214 C 690 190 780 198 870 214 C 790 222 680 226 590 214 Z'/>
        <path d='M 640 286 C 760 266 890 274 1010 292 C 900 306 760 304 640 286 Z'/>
      </g>
      <g transform='translate(470 220) scale(1.05)'><g class='t-isle'>
        <polygon points='-58,0 58,0 40,30 16,56 4,38 -12,64 -34,34' fill='#1d2648'/>
        <polygon points='-58,0 58,0 44,12 10,8 -18,14 -42,8' fill='#2f3d6a'/>
        <ellipse cx='0' cy='0' rx='58' ry='11' fill='#274a5c'/>
        <rect x='-10' y='-42' width='20' height='42' fill='#1c2748'/>
        <polygon points='-16,-42 0,-66 16,-42' fill='#322a55'/>
        <rect x='-4' y='-28' width='8' height='12' fill='#8feaff' opacity='.85'/>
        <circle cx='-32' cy='-6' r='4' fill='#7fe8ff' opacity='.8'/><circle cx='30' cy='-8' r='3' fill='#7fe8ff' opacity='.7'/>
      </g></g>
      <g transform='translate(1036 176) scale(1.12)'><g class='t-isle'>
        <polygon points='-66,0 66,0 46,34 18,64 4,42 -14,72 -38,36' fill='#1b2446'/>
        <polygon points='-66,0 66,0 48,13 12,9 -20,16 -46,9' fill='#324373'/>
        <ellipse cx='0' cy='0' rx='66' ry='12' fill='#29566a'/>
        <rect x='4' y='-48' width='26' height='48' fill='#1b2749'/>
        <polygon points='-2,-48 17,-78 36,-48' fill='#3a2b58'/>
        <rect x='12' y='-32' width='9' height='14' rx='4' fill='#ffd893'/>
        <path d='M 42 4 C 44 22 40 36 42 56' stroke='#8fefff' stroke-width='4' fill='none' opacity='.55' stroke-linecap='round'/>
        <circle cx='-30' cy='-8' r='5' fill='#7fe8ff' opacity='.7'/>
      </g></g>
      <g transform='translate(322 326) scale(.5)'><g class='t-isle'>
        <polygon points='-42,0 42,0 26,24 6,42 -10,28 -28,40' fill='#1d2648'/>
        <ellipse cx='0' cy='0' rx='42' ry='9' fill='#274a5c'/>
        <polygon points='-12,0 -4,-34 6,0' fill='#7fe8ff' opacity='.6'/>
      </g></g>
      <g transform='translate(1140 316) scale(.55)'><g class='t-isle'>
        <polygon points='-46,0 46,0 30,26 8,46 -8,32 -30,44' fill='#1b2446'/>
        <ellipse cx='0' cy='0' rx='46' ry='10' fill='#29566a'/>
        <rect x='-8' y='-34' width='16' height='34' fill='#1b2749'/>
        <polygon points='-12,-34 0,-54 12,-34' fill='#3a2b58'/>
      </g></g>
      <g transform='translate(606 118) scale(.36)'><g class='t-isle'>
        <polygon points='-40,0 40,0 24,22 6,38 -10,26 -26,36' fill='#1d2648'/>
        <ellipse cx='0' cy='0' rx='40' ry='8' fill='#2c4e60'/>
        <polygon points='-8,0 -2,-28 6,0' fill='#7fe8ff' opacity='.6'/>
      </g></g>
      <path d='M 0 620 L 120 520 L 210 560 L 330 470 L 430 548 L 540 500 L 650 570 L 760 520 L 880 574 L 1000 490 L 1110 550 L 1200 500 L 1200 800 L 0 800 Z' fill='#121a36'/>
      <path d='M 0 660 L 160 590 L 300 630 L 450 570 L 600 640 L 760 600 L 920 650 L 1080 580 L 1200 620 L 1200 800 L 0 800 Z' fill='#0d1329'/>
      <g fill='url(#taCastle)' stroke='#2b3a68' stroke-width='1'>
        <polygon points='648,600 652,470 660,470 676,392 692,470 700,470 704,600'/>
        <polygon points='820,600 824,470 832,470 848,384 864,470 872,470 876,600'/>
        <polygon points='598,600 602,506 608,506 620,446 632,506 638,506 642,600'/>
        <polygon points='884,600 888,508 894,508 906,440 918,508 924,508 928,600'/>
        <polygon points='692,600 696,430 706,430 720,342 734,430 744,430 780,430 790,430 804,336 818,430 828,430 832,600'/>
        <polygon points='738,430 742,350 752,350 762,208 772,350 782,350 786,430'/>
        <polygon points='746,600 750,470 757,470 762,392 767,470 774,470 778,600' opacity='.85'/>
        <rect x='690' y='540' width='150' height='60'/>
        <path d='M 632 560 L 692 560 L 692 548 L 700 548 L 700 560 L 820 560 L 820 548 L 828 548 L 828 560 L 894 560 L 894 600 L 632 600 Z'/>
      </g>
      ${windows.join('')}
      <circle cx='762' cy='500' r='10' fill='#9fefff' opacity='.85'/>
      <circle cx='762' cy='500' r='18' fill='#7fe8ff' opacity='.2' class='t-moon-glow'/>
      <g fill='#101736' stroke='#26335c' stroke-width='1'>
        <polygon points='530,600 534,524 542,524 552,478 562,524 570,524 574,600'/>
        <polygon points='960,600 964,516 972,516 984,462 996,516 1004,516 1008,600'/>
        <rect x='520' y='566' width='100' height='34'/><rect x='910' y='562' width='110' height='38'/>
        <rect x='600' y='546' width='70' height='54'/><rect x='860' y='542' width='80' height='58'/>
      </g>
      <g fill='#ffd893' opacity='.7'>
        <rect x='550' y='546' width='6' height='10'/><rect x='982' y='534' width='6' height='10'/><rect x='628' y='562' width='6' height='10'/><rect x='892' y='558' width='6' height='10'/>
      </g>
      <path d='M 500 800 L 548 660 L 640 608 L 762 590 L 880 606 L 1000 664 L 1080 800 Z' fill='#0b1026'/>
      <rect x='0' y='560' width='1200' height='110' fill='#32406e' opacity='.18'/>
      <g opacity='.9'>
        <polygon points='1090,800 1112,590 1136,660 1152,540 1178,640 1200,570 1200,800' fill='#4c1c44'/>
        <polygon points='1128,800 1146,640 1164,700 1184,600 1200,690 1200,800' fill='#7a2a5d'/>
        <polygon points='1150,800 1170,690 1190,730 1200,680 1200,800' fill='#b8417d' opacity='.65'/>
        <polygon points='0,800 18,650 44,710 66,600 92,690 118,640 140,800' fill='#202b55' opacity='.9'/>
      </g>
      <g fill='#ff9fc6' opacity='.5'><circle cx='1146' cy='620' r='2.5'/><circle cx='1162' cy='674' r='2'/><circle cx='1182' cy='628' r='2'/><circle cx='68' cy='640' r='2'/><circle cx='104' cy='692' r='1.7'/></g>
      <path d='M 0 760 C 200 720 420 760 620 790 C 820 820 1040 770 1200 740 L 1200 800 L 0 800 Z' fill='#070b18' opacity='.85'/>

      <g transform='translate(782 336) rotate(-14)'>
        <circle r='300' fill='none' stroke='#6fdcff' stroke-width='1.2' opacity='.2' stroke-dasharray='10 14'/>
        <circle r='230' fill='url(#taCircleGlow)'/>
        <g class='t-ring-a' stroke='#9ff2ff' fill='none' filter='url(#taGlow)'>
          <circle r='190' stroke-width='3.2' opacity='.9'/>
          <circle r='164' stroke-width='2' opacity='.75'/>
          <circle r='132' stroke-width='1.6' opacity='.55'/>
          <circle r='92' stroke-width='2.4' opacity='.8'/>
          <polygon points='0,-164 142,82 -142,82' stroke-width='1.4' opacity='.45'/>
          <polygon points='0,164 142,-82 -142,-82' stroke-width='1.4' opacity='.45'/>
          <g stroke-width='2' opacity='.8'>${ticks.join('')}</g>
          <g fill='#d8fbff' stroke='none' font-size='15' font-family='Georgia, serif' text-anchor='middle'>${runes.join('')}</g>
        </g>
        <g class='t-ring-b' fill='none'>
          <circle r='178' stroke='#d6fbff' stroke-width='1.5' opacity='.65' stroke-dasharray='4 10'/>
          <circle r='148' stroke='#7fe8ff' stroke-width='1.8' opacity='.6' stroke-dasharray='26 12 6 12'/>
          <circle r='112' stroke='#b9f6ff' stroke-width='1.2' opacity='.5' stroke-dasharray='2 8'/>
        </g>
      </g>

      <g class='t-hero'>
        <path d='M 880 162 C 806 156 798 236 790 306 C 776 410 800 520 756 648 C 744 686 742 714 764 738 C 790 704 806 656 816 610 C 830 676 852 720 884 750 C 928 718 954 668 966 606 C 980 662 1000 704 1036 732 C 1046 678 1028 596 1016 532 C 1000 452 994 392 976 308 C 962 226 946 168 880 162 Z' fill='url(#taHair)' stroke='#6ad8ff' stroke-width='2' stroke-opacity='.22'/>
        <path d='M 832 492 L 928 492 L 1124 830 L 636 830 Z' fill='url(#taRobe)'/>
        <g clip-path='url(#taSkirtClip)'>
          <path d='M 646 806 L 1118 806 L 1130 838 L 634 838 Z' fill='#c79549'/>
          <path d='M 646 806 L 1118 806' stroke='#ffe3a2' stroke-width='2.5' opacity='.8'/>
          ${hem.join('')}
          <path d='M 868 498 C 852 590 824 720 790 830' stroke='#5b0f22' stroke-width='9' fill='none' opacity='.38'/>
          <path d='M 896 498 C 914 592 950 720 986 830' stroke='#5b0f22' stroke-width='9' fill='none' opacity='.38'/>
          <path d='M 880 498 C 878 620 892 730 904 830' stroke='#1a1420' stroke-width='34' fill='none' opacity='.92'/>
        </g>
        <path d='M 880 498 C 877 630 892 738 904 830' stroke='#f6c66b' stroke-width='3' fill='none' opacity='.8'/>
        <path d='M 904 498 C 922 620 952 738 978 830' stroke='#f6c66b' stroke-width='4' fill='none' opacity='.9'/>
        <path d='M 856 498 C 840 618 806 736 772 830' stroke='#f6c66b' stroke-width='4' fill='none' opacity='.9'/>
        <path d='M 828 346 L 932 346 L 930 506 L 830 506 Z' fill='url(#taRobe)'/>
        <path d='M 862 346 L 898 346 L 904 500 L 858 500 Z' fill='#1f1828'/>
        <path d='M 852 350 L 872 492' stroke='#f6c66b' stroke-width='4' fill='none'/>
        <path d='M 908 350 L 888 492' stroke='#f6c66b' stroke-width='4' fill='none'/>
        <path d='M 880 374 L 894 398 L 880 424 L 866 398 Z' fill='#7fe8ff' stroke='#fff3d0' stroke-width='2.5'/>
        <circle cx='880' cy='398' r='24' fill='#7fe8ff' opacity='.25' class='t-moon-glow'/>
        <rect x='822' y='484' width='116' height='17' rx='5' fill='#efc16a' stroke='#8a5f22' stroke-width='2'/>
        <path d='M 880 476 L 898 492 L 880 508 L 862 492 Z' fill='#8c1e33' stroke='#ffe3a2' stroke-width='3'/>
        <path d='M 836 344 Q 880 378 924 344' stroke='#f6c66b' stroke-width='7' fill='none' stroke-linecap='round'/>
        <path d='M 926 366 C 954 392 966 448 958 500 C 954 530 950 548 946 562' stroke='#1f1828' stroke-width='34' fill='none' stroke-linecap='round'/>
        <path d='M 958 502 L 966 548' stroke='url(#taSilver)' stroke-width='24' stroke-linecap='round'/>
        <path d='M 950 520 L 972 522 M 952 534 L 974 536' stroke='#ffe3a2' stroke-width='2.5'/>
        <ellipse cx='946' cy='574' rx='16' ry='20' fill='url(#taSkin)'/>
        <path d='M 836 366 C 808 380 786 372 778 340 C 774 328 772 318 772 308' stroke='#9c2138' stroke-width='40' fill='none' stroke-linecap='round'/>
        <path d='M 832 360 C 808 370 790 364 782 338' stroke='#c63d52' stroke-width='10' fill='none' stroke-linecap='round' opacity='.55'/>
        <ellipse cx='772' cy='304' rx='24' ry='11' fill='#efc16a' stroke='#8a5f22' stroke-width='2' transform='rotate(-26 772 304)'/>
        <ellipse cx='768' cy='292' rx='17' ry='13' fill='url(#taSkin)' transform='rotate(-18 768 292)'/>
        <ellipse cx='830' cy='352' rx='28' ry='15' fill='#e7b85c' stroke='#8a5f22' stroke-width='2.5' transform='rotate(-18 830 352)'/>
        <path d='M 928 344 C 964 342 988 362 988 392 C 988 430 968 458 944 468 C 946 434 938 400 928 344 Z' fill='url(#taSilver)' stroke='#5a687f' stroke-width='2.5'/>
        <path d='M 936 352 C 964 352 980 368 980 392' stroke='#ffe3a2' stroke-width='3' fill='none' opacity='.8'/>
        <rect x='866' y='296' width='28' height='40' rx='10' fill='#edc6b8'/>
        <path d='M 880 188 C 918 188 936 216 934 252 C 932 288 908 314 880 316 C 852 314 828 288 826 252 C 824 216 842 188 880 188 Z' fill='url(#taSkin)'/>
        <ellipse cx='846' cy='278' rx='11' ry='5.5' fill='#ff8e9c' opacity='.28'/>
        <ellipse cx='914' cy='278' rx='11' ry='5.5' fill='#ff8e9c' opacity='.28'/>
        <ellipse cx='858' cy='256' rx='14' ry='12' fill='#fffaf5'/>
        <ellipse cx='902' cy='256' rx='14' ry='12' fill='#fffaf5'/>
        <ellipse cx='858' cy='257' rx='9.5' ry='11' fill='url(#taIris)'/>
        <ellipse cx='902' cy='257' rx='9.5' ry='11' fill='url(#taIris)'/>
        <ellipse cx='858' cy='257' rx='4.2' ry='5.8' fill='#2a0b16'/>
        <ellipse cx='902' cy='257' rx='4.2' ry='5.8' fill='#2a0b16'/>
        <circle cx='854' cy='252' r='3.4' fill='#fff'/><circle cx='898' cy='252' r='3.4' fill='#fff'/>
        <circle cx='862' cy='262' r='1.8' fill='#fff' opacity='.85'/><circle cx='906' cy='262' r='1.8' fill='#fff' opacity='.85'/>
        <path d='M 843 251 Q 858 239 873 251' fill='none' stroke='#17121f' stroke-width='5' stroke-linecap='round'/>
        <path d='M 887 251 Q 902 239 917 251' fill='none' stroke='#17121f' stroke-width='5' stroke-linecap='round'/>
        <path d='M 844 248 l-6 -4 M 916 248 l6 -4' stroke='#17121f' stroke-width='3.5' stroke-linecap='round'/>
        <path d='M 845 234 Q 858 227 871 232' fill='none' stroke='#2a2238' stroke-width='2.6' stroke-linecap='round'/>
        <path d='M 889 232 Q 902 227 915 234' fill='none' stroke='#2a2238' stroke-width='2.6' stroke-linecap='round'/>
        <path d='M 880 270 l-3 8 l5 1' fill='none' stroke='#cd9384' stroke-width='2' stroke-linecap='round'/>
        <path d='M 869 290 Q 880 298 891 290' fill='none' stroke='#b65562' stroke-width='3' stroke-linecap='round'/>
        <path d='M 880 182 C 838 180 822 204 820 244 C 834 226 846 218 856 210 C 852 228 856 242 862 250 C 864 232 872 220 882 212 C 890 226 896 238 902 248 C 904 228 916 214 934 238 C 942 210 924 184 880 182 Z' fill='url(#taHair)'/>
        <path d='M 842 218 C 824 258 820 332 836 420 C 842 452 852 472 848 492 C 832 460 806 408 812 330 C 814 280 824 240 842 218 Z' fill='#17131f'/>
        <path d='M 918 218 C 936 258 940 332 924 420 C 918 452 908 472 912 492 C 928 460 954 408 948 330 C 946 280 936 240 918 218 Z' fill='#17131f'/>
        <path d='M 848 202 Q 880 186 916 202' fill='none' stroke='#6c6692' stroke-width='3' opacity='.55' stroke-linecap='round'/>
        <path d='M 826 250 C 820 310 824 370 838 420' fill='none' stroke='#7fe8ff' stroke-width='2.4' opacity='.35' stroke-linecap='round'/>
        <path d='M 936 248 C 940 310 934 372 920 424' fill='none' stroke='#7fe8ff' stroke-width='2.4' opacity='.35' stroke-linecap='round'/>
        <path d='M 830 220 Q 880 198 930 220' fill='none' stroke='#f6c66b' stroke-width='5' stroke-linecap='round'/>
        <path d='M 880 198 l11 15 l-11 15 l-11 -15 Z' fill='#7fe8ff' stroke='#fff3d0' stroke-width='2.5'/>
        <circle cx='880' cy='213' r='15' fill='#7fe8ff' opacity='.28' class='t-moon-glow'/>
        <circle cx='764' cy='252' r='62' fill='url(#taOrb)' class='t-moon-glow'/>
        <circle cx='764' cy='252' r='17' fill='#f2feff'/>
        <circle cx='764' cy='252' r='24' fill='none' stroke='#9ff4ff' stroke-width='2.4' opacity='.8'/>
        <path d='M 752 252 C 748 226 780 218 794 236 C 806 252 792 276 770 272 C 752 268 742 246 754 226' fill='none' stroke='#b9f8ff' stroke-width='3' stroke-linecap='round' opacity='.85'/>
        <path d='M 754 246 C 648 160 560 286 612 410 C 654 498 764 534 846 486' fill='none' stroke='#8fefff' stroke-width='2.6' opacity='.45' stroke-linecap='round'/>
        <path d='M 770 276 C 700 372 790 500 930 470 C 1010 452 1060 380 1050 310' fill='none' stroke='#8fefff' stroke-width='2.2' opacity='.32' stroke-linecap='round'/>
        <g>${motes.join('')}</g>
      </g>
    </svg>`;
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
      d.innerHTML = `<canvas width="96" height="96"></canvas><span class="key">${i + 1}</span><span class="cost">${s.ult ? 'DESPERTAR' : p.skillCost(i)}</span><div class="cdmask"></div><div class="cdnum"></div>${s.ult ? '<div class="ultg"><i></i></div>' : ''}`;
      drawSkillIcon(d.querySelector('canvas'), s.icon);
      d.addEventListener('click', () => p.useSkill(i));
      bar.appendChild(d);
      this.hot.push({ el: d, mask: d.querySelector('.cdmask'), num: d.querySelector('.cdnum'), costEl: d.querySelector('.cost'), ultBar: d.querySelector('.ultg i'), skill: s, index: i });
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
    this.flyBtns = {};
    const flyBtn = (cls, icon, label, onDown, onUp) => {
      const b = document.createElement('div');
      b.className = 'mbtn ' + cls + ' hidden';
      b.innerHTML = `<span style="font-size:20px;display:grid;place-items:center;height:100%">${icon}</span><span class="mk">${label}</span>`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); onDown(); });
      const up = e => { e.preventDefault(); if (onUp) onUp(); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
      wrap.appendChild(b); return b;
    };
    this.flyBtns.up = flyBtn('fly-up', '↑', 'Subir', () => { Input.flyUp = true; }, () => { Input.flyUp = false; });
    this.flyBtns.down = flyBtn('fly-down', '↓', 'Descer', () => { Input.flyDown = true; }, () => { Input.flyDown = false; });
    this.flyBtns.fire = flyBtn('fly-fire', '🔥', 'Fogo', () => p.dragonBreath(), null);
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
        h.mask.style.setProperty('--p', (cd / (p.skillCooldown(i) || s.cd || 1) * 100) + '%');
        h.num.textContent = cd > 0 ? cd.toFixed(1) : '';
        if (h.costEl) h.costEl.textContent = p.skillCost(i);
        h.el.title = `${s.name} — Posto ${p.skillRank(i)}/${SKILL_MAX_RANK} — ${s.desc}`;
      }
      h.el.classList.toggle('locked', p.mp < p.skillCost(i) && !s.ult);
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
        h.mask.style.setProperty('--p', (cd / (p.skillCooldown(h.index) || s.cd || 1) * 100) + '%');
        h.num.textContent = cd > 0 ? cd.toFixed(1) : '';
      }
    }
    const flying = !!(p.mounted && p.activeMount && MOUNTS[p.activeMount]?.flying);
    const fh = document.getElementById('flight-hud');
    if (fh) {
      fh.classList.toggle('hidden', !flying);
      if (flying) fh.innerHTML = `🐉 ${(p.mountAltitude || 0).toFixed(1)}m · <b>Espaço</b> sobe · <b>C/Shift</b> desce · <b>Q</b> fogo`;
    }
    if (this.flyBtns) for (const k in this.flyBtns) this.flyBtns[k].classList.toggle('hidden', !flying);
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
