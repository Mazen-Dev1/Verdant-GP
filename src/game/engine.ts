import * as THREE from 'three';
import {
  BIOME_SPECS,
  CrashReason,
  GamePhase,
  GameSettings,
  HudSnapshot,
  RaceSummary,
  RacerResult,
  getBestTimeKey,
  loadBestTimes,
  saveBestTime,
} from './types';
import { JET_CATALOG, JetSpec, getJetSpec } from './progression';
import { createContactShadowTexture } from './textures';
import { buildJetRacer, PlaneRacerRig } from './planes';
import { buildTrack, BuiltTrack } from './tracks';
import { buildEnvironment, BuiltEnvironment } from './environment';
import { createJetSkinTextures } from './shaders';
import { GraphicsEngine } from './graphicsEngine';
import { SoundEngine } from './audio';
import {
  PartyMemberSummary,
  RemotePeerSnapshot,
  RemoteTelemetryPacket,
} from './multiplayerClient';

const BOOST_DURATION_SEC = 1.6;
const BOOST_COOLDOWN_SEC = 4.0;

export interface EngineProgressEvent {
  type: 'ring' | 'orb' | 'start' | 'crash' | 'finish' | 'speed';
  coins?: number;
  maxSpeedKmh?: number;
  won?: boolean;
  zeroCrash?: boolean;
}

interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
  brake: boolean;
}

interface PlaneEntity {
  id: string;
  name: string;
  jetSpec: JetSpec;
  accentHex: string;
  isPlayer: boolean;
  rig: PlaneRacerRig;
  x: number;
  y: number;
  z: number;
  heading: number; // yaw radians, forward = (-sin(heading), 0, -cos(heading))
  pitch: number; // radians (+ nose up)
  bank: number; // radians (+ right wing down / left bank)
  speed: number;
  boostCharge: number; // 0..100
  boostTimer: number;
  boostCooldown: number;
  isRemote: boolean;
  crashed: boolean;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetHeading: number;
  targetPitch: number;
  targetBank: number;
  targetBoosting: boolean;
  isSkimmingWater: boolean;
  wrongWay: boolean;
  sampleIndex: number;
  trackT: number;
  nextRingIndex: number;
  lap: number;
  totalProgress: number;
  lapStartMs: number;
  bestLapMs: number | null;
  lastLapMs: number | null;
  finished: boolean;
  finishTimeMs: number | null;
  dewdropsCollected: number;
  aiLatOffset: number;
  aiAltOffset: number;
  aiSkill: number;
  propAngle: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _tipL = new THREE.Vector3();
const _tipR = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export class VerdantGameEngine {
  private container: HTMLElement;
  private gfx: GraphicsEngine;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private shadowTex: THREE.CanvasTexture;
  private jetSkinMaps: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  private track: BuiltTrack | null = null;
  private env: BuiltEnvironment | null = null;
  private planes: PlaneEntity[] = [];
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];

  private settings: GameSettings;
  private phase: GamePhase = 'title';
  private crashReason: CrashReason = null;
  private crashShake = 0;
  private dangerPulse = 0;
  private lowAltitudeWarning = false;
  private mountainWarning = false;
  private boundaryWarning = false;
  private boundaryReturnTimer = 0;
  private gForceSmoothed = 1.0;
  private countdownTimer = 0;
  private lastCountdownInt = -1;
  private elapsedMs = 0;
  private simTime = 0;
  private coinsEarnedRun = 0;
  private crashedCountRun = 0;
  private peakSpeedKmhRun = 0;
  private eventBanner: string | null = null;
  private eventTone: 'gold' | 'emerald' | 'amber' | 'rose' = 'gold';
  private eventBannerTimer = 0;
  private multiplayerSession: { localId: string; members: PartyMemberSummary[] } | null = null;

  private inputs: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    brake: false,
  };
  private touchBoost = false;
  private joyX = 0; // -1..1 (left/right)
  private joyY = 0; // -1..1 (up/down: +1 up = climb)
  private camGlideX = 0;
  private camGlideY = 0;

  private sound = new SoundEngine();
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onFinish: (summary: RaceSummary) => void;
  private onProgressEvent?: (ev: EngineProgressEvent) => void;
  private hudEmitAccum = 0;

  private frameId = 0;
  private lastFrameTime = 0;
  private fpsSmoothed = 60;
  private disposed = false;
  private baseFov = 64;
  private showcaseAngle = 0;
  private currentBlur = 0;

  private resizeObserver: ResizeObserver;
  private keyDownHandler: (e: KeyboardEvent) => void;
  private keyUpHandler: (e: KeyboardEvent) => void;
  private blurHandler: () => void;
  private visibilityChangeHandler: () => void;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onFinish: (summary: RaceSummary) => void,
    onProgressEvent?: (ev: EngineProgressEvent) => void
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.onFinish = onFinish;
    this.onProgressEvent = onProgressEvent;
    this.sound.configure(initialSettings.soundEnabled, initialSettings.soundVolume);

    this.gfx = new GraphicsEngine(container, this.baseFov, {
      resolutionScale: initialSettings.resolutionScale,
      shadowQuality: initialSettings.shadowQuality,
      bloomEnabled: initialSettings.bloomEnabled,
      motionBlur: initialSettings.motionBlur,
      polyMode: initialSettings.polyMode,
      ultraWater: initialSettings.waterQuality === 'ultra',
      colorGrading: initialSettings.colorGrading,
    });
    this.scene = this.gfx.scene;
    this.camera = this.gfx.camera;
    this.isSoftwareGl = this.gfx.isSoftwareGl;
    this.maxAnisotropy = this.gfx.maxAnisotropy;
    this.camera.position.set(0, 22, -145);

    this.shadowTex = createContactShadowTexture();
    this.jetSkinMaps = createJetSkinTextures(this.maxAnisotropy);

    // Instanced particle pool for wingtip vapor trails, water spray, boost sparks
    const maxParticles = 220;
    const pGeo = new THREE.OctahedronGeometry(0.45, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -200,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _dummy.position.set(0, -200, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(0xffffff));
    }
    this.scene.add(this.particleMesh);

    this.rebuildWorld(true);
    this.gfx.prewarm();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.keyDownHandler = (e) => this.handleKey(e, true);
    this.keyUpHandler = (e) => this.handleKey(e, false);
    this.blurHandler = () => this.resetInputs();
    this.visibilityChangeHandler = () => {
      if (document.hidden) {
        this.resetInputs();
        this.sound.updateEngine(0, false, false);
        if (this.phase === 'racing' || this.phase === 'countdown') {
          this.pause();
        }
      } else {
        this.lastFrameTime = performance.now();
      }
    };
    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    window.addEventListener('blur', this.blurHandler);
    document.addEventListener('visibilitychange', this.visibilityChangeHandler);

    this.contextLostHandler = (e) => e.preventDefault();
    this.contextRestoredHandler = () => this.rebuildWorld(true);
    this.gfx.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.gfx.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    this.lastFrameTime = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  private applyGraphicsSettings(): void {
    this.gfx.applyConfig({
      resolutionScale: this.settings.resolutionScale,
      shadowQuality: this.settings.shadowQuality,
      bloomEnabled: this.settings.bloomEnabled,
      motionBlur: this.settings.motionBlur,
      polyMode: this.settings.polyMode,
      ultraWater: this.settings.waterQuality === 'ultra',
      colorGrading: this.settings.colorGrading,
    });
    this.env?.setWaterQuality(this.settings.waterQuality === 'ultra');
  }

  private applyColorGradeUniforms(): void {
    this.gfx.applyColorGrade(this.settings.colorGrading);
  }

  private handleResize(): void {
    if (this.disposed) return;
    this.gfx.resize();
  }

  private handleKey(e: KeyboardEvent, down: boolean): void {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    if (down) this.sound.unlock();
    if (code === 'KeyW' || code === 'ArrowUp') this.inputs.up = down;
    if (code === 'KeyS' || code === 'ArrowDown') this.inputs.down = down;
    if (code === 'KeyA' || code === 'ArrowLeft') this.inputs.left = down;
    if (code === 'KeyD' || code === 'ArrowRight') this.inputs.right = down;
    if (code === 'Space') this.inputs.boost = down;
    if (code === 'ShiftLeft' || code === 'ShiftRight') this.inputs.brake = down;
  }

  public setJoystick(x: number, y: number): void {
    this.sound.unlock();
    this.joyX = Math.max(-1, Math.min(1, x));
    this.joyY = Math.max(-1, Math.min(1, y));
  }

  public setTouchBoost(active: boolean): void {
    this.sound.unlock();
    this.touchBoost = active;
  }

  public applySettings(next: GameSettings, rebuildIfChanged = true): void {
    const prev = this.settings;
    this.settings = { ...next };
    this.sound.configure(next.soundEnabled, next.soundVolume);
    this.applyColorGradeUniforms();

    const graphicsChanged =
      prev.resolutionScale !== next.resolutionScale ||
      prev.shadowQuality !== next.shadowQuality ||
      prev.waterQuality !== next.waterQuality ||
      prev.bloomEnabled !== next.bloomEnabled ||
      prev.motionBlur !== next.motionBlur ||
      prev.polyMode !== next.polyMode;
    if (graphicsChanged) {
      this.applyGraphicsSettings();
    }

    if (!rebuildIfChanged) return;
    const worldChanged =
      prev.track !== next.track ||
      prev.biome !== next.biome ||
      prev.weather !== next.weather ||
      prev.polyMode !== next.polyMode ||
      prev.treeDensity !== next.treeDensity ||
      prev.cloudDensity !== next.cloudDensity;
    const racersChanged =
      prev.selectedJetId !== next.selectedJetId ||
      prev.playerName !== next.playerName ||
      prev.species !== next.species ||
      prev.aiCount !== next.aiCount;

    if (worldChanged) {
      if (this.phase === 'crashed') {
        this.phase = 'title';
        this.crashReason = null;
        this.crashShake = 0;
        this.dangerPulse = 0;
        this.lowAltitudeWarning = false;
        this.mountainWarning = false;
        this.boundaryWarning = false;
        this.boundaryReturnTimer = 0;
      }
      this.rebuildWorld(this.phase === 'title' || this.phase === 'finished');
    } else if (racersChanged) {
      if (this.phase === 'crashed') {
        this.phase = 'title';
        this.crashReason = null;
        this.crashShake = 0;
        this.dangerPulse = 0;
        this.lowAltitudeWarning = false;
        this.mountainWarning = false;
        this.boundaryWarning = false;
        this.boundaryReturnTimer = 0;
      }
      this.spawnPlanes();
      if (this.phase === 'title') this.snapCameraToPlayer();
    }
    this.emitHud();
  }

  private resetInputs(): void {
    this.inputs.up = false;
    this.inputs.down = false;
    this.inputs.left = false;
    this.inputs.right = false;
    this.inputs.boost = false;
    this.inputs.brake = false;
    this.touchBoost = false;
    this.joyX = 0;
    this.joyY = 0;
  }

  private clearPlanes(): void {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    for (const p of this.planes) {
      this.scene.remove(p.rig.root);
      this.scene.remove(p.rig.contactShadow);
      this.scene.remove(p.rig.nameTag);

      // Dispose per-jet geometries and materials without touching shared jetSkinMaps or shadowTex
      p.rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && !disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (mat && !disposedMats.has(mat)) {
              disposedMats.add(mat);
              mat.dispose();
            }
          }
        }
      });

      p.rig.propBlur.geometry.dispose();
      (p.rig.propBlur.material as THREE.Material).dispose();
      p.rig.contactShadow.geometry.dispose();
      (p.rig.contactShadow.material as THREE.Material).dispose();
      const tagMat = p.rig.nameTag.material as THREE.SpriteMaterial;
      tagMat.map?.dispose();
      tagMat.dispose();
    }
    this.planes = [];
  }

  private clearWorld(): void {
    if (this.track) {
      this.scene.remove(this.track.group);
      this.track.dispose();
      this.track = null;
    }
    if (this.env) {
      this.scene.remove(this.env.group);
      this.env.dispose();
      this.env = null;
    }
    this.clearPlanes();
  }

  private rebuildWorld(resetToTitlePos = true): void {
    const prevPhase = this.phase;
    this.clearWorld();

    const biome = BIOME_SPECS[this.settings.biome];
    this.gfx.applyBiome(biome);

    this.track = buildTrack(this.settings.track, biome);
    this.scene.add(this.track.group);

    this.env = buildEnvironment(
      this.track,
      biome,
      this.settings.weather,
      this.maxAnisotropy,
      this.settings.waterQuality === 'ultra',
      this.settings.polyMode,
      this.settings.treeDensity,
      this.settings.cloudDensity
    );
    this.scene.add(this.env.group);

    this.spawnPlanes();

    if (resetToTitlePos) {
      this.phase = prevPhase === 'racing' || prevPhase === 'countdown' ? prevPhase : 'title';
      this.snapCameraToPlayer();
    }
  }

  public setMultiplayerParty(
    session: { localId: string; members: PartyMemberSummary[] } | null
  ): void {
    this.multiplayerSession = session;
    this.spawnPlanes();
    this.emitHud();
  }

  public applyRemoteTelemetry(peers: RemotePeerSnapshot[]): void {
    if (this.planes.length === 0) return;
    const byId = new Map<string, RemotePeerSnapshot>();
    for (const peer of peers) byId.set(peer.id, peer);

    for (const p of this.planes) {
      if (!p.isRemote) continue;
      const snap = byId.get(p.id);
      if (!snap) continue;
      const t = snap.telemetry;
      p.targetX = t.x;
      p.targetY = t.y;
      p.targetZ = t.z;
      p.targetHeading = t.heading;
      p.targetPitch = t.pitch;
      p.targetBank = t.bank;
      p.speed = t.speed;
      p.targetBoosting = t.isBoosting;
      p.boostCooldown = t.boostCooldown;
      p.lap = t.lap;
      p.nextRingIndex = t.nextRingIndex;
      p.totalProgress = t.totalProgress;
      p.finished = t.finished;
      p.finishTimeMs = t.finishTimeMs;
      p.crashed = t.crashed;
      p.rig.root.visible = !t.crashed;
      p.rig.contactShadow.visible = !t.crashed;
      p.rig.nameTag.visible = !t.crashed;
    }
  }

  public getLocalTelemetry(): RemoteTelemetryPacket | null {
    const player = this.planes[0];
    if (!player) return null;
    return {
      x: player.x,
      y: player.y,
      z: player.z,
      heading: player.heading,
      pitch: player.pitch,
      bank: player.bank,
      speed: player.speed,
      isBoosting: player.boostTimer > 0,
      boostCooldown: player.boostCooldown,
      lap: player.lap,
      nextRingIndex: player.nextRingIndex,
      totalProgress: player.totalProgress,
      finished: player.finished,
      finishTimeMs: player.finishTimeMs,
      crashed: this.phase === 'crashed',
    };
  }

  private spawnPlanes(): void {
    if (!this.track) return;
    this.clearPlanes();

    const sampleCount = this.track.samples.length;
    const isLowPoly = this.settings.polyMode === 'lowpoly';
    const playerName = (this.settings.playerName || 'ACE-01').trim().slice(0, 14) || 'ACE-01';
    const playerJet = getJetSpec(this.settings.selectedJetId);

    const gridEntries: Array<{
      id: string;
      name: string;
      jetSpec: JetSpec;
      isPlayer: boolean;
      isRemote: boolean;
    }> = [];

    if (this.multiplayerSession && this.multiplayerSession.members.length > 0) {
      const localMember = this.multiplayerSession.members.find(
        (m) => m.id === this.multiplayerSession!.localId
      );
      gridEntries.push({
        id: localMember?.id ?? 'player',
        name: localMember?.name || playerName,
        jetSpec: localMember ? getJetSpec(localMember.jetId) : playerJet,
        isPlayer: true,
        isRemote: false,
      });
      for (const m of this.multiplayerSession.members) {
        if (m.id === this.multiplayerSession.localId) continue;
        gridEntries.push({
          id: m.id,
          name: m.name,
          jetSpec: getJetSpec(m.jetId),
          isPlayer: false,
          isRemote: true,
        });
      }
    } else {
      const total = 1 + Math.max(0, Math.min(5, this.settings.aiCount));
      const aiPool = JET_CATALOG.filter((j) => j.id !== playerJet.id);
      for (let i = 0; i < total; i++) {
        const isPlayer = i === 0;
        const jetSpec = isPlayer
          ? playerJet
          : aiPool[(i * 37 + playerJet.index * 7) % aiPool.length];
        gridEntries.push({
          id: isPlayer ? 'player' : `ai_${i}`,
          name: isPlayer ? playerName : jetSpec.code,
          jetSpec,
          isPlayer,
          isRemote: false,
        });
      }
    }

    const total = gridEntries.length;
    for (let i = 0; i < total; i++) {
      const entry = gridEntries[i];
      const row = Math.floor(i / 2);
      const col = i % 2 === 0 ? -1 : 1;
      const backSamples = 6 + row * 4;
      const startIdx = (sampleCount - backSamples + sampleCount) % sampleCount;
      const s = this.track.samples[startIdx];
      const latOffset = total === 1 ? 0 : col * 7.2;

      const x = s.point.x + s.right.x * latOffset;
      const z = s.point.z + s.right.z * latOffset;
      const y = s.point.y + (row % 2 === 0 ? 0.5 : 2.2);
      const heading = Math.atan2(-s.tangent.x, -s.tangent.z);

      const rig = buildJetRacer(
        entry.jetSpec,
        this.shadowTex,
        this.jetSkinMaps,
        isLowPoly,
        entry.name,
        entry.isPlayer
      );
      rig.root.position.set(x, y, z);
      rig.root.rotation.order = 'YXZ';
      rig.root.rotation.set(0, heading, 0);
      this.scene.add(rig.root);

      // Attach world-space contact shadow flat on water surface
      rig.contactShadow.position.set(x, 0.55, z);
      rig.contactShadow.rotation.set(-Math.PI / 2, heading, 0);
      this.scene.add(rig.contactShadow);

      // Attach world-space pilot nameTag cleanly straight above the jet
      rig.nameTag.position.set(x, y + 3.45, z);
      this.scene.add(rig.nameTag);

      const skillBase =
        this.settings.difficulty === 'sprout'
          ? 0.78
          : this.settings.difficulty === 'bloom'
          ? 0.92
          : 1.04;

      this.planes.push({
        id: entry.id,
        name: entry.name,
        jetSpec: entry.jetSpec,
        accentHex: entry.jetSpec.accentHex,
        isPlayer: entry.isPlayer,
        isRemote: entry.isRemote,
        crashed: false,
        targetX: x,
        targetY: y,
        targetZ: z,
        targetHeading: heading,
        targetPitch: 0,
        targetBank: 0,
        targetBoosting: false,
        rig,
        x,
        y,
        z,
        heading,
        pitch: 0,
        bank: 0,
        speed: entry.jetSpec.physics.cruiseSpeed * 0.7,
        boostCharge: 85,
        boostTimer: 0,
        boostCooldown: 0,
        isSkimmingWater: false,
        wrongWay: false,
        sampleIndex: startIdx,
        trackT: s.t,
        nextRingIndex: 1,
        lap: 1,
        totalProgress: -backSamples / sampleCount,
        lapStartMs: 0,
        bestLapMs: null,
        lastLapMs: null,
        finished: false,
        finishTimeMs: null,
        dewdropsCollected: 0,
        aiLatOffset: col * 3.8,
        aiAltOffset: (i % 2 === 0 ? 1 : -1) * 1.4,
        aiSkill: skillBase + Math.max(0, i - 1) * 0.03,
        propAngle: i * 1.2,
      });
    }

    for (const orb of this.track.orbs) {
      orb.collected = false;
      orb.respawnTimer = 0;
      orb.mesh.visible = true;
    }
    this.track.setActiveRing(1);
  }

  public startRace(): void {
    this.sound.unlock();
    this.resetInputs();
    this.camGlideX = 0;
    this.camGlideY = 0;
    this.crashReason = null;
    this.crashShake = 0;
    this.dangerPulse = 0;
    this.lowAltitudeWarning = false;
    this.mountainWarning = false;
    this.boundaryWarning = false;
    this.boundaryReturnTimer = 0;
    this.gForceSmoothed = 1.0;
    this.coinsEarnedRun = 0;
    this.crashedCountRun = 0;
    this.peakSpeedKmhRun = 0;
    this.spawnPlanes();
    this.elapsedMs = 0;
    this.countdownTimer = 2.6;
    this.lastCountdownInt = 4;
    this.phase = 'countdown';
    this.eventBanner = null;
    this.eventBannerTimer = 0;
    this.onProgressEvent?.({ type: 'start' });
    this.snapCameraToPlayer();
    this.emitHud();
  }

  public respawnAfterCrash(): void {
    if (!this.track || this.planes.length === 0) return;
    this.sound.unlock();
    this.resetInputs();
    this.camGlideX = 0;
    this.camGlideY = 0;
    const player = this.planes[0];
    const prevRingIdx = (player.nextRingIndex - 1 + this.track.rings.length) % this.track.rings.length;
    const safeRing = this.track.rings[prevRingIdx];
    const groundAtRing = this.track.sampleMountainHeightAt(safeRing.position.x, safeRing.position.z);
    player.x = safeRing.position.x;
    player.y = Math.max(15.0, safeRing.position.y + 2.0, groundAtRing + 13.0);
    player.z = safeRing.position.z;
    player.heading = Math.atan2(-safeRing.tangent.x, -safeRing.tangent.z);
    player.pitch = 0;
    player.bank = 0;
    player.wrongWay = false;
    player.speed = player.jetSpec.physics.cruiseSpeed * 0.85;
    player.boostTimer = 0;
    player.rig.root.visible = true;
    player.rig.contactShadow.visible = true;
    player.rig.nameTag.visible = true;
    player.rig.root.position.set(player.x, player.y, player.z);
    player.rig.root.rotation.order = 'YXZ';
    player.rig.root.rotation.set(0, player.heading, 0);
    player.rig.nameTag.position.set(player.x, player.y + 3.45, player.z);

    this.crashReason = null;
    this.crashShake = 0;
    this.dangerPulse = 0;
    this.lowAltitudeWarning = false;
    this.mountainWarning = false;
    this.boundaryWarning = false;
    this.boundaryReturnTimer = 0;
    this.phase = 'racing';
    this.eventBanner = 'BACK IN FLIGHT';
    this.eventTone = 'emerald';
    this.eventBannerTimer = 1.0;
    this.lastFrameTime = performance.now();
    this.snapCameraToPlayer();
    this.emitHud();
  }

  public pause(): void {
    if (this.phase === 'racing' || this.phase === 'countdown') {
      this.phase = 'paused';
      this.resetInputs();
      this.sound.updateEngine(0, false, false);
      this.emitHud();
    }
  }

  public resume(): void {
    if (this.phase === 'paused') {
      this.phase = this.countdownTimer > 0.25 ? 'countdown' : 'racing';
      this.lastFrameTime = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.camGlideX = 0;
    this.camGlideY = 0;
    this.crashReason = null;
    this.crashShake = 0;
    this.dangerPulse = 0;
    this.lowAltitudeWarning = false;
    this.mountainWarning = false;
    this.boundaryWarning = false;
    this.boundaryReturnTimer = 0;
    this.resetInputs();
    this.sound.updateEngine(0, false, false);
    this.eventBanner = null;
    this.spawnPlanes();
    this.snapCameraToPlayer();
    this.emitHud();
  }

  public cycleCamera(): GameSettings['cameraMode'] {
    const order: GameSettings['cameraMode'][] = ['chase', 'close', 'overhead'];
    const idx = order.indexOf(this.settings.cameraMode);
    const next = order[(idx + 1) % order.length];
    this.settings.cameraMode = next;
    return next;
  }

  private triggerBanner(text: string, tone: 'gold' | 'emerald' | 'amber' | 'rose', duration = 1.4): void {
    this.eventBanner = text;
    this.eventTone = tone;
    this.eventBannerTimer = duration;
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale: number,
    life: number,
    hex: number
  ): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.life = life;
        p.maxLife = life;
        p.scale = scale;
        p.color.setHex(hex);
        return;
      }
    }
  }

  private clampCameraY(x: number, y: number, z: number): number {
    const waveY = this.sampleWaveHeight(x, z, this.simTime);
    const groundY = this.track ? this.track.sampleMountainHeightAt(x, z) : 0;
    return Math.max(y, 4.4, waveY + 3.8, groundY + 3.4);
  }

  private snapCameraToPlayer(): void {
    const player = this.planes[0];
    if (!player) return;
    const fx = -Math.sin(player.heading);
    const fz = -Math.cos(player.heading);
    const camX = player.x - fx * 15;
    const camZ = player.z - fz * 15;
    const camY = this.clampCameraY(camX, player.y + 5.8, camZ);
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(player.x + fx * 18, player.y + 0.8, player.z + fz * 18);
  }

  private stepPlanePhysics(p: PlaneEntity, dt: number): void {
    if (!this.track) return;

    // Remote multiplayer peer: smoothly interpolate state streamed from server
    if (p.isRemote) {
      p.x = THREE.MathUtils.damp(p.x, p.targetX, 14, dt);
      p.y = THREE.MathUtils.damp(p.y, p.targetY, 14, dt);
      p.z = THREE.MathUtils.damp(p.z, p.targetZ, 14, dt);

      let hDiff = p.targetHeading - p.heading;
      while (hDiff > Math.PI) hDiff -= Math.PI * 2;
      while (hDiff < -Math.PI) hDiff += Math.PI * 2;
      p.heading += hDiff * Math.min(1, dt * 14);
      p.pitch = THREE.MathUtils.damp(p.pitch, p.targetPitch, 14, dt);
      p.bank = THREE.MathUtils.damp(p.bank, p.targetBank, 14, dt);
      p.boostTimer = p.targetBoosting ? 0.5 : 0;
      p.isSkimmingWater = p.y < 9.5;

      p.rig.root.position.set(p.x, p.y, p.z);
      p.rig.root.rotation.order = 'YXZ';
      p.rig.root.rotation.set(p.pitch, p.heading, p.bank);
      const peerWave = this.sampleWaveHeight(p.x, p.z, this.simTime);
      p.rig.nameTag.position.set(p.x, Math.max(peerWave + 4.2, p.y + 3.45), p.z);
      p.rig.contactShadow.position.set(p.x, 0.55, p.z);
      p.rig.contactShadow.rotation.set(-Math.PI / 2, p.heading, 0);
      const shMat = p.rig.contactShadow.material as THREE.MeshBasicMaterial;
      shMat.opacity = THREE.MathUtils.clamp(0.46 - p.y * 0.011, 0.06, 0.42);
      p.rig.contactShadow.scale.setScalar(1.0 + p.y * 0.025);

      const flameLen = p.targetBoosting
        ? 1.85 + Math.sin(this.simTime * 46) * 0.35
        : 0.72 + Math.sin(this.simTime * 28) * 0.1;
      p.rig.boostGlow.scale.set(
        p.targetBoosting ? 1.18 : 0.85,
        p.targetBoosting ? 1.18 : 0.85,
        flameLen
      );
      if (this.phase === 'racing' && !p.crashed) {
        if (Math.abs(p.bank) > 0.28 || p.targetBoosting) {
          p.rig.wingtipLeft.getWorldPosition(_tipL);
          p.rig.wingtipRight.getWorldPosition(_tipR);
          const col = p.targetBoosting ? 0x6ef7b2 : 0xeef7fc;
          this.spawnParticle(_tipL.x, _tipL.y, _tipL.z, 0, 0.3, 0, 0.65, 0.42, col);
          this.spawnParticle(_tipR.x, _tipR.y, _tipR.z, 0, 0.3, 0, 0.65, 0.42, col);
        }
      }
      return;
    }

    const phys = p.jetSpec.physics;
    const ring = this.track.rings[p.nextRingIndex];

    let steerX = 0; // -1 = right, +1 = left (in heading math)
    let pitchCmd = 0; // +1 = climb, -1 = dive
    let wantBoost = false;
    let speedMult = 1.0;

    if (p.isPlayer && this.phase === 'racing' && !p.finished) {
      // Blend keyboard + virtual joystick / slide drag seamlessly with smooth response
      const sens = this.settings.joystickSensitivity || 1.0;
      const keyX = (this.inputs.left ? 1 : 0) - (this.inputs.right ? 1 : 0);
      const keyY = (this.inputs.up ? 1 : 0) - (this.inputs.down ? 1 : 0);
      const combinedX = THREE.MathUtils.clamp(keyX - this.joyX * sens, -1, 1);
      const combinedY = THREE.MathUtils.clamp(keyY + this.joyY * sens, -1, 1);

      steerX = combinedX;
      pitchCmd = this.settings.invertPitch ? -combinedY : combinedY;
      wantBoost = this.inputs.boost || this.touchBoost;
      if (this.inputs.brake) speedMult = 0.72;

      const joyMag = Math.hypot(this.joyX, this.joyY);
      const hasManualInput =
        Math.abs(keyX) > 0.05 ||
        Math.abs(keyY) > 0.05 ||
        joyMag > 0.05;

      // Full Autopilot (السواق الآلي): when hands-free, pilots along the course rings to finish
      // while still keeping manual override & real mountain/liquid crash physics intact.
      if (this.settings.autopilot && ring && !hasManualInput) {
        const dx = ring.position.x - p.x;
        const dz = ring.position.z - p.z;
        const dist = Math.hypot(dx, dz);
        const targetHeading = Math.atan2(-dx, -dz);
        let diff = targetHeading - p.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        steerX = THREE.MathUtils.clamp(diff * 2.15, -1, 1);

        const fwdX = -Math.sin(p.heading);
        const fwdZ = -Math.cos(p.heading);
        const aheadWave = this.sampleWaveHeight(p.x + fwdX * 26, p.z + fwdZ * 26, this.simTime);
        const aheadGround1 = this.track.sampleMountainHeightAt(p.x + fwdX * 22, p.z + fwdZ * 22);
        const aheadGround2 = this.track.sampleMountainHeightAt(p.x + fwdX * 46, p.z + fwdZ * 46);
        const safeFloor = Math.max(aheadWave + 7.2, aheadGround1 + 9.5, aheadGround2 + 9.5);
        const targetAlt = dist > 38 ? Math.max(ring.position.y, safeFloor) : Math.max(ring.position.y, aheadWave + 5.8, aheadGround1 + 6.5);
        pitchCmd = THREE.MathUtils.clamp((targetAlt - p.y) * 0.14, -0.78, 0.85);
      } else if (this.settings.autoAssist && ring) {
        // Gentle Easy Assist softly nudges toward the next ring when hands-free near the course
        const manualSteer = Math.abs(steerX) > 0.06 || joyMag > 0.06;
        const manualPitch = Math.abs(pitchCmd) > 0.06 || Math.abs(this.joyY) > 0.06;

        const dx = ring.position.x - p.x;
        const dz = ring.position.z - p.z;
        const dist = Math.hypot(dx, dz);
        const targetHeading = Math.atan2(-dx, -dz);
        let diff = targetHeading - p.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const assistWeight = manualSteer || Math.abs(diff) > 1.35 || dist > 260 ? 0.0 : 0.32;
        steerX = THREE.MathUtils.clamp(steerX + THREE.MathUtils.clamp(diff * 1.35, -1, 1) * assistWeight, -1, 1);

        const altDiff = ring.position.y - p.y;
        const pitchAssistWeight = manualPitch || dist > 260 ? 0.0 : 0.34;
        const desiredPitchCmd = THREE.MathUtils.clamp(altDiff / Math.max(14, dist * 0.45), -0.52, 0.52);
        pitchCmd = THREE.MathUtils.clamp(pitchCmd + desiredPitchCmd * pitchAssistWeight, -1, 1);
      }
    } else if (this.phase === 'racing' && ring) {
      // Smooth AI pilot (also flies player gracefully after finishing)
      const tx = ring.position.x + (p.isPlayer ? 0 : p.aiLatOffset);
      const ty = ring.position.y + (p.isPlayer ? 0 : p.aiAltOffset);
      const tz = ring.position.z;
      const desiredHeading = Math.atan2(-(tx - p.x), -(tz - p.z));
      let diff = desiredHeading - p.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      steerX = THREE.MathUtils.clamp(diff * 2.0, -1, 1);
      pitchCmd = THREE.MathUtils.clamp((ty - p.y) * 0.08, -0.75, 0.75);

      const player = this.planes[0];
      if (!p.isPlayer && player && !player.finished) {
        const gap = player.totalProgress - p.totalProgress;
        speedMult = THREE.MathUtils.clamp(p.aiSkill + gap * 0.45, 0.72, 1.16);
        if (Math.abs(diff) < 0.35 && p.boostCharge > 55 && p.boostCooldown <= 0 && Math.random() < dt * 0.55) {
          wantBoost = true;
        }
      }
    }

    // Shared Boost & Cooldown Timer (identical fair cooldown across every player & AI)
    if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - dt);
    if (p.boostCooldown > 0 && p.boostTimer <= 0) {
      p.boostCooldown = Math.max(0, p.boostCooldown - dt);
    }

    if (wantBoost && p.boostTimer <= 0 && p.boostCooldown <= 0 && p.boostCharge >= 12) {
      p.boostTimer = BOOST_DURATION_SEC;
      p.boostCooldown = BOOST_COOLDOWN_SEC;
      p.boostCharge = Math.max(0, p.boostCharge - 20);
      if (p.isPlayer && this.phase === 'racing') {
        this.sound.playBoost();
        this.triggerBanner('AFTERBURNER', 'emerald', 0.85);
      }
    }

    // Effortless flight kinematics: smooth turn curve & gentle auto-level pitch when stick released
    p.heading += steerX * phys.turnRate * 1.06 * dt;
    const targetBank = steerX * (phys.bankMax * 0.88);
    p.bank = THREE.MathUtils.damp(p.bank, targetBank, 10.5, dt);

    const targetPitch = Math.abs(pitchCmd) < 0.04 ? 0.012 : pitchCmd * 0.52;
    p.pitch = THREE.MathUtils.damp(p.pitch, targetPitch, 9.2, dt);

    const targetSpeed = (phys.cruiseSpeed * speedMult) + (p.boostTimer > 0 ? phys.boostBonus : 0);
    p.speed = THREE.MathUtils.damp(p.speed, targetSpeed, 4.0, dt);

    // Track previous position for swept collision checks against water & canyon ridges
    const prevX = p.x;
    const prevY = p.y;
    const prevZ = p.z;

    // Advance 3D aircraft along forward vector
    const cosPitch = Math.cos(p.pitch);
    const fx = -Math.sin(p.heading) * cosPitch;
    const fy = Math.sin(p.pitch);
    const fz = -Math.cos(p.heading) * cosPitch;

    p.x += fx * p.speed * dt;
    p.y += fy * p.speed * dt;
    p.z += fz * p.speed * dt;

    // Steady passive boost energy recharge while cooldown ticks cleanly
    if (this.phase === 'racing') {
      p.boostCharge = Math.min(100, p.boostCharge + dt * 9.0);
    }

    // Liquid/Hazard impact crash check matched to live surface waves (water, lava, acid, ice, cyber)
    const maxAlt = 105;
    const waveY = this.sampleWaveHeight(p.x, p.z, this.simTime);
    if (p.isPlayer && this.phase === 'racing' && !p.finished) {
      if (p.y <= waveY + 0.65) {
        p.y = Math.max(waveY, 0.25);
        const surf = BIOME_SPECS[this.settings.biome].surfaceType;
        const reason: Exclude<CrashReason, null> =
          surf === 'lava'
            ? 'lava'
            : surf === 'acid'
            ? 'acid'
            : surf === 'ice'
            ? 'ice'
            : surf === 'cyber'
            ? 'cyber'
            : 'water';
        this.triggerCrash(reason, p);
        return;
      }
      this.lowAltitudeWarning = p.y < waveY + 5.2;
    } else if (p.y < Math.max(3.8, waveY + 2.5)) {
      p.y = Math.max(3.8, waveY + 2.5);
      if (p.pitch < 0) p.pitch = THREE.MathUtils.damp(p.pitch, 0.14, 9, dt);
    }
    if (p.y > maxAlt) {
      p.y = maxAlt;
      if (p.pitch > 0) p.pitch = THREE.MathUtils.damp(p.pitch, -0.1, 8, dt);
    }

    // Swept canyon/mountain terrain collision & lookahead warning (AI stays clear above ridges)
    if (p.isPlayer && this.phase === 'racing' && !p.finished) {
      const steps = [0.33, 0.66, 1.0];
      for (const s of steps) {
        const sx = prevX + (p.x - prevX) * s;
        const sy = prevY + (p.y - prevY) * s;
        const sz = prevZ + (p.z - prevZ) * s;
        const groundY = this.track.sampleMountainHeightAt(sx, sz);
        if (sy <= groundY + 1.05 && groundY > 0.35) {
          p.x = sx;
          p.y = Math.max(groundY + 1.0, waveY + 0.6);
          p.z = sz;
          this.triggerCrash('mountain', p);
          return;
        }
      }
      const fwdX = -Math.sin(p.heading);
      const fwdZ = -Math.cos(p.heading);
      const ahead1 = this.track.sampleMountainHeightAt(p.x + fwdX * 18, p.z + fwdZ * 18);
      const ahead2 = this.track.sampleMountainHeightAt(p.x + fwdX * 38, p.z + fwdZ * 38);
      const maxAhead = Math.max(ahead1, ahead2);
      this.mountainWarning = maxAhead > 2.0 && p.y < maxAhead + 6.5;
    } else if (!p.isPlayer) {
      const aiGround = this.track.sampleMountainHeightAt(p.x, p.z);
      if (p.y < aiGround + 9) {
        p.y = aiGround + 9;
        if (p.pitch < 0) p.pitch = THREE.MathUtils.damp(p.pitch, 0.16, 8, dt);
      }
    }

    // Open-world outer airspace boundary check (no invisible side walls inside the map)
    if (p.isPlayer && this.phase === 'racing' && !p.finished) {
      const radial = Math.hypot(p.x, p.z);
      this.boundaryWarning = radial > this.track.boundaryRadius - 75;
      if (radial >= this.track.boundaryRadius) {
        this.triggerCrash('boundary', p);
        return;
      }
    }
    p.isSkimmingWater = p.y < waveY + 9.2;

    // Track peak speed for missions & modern aviation HUD G-force
    if (p.isPlayer) {
      const kmh = Math.round(p.speed * 3.6);
      if (kmh > this.peakSpeedKmhRun) {
        this.peakSpeedKmhRun = kmh;
        this.onProgressEvent?.({ type: 'speed', maxSpeedKmh: kmh });
      }
      const targetG = 1.0 + Math.abs(p.bank) * 3.8 + Math.max(0, p.pitch) * 2.1 + (p.boostTimer > 0 ? 0.9 : 0);
      this.gForceSmoothed = THREE.MathUtils.damp(this.gForceSmoothed, targetG, 6, dt);
    }

    // Track nearest course sample for progress, minimap, and gentle wrong-way hint (no corridor clamp!)
    const closest = this.track.findClosestSample(p.x, p.z, p.sampleIndex);
    p.sampleIndex = closest.index;
    p.trackT = closest.sample.t;

    // Only flag wrong-way while flying near the race course
    const dotFwd = (-Math.sin(p.heading)) * closest.sample.tangent.x + (-Math.cos(p.heading)) * closest.sample.tangent.z;
    p.wrongWay =
      this.phase === 'racing' &&
      !p.finished &&
      closest.distanceSq < 120 * 120 &&
      dotFwd < -0.45;

    // Check active ring pass (generous sphere radius so flying feels rewarding!)
    if (this.phase === 'racing' && !p.finished && ring) {
      const dx = p.x - ring.position.x;
      const dy = p.y - ring.position.y;
      const dz = p.z - ring.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const passRadius = ring.radius + 7.5;
      if (distSq < passRadius * passRadius) {
        if (ring.isBoost) {
          p.boostTimer = Math.max(p.boostTimer, 1.05);
          p.boostCharge = Math.min(100, p.boostCharge + 24);
          if (p.isPlayer) {
            this.coinsEarnedRun += 30;
            this.onProgressEvent?.({ type: 'ring', coins: 30 });
            this.sound.playBoost();
            this.triggerBanner('BOOST +30 COINS', 'gold', 0.95);
          }
        } else if (p.isPlayer) {
          this.coinsEarnedRun += 15;
          this.onProgressEvent?.({ type: 'ring', coins: 15 });
          this.sound.playDewdrop();
          this.triggerBanner('+15 COINS', 'emerald', 0.75);
        }

        // Burst celebratory ring particles
        if (p.isPlayer) {
          for (let k = 0; k < 12; k++) {
            this.spawnParticle(
              ring.position.x + (Math.random() - 0.5) * 6,
              ring.position.y + (Math.random() - 0.5) * 6,
              ring.position.z + (Math.random() - 0.5) * 6,
              (Math.random() - 0.5) * 14,
              (Math.random() - 0.5) * 14,
              (Math.random() - 0.5) * 14,
              1.4,
              0.55,
              ring.isBoost ? 0xfde047 : 0x6ef7b2
            );
          }
        }

        const totalRings = this.track.rings.length;
        p.nextRingIndex = (p.nextRingIndex + 1) % totalRings;

        // Crossed start/finish ring (index 0) completes lap!
        if (ring.index === 0) {
          const lapTime = this.elapsedMs - p.lapStartMs;
          p.lastLapMs = lapTime;
          if (p.bestLapMs === null || lapTime < p.bestLapMs) p.bestLapMs = lapTime;
          p.lapStartMs = this.elapsedMs;

          if (p.lap >= this.settings.laps) {
            p.finished = true;
            p.finishTimeMs = this.elapsedMs;
            if (p.isPlayer) this.handlePlayerFinished();
          } else {
            p.lap += 1;
            if (p.isPlayer) {
              const isFinal = p.lap === this.settings.laps;
              this.sound.playLap(isFinal);
              this.triggerBanner(isFinal ? 'FINAL LAP' : `LAP ${p.lap}`, isFinal ? 'amber' : 'gold', 1.6);
            }
          }
        }

        if (p.isPlayer && this.track) {
          this.track.setActiveRing(p.nextRingIndex);
        }
      }
    }

    // Collectible floating energy orbs
    for (const orb of this.track.orbs) {
      if (orb.collected) continue;
      const dx = p.x - orb.position.x;
      const dy = p.y - orb.position.y;
      const dz = p.z - orb.position.z;
      if (dx * dx + dy * dy + dz * dz < 64) {
        orb.collected = true;
        orb.respawnTimer = 8.0;
        orb.mesh.visible = false;
        p.boostCharge = Math.min(100, p.boostCharge + 28);
        p.dewdropsCollected += 1;
        if (p.isPlayer && this.phase === 'racing') {
          this.coinsEarnedRun += 5;
          this.onProgressEvent?.({ type: 'orb', coins: 5 });
          this.sound.playDewdrop();
        }
      }
    }

    // Accurate monotonic race progress for live standings
    const ringCount = this.track.rings.length;
    const prevRingIdx = (p.nextRingIndex - 1 + ringCount) % ringCount;
    const ringProgress = prevRingIdx / ringCount;
    const nextRing = this.track.rings[p.nextRingIndex];
    const distToNext = nextRing ? Math.hypot(p.x - nextRing.position.x, p.z - nextRing.position.z) : 0;
    const micro = Math.max(0, 1 - distToNext / 180) / ringCount;
    p.totalProgress = p.finished
      ? this.settings.laps + 2 + Math.max(0, 1 - (p.finishTimeMs ?? this.elapsedMs) * 0.000001)
      : (p.lap - 1) + ringProgress + micro;

    // Update 3D aircraft & upright world-space nameTag transforms
    p.rig.root.position.set(p.x, p.y, p.z);
    p.rig.root.rotation.order = 'YXZ';
    p.rig.root.rotation.set(p.pitch, p.heading, p.bank);
    p.rig.nameTag.position.set(p.x, Math.max(waveY + 4.2, p.y + 3.45), p.z);

    // Project world-space contact shadow cleanly flat onto water plane y = 0.55
    p.rig.contactShadow.position.set(p.x, 0.55, p.z);
    p.rig.contactShadow.rotation.set(-Math.PI / 2, p.heading, 0);
    const shMat = p.rig.contactShadow.material as THREE.MeshBasicMaterial;
    shMat.opacity = THREE.MathUtils.clamp(0.46 - p.y * 0.011, 0.06, 0.42);
    const shScale = 1.0 + p.y * 0.025;
    p.rig.contactShadow.scale.setScalar(shScale);

    // Modulate twin Mach-diamond afterburner cones
    const flameLen = p.boostTimer > 0 ? 1.85 + Math.sin(this.simTime * 46) * 0.35 : 0.72 + Math.sin(this.simTime * 28) * 0.1;
    p.rig.boostGlow.scale.set(
      p.boostTimer > 0 ? 1.18 : 0.85,
      p.boostTimer > 0 ? 1.18 : 0.85,
      flameLen
    );
    p.rig.boostGlow.children.forEach((child, idx) => {
      const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      const isCore = idx % 2 === 1;
      const targetOpacity = p.boostTimer > 0 ? (isCore ? 0.98 : 0.82) : isCore ? 0.58 : 0.28;
      m.opacity = THREE.MathUtils.damp(m.opacity, targetOpacity, 14, dt);
    });

    // Emit crisp wingtip vapor contrails & water-skim spray!
    if (this.phase === 'racing') {
      if (Math.abs(p.bank) > 0.28 || p.boostTimer > 0) {
        p.rig.wingtipLeft.getWorldPosition(_tipL);
        p.rig.wingtipRight.getWorldPosition(_tipR);
        const col = p.boostTimer > 0 ? 0x6ef7b2 : 0xeef7fc;
        this.spawnParticle(_tipL.x, _tipL.y, _tipL.z, 0, 0.3, 0, 0.65, 0.42, col);
        this.spawnParticle(_tipR.x, _tipR.y, _tipR.z, 0, 0.3, 0, 0.65, 0.42, col);
      }
      if (p.isSkimmingWater && Math.random() < 0.75) {
        this.spawnParticle(
          p.x + (Math.random() - 0.5) * 3.8,
          0.9,
          p.z + (Math.random() - 0.5) * 3.8,
          (Math.random() - 0.5) * 6,
          2.2 + Math.random() * 4.5,
          (Math.random() - 0.5) * 6,
          1.25,
          0.52,
          0xe6f8fc
        );
      }
    }
  }

  private handlePlayerFinished(): void {
    const player = this.planes[0];
    if (!player || player.finishTimeMs === null) return;

    const rankings = this.getRankedPlanes();
    const playerRank = rankings.findIndex((r) => r.isPlayer) + 1;
    this.sound.playFinish(playerRank === 1);

    const bestKey = getBestTimeKey(this.settings.track, this.settings.laps);
    const existing = loadBestTimes();
    const previousBestMs = typeof existing[bestKey] === 'number' ? existing[bestKey] : null;
    const newPersonalBest = saveBestTime(this.settings.track, this.settings.laps, player.finishTimeMs);

    const results: RacerResult[] = rankings.map((r, idx) => {
      const winnerTime = rankings[0].finishTimeMs;
      return {
        id: r.id,
        name: r.name,
        species: 'sunflower',
        accentHex: r.accentHex,
        isPlayer: r.isPlayer,
        position: idx + 1,
        finished: r.finished,
        finishTimeMs: r.finished ? r.finishTimeMs : null,
        bestLapMs: r.bestLapMs,
        gapMs:
          idx === 0 || r.finishTimeMs === null || winnerTime === null
            ? null
            : Math.max(0, r.finishTimeMs - winnerTime),
      };
    });

    const placementBonus = playerRank === 1 ? 220 : playerRank === 2 ? 160 : playerRank === 3 ? 130 : 100;
    const cleanBonus = this.crashedCountRun === 0 ? 50 : 0;
    const finishCoins = placementBonus + cleanBonus;
    this.coinsEarnedRun += finishCoins;
    this.onProgressEvent?.({
      type: 'finish',
      coins: finishCoins,
      won: playerRank === 1,
      zeroCrash: this.crashedCountRun === 0,
    });

    this.phase = 'finished';
    this.sound.updateEngine(0, false, false);
    this.onFinish({
      track: this.settings.track,
      biome: this.settings.biome,
      laps: this.settings.laps,
      difficulty: this.settings.difficulty,
      results,
      newPersonalBest,
      previousBestMs,
      coinsEarned: this.coinsEarnedRun,
      crashedCount: this.crashedCountRun,
    });
    this.emitHud();
  }

  private getRankedPlanes(): PlaneEntity[] {
    return [...this.planes].sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTimeMs ?? Infinity) - (b.finishTimeMs ?? Infinity);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
  }

  /** Matches vertex-shader wave height in shaders.ts so water crashes trigger exactly on the visible surface. */
  private sampleWaveHeight(x: number, z: number, t: number): number {
    let w =
      Math.sin(x * 0.082 + z * 0.064 + t * 1.38) * 0.68 +
      Math.sin(-x * 0.056 + z * 0.118 + t * 1.72) * 0.46 +
      Math.sin(x * 0.148 - z * 0.095 + t * 2.18) * 0.28 +
      Math.sin(-x * 0.205 - z * 0.152 + t * 2.86) * 0.16;
    if (this.settings.waterQuality === 'ultra') {
      w +=
        Math.sin(x * 0.32 + z * 0.21 + t * 3.55) * 0.09 +
        Math.sin(-x * 0.44 + z * 0.3 + t * 4.35) * 0.05;
    }
    return w;
  }

  private triggerCrash(reason: Exclude<CrashReason, null>, player: PlaneEntity): void {
    if (this.phase === 'crashed') return;
    this.phase = 'crashed';
    this.crashReason = reason;
    this.crashShake = 1.0;
    this.dangerPulse = 1.0;
    this.lowAltitudeWarning = false;
    this.mountainWarning = false;
    this.boundaryWarning = false;
    this.boundaryReturnTimer = reason === 'boundary' ? 2.2 : 0;
    this.crashedCountRun += 1;
    this.onProgressEvent?.({ type: 'crash' });
    this.resetInputs();
    this.sound.updateEngine(0, false, false);
    this.sound.playCrash(reason === 'water' || reason === 'acid' || reason === 'ice');
    player.rig.root.visible = false;
    player.rig.contactShadow.visible = false;
    player.rig.nameTag.visible = false;

    const count = 42;
    for (let k = 0; k < count; k++) {
      const col =
        reason === 'water'
          ? k % 3 === 0
            ? 0xf4fcff
            : k % 3 === 1
            ? 0x7dd3fc
            : 0xf97316
          : reason === 'acid'
          ? k % 3 === 0
            ? 0xd9ff73
            : k % 3 === 1
            ? 0x4eff36
            : 0xfacc15
          : reason === 'ice'
          ? k % 3 === 0
            ? 0xf0fbff
            : k % 3 === 1
            ? 0x67e8f9
            : 0x38bdf8
          : reason === 'cyber'
          ? k % 3 === 0
            ? 0x22d3ee
            : k % 3 === 1
            ? 0xf472b6
            : 0xffffff
          : reason === 'lava'
          ? k % 3 === 0
            ? 0xffe066
            : k % 3 === 1
            ? 0xff5514
            : 0xdc2626
          : k % 3 === 0
          ? 0xfef08a
          : k % 3 === 1
          ? 0xf97316
          : 0xef4444;
      this.spawnParticle(
        player.x + (Math.random() - 0.5) * 2.5,
        Math.max(0.8, player.y),
        player.z + (Math.random() - 0.5) * 2.5,
        (Math.random() - 0.5) * 38,
        4 + Math.random() * 26,
        (Math.random() - 0.5) * 38,
        1.8 + Math.random() * 1.4,
        0.65 + Math.random() * 0.45,
        col
      );
    }
    this.emitHud();
  }

  private updateParticles(dt: number): void {
    let dirty = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -200, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(this.simTime * 3 + i, this.simTime * 2, 0);
      _dummy.scale.setScalar(p.scale * ratio);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private alignSunLight(target: THREE.Vector3): void {
    this.gfx.alignSunLight(target);
  }

  private updateCamera(dt: number): void {
    const player = this.planes[0];
    if (!player) return;

    this.crashShake = Math.max(0, this.crashShake - dt * 1.6);
    const targetDanger =
      this.phase === 'crashed'
        ? 0.72
        : this.phase === 'racing' &&
          (this.lowAltitudeWarning || this.mountainWarning || this.boundaryWarning)
        ? 0.25 + Math.sin(this.simTime * 12) * 0.14
        : 0.0;
    this.dangerPulse = THREE.MathUtils.damp(this.dangerPulse, targetDanger, 8, dt);

    if (this.phase === 'title') {
      this.showcaseAngle += dt * 0.24;
      const r = 16.5;
      const tx = player.x + Math.sin(this.showcaseAngle + player.heading + 0.5) * r;
      const tz = player.z + Math.cos(this.showcaseAngle + player.heading + 0.5) * r;
      const ty = this.clampCameraY(tx, player.y + 3.8 + Math.sin(this.simTime * 0.4) * 1.1, tz);
      _camTargetPos.set(tx, ty, tz);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-4.5 * dt));
      this.camera.position.y = this.clampCameraY(
        this.camera.position.x,
        this.camera.position.y,
        this.camera.position.z
      );
      _camLookAt.set(player.x, player.y + 0.6, player.z);
      this.camera.lookAt(_camLookAt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 58, 4, dt);
      this.camera.updateProjectionMatrix();
      this.gfx.updatePostUniforms(this.simTime, 0, 0);
      this.alignSunLight(player.rig.root.position);
      return;
    }

    if (this.phase === 'crashed') {
      const shake = this.crashShake * 1.4;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y = this.clampCameraY(
        this.camera.position.x,
        this.camera.position.y + (Math.random() - 0.5) * shake,
        this.camera.position.z
      );
      this.camera.lookAt(player.x, Math.max(1, player.y), player.z);
      this.gfx.updatePostUniforms(this.simTime, 0.25 * this.crashShake, this.dangerPulse);
      this.alignSunLight(player.rig.root.position);
      return;
    }

    const fx = -Math.sin(player.heading);
    const fz = -Math.cos(player.heading);
    const speedRatio = THREE.MathUtils.clamp((player.speed - 25) / 40, 0, 1.3);

    let backDist = 14.5;
    let camHeight = 5.1;
    let lookAhead = 22;
    let targetFov = this.baseFov;

    if (this.settings.cameraMode === 'close') {
      backDist = 9.8;
      camHeight = 3.6;
      lookAhead = 26;
      targetFov = 70;
    } else if (this.settings.cameraMode === 'overhead') {
      backDist = 28;
      camHeight = 34;
      lookAhead = 12;
      targetFov = 54;
    }

    if (this.settings.fovDynamic) {
      targetFov += speedRatio * 9 + (player.boostTimer > 0 ? 8 : 0);
    }

    const isSlide = this.settings.controlMode === 'slide';
    const targetGlideX = isSlide ? this.joyX * 1.15 : -player.bank * 0.35;
    const targetGlideY = isSlide
      ? (this.settings.invertPitch ? -this.joyY : this.joyY) * 1.1
      : Math.sin(player.pitch) * 0.35;
    this.camGlideX = THREE.MathUtils.damp(this.camGlideX, targetGlideX, 9.5, dt);
    this.camGlideY = THREE.MathUtils.damp(this.camGlideY, targetGlideY, 9.5, dt);

    const rightX = Math.cos(player.heading);
    const rightZ = -Math.sin(player.heading);
    const camPanOffset = this.camGlideX * (isSlide ? 4.4 : 1.5);

    const targetX = player.x - fx * backDist - rightX * camPanOffset * 0.55;
    const targetZ = player.z - fz * backDist - rightZ * camPanOffset * 0.55;
    const targetY = this.clampCameraY(
      targetX,
      player.y + camHeight - this.camGlideY * (isSlide ? 1.8 : 0.6),
      targetZ
    );
    _camTargetPos.set(targetX, targetY, targetZ);
    const lambda = this.settings.cameraMode === 'overhead' ? 5.5 : 8.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, lambda, dt);
    this.camera.position.y = this.clampCameraY(
      this.camera.position.x,
      THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, lambda, dt),
      this.camera.position.z
    );
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, lambda, dt);

    _camLookAt.set(
      player.x + fx * lookAhead + rightX * (this.camGlideX * (isSlide ? 6.2 : 1.8)),
      player.y + 0.6 + Math.sin(player.pitch) * 10 + this.camGlideY * (isSlide ? 4.2 : 1.0),
      player.z + fz * lookAhead + rightZ * (this.camGlideX * (isSlide ? 6.2 : 1.8))
    );
    this.camera.lookAt(_camLookAt);

    if (this.settings.cameraMode !== 'overhead') {
      this.camera.rotation.z += player.bank * 0.22;
    }

    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    // Update radial speed motion blur + hazard danger vignette
    const targetBlur = this.settings.motionBlur
      ? THREE.MathUtils.clamp((player.boostTimer > 0 ? 1.0 : speedRatio * 0.35), 0, 1.1)
      : 0;
    this.currentBlur = THREE.MathUtils.damp(this.currentBlur, targetBlur, 7, dt);
    this.gfx.updatePostUniforms(this.simTime, this.currentBlur, this.dangerPulse);

    this.alignSunLight(player.rig.root.position);
  }

  private emitHud(): void {
    if (!this.track || this.planes.length === 0) return;
    const player = this.planes[0];
    const ranked = this.getRankedPlanes();
    const pos = ranked.findIndex((p) => p.isPlayer) + 1;

    this.onHudUpdate({
      phase: this.phase,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer - 0.25)),
      position: pos,
      totalRacers: this.planes.length,
      lap: Math.min(this.settings.laps, player.lap),
      totalLaps: this.settings.laps,
      ringIndex: player.nextRingIndex === 0 ? this.track.rings.length : player.nextRingIndex,
      totalRings: this.track.rings.length,
      elapsedMs: this.elapsedMs,
      currentLapMs: this.elapsedMs - player.lapStartMs,
      bestLapMs: player.bestLapMs,
      lastLapMs: player.lastLapMs,
      speed: Math.max(0, player.speed),
      maxSpeed: player.jetSpec.physics.maxBoostSpeed,
      altitude: Math.max(0, Math.round(player.y)),
      boostCharge: player.boostCharge,
      isBoosting: player.boostTimer > 0,
      boostCooldownSec: player.boostTimer > 0 ? 0 : player.boostCooldown,
      boostCooldownMaxSec: BOOST_COOLDOWN_SEC,
      coinsEarnedRun: this.coinsEarnedRun,
      fps: Math.round(this.fpsSmoothed),
      isSkimmingWater: player.isSkimmingWater,
      lowAltitudeWarning: this.phase === 'racing' && this.lowAltitudeWarning,
      mountainWarning: this.phase === 'racing' && this.mountainWarning,
      boundaryWarning: this.phase === 'racing' && this.boundaryWarning,
      gForce: this.gForceSmoothed,
      crashReason: this.crashReason,
      wrongWay: player.wrongWay,
      dewdropsCollected: player.dewdropsCollected,
      eventBanner: this.eventBanner,
      eventTone: this.eventTone,
      minimapPath: this.track.minimapPath,
      minimapStart: this.track.minimapStart,
      minimapDots: this.planes.map((r) => {
        const pt = this.track!.toMinimap(r.x, r.z);
        return {
          id: r.id,
          x: pt.x,
          y: pt.y,
          heading: r.heading,
          color: r.isPlayer ? '#facc15' : r.accentHex,
          isPlayer: r.isPlayer,
        };
      }),
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.gfx.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    if (rawDt > 0.001 && rawDt < 1.0) {
      const instantFps = Math.min(240, 1 / rawDt);
      this.fpsSmoothed = this.fpsSmoothed * 0.88 + instantFps * 0.12;
      this.gfx.reportFrameMs(rawDt * 1000);
    }
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.phase !== 'paused') {
      this.simTime += dt;

      if (this.phase === 'countdown') {
        this.countdownTimer -= dt;
        const cInt = Math.max(0, Math.ceil(this.countdownTimer - 0.25));
        if (cInt !== this.lastCountdownInt && cInt >= 0 && cInt <= 3) {
          this.lastCountdownInt = cInt;
          this.sound.playCountdown(cInt === 0);
        }
        if (this.countdownTimer <= 0) {
          this.phase = 'racing';
          this.triggerBanner('FLY!', 'emerald', 0.9);
        }
      } else if (this.phase === 'racing') {
        this.elapsedMs += dt * 1000;
      }

      if (this.eventBannerTimer > 0) {
        this.eventBannerTimer -= dt;
        if (this.eventBannerTimer <= 0) this.eventBanner = null;
      }

      if (this.track) {
        for (const orb of this.track.orbs) {
          if (orb.collected) {
            orb.respawnTimer -= dt;
            if (orb.respawnTimer <= 0) {
              orb.collected = false;
              orb.mesh.visible = true;
            }
          }
        }
        this.track.updateVisuals(this.simTime, this.planes[0]?.nextRingIndex ?? 1);
      }

      if (this.phase === 'racing' || this.phase === 'finished') {
        for (const p of this.planes) {
          this.stepPlanePhysics(p, dt);
        }
      } else if (this.phase === 'crashed') {
        if (this.crashReason === 'boundary' && this.boundaryReturnTimer > 0) {
          this.boundaryReturnTimer -= dt;
          if (this.boundaryReturnTimer <= 0) {
            this.returnToTitle();
            this.scheduleNextFrame();
            return;
          }
        }
        // Keep AI / remote peers flying past crash site cleanly
        for (let i = 1; i < this.planes.length; i++) {
          this.stepPlanePhysics(this.planes[i], dt);
        }
      } else {
        // Gentle hovering during title / countdown with world-space shadow flat on water
        for (const p of this.planes) {
          p.rig.bodyGroup.position.y = Math.sin(this.simTime * 2.2 + p.x * 0.1) * 0.32;
          p.rig.contactShadow.position.set(p.x, 0.55, p.z);
          p.rig.contactShadow.rotation.set(-Math.PI / 2, p.heading, 0);
        }
      }

      // Scale floating 3D Name Tags smoothly by camera distance so tags remain legible
      for (const p of this.planes) {
        if (!p.rig.root.visible) continue;
        const dist = this.camera.position.distanceTo(p.rig.root.position);
        const s = THREE.MathUtils.clamp(dist * 0.11, 5.2, 20.0);
        p.rig.nameTag.scale.set(s, s * 0.25, 1);
        p.rig.nameTag.position.y = THREE.MathUtils.clamp(2.8 + dist * 0.015, 2.9, 6.2);
      }

      this.updateParticles(dt);

      this.updateCamera(dt);
      this.env?.update(dt, this.simTime, this.camera.position);

      const player = this.planes[0];
      if (player) {
        this.sound.updateEngine(
          Math.min(1, Math.max(0, (player.speed - 20) / 48)),
          player.boostTimer > 0,
          this.phase === 'racing'
        );
      }
    }

    this.gfx.render(this.env?.waterMesh ?? null, this.env?.waterMat ?? null);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.06) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
    window.removeEventListener('blur', this.blurHandler);
    document.removeEventListener('visibilitychange', this.visibilityChangeHandler);
    this.gfx.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.gfx.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestoredHandler);
    this.clearWorld();
    this.shadowTex.dispose();
    this.jetSkinMaps.map.dispose();
    this.jetSkinMaps.roughnessMap.dispose();
    this.jetSkinMaps.bumpMap.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.sound.dispose();
    this.gfx.dispose();
  }
}
