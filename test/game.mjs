
// ===== MÓDULO: UTILS =====
// ===== ECLIPSE: UTILITÁRIOS, TEXTURAS E ÁUDIO =====
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dist2D = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const angleLerp = (a, b, t) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function fmt(n) { n = Math.round(n); return n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(n); }
function pick(arr, rnd = Math.random) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
function vnoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, oct = 4, seed = 0) {
  let v = 0, amp = .5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { v += vnoise(x * f, y * f, seed + i * 17) * amp; norm += amp; amp *= .5; f *= 2.03; }
  return v / norm;
}
function makeToonGradient(levels = [58, 118, 182, 255]) {
  const data = new Uint8Array(levels.length * 4);
  levels.forEach((v, i) => { data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(data, levels.length, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function makeGlowTexture(color = '#ffd27a') {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(.22, color); grd.addColorStop(.6, color + '66'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Lua de eclipse carmesim 256px (céu e pôster do título)
function makeEclipseTexture() {
  const c = makeCanvas(256, 256), g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  const halo = g.createRadialGradient(128, 128, 40, 128, 128, 126);
  halo.addColorStop(0, 'rgba(255,120,90,.62)'); halo.addColorStop(.42, 'rgba(255,74,70,.3)'); halo.addColorStop(.76, 'rgba(190,30,60,.1)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
  // raios curtos da coroa
  g.strokeStyle = 'rgba(255,170,120,.35)'; g.lineWidth = 1.6;
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.beginPath(); g.moveTo(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74); g.lineTo(128 + Math.cos(a) * (88 + (i % 3) * 9), 128 + Math.sin(a) * (88 + (i % 3) * 9)); g.stroke(); }
  // disco lunar
  const moon = g.createRadialGradient(112, 108, 8, 128, 128, 72);
  moon.addColorStop(0, '#fff3d8'); moon.addColorStop(.18, '#ffc08c'); moon.addColorStop(.46, '#ff6f58'); moon.addColorStop(.76, '#d02e42'); moon.addColorStop(1, '#7c1228');
  g.fillStyle = moon; g.beginPath(); g.arc(128, 128, 70, 0, TAU); g.fill();
  // crateras suaves
  g.fillStyle = 'rgba(110,16,38,.32)';
  for (const [x, y, r] of [[102, 112, 13], [142, 100, 8], [151, 140, 15], [110, 149, 9], [130, 128, 6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,224,190,.65)'; g.lineWidth = 2.2; g.beginPath(); g.arc(128, 128, 70, 0, TAU); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeMagicCircleTexture(color = '#ffcf6a', runes = true) {
  const c = makeCanvas(256, 256), g = c.getContext('2d'); g.clearRect(0, 0, 256, 256);
  g.strokeStyle = color; g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 14;
  g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.stroke();
  g.lineWidth = 2.5; g.beginPath(); g.arc(128, 128, 94, 0, TAU); g.stroke();
  g.beginPath();
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - Math.PI / 2; const x = 128 + Math.cos(a) * 94, y = 128 + Math.sin(a) * 94; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke();
  g.beginPath();
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - Math.PI / 2; const x = 128 + Math.cos(a) * 94, y = 128 + Math.sin(a) * 94; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke();
  if (runes) {
    g.font = 'bold 15px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const runesList = 'ᚠᚱᛟᛉᚦᛟᚠᛉᛞᚲᛗᛖ'; let idx = 0;
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.save(); g.translate(128 + Math.cos(a) * 103, 128 + Math.sin(a) * 103); g.rotate(a + Math.PI / 2); g.fillText(runesList[idx++ % runesList.length], 0, 0); g.restore(); }
  }
  g.shadowBlur = 0;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeCloudTexture(seed = 1) {
  const c = makeCanvas(256, 128), g = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 11; i++) {
    const x = 30 + r() * 196, y = 48 + r() * 44, rad = 20 + r() * 34;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad); grd.addColorStop(0, 'rgba(255,255,255,.9)'); grd.addColorStop(.6, 'rgba(255,255,255,.42)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Ícones procedurais das habilidades/classes (canvas 96x96)
function drawSkillIcon(cv, spec = {}) {
  const g = cv.getContext('2d'), col = spec.color || '#ffcf6a', col2 = spec.color2 || '#fff3d0';
  const S = 96; g.clearRect(0, 0, S, S);
  const bg = g.createLinearGradient(0, 0, S, S); bg.addColorStop(0, '#1b2340'); bg.addColorStop(1, '#0a0d18'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
  const glow = g.createRadialGradient(48, 48, 4, 48, 48, 54); glow.addColorStop(0, col + '88'); glow.addColorStop(1, col + '00'); g.fillStyle = glow; g.fillRect(0, 0, S, S);
  const L = (x1, y1, x2, y2, w = 6) => { g.strokeStyle = col2; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const poly = (pts, fill = true, stroke = false) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) { g.fillStyle = col2; g.fill(); } if (stroke) { g.strokeStyle = col2; g.lineWidth = 5; g.stroke(); } };
  const arc = (cx, cy, r, a0 = 0, a1 = TAU, w = 6, color = col) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke(); };
  const star = (cx, cy, r1, r2, n, rot = 0) => { g.fillStyle = col2; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill(); };
  g.save();
  switch (spec.shape) {
    case 'slash': L(22, 74, 70, 26, 9); poly([[74, 22], [58, 26], [70, 38]]); arc(48, 48, 34, 3.7, 5.6, 5, col); break;
    case 'wave': for (let i = 0; i < 3; i++) { g.strokeStyle = i === 1 ? col2 : col; g.lineWidth = 6; g.beginPath(); g.arc(-4 + i * 8, 48, 44 - i * 14, -.9, .9); g.stroke(); } break;
    case 'shield': poly([[48, 14], [76, 24], [72, 56], [48, 82], [24, 56], [20, 24]]); g.fillStyle = '#131a2c'; g.beginPath(); g.arc(48, 46, 11, 0, TAU); g.fill(); arc(48, 48, 30, 0, TAU, 4, col); break;
    case 'roar': arc(48, 50, 28, -.6, .6, 7); arc(48, 50, 40, -.45, .45, 5); arc(48, 50, 16, -.8, .8, 6, col2); break;
    case 'storm': for (let i = 0; i < 3; i++) { g.save(); g.translate(48, 48); g.rotate(i * 2.1); arc(0, 0, 30, 0, 2.2, 7, i ? col : col2); g.restore(); } star(48, 48, 12, 4, 4); break;
    case 'fire': g.fillStyle = col; g.beginPath(); g.moveTo(48, 12); g.bezierCurveTo(74, 40, 74, 66, 48, 82); g.bezierCurveTo(22, 66, 22, 40, 48, 12); g.fill(); g.fillStyle = col2; g.beginPath(); g.moveTo(48, 38); g.bezierCurveTo(60, 54, 60, 68, 48, 76); g.bezierCurveTo(36, 68, 36, 54, 48, 38); g.fill(); break;
    case 'ice': for (let i = 0; i < 3; i++) { g.save(); g.translate(48, 48); g.rotate(i * Math.PI / 3); L(0, -32, 0, 32, 5); L(0, -24, -9, -31, 4); L(0, -24, 9, -31, 4); L(0, 24, -9, 31, 4); L(0, 24, 9, 31, 4); g.restore(); } break;
    case 'meteor': arc(34, 62, 17, 0, TAU, 0); g.fillStyle = col2; g.beginPath(); g.arc(34, 62, 16, 0, TAU); g.fill(); L(50, 48, 78, 18, 8); L(38, 40, 54, 20, 5); L(58, 58, 82, 36, 5); break;
    case 'arrow': L(20, 76, 72, 24, 8); poly([[76, 20], [56, 25], [71, 40]]); L(24, 52, 42, 70, 5); break;
    case 'triple': for (let i = -1; i <= 1; i++) { L(22, 64 + i * 8, 64 + i * 12, 30 + i * 12, 5); poly([[74 + i * 12, 22 + i * 12], [58 + i * 12, 26 + i * 12], [68 + i * 12, 40 + i * 12]]); } break;
    case 'wind': for (let j = 0; j < 3; j++) { g.strokeStyle = j === 1 ? col2 : col; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let x = 16; x <= 80; x += 4) { const y = 30 + j * 18 + Math.sin(x * .15 + j) * 6; x === 16 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } break;
    case 'heal': g.fillStyle = col2; g.fillRect(40, 18, 16, 60); g.fillRect(18, 40, 60, 16); arc(48, 48, 34, 0, TAU, 4, col); break;
    case 'bless': star(48, 34, 20, 7, 5); for (let i = -2; i <= 2; i++) arc(48, 56, 24 + Math.abs(i) * 7, 1.4 + i * .12, 2.9 - i * .12, 4, col2); break;
    case 'dawn': g.fillStyle = col2; g.beginPath(); g.arc(48, 62, 22, Math.PI, TAU); g.fill(); for (let i = 0; i < 5; i++) { const a = -Math.PI + i * Math.PI / 4; L(48 + Math.cos(a) * 28, 62 + Math.sin(a) * 28, 48 + Math.cos(a) * 40, 62 + Math.sin(a) * 40, 5); } g.fillRect(14, 66, 68, 7); break;
    case 'bolt': star(48, 48, 24, 8, 6, 0); arc(48, 48, 36, 0, TAU, 4, col); break;
    case 'nova': arc(48, 48, 14, 0, TAU, 7, col2); arc(48, 48, 28, 0, TAU, 5, col); arc(48, 48, 40, 0, TAU, 3, col2); break;
    case 'blink': for (let i = 0; i < 3; i++) { g.globalAlpha = 1 - i * .25; L(24 + i * 15, 28, 44 + i * 15, 48, 7); L(44 + i * 15, 48, 24 + i * 15, 68, 7); } g.globalAlpha = 1; break;
    case 'dash': L(20, 66, 64, 30, 8); L(36, 74, 80, 38, 8); poly([[80, 34], [66, 36], [76, 48]]); break;
    default: star(48, 48, 28, 11, 4, 0); arc(48, 48, 36, 0, TAU, 3, col);
  }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.strokeRect(2, 2, 92, 92);
}

// Áudio sintetizado (WebAudio, sem assets)
const SFX = {
  ctx: null, on: true,
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.on = false; } } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(freq, dur, type = 'sine', gain = .05, slide = 0) {
    if (!this.on || !this.ctx) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur = .12, gain = .04, hp = 700) {
    if (!this.on || !this.ctx) return; const t = this.ctx.currentTime, len = Math.max(1, this.ctx.sampleRate * dur), buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf; const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = this.ctx.createGain(); g.gain.value = gain; src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start();
  },
  play(name) {
    if (!this.on || !gameState || !gameState.settings.audio) return; this.init(); if (!this.ctx) return;
    switch (name) {
      case 'hit': this.noise(.08, .05, 500); this.tone(140, .08, 'square', .03, -60); break;
      case 'crit': this.noise(.13, .07, 700); this.tone(520, .12, 'triangle', .05, -260); break;
      case 'swing': this.noise(.11, .032, 1900); break;
      case 'fire': this.tone(220, .32, 'sawtooth', .04, -140); this.noise(.28, .035, 900); break;
      case 'ice': this.tone(980, .2, 'sine', .04, 520); this.tone(1320, .24, 'triangle', .028, 380); break;
      case 'wind': this.noise(.32, .045, 1100); break;
      case 'holy': this.tone(660, .36, 'sine', .045, 220); this.tone(990, .4, 'triangle', .028, 220); break;
      case 'heal': this.tone(523, .22, 'sine', .045, 120); this.tone(784, .32, 'sine', .035, 160); break;
      case 'shadow': this.tone(180, .28, 'sawtooth', .032, -90); this.noise(.18, .028, 300); break;
      case 'summon': this.tone(330, .36, 'triangle', .045, 240); this.tone(495, .36, 'sine', .035, 300); break;
      case 'coin': this.tone(1200, .08, 'square', .028); this.tone(1560, .14, 'square', .028); break;
      case 'hurt': this.tone(150, .16, 'sawtooth', .05, -70); this.noise(.1, .035, 300); break;
      case 'ui': this.tone(620, .055, 'sine', .022, 80); break;
      case 'quest': this.tone(523, .14, 'triangle', .045); this.tone(659, .16, 'triangle', .045); this.tone(880, .28, 'triangle', .05); break;
      case 'level': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, .28, 'triangle', .05), i * 90)); break;
      case 'roar': this.tone(90, .62, 'sawtooth', .065, -30); this.noise(.55, .05, 180); break;
      case 'boss': [110, 92, 73].forEach((f, i) => setTimeout(() => this.tone(f, .55, 'sawtooth', .06, -20), i * 170)); break;
      case 'portal': this.tone(300, .45, 'sine', .045, 500); this.noise(.35, .03, 600); break;
      case 'mount': this.tone(260, .3, 'sawtooth', .04, -60); this.noise(.25, .04, 400); break;
      case 'blocked': this.tone(180, .1, 'square', .04, -50); break;
    }
  }
};


// ===== MÓDULO: DATA =====
// ===== ECLIPSE: DADOS DO MUNDO, CLASSES, ITENS, MONSTROS E GUILDAS =====
const GAME_TITLE = 'ECLIPSE';
const GAME_SUBTITLE = 'O Despertar dos Mundos';
const SAVE_KEY = 'eclipse_save_v1';

// ---------- CLASSES ----------
const CLASSES = {
  espadachim: {
    id: 'espadachim', name: 'Lâmina do Alvorecer', short: 'Espadachim', role: 'Combatente corpo a corpo',
    color: '#ffb36b', accent: '#ffe4b0', icon: { shape: 'slash', color: '#ffb36b', color2: '#fff4dc' },
    desc: 'Um espadachim veloz que transforma cada golpe em abertura para o próximo. Combos de três cortes, investidas relâmpago e uma postura de contra-ataque devastadora.',
    tags: ['Corpo a corpo', 'Combo de 3 golpes', 'Contra-ataque'],
    hp: 132, mp: 48, atk: 18, def: 10, speed: 6.6, atkCd: .4, range: 2.9, ranged: false, basicName: 'Combo de três cortes',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'corte_celeste', name: 'Corte Celeste', icon: { shape: 'dash', color: '#7fdcff', color2: '#effcff' }, cd: 4.2, mp: 8, mult: 1.9, kind: 'dash_slash', desc: 'Avança cortando todos os inimigos no caminho. Dano e alcance aumentam com o nível.' },
      { id: 'onda_de_aco', name: 'Onda de Aço', icon: { shape: 'wave', color: '#9fe8ff', color2: '#ffffff' }, cd: 6, mp: 10, mult: 1.65, kind: 'wave', desc: 'Lança uma lâmina de vento que atravessa inimigos a até 16 m e os empurra.' },
      { id: 'postura_guardia', name: 'Postura de Guardia', icon: { shape: 'shield', color: '#ffd06e', color2: '#fff8df' }, cd: 10, mp: 9, mult: 2.6, kind: 'counter', desc: 'Por 4 s anula o próximo golpe recebido e responde com um corte em área que atordoa.' },
      { id: 'eclipse_absoluto', name: 'Eclipse Absoluto', icon: { shape: 'storm', color: '#ffcf6a', color2: '#fff7dc' }, cd: 0, mp: 0, mult: .75, kind: 'blade_storm', ult: true, desc: 'DESPERTAR: por 5 s gira cortando todos ao redor, mais rápido e imune a controle.' },
    ]
  },
  arcanista: {
    id: 'arcanista', name: 'Arcanista do Eclipse', short: 'Arcanista', role: 'Dano mágico à distância',
    color: '#8f9bff', accent: '#dfe2ff', icon: { shape: 'fire', color: '#8f9bff', color2: '#f0eaff' },
    desc: 'Canaliza a luz proibida do eclipse em fogo, gelo e meteoros. Frágil, mas capaz de apagar exércitos inteiros antes que se aproximem.',
    tags: ['À distância', 'Elemental', 'Controle de área'],
    hp: 88, mp: 88, atk: 17, def: 6, speed: 5.9, atkCd: .52, range: 12, ranged: true, basicName: 'Orbe arcano',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'orbe_arcano', name: 'Orbe Arcano', icon: { shape: 'fire', color: '#ff7b4d', color2: '#ffe6a8' }, cd: 1.8, mp: 9, mult: 1.7, kind: 'fireball', element: 'fire', desc: 'Bola de fogo que explode em área e queima os inimigos atingidos.' },
      { id: 'prisao_de_gelo', name: 'Prisão de Gelo', icon: { shape: 'ice', color: '#7fe2ff', color2: '#f2fdff' }, cd: 5, mp: 12, mult: 1.4, kind: 'frost', element: 'ice', desc: 'Cristais congelantes explodem no alvo, causando dano e lentidão.' },
      { id: 'salto_estelar', name: 'Salto Estelar', icon: { shape: 'blink', color: '#c39bff', color2: '#f4edff' }, cd: 6, mp: 8, mult: 0, kind: 'blink', desc: 'Teleporta na direção do movimento com breve invulnerabilidade.' },
      { id: 'chuva_de_meteoros', name: 'Chuva de Meteoros', icon: { shape: 'meteor', color: '#ff8d4f', color2: '#fff0bd' }, cd: 0, mp: 0, mult: 1.8, kind: 'meteor', ult: true, element: 'fire', desc: 'DESPERTAR: invoca meteoros flamejantes sobre os inimigos por 4,5 s.' },
    ]
  },
  arqueira: {
    id: 'arqueira', name: 'Arqueira da Lua', short: 'Arqueira', role: 'Precisão e mobilidade',
    color: '#7fe08b', accent: '#e9ffe9', icon: { shape: 'arrow', color: '#7fe08b', color2: '#f4ffe9' },
    desc: 'Rápida, letal e sempre fora de alcance. Flechas carregadas perfuram fileiras inimigas enquanto a arqueira dança entre as sombras.',
    tags: ['À distância', 'Tiro carregado', 'Mobilidade'],
    hp: 100, mp: 56, atk: 16, def: 7, speed: 7.1, atkCd: .34, range: 22, ranged: true, basicName: 'Flecha veloz — segure para carregar',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'tiro_perfurante', name: 'Tiro Perfurante', icon: { shape: 'arrow', color: '#c8ff6e', color2: '#f8ffe8' }, cd: 4.5, mp: 8, mult: 2.3, kind: 'pierce', desc: 'Dispara uma flecha carregada que atravessa até 5 inimigos e os empurra.' },
      { id: 'flecha_tripla', name: 'Flecha Tripla', icon: { shape: 'triple', color: '#9ff07e', color2: '#ffffff' }, cd: 3.5, mp: 9, mult: 1.05, kind: 'triple', desc: 'Três flechas em leque. Cada uma causa dano e reduz a velocidade do alvo.' },
      { id: 'passo_do_vento', name: 'Passo do Vento', icon: { shape: 'wind', color: '#8fe9d0', color2: '#f2fffb' }, cd: 7, mp: 8, mult: 0, kind: 'evade', desc: 'Esquiva veloz na direção do movimento e garante crítico nos próximos ataques.' },
      { id: 'tempestade_de_flechas', name: 'Tempestade de Flechas', icon: { shape: 'storm', color: '#c8ff6e', color2: '#ffffff' }, cd: 0, mp: 0, mult: .8, kind: 'arrow_rain', ult: true, desc: 'DESPERTAR: por 5 s, uma chuva de flechas atinge repetidamente os inimigos ao redor.' },
    ]
  },
  cleriga: {
    id: 'cleriga', name: 'Clériga da Aurora', short: 'Clériga', role: 'Luz, cura e julgamento',
    color: '#ffe28a', accent: '#fffbe8', icon: { shape: 'bless', color: '#ffe28a', color2: '#fffbe8' },
    desc: 'Empunha a luz da aurora contra as trevas. Cura as próprias feridas e pune mortos-vivos com o dobro de dano sagrado.',
    tags: ['Híbrida', 'Cura', '+Dano vs mortos-vivos'],
    hp: 118, mp: 76, atk: 15, def: 10, speed: 6.1, atkCd: .48, range: 3.2, ranged: false, basicName: 'Golpe sagrado',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'lanca_sagrada', name: 'Lança Sagrada', icon: { shape: 'bolt', color: '#ffe07a', color2: '#fffdf0' }, cd: 2.4, mp: 8, mult: 1.55, kind: 'holy_bolt', element: 'holy', desc: 'Projétil radiante que causa dano dobrado a mortos-vivos.' },
      { id: 'luz_curativa', name: 'Luz Curativa', icon: { shape: 'heal', color: '#8ff0a5', color2: '#f2fff5' }, cd: 8, mp: 16, mult: 0, kind: 'heal', desc: 'Restaura 30% do HP máximo e limpa queimaduras e venenos.' },
      { id: 'julgamento', name: 'Julgamento', icon: { shape: 'nova', color: '#ffe98c', color2: '#ffffff' }, cd: 6, mp: 12, mult: 1.8, kind: 'nova', element: 'holy', desc: 'Uma explosão de luz sagrada atinge todos os inimigos ao redor.' },
      { id: 'aurora_divina', name: 'Aurora Divina', icon: { shape: 'dawn', color: '#ffe98c', color2: '#ffffff' }, cd: 0, mp: 0, mult: 1.3, kind: 'judgment', ult: true, element: 'holy', desc: 'DESPERTAR: pilares de luz atingem até 5 inimigos por 4 s e curam você a cada golpe.' },
    ]
  }
};
const CLASS_IDS = Object.keys(CLASSES);
for (const cid of CLASS_IDS) CLASSES[cid].skills.forEach((s, i) => { s.classId = cid; s.index = i; });

// ---------- TALENTOS (poderes passivos ganhos ao subir de nível) ----------
const TALENTS = {
  lamina: { id: 'lamina', name: 'Lâmina Afiada', icon: '⚔', col: 'aco', max: 5, per: .03, desc: '+3% de ataque por posto.' },
  instinto: { id: 'instinto', name: 'Instinto de Caça', icon: '✦', col: 'aco', max: 5, per: .015, desc: '+1,5% de crítico por posto.' },
  vitalidade: { id: 'vitalidade', name: 'Vitalidade', icon: '♥', col: 'vigor', max: 5, per: .03, desc: '+3% de vida máxima por posto.' },
  couraca: { id: 'couraca', name: 'Couraça', icon: '⛨', col: 'vigor', max: 5, per: 2, desc: '+2 de defesa por posto.' },
  canalizacao: { id: 'canalizacao', name: 'Canalização', icon: '✺', col: 'eclipse', max: 5, per: .03, desc: '+3% de dano de habilidade por posto.' },
  fluxo: { id: 'fluxo', name: 'Fluxo Arcano', icon: '◈', col: 'eclipse', max: 5, per: .04, desc: '+4% de mana máxima por posto.' },
};
const TALENT_COLUMNS = [
  { id: 'aco', name: 'Aço', sub: 'Força bruta' },
  { id: 'vigor', name: 'Vigor', sub: 'Sobrevivência' },
  { id: 'eclipse', name: 'Eclipse', sub: 'Poder arcano' },
];
const SKILL_MAX_RANK = 5;

// ---------- ITENS ----------
const ITEMS = {};
function defItem(id, o) { o.id = id; ITEMS[id] = o; return o; }
const MATS = [
  ['slime_gel', 'Gel de Slime', '●', '#6fdd8e', 4], ['wolf_pelt', 'Pele de Lobo', '◒', '#a9947d', 6],
  ['presa_goblin', 'Presa de Goblin', '◀', '#8fbe62', 6], ['seda_sombria', 'Seda Sombria', '≋', '#9b8fce', 8],
  ['osso_antigo', 'Osso Antigo', '✧', '#e5e1d2', 7], ['nucleo_de_pedra', 'Núcleo de Pedra', '⬢', '#c69a6a', 12],
  ['cristal_gelido', 'Cristal Gélido', '❄', '#a9e8ff', 14], ['ferrao_igneo', 'Ferrão Ígneo', '☠', '#d9b45c', 11],
  ['brasa_cultista', 'Brasa de Cultista', '✹', '#ff9b5c', 13], ['escama_dragao', 'Escama de Dragão', '⬟', '#ff8a54', 26],
  ['poeira_estelar', 'Poeira Estelar', '✦', '#c3b6ff', 20], ['reliquia_astral', 'Relíquia Astral', '☼', '#ffe08a', 55],
  ['couro_bruto', 'Couro Selvagem', '◒', '#b08a68', 7], ['pena_tempestade', 'Pena da Tempestade', '≋', '#bfe6ff', 12],
  ['essencia_espectral', 'Essência Espectral', '✦', '#b9a6ff', 15], ['chave_tesouro', 'Chave de Tesouro', '⚿', '#ffe08a', 45],
  ['erva_lunar', 'Erva Lunar', '☘', '#8fe0a8', 9], ['erva_solar', 'Erva Solar', '✿', '#ffd27a', 11],
  ['flor_eclipse', 'Flor do Eclipse', '✺', '#c3b6ff', 18],
  ['nucleo_do_eclipse', 'Núcleo do Eclipse', '◈', '#ff9bb0', 140],
];
for (const [id, name, icon, color, price] of MATS) defItem(id, { name, type: 'material', icon, color, price, stack: true, desc: 'Material de artesanato e trocas.' });

const RARITIES = {
  common: { name: 'Comum', color: '#d8deec' },
  uncommon: { name: 'Incomum', color: '#8fe0a8' },
  rare: { name: 'Raro', color: '#8fd4ff' },
  epic: { name: 'Épico', color: '#c3a6ff' },
  legendary: { name: 'Lendário', color: '#ffcf6a' },
  mythic: { name: 'Mítico', color: '#ff8fa3' },
};
function rarityName(it) { return (RARITIES[it?.rarity || 'common'] || RARITIES.common).name; }
function rarityColor(it) { return (RARITIES[it?.rarity || 'common'] || RARITIES.common).color; }

defItem('pocao_vida', { name: 'Poção de Vida', type: 'consumable', icon: '✚', color: '#ff6f7d', price: 16, stack: true, use: { hp: 80 }, desc: 'Restaura 80 de HP.' });
defItem('pocao_mana', { name: 'Poção de Mana', type: 'consumable', icon: '◈', color: '#6ab8ff', price: 16, stack: true, use: { mp: 60 }, desc: 'Restaura 60 de MP.' });
defItem('elixir', { name: 'Elixir do Eclipse', type: 'consumable', icon: '✺', color: '#ffd27a', price: 65, stack: true, reqLevel: 5, use: { hp: 9999, mp: 9999, cleanse: true }, desc: 'Restaura todo o HP/MP e remove efeitos negativos.' });
defItem('pocao_maior', { name: 'Poção de Vida Maior', type: 'consumable', icon: '✚', color: '#ff465c', price: 42, stack: true, reqLevel: 4, use: { hp: 220 }, desc: 'Restaura 220 de HP.' });

const WEAPON_NAMES = {
  arma_aprendiz: { espadachim: 'Espada de Aprendiz', arcanista: 'Cajado de Aprendiz', arqueira: 'Arco de Aprendiz', cleriga: 'Cetro de Aprendiz' },
  arma_ferro: { espadachim: 'Lâmina de Ferro Estelar', arcanista: 'Cajado de Ferro Estelar', arqueira: 'Arco de Ferro Estelar', cleriga: 'Cetro de Ferro Estelar' },
  arma_cristal: { espadachim: 'Espada de Cristal', arcanista: 'Cajado de Cristal', arqueira: 'Arco de Cristal', cleriga: 'Cetro de Cristal' },
  arma_eclipse: { espadachim: 'Lâmina do Eclipse', arcanista: 'Cajado do Eclipse', arqueira: 'Arco do Eclipse', cleriga: 'Cetro do Eclipse' },
  arma_tempestade: { espadachim: 'Lâmina da Tempestade', arcanista: 'Cajado da Tempestade', arqueira: 'Arco da Tempestade', cleriga: 'Cetro da Tempestade' },
  arma_lendaria: { espadachim: 'Espada do Último Alvorecer', arcanista: 'Cajado da Aurora Eterna', arqueira: 'Arco da Lua Cheia', cleriga: 'Cetro da Primeira Luz' },
  arma_mitica: { espadachim: 'Lâmina do Fim dos Tempos', arcanista: 'Cajado do Vazio Radiante', arqueira: 'Arco do Sol Partido', cleriga: 'Cetro do Eclipse Absoluto' },
};
defItem('arma_aprendiz', { name: 'Arma de Aprendiz', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#c9b18b', price: 0, rarity: 'common', stats: { atk: 4 }, desc: 'Sua primeira arma. Simples, mas confiável.' });
defItem('arma_ferro', { name: 'Arma de Ferro Estelar', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#b8c6d8', price: 120, reqLevel: 3, shop: true, rarity: 'uncommon', stats: { atk: 11, hp: 8 }, desc: 'Forjada com ferro caído das estrelas.' });
defItem('arma_cristal', { name: 'Arma de Cristal', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#9fe8ff', price: 340, reqLevel: 8, shop: true, rarity: 'rare', stats: { atk: 21, crit: .04 }, desc: 'O cristal canta quando encontra um inimigo.' });
defItem('arma_eclipse', { name: 'Arma do Eclipse', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#c3a6ff', price: 760, reqLevel: 13, shop: true, rarity: 'legendary', stats: { atk: 37, crit: .06, atkPct: .06, skillPct: .08 }, desc: 'Uma arma lendária forjada durante o último eclipse.' });
defItem('armadura_viagem', { name: 'Roupas de Viagem', type: 'armor', slot: 'armor', icon: '⛨', color: '#9a8d75', price: 30, rarity: 'common', stats: { def: 3, hp: 12 }, desc: 'Proteção leve para quem segue estradas.' });
defItem('armadura_ferro', { name: 'Armadura de Ferro', type: 'armor', slot: 'armor', icon: '⛨', color: '#9aa9b8', price: 180, reqLevel: 4, shop: true, rarity: 'uncommon', stats: { def: 8, hp: 30 }, desc: 'Placas resistentes, quentes sob o sol.' });
defItem('armadura_cristal', { name: 'Armadura de Cristal', type: 'armor', slot: 'armor', icon: '⛨', color: '#8fd9ff', price: 420, reqLevel: 9, shop: true, rarity: 'rare', stats: { def: 15, hp: 62, mp: 22 }, desc: 'Cristais vivos absorvem parte da dor.' });
defItem('anel_lunar', { name: 'Anel Lunar', type: 'ring', slot: 'ring', icon: '○', color: '#c3b6ff', price: 200, reqLevel: 5, shop: true, rarity: 'rare', stats: { crit: .06, mp: 22 }, desc: 'Um anel frio que pulsa com a lua.' });
defItem('anel_igneo', { name: 'Anel Ígneo', type: 'ring', slot: 'ring', icon: '○', color: '#ff9b6a', price: 240, reqLevel: 7, shop: true, rarity: 'rare', stats: { atk: 6, def: 3 }, desc: 'A brasa nunca se apaga.' });
defItem('anel_tempestade', { name: 'Anel da Tempestade', type: 'ring', slot: 'ring', icon: '○', color: '#9fd8ff', price: 500, reqLevel: 12, rarity: 'epic', stats: { atk: 10, crit: .07, speed: .35 }, desc: 'Forjado com penas da tempestade e essência espectral. Pulsa como um trovão distante.' });
defItem('lamina_goblin', { name: 'Lâmina do Chefe Goblin', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#8fe0a8', price: 320, reqLevel: 6, rarity: 'rare', stats: { atk: 16, crit: .03, speed: .15 }, desc: 'Uma lâmina dentada tomada do chefe goblin. Rápida e cruel.' });
defItem('coroa_goblin', { name: 'Coroa de Ossos Goblins', type: 'ring', slot: 'ring', icon: '♛', color: '#b8e08a', price: 280, reqLevel: 6, rarity: 'rare', stats: { hp: 34, def: 4, crit: .02 }, desc: 'O troféu do acampamento goblin. Ainda cheira a fumaça.' });
defItem('amuleto_anciao', { name: 'Amuleto do Dragão Ancião', type: 'ring', slot: 'ring', icon: '⬟', color: '#ffcf6a', price: 900, reqLevel: 16, rarity: 'legendary', stats: { atk: 14, hp: 80, crit: .08, skillPct: .12 }, desc: 'Escamas fundidas no coração de um dragão que viu o primeiro eclipse.' });
defItem('reliquia_astral', { name: 'Relíquia Astral', type: 'ring', slot: 'ring', icon: '☼', color: '#ffe08a', price: 380, guild: 'astral', reqRep: 30, rarity: 'epic', stats: { hp: 40, mp: 40, skillPct: .1, healPct: .1 }, desc: 'Exclusiva da Ordem Astral. +10% dano de habilidades e cura.' });
defItem('martelo_ferro', { name: 'Martelo da Irmandade', type: 'weapon', slot: 'weapon', icon: '⚒', color: '#ffb36b', price: 380, guild: 'ferro', reqRep: 30, rarity: 'epic', stats: { atk: 18, hp: 30, atkPct: .08 }, desc: 'Exclusivo da Irmandade do Ferro. Um símbolo de força.' });
defItem('manto_veu', { name: 'Manto do Véu', type: 'armor', slot: 'armor', icon: '☾', color: '#c39bff', price: 380, guild: 'veu', reqRep: 30, rarity: 'epic', stats: { def: 9, hp: 24, crit: .08, speed: .25 }, desc: 'Exclusivo do Clã do Véu. Tecido com sombras.' });
// Arsenal avançado: épicos forjáveis, lendários de fim de jogo e míticos dos chefes secretos.
defItem('arma_tempestade', { name: 'Arma da Tempestade', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#9fd8ff', price: 620, reqLevel: 11, rarity: 'epic', stats: { atk: 29, crit: .06, speed: .12, skillPct: .04 }, desc: 'Aço temperado com penas da tempestade e essência espectral. Zune antes de cada golpe.' });
defItem('armadura_tempestade', { name: 'Manto da Tempestade', type: 'armor', slot: 'armor', icon: '⛨', color: '#9fd8ff', price: 560, reqLevel: 11, rarity: 'epic', stats: { def: 19, hp: 78, mp: 26, speed: .1 }, desc: 'Tecido com penas de Zephyros; desvia do vento e da chuva.' });
defItem('arma_lendaria', { name: 'Arma do Último Alvorecer', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#ffcf6a', price: 1500, reqLevel: 15, rarity: 'legendary', stats: { atk: 45, crit: .08, atkPct: .07, skillPct: .1 }, desc: 'Forjada com escamas do dragão de cinzas e luz da primeira aurora.' });
defItem('armadura_lendaria', { name: 'Égide do Último Eclipse', type: 'armor', slot: 'armor', icon: '⛨', color: '#ffcf6a', price: 1300, reqLevel: 15, rarity: 'legendary', stats: { def: 28, hp: 130, mp: 42, skillPct: .06, healPct: .08 }, desc: 'Placas banhadas em fogo vulcânico que absorvem o impacto das chamas.' });
defItem('anel_eclipse', { name: 'Selo do Eclipse', type: 'ring', slot: 'ring', icon: '◈', color: '#ff8fa3', price: 1800, reqLevel: 17, rarity: 'mythic', stats: { atk: 13, def: 9, hp: 72, mp: 42, crit: .09, skillPct: .1, speed: .15 }, desc: 'Um núcleo do eclipse lapidado. Pulsa como um coração de luz e sombra.' });
defItem('arma_mitica', { name: 'Arma do Fim dos Tempos', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#ff8fa3', price: 2600, reqLevel: 18, rarity: 'mythic', stats: { atk: 58, crit: .1, atkPct: .08, skillPct: .12 }, desc: 'Forjada com o Eco do Eclipse. Dizem que corta tanto a matéria quanto o destino.' });

const SHOP_GOODS = ['pocao_vida', 'pocao_maior', 'pocao_mana', 'elixir', 'arma_ferro', 'arma_cristal', 'arma_eclipse', 'armadura_viagem', 'armadura_ferro', 'armadura_cristal', 'anel_lunar', 'anel_igneo'];
const GUILD_GOODS = { astral: 'reliquia_astral', ferro: 'martelo_ferro', veu: 'manto_veu' };
const RECIPES = [
  { id: 'r_armadura', out: 'armadura_ferro', name: 'Forjar Armadura de Ferro', mats: { nucleo_de_pedra: 2, wolf_pelt: 2 }, gold: 45 },
  { id: 'r_arma', out: 'arma_ferro', name: 'Forjar Arma de Ferro Estelar', mats: { nucleo_de_pedra: 3, presa_goblin: 2 }, gold: 55 },
  { id: 'r_pocao', out: 'pocao_vida', qty: 2, name: 'Preparar 2 Poções de Vida', mats: { slime_gel: 2, cristal_gelido: 1 }, gold: 0 },
  { id: 'r_elixir', out: 'elixir', name: 'Destilar Elixir do Eclipse', mats: { brasa_cultista: 1, cristal_gelido: 2, poeira_estelar: 1 }, gold: 25 },
  { id: 'r_chave', out: 'chave_tesouro', name: 'Forjar Chave de Tesouro', mats: { osso_antigo: 2, presa_goblin: 2 }, gold: 20 },
  { id: 'r_anel_tempestade', out: 'anel_tempestade', name: 'Forjar Anel da Tempestade', mats: { pena_tempestade: 3, essencia_espectral: 2, cristal_gelido: 2 }, gold: 120 },
  { id: 'r_arma_tempestade', out: 'arma_tempestade', name: 'Forjar Arma da Tempestade', mats: { pena_tempestade: 5, essencia_espectral: 2, cristal_gelido: 4 }, gold: 280, reqBoss: 'wyvern' },
  { id: 'r_armadura_tempestade', out: 'armadura_tempestade', name: 'Forjar Manto da Tempestade', mats: { pena_tempestade: 4, essencia_espectral: 3, cristal_gelido: 3 }, gold: 220, reqBoss: 'wyvern' },
  { id: 'r_arma_lendaria', out: 'arma_lendaria', name: 'Forjar Arma do Último Alvorecer', mats: { escama_dragao: 6, brasa_cultista: 4, poeira_estelar: 4 }, gold: 520, reqBoss: 'dragao_cinza' },
  { id: 'r_armadura_lendaria', out: 'armadura_lendaria', name: 'Forjar Égide do Último Eclipse', mats: { escama_dragao: 5, nucleo_de_pedra: 5, cristal_gelido: 4 }, gold: 480, reqBoss: 'dragao_cinza' },
  { id: 'r_anel_eclipse', out: 'anel_eclipse', name: 'Forjar Selo do Eclipse', mats: { nucleo_do_eclipse: 2, poeira_estelar: 4, essencia_espectral: 3 }, gold: 800, reqBoss: 'sombra_herdeiro' },
  { id: 'r_arma_mitica', out: 'arma_mitica', name: 'Forjar Arma do Fim dos Tempos', mats: { nucleo_do_eclipse: 3, escama_dragao: 6, poeira_estelar: 6 }, gold: 1100, reqBoss: 'eco_eclipse' },
];

// ---------- GUILDAS ----------
const GUILDS = {
  astral: { id: 'astral', name: 'Ordem Astral', short: 'Astral', color: '#8fd4ff', icon: '☼', motto: 'A luz que resta deve ser guardada.', desc: 'Magos e clérigos que estudam o eclipse para impedir que as estrelas se apaguem.', perk: '+10% XP e +8% dano de habilidades.', guildhall: 'lumen' },
  ferro: { id: 'ferro', name: 'Irmandade do Ferro', short: 'Ferro', color: '#ffb36b', icon: '⚔', motto: 'Nenhuma muralha cai enquanto houver um irmão de pé.', desc: 'Guerreiros e ferreiros que protegem as vilas com aço e suor.', perk: '+10% dano físico e +10% defesa.', guildhall: 'ember' },
  veu: { id: 'veu', name: 'Clã do Véu', short: 'Véu', color: '#c39bff', icon: '☾', motto: 'O que não é visto não pode ser detido.', desc: 'Exploradores e caçadores que caminham entre as sombras da Floresta dos Sussurros.', perk: '+8% crítico e +10% velocidade de movimento.', guildhall: 'sylva' },
};
const GUILD_IDS = Object.keys(GUILDS);

// ---------- MONTARIAS ----------
const MOUNTS = {
  corcel: { id: 'corcel', name: 'Corcel da Aurora', model: 'horse', kind: 'horse', flying: false, price: 90, speed: 1.55, desc: 'Um cavalo leal criado nos campos de Aurélia. Rápido e resistente.', color: '#e7d4b0' },
  cavalo: { id: 'cavalo', name: 'Cavalo de Guerra', model: 'horse_war', kind: 'horse', flying: false, price: 180, speed: 1.7, desc: 'Um cavalo de guerra treinado em Brasa, com manta reforçada e passada firme.', color: '#a87a52' },
  lobo: { id: 'lobo', name: 'Lobo do Crepúsculo', model: 'wolf_mount', kind: 'beast', flying: false, price: 260, speed: 1.8, desc: 'Um lobo gigante da floresta que aceitou sua liderança.', color: '#6e7c95' },
  dragao: { id: 'dragao', name: 'Dragão de Cristal Voador', model: 'drake', kind: 'dragon', flying: true, maxAltitude: 16, price: 560, speed: 1.95, desc: 'Um jovem dragão de cristal que corta os céus. Segure Espaço para subir, C ou Shift para descer e Q para cuspir fogo.', color: '#9fe8ff' },
};
const MOUNT_LIST = Object.keys(MOUNTS);

// ---------- REGIÕES E MUNDO ----------
const WORLD_RADIUS = 470;
const REGIONS = {
  aurora: { id: 'aurora', name: 'Vale da Aurora', sub: 'Onde o sol nasce primeiro', center: [0, 80], r: 195, level: [1, 4], monsters: ['slime', 'wolf', 'goblin', 'bandido'], colors: ['#6fae52', '#9acb6d', '#4d7c49', '#d9c98a'], tree: 'sakura', trees: .20, rocks: .05, fog: '#c8e6ef', desc: 'Campos dourados, cerejeiras e a vila de Lumen sob a bênção da aurora.' },
  sussurro: { id: 'sussurro', name: 'Floresta dos Sussurros', sub: 'As folhas guardam segredos', center: [-235, -70], r: 180, level: [4, 8], monsters: ['wolf', 'goblin', 'spider', 'skeleton', 'bat', 'bandido'], colors: ['#2f5f4d', '#4f8263', '#243f47', '#8b9a72'], tree: 'pine', trees: .55, rocks: .08, fog: '#a8cdbb', desc: 'Uma floresta antiga onde cada tronco parece observar seus passos.' },
  cristal: { id: 'cristal', name: 'Pico de Cristal', sub: 'O frio guarda gigantes', center: [205, -135], r: 170, level: [8, 12], monsters: ['golem', 'ice_wisp', 'skeleton', 'wolf', 'espectro_gelo', 'bat'], colors: ['#8db4d9', '#cfe5f5', '#5f7eab', '#e9f4ff'], tree: 'frost', trees: .22, rocks: .14, fog: '#d5e8f5', desc: 'Planícies geladas sob montanhas colossais, onde cristais cantam ao vento.' },
  cinzas: { id: 'cinzas', name: 'Terras de Cinza', sub: 'O magma ainda respira', center: [150, 260], r: 175, level: [12, 16], monsters: ['scorpion', 'cultist', 'golem', 'dragon_whelp', 'golem_obsidiana'], colors: ['#8a5a3c', '#b47a4c', '#5b3a32', '#e0a56b'], tree: 'dead', trees: .07, rocks: .2, fog: '#e0b18d', desc: 'Dunas cinzentas e rios de lava sob um céu cor de ferrugem.' },
};
const VILLAGES = {
  lumen: { id: 'lumen', name: 'Vila Lumen', region: 'aurora', pos: [34, 92], guild: 'astral', shrine: [34, 110], roof: '#c95d4b', wall: '#eee2c8', trim: '#6e4a2f', plaza: '#c3b494', desc: 'A vila das cerejeiras e do santuário da aurora.' },
  sylva: { id: 'sylva', name: 'Vila Sylva', region: 'sussurro', pos: [-222, -32], guild: 'veu', shrine: [-222, -14], roof: '#3f7c62', wall: '#ddd3b3', trim: '#5b3f2c', plaza: '#9d9578', desc: 'Casas suspensas entre árvores antigas.' },
  glacier: { id: 'glacier', name: 'Vila Glacial', region: 'cristal', pos: [202, -92], guild: 'astral', shrine: [202, -74], roof: '#4d6d92', wall: '#e8ebf1', trim: '#3e4d68', plaza: '#c2cfdd', desc: 'Telhados nevados ao redor de uma chama eterna.' },
  ember: { id: 'ember', name: 'Vila Brasa', region: 'cinzas', pos: [126, 228], guild: 'ferro', shrine: [126, 246], roof: '#a54a35', wall: '#d9b68a', trim: '#5c3322', plaza: '#b48a62', desc: 'Ferraria e vidro vulcânico sob o céu alaranjado.' },
};
const POIS = {
  clareira: { id: 'clareira', name: 'Clareira Lunar', icon: '☾', pos: [-158, -112], r: 18, boss: 'lobo_alfa', level: 7, desc: 'Uma clareira banhada por luar onde um lobo colossal domina a matilha.' },
  ruinas: { id: 'ruinas', name: 'Ruínas do Eclipse', icon: '✧', pos: [32, -168], r: 20, boss: 'rei_espectro', level: 10, desc: 'Arcos quebrados e estátuas sem rosto cercam um altar que ainda murmura.' },
  altar: { id: 'altar', name: 'Altar de Cristal', icon: '❄', pos: [214, -206], r: 17, boss: 'guardiao_cristal', level: 12, desc: 'Um gigante de cristal dorme sob o altar, esperando quem ouse tocar a luz.' },
  caldeira: { id: 'caldeira', name: 'Caldeira de Cinzas', icon: '✹', pos: [190, 292], r: 19, boss: 'dragao_cinza', level: 16, desc: 'O chão racha e exala fumaça. Um dragão antigo guarda o coração do vulcão.' },
  covil: { id: 'covil', name: 'Covil da Tecelã', icon: '✺', pos: [-262, -166], r: 18, boss: 'rainha_aranha', level: 10, desc: 'Fios prateados cobrem as árvores retorcidas. Aracne tece armadilhas para os incautos.' },
  penhasco: { id: 'penhasco', name: 'Ninho da Tempestade', icon: '≋', pos: [126, -198], r: 18, boss: 'wyvern', level: 13, desc: 'Ventos uivam entre pináculos de gelo. Zephyros, a tempestade alada, guarda seu ninho.' },
  acampamento: { id: 'acampamento', name: 'Acampamento Goblin', icon: '⚑', pos: [-66, 26], r: 16, boss: 'goblin_chefe', level: 6, desc: 'Fogueiras, totens e gritos. O Chefe Goblin comanda a horda que desce sobre o vale.' },
  ninho_anciao: { id: 'ninho_anciao', name: 'Ninho do Dragão Ancião', icon: '⬟', pos: [298, 302], r: 20, boss: 'dragao_anciao', level: 18, desc: 'Ossos de gigantes cobrem a cratera. Um dragão que viu o primeiro eclipse ainda respira aqui.' },
  cripta: { id: 'cripta', name: 'Cripta do Primeiro Herdeiro', icon: '☠', pos: [-118, 246], r: 17, boss: 'sombra_herdeiro', level: 15, secret: true, unlockBosses: ['rei_espectro', 'goblin_chefe'], desc: 'Uma cripta esquecida onde o primeiro herdeiro de Aurélia ainda vela um juramento quebrado.' },
  fenda: { id: 'fenda', name: 'Fenda do Eclipse', icon: '✺', pos: [-286, 110], r: 18, boss: 'eco_eclipse', level: 17, secret: true, unlockBosses: ['dragao_cinza', 'guardiao_cristal', 'rainha_aranha'], desc: 'Uma fenda silenciosa onde o próprio eclipse parece respirar e observar quem se aproxima.' },
};
const POI_COLORS = { dragao_cinza: '#ff8a4f', guardiao_cristal: '#8fe9ff', rainha_aranha: '#b08cff', wyvern: '#9fd8ff', lobo_alfa: '#c3b6ff', rei_espectro: '#c3b6ff', goblin_chefe: '#8fe0a8', dragao_anciao: '#ffcf6a', sombra_herdeiro: '#b9a6ff', eco_eclipse: '#ff8fa3' };
function poiColor(p) { return POI_COLORS[p.boss] || '#c3b6ff'; }
const POI_IDS = Object.keys(POIS);

// ---------- MONSTROS ----------
const MONSTERS = {
  slime: { key: 'slime', name: 'Slime Cristalino', model: 'slime', hp: 34, dmg: 6, speed: 2.7, range: 1.8, aggro: 11, atkCd: 1.5, xp: 12, gold: [2, 4], scale: .9, loot: [['slime_gel', .8, 1, 2]], color: '#58c97d' },
  wolf: { key: 'wolf', name: 'Lobo Faminto', model: 'wolf', hp: 48, dmg: 8, speed: 4.6, range: 2, aggro: 14, atkCd: 1.15, xp: 18, gold: [3, 6], scale: .95, loot: [['wolf_pelt', .65, 1, 1]], call: 'wolf', callChance: .25, fleeAt: .18, color: '#7b6a5a' },
  goblin: { key: 'goblin', name: 'Goblin Batedor', model: 'goblin', hp: 58, dmg: 9, speed: 3.6, range: 2.1, aggro: 13, atkCd: 1.25, xp: 22, gold: [4, 8], scale: .95, loot: [['presa_goblin', .7, 1, 1]], call: 'goblin', callChance: .3, color: '#7bab58' },
  spider: { key: 'spider', name: 'Aranha Sombria', model: 'spider', hp: 54, dmg: 9, speed: 5, range: 1.9, aggro: 13, atkCd: 1.05, xp: 24, gold: [4, 7], scale: .95, loot: [['seda_sombria', .7, 1, 1]], poison: true, color: '#584684' },
  skeleton: { key: 'skeleton', name: 'Esqueleto Errante', model: 'skeleton', hp: 68, dmg: 11, speed: 3.4, range: 2.2, aggro: 13, atkCd: 1.35, xp: 28, gold: [5, 9], scale: 1, loot: [['osso_antigo', .75, 1, 2]], undead: true, color: '#e9e5d6' },
  golem: { key: 'golem', name: 'Golem de Pedra', model: 'golem', hp: 150, dmg: 15, speed: 2.2, range: 2.8, aggro: 12, atkCd: 2, xp: 55, gold: [10, 18], scale: 1.3, loot: [['nucleo_de_pedra', .8, 1, 1], ['cristal_gelido', .2, 1, 1]], heavy: true, color: '#8b8f9c' },
  ice_wisp: { key: 'ice_wisp', name: 'Fada de Gelo', model: 'wisp', hp: 70, dmg: 12, speed: 3, range: 11, aggro: 16, atkCd: 2, xp: 45, gold: [8, 14], scale: 1, loot: [['cristal_gelido', .8, 1, 2]], floats: true, keepDist: 8, projectile: 'ice', element: 'ice', color: '#a9e8ff' },
  scorpion: { key: 'scorpion', name: 'Escorpião de Cinzas', model: 'scorpion', hp: 95, dmg: 14, speed: 4, range: 2.2, aggro: 13, atkCd: 1.3, xp: 48, gold: [8, 14], scale: 1.05, loot: [['ferrao_igneo', .65, 1, 1]], poison: true, color: '#b98a4a' },
  cultist: { key: 'cultist', name: 'Cultista da Chama', model: 'cultist', hp: 88, dmg: 14, speed: 3.5, range: 11, aggro: 16, atkCd: 2, xp: 55, gold: [10, 16], scale: 1.05, loot: [['brasa_cultista', .7, 1, 1], ['poeira_estelar', .1, 1, 1]], keepDist: 8, projectile: 'fire', element: 'fire', humanoid: true, color: '#7a3346' },
  dragon_whelp: { key: 'dragon_whelp', name: 'Dragãozinho de Cinzas', model: 'dragon', hp: 130, dmg: 17, speed: 4.2, range: 2.6, aggro: 15, atkCd: 1.6, xp: 75, gold: [14, 24], scale: 1.1, loot: [['escama_dragao', .5, 1, 1], ['brasa_cultista', .3, 1, 1]], heavy: true, color: '#c9643d' },
  bat: { key: 'bat', name: 'Morcego Sombrio', model: 'bat', hp: 44, dmg: 8, speed: 5.4, range: 1.9, aggro: 13, atkCd: .95, xp: 24, gold: [3, 7], scale: .95, loot: [['couro_bruto', .35, 1, 1], ['pena_tempestade', .35, 1, 1]], floats: true, floatHeight: 1.9, color: '#6e5a9e' },
  bandido: { key: 'bandido', name: 'Saqueador das Estradas', model: 'bandit', hp: 84, dmg: 12, speed: 4.3, range: 2.1, aggro: 14, atkCd: 1.25, xp: 40, gold: [10, 20], scale: 1, loot: [['couro_bruto', .7, 1, 2], ['chave_tesouro', .1, 1, 1]], humanoid: true, color: '#5a4636' },
  espectro_gelo: { key: 'espectro_gelo', name: 'Espectro Gélido', model: 'specter', hp: 92, dmg: 14, speed: 3.1, range: 11, aggro: 16, atkCd: 1.9, xp: 58, gold: [9, 16], scale: 1.05, loot: [['essencia_espectral', .4, 1, 1], ['cristal_gelido', .75, 1, 2]], floats: true, floatHeight: 1.4, keepDist: 8, projectile: 'ice', element: 'ice', color: '#bfe6ff' },
  golem_obsidiana: { key: 'golem_obsidiana', name: 'Golem de Obsidiana', model: 'obsidian', hp: 195, dmg: 19, speed: 2.4, range: 2.9, aggro: 13, atkCd: 1.9, xp: 76, gold: [14, 25], scale: 1.35, loot: [['nucleo_de_pedra', .75, 1, 2], ['brasa_cultista', .5, 1, 2]], heavy: true, color: '#3d3548' },
};
const BOSSES = {
  lobo_alfa: { key: 'lobo_alfa', name: 'Fenrir, o Alfa da Névoa', model: 'wolf', boss: true, hp: 520, dmg: 18, speed: 5, range: 2.6, aggro: 26, atkCd: 1.4, xp: 280, gold: [90, 120], scale: 1.9, loot: [['wolf_pelt', 1, 2, 3], ['poeira_estelar', .5, 1, 1]], patterns: ['charge', 'howl'], color: '#4f5f78', level: 7 },
  rei_espectro: { key: 'rei_espectro', name: 'Mordred, o Rei Esqueleto', model: 'skeleton', boss: true, hp: 760, dmg: 22, speed: 3.6, range: 12, aggro: 28, atkCd: 1.8, xp: 520, gold: [140, 190], scale: 1.9, loot: [['osso_antigo', 1, 2, 3], ['poeira_estelar', .7, 1, 2]], undead: true, floats: true, keepDist: 9, projectile: 'wraith', patterns: ['fan', 'teleport', 'summon'], summonType: 'skeleton', color: '#d8d2c2', level: 10 },
  guardiao_cristal: { key: 'guardiao_cristal', name: 'Aurelion, Guardião de Cristal', model: 'golem', boss: true, hp: 980, dmg: 26, speed: 2.8, range: 3.2, aggro: 28, atkCd: 1.9, xp: 760, gold: [200, 260], scale: 2.2, loot: [['cristal_gelido', 1, 2, 3], ['nucleo_de_pedra', 1, 1, 2]], heavy: true, patterns: ['slam', 'breath', 'summon'], summonType: 'ice_wisp', color: '#9fe8ff', level: 12 },
  dragao_cinza: { key: 'dragao_cinza', name: 'Vermithor, o Dragão de Cinzas', model: 'dragon', boss: true, hp: 1450, dmg: 32, speed: 4, range: 3.4, aggro: 30, atkCd: 1.8, xp: 1300, gold: [320, 420], scale: 2.3, loot: [['escama_dragao', 1, 2, 3], ['brasa_cultista', 1, 2, 2]], heavy: true, patterns: ['slam', 'breath', 'charge'], element: 'fire', color: '#b4472f', level: 16 },
  rainha_aranha: { key: 'rainha_aranha', name: 'Aracne, a Tecelã Sombria', model: 'spider_queen', boss: true, hp: 900, dmg: 23, speed: 4.4, range: 3.2, aggro: 28, atkCd: 1.5, xp: 660, gold: [170, 230], scale: 1.9, loot: [['seda_sombria', 1, 2, 3], ['essencia_espectral', .7, 1, 2], ['chave_tesouro', .35, 1, 1]], poison: true, patterns: ['web', 'summon', 'teleport'], summonType: 'spider', color: '#8a64c8', level: 10 },
  wyvern: { key: 'wyvern', name: 'Zephyros, a Tempestade Alada', model: 'wyvern', boss: true, hp: 1050, dmg: 25, speed: 5, range: 11, aggro: 30, atkCd: 1.7, xp: 820, gold: [210, 280], scale: 1.85, loot: [['pena_tempestade', 1, 2, 3], ['cristal_gelido', .8, 1, 3], ['chave_tesouro', .35, 1, 1]], floats: true, floatHeight: 2.8, keepDist: 8, projectile: 'ice', element: 'ice', patterns: ['fan', 'cyclone', 'charge'], color: '#9fd8ff', level: 13 },
  goblin_chefe: { key: 'goblin_chefe', name: 'Grubnak, o Chefe Goblin', model: 'goblin', boss: true, hp: 640, dmg: 20, speed: 4.4, range: 2.6, aggro: 28, atkCd: 1.3, xp: 380, gold: [120, 160], scale: 1.65, loot: [['presa_goblin', 1, 2, 3], ['couro_bruto', .8, 1, 2], ['lamina_goblin', .35, 1, 1], ['coroa_goblin', .3, 1, 1]], patterns: ['charge', 'summon', 'slam'], summonType: 'goblin', color: '#7bab58', level: 6 },
  dragao_anciao: { key: 'dragao_anciao', name: 'Eldrakor, o Dragão Ancião', model: 'dragon', boss: true, hp: 1900, dmg: 38, speed: 4.3, range: 3.6, aggro: 32, atkCd: 1.7, xp: 1900, gold: [440, 600], scale: 2.6, loot: [['escama_dragao', 1, 3, 4], ['brasa_cultista', 1, 2, 3], ['amuleto_anciao', .28, 1, 1]], heavy: true, patterns: ['slam', 'breath', 'charge', 'summon'], summonType: 'dragon_whelp', element: 'fire', color: '#ffcf6a', level: 18 },
  // Chefes secretos: só despertam depois de derrotar os guardiões exigidos pelo POI.
  sombra_herdeiro: { key: 'sombra_herdeiro', name: 'Aldric, a Sombra do Primeiro Herdeiro', model: 'specter', boss: true, secret: true, hp: 1500, dmg: 34, speed: 4.6, range: 11, aggro: 30, atkCd: 1.6, xp: 1600, gold: [360, 480], scale: 2.15, loot: [['nucleo_do_eclipse', 1, 1, 2], ['essencia_espectral', .9, 2, 3], ['poeira_estelar', .8, 1, 2]], floats: true, floatHeight: 2.2, keepDist: 8, projectile: 'wraith', patterns: ['fan', 'teleport', 'summon', 'howl'], summonType: 'skeleton', color: '#b9a6ff', level: 15 },
  eco_eclipse: { key: 'eco_eclipse', name: 'Nyx, o Eco do Eclipse', model: 'dragon', boss: true, secret: true, hp: 2300, dmg: 42, speed: 4.8, range: 3.4, aggro: 32, atkCd: 1.6, xp: 2600, gold: [520, 700], scale: 2.5, loot: [['nucleo_do_eclipse', 1, 2, 2], ['escama_dragao', 1, 2, 3], ['poeira_estelar', 1, 2, 3]], heavy: true, patterns: ['slam', 'breath', 'charge', 'summon', 'fan'], summonType: 'dragon_whelp', element: 'fire', color: '#ff8fa3', level: 17 },
};
const MAIN_BOSS_KEYS = Object.keys(BOSSES).filter(k => !BOSSES[k].secret);
const SECRET_BOSS_KEYS = Object.keys(BOSSES).filter(k => BOSSES[k].secret);
function getMobDef(key) { return MONSTERS[key] || BOSSES[key]; }

// ---------- MISSÕES ----------
const QUEST_POOLS = {
  astral: {
    kill: [['slime', 6, 'Gosmas na Estrada', 'Slimes bloqueiam as rotas de Lumen. Limpe o caminho.'], ['goblin', 5, 'Pequenos Problemas', 'Goblins batedores foram vistos perto das ruínas.'], ['skeleton', 5, 'Ossos sem Descanso', 'Mortos-vivos saem de suas covas. Devolva-os ao silêncio.'], ['golem', 3, 'Pedra que Anda', 'Golems despertaram no Pico de Cristal. Desative-os.'], ['bandido', 4, 'Estradas Limpas', 'Saqueadores armam ciladas nas rotas. Proteja os viajantes.'], ['espectro_gelo', 3, 'Luzes Errôneas', 'Espectros gélidos vagam pelo Pico de Cristal. Devolva o silêncio à neve.']],
    collect: [['slime_gel', 4, 'Gel Precioso', 'Um alquimista paga bem por gel de slime fresco.'], ['osso_antigo', 4, 'Pó da Memória', 'Recolha ossos antigos para os rituais de despedida.'], ['cristal_gelido', 3, 'Cristais Resonantes', 'O altar precisa de cristais para manter a luz.']],
  },
  ferro: {
    kill: [['wolf', 6, 'Dentes na Estrada', 'Lobos famintos rondam as fazendas. Faça as estradas voltarem a ser seguras.'], ['scorpion', 5, 'Ferrões e Toxinas', 'Escorpiões de cinzas atacam os ferreiros. Abata-os.'], ['cultist', 4, 'Chamas Hereges', 'Cultistas da Chama profanam altares antigos.'], ['dragon_whelp', 3, 'Ninhos de Dragão', 'Dragõezinhos descem das cinzas. Proteja a vila.'], ['golem_obsidiana', 3, 'Corações de Obsidiana', 'Golems negros emergem da lava. Despedace-os antes que alcancem Brasa.']],
    collect: [['presa_goblin', 4, 'Troféus de Guerra', 'A Irmandade paga por presas de goblin.'], ['ferrao_igneo', 3, 'Ferrões de Aço', 'Os ferreiros querem estudar o veneno dos escorpiões.'], ['escama_dragao', 2, 'Escamas de Dragão', 'Escamas quentes para forjar armaduras.']],
  },
  veu: {
    kill: [['spider', 6, 'Fios de Seda Negra', 'Aranhas sombrias estão devorando os cristais da floresta.'], ['skeleton', 5, 'Sussurros no Breu', 'Os mortos caminham sob as árvores. Silencie-os.'], ['wolf', 5, 'A Matilha se Aproxima', 'A matilha de Fenrir ronda a vila. Reduza os lobos.'], ['ice_wisp', 4, 'Luzes Frias', 'Fadas de gelo estão atraindo viajantes para longe do caminho.'], ['bat', 5, 'Asas da Noite', 'Morcegos sombrios rasgam o dossel da floresta. Derrube-os.']],
    collect: [['seda_sombria', 4, 'Tecido do Véu', 'O Clã precisa de seda de aranha para novos mantos.'], ['poeira_estelar', 2, 'Poeira das Estrelas', 'Recolha poeira estelar para os rituais do eclipse.'], ['brasa_cultista', 3, 'Brasas da Heresia', 'Estude as brasas dos cultistas para rastrear seu líder.']],
  },
};
const QUEST_TYPES = { kill: 'Caçada', collect: 'Coleta', boss: 'Chefe', visit: 'Exploração' };
// ---------- MERCADORES VIAJANTES, BAÚS E CLIMA ----------
const TRAVELER_DATA = [
  { id: 'tobias', name: 'Tobias, o Mascate', title: 'Mercador Viajante', color: '#ffd27a', route: ['lumen', 'sylva', 'glacier', 'ember'], startIdx: 0, angleShift: 0, flavor: '“Estradas mudam, o lucro permanece. Tenho relíquias que nem as vilas sonham em ver.”' },
  { id: 'yara', name: 'Yara, a Boticária', title: 'Boticária Viajante', color: '#8fe0a8', route: ['ember', 'glacier', 'lumen', 'sylva'], startIdx: 2, angleShift: 1.15, flavor: '“Ervas raras, cristais e elixires. Viajo atrás do que a aurora deixa para trás.”' },
];
const TRAVELER_BASE_GOODS = ['chave_tesouro', 'pocao_maior', 'elixir', 'pena_tempestade', 'essencia_espectral'];
const TRAVELER_ROTATING = ['arma_cristal', 'armadura_cristal', 'anel_lunar', 'anel_igneo', 'arma_tempestade', 'armadura_tempestade', 'anel_tempestade', 'pocao_vida', 'pocao_mana', 'armadura_ferro', 'arma_ferro'];

const CHEST_SPOTS = [
  { id: 'bau_lumen', name: 'Baú da Estrada de Lumen', region: 'aurora', pos: [64, 132], tier: 1, locked: false },
  { id: 'bau_aurora', name: 'Baú do Vale', region: 'aurora', pos: [-42, 146], tier: 1, locked: false },
  { id: 'bau_estrada', name: 'Baú Abandonado', region: 'aurora', pos: [2, -62], tier: 1, locked: false },
  { id: 'bau_sussurro_1', name: 'Baú entre Raízes', region: 'sussurro', pos: [-154, -28], tier: 2, locked: false },
  { id: 'bau_sussurro_2', name: 'Baú do Covil', region: 'sussurro', pos: [-306, -80], tier: 2, locked: true },
  { id: 'bau_cristal_1', name: 'Baú Glacial', region: 'cristal', pos: [252, -98], tier: 2, locked: false },
  { id: 'bau_cristal_2', name: 'Baú do Altar', region: 'cristal', pos: [164, -162], tier: 3, locked: true },
  { id: 'bau_cinzas_1', name: 'Baú das Dunas', region: 'cinzas', pos: [116, 316], tier: 3, locked: false },
  { id: 'bau_cinzas_2', name: 'Baú de Obsidiana', region: 'cinzas', pos: [232, 238], tier: 3, locked: true },
];
const CHEST_LOOT = {
  1: ['pocao_vida', 'pocao_mana', 'slime_gel', 'wolf_pelt', 'presa_goblin', 'couro_bruto'],
  2: ['pocao_maior', 'poeira_estelar', 'cristal_gelido', 'osso_antigo', 'pena_tempestade', 'chave_tesouro'],
  3: ['elixir', 'brasa_cultista', 'escama_dragao', 'essencia_espectral', 'poeira_estelar', 'chave_tesouro'],
};
const WEATHERS = {
  clear: { id: 'clear', name: 'Céu Limpo', icon: '☀', desc: 'A luz da aurora banha o continente.', rain: 0, light: 1, fog: [90, 520], color: '#c8e6ef' },
  cloudy: { id: 'cloudy', name: 'Nublado', icon: '☁', desc: 'Nuvens cinzentas cobrem o sol.', rain: 0, light: .86, fog: [80, 470], color: '#b8c5d2' },
  rain: { id: 'rain', name: 'Chuva', icon: '☂', desc: 'Gotas frias caem sobre Aurélia.', rain: 1, light: .72, fog: [70, 420], color: '#93a8ba' },
  storm: { id: 'storm', name: 'Tempestade', icon: '⚡', desc: 'Trovões rasgam o céu e a chuva castiga as estradas.', rain: 1.7, light: .56, fog: [55, 350], color: '#6f7f96' },
  fog: { id: 'fog', name: 'Névoa', icon: '≋', desc: 'Uma bruma densa esconde os caminhos.', rain: 0, light: .8, fog: [32, 280], color: '#c3cfd6' },
  ash: { id: 'ash', name: 'Cinzas no Ar', icon: '✹', desc: 'Poeira vulcânica dança ao vento.', rain: .7, light: .82, fog: [58, 370], color: '#d0a686' },
};
const WEATHER_IDS = Object.keys(WEATHERS);
const DAY_LENGTH = 240;
const TUTORIAL_STEPS = [
  { id: 'move', text: 'Mova-se pelo mundo', hint: 'WASD / analógico' },
  { id: 'attack', text: 'Ataque um monstro', hint: 'Clique / botão de ataque' },
  { id: 'skill', text: 'Use uma habilidade', hint: '1–4 / X Y LB RB' },
  { id: 'talk', text: 'Converse com um NPC', hint: 'E / botão interagir' },
  { id: 'quest', text: 'Aceite uma missão', hint: 'Quadro de missões' },
];
const HELP_HTML = `<div class="help-list">
<p><b>Objetivo:</b> explore o continente, cace monstros, cumpra contratos e missões diárias, suba de nível, entre em uma guilda e derrote os chefes das regiões para descobrir a verdade do Eclipse.</p>
<p><b>Desktop:</b> <kbd>W A S D</kbd> mover · <kbd>Shift</kbd> correr · <kbd>Espaço</kbd> esquivar · <kbd>Clique</kbd> atacar · <kbd>1</kbd>–<kbd>3</kbd> habilidades · <kbd>4</kbd> Despertar · <kbd>E</kbd> interagir · <kbd>H</kbd> montaria · <kbd>Q</kbd> poção · <kbd>J</kbd> diário · <kbd>K</kbd> missões · <kbd>Tab</kbd> menu · <kbd>M</kbd> mapa.</p>
<p><b>Celular:</b> analógico à esquerda, arraste à direita para olhar, botões de ataque, esquiva, habilidades, interagir, montaria e poção. Ao voar, use os botões <b>↑</b>/<b>↓</b>.</p>
<p><b>Controle (gamepad):</b> analógico esquerdo move e direito gira a câmera · <kbd>RT</kbd> ataca (ou baforada no dragão) · <kbd>LT</kbd> poção · <kbd>A</kbd> interage · <kbd>B</kbd> esquiva · <kbd>X</kbd> <kbd>Y</kbd> <kbd>LB</kbd> <kbd>RB</kbd> habilidades 1–4 · <kbd>L3</kbd> corre · <kbd>D-pad</kbd> cima poção/baforada, baixo montaria, esquerda diário, direita mapa · <kbd>Back</kbd> missões · <kbd>Start</kbd> menu. Nos menus, use D-pad/analógico para navegar, <kbd>A</kbd> confirma e <kbd>B</kbd> fecha. Voando: segure <kbd>A</kbd> para subir e <kbd>B</kbd> para descer.</p>
<p><b>Montarias:</b> compre cavalos, lobos ou o dragão voador no estabulário e aperte <kbd>H</kbd> para montar. No dragão, segure <kbd>Espaço</kbd> para subir, <kbd>C</kbd> ou <kbd>Shift</kbd> para descer e <kbd>Q</kbd> para cuspir fogo. Atacar desmonta automaticamente.</p>
<p><b>Diário (J):</b> três tarefas diárias variadas com recompensas próprias e um bônus por concluir todas. O diário também mostra clima, ciclo do dia, mercadores viajantes e baús.</p>
<p><b>Mercadores e baús:</b> mercadores viajantes percorrem as estradas entre as vilas com estoque rotativo. Baús espalhados pelo mapa rendem ouro e itens e renascem a cada dia; baús trancados pedem uma Chave de Tesouro.</p>
<p><b>Guildas e talentos:</b> entre em uma guilda para ganhar bônus e equipamentos exclusivos. Cada nível concede 1 ponto de habilidade e 1 ponto de talento no painel de Personagem (<kbd>C</kbd>): evolua suas habilidades até o posto 5 e invista talentos em Aço, Vigor ou Eclipse.</p>
<p><b>Forja e raridades:</b> além de armas e armaduras comuns, forje equipamentos épicos, lendários e míticos com materiais de chefes. Receitas avançadas aparecem na forja depois de derrotar o guardião correspondente.</p>
<p><b>Chefes secretos:</b> derrotar certos guardiões revela santuários ocultos no mapa. Eles guardam Núcleos do Eclipse, usados nas receitas míticas. São desafios opcionais e não são exigidos para concluir a jornada principal.</p>
<p><b>Progresso:</b> o jogo salva automaticamente a cada 30 s. Use o menu para salvar manualmente.</p></div>`;


// ===== MÓDULO: ENGINE =====
// ===== ECLIPSE: ENGINE, CÂMERA, EFEITOS, PROJÉTEIS E INPUT =====
const TOON_GRAD = makeToonGradient([70, 132, 196, 255]);
const MAT_CACHE = new Map();
function toonMat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: TOON_GRAD }, opts));
  MAT_CACHE.set(key, m);
  return m;
}
function flatMat(color, opts = {}) {
  const key = 'f' + color + JSON.stringify(opts);
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const m = new THREE.MeshLambertMaterial(Object.assign({ color }, opts));
  MAT_CACHE.set(key, m);
  return m;
}
function glowMat(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
}
const GLOW_CACHE = new Map();
function glowTex(color) {
  if (!GLOW_CACHE.has(color)) GLOW_CACHE.set(color, makeGlowTexture(color));
  return GLOW_CACHE.get(color);
}
function glowSprite(color, size = 1, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(color), color: 0xffffff, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}

const ENGINE = {
  renderer: null, scene: null, camera: null, canvas: null,
  sun: null, hemi: null, ambient: null, sky: null, clouds: [], stars: null,
  yaw: Math.PI, pitch: .38, dist: 7.4, targetDist: 7.4,
  camTarget: new THREE.Vector3(), camPos: new THREE.Vector3(),
  shakeT: 0, shakeMag: 0, fov: 60, sensitivity: 1,
  showcaseAngle: 0,
  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#a9d6e5');
    this.scene.fog = new THREE.Fog('#b9dce6', 90, 520);
    this.camera = new THREE.PerspectiveCamera(this.fov, innerWidth / innerHeight, .1, 1400);
    this.camera.position.set(20, 20, 60);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'game-canvas';
    document.getElementById('game-root').appendChild(this.canvas);
    this.setupLights();
    this.makeSky();
    this.bindInput();
    addEventListener('resize', () => this.resize());
    this.camTarget.set(0, 0, 0);
  },
  setupLights() {
    this.hemi = new THREE.HemisphereLight(0xcfe9ff, 0x5a6b45, 1.55);
    this.scene.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0xffffff, .28);
    this.scene.add(this.ambient);
    const sun = new THREE.DirectionalLight(0xfff1cf, 2.15);
    sun.position.set(90, 150, 55);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 380;
    sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
    sun.shadow.bias = -.0007;
    sun.shadow.normalBias = .035;
    this.scene.add(sun);
    this.sun = sun;
    const rim = new THREE.DirectionalLight(0x9bb8ff, .5);
    rim.position.set(-70, 45, -80);
    this.scene.add(rim);
  },
  makeSky() {
    const geo = new THREE.SphereGeometry(1000, 32, 18);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color('#4d8fc4') }, bottom: { value: new THREE.Color('#ffe0b3') }, offset: { value: 40 }, exponent: { value: .85 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform float offset; uniform float exponent; varying vec3 vP; void main(){ float h = normalize(vP + vec3(0.0,offset,0.0)).y; gl_FragColor = vec4(mix(bottom, top, pow(max(h,0.0), exponent)),1.0); }'
    });
    this.sky = new THREE.Mesh(geo, mat);
    this.scene.add(this.sky);

    // sol
    const sun = glowSprite('#fff3c4', 240, .95);
    sun.position.set(430, 360, -520);
    this.scene.add(sun);
    const sunCore = glowSprite('#ffffff', 90, 1);
    sunCore.position.copy(sun.position);
    this.scene.add(sunCore);

    // eclipse carmesim — marca do jogo (segue o jogador como corpo celeste distante)
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeEclipseTexture(), transparent: true, depthWrite: false, fog: false }));
    moon.scale.set(178, 178, 1); moon.renderOrder = 1;
    const eclipseGlow = glowSprite('#ff4a44', 420, .55);
    eclipseGlow.material.fog = false; eclipseGlow.renderOrder = 0;
    moon.position.set(200, 152, 560); eclipseGlow.position.copy(moon.position);
    this.scene.add(eclipseGlow, moon);
    this.eclipse = { moon, glow: eclipseGlow };

    // ilhas flutuantes distantes (céu de Aurélia)
    this.skyIsles = [];
    const isleRock = flatMat('#252c52', { fog: false }), isleRock2 = flatMat('#181e3c', { fog: false });
    const isleGrass = flatMat('#2f7a78', { fog: false }), isleRoof = flatMat('#5c2742', { fog: false });
    const isleWall = flatMat('#3b4a78', { fog: false });
    const isleWin = new THREE.MeshBasicMaterial({ color: 0x9ff4ff, fog: false });
    const isleCrystal = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, fog: false });
    const isleDefs = [
      { x: -195, z: 430, y: 108, s: 1.2, tower: true },
      { x: 295, z: 410, y: 86, s: .82, tower: false },
      { x: -430, z: 70, y: 132, s: 1.0, tower: false },
      { x: 430, z: 40, y: 120, s: 1.12, tower: true },
      { x: 60, z: -450, y: 122, s: 1.0, tower: false },
      { x: -430, z: -280, y: 92, s: .78, tower: true },
    ];
    for (const d of isleDefs) {
      const g = new THREE.Group();
      const rock = new THREE.Mesh(new THREE.ConeGeometry(9, 17, 6), isleRock); rock.rotation.x = Math.PI; rock.position.y = -5.4; g.add(rock);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(9.7, 7.4, 3, 7), isleRock2); g.add(top);
      const grass = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 8.8, 1.4, 7), isleGrass); grass.position.y = 2.1; g.add(grass);
      if (d.tower) {
        const tw = new THREE.Mesh(new THREE.BoxGeometry(3.4, 8, 3.4), isleWall); tw.position.y = 6.6; g.add(tw);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(2.9, 5.4, 4), isleRoof); rf.position.y = 13.3; rf.rotation.y = Math.PI / 4; g.add(rf);
        const win = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.5, .12), isleWin); win.position.set(0, 7.6, 1.74); g.add(win);
        const cl = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.6, 4), isleWall); cl.position.set(-5.6, 4.4, 1.5); g.add(cl);
      } else {
        for (let i = 0; i < 3; i++) {
          const cr = new THREE.Mesh(new THREE.ConeGeometry(1 + i * .25, 4.2 + i * 1.6, 4), isleCrystal);
          cr.position.set(-3.2 + i * 3.2, 4.9 + i * .9, (i - 1) * 1.9); cr.rotation.z = (i - 1) * .24; g.add(cr);
        }
      }
      g.scale.setScalar(d.s);
      g.userData = { ox: d.x, oz: d.z, y: d.y, ph: Math.random() * TAU };
      this.skyIsles.push(g); this.scene.add(g);
    }

    // estrelas
    const pos = [];
    for (let i = 0; i < 1100; i++) {
      const a = Math.random() * TAU, b = Math.acos(Math.random() * .95), r = 900;
      pos.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r + 80, Math.sin(b) * Math.sin(a) * r);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff8e0, size: 1.7, transparent: true, opacity: .75, depthWrite: false, sizeAttenuation: true }));
    this.scene.add(this.stars);

    // nuvens
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeCloudTexture(i + 3), transparent: true, opacity: .42 + Math.random() * .2, depthWrite: false, color: 0xffffff }));
      const a = Math.random() * TAU, r = 160 + Math.random() * 430;
      s.position.set(Math.cos(a) * r, 70 + Math.random() * 55, Math.sin(a) * r);
      s.scale.set(90 + Math.random() * 120, 40 + Math.random() * 42, 1);
      s.userData.spd = .25 + Math.random() * .55;
      this.clouds.push(s); this.scene.add(s);
    }
  },
  resize() {
    if (!this.renderer) return;
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  },
  applyQuality() {
    if (!this.renderer) return;
    const low = gameState.settings.quality === 'low';
    this.renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio || 1, 2));
    if (this.sun && this.sun.shadow) {
      const size = low ? 1024 : 2048;
      if (this.sun.shadow.mapSize.x !== size) {
        this.sun.shadow.mapSize.set(size, size);
        if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
      }
    }
  },
  bindInput() {
    const c = this.canvas;
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('mousedown', e => {
      if (gameState.phase !== 'play' || gameState.paused || gameState.player?.dead) return;
      SFX.init();
      if (e.button === 0) {
        if (document.pointerLockElement !== c && !isTouchDevice()) { try { c.requestPointerLock(); } catch (err) { } }
        gameState.player.attack();
      }
    });
    document.addEventListener('mousemove', e => {
      if (gameState.phase !== 'play' || gameState.paused) return;
      if (document.pointerLockElement === c || (e.buttons & 2)) {
        const s = (gameState.settings.sensitivity || 1) * .0022;
        this.yaw -= e.movementX * s;
        this.pitch = clamp(this.pitch - e.movementY * s * (gameState.settings.invertY ? -1 : 1), -.08, 1.18);
      }
    });
    c.addEventListener('wheel', e => {
      if (gameState.phase !== 'play') return;
      this.targetDist = clamp(this.targetDist + Math.sign(e.deltaY) * .7, 3.4, 15);
    }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== c && gameState.phase === 'play' && !gameState.modal) UI.hintLock(false);
    });
    document.addEventListener('keydown', e => {
      Input.keys[e.code] = true;
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      onKeyDown(e);
    });
    document.addEventListener('keyup', e => { Input.keys[e.code] = false; });
    addEventListener('blur', () => { Input.keys = {}; Input.joy.x = 0; Input.joy.y = 0; Input.padX = 0; Input.padY = 0; Input.padRun = false; Input.flyUp = false; Input.flyDown = false; });
  },
  rotate(dx, dy) {
    const s = (gameState.settings.sensitivity || 1) * .0032;
    this.yaw -= dx * s;
    this.pitch = clamp(this.pitch - dy * s * (gameState.settings.invertY ? -1 : 1), -.08, 1.18);
  },
  shake(m) { this.shakeMag = Math.max(this.shakeMag, m); this.shakeT = .3; },
  updateCamera(dt, snap = false) {
    if (!this.camera) return;
    const p = gameState.player;
    if (gameState.phase === 'title' || !p) {
      this.showcaseAngle += dt * .09;
      const a = this.showcaseAngle + .8;
      const cx = 34 + Math.cos(a) * 52, cz = 92 + Math.sin(a) * 52;
      const cy = terrainHeight(cx, cz) + 21 + Math.sin(a * 1.3) * 3;
      this.camera.position.lerp(new THREE.Vector3(cx, cy, cz), snap ? 1 : 1 - Math.exp(-dt * 1.6));
      const look = new THREE.Vector3(34, terrainHeight(34, 92) + 7, 92);
      this.camera.lookAt(look);
      this.camTarget.copy(look);
      this.camera.fov = this.fov; this.camera.updateProjectionMatrix();
      return;
    }
    this.dist = lerp(this.dist, this.targetDist, 1 - Math.exp(-dt * 8));
    const target = new THREE.Vector3(p.pos.x, p.pos.y + (p.mounted ? 2.1 : 1.62), p.pos.z);
    const desired = new THREE.Vector3(
      target.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist,
      target.y + Math.sin(this.pitch) * this.dist,
      target.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist
    );
    const gh = terrainHeight(desired.x, desired.z) + .65;
    if (desired.y < gh) desired.y = gh;
    const k = snap ? 1 : 1 - Math.exp(-dt * 13);
    this.camTarget.lerp(target, snap ? 1 : 1 - Math.exp(-dt * 16));
    this.camPos.lerp(desired, k);
    this.camera.position.copy(this.camPos);
    const shake = this.shakeT > 0 ? this.shakeMag * (this.shakeT / .3) : 0;
    if (shake > 0) {
      this.camera.position.x += (Math.random() - .5) * shake;
      this.camera.position.y += (Math.random() - .5) * shake;
      this.camera.position.z += (Math.random() - .5) * shake;
      this.shakeT -= dt;
      if (this.shakeT <= 0) this.shakeMag = 0;
    }
    this.camera.lookAt(this.camTarget);
    const fovT = p.running && p.moving ? this.fov + 3.5 : this.fov;
    this.camera.fov = lerp(this.camera.fov, fovT, 1 - Math.exp(-dt * 5));
    this.camera.updateProjectionMatrix();
  },
  updateAmbient(dt) {
    const t = gameState.time;
    if (this.stars) this.stars.rotation.y += dt * .003;
    for (const c of this.clouds) {
      c.position.x += c.userData.spd * dt;
      if (c.position.x > 650) c.position.x = -650;
    }
    const pl = gameState.player;
    const px = pl ? pl.pos.x : 0, pz = pl ? pl.pos.z : 0;
    if (this.eclipse) {
      const t = gameState.time;
      const ex = px + 200, ey = 152 + Math.sin(t * .25) * 4, ez = pz + 560;
      this.eclipse.moon.position.set(ex, ey, ez);
      this.eclipse.glow.position.set(ex, ey, ez);
      const sc = 184 + Math.sin(t * .9) * 7;
      this.eclipse.moon.scale.set(sc, sc, 1);
      this.eclipse.glow.scale.setScalar(430 + Math.sin(t * .7) * 28);
    }
    if (this.skyIsles) for (const g of this.skyIsles) {
      const u = g.userData;
      g.position.set(px + u.ox, u.y + Math.sin(gameState.time * .35 + u.ph) * 3.5, pz + u.oz);
    }
    if (this.sun) this.sun.position.set(gameState.player ? gameState.player.pos.x + 90 : 90, 150, gameState.player ? gameState.player.pos.z + 55 : 55);
  },
  render() { if (this.renderer) this.renderer.render(this.scene, this.camera); }
};

const Input = {
  keys: {}, joy: { x: 0, y: 0 }, joyActive: false, padX: 0, padY: 0, padRun: false, flyUp: false, flyDown: false,
  axis() {
    let x = 0, y = 0;
    if (this.keys.KeyW || this.keys.ArrowUp) y += 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.joyActive) { x += this.joy.x; y += this.joy.y; }
    x += this.padX || 0; y += this.padY || 0;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y, run: !!(this.keys.ShiftLeft || this.keys.ShiftRight || this.padRun) };
  }
};
function isTouchDevice() { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; }

// ---------- TIMERS (pausam com o jogo) ----------
const Timers = {
  list: [],
  after(t, fn) { this.list.push({ t, fn }); },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const it = this.list[i];
      it.t -= dt;
      if (it.t <= 0) { this.list.splice(i, 1); try { it.fn(); } catch (e) { console.warn(e); } }
    }
  },
  clear() { this.list.length = 0; }
};

// ---------- EFEITOS VISUAIS ----------
const FX = {
  list: [],
  add(obj) { this.list.push(obj); if (obj.mesh) ENGINE.scene.add(obj.mesh); return obj; },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.t += dt;
      const k = clamp(e.t / e.dur, 0, 1);
      if (e.follow && e.follow.pos) {
        e.mesh.position.x = e.follow.pos.x;
        e.mesh.position.z = e.follow.pos.z;
        if (e.followY !== false) e.mesh.position.y = e.follow.pos.y + (e.yOff || 0);
      }
      if (e.update) e.update(k, dt, e);
      else if (e.mesh) {
        e.mesh.scale.setScalar((e.scale0 || 1) * lerp(1, e.scale1 || 1.6, k));
        if (e.mesh.material) e.mesh.material.opacity = (e.opacity0 ?? .9) * (1 - k);
        if (e.rise) e.mesh.position.y += e.rise * dt;
        if (e.spin) e.mesh.rotation.y += e.spin * dt;
      }
      if (k >= 1) {
        if (e.mesh) { ENGINE.scene.remove(e.mesh); disposeObj(e.mesh); }
        this.list.splice(i, 1);
      }
    }
  },
  clear() {
    for (const e of this.list) if (e.mesh) { ENGINE.scene.remove(e.mesh); disposeObj(e.mesh); }
    this.list.length = 0;
  },
  burst(pos, color = '#ffd27a', count = 12, speed = 7, size = .16, life = .65, gravity = -11) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size * (.6 + Math.random() * .8), 0), glowMat(color, 1));
      m.position.copy(pos);
      const dir = new THREE.Vector3(Math.random() - .5, Math.random() * .8 + .1, Math.random() - .5).normalize().multiplyScalar(speed * (.4 + Math.random() * .7));
      const e = this.add({ mesh: m, t: 0, dur: life * (.7 + Math.random() * .6), vel: dir, gravity, update: (k, dt, e) => {
        e.vel.y += e.gravity * dt;
        m.position.addScaledVector(e.vel, dt);
        m.material.opacity = 1 - k;
        m.scale.setScalar(1 - k * .5);
      } });
    }
  },
  explosion(pos, color = '#ff9a5a', radius = 3, power = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), glowMat(color, .85));
    m.position.copy(pos);
    this.add({ mesh: m, t: 0, dur: .45, scale0: .4, scale1: radius * 1.35, opacity0: .8, update: (k, dt, e) => {
      m.scale.setScalar(lerp(.4, radius * 1.5, Math.sqrt(k)));
      m.material.opacity = .8 * (1 - k);
    } });
    this.ring(pos, color, radius, .55);
    this.burst(pos, color, Math.round(10 + radius * 4), 5 + radius * 1.6, .18 * power, .7);
    ENGINE.shake(.25 * power);
  },
  ring(pos, color = '#ffd27a', radius = 4, dur = .55, y = .08) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40), glowMat(color, .8));
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, pos.y + y, pos.z);
    this.add({ mesh: m, t: 0, dur, scale0: radius * .2, scale1: radius, opacity0: .85, update: (k) => {
      m.scale.setScalar(lerp(radius * .18, radius, k));
      m.material.opacity = .85 * (1 - k);
    } });
  },
  slash(pos, yaw, color = '#fff3d0', radius = 1.6, dur = .26) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, .075, 4, 22, 1.9), glowMat(color, .95));
    arc.rotation.x = Math.PI / 2;
    g.add(arc);
    g.position.set(pos.x, pos.y + 1.15, pos.z);
    g.rotation.y = yaw + .4;
    this.add({ mesh: g, t: 0, dur, update: (k) => {
      g.scale.setScalar(1 + k * .55);
      g.rotation.y = yaw + .4 + k * .6;
      arc.material.opacity = .95 * (1 - k);
    } });
  },
  beam(from, to, color = '#ffe08a', width = .1, dur = .35) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(width, width, len, 6, 1, true), glowMat(color, .9));
    m.position.copy(from).addScaledVector(dir, .5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    this.add({ mesh: m, t: 0, dur, opacity0: .9, update: (k) => { m.material.opacity = .9 * (1 - k); m.scale.x = m.scale.z = 1 - k * .5; } });
  },
  pillar(pos, color = '#ffe08a', height = 9, dur = .8, radius = .8) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.2, height, 10, 1, true), glowMat(color, .55));
    m.position.set(pos.x, pos.y + height / 2, pos.z);
    this.add({ mesh: m, t: 0, dur, update: (k) => { m.material.opacity = .55 * (1 - k); m.scale.x = m.scale.z = lerp(1.3, .4, k); } });
  },
  aura(target, color = '#ffcf6a', radius = 1.5, dur = 5, yOff = .12) {
    const m = new THREE.Mesh(new THREE.RingGeometry(radius * .65, radius, 32), glowMat(color, .5));
    m.rotation.x = -Math.PI / 2;
    m.position.set(target.pos.x, target.pos.y + yOff, target.pos.z);
    return this.add({ mesh: m, t: 0, dur, follow: target, yOff, update: (k, dt, e) => {
      m.rotation.z += dt * 2.2;
      m.material.opacity = .55 * (1 - k * .6) * (k > .85 ? (1 - k) / .15 : 1);
    } });
  },
  runeCircle(pos, color = '#ffcf6a', radius = 3, dur = 2) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: makeMagicCircleTexture(color), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, pos.y + .12, pos.z);
    return this.add({ mesh: m, t: 0, dur, spin: 1.2, opacity0: .85, scale0: .6, scale1: 1.05 });
  },
  meteor(target, color = '#ff8d4f', radius = 3.2, delay = .55, onHit) {
    const start = new THREE.Vector3(target.x + 6, target.y + 26, target.z + 6);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.65, 1), glowMat(color, 1));
    m.position.copy(start);
    const trail = glowSprite(color, 3.4, .9);
    m.add(trail);
    const e = this.add({ mesh: m, t: 0, dur: delay, update: (k) => {
      m.position.lerpVectors(start, target, k * k);
      m.rotation.x += .2; m.rotation.y += .24;
      trail.material.opacity = .9;
    } });
    Timers.after(delay, () => {
      ENGINE.scene.remove(m); disposeObj(m);
      FX.explosion(target, color, radius, 1.1);
      if (onHit) onHit();
    });
    return e;
  }
};
function disposeObj(obj) {
  obj.traverse?.(o => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    if (o.material && o.material.map && !o.material.userData.keep) { /* texturas em cache */ }
  });
}

// ---------- PROJÉTEIS ----------
const Projectiles = {
  list: [],
  spawn(o) {
    let mesh = o.mesh;
    if (!mesh) {
      const color = o.color || '#ffd27a';
      const size = o.size || .28;
      const geo = o.kind === 'arrow' ? new THREE.ConeGeometry(size * .6, size * 3, 6) : o.kind === 'wave' ? new THREE.TorusGeometry(size * 1.4, size * .35, 4, 14, Math.PI) : new THREE.SphereGeometry(size, 10, 8);
      mesh = new THREE.Mesh(geo, glowMat(color, .95));
      if (o.kind === 'arrow') mesh.rotation.x = Math.PI / 2;
      mesh.add(glowSprite(color, size * 6, .65));
    }
    mesh.position.copy(o.from);
    ENGINE.scene.add(mesh);
    const dir = o.dir.clone().normalize();
    if (o.kind === 'arrow' || o.kind === 'bolt') mesh.lookAt(o.from.clone().add(dir));
    const p = {
      mesh, pos: mesh.position, dir, speed: o.speed || 18, life: o.life || 2.2, t: 0,
      owner: o.owner || 'player', dmg: o.dmg || 10, element: o.element || 'physical',
      radius: o.radius || .5, pierce: o.pierce || 0, hit: new Set(),
      explode: o.explode || 0, color: o.color || '#ffd27a', onHit: o.onHit,
      homing: o.homing || 0, target: o.target || null, gravity: o.gravity || 0,
      kind: o.kind || 'orb', slow: o.slow || 0, knock: o.knock || 0, spin: o.spin || 0,
      crit: o.crit, skill: !!o.skill
    };
    this.list.push(p);
    return p;
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      if (p.target && p.target.alive && p.homing) {
        const want = new THREE.Vector3(p.target.pos.x, p.target.pos.y + 1, p.target.pos.z).sub(p.pos).normalize();
        p.dir.lerp(want, clamp(p.homing * dt, 0, 1)).normalize();
      }
      if (p.gravity) p.dir.y += p.gravity * dt;
      p.pos.addScaledVector(p.dir, p.speed * dt);
      if (p.spin) p.mesh.rotation.z += p.spin * dt;
      if (p.kind === 'arrow' || p.kind === 'bolt') p.mesh.lookAt(p.pos.clone().add(p.dir));
      const ground = terrainHeight(p.pos.x, p.pos.z);
      if (p.pos.y < ground + .15 || p.pos.y > 200) { this.impact(p); this.list.splice(i, 1); continue; }
      let hitSomething = false;
      if (p.owner === 'player') {
        for (const e of Enemies.list) {
          if (!e.alive || p.hit.has(e)) continue;
          const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
          if (d < p.radius + e.radius && Math.abs(e.pos.y + e.height * .5 - p.pos.y) < e.height + 1) {
            p.hit.add(e); hitSomething = true;
            damageEnemy(e, p.dmg, { element: p.element, crit: p.crit === undefined ? Math.random() < (gameState.player?.crit || .05) : p.crit, skill: p.skill, source: 'skill', knock: p.knock });
            if (p.slow) applySlow(e, p.slow, 2.2);
            FX.burst(p.pos.clone(), p.color, 5, 4, .12, .4);
            if (p.onHit) p.onHit(e, p);
            if (p.pierce-- <= 0) { this.impact(p); this.list.splice(i, 1); break; }
          }
        }
      } else if (gameState.player && !gameState.player.dead) {
        const pl = gameState.player;
        const d = Math.hypot(pl.pos.x - p.pos.x, pl.pos.z - p.pos.z);
        if (d < p.radius + .55 && Math.abs(pl.pos.y + 1 - p.pos.y) < 2.1) {
          dealDamageToPlayer(p.dmg, { element: p.element, source: 'projectile' });
          FX.burst(p.pos.clone(), p.color, 6, 4, .13, .4);
          if (p.onHit) p.onHit(pl, p);
          this.impact(p); this.list.splice(i, 1); continue;
        }
      }
      if (p.t > p.life) { this.impact(p); this.list.splice(i, 1); }
    }
  },
  impact(p) {
    if (p.explode) {
      FX.explosion(p.pos.clone(), p.color, p.explode, 1);
      if (p.owner === 'player') {
        for (const e of Enemies.list) {
          if (!e.alive) continue;
          if (Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < p.explode + e.radius) {
            damageEnemy(e, p.dmg * .75, { element: p.element, crit: p.crit, skill: p.skill, source: 'skill' });
          }
        }
      } else if (gameState.player && Math.hypot(gameState.player.pos.x - p.pos.x, gameState.player.pos.z - p.pos.z) < p.explode) {
        dealDamageToPlayer(p.dmg * .7, { element: p.element, source: 'projectile' });
      }
    } else {
      FX.burst(p.pos.clone(), p.color, 5, 3.5, .11, .4);
    }
    ENGINE.scene.remove(p.mesh);
  },
  clear() {
    for (const p of this.list) ENGINE.scene.remove(p.mesh);
    this.list.length = 0;
  }
};

// ---------- ITENS NO CHÃO ----------
const Pickups = {
  list: [],
  spawn(itemId, pos, qty = 1) {
    const it = ITEMS[itemId]; if (!it) return;
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.26, 0), new THREE.MeshBasicMaterial({ color: it.color || '#ffd27a' }));
    core.position.y = .35;
    const glow = glowSprite(it.color || '#ffd27a', 1.4, .7);
    glow.position.y = .35;
    g.add(core, glow);
    g.position.set(pos.x, terrainHeight(pos.x, pos.z) + .1, pos.z);
    ENGINE.scene.add(g);
    this.list.push({ itemId, qty, mesh: g, t: Math.random() * 4, core, life: 45 });
  },
  update(dt) {
    const pl = gameState.player;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt; p.life -= dt;
      p.mesh.position.y = terrainHeight(p.mesh.position.x, p.mesh.position.z) + .22 + Math.sin(p.t * 2.4) * .12;
      p.core.rotation.y += dt * 2.4;
      if (pl && !pl.dead) {
        const d = Math.hypot(pl.pos.x - p.mesh.position.x, pl.pos.z - p.mesh.position.z);
        if (d < 2.1) {
          gameState.player.addItem(p.itemId, p.qty);
          UI.toast(`+${p.qty} ${ITEMS[p.itemId].name}`, 'good');
          SFX.play('coin');
          ENGINE.scene.remove(p.mesh); this.list.splice(i, 1); continue;
        }
      }
      if (p.life <= 0) { ENGINE.scene.remove(p.mesh); this.list.splice(i, 1); }
    }
  },
  clear() { for (const p of this.list) ENGINE.scene.remove(p.mesh); this.list.length = 0; }
};

// ---------- TEXTO DE DANO NO MUNDO (projetado) ----------
function damageText(pos, text, cls = '') {
  if (!gameState.settings.damageNumbers) return;
  UI.damage(pos, text, cls);
}


// ===== MÓDULO: MODELS =====
// ===== ECLIPSE: MODELOS PROCEDURAIS =====
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = false;
  return m;
}
function boxM(w, h, d, color, x, y, z) { return mesh(new THREE.BoxGeometry(w, h, d), toonMat(color), x, y, z); }
function sphM(r, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = mesh(new THREE.SphereGeometry(r, 12, 10), toonMat(color), x, y, z);
  m.scale.set(sx, sy, sz); return m;
}
function capM(r, len, color, x, y, z) { return mesh(new THREE.CapsuleGeometry(r, len, 4, 8), toonMat(color), x, y, z); }
function coneM(r, h, color, x, y, z, seg = 8) { return mesh(new THREE.ConeGeometry(r, h, seg), toonMat(color), x, y, z); }
function cylM(r1, r2, h, color, x, y, z, seg = 8) { return mesh(new THREE.CylinderGeometry(r1, r2, h, seg), toonMat(color), x, y, z); }

function makeWeapon(kind, color = '#dfe8f5', accent = '#f6c66b') {
  const g = new THREE.Group();
  if (kind === 'sword' || kind === 'greatsword') {
    const big = kind === 'greatsword';
    const blade = boxM(big ? .13 : .085, big ? 1.15 : .92, big ? .05 : .035, color, 0, big ? .78 : .66, 0);
    blade.geometry.translate(0, 0, 0);
    const tip = mesh(new THREE.ConeGeometry(big ? .075 : .05, .18, 4), toonMat(color), 0, big ? 1.42 : 1.18, 0);
    const guard = boxM(big ? .4 : .28, .06, .09, accent, 0, .22, 0);
    const grip = cylM(.035, .04, .26, '#5b3a2a', 0, .06, 0, 6);
    const pommel = sphM(.06, accent, 0, -.08, 0);
    g.add(blade, tip, guard, grip, pommel);
  } else if (kind === 'staff') {
    const rod = cylM(.035, .045, 1.55, '#6b4b35', 0, .45, 0, 6);
    const orb = sphM(.13, accent, 0, 1.28, 0);
    orb.material = new THREE.MeshBasicMaterial({ color: accent });
    const glow = glowSprite(accent, 1.4, .8); glow.position.set(0, 1.28, 0);
    const ring = mesh(new THREE.TorusGeometry(.18, .018, 4, 14), glowMat(accent, .9), 0, 1.28, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(rod, orb, glow, ring);
  } else if (kind === 'bow') {
    const arc = mesh(new THREE.TorusGeometry(.46, .032, 4, 18, Math.PI * 1.05), toonMat('#8b5a36'), 0, 0, 0);
    arc.rotation.z = -Math.PI / 2;
    const string = cylM(.006, .006, .84, '#e8e3d6', .1, 0, 0, 4);
    string.rotation.z = Math.PI / 2;
    const grip = cylM(.045, .045, .16, accent, -.4, 0, 0, 6);
    grip.rotation.z = Math.PI / 2;
    g.add(arc, string, grip);
  } else if (kind === 'scepter') {
    const rod = cylM(.032, .04, 1.15, '#d8c9a3', 0, .34, 0, 6);
    const star = mesh(new THREE.OctahedronGeometry(.14, 0), new THREE.MeshBasicMaterial({ color: accent }), 0, .98, 0);
    const glow = glowSprite(accent, 1.2, .85); glow.position.set(0, .98, 0);
    const ring = mesh(new THREE.TorusGeometry(.2, .02, 4, 16), glowMat(accent, .9), 0, .98, 0);
    g.add(rod, star, glow, ring);
  } else if (kind === 'club') {
    const rod = cylM(.045, .07, .7, '#6b4b35', 0, .3, 0, 6);
    const head = sphM(.16, '#5f4a36', 0, .7, 0, 1, 1.25, 1);
    g.add(rod, head);
  } else if (kind === 'dagger') {
    g.add(boxM(.06, .45, .03, color, 0, .35, 0), boxM(.18, .04, .06, accent, 0, .12, 0));
  }
  return g;
}

function buildHumanoid(o = {}) {
  const g = new THREE.Group();
  const skin = o.skin || '#f0c9a0', hair = o.hair || '#4a3020', cloth = o.cloth || '#3c5a8a', cloth2 = o.cloth2 || '#e7dcc1';
  const accent = o.accent || '#f6c66b', boot = o.boot || '#3a2c22';
  const female = !!o.female;
  const scale = o.scale || 1;
  g.scale.setScalar(scale);
  const torso = new THREE.Group(); torso.position.y = 1.16; g.add(torso);
  const chest = capM(.26, .34, cloth, 0, .1, 0); chest.scale.set(1.15, 1, .78); torso.add(chest);
  const belt = cylM(.27, .27, .1, boot, 0, -.18, 0, 10); belt.scale.z = .8; torso.add(belt);
  const buckle = boxM(.09, .07, .03, accent, 0, -.18, .22); torso.add(buckle);
  if (o.robe) {
    const skirt = coneM(.46, .8, cloth, 0, -.55, 0, 10); torso.add(skirt);
    const trim = mesh(new THREE.TorusGeometry(.4, .025, 4, 18), toonMat(accent), 0, -.9, 0); trim.rotation.x = Math.PI / 2; torso.add(trim);
    const waistBand = mesh(new THREE.TorusGeometry(.245, .028, 4, 16), toonMat(accent), 0, -.09, 0);
    waistBand.rotation.x = Math.PI / 2; waistBand.scale.z = .82; torso.add(waistBand);
    if (o.trim) {
      const panel = new THREE.Group(); panel.position.set(0, -.55, .2); panel.rotation.x = -.42; torso.add(panel);
      panel.add(boxM(.17, .7, .035, cloth2, 0, 0, 0));
      panel.add(boxM(.024, .72, .045, accent, -.092, 0, .006), boxM(.024, .72, .045, accent, .092, 0, .006));
    }
    if (o.jewel) {
      const brooch = sphM(.055, o.jewel, 0, .19, .235); brooch.material = new THREE.MeshBasicMaterial({ color: o.jewel }); torso.add(brooch);
      const halo2 = glowSprite(o.jewel, .52, .72); halo2.position.set(0, .19, .25); torso.add(halo2);
    }
  } else {
    const hipL = boxM(.15, .26, .2, cloth2, -.14, -.25, 0); torso.add(hipL);
    const hipR = boxM(.15, .26, .2, cloth2, .14, -.25, 0); torso.add(hipR);
  }
  if (o.cape) {
    const cape = boxM(.56, .95, .045, o.cape, 0, -.18, -.2);
    cape.rotation.x = .07; torso.add(cape);
  }
  // cabeça
  const headG = new THREE.Group(); headG.position.y = 1.68; g.add(headG);
  const head = sphM(.205, skin, 0, 0, 0, 1, 1.08, 1); headG.add(head);
  const jaw = sphM(.16, skin, 0, -.08, .045, 1, .8, .95); headG.add(jaw);
  const bigEyes = female || o.longHair || o.anime;
  const eyeR = bigEyes ? .033 : .028, eyeCol = o.eye || '#241b30';
  const eyeL = sphM(eyeR, eyeCol, -.07, .022, .176, .85, 1.22, .55);
  const eyeR2 = sphM(eyeR, eyeCol, .07, .022, .176, .85, 1.22, .55);
  const shineSize = bigEyes ? .012 : .009;
  const shineL = sphM(shineSize, '#ffffff', -.062, .038, .195); const shineR = sphM(shineSize, '#ffffff', .078, .038, .195);
  headG.add(eyeL, eyeR2, shineL, shineR);
  if (bigEyes) {
    const browL = boxM(.07, .012, .02, hair, -.07, .095, .18), browR = boxM(.07, .012, .02, hair, .07, .095, .18);
    browL.rotation.z = -.12; browR.rotation.z = .12; headG.add(browL, browR);
    const mouth = sphM(.024, '#b85c64', 0, -.082, .187, 1.1, .48, .4); headG.add(mouth);
  }
  if (o.ears) { const e1 = coneM(.06, .18, skin, -.2, .02, -.02, 5); e1.rotation.z = .6; const e2 = e1.clone(); e2.position.x = .2; e2.rotation.z = -.6; headG.add(e1, e2); }
  if (o.halo) { const halo = mesh(new THREE.TorusGeometry(.22, .018, 4, 20), glowMat(accent, .9), 0, .32, 0); halo.rotation.x = Math.PI / 2; headG.add(halo); }
  if (o.circlet) {
    const band = mesh(new THREE.TorusGeometry(.2, .014, 4, 20), toonMat(accent), 0, .1, 0); band.rotation.x = Math.PI / 2; headG.add(band);
    const gem = sphM(.038, o.jewel || '#8fefff', 0, .1, .201); gem.material = new THREE.MeshBasicMaterial({ color: o.jewel || '#8fefff' }); headG.add(gem);
    const gemGlow = glowSprite(o.jewel || '#8fefff', .34, .7); gemGlow.position.set(0, .1, .22); headG.add(gemGlow);
  }
  // cabelo
  const hairM = toonMat(hair);
  if (o.hood) {
    const hood = sphM(.25, cloth, 0, .04, -.03, 1, 1.12, 1.02); headG.add(hood);
    const brim = coneM(.3, .28, cloth, 0, .2, -.05, 8); headG.add(brim);
  } else {
    const top = sphM(.222, hair, 0, .07, -.02, 1, .82, 1.02); headG.add(top);
    if (o.longHair || female) {
      const back = boxM(.32, o.longHair ? .7 : .48, .13, hair, 0, o.longHair ? -.42 : -.22, -.15); headG.add(back);
      if (o.longHair) {
        const flow = capM(.15, .5, hair, 0, -.74, -.16); flow.rotation.x = .14; headG.add(flow);
        for (const sd of [-1, 1]) {
          const lock = capM(.043, .48, hair, sd * .2, -.28, .07); lock.rotation.z = sd * .06; headG.add(lock);
          const wisp = capM(.03, .3, hair, sd * .22, -.06, .1); wisp.rotation.z = sd * .1; headG.add(wisp);
        }
      }
      const tail = capM(.055, .34, hair, .16, -.18, -.1); tail.rotation.z = .25; headG.add(tail);
    }
    if (o.ponytail) { const tail = capM(.06, .3, hair, 0, .03, -.25); tail.rotation.x = -.5; headG.add(tail); }
    const bang = boxM(.36, .08, .12, hair, 0, .14, .13); headG.add(bang);
  }
  // braços
  function arm(side) {
    const a = new THREE.Group(); a.position.set(.34 * side, 1.42, 0); g.add(a);
    const upper = capM(.075, .26, cloth, 0, -.16, 0); upper.rotation.z = side * -.08; a.add(upper);
    const fore = capM(.065, .24, o.sleeve || skin, 0, -.48, 0); a.add(fore);
    const hand = sphM(.072, skin, 0, -.65, 0); a.add(hand);
    if (o.shoulder) { const sh = sphM(.15, o.shoulder, 0, -.02, 0, 1.2, .8, 1.1); a.add(sh); }
    return a;
  }
  const lArm = arm(-1), rArm = arm(1);
  // pernas
  function leg(side) {
    const l = new THREE.Group(); l.position.set(.15 * side, .95, 0); g.add(l);
    const thigh = capM(.095, .28, cloth2, 0, -.18, 0); l.add(thigh);
    const shin = capM(.08, .28, o.legColor || boot, 0, -.52, 0); l.add(shin);
    const foot = boxM(.15, .1, .26, boot, 0, -.7, .05); l.add(foot);
    return l;
  }
  const lLeg = leg(-1), rLeg = leg(1);
  // arma
  let weapon = null, weaponPivot = null;
  if (o.weapon) {
    weapon = makeWeapon(o.weapon, o.weaponColor || '#dfe8f5', accent);
    weaponPivot = new THREE.Group(); weaponPivot.position.set(0, -.62, .02); weaponPivot.rotation.x = -.2;
    weaponPivot.add(weapon); rArm.add(weaponPivot);
  }
  g.userData.rig = 'humanoid';
  g.userData.parts = { torso, head: headG, lArm, rArm, lLeg, rLeg, weapon, weaponPivot, hairM };
  g.userData.height = 1.9 * scale;
  g.userData.radius = .45 * scale;
  g.userData.phase = Math.random() * 8;
  return g;
}

function makePlayerModel(classId) {
  let m;
  if (classId === 'espadachim') {
    m = buildHumanoid({ hair: '#7a3d24', cloth: '#a34a32', cloth2: '#5b3a2a', accent: '#ffcf6b', boot: '#3a241a', cape: '#c95d4b', shoulder: '#8d99ad', weapon: 'sword', weaponColor: '#e9eef8' });
  } else if (classId === 'arcanista') {
    m = buildHumanoid({
      skin: '#f8e4d8', hair: '#1b1626', cloth: '#9c1f36', cloth2: '#211a2c', accent: '#f6c66b', boot: '#1c1626',
      robe: true, female: true, longHair: true, circlet: true, jewel: '#6fe6ff', cape: '#6e1526', shoulder: '#e0b45c',
      sleeve: '#8a1a30', trim: true, weapon: 'staff', weaponColor: '#6fe6ff'
    });
  } else if (classId === 'arqueira') {
    m = buildHumanoid({ hair: '#8a5a36', cloth: '#3d6b48', cloth2: '#4f3a28', accent: '#9ff07e', boot: '#3b2a1e', hood: false, ponytail: true, female: true, shoulder: '#6b7a4a', skin: '#f3d3b8', jewel: '#b8ff9a', weapon: 'bow', weaponColor: '#9ff07e' });
  } else {
    m = buildHumanoid({ hair: '#f2dc9b', skin: '#fbe9dc', cloth: '#efe6d2', cloth2: '#c9b98f', accent: '#f6c66b', boot: '#8a6a2e', robe: true, female: true, longHair: true, halo: true, jewel: '#ffe28a', trim: true, shoulder: '#f6d78c', weapon: 'scepter', weaponColor: '#ffe28a' });
  }
  m.userData.classId = classId;
  return m;
}

function makeNPCModel(role = 'villager', color = '#4a6b8a') {
  const opts = {
    skin: role === 'goblin' ? '#8fbe62' : '#e9b98d', hair: '#4a3020', cloth: color, cloth2: '#4a3a2a',
    accent: '#f6c66b', boot: '#3a2c22', robe: role === 'mage' || role === 'guild' || role === 'healer',
    hood: role === 'mage' || role === 'guild', female: role === 'healer' || role === 'merchant',
    halo: role === 'healer', weapon: role === 'blacksmith' ? 'club' : role === 'guild' ? 'staff' : role === 'healer' ? 'scepter' : null,
    weaponColor: '#cfd8e6'
  };
  if (role === 'blacksmith') { opts.cloth = '#6b4b35'; opts.shoulder = '#8d99ad'; }
  if (role === 'guard') { opts.shoulder = '#9aa9b8'; opts.weapon = 'sword'; opts.cloth = '#3d4d6b'; }
  if (role === 'merchant') { opts.cloth = '#7a5a2e'; opts.accent = '#ffd27a'; }
  const m = buildHumanoid(opts);
  m.userData.role = role;
  return m;
}

// ---------- INIMIGOS ----------
function makeSlime(color = '#58c97d') {
  const g = new THREE.Group();
  const body = sphM(.72, color, 0, .62, 0, 1, .85, 1); body.material = new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRAD, transparent: true, opacity: .92 });
  const core = sphM(.26, '#d9ffe4', 0, .58, 0); core.material = new THREE.MeshBasicMaterial({ color: 0xe6fff0, transparent: true, opacity: .55 });
  const eyeL = sphM(.075, '#152019', -.2, .76, .58); const eyeR = sphM(.075, '#152019', .2, .76, .58);
  const shine = sphM(.022, '#fff', -.18, .79, .65); const shine2 = shine.clone(); shine2.position.x = .22;
  g.add(body, core, eyeL, eyeR, shine, shine2);
  g.userData.rig = 'slime'; g.userData.parts = { body, core }; g.userData.height = 1.2; g.userData.radius = .75;
  return g;
}
function makeWolf(color = '#7b6a5a', scale = 1) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  const body = capM(.34, .78, color, 0, 1.02, 0); body.rotation.z = Math.PI / 2; body.scale.set(1, 1, .95); g.add(body);
  const chest = sphM(.36, color, 0, 1.04, .35, 1.05, 1.1, .9); g.add(chest);
  const head = new THREE.Group(); head.position.set(0, 1.28, .62); g.add(head);
  head.add(sphM(.27, color, 0, 0, 0, 1, .95, 1.15));
  head.add(sphM(.18, color, 0, -.05, .26, .9, .7, 1.2));
  head.add(sphM(.07, '#22262e', 0, -.02, .46));
  const earL = coneM(.09, .22, color, -.16, .22, -.03, 5); const earR = earL.clone(); earR.position.x = .16; head.add(earL, earR);
  head.add(sphM(.045, '#ffd35c', -.11, .06, .21), sphM(.045, '#ffd35c', .11, .06, .21));
  const legs = [];
  for (const [x, z] of [[-.22, .32], [.22, .32], [-.22, -.32], [.22, -.32]]) {
    const l = new THREE.Group(); l.position.set(x, .82, z); g.add(l);
    l.add(capM(.075, .38, color, 0, -.2, 0)); l.add(boxM(.13, .08, .2, '#4a3a2a', 0, -.44, .04)); legs.push(l);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.1, -.55); g.add(tail);
  const tailM = capM(.1, .5, color, 0, -.1, -.2); tailM.rotation.x = .9; tail.add(tailM);
  g.userData.rig = 'wolf'; g.userData.parts = { body, head, legs, tail };
  g.userData.height = 1.6 * scale; g.userData.radius = .62 * scale;
  return g;
}
function makeGoblin(color = '#7bab58') {
  const g = buildHumanoid({ skin: color, hair: '#3a2c1a', cloth: '#6b4b35', cloth2: '#4a3a2a', accent: '#d9b45c', boot: '#3a2c22', ears: true, weapon: 'club', scale: .82 });
  g.userData.rig = 'humanoid'; g.userData.height = 1.55; g.userData.radius = .48;
  return g;
}
function makeSpider(color = '#584684') {
  const g = new THREE.Group();
  const ab = sphM(.62, color, 0, .75, -.28, 1, .85, 1.2); g.add(ab);
  const head = sphM(.38, color, 0, .72, .48, 1, .8, .9); g.add(head);
  for (const s of [-1, 1]) {
    g.add(sphM(.06, '#ff6b7d', .13 * s, .8, .78), sphM(.025, '#fff', .13 * s, .82, .84));
  }
  const legs = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(.28 * s, .7, .3 - i * .22); g.add(l);
    const upper = capM(.045, .42, color, .2 * s, .05, 0); upper.rotation.z = s * -1.05; l.add(upper);
    const lower = capM(.035, .4, color, .42 * s, -.18, 0); lower.rotation.z = s * -.5; l.add(lower);
    legs.push(l);
  }
  g.userData.rig = 'spider'; g.userData.parts = { body: ab, head, legs };
  g.userData.height = 1.25; g.userData.radius = .8;
  return g;
}
function makeSkeleton(color = '#e9e5d6') {
  const g = buildHumanoid({ skin: color, hair: color, cloth: '#3a3a44', cloth2: '#2e2e38', accent: '#8b8f9c', boot: '#2e2e38', weapon: 'sword', weaponColor: '#b9c6d8' });
  const p = g.userData.parts;
  p.head.children.forEach(c => { if (c.material && c.material.color) { /* mantém */ } });
  // costelas
  for (let i = 0; i < 3; i++) { const rib = mesh(new THREE.TorusGeometry(.2, .025, 4, 12, Math.PI), toonMat(color), 0, 1.2 - i * .11, .13); rib.rotation.x = Math.PI / 2; rib.rotation.z = Math.PI; g.add(rib); }
  g.userData.rig = 'humanoid'; g.userData.height = 1.9; g.userData.radius = .5;
  return g;
}
function makeGolem(color = '#8b8f9c') {
  const g = new THREE.Group();
  const core = sphM(.28, '#8fe9ff', 0, 1.35, .05); core.material = new THREE.MeshBasicMaterial({ color: 0x9ff0ff });
  const glow = glowSprite('#8fe9ff', 1.4, .7); glow.position.copy(core.position);
  const torso = mesh(new THREE.IcosahedronGeometry(.62, 0), toonMat(color), 0, 1.3, 0); torso.scale.set(1.15, 1.2, .9);
  const head = mesh(new THREE.IcosahedronGeometry(.34, 0), toonMat(color), 0, 2.0, .08);
  const eyeL = sphM(.05, '#a9f0ff', -.12, 2.04, .35); const eyeR = sphM(.05, '#a9f0ff', .12, 2.04, .35);
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(.62 * s, 1.62, 0); g.add(a);
    a.add(mesh(new THREE.IcosahedronGeometry(.26, 0), toonMat(color), 0, -.26, 0));
    a.add(mesh(new THREE.IcosahedronGeometry(.22, 0), toonMat(color), 0, -.72, 0));
    arms.push(a);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(.3 * s, .72, 0); g.add(l);
    l.add(mesh(new THREE.IcosahedronGeometry(.28, 0), toonMat(color), 0, -.22, 0));
    l.add(mesh(new THREE.IcosahedronGeometry(.26, 0), toonMat(color), 0, -.62, 0));
    legs.push(l);
  }
  g.add(torso, head, core, glow, eyeL, eyeR);
  g.userData.rig = 'golem'; g.userData.parts = { torso, head, arms, legs, core };
  g.userData.height = 2.5; g.userData.radius = .9;
  return g;
}
function makeWisp(color = '#a9e8ff') {
  const g = new THREE.Group();
  const orb = sphM(.3, '#e8fbff', 0, 1.2, 0); orb.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glow = glowSprite(color, 2.6, .85); glow.position.y = 1.2;
  const rings = [];
  for (let i = 0; i < 2; i++) {
    const r = mesh(new THREE.TorusGeometry(.45 + i * .16, .02, 4, 22), glowMat(color, .85), 0, 1.2, 0);
    r.rotation.x = Math.PI / 2 + i * .6; rings.push(r); g.add(r);
  }
  g.add(orb, glow);
  g.userData.rig = 'wisp'; g.userData.parts = { orb, rings };
  g.userData.height = 1.7; g.userData.radius = .6;
  return g;
}
function makeScorpion(color = '#b98a4a') {
  const g = new THREE.Group();
  const body = sphM(.45, color, 0, .55, 0, 1.1, .8, 1.4); g.add(body);
  const head = sphM(.28, color, 0, .55, .55, 1, .85, .9); g.add(head);
  g.add(sphM(.04, '#ff6b4a', -.1, .63, .78), sphM(.04, '#ff6b4a', .1, .63, .78));
  const claws = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(.42 * s, .55, .45); g.add(c);
    c.add(capM(.06, .34, color, .1 * s, .05, .18));
    const pincer = sphM(.17, color, .28 * s, .1, .34, 1.2, .8, 1); c.add(pincer);
    claws.push(c);
  }
  const tail = new THREE.Group(); tail.position.set(0, .7, -.4); g.add(tail);
  const segs = [];
  let parent = tail;
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Group(); s.position.set(0, .18, -.18); parent.add(s);
    s.add(sphM(.14 - i * .015, color, 0, 0, -.1)); segs.push(s); parent = s;
  }
  parent.add(coneM(.1, .28, '#ff8a54', 0, .12, -.16, 5));
  const legs = [];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(.3 * s, .45, .25 - i * .22); g.add(l);
    const u = capM(.035, .36, color, .16 * s, 0, 0); u.rotation.z = s * -1.1; l.add(u); legs.push(l);
  }
  g.userData.rig = 'scorpion'; g.userData.parts = { body, head, claws, tail, segs, legs };
  g.userData.height = 1.3; g.userData.radius = .85;
  return g;
}
function makeCultist(color = '#7a3346') {
  const g = buildHumanoid({ skin: '#d8b49a', hair: '#2a2030', cloth: color, cloth2: '#2c2030', accent: '#ff9b5c', boot: '#241c26', robe: true, hood: true, weapon: 'staff', weaponColor: '#c39bff' });
  const p = g.userData.parts;
  const glow = glowSprite('#ff8a54', 1.1, .7); glow.position.set(.34, 1.2, .2); g.add(glow);
  g.userData.rig = 'humanoid'; g.userData.height = 2; g.userData.radius = .52;
  return g;
}
function makeDragon(color = '#c9643d', scale = 1) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  const body = capM(.55, .9, color, 0, 1.35, 0); body.rotation.z = Math.PI / 2; g.add(body);
  const neck = new THREE.Group(); neck.position.set(0, 1.6, .45); g.add(neck);
  neck.add(capM(.28, .7, color, 0, .3, .12));
  const head = new THREE.Group(); head.position.set(0, .7, .3); neck.add(head);
  head.add(sphM(.36, color, 0, 0, .1, 1, .9, 1.2));
  head.add(sphM(.22, color, 0, -.05, .42, 1, .8, 1.1));
  head.add(sphM(.06, '#ffd35c', -.15, .1, .32), sphM(.06, '#ffd35c', .15, .1, .32));
  for (const s of [-1, 1]) { const h = coneM(.08, .3, '#e8dcc1', .17 * s, .28, -.06, 5); h.rotation.z = s * -.3; head.add(h); }
  const jaw = boxM(.28, .08, .3, '#8a3a2a', 0, -.18, .38); head.add(jaw);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(.4 * s, 1.65, 0); g.add(w);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(.9 * s, .55); shape.lineTo(1.25 * s, .1); shape.lineTo(.95 * s, -.35); shape.lineTo(.35 * s, -.22); shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const wing = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: s < 0 ? color : color, gradientMap: TOON_GRAD, side: THREE.DoubleSide, transparent: true, opacity: .92 }));
    wing.castShadow = true; w.add(wing); wings.push(w);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.35, -.5); g.add(tail);
  const tailM = capM(.24, 1.1, color, 0, -.15, -.5); tailM.rotation.x = 1.35; tail.add(tailM);
  tail.add(coneM(.14, .4, '#e8dcc1', 0, -.5, -1.0, 5));
  const legs = [];
  for (const [x, z] of [[-.38, .35], [.38, .35], [-.4, -.32], [.4, -.32]]) {
    const l = new THREE.Group(); l.position.set(x, .95, z); g.add(l);
    l.add(capM(.13, .5, color, 0, -.22, 0)); l.add(boxM(.2, .1, .3, '#5a2e22', 0, -.5, .06)); legs.push(l);
  }
  g.userData.rig = 'dragon'; g.userData.parts = { body, neck, head, wings, tail, legs };
  g.userData.height = 2.7 * scale; g.userData.radius = 1.1 * scale;
  return g;
}
// Espectro: manto flutuante com núcleo brilhante (mob e chefe).
function makeSpecter(color = '#bfe6ff') {
  const g = new THREE.Group();
  const body = coneM(.42, 1.3, color, 0, 1.05, 0, 8);
  body.material = new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRAD, transparent: true, opacity: .82 });
  const head = sphM(.28, '#eaf7ff', 0, 1.65, 0);
  head.material = new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: .9 });
  const core = sphM(.16, color, 0, 1.1, .18);
  core.material = new THREE.MeshBasicMaterial({ color });
  const glow = glowSprite(color, 2.4, .7); glow.position.y = 1.25;
  const eyes = [sphM(.045, '#1a2230', -.1, 1.7, .24), sphM(.045, '#1a2230', .1, 1.7, .24)];
  g.add(body, head, core, glow, ...eyes);
  g.userData.rig = 'wisp'; g.userData.parts = { orb: head, rings: [] };
  g.userData.height = 2; g.userData.radius = .55;
  return g;
}
// Saqueador humanoide de estrada.
function makeBandit(color = '#5a4636') {
  const g = buildHumanoid({ skin: '#d8b49a', hair: '#2a2030', cloth: color, cloth2: '#3a2c22', accent: '#b08a68', boot: '#2c2018', hood: true, weapon: 'dagger', weaponColor: '#cfd8e6' });
  g.userData.height = 1.9; g.userData.radius = .5;
  return g;
}
// Golem de obsidiana com coração ígneo.
function makeObsidian(color = '#3d3548') {
  const g = makeGolem(color);
  const p = g.userData.parts;
  if (p.core) { p.core.material = new THREE.MeshBasicMaterial({ color: 0xff8a4f }); p.core.position.y = 1.35; }
  if (p.head) p.head.scale.set(1.05, .9, 1);
  g.add((() => { const gl = glowSprite('#ff8a4f', 1.8, .65); gl.position.y = 1.4; return gl; })());
  return g;
}
function makeEnemyModel(modelKey, color) {
  switch (modelKey) {
    case 'slime': return makeSlime(color);
    case 'wolf': return makeWolf(color);
    case 'goblin': return makeGoblin(color);
    case 'spider': return makeSpider(color);
    case 'spider_queen': return makeSpider(color);
    case 'skeleton': return makeSkeleton(color);
    case 'golem': return makeGolem(color);
    case 'obsidian': return makeObsidian(color);
    case 'wisp': return makeWisp(color);
    case 'specter': return makeSpecter(color);
    case 'scorpion': return makeScorpion(color);
    case 'cultist': return makeCultist(color);
    case 'bandit': return makeBandit(color);
    case 'dragon': return makeDragon(color);
    case 'wyvern': return makeDragon(color, 1.15);
    default: return makeSlime(color);
  }
}

// ---------- MONTARIAS ----------
function makeMountModel(key) {
  if (key === 'corcel') {
    const g = new THREE.Group();
    const body = capM(.38, .95, '#e7d4b0', 0, 1.25, 0); body.rotation.z = Math.PI / 2; g.add(body);
    const neck = new THREE.Group(); neck.position.set(0, 1.5, .5); neck.rotation.x = -.35; g.add(neck);
    neck.add(capM(.19, .5, '#e7d4b0', 0, .25, 0));
    const head = new THREE.Group(); head.position.set(0, .55, .05); neck.add(head);
    head.add(sphM(.22, '#e7d4b0', 0, 0, .1, 1, .9, 1.3));
    head.add(sphM(.16, '#d9c49e', 0, -.05, .32, .9, .7, 1));
    head.add(sphM(.035, '#24201c', -.09, .06, .18), sphM(.035, '#24201c', .09, .06, .18));
    const mane = boxM(.12, .5, .18, '#8a5a36', 0, .3, -.1); neck.add(mane);
    const ears = [coneM(.05, .16, '#e7d4b0', -.1, .2, 0, 4), coneM(.05, .16, '#e7d4b0', .1, .2, 0, 4)]; head.add(...ears);
    const legs = [];
    for (const [x, z] of [[-.22, .42], [.22, .42], [-.22, -.42], [.22, -.42]]) {
      const l = new THREE.Group(); l.position.set(x, .95, z); g.add(l);
      l.add(capM(.08, .45, '#e7d4b0', 0, -.25, 0)); l.add(boxM(.13, .08, .18, '#6b4b35', 0, -.5, .03)); legs.push(l);
    }
    const tail = capM(.1, .7, '#8a5a36', 0, 1.3, -.62); tail.rotation.x = -.9; g.add(tail);
    const saddle = boxM(.46, .12, .5, '#8a3a2a', 0, 1.6, -.02); g.add(saddle);
    g.userData.rig = 'mount'; g.userData.parts = { legs, neck, head, tail, wings: [] };
    g.userData.height = 2.1; return g;
  }
  if (key === 'lobo') {
    const g = makeWolf('#6e7c95', 1.45);
    const saddle = boxM(.5, .13, .55, '#4a3a5a', 0, 1.35, 0); g.add(saddle);
    g.userData.rig = 'mount'; return g;
  }
  const g = makeDragon('#9fe8ff', 1.3);
  const saddle = boxM(.55, .14, .6, '#4a3a5a', 0, 1.85, 0); g.add(saddle);
  g.userData.rig = 'mount'; return g;
}

// ---------- ANIMAÇÃO ----------
function animateModel(m, t, speed = 0, attack = 0, extra = {}) {
  const p = m.userData.parts; if (!p) return;
  const rig = m.userData.rig;
  const walk = clamp(speed / 6, 0, 1.4);
  const ph = m.userData.phase || 0;
  if (rig === 'humanoid') {
    const s = Math.sin(t * (6 + walk * 5) + ph);
    const c = Math.cos(t * (6 + walk * 5) + ph);
    if (p.lLeg) p.lLeg.rotation.x = s * .62 * walk;
    if (p.rLeg) p.rLeg.rotation.x = -s * .62 * walk;
    if (p.lArm) { p.lArm.rotation.x = -s * .5 * walk; p.lArm.rotation.z = -.08; }
    if (p.rArm) {
      p.rArm.rotation.x = s * .5 * walk;
      p.rArm.rotation.z = .08;
      if (attack > 0) {
        const a = attack;
        p.rArm.rotation.x = lerp(-2.35, .85, a * a);
        p.rArm.rotation.z = lerp(.5, -.15, a);
        if (p.torso) p.torso.rotation.y = lerp(.35, -.5, a);
      } else if (p.torso) p.torso.rotation.y *= .9;
    }
    if (p.torso) p.torso.position.y = 1.16 + Math.abs(s) * .035 * walk + Math.sin(t * 1.8 + ph) * .008;
    if (p.head) p.head.rotation.y = Math.sin(t * .7 + ph) * .06;
    if (extra.cast) { if (p.lArm) p.lArm.rotation.x = -1.4; if (p.rArm) p.rArm.rotation.x = -1.5; }
    if (extra.sit) { p.lLeg.rotation.x = -1.2; p.rLeg.rotation.x = -1.2; }
  } else if (rig === 'slime') {
    const b = Math.abs(Math.sin(t * 3 + ph));
    p.body.scale.set(1 + b * .08, .85 - b * .12, 1 + b * .08);
    p.body.position.y = .6 + b * .12;
    if (p.core) p.core.position.y = .58 + b * .12;
  } else if (rig === 'wolf') {
    const s = Math.sin(t * (5 + walk * 6) + ph);
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .6 * Math.max(.25, walk);
    if (p.tail) p.tail.rotation.y = Math.sin(t * 4 + ph) * .45;
    if (p.head) p.head.rotation.x = Math.sin(t * 1.2 + ph) * .05 + (attack > 0 ? .35 : 0);
    if (p.body) p.body.position.y = 1.02 + Math.abs(s) * .03 * walk;
  } else if (rig === 'spider') {
    for (let i = 0; i < p.legs.length; i++) {
      const s = Math.sin(t * 8 + i * 1.7 + ph);
      p.legs[i].rotation.z = s * .18;
      p.legs[i].rotation.x = Math.cos(t * 8 + i * 1.7) * .16;
    }
    if (p.body) p.body.position.y = .75 + Math.sin(t * 4 + ph) * .04;
    if (p.head) p.head.position.y = .72 + Math.sin(t * 4 + ph) * .04;
  } else if (rig === 'golem') {
    const s = Math.sin(t * 2 + ph);
    p.arms[0].rotation.x = s * .25; p.arms[1].rotation.x = -s * .25;
    p.legs[0].rotation.x = -s * .3; p.legs[1].rotation.x = s * .3;
    if (p.core) p.core.scale.setScalar(1 + Math.sin(t * 4) * .12);
    if (attack > 0) { p.arms[0].rotation.x = -1.8; p.arms[1].rotation.x = -1.8; }
  } else if (rig === 'wisp') {
    if (p.orb) p.orb.position.y = 1.2 + Math.sin(t * 2 + ph) * .16;
    for (let i = 0; i < p.rings.length; i++) {
      p.rings[i].rotation.z += .02;
      p.rings[i].rotation.y += .015;
      p.rings[i].position.y = 1.2 + Math.sin(t * 2 + ph) * .16;
    }
  } else if (rig === 'scorpion') {
    const s = Math.sin(t * 6 + ph);
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .25;
    if (p.tail) p.tail.rotation.x = Math.sin(t * 1.8 + ph) * .12;
    p.claws[0].rotation.z = Math.sin(t * 2 + ph) * .15;
    p.claws[1].rotation.z = -Math.sin(t * 2 + ph) * .15;
  } else if (rig === 'dragon') {
    const s = Math.sin(t * 3.2 + ph);
    if (p.wings) { p.wings[0].rotation.z = .25 + s * .35; p.wings[1].rotation.z = -.25 - s * .35; }
    if (p.tail) p.tail.rotation.y = Math.sin(t * 2 + ph) * .3;
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .2;
    if (p.neck) p.neck.rotation.x = -.35 + Math.sin(t * 1.4 + ph) * .08;
    if (attack > 0) { p.neck.rotation.x = .35; p.head.rotation.x = .3; }
  } else if (rig === 'mount') {
    const s = Math.sin(t * (5 + walk * 7) + ph);
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .7 * Math.max(.2, walk);
    if (p.tail) p.tail.rotation.y = Math.sin(t * 3) * .3;
    if (p.wings && p.wings.length) { p.wings[0].rotation.z = .2 + Math.sin(t * 3) * .3; p.wings[1].rotation.z = -.2 - Math.sin(t * 3) * .3; }
  }
}

function disposeModel(m) {
  if (!m) return;
  ENGINE.scene.remove(m);
  m.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material && o.material.map && !GLOW_CACHE.has(o.material.color?.getHexString?.())) { }
  });
}


// ===== MÓDULO: WORLD =====
// ===== ECLIPSE: MUNDO ABERTO, BIOMAS, VILAS E PONTOS DE INTERESSE =====
function rawHeight(x, z) {
  const d = Math.hypot(x, z);
  let h = (fbm(x * .0052 + 3.1, z * .0052 - 2.4, 4, 11) - .5) * 19;
  h += (fbm(x * .019, z * .019, 3, 23) - .5) * 4.4;
  // contrafortes do Pico de Cristal
  const dc = Math.hypot(x - 205, z + 135);
  h += smoothstep(230, 55, dc) * (8 + fbm(x * .021, z * .021, 4, 7) * 24);
  // respiro vulcânico
  const dv = Math.hypot(x - 150, z - 260);
  h += smoothstep(210, 60, dv) * fbm(x * .03, z * .03, 3, 41) * 10;
  // borda montanhosa do continente
  const rim = smoothstep(355, 470, d);
  h += rim * 52 + rim * fbm(x * .022, z * .022, 3, 31) * 34;
  return h;
}
const VILLAGE_BASE = {};
for (const v of Object.values(VILLAGES)) VILLAGE_BASE[v.id] = rawHeight(v.pos[0], v.pos[1]);
const POI_BASE = {};
for (const p of Object.values(POIS)) POI_BASE[p.id] = rawHeight(p.pos[0], p.pos[1]);

function terrainHeight(x, z) {
  let h = rawHeight(x, z);
  for (const v of Object.values(VILLAGES)) {
    const d = dist2D(x, z, v.pos[0], v.pos[1]);
    if (d < 42) h = lerp(h, VILLAGE_BASE[v.id] + .1, smoothstep(42, 17, d));
  }
  for (const p of Object.values(POIS)) {
    const d = dist2D(x, z, p.pos[0], p.pos[1]);
    if (d < 30) h = lerp(h, POI_BASE[p.id] + .1, smoothstep(30, 12, d));
  }
  return h;
}
function regionAt(x, z) {
  let best = REGIONS.aurora, bd = Infinity;
  for (const r of Object.values(REGIONS)) {
    const d = dist2D(x, z, r.center[0], r.center[1]) / r.r;
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
function poiUnlocked(poi) {
  if (!poi || !poi.secret) return true;
  const pl = gameState.player;
  if (!pl) return false;
  return (poi.unlockBosses || []).every(k => !!(pl.bossesDefeated && pl.bossesDefeated[k]));
}
function poiRevealed(poi) {
  if (!poi || !poi.secret) return true;
  const pl = gameState.player;
  if (!pl) return false;
  return poiUnlocked(poi) || !!(pl.secretSeen && pl.secretSeen[poi.id]);
}
function terrainColorAt(x, z, y, slope) {
  let best = REGIONS.aurora, bw = 0, second = null, sw = 0;
  for (const r of Object.values(REGIONS)) {
    const d = dist2D(x, z, r.center[0], r.center[1]);
    const w = Math.max(0, 1 - d / (r.r * 1.42));
    if (w > bw) { second = best; sw = bw; best = r; bw = w; }
    else if (w > sw) { second = r; sw = w; }
  }
  const c = new THREE.Color(best.colors[0]);
  const alt = new THREE.Color(best.colors[1]);
  c.lerp(alt, fbm(x * .045, z * .045, 2, 5) * .85);
  if (second) {
    const sc = new THREE.Color(second.colors[0]);
    c.lerp(sc, Math.min(.45, (sw / Math.max(.001, bw + sw)) * .9));
  }
  const rock = new THREE.Color(best.colors[2]);
  if (slope > .5) c.lerp(rock, smoothstep(.5, 1.15, slope) * .85);
  if (best.id === 'cristal') {
    if (y > 20) c.lerp(new THREE.Color('#f2f8ff'), smoothstep(20, 34, y) * .85);
    c.lerp(new THREE.Color('#eaf6ff'), fbm(x * .09, z * .09, 2, 17) * .18);
  }
  if (best.id === 'cinzas') {
    if (fbm(x * .06, z * .06, 3, 29) > .58) c.lerp(new THREE.Color('#5a4038'), .45);
    if (y < -1) c.lerp(new THREE.Color('#3a2a2a'), .5);
  }
  if (best.id === 'sussurro') c.lerp(new THREE.Color(best.colors[3]), fbm(x * .08, z * .08, 2, 9) * .2);
  return c;
}

const WORLD = {
  group: null, colliders: [], npcs: [], interactables: [], markers: [], trees: [],
  shrines: [], waypoint: null, waypointMesh: null, fireflies: null,
  init() {
    this.group = new THREE.Group();
    ENGINE.scene.add(this.group);
    this.buildTerrain();
    this.buildTrees();
    this.buildRocks();
    this.buildGrass();
    this.buildVillages();
    this.buildPOIs();
    this.buildAmbient();
    this.buildMapMarkers();
  },
  buildTerrain() {
    const SEG = 210, SIZE = 1000;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = terrainHeight(x, z);
      pos.setY(i, y);
      const hx = terrainHeight(x + 2.2, z) - terrainHeight(x - 2.2, z);
      const hz = terrainHeight(x, z + 2.2) - terrainHeight(x, z - 2.2);
      const slope = Math.hypot(hx, hz) / 4.4;
      c.copy(terrainColorAt(x, z, y, slope));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON_GRAD });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    ground.name = 'terrain';
    this.group.add(ground);
    this.ground = ground;

    // mar distante / bruma nas bordas
    const water = new THREE.Mesh(new THREE.CircleGeometry(1200, 48), new THREE.MeshBasicMaterial({ color: 0x5f8fa8, transparent: true, opacity: .55 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = -7;
    this.group.add(water);
  },
  buildTrees() {
    const types = {
      sakura: { trunk: '#6b4a3a', canopy: ['#ffb7d5', '#ff9ec8', '#ffd0e3'], count: 130 },
      pine: { trunk: '#5a4230', canopy: ['#2f6b4d', '#3f8260', '#27583f'], count: 230 },
      frost: { trunk: '#8a7a6a', canopy: ['#cfe8f7', '#a9d4ee', '#e8f6ff'], count: 105 },
      dead: { trunk: '#4a3a32', canopy: ['#6b5a48', '#5a4a3a'], count: 42 },
    };
    const rnd = rng(7788);
    const perType = {};
    for (const r of Object.values(REGIONS)) {
      const t = types[r.tree]; if (!t) continue;
      const n = Math.floor(t.count * (r.trees / .3));
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, rad = Math.sqrt(rnd()) * r.r * .98;
        const x = r.center[0] + Math.cos(a) * rad, z = r.center[1] + Math.sin(a) * rad;
        if (dist2D(x, z, 0, 0) > 455) continue;
        if (this.nearPlace(x, z, 28)) continue;
        const y = terrainHeight(x, z);
        if (y > 38) continue;
        const sc = .75 + rnd() * .8;
        const item = { x, z, y, rot: rnd() * TAU, sc, color: t.canopy[Math.floor(rnd() * t.canopy.length)] };
        (perType[r.tree] ||= []).push(item);
        this.trees.push(item);
      }
    }
    const dummy = new THREE.Object3D();
    for (const [name, list] of Object.entries(perType)) {
      const t = types[name];
      const trunkGeo = new THREE.CylinderGeometry(.16, .28, 1, 6);
      const trunkItems = [], canopyItems = [];
      for (const it of list) {
        trunkItems.push({ x: it.x, z: it.z, y: it.y + 1.15 * it.sc, sx: it.sc, sy: 2.4 * it.sc, sz: it.sc, rot: it.rot });
        if (name === 'dead') continue;
        const cy = name === 'pine' ? it.y + 3.1 * it.sc : name === 'sakura' ? it.y + 3.1 * it.sc : it.y + 2.7 * it.sc;
        canopyItems.push({ x: it.x, z: it.z, y: cy, sx: (name === 'sakura' ? 1.75 : 1.35) * it.sc, sy: (name === 'pine' ? 2.2 : 1.35) * it.sc, sz: (name === 'sakura' ? 1.75 : 1.35) * it.sc, rot: it.rot, color: it.color });
      }
      const trunkMat = toonMat(t.trunk);
      addInstances(new THREE.CylinderGeometry(.16, .28, 1, 6), trunkMat, trunkItems, this.group);
      if (canopyItems.length) {
        const geo = name === 'pine' ? new THREE.ConeGeometry(1, 1, 7) : new THREE.IcosahedronGeometry(1, 1);
        addInstances(geo, toonMat('#ffffff'), canopyItems, this.group, true);
      }
      if (name === 'pine') {
        // segunda camada de copa
        const items2 = list.map(it => ({ x: it.x, z: it.z, y: it.y + 4.2 * it.sc, sx: 1.05 * it.sc, sy: 1.5 * it.sc, sz: 1.05 * it.sc, rot: it.rot, color: it.color }));
        addInstances(new THREE.ConeGeometry(1, 1, 7), toonMat('#ffffff'), items2, this.group, true);
      }
    }
  },
  buildRocks() {
    const rnd = rng(991);
    const items = [];
    for (const r of Object.values(REGIONS)) {
      const n = Math.floor(r.rocks * 420);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, rad = Math.sqrt(rnd()) * r.r;
        const x = r.center[0] + Math.cos(a) * rad, z = r.center[1] + Math.sin(a) * rad;
        if (this.nearPlace(x, z, 24)) continue;
        const y = terrainHeight(x, z);
        const sc = .5 + rnd() * 1.5;
        items.push({ x, z, y: y + sc * .25, sx: sc, sy: sc * (.6 + rnd() * .6), sz: sc, rot: rnd() * TAU, color: r.colors[2] });
      }
    }
    addInstances(new THREE.IcosahedronGeometry(1, 0), toonMat('#ffffff'), items, this.group, true);
  },
  buildGrass() {
    const tex = makeGrassTexture();
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .35, side: THREE.DoubleSide, color: 0xdfeecf });
    const rnd = rng(5521);
    const items = [];
    for (const r of Object.values(REGIONS)) {
      if (r.id === 'cinzas' || r.id === 'cristal') continue;
      const n = Math.floor(r.r * 2.2);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, rad = Math.sqrt(rnd()) * r.r * .95;
        const x = r.center[0] + Math.cos(a) * rad, z = r.center[1] + Math.sin(a) * rad;
        if (this.nearPlace(x, z, 20)) continue;
        const sc = .55 + rnd() * .9;
        items.push({ x, z, y: terrainHeight(x, z), sx: sc, sy: sc, sz: sc, rot: rnd() * TAU });
      }
    }
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0);
    addInstances(geo, mat, items, this.group);
    // flores
    const flowers = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * TAU, rad = Math.sqrt(rnd()) * 190;
      const x = Math.cos(a) * rad + 20, z = Math.sin(a) * rad + 80;
      if (this.nearPlace(x, z, 20)) continue;
      flowers.push({ x, z, y: terrainHeight(x, z) + .15, sx: .12, sy: .18, sz: .12, rot: rnd() * TAU, color: pick(['#ffe28a', '#ff9ec8', '#b896ff', '#ffffff', '#8fd0ff'], rnd) });
    }
    addInstances(new THREE.SphereGeometry(1, 5, 4), toonMat('#ffffff'), flowers, this.group, true);
  },
  nearPlace(x, z, pad = 24) {
    for (const v of Object.values(VILLAGES)) if (dist2D(x, z, v.pos[0], v.pos[1]) < 34 + pad * .2) return true;
    for (const p of Object.values(POIS)) if (dist2D(x, z, p.pos[0], p.pos[1]) < 26 + pad * .2) return true;
    return false;
  },
  buildVillages() {
    for (const v of Object.values(VILLAGES)) {
      const baseY = terrainHeight(v.pos[0], v.pos[1]);
      const g = new THREE.Group();
      g.position.set(v.pos[0], baseY, v.pos[1]);
      this.group.add(g);
      const plaza = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshToonMaterial({ color: v.plaza, gradientMap: TOON_GRAD }));
      plaza.rotation.x = -Math.PI / 2; plaza.position.y = .07; plaza.receiveShadow = true; g.add(plaza);
      // praça central: poço / fonte
      const well = new THREE.Group(); well.position.set(0, 0, 0); g.add(well);
      well.add(cylM(1.5, 1.7, .8, '#8a8f9c', 0, .4, 0, 12));
      well.add(cylM(1.25, 1.25, .12, '#4a6b8a', 0, .78, 0, 12));
      for (const s of [-1, 1]) well.add(boxM(.16, 2.2, .16, '#6b4a3a', .9 * s, 1.6, 0));
      well.add(boxM(2.2, .18, .5, v.trim, 0, 2.7, 0));
      this.colliders.push({ x: v.pos[0], z: v.pos[1], r: 1.9 });
      // casas
      const rnd = rng(1000 + v.id.length * 77);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + .4 + (rnd() - .5) * .3;
        const rad = 17 + rnd() * 5;
        const hx = Math.cos(a) * rad, hz = Math.sin(a) * rad;
        const house = makeHouse(v, rnd, i === 0);
        house.position.set(hx, 0, hz);
        house.rotation.y = Math.atan2(-hx, -hz);
        g.add(house);
        this.colliders.push({ x: v.pos[0] + hx, z: v.pos[1] + hz, r: 3.8 });
      }
      // salão da guilda
      const hall = makeHouse(v, rnd, true, true);
      hall.position.set(-12, 0, -11); hall.rotation.y = Math.atan2(12, 11);
      g.add(hall);
      this.colliders.push({ x: v.pos[0] - 12, z: v.pos[1] - 11, r: 5 });
      // estabulo
      this.buildStable(g, v);
      // forja
      this.buildForge(g, v, -9, 7);
      // barraca do mercador
      this.buildStall(g, v, 8, 6);
      // santuário
      const shrinePos = new THREE.Vector3(v.shrine[0], terrainHeight(v.shrine[0], v.shrine[1]), v.shrine[1]);
      this.buildShrine(shrinePos, v);
      // NPCs
      this.addNPC(v, 'merchant', 'Mira, a Mercadora', [7.5, 6.5], 'merchant', 'Comerciante');
      this.addNPC(v, 'blacksmith', 'Brun, o Ferreiro', [-8, 8], 'blacksmith', 'Ferreiro');
      this.addNPC(v, 'stable', 'Tavian, o Estável', [12, -6], 'stable', 'Estabulário');
      this.addNPC(v, 'guild', 'Mestra ' + (GUILDS[v.guild].short), [-11, -6], 'guild', 'Mestra de Guilda');
      this.addNPC(v, 'healer', 'Irmã Selene', [v.shrine[0] - v.pos[0] + 2.2, v.shrine[1] - v.pos[1] - 1], 'healer', 'Sacerdotisa');
      this.addNPC(v, 'guard', 'Guarda ' + v.name.split(' ')[1], [0, 14], 'guard', 'Guarda');
      // quadro de missões
      this.addQuestBoard(v, [5, -8]);
      // tochas
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + .4;
        this.addLantern(g, Math.cos(a) * 10, Math.sin(a) * 10);
      }
    }
  },
  addLantern(g, x, z) {
    const pole = boxM(.1, 2.4, .1, '#4a3a2a', x, 1.2, z); g.add(pole);
    const glow = glowSprite('#ffcf6a', 1.5, .85); glow.position.set(x, 2.45, z); g.add(glow);
    const orb = sphM(.12, '#ffe6a8', x, 2.45, z); g.add(orb);
  },
  buildStable(g, v) {
    const sx = 13, sz = -8;
    const fenceMat = toonMat('#7a5a3a');
    for (let i = 0; i < 5; i++) {
      g.add(boxM(.12, 1, .12, '#7a5a3a', sx - 3 + i * 1.5, .5, sz - 3));
      g.add(boxM(.12, 1, .12, '#7a5a3a', sx - 3 + i * 1.5, .5, sz + 3));
    }
    g.add(boxM(6.4, .1, .1, '#7a5a3a', sx, .85, sz - 3));
    g.add(boxM(6.4, .1, .1, '#7a5a3a', sx, .85, sz + 3));
    g.add(boxM(4, 1.8, 2.4, '#8a6a4a', sx + 3, .9, sz - 4.4));
    g.add(boxM(4.3, .3, 2.7, '#5b3f2c', sx + 3, 1.95, sz - 4.4));
    const hay = boxM(1.4, .8, 1, '#d9b45c', sx - 1, .4, sz + 1); g.add(hay);
    const mount = makeMountModel('corcel'); mount.position.set(sx, 0, sz - 1); mount.rotation.y = .6; mount.scale.setScalar(.9); g.add(mount);
  },
  buildForge(g, v, x, z) {
    g.add(boxM(2.6, 2.2, 2.2, '#5a4a3a', x, 1.1, z));
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .7), glowMat('#ff8a3c', .95));
    fire.position.set(x, 1.1, z + 1.12); g.add(fire);
    g.add(boxM(.9, .45, .5, '#3a3a44', x + 2.2, .6, z + .5));
    g.add(coneM(.35, .4, '#4a4a55', x + 2.2, 1.02, z + .5, 5));
    const glow = glowSprite('#ff8a3c', 3, .55); glow.position.set(x, 1.2, z + 1.3); g.add(glow);
  },
  buildStall(g, v, x, z) {
    g.add(boxM(3, .9, 1.6, '#6b4a2a', x, .45, z));
    for (const s of [-1, 1]) g.add(boxM(.12, 2.4, .12, '#6b4a2a', x + 1.4 * s, 1.2, z - .6));
    const cloth = boxM(3.4, .12, 2.2, v.roof, x, 2.5, z); cloth.rotation.x = .08; g.add(cloth);
    for (let i = 0; i < 3; i++) g.add(sphM(.22, pick(['#ff9b5c', '#ffd27a', '#8fd0ff']), x - .8 + i * .8, 1.05, z));
  },
  buildShrine(pos, v) {
    const g = new THREE.Group(); g.position.copy(pos); this.group.add(g);
    g.add(cylM(3.2, 3.6, .6, '#cfc6b0', 0, .3, 0, 12));
    for (const s of [-1, 1]) g.add(boxM(.5, 3.4, .5, '#d8d0bb', 1.9 * s, 2, 0));
    const arch = mesh(new THREE.TorusGeometry(2.1, .22, 6, 22, Math.PI), toonMat('#d8d0bb'), 0, 3.6, 0);
    arch.rotation.z = 0; g.add(arch);
    const crystal = mesh(new THREE.OctahedronGeometry(.6, 0), new THREE.MeshBasicMaterial({ color: '#ffe6a8' }), 0, 2.3, 0);
    const glow = glowSprite('#ffcf6a', 4.5, .8); glow.position.set(0, 2.3, 0);
    g.add(crystal, glow);
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), new THREE.MeshBasicMaterial({ map: makeMagicCircleTexture('#ffcf6a'), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    rune.rotation.x = -Math.PI / 2; rune.position.y = .62; g.add(rune);
    this.shrines.push({ id: v.id, name: 'Santuário de ' + v.name.replace('Vila ', ''), pos: pos.clone(), crystal, glow, rune, village: v });
    this.interactables.push({ type: 'shrine', name: 'Santuário de ' + v.name.replace('Vila ', ''), sub: 'Restaura HP e MP', pos: pos.clone(), radius: 4, data: v });
    this.colliders.push({ x: pos.x - 1.9, z: pos.z, r: .7 }, { x: pos.x + 1.9, z: pos.z, r: .7 });
  },
  addNPC(v, role, name, off, type, sub) {
    const x = v.pos[0] + off[0], z = v.pos[1] + off[1];
    const y = terrainHeight(x, z);
    const color = role === 'guild' ? GUILDS[v.guild].color : role === 'blacksmith' ? '#7a4a2e' : role === 'healer' ? '#e7dcc1' : role === 'merchant' ? '#8a6a3a' : role === 'guard' ? '#3d4d6b' : '#4a6b8a';
    const model = makeNPCModel(role, color);
    model.position.set(x, y, z);
    model.rotation.y = Math.atan2(v.pos[0] - x, v.pos[1] - z);
    this.group.add(model);
    const npc = { type, name, sub, role, village: v, guild: v.guild, pos: new THREE.Vector3(x, y, z), model, height: model.userData.height, radius: 3.2, label: name };
    this.npcs.push(npc);
    this.interactables.push(npc);
    this.colliders.push({ x, z, r: .5 });
  },
  addQuestBoard(v, off) {
    const x = v.pos[0] + off[0], z = v.pos[1] + off[1];
    const y = terrainHeight(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.rotation.y = Math.atan2(v.pos[0] - x, v.pos[1] - z);
    g.add(boxM(.15, 2.2, .15, '#5b3f2c', -.75, 1.1, 0), boxM(.15, 2.2, .15, '#5b3f2c', .75, 1.1, 0));
    g.add(boxM(1.9, 1.2, .12, '#8a6a4a', 0, 1.7, 0));
    for (let i = 0; i < 3; i++) g.add(boxM(.42, .52, .02, '#f6ecd7', -.55 + i * .55, 1.75, .08));
    g.add(boxM(2.2, .12, .3, '#5b3f2c', 0, 2.38, 0));
    this.group.add(g);
    const obj = { type: 'questboard', name: 'Quadro de Missões', sub: 'Contratos de ' + v.name, pos: new THREE.Vector3(x, y, z), model: g, height: 2.6, radius: 3.2, village: v, guild: v.guild };
    this.interactables.push(obj);
    this.colliders.push({ x, z, r: .8 });
    return obj;
  },
  buildPOIs() {
    for (const p of Object.values(POIS)) {
      const col = poiColor(p);
      const y = terrainHeight(p.pos[0], p.pos[1]);
      const g = new THREE.Group(); g.position.set(p.pos[0], y, p.pos[1]); this.group.add(g);
      const rune = new THREE.Mesh(new THREE.PlaneGeometry(p.r * 2, p.r * 2), new THREE.MeshBasicMaterial({ map: makeMagicCircleTexture(col), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      rune.rotation.x = -Math.PI / 2; rune.position.y = .12; g.add(rune);
      const n = p.boss === 'dragao_cinza' ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        const px = Math.cos(a) * (p.r * .8), pz = Math.sin(a) * (p.r * .8);
        const h = 4 + (i % 2) * 2;
        g.add(boxM(.9, h, .9, p.boss === 'dragao_cinza' ? '#5a3a32' : p.secret ? '#3d3550' : '#8a8f9c', px, h / 2, pz));
        g.add(boxM(1.2, .3, 1.2, '#4a4a55', px, h + .15, pz));
      }
      const altar = cylM(1.8, 2.2, 1, p.boss === 'dragao_cinza' ? '#5a3a32' : p.secret ? '#4a3f66' : '#9aa9b8', 0, .5, 0, 8);
      g.add(altar);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(.6, 0), new THREE.MeshBasicMaterial({ color: col }));
      core.position.y = 2.2; g.add(core);
      const glow = glowSprite(col, 6, .6); glow.position.y = 2.2; g.add(glow);
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.4, .9, 55, 8, 1, true), glowMat(col, p.secret ? .2 : .13));
      beacon.position.y = 28; g.add(beacon);
      this.colliders.push({ x: p.pos[0], z: p.pos[1], r: 2.4 });
      p.group = g; p.core = core; p.glow = glow; p.rune = rune; p.beacon = beacon; p.baseY = y;
    }
  },
  buildAmbient() {
    // vaga-lumes na floresta
    const pts = [];
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * TAU, r = Math.random() * 160;
      const x = REGIONS.sussurro.center[0] + Math.cos(a) * r;
      const z = REGIONS.sussurro.center[1] + Math.sin(a) * r;
      pts.push(x, terrainHeight(x, z) + 1 + Math.random() * 5, z);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.fireflies = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9fffc0, size: .45, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.group.add(this.fireflies);
  },
  buildMapMarkers() {
    for (const v of Object.values(VILLAGES)) this.markers.push({ type: 'village', id: v.id, name: v.name, x: v.pos[0], z: v.pos[1], color: '#ffe08a', region: v.region });
    for (const p of Object.values(POIS)) this.markers.push({ type: 'poi', id: p.id, name: p.name, x: p.pos[0], z: p.pos[1], color: poiColor(p), region: regionAt(p.pos[0], p.pos[1]).id, poi: p });
  },
  nearestInteractable(pos) {
    let best = null, bd = 1e9;
    for (const it of this.interactables) {
      if (it.type === 'shrine' && it.disabled) continue;
      const d = dist2D(pos.x, pos.z, it.pos.x, it.pos.z);
      const r = it.radius || 3.4;
      if (d < r && d < bd) { bd = d; best = it; }
    }
    return best;
  },
  collide(pos, radius = .5) {
    for (const c of this.colliders) {
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const d = Math.hypot(dx, dz), min = c.r + radius;
      if (d < min && d > .0001) {
        const push = (min - d);
        pos.x += dx / d * push;
        pos.z += dz / d * push;
      }
    }
    const r = Math.hypot(pos.x, pos.z);
    if (r > 458) { pos.x *= 458 / r; pos.z *= 458 / r; }
  },
  setWaypoint(x, z) {
    if (this.waypointMesh) { this.group.remove(this.waypointMesh); this.waypointMesh = null; }
    if (x == null || !Number.isFinite(x) || !Number.isFinite(z)) { this.waypoint = null; return; }
    this.waypoint = { x, z };
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.2, 26, 8, 1, true), glowMat('#8fe9ff', .22));
    beam.position.y = 13; g.add(beam);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 24), glowMat('#8fe9ff', .6));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .15; g.add(ring);
    g.position.set(x, terrainHeight(x, z), z);
    this.group.add(g); this.waypointMesh = g;
  },
  update(dt) {
    const t = gameState.time;
    for (const npc of this.npcs) {
      animateModel(npc.model, t, 0, 0);
      const pl = gameState.player;
      if (pl && !pl.dead) {
        const d = dist2D(pl.pos.x, pl.pos.z, npc.pos.x, npc.pos.z);
        if (d < 7) {
          const want = Math.atan2(pl.pos.x - npc.pos.x, pl.pos.z - npc.pos.z);
          npc.model.rotation.y = angleLerp(npc.model.rotation.y, want, 1 - Math.exp(-dt * 3));
        }
      }
    }
    for (const s of this.shrines) {
      s.crystal.rotation.y += dt * .8;
      s.crystal.position.y = 2.3 + Math.sin(t * 1.6 + s.pos.x) * .12;
      s.glow.position.y = s.crystal.position.y;
      s.rune.rotation.z += dt * .18;
    }
    for (const p of Object.values(POIS)) {
      if (p.core) p.core.rotation.y += dt * .6;
      if (p.rune) p.rune.rotation.z += dt * .06;
    }
    if (this.fireflies) this.fireflies.material.opacity = .5 + Math.sin(t * 1.2) * .2;
    if (this.waypointMesh) this.waypointMesh.children[1].rotation.z += dt * .8;
    const pl = gameState.player;
    if (pl && !(typeof LIVING !== 'undefined' && LIVING.ready)) {
      const r = regionAt(pl.pos.x, pl.pos.z);
      const fog = new THREE.Color(r.fog);
      ENGINE.scene.fog.color.lerp(fog, 1 - Math.exp(-dt * .8));
      ENGINE.scene.background.lerp(fog, 1 - Math.exp(-dt * .35));
      ENGINE.sky.material.uniforms.bottom.value.lerp(fog, 1 - Math.exp(-dt * .35));
    }
  }
};

function makeHouse(v, rnd, special = false, guildHall = false) {
  const g = new THREE.Group();
  const w = guildHall ? 8 : 5.6 + rnd() * 1.6;
  const d = guildHall ? 6.5 : 4.8 + rnd() * 1.4;
  const h = guildHall ? 4 : 2.9 + rnd() * .5;
  const wall = toonMat(v.wall);
  const body = mesh(new THREE.BoxGeometry(w, h, d), wall, 0, h / 2, 0); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = mesh(new THREE.ConeGeometry(w * .82, guildHall ? 2.8 : 2.1, 4), toonMat(v.roof), 0, h + (guildHall ? 1.4 : 1.05), 0);
  roof.rotation.y = Math.PI / 4; roof.scale.z = d / w * 1.25; roof.castShadow = true; g.add(roof);
  // detalhes de madeira
  for (const s of [-1, 1]) g.add(boxM(.16, h, .16, v.trim, (w / 2 - .12) * s, h / 2, d / 2 + .02));
  g.add(boxM(w + .3, .18, d + .3, v.trim, 0, h + .02, 0));
  // porta
  const door = boxM(1.05, 1.9, .12, '#5b3f2c', 0, .95, d / 2 + .05); g.add(door);
  g.add(sphM(.06, '#f6c66b', .32, 1, d / 2 + .13));
  // janelas iluminadas
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd88a });
  for (const s of [-1, 1]) {
    const win = mesh(new THREE.PlaneGeometry(.75, .75), winMat, s * w * .28, h * .62, d / 2 + .06); g.add(win);
    const frame = boxM(.9, .9, .06, v.trim, s * w * .28, h * .62, d / 2 + .03); g.add(frame);
  }
  // chaminé
  if (rnd() > .35) g.add(boxM(.55, 1.6, .55, '#8a8f9c', w * .25, h + 1.2, -d * .15));
  if (guildHall) {
    const color = GUILDS[v.guild].color;
    const banner = boxM(2.4, 3.4, .1, color, 0, h * .62, d / 2 + .12); g.add(banner);
    const emblem = mesh(new THREE.OctahedronGeometry(.42, 0), new THREE.MeshBasicMaterial({ color: '#fff3d0' }), 0, h * .7, d / 2 + .2); g.add(emblem);
    const glow = glowSprite(color, 4, .5); glow.position.set(0, h * .6, d / 2 + .3); g.add(glow);
    // telhado mais alto / torre
    const tower = boxM(2.2, 2.4, 2.2, wall, w * .32, h + 1.2, -d * .2); g.add(tower);
    const troof = mesh(new THREE.ConeGeometry(1.8, 1.8, 4), toonMat(v.roof), w * .32, h + 3.1, -d * .2); troof.rotation.y = Math.PI / 4; g.add(troof);
  }
  return g;
}

function addInstances(geo, mat, items, parent, colorPerInstance = false) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(0, it.rot || 0, 0);
    dummy.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    if (colorPerInstance && it.color) im.setColorAt(i, c.set(it.color));
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = false; im.receiveShadow = true;
  parent.add(im);
  return im;
}

function makeGrassTexture() {
  const c = makeCanvas(64, 64), g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 12; i++) {
    const x = 8 + Math.random() * 48, h = 22 + Math.random() * 32;
    g.strokeStyle = ['#6fae52', '#8acb6d', '#5b9447', '#a9d98a'][i % 4];
    g.lineWidth = 2 + Math.random() * 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, 62); g.quadraticCurveTo(x + (Math.random() - .5) * 12, 62 - h * .6, x + (Math.random() - .5) * 18, 62 - h); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}


// ===== MÓDULO: PLAYER =====
// ===== ECLIPSE: JOGADOR, COMBATE, HABILIDADES E PROGRESSÃO =====
class Player {
  constructor(classId, name) {
    this.classId = classId;
    this.cls = CLASSES[classId];
    this.name = name || 'Andarilho';
    this.level = 1;
    this.xp = 0;
    this.gold = 45;
    this.awakening = 0;
    this.ultReadyNotified = false;
    this.equip = { weapon: this.cls.startWeapon, armor: null, ring: null };
    this.inventory = [
      { id: 'pocao_vida', qty: 3 },
      { id: 'pocao_mana', qty: 2 },
    ];
    this.cooldowns = [0, 0, 0, 0];
    this.talentPoints = 1; this.skillPoints = 1;
    this.talentRanks = {};
    for (const id of Object.keys(TALENTS)) this.talentRanks[id] = 0;
    this.skillRanks = [0, 0, 0, 0];
    this.attackCd = 0; this.attackAnimT = 0; this.attackDur = .3;
    this.combo = 0; this.comboTimer = 0;
    this.dodgeCd = 0; this.dodgeT = 0; this.dodgeDir = new THREE.Vector3();
    this.invuln = 0; this.counterTimer = 0; this.castAnim = 0; this.channel = null;
    this.hitFlash = 0; this.combatTimer = 9; this.slowT = 0; this.poison = null;
    this.critBuff = 0;
    this.moving = false; this.running = false; this.speedNow = 0;
    this.mounted = false; this.activeMount = null; this.mountModel = null;
    this.mountAltitude = 0; this.flying = false; this.flyPitch = 0; this.breathCd = 0;
    this.dead = false;
    this.quests = []; this.guild = null;
    this.rep = { astral: 0, ferro: 0, veu: 0 };
    this.mounts = []; this.discovered = {}; this.bossesDefeated = {};
    this.stats = { kills: 0, deaths: 0, attacks: 0, skills: 0, quests: 0 };
    this.lastShrine = null;
    this.pos = new THREE.Vector3(34, terrainHeight(34, 122), 122);
    this.yaw = 0;
    this.model = makePlayerModel(classId);
    this.model.position.copy(this.pos);
    this.model.rotation.y = this.yaw;
    ENGINE.scene.add(this.model);
    this._setupAnimeFX();
    this.recalc();
    this.hp = this.maxHp; this.mp = this.maxMp;
  }

  // Círculo mágico giratório (magia/aura) e orbes arcanos — visual anime/isekai
  _setupAnimeFX() {
    const colors = { arcanista: '#7fe8ff', cleriga: '#ffe28a', arqueira: '#9ff07e', espadachim: '#ffd27a' };
    const color = colors[this.classId] || '#ffd27a';
    const baseOp = this.classId === 'arcanista' ? .44 : this.classId === 'cleriga' ? .34 : 0;
    const mat = new THREE.MeshBasicMaterial({
      map: makeMagicCircleTexture(color), transparent: true, opacity: baseOp,
      depthWrite: false, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = .07; mesh.renderOrder = 2;
    this.model.add(mesh);
    this.magicAura = { mesh, mat, baseOp, color };
    this.arcaneOrbs = [];
    if (this.classId === 'arcanista') {
      for (let i = 0; i < 3; i++) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), glowMat('#9ff4ff', .95));
        orb.userData.ph = i * TAU / 3;
        this.model.add(orb);
        this.arcaneOrbs.push(orb);
      }
    }
  }

  get skills() { return this.cls.skills; }
  skillRank(i) { return (this.skillRanks && this.skillRanks[i]) || 0; }
  skillPower(i) { return 1 + this.skillRank(i) * .12; }
  skillCost(i) { const s = this.skills[i]; if (!s || s.ult) return 0; return Math.max(1, Math.round(s.mp * Math.max(.65, 1 - this.skillRank(i) * .04))); }
  skillCooldown(i) { const s = this.skills[i]; if (!s) return 0; return s.cd * Math.max(.7, 1 - this.skillRank(i) * .04); }
  upgradeSkill(i) {
    const s = this.skills[i]; if (!s) return false;
    const rank = this.skillRank(i);
    if (rank >= SKILL_MAX_RANK) { UI.toast('Esta habilidade já está no posto máximo.', 'bad'); return false; }
    if (this.skillPoints < 1) { UI.toast('Sem pontos de habilidade. Suba de nível para ganhar mais.', 'bad'); SFX.play('blocked'); return false; }
    this.skillPoints--;
    this.skillRanks[i] = rank + 1;
    UI.toast(`<b>${esc(s.name)}</b> evoluiu para o posto ${rank + 1}/${SKILL_MAX_RANK}!`, 'good');
    SFX.play('level');
    UI.refreshHUD();
    return true;
  }
  upgradeTalent(id) {
    const t = TALENTS[id]; if (!t) return false;
    const rank = this.talentRanks[id] || 0;
    if (rank >= t.max) { UI.toast('Este talento já está maximizado.', 'bad'); return false; }
    if (this.talentPoints < 1) { UI.toast('Sem pontos de talento. Suba de nível para ganhar mais.', 'bad'); SFX.play('blocked'); return false; }
    this.talentPoints--;
    this.talentRanks[id] = rank + 1;
    this.recalc();
    UI.toast(`Talento aprimorado: <b>${esc(t.name)}</b> (${rank + 1}/${t.max}).`, 'good');
    SFX.play('ui');
    UI.refreshHUD();
    return true;
  }
  get skillPct() { return this._skillPct || 0; }
  get healPct() { return this._healPct || 0; }
  get crit() { return this._crit || .05; }
  get critDmg() { return this._critDmg || 1.7; }
  get maxHp() { return this._maxHp || 100; }
  get maxMp() { return this._maxMp || 50; }
  get atk() { return this._atk || 10; }
  get def() { return this._def || 5; }
  get speed() { return this._speed || 6; }

  recalc() {
    const c = this.cls;
    let hp = 0, mp = 0, atk = 0, def = 0, crit = .05, speedPct = 0, atkPct = 0, skillPct = 0, healPct = 0;
    for (const slot of ['weapon', 'armor', 'ring']) {
      const id = this.equip[slot]; if (!id) continue;
      const st = ITEMS[id]?.stats; if (!st) continue;
      hp += st.hp || 0; mp += st.mp || 0; atk += st.atk || 0; def += st.def || 0;
      crit += st.crit || 0; atkPct += st.atkPct || 0; skillPct += st.skillPct || 0;
      healPct += st.healPct || 0; speedPct += st.speed || 0;
    }
    // Talentos passivos (painel de Personagem)
    const tr = this.talentRanks || {};
    atkPct += (tr.lamina || 0) * (TALENTS.lamina?.per || 0);
    crit += (tr.instinto || 0) * (TALENTS.instinto?.per || 0);
    def += (tr.couraca || 0) * (TALENTS.couraca?.per || 0);
    skillPct += (tr.canalizacao || 0) * (TALENTS.canalizacao?.per || 0);
    const hpPct = (tr.vitalidade || 0) * (TALENTS.vitalidade?.per || 0);
    const mpPct = (tr.fluxo || 0) * (TALENTS.fluxo?.per || 0);
    if (this.guild === 'ferro') { atkPct += .1; def = def * 1.1; }
    if (this.guild === 'veu') { crit += .08; speedPct += .1; }
    if (this.guild === 'astral') { skillPct += .08; }
    if (this.critBuff > 0) crit += .25;
    const lv = this.level - 1;
    this._maxHp = Math.round((c.hp + lv * 15 + hp) * (1 + hpPct));
    this._maxMp = Math.round((c.mp + lv * 8 + mp) * (1 + mpPct));
    this._atk = Math.round((c.atk + lv * 2.5 + atk) * (1 + atkPct));
    this._def = Math.round((c.def + lv * 1.6 + def));
    this._crit = crit;
    this._critDmg = 1.7;
    this._skillPct = skillPct;
    this._healPct = healPct;
    this._speed = c.speed * (1 + speedPct);
    this.hp = Math.min(this.hp ?? this._maxHp, this._maxHp);
    this.mp = Math.min(this.mp ?? this._maxMp, this._maxMp);
  }

  forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  aimTarget(range, coneDeg = 110) {
    const f = this.forward(), cosA = Math.cos(coneDeg * DEG);
    let best = null, bs = -1e9;
    for (const e of Enemies.list) {
      if (!e.alive) continue;
      const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > range || d < .01) continue;
      const dot = (dx * f.x + dz * f.z) / d;
      if (dot < cosA) continue;
      const score = dot * 6 - d / Math.max(1, range);
      if (score > bs) { bs = score; best = e; }
    }
    if (best) this.yaw = Math.atan2(best.pos.x - this.pos.x, best.pos.z - this.pos.z);
    return best;
  }
  calcDamage(mult, skill = false) {
    let d = this.atk * mult;
    if (skill) d *= 1 + this.skillPct;
    const crit = Math.random() < this.crit;
    if (crit) d *= this.critDmg;
    d *= .92 + Math.random() * .16;
    return { dmg: Math.max(1, Math.round(d)), crit };
  }
  gainAwakening(n) {
    if (this.dead) return;
    this.awakening = clamp(this.awakening + n, 0, 100);
    if (this.awakening >= 100 && !this.ultReadyNotified) {
      this.ultReadyNotified = true;
      UI.toast('Despertar carregado! Pressione <b>4</b>.', 'quest');
      SFX.play('quest');
    }
  }

  update(dt) {
    if (this.dead) {
      this.model.rotation.z = lerp(this.model.rotation.z, 1.45, 1 - Math.exp(-dt * 4));
      return;
    }
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.breathCd = Math.max(0, this.breathCd - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.counterTimer = Math.max(0, this.counterTimer - dt);
    this.castAnim = Math.max(0, this.castAnim - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.critBuff > 0) { this.critBuff = Math.max(0, this.critBuff - dt); if (this.critBuff === 0) this.recalc(); }
    this.slowT = Math.max(0, this.slowT - dt);
    this.combatTimer += dt;
    if (this.comboTimer <= 0) this.combo = 0;
    for (let i = 0; i < this.cooldowns.length; i++) this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt);
    if (this.attackAnimT > 0) this.attackAnimT = Math.max(0, this.attackAnimT - dt);

    // veneno
    if (this.poison) {
      this.poison.t -= dt;
      this.poison.tick -= dt;
      if (this.poison.tick <= 0) {
        this.poison.tick += 1;
        this.hp -= this.poison.dps;
        damageText(this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), Math.round(this.poison.dps), 'hurt');
        if (this.hp <= 0) { this.die(); return; }
      }
      if (this.poison.t <= 0) this.poison = null;
    }
    // regeneração
    this.mp = Math.min(this.maxMp, this.mp + this.maxMp * .022 * dt);
    if (this.combatTimer > 5) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .014 * dt);
    // canalização de ultimate
    if (this.channel) {
      const ch = this.channel;
      ch.t -= dt; ch.tick -= dt;
      while (ch.tick <= 0 && ch.t > -1) { ch.tick += ch.interval; this.channelTick(ch); }
      if (ch.t <= 0) this.channel = null;
    }
    // movimento
    const ax = Input.axis();
    let dir = new THREE.Vector3();
    const camYaw = ENGINE.yaw;
    const fw = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const rt = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
    dir.addScaledVector(fw, ax.y).addScaledVector(rt, ax.x);
    const hasInput = dir.lengthSq() > .001;
    if (hasInput) dir.normalize();
    this.running = ax.run && hasInput && !this.mounted;
    const mountDef = this.mounted ? MOUNTS[this.activeMount] : null;
    const flyingMount = !!(mountDef && mountDef.flying);
    let speed = this.speed * (this.mounted ? (mountDef?.speed || 1.5) : 1) * (this.running ? 1.38 : 1);
    if (this.channel) speed *= .65;
    if (this.slowT > 0) speed *= .55;
    if (this.dodgeT > 0) {
      this.dodgeT -= dt;
      const dd = this.dodgeDir;
      this.pos.addScaledVector(dd, 18 * dt);
      this.yaw = Math.atan2(dd.x, dd.z);
      speed = 0;
    } else if (hasInput) {
      this.pos.addScaledVector(dir, speed * dt);
      const wantYaw = Math.atan2(dir.x, dir.z);
      this.yaw = angleLerp(this.yaw, wantYaw, 1 - Math.exp(-dt * 14));
    }
    this.speedNow = hasInput || this.dodgeT > 0 ? speed : 0;
    this.moving = hasInput || this.dodgeT > 0;
    if (flyingMount) {
      const up = !!(Input.keys.Space || Input.flyUp);
      const down = !!(Input.keys.KeyC || Input.keys.ShiftLeft || Input.keys.ShiftRight || Input.keys.ControlLeft || Input.flyDown);
      if (up && !down) this.mountAltitude = Math.min(mountDef.maxAltitude || 16, this.mountAltitude + 9 * dt);
      else if (down && !up) this.mountAltitude = Math.max(0, this.mountAltitude - 11 * dt);
      if (this.mountAltitude <= .02) { this.mountAltitude = 0; this.flying = false; } else this.flying = true;
      if (this.mountAltitude < 1.4) WORLD.collide(this.pos, .55);
      else { const rr = Math.hypot(this.pos.x, this.pos.z); if (rr > 458) { this.pos.x *= 458 / rr; this.pos.z *= 458 / rr; } }
      this.pos.y = terrainHeight(this.pos.x, this.pos.z) + this.mountAltitude;
      const targetPitch = up && !down ? -.16 : down && !up ? .14 : 0;
      this.flyPitch = lerp(this.flyPitch, targetPitch, 1 - Math.exp(-dt * 6));
    } else {
      this.mountAltitude = 0; this.flying = false;
      this.flyPitch = lerp(this.flyPitch, 0, 1 - Math.exp(-dt * 8));
      WORLD.collide(this.pos, .55);
      this.pos.y = terrainHeight(this.pos.x, this.pos.z);
    }
    // poeira
    if (this.moving && !this.mounted && Math.random() < dt * 8) {
      FX.burst(new THREE.Vector3(this.pos.x, this.pos.y + .12, this.pos.z), this.running ? '#e8dcc1' : '#d9c9a8', 2, 1.4, .1, .45, -2);
    }
    // modelo
    this.model.visible = !this.mounted;
    if (!this.mounted) {
      this.model.position.copy(this.pos);
      this.model.rotation.y = this.yaw;
      this.model.rotation.z = lerp(this.model.rotation.z, 0, 1 - Math.exp(-dt * 8));
      const atkProg = this.attackAnimT > 0 ? 1 - this.attackAnimT / this.attackDur : 0;
      animateModel(this.model, gameState.time, this.moving ? (this.mounted ? 0 : this.speedNow) : 0, atkProg, { cast: this.castAnim > 0 });
    }
    // montaria
    if (this.mounted) {
      if (!this.mountModel) {
        this.mountModel = makeMountModel(this.activeMount || 'corcel');
        ENGINE.scene.add(this.mountModel);
      }
      const bob = this.flying ? Math.sin(gameState.time * 3.2) * .14 : 0;
      this.mountModel.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
      this.mountModel.rotation.y = this.yaw;
      this.mountModel.rotation.x = this.flyPitch;
      animateModel(this.mountModel, gameState.time, this.moving ? 6 : 0, 0);
    } else if (this.mountModel) {
      disposeModel(this.mountModel); this.mountModel = null;
    }
    // círculo mágico e orbes arcanos
    if (this.magicAura) {
      const m = this.magicAura;
      const active = this.castAnim > 0 || !!this.channel || this.attackAnimT > 0;
      const targetOp = active ? .92 : m.baseOp;
      m.mat.opacity = lerp(m.mat.opacity, targetOp, 1 - Math.exp(-dt * 10));
      m.mesh.rotation.z += (active ? 2.6 : .55) * dt;
      const sc = active ? 1.14 : 1;
      m.mesh.scale.setScalar(lerp(m.mesh.scale.x, sc, 1 - Math.exp(-dt * 9)));
      m.mesh.visible = !this.mounted && m.mat.opacity > .012;
    }
    for (let i = 0; i < this.arcaneOrbs.length; i++) {
      const orb = this.arcaneOrbs[i], ot = gameState.time * 1.8 + orb.userData.ph;
      const rad = this.castAnim > 0 ? 1.14 : .9;
      orb.position.set(Math.cos(ot) * rad, 1.05 + Math.sin(ot * 1.6 + i) * .32, Math.sin(ot) * rad);
      orb.visible = !this.mounted;
    }
    // interação com santuário próximo (marca)
    this.nearShrine = WORLD.shrines.find(s => dist2D(this.pos.x, this.pos.z, s.pos.x, s.pos.z) < 5) || null;
  }

  channelTick(ch) {
    const p = this.pos;
    const pw = ch.power || 1;
    if (ch.kind === 'blade_storm') {
      const d = this.calcDamage(.75 * pw, true);
      damageAround(p, 4.6, d.dmg, { skill: true, crit: d.crit, from: p, knock: 1.2 });
      FX.slash(p, this.yaw + Math.random() * 2, '#ffcf6a', 2.4, .3);
      if (Math.random() < .5) FX.burst(new THREE.Vector3(p.x, p.y + 1, p.z), '#ffcf6a', 5, 5, .13, .4);
    } else if (ch.kind === 'meteor') {
      let target = null, bd = 18;
      for (const e of Enemies.list) { if (!e.alive) continue; const d = dist2D(p.x, p.z, e.pos.x, e.pos.z); if (d < bd) { bd = d; target = e; } }
      let tp;
      if (target) tp = new THREE.Vector3(target.pos.x, target.pos.y, target.pos.z);
      else { const a = Math.random() * TAU, r = 3 + Math.random() * 8; tp = new THREE.Vector3(p.x + Math.cos(a) * r, terrainHeight(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r), p.z + Math.sin(a) * r); }
      const d = this.calcDamage(1.8 * pw, true);
      FX.meteor(tp, '#ff8d4f', 3.4, .5, () => damageAround(tp, 3.4, d.dmg, { skill: true, crit: d.crit, element: 'fire', from: p }));
      SFX.play('fire');
    } else if (ch.kind === 'arrow_rain') {
      const d = this.calcDamage(.8 * pw, true);
      damageAround(p, 11, d.dmg, { skill: true, crit: d.crit, from: p });
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * TAU, r = 2 + Math.random() * 9;
        const tp = new THREE.Vector3(p.x + Math.cos(a) * r, terrainHeight(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r), p.z + Math.sin(a) * r);
        FX.pillar(tp, '#c8ff6e', 5, .35, .12);
      }
      FX.ring(p, '#c8ff6e', 10, .45);
    } else if (ch.kind === 'judgment') {
      const list = Enemies.list.filter(e => e.alive && dist2D(p.x, p.z, e.pos.x, e.pos.z) < 13).sort((a, b) => dist2D(p.x, p.z, a.pos.x, a.pos.z) - dist2D(p.x, p.z, b.pos.x, b.pos.z)).slice(0, 5);
      if (!list.length) return;
      for (const e of list) {
        const d = this.calcDamage(1.3 * pw, true);
        FX.pillar(e.pos, '#ffe98c', 10, .6, .6);
        damageEnemy(e, d.dmg, { skill: true, crit: d.crit, element: 'holy', from: p });
        this.heal(this.maxHp * .03, true);
      }
      SFX.play('holy');
    }
  }

  attack() {
    if (this.dead || this.attackCd > 0 || this.attackAnimT > 0 || gameState.paused) return;
    if (this.mounted) { this.toggleMount(); return; }
    const c = this.cls;
    this.attackCd = c.atkCd;
    this.attackAnimT = this.attackDur = c.ranged ? .26 : .32;
    this.combo = this.comboTimer > 0 ? (this.combo + 1) % 3 : 0;
    this.comboTimer = 1.05;
    this.stats.attacks++;
    this.combatTimer = 0;
    this.gainAwakening(2.2);
    if (SYS) SYS.flag('attack');
    const mult = [1, 1.14, 1.4][this.combo];
    const element = this.classId === 'cleriga' ? 'holy' : 'physical';
    if (c.ranged) {
      const target = this.aimTarget(c.range, 100);
      const dir = target ? new THREE.Vector3(target.pos.x - this.pos.x, .5, target.pos.z - this.pos.z).normalize() : this.forward();
      const d = this.calcDamage(mult, false);
      const color = this.classId === 'arcanista' ? '#8f9bff' : '#c8ff6e';
      Projectiles.spawn({
        from: this.pos.clone().add(new THREE.Vector3(0, 1.35, 0)).addScaledVector(dir, .7),
        dir, speed: this.classId === 'arqueira' ? 34 : 22, color, dmg: d.dmg, crit: d.crit,
        owner: 'player', element, radius: .45, life: 1.5, homing: this.classId === 'arcanista' ? .6 : .15,
        kind: this.classId === 'arqueira' ? 'arrow' : 'orb', size: .22, explode: 0, target: this.classId === 'arcanista' ? target : null
      });
      SFX.play(this.classId === 'arqueira' ? 'swing' : 'fire');
    } else {
      const target = this.aimTarget(c.range + 3, 110);
      const f = this.forward();
      const hitPos = new THREE.Vector3(this.pos.x + f.x * 1.4, this.pos.y, this.pos.z + f.z * 1.4);
      FX.slash(hitPos, this.yaw, element === 'holy' ? '#ffe98c' : '#fff3d0', 1.5 + this.combo * .18, .25);
      SFX.play('swing');
      let hit = false;
      for (const e of Enemies.list) {
        if (!e.alive) continue;
        const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d > c.range + e.radius) continue;
        if (d > .01 && (dx * f.x + dz * f.z) / d < .25) continue;
        const dm = this.calcDamage(mult, false);
        damageEnemy(e, dm.dmg, { crit: dm.crit, element, from: this.pos, knock: 1.4 + this.combo * .5 });
        hit = true;
      }
      if (hit) { SFX.play('hit'); this.gainAwakening(1.5); }
    }
    if (this.classId === 'cleriga') this.gainAwakening(1);
  }

  dodge() {
    if (this.dead || this.dodgeCd > 0 || gameState.paused) return;
    if (this.mounted) {
      if (this.isFlyingMount()) return; // no dragão, Espaço é usado para subir/descer
      this.toggleMount();
    }
    const ax = Input.axis();
    const camYaw = ENGINE.yaw;
    let dir = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)).multiplyScalar(ax.y).add(new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw)).multiplyScalar(ax.x));
    if (dir.lengthSq() < .01) dir = this.forward();
    dir.normalize();
    this.dodgeDir.copy(dir);
    this.dodgeT = .3;
    this.dodgeCd = 1.6;
    this.invuln = .48;
    this.attackCd = Math.max(this.attackCd, .2);
    FX.burst(new THREE.Vector3(this.pos.x, this.pos.y + .2, this.pos.z), '#d9e8ff', 9, 4, .12, .45, -3);
    SFX.play('wind');
  }

  useSkill(i) {
    if (this.dead || gameState.paused) return;
    const s = this.skills[i]; if (!s) return;
    const rank = this.skillRank(i);
    const mult = (s.mult || 0) * this.skillPower(i);
    const cost = this.skillCost(i);
    const cdMax = this.skillCooldown(i);
    if (this.channel) { UI.denySkill(i); return; }
    if (s.ult) {
      if (this.awakening < 100) { UI.denySkill(i); UI.toast('O Despertar ainda não está carregado.', 'bad'); return; }
    } else {
      if (this.cooldowns[i] > 0) { UI.denySkill(i); return; }
      if (this.mp < cost) { UI.denySkill(i); UI.toast('Mana insuficiente.', 'bad'); SFX.play('blocked'); return; }
    }
    if (this.mounted) this.toggleMount();
    this.stats.skills++;
    this.combatTimer = 0;
    this.castAnim = .5;
    if (SYS) SYS.flag('skill');
    const color = s.icon?.color || '#ffcf6a';
    if (s.ult) {
      this.awakening = 0; this.ultReadyNotified = false;
      UI.toast('DESPERTAR — ' + s.name, 'quest');
      SFX.play('boss');
      ENGINE.shake(.3);
      FX.runeCircle(this.pos, color, 4, 1.2);
      FX.pillar(this.pos, color, 12, 1, 1.2);
      const kindMap = { blade_storm: 'blade_storm', meteor: 'meteor', arrow_rain: 'arrow_rain', judgment: 'judgment' };
      const dur = ({ blade_storm: 5, meteor: 4.5, arrow_rain: 5, judgment: 4 }[s.kind] || 4) * Math.min(1.25, 1 + rank * .05);
      const interval = { blade_storm: .26, meteor: .5, arrow_rain: .3, judgment: .42 }[s.kind] || .4;
      this.channel = { kind: kindMap[s.kind], t: dur, tick: 0, interval, power: this.skillPower(i) };
      FX.aura(this, color, 2.2, dur);
      return;
    }
    this.cooldowns[i] = cdMax;
    this.mp -= cost;
    const target = this.aimTarget(20, 120);
    const f = this.forward();
    switch (s.kind) {
      case 'dash_slash': {
        const start = this.pos.clone();
        this.pos.addScaledVector(f, 5.2);
        WORLD.collide(this.pos, .55);
        this.pos.y = terrainHeight(this.pos.x, this.pos.z);
        const d = this.calcDamage(mult, true);
        for (const e of Enemies.list) {
          if (!e.alive) continue;
          const t = new THREE.Vector3(e.pos.x - start.x, 0, e.pos.z - start.z);
          const along = clamp(t.dot(f), 0, 5.2);
          const proj = new THREE.Vector3(start.x + f.x * along, 0, start.z + f.z * along);
          if (dist2D(e.pos.x, e.pos.z, proj.x, proj.z) < 2.4 + e.radius) {
            damageEnemy(e, d.dmg, { skill: true, crit: d.crit, from: start, knock: 2 });
          }
        }
        FX.slash(start, this.yaw, color, 2.2, .35);
        FX.slash(this.pos, this.yaw, color, 2.2, .35);
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, .8, 0)), color, 12, 6, .14, .5);
        SFX.play('wind');
        break;
      }
      case 'wave': {
        const d = this.calcDamage(mult, true);
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).addScaledVector(f, .8), dir: f.clone(), speed: 22, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'physical', radius: 1.3, pierce: 12, life: 1.1, kind: 'wave', size: .8, knock: 3, skill: true });
        SFX.play('wind');
        break;
      }
      case 'counter': {
        const counterDur = 4 + rank * .4;
        this.counterPower = this.skillPower(i);
        this.counterTimer = counterDur;
        FX.aura(this, color, 1.7, counterDur);
        SFX.play('holy');
        UI.toast(`Postura de Guardia ativa por ${counterDur.toFixed(1)}s.`, 'good');
        break;
      }
      case 'fireball': {
        const d = this.calcDamage(mult, true);
        const dir = target ? new THREE.Vector3(target.pos.x - this.pos.x, .4, target.pos.z - this.pos.z).normalize() : f.clone();
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(dir, .7), dir, speed: 20, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'fire', radius: .5, life: 1.6, explode: 2.7, size: .34, homing: .5, target, skill: true });
        SFX.play('fire');
        break;
      }
      case 'frost': {
        const tp = target ? target.pos.clone() : this.pos.clone().addScaledVector(f, 7);
        tp.y = terrainHeight(tp.x, tp.z);
        const d = this.calcDamage(mult, true);
        damageAround(tp, 3.2, d.dmg, { skill: true, crit: d.crit, element: 'ice', from: this.pos });
        for (const e of Enemies.list) if (e.alive && dist2D(e.pos.x, e.pos.z, tp.x, tp.z) < 3.6) applySlow(e, .5, 2.5);
        FX.runeCircle(tp, color, 3.2, .6);
        FX.explosion(tp, color, 2.8, .8);
        SFX.play('ice');
        break;
      }
      case 'blink': {
        const from = this.pos.clone();
        this.pos.addScaledVector(f, 7);
        WORLD.collide(this.pos, .55);
        this.pos.y = terrainHeight(this.pos.x, this.pos.z);
        this.invuln = .5;
        FX.burst(from.clone().add(new THREE.Vector3(0, 1, 0)), color, 14, 5, .16, .55);
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), color, 14, 5, .16, .55);
        SFX.play('portal');
        break;
      }
      case 'pierce': {
        const d = this.calcDamage(mult, true);
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(f, .7), dir: f.clone(), speed: 38, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'physical', radius: .55, pierce: 5, life: 1.4, kind: 'arrow', size: .24, knock: 3, skill: true });
        SFX.play('swing');
        break;
      }
      case 'triple': {
        for (let k = -1; k <= 1; k++) {
          const dir = f.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * .17);
          const d = this.calcDamage(mult, true);
          Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(f, .7), dir, speed: 34, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'physical', radius: .4, pierce: 1, life: 1.2, kind: 'arrow', size: .2, slow: .35, skill: true });
        }
        SFX.play('swing');
        break;
      }
      case 'evade': {
        const from = this.pos.clone();
        this.pos.addScaledVector(f, 5.5);
        WORLD.collide(this.pos, .55);
        this.pos.y = terrainHeight(this.pos.x, this.pos.z);
        const buffDur = 3 + rank * .4;
        this.invuln = .4; this.critBuff = buffDur; this.recalc();
        FX.burst(from, color, 10, 4, .13, .5);
        FX.burst(this.pos, color, 10, 4, .13, .5);
        UI.toast(`Passo do Vento: +25% crítico por ${buffDur.toFixed(1)}s.`, 'good');
        SFX.play('wind');
        break;
      }
      case 'holy_bolt': {
        const d = this.calcDamage(mult, true);
        const dir = target ? new THREE.Vector3(target.pos.x - this.pos.x, .6, target.pos.z - this.pos.z).normalize() : f.clone();
        Projectiles.spawn({ from: this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(dir, .6), dir, speed: 26, color, dmg: d.dmg, crit: d.crit, owner: 'player', element: 'holy', radius: .5, life: 1.6, kind: 'bolt', size: .24, homing: 1.2, target, skill: true });
        SFX.play('holy');
        break;
      }
      case 'heal': {
        this.heal(this.maxHp * .3 * (1 + this.healPct) * this.skillPower(i), true);
        this.poison = null;
        FX.pillar(this.pos, color, 8, .9, 1);
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), color, 18, 3.5, .14, .8, -2);
        SFX.play('heal');
        break;
      }
      case 'nova': {
        const d = this.calcDamage(mult, true);
        damageAround(this.pos, 4.8, d.dmg, { skill: true, crit: d.crit, element: 'holy', from: this.pos, knock: 2 });
        FX.ring(this.pos, color, 5, .6);
        FX.explosion(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), color, 3.4, .8);
        FX.pillar(this.pos, color, 10, .7, 1.2);
        SFX.play('holy');
        break;
      }
    }
  }

  heal(amount, silent = false) {
    if (this.dead) return;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    const gained = Math.round(this.hp - before);
    if (gained > 0) {
      damageText(this.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+' + gained, 'heal');
      if (!silent) UI.toast(`+${gained} HP`, 'good');
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#8ef0a1', 6, 2.5, .12, .7, -2);
    }
  }

  takeDamage(amount, opts = {}) {
    if (this.dead || this.invuln > 0) return 0;
    if (this.counterTimer > 0 && !opts.dot) {
      this.counterTimer = 0;
      const d = this.calcDamage(2.6 * (this.counterPower || 1), true);
      damageAround(this.pos, 4.2, d.dmg, { skill: true, crit: d.crit, element: 'physical', from: this.pos, knock: 3, stun: .8 });
      FX.explosion(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#ffd06e', 3.2, 1);
      UI.toast('Contra-ataque perfeito!', 'good');
      SFX.play('crit');
      return 0;
    }
    let dmg = opts.trueDamage ? amount : amount * 100 / (100 + this.def * 5);
    dmg = Math.max(1, Math.round(dmg));
    this.hp -= dmg;
    this.combatTimer = 0;
    this.hitFlash = .25;
    this.gainAwakening(2.5);
    damageText(this.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '-' + dmg, 'hurt');
    UI.hurt();
    SFX.play('hurt');
    if (this.hp <= 0) { this.hp = 0; this.die(); }
    return dmg;
  }

  die() {
    if (this.dead) return;
    this.dead = true; this.hp = 0;
    this.stats.deaths++;
    this.channel = null;
    if (this.mounted) this.toggleMount();
    UI.showDeath();
    SFX.play('boss');
  }

  respawn() {
    const shrines = WORLD.shrines;
    let best = shrines[0], bd = Infinity;
    for (const s of shrines) { const d = dist2D(this.pos.x, this.pos.z, s.pos.x, s.pos.z); if (d < bd) { bd = d; best = s; } }
    const lost = Math.floor(this.gold * .1);
    this.gold = Math.max(0, this.gold - lost);
    this.pos.set(best.pos.x, terrainHeight(best.pos.x, best.pos.z), best.pos.z + 4);
    this.hp = Math.round(this.maxHp * .6); this.mp = Math.round(this.maxMp * .5);
    this.dead = false; this.invuln = 3; this.poison = null; this.slowT = 0; this.channel = null;
    this.model.rotation.z = 0;
    this.model.position.copy(this.pos);
    Enemies.clearAggro();
    ENGINE.updateCamera(0, true);
    UI.hideDeath();
    UI.toast(`Você renasceu no ${best.name}. -${lost} ouro.`, 'quest');
    if (lost > 0) UI.toast(`Perdeu ${lost} de ouro.`, 'bad');
  }

  addItem(id, qty = 1) {
    const it = ITEMS[id]; if (!it) return;
    if (it.stack) {
      const slot = this.inventory.find(s => s.id === id);
      if (slot) slot.qty += qty; else this.inventory.push({ id, qty });
    } else {
      for (let i = 0; i < qty; i++) this.inventory.push({ id, qty: 1 });
    }
    if (SYS && SYS.onCollect) SYS.onCollect(id, qty);
    UI.refreshHUD();
  }
  removeItem(id, qty = 1) {
    const slot = this.inventory.find(s => s.id === id);
    if (!slot || slot.qty < qty) return false;
    slot.qty -= qty;
    if (slot.qty <= 0) this.inventory.splice(this.inventory.indexOf(slot), 1);
    UI.refreshHUD();
    return true;
  }
  countItem(id) { return this.inventory.filter(s => s.id === id).reduce((a, s) => a + s.qty, 0); }
  hasItem(id, qty = 1) { return this.countItem(id) >= qty; }

  equipItem(id) {
    const it = ITEMS[id]; if (!it || !it.slot) return false;
    if (it.reqLevel && this.level < it.reqLevel) { UI.toast(`Requer nível ${it.reqLevel}.`, 'bad'); return false; }
    if (it.guild && this.guild !== it.guild) { UI.toast('Equipamento exclusivo de guilda.', 'bad'); return false; }
    if (!this.removeItem(id, 1)) return false;
    const old = this.equip[it.slot];
    this.equip[it.slot] = id;
    if (old) this.addItem(old, 1);
    this.recalc();
    UI.toast(`Equipado: ${ITEMS[id].name}`, 'good');
    SFX.play('ui');
    return true;
  }
  unequip(slot) {
    const id = this.equip[slot]; if (!id) return;
    this.equip[slot] = null;
    this.addItem(id, 1);
    this.recalc();
    UI.toast(`Desequipado: ${ITEMS[id].name}`);
  }
  useItem(id) {
    const it = ITEMS[id]; if (!it) return false;
    if (it.type === 'consumable') {
      if (it.reqLevel && this.level < it.reqLevel) { UI.toast(`Requer nível ${it.reqLevel}.`, 'bad'); return false; }
      if (it.use.hp && this.hp >= this.maxHp && !it.use.mp) { UI.toast('Sua vida já está cheia.', 'bad'); return false; }
      if (!this.removeItem(id, 1)) return false;
      if (it.use.hp) this.heal(Math.min(it.use.hp, this.maxHp));
      if (it.use.mp) { this.mp = Math.min(this.maxMp, this.mp + it.use.mp); damageText(this.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+' + it.use.mp + ' MP', 'mana'); }
      if (it.use.cleanse) { this.poison = null; this.slowT = 0; }
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), it.color, 12, 3, .12, .7, -2);
      SFX.play('heal');
      UI.toast(`Usou ${it.name}.`, 'good');
      return true;
    }
    if (it.slot) return this.equipItem(id);
    return false;
  }
  usePotion() {
    if (this.dead) return;
    let id = null;
    if (this.hp < this.maxHp * .55) {
      if (this.hasItem('pocao_maior')) id = 'pocao_maior';
      else if (this.hasItem('pocao_vida')) id = 'pocao_vida';
    }
    if (!id) {
      if (this.hasItem('pocao_vida')) id = 'pocao_vida';
      else if (this.hasItem('pocao_maior')) id = 'pocao_maior';
    }
    if (id) this.useItem(id);
    else if (this.hasItem('pocao_mana') && this.mp < this.maxMp * .5) this.useItem('pocao_mana');
    else UI.toast('Sem poções de vida.', 'bad');
  }
  addGold(n) { this.gold = Math.max(0, this.gold + n); UI.refreshHUD(); }
  spendGold(n) { if (this.gold < n) return false; this.gold -= n; UI.refreshHUD(); return true; }

  addXP(n) {
    if (n <= 0) return;
    if (this.guild === 'astral') n = Math.round(n * 1.1);
    this.xp += n;
    UI.toast(`+${n} XP`, 'quest');
    while (this.xp >= xpNeeded(this.level)) {
      this.xp -= xpNeeded(this.level);
      this.level++;
      this.talentPoints = (this.talentPoints || 0) + 1;
      this.skillPoints = (this.skillPoints || 0) + 1;
      this.recalc();
      this.hp = this.maxHp; this.mp = this.maxMp;
      this.gainAwakening(20);
      FX.pillar(this.pos, '#ffe08a', 14, 1.2, 1.4);
      FX.runeCircle(this.pos, '#ffe08a', 4, 1.5);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffe08a', 26, 6, .16, 1, -3);
      SFX.play('level');
      UI.toast(`<b>Nível ${this.level}!</b> Vida e mana restauradas. +1 talento e +1 habilidade.`, 'good');
      if (this.level === 2) UI.toast('Dica: seu Despertar (4) fica mais forte a cada nível.', 'quest');
    }
    UI.refreshHUD();
  }

  isFlyingMount() { return !!(this.mounted && this.activeMount && MOUNTS[this.activeMount]?.flying); }

  dragonBreath() {
    if (this.dead || !this.isFlyingMount() || gameState.paused) return false;
    if (this.breathCd > 0) return false;
    this.breathCd = 1.1;
    this.castAnim = .4;
    const f = this.forward();
    const target = this.aimTarget(18, 100);
    const base = target
      ? new THREE.Vector3(target.pos.x - this.pos.x, (target.pos.y + 1) - (this.pos.y + 1.8), target.pos.z - this.pos.z)
      : new THREE.Vector3(f.x, -.16, f.z);
    base.normalize();
    const origin = this.pos.clone().add(new THREE.Vector3(0, 1.75, 0)).addScaledVector(f, 1.5);
    const dmgBase = this.calcDamage(1.6, true);
    for (let i = -1; i <= 1; i++) {
      const dir = base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), i * .2);
      dir.y -= .04 + Math.abs(i) * .03; dir.normalize();
      Projectiles.spawn({
        from: origin.clone(), dir, speed: 26, color: i === 0 ? '#ffb347' : '#ff7a45',
        dmg: Math.round(dmgBase.dmg * (i === 0 ? 1 : .7)), crit: dmgBase.crit,
        owner: 'player', element: 'fire', radius: .8, life: 1.35, explode: 3.0, size: .42, skill: true, knock: 2
      });
    }
    FX.burst(origin, '#ffb347', 20, 8, .17, .55);
    FX.ring(this.pos.clone().add(new THREE.Vector3(0, -.25, 0)), '#ff8a45', 2.2, .35);
    ENGINE.shake(.14);
    SFX.play('fire');
    return true;
  }

  toggleMount() {
    if (this.dead) return;
    if (!this.mounts.length) { UI.toast('Visite o estabulário de uma vila para comprar uma montaria.', 'bad'); return; }
    if (!this.activeMount) this.activeMount = this.mounts[0];
    this.mounted = !this.mounted;
    this.mountAltitude = 0; this.flying = false; this.flyPitch = 0;
    Input.flyUp = false; Input.flyDown = false;
    this.pos.y = terrainHeight(this.pos.x, this.pos.z);
    if (this.mounted) {
      this.channel = null;
      const md = MOUNTS[this.activeMount];
      UI.toast(md?.flying
        ? `${md.name} montado. Segure <b>Espaço</b> para subir, <b>C</b>/<b>Shift</b> para descer e <b>Q</b> para cuspir fogo. <b>H</b> desmonta.`
        : `${md?.name || 'Montaria'} montado. Pressione H para desmontar.`, 'good');
      SFX.play('mount');
      FX.burst(this.pos, '#e8dcc1', 10, 3, .12, .6, -2);
    } else {
      UI.toast('Desmontou.', '');
      if (this.mountModel) { disposeModel(this.mountModel); this.mountModel = null; }
    }
    UI.refreshHUD();
  }
}

function xpNeeded(level) { return Math.floor(70 * Math.pow(level, 1.62)); }
function damageAround(center, radius, dmg, opts = {}) {
  for (const e of Enemies.list) {
    if (!e.alive) continue;
    if (dist2D(e.pos.x, e.pos.z, center.x, center.z) <= radius + e.radius) {
      damageEnemy(e, dmg, Object.assign({}, opts, { from: opts.from || center }));
    }
  }
}
function dealDamageToPlayer(amount, opts = {}) {
  if (!gameState.player) return;
  return gameState.player.takeDamage(amount, opts);
}


// ===== MÓDULO: ENEMIES =====
// ===== ECLIPSE: INIMIGOS, CHEFES E SPAWNER =====
let ENEMY_ID = 1;

class Enemy {
  constructor(key, level, pos, opts = {}) {
    const def = getMobDef(key);
    if (!def) throw new Error('Monstro desconhecido: ' + key);
    this.id = ENEMY_ID++;
    this.key = key; this.def = def; this.name = def.name;
    this.isBoss = !!def.boss;
    this.level = Math.max(1, Math.round(level || def.level || 1));
    this.minion = !!opts.minion;
    this.scale = def.scale || 1;
    this.model = makeEnemyModel(def.model, def.color);
    this.model.scale.setScalar(this.scale);
    this.radius = (this.model.userData.radius || .6) * this.scale;
    this.height = (this.model.userData.height || 1.6) * this.scale;
    this.pos = new THREE.Vector3(pos.x, terrainHeight(pos.x, pos.z), pos.z);
    this.model.position.copy(this.pos);
    this.spawnPos = this.pos.clone();
    this.yaw = Math.random() * TAU;
    this.model.rotation.y = this.yaw;
    const lv = this.level - 1;
    this.maxHp = Math.round(def.hp * (1 + lv * (this.isBoss ? .2 : .16)));
    this.hp = this.maxHp;
    this.dmg = def.dmg * (1 + lv * .145);
    this.speed = def.speed * (1 + lv * .012);
    this.range = def.range;
    this.aggroRange = def.aggro;
    this.atkCd = def.atkCd;
    this.atkTimer = .4 + Math.random();
    this.xp = Math.round(def.xp * (1 + lv * .12));
    this.gold = def.gold;
    this.loot = def.loot || [];
    this.aggroed = false; this.alive = true; this.deathT = 0; this.remove = false;
    this.slowT = 0; this.slowAmt = 0; this.stunT = 0; this.burnT = 0; this.burnDps = 0;
    this.animAttack = 0; this.hitFlash = 0;
    this.wanderT = 0; this.wanderTarget = this.pos.clone();
    this.orbit = Math.random() < .5 ? 1 : -1;
    this.leash = 95;
    this.patternCd = 3 + Math.random() * 2;
    this.chargeWind = 0; this.charging = 0; this.chargeDir = new THREE.Vector3();
    this.chargeHitCd = 0;
    this.summoned = false;
    ENGINE.scene.add(this.model);
  }

  update(dt) {
    const t = gameState.time;
    if (!this.alive) {
      this.deathT += dt;
      this.model.rotation.z = lerp(this.model.rotation.z, 1.5, 1 - Math.exp(-dt * 4));
      this.model.position.y = this.pos.y - Math.min(.9, this.deathT * .35);
      if (this.deathT > 1.9) {
        this.remove = true;
        ENGINE.scene.remove(this.model);
        disposeModel(this.model);
        UI.removePlate(this);
      }
      return;
    }
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.animAttack = Math.max(0, this.animAttack - dt);
    this.atkTimer = Math.max(0, this.atkTimer - dt);
    this.chargeHitCd = Math.max(0, this.chargeHitCd - dt);
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slowAmt = 0; }
    if (this.stunT > 0) { this.stunT -= dt; animateModel(this.model, t, 0, 0); return; }
    if (this.burnT > 0) {
      this.burnT -= dt;
      this.burnTick = (this.burnTick || 0) + dt;
      if (this.burnTick > .8) { this.burnTick = 0; damageEnemy(this, this.burnDps, { element: 'fire', crit: false, dot: true }); if (!this.alive) return; }
    }
    const pl = gameState.player;
    const d = pl && !pl.dead ? dist2D(this.pos.x, this.pos.z, pl.pos.x, pl.pos.z) : 999;
    // agressividade
    if (!this.aggroed && d < this.aggroRange && pl && !pl.dead) {
      this.aggroed = true;
      if (this.isBoss) { UI.toast(`<b>${this.name}</b> despertou!`, 'bad'); SFX.play('roar'); ENGINE.shake(.2); }
    }
    if (this.aggroed && d > this.leash && !this.isBoss) { this.aggroed = false; }
    let moveTarget = null;
    if (this.aggroed && pl && !pl.dead) {
      if (this.isBoss) this.updateBoss(dt, d, pl);
      if (this.def.floats) this.pos.y = terrainHeight(this.pos.x, this.pos.z) + 1.2 + Math.sin(t * 2 + this.id) * .25;
      if (this.def.keepDist) {
        if (d > this.def.keepDist + 2) moveTarget = pl.pos;
        else if (d < this.def.keepDist - 2.5) {
          const away = new THREE.Vector3(this.pos.x - pl.pos.x, 0, this.pos.z - pl.pos.z).normalize();
          moveTarget = this.pos.clone().addScaledVector(away, 4);
        } else if (this.atkTimer <= 0) {
          this.shootAtPlayer(this.def.projectile || 'orb', this.def.element || 'physical');
          this.atkTimer = this.atkCd;
          this.animAttack = .4;
        }
      } else {
        if (d > this.range * .9 + this.radius) moveTarget = pl.pos;
        else if (this.atkTimer <= 0) this.meleeAttack(pl);
      }
      if (this.def.fleeAt && this.hp < this.maxHp * this.def.fleeAt) {
        const away = new THREE.Vector3(this.pos.x - pl.pos.x, 0, this.pos.z - pl.pos.z).normalize();
        moveTarget = this.pos.clone().addScaledVector(away, 8);
      }
      if (moveTarget && this.def.keepDist && this.atkTimer > 0) {
        // pequena órbita para não ficar parado
        const perp = new THREE.Vector3(-(pl.pos.z - this.pos.z), 0, pl.pos.x - this.pos.x).normalize().multiplyScalar(this.orbit * 1.6);
        moveTarget = moveTarget.clone().add(perp);
      }
      if (moveTarget) {
        const dx = moveTarget.x - this.pos.x, dz = moveTarget.z - this.pos.z;
        this.yaw = angleLerp(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 7));
      } else if (d > .1) {
        this.yaw = angleLerp(this.yaw, Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z), 1 - Math.exp(-dt * 6));
      }
    } else {
      // vadiagem
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        this.wanderT = 2.5 + Math.random() * 4;
        const a = Math.random() * TAU, r = Math.random() * 9;
        this.wanderTarget.set(this.spawnPos.x + Math.cos(a) * r, 0, this.spawnPos.z + Math.sin(a) * r);
      }
      if (dist2D(this.pos.x, this.pos.z, this.wanderTarget.x, this.wanderTarget.z) > .8) moveTarget = this.wanderTarget;
      if (moveTarget) {
        const dx = moveTarget.x - this.pos.x, dz = moveTarget.z - this.pos.z;
        this.yaw = angleLerp(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 4));
      }
    }
    // carregada do chefe
    if (this.charging > 0) {
      this.charging -= dt;
      this.pos.addScaledVector(this.chargeDir, this.speed * 4.2 * dt);
      if (pl && this.chargeHitCd <= 0 && dist2D(this.pos.x, this.pos.z, pl.pos.x, pl.pos.z) < this.radius + 1.3) {
        dealDamageToPlayer(this.dmg * 1.3, { source: 'charge' });
        this.chargeHitCd = 1;
        FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#ffb36b', 12, 6, .16, .5);
      }
      FX.burst(new THREE.Vector3(this.pos.x, this.pos.y + .4, this.pos.z), this.def.color || '#ffb36b', 2, 2, .14, .4, -3);
    } else if (this.chargeWind > 0) {
      this.chargeWind -= dt;
      if (this.chargeWind <= 0) { this.charging = .5; SFX.play('roar'); }
    }
    if (moveTarget && this.charging <= 0 && this.chargeWind <= 0) {
      const dx = moveTarget.x - this.pos.x, dz = moveTarget.z - this.pos.z;
      const len = Math.hypot(dx, dz);
      if (len > .2) {
        let sp = this.speed * (this.slowT > 0 ? (1 - this.slowAmt) : 1);
        if (this.isBoss && this.def.keepDist && d < 8) sp *= .7;
        this.pos.x += dx / len * sp * dt;
        this.pos.z += dz / len * sp * dt;
      }
    }
    WORLD.collide(this.pos, this.radius * .65);
    if (!this.def.floats) this.pos.y = terrainHeight(this.pos.x, this.pos.z);
    this.model.position.copy(this.pos);
    this.model.rotation.y = this.yaw;
    const atkProg = this.animAttack > 0 ? 1 - this.animAttack / .4 : 0;
    animateModel(this.model, t, moveTarget ? (this.slowT > 0 ? this.speed * (1 - this.slowAmt) : this.speed) : 0, clamp(atkProg, 0, 1));
    if (this.isBoss && this.aggroed) UI.setBoss(this);
  }

  updateBoss(dt, d, pl) {
    this.patternCd -= dt;
    if (this.patternCd <= 0 && d < 26 && this.charging <= 0 && this.chargeWind <= 0) {
      this.patternCd = 4.2 + Math.random() * 2.6;
      this.doPattern(pl);
    }
    if (this.def.keepDist && d > this.def.keepDist + 2 && d > 14 && this.atkTimer <= 0) {
      // chefes à distância também avançam
    }
  }

  doPattern(pl) {
    const patterns = this.def.patterns || ['slam'];
    const p = pick(patterns);
    const color = this.def.element === 'fire' ? '#ff8a4f' : this.def.element === 'ice' ? '#8fe9ff' : '#c3b6ff';
    if (p === 'charge') {
      this.chargeWind = .55;
      this.chargeDir.set(pl.pos.x - this.pos.x, 0, pl.pos.z - this.pos.z).normalize();
      FX.runeCircle(this.pos, color, 3.4, .7);
      UI.toast(`${this.name} prepara uma investida!`, 'bad');
      SFX.play('roar');
    } else if (p === 'howl') {
      FX.ring(this.pos, color, 8, .9);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), color, 20, 7, .18, .8);
      if (pl) applyPlayerSlow(.5, 2.5);
      SFX.play('roar');
      const type = this.def.summonType || 'wolf';
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * TAU;
        Enemies.spawn(type, Math.max(1, this.level - 2), { x: this.pos.x + Math.cos(a) * 4, z: this.pos.z + Math.sin(a) * 4 }, { minion: true });
      }
    } else if (p === 'fan') {
      const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
      for (let i = -2; i <= 2; i++) this.shootAngle(base + i * .16, color, this.def.element || 'physical', this.dmg * .7);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, this.height * .6, 0)), color, 12, 5, .15, .5);
      SFX.play('fire');
    } else if (p === 'teleport') {
      const old = this.pos.clone();
      const a = Math.random() * TAU;
      this.pos.set(pl.pos.x + Math.cos(a) * 6, terrainHeight(pl.pos.x + Math.cos(a) * 6, pl.pos.z + Math.sin(a) * 6), pl.pos.z + Math.sin(a) * 6);
      FX.burst(old.clone().add(new THREE.Vector3(0, 1, 0)), color, 16, 5, .16, .6);
      FX.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), color, 16, 5, .16, .6);
      SFX.play('portal');
    } else if (p === 'summon') {
      const type = this.def.summonType || 'skeleton';
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * TAU;
        Enemies.spawn(type, Math.max(1, this.level - 3), { x: this.pos.x + Math.cos(a) * 5, z: this.pos.z + Math.sin(a) * 5 }, { minion: true });
        FX.pillar({ x: this.pos.x + Math.cos(a) * 5, y: terrainHeight(this.pos.x + Math.cos(a) * 5, this.pos.z + Math.sin(a) * 5), z: this.pos.z + Math.sin(a) * 5 }, color, 6, .8, .6);
      }
      SFX.play('summon');
    } else if (p === 'slam') {
      const tp = new THREE.Vector3(pl.pos.x, pl.pos.y, pl.pos.z);
      FX.runeCircle(tp, '#ff6b4a', 4.5, .8);
      UI.toast('Saia da área marcada!', 'bad');
      Timers.after(.75, () => {
        if (!this.alive) return;
        FX.explosion(tp, color, 4.2, 1.2);
        if (gameState.player && !gameState.player.dead && dist2D(gameState.player.pos.x, gameState.player.pos.z, tp.x, tp.z) < 4.4) dealDamageToPlayer(this.dmg * 1.35, { source: 'slam' });
        SFX.play('hit');
      });
      SFX.play('roar');
    } else if (p === 'breath') {
      const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
      for (let i = 0; i < 9; i++) Timers.after(i * .07, () => {
        if (!this.alive) return;
        this.shootAngle(base + (Math.random() - .5) * .5, color, this.def.element || 'fire', this.dmg * .6, 18 + Math.random() * 4);
      });
      SFX.play('fire');
      UI.toast(`${this.name} cospe chamas!`, 'bad');
    }
  }

  meleeAttack(pl) {
    this.atkTimer = this.atkCd;
    this.animAttack = .4;
    this.yaw = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
    const color = this.def.element === 'fire' ? '#ff8a4f' : this.def.undead ? '#d8d2c2' : '#ff9b8a';
    FX.slash(this.pos, this.yaw, color, 1.5 + this.scale * .3, .28);
    Timers.after(.26, () => {
      if (!this.alive || !gameState.player || gameState.player.dead) return;
      const dd = dist2D(this.pos.x, this.pos.z, gameState.player.pos.x, gameState.player.pos.z);
      if (dd < this.range + 1.4 + this.radius) {
        dealDamageToPlayer(this.dmg, { source: this.key });
        if (this.def.poison) applyPlayerPoison(4 + this.level, 6);
        if (this.def.heavy) ENGINE.shake(.18);
      }
    });
    SFX.play('swing');
  }

  shootAtPlayer(kind, element, dmgMult = 1) {
    if (!gameState.player) return;
    const pl = gameState.player;
    const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
    this.shootAngle(base, this.projectileColor(kind, element), element, this.dmg * dmgMult);
    SFX.play(element === 'ice' ? 'ice' : element === 'fire' ? 'fire' : 'shadow');
  }
  projectileColor(kind, element) {
    if (element === 'ice') return '#a9e8ff';
    if (element === 'fire') return '#ff8a4f';
    if (element === 'holy') return '#ffe98c';
    if (kind === 'wraith') return '#c3b6ff';
    return this.def.color || '#ff9b8a';
  }
  shootAngle(base, color, element, dmg, speed = 16) {
    const dir = new THREE.Vector3(Math.sin(base), .06, Math.cos(base));
    Projectiles.spawn({
      from: this.pos.clone().add(new THREE.Vector3(0, this.height * .62, 0)),
      dir, speed, color, dmg, owner: 'enemy', element, radius: .5, life: 2.8,
      kind: 'orb', size: this.isBoss ? .42 : .28
    });
  }

  takeDamage(amount, opts = {}) {
    this.hp -= amount;
    this.aggroed = true;
    this.hitFlash = .15;
    const pos = this.pos.clone().add(new THREE.Vector3(0, this.height * .82, 0));
    damageText(pos, String(amount), opts.crit ? 'crit' : '');
    SFX.play(opts.crit ? 'crit' : 'hit');
    if (opts.knock && !this.isBoss) {
      const f = opts.from ? new THREE.Vector3(this.pos.x - opts.from.x, 0, this.pos.z - opts.from.z).normalize() : new THREE.Vector3(0, 0, 1);
      this.pos.addScaledVector(f, Math.min(2.2, opts.knock * .35));
      WORLD.collide(this.pos, this.radius * .6);
    }
    if (opts.stun && !this.isBoss) this.stunT = Math.max(this.stunT, opts.stun);
    if (this.isBoss) UI.setBoss(this);
    if (this.hp <= 0) this.die();
  }

  die() {
    if (!this.alive) return;
    this.alive = false; this.hp = 0; this.aggroed = false; this.deathT = 0;
    UI.removePlate(this);
    const pl = gameState.player;
    const gold = Math.floor(this.gold[0] + Math.random() * (this.gold[1] - this.gold[0] + 1));
    if (pl) {
      pl.addXP(this.xp);
      pl.addGold(gold);
      pl.stats.kills++;
      damageText(this.pos.clone().add(new THREE.Vector3(0, this.height * .9, 0)), `+${this.xp} XP`, 'combo');
    }
    for (const [id, chance, min, max] of this.loot) {
      if (Math.random() < chance) {
        const qty = min + Math.floor(Math.random() * (max - min + 1));
        Pickups.spawn(id, this.pos, qty);
      }
    }
    FX.burst(this.pos.clone().add(new THREE.Vector3(0, this.height * .5, 0)), this.def.color || '#ffd27a', this.isBoss ? 40 : 16, this.isBoss ? 10 : 6, .16, this.isBoss ? 1.2 : .7);
    if (this.isBoss) {
      FX.ring(this.pos, '#ffd27a', 12, 1.4);
      ENGINE.shake(.5);
      SFX.play('boss');
      UI.toast(`<b>${this.name} derrotado!</b> +${gold} ouro, +${this.xp} XP.`, 'good');
      if (pl) pl.bossesDefeated[this.key] = true;
      SYS.onBoss(this.key);
      Enemies.boss = null;
    } else {
      SFX.play('hit');
    }
    SYS.onKill(this.key);
  }
}

function damageEnemy(e, amount, opts = {}) {
  if (!e || !e.alive) return 0;
  let dmg = amount;
  const pl = gameState.player;
  if (opts.element === 'holy' && e.def.undead) dmg *= 2;
  if (opts.crit === undefined) opts.crit = Math.random() < (pl ? pl.crit : .05);
  dmg = Math.max(1, Math.round(dmg));
  if (opts.element === 'holy' && e.def.undead) {
    // feedback visual do dano dobrado
    FX.burst(e.pos.clone().add(new THREE.Vector3(0, e.height * .8, 0)), '#ffe98c', 6, 4, .13, .5);
  }
  e.takeDamage(dmg, opts);
  if (pl && e.alive) pl.gainAwakening(Math.min(3.2, dmg * .022));
  return dmg;
}

function applySlow(e, pct, dur) { if (!e.alive) return; e.slowAmt = Math.max(e.slowAmt, pct); e.slowT = Math.max(e.slowT, dur); }
function applyStun(e, dur) { if (!e.isBoss) e.stunT = Math.max(e.stunT, dur); }
function applyBurn(e, dps, dur) { e.burnDps = Math.max(e.burnDps, dps); e.burnT = Math.max(e.burnT, dur); }
function applyPlayerSlow(pct, dur) { if (gameState.player) gameState.player.slowT = Math.max(gameState.player.slowT, dur); }
function applyPlayerPoison(dps, dur) { if (gameState.player) gameState.player.poison = { dps, t: dur, tick: 0 }; }

const Enemies = {
  list: [], boss: null, spawnTimer: 1.5, bossCheck: 0, poiCheck: 0,
  spawn(key, level, pos, opts = {}) {
    try {
      const e = new Enemy(key, level, pos, opts);
      this.list.push(e);
      if (e.isBoss) this.boss = e;
      return e;
    } catch (err) { console.warn(err); return null; }
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.update(dt);
      if (e.remove || (e.alive && !e.isBoss && dist2D(e.pos.x, e.pos.z, gameState.player?.pos.x || 0, gameState.player?.pos.z || 0) > 155)) {
        if (!e.remove) { ENGINE.scene.remove(e.model); disposeModel(e.model); UI.removePlate(e); }
        if (this.boss === e) this.boss = null;
        this.list.splice(i, 1);
      }
    }
    if (!gameState.player || gameState.player.dead) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 2.4;
      this.trySpawn();
    }
    this.bossCheck -= dt;
    if (this.bossCheck <= 0) {
      this.bossCheck = 1.2;
      this.checkBoss();
      this.checkPOIs();
    }
  },
  trySpawn() {
    const pl = gameState.player;
    const region = regionAt(pl.pos.x, pl.pos.z);
    const aliveNear = this.list.filter(e => e.alive && !e.isBoss && dist2D(e.pos.x, e.pos.z, pl.pos.x, pl.pos.z) < 80).length;
    if (aliveNear >= 11) return;
    let pos = null;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * TAU, r = 34 + Math.random() * 34;
      const x = pl.pos.x + Math.cos(a) * r, z = pl.pos.z + Math.sin(a) * r;
      if (Math.hypot(x, z) > 445) continue;
      if (WORLD.nearPlace(x, z, 8)) continue;
      pos = { x, z }; break;
    }
    if (!pos) return;
    const key = pick(region.monsters);
    const lv = region.level[0] + Math.floor(Math.random() * (region.level[1] - region.level[0] + 1));
    this.spawn(key, lv, pos);
  },
  checkBoss() {
    const pl = gameState.player;
    if (!pl) return;
    for (const poi of Object.values(POIS)) {
      if (pl.bossesDefeated[poi.boss]) continue;
      if (poi.secret && !poiUnlocked(poi)) continue;
      const d = dist2D(pl.pos.x, pl.pos.z, poi.pos[0], poi.pos[1]);
      if (d < 32) {
        if (!this.boss || !this.boss.alive) {
          const existing = this.list.find(e => e.isBoss && e.key === poi.boss && e.alive);
          if (!existing) {
            const b = this.spawn(poi.boss, poi.level, { x: poi.pos[0], z: poi.pos[1] + 3 });
            if (b) { UI.toast(`<b>${b.name}</b> aguarda no ${poi.name}.`, 'bad'); SFX.play('boss'); }
          }
        }
      }
    }
    if (this.boss && !this.boss.alive) this.boss = null;
    if (this.boss && this.boss.alive && dist2D(this.boss.pos.x, this.boss.pos.z, pl.pos.x, pl.pos.z) > 130) {
      const b = this.boss;
      ENGINE.scene.remove(b.model); disposeModel(b.model); UI.removePlate(b);
      this.list.splice(this.list.indexOf(b), 1);
      this.boss = null;
    }
  },
  checkPOIs() {
    const pl = gameState.player;
    if (!pl) return;
    for (const poi of Object.values(POIS)) {
      if (poi.secret && !poiUnlocked(poi)) continue;
      if (dist2D(pl.pos.x, pl.pos.z, poi.pos[0], poi.pos[1]) >= 40) continue;
      if (typeof LIVING !== 'undefined') LIVING.onVisit(poi.id);
      if (pl.discovered[poi.id]) continue;
      pl.discovered[poi.id] = true;
      UI.toast(`Descoberto: <b>${poi.name}</b> — ${poi.desc}`, 'quest');
      SFX.play('quest');
    }
  },
  populateStart() {
    const spots = [
      ['slime', 1, 30, 148], ['slime', 1, 44, 145], ['slime', 2, 20, 154],
      ['wolf', 2, 52, 162], ['wolf', 2, 16, 166], ['goblin', 3, 58, 140],
    ];
    for (const [key, lv, x, z] of spots) this.spawn(key, lv, { x, z });
  },
  findNearest(pos, range = 30) {
    let best = null, bd = range;
    for (const e of this.list) {
      if (!e.alive) continue;
      const d = dist2D(pos.x, pos.z, e.pos.x, e.pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  },
  clearAggro() {
    for (const e of this.list) if (e.alive) { e.aggroed = false; e.atkTimer = Math.max(e.atkTimer, 1); }
  },
  reset() {
    for (const e of this.list) { ENGINE.scene.remove(e.model); disposeModel(e.model); UI.removePlate(e); }
    this.list.length = 0; this.boss = null; this.spawnTimer = 1.5;
  }
};


// ===== MÓDULO: SYSTEMS =====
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


// ===== MÓDULO: LIVING =====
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


// ===== MÓDULO: UI =====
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


// ===== MÓDULO: UI2 =====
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


// ===== MÓDULO: UI3 =====
// ===== ECLIPSE: LOJAS, OFICINA, ESTABULÁRIO, CONTRATOS E DIÁLOGOS =====
Object.assign(UI, {
  openShop(mode = 'buy', village = null, travelerNpc = null) {
    const p = gameState.player;
    this.modalKind = 'shop'; this.modalPayload = { mode, village, traveler: travelerNpc }; this.shopMode = mode;
    const vname = village ? ' — ' + village.name : '';
    let list = '';
    if (mode === 'buy') {
      const ids = travelerNpc && typeof LIVING !== 'undefined' ? LIVING.travelerStock(travelerNpc.traveler) : SHOP_GOODS;
      for (const id of ids) {
        const it = ITEMS[id]; if (!it) continue;
        const name = this.itemName(it);
        const locked = (it.reqLevel && p.level < it.reqLevel) || (it.guild && p.guild !== it.guild);
        const price = travelerNpc && typeof LIVING !== 'undefined' ? LIVING.travelerPrice(travelerNpc.traveler, id) : it.price;
        const disc = travelerNpc && price < it.price;
        list += `<div class="shop-item">
          <span class="si-ico ${it.type}">${it.icon}</span>
          <div class="si-info"><b style="color:${rarityColor(it)}">${esc(name)}</b><small>${rarityName(it)} · ${esc(it.desc || '')}${it.reqLevel ? ' · Nv ' + it.reqLevel : ''}</small></div>
          <div class="si-price"><b>${price} ◈</b>${disc ? `<s>${it.price} ◈</s>` : ''}${locked ? '<s>bloqueado</s>' : ''}</div>
          <button class="si-buy" data-act="buy" data-id="${id}" ${locked || p.gold < price ? 'disabled' : ''}>Comprar</button>
        </div>`;
      }
    } else {
      if (!p.inventory.length) list = '<div class="panel muted">Seu inventário está vazio.</div>';
      for (const entry of p.inventory) {
        const it = ITEMS[entry.id]; if (!it) continue;
        const price = Math.max(1, Math.floor((it.price || 5) * .35));
        list += `<div class="shop-item">
          <span class="si-ico ${it.type}">${it.icon}</span>
          <div class="si-info"><b style="color:${rarityColor(it)}">${esc(this.itemName(it))}</b><small>${rarityName(it)} · ${entry.qty}x · ${esc(it.desc || '')}</small></div>
          <div class="si-price"><b>${price} ◈</b><s>por unidade</s></div>
          <button class="si-buy" data-act="sell" data-id="${entry.id}">Vender</button>
        </div>`;
      }
    }
    const title = travelerNpc
      ? `<h2>Mercado Viajante</h2><span class="sub">${esc(travelerNpc.name)} · ${p.gold} ◈ disponíveis</span>`
      : `<h2>Mercado${vname}</h2><span class="sub">${p.gold} ◈ disponíveis</span>`;
    const advice = travelerNpc
      ? `<p class="small muted">${esc(travelerNpc.traveler.flavor || 'Mercadorias raras das estradas de Aurélia.')}</p>
          <div class="kv"><span>Rota</span><b>${esc(travelerNpc.sub || 'em viagem')}</b></div>
          <div class="kv"><span>Desconto noturno</span><b>${typeof LIVING !== 'undefined' && LIVING.nightMarketDiscount() ? '15% ativo' : '—'}</b></div>
          <div class="kv"><span>Estoque</span><b>renova a cada dia</b></div>`
      : '<p class="small muted">“Poções salvam vidas. Equipamentos salvam viagens. Não economize antes de enfrentar um chefe.”</p>';
    this.setModalHTML(`<div class="modal mid">
      <div class="modal-head">${title}<button class="modal-close" data-act="close">✕</button></div>
      <div class="tabs"><button class="tab ${mode === 'buy' ? 'on' : ''}" data-act="shopmode" data-mode="buy">Comprar</button><button class="tab ${mode === 'sell' ? 'on' : ''}" data-act="shopmode" data-mode="sell">Vender</button></div>
      <div class="modal-body"><div class="shop-layout">
        <div class="shop-list">${list}</div>
        <div><div class="panel"><h3>Conselhos do mercador</h3>
          ${advice}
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
      const bossLock = r.reqBoss && !(p.bossesDefeated && p.bossesDefeated[r.reqBoss]);
      const bossName = bossLock ? (BOSSES[r.reqBoss]?.name || r.reqBoss) : '';
      const stateText = bossLock ? 'Requer derrotar ' + bossName : ok ? 'Pronto para forjar' : 'Faltam materiais';
      const reqTag = r.reqBoss ? `<small class="${bossLock ? 'no' : 'ok'}">${bossLock ? '🔒 ' : '✓ '}Guardião: ${esc(BOSSES[r.reqBoss]?.name || r.reqBoss)}</small>` : '';
      list += `<div class="recipe">
        <div class="tn-icon" style="color:${rarityColor(it)}">${it.icon}</div>
        <div class="rinfo"><b style="color:${rarityColor(it)}">${esc(r.name)}</b><small>${mats}${r.gold ? ' · ' + r.gold + ' ◈' : ''}</small>${reqTag}<small class="${bossLock || !ok ? 'no' : 'ok'}">${stateText}</small></div>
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

  travelerDialog(npc) {
    const t = npc.traveler;
    this.openDialog({
      who: npc.name, sub: t.title + ' · ' + (npc.traveling ? 'em viagem' : (npc.village?.name || 'Aurélia')), npc,
      icon: { shape: 'coin', color: t.color || '#ffd27a', color2: '#fff3d0' },
      text: t.flavor || '“Mercadorias raras das estradas de Aurélia.”',
      options: [
        { label: 'Ver mercadorias', sub: 'Estoque rotativo do dia', act: 'dlgtravelerbuy', special: true },
        { label: 'Vender itens', sub: 'Mercado', act: 'dlgtravelersell' },
        { label: 'Perguntar sobre as estradas', sub: 'Conversa', act: 'flavor', id: 'traveler' },
        { label: 'Adeus', act: 'dlgclose' },
      ]
    });
  },

  npcDialog(npc) {
    const p = gameState.player;
    const village = npc.village;
    if (npc.type === 'traveler') { this.travelerDialog(npc); return; }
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
      traveler: '“Sigo entre as quatro vilas. Meu estoque muda a cada dia e, à noite, o mercado viajante oferece 15% de desconto.”',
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
      case 'diary': this.openDiary(); break;
      case 'diaryclaim':
        if (p && typeof LIVING !== 'undefined' && LIVING.claimDaily(+d.i)) this.openDiary();
        break;
      case 'diarytrack': {
        let pos = null, label = '';
        if (typeof LIVING !== 'undefined') {
          if (d.kind === 'traveler') {
            const t = LIVING.travelers.find(x => x.traveler.id === d.id);
            if (t) { pos = t.pos; label = t.name; }
          } else if (d.kind === 'chest') {
            const c = LIVING.chestMeshes.find(x => x.chest.id === d.id);
            if (c) { pos = c.pos; label = c.name; }
          }
        }
        if (pos) {
          WORLD.setWaypoint(pos.x, pos.z);
          SFX.play('ui');
          this.toast(`Destino marcado: <b>${esc(label)}</b>.`, 'good');
          this.openMenu('map');
        }
        break;
      }
      case 'save': if (SYS.save()) { if (this.modalKind === 'menu') this.openMenu(this.modalTab); } break;
      case 'deletesave': if (confirm('Apagar o save e recomeçar?')) { SYS.deleteSave(); location.reload(); } break;
      case 'exit': if (confirm('Salvar e voltar ao título?')) { SYS.save(true); location.reload(); } break;
      case 'respawn': if (p) p.respawn(); break;
      case 'invsel': this.selectedItem = d.id; this.openMenu('inv'); break;
      case 'skillup': if (p && p.upgradeSkill(+d.i)) this.openMenu('char'); break;
      case 'talent': if (p && p.upgradeTalent(d.id)) this.openMenu('char'); break;
      case 'equip': if (p) { p.equipItem(d.id); this.openMenu('inv'); } break;
      case 'unequip': if (p) { p.unequip(d.slot); this.openMenu(this.modalTab); } break;
      case 'useitem': if (p) { p.useItem(d.id); this.openMenu('inv'); } break;
      case 'drop': if (p && confirm('Descartar este item?')) { p.removeItem(d.id, 1); this.selectedItem = null; this.openMenu('inv'); } break;
      case 'buy': {
        const tr = this.modalPayload.traveler || null;
        const price = tr && typeof LIVING !== 'undefined' ? LIVING.travelerPrice(tr.traveler, d.id) : null;
        if (SYS.buyItem(d.id, price)) {
          if (tr && typeof LIVING !== 'undefined') LIVING.onTrade();
          if (this.modalKind === 'shop') this.openShop(this.modalPayload.mode, this.modalPayload.village, tr);
          else if (this.modalKind === 'menu') this.openMenu(this.modalTab);
        }
        break;
      }
      case 'sell':
        if (SYS.sellItem(d.id)) {
          if (this.modalPayload.traveler && typeof LIVING !== 'undefined') LIVING.onTrade();
          this.openShop('sell', this.modalPayload.village, this.modalPayload.traveler);
        }
        break;
      case 'shopmode': this.openShop(d.mode, this.modalPayload.village, this.modalPayload.traveler); break;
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
      case 'dlgtravelerbuy': this.openShop('buy', this.modalPayload.npc?.village, this.modalPayload.npc); break;
      case 'dlgtravelersell': this.openShop('sell', this.modalPayload.npc?.village, this.modalPayload.npc); break;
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


// ===== MÓDULO: UI4 =====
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
      if (poi.secret && !poiRevealed(poi)) continue;
      const q = toMap(poi.pos[0], poi.pos[1]);
      if (Math.hypot(q.x - C, q.y - C) > R + 8) continue;
      const done = p.bossesDefeated[poi.boss];
      g.save();
      g.translate(q.x, q.y);
      g.fillStyle = done ? 'rgba(140,150,170,.85)' : poiColor(poi);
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
    // baús e mercadores viajantes
    if (typeof LIVING !== 'undefined' && LIVING.ready) {
      for (const it of LIVING.chestMeshes) {
        if (it.opened) continue;
        const q = toMap(it.pos.x, it.pos.z);
        if (Math.hypot(q.x - C, q.y - C) > R - 4) continue;
        g.fillStyle = it.chest.locked ? '#ffd27a' : '#ffe9a8';
        g.fillRect(q.x - 2.2, q.y - 2.2, 4.4, 4.4);
        g.strokeStyle = 'rgba(50,30,5,.85)'; g.lineWidth = 1; g.strokeRect(q.x - 2.2, q.y - 2.2, 4.4, 4.4);
      }
      for (const t of LIVING.travelers) {
        const q = toMap(t.pos.x, t.pos.z);
        if (Math.hypot(q.x - C, q.y - C) > R - 4) continue;
        g.fillStyle = t.traveler.color || '#8fe0a8';
        g.beginPath(); g.arc(q.x, q.y, 2.8, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 1.2; g.stroke();
      }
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
      if (poi.secret && !poiRevealed(poi)) continue;
      const q = toMap(poi.pos[0], poi.pos[1]);
      const done = p?.bossesDefeated[poi.boss];
      const col = done ? '#9aa6ba' : poiColor(poi);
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
    // baús e mercadores viajantes
    if (typeof LIVING !== 'undefined' && LIVING.ready) {
      for (const it of LIVING.chestMeshes) {
        if (it.opened) continue;
        const q = toMap(it.pos.x, it.pos.z);
        g.fillStyle = it.chest.locked ? '#ffd27a' : '#ffe9a8';
        g.fillRect(q.x - 4, q.y - 4, 8, 8);
        g.strokeStyle = 'rgba(50,30,5,.9)'; g.lineWidth = 1.6; g.strokeRect(q.x - 4, q.y - 4, 8, 8);
      }
      for (const t of LIVING.travelers) {
        const q = toMap(t.pos.x, t.pos.z);
        g.fillStyle = t.traveler.color || '#8fe0a8';
        g.beginPath(); g.arc(q.x, q.y, 5, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 1.8; g.stroke();
      }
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

  // ---------- DIÁRIO (J) ----------
  openDiary() {
    const p = gameState.player;
    if (!p || typeof LIVING === 'undefined') return;
    this.modalKind = 'diary'; this.modalPayload = {};
    const w = LIVING.weatherDef();
    const r = regionAt(p.pos.x, p.pos.z);
    const tasks = LIVING.daily.tasks || [];
    const readyCount = LIVING.dailyReadyCount();
    const claimedCount = tasks.filter(t => t.claimed).length;
    const typeCls = t => (t.type === 'kill' || t.type === 'boss') ? 'kill'
      : (t.type === 'collect' || t.type === 'chest' || t.type === 'trade' || t.type === 'craft') ? 'collect' : 'escort';
    let tasksHTML = '';
    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i];
      const prog = Math.round(clamp(t.have / t.need, 0, 1) * 100);
      tasksHTML += `<div class="quest-card ${t.claimed ? 'off' : ''}">
        <div class="qh"><b>${esc(t.title)}</b><span class="qtype ${typeCls(t)}">${esc(DAILY_TYPES[t.type] || t.type)}</span></div>
        <p>${esc(t.desc)}</p>
        <div class="qprog"><i style="width:${prog}%"></i></div>
        <div class="qt-obj"><span>${esc(LIVING.taskTargetName(t))}</span><b>${Math.min(t.have, t.need)}/${t.need}</b></div>
        <div class="qrewards"><span>+${t.rewards.xp} XP</span><span>+${t.rewards.gold} ◈</span></div>
        <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
          <button class="btn small primary" data-act="diaryclaim" data-i="${i}" ${t.claimed || t.have < t.need ? 'disabled' : ''}>${t.claimed ? 'Resgatada' : t.have >= t.need ? 'Resgatar' : 'Em andamento'}</button>
        </div>
      </div>`;
    }
    if (!tasks.length) tasksHTML = '<div class="panel muted">Nenhuma tarefa disponível hoje.</div>';

    let travHTML = '';
    for (const t of LIVING.travelers) {
      const d = Math.round(dist2D(p.pos.x, p.pos.z, t.pos.x, t.pos.z));
      travHTML += `<div class="kv"><span style="color:${esc(t.traveler.color || '#ffd27a')}">${esc(t.name)}</span><b>${d} m</b></div>
        <div class="small muted" style="margin:-2px 0 6px">${esc(t.sub || '')} <button class="btn small ghost" style="padding:2px 7px;margin-left:5px" data-act="diarytrack" data-kind="traveler" data-id="${t.traveler.id}">Marcar</button></div>`;
    }
    if (!travHTML) travHTML = '<div class="muted small">Nenhum mercador em rota.</div>';

    const chestList = LIVING.chestMeshes.map(it => ({ it, d: dist2D(p.pos.x, p.pos.z, it.pos.x, it.pos.z) })).sort((a, b) => a.d - b.d);
    const openedCount = LIVING.chestMeshes.filter(it => it.opened).length;
    let chestHTML = '';
    for (const { it, d } of chestList.slice(0, 4)) {
      const st = it.opened ? 'saqueado hoje' : it.chest.locked ? 'trancado · Chave de Tesouro' : 'disponível';
      chestHTML += `<div class="kv"><span>${it.opened ? '▣' : '▢'} ${esc(it.name)}</span><b>${Math.round(d)} m</b></div>
        <div class="small muted" style="margin:-2px 0 6px">${esc(st)}${it.opened ? '' : ` <button class="btn small ghost" style="padding:2px 7px;margin-left:5px" data-act="diarytrack" data-kind="chest" data-id="${it.chest.id}">Marcar</button>`}</div>`;
    }
    if (!chestHTML) chestHTML = '<div class="muted small">Nenhum baú encontrado.</div>';

    const nightLabel = LIVING.isNight()
      ? (LIVING.events.nightMarket ? 'Mercado Noturno (-15%)' : LIVING.events.invasion ? 'Invasão noturna em curso' : 'Noite')
      : 'Eventos noturnos surgem após o crepúsculo';
    const bonusDone = LIVING.daily.bonusClaimed;
    const bonusOk = LIVING.allClaimed();
    const bonusState = bonusDone ? 'Bônus resgatado hoje.' : bonusOk ? 'Todas resgatadas! Bônus concedido.' : `Resgate as tarefas restantes (${claimedCount}/${tasks.length} resgatadas).`;
    this.setModalHTML(`<div class="modal">
      <div class="modal-head"><h2>Diário de Aurélia</h2><span class="sub">Dia ${LIVING.dayIndex() + 1} · ${LIVING.clock()} · ${esc(LIVING.timeLabel())}</span><button class="modal-close" data-act="close">✕</button></div>
      <div class="modal-body"><div class="grid2">
        <div>
          <h3 style="font-family:var(--serif);font-size:18px;margin:0 0 8px">Tarefas do dia <span class="muted small">(${readyCount}/${tasks.length} prontas)</span></h3>
          ${tasksHTML}
          <div class="panel" style="margin-top:4px">
            <h3>Bônus diário</h3>
            <div class="small muted">Resgate todas as ${tasks.length} tarefas para receber:</div>
            <div class="qrewards" style="margin-top:7px"><span>+${DAILY_BONUS.xp} XP</span><span>+${DAILY_BONUS.gold} ◈</span><span>+1 ${esc(ITEMS[DAILY_BONUS.item]?.name || 'Chave de Tesouro')}</span></div>
            <div class="small" style="margin-top:7px;color:${bonusDone ? 'var(--green)' : bonusOk ? 'var(--gold)' : 'var(--muted)'}">${esc(bonusState)}</div>
          </div>
        </div>
        <div>
          <div class="panel"><h3>Aurélia agora</h3>
            <div class="kv"><span>Região</span><b>${esc(r.name)}</b></div>
            <div class="kv"><span>Clima</span><b>${w.icon} ${esc(w.name)}</b></div>
            <div class="small muted" style="margin:-2px 0 7px">${esc(w.desc)}</div>
            <div class="kv"><span>Horário</span><b>${LIVING.clock()} · ${esc(LIVING.timeLabel())}</b></div>
            <div class="kv"><span>Evento</span><b>${esc(nightLabel)}</b></div>
            <div class="kv"><span>Baús abertos hoje</span><b>${openedCount}/${LIVING.chestMeshes.length}</b></div>
          </div>
          <div class="panel" style="margin-top:9px"><h3>Mercadores viajantes</h3>${travHTML}
            <div class="small muted" style="margin-top:6px">O estoque de cada viajante muda a cada dia. À noite, alguns montam o Mercado Noturno com 15% de desconto.</div></div>
          <div class="panel" style="margin-top:9px"><h3>Baús próximos</h3>${chestHTML}
            <div class="small muted" style="margin-top:6px">Baús rendem ouro, materiais e às vezes equipamentos raros; os trancados pedem uma Chave de Tesouro. Eles renascem todo dia.</div></div>
        </div>
      </div></div>
      <div class="modal-foot"><span class="chip gold">${p.gold} ◈</span><span class="small muted">Diário: <b>J</b> · Missões: <b>K</b></span><span style="flex:1"></span><button class="btn small ghost" data-act="close">Fechar</button></div>
    </div>`);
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
        <p class="muted" style="margin:0 0 14px">Os guardiões caíram. A luz volta a correr por Aurélia — e seu nome será lembrado.</p>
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


// ===== MÓDULO: GAMEPAD =====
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


// ===== MÓDULO: MAIN =====
// ===== ECLIPSE: ESTADO GLOBAL, ENTRADA, LOOP PRINCIPAL E BOOT =====
const gameState = {
  phase: 'title', paused: false, modal: false, started: false,
  time: 0, walked: 0, lastSave: 0, victory: false,
  player: null,
  settings: { audio: true, damageNumbers: true, invertY: false, sensitivity: 1, quality: 'high' },
  tutorial: { move: false, attack: false, skill: false, talk: false, quest: false },
  tutorialDone: false,
};

const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

// ---------- INTERAÇÃO ----------
function interact() {
  const p = gameState.player;
  if (!p || p.dead || gameState.modal) return;
  const it = WORLD.nearestInteractable(p.pos);
  if (!it) { UI.toast('Nada para interagir por perto.', ''); return; }
  SFX.init();
  if (it.type === 'shrine') {
    p.hp = p.maxHp; p.mp = p.maxMp; p.poison = null; p.slowT = 0;
    p.lastShrine = it.pos.clone();
    FX.runeCircle(it.pos, '#ffcf6a', 4.5, 1.3);
    FX.pillar(it.pos, '#ffe6a8', 9, 1.1, .9);
    FX.burst(p.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffe6a8', 20, 3.5, .14, .9, -2);
    SFX.play('heal');
    UI.toast('O santuário restaura sua vida e mana.', 'good');
    return;
  }
  if (it.type === 'questboard') { UI.openBoard(it.village); return; }
  if (it.type === 'chest') { LIVING.openChest(it); return; }
  if (it.type === 'traveler') { UI.travelerDialog(it); return; }
  UI.npcDialog(it);
}

// ---------- TECLADO ----------
function onKeyDown(e) {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (e.code === 'Escape') e.target.blur();
    return;
  }
  SFX.init();
  if (e.code === 'Escape') {
    if (gameState.modal) { if (UI.modalKind !== 'death') UI.closeModal(); }
    else if (gameState.phase === 'play') UI.openMenu('settings');
    return;
  }
  if (gameState.phase !== 'play') return;
  if (gameState.modal) return;
  const p = gameState.player;
  if (!p) return;
  switch (e.code) {
    case 'Space': p.dodge(); break;
    case 'KeyE': interact(); break;
    case 'KeyQ': if (p.isFlyingMount()) p.dragonBreath(); else p.usePotion(); break;
    case 'KeyH': p.toggleMount(); break;
    case 'Digit1': case 'Numpad1': p.useSkill(0); break;
    case 'Digit2': case 'Numpad2': p.useSkill(1); break;
    case 'Digit3': case 'Numpad3': p.useSkill(2); break;
    case 'Digit4': case 'Numpad4': p.useSkill(3); break;
    case 'KeyC': if (p.isFlyingMount()) break; UI.openMenu('char'); break;
    case 'KeyI': UI.openMenu('inv'); break;
    case 'KeyJ': UI.openDiary(); break;
    case 'KeyK': UI.openMenu('quests'); break;
    case 'KeyM': UI.openMenu('map'); break;
    case 'KeyG': UI.openMenu('guild'); break;
    case 'F1': e.preventDefault(); UI.openHelp(); break;
    case 'Tab': e.preventDefault(); UI.openMenu('settings'); break;
    default: break;
  }
}

// ---------- VITÓRIA / PROGRESSO ----------
function checkVictory() {
  const p = gameState.player;
  if (!p || gameState.victory) return;
  if (MAIN_BOSS_KEYS.every(k => p.bossesDefeated[k])) {
    gameState.victory = true;
    UI.showVictory();
  }
}

// ---------- LOOP ----------
let loopLast = 0;
function frameLoop(now) {
  requestAnimationFrame(frameLoop);
  if (!loopLast) loopLast = now;
  let dt = (now - loopLast) / 1000;
  loopLast = now;
  dt = Math.min(dt, .05);
  updateGame(dt);
  ENGINE.render();
}

function updateGame(dt) {
  if (typeof GAMEPAD !== 'undefined') GAMEPAD.update(dt);
  const active = gameState.phase === 'play' && !gameState.paused && !gameState.modal;
  if (active && gameState.player) {
    gameState.time += dt;
    const p = gameState.player;
    p.update(dt);
    if (p.moving) { gameState.walked += dt; if (!gameState.tutorialDone) SYS.flag('move'); }
    Enemies.update(dt);
    Projectiles.update(dt);
    Pickups.update(dt);
    FX.update(dt);
    Timers.update(dt);
    SYS.autosave(dt);
    UI.update(dt);
    WORLD.update(dt);
    LIVING.update(dt);
    checkVictory();
  } else if (gameState.phase === 'play') {
    // menus abertos: mantém a interface mínima e a câmera parada
    if (UI.hudReady) { UI.updateBars(); UI.updateHotbar(); }
  }
  if (gameState.phase === 'play' || gameState.phase === 'title') {
    ENGINE.updateAmbient(dt);
    if (!gameState.paused || gameState.phase === 'title') ENGINE.updateCamera(dt);
  }
}

// ---------- BOOT ----------
async function boot() {
  try {
    UI.init();
    UI.setLoading('Acendendo o renderizador…', 8);
    await nextFrame();
    ENGINE.init();
    UI.setLoading('Esculpindo o continente de Aurélia…', 24);
    await nextFrame();
    WORLD.init();
    UI.setLoading('Acordando monstros e mercadores…', 72);
    await nextFrame();
    LIVING.init();
    UI.worldMapCanvas();
    UI.setLoading('Tecendo o mapa do eclipse…', 92);
    await nextFrame();
    gameState.phase = 'title';
    gameState.paused = false;
    ENGINE.yaw = Math.PI; ENGINE.pitch = .34;
    ENGINE.updateCamera(0, true);
    UI.setLoading('Pronto.', 100);
    await nextFrame();
    UI.showTitle();
    requestAnimationFrame(frameLoop);
  } catch (err) {
    console.error('[ECLIPSE] Falha ao iniciar:', err);
    const t = document.getElementById('loading-text');
    if (t) t.innerHTML = 'Falha ao iniciar o mundo.<br><span style="font-size:11px;color:#ffb1a0">' + esc(err && err.message ? err.message : String(err)) + '</span>';
    const bar = document.getElementById('loading-bar');
    if (bar) bar.style.background = '#ff6158';
  }
}

// expõe para depuração e testes automatizados
window.ECLIPSE = {
  get gameState() { return gameState; },
  ENGINE, WORLD, Enemies, Projectiles, UI, SYS, FX, Timers, SFX, LIVING, GAMEPAD,
  get Player() { return gameState.player; },
  PlayerClass: Player, EnemyClass: Enemy,
  CLASSES, ITEMS, MONSTERS, BOSSES, GUILDS, MOUNTS, POIS, VILLAGES, REGIONS, RECIPES,
  makePlayerModel, makeEnemyModel, makeMountModel, drawSkillIcon,
  interact, onKeyDown,
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

