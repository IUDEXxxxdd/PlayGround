// Terreno procedural do Vale Setentrião: colinas suaves, bacia central e borda montanhosa.
import * as THREE from '../../vendor/three.module.min.js';
import { fbm2, smoothstep, clamp, lerp, seededRandom, hash2 } from '../utils.js';
import { ARENA_RADIUS } from '../config.js';

const HILLS = [
  { x: -33, z: -29, r: 20, h: 5.6 },
  { x: 32, z: -28, r: 22, h: 5.0 },
  { x: 37, z: 31, r: 19, h: 4.0 },
  { x: -35, z: 33, r: 21, h: 4.8 },
  { x: -6, z: -52, r: 15, h: 3.4 },
  { x: 8, z: 50, r: 17, h: 3.2 },
];

const CENTER_FLAT_RADIUS = 11;

// Plataformas de campanha (nave, órbita, colmeia) substituem o relevo por um piso plano.
let groundOverride = null;

/** Define uma função de altura de piso para as fases fora do Vale (null restaura o terreno). */
export function setGroundOverride(fn) {
  groundOverride = typeof fn === 'function' ? fn : null;
}

/** Altura do terreno (função analítica — a mesma usada pela malha e pela física). */
export function terrainHeight(x, z) {
  if (groundOverride) return groundOverride(x, z);
  const distCenter = Math.hypot(x, z);
  const centerMask = smoothstep(CENTER_FLAT_RADIUS, CENTER_FLAT_RADIUS + 12, distCenter);
  let h = 0;
  for (let i = 0; i < HILLS.length; i++) {
    const hill = HILLS[i];
    const dx = x - hill.x;
    const dz = z - hill.z;
    const q = (dx * dx + dz * dz) / (hill.r * hill.r);
    h += hill.h * Math.exp(-q * 1.55);
  }
  h *= 0.1 + 0.9 * centerMask;
  const detailMask = smoothstep(8, 22, distCenter);
  h += (fbm2(x * 0.055 + 11.3, z * 0.055 - 4.7, 3) - 0.5) * 0.9 * detailMask;
  h += Math.sin(x * 0.21 + 0.4) * Math.cos(z * 0.19 - 0.8) * 0.1 * detailMask;
  // Borda: a arena é uma bacia cercada por uma muralha natural de gelo.
  const rimT = clamp((distCenter - (ARENA_RADIUS - 6)) / 30, 0, 1);
  if (rimT > 0) {
    const rimSmooth = rimT * rimT * (3 - 2 * rimT);
    h += rimSmooth * 24;
    h += (fbm2(x * 0.045 + 7.3, z * 0.045 - 2.1, 3) - 0.32) * rimSmooth * 9.5;
    h += Math.sin(x * 0.18 + z * 0.11) * rimSmooth * 1.6;
  } else {
    // Leve declive em direção ao centro para drenar o olhar até o Reator.
    h -= (1 - smoothstep(8, 30, distCenter)) * 0.25 * centerMask;
  }
  return h;
}

/** Normal aproximada do terreno. */
export function terrainNormal(x, z, target = new THREE.Vector3()) {
  const e = 0.55;
  const hL = terrainHeight(x - e, z);
  const hR = terrainHeight(x + e, z);
  const hD = terrainHeight(x, z - e);
  const hU = terrainHeight(x, z + e);
  target.set(hL - hR, 2 * e, hD - hU);
  return target.normalize();
}

/** Interseção raio × terreno por marcha + refinamento binário. */
export function raycastTerrain(origin, dir, maxDist, step = 0.9) {
  const startBelow = origin.y - terrainHeight(origin.x, origin.z);
  if (startBelow <= 0) return { t: 0, x: origin.x, y: origin.y, z: origin.z };
  let prevT = 0;
  let t = step;
  while (t <= maxDist) {
    const x = origin.x + dir.x * t;
    const y = origin.y + dir.y * t;
    const z = origin.z + dir.z * t;
    if (y <= terrainHeight(x, z)) {
      let lo = prevT;
      let hi = t;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) * 0.5;
        const mx = origin.x + dir.x * mid;
        const my = origin.y + dir.y * mid;
        const mz = origin.z + dir.z * mid;
        if (my <= terrainHeight(mx, mz)) hi = mid;
        else lo = mid;
      }
      const ht = hi;
      return { t: ht, x: origin.x + dir.x * ht, y: origin.y + dir.y * ht, z: origin.z + dir.z * ht };
    }
    prevT = t;
    t += step;
  }
  return null;
}

/** Textura procedural de gelo para o terreno (CanvasTexture). */
function createIceTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = seededRandom(90210);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#dbeaf4');
  grad.addColorStop(0.45, '#bfd6e6');
  grad.addColorStop(1, '#d3e4ef');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Manchas de neve/geada
  for (let i = 0; i < 260; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 8 + rng() * 38;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const bright = rng() > 0.45;
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.32)' : 'rgba(120,160,190,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Trincas de gelo
  for (let i = 0; i < 46; i++) {
    let x = rng() * size;
    let y = rng() * size;
    let angle = rng() * Math.PI * 2;
    const segments = 3 + Math.floor(rng() * 5);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segments; s++) {
      angle += (rng() - 0.5) * 1.1;
      const len = 12 + rng() * 44;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(70,110,140,${0.14 + rng() * 0.2})`;
    ctx.lineWidth = 0.8 + rng() * 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Grãos / brilho
  for (let i = 0; i < 2400; i++) {
    const a = rng() * 0.28;
    ctx.fillStyle = rng() > 0.35 ? `rgba(255,255,255,${a})` : `rgba(40,80,110,${a * 0.8})`;
    const s = 0.6 + rng() * 1.8;
    ctx.fillRect(rng() * size, rng() * size, s, s);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(13, 13);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Cria a malha do terreno com cores por vértice (neve nos altos, gelo azul nas baixas). */
export function createTerrain(quality) {
  const size = 240;
  const segments = quality.segments;
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const low = new THREE.Color(0x355a74);
  const mid = new THREE.Color(0x7fa6bf);
  const high = new THREE.Color(0xe6f3fb);
  const warm = new THREE.Color(0xc8dbe4);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);

    const r = Math.hypot(x, z);
    const noise = fbm2(x * 0.07 + 3.1, z * 0.07 - 8.2, 3);
    const heightMix = smoothstep(0.2, 4.8, h);
    const snowMix = clamp(0.18 + noise * 0.6 + heightMix * 0.55, 0, 1);
    c.copy(low).lerp(mid, smoothstep(0.0, 0.5, snowMix));
    c.lerp(high, smoothstep(0.42, 0.95, snowMix));
    // Variação quente muito sutil em cristas
    c.lerp(warm, clamp((noise - 0.62) * 1.2, 0, 1));

    // Escurece levemente a área do Reator para destacar as luzes
    const centerDark = 1 - (1 - smoothstep(4, 15, r)) * 0.32;
    // Clareia a borda congelada
    c.multiplyScalar(centerDark);
    if (r > ARENA_RADIUS - 6) {
      const rimH = smoothstep(0, 16, h - terrainHeight(x * 0.92, z * 0.92));
      c.lerp(high, rimH * 0.45);
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const tex = createIceTexture();
  // A textura é aplicada com repetição; UVs da PlaneGeometry vão de 0 a 1.
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.06,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terreno';
  return mesh;
}

/** Pequenos fragmentos de gelo brilhante para decorar o chão. */
export function scatterFrostDetails(scene, worldColliders) {
  const rng = seededRandom(4312);
  const geo = new THREE.CircleGeometry(1, 7);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x9eeeff,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const group = new THREE.Group();
  group.name = 'detalhes-de-gelo';
  for (let i = 0; i < 28; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 9 + rng() * 56;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (worldColliders.overlapAt(x, z, 1.2, terrainHeight(x, z), 0.5, 'player')) continue;
    const m = new THREE.Mesh(geo, mat);
    const s = 0.8 + rng() * 2.4;
    m.scale.set(s, 1, s * (0.5 + rng() * 0.6));
    m.position.set(x, terrainHeight(x, z) + 0.035, z);
    m.rotation.y = rng() * Math.PI * 2;
    group.add(m);
  }
  scene.add(group);
  return group;
}

/** Quebra-gelo decorativo: linhas luminosas ao redor do reator. */
export function addReactorGroundLines(scene) {
  const rng = seededRandom(778);
  const positions = [];
  const count = 16;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.16;
    const r0 = 5.4 + rng() * 0.8;
    const r1 = r0 + 2.2 + rng() * 3.8;
    const steps = 4;
    let prevX = Math.cos(ang) * r0;
    let prevZ = Math.sin(ang) * r0;
    let a = ang;
    for (let s = 1; s <= steps; s++) {
      a += (rng() - 0.5) * 0.24;
      const rr = r0 + ((r1 - r0) * s) / steps;
      const nx = Math.cos(a) * rr;
      const nz = Math.sin(a) * rr;
      positions.push(prevX, terrainHeight(prevX, prevZ) + 0.06, prevZ, nx, terrainHeight(nx, nz) + 0.06, nz);
      prevX = nx;
      prevZ = nz;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0x6fe6ff,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.name = 'linhas-do-reator';
  scene.add(lines);
  return lines;
}

export { HILLS, hash2, lerp };
