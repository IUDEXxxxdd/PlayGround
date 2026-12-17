// ===== ECLIPSE: MODELOS PROCEDURAIS =====
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = false;
  return m;
}
function boxM(w, h, d, color, x, y, z) { return mesh(new THREE.BoxGeometry(w, h, d), toonMat(color), x, y, z); }
function sphM(r, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = mesh(new THREE.SphereGeometry(r, 12, 10), toonMat(color), x, y, z);
  m.scale.set(sx, sy, sz); return m;
}
function capM(r, len, color, x, y, z) { return mesh(new THREE.CapsuleGeometry(r, len, 4, 8), toonMat(color), x, y, z); }
function coneM(r, h, color, x, y, z, seg = 8) { return mesh(new THREE.ConeGeometry(r, h, seg), toonMat(color), x, y, z); }
function cylM(r1, r2, h, color, x, y, z, seg = 8) { return mesh(new THREE.CylinderGeometry(r1, r2, h, seg), toonMat(color), x, y, z); }

function makeWeapon(kind, color = '#dfe8f5', accent = '#f6c66b') {
  const g = new THREE.Group();
  if (kind === 'sword' || kind === 'greatsword') {
    const big = kind === 'greatsword';
    const blade = boxM(big ? .13 : .085, big ? 1.15 : .92, big ? .05 : .035, color, 0, big ? .78 : .66, 0);
    blade.geometry.translate(0, 0, 0);
    const tip = mesh(new THREE.ConeGeometry(big ? .075 : .05, .18, 4), toonMat(color), 0, big ? 1.42 : 1.18, 0);
    const guard = boxM(big ? .4 : .28, .06, .09, accent, 0, .22, 0);
    const grip = cylM(.035, .04, .26, '#5b3a2a', 0, .06, 0, 6);
    const pommel = sphM(.06, accent, 0, -.08, 0);
    g.add(blade, tip, guard, grip, pommel);
  } else if (kind === 'staff') {
    const rod = cylM(.035, .045, 1.55, '#6b4b35', 0, .45, 0, 6);
    const orb = sphM(.13, accent, 0, 1.28, 0);
    orb.material = new THREE.MeshBasicMaterial({ color: accent });
    const glow = glowSprite(accent, 1.4, .8); glow.position.set(0, 1.28, 0);
    const ring = mesh(new THREE.TorusGeometry(.18, .018, 4, 14), glowMat(accent, .9), 0, 1.28, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(rod, orb, glow, ring);
  } else if (kind === 'bow') {
    const arc = mesh(new THREE.TorusGeometry(.46, .032, 4, 18, Math.PI * 1.05), toonMat('#8b5a36'), 0, 0, 0);
    arc.rotation.z = -Math.PI / 2;
    const string = cylM(.006, .006, .84, '#e8e3d6', .1, 0, 0, 4);
    string.rotation.z = Math.PI / 2;
    const grip = cylM(.045, .045, .16, accent, -.4, 0, 0, 6);
    grip.rotation.z = Math.PI / 2;
    g.add(arc, string, grip);
  } else if (kind === 'scepter') {
    const rod = cylM(.032, .04, 1.15, '#d8c9a3', 0, .34, 0, 6);
    const star = mesh(new THREE.OctahedronGeometry(.14, 0), new THREE.MeshBasicMaterial({ color: accent }), 0, .98, 0);
    const glow = glowSprite(accent, 1.2, .85); glow.position.set(0, .98, 0);
    const ring = mesh(new THREE.TorusGeometry(.2, .02, 4, 16), glowMat(accent, .9), 0, .98, 0);
    g.add(rod, star, glow, ring);
  } else if (kind === 'club') {
    const rod = cylM(.045, .07, .7, '#6b4b35', 0, .3, 0, 6);
    const head = sphM(.16, '#5f4a36', 0, .7, 0, 1, 1.25, 1);
    g.add(rod, head);
  } else if (kind === 'dagger') {
    g.add(boxM(.06, .45, .03, color, 0, .35, 0), boxM(.18, .04, .06, accent, 0, .12, 0));
  }
  return g;
}

function buildHumanoid(o = {}) {
  const g = new THREE.Group();
  const skin = o.skin || '#f0c9a0', hair = o.hair || '#4a3020', cloth = o.cloth || '#3c5a8a', cloth2 = o.cloth2 || '#e7dcc1';
  const accent = o.accent || '#f6c66b', boot = o.boot || '#3a2c22';
  const female = !!o.female;
  const scale = o.scale || 1;
  g.scale.setScalar(scale);
  const torso = new THREE.Group(); torso.position.y = 1.16; g.add(torso);
  const chest = capM(.26, .34, cloth, 0, .1, 0); chest.scale.set(1.15, 1, .78); torso.add(chest);
  const belt = cylM(.27, .27, .1, boot, 0, -.18, 0, 10); belt.scale.z = .8; torso.add(belt);
  const buckle = boxM(.09, .07, .03, accent, 0, -.18, .22); torso.add(buckle);
  if (o.robe) {
    const skirt = coneM(.46, .8, cloth, 0, -.55, 0, 10); torso.add(skirt);
    const trim = mesh(new THREE.TorusGeometry(.4, .025, 4, 18), toonMat(accent), 0, -.9, 0); trim.rotation.x = Math.PI / 2; torso.add(trim);
    const waistBand = mesh(new THREE.TorusGeometry(.245, .028, 4, 16), toonMat(accent), 0, -.09, 0);
    waistBand.rotation.x = Math.PI / 2; waistBand.scale.z = .82; torso.add(waistBand);
    if (o.trim) {
      const panel = new THREE.Group(); panel.position.set(0, -.55, .2); panel.rotation.x = -.42; torso.add(panel);
      panel.add(boxM(.17, .7, .035, cloth2, 0, 0, 0));
      panel.add(boxM(.024, .72, .045, accent, -.092, 0, .006), boxM(.024, .72, .045, accent, .092, 0, .006));
    }
    if (o.jewel) {
      const brooch = sphM(.055, o.jewel, 0, .19, .235); brooch.material = new THREE.MeshBasicMaterial({ color: o.jewel }); torso.add(brooch);
      const halo2 = glowSprite(o.jewel, .52, .72); halo2.position.set(0, .19, .25); torso.add(halo2);
    }
  } else {
    const hipL = boxM(.15, .26, .2, cloth2, -.14, -.25, 0); torso.add(hipL);
    const hipR = boxM(.15, .26, .2, cloth2, .14, -.25, 0); torso.add(hipR);
  }
  if (o.cape) {
    const cape = boxM(.56, .95, .045, o.cape, 0, -.18, -.2);
    cape.rotation.x = .07; torso.add(cape);
  }
  // cabeça
  const headG = new THREE.Group(); headG.position.y = 1.68; g.add(headG);
  const head = sphM(.205, skin, 0, 0, 0, 1, 1.08, 1); headG.add(head);
  const jaw = sphM(.16, skin, 0, -.08, .045, 1, .8, .95); headG.add(jaw);
  const bigEyes = female || o.longHair || o.anime;
  const eyeR = bigEyes ? .033 : .028, eyeCol = o.eye || '#241b30';
  const eyeL = sphM(eyeR, eyeCol, -.07, .022, .176, .85, 1.22, .55);
  const eyeR2 = sphM(eyeR, eyeCol, .07, .022, .176, .85, 1.22, .55);
  const shineSize = bigEyes ? .012 : .009;
  const shineL = sphM(shineSize, '#ffffff', -.062, .038, .195); const shineR = sphM(shineSize, '#ffffff', .078, .038, .195);
  headG.add(eyeL, eyeR2, shineL, shineR);
  if (bigEyes) {
    const browL = boxM(.07, .012, .02, hair, -.07, .095, .18), browR = boxM(.07, .012, .02, hair, .07, .095, .18);
    browL.rotation.z = -.12; browR.rotation.z = .12; headG.add(browL, browR);
    const mouth = sphM(.024, '#b85c64', 0, -.082, .187, 1.1, .48, .4); headG.add(mouth);
  }
  if (o.ears) { const e1 = coneM(.06, .18, skin, -.2, .02, -.02, 5); e1.rotation.z = .6; const e2 = e1.clone(); e2.position.x = .2; e2.rotation.z = -.6; headG.add(e1, e2); }
  if (o.halo) { const halo = mesh(new THREE.TorusGeometry(.22, .018, 4, 20), glowMat(accent, .9), 0, .32, 0); halo.rotation.x = Math.PI / 2; headG.add(halo); }
  if (o.circlet) {
    const band = mesh(new THREE.TorusGeometry(.2, .014, 4, 20), toonMat(accent), 0, .1, 0); band.rotation.x = Math.PI / 2; headG.add(band);
    const gem = sphM(.038, o.jewel || '#8fefff', 0, .1, .201); gem.material = new THREE.MeshBasicMaterial({ color: o.jewel || '#8fefff' }); headG.add(gem);
    const gemGlow = glowSprite(o.jewel || '#8fefff', .34, .7); gemGlow.position.set(0, .1, .22); headG.add(gemGlow);
  }
  // cabelo
  const hairM = toonMat(hair);
  if (o.hood) {
    const hood = sphM(.25, cloth, 0, .04, -.03, 1, 1.12, 1.02); headG.add(hood);
    const brim = coneM(.3, .28, cloth, 0, .2, -.05, 8); headG.add(brim);
  } else {
    const top = sphM(.222, hair, 0, .07, -.02, 1, .82, 1.02); headG.add(top);
    if (o.longHair || female) {
      const back = boxM(.32, o.longHair ? .7 : .48, .13, hair, 0, o.longHair ? -.42 : -.22, -.15); headG.add(back);
      if (o.longHair) {
        const flow = capM(.15, .5, hair, 0, -.74, -.16); flow.rotation.x = .14; headG.add(flow);
        for (const sd of [-1, 1]) {
          const lock = capM(.043, .48, hair, sd * .2, -.28, .07); lock.rotation.z = sd * .06; headG.add(lock);
          const wisp = capM(.03, .3, hair, sd * .22, -.06, .1); wisp.rotation.z = sd * .1; headG.add(wisp);
        }
      }
      const tail = capM(.055, .34, hair, .16, -.18, -.1); tail.rotation.z = .25; headG.add(tail);
    }
    if (o.ponytail) { const tail = capM(.06, .3, hair, 0, .03, -.25); tail.rotation.x = -.5; headG.add(tail); }
    const bang = boxM(.36, .08, .12, hair, 0, .14, .13); headG.add(bang);
  }
  // braços
  function arm(side) {
    const a = new THREE.Group(); a.position.set(.34 * side, 1.42, 0); g.add(a);
    const upper = capM(.075, .26, cloth, 0, -.16, 0); upper.rotation.z = side * -.08; a.add(upper);
    const fore = capM(.065, .24, o.sleeve || skin, 0, -.48, 0); a.add(fore);
    const hand = sphM(.072, skin, 0, -.65, 0); a.add(hand);
    if (o.shoulder) { const sh = sphM(.15, o.shoulder, 0, -.02, 0, 1.2, .8, 1.1); a.add(sh); }
    return a;
  }
  const lArm = arm(-1), rArm = arm(1);
  // pernas
  function leg(side) {
    const l = new THREE.Group(); l.position.set(.15 * side, .95, 0); g.add(l);
    const thigh = capM(.095, .28, cloth2, 0, -.18, 0); l.add(thigh);
    const shin = capM(.08, .28, o.legColor || boot, 0, -.52, 0); l.add(shin);
    const foot = boxM(.15, .1, .26, boot, 0, -.7, .05); l.add(foot);
    return l;
  }
  const lLeg = leg(-1), rLeg = leg(1);
  // arma
  let weapon = null, weaponPivot = null;
  if (o.weapon) {
    weapon = makeWeapon(o.weapon, o.weaponColor || '#dfe8f5', accent);
    weaponPivot = new THREE.Group(); weaponPivot.position.set(0, -.62, .02); weaponPivot.rotation.x = -.2;
    weaponPivot.add(weapon); rArm.add(weaponPivot);
  }
  g.userData.rig = 'humanoid';
  g.userData.parts = { torso, head: headG, lArm, rArm, lLeg, rLeg, weapon, weaponPivot, hairM };
  g.userData.height = 1.9 * scale;
  g.userData.radius = .45 * scale;
  g.userData.phase = Math.random() * 8;
  return g;
}

function makePlayerModel(classId) {
  let m;
  if (classId === 'espadachim') {
    m = buildHumanoid({ hair: '#7a3d24', cloth: '#a34a32', cloth2: '#5b3a2a', accent: '#ffcf6b', boot: '#3a241a', cape: '#c95d4b', shoulder: '#8d99ad', weapon: 'sword', weaponColor: '#e9eef8' });
  } else if (classId === 'arcanista') {
    m = buildHumanoid({
      skin: '#f8e4d8', hair: '#1b1626', cloth: '#9c1f36', cloth2: '#211a2c', accent: '#f6c66b', boot: '#1c1626',
      robe: true, female: true, longHair: true, circlet: true, jewel: '#6fe6ff', cape: '#6e1526', shoulder: '#e0b45c',
      sleeve: '#8a1a30', trim: true, weapon: 'staff', weaponColor: '#6fe6ff'
    });
  } else if (classId === 'arqueira') {
    m = buildHumanoid({ hair: '#8a5a36', cloth: '#3d6b48', cloth2: '#4f3a28', accent: '#9ff07e', boot: '#3b2a1e', hood: false, ponytail: true, female: true, shoulder: '#6b7a4a', skin: '#f3d3b8', jewel: '#b8ff9a', weapon: 'bow', weaponColor: '#9ff07e' });
  } else {
    m = buildHumanoid({ hair: '#f2dc9b', skin: '#fbe9dc', cloth: '#efe6d2', cloth2: '#c9b98f', accent: '#f6c66b', boot: '#8a6a2e', robe: true, female: true, longHair: true, halo: true, jewel: '#ffe28a', trim: true, shoulder: '#f6d78c', weapon: 'scepter', weaponColor: '#ffe28a' });
  }
  m.userData.classId = classId;
  return m;
}

function makeNPCModel(role = 'villager', color = '#4a6b8a') {
  const opts = {
    skin: role === 'goblin' ? '#8fbe62' : '#e9b98d', hair: '#4a3020', cloth: color, cloth2: '#4a3a2a',
    accent: '#f6c66b', boot: '#3a2c22', robe: role === 'mage' || role === 'guild' || role === 'healer',
    hood: role === 'mage' || role === 'guild', female: role === 'healer' || role === 'merchant',
    halo: role === 'healer', weapon: role === 'blacksmith' ? 'club' : role === 'guild' ? 'staff' : role === 'healer' ? 'scepter' : null,
    weaponColor: '#cfd8e6'
  };
  if (role === 'blacksmith') { opts.cloth = '#6b4b35'; opts.shoulder = '#8d99ad'; }
  if (role === 'guard') { opts.shoulder = '#9aa9b8'; opts.weapon = 'sword'; opts.cloth = '#3d4d6b'; }
  if (role === 'merchant') { opts.cloth = '#7a5a2e'; opts.accent = '#ffd27a'; }
  const m = buildHumanoid(opts);
  m.userData.role = role;
  return m;
}

// ---------- INIMIGOS ----------
function makeSlime(color = '#58c97d') {
  const g = new THREE.Group();
  const body = sphM(.72, color, 0, .62, 0, 1, .85, 1); body.material = new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRAD, transparent: true, opacity: .92 });
  const core = sphM(.26, '#d9ffe4', 0, .58, 0); core.material = new THREE.MeshBasicMaterial({ color: 0xe6fff0, transparent: true, opacity: .55 });
  const eyeL = sphM(.075, '#152019', -.2, .76, .58); const eyeR = sphM(.075, '#152019', .2, .76, .58);
  const shine = sphM(.022, '#fff', -.18, .79, .65); const shine2 = shine.clone(); shine2.position.x = .22;
  g.add(body, core, eyeL, eyeR, shine, shine2);
  g.userData.rig = 'slime'; g.userData.parts = { body, core }; g.userData.height = 1.2; g.userData.radius = .75;
  return g;
}
function makeWolf(color = '#7b6a5a', scale = 1) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  const body = capM(.34, .78, color, 0, 1.02, 0); body.rotation.z = Math.PI / 2; body.scale.set(1, 1, .95); g.add(body);
  const chest = sphM(.36, color, 0, 1.04, .35, 1.05, 1.1, .9); g.add(chest);
  const head = new THREE.Group(); head.position.set(0, 1.28, .62); g.add(head);
  head.add(sphM(.27, color, 0, 0, 0, 1, .95, 1.15));
  head.add(sphM(.18, color, 0, -.05, .26, .9, .7, 1.2));
  head.add(sphM(.07, '#22262e', 0, -.02, .46));
  const earL = coneM(.09, .22, color, -.16, .22, -.03, 5); const earR = earL.clone(); earR.position.x = .16; head.add(earL, earR);
  head.add(sphM(.045, '#ffd35c', -.11, .06, .21), sphM(.045, '#ffd35c', .11, .06, .21));
  const legs = [];
  for (const [x, z] of [[-.22, .32], [.22, .32], [-.22, -.32], [.22, -.32]]) {
    const l = new THREE.Group(); l.position.set(x, .82, z); g.add(l);
    l.add(capM(.075, .38, color, 0, -.2, 0)); l.add(boxM(.13, .08, .2, '#4a3a2a', 0, -.44, .04)); legs.push(l);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.1, -.55); g.add(tail);
  const tailM = capM(.1, .5, color, 0, -.1, -.2); tailM.rotation.x = .9; tail.add(tailM);
  g.userData.rig = 'wolf'; g.userData.parts = { body, head, legs, tail };
  g.userData.height = 1.6 * scale; g.userData.radius = .62 * scale;
  return g;
}
function makeGoblin(color = '#7bab58') {
  const g = buildHumanoid({ skin: color, hair: '#3a2c1a', cloth: '#6b4b35', cloth2: '#4a3a2a', accent: '#d9b45c', boot: '#3a2c22', ears: true, weapon: 'club', scale: .82 });
  g.userData.rig = 'humanoid'; g.userData.height = 1.55; g.userData.radius = .48;
  return g;
}
function makeSpider(color = '#584684') {
  const g = new THREE.Group();
  const ab = sphM(.62, color, 0, .75, -.28, 1, .85, 1.2); g.add(ab);
  const head = sphM(.38, color, 0, .72, .48, 1, .8, .9); g.add(head);
  for (const s of [-1, 1]) {
    g.add(sphM(.06, '#ff6b7d', .13 * s, .8, .78), sphM(.025, '#fff', .13 * s, .82, .84));
  }
  const legs = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(.28 * s, .7, .3 - i * .22); g.add(l);
    const upper = capM(.045, .42, color, .2 * s, .05, 0); upper.rotation.z = s * -1.05; l.add(upper);
    const lower = capM(.035, .4, color, .42 * s, -.18, 0); lower.rotation.z = s * -.5; l.add(lower);
    legs.push(l);
  }
  g.userData.rig = 'spider'; g.userData.parts = { body: ab, head, legs };
  g.userData.height = 1.25; g.userData.radius = .8;
  return g;
}
function makeSkeleton(color = '#e9e5d6') {
  const g = buildHumanoid({ skin: color, hair: color, cloth: '#3a3a44', cloth2: '#2e2e38', accent: '#8b8f9c', boot: '#2e2e38', weapon: 'sword', weaponColor: '#b9c6d8' });
  const p = g.userData.parts;
  p.head.children.forEach(c => { if (c.material && c.material.color) { /* mantém */ } });
  // costelas
  for (let i = 0; i < 3; i++) { const rib = mesh(new THREE.TorusGeometry(.2, .025, 4, 12, Math.PI), toonMat(color), 0, 1.2 - i * .11, .13); rib.rotation.x = Math.PI / 2; rib.rotation.z = Math.PI; g.add(rib); }
  g.userData.rig = 'humanoid'; g.userData.height = 1.9; g.userData.radius = .5;
  return g;
}
function makeGolem(color = '#8b8f9c') {
  const g = new THREE.Group();
  const core = sphM(.28, '#8fe9ff', 0, 1.35, .05); core.material = new THREE.MeshBasicMaterial({ color: 0x9ff0ff });
  const glow = glowSprite('#8fe9ff', 1.4, .7); glow.position.copy(core.position);
  const torso = mesh(new THREE.IcosahedronGeometry(.62, 0), toonMat(color), 0, 1.3, 0); torso.scale.set(1.15, 1.2, .9);
  const head = mesh(new THREE.IcosahedronGeometry(.34, 0), toonMat(color), 0, 2.0, .08);
  const eyeL = sphM(.05, '#a9f0ff', -.12, 2.04, .35); const eyeR = sphM(.05, '#a9f0ff', .12, 2.04, .35);
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(.62 * s, 1.62, 0); g.add(a);
    a.add(mesh(new THREE.IcosahedronGeometry(.26, 0), toonMat(color), 0, -.26, 0));
    a.add(mesh(new THREE.IcosahedronGeometry(.22, 0), toonMat(color), 0, -.72, 0));
    arms.push(a);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(.3 * s, .72, 0); g.add(l);
    l.add(mesh(new THREE.IcosahedronGeometry(.28, 0), toonMat(color), 0, -.22, 0));
    l.add(mesh(new THREE.IcosahedronGeometry(.26, 0), toonMat(color), 0, -.62, 0));
    legs.push(l);
  }
  g.add(torso, head, core, glow, eyeL, eyeR);
  g.userData.rig = 'golem'; g.userData.parts = { torso, head, arms, legs, core };
  g.userData.height = 2.5; g.userData.radius = .9;
  return g;
}
function makeWisp(color = '#a9e8ff') {
  const g = new THREE.Group();
  const orb = sphM(.3, '#e8fbff', 0, 1.2, 0); orb.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glow = glowSprite(color, 2.6, .85); glow.position.y = 1.2;
  const rings = [];
  for (let i = 0; i < 2; i++) {
    const r = mesh(new THREE.TorusGeometry(.45 + i * .16, .02, 4, 22), glowMat(color, .85), 0, 1.2, 0);
    r.rotation.x = Math.PI / 2 + i * .6; rings.push(r); g.add(r);
  }
  g.add(orb, glow);
  g.userData.rig = 'wisp'; g.userData.parts = { orb, rings };
  g.userData.height = 1.7; g.userData.radius = .6;
  return g;
}
function makeScorpion(color = '#b98a4a') {
  const g = new THREE.Group();
  const body = sphM(.45, color, 0, .55, 0, 1.1, .8, 1.4); g.add(body);
  const head = sphM(.28, color, 0, .55, .55, 1, .85, .9); g.add(head);
  g.add(sphM(.04, '#ff6b4a', -.1, .63, .78), sphM(.04, '#ff6b4a', .1, .63, .78));
  const claws = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(.42 * s, .55, .45); g.add(c);
    c.add(capM(.06, .34, color, .1 * s, .05, .18));
    const pincer = sphM(.17, color, .28 * s, .1, .34, 1.2, .8, 1); c.add(pincer);
    claws.push(c);
  }
  const tail = new THREE.Group(); tail.position.set(0, .7, -.4); g.add(tail);
  const segs = [];
  let parent = tail;
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Group(); s.position.set(0, .18, -.18); parent.add(s);
    s.add(sphM(.14 - i * .015, color, 0, 0, -.1)); segs.push(s); parent = s;
  }
  parent.add(coneM(.1, .28, '#ff8a54', 0, .12, -.16, 5));
  const legs = [];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(.3 * s, .45, .25 - i * .22); g.add(l);
    const u = capM(.035, .36, color, .16 * s, 0, 0); u.rotation.z = s * -1.1; l.add(u); legs.push(l);
  }
  g.userData.rig = 'scorpion'; g.userData.parts = { body, head, claws, tail, segs, legs };
  g.userData.height = 1.3; g.userData.radius = .85;
  return g;
}
function makeCultist(color = '#7a3346') {
  const g = buildHumanoid({ skin: '#d8b49a', hair: '#2a2030', cloth: color, cloth2: '#2c2030', accent: '#ff9b5c', boot: '#241c26', robe: true, hood: true, weapon: 'staff', weaponColor: '#c39bff' });
  const p = g.userData.parts;
  const glow = glowSprite('#ff8a54', 1.1, .7); glow.position.set(.34, 1.2, .2); g.add(glow);
  g.userData.rig = 'humanoid'; g.userData.height = 2; g.userData.radius = .52;
  return g;
}
function makeDragon(color = '#c9643d', scale = 1) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  const body = capM(.55, .9, color, 0, 1.35, 0); body.rotation.z = Math.PI / 2; g.add(body);
  const neck = new THREE.Group(); neck.position.set(0, 1.6, .45); g.add(neck);
  neck.add(capM(.28, .7, color, 0, .3, .12));
  const head = new THREE.Group(); head.position.set(0, .7, .3); neck.add(head);
  head.add(sphM(.36, color, 0, 0, .1, 1, .9, 1.2));
  head.add(sphM(.22, color, 0, -.05, .42, 1, .8, 1.1));
  head.add(sphM(.06, '#ffd35c', -.15, .1, .32), sphM(.06, '#ffd35c', .15, .1, .32));
  for (const s of [-1, 1]) { const h = coneM(.08, .3, '#e8dcc1', .17 * s, .28, -.06, 5); h.rotation.z = s * -.3; head.add(h); }
  const jaw = boxM(.28, .08, .3, '#8a3a2a', 0, -.18, .38); head.add(jaw);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(.4 * s, 1.65, 0); g.add(w);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(.9 * s, .55); shape.lineTo(1.25 * s, .1); shape.lineTo(.95 * s, -.35); shape.lineTo(.35 * s, -.22); shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const wing = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: s < 0 ? color : color, gradientMap: TOON_GRAD, side: THREE.DoubleSide, transparent: true, opacity: .92 }));
    wing.castShadow = true; w.add(wing); wings.push(w);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.35, -.5); g.add(tail);
  const tailM = capM(.24, 1.1, color, 0, -.15, -.5); tailM.rotation.x = 1.35; tail.add(tailM);
  tail.add(coneM(.14, .4, '#e8dcc1', 0, -.5, -1.0, 5));
  const legs = [];
  for (const [x, z] of [[-.38, .35], [.38, .35], [-.4, -.32], [.4, -.32]]) {
    const l = new THREE.Group(); l.position.set(x, .95, z); g.add(l);
    l.add(capM(.13, .5, color, 0, -.22, 0)); l.add(boxM(.2, .1, .3, '#5a2e22', 0, -.5, .06)); legs.push(l);
  }
  g.userData.rig = 'dragon'; g.userData.parts = { body, neck, head, wings, tail, legs };
  g.userData.height = 2.7 * scale; g.userData.radius = 1.1 * scale;
  return g;
}
// Espectro: manto flutuante com núcleo brilhante (mob e chefe).
function makeSpecter(color = '#bfe6ff') {
  const g = new THREE.Group();
  const body = coneM(.42, 1.3, color, 0, 1.05, 0, 8);
  body.material = new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRAD, transparent: true, opacity: .82 });
  const head = sphM(.28, '#eaf7ff', 0, 1.65, 0);
  head.material = new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: .9 });
  const core = sphM(.16, color, 0, 1.1, .18);
  core.material = new THREE.MeshBasicMaterial({ color });
  const glow = glowSprite(color, 2.4, .7); glow.position.y = 1.25;
  const eyes = [sphM(.045, '#1a2230', -.1, 1.7, .24), sphM(.045, '#1a2230', .1, 1.7, .24)];
  g.add(body, head, core, glow, ...eyes);
  g.userData.rig = 'wisp'; g.userData.parts = { orb: head, rings: [] };
  g.userData.height = 2; g.userData.radius = .55;
  return g;
}
// Saqueador humanoide de estrada.
function makeBandit(color = '#5a4636') {
  const g = buildHumanoid({ skin: '#d8b49a', hair: '#2a2030', cloth: color, cloth2: '#3a2c22', accent: '#b08a68', boot: '#2c2018', hood: true, weapon: 'dagger', weaponColor: '#cfd8e6' });
  g.userData.height = 1.9; g.userData.radius = .5;
  return g;
}
// Golem de obsidiana com coração ígneo.
function makeObsidian(color = '#3d3548') {
  const g = makeGolem(color);
  const p = g.userData.parts;
  if (p.core) { p.core.material = new THREE.MeshBasicMaterial({ color: 0xff8a4f }); p.core.position.y = 1.35; }
  if (p.head) p.head.scale.set(1.05, .9, 1);
  g.add((() => { const gl = glowSprite('#ff8a4f', 1.8, .65); gl.position.y = 1.4; return gl; })());
  return g;
}
function makeEnemyModel(modelKey, color) {
  switch (modelKey) {
    case 'slime': return makeSlime(color);
    case 'wolf': return makeWolf(color);
    case 'goblin': return makeGoblin(color);
    case 'spider': return makeSpider(color);
    case 'spider_queen': return makeSpider(color);
    case 'skeleton': return makeSkeleton(color);
    case 'golem': return makeGolem(color);
    case 'obsidian': return makeObsidian(color);
    case 'wisp': return makeWisp(color);
    case 'specter': return makeSpecter(color);
    case 'scorpion': return makeScorpion(color);
    case 'cultist': return makeCultist(color);
    case 'bandit': return makeBandit(color);
    case 'dragon': return makeDragon(color);
    case 'wyvern': return makeDragon(color, 1.15);
    default: return makeSlime(color);
  }
}

// ---------- MONTARIAS ----------
function makeMountModel(key) {
  if (key === 'corcel') {
    const g = new THREE.Group();
    const body = capM(.38, .95, '#e7d4b0', 0, 1.25, 0); body.rotation.z = Math.PI / 2; g.add(body);
    const neck = new THREE.Group(); neck.position.set(0, 1.5, .5); neck.rotation.x = -.35; g.add(neck);
    neck.add(capM(.19, .5, '#e7d4b0', 0, .25, 0));
    const head = new THREE.Group(); head.position.set(0, .55, .05); neck.add(head);
    head.add(sphM(.22, '#e7d4b0', 0, 0, .1, 1, .9, 1.3));
    head.add(sphM(.16, '#d9c49e', 0, -.05, .32, .9, .7, 1));
    head.add(sphM(.035, '#24201c', -.09, .06, .18), sphM(.035, '#24201c', .09, .06, .18));
    const mane = boxM(.12, .5, .18, '#8a5a36', 0, .3, -.1); neck.add(mane);
    const ears = [coneM(.05, .16, '#e7d4b0', -.1, .2, 0, 4), coneM(.05, .16, '#e7d4b0', .1, .2, 0, 4)]; head.add(...ears);
    const legs = [];
    for (const [x, z] of [[-.22, .42], [.22, .42], [-.22, -.42], [.22, -.42]]) {
      const l = new THREE.Group(); l.position.set(x, .95, z); g.add(l);
      l.add(capM(.08, .45, '#e7d4b0', 0, -.25, 0)); l.add(boxM(.13, .08, .18, '#6b4b35', 0, -.5, .03)); legs.push(l);
    }
    const tail = capM(.1, .7, '#8a5a36', 0, 1.3, -.62); tail.rotation.x = -.9; g.add(tail);
    const saddle = boxM(.46, .12, .5, '#8a3a2a', 0, 1.6, -.02); g.add(saddle);
    g.userData.rig = 'mount'; g.userData.parts = { legs, neck, head, tail, wings: [] };
    g.userData.height = 2.1; return g;
  }
  if (key === 'lobo') {
    const g = makeWolf('#6e7c95', 1.45);
    const saddle = boxM(.5, .13, .55, '#4a3a5a', 0, 1.35, 0); g.add(saddle);
    g.userData.rig = 'mount'; return g;
  }
  const g = makeDragon('#9fe8ff', 1.3);
  const saddle = boxM(.55, .14, .6, '#4a3a5a', 0, 1.85, 0); g.add(saddle);
  g.userData.rig = 'mount'; return g;
}

// ---------- ANIMAÇÃO ----------
function animateModel(m, t, speed = 0, attack = 0, extra = {}) {
  const p = m.userData.parts; if (!p) return;
  const rig = m.userData.rig;
  const walk = clamp(speed / 6, 0, 1.4);
  const ph = m.userData.phase || 0;
  if (rig === 'humanoid') {
    const s = Math.sin(t * (6 + walk * 5) + ph);
    const c = Math.cos(t * (6 + walk * 5) + ph);
    if (p.lLeg) p.lLeg.rotation.x = s * .62 * walk;
    if (p.rLeg) p.rLeg.rotation.x = -s * .62 * walk;
    if (p.lArm) { p.lArm.rotation.x = -s * .5 * walk; p.lArm.rotation.z = -.08; }
    if (p.rArm) {
      p.rArm.rotation.x = s * .5 * walk;
      p.rArm.rotation.z = .08;
      if (attack > 0) {
        const a = attack;
        p.rArm.rotation.x = lerp(-2.35, .85, a * a);
        p.rArm.rotation.z = lerp(.5, -.15, a);
        if (p.torso) p.torso.rotation.y = lerp(.35, -.5, a);
      } else if (p.torso) p.torso.rotation.y *= .9;
    }
    if (p.torso) p.torso.position.y = 1.16 + Math.abs(s) * .035 * walk + Math.sin(t * 1.8 + ph) * .008;
    if (p.head) p.head.rotation.y = Math.sin(t * .7 + ph) * .06;
    if (extra.cast) { if (p.lArm) p.lArm.rotation.x = -1.4; if (p.rArm) p.rArm.rotation.x = -1.5; }
    if (extra.sit) { p.lLeg.rotation.x = -1.2; p.rLeg.rotation.x = -1.2; }
  } else if (rig === 'slime') {
    const b = Math.abs(Math.sin(t * 3 + ph));
    p.body.scale.set(1 + b * .08, .85 - b * .12, 1 + b * .08);
    p.body.position.y = .6 + b * .12;
    if (p.core) p.core.position.y = .58 + b * .12;
  } else if (rig === 'wolf') {
    const s = Math.sin(t * (5 + walk * 6) + ph);
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .6 * Math.max(.25, walk);
    if (p.tail) p.tail.rotation.y = Math.sin(t * 4 + ph) * .45;
    if (p.head) p.head.rotation.x = Math.sin(t * 1.2 + ph) * .05 + (attack > 0 ? .35 : 0);
    if (p.body) p.body.position.y = 1.02 + Math.abs(s) * .03 * walk;
  } else if (rig === 'spider') {
    for (let i = 0; i < p.legs.length; i++) {
      const s = Math.sin(t * 8 + i * 1.7 + ph);
      p.legs[i].rotation.z = s * .18;
      p.legs[i].rotation.x = Math.cos(t * 8 + i * 1.7) * .16;
    }
    if (p.body) p.body.position.y = .75 + Math.sin(t * 4 + ph) * .04;
    if (p.head) p.head.position.y = .72 + Math.sin(t * 4 + ph) * .04;
  } else if (rig === 'golem') {
    const s = Math.sin(t * 2 + ph);
    p.arms[0].rotation.x = s * .25; p.arms[1].rotation.x = -s * .25;
    p.legs[0].rotation.x = -s * .3; p.legs[1].rotation.x = s * .3;
    if (p.core) p.core.scale.setScalar(1 + Math.sin(t * 4) * .12);
    if (attack > 0) { p.arms[0].rotation.x = -1.8; p.arms[1].rotation.x = -1.8; }
  } else if (rig === 'wisp') {
    if (p.orb) p.orb.position.y = 1.2 + Math.sin(t * 2 + ph) * .16;
    for (let i = 0; i < p.rings.length; i++) {
      p.rings[i].rotation.z += .02;
      p.rings[i].rotation.y += .015;
      p.rings[i].position.y = 1.2 + Math.sin(t * 2 + ph) * .16;
    }
  } else if (rig === 'scorpion') {
    const s = Math.sin(t * 6 + ph);
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .25;
    if (p.tail) p.tail.rotation.x = Math.sin(t * 1.8 + ph) * .12;
    p.claws[0].rotation.z = Math.sin(t * 2 + ph) * .15;
    p.claws[1].rotation.z = -Math.sin(t * 2 + ph) * .15;
  } else if (rig === 'dragon') {
    const s = Math.sin(t * 3.2 + ph);
    if (p.wings) { p.wings[0].rotation.z = .25 + s * .35; p.wings[1].rotation.z = -.25 - s * .35; }
    if (p.tail) p.tail.rotation.y = Math.sin(t * 2 + ph) * .3;
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .2;
    if (p.neck) p.neck.rotation.x = -.35 + Math.sin(t * 1.4 + ph) * .08;
    if (attack > 0) { p.neck.rotation.x = .35; p.head.rotation.x = .3; }
  } else if (rig === 'mount') {
    const s = Math.sin(t * (5 + walk * 7) + ph);
    for (let i = 0; i < p.legs.length; i++) p.legs[i].rotation.x = (i % 2 ? -1 : 1) * s * .7 * Math.max(.2, walk);
    if (p.tail) p.tail.rotation.y = Math.sin(t * 3) * .3;
    if (p.wings && p.wings.length) { p.wings[0].rotation.z = .2 + Math.sin(t * 3) * .3; p.wings[1].rotation.z = -.2 - Math.sin(t * 3) * .3; }
  }
}

function disposeModel(m) {
  if (!m) return;
  ENGINE.scene.remove(m);
  m.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material && o.material.map && !GLOW_CACHE.has(o.material.color?.getHexString?.())) { }
  });
}
