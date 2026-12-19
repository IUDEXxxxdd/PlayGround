// Núcleos de vida deixados por inimigos: flutuam, são atraídos e curam o jogador.
import * as THREE from '../../vendor/three.module.min.js';
import { terrainHeight } from '../world/terrain.js';
import { emit } from '../utils.js';

let coreGeo = null;
let ringGeo = null;
const coreMat = new THREE.MeshBasicMaterial({ color: 0x8ef7cf, toneMapped: false, transparent: true, opacity: 0.95, fog: false });
const ringMat = new THREE.MeshBasicMaterial({ color: 0x4be3b0, toneMapped: false, transparent: true, opacity: 0.7, wireframe: true, fog: false });

export class PickupSystem {
  constructor(game) {
    this.game = game;
    this.items = [];
    this.time = 0;
    if (!coreGeo) {
      coreGeo = new THREE.OctahedronGeometry(0.2, 0);
      ringGeo = new THREE.TorusGeometry(0.32, 0.028, 5, 18);
    }
  }

  reset() {
    for (const it of this.items) this.game.engine.scene.remove(it.group);
    this.items = [];
  }

  /** Solta um núcleo de vida. */
  drop(x, y, z, type = 'health', amount = 22) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.scale.set(0.85, 1.3, 0.85);
    group.add(core);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const gy = terrainHeight(x, z);
    group.position.set(x, Math.max(y, gy) + 0.7, z);
    this.game.engine.scene.add(group);
    this.items.push({
      group,
      core,
      ring,
      type,
      amount,
      x,
      z,
      baseY: gy + 0.75,
      vy: 2.6,
      vx: (Math.random() - 0.5) * 1.6,
      vz: (Math.random() - 0.5) * 1.6,
      age: 0,
      life: 30,
      seed: Math.random() * 10,
      collected: false,
    });
  }

  update(dt) {
    this.time += dt;
    const game = this.game;
    const player = game.player;
    if (!player) return;
    const magnetR = 4.6;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      it.life -= dt;
      if (it.life <= 0) {
        game.engine.scene.remove(it.group);
        this.items.splice(i, 1);
        continue;
      }
      const gp = it.group.position;
      // Física inicial do lançamento
      if (it.age < 0.55) {
        it.vy -= 9 * dt;
        it.x += it.vx * dt;
        it.z += it.vz * dt;
        it.baseY = terrainHeight(it.x, it.z) + 0.78;
        gp.y = Math.max(it.baseY, gp.y + it.vy * dt);
        gp.x = it.x;
        gp.z = it.z;
      } else {
        it.baseY = terrainHeight(it.x, it.z) + 0.78;
        gp.x = it.x;
        gp.z = it.z;
      }

      const dx = player.position.x - gp.x;
      const dz = player.position.z - gp.z;
      const dy = player.position.y + 1.0 - gp.y;
      const dist = Math.hypot(dx, dz);
      const canCollect = player.alive && player.hp < player.maxHp - 0.5;

      if (canCollect && dist < magnetR && it.age > 0.35) {
        const pull = (1 - dist / magnetR) * 15 + 5;
        gp.x += (dx / Math.max(0.01, dist)) * pull * dt;
        gp.z += (dz / Math.max(0.01, dist)) * pull * dt;
        gp.y += dy * Math.min(1, dt * 7);
        it.x = gp.x;
        it.z = gp.z;
      } else {
        gp.y = it.baseY + Math.sin(this.time * 2.6 + it.seed) * 0.16;
      }
      it.core.rotation.y += dt * 2.6;
      it.ring.rotation.z += dt * 1.8;

      if (canCollect && Math.hypot(dx, dz) < 1.15 && Math.abs(dy) < 1.8) {
        const healed = player.heal(it.amount);
        if (healed > 0.5) {
          game.audio?.play('pickup');
          game.effects.pickupBurst(gp, 0x8ef7cf);
          emit('pickup', { type: it.type, value: Math.round(healed) });
          game.engine.scene.remove(it.group);
          this.items.splice(i, 1);
        }
      }
    }
  }
}
