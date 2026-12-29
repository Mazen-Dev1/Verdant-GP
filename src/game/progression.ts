export type JetVariantId = 'f1' | 'f2' | 'f6' | 'f9' | 'f14';
export type JetTierId = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type JetUnlockType = 'free' | 'coins' | 'ad' | 'mission' | 'daily';

export interface JetSpec {
  id: string; // 'f1' .. 'f200'
  index: number; // 1 .. 200
  code: string; // 'F-1' .. 'F-200'
  name: string;
  tagline: string;
  variant: JetVariantId;
  tier: JetTierId;
  hullHex: string;
  wingHex: string;
  accentHex: string;
  radomeHex: string;
  burnerCoreHex: string;
  burnerOuterHex: string;
  metalness: number;
  roughness: number;
  unlockType: JetUnlockType;
  priceCoins?: number;
  adsRequired?: number;
  missionId?: string;
  dailyDay?: number;
  stats: {
    speed: number; // 1..5
    accel: number; // 1..5
    handling: number; // 1..5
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

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  metric:
    | 'ringsPassed'
    | 'finishes'
    | 'wins'
    | 'racesPlayedToday'
    | 'totalCoinsEarned'
    | 'maxSpeedKmh'
    | 'zeroCrashWins'
    | 'totalAdsWatched';
  rewardCoins: number;
  rewardJetId?: string;
}

export interface DailyRewardDef {
  day: number; // 1..7
  coins: number;
  jetId?: string;
  label: string;
}

export interface PlayerStats {
  wins: number;
  finishes: number;
  deaths: number;
  racesPlayedToday: number;
  todayKey: string;
  ringsPassed: number;
  totalCoinsEarned: number;
  maxSpeedKmh: number;
  zeroCrashWins: number;
  totalAdsWatched: number;
}

export interface PlayerProgress {
  coins: number;
  selectedJetId: string;
  unlockedJetIds: string[];
  adProgress: Record<string, number>;
  claimedMissions: string[];
  dailyStreakDay: number; // 0..7 claimed in current cycle
  lastDailyClaimDate: string | null; // YYYY-MM-DD
  stats: PlayerStats;
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Curated authentic aerospace & motorsport color palettes (hull, wing, accent, radome, burnerCore, burnerOuter)
const PALETTES: Array<{
  label: string;
  hull: string;
  wing: string;
  accent: string;
  radome: string;
  bCore: string;
  bOuter: string;
}> = [
  { label: 'Titanium', hull: '#909fad', wing: '#7b8a99', accent: '#f5a623', radome: '#3b444f', bCore: '#fef3c7', bOuter: '#f97316' },
  { label: 'Coastal', hull: '#6787a6', wing: '#54718d', accent: '#ff7b36', radome: '#2f3b48', bCore: '#e0f2fe', bOuter: '#38bdf8' },
  { label: 'Aggressor', hull: '#6c7580', wing: '#58616b', accent: '#ef4444', radome: '#2c3138', bCore: '#ffedd5', bOuter: '#ef4444' },
  { label: 'Stealth', hull: '#4b5563', wing: '#374151', accent: '#34d399', radome: '#1f2937', bCore: '#d1fae5', bOuter: '#10b981' },
  { label: 'Naval', hull: '#c9d3dc', wing: '#b2bec9', accent: '#0ea5e9', radome: '#54606b', bCore: '#e0f2fe', bOuter: '#3b82f6' },
  { label: 'Obsidian', hull: '#262b32', wing: '#1c2026', accent: '#facc15', radome: '#12151a', bCore: '#fef08a', bOuter: '#f59e0b' },
  { label: 'Arctic', hull: '#d7dfe8', wing: '#bcc8d4', accent: '#0284c7', radome: '#475569', bCore: '#e0f2fe', bOuter: '#0ea5e9' },
  { label: 'Desert', hull: '#b5a287', wing: '#9c8a71', accent: '#d97706', radome: '#4f463c', bCore: '#fef3c7', bOuter: '#ea580c' },
  { label: 'Forest', hull: '#4e6352', wing: '#3d5041', accent: '#84cc16', radome: '#263028', bCore: '#ecfccb', bOuter: '#65a30d' },
  { label: 'Crimson', hull: '#8a3238', wing: '#6e2429', accent: '#fde047', radome: '#381518', bCore: '#fef3c7', bOuter: '#ef4444' },
  { label: 'Cobalt', hull: '#30527d', wing: '#243f61', accent: '#38bdf8', radome: '#182940', bCore: '#e0f2fe', bOuter: '#2563eb' },
  { label: 'Copper', hull: '#785a4c', wing: '#61483c', accent: '#fb923c', radome: '#332620', bCore: '#ffedd5', bOuter: '#f97316' },
  { label: 'Viper', hull: '#3a4a52', wing: '#2d3b42', accent: '#2dd4bf', radome: '#1b2429', bCore: '#ccfbf1', bOuter: '#14b8a6' },
  { label: 'Phantom', hull: '#585e6b', wing: '#434852', accent: '#a78bfa', radome: '#262930', bCore: '#ede9fe', bOuter: '#8b5cf6' },
  { label: 'Solar', hull: '#9c8f78', wing: '#827662', accent: '#f97316', radome: '#40392e', bCore: '#fef9c3', bOuter: '#f59e0b' },
  { label: 'Glacier', hull: '#8aa5b8', wing: '#70899c', accent: '#f43f5e', radome: '#32424d', bCore: '#ffe4e6', bOuter: '#e11d48' },
  { label: 'Olive', hull: '#5c6148', wing: '#484c38', accent: '#fbbf24', radome: '#2b2d22', bCore: '#fef3c7', bOuter: '#eab308' },
  { label: 'Graphite', hull: '#40454d', wing: '#30343b', accent: '#fb7185', radome: '#1b1d21', bCore: '#ffe4e6', bOuter: '#f43f5e' },
  { label: 'Sandstone', hull: '#c4b49a', wing: '#ab9b82', accent: '#0d9488', radome: '#4a4337', bCore: '#ccfbf1', bOuter: '#0f766e' },
  { label: 'Nighthawk', hull: '#1f2937', wing: '#111827', accent: '#22d3ee', radome: '#0b0f17', bCore: '#cffafe', bOuter: '#06b6d4' },
];

const SQUADRON_NAMES = [
  'Falcon', 'Raptor', 'Kestrel', 'Osprey', 'Condor',
  'Mirage', 'Tempest', 'Cyclone', 'Horizon', 'Valkyrie',
  'Talon', 'Corsair', 'Sabre', 'Harrier', 'Vortex',
  'Phantom', 'Stratos', 'Vector', 'Apex', 'Zenith',
];

const VARIANTS: JetVariantId[] = ['f1', 'f2', 'f6', 'f9', 'f14'];
const VARIANT_TAGLINES: Record<JetVariantId, string> = {
  f1: 'Balanced air-superiority fighter',
  f2: 'Delta-wing maritime interceptor',
  f6: 'Twin-burner aggressor sprint jet',
  f9: 'Forward-swept stealth carver',
  f14: 'Variable-sweep supersonic fighter',
};

export const MISSIONS: MissionDef[] = [
  { id: 'm_rings_10', title: 'Ring Runner', description: 'Pass through 10 rings', target: 10, metric: 'ringsPassed', rewardCoins: 150, rewardJetId: 'f151' },
  { id: 'm_finish_1', title: 'First Finish', description: 'Complete 1 race', target: 1, metric: 'finishes', rewardCoins: 200, rewardJetId: 'f152' },
  { id: 'm_win_1', title: 'Fjord Victor', description: 'Finish in 1st place once', target: 1, metric: 'wins', rewardCoins: 300, rewardJetId: 'f153' },
  { id: 'm_speed_220', title: 'Mach Chaser', description: 'Reach 220 km/h', target: 220, metric: 'maxSpeedKmh', rewardCoins: 220, rewardJetId: 'f154' },
  { id: 'm_daily_3', title: 'Daily Pilot', description: 'Play 3 races today', target: 3, metric: 'racesPlayedToday', rewardCoins: 260, rewardJetId: 'f155' },
  { id: 'm_rings_40', title: 'Gate Master', description: 'Pass through 40 rings', target: 40, metric: 'ringsPassed', rewardCoins: 400, rewardJetId: 'f156' },
  { id: 'm_finish_5', title: 'Veteran Flyer', description: 'Complete 5 races', target: 5, metric: 'finishes', rewardCoins: 500, rewardJetId: 'f157' },
  { id: 'm_win_3', title: 'Triple Crown', description: 'Win 3 races', target: 3, metric: 'wins', rewardCoins: 650, rewardJetId: 'f158' },
  { id: 'm_coins_1000', title: 'Coin Collector', description: 'Earn 1,000 total coins', target: 1000, metric: 'totalCoinsEarned', rewardCoins: 450, rewardJetId: 'f159' },
  { id: 'm_clean_win', title: 'Ace Zero', description: 'Win a race with 0 crashes', target: 1, metric: 'zeroCrashWins', rewardCoins: 600, rewardJetId: 'f160' },
  { id: 'm_ads_3', title: 'Sponsor Backer', description: 'Watch 3 reward clips', target: 3, metric: 'totalAdsWatched', rewardCoins: 350, rewardJetId: 'f161' },
  { id: 'm_rings_100', title: 'Sky Legend', description: 'Pass through 100 rings', target: 100, metric: 'ringsPassed', rewardCoins: 900, rewardJetId: 'f162' },
];

export const DAILY_REWARDS: DailyRewardDef[] = [
  { day: 1, coins: 120, jetId: 'f181', label: 'Day 1' },
  { day: 2, coins: 180, jetId: 'f182', label: 'Day 2' },
  { day: 3, coins: 240, jetId: 'f183', label: 'Day 3' },
  { day: 4, coins: 320, jetId: 'f184', label: 'Day 4' },
  { day: 5, coins: 420, jetId: 'f185', label: 'Day 5' },
  { day: 6, coins: 550, jetId: 'f186', label: 'Day 6' },
  { day: 7, coins: 900, jetId: 'f187', label: 'Day 7' },
];

function computeTier(i: number): JetTierId {
  if (i <= 55) return 'common';
  if (i <= 115) return 'rare';
  if (i <= 160) return 'epic';
  if (i <= 188) return 'legendary';
  return 'mythic';
}

function buildCatalog(): JetSpec[] {
  const list: JetSpec[] = [];
  for (let i = 1; i <= 200; i++) {
    const id = `f${i}`;
    const code = `F-${i}`;
    const variant = VARIANTS[(i - 1) % VARIANTS.length];
    const pal = PALETTES[(i - 1 + Math.floor((i - 1) / 20) * 3) % PALETTES.length];
    const sqName = SQUADRON_NAMES[Math.floor((i - 1) / 10) % SQUADRON_NAMES.length];
    const tier = computeTier(i);

    let unlockType: JetUnlockType = 'coins';
    let priceCoins: number | undefined;
    let adsRequired: number | undefined;
    let missionId: string | undefined;
    let dailyDay: number | undefined;

    if (i <= 5) {
      unlockType = 'free';
    } else if (i >= 121 && i <= 150) {
      unlockType = 'ad';
      adsRequired = i <= 132 ? 1 : i <= 142 ? 2 : 3;
    } else if (i >= 151 && i <= 180) {
      unlockType = 'mission';
      const missionIdx = (i - 151) % MISSIONS.length;
      missionId = MISSIONS[missionIdx].id;
    } else if (i >= 181 && i <= 200) {
      unlockType = 'daily';
      dailyDay = ((i - 181) % 7) + 1;
    } else {
      unlockType = 'coins';
      const rank = i <= 120 ? i - 5 : i - 5;
      priceCoins = Math.round((80 + rank * 24 + Math.pow(rank / 20, 2.2) * 140) / 10) * 10;
    }

    // Subtle progressive performance scaling by tier while keeping every jet fun & balanced
    const tierBonus =
      tier === 'common' ? 0 : tier === 'rare' ? 1 : tier === 'epic' ? 2 : tier === 'legendary' ? 3 : 4;
    const baseSpeed = 42 + ((i - 1) % 5) + tierBonus * 1.1;
    const boostBonus = 26 + ((i * 3) % 7) + tierBonus * 1.4;
    const turnRate = 1.54 + ((i * 7) % 5) * 0.08 + tierBonus * 0.03;

    list.push({
      id,
      index: i,
      code,
      name: `${code} ${pal.label} ${sqName}`,
      tagline: VARIANT_TAGLINES[variant],
      variant,
      tier,
      hullHex: pal.hull,
      wingHex: pal.wing,
      accentHex: pal.accent,
      radomeHex: pal.radome,
      burnerCoreHex: pal.bCore,
      burnerOuterHex: pal.bOuter,
      metalness: Math.min(0.42, 0.16 + tierBonus * 0.05),
      roughness: Math.max(0.48, 0.72 - tierBonus * 0.05),
      unlockType,
      priceCoins,
      adsRequired,
      missionId,
      dailyDay,
      stats: {
        speed: Math.min(5, Math.max(2, Math.round(2.6 + (baseSpeed - 42) * 0.3))),
        accel: Math.min(5, Math.max(2, Math.round(2.5 + (boostBonus - 26) * 0.25))),
        handling: Math.min(5, Math.max(2, Math.round(2.6 + (turnRate - 1.54) * 4.5))),
      },
      physics: {
        cruiseSpeed: Number(baseSpeed.toFixed(1)),
        maxBoostSpeed: Number((baseSpeed + boostBonus).toFixed(1)),
        turnRate: Number(turnRate.toFixed(2)),
        pitchRate: Number((1.24 + tierBonus * 0.05).toFixed(2)),
        bankMax: 0.78 + (i % 4) * 0.04,
        boostBonus: Number(boostBonus.toFixed(1)),
      },
    });
  }
  return list;
}

export const JET_CATALOG: JetSpec[] = buildCatalog();

const JET_MAP: Map<string, JetSpec> = new Map(JET_CATALOG.map((j) => [j.id, j]));

export function getJetSpec(id: string | undefined | null): JetSpec {
  if (!id) return JET_CATALOG[0];
  return JET_MAP.get(id) ?? JET_CATALOG[0];
}

export function getJetsByMission(missionId: string): JetSpec[] {
  return JET_CATALOG.filter((j) => j.unlockType === 'mission' && j.missionId === missionId);
}

export function getJetsByDailyDay(day: number): JetSpec[] {
  return JET_CATALOG.filter((j) => j.unlockType === 'daily' && j.dailyDay === day);
}

const PROGRESS_KEY = 'verdant_gp_progress_v1';

export function createDefaultProgress(): PlayerProgress {
  return {
    coins: 120,
    selectedJetId: 'f1',
    unlockedJetIds: ['f1', 'f2', 'f3', 'f4', 'f5'],
    adProgress: {},
    claimedMissions: [],
    dailyStreakDay: 0,
    lastDailyClaimDate: null,
    stats: {
      wins: 0,
      finishes: 0,
      deaths: 0,
      racesPlayedToday: 0,
      todayKey: getTodayKey(),
      ringsPassed: 0,
      totalCoinsEarned: 120,
      maxSpeedKmh: 0,
      zeroCrashWins: 0,
      totalAdsWatched: 0,
    },
  };
}

export function normalizeTodayStats(progress: PlayerProgress): PlayerProgress {
  const today = getTodayKey();
  if (progress.stats.todayKey !== today) {
    return {
      ...progress,
      stats: {
        ...progress.stats,
        todayKey: today,
        racesPlayedToday: 0,
      },
    };
  }
  return progress;
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const def = createDefaultProgress();
    const merged: PlayerProgress = {
      coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
      selectedJetId: typeof parsed.selectedJetId === 'string' && JET_MAP.has(parsed.selectedJetId) ? parsed.selectedJetId : def.selectedJetId,
      unlockedJetIds: Array.isArray(parsed.unlockedJetIds)
        ? Array.from(new Set([...def.unlockedJetIds, ...parsed.unlockedJetIds.filter((x) => JET_MAP.has(x))]))
        : def.unlockedJetIds,
      adProgress: parsed.adProgress && typeof parsed.adProgress === 'object' ? parsed.adProgress : {},
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
      dailyStreakDay: typeof parsed.dailyStreakDay === 'number' ? parsed.dailyStreakDay : 0,
      lastDailyClaimDate: typeof parsed.lastDailyClaimDate === 'string' ? parsed.lastDailyClaimDate : null,
      stats: {
        ...def.stats,
        ...(parsed.stats ?? {}),
      },
    };
    return normalizeTodayStats(merged);
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function canClaimDailyToday(progress: PlayerProgress): boolean {
  return progress.lastDailyClaimDate !== getTodayKey();
}

export function getNextDailyDay(progress: PlayerProgress): number {
  return (progress.dailyStreakDay % 7) + 1;
}

export function getMissionValue(stats: PlayerStats, metric: MissionDef['metric']): number {
  return stats[metric] ?? 0;
}

export function hasClaimableMission(progress: PlayerProgress): boolean {
  return MISSIONS.some(
    (m) =>
      !progress.claimedMissions.includes(m.id) &&
      getMissionValue(progress.stats, m.metric) >= m.target
  );
}
