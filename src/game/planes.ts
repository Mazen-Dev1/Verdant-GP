import * as THREE from 'three';
import { PlantSpeciesId } from './types';
import { JetSpec, JetVariantId } from './progression';

export interface PlaneRacerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  propeller: THREE.Group;
  propBlur: THREE.Mesh;
  boostGlow: THREE.Mesh;
  wingtipLeft: THREE.Object3D;
  wingtipRight: THREE.Object3D;
  contactShadow: THREE.Mesh;
  nameTag: THREE.Sprite;
}

interface JetLivery {
  hull: number;
  wing: number;
  accent: number;
  radome: number;
  burnerCore: number;
  burnerOuter: number;
  metalness: number;
  roughness: number;
  variant: JetVariantId;
}

const JET_LIVERIES: Record<PlantSpeciesId, JetLivery> = {
  // F-1: Bright tactical titanium-slate & amber squadron trim
  sunflower: {
    hull: 0x909fad,
    wing: 0x7b8a99,
    accent: 0xf5a623,
    radome: 0x3b444f,
    burnerCore: 0xfef3c7,
    burnerOuter: 0xf97316,
    metalness: 0.48,
    roughness: 0.28,
    variant: 'f1',
  },
  // F-2: Sunlit maritime coastal-blue delta interceptor
  cactus: {
    hull: 0x6787a6,
    wing: 0x54718d,
    accent: 0xff7b36,
    radome: 0x2f3b48,
    burnerCore: 0xe0f2fe,
    burnerOuter: 0x38bdf8,
    metalness: 0.46,
    roughness: 0.29,
    variant: 'f2',
  },
  // F-6: Crisp silver-graphite aggressor with vivid crimson stripes
  mushroom: {
    hull: 0x6c7580,
    wing: 0x58616b,
    accent: 0xef4444,
    radome: 0x2c3138,
    burnerCore: 0xffedd5,
    burnerOuter: 0xef4444,
    metalness: 0.52,
    roughness: 0.27,
    variant: 'f6',
  },
  // F-9: Satin stealth slate forward-swept experimental jet
  bonsai: {
    hull: 0x5b6770,
    wing: 0x4b565e,
    accent: 0x34d399,
    radome: 0x262d33,
    burnerCore: 0xd1fae5,
    burnerOuter: 0x10b981,
    metalness: 0.42,
    roughness: 0.34,
    variant: 'f9',
  },
  // F-14: Bright pearl naval gull-gray variable-sweep fighter
  lotus: {
    hull: 0xc9d3dc,
    wing: 0xb2bec9,
    accent: 0x0ea5e9,
    radome: 0x54606b,
    burnerCore: 0xe0f2fe,
    burnerOuter: 0x3b82f6,
    metalness: 0.44,
    roughness: 0.26,
    variant: 'f14',
  },
};

export interface JetSkinMaps {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
  bumpMap: THREE.Texture;
}

export function createNameTagSprite(
  label: string,
  accentHex: string,
  isPlayer: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const safeText = (label || 'PILOT').trim().slice(0, 14);
  ctx.font = '700 46px "Space Grotesk", "Inter", system-ui, sans-serif';
  const textWidth = ctx.measureText(safeText).width;
  const boxW = Math.min(488, Math.max(176, textWidth + 76));
  const boxH = 74;
  const boxX = (canvas.width - boxW) / 2;
  const boxY = (canvas.height - boxH) / 2;
  const r = 18;

  ctx.beginPath();
  ctx.moveTo(boxX + r, boxY);
  ctx.lineTo(boxX + boxW - r, boxY);
  ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + r);
  ctx.lineTo(boxX + boxW, boxY + boxH - r);
  ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - r, boxY + boxH);
  ctx.lineTo(boxX + r, boxY + boxH);
  ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - r);
  ctx.lineTo(boxX, boxY + r);
  ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
  ctx.closePath();

  ctx.fillStyle = isPlayer ? 'rgba(6, 20, 15, 0.88)' : 'rgba(8, 13, 18, 0.84)';
  ctx.fill();
  ctx.lineWidth = isPlayer ? 4 : 3;
  ctx.strokeStyle = isPlayer ? '#34d399' : accentHex;
  ctx.stroke();

  // Colored pilot accent bar inside tag
  ctx.fillStyle = isPlayer ? '#34d399' : accentHex;
  ctx.fillRect(boxX + 14, boxY + 16, 10, boxH - 32);

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(safeText, canvas.width / 2 + 6, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    depthTest: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(0, 3.05, 0);
  sprite.scale.set(6.8, 1.7, 1);
  return sprite;
}

export function buildJetRacer(
  spec: JetSpec,
  shadowTexture: THREE.Texture,
  skinMaps?: JetSkinMaps,
  lowPoly = false,
  tagLabel?: string,
  isPlayer = false
): PlaneRacerRig {
  const liv: JetLivery = {
    hull: new THREE.Color(spec.hullHex).getHex(),
    wing: new THREE.Color(spec.wingHex).getHex(),
    accent: new THREE.Color(spec.accentHex).getHex(),
    radome: new THREE.Color(spec.radomeHex).getHex(),
    burnerCore: new THREE.Color(spec.burnerCoreHex).getHex(),
    burnerOuter: new THREE.Color(spec.burnerOuterHex).getHex(),
    metalness: spec.metalness,
    roughness: spec.roughness,
    variant: spec.variant as JetVariantId,
  };
  return buildRigInternal(liv, shadowTexture, skinMaps, lowPoly, tagLabel ?? spec.code, spec.accentHex, isPlayer);
}

export function buildPlaneRacer(
  species: PlantSpeciesId,
  shadowTexture: THREE.Texture,
  skinMaps?: JetSkinMaps,
  lowPoly = false
): PlaneRacerRig {
  const liv = JET_LIVERIES[species];
  return buildRigInternal(
    liv,
    shadowTexture,
    skinMaps,
    lowPoly,
    species.toUpperCase(),
    `#${liv.accent.toString(16).padStart(6, '0')}`,
    false
  );
}

/**
 * Helper to extrude a symmetric 2D XZ planform polygon with smooth supersonic beveled edges.
 * Points are ordered for the right side (+X), with Z positive aft and Z negative forward.
 */
function makePlanformGeo(
  pts: [number, number][],
  mirrorX: boolean,
  thickness: number,
  bevelSize = 0.025,
  bevelSegments = 2
): THREE.BufferGeometry {
  const ordered = mirrorX
    ? [...pts].reverse().map(([x, z]) => [-x, z] as [number, number])
    : pts;
  const sh = new THREE.Shape();
  sh.moveTo(ordered[0][0], ordered[0][1]);
  for (let i = 1; i < ordered.length; i++) {
    sh.lineTo(ordered[i][0], ordered[i][1]);
  }
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: thickness,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize * 0.85,
    bevelSize,
    bevelSegments,
  });
  // Rotate so shape Y -> +Z (aft) and extrusion depth -> -Y (centered at -thickness/2)
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a full-width symmetric horizontal polygon (e.g. chined fuselage deck / spine fairing)
 * using explicit left-and-right contour points around X = 0.
 */
function makeSymmetricPlateGeo(
  rightHalfPts: [number, number][],
  thickness: number,
  bevelSize = 0.03,
  bevelSegments = 2
): THREE.BufferGeometry {
  const fullPts: [number, number][] = [
    ...rightHalfPts,
    ...rightHalfPts
      .slice(0, -1)
      .reverse()
      .filter(([x]) => Math.abs(x) > 1e-4)
      .map(([x, z]) => [-x, z] as [number, number]),
  ];
  const sh = new THREE.Shape();
  sh.moveTo(fullPts[0][0], fullPts[0][1]);
  for (let i = 1; i < fullPts.length; i++) {
    sh.lineTo(fullPts[i][0], fullPts[i][1]);
  }
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: thickness,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize * 1.15,
    bevelSize,
    bevelSegments,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

interface AirframeSpec {
  // Fuselage & engine layout
  engineMode: 'single' | 'twin';
  nozzleX: number; // 0 for single, >0 for twin
  nozzleRadius: number;
  nacelleX: number;
  nacelleWidth: number;
  nacelleHeight: number;
  nacelleFrontZ: number;
  nacelleBackZ: number;
  intakeOutset: number;
  hasChineDeck: boolean;
  chineHalfWidth: number;
  // Main wing planform (+X right wing relative to bodyGroup origin, overlapping fuselage shoulder cleanly)
  wingRootX: number;
  wingY: number;
  wingPts: [number, number][]; // local X from wingRootX, local Z
  wingTipLocalX: number; // outer tip X relative to wingRootX
  wingTipZFront: number; // wingtip leading edge Z
  wingTipZBack: number; // wingtip trailing edge Z
  wingThickness: number;
  // Canards
  hasCanards: boolean;
  canardRootX: number;
  canardY: number;
  canardZ: number;
  canardPts: [number, number][];
  // Horizontal stabilators (elevons/tailerons)
  hasTailplane: boolean;
  tailplaneRootX: number; // strictly > nozzleX + nozzleRadius to never clip nozzles!
  tailplaneY: number;
  tailplaneZ: number;
  tailplanePts: [number, number][];
  // Vertical tail fin(s)
  tailType: 'single' | 'twin';
  finX: number;
  finY: number;
  finZStart: number; // inside rear body/nacelle
  finCant: number;
  finHeight: number;
  finRootChord: number;
  finTipLead: number;
  finTipTrail: number;
  // Under-wing aerodynamic fairing pods (or centerline conformal tank on single delta)
  wingPodX: number;
  wingPodY: number;
  wingPodZ: number;
  wingPodLen: number;
  wingPodRadius: number;
  centerPod: boolean;
}

function getAirframeSpec(variant: JetVariantId): AirframeSpec {
  switch (variant) {
    // F-2: Sleek Single-Engine Double-Delta Coastal Interceptor
    case 'f2':
      return {
        engineMode: 'single',
        nozzleX: 0,
        nozzleRadius: 0.42,
        nacelleX: 0.48,
        nacelleWidth: 0.42,
        nacelleHeight: 0.44,
        nacelleFrontZ: -1.62,
        nacelleBackZ: 2.18,
        intakeOutset: 0.04,
        hasChineDeck: true,
        chineHalfWidth: 0.84,
        wingRootX: 0.42,
        wingY: 0.0,
        wingPts: [
          [0, -1.68],
          [0.95, -0.78],
          [3.65, 1.38],
          [3.65, 1.88],
          [0, 1.88],
        ],
        wingTipLocalX: 3.65,
        wingTipZFront: 1.38,
        wingTipZBack: 1.88,
        wingThickness: 0.1,
        hasCanards: false,
        canardRootX: 0,
        canardY: 0,
        canardZ: 0,
        canardPts: [],
        hasTailplane: false,
        tailplaneRootX: 0,
        tailplaneY: 0,
        tailplaneZ: 0,
        tailplanePts: [],
        tailType: 'single',
        finX: 0,
        finY: 0.28,
        finZStart: 0.72,
        finCant: 0,
        finHeight: 1.48,
        finRootChord: 1.46,
        finTipLead: 0.84,
        finTipTrail: 1.38,
        wingPodX: 1.68,
        wingPodY: -0.22,
        wingPodZ: 0.86,
        wingPodLen: 1.15,
        wingPodRadius: 0.125,
        centerPod: true,
      };

    // F-6: Twin-Engine Canard-Delta Aggressor Sprint Fighter
    case 'f6':
      return {
        engineMode: 'twin',
        nozzleX: 0.42,
        nozzleRadius: 0.31,
        nacelleX: 0.5,
        nacelleWidth: 0.48,
        nacelleHeight: 0.46,
        nacelleFrontZ: -1.65,
        nacelleBackZ: 2.26,
        intakeOutset: 0.06,
        hasChineDeck: true,
        chineHalfWidth: 0.9,
        wingRootX: 0.54,
        wingY: 0.02,
        wingPts: [
          [0, -1.25],
          [1.05, -0.45],
          [3.32, 0.76],
          [3.24, 1.36],
          [0, 1.36],
        ],
        wingTipLocalX: 3.28,
        wingTipZFront: 0.76,
        wingTipZBack: 1.36,
        wingThickness: 0.1,
        hasCanards: true,
        canardRootX: 0.44,
        canardY: 0.11,
        canardZ: -1.96,
        canardPts: [
          [0, -0.34],
          [1.22, 0.22],
          [1.1, 0.52],
          [0, 0.4],
        ],
        hasTailplane: true,
        tailplaneRootX: 0.76,
        tailplaneY: 0.01,
        tailplaneZ: 1.88,
        tailplanePts: [
          [0, -0.42],
          [1.25, 0.2],
          [1.14, 0.56],
          [0, 0.44],
        ],
        tailType: 'twin',
        finX: 0.52,
        finY: 0.22,
        finZStart: 0.96,
        finCant: 0.18,
        finHeight: 1.34,
        finRootChord: 1.26,
        finTipLead: 0.72,
        finTipTrail: 1.22,
        wingPodX: 1.82,
        wingPodY: -0.21,
        wingPodZ: 0.58,
        wingPodLen: 1.15,
        wingPodRadius: 0.125,
        centerPod: false,
      };

    // F-9: Forward-Swept Experimental Carving Jet + Wide V-Tails
    case 'f9':
      return {
        engineMode: 'twin',
        nozzleX: 0.41,
        nozzleRadius: 0.3,
        nacelleX: 0.49,
        nacelleWidth: 0.46,
        nacelleHeight: 0.45,
        nacelleFrontZ: -1.68,
        nacelleBackZ: 2.24,
        intakeOutset: 0.06,
        hasChineDeck: true,
        chineHalfWidth: 0.88,
        wingRootX: 0.52,
        wingY: 0.03,
        wingPts: [
          [0, -0.32],
          [3.38, -1.42],
          [3.16, -0.74],
          [0, 1.14],
        ],
        wingTipLocalX: 3.27,
        wingTipZFront: -1.42,
        wingTipZBack: -0.74,
        wingThickness: 0.095,
        hasCanards: true,
        canardRootX: 0.42,
        canardY: 0.09,
        canardZ: -2.02,
        canardPts: [
          [0, -0.36],
          [1.26, 0.24],
          [1.14, 0.52],
          [0, 0.42],
        ],
        hasTailplane: true,
        tailplaneRootX: 0.74,
        tailplaneY: 0.0,
        tailplaneZ: 1.86,
        tailplanePts: [
          [0, -0.4],
          [1.28, 0.26],
          [1.14, 0.6],
          [0, 0.46],
        ],
        tailType: 'twin',
        finX: 0.5,
        finY: 0.2,
        finZStart: 0.94,
        finCant: 0.54,
        finHeight: 1.32,
        finRootChord: 1.24,
        finTipLead: 0.68,
        finTipTrail: 1.18,
        // Placed directly underneath the forward-swept wing chord (NOT floating aft!)
        wingPodX: 1.85,
        wingPodY: -0.2,
        wingPodZ: -0.24,
        wingPodLen: 1.05,
        wingPodRadius: 0.12,
        centerPod: false,
      };

    // F-14: Wide-Body Variable-Sweep Naval Fleet Fighter
    case 'f14':
      return {
        engineMode: 'twin',
        nozzleX: 0.6,
        nozzleRadius: 0.34,
        nacelleX: 0.64,
        nacelleWidth: 0.56,
        nacelleHeight: 0.52,
        nacelleFrontZ: -1.6,
        nacelleBackZ: 2.32,
        intakeOutset: 0.08,
        hasChineDeck: true,
        chineHalfWidth: 1.12,
        wingRootX: 0.74,
        wingY: 0.08,
        wingPts: [
          [0, -1.25],
          [3.88, 0.72],
          [3.78, 1.32],
          [0, 1.02],
        ],
        wingTipLocalX: 3.83,
        wingTipZFront: 0.72,
        wingTipZBack: 1.32,
        wingThickness: 0.105,
        hasCanards: false,
        canardRootX: 0,
        canardY: 0,
        canardZ: 0,
        canardPts: [],
        hasTailplane: true,
        // Mount stabilators strictly outboard of the wide x = +/-0.60 nacelles!
        tailplaneRootX: 0.94,
        tailplaneY: 0.02,
        tailplaneZ: 1.84,
        tailplanePts: [
          [0, -0.5],
          [1.48, 0.32],
          [1.34, 0.74],
          [0, 0.58],
        ],
        tailType: 'twin',
        finX: 0.64,
        finY: 0.25,
        finZStart: 0.98,
        finCant: 0.16,
        finHeight: 1.48,
        finRootChord: 1.3,
        finTipLead: 0.72,
        finTipTrail: 1.24,
        wingPodX: 2.02,
        wingPodY: -0.18,
        wingPodZ: 0.42,
        wingPodLen: 1.2,
        wingPodRadius: 0.13,
        centerPod: false,
      };

    // F-1: Balanced Supersonic Stealth Fighter (Default)
    case 'f1':
    default:
      return {
        engineMode: 'twin',
        nozzleX: 0.4,
        nozzleRadius: 0.31,
        nacelleX: 0.49,
        nacelleWidth: 0.48,
        nacelleHeight: 0.46,
        nacelleFrontZ: -1.66,
        nacelleBackZ: 2.26,
        intakeOutset: 0.06,
        hasChineDeck: true,
        chineHalfWidth: 0.9,
        wingRootX: 0.54,
        wingY: 0.02,
        wingPts: [
          [0, -1.1],
          [3.38, 0.62],
          [3.28, 1.22],
          [0, 1.05],
        ],
        wingTipLocalX: 3.33,
        wingTipZFront: 0.62,
        wingTipZBack: 1.22,
        wingThickness: 0.1,
        hasCanards: false,
        canardRootX: 0,
        canardY: 0,
        canardZ: 0,
        canardPts: [],
        hasTailplane: true,
        tailplaneRootX: 0.74,
        tailplaneY: 0.01,
        tailplaneZ: 1.86,
        tailplanePts: [
          [0, -0.44],
          [1.36, 0.28],
          [1.24, 0.64],
          [0, 0.48],
        ],
        tailType: 'twin',
        finX: 0.52,
        finY: 0.22,
        finZStart: 0.96,
        finCant: 0.34,
        finHeight: 1.32,
        finRootChord: 1.24,
        finTipLead: 0.7,
        finTipTrail: 1.2,
        wingPodX: 1.86,
        wingPodY: -0.21,
        wingPodZ: 0.38,
        wingPodLen: 1.16,
        wingPodRadius: 0.125,
        centerPod: false,
      };
  }
}

function buildRigInternal(
  liv: JetLivery,
  shadowTexture: THREE.Texture,
  skinMaps?: JetSkinMaps,
  lowPoly = false,
  tagLabel = 'PILOT',
  accentHex = '#34d399',
  isPlayer = false
): PlaneRacerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const nameTag = createNameTagSprite(tagLabel, accentHex, isPlayer);
  const af = getAirframeSpec(liv.variant);

  // Aerospace PBR material suite: distinct separation between clearcoat airframe paint,
  // matte dielectric radome, brushed anisotropic titanium exhaust, and iridescent canopy glass.
  const hullMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.hull, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: liv.hull,
        map: skinMaps?.map ?? null,
        roughnessMap: skinMaps?.roughnessMap ?? null,
        bumpMap: skinMaps?.bumpMap ?? null,
        bumpScale: 0.052,
        metalness: Math.min(0.84, liv.metalness + 0.12),
        roughness: Math.max(0.20, liv.roughness - 0.04),
        clearcoat: 0.56,
        clearcoatRoughness: 0.16,
        reflectivity: 0.85,
        sheen: 0.12,
        sheenRoughness: 0.42,
        envMapIntensity: 0.58,
      });

  const wingMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.wing, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: liv.wing,
        map: skinMaps?.map ?? null,
        roughnessMap: skinMaps?.roughnessMap ?? null,
        bumpMap: skinMaps?.bumpMap ?? null,
        bumpScale: 0.046,
        metalness: Math.min(0.78, liv.metalness + 0.08),
        roughness: Math.max(0.22, liv.roughness - 0.02),
        clearcoat: 0.46,
        clearcoatRoughness: 0.22,
        reflectivity: 0.8,
        envMapIntensity: 0.52,
      });

  const accentMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.accent, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: liv.accent,
        roughness: 0.24,
        metalness: 0.22,
        clearcoat: 0.72,
        clearcoatRoughness: 0.14,
        reflectivity: 0.9,
        envMapIntensity: 0.55,
      });

  // Matte radar-absorbent dielectric nose radome (clear contrast against glossy painted hull)
  const radomeMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.radome, flatShading: true })
    : new THREE.MeshStandardMaterial({
        color: liv.radome,
        roughness: 0.74,
        metalness: 0.08,
        envMapIntensity: 0.22,
      });

  // Brushed anisotropic bare titanium for exhaust petals, intake splitter lips, and pitot probe
  const titaniumMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: 0x7a848e, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: 0x9aa6b2,
        roughness: 0.24,
        metalness: 0.88,
        anisotropy: 0.78,
        anisotropyRotation: Math.PI * 0.5,
        clearcoat: 0.14,
        clearcoatRoughness: 0.28,
        envMapIntensity: 0.88,
      });

  const intakeDarkMat = new THREE.MeshStandardMaterial({
    color: 0x090e13,
    roughness: 0.90,
    metalness: 0.10,
    side: THREE.DoubleSide,
    envMapIntensity: 0.12,
  });

  // Gold-tinted anti-glare fighter canopy glass with physically-based Fresnel iridescence
  const canopyMat = lowPoly
    ? new THREE.MeshLambertMaterial({
        color: 0x223b4e,
        flatShading: true,
        transparent: true,
        opacity: 0.85,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x162b3c,
        roughness: 0.06,
        metalness: 0.18,
        ior: 1.52,
        reflectivity: 1.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 0.45,
        iridescenceIOR: 1.42,
        iridescenceThicknessRange: [180, 420],
        envMapIntensity: 0.95,
        transparent: true,
        opacity: 0.80,
      });

  const hudGlassMat = new THREE.MeshBasicMaterial({
    color: 0x38f2b8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const segs = lowPoly ? 8 : 22;

  // =========================================================================
  // 1. SCULPTED CHINED LIFTING-BODY FUSELAGE + SEAMLESS NOSE + RADOME
  // =========================================================================

  // Contoured central hull spine + chined LERX deck plate (eliminates boxy edges!)
  const hw = af.chineHalfWidth;
  const chineRightPts: [number, number][] = [
    [0.0, -2.55],
    [0.44, -2.18],
    [hw * 0.72, -1.55],
    [hw, -0.75],
    [hw * 0.94, 0.95],
    [af.engineMode === 'single' ? 0.56 : af.nozzleX + af.nozzleRadius + 0.1, af.nacelleBackZ - 0.04],
    [0.0, af.nacelleBackZ - 0.04],
  ];
  const centerDeck = new THREE.Mesh(
    makeSymmetricPlateGeo(chineRightPts, 0.34, lowPoly ? 0.025 : 0.048, lowPoly ? 1 : 3),
    hullMat
  );
  centerDeck.position.set(0, -0.02, 0);
  centerDeck.castShadow = !lowPoly;
  centerDeck.receiveShadow = !lowPoly;
  bodyGroup.add(centerDeck);

  // Smooth contoured upper fuselage + dorsal spine lofted continuously from nose neck (-2.25) to tail bulkhead (+2.24)
  const dorsalPts = [
    new THREE.Vector2(0.0, 2.26),
    new THREE.Vector2(0.24, 2.22),
    new THREE.Vector2(0.32, 1.85),
    new THREE.Vector2(0.38, 1.25),
    new THREE.Vector2(0.43, 0.45),
    new THREE.Vector2(0.45, -0.45),
    new THREE.Vector2(0.43, -0.95),
    new THREE.Vector2(0.48, -1.55),
    new THREE.Vector2(0.46, -2.02),
    new THREE.Vector2(0.34, -2.28),
  ].map(([r, z]) => new THREE.Vector2(r, 2.26 - z)); // rotateX(PI/2): Lathe y maps to +Z? Let's keep explicit coordinate transform:
  // LatheGeometry revolves around +Y. Rotating by -PI/2 around X maps local +Y -> -Z (forward)!
  // Let's use explicit forward = local +Y from z=-2.15 (y=0) to z=+2.24 (y=-4.39)? Wait: cleaner to map localY directly:
  void dorsalPts;

  const spinePts = [
    new THREE.Vector2(0.0, 0.0), // back end z = +2.24
    new THREE.Vector2(af.engineMode === 'single' ? 0.42 : 0.3, 0.06),
    new THREE.Vector2(0.35, 0.52),
    new THREE.Vector2(0.4, 1.15),
    new THREE.Vector2(0.44, 1.95),
    new THREE.Vector2(0.45, 2.85), // behind canopy (-0.61)
    new THREE.Vector2(0.46, 3.45), // cockpit shoulder (-1.21)
    new THREE.Vector2(0.43, 3.92), // windscreen (-1.68)
    new THREE.Vector2(0.34, 4.26), // nose neck (-2.02)
    new THREE.Vector2(0.0, 4.34),
  ];
  const spineGeo = new THREE.LatheGeometry(spinePts, segs);
  // Rotate -PI/2 around X: Lathe +Y becomes -Z (forward)
  spineGeo.rotateX(-Math.PI / 2);
  spineGeo.scale(1.12, 0.72, 1.0);
  const dorsalSpine = new THREE.Mesh(spineGeo, hullMat);
  dorsalSpine.position.set(0, 0.14, 2.24);
  dorsalSpine.castShadow = !lowPoly;
  dorsalSpine.receiveShadow = !lowPoly;
  bodyGroup.add(dorsalSpine);

  // Subtle dorsal crest accent stripe seated flush along top centerline
  const dorsalAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.045, 2.15),
    accentMat
  );
  dorsalAccent.position.set(0, 0.465, 0.52);
  bodyGroup.add(dorsalAccent);

  // Smooth Forward Nose Cone + Ogive Dielectric Radome (exact radius 0.235 junction -> ZERO step seam!)
  const nosePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.12),
    new THREE.Vector2(0.45, 0.45),
    new THREE.Vector2(0.37, 0.92),
    new THREE.Vector2(0.28, 1.35),
    new THREE.Vector2(0.215, 1.68), // matches radome base cleanly!
  ];
  const noseGeo = new THREE.LatheGeometry(nosePts, segs).rotateX(-Math.PI / 2);
  noseGeo.scale(1.06, 0.78, 1.0);
  const nose = new THREE.Mesh(noseGeo, hullMat);
  nose.position.set(0, 0.03, -1.86); // front ends at z = -3.54
  nose.castShadow = !lowPoly;
  bodyGroup.add(nose);

  const radomePts = [
    new THREE.Vector2(0.215, 0.0),
    new THREE.Vector2(0.175, 0.26),
    new THREE.Vector2(0.12, 0.54),
    new THREE.Vector2(0.055, 0.78),
    new THREE.Vector2(0.0, 0.92),
  ];
  const radomeGeo = new THREE.LatheGeometry(radomePts, segs).rotateX(-Math.PI / 2);
  radomeGeo.scale(1.06, 0.78, 1.0);
  const radome = new THREE.Mesh(radomeGeo, radomeMat);
  radome.position.set(0, 0.03, -3.53); // seamless junction at z = -3.53 -> tip -4.45
  radome.castShadow = !lowPoly;
  bodyGroup.add(radome);

  // Supersonic pitot sensor needle
  const pitot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.024, 0.56, lowPoly ? 4 : 8).rotateX(Math.PI / 2),
    titaniumMat
  );
  pitot.position.set(0, 0.03, -4.68);
  bodyGroup.add(pitot);

  // =========================================================================
  // 2. RECESSED COCKPIT TUB + HUD COMBINER + STREAMLINED BUBBLE CANOPY + FLUSH SILL
  // =========================================================================

  const cockpitTub = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.85, 4, 10).rotateX(Math.PI / 2),
    intakeDarkMat
  );
  cockpitTub.scale.set(1.05, 0.35, 1.0);
  cockpitTub.position.set(0, 0.36, -1.46);
  bodyGroup.add(cockpitTub);

  const seatHeadrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.3, 0.12),
    intakeDarkMat
  );
  seatHeadrest.position.set(0, 0.48, -1.16);
  seatHeadrest.rotation.x = -0.18;
  bodyGroup.add(seatHeadrest);

  const pilotHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, lowPoly ? 6 : 12, lowPoly ? 5 : 10),
    lowPoly
      ? new THREE.MeshLambertMaterial({ color: 0xe2e8f0, flatShading: true })
      : new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.22 })
  );
  pilotHelmet.position.set(0, 0.51, -1.36);
  bodyGroup.add(pilotHelmet);

  // Gold/dark fighter helmet visor
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 10, 8, 0, Math.PI, 0.2, 1.15),
    titaniumMat
  );
  visor.position.copy(pilotHelmet.position);
  visor.rotation.y = Math.PI;
  bodyGroup.add(visor);

  // Crisp green holographic HUD combiner glass in front of pilot
  const hudGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.15),
    hudGlassMat
  );
  hudGlass.position.set(0, 0.51, -1.78);
  hudGlass.rotation.x = -0.58;
  bodyGroup.add(hudGlass);

  // Teardrop glass canopy
  const canopyGeo = new THREE.SphereGeometry(0.36, lowPoly ? 8 : 22, lowPoly ? 6 : 14);
  canopyGeo.scale(0.84, 0.66, 2.55);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.42, -1.48);
  bodyGroup.add(canopy);

  // Flush horizontal cockpit canopy sill perimeter frame (elliptical XZ collar seated flush on spine!)
  const sillGeo = new THREE.TorusGeometry(0.33, 0.032, lowPoly ? 5 : 8, lowPoly ? 14 : 28);
  sillGeo.rotateX(Math.PI / 2);
  sillGeo.scale(0.96, 1.0, 2.75);
  const canopySill = new THREE.Mesh(sillGeo, radomeMat);
  canopySill.position.set(0, 0.37, -1.48);
  canopySill.rotation.x = 0.035;
  bodyGroup.add(canopySill);

  // Subtle curved canopy bow divider frame arching over windscreen cleanly matched to glass surface
  const bowGeo = new THREE.TorusGeometry(0.305, 0.02, 6, 18, Math.PI);
  bowGeo.scale(0.98, 0.84, 1.0);
  const canopyBow = new THREE.Mesh(bowGeo, radomeMat);
  canopyBow.position.set(0, 0.4, -1.72);
  canopyBow.rotation.x = -0.16;
  bodyGroup.add(canopyBow);

  // =========================================================================
  // 3. TAPERED SUPERSONIC ENGINE NACELLES & FORWARD-FACING INTAKE DUCTS
  // =========================================================================

  const nacelleLen = af.nacelleBackZ - af.nacelleFrontZ;
  const nacelleMidZ = (af.nacelleFrontZ + af.nacelleBackZ) * 0.5;

  for (const side of [-1, 1] as const) {
    // Full-length sculpted intake-to-exhaust nacelle body (no gap before nozzles!)
    const nacProfilePts: [number, number][] = [
      [0.0, af.nacelleFrontZ],
      [af.nacelleWidth * 0.48, af.nacelleFrontZ + 0.08],
      [af.nacelleWidth * 0.54, af.nacelleFrontZ + 0.85],
      [af.nacelleWidth * 0.52, af.nacelleBackZ - 0.55],
      [af.nacelleWidth * 0.44, af.nacelleBackZ],
      [0.0, af.nacelleBackZ],
    ];
    const nacelleMesh = new THREE.Mesh(
      makeSymmetricPlateGeo(nacProfilePts, af.nacelleHeight, lowPoly ? 0.02 : 0.045, lowPoly ? 1 : 3),
      hullMat
    );
    nacelleMesh.position.set(side * af.nacelleX, -0.04, 0);
    nacelleMesh.castShadow = !lowPoly;
    nacelleMesh.receiveShadow = !lowPoly;
    bodyGroup.add(nacelleMesh);

    // Metallic supersonic splitter lip & recessed forward-facing dark air inlet tunnel
    const lipGeo = new THREE.BoxGeometry(
      af.nacelleWidth * 0.88,
      af.nacelleHeight * 0.82,
      0.16
    );
    const lip = new THREE.Mesh(lipGeo, titaniumMat);
    lip.position.set(side * (af.nacelleX + af.intakeOutset), -0.04, af.nacelleFrontZ + 0.02);
    lip.rotation.y = side * -0.08;
    bodyGroup.add(lip);

    // Recessed forward-facing black compressor cavity (slightly inset inside lip)
    const duct = new THREE.Mesh(
      new THREE.PlaneGeometry(af.nacelleWidth * 0.72, af.nacelleHeight * 0.64),
      intakeDarkMat
    );
    duct.position.set(side * (af.nacelleX + af.intakeOutset), -0.04, af.nacelleFrontZ - 0.062);
    duct.rotation.y = Math.PI + side * -0.08;
    bodyGroup.add(duct);

    // Flush squadron trim stripe embedded along nacelle flank
    const trimStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.11, nacelleLen * 0.56),
      accentMat
    );
    trimStripe.position.set(
      side * (af.nacelleX + af.nacelleWidth * 0.54 + 0.02),
      0.0,
      nacelleMidZ + 0.12
    );
    bodyGroup.add(trimStripe);
  }

  // On F-2 (single centerline nozzle), sculpt a clean central engine tail fairing closing cleanly into the single nozzle
  if (af.engineMode === 'single') {
    const tailFairing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.58, 1.35, segs).rotateX(Math.PI / 2),
      hullMat
    );
    tailFairing.scale.set(1.08, 0.88, 1.0);
    tailFairing.position.set(0, -0.02, 1.62);
    tailFairing.castShadow = !lowPoly;
    bodyGroup.add(tailFairing);
  }

  // =========================================================================
  // 4. VARIANT-SPECIFIC WINGS, CANARDS, WINGTIP RAILS, NAV LIGHTS & CONFORMAL PODS
  // =========================================================================

  const rightWing = new THREE.Mesh(
    makePlanformGeo(af.wingPts, false, af.wingThickness, 0.022, lowPoly ? 1 : 2),
    wingMat
  );
  rightWing.position.set(af.wingRootX, af.wingY, 0);
  rightWing.castShadow = !lowPoly;
  rightWing.receiveShadow = !lowPoly;
  bodyGroup.add(rightWing);

  const leftWing = new THREE.Mesh(
    makePlanformGeo(af.wingPts, true, af.wingThickness, 0.022, lowPoly ? 1 : 2),
    wingMat
  );
  leftWing.position.set(-af.wingRootX, af.wingY, 0);
  leftWing.castShadow = !lowPoly;
  leftWing.receiveShadow = !lowPoly;
  bodyGroup.add(leftWing);

  // Wing leading-edge squadron trim strip on outer half for extra silhouette pop
  const tipSpan = af.wingRootX + af.wingTipLocalX;
  const tipMidZ = (af.wingTipZFront + af.wingTipZBack) * 0.5;
  const tipChord = Math.max(0.65, af.wingTipZBack - af.wingTipZFront);

  // Forward Canard Foreplanes (F-6 & F-9)
  if (af.hasCanards) {
    for (const side of [-1, 1] as const) {
      const canGeo = makePlanformGeo(af.canardPts, side === -1, 0.055, 0.014, 1);
      const can = new THREE.Mesh(canGeo, accentMat);
      can.position.set(side * af.canardRootX, af.canardY, af.canardZ);
      can.castShadow = !lowPoly;
      bodyGroup.add(can);
    }
  }

  // Exact wingtip anchors for contrails & flush wingtip rails
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-tipSpan, af.wingY, tipMidZ);
  bodyGroup.add(wingtipLeft);

  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(tipSpan, af.wingY, tipMidZ);
  bodyGroup.add(wingtipRight);

  // Wingtip aerodynamic rails & red/green navigation beacons mounted flush on actual wingtips
  const railLen = Math.max(1.05, tipChord + 0.48);
  const navGeo = new THREE.SphereGeometry(0.072, 8, 8);

  for (const side of [-1, 1] as const) {
    const rail = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, railLen, 4, 8).rotateX(Math.PI / 2),
      radomeMat
    );
    rail.scale.set(0.72, 1.15, 1.0);
    rail.position.set(side * tipSpan, af.wingY, tipMidZ - 0.06);
    bodyGroup.add(rail);

    const navLight = new THREE.Mesh(
      navGeo,
      new THREE.MeshBasicMaterial({ color: side === -1 ? 0xff3b3b : 0x34f57a })
    );
    navLight.position.set(side * tipSpan, af.wingY + 0.01, af.wingTipZFront + 0.04);
    bodyGroup.add(navLight);

    // Flush under-wing pylon + sleek drop pod anchored directly under each variant's actual wing chord!
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.17, af.wingPodLen * 0.46),
      radomeMat
    );
    pylon.position.set(side * af.wingPodX, af.wingY - 0.1, af.wingPodZ);
    bodyGroup.add(pylon);

    const pod = new THREE.Mesh(
      new THREE.CapsuleGeometry(af.wingPodRadius, af.wingPodLen, 5, 10).rotateX(Math.PI / 2),
      hullMat
    );
    pod.position.set(side * af.wingPodX, af.wingPodY, af.wingPodZ);
    pod.castShadow = !lowPoly;
    bodyGroup.add(pod);

    const podNose = new THREE.Mesh(
      new THREE.SphereGeometry(af.wingPodRadius * 0.96, 8, 6),
      accentMat
    );
    podNose.scale.set(1, 1, 1.4);
    podNose.position.set(side * af.wingPodX, af.wingPodY, af.wingPodZ - af.wingPodLen * 0.52);
    bodyGroup.add(podNose);
  }

  // Centerline conformal belly pod on F-2 coastal interceptor
  if (af.centerPod) {
    const cPod = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.15, 1.45, 5, 10).rotateX(Math.PI / 2),
      hullMat
    );
    cPod.position.set(0, -0.34, 0.05);
    cPod.castShadow = !lowPoly;
    bodyGroup.add(cPod);
  }

  // =========================================================================
  // 5. HORIZONTAL STABILATORS & VERTICAL TAIL FINS (ZERO CLIPPING / FLOATING!)
  // =========================================================================

  if (af.hasTailplane) {
    for (const side of [-1, 1] as const) {
      const hGeo = makePlanformGeo(af.tailplanePts, side === -1, 0.065, 0.014, 1);
      const hStab = new THREE.Mesh(hGeo, wingMat);
      hStab.position.set(side * af.tailplaneRootX, af.tailplaneY, af.tailplaneZ);
      hStab.castShadow = !lowPoly;
      hStab.receiveShadow = !lowPoly;
      bodyGroup.add(hStab);
    }
  }

  // Vertical Stabilizer(s) seated securely inside nacelle/spine top up to Z <= nacelleBackZ
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(af.finRootChord, 0);
  finShape.lineTo(af.finTipTrail, af.finHeight);
  finShape.lineTo(af.finTipLead, af.finHeight);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.068,
    bevelEnabled: !lowPoly,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  // Rotate so shape +X -> +Z (aft), +Y stays +Y (up), thickness centered on X = 0!
  finGeo.rotateY(-Math.PI / 2);
  // Wait: check ExtrudeGeometry + rotateY(-PI/2):
  // Shape (x, y, z_extrude) -> rotateY(-PI/2): x' = -z_extrude, z' = +x!
  // Let's make it strictly positive +Z with centered X:
  finGeo.translate(0.034, 0, 0);
  finGeo.computeVertexNormals();

  if (af.tailType === 'single') {
    const fin = new THREE.Mesh(finGeo, hullMat);
    fin.position.set(0, af.finY, af.finZStart);
    fin.castShadow = !lowPoly;
    fin.receiveShadow = !lowPoly;
    bodyGroup.add(fin);

    // Sleek angled dorsal rudder flash flush at fin tip
    const tipMid = (af.finTipLead + af.finTipTrail) * 0.5;
    const tipSpanLen = af.finTipTrail - af.finTipLead;
    const finCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.16, tipSpanLen * 0.94),
      accentMat
    );
    finCap.position.set(0, af.finY + af.finHeight - 0.08, af.finZStart + tipMid);
    bodyGroup.add(finCap);
  } else {
    const tipMid = (af.finTipLead + af.finTipTrail) * 0.5;
    const tipSpanLen = af.finTipTrail - af.finTipLead;
    for (const side of [-1, 1] as const) {
      const fin = new THREE.Mesh(finGeo, hullMat);
      fin.position.set(side * af.finX, af.finY, af.finZStart);
      fin.rotation.z = -side * af.finCant;
      fin.castShadow = !lowPoly;
      fin.receiveShadow = !lowPoly;
      bodyGroup.add(fin);

      // Flush wingtip squadron flash aligned identically to fin cant & top chord
      const capHeight = af.finHeight - 0.08;
      const finCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.088, 0.16, tipSpanLen * 0.94),
        accentMat
      );
      finCap.position.set(
        side * (af.finX + Math.sin(af.finCant) * capHeight),
        af.finY + Math.cos(af.finCant) * capHeight,
        af.finZStart + tipMid
      );
      finCap.rotation.z = -side * af.finCant;
      bodyGroup.add(finCap);
    }
  }

  // =========================================================================
  // 6. TITANIUM CONVERGENT-DIVERGENT NOZZLE(S) + MACH-DIAMOND AFTERBURNERS
  // =========================================================================

  const nozzleZ = af.nacelleBackZ + 0.18;
  const boostGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.01, 0.01),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 })
  );
  boostGlow.position.set(0, -0.02, nozzleZ + 0.16);
  bodyGroup.add(boostGlow);

  const nozzleXs = af.engineMode === 'single' ? [0] : [-af.nozzleX, af.nozzleX];
  const flameScale = af.engineMode === 'single' ? 1.24 : 1.0;

  const outerFlameGeo = new THREE.ConeGeometry(
    af.nozzleRadius * 0.86,
    2.45 * flameScale,
    lowPoly ? 8 : 14
  ).rotateX(Math.PI / 2);
  outerFlameGeo.translate(0, 0, 1.22 * flameScale);

  const innerFlameGeo = new THREE.ConeGeometry(
    af.nozzleRadius * 0.44,
    1.55 * flameScale,
    lowPoly ? 8 : 12
  ).rotateX(Math.PI / 2);
  innerFlameGeo.translate(0, 0, 0.77 * flameScale);

  for (const nx of nozzleXs) {
    // Tapered titanium feather-petal exhaust ring attached flush into nacelle bulkhead
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(
        af.nozzleRadius * 0.84,
        af.nozzleRadius * 1.04,
        0.48,
        lowPoly ? 10 : 18
      ).rotateX(Math.PI / 2),
      titaniumMat
    );
    nozzle.position.set(nx, -0.02, nozzleZ);
    nozzle.castShadow = !lowPoly;
    bodyGroup.add(nozzle);

    // Inner exhaust collar lip
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(af.nozzleRadius * 0.82, 0.032, 6, 16),
      radomeMat
    );
    collar.position.set(nx, -0.02, nozzleZ + 0.23);
    bodyGroup.add(collar);

    const interior = new THREE.Mesh(
      new THREE.CircleGeometry(af.nozzleRadius * 0.78, 14),
      intakeDarkMat
    );
    interior.position.set(nx, -0.02, nozzleZ + 0.235);
    bodyGroup.add(interior);

    // Outer plasma cone + inner Mach core (order: even=outer, odd=inner for engine.ts modulation!)
    const outerFlame = new THREE.Mesh(
      outerFlameGeo,
      new THREE.MeshBasicMaterial({
        color: liv.burnerOuter,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    outerFlame.position.set(nx, 0, 0.04);
    boostGlow.add(outerFlame);

    const innerFlame = new THREE.Mesh(
      innerFlameGeo,
      new THREE.MeshBasicMaterial({
        color: liv.burnerCore,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    innerFlame.position.set(nx, 0, 0.04);
    boostGlow.add(innerFlame);
  }

  // Compatibility stubs (propeller unused on supersonic jets)
  const propeller = new THREE.Group();
  const propBlur = new THREE.Mesh(
    new THREE.PlaneGeometry(0.01, 0.01),
    new THREE.MeshBasicMaterial({ visible: false })
  );

  // Soft water-reflection shadow quad (attached directly to scene in world space by engine!)
  const shadowGeo = new THREE.PlaneGeometry(9.4, 8.8);
  shadowGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.34,
    })
  );

  return {
    root,
    bodyGroup,
    propeller,
    propBlur,
    boostGlow,
    wingtipLeft,
    wingtipRight,
    contactShadow,
    nameTag,
  };
}
