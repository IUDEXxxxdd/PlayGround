// Sistema de combate: hitscan com perfuração, dano crítico, queda por distância, gelo e feedback.
import * as THREE from '../../vendor/three.module.min.js';
import { emit } from '../utils.js';
import { raycastTerrain, terrainNormal } from '../world/terrain.js';

const _normal = new THREE.Vector3();
const _end = new THREE.Vector3();
const _hitPoint = new THREE.Vector3();

/** Interseção raio × esfera. Retorna t (>= 0) ou -1. */
function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const mx = ox - cx;
  const my = oy - cy;
  const mz = oz - cz;
  const b = mx * dx + my * dy + mz * dz;
  const c = mx * mx + my * my + mz * mz - r * r;
  if (c > 0 && b > 0) return -1;
  const disc = b * b - c;
  if (disc < 0) return -1;
  const sq = Math.sqrt(disc);
  const t = -b - sq;
  if (t >= 0) return t;
  const t2 = -b + sq;
  return t2 >= 0 ? 0 : -1;
}

export class CombatSystem {
  constructor(game) {
    this.game = game;
  }

  /**
   * Dispara um raio de arma. Retorna dados usados por armas, efeitos e HUD.
   */
  hitscan({ origin, dir, weapon, charge = 0, maxRange = 100, isCryo = false }) {
    const game = this.game;
    const colliders = game.colliders;
    const enemies = game.enemies.list;

    // --- 1. Interseção com o mundo (a Muralha Glacial não bloqueia tiros do jogador) ---
    const worldCol = colliders.raycast(origin, dir, maxRange, { ignoreWalls: true });
    const terrainHit = raycastTerrain(origin, dir, worldCol ? Math.min(maxRange, worldCol.t + 0.5) : maxRange, 1.0);
    let worldT = maxRange;
    let worldNormal = null;
    let worldHit = false;
    if (worldCol && worldCol.t < worldT) {
      worldT = worldCol.t;
      _normal.set(worldCol.nx, worldCol.ny, worldCol.nz);
      worldNormal = _normal.clone();
      worldHit = true;
    }
    if (terrainHit && terrainHit.t < worldT) {
      worldT = terrainHit.t;
      worldNormal = terrainNormal(terrainHit.x, terrainHit.z, new THREE.Vector3());
      worldHit = true;
    }
    const worldLimit = worldT;

    // --- 2. Candidatos entre inimigos (corpo + cabeça), ordenados por distância ---
    const candidates = [];
    const ox = origin.x;
    const oy = origin.y;
    const oz = origin.z;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || !e.targetable) continue;
      const ex = e.position.x;
      const ey = e.position.y;
      const ez = e.position.z;
      const def = e.def;
      const bodyCy = ey + e.height * 0.45;
      const bodyR = e.radius * 1.04;
      const tBody = raySphere(ox, oy, oz, dir.x, dir.y, dir.z, ex, bodyCy, ez, bodyR);
      const headCy = ey + e.height * 0.84;
      const headR = Math.max(0.2, e.radius * 0.52);
      const tHead = raySphere(ox, oy, oz, dir.x, dir.y, dir.z, ex, headCy, ez, headR);
      const validBody = tBody >= 0 && tBody <= worldLimit;
      const validHead = tHead >= 0 && tHead <= worldLimit;
      if (!validBody && !validHead) continue;
      const head = validHead;
      const t = head ? tHead : tBody;
      if (t > worldLimit) continue;
      candidates.push({ enemy: e, t, head, def });
      void def;
    }
    candidates.sort((a, b) => a.t - b.t);

    // --- 3. Aplica dano com perfuração ---
    const pierce = Math.max(1, weapon.pierce || 1);
    const hits = [];
    const hitSet = new Set();
    let kills = 0;
    let gotHead = false;
    let anyHit = false;
    const loadout = game.loadout?.weapon?.[weapon.id] || { damageMult: 1 };
    const pellets = weapon.pellets || 1;

    for (let i = 0; i < candidates.length && hits.length < pierce; i++) {
      const c = candidates[i];
      const enemy = c.enemy;
      if (!enemy.alive || hitSet.has(enemy.id)) continue;
      hitSet.add(enemy.id);

      let damage = weapon.damage * (loadout.damageMult || 1);
      if (weapon.charge) damage += (weapon.chargeBonus || 0) * Math.max(0, Math.min(1, charge));
      const headshot = c.head && !isCryo && !weapon.continuous;
      if (headshot) damage *= weapon.headMult || 1;
      // Queda de dano por distância: espingarda perde força rápido; fuzil só bem longe.
      if (pellets > 1) {
        damage *= 1 - 0.55 * Math.min(1, c.t / maxRange);
      } else if (!weapon.charge && !isCryo) {
        damage *= 1 - 0.22 * Math.max(0, (c.t - 40) / Math.max(1, maxRange - 40));
      }

      _hitPoint.copy(origin).addScaledVector(dir, c.t);
      const result = enemy.takeDamage(damage, {
        headshot,
        element: isCryo ? 'ice' : weapon.charge ? 'rail' : 'pulse',
        source: weapon.id,
        dir,
        knockback: weapon.knockback || 0,
      });
      if (isCryo && enemy.alive) {
        enemy.applyChill(weapon.chillPerHit || 0.04, weapon.freezeDuration || 2.2);
      }

      const hitInfo = {
        enemy,
        t: c.t,
        head: headshot,
        dealt: result.dealt,
        killed: result.killed,
        shattered: result.shattered || false,
        point: _hitPoint.clone(),
      };
      hits.push(hitInfo);
      anyHit = true;
      if (headshot) gotHead = true;
      if (result.killed) kills++;

      // Faíscas no ponto de impacto
      game.effects.impactSparks(
        hitInfo.point,
        { x: -dir.x * 0.6, y: 0.45, z: -dir.z * 0.6 },
        false,
        isCryo ? 0x9ff3ff : result.killed ? 0xffd27a : 0xffb37a,
        isCryo ? 3 : result.killed ? 6 : 3,
      );

      if (!enemy.alive) break;
    }

    // --- 4. Ponto final do feixe ---
    _end.copy(origin).addScaledVector(dir, worldLimit);
    const endPoint = _end.clone();
    const normal = worldNormal || new THREE.Vector3(0, 1, 0);

    // --- 5. Feedback (som + marcador de acerto) ---
    if (anyHit) {
      const killed = kills > 0;
      if (gotHead) game.audio?.play('headshot');
      else if (isCryo) game.audio?.play('freezeHit');
      else game.audio?.play('hit');
      emit('hitmarker', { headshot: gotHead, kill: killed, cryo: Boolean(isCryo) });
      if (gotHead) game.run.headshots += 1;
    }

    return {
      hits,
      kills,
      gotHead,
      endPoint,
      normal,
      worldHit,
      distance: worldLimit,
    };
  }
}
