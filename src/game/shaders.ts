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
 * Quintic Hermite value noise returning [value, dValue/dx, dValue/dz] analytically
 * (zero finite-difference jitter, smooth C2 slopes for true hydraulic erosion flow vectors).
 */
function valueNoiseDeriv2D(x: number, z: number): [number, number, number] {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const dux = 30 * fx * fx * (fx * (fx - 2) + 1);
  const duz = 30 * fz * fz * (fz * (fz - 2) + 1);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  const k1 = b - a;
  const k2 = c - a;
  const k3 = a - b - c + d;

  return [
    a + k1 * ux + k2 * uz + k3 * ux * uz,
    dux * (k1 + k3 * uz),
    duz * (k2 + k3 * ux),
  ];
}

/**
 * Computes a branching dendritic erosion-channel cell wave oriented strictly
 * perpendicular to the local downhill terrain gradient (Clay John / RuneVision style).
 */
function directionalErosionWave(
  x: number,
  z: number,
  flowX: number,
  flowZ: number,
  freq: number,
  seed: number
): [number, number] {
  // Perpendicular to downhill gradient = contour direction where gullies oscillate
  const u = (x * -flowZ + z * flowX) * freq + seed;
  const v = (x * flowX + z * flowZ) * freq * 0.42;
  const [warp, dwx, dwz] = valueNoiseDeriv2D(x * freq * 0.55 + seed, z * freq * 0.55 - seed);
  const phase = u * Math.PI + (warp - 0.5) * 3.1 + Math.sin(v * 1.45) * 0.45;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  // Crisp V-shaped carved ravine cross-section (sharp trough, rounded ridge shoulder)
  const ridge = Math.abs(s);
  const gully = 1.0 - Math.pow(ridge, 0.72);
  // Return [carveDepth (0..1), ridgeShoulder (-1..1)]
  return [gully, c * (0.6 + 0.4 * Math.abs(dwx - dwz))];
}

export interface ErosionSample {
  /** Final eroded elevation factor (roughly 0..1.18) */
  height: number;
  /** Carved hydraulic rainwater gully depth (0..1) */
  gully: number;
  /** Exposed wind-scoured sharp ridge spine mask (0..1) */
  ridge: number;
  /** Alluvial scree/sediment fan deposition mask (0..1) */
  deposit: number;
}

/**
 * True Analytical-Gradient Hydraulic & Thermal Erosion Noise:
 * 1) Builds domain-warped tectonic massifs with exact analytical slope gradients (dx, dz).
 * 2) Carves multi-octave dendritic rainwater gullies rotated strictly downhill along (dx, dz).
 * 3) Computes exposed ridge arête spines & concave lower-slope alluvial sediment fans.
 */
export function sampleErosionData(x: number, z: number): ErosionSample {
  // Tectonic domain warp for organic curved alpine mountain chains
  const [wxRaw] = valueNoiseDeriv2D(x * 0.0042 + 13.7, z * 0.0042 - 7.3);
  const [wzRaw] = valueNoiseDeriv2D(x * 0.0042 - 21.4, z * 0.0042 + 19.1);
  let sx = x + (wxRaw - 0.5) * 68.0;
  let sz = z + (wzRaw - 0.5) * 68.0;

  // Primary tectonic fold spine (aligns major mountain massifs into connected ridge arcs)
  const [spineRaw, spDx, spDz] = valueNoiseDeriv2D(sx * 0.0052 + 4.1, sz * 0.0052 - 3.6);
  const spineSign = spineRaw * 2.0 - 1.0 >= 0 ? -1 : 1;
  const spineAbs = 1.0 - Math.abs(spineRaw * 2.0 - 1.0);
  const spineFold = Math.pow(spineAbs, 1.48);
  const spineDerivScale = 1.48 * Math.pow(Math.max(0.001, spineAbs), 0.48) * 2.0 * 0.0052 * spineSign;

  let hSum = 0;
  let gxAcc = spDx * spineDerivScale * 0.26;
  let gzAcc = spDz * spineDerivScale * 0.26;
  let amp = 0.58;
  let freq = 0.0094;
  let weight = 1.0;

  // Accumulate 5 octaves of derivative-weighted ridged tectonic elevation
  for (let i = 0; i < 5; i++) {
    const px = sx * freq;
    const pz = sz * freq;
    const [n, dnx, dnz] = valueNoiseDeriv2D(px, pz);

    const centered = n * 2.0 - 1.0;
    const rawRidge = 1.0 - Math.abs(centered);
    const sign = centered >= 0 ? -1 : 1;
    const pExp = i < 3 ? 1.82 : 1.95;
    const facet = Math.pow(Math.max(0, rawRidge), pExp);
    const dFacet = pExp * Math.pow(Math.max(0.001, rawRidge), pExp - 1) * 2.0 * sign * freq;

    const gradMagSq = gxAcc * gxAcc + gzAcc * gzAcc;
    const erosionDamper = 1.0 / (1.0 + gradMagSq * 145.0);

    const signal = facet * weight * (0.38 + 0.62 * erosionDamper);
    hSum += signal * amp;

    // Accumulate exact analytical downhill gradient vector (scaled into world units)
    const gScale = amp * weight * (0.38 + 0.62 * erosionDamper);
    gxAcc += dnx * dFacet * gScale;
    gzAcc += dnz * dFacet * gScale;

    weight = Math.max(0.2, Math.min(1.0, signal * 1.8));

    const rx = sx * 0.8 - sz * 0.6;
    const rz = sx * 0.6 + sz * 0.8;
    sx = rx + 31.7;
    sz = rz - 17.3;
    freq *= 2.1;
    amp *= 0.49;
  }

  const baseHeight = Math.max(0, Math.min(1.18, hSum * 0.88 + spineFold * 0.24));

  // Analytical slope magnitude & normalized downhill drainage vector
  const slopeMag = Math.hypot(gxAcc, gzAcc);
  const hasSlope = slopeMag > 1e-4;
  const flowX = hasSlope ? -gxAcc / slopeMag : 0.707;
  const flowZ = hasSlope ? -gzAcc / slopeMag : 0.707;

  // Mask so erosion gullies carve strongly on steep flanks (0.14..0.85) without shredding flat valleys or peak tips
  const slopeMask = Math.min(1, Math.max(0, (slopeMag - 0.0012) / 0.0068));
  const midAltMask =
    Math.min(1, Math.max(0, (baseHeight - 0.14) / 0.24)) *
    (1.0 - 0.35 * Math.min(1, Math.max(0, (baseHeight - 0.82) / 0.32)));

  // 3-octave cascading dendritic rainwater erosion channels aligned strictly downhill!
  const [g1] = directionalErosionWave(x, z, flowX, flowZ, 0.021, 1.7);
  const [g2] = directionalErosionWave(x + 19.3, z - 11.7, flowX, flowZ, 0.044, 5.3);
  const [g3] = directionalErosionWave(x - 7.1, z + 27.4, flowX, flowZ, 0.088, 9.1);
  const combinedGully = g1 * 0.56 + g2 * 0.29 + g3 * 0.15;

  // Sharp V-cut carving strength (deeper inside primary chutes!)
  const carveStrength = slopeMask * midAltMask;
  const carveDepth = Math.pow(combinedGully, 1.25) * 0.135 * carveStrength;

  // Alluvial sediment deposition: washed debris accumulates on gentler concave lower slopes below ravines
  const depositMask =
    Math.min(1, Math.max(0, (0.34 - baseHeight) / 0.22)) *
    Math.min(1, Math.max(0, (baseHeight - 0.06) / 0.14)) *
    (1.0 - slopeMask * 0.65);
  const deposit = Math.min(1, Math.max(0, depositMask * (0.45 + g1 * 0.55)));

  // Exposed sharp ridge arête spines (high elevation + low gully carving + crest slope)
  const ridge = Math.min(
    1,
    Math.max(0, (baseHeight - 0.42) * 1.45 * (1.0 - combinedGully * 0.75))
  );

  // Combine erosion carving + sediment fan buildup + subtle sedimentary rock benching
  const eroded = Math.max(0, Math.min(1.18, baseHeight - carveDepth + deposit * 0.038));
  const terraceStep = eroded * 8.0;
  const stepFrac = terraceStep - Math.floor(terraceStep);
  const terraced =
    (Math.floor(terraceStep) + stepFrac * stepFrac * (3 - 2 * stepFrac)) / 8.0;
  const benchBlend = eroded > 0.22 && eroded < 0.74 ? 0.18 * (1.0 - combinedGully * 0.5) : 0.05;

  return {
    height: eroded * (1 - benchBlend) + terraced * benchBlend,
    gully: Math.min(1, Math.max(0, combinedGully * carveStrength)),
    ridge,
    deposit,
  };
}

/**
 * Convenience scalar accessor matching the eroded mountain elevation field everywhere in the game.
 */
export function sampleErosionNoise(x: number, z: number): number {
  return sampleErosionData(x, z).height;
}

/**
 * High-resolution tileable cellular Voronoi distance edge for realistic angular rock cleavage planes.
 */
function tileableRockFracture(wx: number, wy: number, cells: number): number {
  const gx = wx * cells;
  const gy = wy * cells;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let f1 = 99;
  let f2 = 99;

  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = (ix + ox + cells) % cells;
      const cy = (iy + oy + cells) % cells;
      const jx = hash2(cx * 1.73 + 3.1, cy * 2.17 + 7.9);
      const jy = hash2(cx * 2.91 + 11.3, cy * 1.41 + 5.7);
      const dx = ix + ox + jx - gx;
      const dy = iy + oy + jy - gy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) {
        f2 = f1;
        f1 = d;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return Math.min(1, (f2 - f1) * 1.85);
}

/**
 * High-resolution procedural PBR mountain maps:
 * - Albedo detail (fractured granite planes, mineral strata, crevice AO)
 * - Linear roughness map (wet fissure sheen vs matte crystalline granite)
 * - Sobel-derived tangent-space normal map for crisp raking-sun angular relief
 * - Linear AO map for recessed fracture joints
 */
export function createMountainPBRMaps(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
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

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const oCtx = aoCanvas.getContext('2d')!;
  const oImg = oCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const wy = y / size;
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const wx = x / size;

      // Angular cellular rock fracture cleavage planes (tileable!)
      const fracBig = tileableRockFracture(wx, wy, 7);
      const fracMid = tileableRockFracture(wx, wy, 14);
      const crackMask = Math.min(fracBig, 0.55 + fracMid * 0.45);

      // Slightly tilted sedimentary bedding strata planes
      const warp =
        Math.sin(wx * Math.PI * 2 * 2 + wy * Math.PI * 2) * 0.35 +
        Math.cos(wy * Math.PI * 2 * 3 - wx * Math.PI * 2 * 2) * 0.22;
      const tiltedY = wy + wx * 0.14;
      const strata =
        Math.sin((tiltedY * 11.0 + warp) * Math.PI * 2) * 0.32 +
        Math.sin((tiltedY * 27.0 + warp * 1.4) * Math.PI * 2) * 0.17 +
        Math.sin((tiltedY * 54.0 - warp * 0.8) * Math.PI * 2) * 0.08;

      // Crisp vertical erosion chutes
      const fissure = Math.abs(
        Math.sin((wx * 12.0 + Math.sin(wy * Math.PI * 2 * 3) * 0.28) * Math.PI * 2)
      );
      const gully = Math.pow(fissure, 0.5) * 0.34 - 0.18;

      // Multi-scale mineral grain
      const px = wx * 12;
      const py = wy * 12;
      const n1 = valueNoise2D(px, py) - 0.5;
      const n2 = valueNoise2D(px * 2.6 + 17.3, py * 2.6 + 9.1) - 0.5;
      const n3 = valueNoise2D(px * 5.2 + 41.2, py * 5.2 + 23.7) - 0.5;
      const grit = (hash2(x, y) - 0.5) * 0.18;
      const rockNoise = n1 * 0.48 + n2 * 0.3 + n3 * 0.22 + grit;

      const h = Math.max(
        0,
        Math.min(1, 0.48 + (crackMask - 0.45) * 0.62 + strata * 0.34 + gully * 0.42 + rockNoise * 0.38)
      );
      heightField[idx] = h;

      // Crevice ambient occlusion deep in angular rock joints
      const ao = Math.max(0.28, Math.min(1.0, 0.44 + crackMask * 0.42 + h * 0.28));
      const mineral = n2 * 26 + (strata > 0 ? 12 : -8) + (fracBig < 0.12 ? -18 : 0);
      const pi = idx * 4;
      aImg.data[pi] = Math.max(0, Math.min(255, Math.floor(210 * ao + mineral)));
      aImg.data[pi + 1] = Math.max(0, Math.min(255, Math.floor(206 * ao + mineral * 0.52)));
      aImg.data[pi + 2] = Math.max(0, Math.min(255, Math.floor(202 * ao - mineral * 0.38)));
      aImg.data[pi + 3] = 255;

      // High-contrast roughness: matte granite (238–252) vs slightly damp crystal facets / fissures (168–205)
      const rough = Math.max(166, Math.min(252, Math.floor(245 - (1.0 - crackMask) * 46 - (1.0 - h) * 32)));
      rImg.data[pi] = rough;
      rImg.data[pi + 1] = rough;
      rImg.data[pi + 2] = rough;
      rImg.data[pi + 3] = 255;

      const aoByte = Math.round(ao * 255);
      oImg.data[pi] = aoByte;
      oImg.data[pi + 1] = aoByte;
      oImg.data[pi + 2] = aoByte;
      oImg.data[pi + 3] = 255;
    }
  }

  // Deep Sobel normal relief so raking sunlight carves sharp faceted rock planes
  const strength = 7.4;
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
  oCtx.putImageData(oImg, 0, 0);

  const configure = (tex: THREE.CanvasTexture, srgb: boolean) => {
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 24);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    return tex;
  };

  return {
    map: configure(new THREE.CanvasTexture(albedoCanvas), true),
    roughnessMap: configure(new THREE.CanvasTexture(roughCanvas), false),
    normalMap: configure(new THREE.CanvasTexture(normCanvas), false),
    aoMap: configure(new THREE.CanvasTexture(aoCanvas), false),
  };
}

/**
 * Procedural furrowed conifer/deciduous bark PBR texture maps (albedo, linear roughness, normal).
 */
export function createBarkPBRMaps(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 256;
  const hField = new Float32Array(size * size);

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const wy = y / size;
    for (let x = 0; x < size; x++) {
      const wx = x / size;
      const idx = y * size + x;

      const wobble = Math.sin(wy * Math.PI * 2 * 2 + wx * Math.PI * 2) * 0.14;
      const furrow =
        Math.sin((wx * 14.0 + wobble) * Math.PI * 2) * 0.45 +
        Math.sin((wx * 31.0 - wobble * 1.6) * Math.PI * 2) * 0.25;
      const flake = valueNoise2D(wx * 18.0, wy * 9.0) - 0.5;
      const grit = (hash2(x, y) - 0.5) * 0.16;
      const h = Math.max(0, Math.min(1, 0.5 + furrow * 0.42 + flake * 0.45 + grit));
      hField[idx] = h;

      const tone = 0.52 + h * 0.62;
      const pi = idx * 4;
      aImg.data[pi] = Math.max(0, Math.min(255, Math.floor(215 * tone)));
      aImg.data[pi + 1] = Math.max(0, Math.min(255, Math.floor(196 * tone)));
      aImg.data[pi + 2] = Math.max(0, Math.min(255, Math.floor(176 * tone)));
      aImg.data[pi + 3] = 255;

      const rv = Math.max(205, Math.min(254, Math.floor(248 - (1 - h) * 32)));
      rImg.data[pi] = rv;
      rImg.data[pi + 1] = rv;
      rImg.data[pi + 2] = rv;
      rImg.data[pi + 3] = 255;
    }
  }

  const strength = 4.6;
  for (let y = 0; y < size; y++) {
    const yUp = (y - 1 + size) % size;
    const yDn = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xLt = (x - 1 + size) % size;
      const xRt = (x + 1) % size;
      const dX = (hField[y * size + xRt] - hField[y * size + xLt]) * strength;
      const dY = (hField[yDn * size + x] - hField[yUp * size + x]) * strength;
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

  const setup = (tex: THREE.CanvasTexture, srgb: boolean) => {
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 3);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    return tex;
  };

  return {
    map: setup(new THREE.CanvasTexture(aCanvas), true),
    roughnessMap: setup(new THREE.CanvasTexture(rCanvas), false),
    normalMap: setup(new THREE.CanvasTexture(nCanvas), false),
  };
}

/**
 * High-resolution alpha-cutout procedural pine/spruce bough frond texture
 * with visible woody stem, sub-twigs, and dozens of crisp individual needles.
 * Uses neutral-white/light-green tones so instance colors tint naturally per biome.
 */
export function createPineFrondTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const drawNeedleFan = (
    ox: number,
    oy: number,
    dirAngle: number,
    len: number,
    width: number,
    bright: number
  ) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(dirAngle);
    const v = Math.floor(172 + bright * 72);
    const g = Math.min(255, Math.floor(v * 1.06));
    const r = Math.min(255, Math.floor(v * 0.88));
    const b = Math.min(255, Math.floor(v * 0.78));
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, `rgba(${Math.floor(r * 0.72)}, ${Math.floor(g * 0.76)}, ${Math.floor(b * 0.72)}, 1)`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(1, `rgba(${Math.min(255, r + 26)}, ${Math.min(255, g + 28)}, ${Math.min(255, b + 16)}, 0.96)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -width * 0.48);
    ctx.quadraticCurveTo(len * 0.55, -width * 0.65, len, 0);
    ctx.quadraticCurveTo(len * 0.55, width * 0.65, 0, width * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Central woody stem running from bottom (y=496) toward tip (y=28)
  ctx.strokeStyle = 'rgba(130, 108, 86, 0.96)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.98);
  ctx.quadraticCurveTo(size * 0.49, size * 0.52, size * 0.5, size * 0.08);
  ctx.stroke();

  // Staggered lateral pine bough sub-twigs with dense radiating individual needles
  const twigCount = 13;
  for (let i = 0; i < twigCount; i++) {
    const t = i / (twigCount - 1);
    const yBase = size * (0.91 - t * 0.76);
    const spanLen = (1.0 - t * 0.62) * (size * 0.41) + 28;

    for (const side of [-1, 1] as const) {
      const jitter = (hash2(i * 3.1, side * 5.7) - 0.5) * 0.14;
      const twigAngle = -Math.PI * 0.5 + side * (1.06 - t * 0.46 + jitter);
      const ex = size * 0.5 + Math.cos(twigAngle) * spanLen;
      const ey = yBase + Math.sin(twigAngle) * spanLen;

      // Woody sub-twig
      ctx.strokeStyle = 'rgba(142, 118, 92, 0.94)';
      ctx.lineWidth = Math.max(3, 7 - t * 4);
      ctx.beginPath();
      ctx.moveTo(size * 0.5, yBase);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Radiating individual needle clusters along each twig
      const nCount = Math.floor(14 - t * 5);
      for (let k = 0; k < nCount; k++) {
        const u = k / Math.max(1, nCount - 1);
        const px = size * 0.5 + (ex - size * 0.5) * u;
        const py = yBase + (ey - yBase) * u;
        const nLen = (34 + (1 - u * 0.42) * 32) * (0.78 + hash2(i + k, side + 9) * 0.38);
        const nWidth = 9.5 + hash2(k, i * 2) * 4.5;
        const bright = 0.25 + u * 0.55 + t * 0.2;
        drawNeedleFan(px, py, twigAngle - 0.68, nLen, nWidth, bright * 0.92);
        drawNeedleFan(px, py, twigAngle + 0.68, nLen, nWidth, bright);
        if (k % 2 === 0) {
          drawNeedleFan(px, py, twigAngle + (hash2(k * 7, i) - 0.5) * 0.25, nLen * 0.92, nWidth * 0.95, bright + 0.1);
        }
      }
    }
  }

  // Crisp radiating apical leader needles at very tip
  for (let a = -3; a <= 3; a++) {
    drawNeedleFan(size * 0.5, size * 0.11, -Math.PI * 0.5 + a * 0.26, 48 - Math.abs(a) * 4, 11, 0.92);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-resolution alpha-cutout broadleaf botanical foliage spray texture
 * with visible serrated ovate leaves, central midribs, and woody twigs.
 */
export function createBroadLeafTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const drawLeaf = (ox: number, oy: number, ang: number, len: number, width: number, bright: number) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(ang);
    const v = Math.floor(168 + bright * 78);
    const r = Math.min(255, Math.floor(v * 0.88));
    const g = Math.min(255, Math.floor(v * 1.07));
    const b = Math.min(255, Math.floor(v * 0.78));

    const grad = ctx.createLinearGradient(0, -width * 0.5, len, width * 0.5);
    grad.addColorStop(0, `rgba(${Math.floor(r * 0.74)}, ${Math.floor(g * 0.76)}, ${Math.floor(b * 0.7)}, 1)`);
    grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(1, `rgba(${Math.min(255, r + 24)}, ${Math.min(255, g + 26)}, ${Math.min(255, b + 14)}, 1)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.22, -width * 0.65, len * 0.68, -width * 0.58, len, 0);
    ctx.bezierCurveTo(len * 0.68, width * 0.58, len * 0.22, width * 0.65, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle crisp midrib vein
    ctx.strokeStyle = `rgba(${Math.min(255, r + 32)}, ${Math.min(255, g + 34)}, ${Math.min(255, b + 20)}, 0.55)`;
    ctx.lineWidth = Math.max(1.5, len * 0.032);
    ctx.beginPath();
    ctx.moveTo(len * 0.06, 0);
    ctx.lineTo(len * 0.88, 0);
    ctx.stroke();

    ctx.restore();
  };

  // Branching twig skeleton
  ctx.strokeStyle = 'rgba(130, 102, 74, 0.94)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.95);
  ctx.lineTo(size * 0.5, size * 0.42);
  ctx.moveTo(size * 0.5, size * 0.68);
  ctx.lineTo(size * 0.26, size * 0.45);
  ctx.moveTo(size * 0.5, size * 0.62);
  ctx.lineTo(size * 0.74, size * 0.4);
  ctx.stroke();

  // Layered rosette of 34 distinct individual botanical leaves with airy gaps
  const leafCount = 34;
  for (let i = 0; i < leafCount; i++) {
    const u = i / leafCount;
    const rad = Math.sqrt(hash2(i * 3.7, 1.9)) * (size * 0.34);
    const phi = hash2(i * 5.3, 8.1) * Math.PI * 2;
    const cx = size * 0.5 + Math.cos(phi) * rad;
    const cy = size * 0.48 + Math.sin(phi) * rad * 0.95;
    const ang = phi + (hash2(i, 4.2) - 0.5) * 0.9;
    const len = 62 + hash2(i * 2.1, 6.3) * 46;
    const wid = 34 + hash2(i * 4.4, 3.1) * 24;
    const bright = 0.25 + (1 - u) * 0.45 + hash2(i, 12.1) * 0.3;
    drawLeaf(cx, cy, ang, len, wid, Math.min(1, bright));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Injects realistic coherent world-space gusting wind physics + sunlit leaf translucency
 * into a PBR MeshStandardMaterial (works for both trunks and instanced foliage cards!).
 */
export function applyTreeWindShader(
  material: THREE.MeshStandardMaterial,
  options: {
    mode: 'trunk' | 'foliage';
    windDir: THREE.Vector2;
    windStrength: number;
    sunDir: THREE.Vector3;
    sunColor: THREE.ColorRepresentation;
    cacheKey: string;
  }
): void {
  const windDirNorm = options.windDir.clone().normalize();
  const sunCol = new THREE.Color(options.sunColor);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uWindDir = { value: windDirNorm };
    shader.uniforms.uWindStrength = { value: options.windStrength };
    shader.uniforms.uSunDir = { value: options.sunDir.clone().normalize() };
    shader.uniforms.uSunTransColor = { value: sunCol };
    material.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec2 uWindDir;
        uniform float uWindStrength;
        varying float vLeafTip;
        varying vec3 vFoliageWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 instOrigin = vec3(0.0);
        #ifdef USE_INSTANCING
          instOrigin = (modelMatrix * instanceMatrix[3]).xyz;
        #else
          instOrigin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float hNorm = clamp(position.y / 11.2, 0.0, 1.0);
        float bendFactor = hNorm * hNorm;
        float radialOut = length(position.xz);
        float gustPhase = dot(instOrigin.xz, uWindDir) * 0.032;
        float macroGust = 0.55 + 0.45 * sin(uTime * 1.15 - gustPhase + sin(uTime * 0.42 + instOrigin.z * 0.018) * 1.4);
        float treeSway = sin(uTime * 1.85 - gustPhase * 1.3 + instOrigin.x * 0.05) * macroGust;
        float leafFlex = ${
          options.mode === 'foliage'
            ? 'clamp(radialOut * 0.34, 0.12, 1.0) * (0.35 + 0.65 * clamp(uv.y, 0.0, 1.0))'
            : '0.0'
        };
        float flutter = ${
          options.mode === 'foliage'
            ? 'sin(uTime * 5.8 + instOrigin.x * 0.42 + position.x * 1.9 + position.y * 1.3) * 0.24 * leafFlex * uWindStrength'
            : '0.0'
        };
        float crossFlutter = ${
          options.mode === 'foliage'
            ? 'cos(uTime * 4.6 + instOrigin.z * 0.38 + position.z * 1.7) * 0.18 * leafFlex * uWindStrength'
            : '0.0'
        };
        vec2 perpDir = vec2(-uWindDir.y, uWindDir.x);
        vec2 pushXZ = uWindDir * ((treeSway * 0.92 + macroGust * 0.48) * bendFactor * uWindStrength + flutter)
                    + perpDir * (sin(uTime * 1.35 + gustPhase * 0.8) * 0.22 * bendFactor * uWindStrength + crossFlutter);
        vec3 worldWind = vec3(pushXZ.x, -length(pushXZ) * 0.18 * bendFactor, pushXZ.y);
        #ifdef USE_INSTANCING
          mat3 instM = mat3(instanceMatrix);
          float sx2 = max(0.001, dot(instM[0], instM[0]));
          float sy2 = max(0.001, dot(instM[1], instM[1]));
          float sz2 = max(0.001, dot(instM[2], instM[2]));
          transformed += vec3(
            dot(worldWind, instM[0]) / sx2,
            dot(worldWind, instM[1]) / sy2,
            dot(worldWind, instM[2]) / sz2
          );
        #else
          transformed += worldWind;
        #endif
        vLeafTip = leafFlex;
        vec4 fWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fWp = instanceMatrix * fWp;
        #endif
        vFoliageWorldPos = (modelMatrix * fWp).xyz;`
      );

    if (options.mode === 'foliage') {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uSunDir;
          uniform vec3 uSunTransColor;
          varying float vLeafTip;
          varying vec3 vFoliageWorldPos;`
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          // Subtle backlit chlorophyll translucency when sunlight shines through leaves
          vec3 fViewDir = normalize(cameraPosition - vFoliageWorldPos + vec3(0.0, 1e-4, 0.0));
          float backLit = pow(max(clamp(dot(fViewDir, -normalize(uSunDir)), 0.0, 1.0), 1e-4), 2.8);
          reflectedLight.directDiffuse += diffuseColor.rgb * uSunTransColor * backLit * (0.28 + 0.42 * vLeafTip);`
        );
    }
  };
  material.customProgramCacheKey = () => options.cacheKey;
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
      const norm = THREE.MathUtils.clamp((h + 16) / 28, 0, 1);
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

      // Adds one Trochoidal Gerstner wave component: accumulates displacement and analytical tangent/binormal derivatives
      void gerstnerWave(
        vec2 baseXZ,
        vec2 dir,
        float wavelength,
        float steepness,
        float speed,
        float t,
        inout vec3 disp,
        inout vec3 tangent,
        inout vec3 binormal,
        inout float crestAcc
      ) {
        vec2 d = normalize(dir);
        float k = 6.2831853 / wavelength;
        float amp = steepness / k;
        float phase = k * dot(d, baseXZ) + speed * t;
        float s = sin(phase);
        float c = cos(phase);

        disp.x += d.x * (amp * c);
        disp.y += amp * s;
        disp.z += d.y * (amp * c);

        // Analytical partial derivatives wrt base X (tangent) and base Z (binormal)
        float wa = steepness;
        tangent.x += -d.x * d.x * (wa * s);
        tangent.y += d.x * (wa * c);
        tangent.z += -d.x * d.y * (wa * s);

        binormal.x += -d.x * d.y * (wa * s);
        binormal.y += d.y * (wa * c);
        binormal.z += -d.y * d.y * (wa * s);

        crestAcc += smoothstep(0.18, 0.96, s) * amp;
      }

      void main() {
        vec4 worldBase = modelMatrix * vec4(position, 1.0);
        vec2 p = worldBase.xz;

        vec3 disp = vec3(0.0);
        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);
        float crestAcc = 0.0;

        // 4 primary rolling ocean swells (matched in engine.ts sampleWaveHeight)
        gerstnerWave(p, vec2(0.84, 0.54), 76.0, 0.095, 1.42, uTime, disp, tangent, binormal, crestAcc);
        gerstnerWave(p, vec2(-0.46, 0.89), 52.0, 0.085, 1.78, uTime, disp, tangent, binormal, crestAcc);
        gerstnerWave(p, vec2(0.78, -0.62), 34.0, 0.072, 2.24, uTime, disp, tangent, binormal, crestAcc);
        gerstnerWave(p, vec2(-0.81, -0.58), 23.0, 0.056, 2.86, uTime, disp, tangent, binormal, crestAcc);

        if (uUltraWater > 0.5) {
          // 2 cross-sea wind chop Gerstner wavelets for sharp faceted sunlit wave troughs
          gerstnerWave(p, vec2(0.32, 0.95), 14.5, 0.048, 3.65, uTime, disp, tangent, binormal, crestAcc);
          gerstnerWave(p, vec2(-0.92, 0.39), 10.2, 0.036, 4.45, uTime, disp, tangent, binormal, crestAcc);
        }

        vec3 displaced = position + disp;
        vec3 rawN = cross(binormal, tangent);
        vec3 normal = rawN / max(length(rawN), 1e-4);
        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normal;
        vCrest = clamp(smoothstep(0.35, 1.85, disp.y + crestAcc * 0.65), 0.0, 1.0);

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

      // Precision-safe hash for mobile/desktop WebGL2 (zero sin() precision banding at large world coords)
      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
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

      // Distance-filtered analytical ocean & capillary ripples (natural wave shimmer without moiré dots)
      vec2 capillaryGrad(vec2 p, float t, float dist, bool ultra, bool ultraBoost) {
        float midFade = exp(-dist * 0.0055);
        float fineFade = exp(-dist * 0.017);
        float microFade = exp(-dist * 0.032);
        vec2 g = vec2(0.0);

        float ph1 = p.x * 0.34 + p.y * 0.22 + t * 1.25;
        float ph2 = -p.x * 0.27 + p.y * 0.41 - t * 1.52;
        g += vec2(0.34, 0.22) * cos(ph1) * (0.20 * midFade);
        g += vec2(-0.27, 0.41) * cos(ph2) * (0.16 * midFade);

        if (ultra) {
          float ph3 = p.x * 0.72 - p.y * 0.54 + t * 2.05;
          float ph4 = p.x * 0.49 + p.y * 0.81 - t * 2.38;
          g += vec2(0.72, -0.54) * cos(ph3) * (0.075 * fineFade);
          g += vec2(0.49, 0.81) * cos(ph4) * (0.062 * fineFade);
        }
        if (ultraBoost) {
          float ph5 = p.x * 1.32 + p.y * 1.08 + t * 2.85;
          g += vec2(1.32, 1.08) * cos(ph5) * (0.028 * microFade);
        }
        return g;
      }

      // Organic non-grid water caustics (no regular checkerboard intersections)
      float causticsPattern(vec2 p, float t) {
        float nWarp = noise(p * 0.12 + vec2(t * 0.11, -t * 0.08)) * 2.2;
        float w1 = sin(p.x * 0.29 + p.y * 0.17 + nWarp + t * 0.92);
        float w2 = sin(-p.x * 0.21 + p.y * 0.33 - nWarp * 0.8 - t * 0.76);
        float w3 = sin(p.x * 0.14 - p.y * 0.26 + nWarp * 0.6 + t * 0.58);
        float ridge = 1.0 - abs(w1 * 0.45 + w2 * 0.35 + w3 * 0.20);
        return pow(max(clamp(ridge, 0.0, 1.0), 1e-4), 4.0);
      }

      void main() {
        vec3 viewVec = cameraPosition - vWorldPos;
        vec3 viewDir = viewVec / max(length(viewVec), 1e-4);
        vec3 sunDir = uSunDir / max(length(uSunDir), 1e-4);

        vec2 depthUv = clamp((vWorldPos.xz / uWorldSize) + 0.5, 0.0, 1.0);
        float terrainH = texture2D(uDepthMap, depthUv).r * 28.0 - 16.0;
        float waterDepth = max(0.0, -terrainH);
        float shallowMask = exp(-waterDepth * 0.28);

        float distFade = exp(-vFogDepth * 0.011);
        vec2 capGrad = capillaryGrad(vWorldPos.xz, uTime, vFogDepth, uUltraWater > 0.5, uUltraBoost > 0.5);
        vec3 nSum = vNormal + vec3(capGrad.x, 0.0, capGrad.y);
        vec3 N = nSum / max(length(nSum), 1e-4);

        // Realistic Schlick Fresnel reflection (clear window into grass/seabed, rich sky mirror at low angles)
        float NoV = clamp(dot(viewDir, N), 0.0, 1.0);
        float fresnel = 0.02 + 0.98 * pow(max(1.0 - NoV, 1e-4), 4.8);
        vec3 reflDir = reflect(-viewDir, N);
        float reflUp = clamp(reflDir.y, 0.0, 1.0);
        float sunReflDot = clamp(dot(reflDir, sunDir), 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon * 1.04, uSkyZenith, pow(max(reflUp, 1e-4), 0.52));
        skyRefl += uSunColor * pow(max(sunReflDot, 1e-4), 16.0) * (uUltraBoost > 0.5 ? 0.68 : 0.54);
        float rCloud = noise(reflDir.xz / (max(0.16, reflDir.y) + 0.22) * 1.45 + vec2(uTime * 0.014, 0.0));
        skyRefl = mix(skyRefl, uSkyHorizon * 1.16 + uSunColor * 0.14, smoothstep(0.54, 0.86, rCloud) * 0.28 * reflUp);

        // Luminous clear coastal Beer-Lambert water absorption so submerged sand & swaying seagrass look lifelike
        float absorb = exp(-waterDepth * 0.085);
        vec3 waterTint = mix(uDeepColor * 0.94, uShallowColor * (uUltraBoost > 0.5 ? 1.34 : 1.26), clamp(absorb * 0.92 + vCrest * 0.25, 0.0, 1.0));

        // Soft organic underwater light caustics shimmer
        if (uUltraWater > 0.5 && waterDepth > 0.08) {
          float caustMask = exp(-waterDepth * 0.11) * (0.25 + 0.75 * distFade);
          float caust = causticsPattern(vWorldPos.xz, uTime) * caustMask;
          waterTint += uSunColor * vec3(0.48, 0.94, 0.98) * caust * (uUltraBoost > 0.5 ? 0.48 : 0.36);
        }

        // Subsurface emerald wave crest glow
        float sss = pow(max(clamp(dot(viewDir, -sunDir + N * 0.45), 0.0, 1.0), 1e-4), 2.8) * (vCrest + 0.18);
        waterTint += uShallowColor * sss * (uUltraBoost > 0.5 ? 0.95 : 0.78);

        vec3 col = mix(waterTint, skyRefl * 1.04, clamp(fresnel * 0.84, 0.0, 0.88));

        // Distance-antialiased solar reflection path (silky satin glisten without speckled firefly dots)
        vec3 hSum = sunDir + viewDir;
        vec3 H = hSum / max(length(hSum), 1e-4);
        float ndh = clamp(dot(N, H), 0.0, 1.0);
        float specDist = clamp(vFogDepth * 0.011, 0.0, 1.0);
        float tightSpecPow = mix(150.0, 26.0, specDist);
        float tightSpec = pow(max(ndh, 1e-4), tightSpecPow) * mix(1.05, 0.38, specDist);
        float midSpec = pow(max(ndh, 1e-4), 32.0) * 0.42;
        col += uSunColor * (tightSpec + midSpec);

        // Wind whitecaps + soft organic shoreline wave-lap foam
        float fNoise = noise(vWorldPos.xz * 0.34 + vec2(uTime * 0.48, -uTime * 0.28));
        float fNoise2 = noise(vWorldPos.xz * 0.82 - vec2(uTime * 0.32, uTime * 0.24));
        float foamTex = fNoise * 0.65 + fNoise2 * 0.35;
        float crestFoam = smoothstep(0.58, 0.88, vCrest * (0.65 + 0.58 * foamTex)) * 0.58;

        float shoreWave = sin(waterDepth * 3.4 - uTime * 2.6 + foamTex * 4.5) * 0.5 + 0.5;
        float shoreBand = smoothstep(3.6, 0.08, waterDepth);
        float shoreFoam = shoreBand * (0.30 + 0.70 * shoreWave * smoothstep(0.28, 0.74, foamTex + 0.14));
        float edgeContact = smoothstep(0.85, 0.0, waterDepth) * (0.45 + 0.55 * foamTex) * 0.75;
        float totalFoam = clamp(max(crestFoam, max(shoreFoam * 0.84, edgeContact)), 0.0, 0.92);

        float litFoam = 0.86 + 0.14 * max(dot(N, sunDir), 0.0);
        col = mix(col, uFoamColor * litFoam, totalFoam);

        // Specialized World Mod Liquids: Lava (1), Toxic Acid (2), Arctic Ice (3), Cyber Grid (4)
        if (uLiquidMode > 0.5 && uLiquidMode < 1.5) {
          vec2 lp = vWorldPos.xz * 0.09 + vec2(uTime * 0.07, -uTime * 0.045);
          float nA = noise(lp + vec2(sin(lp.y * 1.4), cos(lp.x * 1.3)) * 0.65);
          float nB = noise(lp * 2.4 - vec2(uTime * 0.11, uTime * 0.08));
          float ridge = 1.0 - abs(nA * 2.0 - 1.0);
          float magmaCrack = smoothstep(0.45, 0.94, ridge * 0.85 + nB * 0.35 + vCrest * 0.35);
          float heatCore = pow(max(magmaCrack, 1e-4), 2.2);
          float shoreMelt = smoothstep(5.5, 0.15, waterDepth) * 0.65;
          float totalHeat = clamp(max(magmaCrack, shoreMelt), 0.0, 1.0);
          vec3 crustCol = vec3(0.08, 0.03, 0.02) + vec3(0.05, 0.015, 0.01) * nB;
          vec3 moltenCol = mix(vec3(0.95, 0.16, 0.02), vec3(1.0, 0.86, 0.25), clamp(heatCore * 1.25 + shoreMelt * 0.5, 0.0, 1.0));
          col = mix(crustCol, moltenCol * 1.45, totalHeat);
        } else if (uLiquidMode > 1.5 && uLiquidMode < 2.5) {
          vec2 ap = vWorldPos.xz * 0.14 + vec2(-uTime * 0.09, uTime * 0.06);
          float a1 = noise(ap + vec2(noise(ap * 1.8), 0.0) * 0.8);
          float bubbles = pow(max(noise(vWorldPos.xz * 0.62 + vec2(uTime * 0.35, -uTime * 0.28)), 1e-4), 3.2);
          float vein = smoothstep(0.32, 0.86, a1 * 0.72 + vCrest * 0.42);
          float shoreAcid = smoothstep(5.0, 0.1, waterDepth) * 0.82;
          vec3 baseAcid = mix(vec3(0.04, 0.14, 0.04), vec3(0.28, 0.92, 0.14), vein);
          baseAcid += vec3(0.75, 1.0, 0.25) * clamp(bubbles * 1.6 + shoreAcid * 0.85, 0.0, 1.2);
          col = mix(baseAcid, col * 0.35 + baseAcid * 0.75, 0.38);
        } else if (uLiquidMode > 2.5 && uLiquidMode < 3.5) {
          float floeNoise = noise(vWorldPos.xz * 0.11 + vec2(uTime * 0.03, 0.0));
          float iceSheet = smoothstep(0.56, 0.78, floeNoise + shallowMask * 0.35);
          vec3 frostCol = vec3(0.86, 0.97, 1.0) * (0.88 + 0.12 * max(dot(N, sunDir), 0.0));
          col = mix(col, frostCol, iceSheet * 0.78);
        } else if (uLiquidMode > 3.5) {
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

        float alpha;
        if (uLiquidMode > 0.5 && uLiquidMode < 2.5) {
          alpha = 0.98;
        } else if (uLiquidMode > 3.5) {
          alpha = mix(0.84, 0.97, clamp(fresnel * 0.65, 0.0, 1.0));
        } else if (uLiquidMode > 2.5) {
          alpha = mix(0.62, 0.90, clamp(waterDepth * 0.075 + fresnel * 0.45, 0.0, 1.0));
        } else {
          // Clear turquoise water: unmistakably visible from every menu & flight angle while keeping seabed & seagrass readable
          float depthAlpha = clamp(waterDepth * 0.026, 0.0, 0.34);
          float glanceAlpha = clamp(fresnel * 0.64, 0.0, 0.56);
          float specAlpha = clamp((tightSpec + midSpec) * 0.25, 0.0, 0.28);
          alpha = clamp(0.26 + depthAlpha + glanceAlpha + specAlpha, 0.26, 0.90);
          alpha = max(alpha, totalFoam * 0.95);
          alpha = mix(alpha, 0.96, clamp(fogFactor * 0.78, 0.0, 0.78));
        }
        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(8.0)), clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: biome.surfaceType !== 'water',
    fog: false,
  });
}

/**
 * Enhances PBR mountain MeshStandardMaterial with world-space triplanar PBR mapping
 * (eliminating vertical UV stretching on sheer cliff faces!), true angle-of-repose
 * alpine rock strata, scree talus aprons, crevice AO, and crisp wet shoreline roughness.
 */
export function enhanceTerrainMaterial(
  material: THREE.MeshStandardMaterial,
  ultraBoost = false,
  surfaceType: WorldSurfaceType = 'water'
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    material.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aErosion;
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;
        varying vec3 vErosion;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
        vErosion = aErosion;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;
        varying vec3 vErosion;
        vec3 triWeights(vec3 n) {
          vec3 w = pow(max(abs(n), vec3(1e-4)), vec3(4.5));
          return w / max(0.0001, w.x + w.y + w.z);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec3 tW = triWeights(vTerrainWorldNorm);
          float triScale = 0.0175;
          vec3 wpTri = vTerrainWorldPos * triScale;
          vec3 texX = texture2D(map, wpTri.zy).rgb;
          vec3 texY = texture2D(map, wpTri.xz).rgb;
          vec3 texZ = texture2D(map, wpTri.xy).rgb;
          vec3 triAlbedo = texX * tW.x + texY * tW.y + texZ * tW.z;
          // Second rotated macro octave prevents visible tiling across vast mountain walls
          float macroScale = 0.0046;
          vec3 macroCol = texture2D(map, vTerrainWorldPos.xz * macroScale + 0.37).rgb * tW.y
                        + texture2D(map, vTerrainWorldPos.zy * macroScale + 0.19).rgb * tW.x
                        + texture2D(map, vTerrainWorldPos.xy * macroScale + 0.61).rgb * tW.z;
          diffuseColor.rgb *= mix(triAlbedo, macroCol, 0.32);
        #endif`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wp = vTerrainWorldPos;
        vec3 wN = normalize(vTerrainWorldNorm);
        float slopeCos = clamp(wN.y, 0.0, 1.0);
        float steepness = 1.0 - slopeCos;

        // Geological tilted strata & fault fractures driven by real cliff angles
        float faultWarp = sin(wp.x * 0.036 + wp.z * 0.029) * 4.4 + sin(wp.x * 0.092 - wp.z * 0.081) * 1.9;
        float tiltedHeight = wp.y + wp.x * 0.11 - wp.z * 0.07 + faultWarp;
        float strataA = sin(tiltedHeight * 0.48);
        float strataB = sin(tiltedHeight * 1.65);
        float strataC = sin(tiltedHeight * 3.9);
        float cliffBands = strataA * 0.54 + strataB * 0.30 + strataC * 0.16;

        float gully = sin(wp.x * 0.21 + wp.z * 0.19 + sin(wp.y * 0.12) * 1.8);
        float microRock = sin(wp.x * 0.85 + wp.y * 1.08) * cos(wp.z * 0.82 - wp.y * 0.68);
        float microGranite = ${ultraBoost ? 'sin(wp.x * 2.9 + wp.z * 2.4) * cos(wp.y * 3.1 - wp.x * 1.7)' : '0.0'};

        // Real-world triplanar crevice rock detail darkening in steep gullies
        float rockAngleDark = smoothstep(0.22, 0.72, steepness);

        ${
          surfaceType === 'lava'
            ? `
        // Dark volcanic basalt + scorched obsidian cliffs + glowing caldera magma fissures
        vec3 basaltDark = vec3(0.09, 0.07, 0.07);
        vec3 volcanicAsh = vec3(0.24, 0.16, 0.12);
        vec3 cliffColor = mix(basaltDark, volcanicAsh, smoothstep(-0.35, 0.65, cliffBands));
        cliffColor *= 0.84 + microRock * 0.15 + microGranite * 0.1;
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
        vec3 iceBlue = vec3(0.26, 0.55, 0.78);
        vec3 frostWhite = vec3(0.90, 0.97, 1.0);
        vec3 cliffColor = mix(iceBlue, frostWhite, smoothstep(-0.3, 0.65, cliffBands));
        cliffColor *= 0.90 + microRock * 0.10 + microGranite * 0.08;
        diffuseColor.rgb = mix(diffuseColor.rgb, cliffColor, smoothstep(0.16, 0.58, steepness) * 0.84);
        float glacierCap = smoothstep(20.0, 48.0, wp.y + steepness * -14.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, frostWhite, glacierCap * 0.9);
        `
            : surfaceType === 'cyber'
            ? `
        // Obsidian cyber monolith peaks + glowing neon cyan/magenta altitude contours
        vec3 cyberObsidian = vec3(0.08, 0.06, 0.16);
        vec3 cyberViolet = vec3(0.22, 0.12, 0.42);
        diffuseColor.rgb = mix(cyberObsidian, cyberViolet, smoothstep(10.0, 56.0, wp.y));
        float contour = smoothstep(0.88, 0.99, abs(sin(wp.y * 0.75 + faultWarp * 0.15)));
        vec3 neonEdge = mix(vec3(0.12, 0.92, 1.0), vec3(0.95, 0.35, 0.92), clamp(wp.y / 65.0, 0.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, neonEdge, contour * 0.88);
        `
            : `
        // Authentic alpine granite, warm stratified limestone & fractured slate ledges
        vec3 warmLimestone = vec3(0.72, 0.66, 0.56);
        vec3 coolGranite = vec3(0.34, 0.39, 0.45);
        vec3 darkCrevice = vec3(0.15, 0.18, 0.22);
        float verticalCrack = abs(sin(wp.x * 0.21 + wp.z * 0.15 + faultWarp * 0.25) * cos(wp.z * 0.24 - wp.x * 0.13));
        vec3 cliffColor = mix(coolGranite, warmLimestone, smoothstep(-0.4, 0.62, cliffBands));
        cliffColor = mix(cliffColor, darkCrevice, smoothstep(0.62, 0.97, verticalCrack) * rockAngleDark * 0.58);
        cliffColor *= 0.85 + microRock * 0.15 + microGranite * 0.10 + gully * 0.12 * steepness;
        // Exposed fractured rock appears naturally on slopes steeper than ~28° (cos < 0.88)
        float rockMask = smoothstep(0.14, 0.42, steepness);
        diffuseColor.rgb = mix(diffuseColor.rgb, cliffColor, rockMask * 0.88);

        // Angular talus / scree gravel apron at base of sheer cliffs (angle of repose 20°–38°)
        float talusMask = smoothstep(0.14, 0.40, steepness) * (1.0 - smoothstep(0.55, 0.80, steepness)) * smoothstep(2.0, 9.0, wp.y) * (1.0 - smoothstep(18.0, 32.0, wp.y));
        vec3 talusCol = mix(vec3(0.45, 0.43, 0.38), vec3(0.61, 0.57, 0.49), 0.5 + 0.5 * microRock);
        diffuseColor.rgb = mix(diffuseColor.rgb, talusCol, talusMask * 0.56);

        // Wet darkened coastal rock collar near waterline
        float shoreWet = smoothstep(0.0, 0.6, wp.y) * (1.0 - smoothstep(1.2, 4.2, wp.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.56, 0.60, 0.59), shoreWet * 0.62);

        // Rich sunlit underwater seabed: warm organic sand waves → mixed river stones → lush seagrass floor + caustics
        float seabedMask = 1.0 - smoothstep(-0.25, 0.95, wp.y);
        if (seabedMask > 0.005) {
          float bedWarp = sin(wp.x * 0.11 + wp.z * 0.08) * 1.6 + sin(wp.z * 0.13 - wp.x * 0.09) * 1.1;
          float sandRipple = sin(wp.x * 0.42 + wp.z * 0.31 + bedWarp) * 0.5 + 0.5;
          float bedPatch = sin(wp.x * 0.068 + bedWarp * 0.4) * sin(wp.z * 0.074 - bedWarp * 0.35) * 0.5 + 0.5;
          float fineSilt = sin(wp.x * 0.53 - wp.z * 0.47 + bedWarp * 1.3) * 0.5 + 0.5;
          float shallowSandMask = smoothstep(-11.5, -1.0, wp.y);
          vec3 warmSand = mix(vec3(0.76, 0.66, 0.44), vec3(0.91, 0.83, 0.59), sandRipple * 0.58 + shallowSandMask * 0.42);
          vec3 pebbleBed = mix(vec3(0.45, 0.49, 0.40), vec3(0.60, 0.56, 0.45), fineSilt * 0.72);
          vec3 algaeMeadow = mix(vec3(0.18, 0.48, 0.26), vec3(0.28, 0.62, 0.32), bedPatch);
          vec3 seabedCol = mix(pebbleBed, warmSand, clamp(shallowSandMask * 0.72 + 0.28, 0.0, 1.0));
          seabedCol = mix(seabedCol, algaeMeadow, smoothstep(0.36, 0.82, bedPatch) * (0.34 + 0.34 * (1.0 - shallowSandMask)));
          float cw1 = sin(wp.x * 0.23 + wp.z * 0.16 + bedWarp * 0.6 + uTime * 0.82);
          float cw2 = sin(-wp.x * 0.18 + wp.z * 0.26 - bedWarp * 0.5 - uTime * 0.68);
          float bedCaustics = pow(max(clamp(1.0 - abs(cw1 * 0.55 + cw2 * 0.45), 0.0, 1.0), 1e-4), 3.6);
          seabedCol += vec3(0.34, 0.68, 0.64) * bedCaustics * (0.28 + 0.38 * shallowSandMask);
          diffuseColor.rgb = mix(diffuseColor.rgb, seabedCol, seabedMask * 0.96);
        }

        // Lush alpine moss & meadow grass on gentler ledges (< 36° slope) transitioning cleanly into rock
        float mossMask = smoothstep(0.66, 0.90, slopeCos) * smoothstep(2.0, 8.0, wp.y) * (1.0 - smoothstep(28.0, 46.0, wp.y));
        vec3 mossCol = mix(vec3(0.17, 0.37, 0.18), vec3(0.34, 0.50, 0.22), 0.5 + 0.5 * microRock);
        diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, mossMask * ${ultraBoost ? '0.84' : '0.76'});

        // Realistic snow deposition: sticks to ledges/bowls & north faces, slides off steep > 42° rock cliffs!
        float northBias = clamp(-wN.z * 0.5 + 0.5, 0.0, 1.0);
        float snowLine = 42.0 + faultWarp * 1.15 - northBias * 8.5 + steepness * 42.0;
        float snowMask = smoothstep(snowLine - 4.0, snowLine + 6.0, wp.y) * smoothstep(0.46, 0.72, slopeCos);
        vec3 snowCol = mix(vec3(0.84, 0.89, 0.96), vec3(0.99, 0.995, 1.0), 0.5 + 0.5 * microRock);
        diffuseColor.rgb = mix(diffuseColor.rgb, snowCol, snowMask * 0.96);
        `
        }

        // Crisp geological crevice ambient occlusion + true hydraulic erosion flow channels
        float eGully = clamp(vErosion.x, 0.0, 1.0);
        float eRidge = clamp(vErosion.y, 0.0, 1.0);
        float eDeposit = clamp(vErosion.z, 0.0, 1.0);

        // Per-pixel slope-aligned micro-erosion rills carving straight down every cliff face
        vec2 slopeXZ = wN.xz;
        float slopeLen = length(slopeXZ);
        vec2 flowDir = slopeLen > 0.08 ? slopeXZ / slopeLen : vec2(0.707, 0.707);
        float contourCoord = dot(wp.xz, vec2(-flowDir.y, flowDir.x));
        float rillWarp = sin(dot(wp.xz, flowDir) * 0.14 + wp.y * 0.11) * 1.45;
        float rillA = 1.0 - pow(max(abs(sin(contourCoord * 0.24 + rillWarp)), 1e-4), 0.72);
        float rillB = 1.0 - pow(max(abs(sin(contourCoord * 0.56 - rillWarp * 0.8 + wp.y * 0.08)), 1e-4), 0.78);
        float microRill = (rillA * 0.65 + rillB * 0.35) * smoothstep(0.14, 0.52, steepness) * smoothstep(1.5, 10.0, wp.y);

        ${
          surfaceType === 'water'
            ? `
        // Exposed wind-scoured granite along razor ridge arêtes
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.67, 0.64), eRidge * smoothstep(0.2, 0.55, steepness) * 0.34);
        // Alluvial scree & gravel sediment fans washed down into concave lower bowls
        vec3 fanCol = mix(vec3(0.54, 0.49, 0.40), vec3(0.66, 0.60, 0.49), 0.5 + 0.5 * microRock);
        diffuseColor.rgb = mix(diffuseColor.rgb, fanCol, eDeposit * 0.46);
        // Lingering wind-packed snow tongues nestled inside shaded high-altitude erosion couloirs
        float couloirSnow = smoothstep(32.0, 48.0, wp.y) * smoothstep(0.32, 0.72, eGully + microRill * 0.45) * smoothstep(0.32, 0.68, slopeCos);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 1.0), couloirSnow * 0.58);
        `
            : ''
        }

        // Deepen carved rainwater gullies & dendritic rock rills with dark damp shadow AO
        float erosionAO = 1.0 - clamp(eGully * 0.44 + microRill * 0.28, 0.0, 0.58);
        diffuseColor.rgb *= erosionAO;
        diffuseColor.rgb *= 1.0 - rockAngleDark * (${ultraBoost ? '0.30' : '0.24'} - 0.14 * max(0.0, gully));
        diffuseColor.rgb *= 0.94 + 0.08 * microRock + 0.06 * microGranite;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 triWN = triWeights(vTerrainWorldNorm);
          float nScale = 0.0175;
          vec3 wpN = vTerrainWorldPos * nScale;
          vec3 tnX = texture2D(normalMap, wpN.zy).xyz * 2.0 - 1.0;
          vec3 tnY = texture2D(normalMap, wpN.xz).xyz * 2.0 - 1.0;
          vec3 tnZ = texture2D(normalMap, wpN.xy).xyz * 2.0 - 1.0;
          float bStr = ${ultraBoost ? '1.35' : '0.95'};
          vec3 gradWorld = vec3(
            tnY.x * triWN.y + tnZ.x * triWN.z,
            tnX.y * triWN.x + tnZ.y * triWN.z,
            tnX.x * triWN.x + tnY.y * triWN.y
          ) * bStr;
          vec3 rockWorldN = normalize(vTerrainWorldNorm + gradWorld);
          normal = normalize(mat3(viewMatrix) * rockWorldN);
        #else
          #include <normal_fragment_maps>
        #endif`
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
            : surfaceType === 'water'
            ? `
        // Natural sunlit underwater scattering so sandy seabed & pebbles read clearly under transparent water
        float uGlow = 1.0 - smoothstep(-12.0, 0.8, vTerrainWorldPos.y);
        totalEmissiveRadiance += vec3(0.10, 0.16, 0.11) * uGlow;
        `
            : ''
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float wetRough = ${
          surfaceType === 'water'
            ? 'smoothstep(0.0, 0.7, vTerrainWorldPos.y) * (1.0 - smoothstep(1.2, 4.0, vTerrainWorldPos.y))'
            : '1.0 - smoothstep(0.0, 3.2, vTerrainWorldPos.y)'
        };
        float rSteep = 1.0 - clamp(vTerrainWorldNorm.y, 0.0, 1.0);
        // Damp slate sheen inside carved hydraulic erosion gullies vs matte rock ridges
        float rockRough = mix(0.95, 0.78, smoothstep(0.25, 0.78, rSteep));
        rockRough = mix(rockRough, 0.54, clamp(vErosion.x * 0.65, 0.0, 0.65));
        roughnessFactor = mix(rockRough, 0.36, wetRough * 0.78);`
      );
  };
  material.customProgramCacheKey = () =>
    `verdant_terrain_${surfaceType}_${ultraBoost ? 'ultra_v10_ero' : 'std_v10_ero'}`;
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
        float rayleigh = pow(max(1.0 - up, 1e-4), 2.05);
        vec3 brightZenith = mix(uZenithColor, uHorizonColor, 0.16);
        vec3 sky = mix(brightZenith, uHorizonColor, rayleigh);

        // Dual-lobe Mie forward scattering + crisp solar disc + luminous horizon band
        float sunCos = clamp(dot(dir, sun), 0.0, 1.0);
        float mieWide = miePhase(sunCos, 0.60) * 0.52;
        float mieTight = miePhase(sunCos, 0.91) * 0.32;
        float sunDisc = smoothstep(0.9978, 0.9994, sunCos) * 3.4;
        float horizonGlow = pow(max(1.0 - up, 1e-4), 4.0) * pow(max(sunCos, 1e-4), 2.4) * 0.64;
        float horizonMist = pow(max(1.0 - up, 1e-4), 8.5) * 0.22;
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
          sky += mix(uSunColor, uHorizonColor, 0.5) * pow(max(auroraBand, 1e-4), 3.0) * auroraMask * 0.22;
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

            float silverLining = pow(max(sunCos, 1e-4), 9.0) * (1.0 - density * 0.62) * (uUltraBoost > 0.5 ? 0.98 : 0.72);
            cloudCol += uSunColor * silverLining;

            float horizonFade = smoothstep(0.025, 0.22, dir.y);
            sky = mix(sky, cloudCol, density * horizonFade * (uUltraBoost > 0.5 ? 0.94 : 0.90));
          }

          // High wispy cirrus cloud streaks
          vec2 cUv = dir.xz / (dir.y + 0.28) * 2.6 + vec2(uTime * 0.007, -uTime * 0.003);
          float cirrus = smoothstep(0.60, 0.88, fbm(vec2(cUv.x * 2.2, cUv.y * 0.65)));
          sky = mix(sky, uCloudTint + uSunColor * 0.22, cirrus * smoothstep(0.10, 0.35, dir.y) * (uUltraBoost > 0.5 ? 0.36 : 0.28));
        }

        gl_FragColor = vec4(clamp(sky, vec3(0.0), vec3(8.0)), 1.0);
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

  // Horizon canyon silhouette band giving metallic aircraft & glass crisp lower-hemisphere contrast
  const ridgeGeo = new THREE.CylinderGeometry(36, 36, 5.4, 48, 1, true);
  const ridgeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.rockMid).lerp(new THREE.Color(biome.fogColor), 0.42),
    side: THREE.BackSide,
  });
  const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridge.position.y = -1.1;
  envScene.add(ridge);

  // Luminous upper sky-band bounce ring for crisp fuselage shoulder & clearcoat separation
  const skyBandGeo = new THREE.CylinderGeometry(35, 35, 4.2, 40, 1, true);
  const skyBandMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.skyHorizon).multiplyScalar(1.18),
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.72,
  });
  const skyBand = new THREE.Mesh(skyBandGeo, skyBandMat);
  skyBand.position.y = 3.2;
  envScene.add(skyBand);

  // Turquoise/deep coastal bounce floor so aircraft bellies reflect rich ocean color
  const seaGeo = new THREE.CircleGeometry(38, 32).rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.waterDeep).lerp(new THREE.Color(biome.waterShallow), 0.48),
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.y = -4.5;
  envScene.add(sea);

  // Focused dual-ring solar specular key (gives brushed titanium & canopy crisp glint without washing out hull paint)
  const sunDir = new THREE.Vector3(...biome.sunPos).normalize();
  const sunBulbGeo = new THREE.SphereGeometry(2.1, 14, 10);
  const sunBulbMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.sunColor).multiplyScalar(1.15),
  });
  const sunBulb = new THREE.Mesh(sunBulbGeo, sunBulbMat);
  sunBulb.position.copy(sunDir).multiplyScalar(34);
  envScene.add(sunBulb);

  const haloGeo = new THREE.SphereGeometry(5.6, 12, 10);
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.sunColor).multiplyScalar(0.32),
    transparent: true,
    opacity: 0.45,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.copy(sunDir).multiplyScalar(34);
  envScene.add(halo);

  const rt = pmrem.fromScene(envScene, 0.035);
  domeGeo.dispose();
  domeMat.dispose();
  ridgeGeo.dispose();
  ridgeMat.dispose();
  skyBandGeo.dispose();
  skyBandMat.dispose();
  seaGeo.dispose();
  seaMat.dispose();
  sunBulbGeo.dispose();
  sunBulbMat.dispose();
  haloGeo.dispose();
  haloMat.dispose();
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
        vec3 N = vNormalW / max(length(vNormalW), 1e-4);
        vec3 vVec = cameraPosition - vWorldPos;
        vec3 V = vVec / max(length(vVec), 1e-4);
        vec3 S = uSunDir / max(length(uSunDir), 1e-4);
        float NoV = clamp(dot(N, V), 0.0, 1.0);
        float alpha = pow(max(NoV, 1e-4), 1.8) * 0.65;
        float ndl = clamp(dot(N, S) * 0.5 + 0.5, 0.0, 1.0);
        float rim = pow(max(1.0 - NoV, 1e-4), 2.2) * max(0.0, dot(-V, S));
        vec3 col = mix(uShadowColor, uLitColor + uSunColor * 0.22, pow(max(ndl, 1e-4), 0.85));
        col += uSunColor * rim * 0.55;
        float fog = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fog, 0.0, 1.0));
        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(8.0)), clamp(alpha, 0.0, 1.0));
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
        col.r = texture2D(tDiffuse, clamp(vUv - dir * ca, vec2(0.001), vec2(0.999))).r * 0.30;
        col.g = texture2D(tDiffuse, clamp(vUv, vec2(0.001), vec2(0.999))).g * 0.30;
        col.b = texture2D(tDiffuse, clamp(vUv + dir * ca, vec2(0.001), vec2(0.999))).b * 0.30;

        col += texture2D(tDiffuse, clamp(vUv - stepUv * 1.0, vec2(0.001), vec2(0.999))).rgb * 0.20;
        col += texture2D(tDiffuse, clamp(vUv - stepUv * 2.0, vec2(0.001), vec2(0.999))).rgb * 0.16;
        col += texture2D(tDiffuse, clamp(vUv - stepUv * 3.2, vec2(0.001), vec2(0.999))).rgb * 0.12;
        col += texture2D(tDiffuse, clamp(vUv + stepUv * 1.0, vec2(0.001), vec2(0.999))).rgb * 0.12;
        col += texture2D(tDiffuse, clamp(vUv + stepUv * 2.2, vec2(0.001), vec2(0.999))).rgb * 0.10;
      } else {
        col = texture2D(tDiffuse, clamp(vUv, vec2(0.001), vec2(0.999))).rgb;
      }
      col = max(col, vec3(0.0));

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
