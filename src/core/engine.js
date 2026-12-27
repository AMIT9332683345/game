import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Performance } from './performance.js';

const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.08 },
    uSaturation: { value: 1.12 },
    uWarm: { value: 0.06 },
    uCool: { value: 0.04 },
    uVignette: { value: 0.28 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uWarm;
    uniform float uCool;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Contrast pivot around mid-grey
      col = (col - 0.5) * uContrast + 0.5;

      // Saturation adjustment
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Split-toning (warm highlights / cool shadows)
      float shadowMask = clamp(1.0 - luma * 1.4, 0.0, 1.0);
      float highlightMask = clamp(luma * 1.2 - 0.2, 0.0, 1.0);
      col += vec3(uWarm * 0.6, uWarm * 0.25, -uWarm * 0.35) * highlightMask;
      col += vec3(-uCool * 0.3, uCool * 0.1, uCool * 0.7) * shadowMask;

      // Subtle cinema vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette * 2.2;
      col *= clamp(vig, 0.35, 1.0);

      gl_FragColor = vec4(max(col, vec3(0.0)), tex.a);
    }
  `
};

function createProceduralEnvTexture(track) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const top = new THREE.Color(track.skyTop);
  const bot = new THREE.Color(track.skyBot);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, `#${top.getHexString()}`);
  grad.addColorStop(0.52, `#${bot.getHexString()}`);
  grad.addColorStop(1, '#080b12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Studio softbox highlights for crisp PBR clearcoat reflections
  const drawSoftbox = (x, y, rx, ry, color, alpha) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    ctx.translate(-x, -y);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(rx, ry), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const lampHex = `#${new THREE.Color(track.lampColor).getHexString()}`;
  drawSoftbox(w * 0.25, h * 0.22, 110, 26, '#ffffff', 0.9);
  drawSoftbox(w * 0.72, h * 0.26, 95, 22, lampHex, 0.78);
  drawSoftbox(w * 0.5, h * 0.48, 180, 18, lampHex, 0.55);
  drawSoftbox(w * 0.14, h * 0.44, 60, 14, '#7dd3fc', 0.5);
  drawSoftbox(w * 0.88, h * 0.42, 65, 16, '#fde68a', 0.45);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class RenderEngine {
  constructor(container) {
    this.container = container;
    this.arMode = false;

    const q = Performance.config;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x1d2336, 0.0044);

    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.2,
      650
    );
    this.camera.position.set(5.4, 2.2, 6.2);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.rgbeLoader = new RGBELoader();
    this.envTarget = null;

    // Three-point + hemisphere cinematic lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x9ec5fe, 0x1e1b2e, 0.55);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    this.keyLight.position.set(18, 28, 16);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 110;
    this.keyLight.shadow.camera.left = -28;
    this.keyLight.shadow.camera.right = 28;
    this.keyLight.shadow.camera.top = 28;
    this.keyLight.shadow.camera.bottom = -28;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.radius = 4; // Soft shadow penumbra
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    this.rimLight.position.set(-16, 10, -22);
    this.scene.add(this.rimLight);

    // Post-processing: Bloom + Color Grading + OutputPass
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.38,
      0.55,
      0.86
    );
    this.bloomPass.enabled = q.bloom;
    this.composer.addPass(this.bloomPass);

    this.gradePass = new ShaderPass(ColorGradingShader);
    this.composer.addPass(this.gradePass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  async applyTrackEnvironment(track) {
    // Immediate procedural HDRI so frame 1 is always rich & lit
    const fallbackTex = createProceduralEnvTexture(track);
    this._setEnvTexture(fallbackTex);
    fallbackTex.dispose();

    // Update sky, volumetric fog, key tint, exposure, and color grading
    this.scene.background = this.arMode ? null : new THREE.Color(track.skyTop);
    this.scene.fog = new THREE.FogExp2(track.fogColor, track.fogDensity);
    this.keyLight.color.setHex(track.lampColor).lerp(new THREE.Color(0xffffff), 0.55);
    this.renderer.toneMappingExposure = track.exposure;

    const g = track.grade;
    this.gradePass.uniforms.uContrast.value = g.contrast;
    this.gradePass.uniforms.uSaturation.value = g.saturation;
    this.gradePass.uniforms.uWarm.value = g.warm;
    this.gradePass.uniforms.uCool.value = g.cool;

    // Optional real .hdr upgrade if user placed file in /public/assets/env/
    if (track.hdr) {
      try {
        const res = await fetch(track.hdr, { method: 'HEAD' });
        if (res.ok && res.headers.get('content-type')?.includes('text/html') === false) {
          this.rgbeLoader.load(
            track.hdr,
            (hdrTex) => {
              hdrTex.mapping = THREE.EquirectangularReflectionMapping;
              this._setEnvTexture(hdrTex);
              if (!this.arMode) this.scene.background = hdrTex;
            },
            undefined,
            () => {}
          );
        }
      } catch (_) {
        // Keep procedural softbox HDRI fallback
      }
    }
  }

  _setEnvTexture(tex) {
    const target = this.pmrem.fromEquirectangular(tex);
    if (this.envTarget) this.envTarget.dispose();
    this.envTarget = target;
    this.scene.environment = target.texture;
  }

  setARMode(enabled, track) {
    this.arMode = enabled;
    if (enabled) {
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
      if (this.scene.fog) this.scene.fog.density = track.fogDensity * 0.25;
    } else {
      this.scene.background = new THREE.Color(track.skyTop);
      if (this.scene.fog) this.scene.fog.density = track.fogDensity;
    }
  }

  applyQuality() {
    const q = Performance.config;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dpr));
    this.keyLight.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    if (this.keyLight.shadow.map) {
      this.keyLight.shadow.map.dispose();
      this.keyLight.shadow.map = null;
    }
    this.bloomPass.enabled = q.bloom;
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  render() {
    if (this.arMode) {
      // Direct renderer pass preserves transparent alpha over rear camera video
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  followLight(targetZ) {
    this.keyLight.position.set(18, 28, targetZ + 18);
    this.keyLight.target.position.set(0, 0, targetZ - 12);
    this.keyLight.target.updateMatrixWorld();
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    if (this.envTarget) this.envTarget.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
