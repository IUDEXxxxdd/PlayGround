import * as THREE from 'three';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function seeded(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function makeGradient(){const data=new Uint8Array([28,39,36,255,86,103,84,255,170,174,135,255,242,224,175,255]);const tex=new THREE.DataTexture(data,1,4,THREE.RGBAFormat);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;return tex}
function noiseTexture(base,spots,size=256){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,size,size);const r=seeded(9128);for(let i=0;i<1800;i++){const radius=1+r()*10;x.globalAlpha=.025+r()*.08;x.fillStyle=spots[Math.floor(r()*spots.length)];x.beginPath();x.arc(r()*size,r()*size,radius,0,Math.PI*2);x.fill()}x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,7);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function mat(color,roughness=.88,metalness=0,gradient){return new THREE.MeshToonMaterial({color,gradientMap:gradient,roughness,metalness})}

export function createWorld(scene){
  const gradient=makeGradient();
  const groundTex=noiseTexture('#58634a',['#8a8760','#373f35','#c2ad79','#647351']);
  const barkTex=noiseTexture('#54473b',['#302e27','#817154','#a2875b','#3a362d']);
  const groundMat=new THREE.MeshStandardMaterial({map:groundTex,color:'#a2a27e',roughness:.96,metalness:0});
  const barkMat=new THREE.MeshToonMaterial({map:barkTex,color:'#a28d67',gradientMap:gradient});
  const leafMats=['#536d53','#728058','#8b8b5a','#435f4e','#9b9662'].map(c=>mat(c,.9,0,gradient));
  const stoneMat=mat('#a99d78',.9,.02,gradient), darkStone=mat('#555b4b',.92,0,gradient), amberMat=new THREE.MeshStandardMaterial({color:'#e4b85e',emissive:'#ba762b',emissiveIntensity:1.6,roughness:.3,metalness:.28});
  const floorGeo=new THREE.PlaneGeometry(150,150,96,96);floorGeo.rotateX(-Math.PI/2);const pos=floorGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);let h=Math.sin(x*.15+Math.cos(z*.13))*0.48+Math.cos(z*.21+x*.06)*.35+Math.sin((x+z)*.34)*.12;const center=Math.exp(-(x*x+z*z)/75);h=h*(1-center)+center*(-.1);pos.setY(i,h)}floorGeo.computeVertexNormals();const floor=new THREE.Mesh(floorGeo,groundMat);floor.receiveShadow=true;scene.add(floor);
  const details=new THREE.Group();scene.add(details);
  const r=seeded(87134);const trunks=[];
  // Layered forest edge; clear center creates a readable combat arena.
  for(let i=0;i<145;i++){
    const angle=r()*Math.PI*2,dist=13+r()*48;let x=Math.cos(angle)*dist,z=Math.sin(angle)*dist;
    if(Math.abs(x)<8&&z>-24&&z<8){x+=Math.sign(x||1)*(8+r()*4)}
    const height=5.5+r()*5.5,rad=.32+r()*.55,baseY=Math.sin(x*.15+Math.cos(z*.13))*.3;
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(rad*.53,rad,height,7,3),barkMat);trunk.position.set(x,baseY+height/2,z);trunk.rotation.z=(r()-.5)*.11;trunk.castShadow=true;trunk.receiveShadow=true;details.add(trunk);trunks.push(trunk);
    // Tapered, faceted crowns assembled from overlapping sculptural leaf masses.
    const crownY=baseY+height*.7;
    for(let j=0;j<3;j++){const size=1.6+r()*1.8;const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(size,1),leafMats[Math.floor(r()*leafMats.length)]);crown.position.set(x+(r()-.5)*1.3,crownY+j*.8,z+(r()-.5)*1.2);crown.scale.set(1.05,.82,1);crown.rotation.set(r(),r()*Math.PI,r());crown.castShadow=true;details.add(crown)}
    if(i%3===0){const branch=new THREE.Mesh(new THREE.CylinderGeometry(.08,.2,2.1,5),barkMat);branch.position.set(x+rad*.7,crownY-.7,z);branch.rotation.z=-.85;branch.rotation.x=.25;branch.castShadow=true;details.add(branch)}
  }
  // Fern-like ground clusters around the tree line.
  const fernMat=mat('#728254',.95,0,gradient);for(let i=0;i<100;i++){const a=r()*Math.PI*2,d=8+r()*41,x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.abs(x)<8&&z>-22&&z<8)continue;const g=new THREE.Group();g.position.set(x,Math.sin(x*.15+Math.cos(z*.13))*.32,z);for(let j=0;j<5;j++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.15,.95,4),fernMat);leaf.position.set((r()-.5)*.55,.28,(r()-.5)*.55);leaf.rotation.z=(r()-.5)*1.5;leaf.rotation.x=(r()-.5)*.7;leaf.castShadow=true;g.add(leaf)}details.add(g)}
  // Old stone path fragments lead toward the ancient threshold.
  for(let i=0;i<24;i++){const z=-3-i*1.35,x=Math.sin(i*1.7)*1.5;const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.55+r()*.45,0),i%4?stoneMat:darkStone);stone.position.set(x,.05,z);stone.scale.y=.25;stone.rotation.y=r()*3;stone.receiveShadow=true;stone.castShadow=true;details.add(stone)}
  // The Veil Shrine: a broken monolith with floating amber shard.
  const shrine=new THREE.Group();shrine.position.set(0,0,-24);scene.add(shrine);
  const plinth=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.8,.65,9),darkStone);plinth.position.y=.2;plinth.castShadow=true;plinth.receiveShadow=true;shrine.add(plinth);
  for(let i=0;i<5;i++){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.52,3.8+(i%2)*.6,.65),stoneMat);pillar.position.set((i-2)*.88,2.2,-.18*(i%2));pillar.rotation.z=(i%2?-.08:.06);pillar.castShadow=true;pillar.receiveShadow=true;shrine.add(pillar);const cap=new THREE.Mesh(new THREE.BoxGeometry(.72,.22,.85),darkStone);cap.position.set((i-2)*.88,4.14+(i%2)*.6,-.18*(i%2));cap.rotation.z=pillar.rotation.z;shrine.add(cap)}
  const halo=new THREE.Mesh(new THREE.TorusGeometry(2.55,.065,8,64),amberMat);halo.position.y=3.1;halo.rotation.x=Math.PI/2;shrine.add(halo);
  const shard=new THREE.Mesh(new THREE.OctahedronGeometry(.72,1),amberMat);shard.position.set(0,3,-.05);shard.rotation.z=.25;shard.castShadow=true;shrine.add(shard);
  const aura=new THREE.PointLight('#f0b755',10,13,2);aura.position.set(0,3,0);shrine.add(aura);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(1.6,16,12),new THREE.MeshBasicMaterial({color:'#d9913f',transparent:true,opacity:.08,depthWrite:false,blending:THREE.AdditiveBlending}));glow.position.copy(shard.position);shrine.add(glow);
  const ruins=[];for(let i=0;i<8;i++){const a=i*Math.PI/4;const p=new THREE.Mesh(new THREE.BoxGeometry(.75,1.3,.7),darkStone);p.position.set(Math.cos(a)*3.3,.55,Math.sin(a)*3.3);p.rotation.y=a;p.castShadow=true;p.receiveShadow=true;shrine.add(p);ruins.push(p)}
  // Small mushrooms, flowers and fallen logs create texture at human scale.
  const fungi=mat('#b68465',.8,.02,gradient), stem=mat('#d7c291',.9,0,gradient), flowers=mat('#dfc177',.65,0,gradient);
  for(let i=0;i<65;i++){const a=r()*Math.PI*2,d=5+r()*38,x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.abs(x)<7&&z>-25&&z<5)continue;const g=new THREE.Group();g.position.set(x,Math.sin(x*.15+Math.cos(z*.13))*.3,z);const s=.16+r()*.25;const st=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,s,5),stem);st.position.y=s/2;const top=new THREE.Mesh(new THREE.SphereGeometry(s*.5,7,5),i%4?fungi:flowers);top.position.y=s;g.add(st,top);details.add(g)}
  // Firefly/dust motes, animated in the frame loop.
  const moteGeo=new THREE.BufferGeometry(),moteCount=180,motePositions=new Float32Array(moteCount*3),motePhases=new Float32Array(moteCount);for(let i=0;i<moteCount;i++){motePositions[i*3]=(r()-.5)*75;motePositions[i*3+1]=.5+r()*9;motePositions[i*3+2]=(r()-.5)*75;motePhases[i]=r()*Math.PI*2}moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({color:'#e8d294',size:.075,transparent:true,opacity:.68,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));scene.add(motes);
  // Moon haze in the canopy and distant silhouettes.
  const moon=new THREE.Mesh(new THREE.SphereGeometry(2.6,24,16),new THREE.MeshBasicMaterial({color:'#c1d1b3',transparent:true,opacity:.09,depthWrite:false}));moon.position.set(-19,18,-42);scene.add(moon);
  return {gradient,groundMat,leafMats,amberMat,shrine,shard,aura,glow,motes,motePositions,motePhases,trunks,details,ruins,clock:0};
}

export function createHero(THREE,gradient){
  const root=new THREE.Group();root.name='Wanderer';const body=new THREE.Group();root.add(body);root.userData.body=body;
  const cloth=new THREE.MeshToonMaterial({color:'#314a43',gradientMap:gradient}),coat=new THREE.MeshToonMaterial({color:'#b98956',gradientMap:gradient}),skin=new THREE.MeshToonMaterial({color:'#e1bc93',gradientMap:gradient}),hair=new THREE.MeshToonMaterial({color:'#292e2b',gradientMap:gradient}),leather=new THREE.MeshToonMaterial({color:'#5a4739',gradientMap:gradient}),gold=new THREE.MeshStandardMaterial({color:'#c99d58',metalness:.66,roughness:.35,emissive:'#553d1a',emissiveIntensity:.3});
  const shadowMat=new THREE.MeshBasicMaterial({color:'#101914',transparent:true,opacity:.24,depthWrite:false});const shadow=new THREE.Mesh(new THREE.CircleGeometry(.7,24),shadowMat);shadow.rotation.x=-Math.PI/2;shadow.position.y=.025;root.add(shadow);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.39,.72,5,8),cloth);torso.position.y=1.35;torso.castShadow=true;body.add(torso);
  const tunic=new THREE.Mesh(new THREE.ConeGeometry(.57,.85,7),coat);tunic.position.set(0,1.07,0);tunic.rotation.x=Math.PI;tunic.castShadow=true;body.add(tunic);
  const belt=new THREE.Mesh(new THREE.TorusGeometry(.35,.07,6,12),leather);belt.position.y=1.15;belt.castShadow=true;body.add(belt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.29,12,10),skin);head.position.y=2.05;head.scale.set(.86,1.06,.9);head.castShadow=true;body.add(head);
  const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.31,10,7,0,Math.PI*2,0,Math.PI*.62),hair);hairCap.position.set(0,2.13,-.025);hairCap.scale.set(1.05,.98,1.06);hairCap.castShadow=true;body.add(hairCap);
  for(let i=0;i<3;i++){const lock=new THREE.Mesh(new THREE.ConeGeometry(.1,.45,5),hair);lock.position.set((i-1)*.17,1.95,.19);lock.rotation.x=-.25;lock.rotation.z=(i-1)*.36;body.add(lock)}
  const eyes=new THREE.MeshBasicMaterial({color:'#d8bd76'});for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.035,6,5),eyes);e.position.set(s*.115,2.07,.247);body.add(e)}
  const limbs=[];for(const s of [-1,1]){const armPivot=new THREE.Group();armPivot.position.set(s*.48,1.65,0);body.add(armPivot);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.5,4,6),coat);arm.position.set(s*.05,-.27,0);arm.rotation.z=s*.12;arm.castShadow=true;armPivot.add(arm);const glove=new THREE.Mesh(new THREE.SphereGeometry(.14,7,6),leather);glove.position.set(s*.06,-.57,.04);armPivot.add(glove);const legPivot=new THREE.Group();legPivot.position.set(s*.2,.75,0);body.add(legPivot);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.5,4,6),leather);leg.position.y=-.3;leg.castShadow=true;legPivot.add(leg);const boot=new THREE.Mesh(new THREE.BoxGeometry(.25,.16,.37),coat);boot.position.set(0,-.55,.08);boot.castShadow=true;legPivot.add(boot);limbs.push({arm:armPivot,leg:legPivot,side:s})}
  const cape=new THREE.Mesh(new THREE.ConeGeometry(.39,.95,6),cloth);cape.position.set(0,1.28,-.35);cape.rotation.x=-.12;cape.castShadow=true;body.add(cape);
  // A faint spirit-ring beneath the wanderer grounds the toon silhouette.
  root.userData.limbs=limbs;root.userData.materials={cloth,coat,gold};root.userData.shadow=shadow;return root;
}

export function createEnemyVisual(THREE,kind,gradient){
  const group=new THREE.Group();group.name=kind;const mat=(color)=>new THREE.MeshToonMaterial({color,gradientMap:gradient});let core,accent;
  if(kind==='mossling'){core=mat('#617454');accent=mat('#bd9560')}else if(kind==='wisp'){core=mat('#637d7d');accent=new THREE.MeshBasicMaterial({color:'#b4dfcf'})}else{core=mat('#72604e');accent=mat('#d4955d')}
  const body=new THREE.Mesh(new THREE.SphereGeometry(kind==='mossling'?.73:kind==='wisp'?.55:.95,12,9),core);body.position.y=kind==='mossling'?.77:kind==='wisp'?1.1:1;body.scale.set(kind==='mossling'?1:.86,kind==='mossling'?.85:1,kind==='boss'?1.05:.78);body.castShadow=true;group.add(body);group.userData.body=body;
  if(kind==='mossling'){
    const cap=new THREE.Mesh(new THREE.ConeGeometry(.83,.58,8),accent);cap.position.y=1.25;cap.rotation.y=.3;cap.castShadow=true;group.add(cap);
    for(let i=-1;i<=1;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.14,.66,5),mat(i===0?'#88935e':'#586c51'));leaf.position.set(i*.44,1.61,-.02);leaf.rotation.z=i*.48;leaf.castShadow=true;group.add(leaf)}
  }else if(kind==='wisp'){
    for(let i=0;i<3;i++){const orb=new THREE.Mesh(new THREE.SphereGeometry(.18-i*.025,8,6),accent);orb.position.set(Math.sin(i*2.1)*.55,1.3+Math.cos(i*2.1)*.48,0);group.add(orb)}
    const w=new THREE.PointLight('#9ae3d2',1.8,4);w.position.y=1.1;group.add(w);group.userData.light=w;
  }else{
    const hornMat=mat('#d0b77e');for(let s of [-1,1]){const horn=new THREE.Mesh(new THREE.ConeGeometry(.19,.62,5),hornMat);horn.position.set(s*.56,1.72,.05);horn.rotation.z=-s*.48;horn.castShadow=true;group.add(horn);const shoulder=new THREE.Mesh(new THREE.IcosahedronGeometry(.4,0),accent);shoulder.position.set(s*.72,1.08,-.08);shoulder.castShadow=true;group.add(shoulder)}
  }
  const eyeMat=new THREE.MeshBasicMaterial({color:kind==='wisp'?'#d8fff2':'#f1cb77'});for(const s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(kind==='boss'?.075:.055,7,5),eyeMat);eye.position.set(s*.24,body.position.y+.08,.62*(kind==='boss'?1:0.78));group.add(eye)}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(kind==='boss'?1.25:.72,.035,6,24),new THREE.MeshBasicMaterial({color:kind==='wisp'?'#a6dbce':'#cfac68',transparent:true,opacity:.42}));ring.rotation.x=Math.PI/2;ring.position.y=.05;group.add(ring);group.userData.ring=ring;
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(kind==='boss'?1.1:.7,18),new THREE.MeshBasicMaterial({color:'#111613',transparent:true,opacity:.3,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.025;group.add(shadow);
  return group;
}
