import * as THREE from 'three';
import { BiomeSpec, CloudDensityId, DensityLevelId, PolyModeId, WeatherId } from './types';
import { BuiltTrack } from './tracks';
import {
  applyTreeWindShader,
  createAtmosphereSkyMaterial,
  createBarkPBRMaps,
  createBroadLeafTexture,
  createMountainPBRMaps,
  createPineFrondTexture,
  createSoftCloudPuffMaterial,
  createWaterDepthTexture,
  createWaterShaderMaterial,
  enhanceTerrainMaterial,
  sampleErosionData,
} from './shaders';

/** Lightweight helper to merge indexed/non-indexed BufferGeometries sharing position/normal/uv. */
function mergeSimpleGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  const normalized = geos.map((g) => (g.index ? g : g.clone()));
  for (const g of normalized) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : g.attributes.position.count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const idx = new Uint32Array(totalIndices);

  let vOff = 0;
  let iOff = 0;
  for (const g of normalized) {
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    const u = g.attributes.uv as THREE.BufferAttribute;
    const count = p.count;

    pos.set(p.array as Float32Array, vOff * 3);
    if (n) norm.set(n.array as Float32Array, vOff * 3);
    if (u) uv.set(u.array as Float32Array, vOff * 2);

    if (g.index) {
      const gi = g.index.array;
      for (let k = 0; k < gi.length; k++) {
        idx[iOff + k] = gi[k] + vOff;
      }
      iOff += gi.length;
    } else {
      for (let k = 0; k < count; k++) {
        idx[iOff + k] = k + vOff;
      }
      iOff += count;
    }
    vOff += count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  geos.forEach((g, i) => {
    if (normalized[i] !== g) normalized[i].dispose();
    g.dispose();
  });
  return out;
}

/** Creates an arched, slightly cupped botanical frond card pivoted at its woody base (0,0,0) pointing +Z. */
function makeArchedFrondCard(
  width: number,
  length: number,
  droop: number,
  cup: number,
  lowPoly: boolean
): THREE.BufferGeometry {
  const segX = lowPoly ? 2 : 2;
  const segY = lowPoly ? 2 : 3;
  const g = new THREE.PlaneGeometry(width, length, segX, segY);
  // Shift so stem bottom (v=0) sits at (0,0,0) and tapered frond tip (v=1) extends outward along +Z
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, length * 0.5);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const t = z / Math.max(0.001, length);
    const u = Math.abs(x) / Math.max(0.001, width * 0.5);
    // Natural gravity arch along length + V-cup across blade width for 3D light catch
    const y = -t * t * droop + u * u * cup + Math.sin(t * Math.PI) * droop * 0.25;
    p.setY(i, y);
  }
  g.computeVertexNormals();
  return g;
}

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
  const instancedMeshes: THREE.InstancedMesh[] = [];

  const isLowPoly = polyMode === 'lowpoly';
  const isMediumPoly = polyMode === 'mediumpoly';
  const isHighPoly = polyMode === 'highpoly';
  const isUltraPoly = polyMode === 'ultrapoly';

  // 1. Atmospheric Scattering Sky Dome (vast background dome rendered behind all terrain & water)
  const skyGeo = new THREE.SphereGeometry(
    2500,
    isLowPoly ? 14 : isUltraPoly ? 40 : 30,
    isLowPoly ? 10 : isUltraPoly ? 26 : 18
  );
  const skyMat = createAtmosphereSkyMaterial(biome, isUltraPoly);
  skyMat.depthTest = false;
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -10;
  skyDome.frustumCulled = false;
  group.add(skyDome);
  geometries.push(skyGeo);
  materials.push(skyMat);

  // 2. Erosion-Noise Alpine Mountain Terrain (Low → Medium → High → Ultra Poly)
  const terrainSize = 1480;
  const segs = isLowPoly ? 38 : isMediumPoly ? 96 : isHighPoly ? 136 : 200;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const erosionAttrData = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = track.sampleMountainHeightAt(x, z);
    posAttr.setY(i, y);
    const ero = sampleErosionData(x * 0.64, z * 0.64);
    const landMask = y > 0.5 ? 1.0 : 0.0;
    erosionAttrData[i * 3] = ero.gully * landMask;
    erosionAttrData[i * 3 + 1] = ero.ridge * landMask;
    erosionAttrData[i * 3 + 2] = ero.deposit * landMask;
  }
  terrainGeo.setAttribute('aErosion', new THREE.BufferAttribute(erosionAttrData, 3));
  terrainGeo.computeVertexNormals();
  terrainGeo.computeBoundingBox();
  terrainGeo.computeBoundingSphere();

  // Slope & elevation PBR vertex coloring (shoreline basalt → pine moss → stratified granite → matte snow)
  const normAttr = terrainGeo.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cShore = new THREE.Color(biome.rockLow).multiplyScalar(0.5);
  const cSeabedDeep = new THREE.Color('#5a7e60');
  const cSeabedSand = new THREE.Color('#d6c490');
  const cLow = new THREE.Color(biome.rockLow);
  const cMid = new THREE.Color(biome.rockMid);
  const cHigh = new THREE.Color(biome.rockHigh);
  const cSnow = new THREE.Color(biome.snowCap);
  const cTmp = new THREE.Color();
  const isWaterWorld = biome.surfaceType === 'water';

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const ny = normAttr.getY(i); // 1 = flat, 0 = vertical cliff
    const slope = 1.0 - Math.max(0, ny);

    if (isWaterWorld && y < 0.8) {
      const shallow = THREE.MathUtils.clamp((y + 11.5) / 12.3, 0, 1);
      cTmp.copy(cSeabedDeep).lerp(cSeabedSand, shallow * 0.78 + 0.14);
    } else if (y < 2.2) {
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

  // Attach uv1 for PBR ambient occlusion map compatibility in Three.js r160+
  terrainGeo.setAttribute('uv1', terrainGeo.attributes.uv);

  let sharedRockMaps: {
    map: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    aoMap: THREE.CanvasTexture;
  } | null = null;

  const terrainMat = isLowPoly
    ? new THREE.MeshLambertMaterial({
        vertexColors: true,
        flatShading: true,
      })
    : (() => {
        const aniso = isUltraPoly ? maxAnisotropy : isHighPoly ? Math.min(8, maxAnisotropy) : Math.min(4, maxAnisotropy);
        const maps = createMountainPBRMaps(aniso);
        sharedRockMaps = maps;
        maps.aoMap.channel = 1;
        textures.push(maps.map, maps.roughnessMap, maps.normalMap, maps.aoMap);
        const normScale = isUltraPoly ? 2.85 : isHighPoly ? 2.2 : 1.7;
        const m = new THREE.MeshStandardMaterial({
          vertexColors: true,
          map: maps.map,
          roughnessMap: maps.roughnessMap,
          normalMap: maps.normalMap,
          aoMap: maps.aoMap,
          aoMapIntensity: 0.68,
          normalScale: new THREE.Vector2(normScale, normScale),
          roughness: 0.94,
          metalness: 0.03,
          envMapIntensity: isUltraPoly ? 0.22 : 0.16,
        });
        enhanceTerrainMaterial(m, isUltraPoly, biome.surfaceType);
        return m;
      })();

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = !isLowPoly;
  terrainMesh.frustumCulled = false;
  terrainMesh.renderOrder = 0;
  group.add(terrainMesh);
  geometries.push(terrainGeo);
  materials.push(terrainMat);

  // 3. Depth-Aware Wave Shader Water Plane filling the entire open fjord at y = 0
  const waterWorldSize = 1640;
  const waterDepthTex = createWaterDepthTexture(
    track.sampleMountainHeightAt,
    waterWorldSize,
    isLowPoly ? 128 : isMediumPoly ? 192 : isHighPoly ? 256 : 320
  );
  textures.push(waterDepthTex);

  const waterSegs = isLowPoly ? 24 : isMediumPoly ? 56 : isHighPoly ? 84 : 120;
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
  waterMesh.frustumCulled = false;
  waterMesh.renderOrder = 2;
  group.add(waterMesh);
  geometries.push(waterGeo);
  materials.push(waterMat);

  // Seamless zero-overlap horizon ocean apron extending from the active Gerstner plane edge out to the fogged horizon
  const apronOuter = 2600;
  const apronInner = waterWorldSize * 0.5 - 2;
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-apronOuter, -apronOuter);
  apronShape.lineTo(apronOuter, -apronOuter);
  apronShape.lineTo(apronOuter, apronOuter);
  apronShape.lineTo(-apronOuter, apronOuter);
  apronShape.closePath();
  const apronHole = new THREE.Path();
  apronHole.moveTo(-apronInner, -apronInner);
  apronHole.lineTo(-apronInner, apronInner);
  apronHole.lineTo(apronInner, apronInner);
  apronHole.lineTo(apronInner, -apronInner);
  apronHole.closePath();
  apronShape.holes.push(apronHole);
  const apronGeo = new THREE.ShapeGeometry(apronShape);
  apronGeo.rotateX(-Math.PI / 2);
  const apronMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(biome.waterDeep).lerp(new THREE.Color(biome.fogColor), 0.35),
    fog: true,
    depthWrite: true,
  });
  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.position.y = -0.15;
  apronMesh.frustumCulled = false;
  apronMesh.renderOrder = 1;
  group.add(apronMesh);
  geometries.push(apronGeo);
  materials.push(apronMat);

  // 3b. Underwater Swaying Seagrass / Seaweed Meadows + Seabed Pebbles (only for clear water worlds)
  let seagrassMat: THREE.MeshLambertMaterial | null = null;
  if (isWaterWorld) {
    const seaRand = seededRandom(51937);
    const seaDummy = new THREE.Object3D();
    const seaColor = new THREE.Color();

    // Build a single merged 5-blade curved tapered seagrass tuft geometry pivoted at y = 0
    const buildTuftGeometry = (): THREE.BufferGeometry => {
      const positions: number[] = [];
      const normals: number[] = [];
      const indices: number[] = [];
      const bladeCount = isLowPoly ? 3 : 5;
      const segsH = isLowPoly ? 3 : 4;
      let vOffset = 0;

      for (let b = 0; b < bladeCount; b++) {
        const angle = (b / bladeCount) * Math.PI * 2 + (seaRand() - 0.5) * 0.55;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const radius = 0.28 + seaRand() * 0.55;
        const ox = cosA * radius;
        const oz = sinA * radius;
        const bladeH = 4.2 + seaRand() * 2.8;
        const halfWBase = 0.42 + seaRand() * 0.22;
        const lean = 0.65 + seaRand() * 0.95;
        const wx = -sinA;
        const wz = cosA;

        for (let s = 0; s <= segsH; s++) {
          const t = s / segsH;
          const y = t * bladeH;
          const bend = t * t * lean;
          const cx = ox + cosA * bend;
          const cz = oz + sinA * bend;
          const w = halfWBase * (1 - t * 0.86);
          if (s < segsH) {
            positions.push(cx - wx * w, y, cz - wz * w);
            normals.push(cosA * 0.28, 0.94, sinA * 0.28);
            positions.push(cx + wx * w, y, cz + wz * w);
            normals.push(cosA * 0.28, 0.94, sinA * 0.28);
          } else {
            positions.push(cx, y, cz);
            normals.push(0, 1, 0);
          }
        }

        for (let s = 0; s < segsH - 1; s++) {
          const a = vOffset + s * 2;
          const b0 = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, b0, c, b0, d, c);
        }
        const lastPair = vOffset + (segsH - 1) * 2;
        const tip = lastPair + 2;
        indices.push(lastPair, lastPair + 1, tip);
        vOffset = tip + 1;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const maxTufts =
      treeDensity === 'low'
        ? isLowPoly
          ? 220
          : 420
        : treeDensity === 'medium'
        ? 780
        : isUltraPoly
        ? 1650
        : isHighPoly
        ? 1150
        : 900;

    const grassGeo = buildTuftGeometry();
    seagrassMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      emissive: 0x164a2a,
      emissiveIntensity: 0.62,
      side: THREE.DoubleSide,
    });
    seagrassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      if (seagrassMat) seagrassMat.userData.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float tipFrac = clamp(position.y / 6.4, 0.0, 1.0);
          float swayAmt = tipFrac * tipFrac;
          vec3 instOrigin = vec3(0.0);
          #ifdef USE_INSTANCING
            instOrigin = (modelMatrix * instanceMatrix[3]).xyz;
          #endif
          float swellA = sin(uTime * 1.95 + instOrigin.x * 0.055 + instOrigin.z * 0.042);
          float swellB = cos(uTime * 2.85 - instOrigin.x * 0.115 + instOrigin.z * 0.095);
          float swellC = sin(uTime * 1.25 + instOrigin.z * 0.048);
          vec3 worldWave = vec3(
            (swellA * 1.35 + swellB * 0.52) * swayAmt,
            -0.32 * abs(swellA) * swayAmt,
            (swellC * 1.05 + swellB * 0.42) * swayAmt
          );
          #ifdef USE_INSTANCING
            mat3 instRot = mat3(instanceMatrix);
            float sx2 = max(0.001, dot(instRot[0], instRot[0]));
            float sy2 = max(0.001, dot(instRot[1], instRot[1]));
            float sz2 = max(0.001, dot(instRot[2], instRot[2]));
            transformed += vec3(
              dot(worldWave, instRot[0]) / sx2,
              dot(worldWave, instRot[1]) / sy2,
              dot(worldWave, instRot[2]) / sz2
            );
          #else
            transformed += worldWave;
          #endif`
        );
    };
    seagrassMat.customProgramCacheKey = () => 'verdant_underwater_seagrass_v2';

    const grassMesh = new THREE.InstancedMesh(grassGeo, seagrassMat, maxTufts);
    grassMesh.renderOrder = 1;
    grassMesh.frustumCulled = false;

    const palette = [0x22b563, 0x2fd073, 0x4bdd84, 0x1e9b74, 0x62d665, 0x35be6a];
    const samples = track.samples;
    const chHalf = track.channelHalfWidth;
    let placedGrass = 0;

    for (let attempt = 0; attempt < maxTufts * 3 && placedGrass < maxTufts; attempt++) {
      let x: number;
      let z: number;
      if (samples.length > 0 && seaRand() < 0.84) {
        // Cluster heavily along the track waterbed & shorelines so meadows are richly visible
        const s = samples[Math.floor(seaRand() * samples.length)];
        const spread = (seaRand() - 0.5) * 2.0 * Math.max(52, chHalf * 1.32);
        const along = (seaRand() - 0.5) * 28;
        x = s.point.x + s.right.x * spread + s.tangent.x * along;
        z = s.point.z + s.right.z * spread + s.tangent.z * along;
      } else {
        const ang = seaRand() * Math.PI * 2;
        const rad = Math.sqrt(seaRand()) * 420;
        x = Math.cos(ang) * rad;
        z = Math.sin(ang) * rad;
      }

      const h = track.sampleMountainHeightAt(x, z);
      if (h > -1.0 || h < -13.5) continue;

      // Keep blades generously tall in deeper channels while staying cleanly submerged beneath y = 0
      const maxAllowScale = Math.max(0.32, Math.min(1.65, (-h - 0.95) / 6.2));
      const sy = THREE.MathUtils.clamp(0.65 + seaRand() * 0.95, 0.32, maxAllowScale);
      const sxz = 0.95 + seaRand() * 1.45;

      seaDummy.position.set(x, h - 0.28, z);
      seaDummy.rotation.set((seaRand() - 0.5) * 0.1, seaRand() * Math.PI * 2, (seaRand() - 0.5) * 0.1);
      seaDummy.scale.set(sxz, sy, sxz);
      seaDummy.updateMatrix();
      grassMesh.setMatrixAt(placedGrass, seaDummy.matrix);

      seaColor.setHex(palette[Math.floor(seaRand() * palette.length)]);
      seaColor.offsetHSL((seaRand() - 0.5) * 0.03, (seaRand() - 0.5) * 0.07, (seaRand() - 0.5) * 0.05);
      grassMesh.setColorAt(placedGrass, seaColor);
      placedGrass++;
    }
    grassMesh.count = placedGrass;
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    group.add(grassMesh);
    instancedMeshes.push(grassMesh);
    geometries.push(grassGeo);
    materials.push(seagrassMat);

    // Seabed river stones & smooth pebbles scattered along the sandy floor
    const maxPebbles = isLowPoly ? 120 : isMediumPoly ? 220 : isUltraPoly ? 420 : 300;
    const pebbleGeo = new THREE.DodecahedronGeometry(1.1, isLowPoly ? 0 : 1);
    const pebbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: isLowPoly,
    });
    const pebbleMesh = new THREE.InstancedMesh(pebbleGeo, pebbleMat, maxPebbles);
    pebbleMesh.renderOrder = 1;
    const pebblePalette = [0x8c826c, 0x737062, 0x9e9072, 0x5d675b, 0xaa9c7d];
    let placedPebbles = 0;

    for (let attempt = 0; attempt < maxPebbles * 3 && placedPebbles < maxPebbles; attempt++) {
      const s = samples.length > 0 ? samples[Math.floor(seaRand() * samples.length)] : null;
      let x: number;
      let z: number;
      if (s && seaRand() < 0.8) {
        const spread = (seaRand() - 0.5) * 2.0 * Math.max(48, chHalf * 1.3);
        x = s.point.x + s.right.x * spread + (seaRand() - 0.5) * 24;
        z = s.point.z + s.right.z * spread + (seaRand() - 0.5) * 24;
      } else {
        const ang = seaRand() * Math.PI * 2;
        const rad = Math.sqrt(seaRand()) * 390;
        x = Math.cos(ang) * rad;
        z = Math.sin(ang) * rad;
      }
      const h = track.sampleMountainHeightAt(x, z);
      if (h > -0.7 || h < -13.5) continue;

      const ps = 0.8 + seaRand() * 2.4;
      seaDummy.position.set(x, h + ps * 0.08, z);
      seaDummy.rotation.set(seaRand() * 0.5, seaRand() * Math.PI * 2, seaRand() * 0.5);
      seaDummy.scale.set(ps * (0.9 + seaRand() * 0.5), ps * (0.35 + seaRand() * 0.25), ps * (0.9 + seaRand() * 0.5));
      seaDummy.updateMatrix();
      pebbleMesh.setMatrixAt(placedPebbles, seaDummy.matrix);
      seaColor.setHex(pebblePalette[Math.floor(seaRand() * pebblePalette.length)]);
      pebbleMesh.setColorAt(placedPebbles, seaColor);
      placedPebbles++;
    }
    pebbleMesh.count = placedPebbles;
    pebbleMesh.instanceMatrix.needsUpdate = true;
    if (pebbleMesh.instanceColor) pebbleMesh.instanceColor.needsUpdate = true;
    group.add(pebbleMesh);
    instancedMeshes.push(pebbleMesh);
    geometries.push(pebbleGeo);
    materials.push(pebbleMat);
  }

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

  const windDir = new THREE.Vector2(0.84, 0.54).normalize();
  const windStrength =
    weather === 'rain' ? 1.55 : weather === 'pollen' ? 1.12 : 0.85;
  const sunDirVec = new THREE.Vector3(...biome.sunPos).normalize();
  const windMaterials: THREE.MeshStandardMaterial[] = [];

  const isSpecialWorld =
    biome.surfaceType !== 'water' || biome.id === 'void_nebula' || biome.id === 'starlight_fjord';

  if (treePositions.length > 0) {
    const aniso = isUltraPoly ? maxAnisotropy : isHighPoly ? Math.min(8, maxAnisotropy) : Math.min(4, maxAnisotropy);
    const barkMaps = createBarkPBRMaps(aniso);
    const pineFrondTex = createPineFrondTexture(aniso);
    const broadLeafTex = createBroadLeafTexture(aniso);
    textures.push(barkMaps.map, barkMaps.roughnessMap, barkMaps.normalMap, pineFrondTex, broadLeafTex);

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

    // Partition trees into 68% layered alpine conifers & 32% broadleaf deciduous canopy trees
    const pineTrees: typeof treePositions = [];
    const broadTrees: typeof treePositions = [];
    treePositions.forEach((tp, idx) => {
      if (isSpecialWorld || idx % 3 !== 2) pineTrees.push(tp);
      else broadTrees.push(tp);
    });

    const barkMat = new THREE.MeshStandardMaterial({
      color: biome.treeTrunk,
      map: isLowPoly ? null : barkMaps.map,
      roughnessMap: isLowPoly ? null : barkMaps.roughnessMap,
      normalMap: isLowPoly ? null : barkMaps.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.94,
      metalness: 0.02,
      flatShading: isLowPoly,
    });
    applyTreeWindShader(barkMat, {
      mode: 'trunk',
      windDir,
      windStrength,
      sunDir: sunDirVec,
      sunColor: biome.sunColor,
      cacheKey: `verdant_tree_trunk_${isLowPoly ? 'lp' : 'pbr'}_v1`,
    });
    windMaterials.push(barkMat);
    materials.push(barkMat);

    // 4a. Layered Conifer / Alpine Fir (branched trunk + arching needle-frond whorls!)
    if (pineTrees.length > 0) {
      const trunkParts: THREE.BufferGeometry[] = [];
      const stemSegs = isLowPoly ? 5 : 7;
      // Flared root buttress + tapered main trunk
      const rootFlare = new THREE.CylinderGeometry(0.4, 0.72, 1.35, stemSegs);
      rootFlare.translate(0, 0.6, 0);
      trunkParts.push(rootFlare);
      const mainStem = new THREE.CylinderGeometry(0.11, 0.42, isSpecialWorld ? 9.8 : 10.6, stemSegs);
      mainStem.translate(0, isSpecialWorld ? 5.2 : 5.6, 0);
      trunkParts.push(mainStem);
      // Exposed lower woody bough arms visible from beneath during low passes
      const limbCount = isLowPoly ? 3 : 5;
      for (let b = 0; b < limbCount; b++) {
        const ang = (b / limbCount) * Math.PI * 2 + 0.3;
        const limbLen = 2.0 + (b % 2) * 0.45;
        const limb = new THREE.CylinderGeometry(0.05, 0.14, limbLen, 5);
        limb.translate(0, limbLen * 0.5, 0);
        limb.rotateZ(1.12);
        limb.rotateY(ang);
        limb.translate(0, 2.35 + (b % 3) * 0.85, 0);
        trunkParts.push(limb);
      }
      const pineTrunkGeo = mergeSimpleGeos(trunkParts);
      const pineTrunks = new THREE.InstancedMesh(pineTrunkGeo, barkMat, pineTrees.length);

      // Build layered phyllotaxis whorls of arched 3D needle-frond cards (zero cones!)
      const frondParts: THREE.BufferGeometry[] = [];
      const tiers = isLowPoly
        ? [
            { y: 2.8, count: 4, width: 3.1, len: 3.4, pitch: 0.34, droop: 0.7 },
            { y: 5.4, count: 4, width: 2.5, len: 2.7, pitch: 0.18, droop: 0.5 },
            { y: 7.9, count: 3, width: 1.8, len: 2.0, pitch: -0.08, droop: 0.32 },
          ]
        : [
            { y: 2.6, count: 6, width: 3.4, len: 3.8, pitch: 0.36, droop: 0.85 },
            { y: 4.3, count: 6, width: 3.0, len: 3.35, pitch: 0.28, droop: 0.72 },
            { y: 6.0, count: 5, width: 2.6, len: 2.85, pitch: 0.16, droop: 0.55 },
            { y: 7.7, count: 5, width: 2.1, len: 2.3, pitch: 0.0, droop: 0.38 },
            { y: 9.2, count: 4, width: 1.55, len: 1.75, pitch: -0.22, droop: 0.22 },
          ];
      tiers.forEach((tier, ti) => {
        for (let k = 0; k < tier.count; k++) {
          const yaw = (k / tier.count) * Math.PI * 2 + ti * 0.62;
          const card = makeArchedFrondCard(tier.width, tier.len, tier.droop, 0.38, isLowPoly);
          card.rotateX(tier.pitch);
          card.rotateZ((k % 2 === 0 ? 1 : -1) * 0.12);
          card.rotateY(yaw);
          card.translate(0, tier.y + (k % 2) * 0.24, 0);
          frondParts.push(card);
        }
      });
      // Vertical crossed apical leader leaf crown
      for (let a = 0; a < 3; a++) {
        const leader = new THREE.PlaneGeometry(1.5, 2.55, 1, 2);
        leader.translate(0, 1.25, 0);
        leader.rotateY((a / 3) * Math.PI);
        leader.translate(0, 9.6, 0);
        frondParts.push(leader);
      }
      const pineFoliageGeo = mergeSimpleGeos(frondParts);

      const pineFoliageMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pineFrondTex,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        roughness: isSpecialWorld ? 0.34 : 0.78,
        metalness: biome.surfaceType === 'cyber' ? 0.45 : 0.02,
        emissive: specialEmissive,
        emissiveIntensity: isSpecialWorld ? 0.42 : 0.0,
      });
      applyTreeWindShader(pineFoliageMat, {
        mode: 'foliage',
        windDir,
        windStrength,
        sunDir: sunDirVec,
        sunColor: biome.sunColor,
        cacheKey: `verdant_pine_foliage_${isSpecialWorld ? 'sp' : 'nat'}_v1`,
      });
      windMaterials.push(pineFoliageMat);

      const pineFoliage = new THREE.InstancedMesh(pineFoliageGeo, pineFoliageMat, pineTrees.length);
      const cA = new THREE.Color(biome.treeLeafA);
      const cB = new THREE.Color(biome.treeLeafB);

      pineTrees.forEach((tp, idx) => {
        dummy.position.set(tp.x, tp.y, tp.z);
        dummy.rotation.set((tp.t - 0.5) * 0.06, tp.rot, (tp.t - 0.5) * 0.05);
        dummy.scale.set(tp.s, tp.s * (0.9 + tp.t * 0.32), tp.s);
        dummy.updateMatrix();
        pineTrunks.setMatrixAt(idx, dummy.matrix);
        pineFoliage.setMatrixAt(idx, dummy.matrix);
        color.copy(cA).lerp(cB, tp.t * 0.75);
        color.offsetHSL((tp.t - 0.5) * 0.04, (tp.t - 0.5) * 0.08, (tp.t - 0.5) * 0.06);
        pineFoliage.setColorAt(idx, color);
      });
      pineTrunks.instanceMatrix.needsUpdate = true;
      pineFoliage.instanceMatrix.needsUpdate = true;
      if (pineFoliage.instanceColor) pineFoliage.instanceColor.needsUpdate = true;
      pineTrunks.computeBoundingSphere();
      pineFoliage.computeBoundingSphere();
      group.add(pineTrunks, pineFoliage);
      instancedMeshes.push(pineTrunks, pineFoliage);
      geometries.push(pineTrunkGeo, pineFoliageGeo);
      materials.push(pineFoliageMat);
    }

    // 4b. Broadleaf Alpine Canopy Trees (forked wooden branches + airy serrated leaf-spray crown!)
    if (broadTrees.length > 0) {
      const bTrunkParts: THREE.BufferGeometry[] = [];
      const bStemSegs = isLowPoly ? 5 : 7;
      const bRoot = new THREE.CylinderGeometry(0.42, 0.76, 1.3, bStemSegs);
      bRoot.translate(0, 0.58, 0);
      bTrunkParts.push(bRoot);
      const bBase = new THREE.CylinderGeometry(0.28, 0.44, 4.4, bStemSegs);
      bBase.translate(0, 2.6, 0);
      bTrunkParts.push(bBase);
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2 + 0.45;
        const len = 3.2 + (b % 2) * 0.65;
        const limb = new THREE.CylinderGeometry(0.08, 0.22, len, 5);
        limb.translate(0, len * 0.5, 0);
        limb.rotateZ(0.55 + (b % 2) * 0.14);
        limb.rotateY(ang);
        limb.translate(0, 3.85 + (b % 2) * 0.35, 0);
        bTrunkParts.push(limb);
      }
      const broadTrunkGeo = mergeSimpleGeos(bTrunkParts);
      const broadTrunks = new THREE.InstancedMesh(broadTrunkGeo, barkMat, broadTrees.length);

      const leafParts: THREE.BufferGeometry[] = [];
      const sprayCount = isLowPoly ? 10 : 18;
      for (let s = 0; s < sprayCount; s++) {
        const frac = s / sprayCount;
        const phi = s * 2.39996; // Golden-angle phyllotaxis spacing
        const rad = 0.8 + Math.sqrt(frac) * 2.5;
        const cy = 5.4 + (1.0 - frac * 0.72) * 3.8 + (s % 2) * 0.35;
        const size = 2.6 + (s % 3) * 0.68;
        const card = makeArchedFrondCard(size, size * 0.95, 0.52, 0.46, isLowPoly);
        card.translate(0, 0, -size * 0.45);
        card.rotateX(-0.35 + (s % 3) * 0.38);
        card.rotateZ((s % 2 === 0 ? 1 : -1) * 0.34);
        card.rotateY(phi);
        card.translate(Math.cos(phi) * rad, cy, Math.sin(phi) * rad);
        leafParts.push(card);
      }
      const broadFoliageGeo = mergeSimpleGeos(leafParts);

      const broadFoliageMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: broadLeafTex,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        roughness: 0.72,
        metalness: 0.02,
      });
      applyTreeWindShader(broadFoliageMat, {
        mode: 'foliage',
        windDir,
        windStrength: windStrength * 1.12,
        sunDir: sunDirVec,
        sunColor: biome.sunColor,
        cacheKey: 'verdant_broadleaf_foliage_v1',
      });
      windMaterials.push(broadFoliageMat);

      const broadFoliage = new THREE.InstancedMesh(broadFoliageGeo, broadFoliageMat, broadTrees.length);
      const cLeafA = new THREE.Color(biome.treeLeafB).offsetHSL(0.02, 0.06, 0.05);
      const cLeafB = new THREE.Color(biome.treeLeafA).offsetHSL(-0.03, 0.05, 0.08);

      broadTrees.forEach((tp, idx) => {
        dummy.position.set(tp.x, tp.y, tp.z);
        dummy.rotation.set((tp.t - 0.5) * 0.06, tp.rot, (tp.t - 0.5) * 0.05);
        dummy.scale.set(tp.s * 0.98, tp.s * (0.9 + tp.t * 0.25), tp.s * 0.98);
        dummy.updateMatrix();
        broadTrunks.setMatrixAt(idx, dummy.matrix);
        broadFoliage.setMatrixAt(idx, dummy.matrix);
        color.copy(cLeafA).lerp(cLeafB, tp.t);
        color.offsetHSL((tp.t - 0.5) * 0.04, 0, (tp.t - 0.5) * 0.07);
        broadFoliage.setColorAt(idx, color);
      });
      broadTrunks.instanceMatrix.needsUpdate = true;
      broadFoliage.instanceMatrix.needsUpdate = true;
      if (broadFoliage.instanceColor) broadFoliage.instanceColor.needsUpdate = true;
      broadTrunks.computeBoundingSphere();
      broadFoliage.computeBoundingSphere();
      group.add(broadTrunks, broadFoliage);
      instancedMeshes.push(broadTrunks, broadFoliage);
      geometries.push(broadTrunkGeo, broadFoliageGeo);
      materials.push(broadFoliageMat);
    }
  }

  // 4c. Instanced Alpine Cliff & Shoreline Boulders textured with shared granite PBR maps!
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
          map: sharedRockMaps?.map ?? null,
          roughnessMap: sharedRockMaps?.roughnessMap ?? null,
          normalMap: sharedRockMaps?.normalMap ?? null,
          normalScale: new THREE.Vector2(1.8, 1.8),
          roughness: 0.94,
          metalness: 0.03,
          envMapIntensity: 0.16,
          flatShading: false,
        });
    const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, rockPositions.length);
    const bCol = new THREE.Color();
    rockPositions.forEach((rp, idx) => {
      dummy.position.set(rp.x, rp.y, rp.z);
      dummy.rotation.set(rp.rx, rp.ry, 0);
      dummy.scale.set(rp.sx, rp.sy, rp.sz);
      dummy.updateMatrix();
      boulders.setMatrixAt(idx, dummy.matrix);
      bCol.set(biome.rockMid).offsetHSL(0, 0, ((idx % 7) - 3) * 0.025);
      boulders.setColorAt(idx, bCol);
    });
    boulders.instanceMatrix.needsUpdate = true;
    if (boulders.instanceColor) boulders.instanceColor.needsUpdate = true;
    boulders.computeBoundingSphere();
    group.add(boulders);
    instancedMeshes.push(boulders);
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
    const terrainShader = terrainMat.userData?.shader as { uniforms?: { uTime?: { value: number } } } | undefined;
    if (terrainShader?.uniforms?.uTime) {
      terrainShader.uniforms.uTime.value = elapsed;
    }
    const grassShader = seagrassMat?.userData?.shader as { uniforms?: { uTime?: { value: number } } } | undefined;
    if (grassShader?.uniforms?.uTime) {
      grassShader.uniforms.uTime.value = elapsed;
    }
    for (const wm of windMaterials) {
      const ws = wm.userData?.shader as { uniforms?: { uTime?: { value: number } } } | undefined;
      if (ws?.uniforms?.uTime) ws.uniforms.uTime.value = elapsed;
    }

    // Drift cloud banks along the active wind direction
    for (const c of cloudBanks) {
      c.mesh.position.x = c.baseX + Math.sin(elapsed * 0.04 * c.speed) * 24 * windDir.x;
      c.mesh.position.z = c.baseZ + Math.sin(elapsed * 0.04 * c.speed) * 24 * windDir.y;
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
    instancedMeshes.forEach((m) => m.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, waterMesh, waterMat, update, setWaterQuality, dispose };
}
