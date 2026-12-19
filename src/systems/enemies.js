// Inimigos do Degelo: modelos procedurais, IA, projéteis, meteoros, telegrafias e chefe.
import * as THREE from '../../vendor/three.module.min.js';
import { ENEMIES, ENEMY_CAP, ARENA_RADIUS } from '../config.js';
import { terrainHeight } from '../world/terrain.js';
import { clamp, rand, angleDelta } from '../utils.js';

// ---------------------------------------------------------------------------
// Geometrias e materiais compartilhados
// ---------------------------------------------------------------------------
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 10, 8),
  ico: new THREE.IcosahedronGeometry(0.5, 0),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  cone: new THREE.ConeGeometry(0.5, 1, 6),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cylTaper: new THREE.CylinderGeometry(0.34, 0.5, 1, 8),
  torus: new THREE.TorusGeometry(0.5, 0.06, 5, 20),
  dodeca: new THREE.DodecahedronGeometry(0.5, 0),
  tetra: new THREE.TetrahedronGeometry(0.5, 0),
};

const telegraphRingGeo = new THREE.RingGeometry(0.93, 1.0, 64);
telegraphRingGeo.rotateX(-Math.PI / 2);
const telegraphFillGeo = new THREE.CircleGeometry(1, 48);
telegraphFillGeo.rotateX(-Math.PI / 2);
const iceShellGeo = new THREE.IcosahedronGeometry(0.62, 1);

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _losDir = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _prev = new THREE.Vector3();

/** Cria um membro visual (malha) dentro de um grupo. */
function part(parent, geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(mesh);
  return mesh;
}

function makeMaterials(def) {
  const accent = new THREE.Color(def.uiColor);
  const bodyColor = new THREE.Color(0x243447).lerp(accent, 0.22);
  const darkColor = new THREE.Color(0x0b111b).lerp(accent, 0.1);
  const body = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.52,
    metalness: 0.48,
    flatShading: true,
    emissive: 0x1a8fc4,
    emissiveIntensity: 0,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: darkColor,
    roughness: 0.68,
    metalness: 0.38,
    flatShading: true,
    emissive: 0x1a8fc4,
    emissiveIntensity: 0,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent,
    roughness: 0.24,
    metalness: 0.2,
    flatShading: true,
    emissive: accent,
    emissiveIntensity: 2.4,
    toneMapped: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false, fog: false });
  return { body, dark, accent: accentMat, core: coreMat, baseBody: body.color.clone(), baseDark: dark.color.clone(), accentBase: accent.clone() };
}

// ---------------------------------------------------------------------------
// Modelos procedurais (origem nos pés, frente em +Z local)
// ---------------------------------------------------------------------------
function buildStalker(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  const body = part(core, GEO.octa, mt.body, [0, 1.05, 0], [0.72, 1.22, 0.9], [0.35, 0, 0]);
  part(core, GEO.octa, mt.accent, [0, 1.08, 0.3], [0.26, 0.42, 0.2], [0.3, 0, 0]);
  part(core, GEO.sphere, mt.body, [0, 0.6, -0.04], [0.56, 0.42, 0.6]);
  part(core, GEO.cone, mt.dark, [0, 1.1, -0.52], [0.2, 0.95, 0.2], [-1.15, 0, 0]);
  part(core, GEO.cone, mt.accent, [0, 1.24, -0.7], [0.1, 0.5, 0.1], [-1.3, 0, 0]);
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0.26);
  core.add(head);
  part(head, GEO.cone, mt.dark, [0, 0.02, 0.1], [0.36, 0.56, 0.36], [1.2, 0, 0]);
  part(head, GEO.sphere, mt.core, [0, 0.02, 0.14], [0.25, 0.065, 0.18]);
  part(head, GEO.cone, mt.accent, [-0.15, 0.14, -0.12], [0.08, 0.46, 0.08], [-0.72, 0, 0.38]);
  part(head, GEO.cone, mt.accent, [0.15, 0.14, -0.12], [0.08, 0.46, 0.08], [-0.72, 0, -0.38]);
  const armL = new THREE.Group();
  armL.position.set(-0.36, 1.24, 0.12);
  core.add(armL);
  part(armL, GEO.sphere, mt.body, [0, 0, 0], [0.32, 0.3, 0.32]);
  part(armL, GEO.cone, mt.accent, [-0.08, -0.28, 0.42], [0.12, 1.1, 0.07], [1.62, 0, 0.14]);
  part(armL, GEO.cone, mt.dark, [-0.05, -0.2, 0.32], [0.15, 0.85, 0.1], [1.55, 0, 0.16]);
  const armR = armL.clone();
  armR.position.x = 0.36;
  core.add(armR);
  return { group: g, parts: { core, body, head, armL, armR } };
}

function buildRanger(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  part(core, GEO.cone, mt.dark, [0, 0.62, 0], [0.78, 1.25, 0.78]);
  part(core, GEO.cyl, mt.body, [0, 1.25, 0], [0.64, 0.5, 0.5]);
  part(core, GEO.box, mt.body, [0, 1.55, 0], [0.62, 0.68, 0.42]);
  part(core, GEO.octa, mt.accent, [0, 1.48, 0.24], [0.2, 0.3, 0.14]);
  const head = new THREE.Group();
  head.position.set(0, 2.0, 0.02);
  core.add(head);
  part(head, GEO.cone, mt.dark, [0, 0.05, 0], [0.5, 0.62, 0.5], [-0.12, 0, 0]);
  part(head, GEO.sphere, mt.core, [0, -0.02, 0.17], [0.24, 0.09, 0.14]);
  part(head, GEO.cone, mt.accent, [0, 0.3, -0.12], [0.08, 0.42, 0.08], [-0.45, 0, 0]);
  // Ombreiras
  part(core, GEO.sphere, mt.body, [-0.52, 1.82, 0], [0.44, 0.36, 0.48]);
  part(core, GEO.sphere, mt.body, [0.52, 1.82, 0], [0.44, 0.36, 0.48]);
  part(core, GEO.cone, mt.accent, [-0.6, 2.02, 0], [0.1, 0.38, 0.1], [0, 0, 0.45]);
  part(core, GEO.cone, mt.accent, [0.6, 2.02, 0], [0.1, 0.38, 0.1], [0, 0, -0.45]);
  // Cajado (braço esquerdo)
  const staff = new THREE.Group();
  staff.position.set(-0.68, 1.28, 0.1);
  core.add(staff);
  part(staff, GEO.cyl, mt.dark, [0, 0.25, 0.12], [0.09, 2.3, 0.09], [0.32, 0, 0]);
  part(staff, GEO.torus, mt.accent, [0, 1.5, 0.48], [0.44, 0.44, 0.44], [0.32, 0, 0]);
  const orb = part(staff, GEO.octa, mt.core, [0, 1.5, 0.48], [0.28, 0.28, 0.28]);
  // Braço canhão (direito) apontando para frente
  const arm = new THREE.Group();
  arm.position.set(0.66, 1.55, 0.05);
  core.add(arm);
  part(arm, GEO.box, mt.body, [0, 0, 0.28], [0.26, 0.3, 0.72]);
  part(arm, GEO.cyl, mt.dark, [0, 0, 0.7], [0.34, 0.5, 0.34], [Math.PI / 2, 0, 0]);
  part(arm, GEO.torus, mt.accent, [0, 0, 0.92], [0.32, 0.32, 0.32], [0, 0, 0]);
  part(arm, GEO.sphere, mt.accent, [0, 0, 0.9], [0.16, 0.16, 0.2]);
  return { group: g, parts: { core, head, arm, staff, orb } };
}

function buildShaman(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  part(core, GEO.cone, mt.dark, [0, 0.75, 0], [1.05, 1.55, 1.05], [Math.PI, 0, 0]);
  part(core, GEO.octa, mt.body, [0, 1.45, 0], [0.92, 1.15, 0.86]);
  part(core, GEO.octa, mt.accent, [0, 1.5, 0.38], [0.24, 0.36, 0.16]);
  const head = new THREE.Group();
  head.position.set(0, 2.16, 0.04);
  core.add(head);
  part(head, GEO.cone, mt.dark, [0, 0.06, 0], [0.6, 0.72, 0.6], [-0.1, 0, 0]);
  part(head, GEO.sphere, mt.core, [0, -0.02, 0.2], [0.28, 0.08, 0.16]);
  // Braços/mangas
  part(core, GEO.cone, mt.body, [-0.66, 1.42, 0.12], [0.34, 0.95, 0.34], [0.2, 0, -0.85]);
  part(core, GEO.cone, mt.body, [0.66, 1.42, 0.12], [0.34, 0.95, 0.34], [0.2, 0, 0.85]);
  // Halo
  const halo = part(core, GEO.torus, mt.accent, [0, 2.32, -0.05], [1.1, 1.1, 1.1], [Math.PI / 2 - 0.25, 0, 0]);
  // Pedras orbitais
  const orbit = new THREE.Group();
  orbit.position.set(0, 1.7, 0);
  core.add(orbit);
  const stones = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const s = part(orbit, GEO.octa, mt.accent, [Math.cos(a) * 1.15, Math.sin(i * 1.7) * 0.35, Math.sin(a) * 1.15], [0.2, 0.3, 0.2], [i, i * 0.5, 0]);
    stones.push(s);
  }
  return { group: g, parts: { core, head, halo, orbit, stones } };
}

function buildBrute(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Pernas
  part(core, GEO.box, mt.dark, [-0.46, 0.58, 0], [0.56, 1.16, 0.72]);
  part(core, GEO.box, mt.dark, [0.46, 0.58, 0], [0.56, 1.16, 0.72]);
  part(core, GEO.box, mt.body, [-0.46, 0.2, 0.12], [0.68, 0.36, 0.95]);
  part(core, GEO.box, mt.body, [0.46, 0.2, 0.12], [0.68, 0.36, 0.95]);
  // Quadril e tronco
  part(core, GEO.box, mt.dark, [0, 1.18, 0], [1.2, 0.42, 0.76]);
  part(core, GEO.dodeca, mt.body, [0, 1.95, 0], [2.0, 1.6, 1.36]);
  part(core, GEO.box, mt.dark, [0, 2.02, 0.5], [1.15, 1.05, 0.36]);
  part(core, GEO.octa, mt.accent, [0, 2.06, 0.72], [0.4, 0.55, 0.22]);
  // Cabeça
  const head = new THREE.Group();
  head.position.set(0, 2.86, 0.16);
  core.add(head);
  part(head, GEO.dodeca, mt.body, [0, 0, 0], [0.68, 0.62, 0.66]);
  part(head, GEO.box, mt.core, [0, 0.02, 0.31], [0.4, 0.08, 0.08]);
  part(head, GEO.cone, mt.accent, [-0.32, 0.24, 0], [0.15, 0.55, 0.15], [0, 0, 0.55]);
  part(head, GEO.cone, mt.accent, [0.32, 0.24, 0], [0.15, 0.55, 0.15], [0, 0, -0.55]);
  // Braços gigantes (pivô nos ombros)
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.06, 2.36, 0);
    core.add(arm);
    part(arm, GEO.dodeca, mt.body, [side * 0.12, 0.02, 0], [0.86, 0.78, 0.86]);
    part(arm, GEO.box, mt.dark, [side * 0.18, -0.58, 0.1], [0.58, 1.05, 0.66], [0.12, 0, side * -0.08]);
    part(arm, GEO.dodeca, mt.body, [side * 0.2, -1.16, 0.18], [0.82, 0.78, 0.82]);
    part(arm, GEO.box, mt.accent, [side * 0.2, -1.16, 0.58], [0.36, 0.2, 0.12]);
    part(arm, GEO.cone, mt.accent, [side * 0.28, 0.1, 0.1], [0.16, 0.6, 0.16], [0.1, 0, side * -0.5]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  // Cristais dorsais
  const crystals = new THREE.Group();
  core.add(crystals);
  part(crystals, GEO.cone, mt.accent, [-0.5, 2.68, -0.62], [0.34, 1.25, 0.34], [-0.5, 0, 0.45]);
  part(crystals, GEO.cone, mt.accent, [0.5, 2.68, -0.62], [0.34, 1.25, 0.34], [-0.5, 0, -0.45]);
  part(crystals, GEO.cone, mt.accent, [0, 2.78, -0.78], [0.4, 1.5, 0.4], [-0.62, 0, 0]);
  return { group: g, parts: { core, head, armL, armR, crystals } };
}

function buildBoss(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Pernas
  const mkLeg = (side) => {
    part(core, GEO.box, mt.dark, [side * 0.78, 0.95, 0], [0.86, 1.9, 1.15]);
    part(core, GEO.box, mt.body, [side * 0.82, 0.32, 0.18], [1.05, 0.64, 1.65]);
    part(core, GEO.cone, mt.accent, [side * 0.82, 0.68, 0.82], [0.24, 0.58, 0.24], [1.1, 0, 0]);
    part(core, GEO.box, mt.dark, [side * 0.82, 1.45, 0.44], [0.7, 0.42, 0.42]);
  };
  mkLeg(-1);
  mkLeg(1);
  // Pélvis e torso colossal
  part(core, GEO.box, mt.dark, [0, 2.18, 0], [1.95, 0.72, 1.25]);
  part(core, GEO.dodeca, mt.body, [0, 3.65, 0], [3.25, 2.7, 2.1]);
  part(core, GEO.box, mt.dark, [0, 3.72, 0.84], [1.95, 1.75, 0.55]);
  part(core, GEO.box, mt.body, [0, 4.5, 0.72], [2.7, 0.46, 0.8]);
  part(core, GEO.box, mt.body, [-1.15, 3.42, 0.78], [0.52, 1.5, 0.5], [0, 0, 0.2]);
  part(core, GEO.box, mt.body, [1.15, 3.42, 0.78], [0.52, 1.5, 0.5], [0, 0, -0.2]);
  // Núcleo flamejante no peito
  const chestCore = part(core, GEO.octa, mt.accent, [0, 3.82, 1.16], [0.95, 1.2, 0.55]);
  part(core, GEO.octa, mt.core, [0, 3.82, 1.34], [0.55, 0.72, 0.3]);
  // Cabeça coroada
  const head = new THREE.Group();
  head.position.set(0, 5.22, 0.32);
  core.add(head);
  part(head, GEO.dodeca, mt.body, [0, 0, 0], [1.05, 0.95, 1.0]);
  part(head, GEO.box, mt.dark, [0, -0.12, 0.4], [0.82, 0.34, 0.32]);
  part(head, GEO.box, mt.core, [0, -0.08, 0.58], [0.62, 0.1, 0.08]);
  part(head, GEO.box, mt.core, [-0.28, -0.08, 0.58], [0.14, 0.11, 0.08]);
  part(head, GEO.box, mt.core, [0.28, -0.08, 0.58], [0.14, 0.11, 0.08]);
  const crown = new THREE.Group();
  head.add(crown);
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) / 2;
    part(crown, GEO.cone, mt.accent, [t * 0.38, 0.62 + (1 - Math.abs(t)) * 0.28, -0.06], [0.18, 0.78 + (1 - Math.abs(t)) * 0.35, 0.18], [-0.16, 0, t * -0.32]);
  }
  // Ombreiras e cristais
  const mkShoulder = (side) => {
    part(core, GEO.dodeca, mt.body, [side * 1.88, 4.36, 0], [1.35, 1.2, 1.32]);
    part(core, GEO.cone, mt.accent, [side * 2.02, 5.28, -0.05], [0.42, 1.55, 0.42], [-0.08, 0, side * -0.32]);
    part(core, GEO.cone, mt.accent, [side * 2.34, 5.06, -0.32], [0.3, 1.15, 0.3], [-0.32, 0, side * -0.62]);
    part(core, GEO.cone, mt.accent, [side * 1.72, 5.16, -0.42], [0.28, 1.05, 0.28], [-0.4, 0, side * 0.12]);
  };
  mkShoulder(-1);
  mkShoulder(1);
  // Braços
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 2.1, 4.04, 0);
    core.add(arm);
    part(arm, GEO.box, mt.dark, [side * 0.12, -0.86, 0.05], [0.76, 1.75, 0.82], [0.08, 0, side * -0.08]);
    part(arm, GEO.dodeca, mt.body, [side * 0.16, -1.16, 0.12], [0.94, 0.86, 0.94]);
    part(arm, GEO.dodeca, mt.dark, [side * 0.2, -2.08, 0.28], [1.05, 1.05, 1.05]);
    part(arm, GEO.box, mt.accent, [side * 0.2, -2.08, 0.78], [0.46, 0.72, 0.14]);
    part(arm, GEO.cone, mt.accent, [side * 0.24, -2.72, 0.42], [0.2, 0.65, 0.2], [2.75, 0, 0]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  // Asas/cristais dorsais
  const wings = new THREE.Group();
  core.add(wings);
  for (let i = 0; i < 3; i++) {
    const y = 4.65 - i * 0.72;
    const sc = 1.0 - i * 0.12;
    part(wings, GEO.cone, mt.accent, [-1.05, y, -1.02], [0.38 * sc, 1.85 * sc, 0.38 * sc], [-0.78, 0, 0.72]);
    part(wings, GEO.cone, mt.accent, [1.05, y, -1.02], [0.38 * sc, 1.85 * sc, 0.38 * sc], [-0.78, 0, -0.72]);
  }
  // Halo/aura
  const halo = part(core, GEO.torus, mt.accent, [0, 5.92, 0], [2.0, 2.0, 2.0], [Math.PI / 2, 0, 0]);
  const aura = new THREE.Mesh(
    telegraphRingGeo,
    new THREE.MeshBasicMaterial({ color: mt.accentBase, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
  );
  aura.position.y = 0.08;
  aura.scale.set(6.4, 1, 6.4);
  g.add(aura);
  return { group: g, parts: { core, head, crown, armL, armR, chestCore, halo, wings, aura } };
}

function makeBossAura(g, mt, scaleXZ = 6.4) {
  const aura = new THREE.Mesh(
    telegraphRingGeo,
    new THREE.MeshBasicMaterial({ color: mt.accentBase, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
  );
  aura.position.y = 0.08;
  aura.scale.set(scaleXZ, 1, scaleXZ);
  g.add(aura);
  return aura;
}

// ---- Robôs da Aurora-1 ------------------------------------------------------
function buildDrone(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Pernas de manutenção
  part(core, GEO.box, mt.dark, [-0.3, 0.52, 0], [0.3, 1.02, 0.34], [0.18, 0, 0.12]);
  part(core, GEO.box, mt.dark, [0.3, 0.52, 0], [0.3, 1.02, 0.34], [0.18, 0, -0.12]);
  part(core, GEO.box, mt.dark, [-0.3, 0.1, 0.14], [0.48, 0.2, 0.7]);
  part(core, GEO.box, mt.dark, [0.3, 0.1, 0.14], [0.48, 0.2, 0.7]);
  // Torso blindado
  part(core, GEO.box, mt.body, [0, 1.18, 0], [0.96, 0.74, 0.68]);
  part(core, GEO.box, mt.dark, [0, 1.2, 0.34], [0.52, 0.42, 0.14]);
  part(core, GEO.octa, mt.accent, [0, 1.23, 0.43], [0.28, 0.28, 0.12]);
  part(core, GEO.box, mt.body, [0, 1.24, -0.42], [0.64, 0.5, 0.24]);
  part(core, GEO.cyl, mt.dark, [0.28, 1.68, -0.24], [0.08, 0.62, 0.08]);
  part(core, GEO.sphere, mt.accent, [0.28, 1.99, -0.24], [0.1, 0.1, 0.1]);
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0.12);
  core.add(head);
  part(head, GEO.box, mt.body, [0, 0, 0], [0.66, 0.4, 0.52]);
  part(head, GEO.box, mt.dark, [0, 0.02, 0.2], [0.56, 0.24, 0.2]);
  part(head, GEO.sphere, mt.core, [0, 0.02, 0.3], [0.34, 0.1, 0.12]);
  part(head, GEO.box, mt.accent, [0, 0.25, -0.12], [0.14, 0.28, 0.08]);
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.62, 1.34, 0.05);
    core.add(arm);
    part(arm, GEO.sphere, mt.body, [0, 0, 0], [0.36, 0.36, 0.36]);
    part(arm, GEO.box, mt.dark, [0, -0.32, 0.08], [0.22, 0.64, 0.26]);
    part(arm, GEO.box, mt.body, [0, -0.1, 0.34], [0.16, 0.36, 0.1]);
    part(arm, GEO.cone, mt.accent, [0, -0.68, 0.44], [0.14, 0.88, 0.09], [1.55, 0, side * 0.14]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  return { group: g, parts: { core, head, armL, armR } };
}

function buildTrooper(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  part(core, GEO.box, mt.dark, [-0.3, 0.5, 0], [0.34, 1.02, 0.4]);
  part(core, GEO.box, mt.dark, [0.3, 0.5, 0], [0.34, 1.02, 0.4]);
  part(core, GEO.box, mt.body, [-0.3, 0.12, 0.12], [0.48, 0.24, 0.78]);
  part(core, GEO.box, mt.body, [0.3, 0.12, 0.12], [0.48, 0.24, 0.78]);
  part(core, GEO.box, mt.dark, [0, 1.06, 0], [0.86, 0.42, 0.6]);
  part(core, GEO.box, mt.body, [0, 1.52, 0], [1.14, 0.96, 0.72]);
  part(core, GEO.box, mt.dark, [0, 1.56, 0.37], [0.7, 0.56, 0.16]);
  part(core, GEO.octa, mt.accent, [0, 1.56, 0.48], [0.32, 0.36, 0.14]);
  part(core, GEO.box, mt.body, [-0.68, 1.82, 0], [0.42, 0.42, 0.62]);
  part(core, GEO.box, mt.body, [0.68, 1.82, 0], [0.42, 0.42, 0.62]);
  part(core, GEO.cyl, mt.dark, [0, 1.96, -0.18], [0.08, 0.7, 0.08]);
  part(core, GEO.sphere, mt.accent, [0, 2.32, -0.18], [0.12, 0.12, 0.12]);
  const head = new THREE.Group();
  head.position.set(0, 2.3, 0.04);
  core.add(head);
  part(head, GEO.box, mt.body, [0, 0, 0], [0.72, 0.46, 0.56]);
  part(head, GEO.box, mt.dark, [0, 0.02, 0.22], [0.62, 0.26, 0.2]);
  part(head, GEO.sphere, mt.core, [0, 0.02, 0.32], [0.4, 0.1, 0.12]);
  part(head, GEO.box, mt.accent, [-0.2, 0.28, 0], [0.14, 0.3, 0.1]);
  part(head, GEO.box, mt.accent, [0.2, 0.28, 0], [0.14, 0.3, 0.1]);
  // Braço canhão (direito)
  const arm = new THREE.Group();
  arm.position.set(0.7, 1.62, 0.05);
  core.add(arm);
  part(arm, GEO.box, mt.body, [0, 0, 0.16], [0.3, 0.34, 0.52]);
  part(arm, GEO.box, mt.dark, [0, 0, 0.52], [0.38, 0.4, 0.5]);
  part(arm, GEO.cyl, mt.dark, [0, 0, 0.88], [0.24, 0.56, 0.24], [Math.PI / 2, 0, 0]);
  part(arm, GEO.torus, mt.accent, [0, 0, 1.12], [0.3, 0.3, 0.3]);
  const orb = part(arm, GEO.sphere, mt.core, [0, 0, 1.1], [0.22, 0.22, 0.22]);
  // Braço estabilizador (esquerdo)
  const staff = new THREE.Group();
  staff.position.set(-0.7, 1.62, 0.05);
  core.add(staff);
  part(staff, GEO.box, mt.body, [0, 0, 0.14], [0.3, 0.34, 0.48]);
  part(staff, GEO.box, mt.dark, [0, -0.12, 0.48], [0.24, 0.6, 0.24]);
  part(staff, GEO.box, mt.accent, [0, 0.2, 0.58], [0.3, 0.12, 0.12]);
  return { group: g, parts: { core, head, arm, staff, orb } };
}

function buildLancer(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Casco flutuante
  part(core, GEO.cyl, mt.dark, [0, 0.55, 0], [1.35, 0.38, 1.35]);
  part(core, GEO.cone, mt.body, [0, 1.0, 0], [1.25, 0.85, 1.25]);
  part(core, GEO.cone, mt.accent, [0, 0.26, 0], [0.7, 0.42, 0.7], [Math.PI, 0, 0]);
  part(core, GEO.box, mt.body, [0, 1.5, 0], [1.22, 0.72, 0.96]);
  part(core, GEO.box, mt.dark, [0, 1.52, 0.48], [0.78, 0.46, 0.14]);
  part(core, GEO.octa, mt.accent, [0, 1.54, 0.58], [0.36, 0.34, 0.12]);
  part(core, GEO.box, mt.dark, [-0.82, 1.52, 0], [0.34, 0.56, 0.7]);
  part(core, GEO.box, mt.dark, [0.82, 1.52, 0], [0.34, 0.56, 0.7]);
  const head = new THREE.Group();
  head.position.set(0, 2.12, 0.05);
  core.add(head);
  part(head, GEO.sphere, mt.body, [0, 0, 0], [0.64, 0.5, 0.64]);
  part(head, GEO.torus, mt.accent, [0, 0, 0.2], [0.64, 0.64, 0.64], [0, 0, 0]);
  part(head, GEO.sphere, mt.core, [0, 0, 0.36], [0.24, 0.12, 0.12]);
  const halo = part(core, GEO.torus, mt.accent, [0, 2.42, -0.05], [1.25, 1.25, 1.25], [Math.PI / 2 - 0.18, 0, 0]);
  // Lançadores orbitais
  const orbit = new THREE.Group();
  orbit.position.set(0, 1.5, 0);
  core.add(orbit);
  const stones = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sx = Math.cos(a) * 1.35;
    const sz = Math.sin(a) * 1.35;
    const can = part(orbit, GEO.box, mt.body, [sx, 0.08, sz], [0.32, 0.42, 0.58], [0, -a, 0]);
    part(can, GEO.cone, mt.accent, [0, 0.05, 0.36], [0.16, 0.35, 0.16], [Math.PI / 2, 0, 0]);
    part(can, GEO.cone, mt.dark, [0, 0.24, 0.2], [0.14, 0.36, 0.14], [Math.PI / 2, 0, 0]);
    stones.push(can);
  }
  return { group: g, parts: { core, head, halo, orbit, stones } };
}

function buildMecha(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Pernas hidráulicas
  part(core, GEO.box, mt.dark, [-0.5, 0.68, 0], [0.62, 1.36, 0.78]);
  part(core, GEO.box, mt.dark, [0.5, 0.68, 0], [0.62, 1.36, 0.78]);
  part(core, GEO.box, mt.body, [-0.5, 0.24, 0.16], [0.78, 0.48, 1.06]);
  part(core, GEO.box, mt.body, [0.5, 0.24, 0.16], [0.78, 0.48, 1.06]);
  part(core, GEO.cyl, mt.accent, [-0.5, 1.0, 0.42], [0.12, 0.62, 0.12]);
  part(core, GEO.cyl, mt.accent, [0.5, 1.0, 0.42], [0.12, 0.62, 0.12]);
  // Pélvis e tronco blindado
  part(core, GEO.box, mt.dark, [0, 1.36, 0], [1.32, 0.46, 0.86]);
  part(core, GEO.box, mt.body, [0, 2.02, 0], [1.86, 1.22, 1.14]);
  part(core, GEO.box, mt.body, [0, 2.1, 0.58], [1.34, 0.86, 0.3]);
  part(core, GEO.octa, mt.accent, [0, 2.14, 0.78], [0.42, 0.5, 0.2]);
  part(core, GEO.box, mt.dark, [-0.96, 2.14, 0], [0.42, 1.0, 0.9]);
  part(core, GEO.box, mt.dark, [0.96, 2.14, 0], [0.42, 1.0, 0.9]);
  // Cabeça
  const head = new THREE.Group();
  head.position.set(0, 2.94, 0.1);
  core.add(head);
  part(head, GEO.box, mt.body, [0, 0, 0], [0.72, 0.56, 0.66]);
  part(head, GEO.box, mt.dark, [0, 0.02, 0.28], [0.6, 0.3, 0.16]);
  part(head, GEO.sphere, mt.core, [0, 0.02, 0.38], [0.46, 0.1, 0.1]);
  part(head, GEO.box, mt.accent, [-0.28, 0.28, 0], [0.12, 0.4, 0.12]);
  part(head, GEO.box, mt.accent, [0.28, 0.28, 0], [0.12, 0.4, 0.12]);
  // Braços aríete
  const armBaseY = 2.5;
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.2, armBaseY, 0);
    core.add(arm);
    part(arm, GEO.box, mt.body, [side * 0.15, 0.02, 0], [0.78, 0.74, 0.92]);
    part(arm, GEO.box, mt.body, [side * 0.28, 0.56, 0], [0.9, 0.46, 1.04]);
    part(arm, GEO.box, mt.dark, [side * 0.2, -0.6, 0.08], [0.56, 1.08, 0.66], [0.08, 0, side * -0.06]);
    part(arm, GEO.box, mt.body, [side * 0.22, -1.24, 0.16], [0.86, 0.84, 0.9]);
    part(arm, GEO.box, mt.accent, [side * 0.22, -1.24, 0.64], [0.44, 0.3, 0.14]);
    part(arm, GEO.cyl, mt.dark, [side * 0.24, 0.1, 0.54], [0.22, 0.56, 0.22], [Math.PI / 2, 0, 0]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  // Escapes dorsais
  const crystals = new THREE.Group();
  core.add(crystals);
  part(crystals, GEO.cone, mt.accent, [-0.52, 2.84, -0.62], [0.36, 1.28, 0.36], [-0.42, 0, 0.22]);
  part(crystals, GEO.cone, mt.accent, [0.52, 2.84, -0.62], [0.36, 1.28, 0.36], [-0.42, 0, -0.22]);
  part(crystals, GEO.cone, mt.dark, [0, 2.74, -0.78], [0.44, 1.5, 0.44], [-0.55, 0, 0]);
  return { group: g, parts: { core, head, armL, armR, crystals, armBaseY } };
}

function buildOmega(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Pernas colossais
  for (const side of [-1, 1]) {
    part(core, GEO.box, mt.dark, [side * 0.86, 0.94, 0], [0.92, 1.88, 1.2]);
    part(core, GEO.box, mt.body, [side * 0.9, 0.34, 0.24], [1.16, 0.7, 1.72]);
    part(core, GEO.box, mt.accent, [side * 0.9, 0.72, 0.98], [0.62, 0.24, 0.18]);
    part(core, GEO.box, mt.body, [side * 0.9, 1.4, 0.32], [0.72, 0.42, 0.6]);
  }
  // Pélvis e torso
  part(core, GEO.box, mt.dark, [0, 2.2, 0], [2.1, 0.76, 1.3]);
  part(core, GEO.box, mt.body, [0, 3.5, 0], [3.0, 2.2, 1.75]);
  part(core, GEO.box, mt.dark, [0, 3.52, 0.88], [2.0, 1.5, 0.32]);
  part(core, GEO.octa, mt.accent, [0, 3.58, 1.14], [0.95, 1.15, 0.34]);
  const chestCore = part(core, GEO.octa, mt.core, [0, 3.58, 1.36], [0.52, 0.68, 0.18]);
  part(core, GEO.box, mt.body, [-1.76, 3.92, 0], [1.1, 1.42, 1.56]);
  part(core, GEO.box, mt.body, [1.76, 3.92, 0], [1.1, 1.42, 1.56]);
  part(core, GEO.box, mt.dark, [-1.82, 4.66, 0], [1.02, 0.42, 1.34]);
  part(core, GEO.box, mt.dark, [1.82, 4.66, 0], [1.02, 0.42, 1.34]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      part(core, GEO.cone, mt.accent, [side * (1.55 + i * 0.26), 4.9 + (i === 1 ? 0.22 : 0), -0.24 + i * 0.2], [0.2, 0.66, 0.2], [0, 0, side * -0.16]);
    }
  }
  // Cabeça com visor
  const head = new THREE.Group();
  head.position.set(0, 5.08, 0.3);
  core.add(head);
  part(head, GEO.box, mt.body, [0, 0, 0], [0.96, 0.84, 0.92]);
  part(head, GEO.box, mt.dark, [0, -0.08, 0.42], [0.82, 0.36, 0.2]);
  part(head, GEO.box, mt.core, [0, -0.06, 0.55], [0.66, 0.11, 0.08]);
  part(head, GEO.box, mt.accent, [-0.3, 0.26, 0.44], [0.14, 0.12, 0.08]);
  part(head, GEO.box, mt.accent, [0.3, 0.26, 0.44], [0.14, 0.12, 0.08]);
  part(head, GEO.box, mt.accent, [0, 0.52, 0], [0.34, 0.42, 0.34]);
  const crown = new THREE.Group();
  head.add(crown);
  for (let i = 0; i < 4; i++) {
    const t = (i - 1.5) / 1.5;
    part(crown, GEO.box, mt.accent, [t * 0.38, 0.78 + (1 - Math.abs(t)) * 0.24, -0.05], [0.14, 0.64 + (1 - Math.abs(t)) * 0.32, 0.14], [0, 0, t * -0.22]);
  }
  // Braços canhão
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 2.16, 4.02, 0);
    core.add(arm);
    part(arm, GEO.box, mt.body, [side * 0.12, -0.02, 0], [0.94, 0.94, 1.08]);
    part(arm, GEO.box, mt.dark, [side * 0.18, -0.92, 0.06], [0.76, 1.28, 0.86]);
    part(arm, GEO.box, mt.body, [side * 0.2, -1.72, 0.2], [1.0, 0.86, 1.16]);
    part(arm, GEO.cyl, mt.dark, [side * 0.2, -1.72, 1.02], [0.46, 0.9, 0.46], [Math.PI / 2, 0, 0]);
    part(arm, GEO.torus, mt.accent, [side * 0.2, -1.72, 1.48], [0.54, 0.54, 0.54]);
    part(arm, GEO.sphere, mt.core, [side * 0.2, -1.72, 1.44], [0.24, 0.24, 0.2]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  // Asas dorsais / dissipadores
  const wings = new THREE.Group();
  core.add(wings);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      part(wings, GEO.box, mt.body, [side * (1.4 + i * 0.32), 4.6 - i * 0.48, -0.98], [0.62, 1.6 - i * 0.26, 0.22], [0, 0, side * (0.45 + i * 0.1)]);
      part(wings, GEO.box, mt.accent, [side * (1.46 + i * 0.32), 4.58 - i * 0.48, -1.12], [0.44, 0.16, 0.1], [0, 0, side * (0.45 + i * 0.1)]);
    }
  }
  const halo = part(core, GEO.torus, mt.accent, [0, 5.78, 0], [2.1, 2.1, 2.1], [Math.PI / 2, 0, 0]);
  const aura = makeBossAura(g, mt, 6.8);
  return { group: g, parts: { core, head, crown, armL, armR, chestCore, halo, wings, aura } };
}

// ---- Alienígenas da Colmeia de Nyx -----------------------------------------
function buildSkitter(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Corpo baixo e quitinoso
  part(core, GEO.octa, mt.body, [0, 0.78, 0], [1.2, 0.72, 1.42], [0.18, 0, 0]);
  part(core, GEO.dodeca, mt.dark, [0, 0.98, -0.2], [0.9, 0.6, 0.92]);
  part(core, GEO.octa, mt.accent, [0, 1.02, 0.34], [0.4, 0.34, 0.24]);
  // Patas laterais
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      part(core, GEO.cone, mt.dark, [side * (0.56 + i * 0.08), 0.52, 0.42 - i * 0.52], [0.2, 1.05, 0.2], [side * 0.5, 0, side * 0.72]);
      part(core, GEO.box, mt.dark, [side * 0.86, 0.08, 0.52 - i * 0.52], [0.16, 0.16, 0.42], [0, side * 0.3, 0]);
    }
  }
  part(core, GEO.cone, mt.accent, [0, 0.68, -0.86], [0.28, 0.95, 0.28], [-1.24, 0, 0]);
  // Cabeça com mandíbulas
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0.62);
  core.add(head);
  part(head, GEO.sphere, mt.body, [0, 0, 0], [0.6, 0.46, 0.65]);
  part(head, GEO.cone, mt.accent, [-0.24, -0.03, 0.34], [0.14, 0.62, 0.14], [1.32, 0, 0.28]);
  part(head, GEO.cone, mt.accent, [0.24, -0.03, 0.34], [0.14, 0.62, 0.14], [1.32, 0, -0.28]);
  part(head, GEO.sphere, mt.core, [-0.17, 0.1, 0.24], [0.11, 0.11, 0.11]);
  part(head, GEO.sphere, mt.core, [0.17, 0.1, 0.24], [0.11, 0.11, 0.11]);
  // Garras em foice
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.52, 0.92, 0.26);
    core.add(arm);
    part(arm, GEO.sphere, mt.body, [0, 0, 0], [0.3, 0.28, 0.3]);
    part(arm, GEO.box, mt.dark, [side * 0.1, -0.18, 0.24], [0.16, 0.5, 0.16], [0.62, 0, side * -0.15]);
    part(arm, GEO.cone, mt.accent, [side * 0.16, -0.42, 0.66], [0.16, 1.0, 0.12], [1.5, 0, side * -0.2]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  return { group: g, parts: { core, head, armL, armR } };
}

function buildSpitter(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Corpo corcunda
  part(core, GEO.dodeca, mt.body, [0, 1.08, 0], [1.08, 1.02, 1.12]);
  part(core, GEO.octa, mt.dark, [0, 0.94, -0.32], [0.84, 0.7, 0.9]);
  part(core, GEO.octa, mt.accent, [0, 1.26, 0.36], [0.34, 0.36, 0.22]);
  for (const side of [-1, 1]) {
    part(core, GEO.box, mt.dark, [side * 0.34, 0.42, 0.04], [0.32, 0.82, 0.42], [0.12, 0, side * 0.08]);
    part(core, GEO.box, mt.dark, [side * 0.34, 0.1, 0.16], [0.52, 0.22, 0.7]);
  }
  // Saco de plasma nas costas
  const orb = part(core, GEO.sphere, mt.core, [0, 1.68, -0.34], [0.46, 0.5, 0.46]);
  // Cabeça / pescoço
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0.24);
  core.add(head);
  part(head, GEO.sphere, mt.body, [0, 0, 0.06], [0.62, 0.5, 0.66]);
  part(head, GEO.cone, mt.dark, [0, 0.06, 0.42], [0.36, 0.52, 0.36], [Math.PI / 2, 0, 0]);
  part(head, GEO.sphere, mt.accent, [0, 0.07, 0.62], [0.18, 0.14, 0.12]);
  part(head, GEO.sphere, mt.core, [-0.18, 0.14, 0.28], [0.1, 0.1, 0.1]);
  part(head, GEO.sphere, mt.core, [0.18, 0.14, 0.28], [0.1, 0.1, 0.1]);
  part(head, GEO.cone, mt.accent, [-0.2, 0.28, -0.06], [0.12, 0.5, 0.12], [-0.4, 0, 0.35]);
  part(head, GEO.cone, mt.accent, [0.2, 0.28, -0.06], [0.12, 0.5, 0.12], [-0.4, 0, -0.35]);
  // Braço expectorante
  const arm = new THREE.Group();
  arm.position.set(0.56, 1.38, 0.24);
  core.add(arm);
  part(arm, GEO.box, mt.body, [0.06, -0.16, 0.24], [0.24, 0.32, 0.62], [0.35, -0.12, 0]);
  part(arm, GEO.sphere, mt.accent, [0.1, -0.32, 0.62], [0.26, 0.26, 0.26]);
  // Cauda / apêndice
  const staff = new THREE.Group();
  staff.position.set(-0.46, 1.02, -0.52);
  core.add(staff);
  part(staff, GEO.cone, mt.dark, [-0.22, -0.2, -0.28], [0.28, 0.95, 0.28], [1.82, 0, -0.55]);
  part(staff, GEO.octa, mt.accent, [-0.38, -0.42, -0.62], [0.22, 0.28, 0.22]);
  return { group: g, parts: { core, head, arm, staff, orb } };
}

function buildWeaver(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Bulbo flutuante
  part(core, GEO.sphere, mt.body, [0, 1.34, 0], [1.12, 1.16, 1.04]);
  part(core, GEO.octa, mt.dark, [0, 1.28, -0.18], [1.2, 0.86, 1.0]);
  part(core, GEO.octa, mt.accent, [0, 1.42, 0.42], [0.38, 0.44, 0.2]);
  // Tentáculos
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    part(core, GEO.cone, mt.dark, [Math.cos(a) * 0.62, 0.62, Math.sin(a) * 0.62], [0.26, 1.28, 0.26], [Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]);
    part(core, GEO.sphere, mt.accent, [Math.cos(a) * 0.86, 0.2, Math.sin(a) * 0.86], [0.16, 0.16, 0.16]);
  }
  const head = new THREE.Group();
  head.position.set(0, 2.04, 0.08);
  core.add(head);
  part(head, GEO.sphere, mt.body, [0, 0, 0], [0.72, 0.56, 0.7]);
  part(head, GEO.octa, mt.accent, [0, 0.02, 0.38], [0.34, 0.26, 0.16]);
  for (const side of [-1, 1]) {
    part(head, GEO.sphere, mt.core, [side * 0.18, 0.1, 0.32], [0.11, 0.11, 0.11]);
    part(head, GEO.cone, mt.accent, [side * 0.26, 0.3, -0.04], [0.12, 0.52, 0.12], [0, 0, side * -0.4]);
  }
  const halo = part(core, GEO.torus, mt.accent, [0, 2.28, -0.05], [1.35, 1.35, 1.35], [Math.PI / 2 - 0.2, 0, 0]);
  const orbit = new THREE.Group();
  orbit.position.set(0, 1.58, 0);
  core.add(orbit);
  const stones = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const s = part(orbit, GEO.octa, mt.accent, [Math.cos(a) * 1.32, Math.sin(i * 1.7) * 0.3, Math.sin(a) * 1.32], [0.32, 0.44, 0.32], [i, i * 0.5, 0]);
    part(s, GEO.sphere, mt.core, [0, 0, 0], [0.3, 0.3, 0.3]);
    stones.push(s);
  }
  return { group: g, parts: { core, head, halo, orbit, stones } };
}

function buildCarapace(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Pernas curtas e grossas
  for (const side of [-1, 1]) {
    part(core, GEO.box, mt.dark, [side * 0.64, 0.56, 0], [0.66, 1.12, 0.86], [0, 0, side * 0.1]);
    part(core, GEO.box, mt.body, [side * 0.68, 1.08, 0], [0.82, 0.56, 1.12]);
    part(core, GEO.sphere, mt.accent, [side * 0.68, 1.46, -0.2], [0.34, 0.34, 0.34]);
  }
  // Casco blindado
  part(core, GEO.dodeca, mt.body, [0, 1.78, -0.12], [2.3, 1.62, 1.9]);
  part(core, GEO.sphere, mt.dark, [0, 2.1, -0.4], [2.05, 1.12, 1.62]);
  part(core, GEO.octa, mt.accent, [0, 2.26, 0.42], [0.72, 0.46, 0.34]);
  part(core, GEO.box, mt.dark, [0, 1.4, 0.64], [1.3, 0.52, 0.42]);
  part(core, GEO.octa, mt.accent, [0, 1.47, 0.88], [0.42, 0.28, 0.16]);
  // Cabeça
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.94);
  core.add(head);
  part(head, GEO.octa, mt.body, [0, 0, 0], [0.86, 0.62, 0.72]);
  part(head, GEO.cone, mt.accent, [-0.28, 0.26, 0.1], [0.18, 0.72, 0.18], [0.2, 0, 0.55]);
  part(head, GEO.cone, mt.accent, [0.28, 0.26, 0.1], [0.18, 0.72, 0.18], [0.2, 0, -0.55]);
  part(head, GEO.sphere, mt.core, [-0.18, 0, 0.28], [0.12, 0.12, 0.12]);
  part(head, GEO.sphere, mt.core, [0.18, 0, 0.28], [0.12, 0.12, 0.12]);
  // Garras pesadas
  const armBaseY = 1.58;
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.18, armBaseY, 0.36);
    core.add(arm);
    part(arm, GEO.dodeca, mt.body, [side * 0.14, 0, 0], [0.96, 0.86, 0.96]);
    part(arm, GEO.box, mt.dark, [side * 0.24, -0.66, 0.16], [0.62, 1.1, 0.7], [0.08, 0, side * -0.08]);
    part(arm, GEO.dodeca, mt.body, [side * 0.28, -1.26, 0.32], [0.88, 0.82, 0.86]);
    part(arm, GEO.cone, mt.accent, [side * 0.32, -1.56, 0.78], [0.28, 0.85, 0.2], [1.75, 0, side * 0.1]);
    part(arm, GEO.cone, mt.accent, [side * 0.48, -1.26, 0.82], [0.22, 0.66, 0.18], [1.65, 0, side * -0.34]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  // Espinhos dorsais
  const crystals = new THREE.Group();
  core.add(crystals);
  for (let i = 0; i < 3; i++) {
    part(crystals, GEO.cone, mt.accent, [-0.68 + i * 0.68, 2.62 + (i === 1 ? 0.24 : 0), -0.56], [0.34, 1.2 + (i === 1 ? 0.36 : 0), 0.34], [-0.38, 0, (i - 1) * -0.24]);
  }
  for (const side of [-1, 1]) {
    part(crystals, GEO.cone, mt.accent, [side * 1.05, 2.06, -0.66], [0.26, 0.86, 0.26], [-0.5, 0, side * -0.45]);
  }
  return { group: g, parts: { core, head, armL, armR, crystals, armBaseY } };
}

function buildDevourer(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Corpo massivo
  part(core, GEO.dodeca, mt.body, [0, 2.78, 0], [3.35, 2.55, 2.65]);
  part(core, GEO.sphere, mt.dark, [0, 1.72, -0.2], [2.55, 1.5, 2.15]);
  // Pernas / tentáculos de sustentação
  for (const side of [-1, 1]) {
    part(core, GEO.cone, mt.dark, [side * 1.22, 0.95, 0.1], [1.15, 2.0, 1.15], [0.12, 0, side * 0.16]);
    part(core, GEO.sphere, mt.body, [side * 1.16, 0.32, 0.26], [1.35, 0.68, 1.7]);
    part(core, GEO.cone, mt.accent, [side * 1.36, 0.38, 0.56], [0.32, 0.86, 0.32], [1.35, 0, side * 0.2]);
  }
  // Peito com maw brilhante
  part(core, GEO.octa, mt.dark, [0, 3.0, 1.12], [1.65, 1.8, 0.68]);
  part(core, GEO.octa, mt.accent, [0, 3.0, 1.38], [1.15, 1.32, 0.3]);
  const chestCore = part(core, GEO.octa, mt.core, [0, 3.0, 1.54], [0.62, 0.78, 0.2]);
  // Cabeça com mandíbulas
  const head = new THREE.Group();
  head.position.set(0, 4.38, 0.52);
  core.add(head);
  part(head, GEO.dodeca, mt.body, [0, 0, 0], [1.5, 1.24, 1.46]);
  part(head, GEO.octa, mt.dark, [0, -0.16, 0.58], [1.06, 0.78, 0.62]);
  part(head, GEO.octa, mt.core, [0, -0.1, 0.86], [0.56, 0.42, 0.22]);
  for (const side of [-1, 1]) {
    part(head, GEO.cone, mt.accent, [side * 0.42, -0.36, 0.82], [0.22, 0.85, 0.22], [1.42, 0, side * -0.32]);
    part(head, GEO.sphere, mt.core, [side * 0.42, 0.22, 0.62], [0.2, 0.2, 0.2]);
  }
  const crown = new THREE.Group();
  head.add(crown);
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) / 2;
    part(crown, GEO.cone, mt.accent, [t * 0.46, 0.78 + (1 - Math.abs(t)) * 0.3, -0.22], [0.22, 0.84 + (1 - Math.abs(t)) * 0.42, 0.22], [-0.36, 0, t * -0.34]);
  }
  // Braços / garras
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.86, 3.16, 0.2);
    core.add(arm);
    part(arm, GEO.dodeca, mt.body, [side * 0.1, 0, 0], [1.38, 1.2, 1.3]);
    part(arm, GEO.box, mt.dark, [side * 0.2, -0.96, 0.16], [0.86, 1.52, 0.94], [0.1, 0, side * -0.08]);
    part(arm, GEO.dodeca, mt.body, [side * 0.26, -1.78, 0.32], [1.18, 1.06, 1.16]);
    part(arm, GEO.cone, mt.accent, [side * 0.34, -2.32, 0.82], [0.36, 1.15, 0.32], [1.72, 0, side * 0.14]);
    part(arm, GEO.cone, mt.accent, [side * 0.52, -1.86, 0.94], [0.28, 0.9, 0.24], [1.62, 0, side * -0.28]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  // Asas dorsais
  const wings = new THREE.Group();
  core.add(wings);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const sc = 1 - i * 0.13;
      part(wings, GEO.cone, mt.accent, [side * (1.0 + i * 0.1), 4.1 - i * 0.62, -1.1], [0.44 * sc, 1.95 * sc, 0.44 * sc], [-0.65, 0, side * 0.62]);
    }
  }
  const halo = part(core, GEO.torus, mt.accent, [0, 5.16, -0.08], [2.2, 2.2, 2.2], [Math.PI / 2 - 0.12, 0, 0]);
  const aura = makeBossAura(g, mt, 7.2);
  return { group: g, parts: { core, head, crown, armL, armR, chestCore, halo, wings, aura } };
}

function buildNyx(mt) {
  const g = new THREE.Group();
  const core = new THREE.Group();
  g.add(core);
  // Manto / tentáculos inferiores
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    part(core, GEO.cone, mt.dark, [Math.cos(a) * 0.98, 1.2, Math.sin(a) * 0.98], [0.62, 2.5, 0.62], [Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22]);
    part(core, GEO.octa, mt.accent, [Math.cos(a) * 1.24, 0.22, Math.sin(a) * 1.24], [0.34, 0.52, 0.34]);
  }
  // Torso esguio e coroa de espinhos
  part(core, GEO.octa, mt.body, [0, 3.25, 0], [2.15, 2.2, 1.65]);
  part(core, GEO.dodeca, mt.dark, [0, 2.56, 0], [1.62, 1.16, 1.32]);
  part(core, GEO.octa, mt.accent, [0, 3.34, 0.72], [1.02, 1.42, 0.38]);
  const chestCore = part(core, GEO.octa, mt.core, [0, 3.34, 0.96], [0.55, 0.76, 0.2]);
  part(core, GEO.box, mt.body, [-1.22, 3.94, 0], [0.86, 1.02, 1.16], [0, 0, 0.24]);
  part(core, GEO.box, mt.body, [1.22, 3.94, 0], [0.86, 1.02, 1.16], [0, 0, -0.24]);
  // Cabeça
  const head = new THREE.Group();
  head.position.set(0, 4.72, 0.16);
  core.add(head);
  part(head, GEO.octa, mt.body, [0, 0, 0], [1.08, 1.22, 0.96]);
  part(head, GEO.octa, mt.dark, [0, -0.06, 0.38], [0.72, 0.76, 0.5]);
  part(head, GEO.sphere, mt.core, [-0.2, 0.04, 0.62], [0.15, 0.2, 0.12]);
  part(head, GEO.sphere, mt.core, [0.2, 0.04, 0.62], [0.15, 0.2, 0.12]);
  const crown = new THREE.Group();
  head.add(crown);
  for (let i = 0; i < 7; i++) {
    const t = (i - 3) / 3;
    const h = 0.72 + (1 - Math.abs(t)) * 0.86;
    part(crown, GEO.cone, mt.accent, [t * 0.52, 0.68 + (1 - Math.abs(t)) * 0.34, -0.08], [0.2, h, 0.2], [-0.16, 0, t * -0.42]);
  }
  part(crown, GEO.torus, mt.accent, [0, 0.46, -0.04], [1.05, 1.05, 1.05], [Math.PI / 2 - 0.18, 0, 0]);
  // Braços longos
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.5, 3.9, 0.06);
    core.add(arm);
    part(arm, GEO.sphere, mt.body, [side * 0.06, 0, 0], [0.88, 0.82, 0.88]);
    part(arm, GEO.box, mt.dark, [side * 0.14, -0.92, 0.12], [0.52, 1.38, 0.58], [0.06, 0, side * -0.06]);
    part(arm, GEO.sphere, mt.body, [side * 0.18, -1.7, 0.26], [0.72, 0.66, 0.72]);
    part(arm, GEO.cone, mt.accent, [side * 0.22, -2.22, 0.76], [0.28, 1.1, 0.24], [1.68, 0, side * 0.1]);
    part(arm, GEO.cone, mt.accent, [side * 0.4, -1.78, 0.82], [0.24, 0.86, 0.2], [1.58, 0, side * -0.32]);
    return arm;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  // Asas / véu de energia
  const wings = new THREE.Group();
  core.add(wings);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const sc = 1 - i * 0.11;
      part(wings, GEO.cone, mt.accent, [side * (1.05 + i * 0.26), 4.72 - i * 0.62, -0.86], [0.36 * sc, 2.3 * sc, 0.3 * sc], [-0.72, 0, side * (0.72 + i * 0.08)]);
      part(wings, GEO.cone, mt.dark, [side * (1.2 + i * 0.26), 4.48 - i * 0.62, -1.02], [0.5 * sc, 2.0 * sc, 0.38 * sc], [-0.7, 0, side * (0.74 + i * 0.08)]);
    }
  }
  const halo = part(core, GEO.torus, mt.accent, [0, 5.84, 0], [2.45, 2.45, 2.45], [Math.PI / 2, 0, 0]);
  const aura = makeBossAura(g, mt, 7.6);
  return { group: g, parts: { core, head, crown, armL, armR, chestCore, halo, wings, aura } };
}

const MODEL_BUILDERS = {
  stalker: buildStalker,
  ranger: buildRanger,
  shaman: buildShaman,
  brute: buildBrute,
  boss: buildBoss,
  drone: buildDrone,
  trooper: buildTrooper,
  lancer: buildLancer,
  mecha: buildMecha,
  omega: buildOmega,
  skitter: buildSkitter,
  spitter: buildSpitter,
  weaver: buildWeaver,
  carapace: buildCarapace,
  devourer: buildDevourer,
  nyx: buildNyx,
};

// ---------------------------------------------------------------------------
// Inimigo individual
// ---------------------------------------------------------------------------
class Enemy {
  constructor(sys, type, x, z, opts = {}) {
    this.sys = sys;
    this.game = sys.game;
    this.type = type;
    this.def = ENEMIES[type];
    this.ai = this.def.ai || type;
    this.id = sys.nextId++;
    this.wave = opts.wave || 1;

    const hpMult = opts.hpMult || 1;
    const dmgMult = opts.damageMult || 1;
    this.maxHp = Math.max(1, Math.round(this.def.hp * hpMult));
    this.hp = this.maxHp;
    this.damageMult = dmgMult;
    this.spawnHpMult = hpMult;
    this.spawnDmgMult = dmgMult;
    this.radius = this.def.radius;
    this.height = this.def.height;
    this.armor = this.def.armor || 0;
    this.slowResist = this.def.slowResist || 0;
    this.freezeResist = this.def.freezeResist || 0;

    this.position = new THREE.Vector3(x, terrainHeight(x, z), z);
    this.knockVel = new THREE.Vector3();
    this.yaw = Math.atan2(-x, -z);
    this.alive = true;
    this.targetable = false;
    this.spawning = true;
    this.spawnTotal = opts.instant ? 0.01 : this.def.isBoss ? 1.7 : 0.72;
    this.spawnTimer = this.spawnTotal;
    this.state = 'spawn';
    this.frozen = 0;
    this.chill = 0;
    this.hitFlash = 0;
    this.windup = 0;
    this.windupTotal = 0;
    this.attackKind = null;
    this.cooldown = rand(0.6, 1.5);
    this.wallCooldown = 0;
    this.telegraph = null;
    this.mortarTelegraphs = [];
    this.pendingTargets = null;
    this.phase = Math.random() * 10;
    this.stepPhase = 0;
    this.moveX = 0;
    this.moveZ = 0;
    this.moveSpeed = 0;
    this.seed = Math.random() * 10;
    this.strafeDir = Math.random() < 0.5 ? -1 : 1;
    this.strafeTimer = rand(1.1, 2.6);
    this.hoverBase = 0;
    this.summonedAt = new Array(this.def.summonAt?.length || 2).fill(false);
    this.slamCd = rand(0.8, 1.8);
    this.fanCd = rand(1.2, 2.4);
    this.summonPending = false;
    this.dead = false;

    this.mats = makeMaterials(this.def);
    this.model = MODEL_BUILDERS[type](this.mats);
    this.group = this.model.group;
    this.group.name = `inimigo-${type}`;
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;

    // Casca de gelo exibida quando congelado
    this.iceShellMat = new THREE.MeshBasicMaterial({ color: 0x9ff2ff, transparent: true, opacity: 0.32, depthWrite: false, wireframe: false, toneMapped: false, fog: false });
    this.iceShell = new THREE.Mesh(iceShellGeo, this.iceShellMat);
    this.iceShell.scale.set(this.radius * 2.5, this.height * 0.62, this.radius * 2.5);
    this.iceShell.position.y = this.height * 0.48;
    this.iceShell.visible = false;
    this.group.add(this.iceShell);

    if (this.def.isBoss) {
      this.bossLight = new THREE.PointLight(this.def.uiColor, 42, 22, 2);
      this.bossLight.position.set(0, 3.8, 1.2);
      this.group.add(this.bossLight);
    }

    this.game.engine.scene.add(this.group);
    this._updateVisual(0, false);
  }

  // ---- Dano, gelo e morte --------------------------------------------------
  takeDamage(amount, opts = {}) {
    if (!this.alive) return { dealt: 0, killed: false, shattered: false };
    let dmg = Math.max(0.5, Number(amount) || 0) * (1 - this.armor);
    if (this.frozen > 0) dmg *= 1.12;
    dmg = Math.min(this.hp, dmg);
    this.hp -= dmg;
    this.hitFlash = 1;

    if (opts.knockback && !this.def.isBoss) {
      const dir = opts.dir || { x: 0, z: 0 };
      const len = Math.hypot(dir.x || 0, dir.z || 0) || 1;
      const resist = this.ai === 'brute' ? 0.22 : this.ai === 'shaman' ? 0.6 : 1;
      const kb = Math.min(4.5, opts.knockback) * 0.42 * resist;
      this.knockVel.x += ((dir.x || 0) / len) * kb;
      this.knockVel.z += ((dir.z || 0) / len) * kb;
    }

    if (this.def.isBoss) {
      const frac = this.hp / this.maxHp;
      for (let i = 0; i < this.def.summonAt.length; i++) {
        if (!this.summonedAt[i] && frac <= this.def.summonAt[i]) this.summonPending = true;
      }
    }

    const killed = this.hp <= 0.01;
    if (killed) {
      this.hp = 0;
      const shattered = this.frozen > 0;
      this.die({ ...opts, shattered });
      return { dealt: dmg, killed: true, shattered };
    }
    return { dealt: dmg, killed: false, shattered: false };
  }

  applyChill(amount, freezeDuration = 2.2) {
    if (!this.alive || this.frozen > 0) return;
    const add = amount * (1 - this.slowResist * 0.5);
    this.chill = Math.min(1, this.chill + add);
    if (this.chill >= 0.999) this.applyFreeze(freezeDuration);
  }

  applyFreeze(duration = 2.2) {
    if (!this.alive) return;
    const d = Math.max(0.24, duration * (1 - this.freezeResist));
    this.frozen = Math.max(this.frozen, d);
    this.chill = 1;
    if (this.windup > 0) this.cancelWindup();
    this.moveSpeed = 0;
    this.game.audio?.play('freezeHit');
    const p = new THREE.Vector3(this.position.x, this.position.y + this.height * 0.7, this.position.z);
    this.game.effects.flashLight(p, 0x9ff3ff, 40, 10, 0.25);
    this.iceShell.visible = true;
  }

  die(opts = {}) {
    if (this.dead) return;
    this.dead = true;
    this.alive = false;
    this.targetable = false;
    this.cancelWindup();
    this.sys.removeEnemy(this);
    this.sys.game.effects.enemyDeath(this, Boolean(opts.shattered));
    if (this.def.isBoss) {
      this.sys.game.player?.addShake(0.55);
      this.sys.game.audio?.play('explosion');
    }
    this.sys.game.onEnemyKilled(this, opts);
    this._dispose();
  }

  _dispose() {
    this.game.engine.scene.remove(this.group);
    for (const key of ['body', 'dark', 'accent']) this.mats[key]?.dispose();
    this.mats.core?.dispose();
    this.iceShellMat.dispose();
    if (this.model.parts?.aura) this.model.parts.aura.material.dispose();
  }

  cancelWindup() {
    this.windup = 0;
    this.attackKind = null;
    if (this.telegraph) {
      this.sys.cancelTelegraph(this.telegraph);
      this.telegraph = null;
    }
    for (const t of this.mortarTelegraphs) this.sys.cancelTelegraph(t);
    this.mortarTelegraphs = [];
    this.pendingTargets = null;
    if (this.alive) this.state = 'chase';
  }

  // ---- Helpers de combate ---------------------------------------------------
  _startWindup(kind, duration) {
    this.attackKind = kind;
    this.windup = duration;
    this.windupTotal = duration;
    this.state = 'windup';
    this.moveX = 0;
    this.moveZ = 0;
  }

  _distToPlayer() {
    const p = this.game.player.position;
    return Math.hypot(p.x - this.position.x, p.z - this.position.z);
  }

  _facePlayer(dt, rate = 8) {
    const p = this.game.player.position;
    const targetYaw = Math.atan2(p.x - this.position.x, p.z - this.position.z);
    this.yaw += angleDelta(this.yaw, targetYaw) * Math.min(1, dt * rate);
  }

  _setChase() {
    this.state = 'chase';
    this.attackKind = null;
    this.windup = 0;
  }

  _tryBreakWall(dt) {
    if (this.wallCooldown > 0) return;
    const sys = this.sys;
    const walls = this.game.abilities.walls;
    let best = null;
    let bestD = Infinity;
    for (const w of walls) {
      if (!w.alive) continue;
      const dx = this.position.x - w.x;
      const dz = this.position.z - w.z;
      const lx = dx * Math.cos(w.rot) - dz * Math.sin(w.rot);
      const lz = dx * Math.sin(w.rot) + dz * Math.cos(w.rot);
      const cx = clamp(lx, -w.width / 2, w.width / 2);
      const cz = clamp(lz, -0.55, 0.55);
      const d = Math.hypot(lx - cx, lz - cz);
      if (d < this.radius * 0.9 + 0.75 && d < bestD) {
        bestD = d;
        best = w;
      }
    }
    if (!best) return;
    const dmg = (this.def.isBoss ? 85 : this.ai === 'brute' ? 55 : this.ai === 'ranger' ? 18 : 24) * this.damageMult;
    best.takeDamage(dmg);
    this.wallCooldown = this.def.isBoss ? 0.85 : 0.62;
    void dt;
    void sys;
  }

  _applyMovement(dt, speedFactor) {
    const k = Math.exp(-5.5 * dt);
    const vx = this.moveX * this.moveSpeed * speedFactor + this.knockVel.x;
    const vz = this.moveZ * this.moveSpeed * speedFactor + this.knockVel.z;
    this.position.x += vx * dt;
    this.position.z += vz * dt;
    this.knockVel.x *= k;
    this.knockVel.z *= k;

    const player = this.game.player;
    const pdx = this.position.x - player.position.x;
    const pdz = this.position.z - player.position.z;
    const pd = Math.hypot(pdx, pdz);
    const minPD = this.radius * 0.82 + 0.46;
    if (pd > 0.0001 && pd < minPD) {
      const push = minPD - pd;
      this.position.x += (pdx / pd) * push;
      this.position.z += (pdz / pd) * push;
    }

    const maxR = ARENA_RADIUS - 3 - this.radius;
    const rad = Math.hypot(this.position.x, this.position.z);
    if (rad > maxR) {
      const s = maxR / rad;
      this.position.x *= s;
      this.position.z *= s;
    }

    const feet = this.position.y;
    const hit = this.game.colliders.resolveCircle(this.position, this.radius * 0.82, feet, 0.9, 'enemy');
    if (hit) this._tryBreakWall(dt);
    this.position.y = terrainHeight(this.position.x, this.position.z);

    const moving = Math.hypot(vx, vz) > 0.25;
    if (moving) this.stepPhase += dt * (this.ai === 'brute' || this.ai === 'boss' ? 3.2 : 6.5) * (0.6 + this.moveSpeed * 0.12);
  }

  _hasLineOfSight(from, to) {
    // Vetor dedicado: `from` pode ser um temporário compartilhado (_v1).
    _losDir.subVectors(to, from);
    const dist = _losDir.length();
    if (dist < 0.2) return true;
    _losDir.multiplyScalar(1 / dist);
    const col = this.game.colliders.raycast(from, _losDir, dist - 0.3, {});
    if (col) return false;
    return true;
  }

  _playerChest() {
    return _v2.set(
      this.game.player.position.x,
      this.game.player.position.y + (this.game.player.sliding ? 0.6 : this.game.player.crouching ? 0.78 : 1.0),
      this.game.player.position.z,
    );
  }

  _hitPlayer(amount, kind, srcX = this.position.x, srcZ = this.position.z) {
    const game = this.game;
    if (!game.player.alive) return false;
    game.damagePlayer(amount * this.damageMult, { kind, source: this, x: srcX, z: srcZ });
    return true;
  }

  // ---- Atualização principal ------------------------------------------------
  update(dt) {
    if (!this.alive) return;
    const game = this.game;
    if (game.state !== 'playing') return;

    this.hitFlash = Math.max(0, this.hitFlash - dt * 5);

    if (this.spawning) {
      this.spawnTimer -= dt;
      const k = clamp(1 - this.spawnTimer / this.spawnTotal, 0, 1);
      const e = 1 - Math.pow(1 - k, 3);
      this.group.scale.setScalar(1);
      this.group.scale.y = 0.12 + 0.88 * e;
      this.group.position.set(this.position.x, this.position.y - (1 - e) * this.height * 0.65, this.position.z);
      if (this.spawnTimer <= 0) {
        this.spawning = false;
        this.targetable = true;
        this.state = 'chase';
        this.group.scale.set(1, 1, 1);
      }
      return;
    }

    if (this.frozen > 0) {
      this.frozen = Math.max(0, this.frozen - dt);
      this.chill = 1;
      this.moveSpeed = 0;
      if (this.frozen <= 0) {
        this.chill = 0.25;
        this.cooldown = Math.max(this.cooldown, 0.35);
        this.iceShell.visible = false;
      }
      this._updateVisual(dt, true);
      return;
    }

    if (this.chill > 0) this.chill = Math.max(0, this.chill - dt * 0.14);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);

    const slowFactor = 1 - 0.55 * clamp(this.chill, 0, 1);
    const player = game.player;
    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    this.moveX = 0;
    this.moveZ = 0;
    this.moveSpeed = 0;

    if (this.state === 'windup') {
      this._facePlayer(dt, 5);
      this.windup -= dt;
      const done = this.windup <= 0;
      switch (this.ai) {
        case 'stalker':
          if (done) this._finishStalkerMelee(dist);
          break;
        case 'ranger':
          if (done) this._finishRangerShot();
          break;
        case 'shaman':
          if (done) this._finishShamanMortar();
          break;
        case 'brute':
          if (done) this._finishBruteSlam();
          break;
        case 'boss':
          if (done) this._finishBossAttack();
          break;
        default:
          break;
      }
    } else {
      switch (this.ai) {
        case 'stalker':
          this._updateStalker(dt, dist, dx, dz);
          break;
        case 'ranger':
          this._updateRanger(dt, dist, dx, dz);
          break;
        case 'shaman':
          this._updateShaman(dt, dist, dx, dz);
          break;
        case 'brute':
          this._updateBrute(dt, dist, dx, dz);
          break;
        case 'boss':
          this._updateBoss(dt, dist, dx, dz);
          break;
        default:
          break;
      }
    }

    if (player.alive) this._applyMovement(dt, slowFactor);
    this._updateVisual(dt, false);
    void _dir;
    void _prev;
  }

  // ---- IA: Espectro ---------------------------------------------------------
  _updateStalker(dt, dist, dx, dz) {
    const def = this.def;
    this._facePlayer(dt, 9);
    const nx = dx / (dist || 1);
    const nz = dz / (dist || 1);
    const px = -nz;
    const pz = nx;
    const sway = Math.sin(this.game.time * 2.4 + this.seed) * 0.4;
    if (dist > def.melee.range * 0.82) {
      this.moveX = nx + px * sway;
      this.moveZ = nz + pz * sway;
      this.moveSpeed = def.speed;
    } else if (dist > 0.9) {
      this.moveX = nx * 0.4 + px * this.strafeDir * 0.6;
      this.moveZ = nz * 0.4 + pz * this.strafeDir * 0.6;
      this.moveSpeed = def.speed * 0.55;
    }
    if (this.cooldown <= 0 && dist <= def.melee.range && this.game.player.alive) {
      this._startWindup('melee', def.melee.windup);
      this.lungeDir = { x: nx, z: nz };
      this.game.effects.ring(new THREE.Vector3(this.position.x, this.position.y, this.position.z), {
        startRadius: 0.3,
        endRadius: 1.9,
        color: 0xff5a8c,
        life: def.melee.windup,
        opacity: 0.75,
      });
    }
  }

  _finishStalkerMelee(dist) {
    const def = this.def;
    const player = this.game.player;
    if (player.alive && dist <= def.melee.range + 0.75 && Math.abs(player.position.y - this.position.y) < 2.2) {
      this._hitPlayer(def.melee.damage, 'melee');
    }
    this.game.effects.burst({
      x: this.position.x,
      y: this.position.y + 1.1,
      z: this.position.z,
      count: 8,
      color: def.uiColor,
      colorEnd: 0x3a1024,
      speed: [2, 5],
      life: [0.2, 0.4],
      size: [0.06, 0.14],
      gravity: -3,
      drag: 2,
    });
    this._setChase();
    this.cooldown = def.melee.cooldown;
  }

  // ---- IA: Tecelão ----------------------------------------------------------
  _updateRanger(dt, dist, dx, dz) {
    const def = this.def;
    const cfg = def.ranged;
    this._facePlayer(dt, 7);
    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir *= -1;
      this.strafeTimer = rand(1.3, 2.8);
    }
    const nx = dx / (dist || 1);
    const nz = dz / (dist || 1);
    const px = -nz * this.strafeDir;
    const pz = nx * this.strafeDir;
    let mx = px * 0.85;
    let mz = pz * 0.85;
    if (dist < cfg.minRange + 1.5) {
      mx += -nx * 1.4;
      mz += -nz * 1.4;
    } else if (dist < cfg.preferred - 2.5) {
      mx += -nx * 0.7;
      mz += -nz * 0.7;
    } else if (dist > cfg.preferred + 3.5 || dist > cfg.maxRange) {
      mx += nx * 1.25;
      mz += nz * 1.25;
    }
    this.moveX = mx;
    this.moveZ = mz;
    this.moveSpeed = def.speed;

    if (this.cooldown <= 0 && dist >= cfg.minRange - 1 && dist <= cfg.maxRange) {
      const from = _v1.set(this.position.x, this.position.y + this.height * 0.68, this.position.z);
      const to = this._playerChest().clone();
      if (this._hasLineOfSight(from, to)) {
        this._startWindup('ranged', cfg.windup);
        this.aimPoint = to;
      }
    }
  }

  _finishRangerShot() {
    const def = this.def;
    const cfg = def.ranged;
    const player = this.game.player;
    const from = new THREE.Vector3(this.position.x, this.position.y + this.height * 0.68, this.position.z);
    const target = this._playerChest().clone();
    // Pequena previsão de movimento
    target.x += player.velocity.x * 0.18;
    target.z += player.velocity.z * 0.18;
    const dir = target.sub(from).normalize();
    this.sys.spawnProjectile({
      x: from.x,
      y: from.y,
      z: from.z,
      dx: dir.x,
      dy: dir.y,
      dz: dir.z,
      speed: cfg.projectileSpeed,
      radius: cfg.radius,
      damage: cfg.damage * this.damageMult,
      color: def.uiColor,
      source: this,
      life: 3.4,
    });
    this.game.audio?.play('enemyShot', { pitch: rand(0.92, 1.08) });
    this.game.effects.flashLight(from, def.uiColor, 26, 10, 0.18);
    this.game.effects.impactPulse(from, def.uiColor, 0.45);
    this._setChase();
    this.cooldown = cfg.cooldown * rand(0.9, 1.1);
  }

  // ---- IA: Arauto -----------------------------------------------------------
  _updateShaman(dt, dist, dx, dz) {
    const def = this.def;
    const cfg = def.mortar;
    this._facePlayer(dt, 4);
    const nx = dx / (dist || 1);
    const nz = dz / (dist || 1);
    const px = -nz * this.strafeDir;
    const pz = nx * this.strafeDir;
    let mx = px * 0.7;
    let mz = pz * 0.7;
    if (dist < cfg.minRange + 1) {
      mx += -nx * 1.25;
      mz += -nz * 1.25;
    } else if (dist > cfg.maxRange - 3) {
      mx += nx * 1.1;
      mz += nz * 1.1;
    }
    this.moveX = mx;
    this.moveZ = mz;
    this.moveSpeed = def.speed;

    if (this.cooldown <= 0 && dist <= cfg.maxRange + 2 && dist >= cfg.minRange - 4 && this.game.player.alive) {
      this._startWindup('mortar', cfg.windup);
      const player = this.game.player;
      const targets = [];
      for (let i = 0; i < cfg.count; i++) {
        let tx = player.position.x;
        let tz = player.position.z;
        if (i > 0) {
          const a = rand(0, Math.PI * 2);
          const r = rand(0.6, 1) * cfg.spread;
          tx += Math.cos(a) * r;
          tz += Math.sin(a) * r;
        }
        // Leve previsão
        tx += player.velocity.x * 0.35;
        tz += player.velocity.z * 0.35;
        const rr = Math.hypot(tx, tz);
        const maxR = ARENA_RADIUS - 2.5;
        if (rr > maxR) {
          tx *= maxR / rr;
          tz *= maxR / rr;
        }
        const tg = this.sys.createTelegraph({
          x: tx,
          z: tz,
          radius: cfg.radius,
          duration: cfg.windup + 0.55,
          color: 0xff6a3d,
        });
        this.mortarTelegraphs.push(tg);
        targets.push({ x: tx, z: tz, radius: cfg.radius, damage: cfg.damage * this.damageMult });
      }
      this.pendingTargets = targets;
    }
  }

  _finishShamanMortar() {
    const targets = this.pendingTargets || [];
    this.mortarTelegraphs = [];
    this.pendingTargets = null;
    for (const t of targets) {
      this.sys.spawnMeteor({
        x: t.x,
        z: t.z,
        radius: t.radius,
        damage: t.damage,
        delay: 0.55,
        color: this.def.uiColor,
        source: this,
      });
    }
    if (targets.length) {
      this.game.audio?.play('mortarLaunch');
      this.game.effects.flashLight(new THREE.Vector3(this.position.x, this.position.y + 1.8, this.position.z), this.def.uiColor, 55, 14, 0.3);
    }
    this._setChase();
    this.cooldown = this.def.mortar.cooldown * rand(0.9, 1.12);
  }

  // ---- IA: Colosso ----------------------------------------------------------
  _updateBrute(dt, dist, dx, dz) {
    const def = this.def;
    const cfg = def.slam;
    this._facePlayer(dt, 4.5);
    const nx = dx / (dist || 1);
    const nz = dz / (dist || 1);
    if (dist > cfg.range * 0.72) {
      this.moveX = nx;
      this.moveZ = nz;
      this.moveSpeed = def.speed;
    }
    if (this.cooldown <= 0 && dist <= cfg.range && this.game.player.alive) {
      this._startWindup('slam', cfg.windup);
      this.telegraph = this.sys.createTelegraph({ x: this.position.x, z: this.position.z, radius: cfg.radius, duration: cfg.windup, color: 0xff7a4a, follow: this });
    }
  }

  _finishBruteSlam() {
    const def = this.def;
    const cfg = def.slam;
    const pos = this.position;
    if (this.telegraph) {
      this.sys.cancelTelegraph(this.telegraph);
      this.telegraph = null;
    }
    const ground = new THREE.Vector3(pos.x, pos.y, pos.z);
    this.game.effects.ring(ground, { startRadius: 0.8, endRadius: cfg.radius, color: 0xff7a4a, life: 0.42, opacity: 0.95 });
    this.game.effects.burst({
      x: pos.x,
      y: pos.y + 0.3,
      z: pos.z,
      count: 26,
      color: 0xffc08a,
      colorEnd: 0x8a3b2a,
      speed: [2, 8],
      up: 0.6,
      life: [0.3, 0.7],
      size: [0.12, 0.3],
      sizeEnd: 0.02,
      gravity: -8,
      drag: 1.6,
    });
    this.game.effects.flashLight(ground.clone().setY(pos.y + 1.2), 0xff8a5c, 120, 22, 0.32);
    this.game.audio?.play('explosion');
    const player = this.game.player;
    const pd = Math.hypot(player.position.x - pos.x, player.position.z - pos.z);
    const dy = Math.abs(player.position.y - pos.y);
    if (player.alive && pd <= cfg.radius && dy < 3.2) {
      this._hitPlayer(cfg.damage, 'slam');
    }
    if (pd < cfg.radius * 2) player.addShake(0.35 * (1 - pd / (cfg.radius * 2)));
    // Quebra muralhas próximas
    this.sys.damageWallsNear(pos.x, pos.z, cfg.radius, 90 * this.damageMult);
    this._setChase();
    this.cooldown = cfg.cooldown;
  }

  // ---- IA: Titã do Degelo ---------------------------------------------------
  _updateBoss(dt, dist, dx, dz) {
    const def = this.def;
    const enraged = this.hp / this.maxHp < 0.34;
    const cdMult = enraged ? 0.72 : 1;
    const speedMult = enraged ? 1.25 : 1;
    this.slamCd = Math.max(0, this.slamCd - dt);
    this.fanCd = Math.max(0, this.fanCd - dt);
    this._facePlayer(dt, 3.4);
    const nx = dx / (dist || 1);
    const nz = dz / (dist || 1);

    if (this.summonPending) {
      this.summonPending = false;
      this._startWindup('summon', 1.05);
      this.attackKind = 'summon';
      this.summonSlot = this.summonedAt.findIndex((v) => !v);
      this.pendingSummonSlot = this.summonSlot;
      this._addBossTelegraphsForSummon();
      return;
    }

    if (dist <= def.slam.range * 0.92 && this.slamCd <= 0) {
      this._startWindup('slam', def.slam.windup);
      this.telegraph = this.sys.createTelegraph({ x: this.position.x, z: this.position.z, radius: def.slam.radius, duration: def.slam.windup, color: 0xff4b7d, follow: this });
      return;
    }
    if (dist > 8.5 && this.fanCd <= 0) {
      this._startWindup('fan', def.fan.windup);
      return;
    }

    if (dist > def.slam.range * 0.68) {
      this.moveX = nx;
      this.moveZ = nz;
      this.moveSpeed = def.speed * speedMult;
    }
    // Aura persistente
    if (this.model.parts.aura) {
      this.model.parts.aura.material.opacity = (enraged ? 0.8 : 0.45) + Math.sin(this.game.time * 4) * 0.1;
    }
    this.enraged = enraged;
  }

  _addBossTelegraphsForSummon() {
    this.summonTelegraphs = [];
    const count = Math.max(4, Math.min(5, this.def.summons?.length || 4));
    const baseR = this.radius + 2.0;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + this.yaw + 0.6;
      let sx = this.position.x + Math.cos(a) * baseR;
      let sz = this.position.z + Math.sin(a) * baseR;
      const rr = Math.hypot(sx, sz);
      const maxR = ARENA_RADIUS - 5;
      if (rr > maxR) {
        sx *= maxR / rr;
        sz *= maxR / rr;
      }
      const tg = this.sys.createTelegraph({ x: sx, z: sz, radius: 1.9, duration: 1.05, color: 0xff6a9a });
      this.mortarTelegraphs.push(tg);
      this.summonTelegraphs.push({ x: sx, z: sz });
    }
  }

  _finishBossAttack() {
    const def = this.def;
    const pos = this.position;
    const kind = this.attackKind;
    if (kind === 'slam') {
      if (this.telegraph) {
        this.sys.cancelTelegraph(this.telegraph);
        this.telegraph = null;
      }
      const cfg = def.slam;
      this.game.effects.nova(new THREE.Vector3(pos.x, pos.y, pos.z), cfg.radius * 0.7);
      this.game.effects.explosion(new THREE.Vector3(pos.x, pos.y + 0.2, pos.z), 0xff4b7d, cfg.radius * 0.6);
      this.game.audio?.play('explosion');
      this.game.audio?.play('bossRoar');
      const player = this.game.player;
      const pd = Math.hypot(player.position.x - pos.x, player.position.z - pos.z);
      const dy = Math.abs(player.position.y - pos.y);
      if (player.alive && pd <= cfg.radius && dy < 4.2) this._hitPlayer(cfg.damage, 'slam');
      if (pd < cfg.radius * 2.1) player.addShake(0.55 * (1 - pd / (cfg.radius * 2.1)));
      this.sys.damageWallsNear(pos.x, pos.z, cfg.radius, 140 * this.damageMult);
      this.slamCd = cfg.cooldown * (this.enraged ? 0.72 : 1);
    } else if (kind === 'fan') {
      const cfg = def.fan;
      const from = new THREE.Vector3(pos.x, pos.y + 3.9, pos.z);
      const target = this._playerChest();
      const baseAng = Math.atan2(target.x - from.x, target.z - from.z);
      const elevY = (target.y - from.y) / Math.max(1, Math.hypot(target.x - from.x, target.z - from.z));
      for (let i = 0; i < cfg.count; i++) {
        const t = (i - (cfg.count - 1) / 2) / (cfg.count - 1);
        const ang = baseAng + t * cfg.spread * 2;
        const dx = Math.sin(ang);
        const dz = Math.cos(ang);
        const dy = clamp(elevY + t * 0.04, -0.35, 0.35);
        const len = Math.hypot(dx, dy, dz);
        this.sys.spawnProjectile({
          x: from.x,
          y: from.y,
          z: from.z,
          dx: dx / len,
          dy: dy / len,
          dz: dz / len,
          speed: cfg.projectileSpeed,
          radius: 0.34,
          damage: cfg.damage * this.damageMult,
          color: def.uiColor,
          source: this,
          life: 4,
          big: true,
        });
      }
      this.game.audio?.play('enemyShot', { pitch: 0.7 });
      this.game.effects.impactPulse(from, 0xff4b7d, 1.4);
      this.game.effects.flashLight(from, 0xff4b7d, 120, 22, 0.3);
      this.game.player.addShake(0.18);
      this.fanCd = cfg.cooldown * (this.enraged ? 0.72 : 1);
    } else if (kind === 'summon') {
      const spots = this.summonTelegraphs || [];
      for (const t of this.mortarTelegraphs) this.sys.cancelTelegraph(t);
      this.mortarTelegraphs = [];
      this.summonTelegraphs = [];
      const kinds = this.def.summons?.length ? this.def.summons : ['stalker', 'stalker', 'ranger', 'shaman'];
      const tier = Math.floor((this.wave || 1) / 5);
      for (let i = 0; i < spots.length && i < kinds.length; i++) {
        const spot = spots[i];
        const type = kinds[(i + tier) % kinds.length];
        this.game.enemies.spawn(type, spot.x, spot.z, {
          wave: this.wave,
          hpMult: (this.spawnHpMult || 1) * 0.82,
          damageMult: this.spawnDmgMult || 1,
          summoned: true,
        });
      }
      this.game.audio?.play('summon');
      this.game.audio?.play('bossRoar');
      const slot = this.pendingSummonSlot;
      if (slot >= 0) this.summonedAt[slot] = true;
      const frac = this.hp / this.maxHp;
      // Recheca se outro limiar já foi atingido
      for (let i = 0; i < def.summonAt.length; i++) {
        if (!this.summonedAt[i] && frac <= def.summonAt[i]) this.summonPending = true;
      }
    }
    this._setChase();
  }

  // ---- Visual ---------------------------------------------------------------
  _updateVisual(dt, frozen) {
    const parts = this.model.parts;
    const t = this.game.time + this.phase;
    const cx = Math.cos(this.yaw);
    const sx = Math.sin(this.yaw);

    // Posição e flutuação
    let hover = 0;
    if (this.ai === 'shaman') hover = (this.def.hover ?? 0.55) + Math.sin(t * 1.9) * 0.18;
    else if (this.ai === 'boss') hover = 0.04 + Math.sin(t * 1.2) * 0.04;
    else if (this.ai === 'stalker') hover = frozen ? 0 : Math.abs(Math.sin(this.stepPhase)) * 0.06;
    if (!this.spawning) this.group.position.set(this.position.x, this.position.y + hover, this.position.z);
    this.group.rotation.y = this.yaw;
    this.group.rotation.x = 0;
    this.group.rotation.z = 0;

    // Reação a dano
    const flash = this.hitFlash;
    if (flash > 0 && !frozen) {
      this.group.scale.set(1 + flash * 0.06, 1 - flash * 0.05, 1 + flash * 0.06);
    } else if (!this.spawning) {
      this.group.scale.set(1, 1, 1);
    }
    this.mats.accent.emissiveIntensity = (this.def.isBoss && this.enraged ? 3.4 : 2.2) + flash * 3.5 + Math.sin(t * 5) * 0.25;

    // Tinta de gelo
    const iceMix = frozen ? 1 : clamp(this.chill, 0, 1) * 0.55;
    if (iceMix > 0.01) {
      this.mats.body.color.copy(this.mats.baseBody).lerp(_v3.set(0x8fe6ff), iceMix * 0.85);
      this.mats.dark.color.copy(this.mats.baseDark).lerp(_v3.set(0x5fb7d8), iceMix * 0.75);
      this.mats.body.emissiveIntensity = iceMix * 0.9;
      this.mats.dark.emissiveIntensity = iceMix * 0.7;
    } else {
      this.mats.body.color.copy(this.mats.baseBody);
      this.mats.dark.color.copy(this.mats.baseDark);
      this.mats.body.emissiveIntensity = 0;
      this.mats.dark.emissiveIntensity = 0;
    }
    this.iceShell.visible = frozen || this.chill > 0.82;
    this.iceShellMat.opacity = frozen ? 0.34 : clamp((this.chill - 0.82) / 0.18, 0, 1) * 0.2;
    this.iceShell.rotation.y = t * 0.6;

    if (frozen || dt <= 0) return;

    const wind = this.state === 'windup';
    const wk = wind ? 1 - clamp(this.windup / Math.max(0.001, this.windupTotal), 0, 1) : 0;
    const moveAmt = clamp(this.moveSpeed / 4, 0, 1);
    const stride = Math.sin(this.stepPhase);

    const ai = this.ai;
    if (ai === 'stalker') {
      const lunge = wind ? wk * 0.35 : 0;
      parts.core.rotation.x = 0.12 + lunge;
      parts.core.position.y = Math.sin(t * 3.2) * 0.04;
      parts.armL.rotation.x = -stride * 0.55 * moveAmt - wk * 1.4;
      parts.armR.rotation.x = stride * 0.55 * moveAmt - wk * 1.4;
      parts.armL.rotation.z = 0.08 + wk * 0.5;
      parts.armR.rotation.z = -0.08 - wk * 0.5;
      parts.head.rotation.x = -lunge * 0.4;
    } else if (ai === 'ranger') {
      parts.core.position.y = Math.abs(stride) * 0.07 * moveAmt;
      parts.core.rotation.z = stride * 0.04 * moveAmt;
      parts.head.rotation.y = Math.sin(t * 1.3) * 0.12;
      parts.staff.rotation.x = wind ? -wk * 0.55 : 0;
      parts.orb.scale.setScalar(0.28 + (wind ? wk * 0.34 : Math.sin(t * 4) * 0.03));
      parts.arm.rotation.x = wind ? -0.12 - wk * 0.28 : 0;
      parts.arm.rotation.z = 0;
    } else if (ai === 'shaman') {
      parts.core.position.y = Math.sin(t * 1.8) * 0.08;
      parts.core.rotation.y = Math.sin(t * 0.8) * 0.14;
      parts.orbit.rotation.y = t * (wind ? 2.4 : 0.75);
      parts.halo.rotation.z = t * 0.5;
      parts.head.rotation.x = wind ? -wk * 0.35 : Math.sin(t * 1.4) * 0.05;
      for (let i = 0; i < parts.stones.length; i++) parts.stones[i].rotation.y += dt * (1 + i * 0.3);
    } else if (ai === 'brute') {
      parts.core.position.y = Math.abs(stride) * 0.05 * moveAmt;
      parts.core.rotation.z = stride * 0.035 * moveAmt;
      const raise = wind ? Math.sin(Math.min(1, wk) * Math.PI) * 0.9 : 0;
      const strike = wind ? wk * -1.15 : 0;
      parts.armL.rotation.x = wind ? -strike : -stride * 0.3 * moveAmt;
      parts.armR.rotation.x = wind ? -strike : stride * 0.3 * moveAmt;
      parts.armL.rotation.z = wind ? 0.25 + wk * 0.5 : 0.05;
      parts.armR.rotation.z = wind ? -0.25 - wk * 0.5 : -0.05;
      const armBaseY = parts.armBaseY ?? 2.36;
      parts.armL.position.y = armBaseY + raise * 0.35;
      parts.armR.position.y = armBaseY + raise * 0.35;
      parts.head.rotation.x = wind ? wk * 0.25 : 0;
    } else if (ai === 'boss') {
      const cfgT = this.def.slam.windup;
      const wk2 = wind && this.attackKind === 'slam' ? 1 - clamp(this.windup / cfgT, 0, 1) : 0;
      const fkW = wind && this.attackKind === 'fan' ? wk : 0;
      const sw = wind && this.attackKind === 'summon' ? wk : 0;
      parts.core.position.y = Math.abs(stride) * 0.045 * moveAmt + sw * 0.15;
      parts.core.rotation.z = stride * 0.025 * moveAmt;
      const armUp = wk2 * 1.35 + fkW * 0.8 + sw * 1.1;
      parts.armL.rotation.x = -armUp - stride * 0.22 * moveAmt;
      parts.armR.rotation.x = -armUp + stride * 0.22 * moveAmt;
      parts.armL.rotation.z = 0.08 + wk2 * 0.45 + sw * 0.5;
      parts.armR.rotation.z = -0.08 - wk2 * 0.45 - sw * 0.5;
      parts.head.rotation.x = -wk2 * 0.25 + Math.sin(t * 1.1) * 0.03;
      parts.crown.rotation.y = Math.sin(t * 0.9) * 0.06;
      parts.halo.rotation.z = t * 0.35;
      parts.chestCore.scale.setScalar(1);
      const pulse = 1 + Math.sin(t * 5) * 0.06 + flash * 0.15;
      parts.chestCore.scale.set(pulse, pulse, 1);
      parts.wings.rotation.x = Math.sin(t * 1.3) * 0.03 - sw * 0.25;
      if (this.bossLight) this.bossLight.intensity = (this.enraged ? 64 : 42) + Math.sin(t * 5) * 8;
    }
    void cx;
    void sx;
    void _v1;
  }
}

// ---------------------------------------------------------------------------
// Sistema de inimigos: projéteis, meteoros, telegrafias e gerenciamento
// ---------------------------------------------------------------------------
function segmentSphereDistSq(p0x, p0y, p0z, p1x, p1y, p1z, cx, cy, cz) {
  const abx = p1x - p0x;
  const aby = p1y - p0y;
  const abz = p1z - p0z;
  const lenSq = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (lenSq > 1e-9) t = clamp(((cx - p0x) * abx + (cy - p0y) * aby + (cz - p0z) * abz) / lenSq, 0, 1);
  const dx = p0x + abx * t - cx;
  const dy = p0y + aby * t - cy;
  const dz = p0z + abz * t - cz;
  return dx * dx + dy * dy + dz * dz;
}

export class EnemySystem {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.projectiles = [];
    this.hazards = [];
    this.telegraphs = [];
    this.nextId = 1;
    this.time = 0;
    this.boss = null;
    this.tgCursor = 0;
    this.projectileMaterials = new Map();

    const scene = game.engine.scene;
    for (let i = 0; i < 28; i++) {
      const group = new THREE.Group();
      group.visible = false;
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff6a4a,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      });
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0xff6a4a,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      });
      const ring = new THREE.Mesh(telegraphRingGeo, ringMat);
      const fill = new THREE.Mesh(telegraphFillGeo, fillMat);
      fill.position.y = -0.01;
      ring.renderOrder = 2;
      fill.renderOrder = 1;
      group.add(fill, ring);
      scene.add(group);
      this.telegraphs.push({ group, ring, fill, active: false, t: 0, duration: 1, radius: 3, x: 0, z: 0, follow: null, color: 0xff6a4a });
    }
  }

  // ---- Gestão ---------------------------------------------------------------
  reset() {
    for (const e of this.list) {
      e.cancelWindup();
      e._dispose();
    }
    this.list = [];
    this.boss = null;
    for (const p of this.projectiles) this.game.engine.scene.remove(p.group);
    this.projectiles = [];
    for (const h of this.hazards) this.game.engine.scene.remove(h.group);
    this.hazards = [];
    this.cancelAllTelegraphs();
  }

  spawn(type, x, z, opts = {}) {
    if (!ENEMIES[type]) return null;
    if (this.list.length >= ENEMY_CAP) return null;
    // Evita nascer dentro de estruturas
    const y = terrainHeight(x, z);
    if (!opts.summoned && this.game.colliders.overlapAt(x, z, ENEMIES[type].radius * 0.9 + 0.5, y, 0.9, 'enemy')) {
      return null;
    }
    const enemy = new Enemy(this, type, x, z, opts);
    enemy.spawnHpMult = opts.hpMult || 1;
    enemy.spawnDmgMult = opts.damageMult || 1;
    this.list.push(enemy);
    if (ENEMIES[type].isBoss) this.boss = enemy;
    this.game.effects.spawnPortal(new THREE.Vector3(x, y, z), ENEMIES[type].uiColor);
    return enemy;
  }

  removeEnemy(enemy) {
    const idx = this.list.indexOf(enemy);
    if (idx >= 0) this.list.splice(idx, 1);
    if (this.boss === enemy) this.boss = null;
  }

  aliveCount() {
    return this.list.length;
  }

  getBoss() {
    return this.boss && this.boss.alive ? this.boss : null;
  }

  // ---- Telegrafias ----------------------------------------------------------
  createTelegraph(opts) {
    const slot = this.telegraphs.find((t) => !t.active) || this.telegraphs[this.tgCursor++ % this.telegraphs.length];
    if (slot.active) this.cancelTelegraph(slot);
    slot.active = true;
    slot.t = 0;
    slot.duration = opts.duration || 1;
    slot.radius = opts.radius || 3;
    slot.x = opts.x || 0;
    slot.z = opts.z || 0;
    slot.follow = opts.follow || null;
    slot.color = opts.color ?? 0xff6a4a;
    slot.ring.material.color.setHex(slot.color);
    slot.fill.material.color.setHex(slot.color);
    slot.group.visible = true;
    const gy = terrainHeight(slot.x, slot.z) + 0.08;
    slot.group.position.set(slot.x, gy, slot.z);
    slot.ring.scale.set(slot.radius, 1, slot.radius);
    slot.fill.scale.set(0.05, 1, 0.05);
    slot.ring.material.opacity = 0.8;
    slot.fill.material.opacity = 0.12;
    return slot;
  }

  cancelTelegraph(slot) {
    if (!slot) return;
    slot.active = false;
    slot.follow = null;
    slot.group.visible = false;
  }

  cancelAllTelegraphs() {
    for (const t of this.telegraphs) this.cancelTelegraph(t);
  }

  _updateTelegraphs(dt) {
    for (const s of this.telegraphs) {
      if (!s.active) continue;
      s.t += dt;
      if (s.follow && s.follow.alive) {
        s.x = s.follow.position.x;
        s.z = s.follow.position.z;
      }
      const k = clamp(s.t / s.duration, 0, 1);
      const gy = terrainHeight(s.x, s.z) + 0.08;
      s.group.position.set(s.x, gy, s.z);
      s.ring.scale.set(s.radius, 1, s.radius);
      const fillR = Math.max(0.06, s.radius * k);
      s.fill.scale.set(fillR, 1, fillR);
      s.ring.material.opacity = 0.65 + 0.25 * Math.sin(s.t * 22);
      s.fill.material.opacity = 0.1 + 0.22 * k;
      if (s.t >= s.duration) {
        s.active = false;
        s.follow = null;
        s.group.visible = false;
      }
    }
  }

  // ---- Projéteis ------------------------------------------------------------
  _projectileMats(color) {
    let pair = this.projectileMaterials.get(color);
    if (!pair) {
      const core = new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false });
      const halo = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
      pair = { core, halo };
      this.projectileMaterials.set(color, pair);
    }
    return pair;
  }

  spawnProjectile(opts) {
    const mats = this._projectileMats(opts.color ?? 0xff9d52);
    const r = opts.radius || 0.24;
    const group = new THREE.Group();
    const big = Boolean(opts.big);
    const core = new THREE.Mesh(GEO.sphere, mats.core);
    core.scale.setScalar(r * (big ? 3.2 : 2.8));
    const halo = new THREE.Mesh(GEO.sphere, mats.halo);
    halo.scale.setScalar(r * (big ? 6.8 : 6.0));
    group.add(core, halo);
    group.position.set(opts.x, opts.y, opts.z);
    this.game.engine.scene.add(group);
    const speed = opts.speed || 18;
    this.projectiles.push({
      x: opts.x,
      y: opts.y,
      z: opts.z,
      vx: opts.dx * speed,
      vy: opts.dy * speed,
      vz: opts.dz * speed,
      radius: r,
      damage: opts.damage || 10,
      source: opts.source || null,
      life: opts.life || 3.2,
      age: 0,
      trailTimer: 0,
      color: opts.color ?? 0xff9d52,
      group,
      halo,
    });
    return group;
  }

  _updateProjectiles(dt) {
    const game = this.game;
    const colliders = game.colliders;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.age += dt;
      if (p.life <= 0) {
        this._killProjectile(i, false);
        continue;
      }
      _prev.set(p.x, p.y, p.z);
      const nx = p.x + p.vx * dt;
      const ny = p.y + p.vy * dt;
      const nz = p.z + p.vz * dt;
      _dir.set(nx - p.x, ny - p.y, nz - p.z);
      const len = _dir.length();
      if (len < 1e-5) continue;
      _dir.multiplyScalar(1 / len);

      let blockT = Infinity;
      let blockHit = null;
      let blockTerrain = false;
      const col = colliders.raycast(_prev, _dir, len + 0.04, {});
      if (col) {
        blockT = col.t;
        blockHit = col;
      }
      if (ny <= terrainHeight(nx, nz) + 0.04) {
        const th = terrainHeight(nx, nz);
        if (th >= p.y - 0.3 || blockT === Infinity) {
          // Cruza o terreno em algum ponto do passo
          if (len < blockT) {
            blockT = len;
            blockTerrain = true;
          }
        }
      }

      if (blockT <= len) {
        const hx = _prev.x + _dir.x * blockT;
        const hy = _prev.y + _dir.y * blockT;
        const hz = _prev.z + _dir.z * blockT;
        if (blockHit && blockHit.collider.tag === 'wall' && blockHit.collider.ref) {
          blockHit.collider.ref.takeDamage(Math.max(18, p.damage * 1.6));
          game.audio?.play('wallBreak', { pitch: 1.2 });
        }
        game.effects.impactSparks(
          { x: hx, y: hy, z: hz },
          blockHit ? { x: blockHit.nx, y: blockHit.ny, z: blockHit.nz } : { x: 0, y: 1, z: 0 },
          true,
          p.color,
          5,
        );
        game.effects.impactPulse(new THREE.Vector3(hx, hy, hz), p.color, 0.45);
        this._killProjectile(i, false);
        continue;
      }

      const sph = game.player.getHitSphere();
      const rr = sph.r + p.radius * 0.8;
      if (game.player.alive) {
        const dsq = segmentSphereDistSq(_prev.x, _prev.y, _prev.z, nx, ny, nz, sph.x, sph.y, sph.z);
        if (dsq <= rr * rr) {
          game.damagePlayer(p.damage, { kind: 'projectile', source: p.source, x: _prev.x, z: _prev.z });
          game.effects.impactPulse(new THREE.Vector3(nx, ny, nz), p.color, 0.7);
          game.effects.burst({ x: nx, y: ny, z: nz, count: 12, color: p.color, colorEnd: 0x401020, speed: [2, 6], life: [0.2, 0.45], size: [0.06, 0.16], gravity: -2, drag: 1.5 });
          this._killProjectile(i, false);
          continue;
        }
      }

      p.x = nx;
      p.y = ny;
      p.z = nz;
      p.group.position.set(nx, ny, nz);
      p.halo.rotation.y += dt * 5;
      const pulse = 1 + Math.sin(p.age * 24) * 0.15;
      p.halo.scale.setScalar((p.radius * 6.4) * pulse);
      p.trailTimer -= dt;
      if (p.trailTimer <= 0) {
        p.trailTimer = 0.04;
        game.effects.burst({
          x: nx,
          y: ny,
          z: nz,
          count: 1,
          color: p.color,
          colorEnd: 0x3a0f1c,
          speed: [0.1, 0.6],
          life: [0.18, 0.34],
          size: [0.08, 0.16],
          sizeEnd: 0.01,
          gravity: 0,
          drag: 2.4,
          alpha: 0.8,
        });
      }
    }
  }

  _killProjectile(index, burst = true) {
    const p = this.projectiles[index];
    if (!p) return;
    if (burst) {
      this.game.effects.burst({ x: p.x, y: p.y, z: p.z, count: 8, color: p.color, colorEnd: 0x401020, speed: [1.5, 4.5], life: [0.18, 0.36], size: [0.06, 0.14], gravity: -2, drag: 2 });
    }
    this.game.engine.scene.remove(p.group);
    this.projectiles.splice(index, 1);
  }

  clearProjectilesNear(x, z, radius) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (Math.hypot(p.x - x, p.z - z) <= radius) {
        this.game.effects.burst({ x: p.x, y: p.y, z: p.z, count: 8, color: p.color, colorEnd: 0x9ff3ff, speed: [1.5, 4.5], life: [0.2, 0.45], size: [0.06, 0.16], gravity: -2, drag: 2 });
        this.game.engine.scene.remove(p.group);
        this.projectiles.splice(i, 1);
      }
    }
  }

  // ---- Meteoros -------------------------------------------------------------
  spawnMeteor(opts) {
    const color = opts.color ?? 0xff6a3d;
    const mats = this._projectileMats(color);
    const group = new THREE.Group();
    const core = new THREE.Mesh(GEO.octa, mats.core);
    core.scale.set(1.15, 1.5, 1.15);
    const halo = new THREE.Mesh(GEO.sphere, mats.halo);
    halo.scale.setScalar(4.4);
    group.add(core, halo);
    const ty = terrainHeight(opts.x, opts.z) + 0.3;
    const sx = opts.x + rand(-5, 5);
    const sz = opts.z + rand(-5, 5);
    const sy = ty + 24;
    group.position.set(sx, sy, sz);
    this.game.engine.scene.add(group);
    this.hazards.push({
      x: opts.x,
      z: opts.z,
      radius: opts.radius || 2.9,
      damage: opts.damage || 20,
      delay: opts.delay || 0.55,
      t: 0,
      sx,
      sy,
      sz,
      ty,
      color,
      source: opts.source || null,
      group,
      core,
      trailTimer: 0,
    });
  }

  _updateHazards(dt) {
    const game = this.game;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.t += dt;
      const k = clamp(h.t / h.delay, 0, 1);
      const gx = h.sx + (h.x - h.sx) * k;
      const gz = h.sz + (h.z - h.sz) * k;
      const gy = h.sy + (h.ty - h.sy) * (k * k);
      h.group.position.set(gx, gy, gz);
      h.group.rotation.x += dt * 4;
      h.group.rotation.z += dt * 3;
      h.trailTimer -= dt;
      if (h.trailTimer <= 0) {
        h.trailTimer = 0.035;
        game.effects.burst({
          x: gx,
          y: gy,
          z: gz,
          count: 2,
          color: 0xffd08a,
          colorEnd: 0xff5a2a,
          speed: [0.2, 1.2],
          life: [0.25, 0.5],
          size: [0.14, 0.3],
          sizeEnd: 0.02,
          gravity: -1.5,
          drag: 1.8,
          alpha: 0.9,
        });
      }
      if (k >= 1) {
        const y = terrainHeight(h.x, h.z);
        const pos = new THREE.Vector3(h.x, y + 0.25, h.z);
        game.effects.explosion(pos, h.color, h.radius);
        game.audio?.play('explosion');
        const player = game.player;
        const pd = Math.hypot(player.position.x - h.x, player.position.z - h.z);
        if (player.alive && pd <= h.radius) {
          const air = player.position.y - terrainHeight(player.position.x, player.position.z);
          if (air <= 1.35) {
            game.damagePlayer(h.damage, { kind: 'mortar', source: h.source, x: h.x, z: h.z });
          }
        }
        if (pd < h.radius * 2.3) player.addShake(0.55 * (1 - pd / (h.radius * 2.3)));
        this.damageWallsNear(h.x, h.z, h.radius, 75);
        game.engine.scene.remove(h.group);
        this.hazards.splice(i, 1);
      }
    }
  }

  damageWallsNear(x, z, radius, amount) {
    const walls = this.game.abilities?.walls || [];
    for (const w of walls) {
      if (!w.alive) continue;
      const d = Math.hypot(w.x - x, w.z - z);
      if (d <= radius + w.width * 0.45) w.takeDamage(amount);
    }
  }

  // ---- Separação e loop -----------------------------------------------------
  _separate() {
    const list = this.list;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alive) continue;
        const dx = b.position.x - a.position.x;
        const dz = b.position.z - a.position.z;
        const minD = (a.radius + b.radius) * 0.95;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minD * minD) continue;
        const d = Math.sqrt(dSq) || 0.001;
        const push = (minD - d) * 0.5;
        const nx = dx / d;
        const nz = dz / d;
        const aW = a.def.isBoss ? 0 : b.def.isBoss ? 2 : 1;
        const bW = b.def.isBoss ? 0 : a.def.isBoss ? 2 : 1;
        a.position.x -= nx * push * aW;
        a.position.z -= nz * push * aW;
        b.position.x += nx * push * bW;
        b.position.z += nz * push * bW;
      }
    }
  }

  update(dt) {
    const game = this.game;
    if (game.state !== 'playing') return;
    this.time += dt;

    for (let i = 0; i < this.list.length; i++) {
      const e = this.list[i];
      if (e && e.alive) e.update(dt);
      if (game.state !== 'playing') return;
    }
    this._separate();
    this._updateProjectiles(dt);
    if (game.state !== 'playing') return;
    this._updateHazards(dt);
    this._updateTelegraphs(dt);
  }
}
