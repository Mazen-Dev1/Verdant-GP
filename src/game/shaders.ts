import * as THREE from 'three';
import { BiomeSpec, ColorGradeId, WorldSurfaceType } from './types';

// =====================================================================
// 1. EROSION NOISE (Multi-octave ridged fBM + hydraulic gully shaping)
// =====================================================================
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/**
 * Derivative-weighted ridged fBM approximating hydraulic/thermal erosion:
 * steep slopes carve sharp alpine gullies while ridge spines remain crisp.
 */
export function sampleErosionNoise(x: number, z: number): number {
  let sum = 0;
  let amp = 0.56;
  let freq = 0.0092;
  let weight = 1.0;
  let dxAcc = 0;
  let dzAcc = 0;
  const eps = 0.35;

  for (let i = 0; i < 6; i++) {
    const px = x * freq;
    const pz = z * freq;
    const n = valueNoise2D(px, pz);
    const nx = valueNoise2D(px + eps * freq * 12, pz);
    const nz = valueNoise2D(px, pz + eps * freq * 12);

    const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
    const sharpened = ridge * ridge;

    const gx = (nx - n) * 4.8;
    const gz = (nz - n) * 4.8;
    dxAcc += gx;
    dzAcc += gz;
    const erosionMask = 1.0 / (1.0 + (dxAcc * dxAcc + dzAcc * dzAcc) * 0.9);

    const signal = sharpened * weight * (0.42 + 0.58 * erosionMask);
    sum += signal * amp;
    weight = Math.max(0.2, Math.min(1.0, signal * 1.7));

    const rx = x * 0.8 - z * 0.6;
    const rz = x * 0.6 + z * 0.8;
    x = rx + 31.7;
    z = rz - 17.3;
    freq *= 2.08;
    amp *= 0.48;
  }

  return sum;
}

/**
 * High-resolution procedural PBR mountain maps:
 * - Albedo detail (rock strata, mineral grain, crevice AO)
 * - Linear roughness map (damp crevices vs matte granite)
 * - Sobel-derived tangent-space normal map for crisp raking-sun relief
 */
export function createMountainPBRMaps(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 512;
  const heightField = new Float32Array(size * size);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const nCtx = normCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const wy = y / size;
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const wx = x / size;

      // Tileable multi-octave alpine granite/limestone fBM + warped strata
      const px = wx * 12;
      const py = wy * 12;
      const warp =
        Math.sin(wx * Math.PI * 2 * 2 + wy * Math.PI * 2) * 0.45 +
        Math.cos(wy * Math.PI * 2 * 3 - wx * Math.PI * 2 * 2) * 0.25;

      const strata =
        Math.sin((wy * 10.0 + warp) * Math.PI * 2) * 0.28 +
        Math.sin((wy * 26.0 + warp * 1.4) * Math.PI * 2) * 0.16 +
        Math.sin((wy * 52.0 - warp * 0.8) * Math.PI * 2) * 0.08;

      // Vertical water-carved erosion fissures / couloirs
      const fissure = Math.abs(
        Math.sin((wx * 14.0 + Math.sin(wy * Math.PI * 2 * 4) * 0.35) * Math.PI * 2)
      );
      const gully = Math.pow(fissure, 0.55) * 0.32 - 0.18;

      // Multi-scale rock grain (value noise)
      const n1 = valueNoise2D(px, py) - 0.5;
      const n2 = valueNoise2D(px * 2.5 + 17.3, py * 2.5 + 9.1) - 0.5;
      const n3 = valueNoise2D(px * 5.0 + 41.2, py * 5.0 + 23.7) - 0.5;
      const grit = (hash2(x, y) - 0.5) * 0.16;
      const rockNoise = n1 * 0.52 + n2 * 0.30 + n3 * 0.18 + grit;

      const h = Math.max(0, Math.min(1, 0.5 + strata * 0.42 + gully * 0.52 + rockNoise * 0.48));
      heightField[idx] = h;

      // Rich crevice ambient occlusion + subtle warm/cool mineral variation
      const ao = 0.52 + h * 0.56;
      const mineral = n2 * 24 + (strata > 0 ? 10 : -6);
      const pi = idx * 4;
      aImg.data[pi] = Math.max(0, Math.min(255, Math.floor(204 * ao + mineral)));
      aImg.data[pi + 1] = Math.max(0, Math.min(255, Math.floor(202 * ao + mineral * 0.55)));
      aImg.data[pi + 2] = Math.max(0, Math.min(255, Math.floor(200 * ao - mineral * 0.4)));
      aImg.data[pi + 3] = 255;

      // Matte natural rock roughness (slightly smoother only inside deep damp fissures)
      const rough = Math.max(175, Math.min(252, Math.floor(242 - (1.0 - h) * 44)));
      rImg.data[pi] = rough;
      rImg.data[pi + 1] = rough;
      rImg.data[pi + 2] = rough;
      rImg.data[pi + 3] = 255;
    }
  }

  // Deep Sobel normal relief so raking sunlight sculpts jagged ridges & cliff ledges
  const strength = 5.6;
  for (let y = 0; y < size; y++) {
    const yUp = (y - 1 + size) % size;
    const yDn = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xLt = (x - 1 + size) % size;
      const xRt = (x + 1) % size;

      const dX = (heightField[y * size + xRt] - heightField[y * size + xLt]) * strength;
      const dY = (heightField[yDn * size + x] - heightField[yUp * size + x]) * strength;
      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + 1);

      const pi = (y * size + x) * 4;
      nImg.data[pi] = Math.floor((-dX * invLen * 0.5 + 0.5) * 255);
      nImg.data[pi + 1] = Math.floor((-dY * invLen * 0.5 + 0.5) * 255);
      nImg.data[pi + 2] = Math.floor((invLen * 0.5 + 0.5) * 255);
      nImg.data[pi + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const configure = (tex: THREE.CanvasTexture, srgb: boolean) => {
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 28);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    return tex;
  };

  return {
    map: configure(new THREE.CanvasTexture(albedoCanvas), true),
    roughnessMap: configure(new THREE.CanvasTexture(roughCanvas), false),
    normalMap: configure(new THREE.CanvasTexture(normCanvas), false),
  };
}

/**
 * Procedural aerospace aluminum panel-line, rivet, weathering & micro-scratch maps.
 */
export function createJetSkinTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  aCtx.fillStyle = '#e8ecef';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#5a5a5a';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);

  const step = 64;
  for (let py = 0; py < size; py += step) {
    for (let px = 0; px < size; px += step) {
      const tone = hash2(px * 0.13, py * 0.17);
      const v = Math.floor(218 + tone * 30);
      aCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      aCtx.fillRect(px + 1, py + 1, step - 2, step - 2);

      const rv = Math.floor(62 + tone * 58);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(px + 1, py + 1, step - 2, step - 2);
    }
  }

  for (let i = 0; i < 480; i++) {
    const x = hash2(i, 3) * size;
    const y = hash2(i, 9) * size;
    const len = 18 + hash2(i, 15) * 68;
    aCtx.fillStyle = hash2(i, 21) > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(15,20,25,0.08)';
    aCtx.fillRect(x, y, len, 1.5);
  }

  aCtx.strokeStyle = 'rgba(18, 24, 30, 0.36)';
  aCtx.lineWidth = 1.4;
  bCtx.strokeStyle = '#323232';
  bCtx.lineWidth = 2;
  rCtx.strokeStyle = '#c0c0c0';
  rCtx.lineWidth = 2;

  for (let p = 0; p <= size; p += step) {
    aCtx.beginPath();
    aCtx.moveTo(p, 0);
    aCtx.lineTo(p, size);
    aCtx.moveTo(0, p);
    aCtx.lineTo(size, p);
    aCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(p, 0);
    bCtx.lineTo(p, size);
    bCtx.moveTo(0, p);
    bCtx.lineTo(size, p);
    bCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(p, 0);
    rCtx.lineTo(p, size);
    rCtx.moveTo(0, p);
    rCtx.lineTo(size, p);
    rCtx.stroke();

    bCtx.fillStyle = '#585858';
    for (let r = 8; r < size; r += 12) {
      bCtx.fillRect(p + 3, r, 2, 2);
      bCtx.fillRect(r, p + 3, 2, 2);
    }
  }

  const setup = (tex: THREE.CanvasTexture, srgb: boolean) => {
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    return tex;
  };

  return {
    map: setup(new THREE.CanvasTexture(aCanvas), true),
    roughnessMap: setup(new THREE.CanvasTexture(rCanvas), false),
    bumpMap: setup(new THREE.CanvasTexture(bCanvas), false),
  };
}

// =====================================================================
// 2. WATER DEPTH MAP + REAL-TIME PLANAR REFLECTION GERSTNER OCEAN SHADER
// =====================================================================
export function createWaterDepthTexture(
  sampleHeightAt: (x: number, z: number) => number,
  worldSize: number,
  resolution = 192
): THREE.DataTexture {
  const data = new Uint8Array(resolution * resolution * 4);
  const half = worldSize * 0.5;

  for (let iy = 0; iy < resolution; iy++) {
    const wz = ((iy + 0.5) / resolution) * worldSize - half;
    for (let ix = 0; ix < resolution; ix++) {
      const wx = ((ix + 0.5) / resolution) * worldSize - half;
      const h = sampleHeightAt(wx, wz);
      const norm = THREE.MathUtils.clamp((h + 12) / 24, 0, 1);
      const val = Math.round(norm * 255);
      const idx = (iy * resolution + ix) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, resolution, resolution, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createWaterShaderMaterial(
  biome: BiomeSpec,
  depthTex: THREE.Texture,
  worldSize = 840,
  ultraWater = true,
  ultraBoost = false
): THREE.ShaderMaterial {
  const sunDir = new THREE.Vector3(...biome.sunPos).normalize();
  const liquidMode =
    biome.surfaceType === 'lava'
      ? 1.0
      : biome.surfaceType === 'acid'
      ? 2.0
      : biome.surfaceType === 'ice'
      ? 3.0
      : biome.surfaceType === 'cyber'
      ? 4.0
      : 0.0;
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(biome.sunColor) },
      uDeepColor: { value: new THREE.Color(biome.waterDeep) },
      uShallowColor: { value: new THREE.Color(biome.waterShallow) },
      uSkyZenith: { value: new THREE.Color(biome.skyTop) },
      uSkyHorizon: { value: new THREE.Color(biome.skyHorizon) },
      uFoamColor: { value: new THREE.Color(biome.waterFoam) },
      uFogColor: { value: new THREE.Color(biome.fogColor) },
      uFogDensity: { value: biome.fogDensity },
      uDepthMap: { value: depthTex },
      uWorldSize: { value: worldSize },
      uUltraWater: { value: ultraWater ? 1.0 : 0.0 },
      uUltraBoost: { value: ultraBoost ? 1.0 : 0.0 },
      uLiquidMode: { value: liquidMode },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uUltraWater;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;
      varying float vFogDepth;

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(dot(p, vec2(0.082, 0.064)) + t * 1.38) * 0.68;
        w += sin(dot(p, vec2(-0.056, 0.118)) + t * 1.72) * 0.46;
        w += sin(dot(p, vec2(0.148, -0.095)) + t * 2.18) * 0.28;
        w += sin(dot(p, vec2(-0.205, -0.152)) + t * 2.86) * 0.16;
        if (uUltraWater > 0.5) {
          w += sin(dot(p, vec2(0.32, 0.21)) + t * 3.55) * 0.09;
          w += sin(dot(p, vec2(-0.44, 0.30)) + t * 4.35) * 0.05;
        }
        return w;
      }

      void main() {
        vec4 worldBase = modelMatrix * vec4(position, 1.0);
        float h = waveHeight(worldBase.xz, uTime);
        float eps = 0.5;
        float hx = waveHeight(worldBase.xz + vec2(eps, 0.0), uTime);
        float hz = waveHeight(worldBase.xz + vec2(0.0, eps), uTime);

        vec3 displaced = position;
        displaced.y += h;

        vec3 normal = normalize(vec3(h - hx, eps * 0.76, h - hz));
        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normal;
        vCrest = smoothstep(0.22, 1.24, h);

        vec4 mvPos = viewMatrix * wp;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uFoamColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform sampler2D uDepthMap;
      uniform float uWorldSize;
      uniform float uUltraWater;
      uniform float uUltraBoost;
      uniform float uLiquidMode;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;
      varying float vFogDepth;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float rippleFbm(vec2 p, int octs) {
        float v = 0.0;
        float a = 0.54;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          if (i >= octs) break;
          v += a * noise(p);
          p = rot * p * 2.08 + vec2(uTime * 0.44, -uTime * 0.34);
          a *= 0.48;
        }
        return v;
      }

      float causticsPattern(vec2 p, float t) {
        vec2 p1 = p * 0.38 + vec2(t * 0.30, -t * 0.22);
        vec2 p2 = p * 0.48 + vec2(-t * 0.25, t * 0.33);
        float c1 = abs(sin(p1.x + sin(p1.y * 1.45)) * cos(p1.y + cos(p1.x * 1.35)));
        float c2 = abs(sin(p2.x - cos(p2.y * 1.65)) * cos(p2.y + sin(p2.x * 1.55)));
        return pow(clamp(1.0 - min(c1, c2), 0.0, 1.0), 3.6);
      }

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 sunDir = normalize(uSunDir);

        vec2 depthUv = clamp((vWorldPos.xz / uWorldSize) + 0.5, 0.0, 1.0);
        float terrainH = texture2D(uDepthMap, depthUv).r * 24.0 - 12.0;
        float waterDepth = max(0.0, -terrainH);
        float shallowMask = exp(-waterDepth * 0.32);

        float distFade = 1.0 / (1.0 + vFogDepth * 0.0062);
        vec2 rp = vWorldPos.xz * 0.32;
        int octs = uUltraWater > 0.5 ? 4 : 2;
        float r0 = rippleFbm(rp, octs);
        float rx = rippleFbm(rp + vec2(0.18, 0.0), octs);
        float rz = rippleFbm(rp + vec2(0.0, 0.18), octs);
        vec2 capGrad = vec2(r0 - rx, r0 - rz) * 1.65;

        // Secondary & tertiary capillary micro-wave glints for Ultra Poly ocean realism
        if (uUltraWater > 0.5) {
          vec2 rp2 = vWorldPos.xz * 0.68 + vec2(-uTime * 0.52, uTime * 0.39);
          float g0 = noise(rp2);
          capGrad += vec2(g0 - noise(rp2 + vec2(0.24, 0.0)), g0 - noise(rp2 + vec2(0.0, 0.24))) * 0.92;
        }
        if (uUltraBoost > 0.5) {
          vec2 rp3 = vWorldPos.xz * 1.65 + vec2(uTime * 0.85, uTime * 0.62);
          float g1 = noise(rp3);
          capGrad += vec2(g1 - noise(rp3 + vec2(0.14, 0.0)), g1 - noise(rp3 + vec2(0.0, 0.14))) * 0.88 * distFade;
        }
        vec3 N = normalize(vNormal + vec3(capGrad.x, 0.0, capGrad.y) * distFade);

        // Crisp analytic sky-horizon Fresnel reflection with horizon haze blend
        float NoV = max(dot(viewDir, N), 0.0);
        float fresnel = 0.04 + 0.96 * pow(1.0 - NoV, 3.85);
        vec3 reflDir = reflect(-viewDir, N);
        float reflUp = clamp(reflDir.y, 0.0, 1.0);
        float sunReflDot = max(dot(reflDir, sunDir), 0.0);
        vec3 skyRefl = mix(uSkyHorizon * 1.05, uSkyZenith, pow(reflUp, 0.52));
        skyRefl += uSunColor * pow(sunReflDot, 14.0) * (uUltraBoost > 0.5 ? 0.82 : 0.68);
        // Soft reflected cloud wisps across ocean swells
        float rCloud = noise(reflDir.xz / (max(0.14, reflDir.y) + 0.2) * 1.6 + vec2(uTime * 0.015, 0.0));
        skyRefl = mix(skyRefl, uSkyHorizon * 1.2 + uSunColor * 0.18, smoothstep(0.54, 0.85, rCloud) * (uUltraBoost > 0.5 ? 0.38 : 0.30) * reflUp);

        // Beer-Lambert optical absorption with luminous sunlit shallow turquoise
        float absorb = exp(-waterDepth * 0.155);
        vec3 waterTint = mix(uDeepColor * 0.88, uShallowColor * (uUltraBoost > 0.5 ? 1.42 : 1.32), clamp(absorb * 0.92 + vCrest * 0.36, 0.0, 1.0));

        // Dual-layer shallow turquoise caustics
        if (uUltraWater > 0.5 && shallowMask > 0.04) {
          float caust = causticsPattern(vWorldPos.xz, uTime) * shallowMask * (0.52 + 0.48 * distFade);
          waterTint += uSunColor * vec3(0.52, 0.96, 1.0) * caust * (uUltraBoost > 0.5 ? 1.15 : 0.86);
        }

        // Subsurface emerald wave scattering
        float sss = pow(clamp(dot(viewDir, -sunDir + N * 0.45), 0.0, 1.0), 2.6) * (vCrest + 0.24);
        waterTint += uShallowColor * sss * (uUltraBoost > 0.5 ? 1.28 : 1.05);

        vec3 col = mix(waterTint, skyRefl * 1.1, clamp(fresnel * 0.94, 0.0, 0.95));

        // Crisp multi-lobe solar diamond glitter path + micro-glints
        vec3 H = normalize(sunDir + viewDir);
        float ndh = max(dot(N, H), 0.0);
        float diamondSpec = pow(ndh, 520.0);
        float microGlint = pow(ndh, 140.0) * (0.65 + 0.55 * noise(vWorldPos.xz * 2.4 + vec2(uTime * 1.4, -uTime * 1.1)));
        float ultraSparkle = uUltraBoost > 0.5
          ? pow(ndh, 240.0) * smoothstep(0.68, 0.95, noise(vWorldPos.xz * 4.5 + vec2(-uTime * 2.1, uTime * 1.7))) * 2.8
          : 0.0;
        float midSpec = pow(ndh, 52.0);
        float broadSpec = pow(ndh, 10.0);
        col += uSunColor * (diamondSpec * 3.8 + microGlint * 1.15 + ultraSparkle + midSpec * 0.72 + broadSpec * 0.2);

        // Wind whitecaps + animated shoreline wave-lap foam
        float fNoise = noise(vWorldPos.xz * 0.44 + vec2(uTime * 0.62, -uTime * 0.38));
        float fDetail = noise(vWorldPos.xz * 1.32 - vec2(uTime * 0.78, uTime * 0.46));
        float crestFoam = smoothstep(0.50, 0.84, vCrest * (0.64 + 0.52 * fNoise + 0.28 * fDetail)) * 0.68;

        float shoreWave = sin(waterDepth * 3.8 - uTime * 2.9 + fNoise * 4.4) * 0.5 + 0.5;
        float shoreBand = smoothstep(4.0, 0.1, waterDepth);
        float shoreFoam = shoreBand * (0.38 + 0.62 * shoreWave * smoothstep(0.30, 0.72, fDetail + 0.2));
        float edgeContact = smoothstep(0.95, 0.0, waterDepth) * 0.82;
        float totalFoam = clamp(max(crestFoam, max(shoreFoam * 0.9, edgeContact)), 0.0, 0.95);

        float litFoam = 0.84 + 0.16 * max(dot(N, sunDir), 0.0);
        col = mix(col, uFoamColor * litFoam, totalFoam);

        // Specialized World Mod Liquids: Lava (1), Toxic Acid (2), Arctic Ice (3), Cyber Grid (4)
        if (uLiquidMode > 0.5 && uLiquidMode < 1.5) {
          // 1: Molten Volcano Lava — dark basalt crust floating over glowing white-hot magma fissures
          vec2 lp = vWorldPos.xz * 0.09 + vec2(uTime * 0.07, -uTime * 0.045);
          float nA = noise(lp + vec2(sin(lp.y * 1.4), cos(lp.x * 1.3)) * 0.65);
          float nB = noise(lp * 2.4 - vec2(uTime * 0.11, uTime * 0.08));
          float ridge = 1.0 - abs(nA * 2.0 - 1.0);
          float magmaCrack = smoothstep(0.45, 0.94, ridge * 0.85 + nB * 0.35 + vCrest * 0.35);
          float heatCore = pow(magmaCrack, 2.2);
          float shoreMelt = smoothstep(5.5, 0.15, waterDepth) * 0.65;
          float totalHeat = clamp(max(magmaCrack, shoreMelt), 0.0, 1.0);
          vec3 crustCol = vec3(0.08, 0.03, 0.02) + vec3(0.05, 0.015, 0.01) * nB;
          vec3 moltenCol = mix(vec3(0.95, 0.16, 0.02), vec3(1.0, 0.86, 0.25), clamp(heatCore * 1.25 + shoreMelt * 0.5, 0.0, 1.0));
          col = mix(crustCol, moltenCol * 1.45, totalHeat);
        } else if (uLiquidMode > 1.5 && uLiquidMode < 2.5) {
          // 2: Toxic Chemical Acid — bubbling chartreuse/emerald chemical soup
          vec2 ap = vWorldPos.xz * 0.14 + vec2(-uTime * 0.09, uTime * 0.06);
          float a1 = noise(ap + vec2(noise(ap * 1.8), 0.0) * 0.8);
          float bubbles = pow(noise(vWorldPos.xz * 0.62 + vec2(uTime * 0.35, -uTime * 0.28)), 3.2);
          float vein = smoothstep(0.32, 0.86, a1 * 0.72 + vCrest * 0.42);
          float shoreAcid = smoothstep(5.0, 0.1, waterDepth) * 0.82;
          vec3 baseAcid = mix(vec3(0.04, 0.14, 0.04), vec3(0.28, 0.92, 0.14), vein);
          baseAcid += vec3(0.75, 1.0, 0.25) * clamp(bubbles * 1.6 + shoreAcid * 0.85, 0.0, 1.2);
          col = mix(baseAcid, col * 0.35 + baseAcid * 0.75, 0.38);
        } else if (uLiquidMode > 2.5 && uLiquidMode < 3.5) {
          // 3: Arctic Glacier Abyss — crystal ice floes + freezing azure shimmer
          float floeNoise = noise(vWorldPos.xz * 0.11 + vec2(uTime * 0.03, 0.0));
          float iceSheet = smoothstep(0.56, 0.78, floeNoise + shallowMask * 0.35);
          vec3 frostCol = vec3(0.86, 0.97, 1.0) * (0.88 + 0.12 * max(dot(N, sunDir), 0.0));
          col = mix(col, frostCol, iceSheet * 0.78);
        } else if (uLiquidMode > 3.5) {
          // 4: Cyber Neon Grid — dark obsidian mirror with electric cyan/magenta holographic laser grid
          vec2 gUv = abs(fract(vWorldPos.xz * 0.08) - 0.5);
          float line = min(gUv.x, gUv.y);
          float gridGlow = smoothstep(0.055, 0.0, line);
          float pulse = 0.7 + 0.3 * sin(uTime * 3.0 + vWorldPos.z * 0.04);
          vec3 laserCol = mix(vec3(0.1, 0.92, 1.0), vec3(0.96, 0.32, 0.84), vCrest);
          col = mix(vec3(0.02, 0.015, 0.06), col * 0.45, clamp(fresnel, 0.0, 0.75));
          col += laserCol * (gridGlow * 1.5 * pulse + shallowMask * 0.65);
        }

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = uLiquidMode > 0.5 && uLiquidMode < 2.5
          ? 0.98
          : mix(0.84, 0.98, clamp(waterDepth * 0.28 + fresnel * 0.4, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    fog: false,
  });
}

/**
 * Enhances PBR mountain MeshStandardMaterial with geological rock strata,
 * alpine snow OR volcanic magma cracks / chemical veins / cyber contours.
 */
export function enhanceTerrainMaterial(
  material: THREE.MeshStandardMaterial,
  ultraBoost = false,
  surfaceType: WorldSurfaceType = 'water'
): void {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wp = vTerrainWorldPos;
        float steepness = 1.0 - clamp(vTerrainWorldNorm.y, 0.0, 1.0);

        float warp = sin(wp.x * 0.045 + wp.z * 0.038) * 3.8 + sin(wp.x * 0.11 - wp.z * 0.09) * 1.4;
        float strataA = sin((wp.y + warp) * 0.55);
        float strataB = sin((wp.y + warp * 0.7) * 1.85);
        float strataC = sin((wp.y - warp * 0.5) * 4.4);
        float cliffBands = (strataA * 0.55 + strataB * 0.30 + strataC * 0.15);

        float gully = sin(wp.x * 0.24 + wp.z * 0.21 + sin(wp.y * 0.14) * 1.6);
        float microRock = sin(wp.x * 0.92 + wp.y * 1.15) * cos(wp.z * 0.88 - wp.y * 0.74);
        float microGranite = ${ultraBoost ? 'sin(wp.x * 3.1 + wp.z * 2.7) * cos(wp.y * 3.4 - wp.x * 1.9)' : '0.0'};

        ${
          surfaceType === 'lava'
            ? `
        // Dark volcanic basalt + scorched obsidian cliffs + glowing caldera magma fissures
        vec3 basaltDark = vec3(0.11, 0.08, 0.08);
        vec3 volcanicAsh = vec3(0.24, 0.16, 0.13);
        vec3 cliffColor = mix(basaltDark, volcanicAsh, smoothstep(-0.35, 0.65, cliffBands));
        cliffColor *= 0.85 + microRock * 0.14 + microGranite * 0.1;
        diffuseColor.rgb = mix(diffuseColor.rgb, cliffColor, 0.78);
        float lavaBase = 1.0 - smoothstep(0.2, 6.0, wp.y);
        float calderaGlow = smoothstep(46.0, 68.0, wp.y);
        float fissureGlow = smoothstep(0.62, 0.95, abs(sin(wp.x * 0.18 + wp.y * 0.12) * cos(wp.z * 0.17 - wp.y * 0.1))) * smoothstep(2.0, 40.0, wp.y);
        vec3 magmaGlowCol = vec3(1.0, 0.36, 0.04);
        diffuseColor.rgb = mix(diffuseColor.rgb, magmaGlowCol, clamp(lavaBase * 0.72 + calderaGlow * 0.82 + fissureGlow * 0.55, 0.0, 0.92));
        `
            : surfaceType === 'acid'
            ? `
        // Chemical Canyon: slate mineral walls + toxic yellow sulfur bands + neon acid veins
        vec3 toxicSlate = vec3(0.14, 0.18, 0.13);
        vec3 sulfurBand = vec3(0.45, 0.48, 0.18);
        vec3 cliffColor = mix(toxicSlate, sulfurBand, smoothstep(-0.2, 0.65, cliffBands));
        cliffColor *= 0.86 + microRock * 0.14 + microGranite * 0.1;
        diffuseColor.rgb = mix(diffuseColor.rgb, cliffColor, 0.76);
        float chemShore = 1.0 - smoothstep(0.2, 5.5, wp.y);
        float chemVein = smoothstep(0.64, 0.96, abs(sin(wp.x * 0.21 + wp.y * 0.16) * cos(wp.z * 0.19))) * smoothstep(2.0, 48.0, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.98, 0.18), clamp(chemShore * 0.75 + chemVein * 0.62, 0.0, 0.9));
        `
            : surfaceType === 'ice'
            ? `
        // Glacial ice faces + crisp blue facets + snow peaks
        vec3 iceBlue = vec3(0.28, 0.56, 0.76);
        vec3 frostWhite = vec3(0.88, 0.96, 1.0);
        vec3 cliffColor = mix(iceBlue, frostWhite, smoothstep(-0.3, 0.65, cliffBands));
        cliffColor *= 0.90 + microRock * 0.10 + microGranite * 0.08;
        diffuseColor.rgb = mix(diffuseColor.rgb, cliffColor, smoothstep(0.18, 0.62, steepness) * 0.82);
        float glacierCap = smoothstep(22.0, 48.0, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, frostWhite, glacierCap * 0.88);
        `
            : surfaceType === 'cyber'
            ? `
        // Obsidian cyber monolith peaks + glowing neon cyan/magenta altitude contours
        vec3 cyberObsidian = vec3(0.08, 0.06, 0.16);
        vec3 cyberViolet = vec3(0.22, 0.12, 0.42);
        diffuseColor.rgb = mix(cyberObsidian, cyberViolet, smoothstep(10.0, 56.0, wp.y));
        float contour = smoothstep(0.88, 0.99, abs(sin(wp.y * 0.75 + warp * 0.15)));
        vec3 neonEdge = mix(vec3(0.12, 0.92, 1.0), vec3(0.95, 0.35, 0.92), clamp(wp.y / 65.0, 0.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, neonEdge, contour * 0.88);
        `
            : `
        vec3 warmLimestone = vec3(0.76, 0.70, 0.61);
        vec3 coolGranite = vec3(0.42, 0.46, 0.50);
        vec3 cliffColor = mix(coolGranite, warmLimestone, smoothstep(-0.4, 0.65, cliffBands));
        cliffColor *= 0.88 + microRock * 0.12 + microGranite * 0.08 + gully * 0.08 * steepness;
        diffuseColor.rgb = mix(diffuseColor.rgb, cliffColor, smoothstep(0.22, 0.62, steepness) * 0.76);

        float wetMask = 1.0 - smoothstep(0.2, 4.2, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.48, 0.55, 0.58), wetMask * 0.78);

        float mossMask = smoothstep(0.66, 0.92, vTerrainWorldNorm.y) * smoothstep(2.4, 10.0, wp.y) * (1.0 - smoothstep(26.0, 44.0, wp.y));
        vec3 mossCol = mix(vec3(0.17, 0.35, 0.19), vec3(0.29, 0.45, 0.22), 0.5 + 0.5 * microRock);
        diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, mossMask * ${ultraBoost ? '0.80' : '0.72'});

        float northBias = clamp(-vTerrainWorldNorm.z * 0.5 + 0.5, 0.0, 1.0);
        float snowLine = 42.0 + warp * 1.1 - northBias * 8.5 + steepness * 26.0;
        float snowMask = smoothstep(snowLine - 4.0, snowLine + 7.0, wp.y);
        vec3 snowCol = mix(vec3(0.84, 0.89, 0.95), vec3(0.98, 0.99, 1.0), 0.5 + 0.5 * microRock);
        diffuseColor.rgb = mix(diffuseColor.rgb, snowCol, snowMask * 0.94);
        `
        }

        diffuseColor.rgb *= 1.0 - steepness * (${ultraBoost ? '0.28' : '0.24'} - 0.12 * max(0.0, gully));
        diffuseColor.rgb *= 0.95 + 0.07 * microRock + 0.05 * microGranite;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        ${
          surfaceType === 'lava'
            ? `
        float eBase = 1.0 - smoothstep(0.0, 5.2, vTerrainWorldPos.y);
        float ePeak = smoothstep(50.0, 68.0, vTerrainWorldPos.y);
        float eCrack = smoothstep(0.68, 0.96, abs(sin(vTerrainWorldPos.x * 0.18 + vTerrainWorldPos.y * 0.12) * cos(vTerrainWorldPos.z * 0.17 - vTerrainWorldPos.y * 0.1))) * smoothstep(2.0, 42.0, vTerrainWorldPos.y);
        totalEmissiveRadiance += vec3(1.0, 0.32, 0.04) * (eBase * 0.95 + ePeak * 1.15 + eCrack * 0.65);
        `
            : surfaceType === 'acid'
            ? `
        float cBase = 1.0 - smoothstep(0.0, 4.8, vTerrainWorldPos.y);
        float cVein = smoothstep(0.68, 0.97, abs(sin(vTerrainWorldPos.x * 0.21 + vTerrainWorldPos.y * 0.16) * cos(vTerrainWorldPos.z * 0.19))) * smoothstep(2.0, 48.0, vTerrainWorldPos.y);
        totalEmissiveRadiance += vec3(0.38, 1.0, 0.14) * (cBase * 0.85 + cVein * 0.72);
        `
            : surfaceType === 'cyber'
            ? `
        float nContour = smoothstep(0.90, 0.99, abs(sin(vTerrainWorldPos.y * 0.75)));
        totalEmissiveRadiance += mix(vec3(0.1, 0.88, 1.0), vec3(0.92, 0.28, 0.86), clamp(vTerrainWorldPos.y / 65.0, 0.0, 1.0)) * nContour * 0.85;
        `
            : ''
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float wetRough = 1.0 - smoothstep(0.0, 3.2, vTerrainWorldPos.y);
        roughnessFactor = mix(0.94, 0.44, wetRough * 0.68);`
      );
  };
  material.customProgramCacheKey = () =>
    `verdant_terrain_${surfaceType}_${ultraBoost ? 'ultra_v6' : 'std_v6'}`;
}

// =====================================================================
// 3. PHYSICAL ATMOSPHERE + DUAL-LAYER VOLUMETRIC CLOUDS + TWILIGHT STARS
// =====================================================================
export function createAtmosphereSkyMaterial(
  biome: BiomeSpec,
  ultraBoost = false
): THREE.ShaderMaterial {
  const sunDir = new THREE.Vector3(...biome.sunPos).normalize();
  const isNight =
    biome.id === 'dewy_dusk' || biome.id === 'cyber_neon' || biome.id === 'void_nebula';
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir },
      uZenithColor: { value: new THREE.Color(biome.skyTop) },
      uHorizonColor: { value: new THREE.Color(biome.skyHorizon) },
      uSunColor: { value: new THREE.Color(biome.sunColor) },
      uCloudTint: { value: new THREE.Color(biome.cloudTint) },
      uCloudShadow: { value: new THREE.Color(biome.cloudShadow) },
      uTime: { value: 0 },
      uNightStars: { value: isNight ? 1.0 : 0.0 },
      uUltraBoost: { value: ultraBoost ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudTint;
      uniform vec3 uCloudShadow;
      uniform float uTime;
      uniform float uNightStars;
      uniform float uUltraBoost;

      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 6; i++) {
          v += a * noise(p);
          p = m * p * 2.04 + vec2(11.3, 5.7);
          a *= 0.48;
        }
        return v;
      }

      float miePhase(float cosTheta, float g) {
        float g2 = g * g;
        return (1.0 - g2) / (4.0 * 3.14159 * pow(max(0.001, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
      }

      void main() {
        vec3 dir = normalize(vDir);
        vec3 sun = normalize(uSunDir);

        float up = clamp(dir.y, 0.0, 1.0);
        // Luminous Rayleigh optical-depth sky gradient
        float rayleigh = pow(1.0 - up, 2.05);
        vec3 brightZenith = mix(uZenithColor, uHorizonColor, 0.16);
        vec3 sky = mix(brightZenith, uHorizonColor, rayleigh);

        // Dual-lobe Mie forward scattering + crisp solar disc + luminous horizon band
        float sunCos = max(dot(dir, sun), 0.0);
        float mieWide = miePhase(sunCos, 0.60) * 0.52;
        float mieTight = miePhase(sunCos, 0.91) * 0.32;
        float sunDisc = smoothstep(0.9978, 0.9994, sunCos) * 3.4;
        float horizonGlow = pow(1.0 - up, 4.0) * pow(sunCos, 2.4) * 0.64;
        float horizonMist = pow(1.0 - up, 8.5) * 0.22;
        sky += uSunColor * (mieWide + mieTight + sunDisc + horizonGlow) + uHorizonColor * horizonMist;

        // Crisp twinkling stars & aurora ribbons for night / cosmic biomes
        if (uNightStars > 0.5 && dir.y > 0.05) {
          vec2 suv = floor(dir.xz / max(0.18, dir.y) * 145.0);
          float star = hash(suv);
          if (star > 0.9935) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 3.4 + star * 900.0);
            sky += vec3(0.86, 0.96, 1.0) * twinkle * smoothstep(0.05, 0.32, dir.y) * 1.45;
          }
          float auroraBand = sin(dir.x * 5.2 + uTime * 0.25 + sin(dir.z * 3.8) * 1.2) * 0.5 + 0.5;
          float auroraMask = smoothstep(0.12, 0.45, dir.y) * (1.0 - smoothstep(0.45, 0.85, dir.y));
          sky += mix(uSunColor, uHorizonColor, 0.5) * pow(auroraBand, 3.0) * auroraMask * 0.22;
        }

        // Bright sunlit coastal ocean bounce below horizon so aircraft bellies stay crisp & light
        if (dir.y < 0.0) {
          sky = mix(uHorizonColor, uHorizonColor * vec3(0.56, 0.82, 0.90), clamp(-dir.y * 2.8, 0.0, 1.0));
        }

        // Full 6-octave volumetric clouds with dual-offset light marching + wispy cirrus deck
        if (dir.y > 0.025) {
          vec2 uv = dir.xz / (dir.y + 0.14) * 1.1;
          vec2 drift = vec2(uTime * 0.011, uTime * 0.004);
          float baseShape = fbm(uv + drift);
          float detail = fbm(uv * 2.4 - drift * 1.5);
          float density = smoothstep(0.42, 0.80, baseShape * 0.74 + detail * 0.32);

          if (density > 0.01) {
            float s1 = fbm(uv + drift + sun.xz * 0.09);
            float s2 = fbm(uv + drift + sun.xz * 0.22);
            float optical = clamp((s1 * 0.65 + s2 * 0.35) * 1.35, 0.0, 1.0);
            float transmittance = exp(-optical * 2.1);

            vec3 shadowTone = mix(uCloudShadow, uHorizonColor * 0.76, 0.32);
            vec3 litTone = uCloudTint + uSunColor * 0.32;
            vec3 cloudCol = mix(shadowTone, litTone, clamp(transmittance * 1.38 + 0.12, 0.0, 1.0));

            float silverLining = pow(sunCos, 9.0) * (1.0 - density * 0.62) * (uUltraBoost > 0.5 ? 0.98 : 0.72);
            cloudCol += uSunColor * silverLining;

            float horizonFade = smoothstep(0.025, 0.22, dir.y);
            sky = mix(sky, cloudCol, density * horizonFade * (uUltraBoost > 0.5 ? 0.94 : 0.90));
          }

          // High wispy cirrus cloud streaks
          vec2 cUv = dir.xz / (dir.y + 0.28) * 2.6 + vec2(uTime * 0.007, -uTime * 0.003);
          float cirrus = smoothstep(0.60, 0.88, fbm(vec2(cUv.x * 2.2, cUv.y * 0.65)));
          sky = mix(sky, uCloudTint + uSunColor * 0.22, cirrus * smoothstep(0.10, 0.35, dir.y) * (uUltraBoost > 0.5 ? 0.36 : 0.28));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
}

/**
 * Generates an HDR-capable PMREM environment probe containing the active sky dome,
 * sun disc, distant canyon ridge silhouette band, and turquoise ocean bounce floor.
 */
export function createSkyEnvironmentMap(
  renderer: THREE.WebGLRenderer,
  biome: BiomeSpec
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Sky + clouds + ocean bounce sphere
  const domeGeo = new THREE.SphereGeometry(42, 32, 20);
  const domeMat = createAtmosphereSkyMaterial(biome);
  domeMat.uniforms.uTime.value = 18.0;
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  // Soft muted environment probe (prevents harsh shiny reflections on jets & rings)
  const ridgeGeo = new THREE.CylinderGeometry(36, 36, 5.0, 36, 1, true);
  const ridgeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.rockMid).lerp(new THREE.Color(biome.fogColor), 0.5),
    side: THREE.BackSide,
  });
  const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridge.position.y = -0.8;
  envScene.add(ridge);

  // Subtle muted ground/water bounce floor
  const seaGeo = new THREE.CircleGeometry(38, 28).rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.waterDeep).lerp(new THREE.Color(biome.waterShallow), 0.35),
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.y = -4.5;
  envScene.add(sea);

  // Gentle soft sun fill (no harsh blinding white glare hotspot!)
  const sunDir = new THREE.Vector3(...biome.sunPos).normalize();
  const sunBulbGeo = new THREE.SphereGeometry(2.6, 10, 8);
  const sunBulbMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.sunColor).multiplyScalar(0.55),
  });
  const sunBulb = new THREE.Mesh(sunBulbGeo, sunBulbMat);
  sunBulb.position.copy(sunDir).multiplyScalar(34);
  envScene.add(sunBulb);

  const rt = pmrem.fromScene(envScene, 0.08);
  domeGeo.dispose();
  domeMat.dispose();
  ridgeGeo.dispose();
  ridgeMat.dispose();
  seaGeo.dispose();
  seaMat.dispose();
  sunBulbGeo.dispose();
  sunBulbMat.dispose();
  pmrem.dispose();
  return rt;
}

/**
 * Soft Fresnel-feathered 3D volumetric cloud puff shader.
 */
export function createSoftCloudPuffMaterial(biome: BiomeSpec): THREE.ShaderMaterial {
  const sunDir = new THREE.Vector3(...biome.sunPos).normalize();
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir },
      uLitColor: { value: new THREE.Color(biome.cloudTint) },
      uShadowColor: { value: new THREE.Color(biome.cloudShadow) },
      uSunColor: { value: new THREE.Color(biome.sunColor) },
      uFogColor: { value: new THREE.Color(biome.fogColor) },
      uFogDensity: { value: biome.fogDensity },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uLitColor;
      uniform vec3 uShadowColor;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NoV = max(dot(N, V), 0.0);
        float alpha = pow(NoV, 1.8) * 0.65;
        float ndl = dot(N, normalize(uSunDir)) * 0.5 + 0.5;
        float rim = pow(1.0 - NoV, 2.2) * max(0.0, dot(-V, normalize(uSunDir)));
        vec3 col = mix(uShadowColor, uLitColor + uSunColor * 0.22, pow(ndl, 0.85));
        col += uSunColor * rim * 0.55;
        float fog = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fog, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
}

// =====================================================================
// 4. POST-PROCESSING: MOTION BLUR + COASTAL FILM COLOR GRADING
//    (Tone mapping is handled cleanly by WebGLRenderer ACESFilmicToneMapping)
// =====================================================================
export function getColorGradeParams(grade: ColorGradeId): {
  contrast: number;
  saturation: number;
  warmth: THREE.Vector3;
  shadowTint: THREE.Vector3;
  vignette: number;
} {
  if (grade === 'vivid') {
    return {
      contrast: 1.11,
      saturation: 1.24,
      warmth: new THREE.Vector3(1.06, 1.01, 0.95),
      shadowTint: new THREE.Vector3(0.95, 1.0, 1.06),
      vignette: 0.24,
    };
  }
  if (grade === 'warm') {
    return {
      contrast: 1.08,
      saturation: 1.12,
      warmth: new THREE.Vector3(1.09, 1.02, 0.9),
      shadowTint: new THREE.Vector3(1.01, 0.96, 0.93),
      vignette: 0.28,
    };
  }
  if (grade === 'natural') {
    return {
      contrast: 1.02,
      saturation: 1.0,
      warmth: new THREE.Vector3(1.0, 1.0, 1.0),
      shadowTint: new THREE.Vector3(1.0, 1.0, 1.0),
      vignette: 0.14,
    };
  }
  return {
    contrast: 1.13,
    saturation: 1.2,
    warmth: new THREE.Vector3(1.07, 1.02, 0.93),
    shadowTint: new THREE.Vector3(0.91, 0.98, 1.06),
    vignette: 0.28,
  };
}

export const MotionBlurGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uBlurStrength: { value: 0.0 },
    uTime: { value: 0.0 },
    uContrast: { value: 1.13 },
    uSaturation: { value: 1.2 },
    uWarmth: { value: new THREE.Vector3(1.07, 1.02, 0.93) },
    uShadowTint: { value: new THREE.Vector3(0.91, 0.98, 1.06) },
    uVignette: { value: 0.28 },
    uDangerPulse: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uBlurStrength;
    uniform float uTime;
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uWarmth;
    uniform vec3 uShadowTint;
    uniform float uVignette;
    uniform float uDangerPulse;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 center = vec2(0.5, 0.48);
      vec2 dir = vUv - center;
      float dist = length(dir);
      float edgeMask = smoothstep(0.14, 0.74, dist);
      vec2 stepUv = dir * uBlurStrength * edgeMask * 0.022;

      vec3 col;
      if (uBlurStrength > 0.006) {
        float ca = uBlurStrength * edgeMask * 0.0024;
        col.r = texture2D(tDiffuse, vUv - dir * ca).r * 0.30;
        col.g = texture2D(tDiffuse, vUv).g * 0.30;
        col.b = texture2D(tDiffuse, vUv + dir * ca).b * 0.30;

        col += texture2D(tDiffuse, vUv - stepUv * 1.0).rgb * 0.20;
        col += texture2D(tDiffuse, vUv - stepUv * 2.0).rgb * 0.16;
        col += texture2D(tDiffuse, vUv - stepUv * 3.2).rgb * 0.12;
        col += texture2D(tDiffuse, vUv + stepUv * 1.0).rgb * 0.12;
        col += texture2D(tDiffuse, vUv + stepUv * 2.2).rgb * 0.10;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      // Coastal split-tone film grade + gentle S-curve
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 gradeTint = mix(uShadowTint, uWarmth, smoothstep(0.12, 0.78, luma));
      col *= gradeTint;
      col = (col - 0.5) * uContrast + 0.5;
      col = clamp(col, 0.0, 1.0);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.18);

      // Vibrance-aware highlight protection + modern micro-bloom sheen
      float gradedLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float satBoost = mix(uSaturation, 1.0 + (uSaturation - 1.0) * 0.46, smoothstep(0.72, 1.0, gradedLuma));
      col = mix(vec3(gradedLuma), col, satBoost);
      float highlightGlow = smoothstep(0.76, 1.0, gradedLuma);
      col += col * highlightGlow * 0.055;

      // Subtle film grain (reduces sky gradient banding)
      float grain = (rand(vUv + fract(uTime)) - 0.5) * 0.011;
      col += grain;

      // Optical lens vignette + hazard/crash crimson pulse
      float vig = 1.0 - smoothstep(0.38, 0.96, dist) * uVignette;
      col *= vig;
      if (uDangerPulse > 0.005) {
        float edgeDanger = smoothstep(0.26, 0.86, dist) * uDangerPulse;
        col = mix(col, vec3(0.88, 0.11, 0.09), clamp(edgeDanger * 0.68, 0.0, 0.72));
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};
