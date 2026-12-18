// ===== ECLIPSE: MUNDO ABERTO, BIOMAS, VILAS E PONTOS DE INTERESSE =====
function rawHeight(x, z) {
  const d = Math.hypot(x, z);
  let h = (fbm(x * .0052 + 3.1, z * .0052 - 2.4, 4, 11) - .5) * 19;
  h += (fbm(x * .019, z * .019, 3, 23) - .5) * 4.4;
  // contrafortes do Pico de Cristal
  const dc = Math.hypot(x - 205, z + 135);
  h += smoothstep(230, 55, dc) * (8 + fbm(x * .021, z * .021, 4, 7) * 24);
  // respiro vulcânico
  const dv = Math.hypot(x - 150, z - 260);
  h += smoothstep(210, 60, dv) * fbm(x * .03, z * .03, 3, 41) * 10;
  // borda montanhosa do continente
  const rim = smoothstep(355, 470, d);
  h += rim * 52 + rim * fbm(x * .022, z * .022, 3, 31) * 34;
  return h;
}
const VILLAGE_BASE = {};
for (const v of Object.values(VILLAGES)) VILLAGE_BASE[v.id] = rawHeight(v.pos[0], v.pos[1]);
const POI_BASE = {};
for (const p of Object.values(POIS)) POI_BASE[p.id] = rawHeight(p.pos[0], p.pos[1]);

function terrainHeight(x, z) {
  let h = rawHeight(x, z);
  for (const v of Object.values(VILLAGES)) {
    const d = dist2D(x, z, v.pos[0], v.pos[1]);
    if (d < 42) h = lerp(h, VILLAGE_BASE[v.id] + .1, smoothstep(42, 17, d));
  }
  for (const p of Object.values(POIS)) {
    const d = dist2D(x, z, p.pos[0], p.pos[1]);
    if (d < 30) h = lerp(h, POI_BASE[p.id] + .1, smoothstep(30, 12, d));
  }
  return h;
}
function regionAt(x, z) {
  let best = REGIONS.aurora, bd = Infinity;
  for (const r of Object.values(REGIONS)) {
    const d = dist2D(x, z, r.center[0], r.center[1]) / r.r;
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
function poiUnlocked(poi) {
  if (!poi || !poi.secret) return true;
  const pl = gameState.player;
  if (!pl) return false;
  return (poi.unlockBosses || []).every(k => !!(pl.bossesDefeated && pl.bossesDefeated[k]));
}
function poiRevealed(poi) {
  if (!poi || !poi.secret) return true;
  const pl = gameState.player;
  if (!pl) return false;
  return poiUnlocked(poi) || !!(pl.secretSeen && pl.secretSeen[poi.id]);
}
function terrainColorAt(x, z, y, slope) {
  let best = REGIONS.aurora, bw = 0, second = null, sw = 0;
  for (const r of Object.values(REGIONS)) {
    const d = dist2D(x, z, r.center[0], r.center[1]);
    const w = Math.max(0, 1 - d / (r.r * 1.42));
    if (w > bw) { second = best; sw = bw; best = r; bw = w; }
    else if (w > sw) { second = r; sw = w; }
  }
  const c = new THREE.Color(best.colors[0]);
  const alt = new THREE.Color(best.colors[1]);
  c.lerp(alt, fbm(x * .045, z * .045, 2, 5) * .85);
  if (second) {
    const sc = new THREE.Color(second.colors[0]);
    c.lerp(sc, Math.min(.45, (sw / Math.max(.001, bw + sw)) * .9));
  }
  const rock = new THREE.Color(best.colors[2]);
  if (slope > .5) c.lerp(rock, smoothstep(.5, 1.15, slope) * .85);
  if (best.id === 'cristal') {
    if (y > 20) c.lerp(new THREE.Color('#f2f8ff'), smoothstep(20, 34, y) * .85);
    c.lerp(new THREE.Color('#eaf6ff'), fbm(x * .09, z * .09, 2, 17) * .18);
  }
  if (best.id === 'cinzas') {
    if (fbm(x * .06, z * .06, 3, 29) > .58) c.lerp(new THREE.Color('#5a4038'), .45);
    if (y < -1) c.lerp(new THREE.Color('#3a2a2a'), .5);
  }
  if (best.id === 'sussurro') c.lerp(new THREE.Color(best.colors[3]), fbm(x * .08, z * .08, 2, 9) * .2);
  return c;
}

const WORLD = {
  group: null, colliders: [], npcs: [], interactables: [], markers: [], trees: [],
  shrines: [], waypoint: null, waypointMesh: null, fireflies: null,
  init() {
    this.group = new THREE.Group();
    ENGINE.scene.add(this.group);
    this.buildTerrain();
    this.buildTrees();
    this.buildRocks();
    this.buildGrass();
    this.buildVillages();
    this.buildPOIs();
    this.buildAmbient();
    this.buildMapMarkers();
  },
  buildTerrain() {
    const SEG = 210, SIZE = 1000;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = terrainHeight(x, z);
      pos.setY(i, y);
      const hx = terrainHeight(x + 2.2, z) - terrainHeight(x - 2.2, z);
      const hz = terrainHeight(x, z + 2.2) - terrainHeight(x, z - 2.2);
      const slope = Math.hypot(hx, hz) / 4.4;
      c.copy(terrainColorAt(x, z, y, slope));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON_GRAD });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    ground.name = 'terrain';
    this.group.add(ground);
    this.ground = ground;

    // mar distante / bruma nas bordas
    const water = new THREE.Mesh(new THREE.CircleGeometry(1200, 48), new THREE.MeshBasicMaterial({ color: 0x5f8fa8, transparent: true, opacity: .55 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = -7;
    this.group.add(water);
  },
  buildTrees() {
    const types = {
      sakura: { trunk: '#6b4a3a', canopy: ['#ffb7d5', '#ff9ec8', '#ffd0e3'], count: 130 },
      pine: { trunk: '#5a4230', canopy: ['#2f6b4d', '#3f8260', '#27583f'], count: 230 },
      frost: { trunk: '#8a7a6a', canopy: ['#cfe8f7', '#a9d4ee', '#e8f6ff'], count: 105 },
      dead: { trunk: '#4a3a32', canopy: ['#6b5a48', '#5a4a3a'], count: 42 },
    };
    const rnd = rng(7788);
    const perType = {};
    for (const r of Object.values(REGIONS)) {
      const t = types[r.tree]; if (!t) continue;
      const n = Math.floor(t.count * (r.trees / .3));
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, rad = Math.sqrt(rnd()) * r.r * .98;
        const x = r.center[0] + Math.cos(a) * rad, z = r.center[1] + Math.sin(a) * rad;
        if (dist2D(x, z, 0, 0) > 455) continue;
        if (this.nearPlace(x, z, 28)) continue;
        const y = terrainHeight(x, z);
        if (y > 38) continue;
        const sc = .75 + rnd() * .8;
        const item = { x, z, y, rot: rnd() * TAU, sc, color: t.canopy[Math.floor(rnd() * t.canopy.length)] };
        (perType[r.tree] ||= []).push(item);
        this.trees.push(item);
      }
    }
    const dummy = new THREE.Object3D();
    for (const [name, list] of Object.entries(perType)) {
      const t = types[name];
      const trunkGeo = new THREE.CylinderGeometry(.16, .28, 1, 6);
      const trunkItems = [], canopyItems = [];
      for (const it of list) {
        trunkItems.push({ x: it.x, z: it.z, y: it.y + 1.15 * it.sc, sx: it.sc, sy: 2.4 * it.sc, sz: it.sc, rot: it.rot });
        if (name === 'dead') continue;
        const cy = name === 'pine' ? it.y + 3.1 * it.sc : name === 'sakura' ? it.y + 3.1 * it.sc : it.y + 2.7 * it.sc;
        canopyItems.push({ x: it.x, z: it.z, y: cy, sx: (name === 'sakura' ? 1.75 : 1.35) * it.sc, sy: (name === 'pine' ? 2.2 : 1.35) * it.sc, sz: (name === 'sakura' ? 1.75 : 1.35) * it.sc, rot: it.rot, color: it.color });
      }
      const trunkMat = toonMat(t.trunk);
      addInstances(new THREE.CylinderGeometry(.16, .28, 1, 6), trunkMat, trunkItems, this.group);
      if (canopyItems.length) {
        const geo = name === 'pine' ? new THREE.ConeGeometry(1, 1, 7) : new THREE.IcosahedronGeometry(1, 1);
        addInstances(geo, toonMat('#ffffff'), canopyItems, this.group, true);
      }
      if (name === 'pine') {
        // segunda camada de copa
        const items2 = list.map(it => ({ x: it.x, z: it.z, y: it.y + 4.2 * it.sc, sx: 1.05 * it.sc, sy: 1.5 * it.sc, sz: 1.05 * it.sc, rot: it.rot, color: it.color }));
        addInstances(new THREE.ConeGeometry(1, 1, 7), toonMat('#ffffff'), items2, this.group, true);
      }
    }
  },
  buildRocks() {
    const rnd = rng(991);
    const items = [];
    for (const r of Object.values(REGIONS)) {
      const n = Math.floor(r.rocks * 420);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, rad = Math.sqrt(rnd()) * r.r;
        const x = r.center[0] + Math.cos(a) * rad, z = r.center[1] + Math.sin(a) * rad;
        if (this.nearPlace(x, z, 24)) continue;
        const y = terrainHeight(x, z);
        const sc = .5 + rnd() * 1.5;
        items.push({ x, z, y: y + sc * .25, sx: sc, sy: sc * (.6 + rnd() * .6), sz: sc, rot: rnd() * TAU, color: r.colors[2] });
      }
    }
    addInstances(new THREE.IcosahedronGeometry(1, 0), toonMat('#ffffff'), items, this.group, true);
  },
  buildGrass() {
    const tex = makeGrassTexture();
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .35, side: THREE.DoubleSide, color: 0xdfeecf });
    const rnd = rng(5521);
    const items = [];
    for (const r of Object.values(REGIONS)) {
      if (r.id === 'cinzas' || r.id === 'cristal') continue;
      const n = Math.floor(r.r * 2.2);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, rad = Math.sqrt(rnd()) * r.r * .95;
        const x = r.center[0] + Math.cos(a) * rad, z = r.center[1] + Math.sin(a) * rad;
        if (this.nearPlace(x, z, 20)) continue;
        const sc = .55 + rnd() * .9;
        items.push({ x, z, y: terrainHeight(x, z), sx: sc, sy: sc, sz: sc, rot: rnd() * TAU });
      }
    }
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0);
    addInstances(geo, mat, items, this.group);
    // flores
    const flowers = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * TAU, rad = Math.sqrt(rnd()) * 190;
      const x = Math.cos(a) * rad + 20, z = Math.sin(a) * rad + 80;
      if (this.nearPlace(x, z, 20)) continue;
      flowers.push({ x, z, y: terrainHeight(x, z) + .15, sx: .12, sy: .18, sz: .12, rot: rnd() * TAU, color: pick(['#ffe28a', '#ff9ec8', '#b896ff', '#ffffff', '#8fd0ff'], rnd) });
    }
    addInstances(new THREE.SphereGeometry(1, 5, 4), toonMat('#ffffff'), flowers, this.group, true);
  },
  nearPlace(x, z, pad = 24) {
    for (const v of Object.values(VILLAGES)) if (dist2D(x, z, v.pos[0], v.pos[1]) < 34 + pad * .2) return true;
    for (const p of Object.values(POIS)) if (dist2D(x, z, p.pos[0], p.pos[1]) < 26 + pad * .2) return true;
    return false;
  },
  buildVillages() {
    for (const v of Object.values(VILLAGES)) {
      const baseY = terrainHeight(v.pos[0], v.pos[1]);
      const g = new THREE.Group();
      g.position.set(v.pos[0], baseY, v.pos[1]);
      this.group.add(g);
      const plaza = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshToonMaterial({ color: v.plaza, gradientMap: TOON_GRAD }));
      plaza.rotation.x = -Math.PI / 2; plaza.position.y = .07; plaza.receiveShadow = true; g.add(plaza);
      // praça central: poço / fonte
      const well = new THREE.Group(); well.position.set(0, 0, 0); g.add(well);
      well.add(cylM(1.5, 1.7, .8, '#8a8f9c', 0, .4, 0, 12));
      well.add(cylM(1.25, 1.25, .12, '#4a6b8a', 0, .78, 0, 12));
      for (const s of [-1, 1]) well.add(boxM(.16, 2.2, .16, '#6b4a3a', .9 * s, 1.6, 0));
      well.add(boxM(2.2, .18, .5, v.trim, 0, 2.7, 0));
      this.colliders.push({ x: v.pos[0], z: v.pos[1], r: 1.9 });
      // casas
      const rnd = rng(1000 + v.id.length * 77);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + .4 + (rnd() - .5) * .3;
        const rad = 17 + rnd() * 5;
        const hx = Math.cos(a) * rad, hz = Math.sin(a) * rad;
        const house = makeHouse(v, rnd, i === 0);
        house.position.set(hx, 0, hz);
        house.rotation.y = Math.atan2(-hx, -hz);
        g.add(house);
        this.colliders.push({ x: v.pos[0] + hx, z: v.pos[1] + hz, r: 3.8 });
      }
      // salão da guilda
      const hall = makeHouse(v, rnd, true, true);
      hall.position.set(-12, 0, -11); hall.rotation.y = Math.atan2(12, 11);
      g.add(hall);
      this.colliders.push({ x: v.pos[0] - 12, z: v.pos[1] - 11, r: 5 });
      // estabulo
      this.buildStable(g, v);
      // forja
      this.buildForge(g, v, -9, 7);
      // barraca do mercador
      this.buildStall(g, v, 8, 6);
      // santuário
      const shrinePos = new THREE.Vector3(v.shrine[0], terrainHeight(v.shrine[0], v.shrine[1]), v.shrine[1]);
      this.buildShrine(shrinePos, v);
      // NPCs
      this.addNPC(v, 'merchant', 'Mira, a Mercadora', [7.5, 6.5], 'merchant', 'Comerciante');
      this.addNPC(v, 'blacksmith', 'Brun, o Ferreiro', [-8, 8], 'blacksmith', 'Ferreiro');
      this.addNPC(v, 'stable', 'Tavian, o Estável', [12, -6], 'stable', 'Estabulário');
      this.addNPC(v, 'guild', 'Mestra ' + (GUILDS[v.guild].short), [-11, -6], 'guild', 'Mestra de Guilda');
      this.addNPC(v, 'healer', 'Irmã Selene', [v.shrine[0] - v.pos[0] + 2.2, v.shrine[1] - v.pos[1] - 1], 'healer', 'Sacerdotisa');
      this.addNPC(v, 'guard', 'Guarda ' + v.name.split(' ')[1], [0, 14], 'guard', 'Guarda');
      // quadro de missões
      this.addQuestBoard(v, [5, -8]);
      // tochas
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + .4;
        this.addLantern(g, Math.cos(a) * 10, Math.sin(a) * 10);
      }
    }
  },
  addLantern(g, x, z) {
    const pole = boxM(.1, 2.4, .1, '#4a3a2a', x, 1.2, z); g.add(pole);
    const glow = glowSprite('#ffcf6a', 1.5, .85); glow.position.set(x, 2.45, z); g.add(glow);
    const orb = sphM(.12, '#ffe6a8', x, 2.45, z); g.add(orb);
  },
  buildStable(g, v) {
    const sx = 13, sz = -8;
    const fenceMat = toonMat('#7a5a3a');
    for (let i = 0; i < 5; i++) {
      g.add(boxM(.12, 1, .12, '#7a5a3a', sx - 3 + i * 1.5, .5, sz - 3));
      g.add(boxM(.12, 1, .12, '#7a5a3a', sx - 3 + i * 1.5, .5, sz + 3));
    }
    g.add(boxM(6.4, .1, .1, '#7a5a3a', sx, .85, sz - 3));
    g.add(boxM(6.4, .1, .1, '#7a5a3a', sx, .85, sz + 3));
    g.add(boxM(4, 1.8, 2.4, '#8a6a4a', sx + 3, .9, sz - 4.4));
    g.add(boxM(4.3, .3, 2.7, '#5b3f2c', sx + 3, 1.95, sz - 4.4));
    const hay = boxM(1.4, .8, 1, '#d9b45c', sx - 1, .4, sz + 1); g.add(hay);
    const mount = makeMountModel('corcel'); mount.position.set(sx, 0, sz - 1); mount.rotation.y = .6; mount.scale.setScalar(.9); g.add(mount);
  },
  buildForge(g, v, x, z) {
    g.add(boxM(2.6, 2.2, 2.2, '#5a4a3a', x, 1.1, z));
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .7), glowMat('#ff8a3c', .95));
    fire.position.set(x, 1.1, z + 1.12); g.add(fire);
    g.add(boxM(.9, .45, .5, '#3a3a44', x + 2.2, .6, z + .5));
    g.add(coneM(.35, .4, '#4a4a55', x + 2.2, 1.02, z + .5, 5));
    const glow = glowSprite('#ff8a3c', 3, .55); glow.position.set(x, 1.2, z + 1.3); g.add(glow);
  },
  buildStall(g, v, x, z) {
    g.add(boxM(3, .9, 1.6, '#6b4a2a', x, .45, z));
    for (const s of [-1, 1]) g.add(boxM(.12, 2.4, .12, '#6b4a2a', x + 1.4 * s, 1.2, z - .6));
    const cloth = boxM(3.4, .12, 2.2, v.roof, x, 2.5, z); cloth.rotation.x = .08; g.add(cloth);
    for (let i = 0; i < 3; i++) g.add(sphM(.22, pick(['#ff9b5c', '#ffd27a', '#8fd0ff']), x - .8 + i * .8, 1.05, z));
  },
  buildShrine(pos, v) {
    const g = new THREE.Group(); g.position.copy(pos); this.group.add(g);
    g.add(cylM(3.2, 3.6, .6, '#cfc6b0', 0, .3, 0, 12));
    for (const s of [-1, 1]) g.add(boxM(.5, 3.4, .5, '#d8d0bb', 1.9 * s, 2, 0));
    const arch = mesh(new THREE.TorusGeometry(2.1, .22, 6, 22, Math.PI), toonMat('#d8d0bb'), 0, 3.6, 0);
    arch.rotation.z = 0; g.add(arch);
    const crystal = mesh(new THREE.OctahedronGeometry(.6, 0), new THREE.MeshBasicMaterial({ color: '#ffe6a8' }), 0, 2.3, 0);
    const glow = glowSprite('#ffcf6a', 4.5, .8); glow.position.set(0, 2.3, 0);
    g.add(crystal, glow);
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), new THREE.MeshBasicMaterial({ map: makeMagicCircleTexture('#ffcf6a'), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    rune.rotation.x = -Math.PI / 2; rune.position.y = .62; g.add(rune);
    this.shrines.push({ id: v.id, name: 'Santuário de ' + v.name.replace('Vila ', ''), pos: pos.clone(), crystal, glow, rune, village: v });
    this.interactables.push({ type: 'shrine', name: 'Santuário de ' + v.name.replace('Vila ', ''), sub: 'Restaura HP e MP', pos: pos.clone(), radius: 4, data: v });
    this.colliders.push({ x: pos.x - 1.9, z: pos.z, r: .7 }, { x: pos.x + 1.9, z: pos.z, r: .7 });
  },
  addNPC(v, role, name, off, type, sub) {
    const x = v.pos[0] + off[0], z = v.pos[1] + off[1];
    const y = terrainHeight(x, z);
    const color = role === 'guild' ? GUILDS[v.guild].color : role === 'blacksmith' ? '#7a4a2e' : role === 'healer' ? '#e7dcc1' : role === 'merchant' ? '#8a6a3a' : role === 'guard' ? '#3d4d6b' : '#4a6b8a';
    const model = makeNPCModel(role, color);
    model.position.set(x, y, z);
    model.rotation.y = Math.atan2(v.pos[0] - x, v.pos[1] - z);
    this.group.add(model);
    const npc = { type, name, sub, role, village: v, guild: v.guild, pos: new THREE.Vector3(x, y, z), model, height: model.userData.height, radius: 3.2, label: name };
    this.npcs.push(npc);
    this.interactables.push(npc);
    this.colliders.push({ x, z, r: .5 });
  },
  addQuestBoard(v, off) {
    const x = v.pos[0] + off[0], z = v.pos[1] + off[1];
    const y = terrainHeight(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.rotation.y = Math.atan2(v.pos[0] - x, v.pos[1] - z);
    g.add(boxM(.15, 2.2, .15, '#5b3f2c', -.75, 1.1, 0), boxM(.15, 2.2, .15, '#5b3f2c', .75, 1.1, 0));
    g.add(boxM(1.9, 1.2, .12, '#8a6a4a', 0, 1.7, 0));
    for (let i = 0; i < 3; i++) g.add(boxM(.42, .52, .02, '#f6ecd7', -.55 + i * .55, 1.75, .08));
    g.add(boxM(2.2, .12, .3, '#5b3f2c', 0, 2.38, 0));
    this.group.add(g);
    const obj = { type: 'questboard', name: 'Quadro de Missões', sub: 'Contratos de ' + v.name, pos: new THREE.Vector3(x, y, z), model: g, height: 2.6, radius: 3.2, village: v, guild: v.guild };
    this.interactables.push(obj);
    this.colliders.push({ x, z, r: .8 });
    return obj;
  },
  buildPOIs() {
    for (const p of Object.values(POIS)) {
      const col = poiColor(p);
      const y = terrainHeight(p.pos[0], p.pos[1]);
      const g = new THREE.Group(); g.position.set(p.pos[0], y, p.pos[1]); this.group.add(g);
      const rune = new THREE.Mesh(new THREE.PlaneGeometry(p.r * 2, p.r * 2), new THREE.MeshBasicMaterial({ map: makeMagicCircleTexture(col), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      rune.rotation.x = -Math.PI / 2; rune.position.y = .12; g.add(rune);
      const n = p.boss === 'dragao_cinza' ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        const px = Math.cos(a) * (p.r * .8), pz = Math.sin(a) * (p.r * .8);
        const h = 4 + (i % 2) * 2;
        g.add(boxM(.9, h, .9, p.boss === 'dragao_cinza' ? '#5a3a32' : p.secret ? '#3d3550' : '#8a8f9c', px, h / 2, pz));
        g.add(boxM(1.2, .3, 1.2, '#4a4a55', px, h + .15, pz));
      }
      const altar = cylM(1.8, 2.2, 1, p.boss === 'dragao_cinza' ? '#5a3a32' : p.secret ? '#4a3f66' : '#9aa9b8', 0, .5, 0, 8);
      g.add(altar);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(.6, 0), new THREE.MeshBasicMaterial({ color: col }));
      core.position.y = 2.2; g.add(core);
      const glow = glowSprite(col, 6, .6); glow.position.y = 2.2; g.add(glow);
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.4, .9, 55, 8, 1, true), glowMat(col, p.secret ? .2 : .13));
      beacon.position.y = 28; g.add(beacon);
      this.colliders.push({ x: p.pos[0], z: p.pos[1], r: 2.4 });
      p.group = g; p.core = core; p.glow = glow; p.rune = rune; p.beacon = beacon; p.baseY = y;
    }
  },
  buildAmbient() {
    // vaga-lumes na floresta
    const pts = [];
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * TAU, r = Math.random() * 160;
      const x = REGIONS.sussurro.center[0] + Math.cos(a) * r;
      const z = REGIONS.sussurro.center[1] + Math.sin(a) * r;
      pts.push(x, terrainHeight(x, z) + 1 + Math.random() * 5, z);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.fireflies = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9fffc0, size: .45, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.group.add(this.fireflies);
  },
  buildMapMarkers() {
    for (const v of Object.values(VILLAGES)) this.markers.push({ type: 'village', id: v.id, name: v.name, x: v.pos[0], z: v.pos[1], color: '#ffe08a', region: v.region });
    for (const p of Object.values(POIS)) this.markers.push({ type: 'poi', id: p.id, name: p.name, x: p.pos[0], z: p.pos[1], color: poiColor(p), region: regionAt(p.pos[0], p.pos[1]).id, poi: p });
  },
  nearestInteractable(pos) {
    let best = null, bd = 1e9;
    for (const it of this.interactables) {
      if (it.type === 'shrine' && it.disabled) continue;
      const d = dist2D(pos.x, pos.z, it.pos.x, it.pos.z);
      const r = it.radius || 3.4;
      if (d < r && d < bd) { bd = d; best = it; }
    }
    return best;
  },
  collide(pos, radius = .5) {
    for (const c of this.colliders) {
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const d = Math.hypot(dx, dz), min = c.r + radius;
      if (d < min && d > .0001) {
        const push = (min - d);
        pos.x += dx / d * push;
        pos.z += dz / d * push;
      }
    }
    const r = Math.hypot(pos.x, pos.z);
    if (r > 458) { pos.x *= 458 / r; pos.z *= 458 / r; }
  },
  setWaypoint(x, z) {
    if (this.waypointMesh) { this.group.remove(this.waypointMesh); this.waypointMesh = null; }
    if (x == null || !Number.isFinite(x) || !Number.isFinite(z)) { this.waypoint = null; return; }
    this.waypoint = { x, z };
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.2, 26, 8, 1, true), glowMat('#8fe9ff', .22));
    beam.position.y = 13; g.add(beam);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 24), glowMat('#8fe9ff', .6));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .15; g.add(ring);
    g.position.set(x, terrainHeight(x, z), z);
    this.group.add(g); this.waypointMesh = g;
  },
  update(dt) {
    const t = gameState.time;
    for (const npc of this.npcs) {
      animateModel(npc.model, t, 0, 0);
      const pl = gameState.player;
      if (pl && !pl.dead) {
        const d = dist2D(pl.pos.x, pl.pos.z, npc.pos.x, npc.pos.z);
        if (d < 7) {
          const want = Math.atan2(pl.pos.x - npc.pos.x, pl.pos.z - npc.pos.z);
          npc.model.rotation.y = angleLerp(npc.model.rotation.y, want, 1 - Math.exp(-dt * 3));
        }
      }
    }
    for (const s of this.shrines) {
      s.crystal.rotation.y += dt * .8;
      s.crystal.position.y = 2.3 + Math.sin(t * 1.6 + s.pos.x) * .12;
      s.glow.position.y = s.crystal.position.y;
      s.rune.rotation.z += dt * .18;
    }
    for (const p of Object.values(POIS)) {
      if (p.core) p.core.rotation.y += dt * .6;
      if (p.rune) p.rune.rotation.z += dt * .06;
    }
    if (this.fireflies) this.fireflies.material.opacity = .5 + Math.sin(t * 1.2) * .2;
    if (this.waypointMesh) this.waypointMesh.children[1].rotation.z += dt * .8;
    const pl = gameState.player;
    if (pl && !(typeof LIVING !== 'undefined' && LIVING.ready)) {
      const r = regionAt(pl.pos.x, pl.pos.z);
      const fog = new THREE.Color(r.fog);
      ENGINE.scene.fog.color.lerp(fog, 1 - Math.exp(-dt * .8));
      ENGINE.scene.background.lerp(fog, 1 - Math.exp(-dt * .35));
      ENGINE.sky.material.uniforms.bottom.value.lerp(fog, 1 - Math.exp(-dt * .35));
    }
  }
};

function makeHouse(v, rnd, special = false, guildHall = false) {
  const g = new THREE.Group();
  const w = guildHall ? 8 : 5.6 + rnd() * 1.6;
  const d = guildHall ? 6.5 : 4.8 + rnd() * 1.4;
  const h = guildHall ? 4 : 2.9 + rnd() * .5;
  const wall = toonMat(v.wall);
  const body = mesh(new THREE.BoxGeometry(w, h, d), wall, 0, h / 2, 0); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = mesh(new THREE.ConeGeometry(w * .82, guildHall ? 2.8 : 2.1, 4), toonMat(v.roof), 0, h + (guildHall ? 1.4 : 1.05), 0);
  roof.rotation.y = Math.PI / 4; roof.scale.z = d / w * 1.25; roof.castShadow = true; g.add(roof);
  // detalhes de madeira
  for (const s of [-1, 1]) g.add(boxM(.16, h, .16, v.trim, (w / 2 - .12) * s, h / 2, d / 2 + .02));
  g.add(boxM(w + .3, .18, d + .3, v.trim, 0, h + .02, 0));
  // porta
  const door = boxM(1.05, 1.9, .12, '#5b3f2c', 0, .95, d / 2 + .05); g.add(door);
  g.add(sphM(.06, '#f6c66b', .32, 1, d / 2 + .13));
  // janelas iluminadas
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd88a });
  for (const s of [-1, 1]) {
    const win = mesh(new THREE.PlaneGeometry(.75, .75), winMat, s * w * .28, h * .62, d / 2 + .06); g.add(win);
    const frame = boxM(.9, .9, .06, v.trim, s * w * .28, h * .62, d / 2 + .03); g.add(frame);
  }
  // chaminé
  if (rnd() > .35) g.add(boxM(.55, 1.6, .55, '#8a8f9c', w * .25, h + 1.2, -d * .15));
  if (guildHall) {
    const color = GUILDS[v.guild].color;
    const banner = boxM(2.4, 3.4, .1, color, 0, h * .62, d / 2 + .12); g.add(banner);
    const emblem = mesh(new THREE.OctahedronGeometry(.42, 0), new THREE.MeshBasicMaterial({ color: '#fff3d0' }), 0, h * .7, d / 2 + .2); g.add(emblem);
    const glow = glowSprite(color, 4, .5); glow.position.set(0, h * .6, d / 2 + .3); g.add(glow);
    // telhado mais alto / torre
    const tower = boxM(2.2, 2.4, 2.2, wall, w * .32, h + 1.2, -d * .2); g.add(tower);
    const troof = mesh(new THREE.ConeGeometry(1.8, 1.8, 4), toonMat(v.roof), w * .32, h + 3.1, -d * .2); troof.rotation.y = Math.PI / 4; g.add(troof);
  }
  return g;
}

function addInstances(geo, mat, items, parent, colorPerInstance = false) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(0, it.rot || 0, 0);
    dummy.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    if (colorPerInstance && it.color) im.setColorAt(i, c.set(it.color));
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = false; im.receiveShadow = true;
  parent.add(im);
  return im;
}

function makeGrassTexture() {
  const c = makeCanvas(64, 64), g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 12; i++) {
    const x = 8 + Math.random() * 48, h = 22 + Math.random() * 32;
    g.strokeStyle = ['#6fae52', '#8acb6d', '#5b9447', '#a9d98a'][i % 4];
    g.lineWidth = 2 + Math.random() * 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, 62); g.quadraticCurveTo(x + (Math.random() - .5) * 12, 62 - h * .6, x + (Math.random() - .5) * 18, 62 - h); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
