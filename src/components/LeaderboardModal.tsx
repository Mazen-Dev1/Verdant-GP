import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cloud,
  Coins,
  Flame,
  LogIn,
  Plane,
  RefreshCw,
  Target,
  Trophy,
  Tv,
  WifiOff,
  X,
} from 'lucide-react';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import { LanguageId, getTranslations, isRtlLanguage } from '../game/i18n';
import { PlayerProgress, getJetSpec } from '../game/progression';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

export type LeaderboardCategory =
  | 'wins'
  | 'coins'
  | 'playTimeSec'
  | 'dailyStreak'
  | 'jetsOwned'
  | 'adsWatched'
  | 'missionsDone';

export interface LeaderboardEntry {
  id: string;
  name: string;
  jetId: string;
  wins: number;
  coins: number;
  playTimeSec: number;
  dailyStreak: number;
  jetsOwned: number;
  adsWatched: number;
  missionsDone: number;
  updatedAt: number;
}

const LOCAL_ID_KEY = 'verdant_gp_player_uid_v1';
const LOCAL_CACHE_KEY = 'verdant_gp_leaderboard_cache_v1';

export function getOrCreateLocalPlayerId(): string {
  try {
    const existing = localStorage.getItem(LOCAL_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `pilot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(LOCAL_ID_KEY, generated);
    return generated;
  } catch {
    return `pilot_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function buildLocalLeaderboardPayload(
  playerName: string,
  progress: PlayerProgress,
  overrideId?: string
): Omit<LeaderboardEntry, 'updatedAt'> {
  return {
    id: overrideId || getOrCreateLocalPlayerId(),
    name: (playerName || 'ACE-01').trim().slice(0, 20) || 'ACE-01',
    jetId: progress.selectedJetId,
    wins: progress.stats.wins,
    coins: progress.coins,
    playTimeSec: Math.floor(progress.stats.playTimeSec || 0),
    dailyStreak: Math.max(1, progress.stats.bestDailyStreak || progress.dailyStreakDay || 1),
    jetsOwned: progress.unlockedJetIds.length,
    adsWatched: progress.stats.totalAdsWatched,
    missionsDone: progress.claimedMissions.length,
  };
}

export async function syncLeaderboardScore(
  playerName: string,
  progress: PlayerProgress
): Promise<boolean> {
  const payload = buildLocalLeaderboardPayload(playerName, progress);
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function formatPlaytime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

function loadCachedBoard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

interface LeaderboardModalProps {
  language: LanguageId;
  playerName: string;
  progress: PlayerProgress;
  onClose: () => void;
  onOpenAuth?: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  language,
  playerName,
  progress,
  onClose,
  onOpenAuth,
}) => {
  const t = getTranslations(language);
  const rtl = isRtlLanguage(language);
  const { user, profile, syncCloudLeaderboard } = useAuth();
  const activePlayerId = user?.uid ?? getOrCreateLocalPlayerId();

  const [category, setCategory] = useState<LeaderboardCategory>('wins');
  const [entries, setEntries] = useState<LeaderboardEntry[]>(() => loadCachedBoard());
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [cloudMode, setCloudMode] = useState(false);
  const [syncedJustNow, setSyncedJustNow] = useState(false);

  const fetchBoard = useCallback(
    async (cat: LeaderboardCategory, submitFirst = false) => {
      setLoading(true);
      try {
        if (submitFirst) {
          let synced = false;
          if (user) {
            synced = await syncCloudLeaderboard(playerName || profile?.displayName || 'ACE-01', progress);
          }
          // Mirror non-PII fallback score to local Express leaderboard only when not using Firebase user doc
          if (!user) {
            synced = await syncLeaderboardScore(playerName, progress);
          }
          if (synced) {
            setSyncedJustNow(true);
            window.setTimeout(() => setSyncedJustNow(false), 2200);
          }
        }

        // Primary: Firestore public non-PII leaderboard (bounded limit 50)
        const q = query(collection(db, 'leaderboard'), orderBy(cat, 'desc'), limit(50));
        const snap = await getDocs(q);
        const list: LeaderboardEntry[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const ts = d.updatedAt && typeof d.updatedAt.toMillis === 'function' ? d.updatedAt.toMillis() : Date.now();
          list.push({
            id: String(d.uid || docSnap.id),
            name: String(d.name || 'ACE-01').slice(0, 20),
            jetId: String(d.jetId || 'f1'),
            wins: Number(d.wins) || 0,
            coins: Number(d.coins) || 0,
            playTimeSec: Number(d.playTimeSec) || 0,
            dailyStreak: Number(d.dailyStreak) || 1,
            jetsOwned: Number(d.jetsOwned) || 1,
            adsWatched: Number(d.adsWatched) || 0,
            missionsDone: Number(d.missionsDone) || 0,
            updatedAt: ts,
          });
        });

        setEntries(list);
        setCloudMode(true);
        setOffline(false);
        try {
          localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(list));
        } catch {
          // ignore storage quota
        }
      } catch {
        // Fallback: Express /api/leaderboard or local cache
        setCloudMode(false);
        try {
          const res = await fetch(`/api/leaderboard?category=${encodeURIComponent(cat)}`);
          if (!res.ok) throw new Error('bad status');
          const data = (await res.json()) as { entries?: LeaderboardEntry[] };
          const list = Array.isArray(data.entries) ? data.entries : [];
          setEntries(list);
          setOffline(false);
        } catch {
          const selfRecord: LeaderboardEntry = {
            ...buildLocalLeaderboardPayload(playerName, progress, activePlayerId),
            updatedAt: Date.now(),
          };
          const cached = loadCachedBoard().filter((e) => e.id !== selfRecord.id);
          const merged = [selfRecord, ...cached].sort((a, b) => b[cat] - a[cat]);
          setEntries(merged);
          setOffline(true);
        }
      } finally {
        setLoading(false);
      }
    },
    [activePlayerId, playerName, profile?.displayName, progress, syncCloudLeaderboard, user]
  );

  useEffect(() => {
    void fetchBoard(category, true);
    // Sync on mount, account change, and category switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, user?.uid]);

  const categories: Array<{
    id: LeaderboardCategory;
    label: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
  }> = [
    { id: 'wins', label: t.lbWins, icon: Trophy, accent: 'text-emerald-300' },
    { id: 'coins', label: t.lbCoins, icon: Coins, accent: 'text-amber-300' },
    { id: 'playTimeSec', label: t.lbPlaytime, icon: Clock, accent: 'text-sky-300' },
    { id: 'dailyStreak', label: t.lbStreak, icon: Flame, accent: 'text-orange-300' },
    { id: 'jetsOwned', label: t.lbJets, icon: Plane, accent: 'text-indigo-300' },
    { id: 'adsWatched', label: t.lbAds, icon: Tv, accent: 'text-pink-300' },
    { id: 'missionsDone', label: t.lbMissions, icon: Target, accent: 'text-teal-300' },
  ];

  const formatMetric = (entry: LeaderboardEntry, cat: LeaderboardCategory): string => {
    if (cat === 'playTimeSec') return formatPlaytime(entry.playTimeSec);
    if (cat === 'coins') return entry.coins.toLocaleString();
    if (cat === 'dailyStreak') return `${entry.dailyStreak}d`;
    return String(entry[cat]);
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.leaderboardTitle}
    >
      <div className="flex h-[88dvh] max-h-[700px] w-full max-w-[680px] flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#060c10]/96 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/8 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-400/12 text-amber-300">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-[#f6faf7]">
                {t.leaderboardTitle}
              </h2>
              <p className="text-[11.5px] text-[#c7ddd0]/65">{t.leaderboardSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchBoard(category, true)}
              disabled={loading}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs font-semibold text-[#e6f3ea] transition-colors hover:bg-white/10 disabled:opacity-50 cursor-pointer"
            >
              {syncedJustNow ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              )}
              <span>{syncedJustNow ? t.lbSynced : t.lbRefresh}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-[#dcece2]/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Cloud / Auth Status Banner */}
        <div
          className={`mx-5 mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-[11.5px] leading-snug sm:mx-6 ${
            user
              ? 'border-emerald-400/24 bg-emerald-500/[0.08] text-emerald-100/90'
              : 'border-sky-400/22 bg-sky-500/[0.08] text-sky-100/85'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <Cloud className={`mt-0.5 h-4 w-4 shrink-0 ${user ? 'text-emerald-300' : 'text-sky-300'}`} />
            <div className="min-w-0">
              <span>{user ? `${t.lbCloudLive} (${profile?.displayName || playerName})` : t.lbSignInPrompt}</span>
              {offline && (
                <span className="mt-1 flex items-center gap-1 text-amber-300/90">
                  <WifiOff className="h-3 w-3 shrink-0" />
                  <span>{t.lbOffline}</span>
                </span>
              )}
              {!offline && cloudMode && user && (
                <span className="sr-only">Firestore active</span>
              )}
            </div>
          </div>
          {!user && onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-400 px-3 text-xs font-bold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{t.authTabSignIn}</span>
            </button>
          )}
        </div>

        {/* 7 Category Tabs */}
        <div className="shrink-0 overflow-x-auto px-5 py-3 sm:px-6">
          <div className="flex min-w-max gap-1.5 rounded-2xl border border-white/8 bg-black/50 p-1">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-emerald-400 text-[#04130c] shadow-[0_2px_14px_rgba(52,211,153,0.3)]'
                      : 'text-[#d1e4d7]/72 hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#04130c]' : cat.accent}`} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rankings List */}
        <div className="verdant-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6">
          {entries.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-white/8 bg-white/[0.02] p-6 text-center">
              <Trophy className="h-9 w-9 text-amber-300/45" />
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#cfe2d5]/68">
                {t.lbEmpty}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const isMe = entry.id === activePlayerId;
                const jet = getJetSpec(entry.jetId);
                const rankBadge =
                  rank === 1
                    ? 'bg-amber-400 text-[#181002]'
                    : rank === 2
                    ? 'bg-slate-200 text-[#0e151a]'
                    : rank === 3
                    ? 'bg-orange-400 text-[#1a0d02]'
                    : 'bg-white/8 text-[#cfe2d5]/80';

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                      isMe
                        ? 'border-emerald-400/50 bg-emerald-500/[0.11]'
                        : 'border-white/8 bg-white/[0.025]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-racing text-xs font-bold ${rankBadge}`}
                      >
                        {rank}
                      </span>
                      <span
                        className="h-7 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: jet.accentHex }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-racing text-sm font-bold text-[#f6faf7]">
                            {entry.name}
                          </span>
                          {isMe && (
                            <span className="rounded bg-emerald-400/20 px-1.5 py-px font-racing text-[9.5px] font-bold text-emerald-300">
                              {t.youWord}
                            </span>
                          )}
                        </div>
                        <div className="font-racing text-[10.5px] text-[#c7ddd0]/58">
                          {jet.code} · {jet.name}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-end">
                      <div className="font-racing text-base font-bold text-amber-200">
                        {formatMetric(entry, category)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
