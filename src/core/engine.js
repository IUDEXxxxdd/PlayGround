// Núcleo de renderização: WebGLRenderer, cena, câmera, luzes e qualidade gráfica.
import * as THREE from '../../vendor/three.module.min.js';
import { QUALITY_PRESETS } from '../config.js';

export class Engine {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    this.qualityName = settings.quality || 'alta';
    this.quality = QUALITY_PRESETS[this.qualityName] || QUALITY_PRESETS.alta;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    // Em renderização por software (SwiftShader/llvmpipe) reduzimos o custo para manter o jogo jogável.
    this.software = false;
    try {
      const gl = this.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const info = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
      this.software = /swiftshader|llvmpipe|software|basic render/i.test(info);
    } catch (error) {
      this.software = false;
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x06101a, 1);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x18384c, 0.0047);

    this.camera = new THREE.PerspectiveCamera(settings.fov || 82, window.innerWidth / window.innerHeight, 0.045, 700);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(0, 3.2, 24);
    this.scene.add(this.camera);

    // --- Iluminação -----------------------------------------------------------
    this.hemi = new THREE.HemisphereLight(0x8cc9ee, 0x152838, 0.95);
    this.scene.add(this.hemi);

    this.moon = new THREE.DirectionalLight(0xb9dcff, 2.35);
    this.moon.position.set(-52, 78, 42);
    this.moon.target.position.set(0, 0, 0);
    this.moon.castShadow = this.quality.shadows;
    this.moon.shadow.mapSize.set(this.quality.shadowSize, this.quality.shadowSize);
    this.moon.shadow.camera.near = 10;
    this.moon.shadow.camera.far = 210;
    this.moon.shadow.camera.left = -82;
    this.moon.shadow.camera.right = 82;
    this.moon.shadow.camera.top = 82;
    this.moon.shadow.camera.bottom = -82;
    this.moon.shadow.bias = -0.00035;
    this.moon.shadow.normalBias = 0.055;
    this.scene.add(this.moon);
    this.scene.add(this.moon.target);

    // Luz de preenchimento quente (pôr do sol distante / brasas)
    this.rim = new THREE.DirectionalLight(0xff9b6a, 0.42);
    this.rim.position.set(48, 26, -52);
    this.rim.target.position.set(0, 0, 0);
    this.scene.add(this.rim);
    this.scene.add(this.rim.target);

    // Lanterna frontal da Sentinela
    this.headlamp = new THREE.SpotLight(0xd6efff, 42, 46, 0.52, 0.7, 1.6);
    this.headlamp.position.set(0.18, -0.12, 0.05);
    this.headlamp.target.position.set(0.05, -0.05, -1);
    this.camera.add(this.headlamp);
    this.camera.add(this.headlamp.target);

    // Luz de flash do cano (animada pelo sistema de armas)
    this.muzzleLight = new THREE.PointLight(0xffb066, 0, 11, 2);
    this.muzzleLight.position.set(0.28, -0.16, -0.95);
    this.camera.add(this.muzzleLight);
    this.muzzleFlash = 0;

    // Luz suave para destacar o viewmodel
    this.viewLight = new THREE.PointLight(0xcfe9ff, 2.2, 3.2, 2);
    this.viewLight.position.set(0.3, 0.25, -0.1);
    this.camera.add(this.viewLight);

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.applyQuality(settings.quality || 'alta');
    this.resize();
  }

  applyQuality(name) {
    const preset = this.software ? QUALITY_PRESETS.baixa : QUALITY_PRESETS[name] || QUALITY_PRESETS.alta;
    this.quality = preset;
    const dpr = Math.min(window.devicePixelRatio || 1, this.software ? Math.min(1, preset.pixelRatio) : preset.pixelRatio);
    this.renderer.setPixelRatio(dpr);
    const shadows = this.software ? false : preset.shadows;
    this.renderer.shadowMap.enabled = shadows;
    this.moon.castShadow = shadows;
    if (this.moon.shadow.mapSize.x !== preset.shadowSize) {
      this.moon.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
      if (this.moon.shadow.map) {
        this.moon.shadow.map.dispose();
        this.moon.shadow.map = null;
      }
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  flashMuzzle(color = 0xffb066, strength = 1) {
    this.muzzleLight.color.setHex(color);
    this.muzzleFlash = Math.max(this.muzzleFlash, 2.8 * strength);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
  }

  render(dt) {
    if (this.muzzleFlash > 0.001) {
      this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 32);
    }
    this.muzzleLight.intensity = this.muzzleFlash * 14;
    this.renderer.render(this.scene, this.camera);
  }
}
