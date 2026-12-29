import React, { useState } from 'react';
import {
  Cpu,
  Gamepad2,
  Layers,
  Map,
  RotateCcw,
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
  DEFAULT_SETTINGS,
  DensityLevelId,
  DifficultyId,
  GameSettings,
  HudStyleId,
  POLY_MODES,
  PolyModeId,
  ResolutionScaleId,
  ShadowQualityId,
  TRACK_SPECS,
  WaterQualityId,
  WeatherId,
} from '../game/types';

export type SettingsTab = 'graphics' | 'controls' | 'course' | 'audio';

interface SettingsDrawerProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  inRace?: boolean;
  onRestartRace?: () => void;
  initialTab?: SettingsTab;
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
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#cfe2d5]/65">
        {label}
      </span>
      <div className="flex flex-wrap gap-1 rounded-xl border border-white/8 bg-black/40 p-1">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onSelect(opt.value)}
              className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-emerald-400 text-[#05140d]'
                  : 'text-[#d4e6da]/75 hover:bg-white/8 hover:text-white'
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
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.07] cursor-pointer"
    >
      <div>
        <div className="text-sm font-medium text-[#f2f7f3]">{label}</div>
        {description && <div className="text-[11px] text-[#c7dcd0]/58">{description}</div>}
      </div>
      <div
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
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);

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

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-end bg-black/55 p-3 sm:p-6">
      <div
        className="flex h-full max-h-[820px] w-full max-w-[490px] flex-col overflow-hidden rounded-3xl border border-white/14 bg-[#070d11]/98 shadow-2xl shadow-black/80"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#f6faf7]">
              Settings
            </h2>
            <p className="text-[11px] text-[#c8ded0]/60">
              All changes apply instantly across the open world
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-[#dcece2]/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Modern Icon Tabs */}
        <div className="border-b border-white/10 px-5 py-2.5">
          <div className="grid grid-cols-4 gap-1 rounded-2xl bg-black/40 p-1">
            {(
              [
                { id: 'graphics', label: 'Graphics', icon: Sparkles },
                { id: 'controls', label: 'Controls', icon: Gamepad2 },
                { id: 'course', label: 'Course', icon: Map },
                { id: 'audio', label: 'Audio', icon: Volume2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#132422] text-emerald-300 border border-emerald-400/35'
                      : 'text-[#d1e4d7]/70 hover:text-white'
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
        <div className="verdant-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {tab === 'graphics' && (
            <>
              {/* Hero Poly Mode Cards: Low Poly / Medium Poly / High Poly / Ultra Poly */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Poly & Performance Mode</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      { id: 'lowpoly', icon: Zap, accent: 'border-amber-400/55 bg-amber-500/12 text-amber-200' },
                      { id: 'mediumpoly', icon: Cpu, accent: 'border-emerald-400/55 bg-emerald-500/12 text-emerald-200' },
                      { id: 'highpoly', icon: Layers, accent: 'border-indigo-400/55 bg-indigo-500/12 text-indigo-200' },
                      { id: 'ultrapoly', icon: Sparkles, accent: 'border-sky-400/60 bg-sky-500/16 text-sky-200' },
                    ] as const
                  ).map(({ id, icon: Icon, accent }) => {
                    const cfg = POLY_MODES[id];
                    const active = settings.polyMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => applyPolyMode(id)}
                        className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? accent
                            : 'border-white/10 bg-white/[0.03] text-[#d8e8dd] hover:bg-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="h-4.5 w-4.5 shrink-0" />
                          <div>
                            <div className="text-sm font-bold text-[#f6faf7]">{cfg.label}</div>
                            <div className="text-[10.5px] leading-snug text-[#cfe2d5]/70">{cfg.subtitle}</div>
                          </div>
                        </div>
                        <span className="font-racing text-[10px] font-bold uppercase tracking-wider shrink-0 ml-2">
                          {active ? 'Active' : 'Use'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-white/8" />

              <SegmentedRow<ResolutionScaleId>
                label="Resolution Scale"
                value={settings.resolutionScale}
                onSelect={(v) => update('resolutionScale', v)}
                options={[
                  { value: 0.65, label: '0.65x' },
                  { value: 0.75, label: '0.75x' },
                  { value: 1, label: '1.0x' },
                  { value: 'native', label: 'Native' },
                ]}
              />

              <div className="grid grid-cols-2 gap-3">
                <SegmentedRow<ShadowQualityId>
                  label="Shadows"
                  value={settings.shadowQuality}
                  onSelect={(v) => update('shadowQuality', v)}
                  options={[
                    { value: 'off', label: 'Off' },
                    { value: 'soft', label: 'Soft' },
                    { value: 'high', label: 'High' },
                  ]}
                />
                <SegmentedRow<WaterQualityId>
                  label="Water"
                  value={settings.waterQuality}
                  onSelect={(v) => update('waterQuality', v)}
                  options={[
                    { value: 'standard', label: 'Fast' },
                    { value: 'ultra', label: 'Ultra' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SegmentedRow<DensityLevelId>
                  label="Trees & Rocks"
                  value={settings.treeDensity}
                  onSelect={(v) => update('treeDensity', v)}
                  options={[
                    { value: 'low', label: 'Low' },
                    { value: 'medium', label: 'Med' },
                    { value: 'high', label: 'High' },
                  ]}
                />
                <SegmentedRow<CloudDensityId>
                  label="Clouds"
                  value={settings.cloudDensity}
                  onSelect={(v) => update('cloudDensity', v)}
                  options={[
                    { value: 'off', label: 'Off' },
                    { value: 'light', label: 'Light' },
                    { value: 'full', label: 'Full' },
                  ]}
                />
              </div>

              <SegmentedRow<BiomeId>
                label="World Mode & Atmosphere"
                value={settings.biome}
                onSelect={(v) => update('biome', v)}
                options={(Object.keys(BIOME_SPECS) as BiomeId[]).map((id) => ({
                  value: id,
                  label:
                    id === 'morning_meadow'
                      ? 'Coast'
                      : id === 'golden_greenhouse'
                      ? 'Sunset'
                      : id === 'dewy_dusk'
                      ? 'Twilight'
                      : id === 'volcano_lava'
                      ? 'Volcano'
                      : id === 'toxic_chemical'
                      ? 'Chemical'
                      : id === 'arctic_glacier'
                      ? 'Glacier'
                      : 'Cyber',
                }))}
              />

              <div className="grid grid-cols-2 gap-3">
                <SegmentedRow<ColorGradeId>
                  label="Color Grade"
                  value={settings.colorGrading}
                  onSelect={(v) => update('colorGrading', v)}
                  options={[
                    { value: 'cinematic', label: 'Cine' },
                    { value: 'vivid', label: 'Vivid' },
                    { value: 'warm', label: 'Warm' },
                    { value: 'natural', label: 'Real' },
                  ]}
                />
                <SegmentedRow<WeatherId>
                  label="Weather"
                  value={settings.weather}
                  onSelect={(v) => update('weather', v)}
                  options={[
                    { value: 'clear', label: 'Clear' },
                    { value: 'pollen', label: 'Mist' },
                    { value: 'rain', label: 'Rain' },
                  ]}
                />
              </div>

              <div className="space-y-2 pt-1">
                <ToggleRow
                  label="Bloom Glow"
                  description="Soft sunlight & afterburner glow"
                  checked={settings.bloomEnabled}
                  onToggle={(v) => update('bloomEnabled', v)}
                />
                <ToggleRow
                  label="Motion Blur"
                  description="Radial speed blur at high velocity"
                  checked={settings.motionBlur}
                  onToggle={(v) => update('motionBlur', v)}
                />
                <ToggleRow
                  label="Dynamic Speed FOV"
                  description="Wider camera view during boost bursts"
                  checked={settings.fovDynamic}
                  onToggle={(v) => update('fovDynamic', v)}
                />
                <ToggleRow
                  label="FPS Counter"
                  description="Compact live frame rate readout"
                  checked={settings.showFps}
                  onToggle={(v) => update('showFps', v)}
                />
              </div>
            </>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3">
                <label
                  htmlFor="settings-nametag"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#cfe2d5]/65"
                >
                  Pilot Name Tag
                </label>
                <input
                  id="settings-nametag"
                  type="text"
                  maxLength={14}
                  value={settings.playerName}
                  onChange={(e) => update('playerName', e.target.value)}
                  placeholder="ACE-01"
                  className="h-10 w-full rounded-xl border border-white/12 bg-black/40 px-3 font-racing text-sm font-bold text-[#f6faf7] focus:border-emerald-400/60 focus:outline-none"
                />
              </div>

              <SegmentedRow<CameraModeId>
                label="Camera View"
                value={settings.cameraMode}
                onSelect={(v) => update('cameraMode', v)}
                options={[
                  { value: 'chase', label: 'Chase' },
                  { value: 'close', label: 'Close' },
                  { value: 'overhead', label: 'Overhead' },
                ]}
              />

              <div className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-medium">
                  <span className="text-[#dcece2]/85">Joystick Sensitivity</span>
                  <span className="font-racing text-emerald-300">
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
                  label="Virtual Joystick"
                  description="Smooth touch & mouse flight stick"
                  checked={settings.showJoystick}
                  onToggle={(v) => update('showJoystick', v)}
                />
                <ToggleRow
                  label="Easy Flight Assist"
                  description="Gentle optional guidance near course gates"
                  checked={settings.autoAssist}
                  onToggle={(v) => update('autoAssist', v)}
                />
                <ToggleRow
                  label="Invert Up / Down"
                  description="Pull down to climb like a classic yoke"
                  checked={settings.invertPitch}
                  onToggle={(v) => update('invertPitch', v)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SegmentedRow<HudStyleId>
                  label="HUD Layout"
                  value={settings.hudStyle}
                  onSelect={(v) => update('hudStyle', v)}
                  options={[
                    { value: 'standard', label: 'Full' },
                    { value: 'compact', label: 'Compact' },
                    { value: 'minimal', label: 'Min' },
                  ]}
                />
                <SegmentedRow<'kmh' | 'mph'>
                  label="Speed Unit"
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
                  label="Airspace Mini-Map"
                  description="Show course route, jets & outer boundary"
                  checked={settings.showMinimap}
                  onToggle={(v) => update('showMinimap', v)}
                />
                <ToggleRow
                  label="Controls Hint"
                  description="Show keyboard hint when joystick is hidden"
                  checked={settings.showControlsHint}
                  onToggle={(v) => update('showControlsHint', v)}
                />
                <ToggleRow
                  label="Lock HUD Controls"
                  description="Hide quick icons while flying (toggle with H)"
                  checked={settings.hudLocked}
                  onToggle={(v) => update('hudLocked', v)}
                />
              </div>
            </div>
          )}

          {tab === 'course' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  World Mode (Hazards & Terrain)
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(Object.keys(BIOME_SPECS) as BiomeId[]).map((id) => {
                    const spec = BIOME_SPECS[id];
                    const active = settings.biome === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => update('biome', id)}
                        className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-400/60 bg-emerald-500/14'
                            : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                        }`}
                      >
                        <span
                          className="mt-1 h-4 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: spec.accentHex }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#f4f8f3] truncate">
                            {spec.name}
                          </div>
                          <div className="text-[10.5px] leading-snug text-[#c8ded0]/65">
                            {spec.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#cfe2d5]/65">
                  Open-World Map
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {TRACK_SPECS.map((track) => {
                    const active = settings.track === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => update('track', track.id)}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-400/55 bg-emerald-500/12'
                            : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-[#f4f8f3]">{track.name}</div>
                          <div className="text-[11px] text-[#c8ded0]/62">{track.description}</div>
                        </div>
                        <span className="font-racing text-xs text-emerald-300 whitespace-nowrap shrink-0">
                          {track.lengthLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SegmentedRow<number>
                label="Laps"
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
                label="AI Opponents"
                value={settings.aiCount}
                onSelect={(v) => update('aiCount', v)}
                options={[
                  { value: 0, label: 'Solo' },
                  { value: 2, label: '2' },
                  { value: 3, label: '3' },
                  { value: 4, label: '4' },
                  { value: 5, label: '5' },
                ]}
              />

              <SegmentedRow<DifficultyId>
                label="AI Difficulty"
                value={settings.difficulty}
                onSelect={(v) => update('difficulty', v)}
                options={[
                  { value: 'sprout', label: 'Easy' },
                  { value: 'bloom', label: 'Medium' },
                  { value: 'wild', label: 'Hard' },
                ]}
              />
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-4">
              <ToggleRow
                label="Sound Effects"
                description="Jet turbine hum, rings, coins, boost & lap chimes"
                checked={settings.soundEnabled}
                onToggle={(v) => update('soundEnabled', v)}
              />
              <div className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3.5">
                <div className="mb-2.5 flex items-center justify-between text-xs font-medium">
                  <span className="text-[#dcece2]/85">Master Volume</span>
                  <span className="font-racing text-emerald-300">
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
        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SETTINGS })}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[#cfe2d5]/70 transition-colors hover:bg-white/8 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <div className="flex items-center gap-2">
            {inRace && onRestartRace && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRestartRace();
                }}
                className="rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#f4f8f3] transition-colors hover:bg-white/10 cursor-pointer whitespace-nowrap shrink-0"
              >
                Restart
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-emerald-400 px-5 py-2 text-xs font-bold text-[#05140d] transition-colors hover:bg-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
