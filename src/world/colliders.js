// Colisores analíticos do mundo: caixas orientadas (OBB) e cilindros.
// Usados para movimento do jogador/inimigos, linhas de visão e tiros hitscan.
import { clamp } from '../utils.js';

const EPS = 1e-7;

export class WorldColliders {
  constructor() {
    this.list = [];
    this._nextId = 1;
    this.defaultEnv = 'vale';
    this.activeEnv = null;
  }

  /** Ativa apenas os colisores do ambiente atual (também define o ambiente padrão de novos colisores). */
  setActiveEnv(env) {
    this.activeEnv = env || null;
    if (env) this.defaultEnv = env;
  }

  _forActiveEnv(c) {
    return !this.activeEnv || !c.env || c.env === this.activeEnv;
  }

  addBox(opts) {
    const c = {
      id: this._nextId++,
      env: opts.env || this.defaultEnv || 'vale',
      shape: 'box',
      x: opts.x,
      z: opts.z,
      hx: opts.hx,
      hz: opts.hz,
      rot: opts.rot || 0,
      baseY: opts.baseY ?? 0,
      top: opts.top ?? 4,
      tag: opts.tag || 'world',
      blocksShots: opts.blocksShots !== false,
      blocksPlayer: opts.blocksPlayer !== false,
      blocksEnemies: opts.blocksEnemies !== false,
      ref: opts.ref || null,
      active: true,
      _cos: Math.cos(opts.rot || 0),
      _sin: Math.sin(opts.rot || 0),
    };
    this.list.push(c);
    return c;
  }

  addCylinder(opts) {
    const c = {
      id: this._nextId++,
      env: opts.env || this.defaultEnv || 'vale',
      shape: 'cylinder',
      x: opts.x,
      z: opts.z,
      r: opts.r,
      baseY: opts.baseY ?? 0,
      top: opts.top ?? 4,
      tag: opts.tag || 'world',
      blocksShots: opts.blocksShots !== false,
      blocksPlayer: opts.blocksPlayer !== false,
      blocksEnemies: opts.blocksEnemies !== false,
      ref: opts.ref || null,
      active: true,
    };
    this.list.push(c);
    return c;
  }

  remove(collider) {
    if (!collider) return;
    collider.active = false;
    const idx = this.list.indexOf(collider);
    if (idx >= 0) this.list.splice(idx, 1);
  }

  /** Empurra um círculo (pos.x, pos.z) para fora dos colisores sólidos. */
  resolveCircle(pos, radius, feetY, stepUp = 0.45, who = 'player') {
    let hit = false;
    for (let i = 0; i < this.list.length; i++) {
      const c = this.list[i];
      if (!c.active || !this._forActiveEnv(c)) continue;
      if (who === 'player' && !c.blocksPlayer) continue;
      if (who === 'enemy' && !c.blocksEnemies) continue;
      if (who === 'wall' && c.tag === 'wall') continue;
      // Acima do topo: pode passar / pousar.
      if (feetY >= c.top - 0.1) continue;
      // Degrau baixo: sobe automaticamente.
      if (stepUp > 0 && c.top - feetY <= stepUp) continue;

      if (c.shape === 'cylinder') {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = radius + c.r;
        const dsq = dx * dx + dz * dz;
        if (dsq < minDist * minDist) {
          const d = Math.sqrt(dsq) || 0.0001;
          const push = minDist - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
          hit = true;
        }
      } else {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        // Mundo -> local
        const lx = dx * c._cos - dz * c._sin;
        const lz = dx * c._sin + dz * c._cos;
        const cx = clamp(lx, -c.hx, c.hx);
        const cz = clamp(lz, -c.hz, c.hz);
        let ox = lx - cx;
        let oz = lz - cz;
        const dsq = ox * ox + oz * oz;
        if (dsq >= radius * radius) continue;

        if (dsq > EPS) {
          const d = Math.sqrt(dsq);
          const push = radius - d;
          ox = (ox / d) * push;
          oz = (oz / d) * push;
        } else {
          // Centro dentro da caixa: empurra pelo eixo de menor penetração.
          const px = c.hx - Math.abs(lx);
          const pz = c.hz - Math.abs(lz);
          if (px < pz) {
            ox = (lx >= 0 ? 1 : -1) * (px + radius);
            oz = 0;
          } else {
            ox = 0;
            oz = (lz >= 0 ? 1 : -1) * (pz + radius);
          }
        }
        // Local -> mundo
        pos.x += ox * c._cos + oz * c._sin;
        pos.z += -ox * c._sin + oz * c._cos;
        hit = true;
      }
    }
    return hit;
  }

  /** Retorna o maior topo de colisor sob o ponto (para pousar/andar sobre caixas). */
  supportHeightAt(x, z, feetY, stepUp = 0.45, who = 'player') {
    let best = -Infinity;
    for (let i = 0; i < this.list.length; i++) {
      const c = this.list[i];
      if (!c.active || !this._forActiveEnv(c)) continue;
      if (who === 'player' && !c.blocksPlayer) continue;
      if (who === 'enemy' && !c.blocksEnemies) continue;
      if (c.top > feetY + stepUp + 0.08) continue;
      if (who === 'wall' && c.tag === 'wall') continue;
      let inside = false;
      if (c.shape === 'cylinder') {
        const dx = x - c.x;
        const dz = z - c.z;
        inside = dx * dx + dz * dz <= c.r * c.r;
      } else {
        const dx = x - c.x;
        const dz = z - c.z;
        const lx = dx * c._cos - dz * c._sin;
        const lz = dx * c._sin + dz * c._cos;
        inside = Math.abs(lx) <= c.hx && Math.abs(lz) <= c.hz;
      }
      if (inside && c.top > best) best = c.top;
    }
    return best;
  }

  /**
   * Interseção raio × colisores.
   * @returns {{t:number, collider:object, nx:number, ny:number, nz:number}|null}
   */
  raycast(origin, dir, maxDist, opts = {}) {
    const { ignoreWalls = false, filter = null } = opts;
    let best = null;
    const maxT = maxDist;

    for (let i = 0; i < this.list.length; i++) {
      const c = this.list[i];
      if (!c.active || !c.blocksShots || !this._forActiveEnv(c)) continue;
      if (ignoreWalls && c.tag === 'wall') continue;
      if (filter && !filter(c)) continue;

      if (c.shape === 'box') {
        const ox = origin.x - c.x;
        const oz = origin.z - c.z;
        const lox = ox * c._cos - oz * c._sin;
        const loz = ox * c._sin + oz * c._cos;
        const ldx = dir.x * c._cos - dir.z * c._sin;
        const ldz = dir.x * c._sin + dir.z * c._cos;

        let tmin = 0;
        let tmax = best ? best.t : maxT;
        let axis = -1;
        let sign = 1;
        let ok = true;

        // Eixo X
        if (Math.abs(ldx) < EPS) {
          if (lox < -c.hx || lox > c.hx) ok = false;
        } else {
          let t1 = (-c.hx - lox) / ldx;
          let t2 = (c.hx - lox) / ldx;
          let s = -1;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
            s = 1;
          }
          if (t1 > tmin) {
            tmin = t1;
            axis = 0;
            sign = s;
          }
          if (t2 < tmax) tmax = t2;
          if (tmin > tmax) ok = false;
        }
        // Eixo Z
        if (ok) {
          if (Math.abs(ldz) < EPS) {
            if (loz < -c.hz || loz > c.hz) ok = false;
          } else {
            let t1 = (-c.hz - loz) / ldz;
            let t2 = (c.hz - loz) / ldz;
            let s = -1;
            if (t1 > t2) {
              const tmp = t1;
              t1 = t2;
              t2 = tmp;
              s = 1;
            }
            if (t1 > tmin) {
              tmin = t1;
              axis = 2;
              sign = s;
            }
            if (t2 < tmax) tmax = t2;
            if (tmin > tmax) ok = false;
          }
        }
        // Eixo Y
        if (ok) {
          if (Math.abs(dir.y) < EPS) {
            if (origin.y < c.baseY || origin.y > c.top) ok = false;
          } else {
            let t1 = (c.baseY - origin.y) / dir.y;
            let t2 = (c.top - origin.y) / dir.y;
            let s = -1;
            if (t1 > t2) {
              const tmp = t1;
              t1 = t2;
              t2 = tmp;
              s = 1;
            }
            if (t1 > tmin) {
              tmin = t1;
              axis = 1;
              sign = s;
            }
            if (t2 < tmax) tmax = t2;
            if (tmin > tmax) ok = false;
          }
        }

        if (ok && axis !== -1 && tmin >= 0 && tmin <= maxT && tmin > 0 && (!best || tmin < best.t)) {
          let nx = 0;
          let ny = 0;
          let nz = 0;
          if (axis === 0) nx = sign * c._cos;
          else if (axis === 2) nz = -sign * c._sin; // approximate, fixed below
          else ny = sign;
          if (axis === 0) {
            nx = sign * c._cos;
            nz = -sign * c._sin;
          } else if (axis === 2) {
            nx = sign * c._sin;
            nz = sign * c._cos;
          }
          best = { t: tmin, collider: c, nx, ny, nz };
        }
      } else {
        // Cilindro vertical
        const ox = origin.x - c.x;
        const oz = origin.z - c.z;
        const a = dir.x * dir.x + dir.z * dir.z;
        if (a < EPS) {
          // Raio vertical: testa topo
          if (ox * ox + oz * oz <= c.r * c.r) {
            if (dir.y < -EPS && origin.y > c.top) {
              const t = (c.top - origin.y) / dir.y;
              if (t > 0 && t <= maxT && (!best || t < best.t)) best = { t, collider: c, nx: 0, ny: 1, nz: 0 };
            } else if (dir.y > EPS && origin.y < c.baseY) {
              const t = (c.baseY - origin.y) / dir.y;
              if (t > 0 && t <= maxT && (!best || t < best.t)) best = { t, collider: c, nx: 0, ny: -1, nz: 0 };
            }
          }
          continue;
        }
        const b = 2 * (ox * dir.x + oz * dir.z);
        const cc = ox * ox + oz * oz - c.r * c.r;
        let disc = b * b - 4 * a * cc;
        if (disc < 0) continue;
        disc = Math.sqrt(disc);
        const t1 = (-b - disc) / (2 * a);
        const t2 = (-b + disc) / (2 * a);
        const candidates = [t1, t2];
        for (const t of candidates) {
          if (t <= 0 || t > maxT) continue;
          const y = origin.y + dir.y * t;
          if (y < c.baseY || y > c.top) continue;
          if (best && t >= best.t) continue;
          const hx = origin.x + dir.x * t - c.x;
          const hz = origin.z + dir.z * t - c.z;
          const len = Math.hypot(hx, hz) || 1;
          best = { t, collider: c, nx: hx / len, ny: 0, nz: hz / len };
          break;
        }
      }
    }
    return best;
  }

  /** Testa se um ponto está dentro de algum colisor (para spawns). */
  overlapAt(x, z, radius, feetY = 0, stepUp = 0.6, who = 'player') {
    const p = { x, z };
    const beforeX = x;
    const beforeZ = z;
    // Simulação não-destrutiva: resolve e verifica deslocamento.
    // Para performance, usamos uma cópia do teste de sobreposição:
    for (let i = 0; i < this.list.length; i++) {
      const c = this.list[i];
      if (!c.active || !this._forActiveEnv(c)) continue;
      if (who === 'player' && !c.blocksPlayer) continue;
      if (who === 'enemy' && !c.blocksEnemies) continue;
      if (c.top - feetY <= stepUp) continue;
      if (c.shape === 'cylinder') {
        const dx = x - c.x;
        const dz = z - c.z;
        if (dx * dx + dz * dz < (radius + c.r) ** 2) return true;
      } else {
        const dx = x - c.x;
        const dz = z - c.z;
        const lx = dx * c._cos - dz * c._sin;
        const lz = dx * c._sin + dz * c._cos;
        const cx = clamp(lx, -c.hx, c.hx);
        const cz = clamp(lz, -c.hz, c.hz);
        if ((lx - cx) ** 2 + (lz - cz) ** 2 < radius * radius) return true;
      }
    }
    void p;
    void beforeX;
    void beforeZ;
    return false;
  }
}
