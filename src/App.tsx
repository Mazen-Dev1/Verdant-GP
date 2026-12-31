/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { EngineProgressEvent, VerdantGameEngine } from './game/engine';
import {
  BIOME_SPECS,
  BiomeId,
  GameSettings,
  HudSnapshot,
  RaceSummary,
  TrackId,
  loadSettings,
  saveSettings,
} from './game/types';
import {
  DAILY_REWARDS,
  MISSIONS,
  PlayerProgress,
  canClaimDailyToday,
  getJetSpec,
  getJetsByDailyDay,
  getJetsByMission,
  getMissionValue,
  getNextDailyDay,
  getTodayKey,
  loadProgress,
  normalizeTodayStats,
  saveProgress,
} from './game/progression';
import { MultiplayerClient, PartyRoomState } from './game/multiplayerClient';
import { LanguageId, getTranslations, isRtlLanguage } from './game/i18n';
import { useFullscreen } from './game/useFullscreen';
import { HudOverlay } from './components/HudOverlay';
import { SettingsDrawer, SettingsTab } from './components/SettingsDrawer';
import { ShopModal } from './components/ShopModal';
import { TitleOverlay } from './components/TitleOverlay';
import { ResultsOverlay } from './components/ResultsOverlay';
import { PartyModal } from './components/PartyModal';
import { LeaderboardModal, syncLeaderboardScore } from './components/LeaderboardModal';
import { AuthModal } from './components/AuthModal';
import { mergePlayerProgress, useAuth } from './contexts/AuthContext';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  countdownValue: 3,
  position: 1,
  totalRacers: 4,
  lap: 1,
  totalLaps: 2,
  ringIndex: 1,
  totalRings: 12,
  elapsedMs: 0,
  currentLapMs: 0,
  bestLapMs: null,
  lastLapMs: null,
  speed: 0,
  maxSpeed: 68,
  altitude: 14,
  boostCharge: 85,
  isBoosting: false,
  boostCooldownSec: 0,
  boostCooldownMaxSec: 4.0,
  coinsEarnedRun: 0,
  fps: 60,
  isSkimmingWater: false,
  lowAltitudeWarning: false,
  mountainWarning: false,
  boundaryWarning: false,
  gForce: 1.0,
  crashReason: null,
  wrongWay: false,
  dewdropsCollected: 0,
  eventBanner: null,
  eventTone: 'gold',
  minimapPath: [],
  minimapDots: [],
  minimapStart: { x: 0.5, y: 0.5, angle: 0 },
};

export default function App() {
  const appShellRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VerdantGameEngine | null>(null);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;

  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadSettings();
    const prog = loadProgress();
    return { ...loaded, selectedJetId: prog.selectedJetId };
  });
  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const phaseRef = useRef<HudSnapshot['phase']>(hud.phase);
  phaseRef.current = hud.phase;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('graphics');
  const [shopOpen, setShopOpen] = useState(false);
  const [partyOpen, setPartyOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const {
    user: authUser,
    profile: authProfile,
    loadCloudProgress,
    scheduleCloudProgressSave,
    saveCloudProgressNow,
    syncCloudLeaderboard,
  } = useAuth();
  const mergedUidRef = useRef<string | null>(null);
  const authUserRef = useRef(authUser);
  authUserRef.current = authUser;
  const authProfileRef = useRef(authProfile);
  authProfileRef.current = authProfile;
  const scheduleCloudSaveRef = useRef(scheduleCloudProgressSave);
  scheduleCloudSaveRef.current = scheduleCloudProgressSave;
  const saveCloudNowRef = useRef(saveCloudProgressNow);
  saveCloudNowRef.current = saveCloudProgressNow;
  const syncCloudLbRef = useRef(syncCloudLeaderboard);
  syncCloudLbRef.current = syncCloudLeaderboard;
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [partyClientId, setPartyClientId] = useState<string | null>(null);
  const [partyRoom, setPartyRoom] = useState<PartyRoomState | null>(null);
  const partyRoomRef = useRef<PartyRoomState | null>(null);
  partyRoomRef.current = partyRoom;
  const [partyError, setPartyError] = useState<string | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const [summary, setSummary] = useState<RaceSummary | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const fs = useFullscreen(appShellRef);

  const t = getTranslations(settings.language);

  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.dir = isRtlLanguage(settings.language) ? 'rtl' : 'ltr';
  }, [settings.language]);

  // Track device rotation live so buttons, minimap, joystick & speed gauge stay clearly visible
  useEffect(() => {
    const updateOrientation = () => {
      if (settings.orientationMode === 'portrait') {
        setIsPortrait(true);
      } else if (settings.orientationMode === 'landscape') {
        setIsPortrait(false);
      } else {
        setIsPortrait(window.innerHeight > window.innerWidth);
      }
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, [settings.orientationMode]);

  // Attempt safe Screen Orientation API lock when supported by the browser/WebView
  useEffect(() => {
    const orient = (screen as Screen & {
      orientation?: { lock?: (mode: string) => Promise<void>; unlock?: () => void };
    }).orientation;
    if (!orient) return;
    if (settings.orientationMode === 'auto') {
      try {
        orient.unlock?.();
      } catch {
        // ignore unsupported unlock
      }
      return;
    }
    if (typeof orient.lock === 'function') {
      orient.lock(settings.orientationMode).catch(() => {
        // Browsers outside fullscreen/PWA may decline orientation lock silently
      });
    }
  }, [settings.orientationMode]);

  // Real active playtime accumulation (every 5s while in active race / countdown — local only until finish/sync)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (phaseRef.current === 'racing' || phaseRef.current === 'countdown') {
        setProgress((prev) => {
          const normalized = normalizeTodayStats(prev);
          const next: PlayerProgress = {
            ...normalized,
            stats: {
              ...normalized.stats,
              playTimeSec: (normalized.stats.playTimeSec || 0) + 5,
            },
          };
          saveProgress(next);
          return next;
        });
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const updateProgress = useCallback(
    (updater: (prev: PlayerProgress) => PlayerProgress, skipCloudSave = false) => {
      setProgress((prev) => {
        const normalized = normalizeTodayStats(prev);
        const next = updater(normalized);
        saveProgress(next);
        if (!skipCloudSave && authUserRef.current) {
          scheduleCloudSaveRef.current(next);
        }
        return next;
      });
    },
    []
  );

  // Merge cloud save once per authenticated session
  useEffect(() => {
    if (!authUser) {
      mergedUidRef.current = null;
      return;
    }
    if (mergedUidRef.current === authUser.uid) return;
    mergedUidRef.current = authUser.uid;

    void (async () => {
      try {
        const remote = await loadCloudProgress();
        const merged = remote ? mergePlayerProgress(progressRef.current, remote) : progressRef.current;
        setProgress(merged);
        saveProgress(merged);
        if (settingsRef.current.selectedJetId !== merged.selectedJetId) {
          const nextSettings = { ...settingsRef.current, selectedJetId: merged.selectedJetId };
          setSettings(nextSettings);
          saveSettings(nextSettings);
          engineRef.current?.applySettings(nextSettings, true);
        }
        await saveCloudProgressNow(merged);
        await syncCloudLeaderboard(
          authProfile?.displayName || settingsRef.current.playerName || 'ACE-01',
          merged
        );
      } catch {
        // Offline / transient cloud read failure keeps local save intact
      }
    })();
  }, [authProfile?.displayName, authUser, loadCloudProgress, saveCloudProgressNow, syncCloudLeaderboard]);

  const handleEngineProgress = useCallback(
    (ev: EngineProgressEvent) => {
      updateProgress((prev) => {
        const s = { ...prev.stats };
        let coins = prev.coins;
        if (ev.type === 'start') {
          s.racesPlayedToday += 1;
        } else if (ev.type === 'ring') {
          const gain = ev.coins ?? 15;
          coins += gain;
          s.totalCoinsEarned += gain;
          s.ringsPassed += 1;
        } else if (ev.type === 'orb') {
          const gain = ev.coins ?? 5;
          coins += gain;
          s.totalCoinsEarned += gain;
        } else if (ev.type === 'crash') {
          s.deaths += 1;
        } else if (ev.type === 'speed' && ev.maxSpeedKmh) {
          if (ev.maxSpeedKmh > s.maxSpeedKmh) s.maxSpeedKmh = ev.maxSpeedKmh;
        } else if (ev.type === 'finish') {
          const gain = ev.coins ?? 100;
          coins += gain;
          s.totalCoinsEarned += gain;
          s.finishes += 1;
          if (ev.won) s.wins += 1;
          if (ev.won && ev.zeroCrash) s.zeroCrashWins += 1;
        }
        return { ...prev, coins, stats: s };
      });
      if (ev.type === 'finish') {
        window.setTimeout(() => {
          if (authUserRef.current) {
            void saveCloudNowRef.current(progressRef.current);
            void syncCloudLbRef.current(
              settingsRef.current.playerName || authProfileRef.current?.displayName || 'ACE-01',
              progressRef.current
            );
          } else {
            void syncLeaderboardScore(settingsRef.current.playerName, progressRef.current);
          }
        }, 250);
      }
    },
    [updateProgress]
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: VerdantGameEngine | null = null;
    try {
      engine = new VerdantGameEngine(
        container,
        settingsRef.current,
        (snapshot) => {
          setHud(snapshot);
        },
        (raceSummary) => {
          setSummary(raceSummary);
        },
        handleEngineProgress
      );
      engineRef.current = engine;
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL view.');
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [handleEngineProgress]);

  useEffect(() => {
    const mp = new MultiplayerClient({
      onWelcome: (id) => {
        setPartyClientId(id);
      },
      onRoomState: (room) => {
        setPartyRoom(room);
        setPartyError(null);
        const id = mp.getClientId();
        const inLobby = phaseRef.current === 'title';
        if (!inLobby) return;
        if (room && id) {
          engineRef.current?.setMultiplayerParty({ localId: id, members: room.members });
          const nextTrack = room.settings.track as TrackId;
          const nextBiome = room.settings.biome as BiomeId;
          const nextLaps = room.settings.laps;
          if (
            settingsRef.current.track !== nextTrack ||
            settingsRef.current.biome !== nextBiome ||
            settingsRef.current.laps !== nextLaps
          ) {
            const synced: GameSettings = {
              ...settingsRef.current,
              track: nextTrack,
              biome: nextBiome,
              laps: nextLaps,
            };
            setSettings(synced);
            saveSettings(synced);
            engineRef.current?.applySettings(synced, true);
          }
        } else {
          engineRef.current?.setMultiplayerParty(null);
        }
      },
      onRaceStart: (room) => {
        const id = mp.getClientId();
        if (!id) return;
        const synced: GameSettings = {
          ...settingsRef.current,
          track: room.settings.track as TrackId,
          biome: room.settings.biome as BiomeId,
          laps: room.settings.laps,
        };
        setSettings(synced);
        saveSettings(synced);
        engineRef.current?.applySettings(synced, true);
        engineRef.current?.setMultiplayerParty({ localId: id, members: room.members });
        setSummary(null);
        setSettingsOpen(false);
        setShopOpen(false);
        setPartyOpen(false);
        engineRef.current?.startRace();
      },
      onTelemetry: (peers) => {
        engineRef.current?.applyRemoteTelemetry(peers);
      },
      onError: (msg) => {
        setPartyError(msg);
      },
    });
    mpClientRef.current = mp;
    mp.connect();
    return () => {
      mp.dispose();
      mpClientRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!partyRoom) return;
    if (
      hud.phase !== 'countdown' &&
      hud.phase !== 'racing' &&
      hud.phase !== 'crashed' &&
      hud.phase !== 'finished'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      const telemetry = engineRef.current?.getLocalTelemetry();
      if (telemetry) {
        mpClientRef.current?.sendTelemetry(telemetry);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [partyRoom, hud.phase]);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.applySettings(next, true);
    mpClientRef.current?.updateProfile(next.playerName, next.selectedJetId);
  }, []);

  const handleChangePlayerName = useCallback((rawName: string) => {
    const clean = rawName.slice(0, 14);
    const next = { ...settingsRef.current, playerName: clean };
    setSettings(next);
    saveSettings(next);
    engineRef.current?.applySettings(next, true);
    mpClientRef.current?.updateProfile(clean || 'ACE-01', next.selectedJetId);
  }, []);

  const handleChangeLanguage = useCallback((language: LanguageId) => {
    const next = { ...settingsRef.current, language };
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleSelectJet = useCallback(
    (jetId: string) => {
      updateProgress((prev) => {
        if (!prev.unlockedJetIds.includes(jetId)) return prev;
        return { ...prev, selectedJetId: jetId };
      });
      const next = { ...settingsRef.current, selectedJetId: jetId };
      setSettings(next);
      saveSettings(next);
      engineRef.current?.applySettings(next, true);
      mpClientRef.current?.updateProfile(next.playerName, jetId);
    },
    [updateProgress]
  );

  const handleBuyJet = useCallback(
    (jetId: string) => {
      const jet = getJetSpec(jetId);
      const price = jet.priceCoins ?? 0;
      if (progressRef.current.unlockedJetIds.includes(jetId)) {
        handleSelectJet(jetId);
        return;
      }
      if (progressRef.current.coins < price) return;
      updateProgress((prev) => {
        if (prev.unlockedJetIds.includes(jetId) || prev.coins < price) return prev;
        return {
          ...prev,
          coins: prev.coins - price,
          selectedJetId: jetId,
          unlockedJetIds: [...prev.unlockedJetIds, jetId],
        };
      });
      const next = { ...settingsRef.current, selectedJetId: jetId };
      setSettings(next);
      saveSettings(next);
      engineRef.current?.applySettings(next, true);
      mpClientRef.current?.updateProfile(next.playerName, jetId);
    },
    [handleSelectJet, updateProgress]
  );

  const handleWatchAdForCoins = useCallback(() => {
    updateProgress((prev) => ({
      ...prev,
      coins: prev.coins + 120,
      stats: {
        ...prev.stats,
        totalCoinsEarned: prev.stats.totalCoinsEarned + 120,
        totalAdsWatched: prev.stats.totalAdsWatched + 1,
      },
    }));
  }, [updateProgress]);

  const handleWatchAdForJet = useCallback(
    (jetId: string) => {
      const jet = getJetSpec(jetId);
      const required = jet.adsRequired ?? 1;
      const snapshot = progressRef.current;
      const already = snapshot.unlockedJetIds.includes(jetId);
      const nextCount = (snapshot.adProgress[jetId] ?? 0) + 1;
      const unlockedNow = !already && nextCount >= required;

      updateProgress((prev) => {
        const prevCount = (prev.adProgress[jetId] ?? 0) + 1;
        const prevAlready = prev.unlockedJetIds.includes(jetId);
        const nowUnlocked = prevAlready || prevCount >= required;
        return {
          ...prev,
          selectedJetId: nowUnlocked && !prevAlready ? jetId : prev.selectedJetId,
          unlockedJetIds:
            nowUnlocked && !prevAlready ? [...prev.unlockedJetIds, jetId] : prev.unlockedJetIds,
          adProgress: { ...prev.adProgress, [jetId]: prevCount },
          stats: {
            ...prev.stats,
            totalAdsWatched: prev.stats.totalAdsWatched + 1,
          },
        };
      });

      if (unlockedNow) {
        const next = { ...settingsRef.current, selectedJetId: jetId };
        setSettings(next);
        saveSettings(next);
        engineRef.current?.applySettings(next, true);
        mpClientRef.current?.updateProfile(next.playerName, jetId);
      }
    },
    [updateProgress]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      const m = MISSIONS.find((x) => x.id === missionId);
      if (!m) return;
      updateProgress((prev) => {
        if (prev.claimedMissions.includes(missionId)) return prev;
        if (getMissionValue(prev.stats, m.metric) < m.target) return prev;
        const bonusJetIds = getJetsByMission(missionId).map((j) => j.id);
        return {
          ...prev,
          coins: prev.coins + m.rewardCoins,
          claimedMissions: [...prev.claimedMissions, missionId],
          unlockedJetIds: Array.from(new Set([...prev.unlockedJetIds, ...bonusJetIds])),
          stats: {
            ...prev.stats,
            totalCoinsEarned: prev.stats.totalCoinsEarned + m.rewardCoins,
          },
        };
      });
    },
    [updateProgress]
  );

  const handleClaimDaily = useCallback(() => {
    updateProgress((prev) => {
      if (!canClaimDailyToday(prev)) return prev;
      const day = getNextDailyDay(prev);
      const reward = DAILY_REWARDS.find((d) => d.day === day) ?? DAILY_REWARDS[0];
      const jetIds = getJetsByDailyDay(day).map((j) => j.id);
      return {
        ...prev,
        coins: prev.coins + reward.coins,
        dailyStreakDay: day,
        lastDailyClaimDate: getTodayKey(),
        unlockedJetIds: Array.from(new Set([...prev.unlockedJetIds, ...jetIds])),
        stats: {
          ...prev.stats,
          totalCoinsEarned: prev.stats.totalCoinsEarned + reward.coins,
          bestDailyStreak: Math.max(prev.stats.bestDailyStreak || 1, day),
        },
      };
    });
  }, [updateProgress]);

  const handleStartRace = useCallback(() => {
    if (settingsRef.current.autoFullscreen) {
      void fs.enter();
    }
    setSummary(null);
    setSettingsOpen(false);
    setShopOpen(false);
    engineRef.current?.startRace();
  }, [fs]);

  const handlePause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const handleResume = useCallback(() => {
    setSettingsOpen(false);
    engineRef.current?.resume();
  }, []);

  const handleMainMenu = useCallback(() => {
    setSummary(null);
    setSettingsOpen(false);
    setShopOpen(false);
    setPartyOpen(false);
    const room = partyRoomRef.current;
    const id = mpClientRef.current?.getClientId();
    if (room && id) {
      const nextTrack = room.settings.track as TrackId;
      const nextBiome = room.settings.biome as BiomeId;
      const nextLaps = room.settings.laps;
      if (
        settingsRef.current.track !== nextTrack ||
        settingsRef.current.biome !== nextBiome ||
        settingsRef.current.laps !== nextLaps
      ) {
        const synced: GameSettings = {
          ...settingsRef.current,
          track: nextTrack,
          biome: nextBiome,
          laps: nextLaps,
        };
        setSettings(synced);
        saveSettings(synced);
        engineRef.current?.applySettings(synced, true);
      }
      engineRef.current?.setMultiplayerParty({ localId: id, members: room.members });
    } else {
      engineRef.current?.setMultiplayerParty(null);
    }
    engineRef.current?.returnToTitle();
  }, []);

  const handleRestartOrPartyRace = useCallback(() => {
    const room = partyRoomRef.current;
    const id = mpClientRef.current?.getClientId();
    if (room) {
      if (id && room.hostId === id) {
        mpClientRef.current?.startPartyRace();
      } else {
        handleMainMenu();
        setPartyOpen(true);
      }
      return;
    }
    handleStartRace();
  }, [handleMainMenu, handleStartRace]);

  const handleCycleCamera = useCallback(() => {
    const nextMode = engineRef.current?.cycleCamera();
    if (!nextMode) return;
    const next = { ...settingsRef.current, cameraMode: nextMode };
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = { ...settingsRef.current, soundEnabled: !settingsRef.current.soundEnabled };
    handleSettingsChange(next);
  }, [handleSettingsChange]);

  const handleToggleHudLock = useCallback(() => {
    const next = { ...settingsRef.current, hudLocked: !settingsRef.current.hudLocked };
    setSettings(next);
    saveSettings(next);
    engineRef.current?.applySettings(next, false);
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystick(x, y);
  }, []);

  const handleBoostButton = useCallback((active: boolean) => {
    engineRef.current?.setTouchBoost(active);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      const code = e.code;
      if (isInputFocused && code !== 'Escape') return;
      if (code === 'Escape' || code === 'KeyP') {
        if (authOpen) {
          setAuthOpen(false);
          return;
        }
        if (leaderboardOpen) {
          setLeaderboardOpen(false);
          return;
        }
        if (partyOpen) {
          setPartyOpen(false);
          return;
        }
        if (shopOpen) {
          setShopOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (hud.phase === 'racing' || hud.phase === 'countdown') {
          handlePause();
        } else if (hud.phase === 'paused') {
          handleResume();
        }
      } else if (code === 'KeyC' && (hud.phase === 'racing' || hud.phase === 'countdown')) {
        handleCycleCamera();
      } else if (code === 'KeyM') {
        handleToggleMute();
      } else if (code === 'KeyF') {
        e.preventDefault();
        void fs.toggle();
      } else if (code === 'KeyH' && (hud.phase === 'racing' || hud.phase === 'countdown')) {
        handleToggleHudLock();
      } else if (code === 'KeyR' && hud.phase === 'crashed' && hud.crashReason !== 'boundary') {
        handleRestartOrPartyRace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hud.phase,
    hud.crashReason,
    settingsOpen,
    shopOpen,
    partyOpen,
    leaderboardOpen,
    authOpen,
    handlePause,
    handleResume,
    handleRestartOrPartyRace,
    handleCycleCamera,
    handleToggleMute,
    handleToggleHudLock,
    fs,
  ]);

  const inActiveHud =
    hud.phase === 'countdown' ||
    hud.phase === 'racing' ||
    hud.phase === 'paused' ||
    hud.phase === 'crashed';

  return (
    <main
      ref={appShellRef}
      className={`${
        fs.isFallback ? 'fixed inset-0 z-50 h-dvh w-screen' : 'relative h-full w-full'
      } overflow-hidden bg-[#0b1410]`}
    >
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0d1914] p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-[#f4f8f3]">Verdant GP</h1>
          <p className="mt-2 max-w-md text-sm text-[#c8ded0]/75">{webglError}</p>
        </div>
      )}

      {!webglError && hud.phase === 'title' && !settingsOpen && !shopOpen && !partyOpen && !leaderboardOpen && !authOpen && (
        <TitleOverlay
          settings={settings}
          progress={progress}
          partyRoom={partyRoom}
          onStart={handleStartRace}
          onOpenSettings={() => {
            setSettingsTab('graphics');
            setSettingsOpen(true);
          }}
          onOpenWorldModes={() => {
            setSettingsTab('course');
            setSettingsOpen(true);
          }}
          onOpenShop={() => setShopOpen(true)}
          onOpenParty={() => {
            setPartyError(null);
            setPartyOpen(true);
          }}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
          accountName={authUser ? authProfile?.displayName || authUser.displayName || 'Pilot' : null}
          accountPhotoUrl={authProfile?.photoUrl || authUser?.photoURL || null}
          onChangePlayerName={handleChangePlayerName}
          onChangeLanguage={handleChangeLanguage}
          isFullscreen={fs.isFullscreen}
          onToggleFullscreen={() => void fs.toggle()}
        />
      )}

      {!webglError && inActiveHud && (
        <HudOverlay
          hud={hud}
          settings={settings}
          onPause={handlePause}
          onOpenSettings={() => {
            if (hud.phase === 'racing' || hud.phase === 'countdown') handlePause();
            setSettingsTab('graphics');
            setSettingsOpen(true);
          }}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onToggleHudLock={handleToggleHudLock}
          onJoystickMove={handleJoystickMove}
          onBoostButton={handleBoostButton}
          isFullscreen={fs.isFullscreen}
          onToggleFullscreen={() => void fs.toggle()}
          isPortrait={isPortrait}
        />
      )}

      {!webglError && hud.phase === 'paused' && !settingsOpen && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/52 p-4">
          <div className="verdant-scroll max-h-full w-full max-w-[330px] overflow-y-auto rounded-2xl border border-white/14 bg-[#070d11]/95 p-6 text-center shadow-2xl shadow-black/75">
            <h2 className="font-display text-2xl font-bold text-[#f4f8f3]">{t.paused}</h2>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleResume}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 text-sm font-bold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{t.resume}</span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/14 text-sm font-medium text-[#f4f8f3] transition-colors hover:bg-white/10 cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4 text-emerald-300" />
                <span>{t.settings}</span>
              </button>
              <button
                type="button"
                onClick={handleRestartOrPartyRace}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-sm font-medium text-[#dcece2]/85 transition-colors hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.restart}</span>
              </button>
              <button
                type="button"
                onClick={handleMainMenu}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-[#c8ded0]/70 transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>{t.mainMenu}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {!webglError && hud.phase === 'crashed' && !settingsOpen && (() => {
        const surf = BIOME_SPECS[settings.biome].surfaceType;
        const crashTitle =
          hud.crashReason === 'boundary'
            ? t.leftFlightZone
            : hud.crashReason === 'mountain'
            ? t.crashMountainTitle
            : surf === 'lava'
            ? t.crashLavaTitle
            : surf === 'acid'
            ? t.crashAcidTitle
            : surf === 'ice'
            ? t.crashIceTitle
            : surf === 'cyber'
            ? t.crashCyberTitle
            : t.crashWaterTitle;
        const crashSub =
          hud.crashReason === 'boundary'
            ? t.returningToMenu
            : hud.crashReason === 'mountain'
            ? t.crashMountainSub
            : surf === 'lava'
            ? t.crashLavaSub
            : surf === 'acid'
            ? t.crashAcidSub
            : surf === 'ice'
            ? t.crashIceSub
            : surf === 'cyber'
            ? t.crashCyberSub
            : t.crashWaterSub;
        return (
          <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/52 p-4">
            <div className="verdant-scroll max-h-full w-full max-w-[340px] overflow-y-auto rounded-2xl border border-rose-400/26 bg-[#070b0f]/94 p-6 text-center shadow-2xl shadow-black/75">
              <h2 className="font-display text-2xl font-bold tracking-tight text-rose-300">
                {crashTitle}
              </h2>
              <p className="mt-1.5 text-xs text-[#d6e2ea]/72">{crashSub}</p>
              <div className="mt-5 flex flex-col gap-2">
                {hud.crashReason === 'boundary' ? (
                  <button
                    type="button"
                    onClick={handleMainMenu}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 text-sm font-semibold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer"
                  >
                    <Home className="h-4 w-4" />
                    <span>{t.mainMenu}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleRestartOrPartyRace}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 text-sm font-semibold text-[#04130c] transition-colors hover:bg-emerald-300 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{t.restart}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsTab('graphics');
                        setSettingsOpen(true);
                      }}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/14 text-sm font-medium text-[#f4f8f3] transition-colors hover:bg-white/10 cursor-pointer"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-emerald-300" />
                      <span>{t.settings}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleMainMenu}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-[#c8ded0]/70 transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
                    >
                      <Home className="h-4 w-4" />
                      <span>{t.mainMenu}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {!webglError && hud.phase === 'finished' && summary && !settingsOpen && !shopOpen && (
        <ResultsOverlay
          summary={summary}
          language={settings.language}
          onRaceAgain={handleRestartOrPartyRace}
          onOpenSettings={() => setSettingsOpen(true)}
          onMainMenu={handleMainMenu}
          isMultiplayerParty={!!partyRoom}
          isPartyHost={!!partyRoom && partyRoom.hostId === partyClientId}
          onOpenParty={() => {
            handleMainMenu();
            setPartyOpen(true);
          }}
        />
      )}

      {shopOpen && (
        <ShopModal
          language={settings.language}
          progress={progress}
          onClose={() => setShopOpen(false)}
          onSelectJet={handleSelectJet}
          onBuyJet={handleBuyJet}
          onWatchAdForJet={handleWatchAdForJet}
          onWatchAdForCoins={handleWatchAdForCoins}
          onClaimMission={handleClaimMission}
          onClaimDaily={handleClaimDaily}
        />
      )}

      {leaderboardOpen && (
        <LeaderboardModal
          language={settings.language}
          playerName={settings.playerName}
          progress={progress}
          onClose={() => setLeaderboardOpen(false)}
          onOpenAuth={() => {
            setLeaderboardOpen(false);
            setAuthOpen(true);
          }}
        />
      )}

      {authOpen && (
        <AuthModal
          language={settings.language}
          playerName={settings.playerName}
          progress={progress}
          onClose={() => setAuthOpen(false)}
          onSignedInSync={(displayName) => {
            if (!settingsRef.current.playerName || settingsRef.current.playerName === 'ACE-01') {
              handleChangePlayerName(displayName);
            }
          }}
        />
      )}

      {partyOpen && (
        <PartyModal
          language={settings.language}
          playerName={settings.playerName}
          selectedJetId={progress.selectedJetId}
          settings={settings}
          clientId={partyClientId}
          room={partyRoom}
          error={partyError}
          onClose={() => setPartyOpen(false)}
          onChangeName={handleChangePlayerName}
          onCreateParty={() => {
            setPartyError(null);
            mpClientRef.current?.createParty(
              settingsRef.current.playerName,
              progressRef.current.selectedJetId,
              {
                track: settingsRef.current.track,
                biome: settingsRef.current.biome,
                laps: settingsRef.current.laps,
              }
            );
          }}
          onJoinParty={(code) => {
            setPartyError(null);
            mpClientRef.current?.joinParty(
              code,
              settingsRef.current.playerName,
              progressRef.current.selectedJetId
            );
          }}
          onLeaveParty={() => {
            setPartyError(null);
            mpClientRef.current?.leaveParty();
          }}
          onUpdateRoomSettings={(next) => {
            mpClientRef.current?.updateRoomSettings(next);
          }}
          onStartPartyRace={() => {
            mpClientRef.current?.startPartyRace();
          }}
        />
      )}

      {settingsOpen && (
        <SettingsDrawer
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
          inRace={hud.phase === 'paused' || hud.phase === 'crashed'}
          onRestartRace={handleRestartOrPartyRace}
          initialTab={settingsTab}
          isFullscreen={fs.isFullscreen}
          onToggleFullscreen={() => void fs.toggle()}
        />
      )}
    </main>
  );
}
