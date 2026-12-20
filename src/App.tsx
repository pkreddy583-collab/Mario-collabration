import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Camera, Gamepad2, HardDrive, Volume2, VolumeX } from 'lucide-react';
import { ArcadeLobby } from './components/ArcadeLobby';
import { BirthdayDriveView } from './components/BirthdayDriveView';
import { CameraMotionOverlay } from './components/CameraMotionOverlay';
import { MotionCursorController } from './components/MotionCursorController';
import { MotionTrainingPage } from './components/MotionTrainingPage';
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './games/types';
import { ARCADE_GAMES, mountArcadeGame } from './hub';

interface ImportedDriveGame {
  id: string;
  title: string;
  html: string;
}

const IMPORTED_GAMES_KEY = 'arcade_imported_drive_games_v1';

function loadImportedGames(): ImportedDriveGame[] {
  try {
    const raw = localStorage.getItem(IMPORTED_GAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is ImportedDriveGame =>
        Boolean(g) &&
        typeof (g as ImportedDriveGame).id === 'string' &&
        typeof (g as ImportedDriveGame).title === 'string' &&
        typeof (g as ImportedDriveGame).html === 'string'
    );
  } catch {
    return [];
  }
}

function buildImportedGameModule(entry: ImportedDriveGame): ArcadeGameModule {
  return {
    meta: {
      id: entry.id,
      title: entry.title,
      subtitle: 'Imported from Google Drive',
      genre: 'Drive Game',
      players: '1 Player',
      supportsTwoPlayerCamera: false,
      description: `Imported playable HTML game (${entry.title}) from your Google Drive folder.`,
      controlsSummary: ['Imported HTML', 'Sandboxed View'],
      accentColor: 'emerald',
    },
    mount(container: HTMLElement): ArcadeGameInstance {
      const iframe = document.createElement('iframe');
      iframe.title = entry.title;
      // Sandboxed without allow-same-origin so imported HTML cannot access parent app storage or tokens.
      iframe.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
      iframe.className = 'h-full w-full border-0 bg-slate-950';
      iframe.srcdoc = entry.html;
      container.innerHTML = '';
      container.appendChild(iframe);
      return {
        unmount: () => {
          iframe.remove();
        },
        setSoundEnabled: () => {},
        setControlMode: () => {},
      };
    },
  };
}

class ArcadeErrorBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  { hasError: boolean; message: string }
> {
  public state = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Handled cleanly via fallback UI
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-slate-950 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-rose-400/35 bg-slate-900 p-6 shadow-2xl">
            <h2 className="font-display text-xl font-bold text-amber-300">
              Cartridge Reset Needed
            </h2>
            <p className="mt-2 text-sm text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onReset();
              }}
              className="mt-4 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Return to Arcade Lobby
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function getInitialControlMode(): ControlMode {
  return 'touch';
}

export default function App() {
  const [importedGames, setImportedGames] = useState<ImportedDriveGame[]>(() => loadImportedGames());
  const [activeGameId, setActiveGameId] = useState<string | null>('aarav-birthday-adventure');
  const [showTraining, setShowTraining] = useState<boolean>(false);
  const [showDrive, setShowDrive] = useState<boolean>(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [controlMode, setControlMode] = useState<ControlMode>(() => getInitialControlMode());
  const [dynamicCameraPoses, setDynamicCameraPoses] = useState<1 | 2 | 3 | 4 | null>(null);

  const gameMountRef = useRef<HTMLDivElement | null>(null);
  const activeInstanceRef = useRef<ArcadeGameInstance | null>(null);
  const latestMotionFrameRef = useRef<MotionInputFrame | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const controlModeRef = useRef<ControlMode>(controlMode);

  soundEnabledRef.current = soundEnabled;
  controlModeRef.current = controlMode;

  const allGames = useMemo<ArcadeGameModule[]>(
    () => [...importedGames.map(buildImportedGameModule), ...ARCADE_GAMES],
    [importedGames]
  );

  const activeGameMeta = useMemo(
    () => allGames.find((g) => g.meta.id === activeGameId)?.meta ?? null,
    [allGames, activeGameId]
  );

  const handleImportDriveGame = useCallback((fileName: string, html: string) => {
    const cleanTitle = fileName.replace(/\.(html?|xhtml)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Drive Game';
    const id = `drive-game-${Date.now()}`;
    const nextEntry: ImportedDriveGame = { id, title: cleanTitle, html };
    setImportedGames((prev) => {
      const updated = [nextEntry, ...prev];
      try {
        localStorage.setItem(IMPORTED_GAMES_KEY, JSON.stringify(updated));
      } catch {
        // Ignore quota errors
      }
      return updated;
    });
    setShowDrive(false);
    setShowTraining(false);
    setActiveGameId(null);
  }, []);

  const handleControlModeChange = useCallback((nextMode: ControlMode) => {
    setControlMode(nextMode);
    if (nextMode !== 'camera') {
      latestMotionFrameRef.current = null;
    }
    activeInstanceRef.current?.setControlMode(nextMode);
  }, []);

  useEffect(() => {
    setMountError(null);
    setDynamicCameraPoses(null);
    if (!activeGameId) {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      return;
    }

    const mount = gameMountRef.current;
    if (!mount) return;

    let instance: ArcadeGameInstance | null = null;
    try {
      const importedMatch = importedGames.find((g) => g.id === activeGameId);
      if (importedMatch) {
        instance = buildImportedGameModule(importedMatch).mount(mount, {
          soundEnabled: soundEnabledRef.current,
          controlMode: controlModeRef.current,
          onRequestControlModeChange: (nextMode) => setControlMode(nextMode),
          onCameraPosesChange: (poses) => setDynamicCameraPoses(poses),
          onOpenTraining: () => {
            setControlMode('camera');
            setActiveGameId(null);
            setShowTraining(true);
          },
          onExitToLobby: () => setActiveGameId(null),
        });
      } else {
        instance = mountArcadeGame(activeGameId, mount, {
          soundEnabled: soundEnabledRef.current,
          controlMode: controlModeRef.current,
          onRequestControlModeChange: (nextMode) => {
            setControlMode(nextMode);
          },
          onCameraPosesChange: (poses) => {
            setDynamicCameraPoses(poses);
          },
          onOpenTraining: () => {
            setControlMode('camera');
            setActiveGameId(null);
            setShowTraining(true);
          },
          onExitToLobby: () => setActiveGameId(null),
        });
      }
    } catch (err) {
      mount.innerHTML = '';
      setMountError(
        err instanceof Error ? err.message : 'Unable to initialize 3D graphics for this game.'
      );
      return;
    }

    activeInstanceRef.current = instance;

    return () => {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      try {
        instance?.unmount();
      } catch {
        // Ignore teardown errors
      }
      activeInstanceRef.current = null;
    };
  }, [activeGameId, importedGames]);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      activeInstanceRef.current?.setSoundEnabled(next);
      return next;
    });
  };

  const handleBackToLobby = () => {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    setShowTraining(false);
    setShowDrive(false);
    setActiveGameId(null);
  };

  const handleOpenTraining = () => {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    setControlMode('camera');
    setShowDrive(false);
    setActiveGameId(null);
    setShowTraining(true);
  };

  const handleOpenDrive = () => {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    setShowTraining(false);
    setActiveGameId(null);
    setShowDrive(true);
  };

  const handleMotionFrame = useCallback((frame: MotionInputFrame) => {
    latestMotionFrameRef.current = frame;
    activeInstanceRef.current?.applyMotionInput?.(frame);
  }, []);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-950 text-white">
      {/* Persistent Arcade Top Bar (iPhone 15 Safari + 16:9 AirPlay 1080p friendly) */}
      <header className="safe-landscape-x z-30 flex h-11 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-slate-950 sm:h-12 sm:gap-3 sm:px-6 [@media(max-height:520px)]:h-9">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleBackToLobby}
            className="flex items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-amber-400"
            title="Return to Arcade Lobby"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-400/15 text-amber-300 shadow-sm sm:h-9 sm:w-9 [@media(max-height:520px)]:h-7 [@media(max-height:520px)]:w-7">
              <Gamepad2 className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <span className="font-display block truncate text-xs font-extrabold tracking-tight text-white sm:text-lg [@media(max-height:520px)]:text-xs">
                LIMBLESS ARCADE
              </span>
            </div>
          </button>

          {activeGameMeta && (
            <div className="hidden min-w-0 items-center gap-2 lg:flex">
              <span aria-hidden="true" className="text-slate-600">
                /
              </span>
              <span className="truncate text-sm font-semibold text-amber-300">
                {activeGameMeta.title}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {activeGameId !== null && (
            <button
              type="button"
              onClick={handleBackToLobby}
              className="flex min-h-[34px] items-center gap-1 rounded-xl border border-white/15 bg-slate-900 px-2 py-1 text-xs font-bold text-white transition-colors hover:border-amber-400/60 hover:bg-slate-800 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:px-3 [@media(max-height:520px)]:min-h-[28px] [@media(max-height:520px)]:rounded-lg [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[11px]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Lobby</span>
            </button>
          )}

          {!showDrive && (
            <button
              type="button"
              onClick={handleOpenDrive}
              className="flex min-h-[34px] items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:px-2.5 [@media(max-height:520px)]:min-h-[28px] [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:text-[11px]"
              title="Open Birthday Folder in Google Drive"
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Drive</span>
            </button>
          )}

          {showDrive && (
            <button
              type="button"
              onClick={handleBackToLobby}
              className="flex min-h-[34px] items-center gap-1 rounded-xl border border-white/15 bg-slate-900 px-2.5 py-1 text-xs font-bold text-white transition-colors hover:border-amber-400/60 hover:bg-slate-800 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:px-3 [@media(max-height:520px)]:min-h-[28px] [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:text-[11px]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
              <span>Games</span>
            </button>
          )}

          {!showTraining && !showDrive && (
            <button
              type="button"
              onClick={handleOpenTraining}
              className="flex min-h-[34px] items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 text-xs font-bold text-cyan-200 transition-colors hover:bg-cyan-500/25 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:px-2.5 [@media(max-height:520px)]:min-h-[28px] [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:text-[11px]"
              title="Kids Motion Control Training (1–4 Players)"
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Train</span>
            </button>
          )}

          {/* Segmented Control Mode Toggle: Touch vs Camera */}
          {activeGameId !== 'birthy-mario-v13' && (
          <div
            role="group"
            aria-label="Control Mode"
            className="flex items-center rounded-xl border border-white/15 bg-slate-900 p-0.5 [@media(max-height:520px)]:rounded-lg"
          >
            <button
              type="button"
              onClick={() => handleControlModeChange('touch')}
              aria-pressed={controlMode === 'touch'}
              className={`flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 sm:min-h-[34px] sm:px-2.5 sm:text-xs [@media(max-height:520px)]:min-h-[26px] [@media(max-height:520px)]:rounded-md [@media(max-height:520px)]:px-1.5 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[10px] ${
                controlMode === 'touch'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Touch</span>
            </button>
            <button
              type="button"
              onClick={() => handleControlModeChange('camera')}
              aria-pressed={controlMode === 'camera'}
              className={`flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 sm:min-h-[34px] sm:px-2.5 sm:text-xs [@media(max-height:520px)]:min-h-[26px] [@media(max-height:520px)]:rounded-md [@media(max-height:520px)]:px-1.5 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[10px] ${
                controlMode === 'camera'
                  ? 'bg-cyan-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cam</span>
            </button>
          </div>
          )}

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute Arcade Sound' : 'Enable Arcade Sound'}
            title={soundEnabled ? 'Sound: ON' : 'Sound: OFF'}
            className={`flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:min-h-[38px] sm:min-w-[38px] [@media(max-height:520px)]:min-h-[28px] [@media(max-height:520px)]:min-w-[28px] [@media(max-height:520px)]:rounded-lg [@media(max-height:520px)]:px-1.5 [@media(max-height:520px)]:py-0.5 ${
              soundEnabled
                ? 'border-white/15 bg-slate-900 text-white hover:bg-slate-800'
                : 'border-rose-400/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-300" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <main className="relative flex-1 overflow-hidden">
        <ArcadeErrorBoundary onReset={handleBackToLobby}>
          {showDrive ? (
            <BirthdayDriveView
              onBackToLobby={handleBackToLobby}
              onImportHtmlGame={handleImportDriveGame}
            />
          ) : showTraining ? (
            <MotionTrainingPage
              soundEnabled={soundEnabled}
              onMotionFrame={handleMotionFrame}
              onPlayMario={() => {
                setShowTraining(false);
                setControlMode('camera');
                setActiveGameId('plumber-odyssey-25d');
              }}
              onBackToLobby={handleBackToLobby}
            />
          ) : activeGameId === null ? (
            <ArcadeLobby
              games={allGames}
              controlMode={controlMode}
              onLaunchGame={(id) => {
                setShowTraining(false);
                setShowDrive(false);
                setActiveGameId(id);
              }}
              onOpenTraining={handleOpenTraining}
            />
          ) : mountError ? (
            <div className="flex h-full w-full items-center justify-center bg-slate-950 p-6 text-center">
              <div className="max-w-md rounded-2xl border border-rose-400/35 bg-slate-900 p-6 shadow-2xl">
                <h2 className="font-display text-xl font-bold text-amber-300">
                  3D Graphics Unavailable
                </h2>
                <p className="mt-2 text-sm text-slate-300">{mountError}</p>
                <button
                  type="button"
                  onClick={handleBackToLobby}
                  className="mt-4 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
                >
                  Back to Lobby
                </button>
              </div>
            </div>
          ) : (
            <div
              key={activeGameId}
              ref={gameMountRef}
              className="relative h-full w-full overflow-hidden bg-slate-950"
            />
          )}
        </ArcadeErrorBoundary>

        {/* Front-Camera MediaPipe Pose Skeleton Preview & Tracker when Camera Motion Mode is ON */}
        {controlMode === 'camera' && activeGameId !== 'birthy-mario-v13' && (
          <>
            {!showTraining && (
              <CameraMotionOverlay
                maxPoses={
                  dynamicCameraPoses ??
                  activeGameMeta?.maxCameraPoses ??
                  (activeGameMeta?.supportsTwoPlayerCamera ? 2 : 1)
                }
                onMotionFrame={handleMotionFrame}
                onFallbackToTouch={() => handleControlModeChange('touch')}
              />
            )}
            <MotionCursorController
              frameRef={latestMotionFrameRef}
              isInGame={activeGameId !== null && !showTraining}
            />
          </>
        )}
      </main>
    </div>
  );
}
