import * as THREE from 'three';
import { BiomeSpec, TrackId, TrackSpec, getTrackSpec } from './types';
import { sampleErosionNoise } from './shaders';

export interface TrackSample {
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  t: number; // 0..1
}

export interface AirRing {
  index: number;
  t: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  radius: number;
  isBoost: boolean;
  isStart: boolean;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
}

export interface AirOrb {
  id: number;
  t: number;
  position: THREE.Vector3;
  collected: boolean;
  respawnTimer: number;
  mesh: THREE.Group;
}

export interface TargetBuoy {
  id: number;
  position: THREE.Vector3;
  baseY: number;
  alive: boolean;
  respawnTimer: number;
  fireTimer: number;
  radius: number;
  mesh: THREE.Group;
  turretHead: THREE.Group;
}

export interface BuiltTrack {
  spec: TrackSpec;
  curve: THREE.CatmullRomCurve3;
  samples: TrackSample[];
  totalLength: number;
  channelHalfWidth: number;
  boundaryRadius: number;
  group: THREE.Group;
  rings: AirRing[];
  orbs: AirOrb[];
  targets: TargetBuoy[];
  minimapPath: { x: number; y: number }[];
  minimapStart: { x: number; y: number; angle: number };
  findClosestSample: (x: number, z: number, hintIndex?: number) => {
    sample: TrackSample;
    index: number;
    distanceSq: number;
    lateral: number;
  };
  sampleMountainHeightAt: (x: number, z: number) => number;
  toMinimap: (x: number, z: number) => { x: number; y: number };
  setActiveRing: (activeIndex: number) => void;
  updateVisuals: (elapsed: number, activeIndex: number) => void;
  dispose: () => void;
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

const WORLD_BOUNDARY_RADIUS = 640;

function getControlPoints(trackId: TrackId): THREE.Vector3[] {
  const s = 1.75;
  switch (trackId) {
    case 'fern_hairpins':
      return [
        new THREE.Vector3(0 * s, 16, -185 * s),
        new THREE.Vector3(110 * s, 19, -180 * s),
        new THREE.Vector3(205 * s, 26, -105 * s),
        new THREE.Vector3(180 * s, 21, 5 * s),
        new THREE.Vector3(85 * s, 16, 35 * s),
        new THREE.Vector3(98 * s, 14, 125 * s),
        new THREE.Vector3(195 * s, 24, 175 * s),
        new THREE.Vector3(120 * s, 28, 248 * s),
        new THREE.Vector3(-15 * s, 19, 240 * s),
        new THREE.Vector3(-90 * s, 15, 160 * s),
        new THREE.Vector3(-195 * s, 24, 145 * s),
        new THREE.Vector3(-235 * s, 26, 35 * s),
        new THREE.Vector3(-150 * s, 17, -30 * s),
        new THREE.Vector3(-190 * s, 18, -135 * s),
        new THREE.Vector3(-95 * s, 16, -188 * s),
      ];
    case 'canopy_oval':
      return [
        new THREE.Vector3(0 * s, 15, -155 * s),
        new THREE.Vector3(135 * s, 17, -148 * s),
        new THREE.Vector3(220 * s, 23, -68 * s),
        new THREE.Vector3(220 * s, 23, 68 * s),
        new THREE.Vector3(135 * s, 17, 148 * s),
        new THREE.Vector3(0 * s, 15, 155 * s),
        new THREE.Vector3(-135 * s, 17, 148 * s),
        new THREE.Vector3(-220 * s, 23, 68 * s),
        new THREE.Vector3(-220 * s, 23, -68 * s),
        new THREE.Vector3(-135 * s, 17, -148 * s),
      ];
    case 'serpent_pass':
      return [
        new THREE.Vector3(0 * s, 15, -195 * s),
        new THREE.Vector3(130 * s, 22, -165 * s),
        new THREE.Vector3(95 * s, 17, -85 * s),
        new THREE.Vector3(215 * s, 26, -25 * s),
        new THREE.Vector3(115 * s, 15, 55 * s),
        new THREE.Vector3(195 * s, 24, 155 * s),
        new THREE.Vector3(70 * s, 19, 210 * s),
        new THREE.Vector3(-20 * s, 14, 125 * s),
        new THREE.Vector3(-115 * s, 25, 205 * s),
        new THREE.Vector3(-210 * s, 21, 110 * s),
        new THREE.Vector3(-110 * s, 16, 20 * s),
        new THREE.Vector3(-215 * s, 24, -65 * s),
        new THREE.Vector3(-120 * s, 18, -165 * s),
      ];
    case 'twin_peaks':
      return [
        new THREE.Vector3(0 * s, 16, -205 * s),
        new THREE.Vector3(145 * s, 26, -180 * s),
        new THREE.Vector3(215 * s, 29, -85 * s),
        new THREE.Vector3(82 * s, 18, -12 * s),
        new THREE.Vector3(82 * s, 18, 12 * s),
        new THREE.Vector3(215 * s, 28, 92 * s),
        new THREE.Vector3(140 * s, 24, 188 * s),
        new THREE.Vector3(0 * s, 16, 210 * s),
        new THREE.Vector3(-140 * s, 24, 188 * s),
        new THREE.Vector3(-215 * s, 28, 92 * s),
        new THREE.Vector3(-82 * s, 18, 12 * s),
        new THREE.Vector3(-82 * s, 18, -12 * s),
        new THREE.Vector3(-215 * s, 29, -85 * s),
        new THREE.Vector3(-145 * s, 26, -180 * s),
      ];
    case 'sky_spiral':
      return [
        new THREE.Vector3(0 * s, 15, -185 * s),
        new THREE.Vector3(140 * s, 18, -172 * s),
        new THREE.Vector3(225 * s, 23, -80 * s),
        new THREE.Vector3(220 * s, 28, 55 * s),
        new THREE.Vector3(135 * s, 32, 165 * s),
        new THREE.Vector3(0 * s, 34, 205 * s),
        new THREE.Vector3(-140 * s, 31, 165 * s),
        new THREE.Vector3(-200 * s, 26, 48 * s),
        new THREE.Vector3(-155 * s, 22, -62 * s),
        new THREE.Vector3(-75 * s, 18, -108 * s),
        new THREE.Vector3(-92 * s, 16, -182 * s),
      ];
    case 'titan_ring':
      return [
        new THREE.Vector3(0 * s, 17, -218 * s),
        new THREE.Vector3(118 * s, 19, -204 * s),
        new THREE.Vector3(204 * s, 22, -118 * s),
        new THREE.Vector3(226 * s, 24, 0 * s),
        new THREE.Vector3(204 * s, 22, 118 * s),
        new THREE.Vector3(118 * s, 19, 204 * s),
        new THREE.Vector3(0 * s, 17, 218 * s),
        new THREE.Vector3(-118 * s, 19, 204 * s),
        new THREE.Vector3(-204 * s, 22, 118 * s),
        new THREE.Vector3(-226 * s, 24, 0 * s),
        new THREE.Vector3(-204 * s, 22, -118 * s),
        new THREE.Vector3(-118 * s, 19, -204 * s),
      ];
    case 'apex_chicane':
      return [
        new THREE.Vector3(-85 * s, 15, -182 * s),
        new THREE.Vector3(95 * s, 16, -182 * s),
        new THREE.Vector3(212 * s, 21, -135 * s),
        new THREE.Vector3(135 * s, 26, -55 * s),
        new THREE.Vector3(218 * s, 23, 25 * s),
        new THREE.Vector3(122 * s, 18, 108 * s),
        new THREE.Vector3(175 * s, 24, 190 * s),
        new THREE.Vector3(25 * s, 17, 202 * s),
        new THREE.Vector3(-148 * s, 20, 172 * s),
        new THREE.Vector3(-208 * s, 25, 58 * s),
        new THREE.Vector3(-175 * s, 19, -88 * s),
      ];
    case 'horizon_trident':
      return [
        new THREE.Vector3(0 * s, 16, -225 * s),
        new THREE.Vector3(96 * s, 22, -142 * s),
        new THREE.Vector3(82 * s, 18, -58 * s),
        new THREE.Vector3(210 * s, 27, 45 * s),
        new THREE.Vector3(195 * s, 22, 155 * s),
        new THREE.Vector3(78 * s, 17, 130 * s),
        new THREE.Vector3(0 * s, 16, 212 * s),
        new THREE.Vector3(-78 * s, 17, 130 * s),
        new THREE.Vector3(-195 * s, 22, 155 * s),
        new THREE.Vector3(-210 * s, 27, 45 * s),
        new THREE.Vector3(-82 * s, 18, -58 * s),
        new THREE.Vector3(-96 * s, 22, -142 * s),
      ];
    case 'valkyrie_ridge':
      return [
        new THREE.Vector3(0 * s, 21, -198 * s),
        new THREE.Vector3(128 * s, 28, -172 * s),
        new THREE.Vector3(205 * s, 32, -75 * s),
        new THREE.Vector3(165 * s, 24, 38 * s),
        new THREE.Vector3(212 * s, 30, 145 * s),
        new THREE.Vector3(95 * s, 26, 218 * s),
        new THREE.Vector3(-40 * s, 19, 198 * s),
        new THREE.Vector3(-165 * s, 30, 182 * s),
        new THREE.Vector3(-218 * s, 33, 52 * s),
        new THREE.Vector3(-152 * s, 23, -45 * s),
        new THREE.Vector3(-188 * s, 28, -148 * s),
        new THREE.Vector3(-90 * s, 22, -192 * s),
      ];
    case 'nebula_slalom':
      return [
        new THREE.Vector3(0 * s, 16, -210 * s),
        new THREE.Vector3(115 * s, 23, -155 * s),
        new THREE.Vector3(82 * s, 18, -65 * s),
        new THREE.Vector3(210 * s, 25, 0 * s),
        new THREE.Vector3(82 * s, 18, 65 * s),
        new THREE.Vector3(115 * s, 23, 155 * s),
        new THREE.Vector3(0 * s, 16, 210 * s),
        new THREE.Vector3(-115 * s, 23, 155 * s),
        new THREE.Vector3(-82 * s, 18, 65 * s),
        new THREE.Vector3(-210 * s, 25, 0 * s),
        new THREE.Vector3(-82 * s, 18, -65 * s),
        new THREE.Vector3(-115 * s, 23, -155 * s),
      ];
    case 'grand_circuit':
      return [
        new THREE.Vector3(-35 * s, 16, -212 * s),
        new THREE.Vector3(95 * s, 17, -212 * s),
        new THREE.Vector3(208 * s, 23, -155 * s),
        new THREE.Vector3(228 * s, 27, -38 * s),
        new THREE.Vector3(145 * s, 20, 42 * s),
        new THREE.Vector3(215 * s, 25, 132 * s),
        new THREE.Vector3(135 * s, 28, 215 * s),
        new THREE.Vector3(10 * s, 20, 178 * s),
        new THREE.Vector3(-92 * s, 16, 222 * s),
        new THREE.Vector3(-198 * s, 24, 172 * s),
        new THREE.Vector3(-226 * s, 26, 52 * s),
        new THREE.Vector3(-142 * s, 18, -22 * s),
        new THREE.Vector3(-214 * s, 22, -112 * s),
        new THREE.Vector3(-155 * s, 18, -198 * s),
      ];
    case 'garden_loop':
    default:
      return [
        new THREE.Vector3(0 * s, 16, -172 * s),
        new THREE.Vector3(125 * s, 18, -162 * s),
        new THREE.Vector3(208 * s, 25, -78 * s),
        new THREE.Vector3(188 * s, 22, 45 * s),
        new THREE.Vector3(96 * s, 16, 88 * s),
        new THREE.Vector3(64 * s, 14, 178 * s),
        new THREE.Vector3(-42 * s, 18, 216 * s),
        new THREE.Vector3(-155 * s, 24, 162 * s),
        new THREE.Vector3(-208 * s, 21, 42 * s),
        new THREE.Vector3(-148 * s, 15, -55 * s),
        new THREE.Vector3(-178 * s, 18, -148 * s),
        new THREE.Vector3(-92 * s, 16, -176 * s),
      ];
  }
}

export function buildTrack(trackId: TrackId, biome: BiomeSpec): BuiltTrack {
  const spec = getTrackSpec(trackId);
  const channelHalfWidth = spec.channelHalfWidth;
  const boundaryRadius = WORLD_BOUNDARY_RADIUS;
  const points = getControlPoints(trackId);
  const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5);
  const totalLength = curve.getLength();

  const sampleCount = 260;
  const samples: TrackSample[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const t = i / sampleCount;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, WORLD_UP).normalize();
    samples.push({ point, tangent, right, t });
  }

  // Minimap normalization covering the full circular flight zone
  const span = boundaryRadius * 2.08;
  const scale = 1 / span;
  const toMinimap = (x: number, z: number) => ({
    x: 0.5 + x * scale,
    y: 0.5 + z * scale,
  });

  const minimapPath: { x: number; y: number }[] = [];
  for (let i = 0; i < samples.length; i += 3) {
    minimapPath.push(toMinimap(samples[i].point.x, samples[i].point.z));
  }
  const startSample = samples[0];
  const minimapStart = {
    ...toMinimap(startSample.point.x, startSample.point.z),
    angle: Math.atan2(startSample.tangent.x, startSample.tangent.z),
  };

  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // Shared checkpoint PBR materials with crisp roughness/metalness contrast
  const pylonMat = new THREE.MeshStandardMaterial({
    color: biome.treeTrunk,
    roughness: 0.78,
    metalness: 0.18,
    envMapIntensity: 0.28,
  });
  const buoyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f7f2,
    roughness: 0.26,
    metalness: 0.12,
    clearcoat: 0.68,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.48,
  });
  materials.push(pylonMat, buoyMat);

  const ringCount = 12;
  const rings: AirRing[] = [];
  const ringRadius = 13.5;

  const baseTorusGeo = new THREE.TorusGeometry(ringRadius, 0.72, 12, 42);
  const startTorusGeo = new THREE.TorusGeometry(ringRadius + 2.5, 1.05, 14, 48);
  const haloGeo = new THREE.TorusGeometry(ringRadius + 1.5, 0.28, 8, 42);
  const startHaloGeo = new THREE.TorusGeometry(ringRadius + 4.1, 0.34, 8, 48);
  const pylonGeo = new THREE.CylinderGeometry(0.32, 0.44, 1, 8);
  const buoyGeo = new THREE.CylinderGeometry(1.45, 1.15, 1.2, 12);
  geometries.push(baseTorusGeo, startTorusGeo, haloGeo, startHaloGeo, pylonGeo, buoyGeo);

  for (let i = 0; i < ringCount; i++) {
    const t = i / ringCount;
    const idx = Math.floor(t * sampleCount) % sampleCount;
    const s = samples[idx];
    const isStart = i === 0;
    const isBoost = !isStart && i % 3 === 1;
    const radius = isStart ? ringRadius + 2.5 : ringRadius;

    const rGroup = new THREE.Group();
    rGroup.position.copy(s.point);
    const angle = Math.atan2(s.tangent.x, s.tangent.z);
    rGroup.rotation.y = angle;

    const ringMat = new THREE.MeshStandardMaterial({
      color: isStart ? 0xf2f6f0 : isBoost ? 0xeab308 : 0x2b9fd6,
      emissive: isStart ? 0x249c70 : isBoost ? 0xb47309 : 0x0b6c9e,
      emissiveIntensity: isStart ? 0.38 : isBoost ? 0.46 : 0.20,
      roughness: 0.32,
      metalness: 0.64,
      envMapIntensity: 0.62,
    });
    const ringMesh = new THREE.Mesh(isStart ? startTorusGeo : baseTorusGeo, ringMat);
    rGroup.add(ringMesh);

    const haloMat = new THREE.MeshBasicMaterial({
      color: isStart ? 0x6ef7b2 : isBoost ? 0xfde047 : 0x7dd3fc,
      transparent: true,
      opacity: isStart ? 0.42 : 0.18,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(isStart ? startHaloGeo : haloGeo, haloMat);
    rGroup.add(haloMesh);
    materials.push(ringMat, haloMat);

    // Floating anchor buoys & support masts grounding the ring onto the water surface (y = 0)
    const waterY = -s.point.y;
    for (const side of [-1, 1] as const) {
      const xPos = side * (radius * 0.86);
      const topY = -radius * 0.5;
      const mastH = Math.max(1, topY - waterY);
      const mast = new THREE.Mesh(pylonGeo, pylonMat);
      mast.scale.set(1, mastH, 1);
      mast.position.set(xPos, waterY + mastH * 0.5, 0);
      rGroup.add(mast);

      const buoy = new THREE.Mesh(buoyGeo, buoyMat);
      buoy.position.set(xPos, waterY + 0.35, 0);
      rGroup.add(buoy);
    }

    // Floating checkered overhead banner at Start/Finish gate
    if (isStart) {
      const bCanvas = document.createElement('canvas');
      bCanvas.width = 512;
      bCanvas.height = 96;
      const ctx = bCanvas.getContext('2d')!;
      ctx.fillStyle = '#0c1a15';
      ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(0, 0, 512, 8);
      ctx.fillRect(0, 88, 512, 8);
      ctx.fillStyle = '#f8faf6';
      ctx.font = 'bold 46px Outfit, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VERDANT  AIR', 256, 50);

      const bTex = new THREE.CanvasTexture(bCanvas);
      bTex.colorSpace = THREE.SRGBColorSpace;
      textures.push(bTex);
      const bMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.45, side: THREE.DoubleSide });
      const bGeo = new THREE.PlaneGeometry(22, 3.6);
      materials.push(bMat);
      geometries.push(bGeo);

      const banner = new THREE.Mesh(bGeo, bMat);
      banner.position.set(0, radius + 3.8, 0);
      rGroup.add(banner);
    }

    group.add(rGroup);
    rings.push({
      index: i,
      t,
      position: s.point.clone(),
      tangent: s.tangent.clone(),
      radius,
      isBoost,
      isStart,
      group: rGroup,
      ringMesh,
      ringMat,
      haloMesh,
      haloMat,
    });
  }

  // Collectible floating Dewdrop Energy Orbs between rings
  const orbs: AirOrb[] = [];
  const orbGeo = new THREE.OctahedronGeometry(1.15, 1);
  const orbHaloGeo = new THREE.TorusGeometry(1.65, 0.1, 8, 20);
  const orbMat = new THREE.MeshPhysicalMaterial({
    color: 0x7df9ff,
    emissive: 0x10b981,
    emissiveIntensity: 0.9,
    roughness: 0.1,
    clearcoat: 1,
  });
  const orbHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.72,
  });
  geometries.push(orbGeo, orbHaloGeo);
  materials.push(orbMat, orbHaloMat);

  let orbId = 0;
  for (let i = 0; i < ringCount; i++) {
    const midT = (i + 0.5) / ringCount;
    const idx = Math.floor(midT * sampleCount) % sampleCount;
    const s = samples[idx];
    const lat = (i % 2 === 0 ? 1 : -1) * 7.5;
    const pos = new THREE.Vector3(
      s.point.x + s.right.x * lat,
      s.point.y + (i % 3 === 0 ? -2.2 : 1.8),
      s.point.z + s.right.z * lat
    );
    const orbGroup = new THREE.Group();
    orbGroup.position.copy(pos);
    const gem = new THREE.Mesh(orbGeo, orbMat);
    gem.scale.set(0.85, 1.32, 0.85);
    orbGroup.add(gem);
    const halo = new THREE.Mesh(orbHaloGeo, orbHaloMat);
    halo.rotation.x = Math.PI / 2;
    orbGroup.add(halo);
    group.add(orbGroup);
    orbs.push({
      id: orbId++,
      t: midT,
      position: pos,
      collected: false,
      respawnTimer: 0,
      mesh: orbGroup,
    });
  }

  // Armed defense cannon turrets removed for pure, peaceful high-speed flying & racing
  const targets: TargetBuoy[] = [];

  // Fast closest-sample query
  const findClosestSample = (x: number, z: number, hintIndex?: number) => {
    let bestIdx = 0;
    let bestDistSq = Infinity;
    if (typeof hintIndex === 'number' && hintIndex >= 0 && hintIndex < sampleCount) {
      const windowSize = 24;
      for (let off = -windowSize; off <= windowSize; off++) {
        const idx = (hintIndex + off + sampleCount) % sampleCount;
        const p = samples[idx].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
      if (bestDistSq > 3200) bestDistSq = Infinity;
    }
    if (bestDistSq === Infinity) {
      for (let i = 0; i < sampleCount; i++) {
        const p = samples[i].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }
    const sample = samples[bestIdx];
    const dx = x - sample.point.x;
    const dz = z - sample.point.z;
    const lateral = dx * sample.right.x + dz * sample.right.z;
    return { sample, index: bestIdx, distanceSq: bestDistSq, lateral };
  };

  // Erosion-noise expansive flooded alpine archipelago heightfield with natural talus-to-peak angles
  const sampleMountainHeightAt = (x: number, z: number): number => {
    const { distanceSq } = findClosestSample(x, z);
    const dist = Math.sqrt(distanceSq);
    const erode = sampleErosionNoise(x * 0.64, z * 0.64);
    const sharpPeak = Math.pow(Math.max(0, erode), 1.28);

    // Sweeping dramatic peaks & scenic islands outside the flooded route channel
    const rimDist = Math.max(0, (dist - channelHalfWidth) / 104);
    const rimFactor = Math.min(1.52, Math.pow(rimDist, 1.48));

    // Monumental alpine mountain wall ring framing the outer flight zone
    const radial = Math.hypot(x, z);
    const outerLift = Math.max(0, (radial - 425) * 0.36);

    // Deep submerged seabed beneath water/lava/acid channels
    const seabed = -12.5 + erode * 3.2;
    const lavaBoost = biome.surfaceType === 'lava' ? 1.16 : 1.0;
    const mountainPeak =
      -5.2 +
      (erode * 58.0 + sharpPeak * 94.0) * lavaBoost +
      outerLift * (0.45 + sharpPeak * 0.95);

    if (dist <= channelHalfWidth) return seabed;
    // Concave coastal talus profile rising into sharp fjord/alpine walls
    const blend = Math.min(1, (dist - channelHalfWidth) / 76);
    const talus = blend * blend * (2.6 - 1.6 * blend);
    return seabed * (1 - talus) + (mountainPeak * Math.min(1, rimFactor + 0.14)) * talus;
  };

  const setActiveRing = (activeIndex: number) => {
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      if (i === activeIndex) {
        r.ringMat.color.setHex(0xf6df6f);
        r.ringMat.emissive.setHex(0xd9900a);
        r.ringMat.emissiveIntensity = 0.52;
        r.haloMat.color.setHex(0xfef08a);
        r.haloMat.opacity = 0.52;
      } else if (r.isStart) {
        r.ringMat.color.setHex(0xf2f6f0);
        r.ringMat.emissive.setHex(0x249c70);
        r.ringMat.emissiveIntensity = 0.32;
        r.haloMat.color.setHex(0x6ef7b2);
        r.haloMat.opacity = 0.34;
      } else if (r.isBoost) {
        r.ringMat.color.setHex(0xeab308);
        r.ringMat.emissive.setHex(0xb47309);
        r.ringMat.emissiveIntensity = 0.36;
        r.haloMat.color.setHex(0xfde047);
        r.haloMat.opacity = 0.26;
      } else {
        r.ringMat.color.setHex(0x2b9fd6);
        r.ringMat.emissive.setHex(0x0b6c9e);
        r.ringMat.emissiveIntensity = 0.14;
        r.haloMat.color.setHex(0x7dd3fc);
        r.haloMat.opacity = 0.14;
      }
    }
  };

  const updateVisuals = (elapsed: number, activeIndex: number) => {
    const active = rings[activeIndex];
    if (active) {
      const pulse = 1.0 + Math.sin(elapsed * 5.2) * 0.06;
      active.haloMesh.scale.setScalar(pulse);
    }
    for (const orb of orbs) {
      if (!orb.collected) {
        orb.mesh.rotation.y += 0.03;
        orb.mesh.position.y = orb.position.y + Math.sin(elapsed * 2.6 + orb.id) * 0.55;
      }
    }
    for (const tgt of targets) {
      if (tgt.alive) {
        tgt.mesh.position.y = tgt.baseY + Math.sin(elapsed * 1.9 + tgt.id * 1.3) * 1.05;
        tgt.position.y = tgt.mesh.position.y;
      }
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    spec,
    curve,
    samples,
    totalLength,
    channelHalfWidth,
    boundaryRadius,
    group,
    rings,
    orbs,
    targets,
    minimapPath,
    minimapStart,
    findClosestSample,
    sampleMountainHeightAt,
    toMinimap,
    setActiveRing,
    updateVisuals,
    dispose,
  };
}
