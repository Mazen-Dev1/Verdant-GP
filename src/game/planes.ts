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
  variant: 'f1' | 'f2' | 'f6' | 'f9' | 'f14';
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
  return buildRigInternal(liv, shadowTexture, skinMaps, lowPoly, species.toUpperCase(), `#${liv.accent.toString(16).padStart(6, '0')}`, false);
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

  // Next-gen aerospace satin-metallic clearcoat paint (or ultra-light flat Low Poly)
  const hullMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.hull, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: liv.hull,
        map: skinMaps?.map ?? null,
        roughnessMap: skinMaps?.roughnessMap ?? null,
        bumpMap: skinMaps?.bumpMap ?? null,
        bumpScale: 0.048,
        metalness: Math.min(0.78, liv.metalness + 0.08),
        roughness: Math.max(0.18, liv.roughness - 0.04),
        clearcoat: 0.28,
        clearcoatRoughness: 0.34,
        sheen: 0.14,
        sheenRoughness: 0.45,
        envMapIntensity: 0.38,
      });

  const wingMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.wing, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: liv.wing,
        map: skinMaps?.map ?? null,
        roughnessMap: skinMaps?.roughnessMap ?? null,
        bumpMap: skinMaps?.bumpMap ?? null,
        bumpScale: 0.042,
        metalness: Math.min(0.72, liv.metalness + 0.06),
        roughness: Math.max(0.22, liv.roughness),
        clearcoat: 0.22,
        clearcoatRoughness: 0.38,
        envMapIntensity: 0.34,
      });

  const accentMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.accent, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: liv.accent,
        roughness: 0.38,
        metalness: 0.25,
        clearcoat: 0.35,
        clearcoatRoughness: 0.28,
        envMapIntensity: 0.32,
      });

  const radomeMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: liv.radome, flatShading: true })
    : new THREE.MeshStandardMaterial({
        color: liv.radome,
        roughness: 0.68,
        metalness: 0.12,
        envMapIntensity: 0.22,
      });

  const titaniumMat = lowPoly
    ? new THREE.MeshLambertMaterial({ color: 0x7a848e, flatShading: true })
    : new THREE.MeshPhysicalMaterial({
        color: 0x8a95a0,
        roughness: 0.32,
        metalness: 0.72,
        clearcoat: 0.18,
        envMapIntensity: 0.46,
      });

  const intakeDarkMat = new THREE.MeshBasicMaterial({
    color: 0x0b1016,
  });

  // Anti-glare tinted fighter HUD canopy glass with subtle iridescence
  const canopyMat = lowPoly
    ? new THREE.MeshLambertMaterial({
        color: 0x223b4e,
        flatShading: true,
        transparent: true,
        opacity: 0.85,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x182d3d,
        roughness: 0.16,
        metalness: 0.14,
        clearcoat: 0.45,
        clearcoatRoughness: 0.18,
        iridescence: 0.24,
        iridescenceIOR: 1.35,
        envMapIntensity: 0.42,
        transparent: true,
        opacity: 0.84,
      });

  // 1. Sleek Blended Lifting-Body Fuselage (forward = -Z)
  const coreBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.56, 4.15),
    hullMat
  );
  coreBody.position.set(0, 0.0, 0.2);
  coreBody.castShadow = !lowPoly;
  coreBody.receiveShadow = !lowPoly;
  bodyGroup.add(coreBody);

  // Dorsal spine fairing curving smoothly behind cockpit
  const spineGeo = new THREE.CylinderGeometry(0.32, 0.44, 3.25, lowPoly ? 6 : 14).rotateX(Math.PI / 2);
  spineGeo.scale(1.05, 0.65, 1.0);
  const spine = new THREE.Mesh(spineGeo, hullMat);
  spine.position.set(0, 0.34, 0.55);
  spine.castShadow = !lowPoly;
  bodyGroup.add(spine);

  // Aerodynamic nose fuselage section
  const nosePts = [
    new THREE.Vector2(0.0, 2.35),
    new THREE.Vector2(0.06, 2.18),
    new THREE.Vector2(0.2, 1.75),
    new THREE.Vector2(0.38, 1.15),
    new THREE.Vector2(0.56, 0.45),
    new THREE.Vector2(0.62, 0.0),
  ];
  const noseGeo = new THREE.LatheGeometry(nosePts, lowPoly ? 7 : 20).rotateX(-Math.PI / 2);
  noseGeo.scale(1.02, 0.78, 1.0);
  const nose = new THREE.Mesh(noseGeo, hullMat);
  nose.position.set(0, 0.0, -1.85);
  nose.castShadow = !lowPoly;
  bodyGroup.add(nose);

  // Dark dielectric radar nose cone (radome)
  const radomeGeo = new THREE.ConeGeometry(0.26, 1.15, lowPoly ? 6 : 18).rotateX(-Math.PI / 2);
  radomeGeo.scale(1.0, 0.82, 1.0);
  const radome = new THREE.Mesh(radomeGeo, radomeMat);
  radome.position.set(0, -0.02, -3.72);
  bodyGroup.add(radome);

  // Fine supersonic pitot probe spike
  const pitot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.028, 0.72, lowPoly ? 4 : 6).rotateX(Math.PI / 2),
    titaniumMat
  );
  pitot.position.set(0, -0.02, -4.55);
  bodyGroup.add(pitot);

  // 2. Cockpit Glass Canopy + Pilot Helmet & Seat Silhouette
  const seatBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.42, 0.14),
    intakeDarkMat
  );
  seatBack.position.set(0, 0.36, -1.12);
  bodyGroup.add(seatBack);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, lowPoly ? 6 : 12, lowPoly ? 5 : 10),
    lowPoly
      ? new THREE.MeshLambertMaterial({ color: 0xe2e8f0, flatShading: true })
      : new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.2 })
  );
  helmet.position.set(0, 0.44, -1.32);
  bodyGroup.add(helmet);

  const canopyGeo = new THREE.SphereGeometry(0.42, lowPoly ? 7 : 20, lowPoly ? 5 : 14);
  canopyGeo.scale(0.84, 0.68, 2.38);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.38, -1.45);
  bodyGroup.add(canopy);

  const canopyRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.032, 8, 20, Math.PI),
    radomeMat
  );
  canopyRim.position.set(0, 0.34, -1.08);
  bodyGroup.add(canopyRim);

  // 3. Twin Side Supersonic Air Intakes + Dark Splitter Ducts
  for (const side of [-1, 1] as const) {
    const intakeHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.52, 2.6),
      hullMat
    );
    intakeHousing.position.set(side * 0.78, -0.04, -0.45);
    intakeHousing.castShadow = true;
    bodyGroup.add(intakeHousing);

    const duct = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.4),
      intakeDarkMat
    );
    duct.position.set(side * 0.78, -0.04, -1.76);
    duct.rotation.y = side === 1 ? Math.PI : Math.PI;
    bodyGroup.add(duct);

    // Squadron intake accent stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.14, 1.8),
      accentMat
    );
    stripe.position.set(side * 1.07, 0.04, -0.2);
    bodyGroup.add(stripe);
  }

  // 4. Airframe-Specific Main Wing Planform (F-1 / F-2 / F-6 / F-9 / F-14)
  const wingPts: [number, number][] =
    liv.variant === 'f2'
      ? [
          [0, -1.6],
          [3.55, 1.35],
          [3.55, 1.82],
          [0, 1.85],
        ]
      : liv.variant === 'f9'
      ? [
          [0, -0.2],
          [3.45, -1.35],
          [3.25, -0.65],
          [0, 1.15],
        ]
      : liv.variant === 'f14'
      ? [
          [0, -1.1],
          [3.95, 0.85],
          [3.85, 1.42],
          [0, 1.15],
        ]
      : liv.variant === 'f6'
      ? [
          [0, -1.15],
          [3.25, 0.65],
          [3.15, 1.3],
          [0, 1.25],
        ]
      : [
          [0, -0.95],
          [3.28, 0.68],
          [3.18, 1.25],
          [0, 1.0],
        ];

  const makeWingGeo = (mirrorX: boolean) => {
    const sh = new THREE.Shape();
    const pts = mirrorX ? [...wingPts].reverse().map(([x, y]) => [-x, y] as [number, number]) : wingPts;
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    g.rotateX(Math.PI / 2);
    return g;
  };

  const rightWing = new THREE.Mesh(makeWingGeo(false), wingMat);
  rightWing.position.set(0.55, 0.02, 0.15);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  bodyGroup.add(rightWing);

  // Positive-winding mirrored geometry ensures identical sunlight & sky reflections on both wings
  const leftWing = new THREE.Mesh(makeWingGeo(true), wingMat);
  leftWing.position.set(-0.55, 0.02, 0.15);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  bodyGroup.add(leftWing);

  // Canard foreplanes on F-6 & F-9 (positive-winding both sides)
  if (liv.variant === 'f6' || liv.variant === 'f9') {
    const canPts: [number, number][] = [
      [0, -0.35],
      [1.25, 0.28],
      [1.15, 0.56],
      [0, 0.42],
    ];
    for (const side of [-1, 1] as const) {
      const sh = new THREE.Shape();
      const pts = side === -1 ? [...canPts].reverse().map(([x, y]) => [-x, y] as [number, number]) : canPts;
      sh.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
      sh.closePath();
      const canGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false });
      canGeo.rotateX(Math.PI / 2);
      const can = new THREE.Mesh(canGeo, accentMat);
      can.position.set(side * 0.52, 0.08, -1.95);
      bodyGroup.add(can);
    }
  }

  // Under-wing weapon/fuel rail pylons & sleek drop tanks
  const tipSpan = liv.variant === 'f14' ? 4.45 : liv.variant === 'f2' ? 4.05 : liv.variant === 'f9' ? 3.92 : 3.78;
  const tipZ = liv.variant === 'f9' ? -0.95 : liv.variant === 'f2' ? 1.65 : 1.02;

  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-tipSpan, 0.04, tipZ);
  bodyGroup.add(wingtipLeft);

  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(tipSpan, 0.04, tipZ);
  bodyGroup.add(wingtipRight);

  // Authentic red (port) & green (starboard) navigation strobe lights
  const navGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const navL = new THREE.Mesh(
    navGeo,
    new THREE.MeshBasicMaterial({ color: 0xff3b3b })
  );
  navL.position.copy(wingtipLeft.position);
  bodyGroup.add(navL);
  const navR = new THREE.Mesh(
    navGeo,
    new THREE.MeshBasicMaterial({ color: 0x34f57a })
  );
  navR.position.copy(wingtipRight.position);
  bodyGroup.add(navR);

  for (const side of [-1, 1] as const) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.55), radomeMat);
    rail.position.set(side * tipSpan, -0.02, tipZ - 0.15);
    bodyGroup.add(rail);

    // Under-wing aerodynamic fuel pod
    const pod = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 1.35, 6, 10).rotateX(Math.PI / 2),
      hullMat
    );
    pod.position.set(side * 1.85, -0.26, 0.25);
    pod.castShadow = true;
    bodyGroup.add(pod);
  }

  // Clean aerodynamic under-wing pylon pods (no guns/weapons)

  // Horizontal Tail Elevons (positive-winding both sides; absent on pure delta F-2)
  if (liv.variant !== 'f2') {
    const hPts: [number, number][] = [
      [0, -0.45],
      [1.55, 0.35],
      [1.42, 0.78],
      [0, 0.65],
    ];
    for (const side of [-1, 1] as const) {
      const sh = new THREE.Shape();
      const pts = side === -1 ? [...hPts].reverse().map(([x, y]) => [-x, y] as [number, number]) : hPts;
      sh.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
      sh.closePath();
      const hGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false });
      hGeo.rotateX(Math.PI / 2);
      const hStab = new THREE.Mesh(hGeo, wingMat);
      hStab.position.set(side * 0.68, 0.0, 2.02);
      hStab.castShadow = true;
      hStab.receiveShadow = true;
      bodyGroup.add(hStab);
    }
  }

  // 5. Vertical Tail Stabilizer(s)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(1.38, 0);
  finShape.lineTo(0.82, liv.variant === 'f14' ? 1.55 : 1.32);
  finShape.lineTo(0.32, liv.variant === 'f14' ? 1.55 : 1.32);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  finGeo.rotateY(Math.PI / 2);

  if (liv.variant === 'f2') {
    const centerFin = new THREE.Mesh(finGeo, hullMat);
    centerFin.position.set(-0.035, 0.28, 1.5);
    centerFin.scale.set(1, 1.18, 1.1);
    centerFin.castShadow = true;
    bodyGroup.add(centerFin);
    const finTip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.56), accentMat);
    finTip.position.set(0, 1.72, 2.15);
    bodyGroup.add(finTip);
  } else {
    const cantAngle = liv.variant === 'f9' ? 0.58 : liv.variant === 'f1' ? 0.34 : 0.22;
    for (const side of [-1, 1] as const) {
      const fin = new THREE.Mesh(finGeo, hullMat);
      fin.position.set(side * 0.58, 0.22, 1.48);
      fin.rotation.z = -side * cantAngle;
      fin.castShadow = true;
      bodyGroup.add(fin);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.52), accentMat);
      stripe.position.set(side * (0.58 + Math.sin(cantAngle) * 1.12), 0.22 + Math.cos(cantAngle) * 1.12, 2.08);
      stripe.rotation.z = -side * cantAngle;
      bodyGroup.add(stripe);
    }
  }

  // 6. Twin Titanium Scalloped Jet Exhaust Nozzles + Multi-Layer Mach-Diamond Afterburners
  const boostGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.01, 0.01),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 })
  );
  boostGlow.position.set(0, 0, 2.4);
  bodyGroup.add(boostGlow);

  const outerFlameGeo = new THREE.ConeGeometry(0.28, 2.6, 14).rotateX(Math.PI / 2);
  outerFlameGeo.translate(0, 0, 1.3);
  const innerFlameGeo = new THREE.ConeGeometry(0.14, 1.65, 12).rotateX(Math.PI / 2);
  innerFlameGeo.translate(0, 0, 0.82);

  for (const side of [-1, 1] as const) {
    const nx = side * 0.44;
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.35, 0.62, 16).rotateX(Math.PI / 2),
      titaniumMat
    );
    nozzle.position.set(nx, -0.02, 2.45);
    nozzle.castShadow = true;
    bodyGroup.add(nozzle);

    const interior = new THREE.Mesh(
      new THREE.CircleGeometry(0.25, 14),
      intakeDarkMat
    );
    interior.position.set(nx, -0.02, 2.77);
    bodyGroup.add(interior);

    // Outer plasma cone + inner Mach core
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
    outerFlame.position.set(nx, -0.02, 0.35);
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
    innerFlame.position.set(nx, -0.02, 0.35);
    boostGlow.add(innerFlame);
  }

  // Compatibility stubs (propeller unused on supersonic jets)
  const propeller = new THREE.Group();
  const propBlur = new THREE.Mesh(
    new THREE.PlaneGeometry(0.01, 0.01),
    new THREE.MeshBasicMaterial({ visible: false })
  );

  // Soft water-reflection shadow quad (attached directly to scene in world space by engine!)
  const shadowGeo = new THREE.PlaneGeometry(9.2, 8.6);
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
