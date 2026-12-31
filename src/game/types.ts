import { LanguageId, LANGUAGE_OPTIONS } from './i18n';
export type PlantSpeciesId = 'sunflower' | 'cactus' | 'mushroom' | 'bonsai' | 'lotus';
export type TrackId =
  | 'garden_loop'
  | 'fern_hairpins'
  | 'canopy_oval'
  | 'serpent_pass'
  | 'twin_peaks'
  | 'sky_spiral'
  | 'titan_ring'
  | 'apex_chicane'
  | 'horizon_trident'
  | 'valkyrie_ridge'
  | 'nebula_slalom'
  | 'grand_circuit';
export type BiomeId =
  | 'morning_meadow'
  | 'golden_greenhouse'
  | 'dewy_dusk'
  | 'volcano_lava'
  | 'toxic_chemical'
  | 'arctic_glacier'
  | 'cyber_neon'
  | 'solar_canyon'
  | 'void_nebula'
  | 'tropical_atoll'
  | 'crimson_dawn'
  | 'sapphire_archipelago'
  | 'monsoon_storm'
  | 'amber_horizon'
  | 'jade_lagoon'
  | 'coral_reef'
  | 'midnight_tide'
  | 'misty_highlands'
  | 'golden_riviera'
  | 'emerald_rainforest'
  | 'twilight_harbor'
  | 'starlight_fjord'
  | 'obsidian_caldera'
  | 'magma_abyss'
  | 'ash_inferno'
  | 'ember_canyon'
  | 'basalt_hellfire'
  | 'crimson_core'
  | 'pyro_ridge'
  | 'molten_forge'
  | 'solar_eruption'
  | 'sulfur_basin'
  | 'radioactive_marsh'
  | 'neon_sludge'
  | 'biohazard_rift'
  | 'venom_mire'
  | 'emerald_toxin'
  | 'plague_fjord'
  | 'reactor_melt'
  | 'aurora_tundra'
  | 'frostbite_peak'
  | 'cobalt_iceberg'
  | 'blizzard_pass'
  | 'glacial_cavern'
  | 'polar_midnight'
  | 'synthwave_grid'
  | 'matrix_pulse'
  | 'ultraviolet_core'
  | 'crimson_circuit'
  | 'hologram_bay';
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
export type ControlModeId = 'joystick' | 'slide' | 'keyboard';
export type OrientationModeId = 'auto' | 'landscape' | 'portrait';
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
  language: LanguageId;
  playerName: string;
  species: PlantSpeciesId;
  selectedJetId: string; // 'f1' .. 'f500'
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
  controlMode: ControlModeId;
  showJoystick: boolean;
  joystickSensitivity: number; // 0.6 .. 1.4
  autopilot: boolean;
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
  autoFullscreen: boolean;
  orientationMode: OrientationModeId;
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
  {
    id: 'serpent_pass',
    name: 'Serpent Pass',
    description: 'Rhythmic canyon S-curves with sudden banking dives',
    channelHalfWidth: 40,
    lengthLabel: '2,920 m',
  },
  {
    id: 'twin_peaks',
    name: 'Twin Peaks Bay',
    description: 'Narrow central straits opening into twin mountain bays',
    channelHalfWidth: 44,
    lengthLabel: '2,740 m',
  },
  {
    id: 'sky_spiral',
    name: 'Sky Helix',
    description: 'Soaring high-altitude climb dropping into fast sea spray',
    channelHalfWidth: 44,
    lengthLabel: '2,860 m',
  },
  {
    id: 'titan_ring',
    name: 'Titan Ring',
    description: 'Wide outer-rim speedway built for full-afterburner laps',
    channelHalfWidth: 52,
    lengthLabel: '3,050 m',
  },
  {
    id: 'apex_chicane',
    name: 'Apex Chicane',
    description: 'Long straightaway leading into sharp technical chicanes',
    channelHalfWidth: 41,
    lengthLabel: '2,650 m',
  },
  {
    id: 'horizon_trident',
    name: 'Trident Sound',
    description: 'Three deep coastal coves linked by fast headland turns',
    channelHalfWidth: 45,
    lengthLabel: '2,810 m',
  },
  {
    id: 'valkyrie_ridge',
    name: 'Valkyrie Ridge',
    description: 'Elevated mountain crest course above jagged spires',
    channelHalfWidth: 42,
    lengthLabel: '2,940 m',
  },
  {
    id: 'nebula_slalom',
    name: 'Cyclone Basin',
    description: 'Four-lobe vortex slalom weaving around central islands',
    channelHalfWidth: 44,
    lengthLabel: '2,720 m',
  },
  {
    id: 'grand_circuit',
    name: 'Grand Circuit',
    description: 'Championship endurance loop mixing straights & hairpins',
    channelHalfWidth: 48,
    lengthLabel: '3,180 m',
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
  solar_canyon: {
    id: 'solar_canyon',
    name: 'Solar Canyon',
    subtitle: 'Red-rock desert canyons & sunlit oasis lagoons',
    surfaceType: 'water',
    accentHex: '#f59e0b',
    hazardLabel: 'Crashed in oasis water',
    hazardSub: 'Pull up clear of the warm canyon lagoons',
    hazardWarning: 'Pull up — Lagoon!',
    mountainLabel: 'Crashed into sandstone cliff',
    mountainSub: 'Climb clear of the towering red-rock spires',
    mountainWarning: 'Pull up — Sandstone Cliff!',
    skyTop: 0x1d4e89,
    skyHorizon: 0xffc478,
    fogColor: 0xf0ad6e,
    fogDensity: 0.00098,
    sunColor: 0xffe0a3,
    sunIntensity: 3.45,
    sunPos: [165, 46, -120],
    hemiSky: 0xffcfa1,
    hemiGround: 0x70391f,
    hemiIntensity: 1.18,
    rimColor: 0xffb347,
    rimIntensity: 1.15,
    waterDeep: 0x0b4c5e,
    waterShallow: 0x18c4b8,
    waterFoam: 0xfff5e0,
    cloudTint: 0xffe6cc,
    cloudShadow: 0x8f5b4a,
    grassBase: '#8f522f',
    grassDark: '#592e18',
    rockLow: 0x783e22,
    rockMid: 0xb35d34,
    rockHigh: 0xd9844e,
    snowCap: 0xf7cfa0,
    treeLeafA: 0x3b6e3c,
    treeLeafB: 0xc97b36,
    treeTrunk: 0x5c361e,
    ambientParticleColor: 0xffd18c,
    exposure: 1.12,
  },
  void_nebula: {
    id: 'void_nebula',
    name: 'Emerald Nebula',
    subtitle: 'Starlit cosmic ocean & glowing aurora crystal peaks',
    surfaceType: 'water',
    accentHex: '#2dd4bf',
    hazardLabel: 'Lost in cosmic tide',
    hazardSub: 'Pull up above the dark mirror sea',
    hazardWarning: 'Pull up — Cosmic Sea!',
    mountainLabel: 'Crashed into crystal ridge',
    mountainSub: 'Climb clear of the glowing nebula peaks',
    mountainWarning: 'Pull up — Crystal Ridge!',
    skyTop: 0x070b24,
    skyHorizon: 0x1d4d5e,
    fogColor: 0x102838,
    fogDensity: 0.00108,
    sunColor: 0x8fffe0,
    sunIntensity: 2.9,
    sunPos: [135, 58, -140],
    hemiSky: 0x5eead4,
    hemiGround: 0x1b1538,
    hemiIntensity: 1.32,
    rimColor: 0xa78bfa,
    rimIntensity: 1.48,
    waterDeep: 0x051426,
    waterShallow: 0x14b8a6,
    waterFoam: 0xccfbf1,
    cloudTint: 0x67b8b3,
    cloudShadow: 0x1c183b,
    grassBase: '#183d3d',
    grassDark: '#0c2126',
    rockLow: 0x172b38,
    rockMid: 0x2a3b59,
    rockHigh: 0x4b477d,
    snowCap: 0x5eead4,
    treeLeafA: 0x14b8a6,
    treeLeafB: 0xa78bfa,
    treeTrunk: 0x141b29,
    ambientParticleColor: 0x5eead4,
    exposure: 1.24,
  },
  ...buildExpandedBiomes(),
};

function makeExpandedBiome(
  id: BiomeId,
  name: string,
  subtitle: string,
  surfaceType: WorldSurfaceType,
  accentHex: string,
  p: {
    skyTop: number;
    skyHorizon: number;
    fogColor: number;
    sunColor: number;
    sunPos: [number, number, number];
    waterDeep: number;
    waterShallow: number;
    waterFoam: number;
    rockLow: number;
    rockMid: number;
    rockHigh: number;
    snowCap: number;
    leafA: number;
    leafB: number;
    trunk: number;
    rimColor: number;
    exposure?: number;
  }
): BiomeSpec {
  const labels =
    surfaceType === 'lava'
      ? {
          hazardLabel: 'Burned in molten lava',
          hazardSub: 'Pull up clear of the scorching magma waves',
          hazardWarning: 'Pull up — Molten Lava!',
          mountainLabel: 'Crashed into volcano',
          mountainSub: 'Climb clear of the volcanic caldera cliffs',
          mountainWarning: 'Pull up — Volcano!',
        }
      : surfaceType === 'acid'
      ? {
          hazardLabel: 'Dissolved in toxic acid',
          hazardSub: 'Pull up above the boiling chemical waves',
          hazardWarning: 'Pull up — Toxic Acid!',
          mountainLabel: 'Crashed into chemical cliff',
          mountainSub: 'Steer clear of the sulfur crystal ridges',
          mountainWarning: 'Pull up — Chemical Cliff!',
        }
      : surfaceType === 'ice'
      ? {
          hazardLabel: 'Frozen in arctic abyss',
          hazardSub: 'Pull up clear of the sub-zero ice waves',
          hazardWarning: 'Pull up — Freezing Sea!',
          mountainLabel: 'Crashed into glacier',
          mountainSub: 'Climb clear of the towering ice peaks',
          mountainWarning: 'Pull up — Glacier!',
        }
      : surfaceType === 'cyber'
      ? {
          hazardLabel: 'Shorted in cyber surge',
          hazardSub: 'Pull up above the high-voltage grid sea',
          hazardWarning: 'Pull up — Cyber Surge!',
          mountainLabel: 'Crashed into monolith',
          mountainSub: 'Climb clear of the obsidian neon spires',
          mountainWarning: 'Pull up — Monolith!',
        }
      : {
          hazardLabel: 'Crashed in water',
          hazardSub: 'Pull up before skimming the waves',
          hazardWarning: 'Pull up — Water',
          mountainLabel: 'Crashed into mountain',
          mountainSub: 'Climb clear of the canyon ridges',
          mountainWarning: 'Pull up — Terrain',
        };

  return {
    id,
    name,
    subtitle,
    surfaceType,
    accentHex,
    ...labels,
    skyTop: p.skyTop,
    skyHorizon: p.skyHorizon,
    fogColor: p.fogColor,
    fogDensity: surfaceType === 'water' ? 0.00102 : 0.00118,
    sunColor: p.sunColor,
    sunIntensity: surfaceType === 'cyber' ? 2.85 : 3.2,
    sunPos: p.sunPos,
    hemiSky: p.skyHorizon,
    hemiGround: p.rockLow,
    hemiIntensity: 1.24,
    rimColor: p.rimColor,
    rimIntensity: surfaceType === 'water' ? 0.95 : 1.4,
    waterDeep: p.waterDeep,
    waterShallow: p.waterShallow,
    waterFoam: p.waterFoam,
    cloudTint: p.skyHorizon,
    cloudShadow: p.rockMid,
    grassBase: '#335c46',
    grassDark: '#1b3326',
    rockLow: p.rockLow,
    rockMid: p.rockMid,
    rockHigh: p.rockHigh,
    snowCap: p.snowCap,
    treeLeafA: p.leafA,
    treeLeafB: p.leafB,
    treeTrunk: p.trunk,
    ambientParticleColor: p.rimColor,
    exposure: p.exposure ?? 1.15,
  };
}

function buildExpandedBiomes(): Record<
  Exclude<
    BiomeId,
    | 'morning_meadow'
    | 'golden_greenhouse'
    | 'dewy_dusk'
    | 'volcano_lava'
    | 'toxic_chemical'
    | 'arctic_glacier'
    | 'cyber_neon'
    | 'solar_canyon'
    | 'void_nebula'
  >,
  BiomeSpec
> {
  return {
    // 13 New Ocean / Coastal / Atmospheric Water Worlds
    tropical_atoll: makeExpandedBiome('tropical_atoll', 'Tropical Atoll', 'Crystal aqua lagoons & lush palm-emerald peaks', 'water', '#06b6d4', {
      skyTop: 0x0c74d4, skyHorizon: 0xbcf7ff, fogColor: 0xa6ecfa, sunColor: 0xfff8dc, sunPos: [150, 78, -110],
      waterDeep: 0x045d82, waterShallow: 0x1ee6d6, waterFoam: 0xffffff, rockLow: 0x3b7a47, rockMid: 0x6f7c6e, rockHigh: 0xa3a99c, snowCap: 0xf7fbf5, leafA: 0x16803c, leafB: 0x4ade80, trunk: 0x5c3e26, rimColor: 0xbef8ff, exposure: 1.08,
    }),
    crimson_dawn: makeExpandedBiome('crimson_dawn', 'Crimson Dawn', 'Rose-red sunrise clouds over mirrored indigo swells', 'water', '#fb7185', {
      skyTop: 0x2a1440, skyHorizon: 0xff7b89, fogColor: 0xd16278, sunColor: 0xffb3a7, sunPos: [-165, 38, -125],
      waterDeep: 0x1b1236, waterShallow: 0x9b3b6e, waterFoam: 0xffdee6, rockLow: 0x4a2f40, rockMid: 0x734957, rockHigh: 0xab747d, snowCap: 0xffdce3, leafA: 0x5e2c44, leafB: 0xc2596e, trunk: 0x38202c, rimColor: 0xff94a8, exposure: 1.18,
    }),
    sapphire_archipelago: makeExpandedBiome('sapphire_archipelago', 'Sapphire Isles', 'Deep cobalt ocean trenches & silver granite cliffs', 'water', '#3b82f6', {
      skyTop: 0x0f3b8f, skyHorizon: 0x9ed2ff, fogColor: 0x89bee8, sunColor: 0xf2f7ff, sunPos: [130, 65, -135],
      waterDeep: 0x052159, waterShallow: 0x2482e0, waterFoam: 0xeff8ff, rockLow: 0x2f545c, rockMid: 0x596a78, rockHigh: 0x90a0ad, snowCap: 0xf0f6fa, leafA: 0x1b5c49, leafB: 0x328a6c, trunk: 0x40332b, rimColor: 0xa6d8ff, exposure: 1.1,
    }),
    monsoon_storm: makeExpandedBiome('monsoon_storm', 'Monsoon Gale', 'Dark slate thunderheads & churning jade waves', 'water', '#64748b', {
      skyTop: 0x101824, skyHorizon: 0x4b6375, fogColor: 0x374c5c, sunColor: 0xbcd4e6, sunPos: [105, 50, -145],
      waterDeep: 0x081c24, waterShallow: 0x1e5c63, waterFoam: 0xd0e4eb, rockLow: 0x223836, rockMid: 0x3d4d54, rockHigh: 0x62717a, snowCap: 0xb8ccd6, leafA: 0x1a4236, leafB: 0x2d6150, trunk: 0x2b2522, rimColor: 0x94c4d9, exposure: 1.16,
    }),
    amber_horizon: makeExpandedBiome('amber_horizon', 'Amber Horizon', 'Golden ochre dusk over calm copper bays', 'water', '#f59e0b', {
      skyTop: 0x332042, skyHorizon: 0xffb347, fogColor: 0xe3944c, sunColor: 0xffe299, sunPos: [-170, 40, -110],
      waterDeep: 0x1e2c40, waterShallow: 0x2e828f, waterFoam: 0xfff0d4, rockLow: 0x5e4a31, rockMid: 0x876a4b, rockHigh: 0xb89672, snowCap: 0xffebd1, leafA: 0x54632b, leafB: 0xba842d, trunk: 0x4d331d, rimColor: 0xffcf75, exposure: 1.15,
    }),
    jade_lagoon: makeExpandedBiome('jade_lagoon', 'Jade Lagoon', 'Bioluminescent teal waters & misty bamboo cliffs', 'water', '#10b981', {
      skyTop: 0x0d4f52, skyHorizon: 0x9ef0d8, fogColor: 0x7bd1ba, sunColor: 0xf0fff7, sunPos: [145, 62, -120],
      waterDeep: 0x053833, waterShallow: 0x1ad9a6, waterFoam: 0xe6fff7, rockLow: 0x1f5c43, rockMid: 0x42705e, rockHigh: 0x729987, snowCap: 0xe3faf2, leafA: 0x136e43, leafB: 0x34d399, trunk: 0x383326, rimColor: 0x80ffda, exposure: 1.1,
    }),
    coral_reef: makeExpandedBiome('coral_reef', 'Coral Archipelago', 'Warm pink-turquoise reefs & sunlit chalk bluffs', 'water', '#f472b6', {
      skyTop: 0x1f62b5, skyHorizon: 0xffcfe3, fogColor: 0xdcbce0, sunColor: 0xfff5eb, sunPos: [155, 66, -115],
      waterDeep: 0x0a4a6e, waterShallow: 0x2ce0cc, waterFoam: 0xfff5fa, rockLow: 0x5c695b, rockMid: 0x8a7d84, rockHigh: 0xbdaab0, snowCap: 0xfff5f8, leafA: 0x297351, leafB: 0xf472b6, trunk: 0x574036, rimColor: 0xffbfd9, exposure: 1.12,
    }),
    midnight_tide: makeExpandedBiome('midnight_tide', 'Midnight Tide', 'Moonlit obsidian swells & silver alpine spires', 'water', '#818cf8', {
      skyTop: 0x05091c, skyHorizon: 0x1d315c, fogColor: 0x112040, sunColor: 0xd6e6ff, sunPos: [115, 74, -145],
      waterDeep: 0x030b1c, waterShallow: 0x184b80, waterFoam: 0xcce0ff, rockLow: 0x1a283d, rockMid: 0x344663, rockHigh: 0x5b6f8f, snowCap: 0xdceaff, leafA: 0x173847, leafB: 0x336385, trunk: 0x21242b, rimColor: 0x99bfff, exposure: 1.28,
    }),
    misty_highlands: makeExpandedBiome('misty_highlands', 'Misty Highlands', 'Emerald heather valleys wrapped in morning fog', 'water', '#4ade80', {
      skyTop: 0x2d545e, skyHorizon: 0xc8e3dc, fogColor: 0xaec9c4, sunColor: 0xf5faed, sunPos: [140, 54, -130],
      waterDeep: 0x123b42, waterShallow: 0x2c8a8c, waterFoam: 0xf0fafa, rockLow: 0x2e543a, rockMid: 0x52695b, rockHigh: 0x829489, snowCap: 0xedf5f0, leafA: 0x245937, leafB: 0x4b8f5c, trunk: 0x473527, rimColor: 0xd5f2e6, exposure: 1.12,
    }),
    golden_riviera: makeExpandedBiome('golden_riviera', 'Golden Riviera', 'Mediterranean azure bays & warm limestone cliffs', 'water', '#eab308', {
      skyTop: 0x165db8, skyHorizon: 0xffe4b8, fogColor: 0xe8d5ba, sunColor: 0xfff0c2, sunPos: [160, 60, -112],
      waterDeep: 0x084682, waterShallow: 0x1cc7d6, waterFoam: 0xffffff, rockLow: 0x5a6e43, rockMid: 0x998c6f, rockHigh: 0xc9bca3, snowCap: 0xfcf8f0, leafA: 0x2e6b34, leafB: 0x8aad3b, trunk: 0x593d25, rimColor: 0xffe8a3, exposure: 1.09,
    }),
    emerald_rainforest: makeExpandedBiome('emerald_rainforest', 'Jungle Canopy', 'Deep tropical river canyon & dense mossy peaks', 'water', '#22c55e', {
      skyTop: 0x16543d, skyHorizon: 0xa8e6a3, fogColor: 0x7cb881, sunColor: 0xf5ffcf, sunPos: [135, 70, -120],
      waterDeep: 0x0a382c, waterShallow: 0x1ba37a, waterFoam: 0xe8fff0, rockLow: 0x215928, rockMid: 0x3b6e3c, rockHigh: 0x628c5c, snowCap: 0xdaf2d5, leafA: 0x145922, leafB: 0x38a346, trunk: 0x402a1a, rimColor: 0xa3ff9e, exposure: 1.12,
    }),
    twilight_harbor: makeExpandedBiome('twilight_harbor', 'Twilight Harbor', 'Violet-rose dusk waters & backlit blue silhouettes', 'water', '#a855f7', {
      skyTop: 0x190e38, skyHorizon: 0x944d8f, fogColor: 0x4f2b5e, sunColor: 0xffc7f2, sunPos: [-145, 42, -135],
      waterDeep: 0x0e0c29, waterShallow: 0x433b8f, waterFoam: 0xf5d9ff, rockLow: 0x282342, rockMid: 0x493b69, rockHigh: 0x745f96, snowCap: 0xebd9ff, leafA: 0x2e2854, leafB: 0x73529c, trunk: 0x211b2e, rimColor: 0xe09eff, exposure: 1.24,
    }),
    starlight_fjord: makeExpandedBiome('starlight_fjord', 'Starlight Fjord', 'Astral sapphire sea & luminous crystal mountains', 'water', '#38bdf8', {
      skyTop: 0x040717, skyHorizon: 0x17426e, fogColor: 0x0c2440, sunColor: 0xb8f0ff, sunPos: [125, 68, -140],
      waterDeep: 0x030c21, waterShallow: 0x1488bd, waterFoam: 0xdcf7ff, rockLow: 0x13273d, rockMid: 0x27476e, rockHigh: 0x4d73a3, snowCap: 0xa6ecff, leafA: 0x0ea5e9, leafB: 0x67e8f9, trunk: 0x152033, rimColor: 0x67e8f9, exposure: 1.25,
    }),

    // 9 New Volcano / Magma Worlds
    obsidian_caldera: makeExpandedBiome('obsidian_caldera', 'Obsidian Caldera', 'Black volcanic glass cliffs over roaring magma', 'lava', '#ea580c', {
      skyTop: 0x120605, skyHorizon: 0x731d0b, fogColor: 0x380f07, sunColor: 0xff702b, sunPos: [130, 50, -115],
      waterDeep: 0x170402, waterShallow: 0xff4800, waterFoam: 0xffd147, rockLow: 0x1c1414, rockMid: 0x2b2020, rockHigh: 0x42302d, snowCap: 0xff4500, leafA: 0x291a18, leafB: 0xff4500, trunk: 0x140d0c, rimColor: 0xff591a, exposure: 1.16,
    }),
    magma_abyss: makeExpandedBiome('magma_abyss', 'Magma Abyss', 'Superheated crimson crust floating on golden fire', 'lava', '#dc2626', {
      skyTop: 0x1f0505, skyHorizon: 0xa32612, fogColor: 0x52120a, sunColor: 0xff9947, sunPos: [-135, 58, -120],
      waterDeep: 0x290402, waterShallow: 0xff6214, waterFoam: 0xfff078, rockLow: 0x2e1714, rockMid: 0x47231e, rockHigh: 0x66342b, snowCap: 0xff6f1a, leafA: 0x3d1c16, leafB: 0xff7724, trunk: 0x21100d, rimColor: 0xff7326, exposure: 1.14,
    }),
    ash_inferno: makeExpandedBiome('ash_inferno', 'Ash Inferno', 'Charcoal cinder clouds & glowing ember rivers', 'lava', '#f97316', {
      skyTop: 0x141112, skyHorizon: 0x5e3429, fogColor: 0x36201b, sunColor: 0xffaa66, sunPos: [150, 46, -108],
      waterDeep: 0x1c0804, waterShallow: 0xe64a12, waterFoam: 0xffcc52, rockLow: 0x262121, rockMid: 0x3d3533, rockHigh: 0x594b47, snowCap: 0xff5114, leafA: 0x332b29, leafB: 0xff5c1f, trunk: 0x1c1717, rimColor: 0xff8033, exposure: 1.16,
    }),
    ember_canyon: makeExpandedBiome('ember_canyon', 'Ember Canyon', 'Red-hot desert spires above molten canyon channels', 'lava', '#fb923c', {
      skyTop: 0x290d08, skyHorizon: 0xb54418, fogColor: 0x69250d, sunColor: 0xffb866, sunPos: [160, 44, -125],
      waterDeep: 0x240702, waterShallow: 0xff731c, waterFoam: 0xffe680, rockLow: 0x4a2417, rockMid: 0x733622, rockHigh: 0x9c4a2e, snowCap: 0xff7724, leafA: 0x542818, leafB: 0xff8533, trunk: 0x2e150c, rimColor: 0xff9442, exposure: 1.14,
    }),
    basalt_hellfire: makeExpandedBiome('basalt_hellfire', 'Basalt Hellfire', 'Jagged dark columns & blinding plasma lava', 'lava', '#ef4444', {
      skyTop: 0x0f0407, skyHorizon: 0x6e101c, fogColor: 0x38080f, sunColor: 0xff6b52, sunPos: [-125, 55, -135],
      waterDeep: 0x1a0304, waterShallow: 0xff3b0f, waterFoam: 0xffe066, rockLow: 0x1a171c, rockMid: 0x2d2830, rockHigh: 0x463d47, snowCap: 0xff360f, leafA: 0x262029, leafB: 0xff3b0f, trunk: 0x141117, rimColor: 0xff4f2e, exposure: 1.18,
    }),
    crimson_core: makeExpandedBiome('crimson_core', 'Crimson Core', 'Planetary mantle rift with scarlet heat haze', 'lava', '#f43f5e', {
      skyTop: 0x1c050d, skyHorizon: 0x8f1a33, fogColor: 0x4a0d1b, sunColor: 0xff808c, sunPos: [120, 62, -130],
      waterDeep: 0x210409, waterShallow: 0xff2942, waterFoam: 0xffd180, rockLow: 0x291319, rockMid: 0x451f29, rockHigh: 0x662d3c, snowCap: 0xff2e4d, leafA: 0x381721, leafB: 0xff3859, trunk: 0x1c0b10, rimColor: 0xff5270, exposure: 1.18,
    }),
    pyro_ridge: makeExpandedBiome('pyro_ridge', 'Pyroclastic Ridge', 'Smoldering sulfur cones & amber lava streams', 'lava', '#f59e0b', {
      skyTop: 0x1a0d05, skyHorizon: 0x8f4c14, fogColor: 0x4d280b, sunColor: 0xffbe5c, sunPos: [-140, 50, -118],
      waterDeep: 0x210b02, waterShallow: 0xff8814, waterFoam: 0xfff399, rockLow: 0x332417, rockMid: 0x523924, rockHigh: 0x735132, snowCap: 0xff8c1a, leafA: 0x452f1b, leafB: 0xff9d2e, trunk: 0x24180d, rimColor: 0xffa63b, exposure: 1.14,
    }),
    molten_forge: makeExpandedBiome('molten_forge', 'Molten Forge', 'Industrial iron peaks above liquid steel fire', 'lava', '#fbbf24', {
      skyTop: 0x120a08, skyHorizon: 0x6b3216, fogColor: 0x381a0b, sunColor: 0xffd275, sunPos: [145, 52, -115],
      waterDeep: 0x1a0902, waterShallow: 0xff9f1a, waterFoam: 0xffffb3, rockLow: 0x242021, rockMid: 0x3b3436, rockHigh: 0x574c4f, snowCap: 0xffa624, leafA: 0x362f31, leafB: 0xffb338, trunk: 0x1a1617, rimColor: 0xffb84d, exposure: 1.15,
    }),
    solar_eruption: makeExpandedBiome('solar_eruption', 'Solar Eruption', 'Blinding corona sky & white-hot flare waves', 'lava', '#fde047', {
      skyTop: 0x2b0f04, skyHorizon: 0xd96b16, fogColor: 0x80370b, sunColor: 0xfff2a6, sunPos: [165, 48, -112],
      waterDeep: 0x330d02, waterShallow: 0xffb71c, waterFoam: 0xffffe6, rockLow: 0x402112, rockMid: 0x66341c, rockHigh: 0x8f4c28, snowCap: 0xffcf40, leafA: 0x542c16, leafB: 0xffc436, trunk: 0x29150b, rimColor: 0xffe066, exposure: 1.12,
    }),

    // 8 New Acid / Chemical Worlds
    sulfur_basin: makeExpandedBiome('sulfur_basin', 'Sulfur Basin', 'Yellow-green sulfur spires & corrosive pools', 'acid', '#a3e635', {
      skyTop: 0x17210a, skyHorizon: 0x738c26, fogColor: 0x3e4d14, sunColor: 0xeaff80, sunPos: [135, 60, -125],
      waterDeep: 0x162407, waterShallow: 0x9eff29, waterFoam: 0xf4ffad, rockLow: 0x363d1f, rockMid: 0x575e2c, rockHigh: 0x858536, snowCap: 0xbfff47, leafA: 0x475e1c, leafB: 0xb5ff3b, trunk: 0x262916, rimColor: 0xc4ff57, exposure: 1.16,
    }),
    radioactive_marsh: makeExpandedBiome('radioactive_marsh', 'Isotope Marsh', 'Glowing emerald coolant & dark slag mountains', 'acid', '#22c55e', {
      skyTop: 0x071a11, skyHorizon: 0x246b40, fogColor: 0x123b22, sunColor: 0x99ffbf, sunPos: [-130, 56, -130],
      waterDeep: 0x041f11, waterShallow: 0x24ff78, waterFoam: 0xc2ffdb, rockLow: 0x172920, rockMid: 0x294235, rockHigh: 0x3f614f, snowCap: 0x3dff8b, leafA: 0x134d2c, leafB: 0x3dff8b, trunk: 0x121c17, rimColor: 0x57ff99, exposure: 1.2,
    }),
    neon_sludge: makeExpandedBiome('neon_sludge', 'Neon Alchemist', 'Chartreuse chemical mist & obsidian vats', 'acid', '#84cc16', {
      skyTop: 0x0c140e, skyHorizon: 0x447521, fogColor: 0x213b10, sunColor: 0xd4ff66, sunPos: [140, 52, -118],
      waterDeep: 0x0d2104, waterShallow: 0x7bff1c, waterFoam: 0xeaff9e, rockLow: 0x1e261c, rockMid: 0x313d2d, rockHigh: 0x4a5943, snowCap: 0x8eff36, leafA: 0x294f1c, leafB: 0x94ff42, trunk: 0x171c15, rimColor: 0xa6ff54, exposure: 1.18,
    }),
    biohazard_rift: makeExpandedBiome('biohazard_rift', 'Biohazard Rift', 'Electric lime acid canyons under smoggy skies', 'acid', '#bef264', {
      skyTop: 0x181c0f, skyHorizon: 0x627332, fogColor: 0x333d19, sunColor: 0xf0ff99, sunPos: [-145, 58, -115],
      waterDeep: 0x121f06, waterShallow: 0xa6ff2b, waterFoam: 0xf7ffbd, rockLow: 0x2b3022, rockMid: 0x444a34, rockHigh: 0x656b49, snowCap: 0xbfff47, leafA: 0x3b4d22, leafB: 0xc2ff4d, trunk: 0x1d2117, rimColor: 0xd4ff70, exposure: 1.16,
    }),
    venom_mire: makeExpandedBiome('venom_mire', 'Venom Mire', 'Acid-teal biotoxins & toxic purple mineral rocks', 'acid', '#34d399', {
      skyTop: 0x100c1f, skyHorizon: 0x2b6e5f, fogColor: 0x193b37, sunColor: 0xa6ffe8, sunPos: [125, 64, -135],
      waterDeep: 0x05211d, waterShallow: 0x24ffbd, waterFoam: 0xd1fff0, rockLow: 0x231d33, rockMid: 0x392f52, rockHigh: 0x524673, snowCap: 0x38ffc8, leafA: 0x155748, leafB: 0x42ffd0, trunk: 0x191624, rimColor: 0x57ffd6, exposure: 1.22,
    }),
    emerald_toxin: makeExpandedBiome('emerald_toxin', 'Emerald Toxin', 'Caustic jade mist over jagged jadeite ridges', 'acid', '#10b981', {
      skyTop: 0x081a14, skyHorizon: 0x277552, fogColor: 0x14402d, sunColor: 0xb8ffe0, sunPos: [-120, 60, -140],
      waterDeep: 0x041f15, waterShallow: 0x1aff9c, waterFoam: 0xd9ffef, rockLow: 0x162e24, rockMid: 0x264a3b, rockHigh: 0x3b6e58, snowCap: 0x3dffad, leafA: 0x115236, leafB: 0x47ffb5, trunk: 0x111f19, rimColor: 0x63ffc1, exposure: 1.19,
    }),
    plague_fjord: makeExpandedBiome('plague_fjord', 'Acid Fjord', 'Corrosive yellow fog & dark slate cliffs', 'acid', '#d9f99d', {
      skyTop: 0x1c1e10, skyHorizon: 0x727836, fogColor: 0x3b401b, sunColor: 0xf7ffab, sunPos: [150, 50, -110],
      waterDeep: 0x1a1f07, waterShallow: 0xd4ff3b, waterFoam: 0xffffcc, rockLow: 0x2b2d22, rockMid: 0x434636, rockHigh: 0x62664d, snowCap: 0xdfff5e, leafA: 0x3e4a20, leafB: 0xe3ff6b, trunk: 0x1e2017, rimColor: 0xebff80, exposure: 1.16,
    }),
    reactor_melt: makeExpandedBiome('reactor_melt', 'Reactor Core', 'Overloaded cyan-green plasma coolant lake', 'acid', '#4ade80', {
      skyTop: 0x051412, skyHorizon: 0x1d755a, fogColor: 0x0e3d31, sunColor: 0xbaffde, sunPos: [132, 66, -128],
      waterDeep: 0x031a16, waterShallow: 0x29ffb8, waterFoam: 0xe0fff4, rockLow: 0x142422, rockMid: 0x223836, rockHigh: 0x355451, snowCap: 0x4fffc4, leafA: 0x0f4d3b, leafB: 0x5effca, trunk: 0x101c1a, rimColor: 0x70ffd0, exposure: 1.2,
    }),

    // 6 New Arctic / Ice Worlds
    aurora_tundra: makeExpandedBiome('aurora_tundra', 'Aurora Tundra', 'Northern lights skies over glacial mirror fjords', 'ice', '#2dd4bf', {
      skyTop: 0x06192e, skyHorizon: 0x3ad6ba, fogColor: 0x1d6b6e, sunColor: 0xd4fff7, sunPos: [135, 58, -140],
      waterDeep: 0x05243b, waterShallow: 0x2ef2e0, waterFoam: 0xe8fffb, rockLow: 0x224b5c, rockMid: 0x467c8c, rockHigh: 0x8cc7d4, snowCap: 0xf2ffff, leafA: 0x279991, leafB: 0x7af5e8, trunk: 0x1c3645, rimColor: 0x70ffea, exposure: 1.16,
    }),
    frostbite_peak: makeExpandedBiome('frostbite_peak', 'Frostbite Spire', 'Crisp noon sun & razor-sharp alpine icebergs', 'ice', '#38bdf8', {
      skyTop: 0x124e8a, skyHorizon: 0xd9f5ff, fogColor: 0xc2ecfc, sunColor: 0xffffff, sunPos: [158, 66, -122],
      waterDeep: 0x08345c, waterShallow: 0x38d8ff, waterFoam: 0xffffff, rockLow: 0x427594, rockMid: 0x78a9c4, rockHigh: 0xbfe4f7, snowCap: 0xffffff, leafA: 0x52b6d9, leafB: 0xc2f2ff, trunk: 0x305066, rimColor: 0xb8f0ff, exposure: 1.08,
    }),
    cobalt_iceberg: makeExpandedBiome('cobalt_iceberg', 'Cobalt Iceberg', 'Sapphire glacial fractures & deep arctic swells', 'ice', '#60a5fa', {
      skyTop: 0x0c2c61, skyHorizon: 0x91c7ff, fogColor: 0x75ace8, sunColor: 0xeef7ff, sunPos: [-140, 56, -132],
      waterDeep: 0x041e47, waterShallow: 0x289aff, waterFoam: 0xf0f8ff, rockLow: 0x264b78, rockMid: 0x4b77ad, rockHigh: 0x8cb8eb, snowCap: 0xf2f8ff, leafA: 0x3b82d6, leafB: 0x9ecbff, trunk: 0x1d3554, rimColor: 0x99d1ff, exposure: 1.12,
    }),
    blizzard_pass: makeExpandedBiome('blizzard_pass', 'Whiteout Pass', 'Frosted silver horizon & wind-carved snow crests', 'ice', '#bae6fd', {
      skyTop: 0x4b7494, skyHorizon: 0xe6f4fa, fogColor: 0xd4eaf2, sunColor: 0xffffff, sunPos: [120, 62, -138],
      waterDeep: 0x1c4561, waterShallow: 0x6cd4eb, waterFoam: 0xffffff, rockLow: 0x608399, rockMid: 0x93b2c4, rockHigh: 0xcce1ed, snowCap: 0xffffff, leafA: 0x7bbad6, leafB: 0xd9f4ff, trunk: 0x445e70, rimColor: 0xe0f6ff, exposure: 1.06,
    }),
    glacial_cavern: makeExpandedBiome('glacial_cavern', 'Crystal Glacier', 'Prism blue icebergs with cyan sunset highlights', 'ice', '#22d3ee', {
      skyTop: 0x1b2b59, skyHorizon: 0xffc7d9, fogColor: 0xa6b9e0, sunColor: 0xffe8f0, sunPos: [-155, 42, -125],
      waterDeep: 0x0c244f, waterShallow: 0x36c7e8, waterFoam: 0xfff5fa, rockLow: 0x3b5882, rockMid: 0x6a8ab8, rockHigh: 0xa8c6eb, snowCap: 0xfff7fa, leafA: 0x4ea8cf, leafB: 0xbdefff, trunk: 0x2a4061, rimColor: 0xffd1e3, exposure: 1.14,
    }),
    polar_midnight: makeExpandedBiome('polar_midnight', 'Polar Midnight', 'Deep indigo polar night & electric ice blue glow', 'ice', '#818cf8', {
      skyTop: 0x060a24, skyHorizon: 0x214a7d, fogColor: 0x112a4d, sunColor: 0xc7e8ff, sunPos: [115, 70, -145],
      waterDeep: 0x041129, waterShallow: 0x2692d9, waterFoam: 0xdbf4ff, rockLow: 0x1c3557, rockMid: 0x355887, rockHigh: 0x648fc2, snowCap: 0xdcf2ff, leafA: 0x2d7ab8, leafB: 0x8ad8ff, trunk: 0x16263d, rimColor: 0x8acfff, exposure: 1.24,
    }),

    // 5 New Cyber / Synth / Neon Worlds
    synthwave_grid: makeExpandedBiome('synthwave_grid', 'Synthwave Sunset', 'Retro-futuristic magenta sun over neon laser grid', 'cyber', '#f472b6', {
      skyTop: 0x140424, skyHorizon: 0xc92a76, fogColor: 0x4d103d, sunColor: 0xff7ad9, sunPos: [0, 36, -160],
      waterDeep: 0x0d031c, waterShallow: 0xff2e9a, waterFoam: 0x22d3ee, rockLow: 0x1d0e33, rockMid: 0x361857, rockHigh: 0x5c248c, snowCap: 0xff4db8, leafA: 0xff4db8, leafB: 0x22d3ee, trunk: 0x160a26, rimColor: 0xff5ec4, exposure: 1.24,
    }),
    matrix_pulse: makeExpandedBiome('matrix_pulse', 'Digital Vector', 'Dark silicon spires above emerald data waves', 'cyber', '#22c55e', {
      skyTop: 0x031209, skyHorizon: 0x0e4d28, fogColor: 0x072915, sunColor: 0x6effa6, sunPos: [130, 56, -135],
      waterDeep: 0x020d06, waterShallow: 0x17ff6e, waterFoam: 0xb8ffd1, rockLow: 0x0a1c11, rockMid: 0x133320, rockHigh: 0x1e5234, snowCap: 0x2bff7c, leafA: 0x22ff78, leafB: 0x99ffc2, trunk: 0x07140c, rimColor: 0x47ff8e, exposure: 1.24,
    }),
    ultraviolet_core: makeExpandedBiome('ultraviolet_core', 'Ultraviolet Core', 'Electric violet laser grid & plasma monoliths', 'cyber', '#a855f7', {
      skyTop: 0x0a041f, skyHorizon: 0x4b1a8a, fogColor: 0x240b47, sunColor: 0xd19eff, sunPos: [-125, 52, -140],
      waterDeep: 0x070317, waterShallow: 0x9d42ff, waterFoam: 0x38bdf8, rockLow: 0x181030, rockMid: 0x2d1d54, rockHigh: 0x4a2e85, snowCap: 0xc084fc, leafA: 0xa855f7, leafB: 0x38bdf8, trunk: 0x120c24, rimColor: 0xc084fc, exposure: 1.25,
    }),
    crimson_circuit: makeExpandedBiome('crimson_circuit', 'Crimson Circuit', 'Black-gold server spires & red laser pulse sea', 'cyber', '#ef4444', {
      skyTop: 0x120307, skyHorizon: 0x690d1f, fogColor: 0x330710, sunColor: 0xff7082, sunPos: [140, 48, -130],
      waterDeep: 0x140306, waterShallow: 0xff294d, waterFoam: 0xfacc15, rockLow: 0x1c0d11, rockMid: 0x33161e, rockHigh: 0x54212e, snowCap: 0xff3d5e, leafA: 0xff3d5e, leafB: 0xfacc15, trunk: 0x14080b, rimColor: 0xff5270, exposure: 1.24,
    }),
    hologram_bay: makeExpandedBiome('hologram_bay', 'Hologram Bay', 'Cyan photonic waves & translucent glass towers', 'cyber', '#06b6d4', {
      skyTop: 0x04121f, skyHorizon: 0x13637d, fogColor: 0x0a3545, sunColor: 0x9ef6ff, sunPos: [-135, 58, -132],
      waterDeep: 0x03111c, waterShallow: 0x1aeaff, waterFoam: 0xe0fbff, rockLow: 0x0e2330, rockMid: 0x1a3d52, rockHigh: 0x2b6280, snowCap: 0x38f2ff, leafA: 0x22d3ee, leafB: 0xa5f3fc, trunk: 0x0a1821, rimColor: 0x5ceeff, exposure: 1.24,
    }),
  };
}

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

function detectDefaultLanguage(): LanguageId {
  try {
    const nav = typeof navigator !== 'undefined' ? navigator.language?.toLowerCase() : '';
    if (nav.startsWith('ar')) return 'ar';
    if (nav.startsWith('fr')) return 'fr';
    if (nav.startsWith('es')) return 'es';
    if (nav.startsWith('de')) return 'de';
    if (nav.startsWith('tr')) return 'tr';
    if (nav.startsWith('pt')) return 'pt';
    if (nav.startsWith('ru')) return 'ru';
  } catch {
    // ignore
  }
  return 'en';
}

export const DEFAULT_SETTINGS: GameSettings = {
  language: detectDefaultLanguage(),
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
  controlMode: 'joystick',
  showJoystick: true,
  joystickSensitivity: 1.0,
  autopilot: false,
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
  autoFullscreen: false,
  orientationMode: 'auto',
};

const SETTINGS_KEY = 'verdant_gp_flight_settings_v2';
const BEST_TIMES_KEY = 'verdant_gp_flight_best_v2';

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings> & { polyMode?: string; controlMode?: string };
    const validPoly: PolyModeId[] = ['lowpoly', 'mediumpoly', 'highpoly', 'ultrapoly'];
    const polyMode: PolyModeId = validPoly.includes(parsed.polyMode as PolyModeId)
      ? (parsed.polyMode as PolyModeId)
      : 'ultrapoly';
    const validTracks = TRACK_SPECS.map((t) => t.id);
    const track: TrackId = validTracks.includes(parsed.track as TrackId)
      ? (parsed.track as TrackId)
      : DEFAULT_SETTINGS.track;
    const validBiomes = Object.keys(BIOME_SPECS) as BiomeId[];
    const biome: BiomeId = validBiomes.includes(parsed.biome as BiomeId)
      ? (parsed.biome as BiomeId)
      : DEFAULT_SETTINGS.biome;
    const validControls: ControlModeId[] = ['joystick', 'slide', 'keyboard'];
    const controlMode: ControlModeId = validControls.includes(parsed.controlMode as ControlModeId)
      ? (parsed.controlMode as ControlModeId)
      : parsed.showJoystick === false
      ? 'keyboard'
      : 'joystick';
    let resolutionScale = parsed.resolutionScale ?? DEFAULT_SETTINGS.resolutionScale;
    if (
      (polyMode === 'lowpoly' && resolutionScale === 0.65) ||
      (polyMode === 'mediumpoly' && resolutionScale === 0.75)
    ) {
      resolutionScale = 1;
    }
    const validLangs = LANGUAGE_OPTIONS.map((l) => l.id);
    const language: LanguageId = validLangs.includes(parsed.language as LanguageId)
      ? (parsed.language as LanguageId)
      : DEFAULT_SETTINGS.language;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      language,
      track,
      biome,
      controlMode,
      showJoystick: controlMode === 'joystick',
      autopilot: Boolean(parsed.autopilot),
      autoFullscreen: Boolean(parsed.autoFullscreen),
      orientationMode:
        parsed.orientationMode === 'landscape' || parsed.orientationMode === 'portrait'
          ? parsed.orientationMode
          : 'auto',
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
