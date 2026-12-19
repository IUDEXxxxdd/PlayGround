// Áudio 100% sintetizado via WebAudio: trilha adaptativa, ambiente e efeitos.
// Nenhum arquivo de som externo é necessário.
import { rand, clamp } from '../utils.js';

export class AudioEngine {
  constructor(settings = {}) {
    this.ctx = null;
    this.settings = settings;
    this.mode = 'menu'; // menu | playing | paused | gameover
    this.intensity = 0; // 0 exploração, 1 combate, 2 chefe
    this.nextStepTime = 0;
    this.step = 0;
    this.started = false;
    this._lastPlayed = new Map();
    this._padFilter = null;
  }

  get ready() {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (error) {
      console.warn('[Aurora Zero] WebAudio indisponível.', error);
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 22;
    this.compressor.ratio.value = 5;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.22;
    this.musicGain = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.ambientGain = ctx.createGain();

    this.musicGain.connect(this.compressor);
    this.sfxGain.connect(this.compressor);
    this.ambientGain.connect(this.compressor);
    this.compressor.connect(this.master);
    this.master.connect(ctx.destination);

    // Buffer de ruído branco reutilizável
    const len = Math.floor(ctx.sampleRate * 2);
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.applySettings(this.settings);
    this._startAmbient();
    this._startPad();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  applySettings(settings = {}) {
    this.settings = { ...this.settings, ...settings };
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = clamp(this.settings.volume ?? 0.8, 0, 1);
    const m = clamp(this.settings.music ?? 0.55, 0, 1);
    const s = clamp(this.settings.sfx ?? 0.85, 0, 1);
    this.master.gain.setTargetAtTime(v, t, 0.05);
    this.musicGain.gain.setTargetAtTime(m * 0.78, t, 0.08);
    this.sfxGain.gain.setTargetAtTime(s, t, 0.05);
    this.ambientGain.gain.setTargetAtTime(m * 0.9, t, 0.1);
  }

  resume() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setScene(mode, intensity = 0) {
    this.mode = mode;
    this.intensity = intensity;
    if (this.ctx && (mode === 'playing' || mode === 'gameover')) {
      this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.05);
    }
  }

  // -------------------------------------------------------------------------
  // Ambiente e pad
  // -------------------------------------------------------------------------
  _startAmbient() {
    const ctx = this.ctx;
    // Vento: ruído em loop por filtro passa-banda modulado
    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 0.9;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.11;
    wind.connect(bp).connect(windGain).connect(this.ambientGain);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.065;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 230;
    lfo.connect(lfoGain).connect(bp.frequency);
    lfo.start();
    wind.start();

    // Rajadas ocasionais de vento
    const howl = ctx.createBufferSource();
    howl.buffer = this.noiseBuffer;
    howl.loop = true;
    howl.playbackRate.value = 1.37;
    const howlFilter = ctx.createBiquadFilter();
    howlFilter.type = 'lowpass';
    howlFilter.frequency.value = 760;
    howlFilter.Q.value = 2.5;
    const howlGain = ctx.createGain();
    howlGain.gain.value = 0.05;
    howl.connect(howlFilter).connect(howlGain).connect(this.ambientGain);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.11;
    const lfo2Gain = ctx.createGain();
    lfo2Gain.gain.value = 0.04;
    lfo2.connect(lfo2Gain).connect(howlGain.gain);
    lfo2.start();
    howl.start();
  }

  _startPad() {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.value = 0.055;
    filter.connect(gain).connect(this.ambientGain);
    this._padFilter = filter;

    // Acorde menor sombrio: D2, A2, F3, C4, E4
    const freqs = [73.42, 110.0, 174.61, 261.63, 329.63];
    for (let i = 0; i < freqs.length; i++) {
      const o = ctx.createOscillator();
      o.type = i < 2 ? 'triangle' : 'sine';
      o.frequency.value = freqs[i];
      o.detune.value = (i % 2 === 0 ? -1 : 1) * (4 + i * 1.5);
      const g = ctx.createGain();
      g.gain.value = i < 2 ? 0.4 : 0.22;
      o.connect(g).connect(filter);
      o.start();

      // Movimento lento de afinação
      const drift = ctx.createOscillator();
      drift.frequency.value = 0.03 + i * 0.011;
      const driftGain = ctx.createGain();
      driftGain.gain.value = 6 + i * 1.2;
      drift.connect(driftGain).connect(o.detune);
      drift.start();
    }

    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.022;
    const sweepGain = ctx.createGain();
    sweepGain.gain.value = 190;
    sweep.connect(sweepGain).connect(filter.frequency);
    sweep.start();
  }

  // -------------------------------------------------------------------------
  // Primitivas de síntese
  // -------------------------------------------------------------------------
  _tone({ type = 'sine', freq = 440, to = null, dur = 0.2, gain = 0.1, when = 0, attack = 0.004, bus = null, curve = 'exp' }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freq), t0);
    if (to !== null && to !== undefined) {
      if (curve === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      else osc.frequency.linearRampToValueAtTime(Math.max(1, to), t0 + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(bus || this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  _noise({ dur = 0.2, gain = 0.15, type = 'lowpass', freq = 1200, to = null, q = 0.8, when = 0, attack = 0.003, bus = null }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const offset = Math.random() * 1.5;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (to !== null && to !== undefined) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(bus || this.sfxGain);
    src.start(t0, offset);
    src.stop(t0 + dur + 0.05);
  }

  _throttle(name, ms) {
    const now = performance.now();
    const last = this._lastPlayed.get(name) || 0;
    if (now - last < ms) return false;
    this._lastPlayed.set(name, now);
    return true;
  }

  // -------------------------------------------------------------------------
  // Efeitos sonoros
  // -------------------------------------------------------------------------
  play(name, opts = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const p = opts.pitch || 1;
    switch (name) {
      case 'vulcan':
        this._noise({ dur: 0.075, gain: 0.2, type: 'highpass', freq: 820 * p, to: 380, q: 0.7 });
        this._tone({ type: 'square', freq: 195 * p, to: 68, dur: 0.085, gain: 0.075 });
        this._tone({ type: 'sine', freq: 122 * p, to: 48, dur: 0.1, gain: 0.16 });
        break;
      case 'cryo':
        this._noise({ dur: 0.15, gain: 0.085, type: 'bandpass', freq: 2500 * p, to: 1400, q: 1.6 });
        this._tone({ type: 'sine', freq: 920 * p + rand(-60, 60), to: 1320, dur: 0.11, gain: 0.025 });
        break;
      case 'kraken':
        this._noise({ dur: 0.38, gain: 0.48, type: 'lowpass', freq: 2400, to: 240, q: 0.7 });
        this._tone({ type: 'sine', freq: 112, to: 36, dur: 0.34, gain: 0.4 });
        this._tone({ type: 'square', freq: 76, to: 34, dur: 0.16, gain: 0.1 });
        this._noise({ dur: 0.06, gain: 0.2, type: 'highpass', freq: 1900, when: 0.01 });
        break;
      case 'railCharge':
        this._tone({ type: 'sawtooth', freq: 160, to: 760, dur: 0.55, gain: 0.045, attack: 0.08 });
        this._tone({ type: 'sine', freq: 320, to: 1520, dur: 0.55, gain: 0.05, attack: 0.1 });
        break;
      case 'railReady':
        this._tone({ type: 'sine', freq: 880, to: 1480, dur: 0.12, gain: 0.07 });
        this._tone({ type: 'triangle', freq: 1760, dur: 0.18, gain: 0.045, when: 0.03 });
        break;
      case 'rail':
        this._noise({ dur: 0.22, gain: 0.32, type: 'highpass', freq: 1100, to: 500 });
        this._tone({ type: 'sawtooth', freq: 1500 * p, to: 90, dur: 0.34, gain: 0.16 });
        this._tone({ type: 'sine', freq: 74, to: 30, dur: 0.52, gain: 0.44 });
        this._noise({ dur: 0.42, gain: 0.14, type: 'bandpass', freq: 4200, to: 900, q: 2.2, when: 0.02 });
        break;
      case 'reloadStart':
        this._noise({ dur: 0.04, gain: 0.13, type: 'bandpass', freq: 1700, q: 2 });
        this._tone({ type: 'square', freq: 240, to: 150, dur: 0.05, gain: 0.045 });
        break;
      case 'reloadEnd':
        this._noise({ dur: 0.035, gain: 0.14, type: 'bandpass', freq: 2600, q: 2.5 });
        this._noise({ dur: 0.05, gain: 0.15, type: 'bandpass', freq: 1300, q: 2, when: 0.07 });
        this._tone({ type: 'triangle', freq: 320, to: 520, dur: 0.08, gain: 0.055, when: 0.07 });
        break;
      case 'empty':
        if (this._throttle('empty', 180)) this._tone({ type: 'square', freq: 170, to: 110, dur: 0.05, gain: 0.055 });
        break;
      case 'equip':
        this._noise({ dur: 0.05, gain: 0.1, type: 'bandpass', freq: 1500, q: 1.5 });
        this._tone({ type: 'triangle', freq: 230, to: 420, dur: 0.11, gain: 0.055 });
        break;
      case 'hit':
        if (this._throttle('hit', 25)) this._tone({ type: 'square', freq: 1280, to: 1080, dur: 0.035, gain: 0.07 });
        break;
      case 'headshot':
        this._tone({ type: 'square', freq: 1700, to: 1500, dur: 0.035, gain: 0.08 });
        this._tone({ type: 'square', freq: 2300, to: 2000, dur: 0.04, gain: 0.075, when: 0.035 });
        break;
      case 'freezeHit':
        if (this._throttle('freezeHit', 60)) this._tone({ type: 'sine', freq: 1750, to: 2200, dur: 0.06, gain: 0.035 });
        break;
      case 'kill':
        this._tone({ type: 'triangle', freq: 190, to: 58, dur: 0.16, gain: 0.18 });
        this._noise({ dur: 0.13, gain: 0.11, type: 'highpass', freq: 2400, to: 1200 });
        break;
      case 'shatter':
        this._noise({ dur: 0.3, gain: 0.2, type: 'bandpass', freq: 3200, to: 1500, q: 1.4 });
        for (let i = 0; i < 4; i++) {
          this._tone({ type: 'sine', freq: 1500 + i * 370 + rand(-80, 80), to: 950, dur: 0.18, gain: 0.05, when: i * 0.035 });
        }
        break;
      case 'wall':
        this._noise({ dur: 0.32, gain: 0.2, type: 'bandpass', freq: 900, to: 2600, q: 1.4 });
        [520, 780, 1040, 1560].forEach((f, i) => {
          this._tone({ type: 'sine', freq: f, to: f * 1.25, dur: 0.42, gain: 0.075, when: i * 0.04 });
          this._tone({ type: 'triangle', freq: f * 2, dur: 0.24, gain: 0.03, when: i * 0.05 + 0.05 });
        });
        this._tone({ type: 'sine', freq: 95, to: 46, dur: 0.3, gain: 0.26 });
        break;
      case 'wallBreak':
        this._noise({ dur: 0.34, gain: 0.22, type: 'bandpass', freq: 2000, to: 600, q: 1.0 });
        this._tone({ type: 'sine', freq: 120, to: 45, dur: 0.3, gain: 0.2 });
        break;
      case 'nova':
        this._tone({ type: 'sine', freq: 105, to: 32, dur: 0.65, gain: 0.46 });
        this._noise({ dur: 0.5, gain: 0.28, type: 'bandpass', freq: 550, to: 3800, q: 1.1 });
        [1568, 1175, 1760, 2349].forEach((f, i) => {
          this._tone({ type: 'sine', freq: f, to: f * 0.62, dur: 0.5, gain: 0.06, when: 0.03 + i * 0.045 });
        });
        break;
      case 'enemyShot':
        if (this._throttle('enemyShot', 45)) {
          this._tone({ type: 'sawtooth', freq: 640 * p, to: 190, dur: 0.22, gain: 0.07 });
          this._noise({ dur: 0.09, gain: 0.06, type: 'bandpass', freq: 1800, q: 1.2 });
        }
        break;
      case 'mortarLaunch':
        this._tone({ type: 'sine', freq: 150, to: 430, dur: 0.5, gain: 0.1, attack: 0.05 });
        this._noise({ dur: 0.3, gain: 0.12, type: 'lowpass', freq: 700, to: 1600 });
        break;
      case 'explosion':
        this._noise({ dur: 0.6, gain: 0.5, type: 'lowpass', freq: 900, to: 80, q: 0.7 });
        this._tone({ type: 'sine', freq: 72, to: 26, dur: 0.6, gain: 0.46 });
        this._noise({ dur: 0.1, gain: 0.2, type: 'highpass', freq: 1700 });
        break;
      case 'hurt':
        if (this._throttle('hurt', 90)) {
          this._noise({ dur: 0.18, gain: 0.28, type: 'lowpass', freq: 720, to: 220 });
          this._tone({ type: 'sawtooth', freq: 230, to: 86, dur: 0.2, gain: 0.14 });
        }
        break;
      case 'shieldHit':
        if (this._throttle('shieldHit', 80)) {
          this._tone({ type: 'sine', freq: 1240, to: 420, dur: 0.18, gain: 0.13 });
          this._tone({ type: 'triangle', freq: 1880, to: 900, dur: 0.1, gain: 0.05 });
        }
        break;
      case 'shieldBreak':
        this._noise({ dur: 0.35, gain: 0.28, type: 'bandpass', freq: 3600, to: 800, q: 1.2 });
        this._tone({ type: 'sine', freq: 900, to: 180, dur: 0.3, gain: 0.13 });
        break;
      case 'shieldRecharge':
        this._tone({ type: 'sine', freq: 300, to: 760, dur: 0.35, gain: 0.06, attack: 0.08 });
        break;
      case 'pickup':
        [660, 880, 1320].forEach((f, i) => this._tone({ type: 'sine', freq: f, to: f * 1.02, dur: 0.16, gain: 0.085, when: i * 0.055 }));
        break;
      case 'jump':
        this._noise({ dur: 0.1, gain: 0.08, type: 'bandpass', freq: 700, to: 1400, q: 1.2 });
        break;
      case 'land':
        if (this._throttle('land', 90)) {
          this._noise({ dur: 0.12, gain: 0.14, type: 'lowpass', freq: 480, to: 140 });
          this._tone({ type: 'sine', freq: 94, to: 48, dur: 0.12, gain: 0.12 });
        }
        break;
      case 'slide':
        this._noise({ dur: 0.38, gain: 0.13, type: 'bandpass', freq: 650, to: 1900, q: 1.0 });
        break;
      case 'step':
        if (this._throttle('step', 150)) this._noise({ dur: 0.07, gain: 0.045, type: 'bandpass', freq: 900 + rand(-150, 150), q: 1.1 });
        break;
      case 'wave':
        [110, 138.6, 164.8].forEach((f, i) => {
          this._tone({ type: 'sawtooth', freq: f, dur: 1.25, gain: 0.07, attack: 0.25, when: i * 0.05 });
          this._tone({ type: 'sine', freq: f * 2, dur: 1.0, gain: 0.035, attack: 0.3, when: i * 0.05 });
        });
        this._noise({ dur: 1.0, gain: 0.06, type: 'bandpass', freq: 300, to: 900, q: 1.2 });
        break;
      case 'bossRoar':
        this._tone({ type: 'sawtooth', freq: 88, to: 42, dur: 1.2, gain: 0.3, attack: 0.12 });
        this._tone({ type: 'sawtooth', freq: 63, to: 34, dur: 1.35, gain: 0.25, attack: 0.15, when: 0.05 });
        this._tone({ type: 'square', freq: 130, to: 55, dur: 0.9, gain: 0.08, attack: 0.1 });
        this._noise({ dur: 1.25, gain: 0.26, type: 'lowpass', freq: 520, to: 120, q: 1.2, attack: 0.12 });
        break;
      case 'summon':
        this._tone({ type: 'sawtooth', freq: 210, to: 760, dur: 0.5, gain: 0.08, attack: 0.1 });
        this._noise({ dur: 0.5, gain: 0.12, type: 'bandpass', freq: 600, to: 2000 });
        break;
      case 'levelUp':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._tone({ type: 'triangle', freq: f, dur: 0.45, gain: 0.1, when: i * 0.085 });
          this._tone({ type: 'sine', freq: f * 2, dur: 0.3, gain: 0.035, when: i * 0.085 });
        });
        break;
      case 'unlock':
        [440, 660, 880, 1320].forEach((f, i) => this._tone({ type: 'sine', freq: f, to: f * 1.01, dur: 0.35, gain: 0.085, when: i * 0.07 }));
        break;
      case 'uiClick':
        this._tone({ type: 'sine', freq: 720, to: 960, dur: 0.05, gain: 0.045 });
        break;
      case 'uiBack':
        this._tone({ type: 'sine', freq: 620, to: 380, dur: 0.07, gain: 0.04 });
        break;
      case 'uiHover':
        if (this._throttle('uiHover', 60)) this._tone({ type: 'sine', freq: 1200, dur: 0.025, gain: 0.018 });
        break;
      case 'denied':
        this._tone({ type: 'square', freq: 190, to: 150, dur: 0.12, gain: 0.05 });
        break;
      case 'reward':
        this._tone({ type: 'triangle', freq: 880, to: 1320, dur: 0.18, gain: 0.07 });
        this._noise({ dur: 0.15, gain: 0.03, type: 'highpass', freq: 5000, when: 0.02 });
        break;
      default:
        break;
    }
  }

  // -------------------------------------------------------------------------
  // Trilha adaptativa (passo de semicolcheias)
  // -------------------------------------------------------------------------
  update() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const active = this.mode === 'playing' || this.mode === 'gameover';
    if (!active) {
      // No menu: apenas um sino ocasional sobre o pad
      if (this.nextStepTime === 0 || now > this.nextStepTime) {
        this.nextStepTime = now + rand(5, 9);
        if (this.mode === 'menu') {
          const notes = [587.33, 698.46, 880, 440, 523.25];
          const f = notes[Math.floor(Math.random() * notes.length)];
          this._tone({ type: 'sine', freq: f, dur: 2.8, gain: 0.035, attack: 0.6, bus: this.musicGain });
          this._tone({ type: 'sine', freq: f * 2, dur: 1.6, gain: 0.012, attack: 0.5, bus: this.musicGain });
        }
      }
      return;
    }
    if (this.nextStepTime < now - 0.4) this.nextStepTime = now + 0.06;
    const bpm = this.intensity >= 2 ? 124 : 108;
    const stepDur = 60 / bpm / 4;
    while (this.nextStepTime < now + 0.12) {
      this._scheduleStep(this.step, this.nextStepTime, stepDur);
      this.step = (this.step + 1) % 64;
      this.nextStepTime += stepDur;
    }
    if (this._padFilter) {
      const target = this.intensity >= 2 ? 820 : this.mode === 'playing' ? 640 : 480;
      this._padFilter.frequency.setTargetAtTime(target, now, 0.8);
    }
  }

  _scheduleStep(step, when, stepDur) {
    const ctx = this.ctx;
    const bus = this.musicGain;
    const t = when - ctx.currentTime;
    const s16 = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const boss = this.intensity >= 2;

    // Bumbo
    const kickSteps = boss ? [0, 3, 6, 8, 11, 14] : [0, 6, 8, 11];
    if (kickSteps.includes(s16)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.14);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.36, when + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
      osc.connect(g).connect(bus);
      osc.start(when);
      osc.stop(when + 0.25);
    }
    // Caixa / estalo
    if (s16 === 4 || s16 === 12) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1900;
      f.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
      src.connect(f).connect(g).connect(bus);
      src.start(when, Math.random());
      src.stop(when + 0.16);
    }
    // Chimbal
    if (s16 % 2 === 0 || boss) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 7200;
      const g = ctx.createGain();
      const accent = s16 % 4 === 2 ? 0.045 : 0.022;
      g.gain.setValueAtTime(accent, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
      src.connect(f).connect(g).connect(bus);
      src.start(when, Math.random());
      src.stop(when + 0.06);
    }
    // Baixo (colcheias)
    const bassRoot = [36.71, 36.71, 43.65, 32.7][bar]; // D1, D1, F1, C1-ish
    if (s16 % 2 === 0) {
      const pattern = [0, 0, 12, 0, 0, 7, 0, 12];
      const semi = pattern[(s16 / 2) % 8];
      const freq = bassRoot * Math.pow(2, semi / 12);
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(420, when);
      f.frequency.exponentialRampToValueAtTime(180, when + stepDur * 1.8);
      f.Q.value = 3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.13, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + stepDur * 1.9);
      osc.connect(f).connect(g).connect(bus);
      osc.start(when);
      osc.stop(when + stepDur * 2.1);
    }
    // Arpejo de synth (mais presente no chefe ou ondas altas)
    const arpOn = boss || this.intensity >= 1;
    if (arpOn && step % 1 === 0) {
      const chords = [
        [293.66, 349.23, 440.0, 523.25],
        [293.66, 349.23, 440.0, 587.33],
        [261.63, 311.13, 392.0, 466.16],
        [246.94, 293.66, 369.99, 440.0],
      ];
      const chord = chords[bar];
      const idx = (step * 3 + bar) % 4;
      const f0 = chord[idx] * (boss ? 2 : 1.5);
      const osc = ctx.createOscillator();
      osc.type = boss ? 'square' : 'triangle';
      osc.frequency.value = f0;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = boss ? 2400 : 1500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(boss ? 0.034 : 0.026, when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, when + stepDur * 1.4);
      osc.connect(f).connect(g).connect(bus);
      osc.start(when);
      osc.stop(when + stepDur * 1.6);
    }
  }
}
