import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterIntroClip } from './components/CharacterIntroClip';
import { CoverScreen } from './components/CoverScreen';
import { DossierTransitionOverlay } from './components/DossierTransitionOverlay';
import { GameHud } from './components/GameHud';
import { LibraryPrepModal } from './components/LibraryPrepModal';
import { MissionBriefing } from './components/MissionBriefing';
import { StatusModals } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import {
  buildHudSnapshot,
  createCompletedMissionRecord,
  createWorld,
  InputState,
  performInteract,
  performSpecialAbility,
  SimWorld,
  stepSimulation,
} from './game/engine';
import { renderWorld } from './game/renderer';
import { STAGES } from './game/stages';
import {
  CompletedMissionRecord,
  EndRunSummary,
  GameState,
  HudSnapshot,
  LegacyOptionId,
  ShopUpgradeId,
  StudentId,
} from './game/types';

interface SaveData {
  clubFunds: number;
  highestUnlockedStage: number;
  ownedUpgrades: ShopUpgradeId[];
  completedMissions: CompletedMissionRecord[];
}

const SAVE_KEY = 'archive_club_save_v1';

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        clubFunds: typeof parsed.clubFunds === 'number' ? parsed.clubFunds : 150,
        highestUnlockedStage:
          typeof parsed.highestUnlockedStage === 'number'
            ? Math.max(1, Math.min(STAGES.length, parsed.highestUnlockedStage))
            : 1,
        ownedUpgrades: Array.isArray(parsed.ownedUpgrades) ? parsed.ownedUpgrades : [],
        completedMissions: Array.isArray(parsed.completedMissions)
          ? parsed.completedMissions
          : [],
      };
    }
  } catch {
    // ignore storage failures
  }
  return {
    clubFunds: 150,
    highestUnlockedStage: 1,
    ownedUpgrades: [],
    completedMissions: [],
  };
}

function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage failures
  }
}

export default function App() {
  const initialSave = useRef<SaveData>(loadSave());
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [gameState, setGameState] = useState<GameState>(autostart ? 'playing' : 'title');
  const [entryPhase, setEntryPhase] = useState<'cover' | 'intro' | 'hub'>(
    autostart ? 'hub' : 'cover'
  );
  const [introSpotlightStudent, setIntroSpotlightStudent] = useState<StudentId>('history');
  const [selectedStageId, setSelectedStageId] = useState<number>(1);
  const [clubFunds, setClubFunds] = useState<number>(initialSave.current.clubFunds);
  const [highestUnlockedStage, setHighestUnlockedStage] = useState<number>(
    initialSave.current.highestUnlockedStage
  );
  const [ownedUpgrades, setOwnedUpgrades] = useState<ShopUpgradeId[]>(
    initialSave.current.ownedUpgrades
  );
  const [completedMissions, setCompletedMissions] = useState<CompletedMissionRecord[]>(
    initialSave.current.completedMissions
  );
  const [prepOpen, setPrepOpen] = useState<boolean>(false);
  const [briefingOpen, setBriefingOpen] = useState<boolean>(false);
  const [clueOpen, setClueOpen] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [selectedLegacy, setSelectedLegacy] = useState<LegacyOptionId>('museum');
  const [endSummary, setEndSummary] = useState<EndRunSummary | null>(null);
  const [deployingTransition, setDeployingTransition] = useState<{
    stageId: number;
    title: string;
    subtitle: string;
    location: string;
    artifactName: string;
  } | null>(null);
  const deployingTransitionRef = useRef(false);
  const deployTimersRef = useRef<number[]>([]);

  const worldRef = useRef<SimWorld>(createWorld(1, initialSave.current.ownedUpgrades));
  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(worldRef.current));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const heldKeysRef = useRef<Set<string>>(new Set());
  const touchDirsRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const pendingInputRef = useRef<{
    interact: boolean;
    special: boolean;
    followToggle: boolean;
    switchSlot: 1 | 2 | 3 | 4 | null;
  }>({
    interact: false,
    special: false,
    followToggle: false,
    switchSlot: null,
  });

  // Sync body dataset.state for testability & shell contract
  useEffect(() => {
    const mapped =
      gameState === 'victory' || gameState === 'gameover' ? 'gameover' : gameState;
    document.body.dataset.state = mapped;
  }, [gameState]);

  // Dynamic Stealth Ambience Bed & Adaptive Character/Screen Music Score
  useEffect(() => {
    soundEngine.setAmbience(gameState === 'playing' && !muted, hud.heat);
    if (muted) {
      soundEngine.setMusicMode('off', 0, hud.activeStudent, hud.roverActive);
    } else if (gameState === 'playing') {
      soundEngine.setMusicMode('stealth', hud.heat, hud.activeStudent, hud.roverActive);
    } else if (gameState === 'title') {
      if (briefingOpen) {
        soundEngine.setMusicMode('briefing', 0, hud.activeStudent, false);
      } else if (entryPhase === 'intro') {
        soundEngine.setMusicMode('intro', 0, introSpotlightStudent, false);
      } else {
        soundEngine.setMusicMode('menu', 0, hud.activeStudent, false);
      }
    } else {
      soundEngine.setMusicMode('off', 0, hud.activeStudent, false);
    }
  }, [
    briefingOpen,
    entryPhase,
    gameState,
    introSpotlightStudent,
    muted,
    hud.heat,
    hud.activeStudent,
    hud.roverActive,
  ]);

  useEffect(() => {
    return () => {
      soundEngine.setAmbience(false, 0);
      soundEngine.setMusicMode('off', 0);
      deployTimersRef.current.forEach((id) => window.clearTimeout(id));
      deployTimersRef.current = [];
    };
  }, []);

  // Persist save state
  useEffect(() => {
    persistSave({ clubFunds, highestUnlockedStage, ownedUpgrades, completedMissions });
  }, [clubFunds, highestUnlockedStage, ownedUpgrades, completedMissions]);

  const startStage = useCallback(
    (stageId: number) => {
      const world = createWorld(stageId, ownedUpgrades);
      worldRef.current = world;
      heldKeysRef.current.clear();
      touchDirsRef.current = { up: false, down: false, left: false, right: false };
      pendingInputRef.current = {
        interact: false,
        special: false,
        followToggle: false,
        switchSlot: null,
      };
      setSelectedStageId(stageId);
      setEndSummary(null);
      setClueOpen(false);
      setPrepOpen(false);
      setBriefingOpen(false);
      setHud(buildHudSnapshot(world));
      setGameState('playing');
      gameStateRef.current = 'playing';
      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      canvasRef.current?.focus();
    },
    [ownedUpgrades]
  );

  // Start immediately if ?autostart=1
  useEffect(() => {
    if (autostart) {
      startStage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerBriefingDeploy = useCallback(
    (stageId: number) => {
      if (deployingTransitionRef.current) return;
      const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        soundEngine.playUiClick();
        startStage(stageId);
        return;
      }

      deployingTransitionRef.current = true;
      if (!muted) {
        soundEngine.playDossierClose();
      }
      setDeployingTransition({
        stageId: stage.id,
        title: stage.title,
        subtitle: stage.subtitle,
        location: stage.location,
        artifactName: stage.artifactName,
      });

      const swapTimer = window.setTimeout(() => {
        startStage(stageId);
      }, 290);

      const finishTimer = window.setTimeout(() => {
        deployingTransitionRef.current = false;
        setDeployingTransition(null);
        canvasRef.current?.focus();
      }, 730);

      deployTimersRef.current.push(swapTimer, finishTimer);
    },
    [muted, startStage]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleEnterIntroFromCover = useCallback(() => {
    soundEngine.playCoverEnter();
    setIntroSpotlightStudent('history');
    setEntryPhase('intro');
    if (!muted) {
      soundEngine.setMusicMode('intro', 0, 'history', false);
    }
  }, [muted]);

  const handleSkipCoverToHub = useCallback(() => {
    soundEngine.playCoverEnter();
    setEntryPhase('hub');
    if (!muted) {
      soundEngine.setMusicMode('menu', 0, 'history', false);
    }
  }, [muted]);

  const handleSelectStudent = useCallback((id: StudentId) => {
    const world = worldRef.current;
    if (world.gameState !== 'playing') return;
    world.rover.active = false;
    world.activeStudent = id;
    soundEngine.playSwitchStudent(id);
    soundEngine.setMusicMode('stealth', world.heat, id, false);
    setHud(buildHudSnapshot(world));
  }, []);

  const handleToggleFollow = useCallback(() => {
    const world = worldRef.current;
    if (world.gameState !== 'playing') return;
    world.followMode = !world.followMode;
    soundEngine.playSwitchStudent(world.activeStudent);
    setHud(buildHudSnapshot(world));
  }, []);

  const handleInteract = useCallback(() => {
    const world = worldRef.current;
    if (world.gameState !== 'playing') return;
    performInteract(world);
    setHud(buildHudSnapshot(world));
  }, []);

  const handleSpecial = useCallback(() => {
    const world = worldRef.current;
    if (world.gameState !== 'playing') return;
    performSpecialAbility(world);
    setHud(buildHudSnapshot(world));
  }, []);

  const handleBuyUpgrade = useCallback(
    (id: ShopUpgradeId, cost: number) => {
      if (ownedUpgrades.includes(id) || clubFunds < cost) return;
      setClubFunds((f) => f - cost);
      setOwnedUpgrades((prev) => [...prev, id]);
      soundEngine.playPurchase();
    },
    [clubFunds, ownedUpgrades]
  );

  const commitVictoryOutcome = useCallback(
    (summary: EndRunSummary, legacy: LegacyOptionId) => {
      const record = createCompletedMissionRecord(summary, legacy);
      setClubFunds((f) => f + record.grantEarned);
      const nextStage = Math.min(STAGES.length, summary.stageId + 1);
      setHighestUnlockedStage((h) => Math.max(h, nextStage));
      setCompletedMissions((prev) => [record, ...prev]);
    },
    []
  );

  const handleNextOrPlayAgain = useCallback(() => {
    if (endSummary && endSummary.outcome === 'victory') {
      commitVictoryOutcome(endSummary, selectedLegacy);
      if (endSummary.stageId < STAGES.length) {
        const nextId = endSummary.stageId + 1;
        setEndSummary(null);
        setSelectedStageId(nextId);
        setGameState('title');
        setBriefingOpen(true);
      } else {
        startStage(1);
      }
      return;
    }
    startStage(selectedStageId);
  }, [commitVictoryOutcome, endSummary, selectedLegacy, selectedStageId, startStage]);

  // Global keyboard & focus-loss handlers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;

      if (gameStateRef.current === 'title') {
        if (code === 'KeyM') {
          e.preventDefault();
          handleToggleMute();
          return;
        }
        if (entryPhase === 'cover') {
          if (code === 'Enter' || code === 'Space') {
            e.preventDefault();
            handleEnterIntroFromCover();
          }
          return;
        }
        if (entryPhase === 'intro') {
          return;
        }
        if (code === 'Escape' && (briefingOpen || prepOpen)) {
          if (deployingTransitionRef.current) return;
          e.preventDefault();
          if (prepOpen) {
            setPrepOpen(false);
          } else {
            setBriefingOpen(false);
          }
          return;
        }
        if ((code === 'Enter' || code === 'Space') && !prepOpen) {
          e.preventDefault();
          if (briefingOpen) {
            triggerBriefingDeploy(selectedStageId);
          } else {
            setBriefingOpen(true);
          }
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        if (gameStateRef.current === 'playing') {
          heldKeysRef.current.clear();
          worldRef.current.gameState = 'paused';
          setGameState('paused');
        } else if (gameStateRef.current === 'paused') {
          worldRef.current.gameState = 'playing';
          setGameState('playing');
        }
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (gameStateRef.current !== 'playing') return;

      if (code === 'KeyC') {
        e.preventDefault();
        setClueOpen((o) => !o);
        return;
      }

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (!e.repeat) {
        if (code === 'KeyE' || code === 'Space') {
          pendingInputRef.current.interact = true;
        } else if (code === 'KeyQ') {
          pendingInputRef.current.special = true;
        } else if (code === 'KeyF') {
          pendingInputRef.current.followToggle = true;
        } else if (code === 'Digit1') {
          pendingInputRef.current.switchSlot = 1;
        } else if (code === 'Digit2') {
          pendingInputRef.current.switchSlot = 2;
        } else if (code === 'Digit3') {
          pendingInputRef.current.switchSlot = 3;
        } else if (code === 'Digit4') {
          pendingInputRef.current.switchSlot = 4;
        }
      }

      heldKeysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    const clearInputs = () => {
      heldKeysRef.current.clear();
      touchDirsRef.current = { up: false, down: false, left: false, right: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [
    briefingOpen,
    entryPhase,
    handleEnterIntroFromCover,
    handleToggleMute,
    prepOpen,
    selectedStageId,
    triggerBriefingDeploy,
  ]);

  // Isolated 60fps simulation & Canvas2D loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const tick = (now: number) => {
      const rawDt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;

      const world = worldRef.current;

      if (gameStateRef.current === 'playing' && world.gameState === 'playing') {
        const held = heldKeysRef.current;
        const touch = touchDirsRef.current;
        const input: InputState = {
          up: held.has('KeyW') || held.has('ArrowUp') || touch.up,
          down: held.has('KeyS') || held.has('ArrowDown') || touch.down,
          left: held.has('KeyA') || held.has('ArrowLeft') || touch.left,
          right: held.has('KeyD') || held.has('ArrowRight') || touch.right,
          sprint: held.has('ShiftLeft') || held.has('ShiftRight'),
          interactJustPressed: pendingInputRef.current.interact,
          specialJustPressed: pendingInputRef.current.special,
          followToggleJustPressed: pendingInputRef.current.followToggle,
          switchSlotJustPressed: pendingInputRef.current.switchSlot,
        };

        pendingInputRef.current.interact = false;
        pendingInputRef.current.special = false;
        pendingInputRef.current.followToggle = false;
        pendingInputRef.current.switchSlot = null;

        const postStepState = stepSimulation(world, rawDt, input);

        // Drain simulation audio events
        while (world.events.length > 0) {
          const ev = world.events.shift()!;
          switch (ev.type) {
            case 'footstep':
              soundEngine.playFootstep(Boolean(ev.sprinting));
              break;
            case 'switch':
              soundEngine.playSwitchStudent(world.activeStudent);
              soundEngine.setMusicMode(
                'stealth',
                world.heat,
                world.activeStudent,
                world.rover.active
              );
              break;
            case 'rover':
              soundEngine.playRoverToggle(Boolean(ev.deploying));
              soundEngine.setMusicMode(
                'stealth',
                world.heat,
                world.activeStudent,
                world.rover.active
              );
              break;
            case 'tool':
              soundEngine.playToolClick();
              break;
            case 'solved':
              soundEngine.playPuzzleSolved();
              break;
            case 'decoy':
              soundEngine.playDecoyPing();
              break;
            case 'curious':
              soundEngine.playGuardCurious();
              break;
            case 'alert':
              soundEngine.playGuardAlert();
              break;
            case 'bump':
              soundEngine.playCrateBump();
              break;
            case 'press_pass':
              soundEngine.playPressPass();
              break;
            case 'victory':
              soundEngine.playVictory();
              break;
            case 'gameover':
              soundEngine.playGameOver();
              break;
          }
        }

        // Handle terminal state transitions cleanly
        if (postStepState === 'victory' || postStepState === 'gameover') {
          setEndSummary(world.endSummary);
          setHud(buildHudSnapshot(world));
          setGameState(postStepState);
        } else {
          hudSyncAccum += rawDt;
          if (hudSyncAccum >= 0.1) {
            hudSyncAccum = 0;
            setHud(buildHudSnapshot(world));
          }
        }
      }

      if (gameStateRef.current === 'playing') {
        renderWorld(ctx, world, width, height, now / 1000);
      } else if (gameStateRef.current !== 'title' && hudSyncAccum === 0) {
        renderWorld(ctx, world, width, height, now / 1000);
        hudSyncAccum = 0.5;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleTouchDir = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
      touchDirsRef.current[dir] = active;
    },
    []
  );

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e1318]">
      {/* Isolated Canvas Mount */}
      <div ref={containerRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="game-canvas"
          aria-label="The Archive Club Tactical Playfield"
          className="block w-full h-full outline-none"
        />
      </div>

      {/* Click-to-Start Cover Landing Page */}
      {gameState === 'title' && entryPhase === 'cover' && (
        <CoverScreen
          muted={muted}
          onStartIntro={handleEnterIntroFromCover}
          onSkipToHub={handleSkipCoverToHub}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* 4-Character Intro Clip with Skipping & Studio Audio Cover */}
      {gameState === 'title' && entryPhase === 'intro' && (
        <CharacterIntroClip
          muted={muted}
          onSpotlightChange={setIntroSpotlightStudent}
          onComplete={handleSkipCoverToHub}
          onSkip={handleSkipCoverToHub}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Title Screen / Expedition Hub */}
      {gameState === 'title' && entryPhase === 'hub' && (
        <TitleScreen
          selectedStageId={selectedStageId}
          highestUnlockedStage={highestUnlockedStage}
          clubFunds={clubFunds}
          muted={muted}
          onSelectStage={(id) => {
            soundEngine.playBriefingOpen();
            setSelectedStageId(id);
            setBriefingOpen(true);
          }}
          onStart={() => {
            soundEngine.playBriefingOpen();
            setBriefingOpen(true);
          }}
          onOpenPrep={() => {
            soundEngine.playUiClick();
            setPrepOpen(true);
          }}
          onReplayIntro={() => {
            soundEngine.playUiClick();
            setIntroSpotlightStudent('history');
            setEntryPhase('intro');
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Pre-Mission Narrative Briefing */}
      {gameState === 'title' && entryPhase === 'hub' && briefingOpen && !prepOpen && (
        <MissionBriefing
          stageId={selectedStageId}
          clubFunds={clubFunds}
          muted={muted}
          closing={deployingTransition !== null}
          completedMissions={completedMissions}
          onStartMission={() => triggerBriefingDeploy(selectedStageId)}
          onOpenPrep={() => {
            soundEngine.playUiClick();
            setPrepOpen(true);
          }}
          onBack={() => {
            soundEngine.playUiClick();
            setBriefingOpen(false);
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Manila Paper Dossier-Closing Screen Transition */}
      {deployingTransition && (
        <DossierTransitionOverlay
          stageId={deployingTransition.stageId}
          title={deployingTransition.title}
          subtitle={deployingTransition.subtitle}
          location={deployingTransition.location}
          artifactName={deployingTransition.artifactName}
        />
      )}

      {/* Library Research & Hardware Store Modal */}
      {prepOpen && (
        <LibraryPrepModal
          stageId={selectedStageId}
          clubFunds={clubFunds}
          ownedUpgrades={ownedUpgrades}
          onBuyUpgrade={handleBuyUpgrade}
          onClose={() => setPrepOpen(false)}
          onStartMission={() => startStage(selectedStageId)}
        />
      )}

      {/* In-Game Perimeter HUD */}
      {gameState !== 'title' && (
        <GameHud
          hud={hud}
          clubFunds={clubFunds}
          muted={muted}
          clueOpen={clueOpen}
          onSelectStudent={handleSelectStudent}
          onToggleFollow={handleToggleFollow}
          onInteract={handleInteract}
          onSpecial={handleSpecial}
          onToggleClue={() => setClueOpen((o) => !o)}
          onToggleMute={handleToggleMute}
          onPause={() => {
            if (gameState === 'playing') {
              worldRef.current.gameState = 'paused';
              setGameState('paused');
            }
          }}
          onTouchDir={handleTouchDir}
        />
      )}

      {/* Focused Status Modals (Paused / Victory / Game Over) */}
      <StatusModals
        gameState={gameState}
        summary={endSummary}
        selectedLegacy={selectedLegacy}
        onSelectLegacy={setSelectedLegacy}
        onResume={() => {
          worldRef.current.gameState = 'playing';
          setGameState('playing');
          canvasRef.current?.focus();
        }}
        onRestart={() => startStage(selectedStageId)}
        onNextStageOrFinish={handleNextOrPlayAgain}
        onBackToTitle={() => {
          if (endSummary && endSummary.outcome === 'victory') {
            commitVictoryOutcome(endSummary, selectedLegacy);
          }
          setEndSummary(null);
          setEntryPhase('hub');
          setGameState('title');
        }}
      />
    </main>
  );
}
