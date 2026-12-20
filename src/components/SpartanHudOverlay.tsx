import React, { useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flame,
  Gamepad2,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { SPARTAN_FLOORS } from '../games/spartanLevels';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type SpartanGamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface SpartanActivePowerUps {
  dragon_flame: number;
  lightning_tornado: number;
  iron_shield_hits: number;
  golden_tea: number;
}

export interface SpartanHudState {
  phase: SpartanGamePhase;
  floorIndex: number;
  floorCount: number;
  floorName: string;
  clearedFloors: number[];
  health: number;
  maxHealth: number;
  score: number;
  combo: number;
  progress: number;
  grabbed: boolean;
  shakeProgress: number;
  bossActive: boolean;
  bossName: string;
  bossHealth: number;
  bossMaxHealth: number;
  isCrouching: boolean;
  activePowerUps: SpartanActivePowerUps;
  hint: string | null;
}

export interface SpartanHudProps {
  hud: SpartanHudState;
  controlMode: ControlMode;
  onChangeControlMode: (mode: ControlMode) => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onSelectFloor: (index: number) => void;
  onNextFloor: () => void;
  onPauseToggle: () => void;
  onMoveDir: (dx: number) => void;
  onCrouchChange: (crouch: boolean) => void;
  onJumpPress: () => void;
  onPunchPress: () => void;
  onKickPress: () => void;
}

export const SpartanHudOverlay: React.FC<SpartanHudProps> = ({
  hud,
  controlMode,
  onChangeControlMode,
  onStart,
  onResume,
  onRestart,
  onSelectFloor,
  onNextFloor,
  onPauseToggle,
  onMoveDir,
  onCrouchChange,
  onJumpPress,
  onPunchPress,
  onKickPress,
}) => {
  const [controlsOpen, setControlsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight >= 520 : true
  );

  const isTouchMode = controlMode === 'touch';

  const powerUpBadges = [
    {
      key: 'dragon_flame',
      label: 'Dragon Flame',
      val: `${Math.ceil(hud.activePowerUps.dragon_flame)}s`,
      active: hud.activePowerUps.dragon_flame > 0.1,
      icon: Flame,
      style: 'border-orange-400/50 bg-slate-950/90 text-orange-300',
    },
    {
      key: 'lightning_tornado',
      label: 'Tornado Kicks',
      val: `${Math.ceil(hud.activePowerUps.lightning_tornado)}s`,
      active: hud.activePowerUps.lightning_tornado > 0.1,
      icon: Zap,
      style: 'border-cyan-400/50 bg-slate-950/90 text-cyan-300',
    },
    {
      key: 'iron_shield',
      label: 'Iron Shield',
      val: `${hud.activePowerUps.iron_shield_hits} hits`,
      active: hud.activePowerUps.iron_shield_hits > 0,
      icon: Shield,
      style: 'border-emerald-400/50 bg-slate-950/90 text-emerald-300',
    },
    {
      key: 'golden_tea',
      label: 'Ginseng Fury',
      val: `${Math.ceil(hud.activePowerUps.golden_tea)}s`,
      active: hud.activePowerUps.golden_tea > 0.1,
      icon: Sparkles,
      style: 'border-amber-400/50 bg-slate-950/90 text-amber-300',
    },
  ].filter((p) => p.active);

  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5"
      style={{
        paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {hud.phase !== 'title' ? (
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 shadow-lg sm:gap-4 sm:px-3.5">
              {/* Floor */}
              <div className="flex items-center gap-1.5">
                <span className="font-arcade text-xs font-extrabold text-rose-300">
                  F{hud.floorIndex}/{hud.floorCount}
                </span>
                <span className="hidden text-xs font-semibold text-slate-200 md:inline">
                  {hud.floorName}
                </span>
              </div>

              <div className="h-4 w-px bg-white/15" aria-hidden="true" />

              {/* HP */}
              <div className="flex items-center gap-1.5">
                <Heart className="h-4 w-4 fill-rose-500 text-rose-400" />
                <div className="h-2.5 w-20 overflow-hidden rounded bg-slate-800 sm:w-28">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150"
                    style={{ width: `${Math.round((hud.health / hud.maxHealth) * 100)}%` }}
                  />
                </div>
                <span className="font-arcade text-xs font-bold text-slate-200">
                  {hud.health}/{hud.maxHealth}
                </span>
              </div>

              <div className="h-4 w-px bg-white/15" aria-hidden="true" />

              {/* Score & Combo */}
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-semibold text-amber-200 sm:inline">Score</span>
                <span className="font-arcade text-xs font-bold text-amber-300 sm:text-sm">
                  {String(hud.score).padStart(5, '0')}
                </span>
                {hud.combo > 1 && (
                  <span className="font-arcade text-xs font-bold text-cyan-300">
                    x{hud.combo}
                  </span>
                )}
              </div>

              <div className="hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />

              {/* Corridor Progress */}
              <div className="hidden items-center gap-2 sm:flex">
                <span className="text-xs text-slate-400">Sanctum</span>
                <div className="h-2 w-20 overflow-hidden rounded bg-slate-800">
                  <div
                    className="h-full bg-amber-400 transition-all duration-150"
                    style={{ width: `${Math.round(hud.progress * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Active Power-Up Strip */}
            {powerUpBadges.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {powerUpBadges.map((b) => {
                  const Icon = b.icon;
                  return (
                    <div
                      key={b.key}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold shadow ${b.style}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{b.label}</span>
                      <span className="font-arcade text-[11px] opacity-90">{b.val}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2">
            <span className="font-display text-sm font-bold text-rose-300 sm:text-base">
              Temple Fist 2.5D · 10 Floors
            </span>
          </div>
        )}

        {/* Boss HP Bar */}
        {hud.bossActive && hud.phase === 'playing' && (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-rose-400/50 bg-slate-950/92 px-3.5 py-2 shadow-lg">
            <Flame className="h-4 w-4 text-rose-400" />
            <span className="text-xs font-bold text-rose-200">{hud.bossName}</span>
            <div className="h-2.5 w-24 overflow-hidden rounded bg-slate-800 sm:w-32">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                style={{
                  width: `${Math.round((hud.bossHealth / Math.max(1, hud.bossMaxHealth)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Pause & Restart */}
        {(hud.phase === 'playing' || hud.phase === 'paused') && (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onPauseToggle}
              aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
              className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/90 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
            >
              {hud.phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span className="hidden sm:inline">{hud.phase === 'paused' ? 'Resume' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              aria-label="Restart floor"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-950/90 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Center Overlays + Grab Shake Banner */}
      <div
        data-motion-modal={hud.phase !== 'playing' ? 'true' : undefined}
        className="flex flex-1 flex-col items-center justify-center px-2"
      >
        {hud.grabbed && hud.phase === 'playing' && (
          <div className="mb-3 rounded-xl border border-rose-400/60 bg-slate-950/94 px-5 py-3 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-2 text-sm font-extrabold text-rose-300">
              <ShieldAlert className="h-4 w-4" />
              <span>GRABBED! Rapidly tap Punch, Kick, or A/D to Break Free!</span>
            </div>
            <div className="mx-auto mt-2 h-2 w-48 overflow-hidden rounded bg-slate-800">
              <div
                className="h-full bg-amber-400 transition-all duration-75"
                style={{ width: `${Math.round(hud.shakeProgress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {hud.phase === 'title' && (
          <div className="pointer-events-auto max-h-[88dvh] w-full max-w-xl touch-pan-y overflow-y-auto rounded-2xl border border-rose-300/25 bg-slate-950/92 p-4 text-center shadow-2xl sm:p-6 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3">
            <p className="text-[11px] font-semibold tracking-wider text-rose-300 uppercase sm:text-xs">
              10-Floor 2.5D Martial-Arts Beat-&apos;Em-Up
            </p>
            <h1 className="font-display mt-0.5 text-xl font-extrabold text-white sm:text-4xl [@media(max-height:540px)]:text-lg text-balance">
              Temple Fist 2.5D
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Chain Jab/Cross punches, Roundhouse Kicks, Crouching Sweeps & Flying Dragon Kicks.
              Smash glowing lanterns for Dragon Flame, Tornado Kicks, Iron Shield & Golden Tea!
            </p>

            {/* Floor 1-10 Selector Grid */}
            <div className="mt-4 text-left">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold tracking-wide text-rose-300 uppercase">
                  Select Temple Floor (1–10)
                </span>
                <span className="text-slate-400">
                  {hud.clearedFloors.length}/{hud.floorCount} Cleared
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {SPARTAN_FLOORS.map((fl, idx) => {
                  const isCurrent = fl.index === hud.floorIndex;
                  const isCleared = hud.clearedFloors.includes(fl.index);
                  return (
                    <button
                      key={fl.index}
                      type="button"
                      onClick={() => onSelectFloor(idx)}
                      className={`flex min-h-[44px] flex-col items-start justify-between rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                        isCurrent
                          ? 'border-rose-400 bg-rose-500/20 text-white'
                          : isCleared
                          ? 'border-emerald-400/40 bg-slate-900/90 text-slate-100 hover:border-rose-300'
                          : 'border-white/12 bg-slate-900/80 text-slate-300 hover:border-rose-300/70'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-arcade text-[11px] font-bold text-rose-300">
                          F{fl.index}
                        </span>
                        {isCleared && <Check className="h-3 w-3 text-emerald-400" />}
                      </div>
                      <span className="line-clamp-1 w-full text-[11px] font-semibold">
                        {fl.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs text-slate-200 sm:grid-cols-4">
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="font-semibold text-amber-300">
                  {controlMode === 'camera'
                    ? 'Lean L/R'
                    : isTouchMode
                    ? 'Stick L/R/Down'
                    : 'A/D + S'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Move & crouch</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="font-semibold text-cyan-300">
                  {controlMode === 'camera' ? 'Hands Up' : isTouchMode ? 'Jump Btn' : 'W / Space'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Jump over knives</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="font-semibold text-amber-300">
                  {controlMode === 'camera' ? 'Fast Jab' : isTouchMode ? 'Punch Btn' : 'E / Click'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Jab / Cross combo</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="font-semibold text-rose-300">
                  {controlMode === 'camera' ? 'Knee / Squat' : isTouchMode ? 'Kick Btn' : 'K / F'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Sweep & Dragon Kick</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-500 px-7 py-3 text-sm font-bold text-white shadow-md transition-transform hover:bg-rose-400 active:scale-95"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>Enter Floor {hud.floorIndex}</span>
            </button>
          </div>
        )}

        {hud.phase === 'paused' && (
          <div className="pointer-events-auto max-h-[88dvh] w-full max-w-md touch-pan-y overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/94 p-4 text-center shadow-2xl sm:p-6 [@media(max-height:540px)]:max-w-lg [@media(max-height:540px)]:p-3">
            <p className="text-[11px] font-semibold tracking-wider text-rose-300 uppercase">
              Floor {hud.floorIndex} · {hud.floorName}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-white">Paused</h2>
            <p className="mt-1.5 text-sm text-slate-300">Score {hud.score}</p>

            {/* Control Mode Toggle */}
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

            {/* Quick Floor Switcher */}
            <div className="mt-3 rounded-xl border border-white/10 bg-slate-900/90 p-3 text-left">
              <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Jump to Floor
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {SPARTAN_FLOORS.map((fl, idx) => {
                  const active = fl.index === hud.floorIndex;
                  const cleared = hud.clearedFloors.includes(fl.index);
                  return (
                    <button
                      key={fl.index}
                      type="button"
                      onClick={() => onSelectFloor(idx)}
                      title={fl.name}
                      className={`flex min-h-[36px] items-center justify-center rounded-md border font-arcade text-xs font-bold transition-colors ${
                        active
                          ? 'border-rose-400 bg-rose-500 text-white'
                          : cleared
                          ? 'border-emerald-400/50 bg-slate-950 text-emerald-300 hover:border-rose-300'
                          : 'border-white/12 bg-slate-950 text-slate-300 hover:border-rose-300'
                      }`}
                    >
                      {fl.index}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResume}
                className="min-h-[44px] rounded-lg bg-rose-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-400"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="min-h-[44px] rounded-lg border border-white/15 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
              >
                Restart Floor
              </button>
            </div>
          </div>
        )}

        {hud.phase === 'victory' && (
          <div className="pointer-events-auto max-h-[84dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-300/40 bg-slate-950/94 p-6 text-center shadow-2xl">
            <p className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
              Floor {hud.floorIndex}/{hud.floorCount} Cleared
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
              {hud.bossName} Defeated!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Floor Score:{' '}
              <span className="font-arcade font-bold text-amber-300">{hud.score}</span>
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {hud.floorIndex < hud.floorCount && (
                <button
                  type="button"
                  onClick={onNextFloor}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-400"
                >
                  <span>Ascend to Floor {hud.floorIndex + 1}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay</span>
              </button>
            </div>
          </div>
        )}

        {hud.phase === 'gameover' && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-rose-400/35 bg-slate-950/94 p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-extrabold text-white">Knocked Out</h2>
            <p className="mt-2 text-sm text-slate-300">
              Floor {hud.floorIndex} · Score:{' '}
              <span className="font-arcade font-bold text-amber-300">{hud.score}</span>
            </p>
            <button
              type="button"
              onClick={onRestart}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry Floor {hud.floorIndex}</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Controls: Touch Dongle OR Camera Motion Legend */}
      {hud.phase === 'playing' && (
        <div className="flex flex-col items-center gap-2">
          {hud.hint && (
            <div className="max-w-[92vw] rounded-lg border border-white/15 bg-slate-950/90 px-3.5 py-1.5 text-center text-xs font-medium text-amber-200 shadow-md">
              {hud.hint}
            </div>
          )}

          {controlMode === 'touch' ? (
            <TouchControls
              isCrouching={hud.isCrouching}
              onMove={(x, y) => {
                onMoveDir(Math.abs(x) > 0.25 ? (x > 0 ? 1 : -1) : 0);
                onCrouchChange(y > 0.48);
              }}
              onJumpChange={(pressed) => {
                if (pressed) onJumpPress();
              }}
              onPunchChange={(pressed) => {
                if (pressed) onPunchPress();
              }}
              onKickChange={(pressed) => {
                if (pressed) onKickPress();
              }}
            />
          ) : (
            <div className="pointer-events-auto flex flex-col items-center">
              <button
                type="button"
                onClick={() => setControlsOpen((v) => !v)}
                className="flex items-center gap-1 rounded-t-lg border border-b-0 border-white/15 bg-slate-950/90 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                {controlsOpen ? (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>Hide Controls</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>Show Controls</span>
                  </>
                )}
              </button>

              {controlsOpen && (
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-cyan-400/25 bg-slate-950/90 px-4 py-2 text-xs text-slate-300 shadow-lg">
                  <span className="flex items-center gap-1 font-bold text-cyan-300">
                    <Camera className="h-3.5 w-3.5" />
                    <span>Motion:</span>
                  </span>
                  <span>
                    <strong className="text-amber-300">Lean L/R</strong> Move
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    <strong className="text-cyan-300">Hands Up</strong> Jump
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    <strong className="text-amber-300">Jab</strong> Punch
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    <strong className="text-rose-300">Knee / Squat</strong> Kick & Sweep
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    <strong className="text-slate-200">Keys:</strong> A/D · S · Space · E · K
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
