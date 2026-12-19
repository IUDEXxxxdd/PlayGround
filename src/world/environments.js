// Ambientes jogáveis da campanha "Protocolo Aurora": hangar da Aurora-1, órbita de Xanthos e Colmeia de Nyx.
// Cada ambiente tem piso plano próprio (terrainHeight via setGroundOverride), visual e colisores exclusivos.
import * as THREE from '../../vendor/three.module.min.js';
import { ARENA_RADIUS, QUALITY_PRESETS } from '../config.js';
import { seededRandom, TAU } from '../utils.js';

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cylinder6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  cone5: new THREE.ConeGeometry(0.5, 1, 5),
  sphere: new THREE.SphereGeometry(0.5, 14, 10),
  ico: new THREE.IcosahedronGeometry(0.5, 1),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  torus: new THREE.TorusGeometry(0.5, 0.05, 6, 28),
  torusThin: new THREE.TorusGeometry(0.5, 0.022, 5, 36),
  ringFlat: (() => {
    const g = new THREE.RingGeometry(0.86, 1, 64);
    g.rotateX(-Math.PI / 2);
    return g;
  })(),
};

function standard(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.5,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    flatShading: opts.flatShading ?? false,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    fog: opts.fog ?? true,
  });
}

function glow(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    toneMapped: false,
    fog: false,
    depthWrite: opacity >= 1,
    blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
}

function addMesh(parent, geo, mat, pos = [0, 0, 0], opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) mesh.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
  if (opts.scale) {
    if (typeof opts.scale === 'number') mesh.scale.setScalar(opts.scale);
    else mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  }
  mesh.castShadow = opts.cast ?? true;
  mesh.receiveShadow = opts.receive ?? true;
  parent.add(mesh);
  return mesh;
}

function seededRng(seed) {
  return seededRandom(seed);
}

// ---------------------------------------------------------------------------
// Hangar da Aurora-1
// ---------------------------------------------------------------------------
function buildShip(scene, colliders, quality) {
  const rng = seededRng(4107);
  const rich = quality.mountains >= 20;
  const g = new THREE.Group();
  g.name = 'ambiente-hangar';
  g.visible = false;
  scene.add(g);

  const deck = standard(0x1d2d3d, { roughness: 0.52, metalness: 0.72 });
  const deckDark = standard(0x111c28, { roughness: 0.62, metalness: 0.66 });
  const hull = standard(0x2b4157, { roughness: 0.48, metalness: 0.74 });
  const hullLight = standard(0x46627a, { roughness: 0.42, metalness: 0.7 });
  const rust = standard(0x8b4b2a, { roughness: 0.72, metalness: 0.35 });
  const amber = glow(0xffa652);
  const cyan = glow(0x7fe9ff);
  const amberSoft = glow(0xffb066, 0.22);
  const cyanSoft = glow(0x6fe4ff, 0.18);

  // Piso principal do hangar
  addMesh(g, new THREE.CylinderGeometry(ARENA_RADIUS + 6, ARENA_RADIUS + 6, 0.8, 64), deck, [0, -0.4, 0], { cast: false });
  addMesh(g, GEO.ringFlat, glow(0x5fd8f2, 0.35), [0, 0.025, 0], { scale: ARENA_RADIUS - 1.5, cast: false, receive: false });
  // Anéis de marcação do piso
  for (const [r, mat, tube] of [
    [11.5, cyan, 0.05],
    [30, amber, 0.04],
    [54, cyan, 0.05],
  ]) {
    addMesh(g, new THREE.TorusGeometry(r, tube, 5, 80), mat, [0, 0.045, 0], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
  }
  // Faixas radiais do deck
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const x = Math.cos(a) * 28;
    const z = Math.sin(a) * 28;
    addMesh(g, GEO.box, deckDark, [x, 0.03, z], { rot: [0, -a, 0], scale: [32, 0.05, 0.45], cast: false });
  }
  // Linhas de decolagem para a doca central
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    addMesh(g, GEO.box, amberSoft, [Math.cos(a) * 21, 0.04, Math.sin(a) * 21], { rot: [0, -a, 0], scale: [1.3, 0.04, 18], cast: false, receive: false });
  }

  // Núcleo da doca central (emissor de decolagem)
  addMesh(g, new THREE.CylinderGeometry(6.4, 7.2, 0.3, 24), deckDark, [0, 0.15, 0], { cast: false });
  addMesh(g, new THREE.CylinderGeometry(2.1, 2.7, 2.6, 12), hull, [0, 1.5, 0]);
  addMesh(g, new THREE.TorusGeometry(2.35, 0.09, 6, 32), cyan, [0, 2.2, 0], { rot: [Math.PI / 2, 0, 0], cast: false });
  const coreOrb = addMesh(g, GEO.octa, amber, [0, 3.35, 0], { scale: [0.8, 1.1, 0.8], cast: false });
  addMesh(g, new THREE.CylinderGeometry(0.75, 0.95, 0.8, 10), hullLight, [0, 2.85, 0]);
  colliders.addCylinder({ x: 0, z: 0, r: 2.35, baseY: -1, top: 2.85, tag: 'world', env: 'ship' });

  // Parede circular do hangar
  const wallCount = rich ? 30 : 20;
  const wallR = ARENA_RADIUS + 4;
  for (let i = 0; i < wallCount; i++) {
    const a = (i / wallCount) * TAU;
    const x = Math.cos(a) * wallR;
    const z = Math.sin(a) * wallR;
    const segW = (TAU * wallR) / wallCount + 0.7;
    const h = 15 + (i % 3) * 1.2;
    addMesh(g, GEO.box, i % 4 === 0 ? deckDark : hull, [x, h / 2 - 0.1, z], { rot: [0, -a + Math.PI / 2, 0], scale: [segW, h, 2.2], cast: false });
    // Pilares entre segmentos
    const pa = a + Math.PI / wallCount;
    addMesh(g, GEO.box, hullLight, [Math.cos(pa) * (wallR - 1.2), h / 2, Math.sin(pa) * (wallR - 1.2)], {
      rot: [0, -pa + Math.PI / 2, 0],
      scale: [0.75, h + 1.5, 2.8],
      cast: false,
    });
    if (rich || i % 2 === 0) {
      addMesh(g, GEO.box, i % 2 === 0 ? amber : cyan, [Math.cos(a) * (wallR - 1.2), 6.4 + (i % 3), Math.sin(a) * (wallR - 1.2)], {
        rot: [0, -a + Math.PI / 2, 0],
        scale: [segW * 0.52, 0.22, 0.12],
        cast: false,
        receive: false,
      });
    }
  }
  // Arcos estruturais do teto
  addMesh(g, new THREE.TorusGeometry(wallR - 1, 0.55, 6, 48, Math.PI), hull, [0, 0.5, 0], { rot: [Math.PI / 2, 0, 0], cast: false });
  addMesh(g, new THREE.TorusGeometry(wallR - 1, 0.3, 5, 48, Math.PI), deckDark, [0, 13.8, 0], { rot: [Math.PI / 2, 0, 0], cast: false });
  // Vigas do teto
  const beamCount = rich ? 5 : 3;
  for (let i = 0; i < beamCount; i++) {
    const z = -44 + (i / Math.max(1, beamCount - 1)) * 88;
    addMesh(g, GEO.box, hull, [0, 14.6, z], { scale: [wallR * 1.85, 0.65, 0.9], cast: false });
  }
  // Doca da Aurora-1: proa e motores ao fundo (-z)
  const ship = new THREE.Group();
  ship.position.set(0, 0, -62);
  g.add(ship);
  addMesh(ship, new THREE.CylinderGeometry(8.5, 10.5, 18, 12), hull, [0, 8.4, 0], { rot: [Math.PI / 2, 0, 0] });
  addMesh(ship, new THREE.ConeGeometry(8.5, 10, 12), hullLight, [0, 8.4, 14], { rot: [Math.PI / 2, 0, 0] });
  addMesh(ship, GEO.box, hullLight, [0, 12.4, -2], { scale: [11, 0.8, 12] });
  addMesh(ship, GEO.box, deckDark, [0, 8.4, 1], { scale: [12.5, 1.1, 6] });
  addMesh(ship, GEO.box, amber, [0, 8.4, 17.2], { scale: [4.4, 0.7, 0.2], cast: false, receive: false });
  for (const sx of [-4.8, 4.8]) {
    addMesh(ship, new THREE.CylinderGeometry(2.1, 2.6, 4.2, 12), deckDark, [sx, 5.8, -9.5], { rot: [Math.PI / 2, 0, 0] });
    addMesh(ship, new THREE.CylinderGeometry(1.5, 1.5, 0.5, 12), cyan, [sx, 5.8, -11.7], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
  }

  // Propulsores da Aurora-1 (4 pods ao redor do hangar)
  const enginePositions = [
    [36, 0],
    [0, 36],
    [-36, 0],
    [0, -36],
  ];
  const engineGlows = [];
  for (let i = 0; i < enginePositions.length; i++) {
    const [x, z] = enginePositions[i];
    const pod = new THREE.Group();
    pod.position.set(x, 0, z);
    pod.rotation.y = Math.atan2(-x, -z);
    g.add(pod);
    addMesh(pod, new THREE.CylinderGeometry(2.3, 2.9, 3.6, 8), hull, [0, 1.85, 0]);
    addMesh(pod, new THREE.CylinderGeometry(1.5, 2.0, 1.6, 10), deckDark, [0, 4.4, 0]);
    addMesh(pod, new THREE.TorusGeometry(2.35, 0.13, 6, 24), cyan, [0, 2.4, 0], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
    const jet = addMesh(pod, new THREE.CylinderGeometry(1.1, 1.4, 1.4, 10), i % 2 ? amber : cyan, [0, 5.7, 0], { cast: false, receive: false });
    engineGlows.push(jet);
    colliders.addCylinder({ x, z, r: 2.55, baseY: -1, top: 5.4, tag: 'world', env: 'ship' });
  }

  // Contêineres de carga (cobertura)
  const crateMat = [rust, hullLight, standard(0x3c6b6a, { roughness: 0.6, metalness: 0.45 })];
  const crateSpots = [
    [-19, 8, 0.2, 4.2, 2.5, 3.0],
    [20, 6, -0.3, 4.6, 2.8, 3.2],
    [-15, -16, 0.45, 3.8, 2.3, 3.0],
    [17, -18, -0.2, 4.2, 2.6, 3.4],
    [-46, 24, 0.6, 5.2, 2.8, 3.0],
    [47, -21, -0.5, 4.8, 2.4, 3.2],
    [24, 45, 0.15, 4.4, 2.6, 3.0],
    [-33, -44, -0.35, 4.6, 2.8, 3.2],
  ];
  for (let i = 0; i < crateSpots.length; i++) {
    const [x, z, rot, w, h, d] = crateSpots[i];
    const mat = crateMat[i % crateMat.length];
    addMesh(g, GEO.box, mat, [x, h / 2, z], { rot: [0, rot, 0], scale: [w, h, d] });
    addMesh(g, GEO.box, deckDark, [x, h + 0.08, z], { rot: [0, rot, 0], scale: [w * 1.04, 0.16, d * 1.04], cast: false });
    addMesh(g, GEO.box, i % 3 === 0 ? amber : cyan, [x, h * 0.62, z], {
      rot: [0, rot, 0],
      scale: [w * 0.42, 0.1, d + 0.08],
      cast: false,
      receive: false,
    });
    colliders.addBox({ x, z, hx: w / 2, hz: d / 2, rot, baseY: -1, top: h + 0.15, tag: 'world', env: 'ship' });
  }

  // Luzes de advertência no piso
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.3;
    addMesh(g, GEO.box, i % 2 ? amber : cyan, [Math.cos(a) * 16, 0.06, Math.sin(a) * 16], {
      rot: [0, -a, 0],
      scale: [1.1, 0.06, 0.22],
      cast: false,
      receive: false,
    });
  }
  const pointLights = [];
  if (rich) {
    const l1 = new THREE.PointLight(0x7fe9ff, 55, 55, 2);
    l1.position.set(0, 10, 0);
    g.add(l1);
    pointLights.push({ light: l1, base: 55, phase: 0 });
    const l2 = new THREE.PointLight(0xffa652, 42, 45, 2);
    l2.position.set(0, 9, 34);
    g.add(l2);
    pointLights.push({ light: l2, base: 42, phase: 1.3 });
  }

  const zones = [
    { x: 0, z: 0, r: 12 },
    { x: 36, z: 0, r: 6 },
    { x: 0, z: 36, r: 6 },
    { x: -36, z: 0, r: 6 },
    { x: 0, z: -36, r: 6 },
    { x: 0, z: -62, r: 11 },
  ];

  return {
    id: 'ship',
    group: g,
    zones,
    update(dt, time) {
      coreOrb.rotation.y = time * 0.8;
      coreOrb.position.y = 3.35 + Math.sin(time * 2.1) * 0.16;
      for (let i = 0; i < engineGlows.length; i++) {
        const m = engineGlows[i];
        m.scale.set(0.24 + Math.sin(time * 3 + i) * 0.02, 1.4, 0.24 + Math.sin(time * 3 + i) * 0.02);
      }
      for (const p of pointLights) {
        p.light.intensity = p.base + Math.sin(time * 1.8 + p.phase) * 8;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Órbita de Xanthos / Estação Alba
// ---------------------------------------------------------------------------
function buildOrbit(scene, colliders, quality) {
  const rng = seededRng(8821);
  const rich = quality.mountains >= 20;
  const g = new THREE.Group();
  g.name = 'ambiente-orbita';
  g.visible = false;
  scene.add(g);

  const deck = standard(0x1a2638, { roughness: 0.48, metalness: 0.76 });
  const deckDark = standard(0x0e1624, { roughness: 0.58, metalness: 0.7 });
  const metal = standard(0x3a4d66, { roughness: 0.42, metalness: 0.78 });
  const metalLight = standard(0x7186a0, { roughness: 0.38, metalness: 0.75 });
  const violet = standard(0x5b3d7d, { roughness: 0.5, metalness: 0.55 });
  const cyan = glow(0x76e9ff);
  const violetGlow = glow(0xc58bff);
  const amber = glow(0xffb45e);
  const ringMat = glow(0x9d8bff, 0.3);

  // Plataforma orbital
  addMesh(g, new THREE.CylinderGeometry(ARENA_RADIUS + 7, ARENA_RADIUS + 5, 1.0, 32), deck, [0, -0.5, 0], { cast: false });
  addMesh(g, new THREE.CylinderGeometry(ARENA_RADIUS + 3, ARENA_RADIUS + 3.2, 0.22, 32), deckDark, [0, 0.1, 0], { cast: false });
  // Borda luminosa
  addMesh(g, new THREE.TorusGeometry(ARENA_RADIUS + 2.4, 0.16, 6, 96), violetGlow, [0, 0.34, 0], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
  addMesh(g, GEO.ringFlat, ringMat, [0, 0.03, 0], { scale: ARENA_RADIUS - 2, cast: false, receive: false });
  for (const [r, mat] of [
    [12, cyan],
    [34, violetGlow],
    [55, cyan],
  ]) {
    addMesh(g, new THREE.TorusGeometry(r, 0.045, 5, 84), mat, [0, 0.05, 0], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
  }
  // Segmentos do piso
  const segCount = rich ? 16 : 10;
  for (let i = 0; i < segCount; i++) {
    const a = (i / segCount) * TAU;
    addMesh(g, GEO.box, i % 2 ? deckDark : metal, [Math.cos(a) * 40, 0.04, Math.sin(a) * 40], {
      rot: [0, -a, 0],
      scale: [1.1, 0.06, 30],
      cast: false,
    });
  }

  // Farol da Estação Alba (centro)
  addMesh(g, new THREE.CylinderGeometry(4.4, 5.2, 0.7, 16), deckDark, [0, 0.35, 0], { cast: false });
  addMesh(g, new THREE.CylinderGeometry(2.4, 3.2, 4.2, 12), metal, [0, 2.7, 0]);
  addMesh(g, new THREE.CylinderGeometry(1.5, 2.2, 5.4, 12), metalLight, [0, 7.2, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.55, 0.85, 7.5, 10), metal, [0, 13.4, 0]);
  addMesh(g, new THREE.TorusGeometry(2.65, 0.13, 6, 28), cyan, [0, 4.6, 0], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
  addMesh(g, new THREE.TorusGeometry(1.75, 0.1, 6, 28), violetGlow, [0, 9.1, 0], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
  const beacon = new THREE.Group();
  beacon.position.set(0, 17.4, 0);
  g.add(beacon);
  addMesh(beacon, GEO.octa, violetGlow, [0, 0, 0], { scale: [0.85, 1.25, 0.85], cast: false, receive: false });
  addMesh(beacon, new THREE.TorusGeometry(1.15, 0.08, 5, 28), cyan, [0, 0, 0], { rot: [0, 0, 0], cast: false, receive: false });
  const beamMat = glow(0xc9a5ff, 0.14);
  const beam = addMesh(beacon, new THREE.ConeGeometry(3.6, 14, 16, 1, true), beamMat, [0, 4.5, 0], {
    rot: [Math.PI / 2, 0, 0],
    cast: false,
    receive: false,
  });
  colliders.addCylinder({ x: 0, z: 0, r: 4.7, baseY: -1, top: 4.7, tag: 'world', env: 'orbit' });
  colliders.addCylinder({ x: 0, z: 0, r: 2.4, baseY: 4.7, top: 17, tag: 'world', env: 'orbit' });

  // Pilares de energia
  const pylonAngles = [Math.PI / 6, (5 * Math.PI) / 6, (7 * Math.PI) / 6, (11 * Math.PI) / 6];
  const pylonLights = [];
  for (let i = 0; i < pylonAngles.length; i++) {
    const a = pylonAngles[i];
    const x = Math.cos(a) * 42;
    const z = Math.sin(a) * 42;
    const col = i % 2 ? cyan : violetGlow;
    addMesh(g, new THREE.CylinderGeometry(1.9, 2.4, 1.2, 8), deckDark, [x, 0.6, z]);
    addMesh(g, new THREE.CylinderGeometry(0.85, 1.15, 7.4, 8), metal, [x, 4.4, z]);
    addMesh(g, new THREE.TorusGeometry(1.05, 0.11, 5, 22), col, [x, 4.2, z], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
    const crystal = addMesh(g, GEO.octa, col, [x, 9.45, z], { scale: [0.85, 1.6, 0.85], cast: false, receive: false });
    pylonLights.push(crystal);
    colliders.addCylinder({ x, z, r: 2.15, baseY: -1, top: 8.4, tag: 'world', env: 'orbit' });
  }

  // Módulos da estação e painéis solares
  const panelMat = standard(0x1d3560, { roughness: 0.3, metalness: 0.55, emissive: 0x122c60, emissiveIntensity: 0.6 });
  const panelGlow = glow(0x6fa8ff, 0.2);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const x = Math.cos(a) * 63;
    const z = Math.sin(a) * 63;
    const mod = new THREE.Group();
    mod.position.set(x, 0, z);
    mod.rotation.y = Math.atan2(-x, -z);
    g.add(mod);
    addMesh(mod, GEO.box, metal, [0, 3.2, 0], { scale: [15, 6.4, 8.5] });
    addMesh(mod, GEO.box, deckDark, [0, 6.7, 0], { scale: [16, 0.7, 9.6] });
    addMesh(mod, GEO.box, amber, [0, 3.8, 4.36], { scale: [5.5, 0.5, 0.16], cast: false, receive: false });
    addMesh(mod, GEO.box, panelMat, [0, 8.1, 0], { scale: [17, 0.22, 6.4] });
    addMesh(mod, GEO.box, panelGlow, [0, 8.28, 0], { scale: [17.4, 0.08, 0.5], cast: false, receive: false });
    colliders.addBox({ x, z, hx: 7.5, hz: 4.25, rot: mod.rotation.y, baseY: -1, top: 6.6, tag: 'world', env: 'orbit' });
  }
  // Antenas / detritos médios com colisão
  const debrisSpots = [
    [-20, 14, 2.2],
    [22, 12, 2.6],
    [-24, -17, 2.4],
    [19, -22, 2.0],
    [-48, -36, 2.8],
    [49, 34, 2.5],
  ];
  for (let i = 0; i < debrisSpots.length; i++) {
    const [x, z, s] = debrisSpots[i];
    const rockMat = standard(i % 2 ? 0x4a4f68 : 0x3b3a55, { roughness: 0.92, metalness: 0.1, flatShading: true });
    addMesh(g, GEO.ico, rockMat, [x, s * 0.82, z], { scale: [s * 1.5, s * 1.15, s * 1.35], rot: [rng() * 3, rng() * 3, rng() * 3] });
    addMesh(g, new THREE.TorusGeometry(s * 0.95, 0.06, 5, 20), i % 2 ? amber : cyan, [x, s * 0.85, z], {
      rot: [rng() * 2, rng() * 2, rng() * 2],
      cast: false,
      receive: false,
    });
    colliders.addCylinder({ x, z, r: s * 0.95, baseY: -1, top: s * 1.5, tag: 'world', env: 'orbit' });
  }

  // Detritos flutuantes distantes (fora da área jogável) e planeta ao fundo
  const debrisGroup = new THREE.Group();
  g.add(debrisGroup);
  const debrisCount = rich ? 30 : 16;
  for (let i = 0; i < debrisCount; i++) {
    const a = rng() * TAU;
    const r = 84 + rng() * 42;
    const s = 1 + rng() * 4.2;
    const rock = standard(rng() > 0.5 ? 0x40425c : 0x2e3048, { roughness: 0.95, metalness: 0.08, flatShading: true, fog: false });
    const mesh = addMesh(debrisGroup, GEO.ico, rock, [Math.cos(a) * r, -10 + rng() * 34, Math.sin(a) * r], {
      scale: [s, s * (0.7 + rng() * 0.5), s],
      rot: [rng() * 3, rng() * 3, rng() * 3],
      cast: false,
      receive: false,
    });
    mesh.userData.spin = (rng() - 0.5) * 0.16;
    mesh.userData.drift = (rng() - 0.5) * 0.22;
  }
  // Planeta distante
  const planetMat = standard(0x315b8a, { roughness: 0.85, metalness: 0.05, emissive: 0x0c1b33, emissiveIntensity: 0.8, fog: false });
  const planet = addMesh(g, new THREE.SphereGeometry(34, 28, 20), planetMat, [-150, 28, -190], { cast: false, receive: false });
  addMesh(g, new THREE.TorusGeometry(46, 3.8, 8, 48), standard(0x7d7fb5, { roughness: 0.8, metalness: 0.1, transparent: true, opacity: 0.55, fog: false }), [-150, 28, -190], {
    rot: [0.55, 0.2, 0.25],
    cast: false,
    receive: false,
  });
  const moon = addMesh(g, new THREE.SphereGeometry(8, 18, 12), standard(0x777b93, { roughness: 0.95, metalness: 0.02, fog: false }), [120, 44, -170], {
    cast: false,
    receive: false,
  });

  const zones = [
    { x: 0, z: 0, r: 12 },
    { x: 36.4, z: 21, r: 7 },
    { x: -36.4, z: 21, r: 7 },
    { x: -36.4, z: -21, r: 7 },
    { x: 36.4, z: -21, r: 7 },
  ];

  return {
    id: 'orbit',
    group: g,
    zones,
    update(dt, time) {
      beacon.rotation.y = time * 0.45;
      beam.rotation.x = Math.PI / 2;
      beam.material.opacity = 0.11 + Math.sin(time * 2.2) * 0.035;
      for (let i = 0; i < pylonLights.length; i++) {
        const c = pylonLights[i];
        c.position.y = 9.45 + Math.sin(time * 1.8 + i * 1.3) * 0.22;
        c.rotation.y = time * (0.7 + i * 0.1);
      }
      for (const m of debrisGroup.children) {
        m.rotation.x += m.userData.spin * dt;
        m.rotation.y += m.userData.spin * 0.7 * dt;
        m.position.y += Math.sin(time * 0.3 + m.position.x * 0.05) * m.userData.drift * dt;
      }
      planet.rotation.y = time * 0.012;
      moon.rotation.y = time * 0.02;
    },
  };
}

// ---------------------------------------------------------------------------
// Colmeia de Nyx
// ---------------------------------------------------------------------------
function buildHive(scene, colliders, quality) {
  const rng = seededRng(6653);
  const rich = quality.mountains >= 20;
  const g = new THREE.Group();
  g.name = 'ambiente-colmeia';
  g.visible = false;
  scene.add(g);

  const flesh = standard(0x2a1236, { roughness: 0.82, metalness: 0.12, emissive: 0x1b0526, emissiveIntensity: 0.6 });
  const fleshDark = standard(0x170a22, { roughness: 0.88, metalness: 0.08, emissive: 0x12041c, emissiveIntensity: 0.5 });
  const chitin = standard(0x4a2260, { roughness: 0.58, metalness: 0.3, emissive: 0x230a33, emissiveIntensity: 0.55 });
  const bone = standard(0x9b8bb0, { roughness: 0.7, metalness: 0.15, flatShading: true });
  const magenta = glow(0xff4fd8);
  const acid = glow(0xa8ff62);
  const magentaSoft = glow(0xff4fd8, 0.2);
  const acidSoft = glow(0x9dff57, 0.16);

  // Piso orgânico
  addMesh(g, new THREE.CylinderGeometry(ARENA_RADIUS + 6, ARENA_RADIUS + 7, 1.0, 48), fleshDark, [0, -0.5, 0], { cast: false });
  addMesh(g, new THREE.CylinderGeometry(ARENA_RADIUS - 2, ARENA_RADIUS - 1, 0.12, 48), flesh, [0, 0.05, 0], { cast: false });
  // Veias radiais brilhantes
  const veinCount = rich ? 18 : 12;
  for (let i = 0; i < veinCount; i++) {
    const a = (i / veinCount) * TAU + 0.15;
    const r = 36;
    addMesh(g, GEO.box, i % 3 === 0 ? acidSoft : magentaSoft, [Math.cos(a) * r, 0.13, Math.sin(a) * r], {
      rot: [0, -a, 0],
      scale: [50, 0.04, 0.22 + (i % 4) * 0.05],
      cast: false,
      receive: false,
    });
  }
  // Anéis de carne
  for (const [r, tube, mat] of [
    [15, 0.55, chitin],
    [32, 0.42, flesh],
    [55, 0.5, chitin],
  ]) {
    addMesh(g, new THREE.TorusGeometry(r, tube, 6, 64), mat, [0, 0.32, 0], { rot: [Math.PI / 2, 0, 0], cast: false });
  }
  for (const r of [24, 44, 66]) {
    addMesh(g, new THREE.TorusGeometry(r, 0.055, 4, 76), r === 44 ? acid : magenta, [0, 0.28, 0], { rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
  }

  // Coração da Colmeia (centro)
  const heart = new THREE.Group();
  heart.position.set(0, 2.8, 0);
  g.add(heart);
  const heartCore = addMesh(heart, GEO.ico, magenta, [0, 0.2, 0], { scale: [2.5, 2.2, 2.5], cast: false, receive: false });
  addMesh(heart, new THREE.TorusGeometry(3.2, 0.45, 6, 30), flesh, [0, -0.3, 0], { rot: [Math.PI / 2, 0, 0] });
  const petals = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const p = addMesh(heart, GEO.cone, chitin, [Math.cos(a) * 2.6, -0.6, Math.sin(a) * 2.6], {
      scale: [1.25, 3.8, 1.25],
      rot: [Math.PI + Math.sin(a) * 0.35, a, Math.cos(a) * 0.35],
    });
    petals.push(p);
  }
  addMesh(g, new THREE.CylinderGeometry(3.4, 4.6, 1.0, 16), fleshDark, [0, 0.5, 0], { cast: false });
  colliders.addCylinder({ x: 0, z: 0, r: 3.5, baseY: -1, top: 4.1, tag: 'world', env: 'hive' });

  // Pilares / casulos com colisão
  const podAngles = [0.35, 1.45, 2.45, 3.55, 4.55, 5.5];
  const pods = [];
  for (let i = 0; i < podAngles.length; i++) {
    const a = podAngles[i];
    const r = 37;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const pod = new THREE.Group();
    pod.position.set(x, 0, z);
    g.add(pod);
    addMesh(pod, GEO.ico, chitin, [0, 2.3, 0], { scale: [5.0, 5.6, 4.6], rot: [0, rng() * 3, 0] });
    addMesh(pod, GEO.ico, i % 2 ? acid : magenta, [0, 1.6, 0], { scale: [2.5, 2.2, 2.5], cast: false, receive: false });
    addMesh(pod, GEO.cone, bone, [0, 6.2, 0], { scale: [1.1, 3.2, 1.1] });
    addMesh(pod, GEO.cone, bone, [0.65, 5.6, 0.2], { scale: [0.6, 2.1, 0.6], rot: [0, 0, -0.4] });
    addMesh(pod, GEO.cone, bone, [-0.65, 5.6, -0.2], { scale: [0.6, 2.1, 0.6], rot: [0, 0, 0.4] });
    pods.push({ pod, baseY: 0, phase: i * 1.3 });
    colliders.addCylinder({ x, z, r: 2.9, baseY: -1, top: 4.8, tag: 'world', env: 'hive' });
  }

  // Costelas / arcos orgânicos no perímetro
  const ribCount = rich ? 20 : 12;
  const ribR = ARENA_RADIUS + 1;
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * TAU;
    const x = Math.cos(a) * ribR;
    const z = Math.sin(a) * ribR;
    const h = 15 + (i % 4) * 3.2;
    addMesh(g, GEO.cone5, i % 3 === 0 ? chitin : flesh, [x, h * 0.5, z], {
      rot: [Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28],
      scale: [4.6, h, 4.6],
      cast: false,
    });
    if (rich || i % 2 === 0) {
      addMesh(g, GEO.sphere, i % 2 ? acid : magenta, [Math.cos(a) * (ribR - 4), 2.2 + (i % 3), Math.sin(a) * (ribR - 4)], {
        scale: [1.15, 1.35, 1.15],
        cast: false,
        receive: false,
      });
    }
  }
  // Sacos de esporos colados nas costelas
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.4;
    const r = 61;
    addMesh(g, GEO.sphere, i % 2 ? chitin : flesh, [Math.cos(a) * r, 3.4 + (i % 3) * 1.4, Math.sin(a) * r], {
      scale: [5.4, 4.2, 5.4],
      cast: false,
    });
  }
  // Arcos de carne sobre o perímetro
  for (let i = 0; i < (rich ? 6 : 4); i++) {
    const a = (i / (rich ? 6 : 4)) * Math.PI;
    addMesh(g, new THREE.TorusGeometry(ARENA_RADIUS - 2, 1.1, 6, 14, Math.PI), fleshDark, [0, 0.2, 0], {
      rot: [0, a, 0],
      cast: false,
    });
  }

  // Esporos flutuantes
  const sporeCount = rich ? 190 : 100;
  const sporeGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(sporeCount * 3);
  const phases = new Float32Array(sporeCount);
  for (let i = 0; i < sporeCount; i++) {
    const a = rng() * TAU;
    const r = 6 + rng() * 62;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 1.2 + rng() * 13;
    pos[i * 3 + 2] = Math.sin(a) * r;
    phases[i] = rng() * TAU;
  }
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sporeMat = new THREE.PointsMaterial({
    color: 0xff88e4,
    size: 0.34,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    toneMapped: false,
    fog: false,
  });
  const spores = new THREE.Points(sporeGeo, sporeMat);
  spores.frustumCulled = false;
  g.add(spores);
  const spores2 = spores.clone();
  spores2.material = sporeMat.clone();
  spores2.material.color.setHex(0x9dff57);
  spores2.material.size = 0.22;
  spores2.material.opacity = 0.55;
  spores2.rotation.y = Math.PI / 2;
  g.add(spores2);

  // Cúpula de carne distante
  addMesh(g, new THREE.SphereGeometry(96, 24, 12, 0, TAU, 0, Math.PI * 0.45), standard(0x1b0a26, { roughness: 0.95, metalness: 0.05, side: THREE.BackSide, fog: false }), [0, -6, 0], {
    cast: false,
    receive: false,
  });

  const light = new THREE.PointLight(0xff4fd8, 60, 60, 2);
  light.position.set(0, 6, 0);
  g.add(light);

  const zones = [
    { x: 0, z: 0, r: 11 },
    { x: Math.cos(0.35) * 37, z: Math.sin(0.35) * 37, r: 6 },
    { x: Math.cos(2.45) * 37, z: Math.sin(2.45) * 37, r: 6 },
    { x: Math.cos(4.55) * 37, z: Math.sin(4.55) * 37, r: 6 },
  ];

  return {
    id: 'hive',
    group: g,
    zones,
    update(dt, time) {
      const pulse = 1 + Math.sin(time * 2.6) * 0.09;
      heartCore.scale.set(2.5 * pulse, 2.2 * pulse, 2.5 * pulse);
      heart.rotation.y = time * 0.18;
      for (let i = 0; i < petals.length; i++) {
        petals[i].rotation.z = Math.cos((i / 6) * TAU) * 0.35 + Math.sin(time * 1.4 + i) * 0.06;
      }
      for (const p of pods) {
        p.pod.position.y = Math.sin(time * 1.25 + p.phase) * 0.16;
      }
      spores.rotation.y = time * 0.035;
      spores2.rotation.y = -time * 0.028;
      spores.position.y = Math.sin(time * 0.7) * 0.35;
      spores2.position.y = Math.cos(time * 0.55) * 0.4;
      light.intensity = 54 + Math.sin(time * 2.6) * 12;
    },
  };
}

export function createEnvironments(scene, colliders, qualityName = 'alta') {
  const quality = QUALITY_PRESETS[qualityName] || QUALITY_PRESETS.alta;
  const prevDefault = colliders.defaultEnv;
  const result = {};

  const builders = { ship: buildShip, orbit: buildOrbit, hive: buildHive };
  for (const [id, build] of Object.entries(builders)) {
    colliders.defaultEnv = id;
    result[id] = build(scene, colliders, quality);
    colliders.defaultEnv = prevDefault;
  }
  return result;
}
