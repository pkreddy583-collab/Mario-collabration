import React from 'react';
import {
  Camera,
  Gamepad2,
  Hammer,
  Heart,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type IceClimberPhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface IceClimberHudState {
  phase: IceClimberPhase;
  controlMode: ControlMode;
  twoPlayer: boolean;
  mountainIndex: number;
  mountainCount: number;
  mountainName: string;
  floor: number;
  maxFloor: number;
  lives: number;
  score: number;
  veggies: number;
  bannerText: string | null;
}

interface IceClimberHudProps {
  hud: IceClimberHudState;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onNextMountain: () => void;
  onSelectMountain: (idx: number) => void;
  onToggleTwoPlayer: (two: boolean) => void;
  onControlModeChange: (mode: ControlMode) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchJumpChange: (pressed: boolean) => void;
  onTouchHammerChange: (pressed: boolean) => void;
  onExitToLobby: () => void;
}

const MOUNTAIN_NAMES = ['Frostbite Ridge', 'Glacier Spire', 'Aurora Crown'];

export const IceClimberHudOverlay: React.FC<IceClimberHudProps> = ({
  hud,
  onStart,
  onTogglePause,
  onRestart,
  onNextMountain,
  onSelectMountain,
  onToggleTwoPlayer,
  onControlModeChange,
  onTouchMove,
  onTouchJumpChange,
  onTouchHammerChange,
  onExitToLobby,
}) => {
  const pct = Math.min(100, Math.round((hud.floor / Math.max(1, hud.maxFloor)) * 100));

  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5 select-none"
      style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
    >
      {/* Split Corner HUD */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-xl border border-cyan-300/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-cyan-200 shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            <Mountain className="h-3.5 w-3.5 text-cyan-300" />
            <span>
              FL {hud.floor}/{hud.maxFloor} · {pct}%
            </span>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-rose-400/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-white shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
            <span>{hud.lives}</span>
          </div>
          <div className="rounded-xl border border-amber-300/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-amber-300 shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            VEG {hud.veggies}
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <div className="rounded-xl border border-white/15 bg-slate-950/92 px-2.5 py-1.5 text-xs font-black tabular-nums text-amber-200 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            {String(hud.score).padStart(6, '0')}
          </div>
          {hud.phase === 'playing' && (
            <button
              type="button"
              onClick={onTogglePause}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-slate-950/92 text-white hover:border-cyan-300 [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:w-7 [@media(max-height:540px)]:rounded-lg"
              aria-label="Pause"
            >
              <Pause className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" />
            </button>
          )}
        </div>
      </div>

      {hud.bannerText && hud.phase === 'playing' && (
        <div className="mx-auto rounded-xl border border-cyan-300/60 bg-slate-950/92 px-4 py-1 text-center text-xs font-black text-cyan-200 shadow-lg">
          <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-amber-300" />
          {hud.bannerText}
        </div>
      )}

      {hud.phase !== 'playing' && (
        <div
          data-motion-modal="true"
          className="pointer-events-auto mx-auto my-auto max-h-[90dvh] w-full max-w-md touch-pan-y overflow-y-auto rounded-2xl border border-cyan-300/40 bg-slate-950/95 p-4 text-center shadow-2xl sm:p-5 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3"
        >
          {hud.phase === 'title' && (
            <div className="space-y-3 [@media(max-height:540px)]:grid [@media(max-height:540px)]:grid-cols-[1fr_1.1fr] [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-3.5 [@media(max-height:540px)]:space-y-0">
              <div className="space-y-2.5 [@media(max-height:540px)]:text-left">
                <div>
                  <p className="text-[11px] font-black tracking-widest text-cyan-300 uppercase">
                    Horizontal Mountain Smash · 1–2P Co-Op
                  </p>
                  <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                    ICE CLIMBER: FROST PEAK
                  </h2>
                  <p className="mt-1 text-xs text-slate-300 [@media(max-height:540px)]:text-[11px]">
                    Smash overhead ice bricks, bonk Yetis &amp; Nitpickers, collect bonus veggies, and grab the Condor!
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-slate-900/80 p-2 text-left text-[11px] text-slate-300 space-y-0.5 [@media(max-height:540px)]:text-[10px]">
                  <div>
                    <strong className="text-cyan-300">Move:</strong> A/D or Stick (P2: Arrows)
                  </div>
                  <div>
                    <strong className="text-amber-300">Smash Ice:</strong> Space/W or Jump (P2: ↑)
                  </div>
                  <div>
                    <strong className="text-rose-300">Mallet:</strong> E / Punch (P2: Enter)
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 [@media(max-height:540px)]:space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleTwoPlayer(false)}
                    className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold ${
                      !hud.twoPlayer
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>1P Popo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTwoPlayer(true)}
                    className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold ${
                      hud.twoPlayer
                        ? 'border-rose-300 bg-rose-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>2P Co-Op</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {MOUNTAIN_NAMES.map((name, i) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onSelectMountain(i)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-extrabold ${
                        hud.mountainIndex === i
                          ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                          : 'border-white/15 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div>Peak {i + 1}</div>
                      <div className="truncate font-semibold opacity-80">{name.split(' ')[0]}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onControlModeChange('touch')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                      hud.controlMode === 'touch'
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    Touch / Keys
                  </button>
                  <button
                    type="button"
                    onClick={() => onControlModeChange('camera')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                      hud.controlMode === 'camera'
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Camera
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onStart}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-2.5 text-sm font-black text-slate-950 shadow-lg hover:bg-cyan-300"
                >
                  <Play className="h-4 w-4 fill-current" />
                  CLIMB {hud.mountainName.toUpperCase()}
                </button>
              </div>
            </div>
          )}

          {hud.phase === 'paused' && (
            <div className="space-y-3">
              <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                PAUSED
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="rounded-xl bg-cyan-400 py-2.5 text-xs font-black text-slate-950"
                >
                  RESUME
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex items-center justify-center gap-1 rounded-xl border border-white/20 bg-slate-900 py-2.5 text-xs font-bold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  RESTART
                </button>
              </div>
              <button
                type="button"
                onClick={onExitToLobby}
                className="w-full rounded-xl border border-white/10 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Back to Lobby
              </button>
            </div>
          )}

          {(hud.phase === 'victory' || hud.phase === 'gameover') && (
            <div className="space-y-3">
              {hud.phase === 'victory' && <Trophy className="mx-auto h-9 w-9 text-amber-300" />}
              <p
                className={`text-xs font-black tracking-widest uppercase ${
                  hud.phase === 'victory' ? 'text-cyan-300' : 'text-rose-400'
                }`}
              >
                {hud.phase === 'victory' ? 'Condor Grabbed!' : 'Mountain Frozen'}
              </p>
              <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                {hud.phase === 'victory' ? 'SUMMIT CONQUERED!' : 'GAME OVER'}
              </h2>
              <p className="text-xs text-slate-300 tabular-nums">
                Score: <strong className="text-amber-300">{hud.score}</strong> · Veggies:{' '}
                <strong className="text-emerald-300">{hud.veggies}</strong>
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {hud.phase === 'victory' && hud.mountainIndex + 1 < hud.mountainCount && (
                  <button
                    type="button"
                    onClick={onNextMountain}
                    className="rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950"
                  >
                    NEXT MOUNTAIN
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRestart}
                  className="rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-black text-slate-950"
                >
                  PLAY AGAIN
                </button>
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="rounded-xl border border-white/20 bg-slate-900 px-5 py-2.5 text-xs font-bold text-white"
                >
                  LOBBY
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {hud.phase === 'playing' && hud.controlMode === 'touch' && (
        <TouchControls
          onMove={onTouchMove}
          onJumpChange={onTouchJumpChange}
          onPunchChange={onTouchHammerChange}
          onKickChange={(pressed) => {
            if (pressed) onTouchHammerChange(true);
            else onTouchHammerChange(false);
          }}
        />
      )}

      {hud.phase === 'playing' && hud.controlMode === 'camera' && (
        <div className="mx-auto flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-slate-950/88 px-3 py-1 text-[11px] text-cyan-200">
          <Hammer className="h-3.5 w-3.5 text-amber-300" />
          <span>Jump to Break Ceiling Ice · Fake-Run / Lean L-R · Throw Hand = Mallet!</span>
        </div>
      )}
    </div>
  );
};
