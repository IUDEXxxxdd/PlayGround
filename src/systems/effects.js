// Efeitos visuais: partículas, rastreadores de bala, anéis de choque, pulsos e luzes temporárias.
import * as THREE from '../../vendor/three.module.min.js';
import { rand, clamp, TAU } from '../utils.js';

const MAX_PARTICLES = 1100;

class ParticlePool {
  constructor(scene) {
    this.max = MAX_PARTICLES;
    this.cursor = 0;
    this.pos = new Float32Array(this.max * 3);
    this.col = new Float32Array(this.max * 3);
    this.siz = new Float32Array(this.max);
    this.alp = new Float32Array(this.max);
    this.parts = [];
    for (let i = 0; i < this.max; i++) {
      this.parts.push({
        active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1,
        size0: 0.1, size1: 0.01, alpha0: 1, gravity: 0, drag: 0,
        r0: 1, g0: 1, b0: 1, r1: 0, g1: 0, b1: 0,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.siz, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alp, 1));
    this.geometry = geo;
    this.material = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) } },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute vec3 aColor;
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uPixelRatio * (430.0 / max(1.0, -mv.z));
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.02, d);
          gl_FragColor = vec4(vColor, a * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
    this._colorA = new THREE.Color();
    this._colorB = new THREE.Color();
  }

  spawn(opts) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    const p = this.parts[i];
    const a = this._colorA.set(opts.color ?? 0xffffff);
    const b = this._colorB.set(opts.colorEnd ?? opts.color ?? 0xffffff);
    p.active = true;
    p.x = opts.x;
    p.y = opts.y;
    p.z = opts.z;
    p.vx = opts.vx || 0;
    p.vy = opts.vy || 0;
    p.vz = opts.vz || 0;
    p.maxLife = opts.life ?? 0.5;
    p.life = p.maxLife;
    p.size0 = opts.size ?? 0.12;
    p.size1 = opts.sizeEnd ?? 0.0;
    p.alpha0 = opts.alpha ?? 1;
    p.gravity = opts.gravity ?? 0;
    p.drag = opts.drag ?? 0;
    p.r0 = a.r;
    p.g0 = a.g;
    p.b0 = a.b;
    p.r1 = b.r;
    p.g1 = b.g;
    p.b1 = b.b;
  }

  update(dt) {
    const parts = this.parts;
    const pos = this.pos;
    const col = this.col;
    const siz = this.siz;
    const alp = this.alp;
    for (let i = 0; i < this.max; i++) {
      const p = parts[i];
      const i3 = i * 3;
      if (!p.active) {
        alp[i] = 0;
        siz[i] = 0;
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        alp[i] = 0;
        siz[i] = 0;
        continue;
      }
      const drag = Math.exp(-p.drag * dt);
      p.vx *= drag;
      p.vy = p.vy * drag + p.gravity * dt;
      p.vz *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      pos[i3] = p.x;
      pos[i3 + 1] = p.y;
      pos[i3 + 2] = p.z;
      col[i3] = p.r0 + (p.r1 - p.r0) * t;
      col[i3 + 1] = p.g0 + (p.g1 - p.g0) * t;
      col[i3 + 2] = p.b0 + (p.b1 - p.b0) * t;
      siz[i] = p.size0 + (p.size1 - p.size0) * t;
      alp[i] = p.alpha0 * Math.pow(1 - t, 1.25);
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
  }
}

export class Effects {
  constructor(scene, engine) {
    this.scene = scene;
    this.engine = engine;
    this.particles = new ParticlePool(scene);
    this.time = 0;

    // --- Rastreadores -------------------------------------------------------
    const tracerGeo = new THREE.BoxGeometry(1, 1, 1);
    this.tracers = [];
    for (let i = 0; i < 30; i++) {
      const mk = () =>
        new THREE.Mesh(
          tracerGeo,
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
        );
      const core = mk();
      const glow = mk();
      core.visible = false;
      glow.visible = false;
      core.frustumCulled = false;
      glow.frustumCulled = false;
      core.renderOrder = 7;
      glow.renderOrder = 6;
      scene.add(core, glow);
      this.tracers.push({ core, glow, active: false, t: 0, life: 0.1, opacity: 1, width: 0.03, width2: 0, isGlow: false, color: 0xffffff });
    }
    this.tracerCursor = 0;
    this._zAxis = new THREE.Vector3(0, 0, 1);
    this._dir = new THREE.Vector3();
    this._mid = new THREE.Vector3();

    // --- Anéis de choque no chão -------------------------------------------
    this.rings = [];
    const ringGeo = new THREE.RingGeometry(0.88, 1.0, 56);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x8ff1ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 4;
      scene.add(mesh);
      this.rings.push({ mesh, active: false, t: 0, life: 0.5, r0: 0.5, r1: 4, opacity: 1, follow: null });
    }
    this.ringCursor = 0;

    // --- Pulsos esféricos (bocas de armas, impactos) -----------------------
    this.pulses = [];
    const pulseGeo = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x8ff1ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: true, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(pulseGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.pulses.push({ mesh, active: false, t: 0, life: 0.25, s0: 0.1, s1: 0.6, opacity: 0.8 });
    }
    this.pulseCursor = 0;

    // --- Luzes temporárias ---------------------------------------------------
    this.flashLights = [];
    for (let i = 0; i < 5; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 26, 2);
      light.visible = false;
      scene.add(light);
      this.flashLights.push({ light, active: false, t: 0, life: 0.3, intensity: 100 });
    }
  }

  refreshPixelRatio() {
    this.particles.material.uniforms.uPixelRatio.value = this.engine.renderer.getPixelRatio();
  }

  // -------------------------------------------------------------------------
  // Emissores genéricos
  // -------------------------------------------------------------------------
  burst(opts) {
    const {
      x = 0, y = 0, z = 0,
      count = 10,
      color = 0xffffff,
      colorEnd = null,
      speed = [1, 5],
      up = 0.4,
      life = [0.3, 0.7],
      size = [0.08, 0.2],
      sizeEnd = 0.0,
      gravity = -6,
      drag = 1.2,
      alpha = 1,
      dir = null,
      cone = 0.6,
      sphere = true,
    } = opts;

    for (let i = 0; i < count; i++) {
      let dx, dy, dz;
      if (dir) {
        // Cone em torno de dir
        dx = dir.x + (Math.random() - 0.5) * 2 * cone;
        dy = dir.y + (Math.random() - 0.5) * 2 * cone + up;
        dz = dir.z + (Math.random() - 0.5) * 2 * cone;
      } else if (sphere) {
        const ang = Math.random() * TAU;
        const cosPhi = Math.random() * 2 - 1;
        const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
        dx = Math.cos(ang) * sinPhi;
        dy = cosPhi * 0.7 + up;
        dz = Math.sin(ang) * sinPhi;
      } else {
        const ang = Math.random() * TAU;
        dx = Math.cos(ang);
        dy = up + Math.random() * 0.3;
        dz = Math.sin(ang);
      }
      const len = Math.hypot(dx, dy, dz) || 1;
      const sp = rand(speed[0], speed[1]);
      this.particles.spawn({
        x, y, z,
        vx: (dx / len) * sp,
        vy: (dy / len) * sp,
        vz: (dz / len) * sp,
        life: rand(life[0], life[1]),
        size: rand(size[0], size[1]),
        sizeEnd,
        color,
        colorEnd,
        gravity,
        drag,
        alpha,
      });
    }
  }

  // -------------------------------------------------------------------------
  // APIs específicas do jogo
  // -------------------------------------------------------------------------
  tracer(start, end, opts = {}) {
    const { color = 0xffffff, width = 0.03, life = 0.08, opacity = 1, glow = false, width2 = 0, kind = 'pulse' } = opts;
    const slot = this.tracers[this.tracerCursor];
    this.tracerCursor = (this.tracerCursor + 1) % this.tracers.length;
    const dir = this._dir.subVectors(end, start);
    const len = dir.length();
    if (len < 0.15) return;
    dir.multiplyScalar(1 / len);
    const mid = this._mid.addVectors(start, end).multiplyScalar(0.5);
    slot.active = true;
    slot.t = 0;
    slot.life = life;
    slot.opacity = opacity;
    slot.width = width;
    slot.width2 = width2;
    slot.isGlow = glow && kind === 'rail';
    slot.kind = kind;

    const place = (mesh, w) => {
      mesh.visible = true;
      mesh.position.copy(mid);
      mesh.quaternion.setFromUnitVectors(this._zAxis, dir);
      mesh.scale.set(w, w, len);
      mesh.material.color.setHex(color);
      mesh.material.opacity = opacity;
    };
    place(slot.core, width);
    if (width2 > 0) {
      place(slot.glow, width2);
      slot.core.material.opacity = Math.min(1, opacity);
      slot.glow.material.opacity = opacity * 0.28;
    } else {
      slot.glow.visible = false;
    }
  }

  impactSparks(point, normal, worldHit = true, color = 0xffc27a, count = 3) {
    if (!point) return;
    const n = normal || { x: 0, y: 1, z: 0 };
    const dir = new THREE.Vector3(n.x, n.y, n.z);
    if (dir.lengthSq() < 0.01) dir.set(0, 1, 0);
    const upBoost = 0.35;
    this.burst({
      x: point.x, y: point.y, z: point.z,
      count,
      color,
      colorEnd: worldHit ? 0x9fdcff : color,
      speed: [1.2, 4.8],
      dir,
      cone: 0.55,
      up: upBoost,
      life: [0.18, 0.42],
      size: [0.05, 0.14],
      sizeEnd: 0.0,
      gravity: -7,
      drag: 1.6,
      sphere: false,
    });
    if (worldHit) {
      this.burst({
        x: point.x, y: point.y, z: point.z,
        count: 3,
        color: 0xd9f0ff,
        colorEnd: 0x6ea8c8,
        speed: [0.5, 1.7],
        dir,
        cone: 0.7,
        up: 0.25,
        life: [0.3, 0.6],
        size: [0.08, 0.18],
        sizeEnd: 0.05,
        gravity: -1.5,
        drag: 2.4,
        sphere: false,
      });
    }
  }

  cryoStream(muzzle, forward, end, count = 2) {
    const dist = muzzle.distanceTo(end);
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      const ox = muzzle.x + (end.x - muzzle.x) * t + (Math.random() - 0.5) * 0.12 * t * 3;
      const oy = muzzle.y + (end.y - muzzle.y) * t + (Math.random() - 0.5) * 0.12 * t * 3;
      const oz = muzzle.z + (end.z - muzzle.z) * t + (Math.random() - 0.5) * 0.12 * t * 3;
      const spread = 0.16 + t * 0.45;
      this.particles.spawn({
        x: ox, y: oy, z: oz,
        vx: forward.x * rand(5, 11) + (Math.random() - 0.5) * spread * 4,
        vy: forward.y * rand(5, 11) + rand(-0.2, 0.6),
        vz: forward.z * rand(5, 11) + (Math.random() - 0.5) * spread * 4,
        life: rand(0.22, 0.5),
        size: rand(0.11, 0.24),
        sizeEnd: 0.02,
        color: Math.random() > 0.4 ? 0x9ff3ff : 0xffffff,
        colorEnd: 0x2d9fd0,
        gravity: -0.8,
        drag: 2.2,
        alpha: 0.85,
      });
    }
    if (dist > 0.5) {
      this.burst({
        x: end.x, y: end.y, z: end.z,
        count: 1,
        color: 0xc9f8ff,
        colorEnd: 0x56c9f0,
        speed: [0.5, 2.2],
        life: [0.25, 0.55],
        size: [0.1, 0.22],
        sizeEnd: 0.02,
        gravity: -1.0,
        drag: 2.0,
      });
    }
  }

  impactPulse(position, color = 0x8ff1ff, size = 0.6) {
    const slot = this.pulses[this.pulseCursor];
    this.pulseCursor = (this.pulseCursor + 1) % this.pulses.length;
    slot.active = true;
    slot.t = 0;
    slot.life = 0.16;
    slot.s0 = 0.1;
    slot.s1 = size;
    slot.opacity = 0.8;
    slot.mesh.material.color.setHex(color);
    slot.mesh.position.copy(position);
    slot.mesh.visible = true;
  }

  ring(position, opts = {}) {
    const { startRadius = 0.5, endRadius = 5, color = 0x8ff1ff, life = 0.5, opacity = 0.85, yOffset = 0.08, follow = null } = opts;
    const slot = this.rings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % this.rings.length;
    slot.active = true;
    slot.t = 0;
    slot.life = life;
    slot.r0 = startRadius;
    slot.r1 = endRadius;
    slot.opacity = opacity;
    slot.follow = follow;
    slot.mesh.material.color.setHex(color);
    slot.mesh.position.set(position.x, position.y + yOffset, position.z);
    slot.mesh.scale.setScalar(startRadius);
    slot.mesh.visible = true;
  }

  flashLight(position, color = 0xffaa66, intensity = 80, distance = 22, life = 0.3) {
    let slot = this.flashLights.find((l) => !l.active) || this.flashLights[0];
    slot.active = true;
    slot.t = 0;
    slot.life = life;
    slot.intensity = intensity;
    slot.light.color.setHex(color);
    slot.light.distance = distance;
    slot.light.intensity = intensity;
    slot.light.position.set(position.x, position.y, position.z);
    slot.light.visible = true;
  }

  explosion(position, color = 0xff8a3c, radius = 3) {
    this.burst({
      x: position.x, y: position.y + 0.3, z: position.z,
      count: 42,
      color: 0xffd9a0,
      colorEnd: 0xe0431c,
      speed: [2.5, radius * 3.8],
      up: 0.55,
      life: [0.35, 0.9],
      size: [0.2, 0.48],
      sizeEnd: 0.02,
      gravity: -5.5,
      drag: 1.8,
      alpha: 1,
    });
    this.burst({
      x: position.x, y: position.y + 0.4, z: position.z,
      count: 16,
      color: 0xfff3d6,
      colorEnd: 0xff7a2c,
      speed: [1, radius * 2.4],
      up: 0.9,
      life: [0.2, 0.5],
      size: [0.08, 0.2],
      sizeEnd: 0.01,
      gravity: -10,
      drag: 0.8,
    });
    this.ring(position, { startRadius: 0.6, endRadius: radius * 1.1, color, life: 0.42, opacity: 0.9 });
    this.flashLight(position.clone().setY(position.y + 1.2), color, 170, 28, 0.36);
  }

  enemyDeath(enemy, frozen = false) {
    const p = enemy.position;
    const color = enemy.def.uiColor;
    this.burst({
      x: p.x, y: p.y + enemy.height * 0.5, z: p.z,
      count: enemy.def.isBoss ? 90 : 26,
      color: frozen ? 0xc8f8ff : color,
      colorEnd: frozen ? 0x3aa9d6 : 0x3a1830,
      speed: enemy.def.isBoss ? [3, 16] : [1.5, 7],
      up: 0.45,
      life: enemy.def.isBoss ? [0.6, 1.4] : [0.35, 0.85],
      size: enemy.def.isBoss ? [0.25, 0.65] : [0.12, 0.3],
      sizeEnd: 0.02,
      gravity: -6,
      drag: 1.4,
    });
    if (frozen) {
      this.burst({
        x: p.x, y: p.y + enemy.height * 0.5, z: p.z,
        count: enemy.def.isBoss ? 40 : 14,
        color: 0xe9fdff,
        colorEnd: 0x6fd6f5,
        speed: [2, 9],
        up: 0.7,
        life: [0.3, 0.8],
        size: [0.07, 0.16],
        sizeEnd: 0.01,
        gravity: -11,
        drag: 0.6,
      });
    }
    if (enemy.def.isBoss) {
      this.ring(new THREE.Vector3(p.x, p.y, p.z), { startRadius: 1, endRadius: 15, color: 0xff6a9a, life: 0.9, opacity: 1 });
      this.flashLight(new THREE.Vector3(p.x, p.y + 3, p.z), 0xff5a8c, 380, 52, 0.9);
    }
  }

  spawnPortal(position, color = 0xff5a8c) {
    this.burst({
      x: position.x, y: position.y + 0.15, z: position.z,
      count: 14,
      color,
      colorEnd: 0x2a0f1c,
      speed: [1.5, 4.8],
      up: 0.9,
      life: [0.35, 0.8],
      size: [0.1, 0.22],
      sizeEnd: 0.01,
      gravity: 1.8,
      drag: 1.5,
    });
    this.ring(position, { startRadius: 0.3, endRadius: 2.0, color, life: 0.5, opacity: 0.7 });
  }

  iceWallBurst(position, color = 0x8ff1ff) {
    this.burst({
      x: position.x, y: position.y + 0.3, z: position.z,
      count: 44,
      color: 0xe6fcff,
      colorEnd: 0x46bfe6,
      speed: [1.5, 7],
      up: 0.75,
      life: [0.45, 1.05],
      size: [0.12, 0.3],
      sizeEnd: 0.01,
      gravity: -3.2,
      drag: 1.4,
    });
    this.ring(position, { startRadius: 0.5, endRadius: 4.4, color, life: 0.55, opacity: 0.85 });
    this.flashLight(new THREE.Vector3(position.x, position.y + 1.5, position.z), color, 85, 16, 0.4);
  }

  nova(position, radius) {
    this.ring(position, { startRadius: 0.8, endRadius: radius, color: 0xb9f8ff, life: 0.62, opacity: 1 });
    this.ring(position, { startRadius: 0.3, endRadius: radius * 0.82, color: 0x57d4f5, life: 0.48, opacity: 0.85 });
    const y = position.y + 0.6;
    this.burst({
      x: position.x, y, z: position.z,
      count: 90,
      color: 0xe9fdff,
      colorEnd: 0x3fc4ee,
      speed: [4, radius * 2.3],
      up: 0.25,
      life: [0.35, 0.95],
      size: [0.12, 0.34],
      sizeEnd: 0.01,
      gravity: -2.2,
      drag: 1.9,
      alpha: 0.95,
    });
    // Anel de partículas horizontal
    for (let i = 0; i < 44; i++) {
      const ang = (i / 44) * TAU + rand(-0.05, 0.05);
      const sp = rand(radius * 0.9, radius * 1.45);
      this.particles.spawn({
        x: position.x + Math.cos(ang) * 0.8, y: position.y + rand(0.2, 1.0), z: position.z + Math.sin(ang) * 0.8,
        vx: Math.cos(ang) * sp, vy: rand(0.3, 1.4), vz: Math.sin(ang) * sp,
        life: rand(0.4, 0.8), size: rand(0.16, 0.32), sizeEnd: 0.02,
        color: 0xc4f7ff, colorEnd: 0x2f9fd0, gravity: -1.2, drag: 2.3, alpha: 0.95,
      });
    }
    const p = new THREE.Vector3(position.x, position.y + 1.2, position.z);
    this.impactPulse(p, 0x9ff5ff, radius * 0.42);
    this.flashLight(p, 0x7fe9ff, 260, 34, 0.55);
  }

  pickupBurst(position, color = 0x7cf5c7) {
    this.burst({
      x: position.x, y: position.y + 0.4, z: position.z,
      count: 14,
      color,
      colorEnd: 0xffffff,
      speed: [1.2, 3.4],
      up: 0.8,
      life: [0.3, 0.65],
      size: [0.08, 0.18],
      sizeEnd: 0.01,
      gravity: 0.8,
      drag: 2,
    });
  }

  footstepPuff(position, sprint = false) {
    const count = sprint ? 3 : 2;
    this.burst({
      x: position.x, y: position.y + 0.08, z: position.z,
      count,
      color: 0xd9effc,
      colorEnd: 0x5b8aa8,
      speed: [0.3, 1.0],
      up: 0.4,
      life: [0.25, 0.45],
      size: [0.07, 0.14],
      sizeEnd: 0.04,
      gravity: -0.6,
      drag: 2.4,
      alpha: 0.55,
    });
  }

  update(dt) {
    this.time += dt;
    this.particles.update(dt);

    // Rastreadores
    for (const tr of this.tracers) {
      if (!tr.active) continue;
      tr.t += dt;
      const k = 1 - tr.t / tr.life;
      if (k <= 0) {
        tr.active = false;
        tr.core.visible = false;
        tr.glow.visible = false;
        continue;
      }
      if (tr.kind === 'cryo') {
        tr.core.material.opacity = tr.opacity * k * 0.8;
      } else if (tr.kind === 'rail') {
        tr.core.material.opacity = Math.min(1, tr.opacity * (0.35 + k * 0.9));
        if (tr.glow.visible) tr.glow.material.opacity = 0.26 * k;
      } else {
        tr.core.material.opacity = tr.opacity * k;
      }
    }

    // Anéis
    for (const ring of this.rings) {
      if (!ring.active) continue;
      ring.t += dt;
      const t = ring.t / ring.life;
      if (t >= 1) {
        ring.active = false;
        ring.mesh.visible = false;
        continue;
      }
      const ease = 1 - Math.pow(1 - t, 2.4);
      const r = ring.r0 + (ring.r1 - ring.r0) * ease;
      ring.mesh.scale.setScalar(r);
      ring.mesh.material.opacity = ring.opacity * Math.pow(1 - t, 1.4);
    }

    // Pulsos
    for (const p of this.pulses) {
      if (!p.active) continue;
      p.t += dt;
      const t = p.t / p.life;
      if (t >= 1) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const s = p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - t, 2));
      p.mesh.scale.setScalar(s);
      p.mesh.material.opacity = p.opacity * (1 - t);
      p.mesh.rotation.y += dt * 4;
    }

    // Luzes
    for (const l of this.flashLights) {
      if (!l.active) continue;
      l.t += dt;
      const t = l.t / l.life;
      if (t >= 1) {
        l.active = false;
        l.light.visible = false;
        l.light.intensity = 0;
        continue;
      }
      l.light.intensity = l.intensity * Math.pow(1 - t, 2);
    }

    // Atualiza proporção de pixels das partículas
    const pr = this.engine.renderer.getPixelRatio();
    if (Math.abs(this.particles.material.uniforms.uPixelRatio.value - pr) > 0.01) {
      this.particles.material.uniforms.uPixelRatio.value = pr;
    }
    void clamp;
  }

  clear() {
    for (const p of this.particles.parts) p.active = false;
    for (const tr of this.tracers) {
      tr.active = false;
      tr.core.visible = false;
      tr.glow.visible = false;
    }
    for (const r of this.rings) {
      r.active = false;
      r.mesh.visible = false;
    }
    for (const p of this.pulses) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const l of this.flashLights) {
      l.active = false;
      l.light.visible = false;
    }
  }
}
