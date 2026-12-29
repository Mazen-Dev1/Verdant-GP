import React from 'react';
import { Coins, Home, Play, SlidersHorizontal, Trophy } from 'lucide-react';
import {
  BIOME_SPECS,
  RaceSummary,
  formatOrdinal,
  formatTime,
  getTrackSpec,
} from '../game/types';
import { LanguageId, getTranslations } from '../game/i18n';

interface ResultsOverlayProps {
  summary: RaceSummary;
  language: LanguageId;
  onRaceAgain: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
  isMultiplayerParty?: boolean;
  isPartyHost?: boolean;
  onOpenParty?: () => void;
}

export const ResultsOverlay: React.FC<ResultsOverlayProps> = ({
  summary,
  language,
  onRaceAgain,
  onOpenSettings,
  onMainMenu,
  isMultiplayerParty = false,
  isPartyHost = false,
  onOpenParty,
}) => {
  const t = getTranslations(language);
  const track = getTrackSpec(summary.track);
  const biome = BIOME_SPECS[summary.biome];
  const playerResult = summary.results.find((r) => r.isPlayer) ?? summary.results[0];
  const isWinner = playerResult.position === 1;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/58 p-4 backdrop-blur-[3px] sm:p-6">
      <div className="verdant-scroll relative max-h-full w-full max-w-[580px] overflow-y-auto rounded-3xl border border-white/14 bg-[#060c11]/95 shadow-[0_24px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
        <div
          aria-hidden="true"
          className="pointer-events-none h-px w-full bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent"
        />

        <div className="p-6 sm:p-7">
          {/* Podium Hero Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#c8ded0]/65">
                <span>{track.name}</span>
                <span aria-hidden="true">·</span>
                <span>{biome.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-racing">
                  {summary.laps} {t.lap}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                {isWinner && <Trophy className="h-7 w-7 text-amber-300 shrink-0" />}
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f8fafc]">
                  {isWinner
                    ? t.victory1st
                    : `${playerResult.position}${formatOrdinal(playerResult.position)} ${t.placeFinish}`}
                </h2>
              </div>
            </div>

            <div className="text-end">
              <div className="text-xs text-[#c8ded0]/60">{t.totalTime}</div>
              <div className="font-racing text-2xl sm:text-3xl font-bold text-emerald-300">
                {formatTime(playerResult.finishTimeMs)}
              </div>
              <div className="mt-1 flex items-center justify-end gap-2 text-xs font-racing">
                {summary.newPersonalBest && (
                  <span className="font-semibold text-amber-300">{t.newBest}</span>
                )}
                {summary.newPersonalBest && (
                  <span aria-hidden="true" className="text-white/25">·</span>
                )}
                <span className="flex items-center gap-1 font-bold text-amber-300">
                  <Coins className="h-3.5 w-3.5" />+{summary.coinsEarned}
                </span>
              </div>
            </div>
          </div>

          {/* Clean Standings Rows */}
          <div className="mt-5 space-y-2">
            {summary.results.map((r) => (
              <div
                key={r.id}
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                  r.isPlayer
                    ? 'border-emerald-400/45 bg-emerald-500/12'
                    : 'border-white/6 bg-white/[0.025]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-6 font-racing text-base font-bold ${
                      r.position === 1
                        ? 'text-amber-300'
                        : r.position === 2
                        ? 'text-slate-200'
                        : r.position === 3
                        ? 'text-orange-300'
                        : 'text-[#d8e8dd]/65'
                    }`}
                  >
                    {r.position}
                  </span>
                  <span
                    className="h-3 w-3 rounded-[4px] shrink-0"
                    style={{ backgroundColor: r.accentHex }}
                  />
                  <span className="truncate text-sm font-semibold text-[#f4f8f3]">{r.name}</span>
                </div>
                <div className="flex items-center gap-4 font-racing text-xs shrink-0">
                  {r.bestLapMs !== null && (
                    <span className="hidden sm:inline text-[#c8ded0]/55">
                      {t.best} {formatTime(r.bestLapMs)}
                    </span>
                  )}
                  <span className="w-20 text-end font-semibold text-[#f4f8f3]">
                    {r.finished
                      ? r.gapMs === null || r.gapMs === 0
                        ? formatTime(r.finishTimeMs)
                        : `+${(r.gapMs / 1000).toFixed(2)}s`
                      : t.flyingStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Footer Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              onClick={onMainMenu}
              className="flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-medium text-[#d8e8dd]/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home className="h-4 w-4" />
              <span>{t.mainMenu}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex h-11 items-center gap-2 rounded-xl border border-white/14 bg-white/[0.03] px-4 text-xs font-semibold text-[#f4f8f3] transition-colors hover:bg-white/10 cursor-pointer whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4 text-emerald-300" />
                <span>{t.settings}</span>
              </button>
              {isMultiplayerParty && !isPartyHost && onOpenParty ? (
                <button
                  type="button"
                  onClick={onOpenParty}
                  className="flex h-11 items-center gap-2 rounded-xl bg-emerald-400 px-6 text-xs font-bold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_18px_rgba(52,211,153,0.35)]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{t.partyLobby}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRaceAgain}
                  className="flex h-11 items-center gap-2 rounded-xl bg-emerald-400 px-6 text-xs font-bold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_18px_rgba(52,211,153,0.35)]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isMultiplayerParty ? t.racePartyAgain : t.raceAgain}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
