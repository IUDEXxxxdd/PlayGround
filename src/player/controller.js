// Controlador em primeira pessoa: corrida, agachar, pular, deslizar, colisão e câmera.
import * as THREE from '../../vendor/three.module.min.js';
import { terrainHeight } from '../world/terrain.js';
import { ARENA_RADIUS } from '../config.js';
import { clamp, damp, lerp, rand, angleDelta } from '../utils.js';

const GRAVITY = 25;
const WALK_SPEED = 5.6;
const SPRINT_SPEED = 8.8;
const CROUCH_SPEED = 2.9;
const JUMP_SPEED = 8.7;
const PLAYER_RADIUS = 0.42;
const STEP_UP = 0.56;
const EYE_STAND = 1.68;
const EYE_CROUCH = 1.08;
const EYE_SLIDE = 0.82;

export class PlayerController {
  constructor({ camera, engine, input, world, audio, settings, hooks = {} }) {
    this.camera = camera;
    this.engine = engine;
    this.input = input;
    this.world = world;
    this.audio = audio;
    this.settings = settings;
    this.hooks = hooks;
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3();
    this.spawn = new THREE.Vector3(0, 0, 18);
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.baseFov = settings.fov || 82;
    this.zoom = 1;
    this.ads = false;
    this.adsBlocked = false;

    this.grounded = true;
    this.crouching = false;
    this.sliding = false;
    this.sprinting = false;
    this.exhausted = false;
    this.slideTimer = 0;
    this.slideSpeed = 0;
    this.slideDir = new THREE.Vector3(0, 0, -1);
    this.slideCooldown = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.eyeHeight = EYE_STAND;
    this.crouchT = 0;
    this.stepSmooth = 0;
    this.landingDip = 0;
    this.bobPhase = 0;
    this.bobY = 0;
    this.bobX = 0;
    this.stepAccum = 0;
    this.recoilPitch = 0;
    this.lastRecoilTime = -10;
    this.shake = 0;
    this.shakeTime = 0;
    this.speed = 0;
    this.moveState = 'idle';
    this.time = 0;

    this.maxHp = 100;
    this.hp = 100;
    this.maxShield = 50;
    this.shield = 50;
    this.shieldDelay = 5.2;
    this.shieldRegen = 14;
    this.shieldTimer = 0;
    this.shieldWasEmpty = false;
    this.staminaMax = 100;
    this.stamina = 100;
    this.staminaRegenDelay = 0;
    this.alive = true;
    this.stats = null;
    this._tmpForward = new THREE.Vector3();
    this._tmpRight = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
  }

  setLoadout(stats) {
    this.stats = stats;
    this.maxHp = stats.hpMax;
    this.hp = stats.hpMax;
    this.maxShield = stats.shieldMax;
    this.shield = stats.shieldMax;
    this.shieldDelay = stats.shieldDelay;
    this.shieldRegen = stats.shieldRegen;
    this.staminaMax = stats.staminaMax;
    this.stamina = stats.staminaMax;
    this.shieldTimer = 0;
    this.shieldWasEmpty = false;
    this.staminaRegenDelay = 0;
    this.exhausted = false;
    this.alive = true;
  }

  setSettings(settings) {
    this.settings = settings;
    this.baseFov = settings.fov || 82;
  }

  reset(spawn) {
    if (spawn) this.spawn.copy(spawn);
    this.position.copy(this.spawn);
    this.position.y = terrainHeight(this.spawn.x, this.spawn.z);
    this.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = -0.02;
    this.roll = 0;
    this.grounded = true;
    this.crouching = false;
    this.sliding = false;
    this.sprinting = false;
    this.eyeHeight = EYE_STAND;
    this.crouchT = 0;
    this.stepSmooth = 0;
    this.landingDip = 0;
    this.bobPhase = 0;
    this.slideCooldown = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.recoilPitch = 0;
    this.shake = 0;
    this.stamina = this.staminaMax;
    this.hp = this.maxHp;
    this.shield = this.maxShield;
    this.shieldTimer = 0;
    this.alive = true;
    this.zoom = 1;
    this.ads = false;
    this.adsBlocked = false;
    this.time = 0;
  }

  getForward(target = new THREE.Vector3()) {
    const cp = Math.cos(this.pitch);
    return target.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
  }

  getEyePosition(target = new THREE.Vector3()) {
    return target.set(this.position.x, this.position.y + this.eyeHeight + this.stepSmooth + this.bobY - this.landingDip, this.position.z);
  }

  getHorizontalForward(target = new THREE.Vector3()) {
    return target.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  /** Esfera de colisão usada por projéteis e ataques inimigos. */
  getHitSphere() {
    const cy = this.sliding ? 0.62 : this.crouching ? 0.78 : 1.05;
    return { x: this.position.x, y: this.position.y + cy, z: this.position.z, r: 0.56 };
  }

  addShake(amount) {
    if (!this.settings.screenShake) return;
    this.shake = Math.min(1.1, this.shake + amount);
  }

  applyRecoil(pitchKick, yawKick = 0) {
    this.pitch = clamp(this.pitch + pitchKick, -1.45, 1.45);
    this.yaw += yawKick;
    this.recoilPitch += pitchKick * 0.62;
    this.lastRecoilTime = this.time;
  }

  /** Aplica dano (escudo primeiro). Retorna detalhes para feedback. */
  applyDamage(rawAmount) {
    if (!this.alive) return { dead: true, hpDamage: 0, shieldDamage: 0, shieldBroke: false };
    const amount = Math.max(0, rawAmount);
    let remaining = amount;
    let shieldDamage = 0;
    let hpDamage = 0;
    let shieldBroke = false;
    if (this.shield > 0) {
      shieldDamage = Math.min(this.shield, remaining);
      this.shield -= shieldDamage;
      remaining -= shieldDamage;
      if (this.shield <= 0.01) {
        this.shield = 0;
        shieldBroke = true;
      }
    }
    if (remaining > 0) {
      hpDamage = Math.min(this.hp, remaining);
      this.hp -= hpDamage;
      if (this.hp <= 0.01) {
        this.hp = 0;
        this.alive = false;
      }
    }
    this.shieldTimer = this.shieldDelay;
    this.shieldWasEmpty = this.shield <= 0;
    return { dead: !this.alive, hpDamage, shieldDamage, shieldBroke, amount };
  }

  heal(amount) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    return this.hp - before;
  }

  _startSlide(dirX, dirZ) {
    this.sliding = true;
    this.crouching = true;
    this.slideTimer = 0.88;
    const current = Math.hypot(this.velocity.x, this.velocity.z);
    this.slideSpeed = Math.max(current * 1.16, 10.8 * (this.stats?.slideMult || 1));
    if (dirX === 0 && dirZ === 0) {
      this.slideDir.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    } else {
      this.slideDir.set(dirX, 0, dirZ).normalize();
    }
    this.slideCooldown = 0.55;
    this.audio?.play('slide');
    this.hooks.onSlideStart?.();
  }

  _doJump(fromSlide = false) {
    const jumpMult = this.stats?.jumpMult || 1;
    this.velocity.y = JUMP_SPEED * Math.sqrt(jumpMult) * (fromSlide ? 1.03 : 1);
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    if (fromSlide) {
      this.velocity.x = this.slideDir.x * Math.max(this.slideSpeed, 8.4);
      this.velocity.z = this.slideDir.z * Math.max(this.slideSpeed, 8.4);
      this.sliding = false;
      this.slideCooldown = 0.35;
      this.shake = Math.min(1, this.shake + 0.08);
    }
    this.audio?.play('jump');
  }

  _groundHeightAt(x, z, feetY, tolerance) {
    let h = terrainHeight(x, z);
    const support = this.world.colliders.supportHeightAt(x, z, feetY, tolerance, 'player');
    if (support > h) h = support;
    return h;
  }

  update(dt, allowInput = true) {
    if (!this.alive) {
      this.bobY = damp(this.bobY, 0, 8, dt);
      return;
    }
    this.time += dt;
    const input = this.input;
    const keys = input.keys;
    const speedMult = this.stats?.speedMult || 1;

    // ---- Câmera: olhar ------------------------------------------------------
    if (allowInput) {
      const sens = 0.00215 * (this.settings.sensitivity || 1) * (this.ads ? 0.62 : 1);
      const invert = this.settings.invertY ? -1 : 1;
      this.yaw -= input.lookX * sens;
      this.pitch -= input.lookY * sens * invert;
      this.pitch = clamp(this.pitch, -1.45, 1.45);
    }

    const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const crouchKey = allowInput && (keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight'));
    const crouchPressed = allowInput && (input.wasPressed('KeyC') || input.wasPressed('ControlLeft') || input.wasPressed('ControlRight'));
    const jumpPressed = allowInput && input.wasPressed('Space');
    const shift = allowInput && (keys.has('ShiftLeft') || keys.has('ShiftRight'));

    // Direção desejada no plano XZ
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    // forward = (-sinY, -cosY), right = (cosY, -sinY)
    let dirX = -sinY * fwd + cosY * strafe;
    let dirZ = -cosY * fwd - sinY * strafe;
    const dirLen = Math.hypot(dirX, dirZ);
    if (dirLen > 0.001) {
      dirX /= dirLen;
      dirZ /= dirLen;
    }

    if (jumpPressed) this.jumpBuffer = 0.14;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = this.grounded ? 0.1 : Math.max(0, this.coyote - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);

    const horizSpeedBefore = Math.hypot(this.velocity.x, this.velocity.z);

    // ---- Início do deslize --------------------------------------------------
    if (crouchPressed && this.grounded && !this.sliding && this.slideCooldown <= 0 && horizSpeedBefore > 5.3 && fwd > 0.1 && !this.adsBlocked) {
      this._startSlide(dirX, dirZ);
    }

    if (this.sliding) {
      // Deslize: mantém impulso, com leve direcionamento
      this.slideTimer -= dt;
      const decel = 4.4 + this.slideSpeed * 0.17;
      this.slideSpeed = Math.max(3.4, this.slideSpeed - decel * dt);
      if (dirLen > 0.001) {
        const currentAng = Math.atan2(this.slideDir.x, this.slideDir.z);
        const targetAng = Math.atan2(dirX, dirZ);
        const turn = clamp(angleDelta(currentAng, targetAng), -1.75 * dt, 1.75 * dt);
        const ang = currentAng + turn;
        this.slideDir.set(Math.sin(ang), 0, Math.cos(ang));
      }
      if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0)) {
        this._doJump(true);
      } else {
        this.velocity.x = this.slideDir.x * this.slideSpeed;
        this.velocity.z = this.slideDir.z * this.slideSpeed;
        this.crouching = true;
        if (this.slideTimer <= 0 || this.slideSpeed <= 3.6) {
          this.sliding = false;
          this.slideCooldown = 0.35;
          this.crouching = Boolean(crouchKey);
        }
      }
    }

    if (!this.sliding) {
      // Agachar / levantar
      this.crouching = Boolean(crouchKey);

      // Corrida
      const canSprint = shift && fwd > 0.15 && !this.crouching && this.grounded && !this.exhausted && this.stamina > 0.5 && !this.adsBlocked;
      this.sprinting = canSprint;

      let targetSpeed = this.crouching ? CROUCH_SPEED : this.sprinting ? SPRINT_SPEED : WALK_SPEED;
      targetSpeed *= speedMult;
      if (this.ads) targetSpeed *= 0.62;

      const desiredX = dirX * targetSpeed;
      const desiredZ = dirZ * targetSpeed;
      if (this.grounded) {
        const accel = this.sprinting ? 38 : 46;
        const k = 1 - Math.exp(-accel * dt / Math.max(2, targetSpeed));
        if (dirLen > 0.001) {
          this.velocity.x += (desiredX - this.velocity.x) * Math.min(1, k * 2.2);
          this.velocity.z += (desiredZ - this.velocity.z) * Math.min(1, k * 2.2);
        } else {
          const friction = 1 - Math.exp(-12 * dt);
          this.velocity.x -= this.velocity.x * friction;
          this.velocity.z -= this.velocity.z * friction;
          if (Math.hypot(this.velocity.x, this.velocity.z) < 0.05) {
            this.velocity.x = 0;
            this.velocity.z = 0;
          }
        }
      } else if (dirLen > 0.001) {
        // Controle aéreo sutil
        const airAccel = 11 * dt;
        this.velocity.x += dirX * airAccel;
        this.velocity.z += dirZ * airAccel;
        const maxAir = Math.max(horizSpeedBefore, targetSpeed);
        const sp = Math.hypot(this.velocity.x, this.velocity.z);
        if (sp > maxAir) {
          this.velocity.x *= maxAir / sp;
          this.velocity.z *= maxAir / sp;
        }
      }

      // Pulo
      if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0)) {
        this._doJump(false);
      }
    }

    // ---- Fôlego -------------------------------------------------------------
    if (this.sprinting && Math.hypot(this.velocity.x, this.velocity.z) > 3) {
      this.stamina -= (this.stats?.sprintDrain || 16) * dt;
      this.staminaRegenDelay = 0.6;
      if (this.stamina <= 0) {
        this.stamina = 0;
        this.exhausted = true;
        this.sprinting = false;
      }
    } else {
      this.staminaRegenDelay = Math.max(0, this.staminaRegenDelay - dt);
      if (this.staminaRegenDelay <= 0) {
        this.stamina = Math.min(this.staminaMax, this.stamina + 25 * dt);
        if (this.exhausted && this.stamina > this.staminaMax * 0.22) this.exhausted = false;
      }
    }

    // ---- Movimento horizontal + colisão ------------------------------------
    const prevX = this.position.x;
    const prevZ = this.position.z;
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;

    // Limite circular da arena
    const distCenter = Math.hypot(this.position.x, this.position.z);
    const maxRadius = ARENA_RADIUS - 1.8;
    if (distCenter > maxRadius) {
      const k = maxRadius / distCenter;
      this.position.x *= k;
      this.position.z *= k;
    }

    const collided = this.world.colliders.resolveCircle(this.position, PLAYER_RADIUS, this.position.y, STEP_UP, 'player');
    if (collided) {
      // Reflete a velocidade real após o empurrão, permitindo deslizar ao longo de paredes.
      this.velocity.x = (this.position.x - prevX) / Math.max(dt, 0.0001);
      this.velocity.z = (this.position.z - prevZ) / Math.max(dt, 0.0001);
    }

    // ---- Movimento vertical -------------------------------------------------
    if (this.grounded) {
      const groundH = this._groundHeightAt(this.position.x, this.position.z, this.position.y, STEP_UP);
      if (groundH > this.position.y + 0.001) {
        const step = groundH - this.position.y;
        this.position.y = groundH;
        this.stepSmooth = Math.max(-0.6, this.stepSmooth - step);
        this.velocity.y = 0;
      } else if (groundH < this.position.y - 0.22) {
        // Saiu de uma borda
        this.grounded = false;
        this.coyote = 0.12;
        this.velocity.y = 0;
      } else {
        this.position.y = groundH;
        this.velocity.y = 0;
      }
    }

    if (!this.grounded) {
      this.velocity.y -= GRAVITY * dt;
      const nextY = this.position.y + this.velocity.y * dt;
      const groundH = Math.max(
        terrainHeight(this.position.x, this.position.z),
        this.world.colliders.supportHeightAt(this.position.x, this.position.z, this.position.y, 0.05, 'player'),
      );
      if (this.velocity.y <= 0 && nextY <= groundH) {
        const impact = -this.velocity.y;
        this.position.y = groundH;
        this.velocity.y = 0;
        this.grounded = true;
        this.coyote = 0.1;
        if (impact > 4.2) {
          this.landingDip = Math.min(0.28, impact * 0.02);
          this.audio?.play('land');
          if (impact > 8.5) this.addShake(0.12);
          this.hooks.onLand?.(impact);
        }
      } else {
        this.position.y = nextY;
      }
    }

    // ---- Câmera: postura, bob, FOV, tremor --------------------------------
    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
    const moving = this.grounded && this.speed > 0.6;
    if (this.sliding) this.moveState = 'slide';
    else if (!this.grounded) this.moveState = 'air';
    else if (this.sprinting) this.moveState = 'sprint';
    else if (this.crouching) this.moveState = 'crouch';
    else if (moving) this.moveState = 'walk';
    else this.moveState = 'idle';

    const eyeTarget = this.sliding ? EYE_SLIDE : this.crouching ? EYE_CROUCH : EYE_STAND;
    this.eyeHeight = damp(this.eyeHeight, eyeTarget, this.sliding ? 16 : 12, dt);
    this.crouchT = damp(this.crouchT, this.crouching || this.sliding ? 1 : 0, 12, dt);

    let bobTarget = 0;
    if (moving) bobTarget = this.sprinting ? 0.075 : this.crouching ? 0.025 : 0.045;
    const freq = this.sprinting ? 13 : this.crouching ? 8 : 10;
    if (moving) this.bobPhase += dt * freq * clamp(this.speed / 5.6, 0.45, 1.45);
    const bobAmount = damp(Math.abs(this.bobY) + 0.03, bobTarget, 9, dt);
    this.bobY = damp(this.bobY, moving ? Math.sin(this.bobPhase) * bobAmount : 0, 14, dt);
    this.bobX = damp(this.bobX, moving ? Math.cos(this.bobPhase * 0.5) * bobAmount * 0.55 : 0, 14, dt);

    this.stepSmooth = damp(this.stepSmooth, 0, 15, dt);
    this.landingDip = damp(this.landingDip, 0, 9, dt);

    // Passos
    if (moving && !this.sliding) {
      this.stepAccum += this.speed * dt;
      if (this.stepAccum > (this.sprinting ? 3.15 : 2.55)) {
        this.stepAccum = 0;
        this.audio?.play('step');
        this.hooks.onFootstep?.(this.sprinting);
      }
    } else {
      this.stepAccum = Math.min(this.stepAccum, 1.5);
    }

    // Recuperação do recuo
    if (this.time - this.lastRecoilTime > 0.13 && this.recoilPitch > 0.0005) {
      const rec = Math.min(this.recoilPitch, dt * 1.65);
      this.pitch = clamp(this.pitch - rec, -1.45, 1.45);
      this.recoilPitch -= rec;
    }

    // Escudo
    if (this.shield < this.maxShield) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) {
        if (this.shield <= 0.01 && !this.shieldWasEmpty) {
          this.shieldWasEmpty = true;
          this.audio?.play('shieldRecharge');
        }
        this.shield = Math.min(this.maxShield, this.shield + this.shieldRegen * dt);
        if (this.shield >= this.maxShield) this.shieldWasEmpty = false;
      }
    } else {
      this.shieldWasEmpty = false;
    }

    this._applyCamera(dt, strafe);
  }

  _applyCamera(dt, strafe) {
    const cam = this.camera;
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const rollTarget = -strafe * 0.011 - (this.sliding ? 0.025 : 0) - this.bobX * 0.12;
    this.roll = damp(this.roll, rollTarget, 9, dt);

    let shakePitch = 0;
    let shakeYaw = 0;
    let shakeRoll = 0;
    let shakeY = 0;
    if (this.shake > 0.002) {
      this.shakeTime += dt * 48;
      const s = this.shake * this.shake;
      shakePitch = Math.sin(this.shakeTime * 1.37) * 0.022 * s;
      shakeYaw = Math.cos(this.shakeTime * 1.91) * 0.018 * s;
      shakeRoll = Math.sin(this.shakeTime * 2.23) * 0.026 * s;
      shakeY = Math.sin(this.shakeTime * 1.63) * 0.05 * s;
      this.shake = Math.max(0, this.shake - dt * (1.8 + this.shake * 1.2));
    }

    cam.position.set(
      this.position.x + rightX * this.bobX,
      this.position.y + this.eyeHeight + this.stepSmooth + this.bobY - this.landingDip + shakeY,
      this.position.z + rightZ * this.bobX,
    );
    cam.rotation.set(this.pitch + shakePitch, this.yaw + shakeYaw, this.roll + shakeRoll);

    const sprintBoost = this.sprinting ? 4.5 : this.sliding ? 3.2 : 0;
    const targetFov = this.baseFov * (this.zoom || 1) + sprintBoost;
    const newFov = damp(cam.fov, targetFov, 11, dt);
    if (Math.abs(newFov - cam.fov) > 0.002) {
      cam.fov = newFov;
      cam.updateProjectionMatrix();
    }
  }

  /** Posição da câmera no modo cinematográfico do menu. */
  static menuTween(t, targetPos, targetLook) {
    const a = t * 0.065;
    targetPos.set(Math.sin(a) * 27, 8.2 + Math.sin(t * 0.11) * 1.5, Math.cos(a) * 27 + 2);
    targetLook.set(0, 6.5, 0);
  }

  static debugRandomOffset(scale = 0.1) {
    return rand(-scale, scale);
  }
}

export { WALK_SPEED, SPRINT_SPEED, CROUCH_SPEED, lerp };
