import React, { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  LogOut,
  Play,
  Tag,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { BIOME_SPECS, BiomeId, GameSettings, TRACK_SPECS, TrackId } from '../game/types';
import { getJetSpec } from '../game/progression';
import { PartyRoomState } from '../game/multiplayerClient';

interface PartyModalProps {
  playerName: string;
  selectedJetId: string;
  settings: GameSettings;
  clientId: string | null;
  room: PartyRoomState | null;
  error: string | null;
  onClose: () => void;
  onChangeName: (name: string) => void;
  onCreateParty: () => void;
  onJoinParty: (code: string) => void;
  onLeaveParty: () => void;
  onUpdateRoomSettings: (next: { track: TrackId; biome: BiomeId; laps: number }) => void;
  onStartPartyRace: () => void;
}

export const PartyModal: React.FC<PartyModalProps> = ({
  playerName,
  selectedJetId,
  settings,
  clientId,
  room,
  error,
  onClose,
  onChangeName,
  onCreateParty,
  onJoinParty,
  onLeaveParty,
  onUpdateRoomSettings,
  onStartPartyRace,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = Boolean(room && clientId && room.hostId === clientId);
  const myJet = getJetSpec(selectedJetId);

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some iframes
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 p-3 sm:p-6">
      <div
        className="flex max-h-[820px] w-full max-w-[640px] flex-col overflow-hidden rounded-3xl border border-white/14 bg-[#070d11]/98 shadow-2xl shadow-black/80"
        role="dialog"
        aria-modal="true"
        aria-label="Multiplayer Party"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/18 text-sky-300">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-[#f6faf7]">
                Multiplayer Party
              </h2>
              <p className="text-xs text-[#cfe2d5]/65">
                Create a party code or enter a friend&apos;s code to fly together
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close multiplayer"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 text-[#dcece2]/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="verdant-scroll flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Your Name Tag Card */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <label
              htmlFor="pilot-nametag-input"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300"
            >
              <Tag className="h-3.5 w-3.5" />
              <span>Your Name Tag</span>
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                id="pilot-nametag-input"
                type="text"
                maxLength={14}
                value={playerName}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="Enter your name..."
                className="h-11 flex-1 rounded-xl border border-white/15 bg-black/45 px-3.5 font-racing text-sm font-bold text-[#f6faf7] placeholder:text-[#cfe2d5]/40 focus:border-emerald-400/65 focus:outline-none"
              />
              <div className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3.5 text-xs text-[#cfe2d5]/80 shrink-0">
                <span
                  className="h-3 w-1 rounded-full"
                  style={{ backgroundColor: myJet.accentHex }}
                />
                <span className="font-racing font-bold text-white">{myJet.code}</span>
                <span className="text-[#cfe2d5]/55">Equipped</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/45 bg-rose-500/12 px-4 py-2.5 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          {!room ? (
            /* Create Party OR Join via Room Code */
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5">
                <div>
                  <div className="flex items-center gap-2 text-base font-bold text-[#f6faf7]">
                    <Crown className="h-4.5 w-4.5 text-emerald-300" />
                    <span>Create Party</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#cfe2d5]/75">
                    Start a private flight room and share the 6-character code with friends.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCreateParty}
                  className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 text-xs font-bold text-[#05140d] transition-colors hover:bg-emerald-300 cursor-pointer"
                >
                  <Users className="h-4 w-4" />
                  <span>Create Party</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (joinCode.trim().length >= 4) {
                    onJoinParty(joinCode);
                  }
                }}
                className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-sky-500/10 p-5"
              >
                <div>
                  <div className="flex items-center gap-2 text-base font-bold text-[#f6faf7]">
                    <UserPlus className="h-4.5 w-4.5 text-sky-300" />
                    <span>Join Party</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#cfe2d5]/75">
                    Enter your friend&apos;s party code to join their lobby and race together.
                  </p>
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="ENTER CODE"
                    className="mt-3 h-11 w-full rounded-xl border border-white/15 bg-black/50 px-3 text-center font-racing text-base font-bold tracking-[0.22em] uppercase text-sky-200 placeholder:tracking-normal placeholder:text-[#cfe2d5]/35 focus:border-sky-400/65 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={joinCode.trim().length < 4}
                  className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-400 text-xs font-bold text-[#04141f] transition-colors hover:bg-sky-300 disabled:opacity-45 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Join Room</span>
                </button>
              </form>
            </div>
          ) : (
            /* Active Party Lobby */
            <div className="space-y-4">
              {/* Party Code Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/12 p-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    Share Party Code
                  </div>
                  <div className="mt-0.5 font-racing text-3xl font-bold tracking-[0.2em] text-white">
                    {room.code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex h-10 items-center gap-2 rounded-xl border border-emerald-300/40 bg-black/40 px-4 text-xs font-semibold text-emerald-200 transition-colors hover:bg-black/60 cursor-pointer"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>

              {/* Course Settings (editable by Host, visible to all) */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#cfe2d5]/65">
                    Flight Route & Conditions
                  </span>
                  <span className="font-racing text-xs text-sky-300">
                    {room.settings.laps} {room.settings.laps === 1 ? 'Lap' : 'Laps'}
                  </span>
                </div>

                {isHost ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <select
                      aria-label="Course"
                      value={room.settings.track}
                      onChange={(e) =>
                        onUpdateRoomSettings({
                          track: e.target.value as TrackId,
                          biome: room.settings.biome as BiomeId,
                          laps: room.settings.laps,
                        })
                      }
                      className="h-10 rounded-xl border border-white/12 bg-black/45 px-3 text-xs font-medium text-[#f4f8f3] focus:border-emerald-400/60 focus:outline-none"
                    >
                      {TRACK_SPECS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Atmosphere"
                      value={room.settings.biome}
                      onChange={(e) =>
                        onUpdateRoomSettings({
                          track: room.settings.track as TrackId,
                          biome: e.target.value as BiomeId,
                          laps: room.settings.laps,
                        })
                      }
                      className="h-10 rounded-xl border border-white/12 bg-black/45 px-3 text-xs font-medium text-[#f4f8f3] focus:border-emerald-400/60 focus:outline-none"
                    >
                      {(Object.keys(BIOME_SPECS) as BiomeId[]).map((id) => (
                        <option key={id} value={id}>
                          {BIOME_SPECS[id].name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Laps"
                      value={room.settings.laps}
                      onChange={(e) =>
                        onUpdateRoomSettings({
                          track: room.settings.track as TrackId,
                          biome: room.settings.biome as BiomeId,
                          laps: Number(e.target.value),
                        })
                      }
                      className="h-10 rounded-xl border border-white/12 bg-black/45 px-3 text-xs font-medium text-[#f4f8f3] focus:border-emerald-400/60 focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Lap' : 'Laps'}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#dcece2]/85">
                    <span className="font-semibold">
                      {TRACK_SPECS.find((t) => t.id === room.settings.track)?.name ??
                        TRACK_SPECS.find((t) => t.id === settings.track)?.name}
                    </span>
                    <span className="text-white/30">·</span>
                    <span>
                      {BIOME_SPECS[room.settings.biome as BiomeId]?.name ??
                        BIOME_SPECS[settings.biome].name}
                    </span>
                  </div>
                )}
              </div>

              {/* Connected Pilots Roster */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#cfe2d5]/65">
                  <span>Connected Pilots ({room.members.length}/8)</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {room.members.map((m) => {
                    const jet = getJetSpec(m.jetId);
                    const isSelf = m.id === clientId;
                    return (
                      <div
                        key={m.id}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                          isSelf
                            ? 'border-emerald-400/50 bg-emerald-500/12'
                            : 'border-white/10 bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-6 w-1 rounded-full shrink-0"
                            style={{ backgroundColor: jet.accentHex }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 truncate text-sm font-bold text-[#f6faf7]">
                              <span className="truncate">{m.name}</span>
                              {m.isHost && (
                                <Crown className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                              )}
                            </div>
                            <div className="font-racing text-[11px] text-[#cfe2d5]/65">
                              {jet.code} · {jet.name}
                            </div>
                          </div>
                        </div>
                        {isSelf && (
                          <span className="font-racing text-[10px] font-bold uppercase text-emerald-300 shrink-0 ml-2">
                            You
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={onLeaveParty}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Leave Party</span>
                </button>

                {isHost ? (
                  <button
                    type="button"
                    onClick={onStartPartyRace}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 text-xs font-bold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Launch Party Race</span>
                  </button>
                ) : (
                  <div className="flex h-11 items-center justify-center rounded-xl border border-white/12 bg-black/40 px-5 text-xs font-medium text-[#cfe2d5]/75">
                    Waiting for host to launch race...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
