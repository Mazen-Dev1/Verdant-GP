import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Gamepad2,
  Globe,
  Layers,
  Map,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  BIOME_SPECS,
  BiomeId,
  CameraModeId,
  CloudDensityId,
  ColorGradeId,
  ControlModeId,
  DEFAULT_SETTINGS,
  DensityLevelId,
  DifficultyId,
  GameSettings,
  HudStyleId,
  OrientationModeId,
  POLY_MODES,
  PolyModeId,
  ResolutionScaleId,
  ShadowQualityId,
  TRACK_SPECS,
  WaterQualityId,
  WeatherId,
  WorldSurfaceType,
} from '../game/types';
import { LANGUAGE_OPTIONS, LanguageId, getTranslations } from '../game/i18n';

export type SettingsTab = 'graphics' | 'controls' | 'course' | 'audio';

interface SettingsDrawerProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  inRace?: boolean;
  onRestartRace?: () => void;
  initialTab?: SettingsTab;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

function SegmentedRow<T extends string | number>({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onSelect: (val: T) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-[#d2e4d9]/72">{label}</div>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl border border-white/10 bg-black/45 p-1">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onSelect(opt.value)}
              className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-emerald-400 text-[#04130c] shadow-[0_2px_14px_rgba(52,211,153,0.32)]'
                  : 'text-[#d4e6da]/75 hover:bg-white/6 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onToggle(!checked)}
      className={`flex w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-start transition-all cursor-pointer ${
        checked
          ? 'border-emerald-400/30 bg-emerald-500/[0.06]'
          : 'border-white/8 bg-white/[0.02] hover:bg-white/[0.05]'
      }`}
    >
      <div className="min-w-0">
        <div className="text-sm font-semibold text-[#f3f8f5]">{label}</div>
        {description && (
          <div className="mt-0.5 text-[11.5px] leading-snug text-[#c7dcd0]/62">
            {description}
          </div>
        )}
      </div>
      <div
        dir="ltr"
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-emerald-400' : 'bg-white/15'
        }`}
      >
        <div
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </div>
    </button>
  );
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  settings,
  onChange,
  onClose,
  inRace = false,
  onRestartRace,
  initialTab = 'graphics',
  isFullscreen,
  onToggleFullscreen,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [worldSearch, setWorldSearch] = useState('');
  const [surfaceFilter, setSurfaceFilter] = useState<'all' | WorldSurfaceType>('all');
  const t = getTranslations(settings.language);

  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const applyPolyMode = (mode: PolyModeId) => {
    const cfg = POLY_MODES[mode];
    onChange({
      ...settings,
      polyMode: mode,
      graphicsPreset: cfg.graphicsPreset,
      resolutionScale: cfg.resolutionScale,
      shadowQuality: cfg.shadowQuality,
      waterQuality: cfg.waterQuality,
      treeDensity: cfg.treeDensity,
      cloudDensity: cfg.cloudDensity,
      bloomEnabled: cfg.bloomEnabled,
      motionBlur: cfg.motionBlur,
    });
  };

  const allBiomes = useMemo(() => Object.keys(BIOME_SPECS) as BiomeId[], []);
  const filteredBiomes = useMemo(() => {
    const q = worldSearch.trim().toLowerCase();
    return allBiomes.filter((id) => {
      const spec = BIOME_SPECS[id];
      if (surfaceFilter !== 'all' && spec.surfaceType !== surfaceFilter) return false;
      if (
        q &&
        !spec.name.toLowerCase().includes(q) &&
        !spec.subtitle.toLowerCase().includes(q) &&
        !spec.surfaceType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allBiomes, surfaceFilter, worldSearch]);

  const activePolyLabel = POLY_MODES[settings.polyMode].label;
  const activeBiomeName = BIOME_SPECS[settings.biome].name;
  const activeControlLabel =
    settings.controlMode === 'slide'
      ? t.modeSlide
      : settings.controlMode === 'joystick'
      ? t.modeJoystick
      : t.modeKeysOnly;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-end bg-black/62 p-3 backdrop-blur-[2px] sm:p-6">
      <div
        className="relative flex h-full max-h-[min(840px,100%)] w-full max-w-[540px] flex-col overflow-hidden rounded-3xl border border-white/14 bg-[#050a0f]/95 shadow-[0_24px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={t.settings}
      >
        {/* Crisp top specular edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none h-px w-full shrink-0 bg-gradient-to-r from-transparent via-emerald-400/55 to-transparent"
        />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/8 px-6 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#f8fafc]">
              {t.settings}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#cde0d5]/62">
              <span>{activePolyLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{activeBiomeName}</span>
              <span aria-hidden="true">·</span>
              <span>{activeControlLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-2.5">
              <Globe className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              <select
                aria-label={t.languageLabel}
                value={settings.language}
                onChange={(e) => update('language', e.target.value as LanguageId)}
                className="bg-transparent text-xs font-semibold text-[#f3f8f5] focus:outline-none cursor-pointer"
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
              onClick={onClose}
              aria-label={t.close}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.03] text-[#dcece2]/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Modern Navigation Tabs */}
        <div className="shrink-0 border-b border-white/8 px-6 py-3">
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/8 bg-black/50 p-1">
            {(
              [
                { id: 'graphics', label: t.tabGraphics, icon: Sparkles },
                { id: 'controls', label: t.tabControls, icon: Gamepad2 },
                { id: 'course', label: t.tabWorlds, icon: Map },
                { id: 'audio', label: t.tabAudio, icon: Volume2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex h-9.5 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-400 text-[#04130c] shadow-[0_2px_14px_rgba(52,211,153,0.3)]'
                      : 'text-[#d1e4d7]/72 hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="verdant-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {tab === 'graphics' && (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-300">
                    {t.polyTierLabel}
                  </span>
                  <span className="font-racing text-[11px] text-[#cfe2d5]/55">
                    {activePolyLabel}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      { id: 'lowpoly', icon: Zap, ring: 'border-amber-400/60 bg-amber-500/12 text-amber-200' },
                      { id: 'mediumpoly', icon: Cpu, ring: 'border-emerald-400/60 bg-emerald-500/12 text-emerald-200' },
                      { id: 'highpoly', icon: Layers, ring: 'border-indigo-400/60 bg-indigo-500/12 text-indigo-200' },
                      { id: 'ultrapoly', icon: Sparkles, ring: 'border-sky-400/65 bg-sky-500/14 text-sky-200' },
                    ] as const
                  ).map(({ id, icon: Icon, ring }) => {
                    const cfg = POLY_MODES[id];
                    const active = settings.polyMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => applyPolyMode(id)}
                        className={`flex flex-col items-start rounded-2xl border px-4 py-3 text-start transition-all cursor-pointer ${
                          active
                            ? ring
                            : 'border-white/8 bg-white/[0.025] text-[#dcece2] hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-bold">{cfg.label}</span>
                          <Icon className="h-4 w-4 shrink-0 opacity-85" />
                        </div>
                        <span className="mt-1 text-[11px] leading-snug opacity-75">
                          {cfg.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <SegmentedRow<ResolutionScaleId>
                  label={t.renderResLabel}
                  value={settings.resolutionScale}
                  onSelect={(v) => update('resolutionScale', v)}
                  options={[
                    { value: 0.65, label: '65%' },
                    { value: 0.75, label: '75%' },
                    { value: 1, label: '100%' },
                    { value: 'native', label: 'Max' },
                  ]}
                />
                <SegmentedRow<ShadowQualityId>
                  label={t.shadowsLabel}
                  value={settings.shadowQuality}
                  onSelect={(v) => update('shadowQuality', v)}
                  options={[
                    { value: 'off', label: 'Off' },
                    { value: 'soft', label: 'Soft' },
                    { value: 'high', label: 'High' },
                  ]}
                />
                <SegmentedRow<WaterQualityId>
                  label={t.surfaceShadersLabel}
                  value={settings.waterQuality}
                  onSelect={(v) => update('waterQuality', v)}
                  options={[
                    { value: 'standard', label: 'Std' },
                    { value: 'ultra', label: 'Ultra' },
                  ]}
                />
                <SegmentedRow<DensityLevelId>
                  label={t.sceneryDensityLabel}
                  value={settings.treeDensity}
                  onSelect={(v) => update('treeDensity', v)}
                  options={[
                    { value: 'low', label: 'Low' },
                    { value: 'medium', label: 'Med' },
                    { value: 'high', label: 'Full' },
                  ]}
                />
                <SegmentedRow<CloudDensityId>
                  label={t.cloudsLabel}
                  value={settings.cloudDensity}
                  onSelect={(v) => update('cloudDensity', v)}
                  options={[
                    { value: 'off', label: 'Off' },
                    { value: 'light', label: 'Light' },
                    { value: 'full', label: 'Full' },
                  ]}
                />
                <SegmentedRow<ColorGradeId>
                  label={t.colorGradingLabel}
                  value={settings.colorGrading}
                  onSelect={(v) => update('colorGrading', v)}
                  options={[
                    { value: 'cinematic', label: 'Cine' },
                    { value: 'vivid', label: 'Vivid' },
                    { value: 'warm', label: 'Warm' },
                    { value: 'natural', label: 'Real' },
                  ]}
                />
              </div>

              <SegmentedRow<WeatherId>
                label={t.weatherLabel}
                value={settings.weather}
                onSelect={(v) => update('weather', v)}
                options={[
                  { value: 'clear', label: t.weatherClear },
                  { value: 'pollen', label: t.weatherMist },
                  { value: 'rain', label: t.weatherRain },
                ]}
              />

              <div className="space-y-2 pt-1">
                <ToggleRow
                  label={t.fullscreen}
                  description={t.fullscreenDesc}
                  checked={isFullscreen}
                  onToggle={() => onToggleFullscreen()}
                />
                <ToggleRow
                  label={t.autoFullscreenLabel}
                  description={t.autoFullscreenDesc}
                  checked={settings.autoFullscreen}
                  onToggle={(v) => update('autoFullscreen', v)}
                />
                <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3.5 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#f3f8f5]">
                        {t.orientationLabel}
                      </div>
                      <div className="mt-0.5 text-[11.5px] leading-snug text-[#c7dcd0]/62">
                        {t.orientationDesc}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-black/45 p-1">
                    {(
                      [
                        { value: 'auto', label: t.orientAuto },
                        { value: 'landscape', label: t.orientLandscape },
                        { value: 'portrait', label: t.orientPortrait },
                      ] as { value: OrientationModeId; label: string }[]
                    ).map((opt) => {
                      const active = settings.orientationMode === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => update('orientationMode', opt.value)}
                          className={`rounded-lg px-2 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-emerald-400 text-[#04130c] shadow-[0_2px_14px_rgba(52,211,153,0.32)]'
                              : 'text-[#d4e6da]/75 hover:bg-white/6 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <ToggleRow
                  label={t.bloomLabel}
                  description={t.bloomDesc}
                  checked={settings.bloomEnabled}
                  onToggle={(v) => update('bloomEnabled', v)}
                />
                <ToggleRow
                  label={t.motionBlurLabel}
                  description={t.motionBlurDesc}
                  checked={settings.motionBlur}
                  onToggle={(v) => update('motionBlur', v)}
                />
                <ToggleRow
                  label={t.dynamicFovLabel}
                  description={t.dynamicFovDesc}
                  checked={settings.fovDynamic}
                  onToggle={(v) => update('fovDynamic', v)}
                />
                <ToggleRow
                  label={t.fpsCounterLabel}
                  description={t.fpsCounterDesc}
                  checked={settings.showFps}
                  onToggle={(v) => update('showFps', v)}
                />
              </div>
            </>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              {/* Language Selector Grid */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#d2e4d9]/75">
                  <Globe className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{t.languageLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = settings.language === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => update('language', opt.id)}
                        className={`flex h-10 items-center justify-between rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-400/65 bg-emerald-400 text-[#04130c]'
                            : 'border-white/10 bg-white/[0.03] text-[#dcece2]/80 hover:bg-white/[0.07] hover:text-white'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        <span className="font-racing text-[10px] opacity-70">{opt.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3.5">
                <label
                  htmlFor="settings-nametag"
                  className="mb-1.5 block text-xs font-medium text-[#cfe2d5]/75"
                >
                  {t.pilotNameLabel}
                </label>
                <input
                  id="settings-nametag"
                  type="text"
                  maxLength={14}
                  value={settings.playerName}
                  onChange={(e) => update('playerName', e.target.value)}
                  placeholder="ACE-01"
                  className="h-10 w-full rounded-xl border border-white/12 bg-black/50 px-3.5 font-racing text-sm font-bold text-[#f6faf7] focus:border-emerald-400/65 focus:outline-none"
                />
              </div>

              <SegmentedRow<ControlModeId>
                label={t.controlModeLabel}
                value={settings.controlMode}
                onSelect={(v) =>
                  onChange({
                    ...settings,
                    controlMode: v,
                    showJoystick: v === 'joystick',
                  })
                }
                options={[
                  { value: 'slide', label: t.modeSlide },
                  { value: 'joystick', label: t.modeJoystick },
                  { value: 'keyboard', label: t.modeKeysOnly },
                ]}
              />

              <SegmentedRow<CameraModeId>
                label={t.cameraViewLabel}
                value={settings.cameraMode}
                onSelect={(v) => update('cameraMode', v)}
                options={[
                  { value: 'chase', label: t.camChase },
                  { value: 'close', label: t.camClose },
                  { value: 'overhead', label: t.camOverhead },
                ]}
              />

              <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3.5">
                <div className="mb-2.5 flex items-center justify-between text-xs font-medium">
                  <span className="text-[#dcece2]/85">{t.sensitivityLabel}</span>
                  <span className="font-racing font-bold text-emerald-300">
                    {settings.joystickSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.4}
                  step={0.1}
                  value={settings.joystickSensitivity}
                  onChange={(e) => update('joystickSensitivity', parseFloat(e.target.value))}
                  className="verdant-slider"
                />
              </div>

              <div className="space-y-2">
                <ToggleRow
                  label={t.autopilotLabel}
                  description={t.autopilotDesc}
                  checked={settings.autopilot}
                  onToggle={(v) => update('autopilot', v)}
                />
                <ToggleRow
                  label={t.assistLabel}
                  description={t.assistDesc}
                  checked={settings.autoAssist}
                  onToggle={(v) => update('autoAssist', v)}
                />
                <ToggleRow
                  label={t.invertPitchLabel}
                  description={t.invertPitchDesc}
                  checked={settings.invertPitch}
                  onToggle={(v) => update('invertPitch', v)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SegmentedRow<HudStyleId>
                  label={t.hudLayoutLabel}
                  value={settings.hudStyle}
                  onSelect={(v) => update('hudStyle', v)}
                  options={[
                    { value: 'standard', label: t.hudFull },
                    { value: 'compact', label: t.hudCompact },
                    { value: 'minimal', label: t.hudMin },
                  ]}
                />
                <SegmentedRow<'kmh' | 'mph'>
                  label={t.speedUnitLabel}
                  value={settings.speedUnit}
                  onSelect={(v) => update('speedUnit', v)}
                  options={[
                    { value: 'kmh', label: 'km/h' },
                    { value: 'mph', label: 'mph' },
                  ]}
                />
              </div>

              <div className="space-y-2">
                <ToggleRow
                  label={t.minimapLabel}
                  description={t.minimapDesc}
                  checked={settings.showMinimap}
                  onToggle={(v) => update('showMinimap', v)}
                />
                <ToggleRow
                  label={t.controlsHintLabel}
                  description={t.controlsHintDesc}
                  checked={settings.showControlsHint}
                  onToggle={(v) => update('showControlsHint', v)}
                />
                <ToggleRow
                  label={t.lockHudLabel}
                  description={t.lockHudDesc}
                  checked={settings.hudLocked}
                  onToggle={(v) => update('hudLocked', v)}
                />
              </div>
            </div>
          )}

          {tab === 'course' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-300">
                    {t.worldsHeader}
                  </span>
                  <span className="font-racing text-[11px] text-[#cfe2d5]/55">
                    {filteredBiomes.length} / {allBiomes.length} {t.worldsCountSuffix}
                  </span>
                </div>

                {/* Search + Surface Filter Bar for 50 Worlds */}
                <div className="flex flex-col gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#cfe2d5]/45" />
                    <input
                      type="text"
                      value={worldSearch}
                      onChange={(e) => setWorldSearch(e.target.value)}
                      placeholder={t.searchWorldsPlaceholder}
                      className="h-9.5 w-full rounded-xl border border-white/10 bg-black/45 ps-9 pe-3 text-xs text-[#f4f8f3] placeholder:text-[#cfe2d5]/40 focus:border-emerald-400/60 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1 rounded-xl border border-white/8 bg-black/40 p-1">
                    {(
                      [
                        { id: 'all', label: t.allFilter, dot: '#34d399' },
                        { id: 'water', label: 'Water', dot: '#38bdf8' },
                        { id: 'lava', label: 'Lava', dot: '#f97316' },
                        { id: 'acid', label: 'Acid', dot: '#a3e635' },
                        { id: 'ice', label: 'Ice', dot: '#bae6fd' },
                        { id: 'cyber', label: 'Cyber', dot: '#e879f9' },
                      ] as const
                    ).map((cat) => {
                      const active = surfaceFilter === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSurfaceFilter(cat.id)}
                          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-white/16 text-white'
                              : 'text-[#cde0d5]/65 hover:text-white'
                          }`}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: cat.dot }}
                          />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {filteredBiomes.map((id) => {
                    const spec = BIOME_SPECS[id];
                    const active = settings.biome === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => update('biome', id)}
                        className={`flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-start transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-400/60 bg-emerald-500/12 shadow-[0_4px_20px_rgba(16,185,129,0.12)]'
                            : 'border-white/8 bg-white/[0.025] hover:bg-white/[0.06]'
                        }`}
                      >
                        <span
                          className="mt-1 h-3 w-3 rounded-[4px] shrink-0"
                          style={{ backgroundColor: spec.accentHex }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#f4f8f3]">
                            {spec.name}
                          </div>
                          <div className="mt-0.5 text-[11px] leading-snug text-[#c8ded0]/62">
                            {spec.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-300">
                    {t.mapsHeader}
                  </span>
                  <span className="font-racing text-[11px] text-[#cfe2d5]/55">
                    {TRACK_SPECS.length} {t.mapsCountSuffix}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TRACK_SPECS.map((track) => {
                    const active = settings.track === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => update('track', track.id)}
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-start transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-400/60 bg-emerald-500/12'
                            : 'border-white/8 bg-white/[0.025] hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#f4f8f3]">{track.name}</div>
                          <div className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#c8ded0]/62">{track.description}</div>
                        </div>
                        <span className="font-racing text-[10.5px] font-semibold text-emerald-300 whitespace-nowrap shrink-0">
                          {track.lengthLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SegmentedRow<number>
                label={t.raceLapsLabel}
                value={settings.laps}
                onSelect={(v) => update('laps', v)}
                options={[
                  { value: 1, label: '1' },
                  { value: 2, label: '2' },
                  { value: 3, label: '3' },
                  { value: 4, label: '4' },
                  { value: 5, label: '5' },
                ]}
              />

              <SegmentedRow<number>
                label={t.aiOpponentsLabel}
                value={settings.aiCount}
                onSelect={(v) => update('aiCount', v)}
                options={[
                  { value: 0, label: t.solo },
                  { value: 2, label: '2' },
                  { value: 3, label: '3' },
                  { value: 4, label: '4' },
                  { value: 5, label: '5' },
                ]}
              />

              <SegmentedRow<DifficultyId>
                label={t.aiDifficultyLabel}
                value={settings.difficulty}
                onSelect={(v) => update('difficulty', v)}
                options={[
                  { value: 'sprout', label: t.diffEasy },
                  { value: 'bloom', label: t.diffMedium },
                  { value: 'wild', label: t.diffHard },
                ]}
              />
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-4">
              <ToggleRow
                label={t.soundFxLabel}
                description={t.soundFxDesc}
                checked={settings.soundEnabled}
                onToggle={(v) => update('soundEnabled', v)}
              />
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3.5">
                <div className="mb-2.5 flex items-center justify-between text-xs font-medium">
                  <span className="text-[#dcece2]/85">{t.masterVolumeLabel}</span>
                  <span className="font-racing font-bold text-emerald-300">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) => update('soundVolume', parseFloat(e.target.value))}
                  className="verdant-slider"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/8 px-6 py-3.5">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SETTINGS, language: settings.language })}
            className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#cfe2d5]/70 transition-colors hover:bg-white/8 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.reset}</span>
          </button>

          <div className="flex items-center gap-2">
            {inRace && onRestartRace && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRestartRace();
                }}
                className="h-10 rounded-xl border border-white/14 px-4 text-xs font-semibold text-[#f4f8f3] transition-colors hover:bg-white/10 cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.restart}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl bg-emerald-400 px-6 text-xs font-bold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.done}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
