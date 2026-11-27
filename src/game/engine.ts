import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HorrorAudioEngine } from './audio';
import { buildSwtcCampus, CampusWorldRefs, WorldInteractable } from './campusBuilder';
import {
  CAMPUS_BOUNDS,
  CHALK_CIRCLES,
  EVENTS,
  EXIT_GATE_POS,
  getEventById,
  PLAYER_SPAWN,
  RANDOM_SCARE_EVENTS,
} from './data';
import {
  applyRuleBreakPenalty,
  detectCurrentZone,
  DOUBLE_BELL_WINDOW_SECONDS,
  evaluateDoubleBellOutcome,
  evaluateGhostEncounterTick,
  GHOST_HIDE_WINDOW_SECONDS,
  GHOST_VARIANT_LABELS,
  getUnlockedRuleIdsForEvent,
  getWatcherPhaseForHour,
  isAuthenticRadioMessage,
  isInsideAnyChalkCircle,
  pickRandomGhostVariant,
  resolveExitAttempt,
  resolvePlayerCollisions,
} from './rules';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  ActivePuzzleId,
  CheckpointSnapshot,
  EndingType,
  EvidenceId,
  GameScreenState,
  GameSettings,
  GhostVariant,
  HudSnapshot,
  RadioMessage,
  StampId,
} from './types';

// Pre-allocated scratch objects to guarantee zero GC in the render loop
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SwtcGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private world: CampusWorldRefs;
  private audio = new HorrorAudioEngine();
  private isSoftwareGl: boolean;

  // Lights
  private hemiLight: THREE.HemisphereLight;
  private moonLight: THREE.DirectionalLight;
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;

  // Pooled floating night mist particles
  private dustMesh: THREE.InstancedMesh;
  private dustPositions: Float32Array;
  private dustCount = 90;

  // Game Loop & Timing
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsedTotal = 0;
  private playElapsedSeconds = 0;
  private lastHudEmit = 0;
  private hitstopTimer = 0;

  // Player Physics & Camera Rig
  private playerX = PLAYER_SPAWN.x;
  private playerZ = PLAYER_SPAWN.z;
  private playerYaw = PLAYER_SPAWN.yaw;
  private playerPitch = -0.03;
  private bobDistance = 0;
  private footstepAccum = 0;
  private cameraTrauma = 0;
  private scareFlash = 0;
  private blackoutTimer = 0;

  // Input State
  private keysHeld = new Set<string>();
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;

  // Game State
  private screen: GameScreenState = 'title';
  private currentEventId = 1;
  private hourNum = 18;
  private hourLabel = '18:00';
  private sanity = 100;
  private battery = 100;
  private stamina = 100;
  private flashlightOn = true;
  private hasKit = false;
  private stamps = new Set<StampId>();
  private evidence = new Set<EvidenceId>();
  private discoveredRules = new Set<number>([1, 11, 12]);
  private workshopSolved = new Set<number>();
  private canteenCards = new Set<number>();
  private activePuzzle: ActivePuzzleId = null;
  private notebookOpen = false;
  private exitConfirmed = false;
  private ritualPlaced = false;
  private curseReleased = false;
  private ending: EndingType | null = null;
  private endingStats: HudSnapshot['endingStats'] = null;
  private rulesBrokenCount = 0;
  private checkpoint: CheckpointSnapshot | null = null;

  // Event & Horror Systems
  private bellActive = false;
  private bellTimeLeft = 0;
  private bellCooldown = 28;
  private event02BellDone = false;
  private event11ChaseActive = false;
  private event11EnteredField = false;
  private randomScareCooldown = 42;
  private hazardCooldown = 0;
  private watcherX = 92;
  private watcherZ = 158;
  private watcherVisible = true;
  private watcherLookTimer = 0;

  // Periodic Roaming Uniformed Ghost Encounters (Teacher + 3 Students, 10s hide-in-light mechanic)
  private ghostEncounterActive = false;
  private ghostEncounterTimeLeft = 0;
  private ghostSafeHold = 0;
  private ghostCooldown = 15;
  private activeGhostVariant: GhostVariant = 'teacher';
  private ghostX = 92;
  private ghostZ = 186;

  // HUD Messaging
  private radioMessage: RadioMessage | null = null;
  private radioTimeout = 0;
  private bannerAlert: { text: string; tone: 'danger' | 'info' | 'success' } | null = null;
  private bannerTimeout = 0;
  private currentPrompt: WorldInteractable | null = null;

  // Settings & Callbacks
  private settings: GameSettings = {
    muted: false,
    reduceFlash: false,
    scareVolume: 0.8,
    mouseSensitivity: 1.0,
  };
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onToggleNotebook?: () => void;
  private onRequestPause?: () => void;

  // Bound event listeners for clean disposal
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundVisibility: () => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: () => void;
  private boundPointerLockChange: () => void;
  private boundResize: () => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onHudUpdate: (snapshot: HudSnapshot) => void;
      onToggleNotebook?: () => void;
      onRequestPause?: () => void;
    },
  ) {
    this.container = container;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onToggleNotebook = callbacks.onToggleNotebook;
    this.onRequestPause = callbacks.onRequestPause;

    this.isSoftwareGl = detectSoftwareWebGL();

    // Renderer configured per Three.js & Software-WebGL skill standards
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // Scene with near-pitch-black midnight fog so unlit zones require the flashlight or streetlamps
    this.scene = new THREE.Scene();
    const nightBg = new THREE.Color(0x020306);
    this.scene.background = nightBg;
    this.scene.fog = new THREE.FogExp2(0x020306, 0.0155);

    // Mandatory Studio PMREM Environment Map (kept ultra-dim for true pitch-dark night horror)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.025;
    pmrem.dispose();

    // Camera (far plane 520m to frame the full 168-rai estate & distant streetlamps)
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(66, aspect, 0.1, 520);
    this.camera.rotation.order = 'YXZ';

    // Ultra-Dark Night Lighting Rig (without flashlight & away from streetlamps, world is nearly pitch black!)
    this.hemiLight = new THREE.HemisphereLight(0x162038, 0x050608, 0.06);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight(0x3b4d70, 0.08);
    this.moonLight.position.set(-90, 140, 85);
    if (!this.isSoftwareGl) {
      this.moonLight.castShadow = true;
      this.moonLight.shadow.mapSize.set(1024, 1024);
      this.moonLight.shadow.camera.near = 10;
      this.moonLight.shadow.camera.far = 420;
      const d = 160;
      this.moonLight.shadow.camera.left = -d;
      this.moonLight.shadow.camera.right = d;
      this.moonLight.shadow.camera.top = d;
      this.moonLight.shadow.camera.bottom = -d;
      this.moonLight.shadow.bias = -0.0005;
      this.moonLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.moonLight);

    // Player Handheld Flashlight (high-contrast tungsten beam cutting through pitch darkness)
    this.flashlight = new THREE.SpotLight(0xfff0d4, 135, 62, Math.PI / 5.4, 0.56, 1.5);
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight, this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Build Procedural Textures & SWTC 3D Campus (168 Rai)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.world = buildSwtcCampus(this.scene, this.textures, maxAniso, this.isSoftwareGl);

    // Pooled Floating Atmospheric Night Dust / Mist Motes (InstancedMesh, zero GC)
    const dustGeo = new THREE.SphereGeometry(0.09, 5, 5);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xd8c8b0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, this.dustCount);
    this.dustMesh.frustumCulled = false;
    this.dustPositions = new Float32Array(this.dustCount * 3);
    for (let i = 0; i < this.dustCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 380;
      this.dustPositions[i * 3 + 1] = 0.8 + Math.random() * 11;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 440;
    }
    this.scene.add(this.dustMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind input listeners
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.clearHeldInputs.bind(this);
    this.boundVisibility = () => {
      if (document.hidden) this.clearHeldInputs();
    };
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = () => {
      this.isDraggingLook = false;
    };
    this.boundPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
      this.emitHudSnapshot(true);
    };
    this.boundResize = this.handleResize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibility);
    window.addEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    window.addEventListener('resize', this.boundResize);

    this.saveCheckpoint();
    this.lastTime = performance.now();
    this.emitHudSnapshot(true);
    this.tick();
  }

  // =========================================================================
  // PUBLIC API FOR REACT SHELL
  // =========================================================================

  public startNewGame(spawnOverride?: { x: number; z: number; yaw: number }): void {
    this.audio.unlock();
    this.audio.setAmbientPaused(false);
    this.resetRunState();
    if (spawnOverride) {
      this.playerX = spawnOverride.x;
      this.playerZ = spawnOverride.z;
      this.playerYaw = spawnOverride.yaw;
      this.camera.position.set(this.playerX, 1.65, this.playerZ);
    }
    this.screen = 'playing';
    this.clearHeldInputs();
    document.body.dataset.state = 'playing';
    this.pushRadio(
      'SWTC-00',
      'SWTC-00 อย่ากลับไปเอารถอีก เก็บสมุดกฎ ไฟฉาย และวิทยุบนโต๊ะป้อมยามด้านหน้าซ้าย แล้วไปที่โดมหน้าเสาธง',
    );
    this.pushBanner('18:00 น. · Event 01: รถคันสุดท้าย — เก็บอุปกรณ์ที่โต๊ะป้อมยาม', 'info');
    this.emitHudSnapshot(true);
  }

  public setPaused(paused: boolean): void {
    if (this.screen === 'title' || this.screen === 'gameover') return;
    this.screen = paused ? 'paused' : 'playing';
    document.body.dataset.state = this.screen;
    this.audio.setAmbientPaused(paused);
    if (paused) {
      this.clearHeldInputs();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
    this.emitHudSnapshot(true);
  }

  public returnToTitle(): void {
    this.screen = 'title';
    document.body.dataset.state = 'title';
    this.activePuzzle = null;
    this.clearHeldInputs();
    this.audio.setAmbientPaused(true);
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.emitHudSnapshot(true);
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.audio.setMuted(this.settings.muted);
    this.audio.setScareVolume(this.settings.scareVolume);
  }

  public toggleMute(): boolean {
    this.settings.muted = !this.settings.muted;
    this.audio.setMuted(this.settings.muted);
    return this.settings.muted;
  }

  public setNotebookOpen(open: boolean): void {
    this.notebookOpen = open;
    if (open) {
      this.clearHeldInputs();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public closePuzzle(): void {
    this.activePuzzle = null;
    this.clearHeldInputs();
    this.emitHudSnapshot(true);
  }

  public reloadLatestCheckpoint(): void {
    if (!this.checkpoint) {
      this.startNewGame();
      return;
    }
    this.restoreCheckpoint(this.checkpoint);
    this.screen = 'playing';
    document.body.dataset.state = 'playing';
    this.audio.setAmbientPaused(false);
    this.pushBanner('กลับสู่จุดบันทึก Checkpoint ล่าสุดแล้ว', 'info');
    this.emitHudSnapshot(true);
  }

  /**
   * Called by PuzzleModal when the player completes a puzzle or triggers a rule break inside a puzzle!
   */
  public resolvePuzzleAction(action: {
    puzzleId: ActivePuzzleId;
    success: boolean;
    ruleBreakId?: number;
    ruleBreakMessage?: string;
    curseReleased?: boolean;
  }): void {
    if (!action.success) {
      if (action.ruleBreakId) {
        this.triggerRuleBreak(
          action.ruleBreakId,
          action.ruleBreakMessage ?? `ฝ่าฝืนกฎข้อ ${String(action.ruleBreakId).padStart(2, '0')}! สติลดลง 25%`,
        );
      }
      return;
    }

    const pid = action.puzzleId;
    this.activePuzzle = null;
    this.clearHeldInputs();

    if (pid === 'EVENT_03_LIBRARY') {
      this.evidence.add('NOTEBOOK');
      this.audio.playPickup();
      this.pushBanner('ได้รหัสตู้เอกสาร + เบาะแสลับ 1: สมุดบันทึกคืนก่อน!', 'success');
      this.advanceToEvent(4);
    } else if (pid === 'EVENT_04_ADMIN') {
      this.stamps.add('DISCIPLINE');
      this.audio.playStampEarned();
      this.pushBanner('ได้รับตรา DISCIPLINE / วินัย + บันทึก Checkpoint!', 'success');
      this.advanceToEvent(5);
      this.saveCheckpoint();
    } else if (pid === 'EVENT_05_TERMINAL') {
      this.stamps.add('INNOVATION');
      this.audio.playStampEarned();
      this.pushBanner('ได้รับตรา INNOVATION / นวัตกรรม + บันทึก Checkpoint!', 'success');
      this.advanceToEvent(6);
      this.saveCheckpoint();
    } else if (pid === 'EVENT_06_BREAKER') {
      this.audio.playPickup();
      this.pushBanner('คืนแสงสว่างฉุกเฉินแล้ว! มุ่งหน้าสู่กลุ่มแผนกช่าง', 'success');
      this.advanceToEvent(7);
    } else if (
      pid === 'EVENT_07_CONSTRUCTION' ||
      pid === 'EVENT_07_WELDING' ||
      pid === 'EVENT_07_MACHINING'
    ) {
      const idx = pid === 'EVENT_07_CONSTRUCTION' ? 1 : pid === 'EVENT_07_WELDING' ? 2 : 3;
      this.workshopSolved.add(idx);
      this.audio.playPickup();
      if (this.workshopSolved.size >= 3) {
        this.stamps.add('SKILL');
        this.audio.playStampEarned();
        this.pushBanner('ทำภารกิจทั้ง 3 แผนกครบ! ได้รับตรา SKILL / ทักษะ + Checkpoint!', 'success');
        this.advanceToEvent(8);
        this.saveCheckpoint();
      } else {
        this.pushBanner(`สำเร็จโต๊ะปริศนาแผนกช่าง (${this.workshopSolved.size}/3)`, 'success');
      }
    } else if (pid === 'EVENT_09_LOCKERS') {
      this.stamps.add('VOLUNTEER');
      this.evidence.add('PHOTO');
      this.audio.playStampEarned();
      this.pushBanner('ได้รับตรา VOLUNTEER / จิตอาสา + เบาะแสลับ 2: ภาพคืนเดิม + Checkpoint!', 'success');
      this.advanceToEvent(10);
      this.saveCheckpoint();
    } else if (pid === 'EVENT_12_RITUAL') {
      this.ritualPlaced = true;
      if (action.curseReleased && this.evidence.size >= 3) {
        this.curseReleased = true;
      }
      // GDD Page 12 Pseudocode: OnFinalRitualComplete AND Stamps == 4 -> AllowClockToReach(06:00) & Confirm Exit
      this.hourNum = 6;
      this.hourLabel = '06:00';
      this.exitConfirmed = true;
      this.audio.playStampEarned();
      this.pushRadio(
        'SWTC-00',
        this.curseReleased
          ? 'SWTC-00: 06:00 น. แล้ว... บทคลายคำสาปสมบูรณ์ วิญญาณกำลังเลือนหาย ออกประตูได้แล้ว!'
          : 'SWTC-00: 06:00 น. แล้ว คำสาปสงบลงชั่วคราว เดินออกประตูทางออกได้เลย!',
      );
      this.pushBanner('06:00 น. · SWTC-00 ยืนยันแล้ว! เดินออกที่ประตูทางออกได้เลย', 'success');
    }

    this.emitHudSnapshot(true);
  }

  public triggerInteractFromUi(): void {
    if (this.screen === 'playing' && !this.activePuzzle) {
      this.performInteract();
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibility);
    window.removeEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    window.removeEventListener('resize', this.boundResize);

    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    this.audio.dispose();
    this.textures.dispose();
    this.world.disposables.geometries.forEach((g) => g.dispose());
    this.world.disposables.materials.forEach((m) => m.dispose());
    this.dustMesh.geometry.dispose();
    (this.dustMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // =========================================================================
  // INTERNAL STATE & EVENT PROGRESSION
  // =========================================================================

  private resetRunState(): void {
    this.playerX = PLAYER_SPAWN.x;
    this.playerZ = PLAYER_SPAWN.z;
    this.playerYaw = PLAYER_SPAWN.yaw;
    this.playerPitch = -0.03;
    this.playElapsedSeconds = 0;
    this.currentEventId = 1;
    this.hourNum = 18;
    this.hourLabel = '18:00';
    this.sanity = 100;
    this.battery = 100;
    this.stamina = 100;
    this.flashlightOn = true;
    this.hasKit = false;
    this.stamps.clear();
    this.evidence.clear();
    this.discoveredRules = new Set([1, 11, 12]);
    this.workshopSolved.clear();
    this.canteenCards.clear();
    this.activePuzzle = null;
    this.exitConfirmed = false;
    this.ritualPlaced = false;
    this.curseReleased = false;
    this.ending = null;
    this.endingStats = null;
    this.rulesBrokenCount = 0;
    this.bellActive = false;
    this.bellTimeLeft = 0;
    this.bellCooldown = 36;
    this.event02BellDone = false;
    this.event11ChaseActive = false;
    this.event11EnteredField = false;
    this.randomScareCooldown = 45;
    this.cameraTrauma = 0;
    this.scareFlash = 0;
    this.blackoutTimer = 0;
    this.watcherX = 92;
    this.watcherZ = 158;
    this.ghostEncounterActive = false;
    this.ghostEncounterTimeLeft = 0;
    this.ghostSafeHold = 0;
    this.ghostCooldown = 14 + Math.random() * 6;
    this.hideAllRoamingGhosts();
    this.world.canteenCardMeshes.forEach((m) => {
      m.visible = true;
    });
    this.saveCheckpoint();
  }

  private hideAllRoamingGhosts(): void {
    (Object.keys(this.world.roamingGhosts) as GhostVariant[]).forEach((k) => {
      this.world.roamingGhosts[k].visible = false;
    });
  }

  private saveCheckpoint(): void {
    this.checkpoint = {
      eventId: this.currentEventId,
      hourNum: this.hourNum,
      hourLabel: this.hourLabel,
      playerPos: { x: this.playerX, z: this.playerZ },
      playerYaw: this.playerYaw,
      stamps: Array.from(this.stamps),
      evidence: Array.from(this.evidence),
      discoveredRules: Array.from(this.discoveredRules),
      hasKit: this.hasKit,
      workshopProgress: Array.from(this.workshopSolved),
      canteenCards: Array.from(this.canteenCards),
      ritualPlaced: this.ritualPlaced,
      curseReleased: this.curseReleased,
    };
  }

  private restoreCheckpoint(cp: CheckpointSnapshot): void {
    this.currentEventId = cp.eventId;
    this.hourNum = cp.hourNum;
    this.hourLabel = cp.hourLabel;
    this.playerX = cp.playerPos.x;
    this.playerZ = cp.playerPos.z;
    this.playerYaw = cp.playerYaw;
    this.sanity = 100;
    this.battery = Math.max(this.battery, 65);
    this.stamina = 100;
    this.stamps = new Set(cp.stamps);
    this.evidence = new Set(cp.evidence);
    this.discoveredRules = new Set(cp.discoveredRules);
    this.hasKit = cp.hasKit;
    this.workshopSolved = new Set(cp.workshopProgress);
    this.canteenCards = new Set(cp.canteenCards);
    this.ritualPlaced = cp.ritualPlaced;
    this.curseReleased = cp.curseReleased;
    this.bellActive = false;
    this.bellTimeLeft = 0;
    this.ghostEncounterActive = false;
    this.ghostEncounterTimeLeft = 0;
    this.ghostSafeHold = 0;
    this.ghostCooldown = 18;
    this.hideAllRoamingGhosts();
    this.activePuzzle = null;
    this.world.canteenCardMeshes.forEach((m, idx) => {
      m.visible = !this.canteenCards.has(idx);
    });
  }

  private advanceToEvent(nextId: number): void {
    const ev = getEventById(nextId);
    this.currentEventId = ev.id;
    this.hourNum = ev.hourNum;
    this.hourLabel = ev.hourLabel;
    getUnlockedRuleIdsForEvent(ev.id).forEach((r) => this.discoveredRules.add(r));

    // Deliver Event intro radio / atmospheric cue
    if (ev.id === 2) {
      this.pushRadio(
        'เสียงประกาศลำโพง',
        'นักศึกษาคนสุดท้าย กรุณาเข้าประจำแถวของตนเอง — (คำเตือนกฎข้อ 02: ห้ามเข้าแถวหลัง 18:00 น.!)',
      );
    } else if (ev.id === 5) {
      this.pushRadio('SWTC-00', 'SWTC-00 ใช้เครื่องที่เวลาตรงกับนาฬิกาของคุณเท่านั้น (22:00 น.)');
    } else if (ev.id === 6) {
      this.blackoutTimer = 1.4;
      this.pushRadio('SWTC-00', 'SWTC-00 เปิดไฟในแผงปริศนาจำลองที่ตึกอุตสาหกรรม อย่าจับเครื่องที่ทำงานเอง');
    } else if (ev.id === 10) {
      this.audio.playWhistle(3);
      this.pushRadio(
        'เสียงนกหวีดสามครั้ง',
        'คนสุดท้ายเข้าวงได้แล้ว... — (กฎข้อ 09: ได้ยินนกหวีดสามครั้ง ห้ามก้าวเข้าวงเชือกกลางโดมชมพูฯ!)',
      );
    } else if (ev.id === 11) {
      this.saveCheckpoint();
      this.pushRadio(
        'SWTC-00',
        'SWTC-00 ผ่านสนามบอลกลับป้อมยามให้เร็วที่สุด ห้ามเตะลูกบอล และรีบวิ่งหลบใต้แสงเสาไฟเมื่อกริ่งดังสองครั้ง!',
      );
    } else if (ev.id === 12) {
      this.event11ChaseActive = false;
      this.bellActive = false;
      this.pushRadio(
        'SWTC-00',
        'SWTC-00 รอให้ถึงหกโมง แล้วฟังคำยืนยันจากผม! อย่าหลงเชื่อแสงรุ่งเช้าปลอม วางตราทั้ง 4 ที่โต๊ะป้อมยามก่อน',
      );
    } else {
      this.pushRadio(ev.quoteSpeaker, ev.quoteText);
    }
  }

  private triggerRuleBreak(ruleId: number, message: string, pushTo?: { x: number; z: number }): void {
    this.rulesBrokenCount += 1;
    this.audio.playScareSting();
    this.cameraTrauma = 1.0;
    this.hitstopTimer = 0.06;
    this.scareFlash = this.settings.reduceFlash ? 0.25 : 1.0;
    this.blackoutTimer = this.settings.reduceFlash ? 0.3 : 0.85;

    const { nextSanity, triggeredCheckpointReset } = applyRuleBreakPenalty(this.sanity);
    this.sanity = nextSanity;

    if (pushTo) {
      this.playerX = pushTo.x;
      this.playerZ = pushTo.z;
    }

    if (triggeredCheckpointReset) {
      this.pushBanner('สติเหลือ 0%! ความมืดกลืนกินคุณ — กำลังย้อนกลับสู่ Checkpoint ล่าสุด', 'danger');
      if (this.checkpoint) {
        this.restoreCheckpoint(this.checkpoint);
      } else {
        this.sanity = 100;
      }
    } else {
      this.pushBanner(`${message} (สติ -25% · เหลือ ${this.sanity}%)`, 'danger');
    }

    // Rule 04–09 Watcher reaction: Watcher patrols near the violation
    if (this.hourNum >= 0 && this.hourNum < 4) {
      this.watcherX = this.playerX + (Math.random() > 0.5 ? 11 : -11);
      this.watcherZ = this.playerZ - 11;
    }

    this.emitHudSnapshot(true);
  }

  private triggerDoubleBell(): void {
    if (this.bellActive || this.activePuzzle || this.screen !== 'playing' || this.currentEventId === 1) return;
    this.bellActive = true;
    this.bellTimeLeft = DOUBLE_BELL_WINDOW_SECONDS;
    this.audio.playSchoolBell(2);
    this.pushBanner('กริ่งดังขึ้นสองครั้ง! รีบวิ่งหลบใต้แสงเสาไฟภายใน 8 วินาที!', 'danger');
    this.emitHudSnapshot(true);
  }

  private triggerEnding(type: EndingType): void {
    this.ending = type;
    this.screen = 'gameover';
    document.body.dataset.state = 'gameover';
    this.activePuzzle = null;
    this.clearHeldInputs();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.audio.setAmbientPaused(true);
    this.audio.playEndingChord(type !== 'BAD');
    this.endingStats = {
      elapsedSeconds: Math.round(this.playElapsedSeconds),
      rulesBroken: this.rulesBrokenCount,
      stampsCount: this.stamps.size,
      evidenceCount: this.evidence.size,
      endingType: type,
    };
    this.emitHudSnapshot(true);
  }

  private pushRadio(sender: string, text: string): void {
    const authentic = isAuthenticRadioMessage(text);
    this.audio.playRadioSquelch(authentic);
    this.radioMessage = {
      id: `${Date.now()}-${Math.random()}`,
      sender,
      text,
      isAuthentic: authentic,
      timestamp: Date.now(),
    };
    this.radioTimeout = 8.5;
  }

  private pushBanner(text: string, tone: 'danger' | 'info' | 'success'): void {
    this.bannerAlert = { text, tone };
    this.bannerTimeout = 5.5;
  }

  // =========================================================================
  // INTERACTIONS (All 12 Events + Traps + Exit Gate)
  // =========================================================================

  private performInteract(): void {
    const target = this.currentPrompt;
    if (!target) return;

    this.audio.unlock();
    const id = target.id;

    // Main Exit Gate (Rule 12)
    if (id === 'main_exit_gate') {
      if (this.currentEventId === 1) {
        // Tutorial: no penalty, just scraping sound & warning per GDD Page 5
        this.audio.playKnock(3);
        this.pushBanner('ประตูถูกล็อกจากด้านนอก! มีเสียงขูดดังขึ้น — เก็บสมุดกฎที่ป้อมยามก่อน', 'info');
        return;
      }
      if (this.currentEventId < 12) {
        this.audio.playKnock(3);
        this.pushBanner('ประตูล็อกแน่น ต้องรวบรวมตราให้ครบทั้ง 4 ดวงและรอจนถึง 06:00 น.', 'danger');
        return;
      }
      // Event 12 Exit Attempt (GDD Page 12 Pseudocode!)
      const outcome = resolveExitAttempt({
        hourNum: this.hourNum,
        exitConfirmed: this.exitConfirmed,
        stamps: Array.from(this.stamps),
        evidence: Array.from(this.evidence),
        curseReleased: this.curseReleased,
      });
      this.triggerEnding(outcome);
      return;
    }

    // Event 01 & Event 12: Guard House Desk
    if (id === 'guard_desk') {
      if (this.currentEventId === 1) {
        this.hasKit = true;
        this.flashlightOn = true;
        this.battery = 100;
        this.audio.playPickup();
        this.pushBanner('เก็บไฟฉาย วิทยุ สมุดกฎ และแผนที่แล้ว! ปลดล็อก Event 02', 'success');
        this.advanceToEvent(2);
        this.saveCheckpoint();
        this.emitHudSnapshot(true);
      } else if (this.currentEventId === 12) {
        if (this.ritualPlaced) {
          this.pushBanner('วางตราครบแล้ว และ SWTC-00 ยืนยันแล้ว — เดินออกไปที่ประตูทางออกได้เลย!', 'success');
        } else {
          this.openPuzzle('EVENT_12_RITUAL');
        }
      }
      return;
    }

    // Event 02: Clue paper on Flagpole Dome edge
    if (id === 'event02_clue_paper' && this.currentEventId === 2) {
      this.audio.playPickup();
      if (!this.event02BellDone) {
        this.event02BellDone = true;
        this.triggerDoubleBell();
        this.pushBanner('เก็บสมุดเบาะแสแล้ว! กริ่งดังสองครั้ง รีบวิ่งหลบใต้แสงเสาไฟภายใน 8 วินาที!', 'danger');
      }
      this.advanceToEvent(3);
      return;
    }

    // Event 03: Library Desk
    if (id === 'event03_library_desk' && this.currentEventId === 3) {
      this.openPuzzle('EVENT_03_LIBRARY');
      return;
    }

    // Event 04: Admin Cabinet & Trap Door
    if (id === 'event04_admin_cabinet' && this.currentEventId === 4) {
      this.openPuzzle('EVENT_04_ADMIN');
      return;
    }
    if (id === 'trap_handprint_door') {
      this.triggerRuleBreak(
        4,
        'ฝ่าฝืนกฎข้อ 04! คุณเปิดประตูที่มีรอยมือสีดำ เสียงกรีดร้องดังก้องและทางเดินวนซ้ำ!',
        { x: -96, z: 72 },
      );
      return;
    }

    // Event 05: Commerce Terminal
    if (id === 'event05_terminal_desk' && this.currentEventId === 5) {
      this.openPuzzle('EVENT_05_TERMINAL');
      return;
    }

    // Event 06: Industrial Breaker Panel & Self-Running Machine Trap
    if (id === 'event06_breaker_panel' && this.currentEventId === 6) {
      this.openPuzzle('EVENT_06_BREAKER');
      return;
    }
    if (id === 'trap_running_machine') {
      this.triggerRuleBreak(
        7,
        'ฝ่าฝืนกฎข้อ 07! คุณสัมผัสเครื่องจักรที่ทำงานเอง ผีช่างไร้หน้าปรากฏขึ้นตรงหน้า!',
        { x: 108, z: 4 },
      );
      return;
    }

    // Event 07: 3 Workshop Puzzle Tables
    if (id === 'event07_station_construction' && this.currentEventId === 7) {
      if (this.workshopSolved.has(1)) {
        this.pushBanner('ทำภารกิจแผนกก่อสร้างเสร็จสิ้นแล้ว', 'info');
      } else {
        this.openPuzzle('EVENT_07_CONSTRUCTION');
      }
      return;
    }
    if (id === 'event07_station_welding' && this.currentEventId === 7) {
      if (this.workshopSolved.has(2)) {
        this.pushBanner('ทำภารกิจแผนกโลหการเสร็จสิ้นแล้ว', 'info');
      } else {
        this.openPuzzle('EVENT_07_WELDING');
      }
      return;
    }
    if (id === 'event07_station_machining' && this.currentEventId === 7) {
      if (this.workshopSolved.has(3)) {
        this.pushBanner('ทำภารกิจแผนกช่างกลโรงงานเสร็จสิ้นแล้ว', 'info');
      } else {
        this.openPuzzle('EVENT_07_MACHINING');
      }
      return;
    }

    // Event 08: 3 Canteen Activity Cards
    if (id.startsWith('event08_card_') && this.currentEventId === 8) {
      const idx = Number(id.replace('event08_card_', ''));
      if (!this.canteenCards.has(idx)) {
        this.canteenCards.add(idx);
        const mesh = this.world.canteenCardMeshes.get(idx);
        if (mesh) mesh.visible = false;
        this.audio.playPickup();
        if (this.canteenCards.size >= 3) {
          this.pushBanner('เก็บบัตรกิจกรรมครบ 3 ใบแล้ว! นำไปที่อาคารพัสดุ/ตึกองค์การ', 'success');
          this.advanceToEvent(9);
        } else {
          this.pushBanner(`เก็บบัตรกิจกรรมแล้ว (${this.canteenCards.size}/3) — อย่าขึ้นเวที!`, 'success');
        }
        this.emitHudSnapshot(true);
      }
      return;
    }

    // Event 09: Supply Building Lockers
    if (id === 'event09_supply_lockers' && this.currentEventId === 9) {
      this.audio.playKnock(3);
      this.openPuzzle('EVENT_09_LOCKERS');
      return;
    }

    // Event 10: Video Player at Chompoo Phantip Dome Edge
    if (id === 'event10_video_player' && this.currentEventId === 10) {
      this.evidence.add('VIDEO');
      this.audio.playStampEarned();
      this.pushBanner(
        'พบเบาะแสลับ 3: วิดีโอคืนก่อน! ความจริงถูกเปิดเผยแล้ว — รีบผ่านสนามบอลกลับป้อมยาม!',
        'success',
      );
      this.advanceToEvent(11);
      this.emitHudSnapshot(true);
      return;
    }

    // Event 11: Soccer Ball Trap (Rule 10)
    if (id === 'trap_soccer_ball' && this.currentEventId === 11) {
      this.event11ChaseActive = true;
      this.watcherX = 138;
      this.watcherZ = 104;
      this.triggerRuleBreak(
        10,
        'ฝ่าฝืนกฎข้อ 10! คุณเตะลูกบอลคืนให้เงาในความมืด The Watcher พุ่งไล่ล่าคุณทันที!',
      );
      return;
    }
  }

  private openPuzzle(pid: ActivePuzzleId): void {
    this.activePuzzle = pid;
    this.clearHeldInputs();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.emitHudSnapshot(true);
  }

  // =========================================================================
  // INPUT HANDLERS
  // =========================================================================

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    const code = e.code;
    const keyLower = e.key.toLowerCase();

    if (this.screen === 'paused') {
      if (code === 'KeyP' || keyLower === 'p' || code === 'Escape') {
        e.preventDefault();
        this.setPaused(false);
      }
      return;
    }

    if (this.screen === 'playing') {
      if (code === 'KeyP' || keyLower === 'p' || code === 'Escape') {
        e.preventDefault();
        if (this.activePuzzle) {
          this.closePuzzle();
        } else if (this.notebookOpen) {
          this.notebookOpen = false;
          this.onRequestPause?.();
        } else {
          this.setPaused(true);
        }
        return;
      }
      if (code === 'Tab' || code === 'KeyB' || keyLower === 'b') {
        e.preventDefault();
        if (!this.activePuzzle) {
          this.notebookOpen = !this.notebookOpen;
          if (this.notebookOpen) {
            if (document.pointerLockElement) document.exitPointerLock?.();
            this.clearHeldInputs();
          }
          this.onToggleNotebook?.();
        }
        return;
      }
      if (this.activePuzzle || this.notebookOpen) return;

      if (code === 'KeyF' || keyLower === 'f') {
        this.audio.unlock();
        if (this.battery > 0) {
          this.flashlightOn = !this.flashlightOn;
          this.audio.playFlashlightClick();
          this.emitHudSnapshot(true);
        }
        return;
      }
      if (code === 'KeyE' || keyLower === 'e' || code === 'Space') {
        if (this.currentPrompt) {
          e.preventDefault();
          this.performInteract();
          return;
        }
      }
    }

    this.keysHeld.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private clearHeldInputs(): void {
    this.keysHeld.clear();
    this.isDraggingLook = false;
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.screen !== 'playing' || this.activePuzzle) return;
    this.audio.unlock();
    if (e.button === 0) {
      this.isDraggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      // Request PointerLock on canvas click (gracefully ignored if blocked in iframe/headless)
      if (!this.pointerLocked && this.renderer.domElement.requestPointerLock) {
        try {
          const p = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          // Fallback drag-to-look stays active
        }
      }
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.screen !== 'playing' || this.activePuzzle) return;
    const sens = 0.0022 * this.settings.mouseSensitivity;
    if (this.pointerLocked) {
      this.playerYaw -= e.movementX * sens;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - e.movementY * sens, -1.05, 1.05);
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.playerYaw -= dx * sens * 1.4;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens * 1.4, -1.05, 1.05);
    }
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // =========================================================================
  // MAIN SIMULATION & RENDER LOOP (GPU rAF + Software-WebGL afterDraw)
  // =========================================================================

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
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

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
    this.lastTime = now;
    // Clamp per-step dt <= 0.05s for anti-tunneling; on software WebGL sub-step up to 0.20s so motion stays real-time
    const totalDt = Math.min(rawDt, this.isSoftwareGl ? 0.2 : 0.05);
    const subSteps = totalDt > 0.05 ? Math.ceil(totalDt / 0.05) : 1;
    const dt = totalDt / subSteps;
    this.elapsedTotal += totalDt;

    for (let s = 0; s < subSteps; s++) {
      // Decay screen FX & hitstop in real dt
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.5);
      this.scareFlash = Math.max(0, this.scareFlash - dt * 2.2);
      this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else if (this.screen === 'title') {
        this.updateTitleCamera(dt);
      } else if (this.screen === 'playing') {
        this.updateGameplay(dt, now);
      }
    }

    this.updateAmbientWorldMotion(totalDt);
    this.renderer.render(this.scene, this.camera);

    // Throttled HUD updates <= 10Hz
    if (now - this.lastHudEmit >= 110) {
      this.emitHudSnapshot(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateTitleCamera(_dt: number): void {
    // Atmospheric Live World Camera Tour along SWTC main entrance spine framing Guard House, Parking Dome, Streetlamp & The Watcher
    const t = this.elapsedTotal * 0.14;
    const camX = 92 + Math.sin(t) * 9.5;
    const camZ = 212 + Math.cos(t * 0.7) * 5.5;
    const camY = 3.8 + Math.sin(t * 0.9) * 0.65;
    this.camera.position.set(camX, camY, camZ);
    _lookTarget.set(90, 2.4, 158);
    this.camera.lookAt(_lookTarget);

    this.flashlight.position.copy(this.camera.position);
    this.flashlightTarget.position.set(90, 1.5, 166);
    this.flashlight.intensity = 72;

    // The Watcher stands ominously down the main entrance avenue, while the bloodstained Teacher Ghost looms under the nearby streetlamp edge
    this.world.watcherGroup.visible = true;
    this.world.watcherGroup.position.set(92, 0, 158);
    this.world.watcherGroup.rotation.y = Math.atan2(camX - 92, camZ - 158);

    this.hideAllRoamingGhosts();
    const titleTeacher = this.world.roamingGhosts.teacher;
    titleTeacher.visible = true;
    titleTeacher.position.set(96.4, 0, 194.2);
    titleTeacher.rotation.y = Math.atan2(camX - 96.4, camZ - 194.2);
  }

  private updateGameplay(dt: number, nowMs: number): void {
    this.playElapsedSeconds += dt;

    // Timers for HUD messages
    if (this.radioTimeout > 0) {
      this.radioTimeout -= dt;
      if (this.radioTimeout <= 0) this.radioMessage = null;
    }
    if (this.bannerTimeout > 0) {
      this.bannerTimeout -= dt;
      if (this.bannerTimeout <= 0) this.bannerAlert = null;
    }
    if (this.hazardCooldown > 0) {
      this.hazardCooldown -= dt;
    }

    // 1. Movement & Keyboard Look (disabled while puzzle modal or notebook is open)
    let moveSpeed = 0;
    let isSprinting = false;

    if (!this.activePuzzle && !this.notebookOpen) {
      const turnSpeed = 2.05;
      if (this.keysHeld.has('KeyQ') || this.keysHeld.has('ArrowLeft')) {
        this.playerYaw += turnSpeed * dt;
      }
      if (this.keysHeld.has('KeyR') || this.keysHeld.has('ArrowRight')) {
        this.playerYaw -= turnSpeed * dt;
      }

      const forwardInput =
        (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
        (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
      const strafeInput =
        (this.keysHeld.has('KeyD') ? 1 : 0) - (this.keysHeld.has('KeyA') ? 1 : 0);

      const wantsSprint = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
      isSprinting = wantsSprint && (forwardInput !== 0 || strafeInput !== 0) && this.stamina > 6;

      if (isSprinting) {
        this.stamina = Math.max(0, this.stamina - dt * 15);
      } else {
        this.stamina = Math.min(100, this.stamina + dt * 19);
      }

      // Brisk outdoor traversal calibrated for realistic 168-rai grounds & 8s Double Bell reach
      const maxSpeed = isSprinting ? 14.5 : 8.4;
      if (forwardInput !== 0 || strafeInput !== 0) {
        _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
        _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
        _tmpVec
          .set(0, 0, 0)
          .addScaledVector(_forward, forwardInput)
          .addScaledVector(_right, strafeInput)
          .normalize();

        const nextX = this.playerX + _tmpVec.x * maxSpeed * dt;
        const nextZ = this.playerZ + _tmpVec.z * maxSpeed * dt;
        const resolved = resolvePlayerCollisions(
          { x: nextX, z: nextZ },
          0.62,
          this.world.colliders,
          CAMPUS_BOUNDS,
        );
        const stepDist = Math.hypot(resolved.x - this.playerX, resolved.z - this.playerZ);
        this.playerX = resolved.x;
        this.playerZ = resolved.z;
        moveSpeed = stepDist / dt;
        this.bobDistance += stepDist;
        this.footstepAccum += stepDist;

        const stepInterval = isSprinting ? 2.1 : 1.75;
        if (this.footstepAccum >= stepInterval) {
          this.footstepAccum = 0;
          this.audio.playFootstep(isSprinting);
        }
      }
    }

    // 2. Flashlight Battery (gentle drain when on, auto-recharges slightly inside Chalk Safe Circles)
    const inSafe = isInsideAnyChalkCircle({ x: this.playerX, z: this.playerZ });
    if (this.flashlightOn && this.hasKit) {
      this.battery = Math.max(5, this.battery - dt * 0.45);
    }
    if (inSafe) {
      this.battery = Math.min(100, this.battery + dt * 6.5);
    }

    // 3. First-Person Camera Rig with Head-Bob & Trauma Shake
    const bobOffset = moveSpeed > 0.3 ? Math.sin(this.bobDistance * 3.1) * 0.065 : 0;
    const shakeAmt = this.cameraTrauma * this.cameraTrauma * 0.14;
    const shakeX = (Math.random() - 0.5) * shakeAmt;
    const shakeY = (Math.random() - 0.5) * shakeAmt;

    this.camera.position.set(this.playerX, 1.66 + bobOffset, this.playerZ);
    this.camera.rotation.y = this.playerYaw + shakeX;
    this.camera.rotation.x = this.playerPitch + shakeY;
    this.camera.rotation.z = shakeX * 0.4;

    // Flashlight follows camera smoothly
    _forward.set(0, 0, -1).applyEuler(this.camera.rotation);
    this.flashlight.position.set(this.playerX, 1.54 + bobOffset, this.playerZ);
    this.flashlightTarget.position.copy(this.flashlight.position).addScaledVector(_forward, 12);
    const flicker =
      this.blackoutTimer > 0
        ? 0
        : this.bellActive && Math.sin(this.elapsedTotal * 32) > 0.72
          ? 24
          : 135;
    this.flashlight.intensity = this.flashlightOn ? flicker * (0.45 + 0.55 * (this.battery / 100)) : 0;

    // 4. Hazard Zones Check (Rule 02 Assembly Slot, Rule 06 Canteen Stage, Rule 09 Scout Rope Circle)
    if (this.hazardCooldown <= 0 && !this.activePuzzle) {
      for (const hz of this.world.hazards) {
        if (hz.eventId !== this.currentEventId) continue;
        if (
          Math.abs(this.playerX - hz.centerX) <= hz.halfW &&
          Math.abs(this.playerZ - hz.centerZ) <= hz.halfD
        ) {
          this.hazardCooldown = 3.5;
          this.triggerRuleBreak(hz.ruleId, hz.message, { x: hz.safePushX, z: hz.safePushZ });
          break;
        }
      }
    }

    // 5. Event 11 Football Field Chase Trigger & Escape Check (168-rai satellite coordinates)
    if (this.currentEventId === 11) {
      const distToBall = Math.hypot(this.playerX - 128, this.playerZ - 124);
      if (!this.event11EnteredField && distToBall < 34) {
        this.event11EnteredField = true;
        this.pushRadio(
          'เสียงเด็กจากความมืด',
          'พี่ครับ... เตะบอลคืนให้ผมหน่อย — (ห้ามเตะบอล! รีบวิ่งหนีกลับป้อมยาม!)',
        );
        window.setTimeout(() => {
          if (this.currentEventId === 11 && this.screen === 'playing') {
            this.event11ChaseActive = true;
            this.triggerDoubleBell();
          }
        }, 2600);
      }
      // Reaching Guard House zone completes Event 11 -> Unlocks Event 12!
      const distToGuard = Math.hypot(this.playerX - 90, this.playerZ - 200);
      if (this.event11EnteredField && distToGuard < 16) {
        this.pushBanner('รอดจากการไล่ล่าถึงป้อมยามแล้ว! ปลดล็อก Event 12: รุ่งเช้าของคนตาย', 'success');
        this.advanceToEvent(12);
        this.saveCheckpoint();
      }
    }

    // 6. Double Bell Timer (Rule 01 — 8 seconds to reach Chalk Star Circle)
    if (this.bellActive) {
      this.bellTimeLeft -= dt;
      if (this.bellTimeLeft <= 0) {
        this.bellActive = false;
        this.bellTimeLeft = 0;
        const { survived } = evaluateDoubleBellOutcome({
          playerPos: { x: this.playerX, z: this.playerZ },
        });
        if (survived) {
          this.audio.playPickup();
          this.pushBanner('เสียงกริ่งสิ้นสุดลงแล้ว — คุณปลอดภัยใต้แสงเสาไฟ!', 'success');
        } else {
          this.triggerRuleBreak(
            1,
            'ฝ่าฝืนกฎข้อ 01! คุณวิ่งหลบใต้แสงเสาไฟไม่ทันเวลา 8 วินาที!',
          );
        }
      }
    } else if (this.currentEventId >= 3 && this.currentEventId <= 11 && !this.activePuzzle) {
      this.bellCooldown -= dt;
      if (this.bellCooldown <= 0) {
        this.bellCooldown = this.currentEventId === 11 ? 18 : 52 + Math.random() * 25;
        this.triggerDoubleBell();
      }
    }

    // 7. Random Atmospheric Events (R01–R10) — never penalize!
    if (!this.activePuzzle && !this.bellActive && !this.ghostEncounterActive && this.currentEventId >= 2 && this.currentEventId <= 11) {
      this.randomScareCooldown -= dt;
      if (this.randomScareCooldown <= 0) {
        this.randomScareCooldown = 48 + Math.random() * 42;
        this.triggerRandomAtmosphericScare();
      }
    }

    // 7B. Periodic Random Uniformed Ghost Sightings (Teacher + 3 Students -> 10s to hide under streetlamp light!)
    this.updateRoamingGhost(dt, inSafe);

    // 8. Update The Watcher 5-Phase AI (GDD Page 11)
    this.updateWatcherAI(dt, inSafe, nowMs);

    // 9. Update Nearest Valid Interactable Prompt
    this.updateNearestInteractable();

    // 10. Event 12 False Sunrise Lighting & Open Gate Animation
    this.updateEvent12Atmosphere(dt);
  }

  private spawnRoamingGhost(): void {
    const variant = pickRandomGhostVariant();
    this.activeGhostVariant = variant;

    // Spawn 13..18m in front of the player's current facing angle (outside colliders & outside safe light circles)
    const dirX = -Math.sin(this.playerYaw);
    const dirZ = -Math.cos(this.playerYaw);
    const dist = 13 + Math.random() * 5;
    const sideOffset = (Math.random() - 0.5) * 4.5;
    const rightX = Math.cos(this.playerYaw);
    const rightZ = -Math.sin(this.playerYaw);
    let gx = this.playerX + dirX * dist + rightX * sideOffset;
    let gz = this.playerZ + dirZ * dist + rightZ * sideOffset;

    const resolved = resolvePlayerCollisions(
      { x: gx, z: gz },
      0.7,
      this.world.colliders,
      CAMPUS_BOUNDS,
    );
    gx = resolved.x;
    gz = resolved.z;

    // Keep ghost spawning outside streetlamp light pools so it emerges from the darkness
    if (isInsideAnyChalkCircle({ x: gx, z: gz })) {
      gx += dirX * 8;
      gz += dirZ * 8;
    }

    this.ghostX = gx;
    this.ghostZ = gz;
    this.ghostEncounterActive = true;
    this.ghostEncounterTimeLeft = GHOST_HIDE_WINDOW_SECONDS;
    this.ghostSafeHold = 0;

    this.hideAllRoamingGhosts();
    const gMesh = this.world.roamingGhosts[variant];
    gMesh.visible = true;
    gMesh.position.set(this.ghostX, 0, this.ghostZ);
    gMesh.rotation.y = Math.atan2(this.playerX - this.ghostX, this.playerZ - this.ghostZ);

    this.audio.playAmbientEffect('shadow');
    if (!this.settings.reduceFlash) {
      this.scareFlash = Math.max(this.scareFlash, 0.36);
    }
    this.cameraTrauma = Math.max(this.cameraTrauma, 0.28);
    this.emitHudSnapshot(true);
  }

  private updateRoamingGhost(dt: number, inSafeLight: boolean): void {
    if (this.ghostEncounterActive) {
      const gMesh = this.world.roamingGhosts[this.activeGhostVariant];
      const dx = this.playerX - this.ghostX;
      const dz = this.playerZ - this.ghostZ;
      const dist = Math.hypot(dx, dz);

      // Drift eerily toward the player, halting respectfully outside streetlamp light if player is sheltered
      if (dist > (inSafeLight ? 9.0 : 2.2) && dist > 0.1) {
        const stalkSpeed = inSafeLight ? 1.1 : 2.35;
        const nx = this.ghostX + (dx / dist) * stalkSpeed * dt;
        const nz = this.ghostZ + (dz / dist) * stalkSpeed * dt;
        if (!isInsideAnyChalkCircle({ x: nx, z: nz })) {
          this.ghostX = nx;
          this.ghostZ = nz;
        }
      }
      gMesh.visible = true;
      gMesh.position.set(this.ghostX, 0, this.ghostZ);
      gMesh.rotation.y = Math.atan2(dx, dz);
      gMesh.rotation.z = Math.sin(this.elapsedTotal * 3.8) * 0.045;

      const tick = evaluateGhostEncounterTick({
        timeLeft: this.ghostEncounterTimeLeft,
        safeHold: this.ghostSafeHold,
        dt,
        inSafeLight,
      });
      this.ghostEncounterTimeLeft = tick.nextTimeLeft;
      this.ghostSafeHold = tick.nextSafeHold;

      if (tick.status === 'vanished_safe') {
        this.ghostEncounterActive = false;
        this.hideAllRoamingGhosts();
        this.ghostCooldown = 24 + Math.random() * 18;
        this.audio.playPickup();
        this.pushBanner('ปลอดภัยใต้แสงไฟแล้ว — ผีเลือนหายไปในความมืด!', 'success');
        this.emitHudSnapshot(true);
      } else if (tick.status === 'caught') {
        this.ghostEncounterActive = false;
        this.hideAllRoamingGhosts();
        this.ghostCooldown = 26 + Math.random() * 16;
        this.triggerRuleBreak(
          1,
          `หลบเข้าแสงไฟไม่ทันใน 10 วินาที! ${GHOST_VARIANT_LABELS[this.activeGhostVariant]} เข้าจู่โจมคุณ!`,
        );
      }
      return;
    }

    // Periodic random spawn timer (paused during puzzles, Double Bell, or Event 12 finale)
    if (!this.activePuzzle && !this.bellActive && this.currentEventId <= 11) {
      this.ghostCooldown -= dt;
      if (this.ghostCooldown <= 0) {
        this.spawnRoamingGhost();
      }
    }
  }

  private updateWatcherAI(dt: number, playerInSafeCircle: boolean, nowMs: number): void {
    const phase = getWatcherPhaseForHour(this.hourNum, this.currentEventId);
    const dx = this.playerX - this.watcherX;
    const dz = this.playerZ - this.watcherZ;
    const dist = Math.hypot(dx, dz);

    if (phase === 'CHASE' && this.currentEventId === 11 && this.event11ChaseActive) {
      this.watcherVisible = true;
      if (playerInSafeCircle) {
        // Retreats when player stands inside Chalk Star Safe Circle!
        if (dist < 28 && dist > 0.1) {
          this.watcherX -= (dx / dist) * 8.5 * dt;
          this.watcherZ -= (dz / dist) * 8.5 * dt;
        }
      } else {
        // Active chase scaled for 168-rai sprint speed!
        const chaseSpeed = 10.6;
        if (dist > 1.6) {
          this.watcherX += (dx / dist) * chaseSpeed * dt;
          this.watcherZ += (dz / dist) * chaseSpeed * dt;
        } else if (this.hazardCooldown <= 0) {
          this.hazardCooldown = 3.5;
          this.triggerRuleBreak(
            1,
            'The Watcher ตามคุณทัน! รีบวิ่งหนีเข้าหลบใต้แสงเสาไฟ!',
            { x: 108, z: 124 },
          );
          this.watcherX = 162;
          this.watcherZ = 112;
        }
      }
    } else if (phase === 'STALKING') {
      this.watcherVisible = true;
      if (dist > 34) {
        this.watcherX += (dx / dist) * 4.5 * dt;
        this.watcherZ += (dz / dist) * 4.5 * dt;
      } else if (dist < 18) {
        this.watcherX -= (dx / dist) * 5.0 * dt;
        this.watcherZ -= (dz / dist) * 5.0 * dt;
      }
    } else if (phase === 'PATROL_VIOLATION') {
      this.watcherVisible = true;
      const angle = this.elapsedTotal * 0.12;
      const tx = Math.cos(angle) * 78;
      const tz = Math.sin(angle) * 88;
      this.watcherX = THREE.MathUtils.damp(this.watcherX, tx, 0.8, dt);
      this.watcherZ = THREE.MathUtils.damp(this.watcherZ, tz, 0.8, dt);
    } else {
      this.watcherLookTimer += dt;
      this.watcherVisible = Math.sin(this.watcherLookTimer * 0.25) > -0.45 && dist > 22;
      if (!this.watcherVisible && dist < 22) {
        this.watcherX = this.playerX > 0 ? -72 : 84;
        this.watcherZ = this.playerZ > 0 ? -64 : 112;
      }
    }

    this.world.watcherGroup.visible = this.watcherVisible;
    this.world.watcherGroup.position.set(this.watcherX, 0, this.watcherZ);
    this.world.watcherGroup.rotation.y = Math.atan2(dx, dz);

    // Heartbeat intensity scales with Watcher proximity, Double Bell, Roaming Ghost, or low sanity
    let heartIntensity = 0;
    if (this.bellActive || this.ghostEncounterActive) heartIntensity = Math.max(heartIntensity, 0.88);
    if (this.watcherVisible && dist < 20) {
      heartIntensity = Math.max(heartIntensity, THREE.MathUtils.clamp(1 - dist / 20, 0, 1));
    }
    if (this.sanity <= 50) heartIntensity = Math.max(heartIntensity, 0.55);
    this.audio.tickHeartbeat(nowMs, heartIntensity);
  }

  private triggerRandomAtmosphericScare(): void {
    const pick = RANDOM_SCARE_EVENTS[Math.floor(Math.random() * RANDOM_SCARE_EVENTS.length)];
    if (pick.sfx === 'singleBell') {
      // R02: Single fake bell (NOT double bell — do not penalize!)
      this.audio.playSchoolBell(1);
      this.pushBanner('เสียงกริ่งดังเพียงหนึ่งครั้ง... (กริ่งหลอก — กฎข้อ 01 ใช้เฉพาะกริ่งสองครั้ง)', 'info');
    } else if (pick.sfx === 'knock') {
      this.audio.playKnock(3);
    } else if (pick.sfx === 'whistle') {
      this.audio.playWhistle(1);
    } else if (pick.sfx === 'fakeRadio' && pick.radioText) {
      this.pushRadio('สัญญาณแทรกซ้อน ???', pick.radioText);
    } else if (pick.sfx === 'engine' || pick.sfx === 'chair' || pick.sfx === 'pages' || pick.sfx === 'ball') {
      this.audio.playAmbientEffect(pick.sfx);
    }
  }

  private updateNearestInteractable(): void {
    let best: WorldInteractable | null = null;
    let bestDist = Infinity;

    for (const item of this.world.interactables) {
      if (item.activeEvents.length > 0 && !item.activeEvents.includes(this.currentEventId)) {
        continue;
      }
      // Skip already collected canteen cards
      if (item.id.startsWith('event08_card_')) {
        const idx = Number(item.id.replace('event08_card_', ''));
        if (this.canteenCards.has(idx)) continue;
      }
      const d = Math.hypot(this.playerX - item.position.x, this.playerZ - item.position.z);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    this.currentPrompt = best;
  }

  private updateEvent12Atmosphere(dt: number): void {
    const isEv12 = this.currentEventId === 12;
    // Gate swings open eerily in Event 12 (tempting early exit at 05:00!)
    const targetGateAngle = isEv12 ? 1.35 : 0;
    this.world.gateLeftDoor.rotation.y = THREE.MathUtils.damp(
      this.world.gateLeftDoor.rotation.y,
      -targetGateAngle,
      2.2,
      dt,
    );
    this.world.gateRightDoor.rotation.y = THREE.MathUtils.damp(
      this.world.gateRightDoor.rotation.y,
      targetGateAngle,
      2.2,
      dt,
    );

    const glowMat = this.world.falseSunriseGlow.material as THREE.MeshBasicMaterial;
    const targetOpacity = isEv12 ? (this.exitConfirmed ? 0.62 : 0.36) : 0;
    glowMat.opacity = THREE.MathUtils.damp(glowMat.opacity, targetOpacity, 1.8, dt);
    if (this.exitConfirmed) {
      glowMat.color.setHex(0xffe8b8);
      this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 1.1, 1.2, dt);
    } else if (isEv12) {
      glowMat.color.setHex(0xd8a89a); // Unnatural pale false dawn
      this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 0.35, 1.2, dt);
    } else {
      this.hemiLight.intensity = THREE.MathUtils.damp(
        this.hemiLight.intensity,
        this.blackoutTimer > 0 ? 0.01 : 0.06,
        4.0,
        dt,
      );
    }
  }

  private updateAmbientWorldMotion(dt: number): void {
    // 1. Update pooled floating mist particles (zero allocation)
    for (let i = 0; i < this.dustCount; i++) {
      const idx = i * 3;
      this.dustPositions[idx + 1] += Math.sin(this.elapsedTotal * 0.7 + i) * 0.08 * dt;
      this.dustPositions[idx] += Math.cos(this.elapsedTotal * 0.3 + i * 0.5) * 0.18 * dt;
      _pos.set(this.dustPositions[idx], this.dustPositions[idx + 1], this.dustPositions[idx + 2]);
      _mat4.compose(_pos, _quat, _scale);
      this.dustMesh.setMatrixAt(i, _mat4);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;

    // 2. Spin the self-running forbidden workshop machine spindle (Rule 07)
    if (this.world.spinningMachinePart) {
      this.world.spinningMachinePart.rotation.x += dt * 7.5;
    }

    // 3. Position the subtle amber wayfinding beacon on the active event's target
    const ev = getEventById(this.currentEventId);
    const targetPos = this.exitConfirmed ? EXIT_GATE_POS : ev.targetPos;
    this.world.beaconMesh.visible = this.screen === 'playing';
    this.world.beaconMesh.position.set(targetPos.x, 0, targetPos.z);
    this.world.beaconMesh.rotation.y += dt * 1.1;

    // 4. Dynamically assign the 5 pooled PointLights to the 5 nearest safe streetlamps
    //    so EVERY working streetlamp genuinely illuminates its pool while unlit zones stay pitch dark!
    const refX = this.screen === 'title' ? this.camera.position.x : this.playerX;
    const refZ = this.screen === 'title' ? this.camera.position.z : this.playerZ;
    const lampCount = this.world.streetLights.length;
    if (lampCount > 0) {
      const nearest = CHALK_CIRCLES.map((c) => ({
        c,
        d2: (c.x - refX) * (c.x - refX) + (c.z - refZ) * (c.z - refZ),
      }))
        .sort((a, b) => a.d2 - b.d2)
        .slice(0, lampCount);
      const lampIntensity = this.blackoutTimer > 0 ? 10 : this.bellActive ? 68 : 54;
      for (let i = 0; i < nearest.length; i++) {
        const pl = this.world.streetLights[i];
        pl.position.set(nearest[i].c.x, 7.2, nearest[i].c.z);
        pl.intensity = lampIntensity;
      }
    }

    // 5. Gently pulse streetlamp light pools & shafts during Double Bell OR Roaming Ghost warning
    const urgentLight = this.bellActive || this.ghostEncounterActive;
    const poolPulse = urgentLight ? 0.72 + 0.28 * Math.sin(this.elapsedTotal * 10) : 0.85;
    if (this.world.chalkRingMeshes.length > 0) {
      const m = this.world.chalkRingMeshes[0].material as THREE.MeshBasicMaterial;
      m.opacity = poolPulse;
    }
    if (this.world.lightConeMeshes.length > 0) {
      const cm = this.world.lightConeMeshes[0].material as THREE.MeshBasicMaterial;
      cm.opacity = urgentLight ? 0.11 + 0.05 * Math.sin(this.elapsedTotal * 10) : 0.085;
    }

    // 6. Subtle eerie swaying on uniformed shadow NPCs
    const sway = Math.sin(this.elapsedTotal * 1.3) * 0.03;
    for (const s of this.world.assemblyShadows) s.rotation.z = sway;
    for (const s of this.world.scoutShadows) s.rotation.z = -sway;
  }

  private emitHudSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 100) return;
    this.lastHudEmit = now;

    const ev = getEventById(this.currentEventId);
    const zone = detectCurrentZone({ x: this.playerX, z: this.playerZ });
    const inSafe = isInsideAnyChalkCircle({ x: this.playerX, z: this.playerZ });
    const watcherDistance = Math.round(Math.hypot(this.playerX - this.watcherX, this.playerZ - this.watcherZ));

    const objectiveText =
      this.currentEventId === 12 && this.exitConfirmed
        ? '06:00 น. · SWTC-00 ยืนยันแล้ว! เดินออกไปที่ประตูทางออกวิทยาลัย'
        : ev.objectiveText;

    let activeTarget = this.exitConfirmed ? EXIT_GATE_POS : ev.targetPos;
    if (this.currentEventId === 7 && this.workshopSolved.size < 3) {
      const stations: { idx: number; x: number; z: number }[] = [
        { idx: 1, x: 148, z: -149 },
        { idx: 2, x: 118, z: -105 },
        { idx: 3, x: 172, z: -105 },
      ].filter((s) => !this.workshopSolved.has(s.idx));
      if (stations.length > 0) {
        stations.sort(
          (a, b) =>
            Math.hypot(a.x - this.playerX, a.z - this.playerZ) -
            Math.hypot(b.x - this.playerX, b.z - this.playerZ),
        );
        activeTarget = { x: stations[0].x, z: stations[0].z };
      }
    } else if (this.currentEventId === 8 && this.canteenCards.size < 3) {
      const cards: { idx: number; x: number; z: number }[] = [
        { idx: 1, x: 134, z: -90 },
        { idx: 2, x: 158, z: -78 },
        { idx: 3, x: 182, z: -84 },
      ].filter((c) => !this.canteenCards.has(c.idx));
      if (cards.length > 0) {
        cards.sort(
          (a, b) =>
            Math.hypot(a.x - this.playerX, a.z - this.playerZ) -
            Math.hypot(b.x - this.playerX, b.z - this.playerZ),
        );
        activeTarget = { x: cards[0].x, z: cards[0].z };
      }
    }

    const objectiveDistance = Math.round(
      Math.hypot(this.playerX - activeTarget.x, this.playerZ - activeTarget.z),
    );

    const snapshot: HudSnapshot = {
      screen: this.screen,
      currentEventId: this.currentEventId,
      hourLabel: this.hourLabel,
      hourNum: this.hourNum,
      zoneName: `${zone.code} · ${zone.name}`,
      sanity: Math.round(this.sanity),
      battery: Math.round(this.battery),
      stamina: Math.round(this.stamina),
      flashlightOn: this.flashlightOn,
      hasKit: this.hasKit,
      stamps: Array.from(this.stamps),
      evidence: Array.from(this.evidence),
      discoveredRules: Array.from(this.discoveredRules).sort((a, b) => a - b),
      objectiveText,
      eventTitle: `Event ${String(ev.id).padStart(2, '0')}: ${ev.titleTh}`,
      bellActive: this.bellActive,
      bellTimeLeft: Math.max(0, Number(this.bellTimeLeft.toFixed(1))),
      ghostEncounterActive: this.ghostEncounterActive,
      ghostEncounterTimeLeft: Math.max(0, Number(this.ghostEncounterTimeLeft.toFixed(1))),
      ghostEncounterLabel: GHOST_VARIANT_LABELS[this.activeGhostVariant],
      ghostEncounterPos: this.ghostEncounterActive ? { x: this.ghostX, z: this.ghostZ } : null,
      inSafeCircle: inSafe,
      watcherPhase: getWatcherPhaseForHour(this.hourNum, this.currentEventId),
      watcherDistance,
      exitConfirmed: this.exitConfirmed,
      ritualPlaced: this.ritualPlaced,
      curseReleased: this.curseReleased,
      canteenCardsCount: this.canteenCards.size,
      workshopSolvedCount: this.workshopSolved.size,
      interactPrompt: this.currentPrompt
        ? {
            id: this.currentPrompt.id,
            label: this.currentPrompt.label,
            sublabel: this.currentPrompt.sublabel,
            danger: this.currentPrompt.danger,
          }
        : null,
      radioMessage: this.radioMessage,
      bannerAlert: this.bannerAlert,
      activePuzzle: this.activePuzzle,
      ending: this.ending,
      endingStats: this.endingStats,
      playerPos: { x: this.playerX, z: this.playerZ },
      playerYaw: this.playerYaw,
      targetPos: activeTarget,
      objectiveDistance,
      pointerLocked: this.pointerLocked,
      scareFlashIntensity: this.scareFlash,
      rulesBrokenCount: this.rulesBrokenCount,
    };

    this.onHudUpdate(snapshot);
  }
}
