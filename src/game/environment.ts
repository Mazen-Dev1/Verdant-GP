import * as THREE from 'three';
import { BiomeSpec, CloudDensityId, DensityLevelId, PolyModeId, WeatherId } from './types';
import { BuiltTrack } from './tracks';
import {
  createAtmosphereSkyMaterial,
  createMountainPBRMaps,
  createSoftCloudPuffMaterial,
  createWaterDepthTexture,
  createWaterShaderMaterial,
  enhanceTerrainMaterial,
} from './shaders';

export interface BuiltEnvironment {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterMat: THREE.ShaderMaterial;
  update: (dt: number, elapsed: number, focusPos: THREE.Vector3) => void;
  setWaterQuality: (ultra: boolean) => void;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildEnvironment(
  track: BuiltTrack,
  biome: BiomeSpec,
  weather: WeatherId,
  maxAnisotropy: number,
  ultraWater = true,
  polyMode: PolyModeId = 'ultrapoly',
  treeDensity: DensityLevelId = 'high',
  cloudDensity: CloudDensityId = 'full'
): BuiltEnvironment {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const isLowPoly = polyMode === 'lowpoly';
  const isMediumPoly = polyMode === 'mediumpoly';
  const isHighPoly = polyMode === 'highpoly';
  const isUltraPoly = polyMode === 'ultrapoly';

  // 1. Atmospheric Scattering Sky Dome (vast horizon for expansive mountain vistas)
  const skyGeo = new THREE.SphereGeometry(
    1320,
    isLowPoly ? 14 : isUltraPoly ? 40 : 30,
    isLowPoly ? 10 : isUltraPoly ? 26 : 18
  );
  const skyMat = createAtmosphereSkyMaterial(biome, isUltraPoly);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);
  geometries.push(skyGeo);
  materials.push(skyMat);

  // 2. Erosion-Noise Alpine Mountain Terrain (Low → Medium → High → Ultra Poly)
  const terrainSize = 1480;
  const segs = isLowPoly ? 38 : isMediumPoly ? 96 : isHighPoly ? 136 : 200;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, track.sampleMountainHeightAt(x, z));
  }
  terrainGeo.computeVertexNormals();

  // Slope & elevation PBR vertex coloring (shoreline basalt → pine moss → stratified granite → matte snow)
  const normAttr = terrainGeo.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cShore = new THREE.Color(biome.rockLow).multiplyScalar(0.5);
  const cLow = new THREE.Color(biome.rockLow);
  const cMid = new THREE.Color(biome.rockMid);
  const cHigh = new THREE.Color(biome.rockHigh);
  const cSnow = new THREE.Color(biome.snowCap);
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const ny = normAttr.getY(i); // 1 = flat, 0 = vertical cliff
    const slope = 1.0 - Math.max(0, ny);

    if (y < 2.2) {
      cTmp.copy(cShore).lerp(cLow, THREE.MathUtils.clamp((y + 4) / 6.2, 0, 1));
    } else if (y < 24) {
      const f = THREE.MathUtils.clamp((y - 2.2) / 21.8, 0, 1);
      cTmp.copy(cLow).lerp(cMid, Math.min(1, f * 0.6 + slope * 1.25));
    } else if (y < 52) {
      const f = THREE.MathUtils.clamp((y - 24) / 28, 0, 1);
      cTmp.copy(cMid).lerp(cHigh, Math.min(1, f * 0.78 + slope * 0.72));
    } else {
      const snowBlend = THREE.MathUtils.clamp((y - 52) / 18 - slope * 0.9, 0, 1);
      cTmp.copy(cHigh).lerp(cSnow, snowBlend);
    }

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMat = isLowPoly
    ? new THREE.MeshLambertMaterial({
        vertexColors: true,
        flatShading: true,
      })
    : (() => {
        const aniso = isUltraPoly ? maxAnisotropy : isHighPoly ? Math.min(8, maxAnisotropy) : Math.min(4, maxAnisotropy);
        const { map: rockMap, roughnessMap: rockRough, normalMap: rockNorm } =
          createMountainPBRMaps(aniso);
        textures.push(rockMap, rockRough, rockNorm);
        const normScale = isUltraPoly ? 3.35 : isHighPoly ? 2.4 : 1.75;
        const m = new THREE.MeshStandardMaterial({
          vertexColors: true,
          map: rockMap,
          roughnessMap: rockRough,
          normalMap: rockNorm,
          normalScale: new THREE.Vector2(normScale, normScale),
          roughness: 0.94,
          metalness: 0.02,
          envMapIntensity: isUltraPoly ? 0.18 : 0.14,
        });
        enhanceTerrainMaterial(m, isUltraPoly, biome.surfaceType);
        return m;
      })();

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = !isLowPoly;
  group.add(terrainMesh);
  geometries.push(terrainGeo);
  materials.push(terrainMat);

  // 3. Depth-Aware Wave Shader Water Plane filling the entire open fjord at y = 0
  const waterWorldSize = 1640;
  const waterDepthTex = createWaterDepthTexture(
    track.sampleMountainHeightAt,
    waterWorldSize,
    isLowPoly ? 96 : isMediumPoly ? 160 : isHighPoly ? 192 : 256
  );
  textures.push(waterDepthTex);

  const waterSegs = isLowPoly ? 26 : isMediumPoly ? 72 : isHighPoly ? 104 : 160;
  const waterGeo = new THREE.PlaneGeometry(waterWorldSize, waterWorldSize, waterSegs, waterSegs);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = createWaterShaderMaterial(
    biome,
    waterDepthTex,
    waterWorldSize,
    !isLowPoly && ultraWater,
    isUltraPoly
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0;
  waterMesh.receiveShadow = false;
  group.add(waterMesh);
  geometries.push(waterGeo);
  materials.push(waterMat);

  // 4. Instanced Alpine Pine Trees perched along mountain ledges above water
  const rand = seededRandom(8421);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const treePositions: Array<{ x: number; y: number; z: number; s: number; rot: number; t: number }> = [];

  const maxTrees =
    treeDensity === 'low'
      ? isLowPoly
        ? 55
        : 100
      : treeDensity === 'medium'
      ? 210
      : isUltraPoly
      ? 540
      : isHighPoly
      ? 360
      : 280;
  const maxBoulders =
    treeDensity === 'low'
      ? isLowPoly
        ? 22
        : 45
      : treeDensity === 'medium'
      ? 90
      : isUltraPoly
      ? 220
      : isHighPoly
      ? 150
      : 115;
  const maxClouds =
    cloudDensity === 'off' ? 0 : cloudDensity === 'light' ? 12 : isUltraPoly ? 36 : 22;

  for (let i = 0; i < 1900; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 45 + Math.sqrt(rand()) * 565;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const h = track.sampleMountainHeightAt(x, z);
    if (h < 3.5 || h > 48) continue;
    // Check gentle slope so trees never float sideways on sheer cliffs
    const hx = track.sampleMountainHeightAt(x + 3.0, z);
    const hz = track.sampleMountainHeightAt(x, z + 3.0);
    if (Math.hypot(hx - h, hz - h) > 2.65) continue;

    treePositions.push({
      x,
      y: h - 0.35,
      z,
      s: 0.95 + rand() * 1.45,
      rot: rand() * Math.PI * 2,
      t: rand(),
    });
    if (treePositions.length >= maxTrees) break;
  }

  const isSpecialWorld =
    biome.surfaceType !== 'water' || biome.id === 'void_nebula' || biome.id === 'starlight_fjord';
  if (treePositions.length > 0) {
    const treeSides = isLowPoly ? 5 : isSpecialWorld ? 6 : 7;
    const trunkGeo = new THREE.CylinderGeometry(
      isSpecialWorld ? 0.45 : 0.28,
      isSpecialWorld ? 0.95 : 0.48,
      isSpecialWorld ? 5.8 : 4.4,
      treeSides
    );
    trunkGeo.translate(0, isSpecialWorld ? 2.9 : 2.2, 0);
    const trunkMat = isLowPoly
      ? new THREE.MeshLambertMaterial({ color: biome.treeTrunk, flatShading: true })
      : new THREE.MeshStandardMaterial({ color: biome.treeTrunk, roughness: 0.92 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);

    const coneAGeo = isSpecialWorld
      ? new THREE.OctahedronGeometry(1.65, 0).scale(0.95, 2.3, 0.95)
      : new THREE.ConeGeometry(2.6, 5.4, treeSides);
    coneAGeo.translate(0, 5.4, 0);
    const specialEmissive =
      biome.surfaceType === 'lava'
        ? 0xd9380a
        : biome.surfaceType === 'acid'
        ? 0x3ad916
        : biome.surfaceType === 'cyber'
        ? 0x8b2cf5
        : biome.id === 'void_nebula'
        ? 0x14b8a6
        : biome.id === 'starlight_fjord'
        ? 0x22d3ee
        : biome.surfaceType === 'ice'
        ? 0x168bb5
        : 0x000000;
    const coneAMat = isLowPoly
      ? new THREE.MeshLambertMaterial({
          color: 0xffffff,
          flatShading: true,
          emissive: specialEmissive,
          emissiveIntensity: isSpecialWorld ? 0.35 : 0,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: isSpecialWorld ? 0.35 : 0.8,
          metalness: biome.surfaceType === 'cyber' ? 0.45 : 0.05,
          emissive: specialEmissive,
          emissiveIntensity: isSpecialWorld ? 0.48 : 0,
        });
    const conesA = new THREE.InstancedMesh(coneAGeo, coneAMat, treePositions.length);

    const coneBGeo = isSpecialWorld
      ? new THREE.OctahedronGeometry(1.15, 0).scale(0.85, 2.1, 0.85)
      : new THREE.ConeGeometry(1.85, 4.2, treeSides);
    coneBGeo.translate(0, 8.2, 0);
    const coneBMat = isLowPoly
      ? new THREE.MeshLambertMaterial({
          color: 0xffffff,
          flatShading: true,
          emissive: specialEmissive,
          emissiveIntensity: isSpecialWorld ? 0.45 : 0,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: isSpecialWorld ? 0.3 : 0.74,
          metalness: biome.surfaceType === 'cyber' ? 0.45 : 0.05,
          emissive: specialEmissive,
          emissiveIntensity: isSpecialWorld ? 0.6 : 0,
        });
    const conesB = new THREE.InstancedMesh(coneBGeo, coneBMat, treePositions.length);

    const cA = new THREE.Color(biome.treeLeafA);
    const cB = new THREE.Color(biome.treeLeafB);

    treePositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y, tp.z);
      dummy.rotation.set(0, tp.rot, 0);
      dummy.scale.set(tp.s, tp.s * (0.9 + tp.t * 0.28), tp.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      conesA.setMatrixAt(idx, dummy.matrix);
      conesB.setMatrixAt(idx, dummy.matrix);
      color.copy(cA).lerp(cB, tp.t * 0.65);
      conesA.setColorAt(idx, color);
      color.copy(cB).lerp(cA, tp.t * 0.4);
      conesB.setColorAt(idx, color);
    });
    trunks.instanceMatrix.needsUpdate = true;
    conesA.instanceMatrix.needsUpdate = true;
    conesB.instanceMatrix.needsUpdate = true;
    if (conesA.instanceColor) conesA.instanceColor.needsUpdate = true;
    if (conesB.instanceColor) conesB.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    conesA.computeBoundingSphere();
    conesB.computeBoundingSphere();
    group.add(trunks, conesA, conesB);
    geometries.push(trunkGeo, coneAGeo, coneBGeo);
    materials.push(trunkMat, coneAMat, coneBMat);
  }

  // 4b. Instanced Alpine Cliff & Shoreline Boulders (single fast draw call!)
  const rockPositions: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number }> = [];
  for (let i = 0; i < 900; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 40 + Math.sqrt(rand()) * 570;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const h = track.sampleMountainHeightAt(x, z);
    if (h < -0.5 || h > 34) continue;
    rockPositions.push({
      x,
      y: h - 0.4,
      z,
      sx: 1.8 + rand() * 3.8,
      sy: 1.1 + rand() * 2.4,
      sz: 1.8 + rand() * 3.8,
      rx: (rand() - 0.5) * 0.4,
      ry: rand() * Math.PI * 2,
    });
    if (rockPositions.length >= maxBoulders) break;
  }
  if (rockPositions.length > 0) {
    const boulderGeo = new THREE.DodecahedronGeometry(1.0, isLowPoly ? 0 : 1);
    const boulderMat = isLowPoly
      ? new THREE.MeshLambertMaterial({ color: biome.rockMid, flatShading: true })
      : new THREE.MeshStandardMaterial({
          color: biome.rockMid,
          roughness: 0.94,
          metalness: 0.02,
          envMapIntensity: 0.12,
        });
    const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, rockPositions.length);
    rockPositions.forEach((rp, idx) => {
      dummy.position.set(rp.x, rp.y, rp.z);
      dummy.rotation.set(rp.rx, rp.ry, 0);
      dummy.scale.set(rp.sx, rp.sy, rp.sz);
      dummy.updateMatrix();
      boulders.setMatrixAt(idx, dummy.matrix);
    });
    boulders.instanceMatrix.needsUpdate = true;
    boulders.computeBoundingSphere();
    group.add(boulders);
    geometries.push(boulderGeo);
    materials.push(boulderMat);
  }

  // 5. Drifting 3D Volumetric Soft-Feathered Cloud Banks weaving across expansive peaks
  const cloudGroup = new THREE.Group();
  const cloudBanks: Array<{ mesh: THREE.Group; baseX: number; baseZ: number; speed: number }> = [];
  if (maxClouds > 0) {
    const cloudPuffGeo = new THREE.SphereGeometry(18, isLowPoly ? 8 : 14, isLowPoly ? 6 : 10);
    const cloudMat = createSoftCloudPuffMaterial(biome);
    geometries.push(cloudPuffGeo);
    materials.push(cloudMat);

    for (let i = 0; i < maxClouds; i++) {
      const bank = new THREE.Group();
      const angle = (i / Math.max(1, maxClouds)) * Math.PI * 2 + rand() * 0.25;
      const rad = 140 + rand() * 440;
      const bx = Math.cos(angle) * rad;
      const bz = Math.sin(angle) * rad;
      const by = 68 + rand() * 58;
      bank.position.set(bx, by, bz);

      const puffs = isLowPoly ? 2 : 3 + Math.floor(rand() * 2);
      for (let k = 0; k < puffs; k++) {
        const m = new THREE.Mesh(cloudPuffGeo, cloudMat);
        m.position.set((k - (puffs - 1) * 0.5) * 20, (rand() - 0.5) * 5.0, (rand() - 0.5) * 10);
        m.scale.set(1.35 + rand() * 0.9, 0.44 + rand() * 0.2, 1.05 + rand() * 0.5);
        bank.add(m);
      }
      cloudGroup.add(bank);
      cloudBanks.push({ mesh: bank, baseX: bx, baseZ: bz, speed: 1.6 + rand() * 2.0 });
    }
  }
  group.add(cloudGroup);

  // 6. Optional Weather Particles (Realistic slanted rain streaks / sunlit mist)
  let weatherPoints: THREE.Points | null = null;
  let weatherRain: THREE.LineSegments | null = null;
  let weatherVelocities: Float32Array | null = null;
  if (weather === 'rain') {
    const count = 560;
    const positions = new Float32Array(count * 6);
    weatherVelocities = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const rx = (rand() - 0.5) * 118;
      const ry = rand() * 44;
      const rz = (rand() - 0.5) * 118;
      const len = 1.9 + rand() * 1.4;
      positions[i * 6] = rx;
      positions[i * 6 + 1] = ry;
      positions[i * 6 + 2] = rz;
      positions[i * 6 + 3] = rx - 0.25;
      positions[i * 6 + 4] = ry - len;
      positions[i * 6 + 5] = rz + 0.15;
      weatherVelocities[i] = 36 + rand() * 14;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rMat = new THREE.LineBasicMaterial({
      color: 0xd0e8f8,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    weatherRain = new THREE.LineSegments(rGeo, rMat);
    weatherRain.frustumCulled = false;
    group.add(weatherRain);
    geometries.push(rGeo);
    materials.push(rMat);
  } else if (
    weather === 'pollen' ||
    biome.surfaceType === 'lava' ||
    biome.surfaceType === 'acid' ||
    biome.surfaceType === 'cyber' ||
    biome.id === 'void_nebula'
  ) {
    const count = 260;
    const positions = new Float32Array(count * 3);
    weatherVelocities = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 110;
      positions[i * 3 + 1] = rand() * 42;
      positions[i * 3 + 2] = (rand() - 0.5) * 110;
      weatherVelocities[i] = 0.8 + rand() * 0.9;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: biome.ambientParticleColor,
      size: 0.48,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    weatherPoints = new THREE.Points(pGeo, pMat);
    weatherPoints.frustumCulled = false;
    group.add(weatherPoints);
    geometries.push(pGeo);
    materials.push(pMat);
  }

  const update = (dt: number, elapsed: number, focusPos: THREE.Vector3) => {
    skyDome.position.copy(focusPos);
    skyMat.uniforms.uTime.value = elapsed;
    waterMat.uniforms.uTime.value = elapsed;

    // Gentle cloud bank drift across peaks
    for (const c of cloudBanks) {
      c.mesh.position.x = c.baseX + Math.sin(elapsed * 0.04 * c.speed) * 24;
    }

    if (weatherRain && weatherVelocities) {
      weatherRain.position.set(focusPos.x, Math.max(0, focusPos.y - 16), focusPos.z);
      const pos = weatherRain.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const count = weatherVelocities.length;
      for (let i = 0; i < count; i++) {
        const speed = weatherVelocities[i] * dt;
        const len = arr[i * 6 + 1] - arr[i * 6 + 4];
        let yTop = arr[i * 6 + 1] - speed;
        if (yTop < 0) yTop = 44;
        arr[i * 6 + 1] = yTop;
        arr[i * 6 + 4] = yTop - len;
      }
      pos.needsUpdate = true;
    } else if (weatherPoints && weatherVelocities) {
      weatherPoints.position.set(focusPos.x, Math.max(0, focusPos.y - 16), focusPos.z);
      const pos = weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const count = weatherVelocities.length;
      for (let i = 0; i < count; i++) {
        arr[i * 3] += Math.sin(elapsed * 0.7 + i) * dt * 1.4;
        let y = arr[i * 3 + 1] + Math.sin(elapsed * 0.9 + i * 0.7) * dt * weatherVelocities[i];
        if (y < 1) y = 34;
        if (y > 38) y = 2;
        arr[i * 3 + 1] = y;
      }
      pos.needsUpdate = true;
    }
  };

  const setWaterQuality = (ultra: boolean) => {
    waterMat.uniforms.uUltraWater.value = ultra ? 1.0 : 0.0;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, waterMesh, waterMat, update, setWaterQuality, dispose };
}
