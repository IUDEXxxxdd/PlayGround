// Modelos 3D das armas em primeira pessoa — construídos inteiramente com geometria procedural.
import * as THREE from '../../vendor/three.module.min.js';

const M = {};

function mats() {
  if (M.ready) return M;
  M.gunmetal = new THREE.MeshStandardMaterial({ color: 0x2b3c4d, roughness: 0.42, metalness: 0.72 });
  M.gunmetalLight = new THREE.MeshStandardMaterial({ color: 0x4b6275, roughness: 0.38, metalness: 0.68 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x121b25, roughness: 0.55, metalness: 0.55 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x9fb3c2, roughness: 0.3, metalness: 0.88 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x0d141c, roughness: 0.92, metalness: 0.05 });
  M.orangePaint = new THREE.MeshStandardMaterial({ color: 0xc86a32, roughness: 0.52, metalness: 0.35 });
  M.orangeDark = new THREE.MeshStandardMaterial({ color: 0x7d3b22, roughness: 0.62, metalness: 0.3 });
  M.whiteShell = new THREE.MeshStandardMaterial({ color: 0xc4d8e4, roughness: 0.38, metalness: 0.45 });
  M.iceGlass = new THREE.MeshStandardMaterial({
    color: 0xa9efff,
    emissive: 0x2fb8e0,
    emissiveIntensity: 1.45,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.9,
  });
  M.glowOrange = new THREE.MeshBasicMaterial({ color: 0xffa352, toneMapped: false });
  M.glowCyan = new THREE.MeshBasicMaterial({ color: 0x8ff1ff, toneMapped: false });
  M.glowWhite = new THREE.MeshBasicMaterial({ color: 0xe8fbff, toneMapped: false });
  M.glowTiny = new THREE.MeshBasicMaterial({ color: 0xffd9a8, toneMapped: false });
  M.hand = new THREE.MeshStandardMaterial({ color: 0x1a2a39, roughness: 0.86, metalness: 0.08 });
  M.suit = new THREE.MeshStandardMaterial({ color: 0x244b5f, roughness: 0.78, metalness: 0.12 });
  M.suitAccent = new THREE.MeshStandardMaterial({ color: 0xd4783e, roughness: 0.68, metalness: 0.2 });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xd09a4a, roughness: 0.38, metalness: 0.82 });
  M.wood = new THREE.MeshStandardMaterial({ color: 0x7b4a2a, roughness: 0.72, metalness: 0.08 });
  M.ready = true;
  return M;
}

function addBox(g, size, material, pos, rot = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  g.add(m);
  return m;
}

/** Cilindro alinhado ao eixo Z (cano / tubo). rFront fica voltado para -Z (boca). */
function addTube(g, rBack, rFront, length, material, pos, rot = null, seg = 12) {
  const geo = new THREE.CylinderGeometry(rBack, rFront, length, seg);
  const m = new THREE.Mesh(geo, material);
  m.rotation.x = Math.PI / 2;
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(Math.PI / 2 + (rot[0] || 0), rot[1] || 0, rot[2] || 0);
  g.add(m);
  return m;
}

function addTorus(g, radius, tube, material, pos, rot = null, radial = 8, tubular = 24) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, radial, tubular), material);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  g.add(m);
  return m;
}

function addSphere(g, radius, material, pos, scale = null, seg = 12) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, seg, seg), material);
  m.position.set(pos[0], pos[1], pos[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  g.add(m);
  return m;
}

function addHose(g, points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius, 6, false), material);
  g.add(m);
  return m;
}

function addArm(g, mat, side = -1, gripPos = [-0.02, -0.07, -0.36], bulk = 1) {
  // Braço esquerdo de apoio (luva + antebraço com placa de traje)
  const [gx, gy, gz] = gripPos;
  addBox(g, [0.085 * bulk, 0.075 * bulk, 0.12 * bulk], mat.hand, [gx, gy, gz], [0.25, 0.05, 0]);
  addBox(g, [0.095 * bulk, 0.095 * bulk, 0.34 * bulk], mat.suit, [gx - 0.09, gy - 0.11, gz + 0.16], [0.45, 0.22 * side, -0.32]);
  addBox(g, [0.105 * bulk, 0.03, 0.18], mat.suitAccent, [gx - 0.058, gy - 0.045, gz + 0.13], [0.45, 0.2 * side, -0.32]);
  addBox(g, [0.1, 0.1, 0.035], mat.gunmetalLight, [gx - 0.16, gy - 0.22, gz + 0.3], [0.45, 0.2 * side, -0.32]);
}

function createFlashSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,235,190,0.95)');
  g.addColorStop(0.42, 'rgba(255,160,80,0.55)');
  g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  // Raios em estrela
  ctx.translate(64, 64);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    const lg = ctx.createLinearGradient(0, 0, 62, 0);
    lg.addColorStop(0, 'rgba(255,245,220,0.9)');
    lg.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(64, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, color: 0xffffff, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, opacity: 0, toneMapped: false });
  const sprite = new THREE.Sprite(mat);
  sprite.visible = false;
  sprite.renderOrder = 50;
  return sprite;
}

function baseDef(id, hip, ads, muzzle) {
  return {
    id,
    group: new THREE.Group(),
    hip: new THREE.Vector3(hip[0], hip[1], hip[2]),
    ads: new THREE.Vector3(ads[0], ads[1], ads[2]),
    muzzle: new THREE.Vector3(muzzle[0], muzzle[1], muzzle[2]),
    flash: null,
  };
}

// ---------------------------------------------------------------------------
// VULCANO P-9 — fuzil de pulso (laranja brasa + azul-aço)
// ---------------------------------------------------------------------------
function buildVulcan() {
  const m = mats();
  const def = baseDef('vulcan', [0.26, -0.25, -0.42], [0.0, -0.185, -0.33], [0, 0.05, -0.84]);
  const g = def.group;

  // Receptor e trilho superior
  addBox(g, [0.108, 0.13, 0.46], m.gunmetal, [0, 0.015, -0.13]);
  addBox(g, [0.07, 0.038, 0.44], m.dark, [0, 0.097, -0.16]);
  addBox(g, [0.088, 0.028, 0.3], m.whiteShell, [0, 0.073, -0.14]);
  // Coronha
  addBox(g, [0.085, 0.145, 0.22], m.dark, [0, -0.005, 0.18]);
  addBox(g, [0.095, 0.18, 0.045], m.rubber, [0, -0.015, 0.3]);
  addBox(g, [0.06, 0.035, 0.24], m.gunmetalLight, [0, 0.085, 0.18]);
  // Empunhadura e gatilho
  addBox(g, [0.064, 0.15, 0.075], m.dark, [0, -0.11, 0.055], [-0.28, 0, 0]);
  addBox(g, [0.07, 0.014, 0.09], m.gunmetalLight, [0, -0.095, -0.035]);
  addBox(g, [0.022, 0.05, 0.02], m.steel, [0, -0.068, -0.03], [-0.3, 0, 0]);
  // Carregador
  addBox(g, [0.062, 0.19, 0.11], m.gunmetal, [0, -0.125, -0.145], [0.14, 0, 0]);
  addBox(g, [0.066, 0.028, 0.112], m.glowOrange, [0, -0.175, -0.152], [0.14, 0, 0]).scale.set(0.82, 1, 1.02);
  addBox(g, [0.068, 0.04, 0.1], m.orangePaint, [0, -0.215, -0.16], [0.14, 0, 0]);
  // Guarda-mão laranja
  addBox(g, [0.098, 0.085, 0.22], m.orangePaint, [0, 0.012, -0.38]);
  addBox(g, [0.102, 0.024, 0.05], m.dark, [0, 0.012, -0.455]);
  addBox(g, [0.102, 0.024, 0.05], m.dark, [0, 0.012, -0.31]);
  // Trilhos de energia laterais
  addBox(g, [0.008, 0.018, 0.25], m.glowOrange, [0.057, 0.045, -0.3]);
  addBox(g, [0.008, 0.018, 0.25], m.glowOrange, [-0.057, 0.045, -0.3]);
  addBox(g, [0.01, 0.012, 0.14], m.dark, [0.057, 0.07, -0.3]);
  // Cano + freio de boca
  addTube(g, 0.026, 0.026, 0.4, m.steel, [0, 0.05, -0.57]);
  addBox(g, [0.07, 0.072, 0.11], m.dark, [0, 0.05, -0.72]);
  addBox(g, [0.076, 0.018, 0.04], m.glowOrange, [0, 0.078, -0.74]);
  addTube(g, 0.036, 0.036, 0.035, m.gunmetalLight, [0, 0.05, -0.785]);
  addBox(g, [0.02, 0.072, 0.02], m.dark, [0, 0.092, -0.62]);
  // Mira holográfica
  addBox(g, [0.07, 0.028, 0.1], m.dark, [0, 0.12, -0.12]);
  addTorus(g, 0.034, 0.006, m.glowOrange, [0, 0.162, -0.12], null, 6, 18);
  addBox(g, [0.007, 0.05, 0.007], m.dark, [0, 0.138, -0.12]);
  addBox(g, [0.022, 0.035, 0.02], m.dark, [0, 0.128, 0.02]);
  // Alça frontal
  addBox(g, [0.05, 0.085, 0.06], m.dark, [0, -0.07, -0.37], [0.22, 0, 0]);
  // Braço de apoio
  addArm(g, m, -1, [-0.025, -0.05, -0.39], 1.0);
  // Pequeno cabo
  addHose(g, [[0.05, 0.05, -0.2], [0.08, 0.0, -0.28], [0.06, -0.01, -0.36], [0.04, 0.02, -0.41]], 0.011, m.rubber);
  return def;
}

// ---------------------------------------------------------------------------
// GLACIÁRIO M-4 — canhão criogênico (branco-gelo + ciano)
// ---------------------------------------------------------------------------
function buildGlacier() {
  const m = mats();
  const def = baseDef('glacier', [0.275, -0.265, -0.43], [0.015, -0.185, -0.32], [0, 0.035, -0.74]);
  const g = def.group;

  // Corpo-cilindro principal
  addTube(g, 0.105, 0.112, 0.44, m.whiteShell, [0, 0.035, -0.09], null, 16);
  addTube(g, 0.118, 0.118, 0.055, m.dark, [0, 0.035, 0.075], null, 16);
  addTube(g, 0.12, 0.12, 0.05, m.gunmetal, [0, 0.035, -0.22], null, 16);
  addTube(g, 0.115, 0.115, 0.04, m.orangeDark, [0, 0.035, -0.32], null, 16);
  // Cápsulas criogênicas laterais
  for (const sx of [-0.102, 0.102]) {
    addTube(g, 0.044, 0.044, 0.25, m.iceGlass, [sx, 0.065, -0.1], null, 12).rotation.z = 0;
    addTube(g, 0.052, 0.052, 0.035, m.dark, [sx, 0.065, 0.035], null, 12);
    addTube(g, 0.052, 0.052, 0.035, m.dark, [sx, 0.065, -0.235], null, 12);
    addBox(g, [0.012, 0.012, 0.16], m.glowCyan, [sx + Math.sign(sx) * 0.04, 0.065, -0.1]);
    addHose(g, [[sx, 0.035, 0.04], [sx * 1.5, -0.01, -0.14], [sx * 1.15, 0.01, -0.34], [sx * 0.7, 0.03, -0.45]], 0.018, m.rubber);
  }
  // Anéis de resfriamento
  for (const z of [-0.17, -0.25, -0.33]) {
    addTorus(g, 0.123, 0.016, m.gunmetalLight, [0, 0.035, z], null, 8, 28);
  }
  addTorus(g, 0.128, 0.009, m.glowCyan, [0, 0.035, -0.29], null, 6, 28);
  // Reservatório traseiro esférico
  addSphere(g, 0.085, m.gunmetal, [0, 0.035, 0.15], [1, 1, 1.15], 14);
  addSphere(g, 0.04, m.glowCyan, [0, 0.035, 0.24], [1, 1, 0.5], 10);
  // Empunhadura traseira + gatilho
  addBox(g, [0.068, 0.16, 0.08], m.dark, [0, -0.105, 0.07], [-0.3, 0, 0]);
  addBox(g, [0.075, 0.02, 0.11], m.gunmetal, [0, -0.085, -0.02]);
  addBox(g, [0.022, 0.05, 0.02], m.steel, [0, -0.06, -0.015], [-0.3, 0, 0]);
  addBox(g, [0.055, 0.15, 0.07], m.whiteShell, [0, -0.04, 0.14], [0.22, 0, 0]);
  // Boca: flange + garras
  addTube(g, 0.115, 0.085, 0.17, m.gunmetal, [0, 0.035, -0.48], null, 16);
  addTube(g, 0.088, 0.095, 0.05, m.steel, [0, 0.035, -0.575], null, 16);
  addTube(g, 0.068, 0.05, 0.08, m.glowCyan, [0, 0.035, -0.53], null, 14);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addBox(g, [0.028, 0.03, 0.16], m.dark, [Math.cos(a) * 0.083, 0.035 + Math.sin(a) * 0.083, -0.63], [0, 0, a]);
    addBox(g, [0.016, 0.016, 0.04], m.glowCyan, [Math.cos(a) * 0.083, 0.035 + Math.sin(a) * 0.083, -0.72], [0, 0, a]);
  }
  // Cobertura superior e mira
  addBox(g, [0.085, 0.04, 0.31], m.dark, [0, 0.148, -0.1]);
  addBox(g, [0.055, 0.032, 0.035], m.dark, [0, 0.185, -0.22]);
  addBox(g, [0.05, 0.026, 0.035], m.dark, [0, 0.185, 0.02]);
  addBox(g, [0.01, 0.02, 0.01], m.glowCyan, [0, 0.205, -0.22]);
  // Alça inferior
  addBox(g, [0.09, 0.07, 0.22], m.gunmetal, [0, -0.055, -0.3]);
  addBox(g, [0.055, 0.075, 0.07], m.dark, [0, -0.105, -0.28], [0.18, 0, 0]);
  addArm(g, m, -1, [-0.02, -0.085, -0.3], 1.1);
  // Detalhe de gelo acumulado
  addSphere(g, 0.035, m.glowCyan, [0.09, 0.14, -0.05], [1.3, 0.4, 2.2], 8);
  return def;
}

// ---------------------------------------------------------------------------
// KRAKEN-12 — espingarda de cerco (aço + madeira/laranja + cobre)
// ---------------------------------------------------------------------------
function buildKraken() {
  const m = mats();
  const def = baseDef('kraken', [0.28, -0.255, -0.41], [0.0, -0.185, -0.32], [0, 0.055, -0.84]);
  const g = def.group;

  // Receptor robusto
  addBox(g, [0.155, 0.15, 0.32], m.gunmetal, [0, 0.02, -0.06]);
  addBox(g, [0.162, 0.035, 0.2], m.dark, [0, 0.1, -0.07]);
  addBox(g, [0.14, 0.045, 0.18], m.steel, [0, -0.06, -0.05]);
  // Canos duplos
  for (const sx of [-0.041, 0.041]) {
    addTube(g, 0.037, 0.037, 0.56, m.steel, [sx, 0.058, -0.46], null, 14);
    addTube(g, 0.044, 0.044, 0.045, m.dark, [sx, 0.058, -0.735], null, 14);
    addTube(g, 0.03, 0.03, 0.012, m.glowOrange, [sx, 0.058, -0.765], null, 12);
  }
  addBox(g, [0.165, 0.05, 0.055], m.rubber, [0, 0.058, -0.55]);
  addBox(g, [0.165, 0.045, 0.045], m.rubber, [0, 0.058, -0.34]);
  // Bomba / guarda-mão de madeira com ranhuras
  addBox(g, [0.16, 0.09, 0.22], m.orangePaint, [0, -0.015, -0.33]);
  for (let i = 0; i < 4; i++) addBox(g, [0.17, 0.014, 0.025], m.orangeDark, [0, -0.01, -0.26 - i * 0.045]);
  addBox(g, [0.1, 0.055, 0.08], m.dark, [0, -0.08, -0.33], [0.15, 0, 0]);
  // Coronha de madeira + soleira
  addBox(g, [0.1, 0.14, 0.28], m.orangePaint, [0, -0.02, 0.21], [0.12, 0, 0]);
  addBox(g, [0.11, 0.06, 0.16], m.wood, [0, 0.045, 0.2], [0.12, 0, 0]);
  addBox(g, [0.11, 0.185, 0.045], m.rubber, [0, -0.04, 0.355], [0.12, 0, 0]);
  addBox(g, [0.104, 0.03, 0.16], m.brass, [0, -0.045, 0.21], [0.12, 0, 0]);
  // Empunhadura e gatilho
  addBox(g, [0.07, 0.15, 0.08], m.wood, [0, -0.105, 0.065], [-0.35, 0, 0]);
  addBox(g, [0.09, 0.016, 0.13], m.steel, [0, -0.075, -0.005]);
  addBox(g, [0.025, 0.055, 0.025], m.brass, [0, -0.045, 0.0], [-0.3, 0, 0]);
  // Suportes de cartuchos na lateral
  for (let i = 0; i < 3; i++) {
    const shell = addTube(g, 0.02, 0.02, 0.095, m.orangePaint, [-0.094, -0.015, 0.04 + i * 0.058], null, 8);
    shell.rotation.z = 0.25;
    addBox(g, [0.034, 0.028, 0.034], m.brass, [-0.094, 0.038 + i * 0.0, 0.04 + i * 0.058]);
  }
  // Miras
  addBox(g, [0.022, 0.045, 0.025], m.steel, [0, 0.135, -0.62]);
  addBox(g, [0.013, 0.018, 0.014], m.glowOrange, [0, 0.165, -0.62]);
  addBox(g, [0.075, 0.03, 0.035], m.dark, [0, 0.13, 0.03]);
  addBox(g, [0.022, 0.02, 0.02], m.glowOrange, [0, 0.152, 0.03]);
  // Braço de apoio
  addArm(g, m, -1, [-0.025, -0.085, -0.34], 1.12);
  // Correia
  addHose(g, [[-0.08, 0.06, -0.52], [-0.12, -0.08, -0.35], [-0.11, -0.12, -0.05], [-0.07, 0.0, 0.24]], 0.012, m.rubber);
  return def;
}

// ---------------------------------------------------------------------------
// FISSURA X-1 — railgun de perfuração (grafite + placas claras + ciano)
// ---------------------------------------------------------------------------
function buildRail() {
  const m = mats();
  const def = baseDef('rail', [0.265, -0.245, -0.39], [0.0, -0.19, -0.3], [0, 0.055, -0.92]);
  const g = def.group;

  // Núcleo / receptor angular
  addBox(g, [0.092, 0.115, 0.36], m.gunmetal, [0, 0.012, -0.02]);
  addBox(g, [0.098, 0.06, 0.24], m.whiteShell, [0, 0.042, -0.04]);
  addBox(g, [0.1, 0.035, 0.3], m.dark, [0, -0.038, -0.02]);
  addBox(g, [0.085, 0.07, 0.08], m.orangePaint, [0, 0.03, 0.14]);
  // Coronha esqueletizada
  addBox(g, [0.035, 0.05, 0.26], m.gunmetal, [0, 0.075, 0.25]);
  addBox(g, [0.035, 0.045, 0.26], m.gunmetal, [0, -0.03, 0.25], [0.12, 0, 0]);
  addBox(g, [0.095, 0.17, 0.04], m.rubber, [0, -0.005, 0.385], [0.1, 0, 0]);
  addBox(g, [0.048, 0.06, 0.2], m.dark, [0, 0.02, 0.25]);
  // Empunhadura e gatilho
  addBox(g, [0.06, 0.155, 0.075], m.dark, [0, -0.11, 0.08], [-0.3, 0, 0]);
  addBox(g, [0.075, 0.016, 0.11], m.gunmetalLight, [0, -0.075, 0.015]);
  addBox(g, [0.02, 0.05, 0.02], m.glowCyan, [0, -0.048, 0.01], [-0.25, 0, 0]);
  // Trilhos gêmeos longos
  for (const sx of [-0.042, 0.042]) {
    addBox(g, [0.03, 0.034, 0.64], m.steel, [sx, 0.055, -0.5]);
    addBox(g, [0.036, 0.075, 0.12], m.dark, [sx, 0.058, -0.84]);
    addBox(g, [0.05, 0.05, 0.05], m.gunmetal, [sx, 0.058, -0.64]);
  }
  addBox(g, [0.038, 0.012, 0.56], m.glowCyan, [0, 0.055, -0.5]);
  addBox(g, [0.012, 0.036, 0.56], m.glowCyan, [0, 0.055, -0.5]);
  // Bobinas ao longo dos trilhos
  for (let i = 0; i < 5; i++) {
    const z = -0.29 - i * 0.115;
    addTorus(g, 0.074, 0.013, i % 2 === 0 ? m.gunmetalLight : m.dark, [0, 0.055, z], null, 6, 20);
    addTorus(g, 0.062, 0.006, m.glowCyan, [0, 0.055, z - 0.03], null, 6, 20);
  }
  // Ponta / garras da boca
  addBox(g, [0.15, 0.022, 0.06], m.whiteShell, [0, 0.055, -0.86]);
  for (const sx of [-0.07, 0.07]) addBox(g, [0.02, 0.03, 0.12], m.gunmetal, [sx, 0.055, -0.89], [0, 0, 0]);
  addBox(g, [0.022, 0.018, 0.05], m.glowWhite, [0, 0.055, -0.9]);
  // Luneta
  addBox(g, [0.052, 0.045, 0.075], m.dark, [0, 0.12, -0.1]);
  addBox(g, [0.052, 0.045, 0.075], m.dark, [0, 0.12, 0.045]);
  addTube(g, 0.042, 0.048, 0.25, m.dark, [0, 0.168, -0.03], null, 14);
  addTube(g, 0.052, 0.052, 0.045, m.gunmetalLight, [0, 0.168, -0.17], null, 14);
  addTube(g, 0.05, 0.05, 0.035, m.gunmetalLight, [0, 0.168, 0.1], null, 14);
  addBox(g, [0.058, 0.058, 0.006], m.glowCyan, [0, 0.168, -0.196]);
  addBox(g, [0.01, 0.028, 0.01], m.glowWhite, [0, 0.215, -0.12]);
  // Capacitor lateral
  addTube(g, 0.03, 0.03, 0.17, m.iceGlass, [0.075, -0.005, 0.04], null, 10);
  addTube(g, 0.036, 0.036, 0.03, m.dark, [0.075, -0.005, 0.13], null, 10);
  addTube(g, 0.036, 0.036, 0.03, m.dark, [0.075, -0.005, -0.05], null, 10);
  // Cabos e placa de apoio
  addHose(g, [[-0.05, -0.04, 0.12], [-0.085, -0.06, -0.08], [-0.07, -0.025, -0.28], [-0.045, 0.02, -0.34]], 0.012, m.rubber);
  addBox(g, [0.085, 0.05, 0.26], m.gunmetal, [0, -0.055, -0.34]);
  addBox(g, [0.05, 0.065, 0.06], m.dark, [0, -0.09, -0.28], [0.15, 0, 0]);
  addArm(g, m, -1, [-0.022, -0.075, -0.32], 0.95);
  return def;
}

export function createViewModels() {
  const builders = { vulcan: buildVulcan, glacier: buildGlacier, kraken: buildKraken, rail: buildRail };
  const models = {};
  for (const [id, build] of Object.entries(builders)) {
    const def = build();
    def.group.visible = false;
    // Sombra não é necessária no viewmodel e evita artefatos de câmera
    def.group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = false;
        o.receiveShadow = false;
        o.frustumCulled = false;
        o.renderOrder = 6;
      }
    });
    const flash = createFlashSprite();
    def.flash = flash;
    def.group.add(flash);
    flash.position.copy(def.muzzle);
    models[id] = def;
  }
  return models;
}
