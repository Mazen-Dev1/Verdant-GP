import React from 'react';
import { Coins, Globe, Maximize2, Minimize2, Play, ShoppingBag, SlidersHorizontal, Tag, Trophy, UserCircle2, Users } from 'lucide-react';
import {
  BIOME_SPECS,
  GameSettings,
  formatTime,
  getBestTimeKey,
  getTrackSpec,
  loadBestTimes,
} from '../game/types';
import { LANGUAGE_OPTIONS, LanguageId, getTranslations } from '../game/i18n';
import {
  JET_CATALOG,
  PlayerProgress,
  canClaimDailyToday,
  getJetSpec,
  hasClaimableMission,
} from '../game/progression';
import { PartyRoomState } from '../game/multiplayerClient';

interface TitleOverlayProps {
  settings: GameSettings;
  progress: PlayerProgress;
  partyRoom: PartyRoomState | null;
  onStart: () => void;
  onOpenSettings: () => void;
  onOpenWorldModes: () => void;
  onOpenShop: () => void;
  onOpenParty: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuth: () => void;
  accountName: string | null;
  accountPhotoUrl: string | null;
  onChangePlayerName: (name: string) => void;
  onChangeLanguage: (lang: LanguageId) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  settings,
  progress,
  partyRoom,
  onStart,
  onOpenSettings,
  onOpenWorldModes,
  onOpenShop,
  onOpenParty,
  onOpenLeaderboard,
  onOpenAuth,
  accountName,
  accountPhotoUrl,
  onChangePlayerName,
  onChangeLanguage,
  isFullscreen,
  onToggleFullscreen,
}) => {
  const t = getTranslations(settings.language);
  const track = getTrackSpec(settings.track);
  const biome = BIOME_SPECS[settings.biome];
  const bestTimes = loadBestTimes();
  const bestMs = bestTimes[getBestTimeKey(settings.track, settings.laps)] ?? null;
  const jet = getJetSpec(progress.selectedJetId);
  const hasReward = canClaimDailyToday(progress) || hasClaimableMission(progress);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between gap-4 overflow-y-auto verdant-scroll p-5 sm:p-9">
      {/* Top Row: Floating Wordmark + Compact Main Menu Stats HUD */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="font-display font-bold tracking-[-0.03em] text-[#f7faf8] drop-shadow-[0_6px_28px_rgba(0,0,0,0.62)]"
            style={{ fontSize: 'clamp(2.6rem, 5.4vw, 4.6rem)', lineHeight: 0.94 }}
          >
            Verdant GP
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium tracking-wide text-[#eef6f0]/82 drop-shadow-[0_2px_12px_rgba(0,0,0,0.72)]">
            <span>{track.name}</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span>{biome.name}</span>
            {bestMs !== null && (
              <>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span className="font-racing text-amber-200">{formatTime(bestMs)}</span>
              </>
            )}
          </div>
        </div>

        {/* Sleek Stats HUD: Coins / Wins / Finishes / Deaths / Played Today */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenAuth}
            className={`flex h-11 items-center gap-2 rounded-2xl border px-3 text-xs font-bold shadow-2xl shadow-black/50 transition-colors cursor-pointer ${
              accountName
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/24'
                : 'border-white/14 bg-[#070d11]/86 text-[#e6f3ea] hover:bg-[#131d22]'
            }`}
          >
            {accountPhotoUrl ? (
              <img
                src={accountPhotoUrl}
                alt={accountName || t.account}
                className="h-6 w-6 rounded-full border border-white/20 object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <UserCircle2 className={`h-4.5 w-4.5 shrink-0 ${accountName ? 'text-emerald-300' : 'text-sky-300'}`} />
            )}
            <span className="max-w-[96px] truncate">{accountName || t.account}</span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex h-11 items-center gap-2 rounded-2xl border border-amber-400/35 bg-[#070d11]/86 px-3.5 font-racing text-sm font-bold text-amber-200 shadow-2xl shadow-black/50 transition-colors hover:bg-[#131d22] cursor-pointer"
          >
            <Coins className="h-4 w-4 text-amber-300" />
            <span>{progress.coins.toLocaleString()}</span>
          </button>

          <div className="flex h-11 items-center gap-3.5 rounded-2xl border border-white/12 bg-[#070d11]/84 px-4 shadow-2xl shadow-black/50 font-racing text-xs">
            <div className="flex flex-col items-center leading-tight">
              <span className="text-[10px] uppercase tracking-wider text-[#cfe2d5]/55">{t.wins}</span>
              <span className="text-sm font-bold text-emerald-300">{progress.stats.wins}</span>
            </div>
            <div className="h-6 w-px bg-white/10" aria-hidden="true" />
            <div className="flex flex-col items-center leading-tight">
              <span className="text-[10px] uppercase tracking-wider text-[#cfe2d5]/55">{t.finishes}</span>
              <span className="text-sm font-bold text-[#f4f8f3]">{progress.stats.finishes}</span>
            </div>
            <div className="h-6 w-px bg-white/10" aria-hidden="true" />
            <div className="flex flex-col items-center leading-tight">
              <span className="text-[10px] uppercase tracking-wider text-[#cfe2d5]/55">{t.deaths}</span>
              <span className="text-sm font-bold text-rose-300">{progress.stats.deaths}</span>
            </div>
            <div className="h-6 w-px bg-white/10" aria-hidden="true" />
            <div className="flex flex-col items-center leading-tight">
              <span className="text-[10px] uppercase tracking-wider text-[#cfe2d5]/55">{t.today}</span>
              <span className="text-sm font-bold text-sky-300">{progress.stats.racesPlayedToday}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Minimal Action Strip */}
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between">
        {/* Left Cluster: Equipped Jet + Editable Name Tag */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenShop}
            className="flex h-12 items-center gap-3 rounded-2xl border border-white/14 bg-[#060b0e]/84 px-4 text-start shadow-2xl shadow-black/50 transition-colors hover:border-emerald-400/45 hover:bg-[#0d171c] cursor-pointer"
          >
            <span
              className="h-7 w-1.5 rounded-full shrink-0"
              style={{ backgroundColor: jet.accentHex }}
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-racing text-sm font-bold text-[#f6faf7]">{jet.code}</span>
                <span className="font-racing text-[10px] text-[#cfe2d5]/55">
                  {progress.unlockedJetIds.length}/{JET_CATALOG.length}
                </span>
              </div>
              <div className="text-[11px] text-[#d6e6dc]/75">{jet.name}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenWorldModes}
            className="flex h-12 items-center gap-2.5 rounded-2xl border border-white/14 bg-[#060b0e]/84 px-3.5 text-start shadow-2xl shadow-black/50 transition-colors hover:border-emerald-400/45 hover:bg-[#0d171c] cursor-pointer"
          >
            <span
              className="h-7 w-1.5 rounded-full shrink-0"
              style={{ backgroundColor: biome.accentHex }}
            />
            <div>
              <div className="text-[10px] font-racing uppercase tracking-wider text-[#cfe2d5]/60">
                {t.worldMod}
              </div>
              <div className="text-xs font-bold text-[#f6faf7] whitespace-nowrap">
                {biome.name}
              </div>
            </div>
          </button>

          {/* Editable Pilot Name Tag */}
          <div className="flex h-12 items-center gap-2 rounded-2xl border border-white/14 bg-[#060b0e]/84 px-3.5 shadow-2xl shadow-black/50">
            <Tag className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
            <input
              type="text"
              maxLength={14}
              value={settings.playerName}
              onChange={(e) => onChangePlayerName(e.target.value)}
              aria-label={t.nameTagPlaceholder}
              placeholder={t.nameTagPlaceholder}
              className="w-24 sm:w-28 bg-transparent font-racing text-xs font-bold text-[#f6faf7] placeholder:text-[#cfe2d5]/40 focus:outline-none"
            />
          </div>
        </div>

        {/* Primary Action Cluster: Multiplayer + Shop + Language + Settings + Fly */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenParty}
            className={`relative flex h-12 items-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-2xl shadow-black/45 ${
              partyRoom
                ? 'border-sky-400/60 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                : 'border-white/14 bg-[#060b0e]/86 text-sky-200 hover:bg-[#101c22]'
            }`}
          >
            <Users className="h-4 w-4 text-sky-300" />
            <span>
              {partyRoom ? `${t.party} · ${partyRoom.code} (${partyRoom.members.length})` : t.multiplayer}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex h-12 items-center gap-2 rounded-2xl border border-emerald-400/30 bg-[#060b0e]/86 px-4 text-sm font-semibold text-emerald-200 transition-colors hover:bg-[#0d1c19] cursor-pointer whitespace-nowrap shrink-0 shadow-2xl shadow-black/45"
          >
            <Trophy className="h-4 w-4 text-amber-300" />
            <span>{t.leaderboard}</span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="relative flex h-12 items-center gap-2 rounded-2xl border border-amber-400/35 bg-[#060b0e]/86 px-4 text-sm font-semibold text-amber-200 transition-colors hover:bg-[#141c21] cursor-pointer whitespace-nowrap shrink-0 shadow-2xl shadow-black/45"
          >
            <ShoppingBag className="h-4 w-4 text-amber-300" />
            <span>{t.shop}</span>
            {hasReward && (
              <span className="rounded-md bg-amber-400 px-1.5 py-px font-racing text-[10px] font-bold text-[#140e02]">
                !
              </span>
            )}
          </button>

          {/* Compact Quick Language Switcher */}
          <div className="flex h-12 items-center gap-1.5 rounded-2xl border border-white/14 bg-[#060b0e]/82 px-3 text-[#eef6f1]/90 shadow-2xl shadow-black/45 transition-colors hover:bg-[#101c22]">
            <Globe className="h-4 w-4 text-emerald-300 shrink-0" />
            <select
              aria-label={t.languageLabel}
              value={settings.language}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageId)}
              className="bg-transparent text-xs font-semibold text-[#eef6f1] focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#081216] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
            title={`${isFullscreen ? t.exitFullscreen : t.fullscreen} (F)`}
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors cursor-pointer shrink-0 shadow-2xl shadow-black/45 ${
              isFullscreen
                ? 'border-emerald-400/50 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/28'
                : 'border-white/14 bg-[#060b0e]/82 text-[#eef6f1]/90 hover:bg-[#101c22] hover:text-white'
            }`}
          >
            {isFullscreen ? <Minimize2 className="h-4.5 w-4.5" /> : <Maximize2 className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings}
            title={t.settings}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/14 bg-[#060b0e]/82 text-[#eef6f1]/90 transition-colors hover:bg-[#101c22] hover:text-white cursor-pointer shrink-0 shadow-2xl shadow-black/45"
          >
            <SlidersHorizontal className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={partyRoom ? onOpenParty : onStart}
            className="flex h-12 items-center gap-2.5 rounded-2xl bg-emerald-400 px-8 text-sm font-bold tracking-wide text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer whitespace-nowrap shrink-0 shadow-2xl shadow-emerald-950/60"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{partyRoom ? t.lobby : t.fly}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

