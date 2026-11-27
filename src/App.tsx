import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { EndingModal, PauseModal } from './components/PauseAndEndingModal';
import { PuzzleModal } from './components/PuzzleModal';
import { RulebookModal } from './components/RulebookModal';
import { TitleScreen } from './components/TitleScreen';
import { PLAYER_SPAWN } from './game/data';
import { SwtcGameEngine } from './game/engine';
import { GameSettings, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  screen: 'title',
  currentEventId: 1,
  hourLabel: '18:00',
  hourNum: 18,
  zoneName: 'Zone 01 · ป้อมยาม / ทางเข้า / โดมจอดรถ',
  sanity: 100,
  battery: 100,
  stamina: 100,
  flashlightOn: true,
  hasKit: false,
  stamps: [],
  evidence: [],
  discoveredRules: [1, 11, 12],
  objectiveText: 'เก็บไฟฉาย วิทยุ สมุดกฎ และแผนที่ ที่โต๊ะป้อมยาม',
  eventTitle: 'Event 01: รถคันสุดท้าย',
  bellActive: false,
  bellTimeLeft: 0,
  ghostEncounterActive: false,
  ghostEncounterTimeLeft: 0,
  ghostEncounterLabel: '',
  ghostEncounterPos: null,
  inSafeCircle: false,
  watcherPhase: 'DISTANT_SIGHTING',
  watcherDistance: 35,
  exitConfirmed: false,
  ritualPlaced: false,
  curseReleased: false,
  canteenCardsCount: 0,
  workshopSolvedCount: 0,
  interactPrompt: null,
  radioMessage: null,
  bannerAlert: null,
  activePuzzle: null,
  ending: null,
  endingStats: null,
  playerPos: { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z },
  playerYaw: PLAYER_SPAWN.yaw,
  targetPos: { x: 79.5, z: 200 },
  objectiveDistance: 17,
  pointerLocked: false,
  scareFlashIntensity: 0,
  rulesBrokenCount: 0,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SwtcGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({
    muted: false,
    reduceFlash: false,
    scareVolume: 0.8,
    mouseSensitivity: 1.0,
  });

  // Refs so callbacks inside single-mount Three.js engine stay fresh without remounting WebGL
  const notebookOpenRef = useRef(notebookOpen);
  notebookOpenRef.current = notebookOpen;

  const hudScreenRef = useRef(hud.screen);
  hudScreenRef.current = hud.screen;

  const setNotebook = useCallback((open: boolean) => {
    setNotebookOpen(open);
    engineRef.current?.setNotebookOpen(open);
  }, []);

  const handleStart = useCallback(() => {
    setNotebook(false);
    document.body.dataset.state = 'playing';
    engineRef.current?.startNewGame();
  }, [setNotebook]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = engineRef.current?.toggleMute();
    if (typeof nextMuted === 'boolean') {
      setSettings((prev) => ({ ...prev, muted: nextMuted }));
    }
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      engineRef.current?.updateSettings(next);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    setNotebook(false);
    engineRef.current?.setPaused(true);
  }, [setNotebook]);

  const handleResume = useCallback(() => {
    engineRef.current?.setPaused(false);
  }, []);

  const handleReturnTitle = useCallback(() => {
    setNotebook(false);
    engineRef.current?.returnToTitle();
  }, [setNotebook]);

  const handleReloadCheckpoint = useCallback(() => {
    setNotebook(false);
    engineRef.current?.reloadLatestCheckpoint();
  }, [setNotebook]);

  // Mount Three.js engine ONCE in isolated container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    document.body.dataset.state = 'title';

    const engine = new SwtcGameEngine(mountEl, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onToggleNotebook: () => {
        setNotebookOpen((prev) => !prev);
      },
      onRequestPause: () => {
        if (notebookOpenRef.current) {
          setNotebookOpen(false);
        }
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const spawnRaw = params.get('spawn');
      let spawnOverride: { x: number; z: number; yaw: number } | undefined;
      if (spawnRaw) {
        const parts = spawnRaw.split(',').map((n) => Number(n));
        if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
          spawnOverride = { x: parts[0], z: parts[1], yaw: parts[2] };
        }
      }
      engine.startNewGame(spawnOverride);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts for Title Start (Enter/Space) and Mute (M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const screen = hudScreenRef.current;

      if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStart();
        return;
      }

      if (e.code === 'KeyM' || e.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart, handleToggleMute]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0b0c0f]">
      {/* Isolated WebGL Viewport Container — sibling to all React HUD overlays */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 z-0 w-full h-full"
      />

      {/* Title Screen */}
      {hud.screen === 'title' && (
        <TitleScreen
          onStart={handleStart}
          muted={settings.muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud.screen === 'playing' && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          onToggleMute={handleToggleMute}
          onOpenNotebook={() => setNotebook(true)}
          onPause={handlePause}
          onInteractClick={() => engineRef.current?.triggerInteractFromUi()}
        />
      )}

      {/* Field Notebook (12 Rules + 6 Zones Map + Stamps/Evidence) */}
      {hud.screen === 'playing' && notebookOpen && !hud.activePuzzle && (
        <RulebookModal hud={hud} onClose={() => setNotebook(false)} />
      )}

      {/* In-World Interactive Event Puzzles */}
      {hud.screen === 'playing' && hud.activePuzzle && (
        <PuzzleModal
          puzzleId={hud.activePuzzle}
          hud={hud}
          onClose={() => engineRef.current?.closePuzzle()}
          onResolve={(action) => engineRef.current?.resolvePuzzleAction(action)}
        />
      )}

      {/* Pause Modal */}
      {hud.screen === 'paused' && (
        <PauseModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResume={handleResume}
          onReloadCheckpoint={handleReloadCheckpoint}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      {/* Good / Bad / Secret Ending Modal */}
      {hud.screen === 'gameover' && (
        <EndingModal
          hud={hud}
          onPlayAgain={handleStart}
          onTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
