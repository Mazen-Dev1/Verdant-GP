import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Lock,
  PlayCircle,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  DAILY_REWARDS,
  JET_CATALOG,
  JetSpec,
  JetTierId,
  MISSIONS,
  PlayerProgress,
  canClaimDailyToday,
  getJetSpec,
  getJetsByDailyDay,
  getJetsByMission,
  getMissionValue,
  getNextDailyDay,
} from '../game/progression';
import { showRewardedAd } from '../game/adService';
import { LanguageId, formatMissionText, getTranslations } from '../game/i18n';

interface ShopModalProps {
  language: LanguageId;
  progress: PlayerProgress;
  onClose: () => void;
  onSelectJet: (jetId: string) => void;
  onBuyJet: (jetId: string) => void;
  onWatchAdForJet: (jetId: string) => void;
  onWatchAdForCoins: () => void;
  onClaimMission: (missionId: string) => void;
  onClaimDaily: () => void;
}

type ShopTab = 'coins' | 'ads' | 'missions' | 'daily';
type CoinFilter = 'all' | 'free' | 'owned' | 'locked';
type MissionFilter = 'all' | 'ready' | 'done';

const TIER_STYLES: Record<JetTierId, string> = {
  common: 'text-slate-300 border-slate-500/35 bg-slate-500/10',
  rare: 'text-sky-300 border-sky-400/40 bg-sky-500/10',
  epic: 'text-violet-300 border-violet-400/40 bg-violet-500/10',
  legendary: 'text-amber-300 border-amber-400/45 bg-amber-500/12',
  mythic: 'text-rose-300 border-rose-400/45 bg-rose-500/12',
};

function JetSilhouette({ jet }: { jet: JetSpec }) {
  const wingPath =
    jet.variant === 'f2'
      ? 'M36 16 L60 44 L36 46 L12 44 Z'
      : jet.variant === 'f9'
      ? 'M36 22 L62 20 L58 29 L36 40 L14 29 L10 20 Z'
      : jet.variant === 'f14'
      ? 'M36 20 L64 36 L61 42 L36 39 L11 42 L8 36 Z'
      : 'M36 20 L59 35 L56 42 L36 38 L16 42 L13 35 Z';

  return (
    <svg viewBox="0 0 72 56" className="h-14 w-20 shrink-0" aria-hidden="true">
      {/* Subtle jet glow */}
      <ellipse cx="36" cy="48" rx="9" ry="4" fill={jet.burnerOuterHex} opacity="0.28" />
      {/* Main wings */}
      <path d={wingPath} fill={jet.wingHex} stroke={jet.radomeHex} strokeWidth="0.9" />
      {/* Canards for F-6 / F-9 */}
      {(jet.variant === 'f6' || jet.variant === 'f9') && (
        <path d="M36 12 L46 21 L36 22 L26 21 Z" fill={jet.accentHex} opacity="0.92" />
      )}
      {/* Tail stabilizers */}
      {jet.variant !== 'f2' && (
        <path d="M36 39 L48 49 L44 52 L36 46 L28 52 L24 49 Z" fill={jet.wingHex} stroke={jet.radomeHex} strokeWidth="0.8" />
      )}
      {/* Sleek fuselage */}
      <path
        d="M36 4 L40 16 L41 44 L38 49 L34 49 L31 44 L32 16 Z"
        fill={jet.hullHex}
        stroke={jet.radomeHex}
        strokeWidth="0.9"
      />
      {/* Accent racing stripe */}
      <rect x="34.7" y="23" width="2.6" height="19" rx="1" fill={jet.accentHex} />
      {/* Cockpit canopy */}
      <ellipse cx="36" cy="17.5" rx="2.4" ry="5.5" fill="#1e3a4c" stroke="#7dd3fc" strokeWidth="0.5" opacity="0.9" />
      {/* Twin burner cones */}
      <ellipse cx="34.3" cy="50.5" rx="1.6" ry="3.4" fill={jet.burnerCoreHex} />
      <ellipse cx="37.7" cy="50.5" rx="1.6" ry="3.4" fill={jet.burnerCoreHex} />
    </svg>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px]">
      <span className="w-7 font-racing text-[#cfe2d5]/65">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.min(100, (value / 5) * 100)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export const ShopModal: React.FC<ShopModalProps> = ({
  language,
  progress,
  onClose,
  onSelectJet,
  onBuyJet,
  onWatchAdForJet,
  onWatchAdForCoins,
  onClaimMission,
  onClaimDaily,
}) => {
  const t = getTranslations(language);
  const [tab, setTab] = useState<ShopTab>('coins');
  const [search, setSearch] = useState('');
  const [coinFilter, setCoinFilter] = useState<CoinFilter>('all');
  const [missionFilter, setMissionFilter] = useState<MissionFilter>('all');
  const [coinLimit, setCoinLimit] = useState(48);
  const [adLimit, setAdLimit] = useState(48);
  const [missionLimit, setMissionLimit] = useState(36);
  const [adActive, setAdActive] = useState<{ label: string; jetId?: string; secondsLeft: number } | null>(null);
  const [adLoading, setAdLoading] = useState(false);

  useEffect(() => {
    setCoinLimit(48);
  }, [search, coinFilter, tab]);

  useEffect(() => {
    if (tab === 'ads') setAdLimit(48);
    if (tab === 'missions') setMissionLimit(36);
  }, [tab, missionFilter]);

  const handleTriggerRewardAd = async (label: string, jetId?: string) => {
    if (adActive || adLoading) return;
    setAdLoading(true);
    try {
      const result = await showRewardedAd();
      if (result === 'rewarded') {
        if (jetId) {
          onWatchAdForJet(jetId);
        } else {
          onWatchAdForCoins();
        }
      } else if (result === 'fallback') {
        setAdActive({ label, jetId, secondsLeft: 5 });
      }
    } finally {
      setAdLoading(false);
    }
  };

  // Fallback 5-second reward clip countdown used when native/web ad SDKs are unavailable
  useEffect(() => {
    if (!adActive) return;
    if (adActive.secondsLeft <= 0) {
      if (adActive.jetId) {
        onWatchAdForJet(adActive.jetId);
      } else {
        onWatchAdForCoins();
      }
      setAdActive(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setAdActive((prev) => (prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [adActive, onWatchAdForCoins, onWatchAdForJet]);

  const unlockedSet = useMemo(() => new Set(progress.unlockedJetIds), [progress.unlockedJetIds]);

  const coinJets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return JET_CATALOG.filter((j) => {
      if (j.unlockType !== 'free' && j.unlockType !== 'coins') return false;
      const owned = unlockedSet.has(j.id);
      if (coinFilter === 'free' && j.unlockType !== 'free') return false;
      if (coinFilter === 'owned' && !owned) return false;
      if (coinFilter === 'locked' && owned) return false;
      if (
        q &&
        !j.code.toLowerCase().includes(q) &&
        !j.name.toLowerCase().includes(q) &&
        !j.tier.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [coinFilter, search, unlockedSet]);

  const visibleCoinJets = useMemo(() => coinJets.slice(0, coinLimit), [coinJets, coinLimit]);
  const adJets = useMemo(() => JET_CATALOG.filter((j) => j.unlockType === 'ad'), []);
  const visibleAdJets = useMemo(() => adJets.slice(0, adLimit), [adJets, adLimit]);
  const claimableDaily = canClaimDailyToday(progress);
  const nextDailyDay = getNextDailyDay(progress);
  const claimableMissionsCount = useMemo(
    () =>
      MISSIONS.filter(
        (m) =>
          !progress.claimedMissions.includes(m.id) &&
          getMissionValue(progress.stats, m.metric) >= m.target
      ).length,
    [progress]
  );

  const indexedMissions = useMemo(() => {
    return MISSIONS.map((m, idx) => {
      const current = Math.min(m.target, getMissionValue(progress.stats, m.metric));
      const claimed = progress.claimedMissions.includes(m.id);
      const ready = !claimed && current >= m.target;
      return { m, idx, current, claimed, ready };
    }).filter((entry) => {
      if (missionFilter === 'ready') return entry.ready;
      if (missionFilter === 'done') return entry.claimed;
      return true;
    });
  }, [missionFilter, progress]);

  const visibleMissions = useMemo(
    () => indexedMissions.slice(0, missionLimit),
    [indexedMissions, missionLimit]
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 p-3 sm:p-6">
      <div
        className="flex h-full max-h-[min(820px,100%)] w-full max-w-[1040px] flex-col overflow-hidden rounded-3xl border border-white/14 bg-[#070d11]/98 shadow-2xl shadow-black/80"
        role="dialog"
        aria-modal="true"
        aria-label={t.hangarTitle}
      >
        {/* Top Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f6faf7]">
              {t.hangarTitle}
            </h2>
            <p className="text-xs text-[#cfe2d5]/65 font-racing">
              {progress.unlockedJetIds.length} / {JET_CATALOG.length} {t.jetsUnlocked}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-2 font-racing text-sm font-bold text-amber-200">
              <Coins className="h-4 w-4 text-amber-300" />
              <span>{progress.coins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 text-[#dcece2]/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* 4 Category Tabs: Coins / Ads / Missions / Daily */}
        <div className="shrink-0 border-b border-white/10 px-5 py-2.5 sm:px-6">
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-black/40 p-1">
            {(
              [
                { id: 'coins', label: t.tabCoins, icon: Coins, badge: 0 },
                { id: 'ads', label: t.tabAds, icon: PlayCircle, badge: 0 },
                { id: 'missions', label: t.tabMissions, icon: Target, badge: claimableMissionsCount },
                { id: 'daily', label: t.tabDaily, icon: Gift, badge: claimableDaily ? 1 : 0 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex h-10 items-center justify-center gap-1.5 rounded-xl px-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-emerald-400 text-[#05140d]'
                      : 'text-[#d4e6da]/75 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`ml-0.5 rounded-md px-1.5 py-px font-racing text-[10px] font-bold ${
                        active ? 'bg-[#05140d] text-emerald-300' : 'bg-amber-400 text-[#120d02]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="verdant-scroll min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'coins' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-[260px]">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#cfe2d5]/45" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t.searchJetsPlaceholder}
                    className="h-10 w-full rounded-xl border border-white/12 bg-black/40 ps-9 pe-3 text-xs text-[#f4f8f3] placeholder:text-[#cfe2d5]/40 focus:border-emerald-400/60 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-xl bg-black/35 p-1">
                  {(
                    [
                      { id: 'all', label: t.filterAll },
                      { id: 'free', label: t.filterFree },
                      { id: 'owned', label: t.filterOwned },
                      { id: 'locked', label: t.filterLocked },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCoinFilter(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        coinFilter === f.id
                          ? 'bg-white/15 text-white'
                          : 'text-[#d4e6da]/65 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleCoinJets.map((jet) => {
                  const owned = unlockedSet.has(jet.id);
                  const equipped = progress.selectedJetId === jet.id;
                  const canAfford = !jet.priceCoins || progress.coins >= jet.priceCoins;
                  return (
                    <div
                      key={jet.id}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
                        equipped
                          ? 'border-emerald-400/65 bg-emerald-500/10'
                          : owned
                          ? 'border-white/14 bg-white/[0.04]'
                          : 'border-white/8 bg-white/[0.025]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-racing text-base font-bold text-[#f6faf7]">
                              {jet.code}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-px font-racing text-[9px] uppercase tracking-wider ${TIER_STYLES[jet.tier]}`}
                            >
                              {jet.tier}
                            </span>
                          </div>
                          <div className="truncate text-xs text-[#cfe2d5]/70">{jet.name}</div>
                        </div>
                        <JetSilhouette jet={jet} />
                      </div>

                      <div className="mt-2.5 space-y-1">
                        <StatBar label="SPD" value={jet.stats.speed} color="#34d399" />
                        <StatBar label="ACC" value={jet.stats.accel} color="#38bdf8" />
                        <StatBar label="HND" value={jet.stats.handling} color="#fbbf24" />
                      </div>

                      <div className="mt-3">
                        {equipped ? (
                          <div className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-400/20 text-xs font-semibold text-emerald-200">
                            <Check className="h-3.5 w-3.5" />
                            <span>{t.equipped}</span>
                          </div>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onSelectJet(jet.id)}
                            className="flex h-9 w-full items-center justify-center rounded-xl bg-white/12 text-xs font-semibold text-white transition-colors hover:bg-white/22 cursor-pointer"
                          >
                            {t.equip}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyJet(jet.id)}
                            className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors font-racing ${
                              canAfford
                                ? 'bg-amber-400 text-[#140e02] hover:bg-amber-300 cursor-pointer'
                                : 'bg-white/6 text-[#cfe2d5]/40 cursor-not-allowed'
                            }`}
                          >
                            {canAfford ? <Coins className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                            <span>{jet.priceCoins?.toLocaleString()} {t.coinsWord}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {coinJets.length > visibleCoinJets.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setCoinLimit((c) => c + 48)}
                    className="h-10 rounded-xl border border-white/14 bg-white/[0.05] px-6 text-xs font-semibold text-[#f4f8f3] transition-colors hover:bg-white/12 cursor-pointer whitespace-nowrap"
                  >
                    {t.showMore} ({visibleCoinJets.length} / {coinJets.length})
                  </button>
                </div>
              )}
              {coinJets.length === 0 && (
                <div className="py-12 text-center text-sm text-[#cfe2d5]/55">
                  {t.noJetsMatch}
                </div>
              )}
            </div>
          )}

          {tab === 'ads' && (
            <div className="space-y-4">
              {/* Instant Free Coins Reward Clip Card */}
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-sky-400/35 bg-sky-500/10 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#f4f8f3]">
                    <Sparkles className="h-4 w-4 text-sky-300" />
                    <span>{t.freeBonusCoins}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#cfe2d5]/75">
                    {t.freeBonusCoinsDesc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={adActive !== null || adLoading}
                  onClick={() => handleTriggerRewardAd(`+120 ${t.coinsWord}`)}
                  className="flex h-10 items-center gap-2 rounded-xl bg-sky-400 px-5 text-xs font-bold text-[#04141f] transition-colors hover:bg-sky-300 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>{adLoading ? t.loading : t.watchAd120}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleAdJets.map((jet) => {
                  const owned = unlockedSet.has(jet.id);
                  const equipped = progress.selectedJetId === jet.id;
                  const need = jet.adsRequired ?? 1;
                  const done = Math.min(need, progress.adProgress[jet.id] ?? 0);
                  return (
                    <div
                      key={jet.id}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                        equipped
                          ? 'border-emerald-400/65 bg-emerald-500/10'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-racing text-base font-bold text-[#f6faf7]">
                              {jet.code}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-px font-racing text-[9px] uppercase ${TIER_STYLES[jet.tier]}`}
                            >
                              {jet.tier}
                            </span>
                          </div>
                          <div className="truncate text-xs text-[#cfe2d5]/70">{jet.name}</div>
                        </div>
                        <JetSilhouette jet={jet} />
                      </div>

                      <div className="mt-2 space-y-1">
                        <StatBar label="SPD" value={jet.stats.speed} color="#34d399" />
                        <StatBar label="ACC" value={jet.stats.accel} color="#38bdf8" />
                        <StatBar label="HND" value={jet.stats.handling} color="#fbbf24" />
                      </div>

                      <div className="mt-3">
                        {equipped ? (
                          <div className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-400/20 text-xs font-semibold text-emerald-200">
                            <Check className="h-3.5 w-3.5" />
                            <span>{t.equipped}</span>
                          </div>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onSelectJet(jet.id)}
                            className="flex h-9 w-full items-center justify-center rounded-xl bg-white/12 text-xs font-semibold text-white hover:bg-white/22 cursor-pointer"
                          >
                            {t.equip}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={adActive !== null || adLoading}
                            onClick={() =>
                              handleTriggerRewardAd(`${jet.code} · ${jet.name}`, jet.id)
                            }
                            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-sky-400 text-xs font-bold text-[#05141f] hover:bg-sky-300 disabled:opacity-50 cursor-pointer font-racing"
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            <span>{t.watch} ({done}/{need})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {adJets.length > visibleAdJets.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setAdLimit((c) => c + 48)}
                    className="h-10 rounded-xl border border-white/14 bg-white/[0.05] px-6 text-xs font-semibold text-[#f4f8f3] transition-colors hover:bg-white/12 cursor-pointer whitespace-nowrap"
                  >
                    {t.showMore} ({visibleAdJets.length} / {adJets.length})
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'missions' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-racing text-[#cfe2d5]/70">
                  {progress.claimedMissions.length} / {MISSIONS.length} {t.filterDone}
                </div>
                <div className="flex items-center gap-1 rounded-xl bg-black/35 p-1">
                  {(
                    [
                      { id: 'all', label: `${t.filterAll} (${MISSIONS.length})` },
                      { id: 'ready', label: `${t.filterReady} (${claimableMissionsCount})` },
                      { id: 'done', label: `${t.filterDone} (${progress.claimedMissions.length})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMissionFilter(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        missionFilter === f.id
                          ? 'bg-white/15 text-white'
                          : 'text-[#d4e6da]/65 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {visibleMissions.map(({ m, idx, current, claimed, ready }) => {
                  const pct = Math.round((current / Math.max(1, m.target)) * 100);
                  const bonusJets = getJetsByMission(m.id);
                  const text = formatMissionText(language, m.metric, m.target, m.title, m.description, idx);

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 ${
                        claimed
                          ? 'border-emerald-400/25 bg-emerald-500/[0.05]'
                          : ready
                          ? 'border-amber-400/55 bg-amber-500/10'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-bold text-[#f6faf7]">{text.title}</div>
                          <div className="mt-0.5 text-xs text-[#cfe2d5]/68">{text.description}</div>
                        </div>
                        <div className="flex flex-col items-end font-racing text-xs">
                          <span className="flex items-center gap-1 text-amber-300 font-bold">
                            <Coins className="h-3.5 w-3.5" />+{m.rewardCoins}
                          </span>
                          {bonusJets.length > 0 && (
                            <span className="mt-0.5 text-[10px] text-emerald-300">
                              +{bonusJets.map((j) => j.code).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1">
                          <div className="mb-1 flex justify-between font-racing text-[10px] text-[#cfe2d5]/65">
                            <span>
                              {current} / {m.target}
                            </span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: claimed ? '#34d399' : ready ? '#fbbf24' : '#38bdf8',
                              }}
                            />
                          </div>
                        </div>

                        {claimed ? (
                          <div className="flex h-9 items-center gap-1 rounded-xl bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 shrink-0">
                            <Check className="h-3.5 w-3.5" />
                            <span>{t.filterDone}</span>
                          </div>
                        ) : ready ? (
                          <button
                            type="button"
                            onClick={() => onClaimMission(m.id)}
                            className="h-9 rounded-xl bg-amber-400 px-4 text-xs font-bold text-[#140d02] hover:bg-amber-300 cursor-pointer shrink-0"
                          >
                            {t.claim}
                          </button>
                        ) : (
                          <div className="flex h-9 items-center rounded-xl bg-white/6 px-3 text-xs text-[#cfe2d5]/45 shrink-0">
                            {t.inProgress}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {indexedMissions.length > visibleMissions.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setMissionLimit((c) => c + 36)}
                    className="h-10 rounded-xl border border-white/14 bg-white/[0.05] px-6 text-xs font-semibold text-[#f4f8f3] transition-colors hover:bg-white/12 cursor-pointer whitespace-nowrap"
                  >
                    {t.showMore} ({visibleMissions.length} / {indexedMissions.length})
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'daily' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
                <div>
                  <div className="text-sm font-bold text-[#f6faf7]">
                    {t.dailyRewardsTitle}
                  </div>
                  <div className="mt-0.5 text-xs text-[#cfe2d5]/75">
                    {claimableDaily
                      ? `${t.dayWord} ${nextDailyDay} · ${t.dailyReady}`
                      : t.dailyTomorrow}
                  </div>
                </div>
                {claimableDaily && (
                  <button
                    type="button"
                    onClick={onClaimDaily}
                    className="h-10 rounded-xl bg-emerald-400 px-5 text-xs font-bold text-[#05140d] hover:bg-emerald-300 cursor-pointer"
                  >
                    {t.claimDay} {nextDailyDay}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {DAILY_REWARDS.map((dr) => {
                  const isClaimed =
                    dr.day <= progress.dailyStreakDay && !(claimableDaily && progress.dailyStreakDay === 7);
                  const isToday = claimableDaily && dr.day === nextDailyDay;
                  const jets = getJetsByDailyDay(dr.day);
                  const previewJet = dr.jetId ? getJetSpec(dr.jetId) : jets[0];

                  return (
                    <div
                      key={dr.day}
                      className={`flex flex-col items-center justify-between rounded-2xl border p-3 text-center ${
                        isToday
                          ? 'border-amber-400/75 bg-amber-500/14'
                          : isClaimed
                          ? 'border-emerald-400/35 bg-emerald-500/8'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div className="font-racing text-[11px] font-bold text-[#cfe2d5]/75">
                        {t.dayWord} {dr.day}
                      </div>
                      {previewJet && (
                        <div className="my-1 scale-90">
                          <JetSilhouette jet={previewJet} />
                        </div>
                      )}
                      <div className="font-racing text-xs font-bold text-amber-300">
                        +{dr.coins} {t.coinsWord}
                      </div>
                      <div className="mt-0.5 text-[10px] text-emerald-300/90">
                        {jets.map((j) => j.code).slice(0, 2).join(' · ')}
                      </div>
                      <div className="mt-2.5 w-full">
                        {isToday ? (
                          <button
                            type="button"
                            onClick={onClaimDaily}
                            className="h-8 w-full rounded-lg bg-amber-400 text-[11px] font-bold text-[#140e02] hover:bg-amber-300 cursor-pointer"
                          >
                            {t.claim}
                          </button>
                        ) : isClaimed ? (
                          <div className="flex h-8 items-center justify-center gap-1 rounded-lg bg-emerald-500/18 text-[11px] font-semibold text-emerald-300">
                            <Check className="h-3 w-3" />
                            <span>{t.filterDone}</span>
                          </div>
                        ) : (
                          <div className="flex h-8 items-center justify-center rounded-lg bg-white/5 text-[11px] text-[#cfe2d5]/40">
                            {t.locked}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Simulated 5-second Reward Clip Overlay */}
        {adActive && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4">
            <div className="w-full max-w-[360px] rounded-3xl border border-sky-400/40 bg-[#071018] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/18 text-sky-300">
                <PlayCircle className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                {t.sponsorClip}
              </h3>
              <p className="mt-1 text-xs text-[#cfe2d5]/70">{adActive.label}</p>
              <div className="mt-4 font-racing text-3xl font-bold text-sky-300">
                {adActive.secondsLeft}s
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-700"
                  style={{ width: `${((5 - adActive.secondsLeft) / 5) * 100}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => setAdActive(null)}
                className="mt-5 h-9 rounded-xl border border-white/12 px-4 text-xs text-[#cfe2d5]/70 hover:bg-white/8 cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
