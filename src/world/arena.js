// Construção da arena "Vale Setentrião": relevo, estruturas, cobertura, iluminação e céu.
import * as THREE from '../../vendor/three.module.min.js';
import { terrainHeight, createTerrain, scatterFrostDetails, addReactorGroundLines, setGroundOverride } from './terrain.js';
import { createSky, Snowfall } from './sky.js';
import { createEnvironments } from './environments.js';
import { ARENA_RADIUS, QUALITY_PRESETS } from '../config.js';
import { seededRandom, rand, TAU, clamp } from '../utils.js';

const PALETTE = {
  hull: 0x263a4c,
  hullDark: 0x142230,
  hullLight: 0x405b70,
  concrete: 0x7b8b94,
  concreteDark: 0x4a5a64,
  rust: 0xa9552d,
  ember: 0xff9b4a,
  brass: 0xc79345,
  ice: 0x8fdcf2,
  snow: 0xe2f1fa,
  cyan: 0x7cecff,
  violet: 0xa68bff,
  rock: 0x40596c,
};

function standard(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.62,
    metalness: opts.metalness ?? 0.28,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    flatShading: opts.flatShading ?? false,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

function glowMat(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    toneMapped: false,
    blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: opacity >= 1,
    fog: false,
  });
}

function localToWorld(cx, cz, lx, lz, rot) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c };
}

function addMesh(parent, geo, material, pos, opts = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
  if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.receive ?? true;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Reator Aurora (marco central)
// ---------------------------------------------------------------------------
function buildReactor(ctx) {
  const { worldGroup, colliders, animations } = ctx;
  const g = new THREE.Group();
  g.name = 'Reator Aurora';
  const baseY = terrainHeight(0, 0);
  g.position.set(0, baseY, 0);
  worldGroup.add(g);

  const metal = standard(PALETTE.hull, { roughness: 0.45, metalness: 0.72 });
  const dark = standard(PALETTE.hullDark, { roughness: 0.5, metalness: 0.6 });
  const lightPlate = standard(0x9fb4c2, { roughness: 0.35, metalness: 0.65 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xaef4ff,
    emissive: 0x42d9ff,
    emissiveIntensity: 3.2,
    roughness: 0.15,
    metalness: 0.1,
  });
  const cyanGlow = glowMat(0x86efff);
  const softGlow = glowMat(0x55dcff, 0.32);

  // Plataforma octogonal
  const platform = addMesh(g, new THREE.CylinderGeometry(5.7, 6.0, 0.5, 8), dark, [0, 0.2, 0]);
  platform.rotation.y = Math.PI / 8;
  const platformRim = addMesh(g, new THREE.TorusGeometry(5.25, 0.1, 6, 32), cyanGlow, [0, 0.49, 0], { rot: [Math.PI / 2, 0, 0], cast: false });
  void platformRim;

  // Base do reator
  addMesh(g, new THREE.CylinderGeometry(2.65, 3.25, 1.9, 8), metal, [0, 1.35, 0]);
  addMesh(g, new THREE.CylinderGeometry(2.0, 2.55, 2.6, 12), dark, [0, 3.3, 0]);
  // Faixas luminosas
  addMesh(g, new THREE.TorusGeometry(2.58, 0.085, 6, 32), cyanGlow, [0, 2.25, 0], { rot: [Math.PI / 2, 0, 0], cast: false });
  addMesh(g, new THREE.TorusGeometry(2.25, 0.075, 6, 32), cyanGlow, [0, 4.25, 0], { rot: [Math.PI / 2, 0, 0], cast: false });

  // Núcleo de energia
  addMesh(g, new THREE.CylinderGeometry(0.62, 0.78, 9.6, 12), coreMat, [0, 8.9, 0], { cast: false });
  addMesh(g, new THREE.CylinderGeometry(1.15, 1.15, 11.4, 12, 1, true), softGlow, [0, 9.2, 0], { cast: false, receive: false });

  // Anéis giratórios
  const rings = [];
  const ringConfigs = [
    { r: 2.3, tube: 0.14, y: 6.2, speed: 0.35, tilt: 0.35 },
    { r: 2.85, tube: 0.11, y: 8.7, speed: -0.26, tilt: -0.28 },
    { r: 2.05, tube: 0.12, y: 11.2, speed: 0.45, tilt: 0.5 },
  ];
  for (const cfg of ringConfigs) {
    const ring = addMesh(g, new THREE.TorusGeometry(cfg.r, cfg.tube, 8, 48), cyanGlow, [0, cfg.y, 0], { cast: false, receive: false });
    ring.rotation.x = Math.PI / 2 + cfg.tilt;
    // Pequenos emissores nos anéis
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      const nub = addMesh(g, new THREE.BoxGeometry(0.34, 0.34, 0.56), lightPlate, [Math.cos(a) * cfg.r, 0, Math.sin(a) * cfg.r], { cast: false });
      nub.rotation.y = -a;
      ring.add(nub);
    }
    rings.push({ ring, cfg });
  }

  // Topo / emissor
  addMesh(g, new THREE.CylinderGeometry(1.5, 2.1, 1.4, 8), metal, [0, 13.9, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.95, 1.35, 1.2, 16), lightPlate, [0, 15.1, 0]);
  const antenna = addMesh(g, new THREE.CylinderGeometry(0.07, 0.14, 6.0, 6), metal, [0, 18.4, 0]);
  void antenna;
  addMesh(g, new THREE.OctahedronGeometry(0.42, 0), cyanGlow, [0, 21.4, 0], { cast: false });
  addMesh(g, new THREE.SphereGeometry(0.28, 12, 10), coreMat, [0, 18.2, 0], { cast: false });
  addMesh(g, new THREE.SphereGeometry(0.2, 10, 8), coreMat, [0, 15.2, 0], { cast: false });

  // Feixe vertical
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x6fe8ff,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
  const beam = addMesh(g, new THREE.CylinderGeometry(0.34, 1.1, 190, 12, 1, true), beamMat, [0, 113, 0], { cast: false, receive: false });
  const beamInnerMat = beamMat.clone();
  beamInnerMat.opacity = 0.5;
  addMesh(g, new THREE.CylinderGeometry(0.08, 0.26, 190, 8, 1, true), beamInnerMat, [0, 113, 0], { cast: false, receive: false });

  // Quatro âncoras ao redor
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const ax = Math.cos(a) * 8.4;
    const az = Math.sin(a) * 8.4;
    const anchor = new THREE.Group();
    anchor.position.set(ax, terrainHeight(ax, az) - baseY - 0.15, az);
    anchor.rotation.y = -a;
    g.add(anchor);
    addMesh(anchor, new THREE.BoxGeometry(0.95, 3.3, 0.95), metal, [0, 1.5, 0]);
    addMesh(anchor, new THREE.BoxGeometry(1.35, 0.3, 1.35), lightPlate, [0, 0.2, 0]);
    addMesh(anchor, new THREE.BoxGeometry(0.6, 0.2, 1.6), cyanGlow, [0, 2.85, 0.35], { cast: false });
    addMesh(anchor, new THREE.BoxGeometry(0.12, 2.4, 0.12), cyanGlow, [0, 2.2, -0.5], { cast: false });
    const world = localToWorld(0, 0, ax, az, 0);
    colliders.addCylinder({ x: world.x, z: world.z, r: 0.62, baseY: baseY - 1, top: baseY + 2.75, tag: 'world' });
  }

  // Colisores do reator
  colliders.addCylinder({ x: 0, z: 0, r: 5.7, baseY: baseY - 2, top: baseY + 0.42, tag: 'world' });
  colliders.addCylinder({ x: 0, z: 0, r: 3.0, baseY: baseY, top: baseY + 14.4, tag: 'world' });

  // Luz principal do reator
  const light = new THREE.PointLight(0x5fdcff, 260, 46, 2);
  light.position.set(0, 8.5, 0);
  g.add(light);
  const baseLight = new THREE.PointLight(0x6fe8ff, 90, 20, 2);
  baseLight.position.set(0, 1.8, 0);
  g.add(baseLight);

  // Partículas ascendentes de energia
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * TAU;
    const r = 0.8 + Math.random() * 2.2;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = Math.random() * 15;
    motePos[i * 3 + 2] = Math.sin(a) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: 0x9ff4ff,
      size: 0.22,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  g.add(motes);

  animations.push((dt, time) => {
    for (const { ring, cfg } of rings) ring.rotation.z += cfg.speed * dt;
    beam.rotation.y = time * 0.25;
    const mp = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      mp[i * 3 + 1] += dt * (1.8 + (i % 5) * 0.35);
      if (mp[i * 3 + 1] > 15) mp[i * 3 + 1] = 0.3;
      const a = time * 0.4 + i;
      mp[i * 3] += Math.cos(a) * dt * 0.12;
      mp[i * 3 + 2] += Math.sin(a) * dt * 0.12;
    }
    moteGeo.attributes.position.needsUpdate = true;
    light.intensity = 240 + Math.sin(time * 2.1) * 30;
  });

  return { group: g, baseY };
}

// ---------------------------------------------------------------------------
// Cargueiro Boreal (nordeste) — destroços que servem de cobertura
// ---------------------------------------------------------------------------
function buildWreck(ctx) {
  const g = new THREE.Group();
  const cx = 31;
  const cz = -21;
  const rot = -0.52;
  const baseY = terrainHeight(cx, cz) - 0.55;
  g.position.set(cx, baseY, cz);
  g.rotation.y = rot;
  ctx.worldGroup.add(g);

  const hull = standard(0x30495c, { roughness: 0.52, metalness: 0.62 });
  const hullDark = standard(0x1a2b3a, { roughness: 0.6, metalness: 0.55 });
  const plate = standard(0x9aa9b1, { roughness: 0.45, metalness: 0.6 });
  const orange = standard(PALETTE.rust, { roughness: 0.6, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x16384c, emissive: 0x2b8fb0, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.6 });
  const ember = glowMat(0xffa24d);
  const cyan = glowMat(0x7cecff);

  // Fuselagem principal tombada
  addMesh(g, new THREE.BoxGeometry(4.2, 2.7, 10.8), hull, [0, 2.05, 0]);
  addMesh(g, new THREE.BoxGeometry(4.5, 0.4, 8.4), plate, [0, 3.45, 0.8]);
  addMesh(g, new THREE.BoxGeometry(4.24, 0.36, 9.8), orange, [0, 2.4, 0.2]);
  addMesh(g, new THREE.BoxGeometry(4.3, 0.3, 1.0), hullDark, [0, 1.2, 4.5]);
  // Cabine / bico
  const nose = addMesh(g, new THREE.CylinderGeometry(1.35, 2.0, 3.4, 4), hull, [0, 1.65, -6.6], { rot: [Math.PI / 2, 0, Math.PI / 4] });
  void nose;
  addMesh(g, new THREE.BoxGeometry(2.1, 0.16, 1.8), glass, [0, 2.55, -6.3], { rot: [-0.38, 0, 0], cast: false });
  addMesh(g, new THREE.BoxGeometry(1.6, 0.1, 0.2), ember, [0, 2.1, -8.1], { cast: false });
  // Asa esquerda caída + asa direita quebrada
  const wingL = addMesh(g, new THREE.BoxGeometry(7.2, 0.38, 3.5), hull, [-5.3, 1.15, 0.5], { rot: [0.06, 0.08, -0.2] });
  void wingL;
  addMesh(g, new THREE.BoxGeometry(6.2, 0.32, 2.5), plate, [-5.0, 1.42, 0.4], { rot: [0.06, 0.08, -0.2] });
  addMesh(g, new THREE.BoxGeometry(0.45, 0.5, 3.2), orange, [-2.2, 1.2, 0.5]);
  addMesh(g, new THREE.BoxGeometry(2.6, 0.4, 2.8), hull, [3.25, 1.75, 0.6], { rot: [0.08, -0.12, 0.42] });
  // Cauda
  addMesh(g, new THREE.BoxGeometry(0.42, 3.6, 2.6), hull, [0, 4.3, 4.9], { rot: [-0.25, 0, 0] });
  addMesh(g, new THREE.BoxGeometry(4.6, 0.32, 1.7), hullDark, [0, 3.8, 4.8]);
  addMesh(g, new THREE.BoxGeometry(0.5, 0.35, 2.2), orange, [0, 5.9, 5.25], { rot: [-0.25, 0, 0] });
  // Turbinas com brasa
  for (const sx of [-2.25, 2.25]) {
    addMesh(g, new THREE.CylinderGeometry(0.95, 1.05, 3.0, 12), hullDark, [sx, 2.15, 4.3], { rot: [Math.PI / 2, 0, 0] });
    addMesh(g, new THREE.TorusGeometry(0.86, 0.16, 8, 20), plate, [sx, 2.15, 5.75]);
    addMesh(g, new THREE.CircleGeometry(0.7, 16), ember, [sx, 2.15, 5.82], { cast: false, receive: false });
  }
  // Trem de pouso e destroços
  addMesh(g, new THREE.BoxGeometry(0.5, 1.6, 0.5), hullDark, [-2.9, 0.4, -2.6], { rot: [0.2, 0, 0.45] });
  addMesh(g, new THREE.DodecahedronGeometry(1.1, 0), standard(PALETTE.rock, { flatShading: true }), [-8.4, 0.25, 2.6], { scale: [1.4, 0.8, 1.1] });
  addMesh(g, new THREE.DodecahedronGeometry(0.8, 0), standard(PALETTE.rock, { flatShading: true }), [3.7, 0.2, -3.2]);

  // Luzes de emergência
  const fireLight = new THREE.PointLight(0xff8a3c, 95, 24, 2);
  fireLight.position.set(0, 3.2, 6.4);
  g.add(fireLight);
  const cockpitLight = new THREE.PointLight(0x5fd8ff, 30, 10, 2);
  cockpitLight.position.set(0, 2.5, -7);
  g.add(cockpitLight);

  // Faíscas / brasas
  const sparkCount = 26;
  const sg = new THREE.BufferGeometry();
  const sp = new Float32Array(sparkCount * 3);
  const sv = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    sp[i * 3] = rand(-1.8, 1.8);
    sp[i * 3 + 1] = rand(0.2, 3.8);
    sp[i * 3 + 2] = rand(3.5, 6.8);
    sv[i] = rand(0.6, 1.8);
  }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(
    sg,
    new THREE.PointsMaterial({ color: 0xffb066, size: 0.16, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  g.add(sparks);

  ctx.animations.push((dt, time) => {
    const arr = sg.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      arr[i * 3 + 1] += dt * sv[i];
      arr[i * 3] += Math.sin(time * 2.0 + i) * dt * 0.25;
      if (arr[i * 3 + 1] > 4.4) {
        arr[i * 3 + 1] = 0.3;
        arr[i * 3] = rand(-1.6, 1.6);
        arr[i * 3 + 2] = rand(3.8, 6.6);
      }
    }
    sg.attributes.position.needsUpdate = true;
    fireLight.intensity = 82 + Math.sin(time * 11) * 9 + Math.sin(time * 17.3) * 6;
  });

  // Colisores (mundo)
  const w = (lx, lz) => localToWorld(cx, cz, lx, lz, rot);
  let p = w(0, 0.2);
  ctx.colliders.addBox({ x: p.x, z: p.z, hx: 2.2, hz: 6.2, rot, baseY: baseY - 2, top: baseY + 3.7, tag: 'world' });
  p = w(-5.4, 0.6);
  ctx.colliders.addBox({ x: p.x, z: p.z, hx: 3.7, hz: 1.8, rot, baseY: baseY - 3, top: baseY + 1.9, tag: 'world' });
  p = w(3.35, 0.6);
  ctx.colliders.addBox({ x: p.x, z: p.z, hx: 1.4, hz: 1.5, rot, baseY: baseY - 2, top: baseY + 2.15, tag: 'world' });
  // Caixas de carga próximas
  for (const crate of [
    { lx: 5.6, lz: -4.2, s: 1.25, color: 0xa46033 },
    { lx: 6.2, lz: -1.3, s: 1.0, color: 0x4c7688 },
    { lx: -5.6, lz: 5.0, s: 1.1, color: 0x54707d },
  ]) {
    const wp = w(crate.lx, crate.lz);
    const gy = terrainHeight(wp.x, wp.z);
    const crateGroup = new THREE.Group();
    crateGroup.position.set(wp.x, gy, wp.z);
    crateGroup.rotation.y = rot + crate.lx * 0.15;
    ctx.worldGroup.add(crateGroup);
    addMesh(crateGroup, new THREE.BoxGeometry(crate.s, crate.s, crate.s), standard(crate.color, { roughness: 0.7, metalness: 0.35 }), [0, crate.s / 2, 0]);
    addMesh(crateGroup, new THREE.BoxGeometry(crate.s + 0.06, 0.1, crate.s + 0.06), standard(PALETTE.snow, { roughness: 0.9, metalness: 0 }), [0, crate.s + 0.04, 0]);
    addMesh(crateGroup, new THREE.BoxGeometry(crate.s + 0.08, 0.1, crate.s + 0.08), standard(PALETTE.hullDark), [0, crate.s * 0.6, 0]);
    ctx.colliders.addBox({ x: wp.x, z: wp.z, hx: crate.s / 2, hz: crate.s / 2, rot: crateGroup.rotation.y, baseY: gy - 1, top: gy + crate.s + 0.08, tag: 'world' });
  }
  // Colisor do nariz
  p = w(0, -6.5);
  ctx.colliders.addBox({ x: p.x, z: p.z, hx: 1.7, hz: 2.0, rot, baseY: baseY - 2, top: baseY + 3.1, tag: 'world' });

  return { group: g, baseY, zone: { x: cx, z: cz, r: 13 } };
}

// ---------------------------------------------------------------------------
// Posto 07 (sudoeste) — bunker aberto com cobertura
// ---------------------------------------------------------------------------
function buildOutpost(ctx) {
  const cx = -35;
  const cz = 29;
  const rot = 0.34;
  const baseY = terrainHeight(cx, cz) - 0.25;
  const g = new THREE.Group();
  g.position.set(cx, baseY, cz);
  g.rotation.y = rot;
  ctx.worldGroup.add(g);

  const wallMat = standard(PALETTE.concrete, { roughness: 0.88, metalness: 0.06 });
  const wallDark = standard(PALETTE.concreteDark, { roughness: 0.9, metalness: 0.05 });
  const metal = standard(PALETTE.hull, { roughness: 0.5, metalness: 0.6 });
  const ember = glowMat(0xffa24d);
  const cyan = glowMat(0x7cecff);

  // Fundação (topo em y=0.35) — afunda na colina
  ctx.colliders.addBox({ x: cx, z: cz, hx: 4.6, hz: 4.1, rot, baseY: baseY - 2, top: baseY + 0.35, tag: 'world', blocksShots: false });
  addMesh(g, new THREE.BoxGeometry(9.2, 1.6, 8.2), wallDark, [0, -0.45, 0]);
  addMesh(g, new THREE.BoxGeometry(9.2, 0.12, 8.2), standard(0x8797a0, { roughness: 0.8 }), [0, 0.36, 0]);
  addMesh(g, new THREE.BoxGeometry(3.4, 0.16, 1.8), cyan, [0, 0.43, 4.15], { cast: false });

  const H = 3.1;
  const wallY = 0.35 + H / 2;
  const addWall = (lx, lz, w, d, h = H, mat = wallMat) => {
    addMesh(g, new THREE.BoxGeometry(w, h, d), mat, [lx, 0.35 + h / 2, lz]);
    const p = localToWorld(cx, cz, lx, lz, rot);
    ctx.colliders.addBox({ x: p.x, z: p.z, hx: w / 2, hz: d / 2, rot, baseY, top: baseY + 0.35 + h, tag: 'world' });
  };
  // Parede traseira e laterais
  addWall(0, -3.75, 8.9, 0.5);
  addWall(-4.2, 0, 0.5, 7.5);
  addWall(4.2, 0, 0.5, 7.5);
  // Frente com vão de entrada (centro)
  addWall(-2.95, 3.75, 2.95, 0.5);
  addWall(2.95, 3.75, 2.95, 0.5);
  // Detalhes: faixas de perigo e ameias
  for (const sx of [-3.6, 3.6]) {
    addMesh(g, new THREE.BoxGeometry(1.2, 0.5, 0.6), wallDark, [sx, 0.35 + H + 0.2, 3.75]);
  }
  addMesh(g, new THREE.BoxGeometry(1.3, 0.95, 0.06), standard(PALETTE.rust, { roughness: 0.7 }), [-2.95, 1.6, 4.03]);
  addMesh(g, new THREE.BoxGeometry(1.3, 0.95, 0.06), standard(PALETTE.rust, { roughness: 0.7 }), [2.95, 1.6, 4.03]);
  addMesh(g, new THREE.BoxGeometry(0.07, 0.18, 0.5), ember, [-1.48, 2.9, 4.02], { cast: false });
  addMesh(g, new THREE.BoxGeometry(0.07, 0.18, 0.5), ember, [1.48, 2.9, 4.02], { cast: false });

  // Telhado parcial (deixa o céu visível na entrada)
  addMesh(g, new THREE.BoxGeometry(9.4, 0.32, 8.4), metal, [0, 0.35 + H + 0.26, 0]);
  addMesh(g, new THREE.BoxGeometry(6.4, 0.07, 5.2), standard(0x2e495c, { roughness: 0.55, metalness: 0.5 }), [0, 0.35 + H + 0.46, -0.8]);
  // Claraboia luminosa
  addMesh(g, new THREE.BoxGeometry(0.55, 0.05, 3.6), glowMat(0x9feeff, 0.65), [2.9, 0.35 + H + 0.1, 0], { cast: false });
  // Painéis solares inclinados
  for (const sx of [-2.2, 2.2]) {
    const panel = addMesh(g, new THREE.BoxGeometry(3.0, 0.08, 1.9), standard(0x1e3a58, { roughness: 0.3, metalness: 0.65, emissive: 0x0c2c4a, emissiveIntensity: 0.6 }), [sx, 0.35 + H + 0.75, -1.6]);
    panel.rotation.x = -0.3;
    addMesh(g, new THREE.BoxGeometry(0.12, 0.55, 0.12), wallDark, [sx, 0.35 + H + 0.56, -1.6]);
  }
  // Antena
  addMesh(g, new THREE.CylinderGeometry(0.06, 0.1, 5.2, 6), metal, [3.7, 0.35 + H + 2.8, -3.3]);
  addMesh(g, new THREE.BoxGeometry(0.9, 0.1, 0.1), metal, [3.7, 0.35 + H + 4.1, -3.3]);
  addMesh(g, new THREE.OctahedronGeometry(0.2, 0), ember, [3.7, 0.35 + H + 5.5, -3.3], { cast: false });

  // Interior: terminal, caixas, luz
  addMesh(g, new THREE.BoxGeometry(1.7, 1.15, 0.9), metal, [-2.4, 0.35 + 0.58, -2.6]);
  addMesh(g, new THREE.BoxGeometry(1.2, 0.5, 0.08), cyan, [-2.4, 0.35 + 0.82, -2.08], { rot: [-0.35, 0, 0], cast: false });
  const p1 = localToWorld(cx, cz, -2.4, -2.6, rot);
  ctx.colliders.addBox({ x: p1.x, z: p1.z, hx: 0.85, hz: 0.45, rot, baseY, top: baseY + 0.35 + 1.15, tag: 'world' });
  addMesh(g, new THREE.BoxGeometry(1.2, 1.1, 1.2), standard(0x3c6578, { roughness: 0.7 }), [2.4, 0.35 + 0.55, -2.6]);
  addMesh(g, new THREE.BoxGeometry(1.26, 0.09, 1.26), standard(PALETTE.snow, { roughness: 0.9 }), [2.4, 0.35 + 1.12, -2.6]);
  const p2 = localToWorld(cx, cz, 2.4, -2.6, rot);
  ctx.colliders.addBox({ x: p2.x, z: p2.z, hx: 0.6, hz: 0.6, rot, baseY, top: baseY + 0.35 + 1.18, tag: 'world' });

  // Luzes quentes internas
  const lamp = new THREE.PointLight(0xffa55a, 55, 14, 2);
  lamp.position.set(0, 0.35 + 2.65, 0.5);
  g.add(lamp);
  addMesh(g, new THREE.BoxGeometry(1.2, 0.08, 0.16), ember, [0, 0.35 + 2.86, 0.5], { cast: false });

  // Barricadas externas
  for (const [lx, lz, ry] of [
    [-6.2, 4.6, 0.2],
    [6.4, 3.5, -0.15],
  ]) {
    const wp = localToWorld(cx, cz, lx, lz, rot);
    addBarrier(ctx, wp.x, wp.z, rot + ry);
  }

  return { group: g, baseY, zone: { x: cx, z: cz, r: 11 } };
}

// ---------------------------------------------------------------------------
// Arco do Observatório (noroeste)
// ---------------------------------------------------------------------------
function buildObservatory(ctx) {
  const cx = -34;
  const cz = -30;
  const rot = 0.42;
  const baseY = terrainHeight(cx, cz) - 0.35;
  const g = new THREE.Group();
  g.position.set(cx, baseY, cz);
  g.rotation.y = rot;
  ctx.worldGroup.add(g);

  const stone = standard(0x627887, { roughness: 0.86, metalness: 0.08 });
  const stoneDark = standard(0x3f5362, { roughness: 0.9, metalness: 0.08 });
  const metal = standard(PALETTE.hull, { roughness: 0.45, metalness: 0.7 });
  const violet = glowMat(0xb09cff);
  const cyan = glowMat(0x7cecff);

  // Plataforma de pedra
  addMesh(g, new THREE.CylinderGeometry(7.4, 8.0, 1.2, 9), stoneDark, [0, -0.25, 0]);
  addMesh(g, new THREE.CylinderGeometry(6.2, 6.4, 0.2, 9), stone, [0, 0.4, 0]);

  // Dois pilares + arco
  for (const sx of [-3.1, 3.1]) {
    addMesh(g, new THREE.BoxGeometry(1.35, 6.8, 1.7), stone, [sx, 3.9, -0.8]);
    addMesh(g, new THREE.BoxGeometry(1.85, 0.55, 2.2), stoneDark, [sx, 0.75, -0.8]);
    addMesh(g, new THREE.BoxGeometry(1.75, 0.45, 2.05), stoneDark, [sx, 7.35, -0.8]);
    addMesh(g, new THREE.BoxGeometry(0.14, 3.2, 0.08), cyan, [sx, 4.1, 0.06], { cast: false });
    const p = localToWorld(cx, cz, sx, -0.8, rot);
    const gy = terrainHeight(p.x, p.z);
    ctx.colliders.addBox({ x: p.x, z: p.z, hx: 0.95, hz: 1.05, rot, baseY: gy - 2, top: baseY + 7.6, tag: 'world' });
  }
  addMesh(g, new THREE.BoxGeometry(8.4, 1.2, 1.9), stone, [0, 8.0, -0.8]);
  addMesh(g, new THREE.BoxGeometry(6.4, 0.32, 1.4), metal, [0, 8.75, -0.8]);
  // Anel de sensor suspenso
  const sensor = addMesh(g, new THREE.TorusGeometry(1.7, 0.13, 8, 36), violet, [0, 5.4, -0.8], { cast: false });
  sensor.rotation.y = 0;
  addMesh(g, new THREE.OctahedronGeometry(0.62, 0), new THREE.MeshStandardMaterial({ color: 0xd3c6ff, emissive: 0x7c5cff, emissiveIntensity: 2.4, roughness: 0.2 }), [0, 5.4, -0.8], { cast: false });
  // Muralhas baixas laterais
  addMesh(g, new THREE.BoxGeometry(0.8, 1.5, 4.2), stoneDark, [-4.3, 1.25, 3.2]);
  addMesh(g, new THREE.BoxGeometry(0.8, 1.5, 4.2), stoneDark, [4.3, 1.25, 3.2]);
  for (const sx of [-4.3, 4.3]) {
    const p = localToWorld(cx, cz, sx, 3.2, rot);
    const gy = terrainHeight(p.x, p.z);
    ctx.colliders.addBox({ x: p.x, z: p.z, hx: 0.45, hz: 2.1, rot, baseY: gy - 2, top: gy + 1.25, tag: 'world' });
  }
  // Monólitos decorativos
  for (let i = 0; i < 5; i++) {
    const a = -0.7 + i * 0.35;
    const px = Math.sin(a) * 6.4;
    const pz = Math.cos(a) * 5.6 + 1.0;
    const h = 2.2 + (i % 3) * 0.8;
    const stoneMat = i % 2 === 0 ? stone : stoneDark;
    addMesh(g, new THREE.BoxGeometry(0.75, h, 0.55), stoneMat, [px, 0.6 + h / 2 - 0.3, pz], { rot: [0.06, a * 0.5, (i - 2) * 0.04] });
  }
  // Feixe de varredura
  const light = new THREE.PointLight(0x9b86ff, 45, 16, 2);
  light.position.set(0, 5.4, -0.8);
  g.add(light);
  addMesh(g, new THREE.CylinderGeometry(0.05, 0.05, 5.2, 5), violet, [0, 5.4, -0.8], { cast: false });
  void light;

  ctx.animations.push((dt, time) => {
    sensor.rotation.z += dt * 0.35;
    sensor.position.y = 5.4 + Math.sin(time * 1.2) * 0.14;
  });

  return { group: g, baseY, zone: { x: cx, z: cz, r: 11 } };
}

// ---------------------------------------------------------------------------
// Coberturas espalhadas
// ---------------------------------------------------------------------------
function addBarrier(ctx, x, z, rot = 0, addCollider = true) {
  const baseY = terrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, baseY - 0.12, z);
  g.rotation.y = rot;
  ctx.worldGroup.add(g);
  const conc = standard(PALETTE.concrete, { roughness: 0.9, metalness: 0.04 });
  const dark = standard(PALETTE.concreteDark, { roughness: 0.92, metalness: 0.04 });
  addMesh(g, new THREE.BoxGeometry(2.3, 0.95, 0.55), conc, [0, 0.55, 0]);
  addMesh(g, new THREE.BoxGeometry(2.3, 0.22, 0.34), dark, [0, 0.12, 0]);
  addMesh(g, new THREE.BoxGeometry(2.36, 0.12, 0.62), standard(PALETTE.snow, { roughness: 0.95, metalness: 0 }), [0, 1.06, 0]);
  addMesh(g, new THREE.BoxGeometry(0.55, 0.22, 0.6), standard(PALETTE.rust, { roughness: 0.75 }), [-0.6, 0.68, 0]);
  addMesh(g, new THREE.BoxGeometry(0.55, 0.22, 0.6), standard(PALETTE.rust, { roughness: 0.75 }), [0.6, 0.68, 0]);
  if (addCollider) ctx.colliders.addBox({ x, z, hx: 1.16, hz: 0.3, rot, baseY: baseY - 1, top: baseY + 0.9, tag: 'world' });
}

function addContainer(ctx, x, z, rot, color = 0x395f75) {
  const baseY = terrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, baseY - 0.1, z);
  g.rotation.y = rot;
  ctx.worldGroup.add(g);
  const body = standard(color, { roughness: 0.68, metalness: 0.4 });
  const trim = standard(PALETTE.hullDark, { roughness: 0.6, metalness: 0.45 });
  addMesh(g, new THREE.BoxGeometry(3.0, 1.45, 1.65), body, [0, 0.78, 0]);
  for (let i = -1; i <= 1; i++) addMesh(g, new THREE.BoxGeometry(0.1, 1.5, 1.72), trim, [i * 1.0, 0.78, 0]);
  addMesh(g, new THREE.BoxGeometry(3.08, 0.12, 1.72), trim, [0, 1.52, 0]);
  addMesh(g, new THREE.BoxGeometry(3.02, 0.11, 1.68), standard(PALETTE.snow, { roughness: 0.95, metalness: 0 }), [0, 1.62, 0]);
  addMesh(g, new THREE.BoxGeometry(0.7, 0.32, 0.04), standard(PALETTE.rust, { roughness: 0.7 }), [0.7, 1.05, 0.84]);
  ctx.colliders.addBox({ x, z, hx: 1.52, hz: 0.83, rot, baseY: baseY - 1, top: baseY + 1.55, tag: 'world' });
}

function addIceCrystals(ctx, x, z, scale = 1) {
  const baseY = terrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, baseY - 0.15, z);
  ctx.worldGroup.add(g);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x7cd4f0,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82,
    emissive: 0x1a7ea0,
    emissiveIntensity: 0.55,
    flatShading: true,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  const matLight = mat.clone();
  matLight.color.set(0xbfeeff);
  matLight.opacity = 0.78;
  const shards = [
    { x: 0, z: 0, h: 4.2, r: 0.78, rx: 0.06, rz: 0.08 },
    { x: 0.85, z: 0.2, h: 2.9, r: 0.55, rx: 0.2, rz: -0.38 },
    { x: -0.78, z: 0.3, h: 3.2, r: 0.6, rx: -0.18, rz: 0.32 },
    { x: 0.25, z: 0.78, h: 2.2, r: 0.46, rx: 0.36, rz: 0.1 },
    { x: -0.35, z: -0.72, h: 2.6, r: 0.5, rx: -0.3, rz: -0.15 },
  ];
  shards.forEach((s, i) => {
    const h = s.h * scale;
    const geo = new THREE.ConeGeometry(s.r * scale, h, 5, 2);
    // Desloca vértices para um cristal facetado assimétrico
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const vy = pos.getY(v) / h;
      const wobble = 1 + (Math.sin(v * 7.3 + i * 2.1) * 0.14 + Math.cos(v * 3.1) * 0.08) * (0.4 - vy);
      pos.setX(v, pos.getX(v) * wobble);
      pos.setZ(v, pos.getZ(v) * wobble);
    }
    geo.computeVertexNormals();
    const m = addMesh(g, geo, i % 2 ? matLight : mat, [s.x * scale, h / 2, s.z * scale], { rot: [s.rx, i * 0.9, s.rz] });
    m.castShadow = true;
  });
  const light = new THREE.PointLight(0x5fdcff, 14 * scale, 7, 2);
  light.position.set(0, 1.3, 0);
  g.add(light);
  ctx.colliders.addCylinder({ x, z, r: 1.05 * scale, baseY: baseY - 1, top: baseY + 2.7 * scale, tag: 'world' });
}

function addBoulder(ctx, x, z, scale = 1) {
  const baseY = terrainHeight(x, z);
  const rng = seededRandom(Math.floor(x * 91 + z * 17 + 5000));
  const rockMat = standard(PALETTE.rock, { roughness: 0.9, metalness: 0.05, flatShading: true });
  const snowMat = standard(PALETTE.snow, { roughness: 0.95, metalness: 0 });
  const rock = addMesh(ctx.worldGroup, new THREE.DodecahedronGeometry(1.25 * scale, 0), rockMat, [x, baseY + 0.65 * scale, z], {
    scale: [1 + rng() * 0.4, 0.85 + rng() * 0.3, 1 + rng() * 0.3],
  });
  rock.rotation.set(rng() * 0.6, rng() * TAU, rng() * 0.6);
  const cap = addMesh(ctx.worldGroup, new THREE.DodecahedronGeometry(0.75 * scale, 0), snowMat, [x - 0.1, baseY + 1.42 * scale, z + 0.05], {
    scale: [1.35, 0.34, 1.15],
  });
  cap.rotation.y = rng() * TAU;
  ctx.colliders.addCylinder({ x, z, r: 1.1 * scale, baseY: baseY - 1, top: baseY + 1.55 * scale, tag: 'world' });
}

function addFrozenPine(ctx, x, z, scale = 1) {
  const baseY = terrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, baseY - 0.1, z);
  g.rotation.y = rand(0, TAU);
  ctx.worldGroup.add(g);
  const trunk = standard(0x2f3e4c, { roughness: 0.95, metalness: 0 });
  const needles = standard(0x1a4254, { roughness: 0.92, metalness: 0, flatShading: true });
  const needlesDark = standard(0x123445, { roughness: 0.95, metalness: 0, flatShading: true });
  const snow = standard(0xdcf0fb, { roughness: 0.95, metalness: 0 });
  addMesh(g, new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 2.0 * scale, 6), trunk, [0, 1.0 * scale, 0]);
  const tiers = [
    { y: 2.3, r: 1.55, h: 2.3, mat: needlesDark },
    { y: 3.55, r: 1.25, h: 2.2, mat: needles },
    { y: 4.7, r: 0.95, h: 2.0, mat: needles },
    { y: 5.75, r: 0.58, h: 1.6, mat: needlesDark },
  ];
  for (const t of tiers) {
    addMesh(g, new THREE.ConeGeometry(t.r * scale, t.h * scale, 7), t.mat, [0, t.y * scale, 0]);
    const cap = addMesh(g, new THREE.ConeGeometry(t.r * 0.72 * scale, t.h * 0.55 * scale, 7), snow, [0, (t.y + t.h * 0.22) * scale, 0], { cast: false });
    cap.rotation.y = 0.4;
  }
  ctx.colliders.addCylinder({ x, z, r: 0.36 * scale, baseY: baseY - 1, top: baseY + 2.6 * scale, tag: 'world' });
}

function scatterCover(ctx, zones) {
  const rng = seededRandom(1987);
  const placed = [];
  const isFree = (x, z, clearance) => {
    if (Math.hypot(x, z) > ARENA_RADIUS - 12) return false;
    for (const zn of zones) if (Math.hypot(x - zn.x, z - zn.z) < zn.r + clearance * 0.5) return false;
    for (const p of placed) if (Math.hypot(x - p.x, z - p.z) < clearance + p.r) return false;
    // Evita sobrepor colisores existentes
    if (ctx.colliders.overlapAt(x, z, clearance + 0.6, -100, 0, 'enemy')) return false;
    return true;
  };

  // Coberturas principais, posicionadas para criar rotas e linhas de visão interessantes.
  const covers = [
    { kind: 'container', x: -13, z: 17, rot: 0.35, color: 0x395f75 },
    { kind: 'container', x: 15, z: 21, rot: -0.4, color: 0x8a4b2e },
    { kind: 'container', x: -20, z: -9, rot: 0.9, color: 0x43677a },
    { kind: 'container', x: 19, z: -8, rot: 0.2, color: 0x7a4f33 },
    { kind: 'barrier', x: -6, z: 25, rot: 0.15 },
    { kind: 'barrier', x: 7, z: 29, rot: -0.25 },
    { kind: 'barrier', x: 24, z: 7, rot: 1.2 },
    { kind: 'barrier', x: -25, z: 10, rot: -0.95 },
    { kind: 'barrier', x: -12, z: 38, rot: 1.45 },
    { kind: 'barrier', x: 14, z: 42, rot: -1.35 },
    { kind: 'crystals', x: 9, z: -14, scale: 1.0 },
    { kind: 'crystals', x: -11, z: -19, scale: 1.15 },
    { kind: 'crystals', x: 45, z: 6, scale: 1.3 },
    { kind: 'crystals', x: -48, z: -6, scale: 1.25 },
    { kind: 'crystals', x: 20, z: 50, scale: 0.95 },
    { kind: 'boulder', x: 25, z: -4, scale: 1.15 },
    { kind: 'boulder', x: -24, z: -18, scale: 1.0 },
    { kind: 'boulder', x: -19, z: 44, scale: 1.25 },
    { kind: 'boulder', x: 44, z: 20, scale: 1.1 },
    { kind: 'boulder', x: 5, z: -27, scale: 1.0 },
    { kind: 'boulder', x: -7, z: 43, scale: 0.9 },
  ];
  for (const c of covers) {
    if (c.kind === 'container') addContainer(ctx, c.x, c.z, c.rot, c.color);
    else if (c.kind === 'barrier') addBarrier(ctx, c.x, c.z, c.rot);
    else if (c.kind === 'crystals') addIceCrystals(ctx, c.x, c.z, c.scale);
    else if (c.kind === 'boulder') addBoulder(ctx, c.x, c.z, c.scale);
    placed.push({ x: c.x, z: c.z, r: 3.2 });
  }

  // Árvores congeladas: mais densas nas bordas, algumas dentro da arena.
  let trees = 0;
  let tries = 0;
  while (trees < 34 && tries < 400) {
    tries++;
    const ang = rng() * TAU;
    const rad = 24 + rng() * 40;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (!isFree(x, z, 2.6)) continue;
    addFrozenPine(ctx, x, z, 0.8 + rng() * 0.6);
    placed.push({ x, z, r: 1.6 });
    trees++;
  }

  // Rochas e cristais extras de menor porte
  for (let i = 0; i < 8; i++) {
    let tries2 = 0;
    while (tries2++ < 60) {
      const ang = rng() * TAU;
      const rad = 18 + rng() * 42;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (!isFree(x, z, 3.0)) continue;
      if (rng() > 0.45) addIceCrystals(ctx, x, z, 0.65 + rng() * 0.25);
      else addBoulder(ctx, x, z, 0.7 + rng() * 0.25);
      placed.push({ x, z, r: 2.2 });
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Montanhas distantes
// ---------------------------------------------------------------------------
function buildMountains(scene, count, rng) {
  const group = new THREE.Group();
  group.name = 'montanhas';
  const rockMat = standard(0x2b465d, { roughness: 0.95, metalness: 0, flatShading: true });
  const snowMat = standard(0xb9d6e7, { roughness: 0.95, metalness: 0, flatShading: true });
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * TAU + (rng() - 0.5) * 0.2;
    const rad = 108 + rng() * 40;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const height = 44 + rng() * 42;
    const width = 26 + rng() * 26;
    const base = terrainHeight(x, z) - 8;
    const geo = new THREE.ConeGeometry(width, height, 6 + Math.floor(rng() * 2), 2);
    // Perturba o cone para um pico irregular
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v);
      const py = pos.getY(v);
      const pz = pos.getZ(v);
      if (Math.abs(py) < height * 0.45) {
        const w = 0.78 + rng() * 0.44;
        pos.setX(v, px * w + (rng() - 0.5) * width * 0.16);
        pos.setZ(v, pz * w + (rng() - 0.5) * width * 0.16);
      }
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rockMat);
    m.position.set(x, base + height / 2, z);
    m.rotation.y = rng() * TAU;
    group.add(m);

    const capH = height * 0.34;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(width * 0.36, capH, 6), snowMat);
    cap.position.set(x, base + height - capH / 2 + 0.3, z);
    cap.rotation.y = m.rotation.y;
    group.add(cap);
  }
  scene.add(group);
  return group;
}

// ---------------------------------------------------------------------------
// Entrada principal
// ---------------------------------------------------------------------------
export function createArena(scene, colliders, qualityName = 'alta') {
  const quality = QUALITY_PRESETS[qualityName] || QUALITY_PRESETS.alta;
  const rng = seededRandom(20260214);
  const worldGroup = new THREE.Group();
  worldGroup.name = 'mundo';
  scene.add(worldGroup);

  const ctx = { scene, worldGroup, colliders, animations: [] };

  // Céu + neve
  const sky = createSky();
  scene.add(sky.mesh);
  const snow = new Snowfall(scene, quality.snow);

  // Terreno
  const terrain = createTerrain(quality);
  scene.add(terrain);

  // Estruturas
  const reactor = buildReactor(ctx);
  const wreck = buildWreck(ctx);
  const outpost = buildOutpost(ctx);
  const observatory = buildObservatory(ctx);

  const zones = [
    { x: 0, z: 0, r: 14 },
    { x: 0, z: 17, r: 8 },
    wreck.zone,
    outpost.zone,
    observatory.zone,
  ];
  scatterCover(ctx, zones);

  scatterFrostDetails(worldGroup, colliders);
  addReactorGroundLines(worldGroup);

  // Montanhas ao redor
  const mountains = buildMountains(scene, quality.mountains, rng);

  // Ambientes adicionais da campanha (hangar, órbita e colmeia)
  const environments = createEnvironments(scene, colliders, qualityName);

  // Cristais congelados decorativos no aro externo (fora da área jogável) — só no Vale
  for (let i = 0; i < 18; i++) {
    const a = rng() * TAU;
    const r = ARENA_RADIUS + 2 + rng() * 10;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const g = new THREE.Group();
    g.position.set(x, terrainHeight(x, z) - 0.5, z);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x8ad8ef, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.72, flatShading: true, emissive: 0x1c6e8c, emissiveIntensity: 0.4 });
    const h = 4 + rng() * 6;
    addMesh(g, new THREE.ConeGeometry(0.7 + rng() * 0.7, h, 5), mat, [0, h / 2, 0], { rot: [(rng() - 0.5) * 0.4, rng() * 3, (rng() - 0.5) * 0.4], cast: false });
    addMesh(g, new THREE.ConeGeometry(0.5 + rng() * 0.4, h * 0.7, 5), mat, [0.9, h * 0.33, 0.2], { rot: [0.2, rng() * 3, -0.35], cast: false });
    worldGroup.add(g);
  }

  const ATMOSPHERE = {
    vale: { vale: true, sky: true, snow: true, horizon: 0x1b4258, zenith: 0x030913, fog: 0x18384c, fogDensity: 0.0047 },
    ship: { vale: false, sky: false, snow: false, horizon: 0x0b1624, zenith: 0x03070d, fog: 0x0c1722, fogDensity: 0.0068 },
    orbit: { vale: false, sky: true, snow: false, horizon: 0x141a3e, zenith: 0x01020a, fog: 0x070b18, fogDensity: 0.0016 },
    hive: { vale: false, sky: true, snow: false, horizon: 0x3a1550, zenith: 0x0a0314, fog: 0x170923, fogDensity: 0.0072 },
  };
  const valeZones = zones;
  let currentEnv = 'vale';

  function update(dt, time, cameraPos, wind = 0) {
    if (currentEnv === 'vale') {
      for (let i = 0; i < ctx.animations.length; i++) ctx.animations[i](dt, time);
    } else if (environments[currentEnv]) {
      environments[currentEnv].update(dt, time);
    }
    if (sky.mesh.visible) {
      sky.uniforms.uTime.value = time;
      sky.mesh.position.copy(cameraPos);
    }
    if (snow.group.visible) snow.update(dt, cameraPos, time, wind);
  }

  const arena = {
    group: worldGroup,
    terrain,
    sky,
    snow,
    reactor,
    wreck,
    outpost,
    observatory,
    mountains,
    colliders,
    zones: valeZones,
    environments,
    env: 'vale',
    update,
    quality,
    setEnvironment(name) {
      const id = ATMOSPHERE[name] ? name : 'vale';
      const atm = ATMOSPHERE[id];
      currentEnv = id;
      const isVale = atm.vale;
      worldGroup.visible = isVale;
      terrain.visible = isVale;
      mountains.visible = isVale;
      sky.mesh.visible = atm.sky;
      snow.group.visible = atm.snow;
      for (const [key, env] of Object.entries(environments)) env.group.visible = key === id;
      sky.uniforms.uHorizon.value.setHex(atm.horizon);
      sky.uniforms.uZenith.value.setHex(atm.zenith);
      if (scene.fog) {
        scene.fog.color.setHex(atm.fog);
        scene.fog.density = atm.fogDensity;
      }
      setGroundOverride(isVale ? null : () => 0);
      colliders.setActiveEnv(id);
      arena.zones = isVale ? valeZones : environments[id]?.zones || [];
      arena.env = id;
      arena.snowVisible = Boolean(atm.snow);
    },
  };
  arena.setEnvironment('vale');
  return arena;
}
