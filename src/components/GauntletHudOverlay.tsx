import React from 'react';
import {
  Camera,
  Flame,
  Footprints,
  Gamepad2,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  User,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type GauntletPhase = 'title' | 'playing' | 'paused' | 'gameover';

export interface GauntletHudState {
  phase: GauntletPhase;
  twoPlayer: boolean;
  score: number;
  bestScore: number;
  combo: number;
  wave: number;
  p1Health: number;
  p2Health: number;
  maxHealth: number;
  p1Status: string | null;
  p2Status: string | null;
  syncBanner: string | null;
  hint: string | null;
}

interface GauntletHudProps {
  hud: GauntletHudState;
  controlMode: ControlMode;
  onChangeControlMode: (mode: ControlMode) => void;
  onToggleTwoPlayer: (twoPlayer: boolean) => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onPauseToggle: () => void;
  onP1Move: (x: number) => void;
  onP1Jump: (pressed: boolean) => void;
  onP1Crouch: (crouch: boolean) => void;
  onP1Punch: () => void;
  onP1Kick: () => void;
}

export const GauntletHudOverlay: React.FC<GauntletHudProps> = ({
  hud,
  controlMode,
  onChangeControlMode,
  onToggleTwoPlayer,
  onStart,
  onResume,
  onRestart,
  onPauseToggle,
  onP1Move,
  onP1Jump,
  onP1Crouch,
  onP1Punch,
  onP1Kick,
}) => {
  const isTouchMode = controlMode === 'touch';

  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5"
      style={{
        paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {hud.phase !== 'title' ? (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 shadow-lg sm:gap-4 sm:px-4">
            {/* P1 HP */}
            <div className="flex items-center gap-1.5">
              <span className="font-arcade text-xs font-extrabold text-amber-300">P1</span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      idx < hud.p1Health
                        ? 'fill-amber-400 text-amber-300'
                        : 'fill-slate-800 text-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {hud.twoPlayer && (
              <>
                <div className="h-4 w-px bg-white/15" aria-hidden="true" />
                <div className="flex items-center gap-1.5">
                  <span className="font-arcade text-xs font-extrabold text-cyan-300">P2</span>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                      <Heart
                        key={idx}
                        className={`h-3.5 w-3.5 ${
                          idx < hud.p2Health
                            ? 'fill-cyan-400 text-cyan-300'
                            : 'fill-slate-800 text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="h-4 w-px bg-white/15" aria-hidden="true" />

            {/* Team Score + Wave */}
            <div className="flex items-center gap-2">
              <span className="font-arcade text-xs font-bold text-slate-300">
                W{hud.wave}
              </span>
              <span className="font-arcade text-sm font-extrabold text-amber-300">
                {String(hud.score).padStart(6, '0')}
              </span>
              {hud.combo > 1 && (
                <span className="font-arcade text-xs font-bold text-cyan-300">
                  x{hud.combo}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2">
            <span className="font-display text-sm font-bold text-cyan-300 sm:text-base">
              Sky Gauntlet 2P · Co-Op Motion Smash
            </span>
          </div>
        )}

        {(hud.phase === 'playing' || hud.phase === 'paused') && (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onPauseToggle}
              aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
              className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/90 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              {hud.phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span className="hidden sm:inline">{hud.phase === 'paused' ? 'Resume' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              aria-label="Restart Sky Gauntlet"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-950/90 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Center Overlays */}
      <div
        data-motion-modal={hud.phase !== 'playing' ? 'true' : undefined}
        className="flex flex-1 flex-col items-center justify-center px-2"
      >
        {hud.syncBanner && hud.phase === 'playing' && (
          <div className="mb-3 rounded-xl border border-amber-300/60 bg-slate-950/92 px-4 py-2 text-center shadow-xl">
            <div className="flex items-center justify-center gap-2 text-sm font-extrabold text-amber-300">
              <Sparkles className="h-4 w-4" />
              <span>{hud.syncBanner}</span>
            </div>
          </div>
        )}

        {hud.phase === 'title' && (
          <div className="pointer-events-auto max-h-[88dvh] w-full max-w-xl touch-pan-y overflow-y-auto rounded-2xl border border-cyan-400/30 bg-slate-950/92 p-4 text-center shadow-2xl sm:p-6 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3">
            <p className="text-[11px] font-semibold tracking-wider text-cyan-300 uppercase sm:text-xs">
              2-Player Side-by-Side Camera Motion Runner
            </p>
            <h1 className="font-display mt-0.5 text-xl font-extrabold text-white sm:text-4xl [@media(max-height:540px)]:text-lg text-balance">
              Sky Gauntlet 2P
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Stand side-by-side in front of the iPhone camera (P1 Left · P2 Right)! Jab golden
              targets, kick low mines, squat under laser beams, and jump over spikes for Co-Op Sync
              combos.
            </p>

            {/* 1P vs 2P Toggle */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onToggleTwoPlayer(false)}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors sm:text-sm ${
                  !hud.twoPlayer
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <User className="h-4 w-4" />
                <span>1 Player Solo</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleTwoPlayer(true)}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors sm:text-sm ${
                  hud.twoPlayer
                    ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                    : 'border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>2 Players Co-Op</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs text-slate-200 sm:grid-cols-4">
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="flex items-center gap-1 font-semibold text-amber-300">
                  <Zap className="h-3.5 w-3.5" />
                  <span>Gold Cube</span>
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Jab / E / Enter</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="flex items-center gap-1 font-semibold text-rose-300">
                  <Footprints className="h-3.5 w-3.5" />
                  <span>Low Mine</span>
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Knee Kick / K / Shift</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="flex items-center gap-1 font-semibold text-fuchsia-300">
                  <Flame className="h-3.5 w-3.5" />
                  <span>High Laser</span>
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Squat / S / Down</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="flex items-center gap-1 font-semibold text-cyan-300">
                  <Wind className="h-3.5 w-3.5" />
                  <span>Spike Gate</span>
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Hands Up / Space / Up</div>
              </div>
            </div>

            <div className="mt-3 text-xs text-slate-400">
              Best Team Score:{' '}
              <span className="font-arcade font-bold text-amber-300">{hud.bestScore}</span>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-cyan-400 px-7 py-3 text-sm font-bold text-slate-950 shadow-md transition-transform hover:bg-cyan-300 active:scale-95"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>Start {hud.twoPlayer ? '2P Co-Op' : 'Solo'} Run</span>
            </button>
          </div>
        )}

        {hud.phase === 'paused' && (
          <div className="pointer-events-auto max-h-[88dvh] w-full max-w-sm touch-pan-y overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/94 p-4 text-center shadow-2xl sm:p-6 [@media(max-height:540px)]:max-w-md [@media(max-height:540px)]:p-3">
            <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Wave {hud.wave} · Score {hud.score}
            </p>

            <div className="mt-4 rounded-xl border border-white/10 bg-slate-900/90 p-3 text-left">
              <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Control Mode
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeControlMode('touch')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors ${
                    controlMode === 'touch'
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-white/15 bg-slate-950 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Gamepad2 className="h-4 w-4" />
                  <span>Touch Dongle</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeControlMode('camera')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors ${
                    controlMode === 'camera'
                      ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                      : 'border-white/15 bg-slate-950 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Camera className="h-4 w-4" />
                  <span>Camera Motion</span>
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResume}
                className="min-h-[44px] rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="min-h-[44px] rounded-lg border border-white/15 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
              >
                Restart
              </button>
            </div>
          </div>
        )}

        {hud.phase === 'gameover' && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-cyan-400/35 bg-slate-950/94 p-6 text-center shadow-2xl">
            <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
              Gauntlet Complete · Wave {hud.wave}
            </p>
            <h2 className="font-display mt-1 text-3xl font-extrabold text-white">Run Finished</h2>
            <p className="mt-2 text-sm text-slate-300">
              Team Score:{' '}
              <span className="font-arcade font-bold text-amber-300">{hud.score}</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Best: <span className="font-arcade text-cyan-300">{hud.bestScore}</span>
            </p>
            <button
              type="button"
              onClick={onRestart}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-400 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Run Again</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      {hud.phase === 'playing' && (
        <div className="flex flex-col items-center gap-2">
          {hud.hint && (
            <div className="max-w-[92vw] rounded-lg border border-white/15 bg-slate-950/90 px-3.5 py-1.5 text-center text-xs font-medium text-cyan-200 shadow-md">
              {hud.hint}
            </div>
          )}

          {isTouchMode ? (
            <TouchControls
              onMove={(x, y) => {
                onP1Move(x);
                onP1Crouch(y > 0.48);
              }}
              onJumpChange={onP1Jump}
              onPunchChange={(pressed) => {
                if (pressed) onP1Punch();
              }}
              onKickChange={(pressed) => {
                if (pressed) onP1Kick();
              }}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-cyan-400/25 bg-slate-950/90 px-4 py-2 text-xs text-slate-300 shadow-lg">
              <span className="font-bold text-amber-300">P1 (Left):</span>
              <span>A/D · W/Space · S · E Punch · K Kick</span>
              {hud.twoPlayer && (
                <>
                  <span className="text-slate-600">|</span>
                  <span className="font-bold text-cyan-300">P2 (Right):</span>
                  <span>←/→ · ↑ Jump · ↓ Squat · Enter Punch · Shift Kick</span>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
