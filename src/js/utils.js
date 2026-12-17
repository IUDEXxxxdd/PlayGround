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
