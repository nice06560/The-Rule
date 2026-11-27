export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type EndingType = 'GOOD' | 'BAD' | 'SECRET';

export type StampId = 'DISCIPLINE' | 'INNOVATION' | 'SKILL' | 'VOLUNTEER';

export type EvidenceId = 'NOTEBOOK' | 'PHOTO' | 'VIDEO';

export type ZoneId =
  | 'ZONE_01_GATE'
  | 'ZONE_02_FLAGPOLE'
  | 'ZONE_03_ADMIN_COMMERCE'
  | 'ZONE_04_WORKSHOPS'
  | 'ZONE_05_NORTH_CAMPUS'
  | 'ZONE_06_FIELD';

export type WatcherPhase =
  | 'DISTANT_SIGHTING'
  | 'CORNER_PEEK'
  | 'PATROL_VIOLATION'
  | 'STALKING'
  | 'CHASE';

export type GhostVariant = 'teacher' | 'student_white' | 'student_shop' | 'student_female';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Aabb2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ChalkCircleDef {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  zoneId: ZoneId;
}

export interface SurvivalRule {
  id: number;
  code: string;
  title: string;
  location: string;
  description: string;
  unlockEvent: number;
}

export interface ZoneDef {
  id: ZoneId;
  code: string;
  name: string;
  buildings: string;
  center: Vec2;
  radius: number;
}

export interface EventDef {
  id: number; // 1..12
  act: string;
  hourLabel: string; // e.g. "18:00"
  hourNum: number; // 18..23, 0..5
  minuteSpan: string;
  horrorLevel: number; // 1..5
  titleEn: string;
  titleTh: string;
  location: string;
  zoneId: ZoneId;
  targetPos: Vec2;
  ruleId: number;
  quoteSpeaker: string;
  quoteText: string;
  objectiveText: string;
  hintText: string;
  rewardText: string;
}

export interface RadioMessage {
  id: string;
  sender: string;
  text: string;
  isAuthentic: boolean;
  timestamp: number;
}

export interface RandomScareEvent {
  id: string;
  label: string;
  zoneId?: ZoneId;
  sfx: 'engine' | 'singleBell' | 'shadow' | 'pages' | 'knock' | 'ball' | 'chair' | 'whistle' | 'fakeRadio';
  radioText?: string;
}

export interface CheckpointSnapshot {
  eventId: number;
  hourNum: number;
  hourLabel: string;
  playerPos: Vec2;
  playerYaw: number;
  stamps: StampId[];
  evidence: EvidenceId[];
  discoveredRules: number[];
  hasKit: boolean;
  workshopProgress: number[];
  canteenCards: number[];
  ritualPlaced: boolean;
  curseReleased: boolean;
}

export interface GameSettings {
  muted: boolean;
  reduceFlash: boolean;
  scareVolume: number; // 0..1
  mouseSensitivity: number; // 0.4..2.0
}

export type ActivePuzzleId =
  | null
  | 'EVENT_03_LIBRARY'
  | 'EVENT_04_ADMIN'
  | 'EVENT_05_TERMINAL'
  | 'EVENT_06_BREAKER'
  | 'EVENT_07_CONSTRUCTION'
  | 'EVENT_07_WELDING'
  | 'EVENT_07_MACHINING'
  | 'EVENT_09_LOCKERS'
  | 'EVENT_12_RITUAL';

export interface InteractablePrompt {
  id: string;
  label: string;
  sublabel?: string;
  danger?: boolean;
}

export interface HudSnapshot {
  screen: GameScreenState;
  currentEventId: number;
  hourLabel: string;
  hourNum: number;
  zoneName: string;
  sanity: number; // 0..100
  battery: number; // 0..100
  stamina: number; // 0..100
  flashlightOn: boolean;
  hasKit: boolean;
  stamps: StampId[];
  evidence: EvidenceId[];
  discoveredRules: number[];
  objectiveText: string;
  eventTitle: string;
  bellActive: boolean;
  bellTimeLeft: number; // 0..8
  ghostEncounterActive: boolean;
  ghostEncounterTimeLeft: number; // 0..10
  ghostEncounterLabel: string;
  ghostEncounterPos: Vec2 | null;
  inSafeCircle: boolean;
  watcherPhase: WatcherPhase;
  watcherDistance: number;
  exitConfirmed: boolean;
  ritualPlaced: boolean;
  curseReleased: boolean;
  canteenCardsCount: number;
  workshopSolvedCount: number;
  interactPrompt: InteractablePrompt | null;
  radioMessage: RadioMessage | null;
  bannerAlert: { text: string; tone: 'danger' | 'info' | 'success' } | null;
  activePuzzle: ActivePuzzleId;
  ending: EndingType | null;
  endingStats: {
    elapsedSeconds: number;
    rulesBroken: number;
    stampsCount: number;
    evidenceCount: number;
    endingType: EndingType;
  } | null;
  playerPos: Vec2;
  playerYaw: number;
  targetPos: Vec2;
  objectiveDistance: number;
  pointerLocked: boolean;
  scareFlashIntensity: number; // 0..1
  rulesBrokenCount: number;
}
