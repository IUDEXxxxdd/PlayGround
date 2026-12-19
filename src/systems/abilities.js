// Habilidades elementais: Muralha Glacial (barreira com cargas) e Nova Criogênica (onda de choque).
import * as THREE from '../../vendor/three.module.min.js';
import { ABILITIES, ARENA_RADIUS } from '../config.js';
import { clamp, rand, smoothstep, seededRandom, TAU } from '../utils.js';
import { terrainHeight } from '../world/terrain.js';

let crystalGeo = null;
function getCrystalGeo() {
  if (crystalGeo) return crystalGeo;
  const geo = new THREE.ConeGeometry(0.5, 1, 5, 2);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const wobble = 1 + Math.sin(i * 5.3 + y * 4.1) * 0.16 * (1 - y);
    pos.setX(i, pos.getX(i) * wobble);
    pos.setZ(i, pos.getZ(i) * wobble * 0.86);
  }
  geo.computeVertexNormals();
  crystalGeo = geo;
  return geo;
}

class IceWall {
  constructor(game, x, z, rot, baseY, hp, duration) {
    this.game = game;
    this.x = x;
    this.z = z;
    this.rot = rot;
    this.baseY = baseY;
    this.width = ABILITIES.wall.width;
    this.height = ABILITIES.wall.height;
    this.maxHp = hp;
    this.hp = hp;
    this.duration = duration;
    this.life = duration;
    this.age = 0;
    this.alive = true;
    this.flash = 0;
    this.center = new THREE.Vector3(x, baseY + this.height * 0.5, z);

    const rng = seededRandom(Math.floor(x * 131 + z * 977 + Date.now() % 100000));
    const group = new THREE.Group();
    group.name = 'muralha-glacial';
    group.position.set(x, baseY, z);
    group.rotation.y = rot;
    this.group = group;

    this.material = new THREE.MeshPhysicalMaterial({
      color: 0x86e3ff,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
      emissive: 0x1d8fc0,
      emissiveIntensity: 0.72,
      flatShading: true,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      depthWrite: false,
    });
    this.materialLight = this.material.clone();
    this.materialLight.color.set(0xc4f3ff);
    this.materialLight.opacity = 0.8;
    this.glowMat = new THREE.MeshBasicMaterial({ color: 0xbdf6ff, toneMapped: false, transparent: true, opacity: 0.85, fog: false });

    const geo = getCrystalGeo();
    const halfW = this.width / 2;

    // Base de gelo
    const base = new THREE.Mesh(new THREE.BoxGeometry(this.width * 0.98, 0.34, 1.0), this.material);
    base.position.set(0, 0.16, 0);
    base.scale.y = 1;
    base.renderOrder = 3;
    group.add(base);

    // Pilares principais
    const pillars = 10;
    for (let i = 0; i < pillars; i++) {
      const t = i / (pillars - 1);
      const px = -halfW + 0.28 + t * (this.width - 0.56) + rand(-0.08, 0.08);
      const centerK = 1 - Math.abs(t - 0.5) * 1.15;
      const h = this.height * (0.62 + centerK * 0.34 + rng() * 0.16);
      const r = 0.4 + centerK * 0.26 + rng() * 0.12;
      const m = new THREE.Mesh(geo, i % 2 === 0 ? this.material : this.materialLight);
      m.position.set(px, 0.1, (rng() - 0.5) * 0.34);
      m.scale.set(r, h, r * (0.85 + rng() * 0.2));
      m.rotation.set((rng() - 0.5) * 0.22, rng() * TAU, (rng() - 0.5) * 0.22);
      m.renderOrder = 3;
      m.castShadow = true;
      group.add(m);
    }
    // Pilares traseiros menores (espessura)
    for (let i = 0; i < 6; i++) {
      const px = -halfW + 0.4 + (i / 5) * (this.width - 0.8) + rand(-0.1, 0.1);
      const h = this.height * (0.34 + rng() * 0.28);
      const m = new THREE.Mesh(geo, this.material);
      m.position.set(px, 0.05, (rng() > 0.5 ? 1 : -1) * (0.32 + rng() * 0.12));
      m.scale.set(0.42 + rng() * 0.14, h, 0.42 + rng() * 0.14);
      m.rotation.set((rng() - 0.5) * 0.4, rng() * TAU, (rng() - 0.5) * 0.4);
      m.renderOrder = 3;
      group.add(m);
    }
    // Filetes luminosos
    for (let i = 0; i < 4; i++) {
      const px = -halfW + 0.7 + (i / 3) * (this.width - 1.4);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, this.height * (0.45 + rng() * 0.2), 0.04), this.glowMat);
      strip.position.set(px, this.height * 0.4, 0.34 + (i % 2) * 0.06);
      group.add(strip);
    }

    game.engine.scene.add(group);

    // Colisor: bloqueia inimigos, jogador e projéteis inimigos; tiros do jogador ignoram tag 'wall'.
    this.collider = game.colliders.addBox({
      x,
      z,
      hx: this.width / 2,
      hz: 0.55,
      rot,
      baseY: baseY - 0.6,
      top: baseY + this.height + 0.15,
      tag: 'wall',
      ref: this,
      blocksShots: true,
      blocksPlayer: true,
      blocksEnemies: true,
    });
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.hp -= amount;
    this.flash = 1;
    this.game.effects.impactSparks({ x: this.x, y: this.baseY + this.height * 0.55, z: this.z }, { x: 0, y: 0.5, z: 0.4 }, false, 0x9ff3ff, 3);
    if (this.hp <= 0) this.break(true);
  }

  break(withSound = true) {
    if (!this.alive) return;
    this.alive = false;
    this.game.colliders.remove(this.collider);
    this.game.engine.scene.remove(this.group);
    this.game.effects.iceWallBurst(new THREE.Vector3(this.x, this.baseY + 0.4, this.z));
    if (withSound) this.game.audio?.play('wallBreak');
    this.material.dispose();
    this.materialLight.dispose();
    this.glowMat.dispose();
    this.group.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry !== crystalGeo) o.geometry.dispose();
    });
  }

  update(dt) {
    if (!this.alive) return;
    this.age += dt;
    this.life -= dt;
    this.flash = Math.max(0, this.flash - dt * 4.5);

    // Brota do chão
    const emerge = smoothstep(0, 0.24, this.age);
    this.group.scale.set(1, 0.25 + 0.75 * emerge, 1);

    // Desaparece gradualmente nos últimos 1,4 s
    const fade = this.life < 1.4 ? clamp(this.life / 1.4, 0, 1) : 1;
    const pulse = 0.86 + Math.sin(this.age * 3.2) * 0.05 + this.flash * 0.12;
    this.material.opacity = clamp(pulse * (0.45 + 0.4 * fade), 0, 0.96);
    this.materialLight.opacity = clamp((pulse + 0.04) * (0.45 + 0.4 * fade), 0, 0.96);
    this.material.emissiveIntensity = 0.6 + this.flash * 1.8 + Math.sin(this.age * 5.1) * 0.12;
    this.materialLight.emissiveIntensity = 0.8 + this.flash * 1.8;

    if (this.life <= 0) this.break(false);
  }
}

export class AbilitiesSystem {
  constructor(game) {
    this.game = game;
    this.walls = [];
    this.wallCharges = 2;
    this.wallRecharge = 0;
    this.novaTimer = 0;
    this.loadout = null;
    this.time = 0;
  }

  reset() {
    for (const wall of this.walls) if (wall.alive) wall.break(false);
    this.walls = [];
    this.loadout = this.game.loadout;
    const wall = this.loadout.wall;
    const nova = this.loadout.nova;
    this.wallCharges = wall.charges;
    this.wallRecharge = 0;
    this.novaTimer = 0;
    this.wallCooldown = wall.cooldown;
    this.novaCooldown = nova.cooldown;
  }

  update(dt, allowInput = true) {
    this.time += dt;
    const game = this.game;
    if (!this.loadout) this.loadout = game.loadout;

    // Muralhas ativas
    for (let i = this.walls.length - 1; i >= 0; i--) {
      const wall = this.walls[i];
      wall.update(dt);
      if (!wall.alive) this.walls.splice(i, 1);
    }

    // Recarga de cargas da muralha
    const wallCfg = this.loadout.wall;
    if (this.wallCharges < wallCfg.charges) {
      this.wallRecharge += dt;
      if (this.wallRecharge >= wallCfg.cooldown) {
        this.wallRecharge -= wallCfg.cooldown;
        this.wallCharges = Math.min(wallCfg.charges, this.wallCharges + 1);
        if (this.wallCharges >= wallCfg.charges) this.wallRecharge = 0;
      }
    } else {
      this.wallRecharge = 0;
    }

    // Recarga da Nova
    if (this.novaTimer > 0) this.novaTimer = Math.max(0, this.novaTimer - dt);

    if (!allowInput) return;
    const input = game.input;
    if (input.wasPressed('KeyE')) this.tryCast('wall');
    if (input.wasPressed('KeyQ')) this.tryCast('nova');
  }

  tryCast(id) {
    const game = this.game;
    const cfg = ABILITIES[id];
    if (!game.save.isAbilityUnlocked(id)) {
      game.audio?.play('denied');
      game.notify?.(cfg.name, `Desbloqueia no nível ${cfg.unlockLevel}`, 'warn');
      return false;
    }
    if (id === 'wall') return this.castWall();
    return this.castNova();
  }

  castWall() {
    const game = this.game;
    const player = game.player;
    const input = game.input;
    void input;
    if (this.wallCharges <= 0) {
      game.audio?.play('denied');
      this.wallDeniedAt = this.time;
      return false;
    }
    const fwd = player.getHorizontalForward();
    const dist = ABILITIES.wall.distance;
    let x = player.position.x + fwd.x * dist;
    let z = player.position.z + fwd.z * dist;
    const r = Math.hypot(x, z);
    const maxR = ARENA_RADIUS - 3;
    if (r > maxR) {
      x *= maxR / r;
      z *= maxR / r;
    }
    // Evita desperdiçar carga sobre uma muralha já existente
    for (const w of this.walls) {
      if (w.alive && Math.hypot(w.x - x, w.z - z) < 1.6) {
        game.audio?.play('denied');
        return false;
      }
    }
    const baseY = terrainHeight(x, z) - 0.08;
    const wall = new IceWall(game, x, z, player.yaw, baseY, this.loadout.wall.hp, this.loadout.wall.duration);
    this.walls.push(wall);
    while (this.walls.length > 4) {
      const old = this.walls.shift();
      if (old.alive) old.break(true);
    }

    if (this.wallCharges === this.loadout.wall.charges) this.wallRecharge = 0;
    this.wallCharges -= 1;
    game.audio?.play('wall');
    game.effects.iceWallBurst(new THREE.Vector3(x, baseY + 0.2, z));
    game.effects.ring(new THREE.Vector3(x, baseY, z), { startRadius: 0.4, endRadius: 3.6, color: 0x8ff1ff, life: 0.45, opacity: 0.8 });
    player.addShake(0.12);
    return true;
  }

  castNova() {
    const game = this.game;
    const player = game.player;
    if (this.novaTimer > 0) {
      game.audio?.play('denied');
      return false;
    }
    const cfg = this.loadout.nova;
    this.novaTimer = cfg.cooldown;
    const px = player.position.x;
    const py = player.position.y;
    const pz = player.position.z;
    const radius = cfg.radius;

    // Onda de choque
    game.effects.nova(new THREE.Vector3(px, py + 0.1, pz), radius);
    game.audio?.play('nova');
    player.addShake(0.32);
    game.enemies.clearProjectilesNear(px, pz, radius + 1.5);

    const list = game.enemies.list;
    let hitCount = 0;
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (!e.alive || !e.targetable) continue;
      const dx = e.position.x - px;
      const dz = e.position.z - pz;
      const d = Math.hypot(dx, dz) - e.radius * 0.4;
      if (d > radius) continue;
      if (Math.abs(e.position.y - py) > 5.5 + e.height) continue;
      hitCount++;
      const wasFrozen = e.frozen > 0;
      const dmg = cfg.damage * (wasFrozen ? 1.7 : 1.0);
      e.takeDamage(dmg, {
        element: 'ice',
        source: 'nova',
        dir: { x: dx / (Math.hypot(dx, dz) || 1), y: 0, z: dz / (Math.hypot(dx, dz) || 1) },
        knockback: 2.4,
      });
      if (e.alive) e.applyFreeze(cfg.freeze);
    }
    if (hitCount > 0) {
      game.effects.flashLight(new THREE.Vector3(px, py + 2, pz), 0x9ff3ff, 220, 30, 0.4);
    }
    return true;
  }

  getState() {
    const wallCfg = this.loadout?.wall || { charges: 2, cooldown: ABILITIES.wall.cooldown };
    const novaCfg = this.loadout?.nova || { cooldown: ABILITIES.nova.cooldown };
    return {
      wall: {
        unlocked: this.game.save.isAbilityUnlocked('wall'),
        charges: this.wallCharges,
        maxCharges: wallCfg.charges,
        cooldown: wallCfg.cooldown,
        recharge: this.wallRecharge,
        cooldownFrac: this.wallCharges < wallCfg.charges ? clamp(this.wallRecharge / wallCfg.cooldown, 0, 1) : 1,
        remaining: this.wallCharges < wallCfg.charges ? Math.max(0, wallCfg.cooldown - this.wallRecharge) : 0,
      },
      nova: {
        unlocked: this.game.save.isAbilityUnlocked('nova'),
        ready: this.novaTimer <= 0.001,
        cooldown: novaCfg.cooldown,
        remaining: this.novaTimer,
        cooldownFrac: 1 - clamp(this.novaTimer / novaCfg.cooldown, 0, 1),
      },
    };
  }
}
