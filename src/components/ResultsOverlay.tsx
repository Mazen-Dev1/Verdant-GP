import React from 'react';
import { Coins, Home, Play, SlidersHorizontal } from 'lucide-react';
import {
  BIOME_SPECS,
  RaceSummary,
  formatOrdinal,
  formatTime,
  getTrackSpec,
} from '../game/types';

interface ResultsOverlayProps {
  summary: RaceSummary;
  onRaceAgain: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
  isMultiplayerParty?: boolean;
  isPartyHost?: boolean;
  onOpenParty?: () => void;
}

export const ResultsOverlay: React.FC<ResultsOverlayProps> = ({
  summary,
  onRaceAgain,
  onOpenSettings,
  onMainMenu,
  isMultiplayerParty = false,
  isPartyHost = false,
  onOpenParty,
}) => {
  const track = getTrackSpec(summary.track);
  const biome = BIOME_SPECS[summary.biome];
  const playerResult = summary.results.find((r) => r.isPlayer) ?? summary.results[0];

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4 sm:p-6">
      <div className="w-full max-w-[540px] rounded-2xl border border-[#cde8d7]/18 bg-[#0b1511]/94 p-6 shadow-2xl shadow-black/70">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#c8ded0]/65">
              <span>{track.name}</span>
              <span aria-hidden="true">·</span>
              <span>{biome.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-racing">{summary.laps} laps</span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#f6faf5]">
              {playerResult.position === 1
                ? 'First place finish'
                : `${playerResult.position}${formatOrdinal(playerResult.position)} place finish`}
            </h2>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#c8ded0]/60">Total time</div>
            <div className="font-racing text-2xl font-bold text-emerald-300">
              {formatTime(playerResult.finishTimeMs)}
            </div>
            {summary.newPersonalBest && (
              <div className="text-[11px] font-medium text-amber-300">
                New personal best
              </div>
            )}
            <div className="mt-1 flex items-center justify-end gap-1 font-racing text-xs font-bold text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              <span>+{summary.coinsEarned} coins</span>
            </div>
          </div>
        </div>

        {/* Standings Table */}
        <div className="mt-4 space-y-1.5">
          {summary.results.map((r) => (
            <div
              key={r.id}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 ${
                r.isPlayer
                  ? 'border border-emerald-400/35 bg-emerald-500/12'
                  : 'bg-white/[0.035]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-6 font-racing text-sm font-bold ${
                    r.position === 1 ? 'text-[#facc15]' : 'text-[#d8e8dd]/75'
                  }`}
                >
                  {r.position}
                </span>
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: r.accentHex }}
                />
                <span className="text-sm font-medium text-[#f4f8f3]">{r.name}</span>
              </div>
              <div className="flex items-center gap-4 font-racing text-xs">
                {r.bestLapMs !== null && (
                  <span className="hidden sm:inline text-[#c8ded0]/55">
                    Best {formatTime(r.bestLapMs)}
                  </span>
                )}
                <span className="w-20 text-right text-[#f4f8f3]">
                  {r.finished
                    ? r.gapMs === null || r.gapMs === 0
                      ? formatTime(r.finishTimeMs)
                      : `+${(r.gapMs / 1000).toFixed(2)}s`
                    : 'Racing'}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onMainMenu}
            className="flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium text-[#d8e8dd]/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Menu</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 px-4 text-xs font-medium text-[#f4f8f3] transition-colors hover:bg-white/10 cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Settings</span>
            </button>
            {isMultiplayerParty && !isPartyHost && onOpenParty ? (
              <button
                type="button"
                onClick={onOpenParty}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-semibold text-[#06140d] transition-colors hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Party Lobby</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRaceAgain}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-semibold text-[#06140d] transition-colors hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isMultiplayerParty ? 'Race Party Again' : 'Race Again'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
