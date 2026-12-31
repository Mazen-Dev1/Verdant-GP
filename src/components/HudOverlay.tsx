import React from 'react';
import {
  Camera,
  Coins,
  Maximize2,
  Minimize2,
  Pause,
  SlidersHorizontal,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BIOME_SPECS,
  GameSettings,
  HudSnapshot,
  WorldSurfaceType,
  formatOrdinal,
  formatTime,
} from '../game/types';
import { getTranslations, Translations } from '../game/i18n';
import { VirtualJoystick } from './VirtualJoystick';
import { SlideFlightPad } from './SlideFlightPad';

interface HudOverlayProps {
  hud: HudSnapshot;
  settings: GameSettings;
  onPause: () => void;
  onOpenSettings: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onToggleHudLock: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onBoostButton: (active: boolean) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isPortrait?: boolean;
}

const SURFACE_BG = 'bg-[#050b0e]/82 border border-white/12';

function AirspeedGauge({
  speed,
  maxSpeed,
  altitude,
  gForce,
  unit,
  boostCharge,
  isBoosting,
  boostCooldownSec,
  boostCooldownMaxSec,
  isSkimmingWater,
  lowAltitudeWarning,
  mountainWarning,
  compact,
  t,
}: {
  speed: number;
  maxSpeed: number;
  altitude: number;
  gForce: number;
  unit: 'kmh' | 'mph';
  boostCharge: number;
  isBoosting: boolean;
  boostCooldownSec: number;
  boostCooldownMaxSec: number;
  isSkimmingWater: boolean;
  lowAltitudeWarning: boolean;
  mountainWarning: boolean;
  compact: boolean;
  t: Translations;
}) {
  const multiplier = unit === 'mph' ? 2.23694 : 3.6;
  const displaySpeed = Math.round(speed * multiplier);
  const scaleMax = Math.round((maxSpeed + 10) * multiplier);
  const ratio = Math.min(1, Math.max(0, displaySpeed / Math.max(1, scaleMax)));

  const size = compact ? 156 : 194;
  const cx = size / 2;
  const cy = size / 2 + 8;
  const radius = compact ? 60 : 74;
  const startAngleDeg = 155;
  const sweepDeg = 230;
  const startRad = (startAngleDeg * Math.PI) / 180;
  const endRad = ((startAngleDeg + sweepDeg) * Math.PI) / 180;
  const activeRad = ((startAngleDeg + sweepDeg * ratio) * Math.PI) / 180;

  const arcPoint = (angleRad: number, r = radius) => ({
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  });

  const pStart = arcPoint(startRad);
  const pEnd = arcPoint(endRad);
  const pActive = arcPoint(activeRad);

  const trackArc = `M ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)} A ${radius} ${radius} 0 1 1 ${pEnd.x.toFixed(2)} ${pEnd.y.toFixed(2)}`;
  const activeLargeArc = sweepDeg * ratio > 180 ? 1 : 0;
  const activeArc =
    ratio > 0.005
      ? `M ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)} A ${radius} ${radius} 0 ${activeLargeArc} 1 ${pActive.x.toFixed(2)} ${pActive.y.toFixed(2)}`
      : '';

  const tickCount = 10;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const f = i / tickCount;
    const rad = ((startAngleDeg + sweepDeg * f) * Math.PI) / 180;
    const isMajor = i % 2 === 0;
    const outer = arcPoint(rad, radius + (isMajor ? 10 : 7));
    const inner = arcPoint(rad, radius + (isMajor ? 2 : 4));
    return { x1: inner.x, y1: inner.y, x2: outer.x, y2: outer.y, isMajor };
  });

  const boostPct = Math.round(Math.max(0, Math.min(100, boostCharge)));
  const isCoolingDown = !isBoosting && boostCooldownSec > 0.05;
  const boostReady = !isCoolingDown && boostPct >= 12;
  const cooldownPct =
    isCoolingDown && boostCooldownMaxSec > 0
      ? Math.round(Math.max(0, Math.min(100, (1 - boostCooldownSec / boostCooldownMaxSec) * 100)))
      : boostPct;

  return (
    <div
      className={`${SURFACE_BG} rounded-2xl ${compact ? 'px-3 pt-2 pb-2.5' : 'px-4 pt-2.5 pb-3.5'} shadow-2xl shadow-black/45`}
    >
      <div className="relative flex flex-col items-center">
        <svg
          width={size}
          height={compact ? 112 : 138}
          viewBox={`0 0 ${size} ${compact ? 112 : 138}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="verdant-air-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#34d399" />
              <stop offset="100%" stopColor={isBoosting ? '#fef08a' : '#f59e0b'} />
            </linearGradient>
          </defs>

          {ticks.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isMajor ? 'rgba(232,245,236,0.42)' : 'rgba(232,245,236,0.16)'}
              strokeWidth={t.isMajor ? 2 : 1}
              strokeLinecap="round"
            />
          ))}

          <path
            d={trackArc}
            fill="none"
            stroke="rgba(218, 238, 224, 0.14)"
            strokeWidth={compact ? 7 : 8.5}
            strokeLinecap="round"
          />

          {activeArc && (
            <path
              d={activeArc}
              fill="none"
              stroke="url(#verdant-air-grad)"
              strokeWidth={compact ? 7 : 8.5}
              strokeLinecap="round"
            />
          )}

          {ratio > 0.01 && (
            <circle
              cx={pActive.x}
              cy={pActive.y}
              r={compact ? 4 : 4.8}
              fill={isBoosting ? '#fef08a' : '#a7f3d0'}
            />
          )}
        </svg>

        <div
          className="pointer-events-none absolute inset-x-0 flex flex-col items-center"
          style={{ top: compact ? '32px' : '42px' }}
        >
          <span
            className={`font-racing font-bold leading-none tracking-tight text-[#f4f8f3] ${
              compact ? 'text-[34px]' : 'text-[44px]'
            }`}
          >
            {displaySpeed}
          </span>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium">
            <span className="text-[#d8e8dd]/65">{unit === 'mph' ? 'mph' : 'km/h'}</span>
            <span aria-hidden="true" className="text-[#d8e8dd]/30">
              ·
            </span>
            <span className="font-racing text-emerald-300/90">
              M {(speed / 340 + 0.08).toFixed(2)}
            </span>
            <span aria-hidden="true" className="text-[#d8e8dd]/30">
              ·
            </span>
            <span className="font-racing text-amber-200/90">
              {gForce.toFixed(1)}G
            </span>
            <span aria-hidden="true" className="text-[#d8e8dd]/30">
              ·
            </span>
            <span
              className={`font-racing ${
                lowAltitudeWarning || mountainWarning
                  ? 'text-rose-400 font-semibold'
                  : isSkimmingWater
                  ? 'text-sky-300'
                  : 'text-[#d8e8dd]/80'
              }`}
            >
              {altitude} m
            </span>
          </div>
        </div>
      </div>

      <div className={compact ? 'mt-0.5 w-[156px]' : 'mt-1 w-[194px]'}>
        <div className="mb-1 flex items-center justify-between text-[11px] font-medium">
          <span
            className={
              isBoosting
                ? 'text-yellow-200'
                : isCoolingDown
                ? 'text-amber-300'
                : boostReady
                ? 'text-emerald-300'
                : 'text-[#d8e8dd]/55'
            }
          >
            {isBoosting
              ? t.afterburner
              : isCoolingDown
              ? `${t.cooldown} ${boostCooldownSec.toFixed(1)}s`
              : t.boostReady}
          </span>
          <div className="flex items-center gap-1.5 font-racing text-[#e8f4ec]/80">
            <span>{boostPct}%</span>
            {boostReady && !compact && (
              <span className="rounded border border-emerald-400/35 bg-emerald-400/12 px-1 py-px text-[10px] font-display text-emerald-200">
                Space
              </span>
            )}
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${isCoolingDown ? cooldownPct : boostPct}%`,
              background: isBoosting
                ? 'linear-gradient(90deg, #34d399, #fef08a)'
                : isCoolingDown
                ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                : boostReady
                ? 'linear-gradient(90deg, #0ea5e9, #34d399, #fde047)'
                : 'rgba(148, 197, 166, 0.45)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

function TrackMinimap({
  path,
  start,
  dots,
  boundaryWarning,
  surfaceType,
  compact,
}: {
  path: { x: number; y: number }[];
  start: { x: number; y: number; angle: number };
  dots: HudSnapshot['minimapDots'];
  boundaryWarning: boolean;
  surfaceType: WorldSurfaceType;
  compact: boolean;
}) {
  const size = compact ? 98 : 132;
  if (path.length === 0) return null;

  const pad = 8;
  const inner = size - pad * 2;
  const mapX = (nx: number) => pad + nx * inner;
  const mapY = (ny: number) => pad + ny * inner;
  const zoneRadius = inner / 2 / 1.04;

  const dAttr =
    path
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y).toFixed(1)}`)
      .join(' ') + ' Z';

  const sx = mapX(start.x);
  const sy = mapY(start.y);
  const startDeg = (Math.atan2(Math.sin(start.angle), Math.cos(start.angle)) * 180) / Math.PI;
  const sortedDots = [...dots].sort((a, b) => (a.isPlayer ? 1 : b.isPlayer ? -1 : 0));

  return (
    <div
      className={`${SURFACE_BG} rounded-2xl p-1.5 shadow-2xl shadow-black/45 origin-top-left max-sm:scale-[0.86] ${
        boundaryWarning ? 'border-rose-400/55' : ''
      }`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Airspace mini-map">
        {/* Circular outer open-world flight zone boundary */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={zoneRadius}
          fill="rgba(12, 34, 46, 0.28)"
          stroke={boundaryWarning ? 'rgba(251, 113, 133, 0.85)' : 'rgba(226, 244, 236, 0.22)'}
          strokeWidth={boundaryWarning ? 1.8 : 1.1}
          strokeDasharray="4 3"
        />
        {/* Biome-themed hazard channel */}
        <path
          d={dAttr}
          fill="none"
          stroke={
            surfaceType === 'lava'
              ? 'rgba(194, 65, 12, 0.55)'
              : surfaceType === 'acid'
              ? 'rgba(77, 124, 15, 0.55)'
              : surfaceType === 'cyber'
              ? 'rgba(126, 34, 206, 0.55)'
              : 'rgba(14, 116, 144, 0.45)'
          }
          strokeWidth={compact ? 11 : 13}
          strokeLinejoin="round"
        />
        <path
          d={dAttr}
          fill="none"
          stroke={
            surfaceType === 'lava'
              ? 'rgba(251, 146, 60, 0.48)'
              : surfaceType === 'acid'
              ? 'rgba(163, 230, 53, 0.48)'
              : surfaceType === 'cyber'
              ? 'rgba(232, 121, 249, 0.45)'
              : 'rgba(56, 189, 248, 0.35)'
          }
          strokeWidth={compact ? 7 : 8.5}
          strokeLinejoin="round"
        />
        <path
          d={dAttr}
          fill="none"
          stroke="rgba(232, 248, 245, 0.55)"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />

        <g transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${(-startDeg).toFixed(1)})`}>
          <rect x={-7} y={-2} width={14} height={4} rx={1} fill="#fef08a" />
        </g>

        {sortedDots.map((dot) => {
          const dx = mapX(dot.x);
          const dy = mapY(dot.y);
          if (dot.isPlayer) {
            const rotDeg = (-dot.heading * 180) / Math.PI;
            return (
              <g
                key={dot.id}
                transform={`translate(${dx.toFixed(1)}, ${dy.toFixed(1)}) rotate(${rotDeg.toFixed(1)})`}
              >
                <polygon
                  points="0,-7.5 6.5,5.2 0,2.2 -6.5,5.2"
                  fill="#facc15"
                  stroke="#0b1511"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </g>
            );
          }
          return (
            <circle
              key={dot.id}
              cx={dx}
              cy={dy}
              r={compact ? 3.5 : 4.2}
              fill={dot.color}
              stroke="#0b1511"
              strokeWidth="1.4"
            />
          );
        })}
      </svg>
    </div>
  );
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  settings,
  onPause,
  onOpenSettings,
  onCycleCamera,
  onToggleMute,
  onToggleHudLock,
  onJoystickMove,
  onBoostButton,
  isFullscreen,
  onToggleFullscreen,
  isPortrait = false,
}) => {
  const t = getTranslations(settings.language);
  const activeBiome = BIOME_SPECS[settings.biome];
  const isCompact = settings.hudStyle === 'compact' || isPortrait;
  const fpsColor =
    hud.fps >= 50 ? 'text-emerald-300' : hud.fps >= 30 ? 'text-amber-300' : 'text-rose-300';
  const isMinimal = settings.hudStyle === 'minimal';
  const showSpeedometer =
    hud.phase !== 'title' && hud.phase !== 'finished' && hud.phase !== 'crashed';

  const bannerToneClass =
    hud.eventTone === 'emerald'
      ? 'border-emerald-300/45 bg-[#0c2119]/90 text-emerald-200'
      : hud.eventTone === 'amber'
      ? 'border-amber-300/45 bg-[#241b0c]/90 text-amber-200'
      : hud.eventTone === 'rose'
      ? 'border-rose-400/50 bg-[#260f14]/90 text-rose-200'
      : 'border-yellow-300/45 bg-[#211c0c]/90 text-yellow-200';

  const camLabel =
    settings.cameraMode === 'chase'
      ? t.camChase
      : settings.cameraMode === 'close'
      ? t.camClose
      : t.camOverhead;

  const hazardWarnText =
    activeBiome.surfaceType === 'lava'
      ? t.crashLavaWarn
      : activeBiome.surfaceType === 'acid'
      ? t.crashAcidWarn
      : activeBiome.surfaceType === 'ice'
      ? t.crashIceWarn
      : activeBiome.surfaceType === 'cyber'
      ? t.crashCyberWarn
      : t.crashWaterWarn;

  return (
    <div dir="ltr" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Modern Slide Steering Surface (active when controlMode === 'slide' & not paused) */}
      {settings.controlMode === 'slide' && showSpeedometer && hud.phase !== 'paused' && (
        <SlideFlightPad
          onMove={onJoystickMove}
          onBoost={onBoostButton}
          boostCharge={hud.boostCharge}
          isBoosting={hud.isBoosting}
          boostCooldownSec={hud.boostCooldownSec}
          boostCooldownMaxSec={hud.boostCooldownMaxSec}
          compact={isCompact || isMinimal}
          showHint={settings.showControlsHint && !isMinimal && !settings.hudLocked}
          boostLabel={t.boost}
          onLabel={t.on}
          waitLabel={t.wait}
          hintLabel={t.slideHint}
        />
      )}

      {/* Top Edge */}
      <div className={`relative z-20 flex items-start justify-between ${isPortrait ? 'p-2' : 'p-2.5 sm:p-4 max-h-screen'}`}>
        {/* Top-Left Telemetry + Vertical Utility Stack + Slightly Lower Left-Side Minimap */}
        <div className={`flex flex-col items-start ${isPortrait ? 'gap-1.5' : 'gap-2'}`}>
          <div
            className={`${SURFACE_BG} flex items-center gap-2.5 sm:gap-4 rounded-2xl ${
              isCompact ? 'px-2.5 py-1.5 sm:px-3.5 sm:py-2' : 'px-3 py-2 sm:px-4 sm:py-2.5'
            } shadow-2xl shadow-black/45`}
          >
            <div className="flex items-baseline">
              <span
                className={`font-racing font-bold leading-none text-[#facc15] ${
                  isCompact ? 'text-[24px] sm:text-[30px]' : 'text-[28px] sm:text-[36px]'
                }`}
              >
                {hud.position}
              </span>
              <span className="ml-0.5 font-racing text-[11px] sm:text-xs font-semibold text-[#facc15]/85">
                {formatOrdinal(hud.position)}
              </span>
              <span className="ml-1 font-racing text-[11px] sm:text-xs text-[#d8e8dd]/50">
                /{hud.totalRacers}
              </span>
            </div>

            <div className="h-8 w-px bg-[#d8e8dd]/15" aria-hidden="true" />

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#d8e8dd]/75">
                <span>{t.lap}</span>
                <span className="font-racing text-xs sm:text-sm font-semibold text-[#f4f8f3]">
                  {hud.lap}
                  <span className="text-[#d8e8dd]/45">/{hud.totalLaps}</span>
                </span>
                {!isMinimal && (
                  <>
                    <span aria-hidden="true" className="text-[#d8e8dd]/25">
                      ·
                    </span>
                    <span className="font-racing text-[11px] sm:text-xs text-sky-300">
                      {t.gate} {hud.ringIndex}/{hud.totalRings}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span
                  className={`font-racing font-semibold tracking-tight text-[#f4f8f3] ${
                    isCompact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  }`}
                >
                  {formatTime(hud.elapsedMs)}
                </span>
                {!isMinimal && hud.bestLapMs !== null && (
                  <span className="hidden sm:inline font-racing text-[11px] text-[#d8e8dd]/55">
                    {t.best} {formatTime(hud.bestLapMs)}
                  </span>
                )}
                {!isMinimal && (
                  <span className="flex items-center gap-0.5 font-racing text-[11px] font-bold text-amber-300">
                    <Coins className="h-3 w-3" />+{hud.coinsEarnedRun}
                  </span>
                )}
                {settings.autopilot && (
                  <span className="rounded bg-sky-400/20 px-1.5 py-px font-racing text-[9px] font-bold tracking-wider text-sky-300 border border-sky-400/35">
                    AUTO
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            {/* Vertical Utility Action Stack on Far Left */}
            <div
              className={`pointer-events-auto relative z-30 flex flex-col items-center gap-1 rounded-xl ${SURFACE_BG} p-1 shadow-xl shadow-black/35 touch-manipulation`}
            >
              {settings.hudLocked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleHudLock();
                  }}
                  onKeyDown={(e) => {
                    if (e.code === 'Space') e.preventDefault();
                  }}
                  title="Unlock controls (H)"
                  aria-label="Unlock controls"
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-200 transition-colors hover:bg-emerald-500/30 shrink-0 cursor-pointer touch-manipulation"
                >
                  <Unlock className="h-3.5 w-3.5" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onCycleCamera();
                    }}
                    onKeyDown={(e) => {
                      if (e.code === 'Space') e.preventDefault();
                    }}
                    title={`Camera: ${camLabel} (C)`}
                    aria-label={`Camera: ${camLabel}`}
                    className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#e4f0e8]/85 transition-colors hover:bg-white/10 hover:text-white shrink-0 cursor-pointer touch-manipulation"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleMute();
                    }}
                    onKeyDown={(e) => {
                      if (e.code === 'Space') e.preventDefault();
                    }}
                    title={settings.soundEnabled ? 'Mute (M)' : 'Unmute (M)'}
                    aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
                    className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#e4f0e8]/85 transition-colors hover:bg-white/10 hover:text-white shrink-0 cursor-pointer touch-manipulation"
                  >
                    {settings.soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-amber-300" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleFullscreen();
                    }}
                    onKeyDown={(e) => {
                      if (e.code === 'Space') e.preventDefault();
                    }}
                    title={`${isFullscreen ? t.exitFullscreen : t.fullscreen} (F)`}
                    aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
                    className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer touch-manipulation ${
                      isFullscreen
                        ? 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                        : 'text-[#e4f0e8]/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenSettings();
                    }}
                    onKeyDown={(e) => {
                      if (e.code === 'Space') e.preventDefault();
                    }}
                    title={t.settings}
                    aria-label={t.settings}
                    className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#e4f0e8]/85 transition-colors hover:bg-white/10 hover:text-white shrink-0 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onPause();
                    }}
                    onKeyDown={(e) => {
                      if (e.code === 'Space') e.preventDefault();
                    }}
                    title="Pause (Esc / P)"
                    aria-label="Pause"
                    className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#e4f0e8]/85 transition-colors hover:bg-white/10 hover:text-white shrink-0 cursor-pointer"
                  >
                    <Pause className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>

            {/* Minimap placed on upper-left side, tucked slightly lower so screen center stays open */}
            {settings.showMinimap && !isMinimal && (
              <div className={isPortrait ? 'mt-1 origin-top-left scale-[0.82]' : 'mt-2 sm:mt-3 origin-top-left [@media(max-height:500px)]:scale-[0.76]'}>
                <TrackMinimap
                  path={hud.minimapPath}
                  start={hud.minimapStart}
                  dots={hud.minimapDots}
                  boundaryWarning={hud.boundaryWarning}
                  surfaceType={activeBiome.surfaceType}
                  compact={isCompact}
                />
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Compact FPS Counter */}
        <div className="flex flex-col items-end gap-2">
          {settings.showFps && (
            <div
              className={`${SURFACE_BG} flex h-8 sm:h-9 items-center rounded-xl px-2.5 font-racing text-[11px] font-semibold shadow-xl shadow-black/35 whitespace-nowrap shrink-0`}
              aria-label={`${hud.fps} frames per second`}
            >
              <span className={fpsColor}>{hud.fps}</span>
              <span className="ml-1 text-[#d8e8dd]/50">FPS</span>
            </div>
          )}
        </div>
      </div>

      {/* Upper-Center Single-Line Priority Hazard & Event Alert Banner */}
      {(hud.boundaryWarning ||
        hud.mountainWarning ||
        hud.lowAltitudeWarning ||
        hud.wrongWay ||
        hud.eventBanner) &&
        hud.phase === 'racing' && (
          <div className="pointer-events-none absolute inset-x-0 top-[68px] sm:top-5 flex justify-center px-3">
            {hud.boundaryWarning ? (
              <div className="rounded-xl border border-rose-400/75 bg-[#2d0c14]/94 px-3.5 py-1 sm:px-5 sm:py-1.5 font-racing text-xs sm:text-sm font-bold tracking-wider text-rose-100 shadow-lg">
                {t.leavingAirspace}
              </div>
            ) : hud.mountainWarning ? (
              <div className="rounded-xl border border-rose-400/70 bg-[#2b0d12]/94 px-3.5 py-1 sm:px-5 sm:py-1.5 font-racing text-xs sm:text-sm font-bold tracking-wider text-rose-200 shadow-lg">
                {t.crashMountainWarn}
              </div>
            ) : hud.lowAltitudeWarning ? (
              <div className="rounded-xl border border-rose-400/70 bg-[#2b0d12]/94 px-3.5 py-1 sm:px-5 sm:py-1.5 font-racing text-xs sm:text-sm font-bold tracking-wider text-rose-200 shadow-lg">
                {hazardWarnText}
              </div>
            ) : hud.wrongWay ? (
              <div className="rounded-xl border border-rose-400/60 bg-[#2a0e14]/92 px-3.5 py-1 sm:px-5 sm:py-1.5 font-racing text-xs sm:text-sm font-bold tracking-wider text-rose-200 shadow-lg">
                {t.wrongWay}
              </div>
            ) : (
              <div
                className={`rounded-xl border px-3.5 py-1 sm:px-5 sm:py-1.5 font-racing text-xs sm:text-sm font-bold tracking-wider shadow-lg ${bannerToneClass}`}
              >
                {hud.eventBanner}
              </div>
            )}
          </div>
        )}

      {/* Race Countdown */}
      {hud.phase === 'countdown' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-16 sm:pb-24">
          <span className="font-racing text-[78px] sm:text-[120px] font-bold leading-none text-[#fef08a] drop-shadow-[0_6px_28px_rgba(0,0,0,0.75)]">
            {hud.countdownValue > 0 ? hud.countdownValue : t.flyBanner}
          </span>
        </div>
      )}

      {/* Bottom Edge: Virtual Joystick (left) + Sleek Airspeed & Altitude Gauge (right) */}
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between ${isPortrait ? 'p-2 pb-4' : 'p-2.5 sm:p-5 [@media(max-height:500px)]:p-2'}`}>
        <div className={`flex flex-col gap-2 origin-bottom-left ${isPortrait ? 'scale-[0.78]' : 'max-[430px]:scale-[0.82] [@media(max-height:500px)]:scale-[0.72]'}`}>
          {settings.controlMode === 'joystick' && showSpeedometer && (
            <VirtualJoystick
              onMove={onJoystickMove}
              onBoost={onBoostButton}
              boostCharge={hud.boostCharge}
              isBoosting={hud.isBoosting}
              boostCooldownSec={hud.boostCooldownSec}
              boostCooldownMaxSec={hud.boostCooldownMaxSec}
              compact={isCompact || isMinimal}
              boostLabel={t.boost}
              onLabel={t.on}
              waitLabel={t.wait}
            />
          )}

          {settings.showControlsHint && !isMinimal && !settings.hudLocked && settings.controlMode === 'keyboard' && (
            <div className={`hidden md:flex items-center gap-2.5 rounded-xl ${SURFACE_BG} px-3.5 py-2 text-[11px] text-[#d8e8dd]/70`}>
              <kbd className="rounded border border-white/15 bg-white/8 px-1.5 py-0.5 font-racing text-[10px] text-[#f4f8f3]">
                WASD
              </kbd>
              <span>{t.fly}</span>
              <span aria-hidden="true" className="text-white/20">·</span>
              <kbd className="rounded border border-white/15 bg-white/8 px-1.5 py-0.5 font-racing text-[10px] text-[#f4f8f3]">
                Space
              </kbd>
              <span>{t.boost}</span>
            </div>
          )}
        </div>

        {showSpeedometer && (
          <div className={`origin-bottom-right ${isPortrait ? 'scale-[0.76]' : 'max-[430px]:scale-[0.78] [@media(max-height:500px)]:scale-[0.70] sm:scale-100'}`}>
            <AirspeedGauge
              speed={hud.speed}
              maxSpeed={hud.maxSpeed}
              altitude={hud.altitude}
              gForce={hud.gForce}
              unit={settings.speedUnit}
              boostCharge={hud.boostCharge}
              isBoosting={hud.isBoosting}
              boostCooldownSec={hud.boostCooldownSec}
              boostCooldownMaxSec={hud.boostCooldownMaxSec}
              isSkimmingWater={hud.isSkimmingWater}
              lowAltitudeWarning={hud.lowAltitudeWarning}
              mountainWarning={hud.mountainWarning}
              compact={isCompact || isMinimal}
              t={t}
            />
          </div>
        )}
      </div>
    </div>
  );
};
