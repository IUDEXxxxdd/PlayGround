// ===== ECLIPSE: ENGINE, CÂMERA, EFEITOS, PROJÉTEIS E INPUT =====
const TOON_GRAD = makeToonGradient([70, 132, 196, 255]);
const MAT_CACHE = new Map();
function toonMat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: TOON_GRAD }, opts));
  MAT_CACHE.set(key, m);
  return m;
}
function flatMat(color, opts = {}) {
  const key = 'f' + color + JSON.stringify(opts);
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const m = new THREE.MeshLambertMaterial(Object.assign({ color }, opts));
  MAT_CACHE.set(key, m);
  return m;
}
function glowMat(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
}
const GLOW_CACHE = new Map();
function glowTex(color) {
  if (!GLOW_CACHE.has(color)) GLOW_CACHE.set(color, makeGlowTexture(color));
  return GLOW_CACHE.get(color);
}
function glowSprite(color, size = 1, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(color), color: 0xffffff, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}

const ENGINE = {
  renderer: null, scene: null, camera: null, canvas: null,
  sun: null, hemi: null, ambient: null, sky: null, clouds: [], stars: null,
  yaw: Math.PI, pitch: .38, dist: 7.4, targetDist: 7.4,
  camTarget: new THREE.Vector3(), camPos: new THREE.Vector3(),
  shakeT: 0, shakeMag: 0, fov: 60, sensitivity: 1,
  showcaseAngle: 0,
  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#a9d6e5');
    this.scene.fog = new THREE.Fog('#b9dce6', 90, 520);
    this.camera = new THREE.PerspectiveCamera(this.fov, innerWidth / innerHeight, .1, 1400);
    this.camera.position.set(20, 20, 60);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'game-canvas';
    document.getElementById('game-root').appendChild(this.canvas);
    this.setupLights();
    this.makeSky();
    this.bindInput();
    addEventListener('resize', () => this.resize());
    this.camTarget.set(0, 0, 0);
  },
  setupLights() {
    this.hemi = new THREE.HemisphereLight(0xcfe9ff, 0x5a6b45, 1.55);
    this.scene.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0xffffff, .28);
    this.scene.add(this.ambient);
    const sun = new THREE.DirectionalLight(0xfff1cf, 2.15);
    sun.position.set(90, 150, 55);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 380;
    sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
    sun.shadow.bias = -.0007;
    sun.shadow.normalBias = .035;
    this.scene.add(sun);
    this.sun = sun;
    const rim = new THREE.DirectionalLight(0x9bb8ff, .5);
    rim.position.set(-70, 45, -80);
    this.scene.add(rim);
  },
  makeSky() {
    const geo = new THREE.SphereGeometry(1000, 32, 18);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color('#4d8fc4') }, bottom: { value: new THREE.Color('#ffe0b3') }, offset: { value: 40 }, exponent: { value: .85 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform float offset; uniform float exponent; varying vec3 vP; void main(){ float h = normalize(vP + vec3(0.0,offset,0.0)).y; gl_FragColor = vec4(mix(bottom, top, pow(max(h,0.0), exponent)),1.0); }'
    });
    this.sky = new THREE.Mesh(geo, mat);
    this.scene.add(this.sky);

    // sol
    const sun = glowSprite('#fff3c4', 240, .95);
    sun.position.set(430, 360, -520);
    this.scene.add(sun);
    const sunCore = glowSprite('#ffffff', 90, 1);
    sunCore.position.copy(sun.position);
    this.scene.add(sunCore);

    // eclipse carmesim — marca do jogo (segue o jogador como corpo celeste distante)
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeEclipseTexture(), transparent: true, depthWrite: false, fog: false }));
    moon.scale.set(178, 178, 1); moon.renderOrder = 1;
    const eclipseGlow = glowSprite('#ff4a44', 420, .55);
    eclipseGlow.material.fog = false; eclipseGlow.renderOrder = 0;
    moon.position.set(200, 152, 560); eclipseGlow.position.copy(moon.position);
    this.scene.add(eclipseGlow, moon);
    this.eclipse = { moon, glow: eclipseGlow };

    // ilhas flutuantes distantes (céu de Aurélia)
    this.skyIsles = [];
    const isleRock = flatMat('#252c52', { fog: false }), isleRock2 = flatMat('#181e3c', { fog: false });
    const isleGrass = flatMat('#2f7a78', { fog: false }), isleRoof = flatMat('#5c2742', { fog: false });
    const isleWall = flatMat('#3b4a78', { fog: false });
    const isleWin = new THREE.MeshBasicMaterial({ color: 0x9ff4ff, fog: false });
    const isleCrystal = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, fog: false });
    const isleDefs = [
      { x: -195, z: 430, y: 108, s: 1.2, tower: true },
      { x: 295, z: 410, y: 86, s: .82, tower: false },
      { x: -430, z: 70, y: 132, s: 1.0, tower: false },
      { x: 430, z: 40, y: 120, s: 1.12, tower: true },
      { x: 60, z: -450, y: 122, s: 1.0, tower: false },
      { x: -430, z: -280, y: 92, s: .78, tower: true },
    ];
    for (const d of isleDefs) {
      const g = new THREE.Group();
      const rock = new THREE.Mesh(new THREE.ConeGeometry(9, 17, 6), isleRock); rock.rotation.x = Math.PI; rock.position.y = -5.4; g.add(rock);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(9.7, 7.4, 3, 7), isleRock2); g.add(top);
      const grass = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 8.8, 1.4, 7), isleGrass); grass.position.y = 2.1; g.add(grass);
      if (d.tower) {
        const tw = new THREE.Mesh(new THREE.BoxGeometry(3.4, 8, 3.4), isleWall); tw.position.y = 6.6; g.add(tw);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(2.9, 5.4, 4), isleRoof); rf.position.y = 13.3; rf.rotation.y = Math.PI / 4; g.add(rf);
        const win = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.5, .12), isleWin); win.position.set(0, 7.6, 1.74); g.add(win);
        const cl = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.6, 4), isleWall); cl.position.set(-5.6, 4.4, 1.5); g.add(cl);
      } else {
        for (let i = 0; i < 3; i++) {
          const cr = new THREE.Mesh(new THREE.ConeGeometry(1 + i * .25, 4.2 + i * 1.6, 4), isleCrystal);
          cr.position.set(-3.2 + i * 3.2, 4.9 + i * .9, (i - 1) * 1.9); cr.rotation.z = (i - 1) * .24; g.add(cr);
        }
      }
      g.scale.setScalar(d.s);
      g.userData = { ox: d.x, oz: d.z, y: d.y, ph: Math.random() * TAU };
      this.skyIsles.push(g); this.scene.add(g);
    }

    // estrelas
    const pos = [];
    for (let i = 0; i < 1100; i++) {
      const a = Math.random() * TAU, b = Math.acos(Math.random() * .95), r = 900;
      pos.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r + 80, Math.sin(b) * Math.sin(a) * r);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff8e0, size: 1.7, transparent: true, opacity: .75, depthWrite: false, sizeAttenuation: true }));
    this.scene.add(this.stars);

    // nuvens
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeCloudTexture(i + 3), transparent: true, opacity: .42 + Math.random() * .2, depthWrite: false, color: 0xffffff }));
      const a = Math.random() * TAU, r = 160 + Math.random() * 430;
      s.position.set(Math.cos(a) * r, 70 + Math.random() * 55, Math.sin(a) * r);
      s.scale.set(90 + Math.random() * 120, 40 + Math.random() * 42, 1);
      s.userData.spd = .25 + Math.random() * .55;
      this.clouds.push(s); this.scene.add(s);
    }
  },
  resize() {
    if (!this.renderer) return;
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  },
  applyQuality() {
    if (!this.renderer) return;
    const low = gameState.settings.quality === 'low';
    this.renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio || 1, 2));
    if (this.sun && this.sun.shadow) {
      const size = low ? 1024 : 2048;
      if (this.sun.shadow.mapSize.x !== size) {
        this.sun.shadow.mapSize.set(size, size);
        if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
      }
    }
  },
  bindInput() {
    const c = this.canvas;
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('mousedown', e => {
      if (gameState.phase !== 'play' || gameState.paused || gameState.player?.dead) return;
      SFX.init();
      if (e.button === 0) {
        if (document.pointerLockElement !== c && !isTouchDevice()) { try { c.requestPointerLock(); } catch (err) { } }
        gameState.player.attack();
      }
    });
    document.addEventListener('mousemove', e => {
      if (gameState.phase !== 'play' || gameState.paused) return;
      if (document.pointerLockElement === c || (e.buttons & 2)) {
        const s = (gameState.settings.sensitivity || 1) * .0022;
        this.yaw -= e.movementX * s;
        this.pitch = clamp(this.pitch - e.movementY * s * (gameState.settings.invertY ? -1 : 1), -.08, 1.18);
      }
    });
    c.addEventListener('wheel', e => {
      if (gameState.phase !== 'play') return;
      this.targetDist = clamp(this.targetDist + Math.sign(e.deltaY) * .7, 3.4, 15);
    }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== c && gameState.phase === 'play' && !gameState.modal) UI.hintLock(false);
    });
    document.addEventListener('keydown', e => {
      Input.keys[e.code] = true;
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      onKeyDown(e);
    });
    document.addEventListener('keyup', e => { Input.keys[e.code] = false; });
    addEventListener('blur', () => { Input.keys = {}; Input.joy.x = 0; Input.joy.y = 0; Input.padX = 0; Input.padY = 0; Input.padRun = false; Input.flyUp = false; Input.flyDown = false; });
  },
  rotate(dx, dy) {
    const s = (gameState.settings.sensitivity || 1) * .0032;
    this.yaw -= dx * s;
    this.pitch = clamp(this.pitch - dy * s * (gameState.settings.invertY ? -1 : 1), -.08, 1.18);
  },
  shake(m) { this.shakeMag = Math.max(this.shakeMag, m); this.shakeT = .3; },
  updateCamera(dt, snap = false) {
    if (!this.camera) return;
    const p = gameState.player;
    if (gameState.phase === 'title' || !p) {
      this.showcaseAngle += dt * .09;
      const a = this.showcaseAngle + .8;
      const cx = 34 + Math.cos(a) * 52, cz = 92 + Math.sin(a) * 52;
      const cy = terrainHeight(cx, cz) + 21 + Math.sin(a * 1.3) * 3;
      this.camera.position.lerp(new THREE.Vector3(cx, cy, cz), snap ? 1 : 1 - Math.exp(-dt * 1.6));
      const look = new THREE.Vector3(34, terrainHeight(34, 92) + 7, 92);
      this.camera.lookAt(look);
      this.camTarget.copy(look);
      this.camera.fov = this.fov; this.camera.updateProjectionMatrix();
      return;
    }
    this.dist = lerp(this.dist, this.targetDist, 1 - Math.exp(-dt * 8));
    const target = new THREE.Vector3(p.pos.x, p.pos.y + (p.mounted ? 2.1 : 1.62), p.pos.z);
    const desired = new THREE.Vector3(
      target.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist,
      target.y + Math.sin(this.pitch) * this.dist,
      target.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist
    );
    const gh = terrainHeight(desired.x, desired.z) + .65;
    if (desired.y < gh) desired.y = gh;
    const k = snap ? 1 : 1 - Math.exp(-dt * 13);
    this.camTarget.lerp(target, snap ? 1 : 1 - Math.exp(-dt * 16));
    this.camPos.lerp(desired, k);
    this.camera.position.copy(this.camPos);
    const shake = this.shakeT > 0 ? this.shakeMag * (this.shakeT / .3) : 0;
    if (shake > 0) {
      this.camera.position.x += (Math.random() - .5) * shake;
      this.camera.position.y += (Math.random() - .5) * shake;
      this.camera.position.z += (Math.random() - .5) * shake;
      this.shakeT -= dt;
      if (this.shakeT <= 0) this.shakeMag = 0;
    }
    this.camera.lookAt(this.camTarget);
    const fovT = p.running && p.moving ? this.fov + 3.5 : this.fov;
    this.camera.fov = lerp(this.camera.fov, fovT, 1 - Math.exp(-dt * 5));
    this.camera.updateProjectionMatrix();
  },
  updateAmbient(dt) {
    const t = gameState.time;
    if (this.stars) this.stars.rotation.y += dt * .003;
    for (const c of this.clouds) {
      c.position.x += c.userData.spd * dt;
      if (c.position.x > 650) c.position.x = -650;
    }
    const pl = gameState.player;
    const px = pl ? pl.pos.x : 0, pz = pl ? pl.pos.z : 0;
    if (this.eclipse) {
      const t = gameState.time;
      const ex = px + 200, ey = 152 + Math.sin(t * .25) * 4, ez = pz + 560;
      this.eclipse.moon.position.set(ex, ey, ez);
      this.eclipse.glow.position.set(ex, ey, ez);
      const sc = 184 + Math.sin(t * .9) * 7;
      this.eclipse.moon.scale.set(sc, sc, 1);
      this.eclipse.glow.scale.setScalar(430 + Math.sin(t * .7) * 28);
    }
    if (this.skyIsles) for (const g of this.skyIsles) {
      const u = g.userData;
      g.position.set(px + u.ox, u.y + Math.sin(gameState.time * .35 + u.ph) * 3.5, pz + u.oz);
    }
    if (this.sun) this.sun.position.set(gameState.player ? gameState.player.pos.x + 90 : 90, 150, gameState.player ? gameState.player.pos.z + 55 : 55);
  },
  render() { if (this.renderer) this.renderer.render(this.scene, this.camera); }
};

const Input = {
  keys: {}, joy: { x: 0, y: 0 }, joyActive: false, padX: 0, padY: 0, padRun: false, flyUp: false, flyDown: false,
  axis() {
    let x = 0, y = 0;
    if (this.keys.KeyW || this.keys.ArrowUp) y += 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.joyActive) { x += this.joy.x; y += this.joy.y; }
    x += this.padX || 0; y += this.padY || 0;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y, run: !!(this.keys.ShiftLeft || this.keys.ShiftRight || this.padRun) };
  }
};
function isTouchDevice() { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; }

// ---------- TIMERS (pausam com o jogo) ----------
const Timers = {
  list: [],
  after(t, fn) { this.list.push({ t, fn }); },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const it = this.list[i];
      it.t -= dt;
      if (it.t <= 0) { this.list.splice(i, 1); try { it.fn(); } catch (e) { console.warn(e); } }
    }
  },
  clear() { this.list.length = 0; }
};

// ---------- EFEITOS VISUAIS ----------
const FX = {
  list: [],
  add(obj) { this.list.push(obj); if (obj.mesh) ENGINE.scene.add(obj.mesh); return obj; },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.t += dt;
      const k = clamp(e.t / e.dur, 0, 1);
      if (e.follow && e.follow.pos) {
        e.mesh.position.x = e.follow.pos.x;
        e.mesh.position.z = e.follow.pos.z;
        if (e.followY !== false) e.mesh.position.y = e.follow.pos.y + (e.yOff || 0);
      }
      if (e.update) e.update(k, dt, e);
      else if (e.mesh) {
        e.mesh.scale.setScalar((e.scale0 || 1) * lerp(1, e.scale1 || 1.6, k));
        if (e.mesh.material) e.mesh.material.opacity = (e.opacity0 ?? .9) * (1 - k);
        if (e.rise) e.mesh.position.y += e.rise * dt;
        if (e.spin) e.mesh.rotation.y += e.spin * dt;
      }
      if (k >= 1) {
        if (e.mesh) { ENGINE.scene.remove(e.mesh); disposeObj(e.mesh); }
        this.list.splice(i, 1);
      }
    }
  },
  clear() {
    for (const e of this.list) if (e.mesh) { ENGINE.scene.remove(e.mesh); disposeObj(e.mesh); }
    this.list.length = 0;
  },
  burst(pos, color = '#ffd27a', count = 12, speed = 7, size = .16, life = .65, gravity = -11) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size * (.6 + Math.random() * .8), 0), glowMat(color, 1));
      m.position.copy(pos);
      const dir = new THREE.Vector3(Math.random() - .5, Math.random() * .8 + .1, Math.random() - .5).normalize().multiplyScalar(speed * (.4 + Math.random() * .7));
      const e = this.add({ mesh: m, t: 0, dur: life * (.7 + Math.random() * .6), vel: dir, gravity, update: (k, dt, e) => {
        e.vel.y += e.gravity * dt;
        m.position.addScaledVector(e.vel, dt);
        m.material.opacity = 1 - k;
        m.scale.setScalar(1 - k * .5);
      } });
    }
  },
  explosion(pos, color = '#ff9a5a', radius = 3, power = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), glowMat(color, .85));
    m.position.copy(pos);
    this.add({ mesh: m, t: 0, dur: .45, scale0: .4, scale1: radius * 1.35, opacity0: .8, update: (k, dt, e) => {
      m.scale.setScalar(lerp(.4, radius * 1.5, Math.sqrt(k)));
      m.material.opacity = .8 * (1 - k);
    } });
    this.ring(pos, color, radius, .55);
    this.burst(pos, color, Math.round(10 + radius * 4), 5 + radius * 1.6, .18 * power, .7);
    ENGINE.shake(.25 * power);
  },
  ring(pos, color = '#ffd27a', radius = 4, dur = .55, y = .08) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40), glowMat(color, .8));
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, pos.y + y, pos.z);
    this.add({ mesh: m, t: 0, dur, scale0: radius * .2, scale1: radius, opacity0: .85, update: (k) => {
      m.scale.setScalar(lerp(radius * .18, radius, k));
      m.material.opacity = .85 * (1 - k);
    } });
  },
  slash(pos, yaw, color = '#fff3d0', radius = 1.6, dur = .26) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, .075, 4, 22, 1.9), glowMat(color, .95));
    arc.rotation.x = Math.PI / 2;
    g.add(arc);
    g.position.set(pos.x, pos.y + 1.15, pos.z);
    g.rotation.y = yaw + .4;
    this.add({ mesh: g, t: 0, dur, update: (k) => {
      g.scale.setScalar(1 + k * .55);
      g.rotation.y = yaw + .4 + k * .6;
      arc.material.opacity = .95 * (1 - k);
    } });
  },
  beam(from, to, color = '#ffe08a', width = .1, dur = .35) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(width, width, len, 6, 1, true), glowMat(color, .9));
    m.position.copy(from).addScaledVector(dir, .5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    this.add({ mesh: m, t: 0, dur, opacity0: .9, update: (k) => { m.material.opacity = .9 * (1 - k); m.scale.x = m.scale.z = 1 - k * .5; } });
  },
  pillar(pos, color = '#ffe08a', height = 9, dur = .8, radius = .8) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.2, height, 10, 1, true), glowMat(color, .55));
    m.position.set(pos.x, pos.y + height / 2, pos.z);
    this.add({ mesh: m, t: 0, dur, update: (k) => { m.material.opacity = .55 * (1 - k); m.scale.x = m.scale.z = lerp(1.3, .4, k); } });
  },
  aura(target, color = '#ffcf6a', radius = 1.5, dur = 5, yOff = .12) {
    const m = new THREE.Mesh(new THREE.RingGeometry(radius * .65, radius, 32), glowMat(color, .5));
    m.rotation.x = -Math.PI / 2;
    m.position.set(target.pos.x, target.pos.y + yOff, target.pos.z);
    return this.add({ mesh: m, t: 0, dur, follow: target, yOff, update: (k, dt, e) => {
      m.rotation.z += dt * 2.2;
      m.material.opacity = .55 * (1 - k * .6) * (k > .85 ? (1 - k) / .15 : 1);
    } });
  },
  runeCircle(pos, color = '#ffcf6a', radius = 3, dur = 2) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: makeMagicCircleTexture(color), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, pos.y + .12, pos.z);
    return this.add({ mesh: m, t: 0, dur, spin: 1.2, opacity0: .85, scale0: .6, scale1: 1.05 });
  },
  meteor(target, color = '#ff8d4f', radius = 3.2, delay = .55, onHit) {
    const start = new THREE.Vector3(target.x + 6, target.y + 26, target.z + 6);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.65, 1), glowMat(color, 1));
    m.position.copy(start);
    const trail = glowSprite(color, 3.4, .9);
    m.add(trail);
    const e = this.add({ mesh: m, t: 0, dur: delay, update: (k) => {
      m.position.lerpVectors(start, target, k * k);
      m.rotation.x += .2; m.rotation.y += .24;
      trail.material.opacity = .9;
    } });
    Timers.after(delay, () => {
      ENGINE.scene.remove(m); disposeObj(m);
      FX.explosion(target, color, radius, 1.1);
      if (onHit) onHit();
    });
    return e;
  }
};
function disposeObj(obj) {
  obj.traverse?.(o => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    if (o.material && o.material.map && !o.material.userData.keep) { /* texturas em cache */ }
  });
}

// ---------- PROJÉTEIS ----------
const Projectiles = {
  list: [],
  spawn(o) {
    let mesh = o.mesh;
    if (!mesh) {
      const color = o.color || '#ffd27a';
      const size = o.size || .28;
      const geo = o.kind === 'arrow' ? new THREE.ConeGeometry(size * .6, size * 3, 6) : o.kind === 'wave' ? new THREE.TorusGeometry(size * 1.4, size * .35, 4, 14, Math.PI) : new THREE.SphereGeometry(size, 10, 8);
      mesh = new THREE.Mesh(geo, glowMat(color, .95));
      if (o.kind === 'arrow') mesh.rotation.x = Math.PI / 2;
      mesh.add(glowSprite(color, size * 6, .65));
    }
    mesh.position.copy(o.from);
    ENGINE.scene.add(mesh);
    const dir = o.dir.clone().normalize();
    if (o.kind === 'arrow' || o.kind === 'bolt') mesh.lookAt(o.from.clone().add(dir));
    const p = {
      mesh, pos: mesh.position, dir, speed: o.speed || 18, life: o.life || 2.2, t: 0,
      owner: o.owner || 'player', dmg: o.dmg || 10, element: o.element || 'physical',
      radius: o.radius || .5, pierce: o.pierce || 0, hit: new Set(),
      explode: o.explode || 0, color: o.color || '#ffd27a', onHit: o.onHit,
      homing: o.homing || 0, target: o.target || null, gravity: o.gravity || 0,
      kind: o.kind || 'orb', slow: o.slow || 0, knock: o.knock || 0, spin: o.spin || 0,
      crit: o.crit, skill: !!o.skill
    };
    this.list.push(p);
    return p;
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      if (p.target && p.target.alive && p.homing) {
        const want = new THREE.Vector3(p.target.pos.x, p.target.pos.y + 1, p.target.pos.z).sub(p.pos).normalize();
        p.dir.lerp(want, clamp(p.homing * dt, 0, 1)).normalize();
      }
      if (p.gravity) p.dir.y += p.gravity * dt;
      p.pos.addScaledVector(p.dir, p.speed * dt);
      if (p.spin) p.mesh.rotation.z += p.spin * dt;
      if (p.kind === 'arrow' || p.kind === 'bolt') p.mesh.lookAt(p.pos.clone().add(p.dir));
      const ground = terrainHeight(p.pos.x, p.pos.z);
      if (p.pos.y < ground + .15 || p.pos.y > 200) { this.impact(p); this.list.splice(i, 1); continue; }
      let hitSomething = false;
      if (p.owner === 'player') {
        for (const e of Enemies.list) {
          if (!e.alive || p.hit.has(e)) continue;
          const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
          if (d < p.radius + e.radius && Math.abs(e.pos.y + e.height * .5 - p.pos.y) < e.height + 1) {
            p.hit.add(e); hitSomething = true;
            damageEnemy(e, p.dmg, { element: p.element, crit: p.crit === undefined ? Math.random() < (gameState.player?.crit || .05) : p.crit, skill: p.skill, source: 'skill', knock: p.knock });
            if (p.slow) applySlow(e, p.slow, 2.2);
            FX.burst(p.pos.clone(), p.color, 5, 4, .12, .4);
            if (p.onHit) p.onHit(e, p);
            if (p.pierce-- <= 0) { this.impact(p); this.list.splice(i, 1); break; }
          }
        }
      } else if (gameState.player && !gameState.player.dead) {
        const pl = gameState.player;
        const d = Math.hypot(pl.pos.x - p.pos.x, pl.pos.z - p.pos.z);
        if (d < p.radius + .55 && Math.abs(pl.pos.y + 1 - p.pos.y) < 2.1) {
          dealDamageToPlayer(p.dmg, { element: p.element, source: 'projectile' });
          FX.burst(p.pos.clone(), p.color, 6, 4, .13, .4);
          if (p.onHit) p.onHit(pl, p);
          this.impact(p); this.list.splice(i, 1); continue;
        }
      }
      if (p.t > p.life) { this.impact(p); this.list.splice(i, 1); }
    }
  },
  impact(p) {
    if (p.explode) {
      FX.explosion(p.pos.clone(), p.color, p.explode, 1);
      if (p.owner === 'player') {
        for (const e of Enemies.list) {
          if (!e.alive) continue;
          if (Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < p.explode + e.radius) {
            damageEnemy(e, p.dmg * .75, { element: p.element, crit: p.crit, skill: p.skill, source: 'skill' });
          }
        }
      } else if (gameState.player && Math.hypot(gameState.player.pos.x - p.pos.x, gameState.player.pos.z - p.pos.z) < p.explode) {
        dealDamageToPlayer(p.dmg * .7, { element: p.element, source: 'projectile' });
      }
    } else {
      FX.burst(p.pos.clone(), p.color, 5, 3.5, .11, .4);
    }
    ENGINE.scene.remove(p.mesh);
  },
  clear() {
    for (const p of this.list) ENGINE.scene.remove(p.mesh);
    this.list.length = 0;
  }
};

// ---------- ITENS NO CHÃO ----------
const Pickups = {
  list: [],
  spawn(itemId, pos, qty = 1) {
    const it = ITEMS[itemId]; if (!it) return;
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.26, 0), new THREE.MeshBasicMaterial({ color: it.color || '#ffd27a' }));
    core.position.y = .35;
    const glow = glowSprite(it.color || '#ffd27a', 1.4, .7);
    glow.position.y = .35;
    g.add(core, glow);
    g.position.set(pos.x, terrainHeight(pos.x, pos.z) + .1, pos.z);
    ENGINE.scene.add(g);
    this.list.push({ itemId, qty, mesh: g, t: Math.random() * 4, core, life: 45 });
  },
  update(dt) {
    const pl = gameState.player;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt; p.life -= dt;
      p.mesh.position.y = terrainHeight(p.mesh.position.x, p.mesh.position.z) + .22 + Math.sin(p.t * 2.4) * .12;
      p.core.rotation.y += dt * 2.4;
      if (pl && !pl.dead) {
        const d = Math.hypot(pl.pos.x - p.mesh.position.x, pl.pos.z - p.mesh.position.z);
        if (d < 2.1) {
          gameState.player.addItem(p.itemId, p.qty);
          UI.toast(`+${p.qty} ${ITEMS[p.itemId].name}`, 'good');
          SFX.play('coin');
          ENGINE.scene.remove(p.mesh); this.list.splice(i, 1); continue;
        }
      }
      if (p.life <= 0) { ENGINE.scene.remove(p.mesh); this.list.splice(i, 1); }
    }
  },
  clear() { for (const p of this.list) ENGINE.scene.remove(p.mesh); this.list.length = 0; }
};

// ---------- TEXTO DE DANO NO MUNDO (projetado) ----------
function damageText(pos, text, cls = '') {
  if (!gameState.settings.damageNumbers) return;
  UI.damage(pos, text, cls);
}
