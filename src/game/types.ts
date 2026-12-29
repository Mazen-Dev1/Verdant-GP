export type PlantSpeciesId = 'sunflower' | 'cactus' | 'mushroom' | 'bonsai' | 'lotus';
export type TrackId = 'garden_loop' | 'fern_hairpins' | 'canopy_oval';
export type BiomeId =
  | 'morning_meadow'
  | 'golden_greenhouse'
  | 'dewy_dusk'
  | 'volcano_lava'
  | 'toxic_chemical'
  | 'arctic_glacier'
  | 'cyber_neon';
export type WorldSurfaceType = 'water' | 'lava' | 'acid' | 'ice' | 'cyber';
export type DifficultyId = 'sprout' | 'bloom' | 'wild';
export type WeatherId = 'clear' | 'pollen' | 'rain';
export type CameraModeId = 'chase' | 'close' | 'overhead';
export type HudStyleId = 'standard' | 'compact' | 'minimal';
export type ColorGradeId = 'cinematic' | 'vivid' | 'warm' | 'natural';
export type GraphicsPresetId = 'low' | 'medium' | 'high' | 'ultra';
export type PolyModeId = 'lowpoly' | 'mediumpoly' | 'highpoly' | 'ultrapoly';
export type DensityLevelId = 'low' | 'medium' | 'high';
export type CloudDensityId = 'off' | 'light' | 'full';
export type ShadowQualityId = 'off' | 'soft' | 'high';
export type WaterQualityId = 'standard' | 'ultra';
export type ResolutionScaleId = 0.65 | 0.75 | 1 | 'native';
export type CrashReason = 'water' | 'lava' | 'acid' | 'ice' | 'cyber' | 'mountain' | 'boundary' | null;
export type GamePhase = 'title' | 'countdown' | 'racing' | 'paused' | 'crashed' | 'finished';

export interface PlantSpec {
  id: PlantSpeciesId;
  name: string;
  tagline: string;
  accentHex: string;
  potHex: string;
  stats: {
    speed: number; // 1–5
    accel: number; // 1–5
    handling: number; // 1–5
  };
  physics: {
    cruiseSpeed: number;
    maxBoostSpeed: number;
    turnRate: number;
    pitchRate: number;
    bankMax: number;
    boostBonus: number;
  };
}

export interface TrackSpec {
  id: TrackId;
  name: string;
  description: string;
  channelHalfWidth: number;
  lengthLabel: string;
}

export interface BiomeSpec {
  id: BiomeId;
  name: string;
  subtitle: string;
  surfaceType: WorldSurfaceType;
  accentHex: string;
  hazardLabel: string;
  hazardSub: string;
  hazardWarning: string;
  mountainLabel: string;
  mountainSub: string;
  mountainWarning: string;
  skyTop: number;
  skyHorizon: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  waterDeep: number;
  waterShallow: number;
  waterFoam: number;
  cloudTint: number;
  cloudShadow: number;
  grassBase: string;
  grassDark: string;
  rockLow: number;
  rockMid: number;
  rockHigh: number;
  snowCap: number;
  treeLeafA: number;
  treeLeafB: number;
  treeTrunk: number;
  ambientParticleColor: number;
  exposure: number;
}

export interface GameSettings {
  playerName: string;
  species: PlantSpeciesId;
  selectedJetId: string; // 'f1' .. 'f200'
  track: TrackId;
  biome: BiomeId;
  laps: number;
  aiCount: number;
  difficulty: DifficultyId;
  weather: WeatherId;
  cameraMode: CameraModeId;
  hudStyle: HudStyleId;
  hudLocked: boolean;
  showMinimap: boolean;
  showControlsHint: boolean;
  showJoystick: boolean;
  joystickSensitivity: number; // 0.6 .. 1.4
  autoAssist: boolean;
  invertPitch: boolean;
  polyMode: PolyModeId;
  graphicsPreset: GraphicsPresetId;
  resolutionScale: ResolutionScaleId;
  shadowQuality: ShadowQualityId;
  waterQuality: WaterQualityId;
  treeDensity: DensityLevelId;
  cloudDensity: CloudDensityId;
  bloomEnabled: boolean;
  showFps: boolean;
  motionBlur: boolean;
  colorGrading: ColorGradeId;
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  speedUnit: 'kmh' | 'mph';
  fovDynamic: boolean;
}

export interface MinimapDot {
  id: string;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  heading: number; // radians
  color: string;
  isPlayer: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  countdownValue: number; // 3, 2, 1, 0 (GO)
  position: number;
  totalRacers: number;
  lap: number;
  totalLaps: number;
  ringIndex: number;
  totalRings: number;
  elapsedMs: number;
  currentLapMs: number;
  bestLapMs: number | null;
  lastLapMs: number | null;
  speed: number; // m/s
  maxSpeed: number;
  altitude: number; // m above water
  boostCharge: number; // 0..100
  isBoosting: boolean;
  boostCooldownSec: number;
  boostCooldownMaxSec: number;
  coinsEarnedRun: number;
  fps: number;
  isSkimmingWater: boolean;
  lowAltitudeWarning: boolean;
  mountainWarning: boolean;
  boundaryWarning: boolean;
  gForce: number;
  crashReason: CrashReason;
  wrongWay: boolean;
  dewdropsCollected: number;
  eventBanner: string | null;
  eventTone: 'gold' | 'emerald' | 'amber' | 'rose';
  minimapPath: { x: number; y: number }[];
  minimapDots: MinimapDot[];
  minimapStart: { x: number; y: number; angle: number };
}

export interface RacerResult {
  id: string;
  name: string;
  species: PlantSpeciesId;
  accentHex: string;
  isPlayer: boolean;
  position: number;
  finished: boolean;
  finishTimeMs: number | null;
  bestLapMs: number | null;
  gapMs: number | null;
}

export interface RaceSummary {
  track: TrackId;
  biome: BiomeId;
  laps: number;
  difficulty: DifficultyId;
  results: RacerResult[];
  newPersonalBest: boolean;
  previousBestMs: number | null;
  coinsEarned: number;
  crashedCount: number;
}

export const PLANT_SPECS: PlantSpec[] = [
  {
    id: 'sunflower',
    name: 'F-1',
    tagline: 'Balanced air-superiority fighter',
    accentHex: '#F59E0B',
    potHex: '#4B5563',
    stats: { speed: 4, accel: 4, handling: 4 },
    physics: { cruiseSpeed: 42, maxBoostSpeed: 68, turnRate: 1.58, pitchRate: 1.28, bankMax: 0.78, boostBonus: 26 },
  },
  {
    id: 'cactus',
    name: 'F-2',
    tagline: 'Delta-wing maritime interceptor',
    accentHex: '#F97316',
    potHex: '#334155',
    stats: { speed: 5, accel: 3, handling: 3 },
    physics: { cruiseSpeed: 46, maxBoostSpeed: 73, turnRate: 1.4, pitchRate: 1.18, bankMax: 0.72, boostBonus: 27 },
  },
  {
    id: 'mushroom',
    name: 'F-6',
    tagline: 'Twin-burner aggressor sprint jet',
    accentHex: '#EF4444',
    potHex: '#1F2937',
    stats: { speed: 4, accel: 5, handling: 4 },
    physics: { cruiseSpeed: 41, maxBoostSpeed: 74, turnRate: 1.64, pitchRate: 1.34, bankMax: 0.82, boostBonus: 33 },
  },
  {
    id: 'bonsai',
    name: 'F-9',
    tagline: 'Forward-swept stealth carver',
    accentHex: '#34D399',
    potHex: '#1E252B',
    stats: { speed: 4, accel: 4, handling: 5 },
    physics: { cruiseSpeed: 43, maxBoostSpeed: 69, turnRate: 1.88, pitchRate: 1.46, bankMax: 0.92, boostBonus: 26 },
  },
  {
    id: 'lotus',
    name: 'F-14',
    tagline: 'Variable-sweep supersonic fighter',
    accentHex: '#38BDF8',
    potHex: '#64748B',
    stats: { speed: 5, accel: 4, handling: 4 },
    physics: { cruiseSpeed: 44, maxBoostSpeed: 72, turnRate: 1.72, pitchRate: 1.36, bankMax: 0.86, boostBonus: 28 },
  },
];

export const TRACK_SPECS: TrackSpec[] = [
  {
    id: 'garden_loop',
    name: 'Emerald Fjord',
    description: 'Vast open fjord framed by towering alpine peaks',
    channelHalfWidth: 46,
    lengthLabel: '2,450 m',
  },
  {
    id: 'fern_hairpins',
    name: 'Gorge Run',
    description: 'Sweeping mountain archipelago with dramatic cliffs',
    channelHalfWidth: 42,
    lengthLabel: '2,780 m',
  },
  {
    id: 'canopy_oval',
    name: 'Mirror Sound',
    description: 'Massive sunlit basin for high-speed free flight',
    channelHalfWidth: 54,
    lengthLabel: '2,180 m',
  },
];

export const BIOME_SPECS: Record<BiomeId, BiomeSpec> = {
  morning_meadow: {
    id: 'morning_meadow',
    name: 'Coast Daylight',
    subtitle: 'Sunlit turquoise ocean & snow-capped alpine peaks',
    surfaceType: 'water',
    accentHex: '#38bdf8',
    hazardLabel: 'Crashed in water',
    hazardSub: 'Pull up before skimming the waves',
    hazardWarning: 'Pull up — Water',
    mountainLabel: 'Crashed into mountain',
    mountainSub: 'Climb clear of the canyon ridges',
    mountainWarning: 'Pull up — Terrain',
    skyTop: 0x1e74d1,
    skyHorizon: 0xdef6ff,
    fogColor: 0xcbeafa,
    fogDensity: 0.00095,
    sunColor: 0xfff3dc,
    sunIntensity: 3.3,
    sunPos: [164, 68, -118],
    hemiSky: 0x92c8f5,
    hemiGround: 0x365c52,
    hemiIntensity: 1.08,
    rimColor: 0xdbeeff,
    rimIntensity: 0.65,
    waterDeep: 0x09527a,
    waterShallow: 0x16ced4,
    waterFoam: 0xf7fdff,
    cloudTint: 0xffffff,
    cloudShadow: 0x8bb0cf,
    grassBase: '#31683f',
    grassDark: '#1c4228',
    rockLow: 0x316241,
    rockMid: 0x626b70,
    rockHigh: 0x8f9496,
    snowCap: 0xf2f6fa,
    treeLeafA: 0x1f6237,
    treeLeafB: 0x388648,
    treeTrunk: 0x523925,
    ambientParticleColor: 0xfff8d9,
    exposure: 1.08,
  },
  golden_greenhouse: {
    id: 'golden_greenhouse',
    name: 'Vice Sunset',
    subtitle: 'Warm sunset swells & golden canyon cliffs',
    surfaceType: 'water',
    accentHex: '#fb923c',
    hazardLabel: 'Crashed in water',
    hazardSub: 'Pull up before skimming the sunset waves',
    hazardWarning: 'Pull up — Water',
    mountainLabel: 'Crashed into mountain',
    mountainSub: 'Climb clear of the canyon ridges',
    mountainWarning: 'Pull up — Terrain',
    skyTop: 0x2d3a7c,
    skyHorizon: 0xffaa7d,
    fogColor: 0xe69c7e,
    fogDensity: 0.00112,
    sunColor: 0xffbe7a,
    sunIntensity: 3.55,
    sunPos: [-168, 44, -116],
    hemiSky: 0xfab4c6,
    hemiGround: 0x4a586b,
    hemiIntensity: 1.24,
    rimColor: 0xffd5a6,
    rimIntensity: 1.35,
    waterDeep: 0x123e61,
    waterShallow: 0x22a6b0,
    waterFoam: 0xfff2e8,
    cloudTint: 0xffdcc0,
    cloudShadow: 0x796591,
    grassBase: '#4c733f',
    grassDark: '#2e4a2b',
    rockLow: 0x4e6c40,
    rockMid: 0x7f6f6d,
    rockHigh: 0xb39b93,
    snowCap: 0xffebe2,
    treeLeafA: 0x396638,
    treeLeafB: 0x9c6e36,
    treeTrunk: 0x523422,
    ambientParticleColor: 0xffd8b0,
    exposure: 1.16,
  },
  dewy_dusk: {
    id: 'dewy_dusk',
    name: 'Neon Twilight',
    subtitle: 'Starlit emerald sea & cool twilight peaks',
    surfaceType: 'water',
    accentHex: '#34d399',
    hazardLabel: 'Crashed in water',
    hazardSub: 'Pull up before skimming the dark waves',
    hazardWarning: 'Pull up — Water',
    mountainLabel: 'Crashed into mountain',
    mountainSub: 'Climb clear of the canyon ridges',
    mountainWarning: 'Pull up — Terrain',
    skyTop: 0x0f1a40,
    skyHorizon: 0x346a96,
    fogColor: 0x224c70,
    fogDensity: 0.00118,
    sunColor: 0xc2e9ff,
    sunIntensity: 2.75,
    sunPos: [128, 68, -142],
    hemiSky: 0x5ca0d6,
    hemiGround: 0x1b464f,
    hemiIntensity: 1.28,
    rimColor: 0x54ffcf,
    rimIntensity: 1.32,
    waterDeep: 0x082642,
    waterShallow: 0x148aa3,
    waterFoam: 0xd4f7fc,
    cloudTint: 0x90bce6,
    cloudShadow: 0x2b4368,
    grassBase: '#225246',
    grassDark: '#15362e',
    rockLow: 0x24594d,
    rockMid: 0x485f70,
    rockHigh: 0x6f8999,
    snowCap: 0xd8effa,
    treeLeafA: 0x1c5247,
    treeLeafB: 0x2d806c,
    treeTrunk: 0x332d2b,
    ambientParticleColor: 0x99ffe6,
    exposure: 1.24,
  },
  volcano_lava: {
    id: 'volcano_lava',
    name: 'Volcano Lava',
    subtitle: 'Molten magma river & erupting obsidian volcanoes',
    surfaceType: 'lava',
    accentHex: '#f97316',
    hazardLabel: 'Burned in molten lava',
    hazardSub: 'Pull up clear of the scorching magma waves',
    hazardWarning: 'Pull up — Molten Lava!',
    mountainLabel: 'Crashed into volcano',
    mountainSub: 'Climb clear of the volcanic caldera cliffs',
    mountainWarning: 'Pull up — Volcano!',
    skyTop: 0x1a0906,
    skyHorizon: 0x8f2911,
    fogColor: 0x4d170b,
    fogDensity: 0.00125,
    sunColor: 0xff8a3d,
    sunIntensity: 3.1,
    sunPos: [140, 56, -110],
    hemiSky: 0xbd5b33,
    hemiGround: 0x5c1908,
    hemiIntensity: 1.35,
    rimColor: 0xff6a1a,
    rimIntensity: 1.5,
    waterDeep: 0x210703,
    waterShallow: 0xff5a12,
    waterFoam: 0xffe066,
    cloudTint: 0x733a2c,
    cloudShadow: 0x260d09,
    grassBase: '#331d17',
    grassDark: '#1c100d',
    rockLow: 0x291a16,
    rockMid: 0x382824,
    rockHigh: 0x4d362c,
    snowCap: 0xff5514,
    treeLeafA: 0x3a201b,
    treeLeafB: 0xff5e1a,
    treeTrunk: 0x1f1412,
    ambientParticleColor: 0xff7b24,
    exposure: 1.15,
  },
  toxic_chemical: {
    id: 'toxic_chemical',
    name: 'Chemical Acid',
    subtitle: 'Boiling toxic acid sea & chemical sulfur cliffs',
    surfaceType: 'acid',
    accentHex: '#84cc16',
    hazardLabel: 'Dissolved in toxic acid',
    hazardSub: 'Pull up above the boiling chemical waves',
    hazardWarning: 'Pull up — Toxic Acid!',
    mountainLabel: 'Crashed into chemical cliff',
    mountainSub: 'Steer clear of the sulfur crystal ridges',
    mountainWarning: 'Pull up — Chemical Cliff!',
    skyTop: 0x102114,
    skyHorizon: 0x5b7a29,
    fogColor: 0x2c4218,
    fogDensity: 0.00122,
    sunColor: 0xd9ff73,
    sunIntensity: 2.95,
    sunPos: [-130, 62, -120],
    hemiSky: 0x8fb85a,
    hemiGround: 0x254d14,
    hemiIntensity: 1.32,
    rimColor: 0x6bff3b,
    rimIntensity: 1.45,
    waterDeep: 0x0b260c,
    waterShallow: 0x4eff36,
    waterFoam: 0xd9ff80,
    cloudTint: 0x8ca65a,
    cloudShadow: 0x293b1a,
    grassBase: '#3c5222',
    grassDark: '#1f2b12',
    rockLow: 0x2a3629,
    rockMid: 0x4e5938,
    rockHigh: 0x80823c,
    snowCap: 0x7eff3d,
    treeLeafA: 0x26591e,
    treeLeafB: 0x7cff38,
    treeTrunk: 0x252b20,
    ambientParticleColor: 0x9eff4a,
    exposure: 1.18,
  },
  arctic_glacier: {
    id: 'arctic_glacier',
    name: 'Glacier Abyss',
    subtitle: 'Freezing arctic waters & sharp crystal icebergs',
    surfaceType: 'ice',
    accentHex: '#67e8f9',
    hazardLabel: 'Frozen in arctic abyss',
    hazardSub: 'Pull up clear of the sub-zero ice waves',
    hazardWarning: 'Pull up — Freezing Sea!',
    mountainLabel: 'Crashed into glacier',
    mountainSub: 'Climb clear of the towering ice peaks',
    mountainWarning: 'Pull up — Glacier!',
    skyTop: 0x0e3b6e,
    skyHorizon: 0xbef0ff,
    fogColor: 0xa4e2fa,
    fogDensity: 0.00102,
    sunColor: 0xf0fbff,
    sunIntensity: 3.15,
    sunPos: [148, 52, -135],
    hemiSky: 0x9ee7ff,
    hemiGround: 0x1d4d6e,
    hemiIntensity: 1.25,
    rimColor: 0x7ef3ff,
    rimIntensity: 0.95,
    waterDeep: 0x072b4d,
    waterShallow: 0x2ed8f7,
    waterFoam: 0xf2fcff,
    cloudTint: 0xe6f8ff,
    cloudShadow: 0x6f9ec2,
    grassBase: '#5187a6',
    grassDark: '#2c536e',
    rockLow: 0x3b6c8c,
    rockMid: 0x6fa6c7,
    rockHigh: 0xb8e6fa,
    snowCap: 0xf7fdff,
    treeLeafA: 0x4db8d9,
    treeLeafB: 0xb8f3ff,
    treeTrunk: 0x2d4e66,
    ambientParticleColor: 0xe0faff,
    exposure: 1.1,
  },
  cyber_neon: {
    id: 'cyber_neon',
    name: 'Cyber Grid',
    subtitle: 'Electric laser ocean & obsidian neon monoliths',
    surfaceType: 'cyber',
    accentHex: '#c084fc',
    hazardLabel: 'Shorted in cyber surge',
    hazardSub: 'Pull up above the high-voltage grid sea',
    hazardWarning: 'Pull up — Cyber Surge!',
    mountainLabel: 'Crashed into monolith',
    mountainSub: 'Climb clear of the obsidian neon spires',
    mountainWarning: 'Pull up — Monolith!',
    skyTop: 0x09041c,
    skyHorizon: 0x4f1866,
    fogColor: 0x200c3b,
    fogDensity: 0.0012,
    sunColor: 0xf472b6,
    sunIntensity: 2.85,
    sunPos: [-120, 48, -145],
    hemiSky: 0x6d52bd,
    hemiGround: 0x160d33,
    hemiIntensity: 1.35,
    rimColor: 0x22d3ee,
    rimIntensity: 1.55,
    waterDeep: 0x060417,
    waterShallow: 0x1be7ff,
    waterFoam: 0xf472b6,
    cloudTint: 0x733b9c,
    cloudShadow: 0x1a0b30,
    grassBase: '#20183b',
    grassDark: '#100b21',
    rockLow: 0x191230,
    rockMid: 0x2b1d4f,
    rockHigh: 0x4a297a,
    snowCap: 0x22d3ee,
    treeLeafA: 0x22d3ee,
    treeLeafB: 0xe879f9,
    treeTrunk: 0x140e29,
    ambientParticleColor: 0x67e8f9,
    exposure: 1.24,
  },
};

export interface GraphicsPresetConfig {
  label: string;
  resolutionScale: ResolutionScaleId;
  shadowQuality: ShadowQualityId;
  waterQuality: WaterQualityId;
  bloomEnabled: boolean;
  motionBlur: boolean;
}

export const GRAPHICS_PRESETS: Record<GraphicsPresetId, GraphicsPresetConfig> = {
  low: {
    label: 'Low',
    resolutionScale: 0.75,
    shadowQuality: 'off',
    waterQuality: 'standard',
    bloomEnabled: false,
    motionBlur: false,
  },
  medium: {
    label: 'Medium',
    resolutionScale: 1,
    shadowQuality: 'soft',
    waterQuality: 'standard',
    bloomEnabled: true,
    motionBlur: false,
  },
  high: {
    label: 'High',
    resolutionScale: 1,
    shadowQuality: 'soft',
    waterQuality: 'ultra',
    bloomEnabled: true,
    motionBlur: true,
  },
  ultra: {
    label: 'Ultra',
    resolutionScale: 'native',
    shadowQuality: 'high',
    waterQuality: 'ultra',
    bloomEnabled: true,
    motionBlur: true,
  },
};

export interface PolyModeConfig {
  label: string;
  subtitle: string;
  resolutionScale: ResolutionScaleId;
  shadowQuality: ShadowQualityId;
  waterQuality: WaterQualityId;
  treeDensity: DensityLevelId;
  cloudDensity: CloudDensityId;
  bloomEnabled: boolean;
  motionBlur: boolean;
  graphicsPreset: GraphicsPresetId;
}

export const POLY_MODES: Record<PolyModeId, PolyModeConfig> = {
  lowpoly: {
    label: 'Low Poly',
    subtitle: 'Potato geometry, crisp clear pixels & max FPS',
    resolutionScale: 1,
    shadowQuality: 'off',
    waterQuality: 'standard',
    treeDensity: 'low',
    cloudDensity: 'off',
    bloomEnabled: false,
    motionBlur: false,
    graphicsPreset: 'low',
  },
  mediumpoly: {
    label: 'Medium Poly',
    subtitle: 'Balanced geometry & crisp pixels for weak/mid devices',
    resolutionScale: 1,
    shadowQuality: 'soft',
    waterQuality: 'standard',
    treeDensity: 'medium',
    cloudDensity: 'light',
    bloomEnabled: true,
    motionBlur: false,
    graphicsPreset: 'medium',
  },
  highpoly: {
    label: 'High Poly',
    subtitle: 'Sharp high detail & smooth frame rate',
    resolutionScale: 1,
    shadowQuality: 'soft',
    waterQuality: 'ultra',
    treeDensity: 'high',
    cloudDensity: 'full',
    bloomEnabled: true,
    motionBlur: true,
    graphicsPreset: 'high',
  },
  ultrapoly: {
    label: 'Ultra Poly',
    subtitle: 'Extreme realism — max geometry, ocean caustics & sky',
    resolutionScale: 'native',
    shadowQuality: 'high',
    waterQuality: 'ultra',
    treeDensity: 'high',
    cloudDensity: 'full',
    bloomEnabled: true,
    motionBlur: true,
    graphicsPreset: 'ultra',
  },
};

export const DEFAULT_SETTINGS: GameSettings = {
  playerName: 'ACE-01',
  species: 'sunflower',
  selectedJetId: 'f1',
  track: 'garden_loop',
  biome: 'morning_meadow',
  laps: 2,
  aiCount: 3,
  difficulty: 'bloom',
  weather: 'clear',
  cameraMode: 'chase',
  hudStyle: 'standard',
  hudLocked: false,
  showMinimap: true,
  showControlsHint: true,
  showJoystick: true,
  joystickSensitivity: 1.0,
  autoAssist: true,
  invertPitch: false,
  polyMode: 'ultrapoly',
  graphicsPreset: 'ultra',
  resolutionScale: 1,
  shadowQuality: 'soft',
  waterQuality: 'ultra',
  treeDensity: 'high',
  cloudDensity: 'full',
  bloomEnabled: true,
  showFps: true,
  motionBlur: true,
  colorGrading: 'cinematic',
  soundEnabled: true,
  soundVolume: 0.6,
  speedUnit: 'kmh',
  fovDynamic: true,
};

const SETTINGS_KEY = 'verdant_gp_flight_settings_v2';
const BEST_TIMES_KEY = 'verdant_gp_flight_best_v2';

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings> & { polyMode?: string };
    const validPoly: PolyModeId[] = ['lowpoly', 'mediumpoly', 'highpoly', 'ultrapoly'];
    const polyMode: PolyModeId = validPoly.includes(parsed.polyMode as PolyModeId)
      ? (parsed.polyMode as PolyModeId)
      : 'ultrapoly';
    const validBiomes = Object.keys(BIOME_SPECS) as BiomeId[];
    const biome: BiomeId = validBiomes.includes(parsed.biome as BiomeId)
      ? (parsed.biome as BiomeId)
      : DEFAULT_SETTINGS.biome;
    let resolutionScale = parsed.resolutionScale ?? DEFAULT_SETTINGS.resolutionScale;
    if (
      (polyMode === 'lowpoly' && resolutionScale === 0.65) ||
      (polyMode === 'mediumpoly' && resolutionScale === 0.75)
    ) {
      resolutionScale = 1;
    }
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      biome,
      polyMode,
      resolutionScale,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
          ? parsed.playerName.trim().slice(0, 14)
          : DEFAULT_SETTINGS.playerName,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function getBestTimeKey(track: TrackId, laps: number): string {
  return `${track}_${laps}`;
}

export function loadBestTimes(): Record<string, number> {
  try {
    const raw = localStorage.getItem(BEST_TIMES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

export function saveBestTime(track: TrackId, laps: number, timeMs: number): boolean {
  const times = loadBestTimes();
  const key = getBestTimeKey(track, laps);
  const existing = times[key];
  if (typeof existing !== 'number' || timeMs < existing) {
    times[key] = timeMs;
    try {
      localStorage.setItem(BEST_TIMES_KEY, JSON.stringify(times));
    } catch {
      // ignore storage errors
    }
    return true;
  }
  return false;
}

export function getPlantSpec(id: PlantSpeciesId): PlantSpec {
  return PLANT_SPECS.find((p) => p.id === id) ?? PLANT_SPECS[0];
}

export function getTrackSpec(id: TrackId): TrackSpec {
  return TRACK_SPECS.find((t) => t.id === id) ?? TRACK_SPECS[0];
}

export function formatTime(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '--:--.--';
  const clamped = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(clamped / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const hundredths = Math.floor((clamped % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  const mod10 = n % 10;
  if (mod10 === 1) return 'st';
  if (mod10 === 2) return 'nd';
  if (mod10 === 3) return 'rd';
  return 'th';
}
