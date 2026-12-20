import React, { useRef, useState } from 'react';
import { ArrowUp, Hand, Play, RotateCcw } from 'lucide-react';

export type TurtlePhase = 'title' | 'playing' | 'level-clear' | 'complete' | 'gameover';

export interface TurtleHudState {
  phase: TurtlePhase;
  levelIndex: number;
  levelCount: number;
  levelName: string;
  hearts: number;
  stars: number;
  robotsBopped: number;
  isPortrait: boolean;
  controlMode: 'touch' | 'camera';
  activeHero: 'duo' | 'karate';
}

interface TurtleRooftopsHudProps {
  state: TurtleHudState;
  onStart: () => void;
  onNextLevel: () => void;
  onPlayAgain: () => void;
  onToggleHeroStyle: () => void;
  onJoyMove: (x: number) => void;
  onJumpChange: (held: boolean) => void;
  onPunch: () => void;
}

const HEART_IMG = '/assets/turtle_bundle/glossy_heart.png';
const STAR_IMG = '/assets/turtle_bundle/golden_star.png';

export const TurtleRooftopsHud: React.FC<TurtleRooftopsHudProps> = ({
  state,
  onStart,
  onNextLevel,
  onPlayAgain,
  onToggleHeroStyle,
  onJoyMove,
  onJumpChange,
  onPunch,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);

  const updateKnob = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    const ox = dx * scale;
    const oy = dy * scale;
    setKnobOffset({ x: ox, y: oy });
    const normX = Math.max(-1, Math.min(1, ox / Math.max(1, maxR)));
    onJoyMove(Math.abs(normX) > 0.14 ? normX : 0);
  };

  const resetKnob = () => {
    joyPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoyMove(0);
  };

  const starLabel = String(state.stars).padStart(3, '0');

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5">
      {/* Concept-master top HUD: 3 glossy heart images (left) + golden star pill 024 (right) */}
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex items-center gap-1 sm:gap-1.5" aria-label="Hearts">
          {[0, 1, 2].map((idx) => (
            <img
              key={idx}
              src={HEART_IMG}
              alt=""
              draggable={false}
              className={`h-8 w-8 sm:h-11 sm:w-11 select-none drop-shadow-[0_3px_8px_rgba(127,29,29,0.55)] transition-transform duration-300 ${
                idx < state.hearts ? 'scale-100 opacity-100' : 'scale-75 opacity-25 grayscale'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          {state.phase === 'playing' && (
            <span className="hidden rounded-full border border-amber-200/40 bg-slate-950/55 px-3 py-1 text-xs font-black tracking-wider text-amber-100 uppercase sm:inline-block">
              L{state.levelIndex + 1}/{state.levelCount}
            </span>
          )}
          <div className="flex items-center gap-1.5 rounded-full border border-amber-200/50 bg-slate-950/60 px-3 py-1 shadow-lg sm:gap-2 sm:px-4 sm:py-1.5">
            <img
              src={STAR_IMG}
              alt=""
              draggable={false}
              className="h-6 w-6 sm:h-8 sm:w-8 select-none drop-shadow-[0_2px_8px_rgba(250,204,21,0.65)]"
            />
            <span className="font-display text-xl font-black tracking-wide text-white tabular-nums sm:text-3xl">
              {starLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Title Screen */}
      {state.phase === 'title' && (
        <div className="pointer-events-auto flex flex-1 flex-col items-center justify-center text-center">
          <div className="rounded-[2rem] border-2 border-amber-200/60 bg-slate-950/68 px-7 py-6 shadow-2xl sm:px-10 sm:py-8">
            <h1 className="font-display text-3xl font-black tracking-tight text-amber-100 drop-shadow sm:text-5xl">
              Ninja Rooftops
            </h1>
            <p className="mt-1.5 text-xs font-bold text-amber-200/90 sm:text-sm">
              Adaptive 9:16 Mobile & 16:9 TV · Reusable Asset Bundle
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-motion-card="true"
                onClick={onStart}
                className="flex min-h-[56px] items-center gap-2.5 rounded-full border-4 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 px-9 py-2.5 text-xl font-black text-slate-950 shadow-[0_8px_24px_rgba(245,158,11,0.45)] transition-transform hover:scale-105 active:scale-95"
              >
                <Play className="h-6 w-6 fill-slate-950" />
                <span>PLAY</span>
              </button>
              <button
                type="button"
                onClick={onToggleHeroStyle}
                className="min-h-[48px] rounded-full border border-white/40 bg-slate-800/85 px-5 py-2 text-xs font-black text-white transition-colors hover:bg-slate-700"
              >
                {state.activeHero === 'duo' ? 'Hero: Scarf Duo' : 'Hero: Karate Sheet'}
              </button>
            </div>
            <p className="mt-3 text-[11px] font-semibold text-slate-200/90 sm:text-xs">
              {state.controlMode === 'camera'
                ? 'Lean to run · Hands up to jump · Jab to punch mini-robots!'
                : 'Arrows/Joystick to move · Space/Arrow button to jump · F/Fist to punch!'}
            </p>
          </div>
        </div>
      )}

      {/* Level Clear / Victory / Game Over Modal */}
      {(state.phase === 'level-clear' || state.phase === 'complete' || state.phase === 'gameover') && (
        <div className="pointer-events-auto flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center rounded-[2rem] border-4 border-amber-200/80 bg-slate-950/84 px-8 py-6 text-center shadow-2xl">
            <img src={STAR_IMG} alt="" className="h-14 w-14 drop-shadow-xl" />
            <h2 className="font-display mt-2 text-2xl font-black text-white sm:text-4xl">
              {state.phase === 'gameover'
                ? 'Try Again!'
                : state.phase === 'complete'
                ? 'Rooftops Mastered!'
                : `${state.levelName} Clear!`}
            </h2>
            <div className="mt-4 flex items-center gap-6">
              <div className="flex items-center gap-2">
                <img src={STAR_IMG} alt="" className="h-7 w-7" />
                <span className="text-2xl font-black text-amber-200 tabular-nums">{starLabel}</span>
              </div>
              <div className="text-sm font-black text-cyan-200">
                {state.robotsBopped} Bots Bopped
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                data-motion-card="true"
                onClick={onPlayAgain}
                className="flex min-h-[50px] items-center gap-2 rounded-full border-2 border-white/40 bg-slate-800 px-6 py-2 text-base font-black text-white transition-transform hover:scale-105 active:scale-95"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Replay</span>
              </button>
              {state.phase === 'level-clear' && (
                <button
                  type="button"
                  data-motion-card="true"
                  onClick={onNextLevel}
                  className="flex min-h-[50px] items-center gap-2 rounded-full border-4 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 px-7 py-2 text-lg font-black text-slate-950 shadow-xl transition-transform hover:scale-105 active:scale-95"
                >
                  <Play className="h-5 w-5 fill-slate-950" />
                  <span>Next</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Concept-master mobile/adaptive touch controls: round joystick (left) + Jump & Fist buttons (right) */}
      {state.phase === 'playing' && (
        <div
          className={`flex w-full items-end justify-between pb-1 ${
            state.isPortrait ? 'opacity-100' : 'opacity-70 hover:opacity-100 transition-opacity'
          }`}
        >
          {/* Virtual Joystick */}
          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              joyPointerId.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateKnob(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyPointerId.current !== e.pointerId) return;
              updateKnob(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (joyPointerId.current === e.pointerId) resetKnob();
            }}
            onPointerCancel={resetKnob}
            className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-white/55 bg-slate-950/35 shadow-xl sm:h-20 sm:w-20"
            aria-label="Movement joystick"
          >
            <div
              style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
              className="h-10 w-10 rounded-full border-2 border-white/85 bg-white/45 shadow-md"
            />
          </div>

          {/* Right Action Cluster: Jump (up arrow) + Karate Punch (fist) */}
          <div className="pointer-events-auto flex flex-col items-end gap-2.5 sm:flex-row sm:items-center sm:gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJumpChange(true);
              }}
              onPointerUp={() => onJumpChange(false)}
              onPointerLeave={() => onJumpChange(false)}
              onPointerCancel={() => onJumpChange(false)}
              className="flex h-16 w-16 touch-none items-center justify-center rounded-full border-2 border-white/80 bg-slate-950/42 text-white shadow-xl transition-transform active:scale-90 sm:h-14 sm:w-14"
              aria-label="Jump"
            >
              <ArrowUp className="h-8 w-8 stroke-[3]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onPunch();
              }}
              className="flex h-16 w-16 touch-none items-center justify-center rounded-full border-2 border-amber-200/85 bg-slate-950/48 text-amber-100 shadow-xl transition-transform active:scale-90 sm:h-14 sm:w-14"
              aria-label="Karate Punch"
            >
              <Hand className="h-7 w-7 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
