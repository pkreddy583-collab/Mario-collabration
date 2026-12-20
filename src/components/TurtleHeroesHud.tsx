import React, { useRef, useState } from 'react';
import { Play, RotateCcw, Tv, Users, User, Smartphone, Sparkles } from 'lucide-react';

export type TurtleHeroesPhase = 'loading' | 'title' | 'playing' | 'level-clear' | 'complete' | 'gameover';
export type TurtleDifficulty = 'easy' | 'adventure';
export type TurtlePlayers = 1 | 2;
export type TurtleDisplayMode = 'mobile' | 'tv';
export type TurtleControlPreset = 'standard' | 'couch';

export interface TurtleHeroesHudState {
  phase: TurtleHeroesPhase;
  loadProgress: number;
  levelIndex: number;
  levelCount: number;
  levelName: string;
  hearts: number;
  maxHearts: number;
  stars: number;
  totalStars: number;
  robotsHelped: number;
  powerLeft: number;
  difficulty: TurtleDifficulty;
  players: TurtlePlayers;
  displayMode: TurtleDisplayMode;
  controlPreset: TurtleControlPreset;
  cameraControlActive: boolean;
  isPortrait: boolean;
  airPlayAvailable: boolean;
}

interface TurtleHeroesHudProps {
  state: TurtleHeroesHudState;
  onStart: () => void;
  onNextLevel: () => void;
  onRestart: () => void;
  onSetDifficulty: (d: TurtleDifficulty) => void;
  onSetPlayers: (p: TurtlePlayers) => void;
  onSetDisplayMode: (m: TurtleDisplayMode) => void;
  onSetControlPreset: (c: TurtleControlPreset) => void;
  onAirPlay: () => void;
  onJoyMove: (x: number) => void;
  onJumpChange: (held: boolean) => void;
  onAttack: (kind: 'punch' | 'kick') => void;
  onDodge: () => void;
}

const UI_DIR = '/assets/turtle_heroes';

const TouchJoystick: React.FC<{ onMove: (x: number) => void }> = ({ onMove }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(Math.max(-1, Math.min(1, dx / Math.max(1, maxR))));
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0);
  };

  return (
    <div
      ref={padRef}
      className="pointer-events-auto relative h-28 w-28 touch-none select-none sm:h-32 sm:w-32"
      onPointerDown={(e) => {
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current === e.pointerId) update(e.clientX, e.clientY);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      aria-label="Movement Joystick"
    >
      <img
        src={`${UI_DIR}/joystick_base.png`}
        alt=""
        className="h-full w-full object-contain opacity-90 drop-shadow-xl"
        draggable={false}
      />
      <img
        src={`${UI_DIR}/joystick_knob.png`}
        alt=""
        className="pointer-events-none absolute top-1/2 left-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-lg sm:h-16 sm:w-16"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        draggable={false}
      />
    </div>
  );
};

export const TurtleHeroesHud: React.FC<TurtleHeroesHudProps> = ({
  state,
  onStart,
  onNextLevel,
  onRestart,
  onSetDifficulty,
  onSetPlayers,
  onSetDisplayMode,
  onSetControlPreset,
  onAirPlay,
  onJoyMove,
  onJumpChange,
  onAttack,
  onDodge,
}) => {
  const showTouchControls = state.phase === 'playing' && state.displayMode === 'mobile' && !state.cameraControlActive;
  const paddedStars = String(state.stars).padStart(3, '0');

  if (state.phase === 'loading') {
    return (
      <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center">
        <img
          src={`${UI_DIR}/star.png`}
          alt=""
          className="h-16 w-16 animate-pulse object-contain drop-shadow-[0_0_24px_rgba(250,204,21,0.75)]"
          draggable={false}
        />
        <p className="font-display mt-3 text-xl font-black text-amber-100">
          Loading Turtle Heroes Assets...
        </p>
        <div className="mt-4 h-3 w-56 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-200"
            style={{ width: `${Math.round(state.loadProgress * 100)}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Minimal Concept-Matched HUD */}
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1" aria-label="Hearts">
            {Array.from({ length: state.maxHearts }).map((_, i) => (
              <img
                key={i}
                src={`${UI_DIR}/${i < state.hearts ? 'heart_full' : 'heart_empty'}.png`}
                alt=""
                className="h-9 w-9 object-contain drop-shadow-[0_3px_10px_rgba(15,23,42,0.55)] sm:h-11 sm:w-11"
                draggable={false}
              />
            ))}
          </div>
          {state.powerLeft > 0 && state.phase === 'playing' && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-cyan-200/70 bg-slate-950/65 px-2.5 py-0.5 text-xs font-black text-cyan-200 shadow-lg">
              <img src={`${UI_DIR}/power_orb.png`} alt="" className="h-5 w-5 object-contain" draggable={false} />
              <span className="tabular-nums">{Math.ceil(state.powerLeft)}s</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {state.phase === 'playing' && (
            <button
              type="button"
              onClick={() => onSetDisplayMode(state.displayMode === 'tv' ? 'mobile' : 'tv')}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-slate-950/55 text-amber-100 transition-colors hover:bg-slate-900/80"
              title={state.displayMode === 'tv' ? 'Switch to Mobile Touch Controls' : 'Switch to Clean TV Mode'}
              aria-label="Toggle TV or Mobile HUD"
            >
              {state.displayMode === 'tv' ? <Tv className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
            </button>
          )}
          {state.airPlayAvailable && (
            <button
              type="button"
              onClick={onAirPlay}
              className="pointer-events-auto flex h-10 items-center gap-1 rounded-full border border-cyan-200/50 bg-slate-950/55 px-3 text-xs font-black text-cyan-100 hover:bg-slate-900/80"
              title="AirPlay to Apple TV"
            >
              <Tv className="h-4 w-4" />
              <span className="hidden sm:inline">AirPlay</span>
            </button>
          )}
          <div className="flex items-center gap-2 rounded-full border border-amber-200/55 bg-slate-950/55 px-3.5 py-1 shadow-xl sm:px-4">
            <img src={`${UI_DIR}/star.png`} alt="" className="h-8 w-8 object-contain drop-shadow sm:h-9 sm:w-9" draggable={false} />
            <span className="font-display text-2xl font-black tracking-tight text-amber-100 tabular-nums sm:text-3xl">
              {paddedStars}
            </span>
          </div>
        </div>
      </div>

      {/* Title Screen */}
      {state.phase === 'title' && (
        <div className="pointer-events-auto flex flex-1 flex-col items-center justify-center p-2 text-center">
          <div className="max-w-lg rounded-[2rem] border-2 border-amber-200/65 bg-slate-950/76 px-6 py-6 shadow-2xl sm:px-9 sm:py-7">
            <div className="flex items-center justify-center gap-2 text-amber-200">
              <img src={`${UI_DIR}/star.png`} alt="" className="h-7 w-7 object-contain" draggable={false} />
              <span className="text-xs font-black tracking-[0.2em] uppercase">Rooftop Adventure</span>
              <img src={`${UI_DIR}/star.png`} alt="" className="h-7 w-7 object-contain" draggable={false} />
            </div>
            <h1 className="font-display mt-1 text-3xl font-black tracking-tight text-white drop-shadow sm:text-5xl">
              Turtle Heroes
            </h1>

            {/* Compact Toggle Options */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <div className="flex rounded-full border border-white/25 bg-slate-900/90 p-1">
                <button
                  type="button"
                  onClick={() => onSetPlayers(1)}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black transition-colors ${
                    state.players === 1 ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>1P</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetPlayers(2)}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black transition-colors ${
                    state.players === 2 ? 'bg-purple-400 text-slate-950' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>2P Co-op</span>
                </button>
              </div>

              <div className="flex rounded-full border border-white/25 bg-slate-900/90 p-1">
                <button
                  type="button"
                  onClick={() => onSetDifficulty('easy')}
                  className={`rounded-full px-3 py-1 text-xs font-black transition-colors ${
                    state.difficulty === 'easy' ? 'bg-emerald-400 text-slate-950' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  Easy (3–6)
                </button>
                <button
                  type="button"
                  onClick={() => onSetDifficulty('adventure')}
                  className={`rounded-full px-3 py-1 text-xs font-black transition-colors ${
                    state.difficulty === 'adventure' ? 'bg-rose-400 text-slate-950' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  Adventure
                </button>
              </div>

              <div className="flex rounded-full border border-white/25 bg-slate-900/90 p-1">
                <button
                  type="button"
                  onClick={() => onSetDisplayMode('mobile')}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black transition-colors ${
                    state.displayMode === 'mobile' ? 'bg-sky-400 text-slate-950' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetDisplayMode('tv')}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black transition-colors ${
                    state.displayMode === 'tv' ? 'bg-sky-400 text-slate-950' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <Tv className="h-3.5 w-3.5" />
                  <span>TV</span>
                </button>
              </div>

              {state.cameraControlActive && (
                <button
                  type="button"
                  onClick={() => onSetControlPreset(state.controlPreset === 'couch' ? 'standard' : 'couch')}
                  className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-black ${
                    state.controlPreset === 'couch'
                      ? 'border-cyan-200 bg-cyan-500/80 text-slate-950'
                      : 'border-white/25 bg-slate-900/90 text-slate-200'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{state.controlPreset === 'couch' ? 'Couch Mode ON' : 'Full Motion'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              data-motion-card="true"
              onClick={onStart}
              className="mt-5 inline-flex min-h-[56px] items-center gap-2.5 rounded-full border-4 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 px-10 py-2.5 text-2xl font-black text-slate-950 shadow-[0_10px_28px_rgba(245,158,11,0.45)] transition-transform hover:scale-105 active:scale-95"
            >
              <Play className="h-6 w-6 fill-slate-950" />
              <span>PLAY</span>
            </button>

            <p className="mt-3 text-[11px] font-bold text-slate-200 sm:text-xs">
              {state.cameraControlActive
                ? state.controlPreset === 'couch'
                  ? 'Couch Mode: Tilt head to steer · Raise wrists to jump · Jab to punch (no jumping needed!)'
                  : 'Motion: Auto-walk · Raise hands to jump · Tilt head to steer · Punch to attack'
                : state.players === 2
                ? 'P1: WASD + F/G · P2: Arrows + K/L · Shift to Dodge'
                : 'Arrows / WASD · Space Jump · F Punch · G Kick · Shift Dodge'}
            </p>
          </div>
        </div>
      )}

      {/* Level Clear / Complete / Game Over Overlay */}
      {(state.phase === 'level-clear' || state.phase === 'complete' || state.phase === 'gameover') && (
        <div className="pointer-events-auto flex flex-1 items-center justify-center p-4">
          <div className="flex flex-col items-center rounded-[2rem] border-4 border-amber-200/80 bg-slate-950/86 px-8 py-7 text-center shadow-2xl">
            <img src={`${UI_DIR}/star.png`} alt="" className="h-16 w-16 object-contain drop-shadow" draggable={false} />
            <h2 className="font-display mt-2 text-3xl font-black text-white sm:text-4xl">
              {state.phase === 'complete'
                ? 'Rooftop Champions!'
                : state.phase === 'level-clear'
                ? `${state.levelName} Clear!`
                : 'Try Again!'}
            </h2>
            <div className="mt-4 flex items-center gap-6">
              <div className="flex items-center gap-2">
                <img src={`${UI_DIR}/star.png`} alt="" className="h-8 w-8 object-contain" draggable={false} />
                <span className="text-2xl font-black text-amber-200 tabular-nums">
                  {state.stars}/{state.totalStars}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <img src={`${UI_DIR}/power_orb.png`} alt="" className="h-8 w-8 object-contain" draggable={false} />
                <span className="text-2xl font-black text-cyan-200 tabular-nums">{state.robotsHelped}</span>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                data-motion-card="true"
                onClick={onRestart}
                className="flex min-h-[50px] items-center gap-2 rounded-full border-2 border-white/40 bg-slate-800 px-6 py-2 text-base font-black text-white hover:scale-105 active:scale-95"
              >
                <RotateCcw className="h-5 w-5" />
                <span>{state.phase === 'complete' ? 'Play Again' : 'Retry'}</span>
              </button>
              {state.phase === 'level-clear' && (
                <button
                  type="button"
                  data-motion-card="true"
                  onClick={onNextLevel}
                  className="flex min-h-[50px] items-center gap-2 rounded-full border-4 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 px-7 py-2 text-lg font-black text-slate-950 shadow-xl hover:scale-105 active:scale-95"
                >
                  <Play className="h-5 w-5 fill-slate-950" />
                  <span>Next Level</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Controls using EXACT Supplied Atlas Artwork! */}
      {showTouchControls ? (
        <div className="flex w-full items-end justify-between pb-1">
          <TouchJoystick onMove={onJoyMove} />
          <div className="pointer-events-auto flex items-end gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onDodge();
              }}
              className="mb-1 flex h-12 items-center rounded-full border border-white/45 bg-slate-950/55 px-3 text-[11px] font-black text-amber-100 active:scale-90"
              aria-label="Dodge"
            >
              Dodge
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJumpChange(true);
              }}
              onPointerUp={() => onJumpChange(false)}
              onPointerCancel={() => onJumpChange(false)}
              onPointerLeave={() => onJumpChange(false)}
              className="h-20 w-20 touch-none select-none active:scale-90 sm:h-22 sm:w-22"
              aria-label="Jump"
            >
              <img src={`${UI_DIR}/jump_button.png`} alt="" className="h-full w-full object-contain drop-shadow-xl" draggable={false} />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAttack('punch');
              }}
              onDoubleClick={() => onAttack('kick')}
              className="h-20 w-20 touch-none select-none active:scale-90 sm:h-22 sm:w-22"
              aria-label="Punch"
            >
              <img src={`${UI_DIR}/punch_button.png`} alt="" className="h-full w-full object-contain drop-shadow-xl" draggable={false} />
            </button>
          </div>
        </div>
      ) : (
        <div className="h-1" />
      )}
    </div>
  );
};
