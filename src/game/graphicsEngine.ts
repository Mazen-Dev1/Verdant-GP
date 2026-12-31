import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BiomeSpec, ColorGradeId, PolyModeId, ResolutionScaleId, ShadowQualityId } from './types';
import {
  createSkyEnvironmentMap,
  getColorGradeParams,
  MotionBlurGradeShader,
} from './shaders';

const _sunDir = new THREE.Vector3();

export interface RenderConfig {
  resolutionScale: ResolutionScaleId;
  shadowQuality: ShadowQualityId;
  bloomEnabled: boolean;
  motionBlur: boolean;
  polyMode: PolyModeId;
  ultraWater: boolean;
  colorGrading: ColorGradeId;
}

/**
 * Clean, high-FPS WebGL rendering pipeline:
 * - Native ACESFilmicToneMapping + sRGB output (crisp, natural highlights & zero double-gamma)
 * - Fast default EffectComposer (RenderPass -> half-res UnrealBloomPass -> MotionBlurGradeShader)
 * - Texel-snapped directional sun shadows (zero shadow swimming)
 * - Sky + canyon-ring + ocean-bounce PMREM environment probe for realistic aircraft reflections
 */
export class GraphicsEngine {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;
  public readonly isWebGL2: boolean;
  public readonly maxAnisotropy: number;

  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly rimLight: THREE.DirectionalLight;

  private container: HTMLElement;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;

  private skyEnvRT: THREE.WebGLRenderTarget | null = null;
  private activeBiome: BiomeSpec | null = null;
  private config: RenderConfig;

  constructor(container: HTMLElement, fov: number, config: RenderConfig) {
    this.container = container;
    this.config = { ...config };

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Prefer dedicated WebGL2 hardware-accelerated context for full modern PBR, MSAA & HalfFloat post-processing
    const canvas = document.createElement('canvas');
    let gl2: WebGL2RenderingContext | null = null;
    try {
      gl2 = canvas.getContext('webgl2', {
        alpha: false,
        antialias: !this.isSoftwareGl,
        depth: true,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      }) as WebGL2RenderingContext | null;
    } catch {
      gl2 = null;
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl2 ?? undefined,
      alpha: false,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.isWebGL2 = this.renderer.capabilities.isWebGL2;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.localClippingEnabled = false;
    this.renderer.setPixelRatio(this.computePixelRatio());
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && config.shadowQuality !== 'off';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(fov, width / height, 0.4, 1950);

    // 3-point outdoor canyon lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x7ec9ff, 0x1d5b54, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5dc, 3.15);
    this.sunLight.position.set(148, 102, -118);
    const shadowSize = config.shadowQuality === 'high' ? 2048 : 1024;
    this.sunLight.castShadow = !this.isSoftwareGl && config.shadowQuality !== 'off';
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 360;
    const d = 86;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0003;
    this.sunLight.shadow.normalBias = 0.045;
    this.sunLight.shadow.radius = 2.8;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xffe8c2, 1.18);
    this.rimLight.position.set(-125, 58, 125);
    this.scene.add(this.rimLight);

    // WebGL2 MSAA HalfFloat post-processing (2x MSAA on mobile tile GPUs, 4x MSAA on desktop)
    if (!this.isSoftwareGl) {
      const pr = this.computePixelRatio();
      const isCompactScreen = Math.min(window.innerWidth, window.innerHeight) < 720;
      const msaaSamples = this.isWebGL2 ? (isCompactScreen ? 2 : 4) : 0;
      const rt = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(width * pr)),
        Math.max(1, Math.floor(height * pr)),
        {
          type: THREE.HalfFloatType,
          samples: msaaSamples,
        }
      );
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(width, height);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.08,
        0.25,
        1.08
      );
      this.bloomPass.enabled = config.bloomEnabled;
      this.composer.addPass(this.bloomPass);

      this.gradePass = new ShaderPass(MotionBlurGradeShader);
      this.applyColorGrade(config.colorGrading);
      this.composer.addPass(this.gradePass);
    }
  }

  private computePixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    const dpr = window.devicePixelRatio || 1;
    if (this.config.resolutionScale === 'native') {
      return Math.min(dpr, 2);
    }
    return Math.max(0.65, Math.min(this.config.resolutionScale, dpr));
  }

  private shouldUsePostProcess(): boolean {
    return (
      this.composer !== null &&
      this.config.polyMode !== 'lowpoly' &&
      (this.config.bloomEnabled || this.config.motionBlur)
    );
  }

  /** Keep pixel sharpness untouched; performance scales through Poly modes instead of blurring pixels. */
  public reportFrameMs(_dtMs: number): void {
    // Intentionally preserve selected pixel clarity without lowering resolution.
  }

  public applyBiome(biome: BiomeSpec): void {
    this.activeBiome = biome;
    this.scene.background = new THREE.Color(biome.fogColor);
    this.scene.fog = new THREE.FogExp2(biome.fogColor, biome.fogDensity);
    this.renderer.toneMappingExposure = biome.exposure;

    if (this.skyEnvRT) {
      this.skyEnvRT.dispose();
      this.skyEnvRT = null;
    }
    this.skyEnvRT = createSkyEnvironmentMap(this.renderer, biome);
    this.scene.environment = this.skyEnvRT.texture;

    this.hemiLight.color.setHex(biome.hemiSky);
    this.hemiLight.groundColor.setHex(biome.hemiGround);
    this.hemiLight.intensity = biome.hemiIntensity;

    this.sunLight.color.setHex(biome.sunColor);
    this.sunLight.intensity = biome.sunIntensity;
    this.rimLight.color.setHex(biome.rimColor);
    this.rimLight.intensity = biome.rimIntensity;
  }

  public applyConfig(next: RenderConfig): void {
    this.config = { ...next };
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const pr = this.computePixelRatio();

    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = next.bloomEnabled;
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(width / 2)),
        Math.max(1, Math.floor(height / 2))
      );
    }

    const shadowsOn = !this.isSoftwareGl && next.shadowQuality !== 'off';
    const wantMap = next.shadowQuality === 'high' ? 2048 : 1024;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.sunLight.castShadow = shadowsOn;
    if (this.sunLight.shadow.mapSize.width !== wantMap) {
      this.sunLight.shadow.mapSize.set(wantMap, wantMap);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.applyColorGrade(next.colorGrading);
  }

  public applyColorGrade(grade: ColorGradeId): void {
    if (!this.gradePass) return;
    const p = getColorGradeParams(grade);
    this.gradePass.uniforms.uContrast.value = p.contrast;
    this.gradePass.uniforms.uSaturation.value = p.saturation;
    this.gradePass.uniforms.uWarmth.value.copy(p.warmth);
    this.gradePass.uniforms.uShadowTint.value.copy(p.shadowTint);
    this.gradePass.uniforms.uVignette.value = p.vignette;
  }

  public updatePostUniforms(simTime: number, blurStrength: number, dangerPulse: number): void {
    if (!this.gradePass) return;
    this.gradePass.uniforms.uTime.value = simTime;
    this.gradePass.uniforms.uBlurStrength.value = blurStrength;
    this.gradePass.uniforms.uDangerPulse.value = dangerPulse;
  }

  public alignSunLight(target: THREE.Vector3): void {
    if (!this.activeBiome) return;
    _sunDir.set(...this.activeBiome.sunPos).normalize();
    const mapSize = Math.max(256, this.sunLight.shadow.mapSize.width);
    const frustumWorldWidth = 172;
    const texelSize = frustumWorldWidth / mapSize;
    const snapX = Math.round(target.x / texelSize) * texelSize;
    const snapY = Math.round(target.y / texelSize) * texelSize;
    const snapZ = Math.round(target.z / texelSize) * texelSize;

    this.sunLight.target.position.set(snapX, snapY, snapZ);
    this.sunLight.position.set(
      snapX + _sunDir.x * 165,
      snapY + _sunDir.y * 165,
      snapZ + _sunDir.z * 165
    );
    this.sunLight.target.updateMatrixWorld();
  }

  public resize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const pr = this.computePixelRatio();

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(width / 2)),
        Math.max(1, Math.floor(height / 2))
      );
    }
  }

  public prewarm(): void {
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public render(_waterMesh?: THREE.Mesh | null, _waterMat?: THREE.ShaderMaterial | null): void {
    if (this.shouldUsePostProcess() && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public dispose(): void {
    if (this.skyEnvRT) {
      this.skyEnvRT.dispose();
      this.skyEnvRT = null;
    }
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
