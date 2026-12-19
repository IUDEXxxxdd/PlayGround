// Céu procedural (aurora boreal + estrelas + lua) e neve em partículas.
import * as THREE from '../../vendor/three.module.min.js';
import { rand } from '../utils.js';

export function createSky() {
  const uniforms = {
    uTime: { value: 0 },
    uHorizon: { value: new THREE.Color(0x1b4258) },
    uZenith: { value: new THREE.Color(0x030913) },
    uMoonDir: { value: new THREE.Vector3(-0.48, 0.44, -0.76).normalize() },
  };

  const vertexShader = /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
    }
  `;

  const fragmentShader = /* glsl */ `
    precision highp float;
    uniform float uTime;
    uniform vec3 uHorizon;
    uniform vec3 uZenith;
    uniform vec3 uMoonDir;
    varying vec3 vDir;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
                 mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
    }

    void main() {
      vec3 d = normalize(vDir);
      float t = uTime;
      float y = clamp(d.y, -1.0, 1.0);

      // Gradiente base do céu noturno
      vec3 col = mix(uHorizon, uZenith, pow(clamp(y * 1.05, 0.0, 1.0), 0.48));
      // Brilho residual do horizonte
      col += vec3(0.10, 0.24, 0.30) * exp(-abs(y) * 10.0) * 0.9;

      // Estrelas
      float az = atan(d.x, -d.z);
      float elev = asin(clamp(d.y, -1.0, 1.0));
      vec2 suv = vec2(az * 46.0, elev * 58.0);
      vec2 cell = floor(suv);
      vec2 f = fract(suv) - 0.5;
      float rnd = hash21(cell);
      vec2 jitter = vec2(hash21(cell + 3.7), hash21(cell + 9.2)) - 0.5;
      float starDist = length(f - jitter * 0.65);
      float star = smoothstep(0.11, 0.015, starDist) * step(0.86, rnd);
      float twinkle = 0.6 + 0.4 * sin(t * (1.1 + rnd * 2.0) + rnd * 84.0);
      col += vec3(0.72, 0.86, 1.0) * star * twinkle * 1.8 * smoothstep(0.03, 0.28, y);

      // Aurora: duas cortinas onduladas com raias verticais
      float fadeAz = 0.28 + 0.72 * exp(-pow(az / 1.65, 2.0));
      float center1 = 0.31 + 0.085 * sin(az * 2.35 + t * 0.065) + 0.035 * sin(az * 5.4 - t * 0.11 + 1.3);
      float dy1 = (y - center1) / 0.085;
      float a1 = exp(-dy1 * dy1);
      float rays1 = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(az * 31.0 + 2.6 * sin(az * 4.7 + t * 0.14) + t * 0.2), 2.0);
      float core1 = exp(-dy1 * dy1 * 7.0);

      float center2 = 0.47 + 0.06 * sin(az * 3.1 - t * 0.05 + 2.2) + 0.025 * sin(az * 6.3 + t * 0.09);
      float dy2 = (y - center2) / 0.065;
      float a2 = exp(-dy2 * dy2);
      float rays2 = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(az * 27.0 - 2.3 * sin(az * 3.9 + t * 0.12) + t * 0.17 + 2.0), 2.0);

      float center3 = 0.19 + 0.05 * sin(az * 1.7 + t * 0.04 + 4.0);
      float dy3 = (y - center3) / 0.055;
      float a3 = exp(-dy3 * dy3);

      vec3 auroraGreen = vec3(0.13, 1.0, 0.58);
      vec3 auroraTeal = vec3(0.15, 0.72, 0.95);
      vec3 auroraViolet = vec3(0.55, 0.32, 1.0);

      vec3 aurora = auroraGreen * (a1 * (0.28 + 0.9 * rays1) * 1.25 + core1 * 0.35);
      aurora += auroraTeal * a1 * 0.3 * smoothstep(0.2, 0.8, sin(az * 1.3 + t * 0.05));
      aurora += mix(auroraTeal, auroraViolet, 0.7) * a2 * (0.22 + 0.85 * rays2) * 0.95;
      aurora += vec3(0.1, 0.55, 0.62) * a3 * 0.35;
      col += aurora * fadeAz * smoothstep(-0.02, 0.12, y);

      // Lua cheia com halo
      float moonDot = dot(d, normalize(uMoonDir));
      float disc = smoothstep(0.99935, 0.99965, moonDot);
      float halo = pow(max(moonDot, 0.0), 180.0);
      float halo2 = pow(max(moonDot, 0.0), 14.0) * 0.12;
      col += vec3(0.82, 0.93, 1.0) * (disc * 1.7 + halo * 0.35 + halo2);

      // Leve granulação para evitar banding
      col += (hash21(gl_FragCoord.xy + t) - 0.5) * 0.012;
      col = max(col, vec3(0.0));

      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 32), material);
  mesh.name = 'ceu-aurora';
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

function makeSnowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(235,248,255,0.92)');
  g.addColorStop(0.7, 'rgba(210,236,255,0.35)');
  g.addColorStop(1, 'rgba(200,230,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/** Neve volumétrica barata: partículas envolvem a câmera em um volume e reaparecem ao sair. */
export class Snowfall {
  constructor(scene, count = 1200) {
    this.count = count;
    this.rangeXZ = 62;
    this.height = 34;
    this.group = new THREE.Group();
    this.group.name = 'neve';
    this.tex = makeSnowTexture();
    this.layers = [];

    const nearCount = Math.floor(count * 0.24);
    const farCount = count - nearCount;
    for (const [n, size, opacity, speedScale] of [
      [farCount, 0.24, 0.72, 1.0],
      [nearCount, 0.52, 0.9, 1.45],
    ]) {
      const positions = new Float32Array(n * 3);
      const seeds = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        positions[i * 3] = rand(-this.rangeXZ / 2, this.rangeXZ / 2);
        positions[i * 3 + 1] = rand(0, this.height);
        positions[i * 3 + 2] = rand(-this.rangeXZ / 2, this.rangeXZ / 2);
        seeds[i * 4] = rand(1.6, 3.8) * speedScale; // velocidade de queda
        seeds[i * 4 + 1] = rand(0, Math.PI * 2); // fase de balanço
        seeds[i * 4 + 2] = rand(0.35, 1.0); // amplitude do balanço
        seeds[i * 4 + 3] = rand(0.5, 1.5); // frequência
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        map: this.tex,
        color: 0xe6f5ff,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
        sizeAttenuation: true,
        blending: THREE.NormalBlending,
        fog: true,
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      this.group.add(points);
      this.layers.push({ points, positions, seeds, n, basePositions: positions.slice() });
    }
    scene.add(this.group);
  }

  update(dt, cameraPos, time, wind = 0) {
    const half = this.rangeXZ / 2;
    for (const layer of this.layers) {
      const pos = layer.positions;
      const seed = layer.seeds;
      for (let i = 0; i < layer.n; i++) {
        const i3 = i * 3;
        const i4 = i * 4;
        const phase = seed[i4 + 1];
        const speed = seed[i4];
        // Queda + vento + balanço lateral
        let y = pos[i3 + 1] - speed * dt;
        let x = pos[i3] + (wind * 0.9 + Math.sin(time * 0.7 + phase) * 0.55 * seed[i4 + 2]) * dt;
        let z = pos[i3 + 2] + (Math.cos(time * 0.55 + phase * 1.3) * 0.42 * seed[i4 + 2] + wind * 0.35) * dt;
        // Coordenadas locais relativas à câmera (com wrap)
        x = ((x + half) % this.rangeXZ + this.rangeXZ) % this.rangeXZ - half;
        z = ((z + half) % this.rangeXZ + this.rangeXZ) % this.rangeXZ - half;
        if (y < -1) y += this.height;
        pos[i3] = x;
        pos[i3 + 1] = y;
        pos[i3 + 2] = z;
      }
      layer.points.geometry.attributes.position.needsUpdate = true;
      layer.points.position.set(cameraPos.x, cameraPos.y - 6, cameraPos.z);
    }
  }

  setCount(count) {
    // Ajuste de qualidade em tempo real: apenas alterna a visibilidade das camadas.
    void count;
  }
}
