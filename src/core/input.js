// Entrada de teclado/mouse com Pointer Lock e modo alternativo (fallback) para iframes/automação.
export class Input {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.enabled = false;
    this.keys = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.mouse = { left: false, right: false };
    this.mousePressed = { left: false, right: false, middle: false };
    this.mouseReleased = { left: false, right: false, middle: false };
    this.lookX = 0;
    this.lookY = 0;
    this.wheel = 0;
    this.locked = false;
    this.fallback = false;
    this.hadLock = false;
    this.lockTimer = null;
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => this._onKeyUp(e));
    window.addEventListener('blur', () => this.releaseAll());

    document.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (this.locked || this.fallback) {
        // Limita saltos absurdos de movimento
        const mx = Math.max(-160, Math.min(160, e.movementX || 0));
        const my = Math.max(-160, Math.min(160, e.movementY || 0));
        this.lookX += mx;
        this.lookY += my;
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (!this.locked && !this.fallback) {
        // Clique sem lock: tenta capturar o mouse (exceto se o clique veio de UI)
        if (e.target === this.canvas) this.requestLock();
        return;
      }
      if (e.button === 0) {
        this.mouse.left = true;
        this.mousePressed.left = true;
      } else if (e.button === 2) {
        this.mouse.right = true;
        this.mousePressed.right = true;
      } else if (e.button === 1) {
        this.mousePressed.middle = true;
      }
      if (e.target === this.canvas || this.locked) e.preventDefault();
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        if (this.mouse.left) this.mouseReleased.left = true;
        this.mouse.left = false;
      } else if (e.button === 2) {
        if (this.mouse.right) this.mouseReleased.right = true;
        this.mouse.right = false;
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.enabled) return;
        if (this.locked || this.fallback) {
          this.wheel += Math.sign(e.deltaY);
          e.preventDefault();
        }
      },
      { passive: false },
    );

    document.addEventListener('pointerlockchange', () => {
      const nowLocked = document.pointerLockElement === this.canvas;
      const wasLocked = this.locked;
      this.locked = nowLocked;
      if (nowLocked) {
        this.hadLock = true;
        this.fallback = false;
        clearTimeout(this.lockTimer);
        this.callbacks.onLockChange?.(true);
      } else {
        if (wasLocked) this.callbacks.onLockChange?.(false);
        if (this.hadLock && this.enabled) {
          this.hadLock = false;
          this.callbacks.onLockLost?.();
        }
      }
    });

    document.addEventListener('pointerlockerror', () => {
      this._enableFallback();
    });
  }

  _onKeyDown(e) {
    if (e.code === 'Escape') {
      if (this.enabled) {
        e.preventDefault();
        this.callbacks.onPauseRequest?.();
      }
      return;
    }
    if (!this.enabled) return;
    const code = e.code;
    if (['Space', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyC', 'KeyF', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) this.pressed.add(code);
    this.keys.add(code);
  }

  _onKeyUp(e) {
    if (this.keys.has(e.code)) this.released.add(e.code);
    this.keys.delete(e.code);
  }

  isDown(code) {
    return this.keys.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  wasReleased(code) {
    return this.released.has(code);
  }

  requestLock() {
    if (!this.enabled) return;
    if (!this.canvas.requestPointerLock) {
      this._enableFallback();
      return;
    }
    try {
      const result = this.canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') {
        result.catch(() => this._enableFallback());
      }
    } catch (error) {
      this._enableFallback();
    }
    clearTimeout(this.lockTimer);
    this.lockTimer = setTimeout(() => {
      if (this.enabled && !this.locked) this._enableFallback();
    }, 380);
  }

  _enableFallback() {
    if (!this.enabled || this.locked) return;
    if (!this.fallback) {
      this.fallback = true;
      this.callbacks.onFallback?.();
    }
  }

  enable() {
    this.enabled = true;
    this.releaseAll();
    this.locked = false;
    this.fallback = false;
    this.hadLock = false;
    this.lookX = 0;
    this.lookY = 0;
  }

  disable() {
    this.enabled = false;
    this.releaseAll();
    clearTimeout(this.lockTimer);
    if (document.pointerLockElement === this.canvas) {
      try {
        document.exitPointerLock();
      } catch (error) {
        /* ignora */
      }
    }
    this.hadLock = false;
  }

  releaseAll() {
    this.keys.clear();
    this.pressed.clear();
    this.released.clear();
    this.mouse.left = false;
    this.mouse.right = false;
    this.mousePressed.left = false;
    this.mousePressed.right = false;
    this.mousePressed.middle = false;
    this.mouseReleased.left = false;
    this.mouseReleased.right = false;
    this.wheel = 0;
  }

  /** Simula entrada para testes automatizados. */
  simulateKey(code, down = true) {
    if (down) {
      if (!this.keys.has(code)) this.pressed.add(code);
      this.keys.add(code);
    } else {
      if (this.keys.has(code)) this.released.add(code);
      this.keys.delete(code);
    }
  }

  addLook(dx, dy) {
    this.lookX += dx;
    this.lookY += dy;
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
    this.mousePressed.left = false;
    this.mousePressed.right = false;
    this.mousePressed.middle = false;
    this.mouseReleased.left = false;
    this.mouseReleased.right = false;
    this.lookX = 0;
    this.lookY = 0;
    this.wheel = 0;
  }
}
