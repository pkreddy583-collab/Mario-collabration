import React, { useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flame,
  Footprints,
  Gamepad2,
  Hammer,
  Heart,
  LockOpen,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { SKY_LEVELS } from '../game/levelData';
import type { HUDState } from '../game/types';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

interface GameHUDProps {
  hud: HUDState;
  controlMode: ControlMode;
  hideHubUtilities?: boolean;
  onChangeControlMode: (mode: ControlMode) => void;
  onStart: (fromTouch?: boolean) => void;
  onResume: (fromTouch?: boolean) => void;
  onPauseToggle: () => void;
  onRestart: (fromTouch?: boolean) => void;
  onSelectLevel: (index: number, fromTouch?: boolean) => void;
  onNextLevel: (fromTouch?: boolean) => void;
  onToggleSound: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchJump: (pressed: boolean) => void;
  onTouchPunch: (pressed: boolean) => void;
  onTouchKick: (pressed: boolean) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  controlMode,
  hideHubUtilities = true,
  onChangeControlMode,
  onStart,
  onResume,
  onPauseToggle,
  onRestart,
  onSelectLevel,
  onNextLevel,
  onToggleSound,
  onTouchMove,
  onTouchJump,
  onTouchPunch,
  onTouchKick,
}) => {
  const [controlsOpen, setControlsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight >= 520 : true
  );

  const isTouchMode = controlMode === 'touch';
  const lumsStr = String(hud.lumsCollected).padStart(2, '0');
  const totalLumsStr = String(hud.totalLums).padStart(2, '0');

  const powerUpBadges = [
    {
      key: 'heavy_fist',
      label: 'Heavy Fist',
      time: hud.activePowerUps.heavy_fist,
      icon: Hammer,
      style: 'border-amber-400/50 bg-slate-950/90 text-amber-300',
    },
    {
      key: 'rocket_boots',
      label: 'Rocket Boots',
      time: hud.activePowerUps.rocket_boots,
      icon: Flame,
      style: 'border-rose-400/50 bg-slate-950/90 text-rose-300',
    },
    {
      key: 'turbo_copter',
      label: 'Turbo Copter',
      time: hud.activePowerUps.turbo_copter,
      icon: Wind,
      style: 'border-cyan-400/50 bg-slate-950/90 text-cyan-300',
    },
    {
      key: 'shockwave_slam',
      label: 'Shockwave',
      time: hud.activePowerUps.shockwave_slam,
      icon: Zap,
      style: 'border-purple-400/50 bg-slate-950/90 text-purple-300',
    },
  ].filter((p) => p.time > 0.1);

  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5"
      style={{
        paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Arcade Bar */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4">
        {/* Left: Stage, Health, Lums, Cages */}
        {hud.phase !== 'title' ? (
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 shadow-lg sm:gap-4 sm:px-4 sm:py-2.5">
              {/* Stage Tag */}
              <div className="flex items-center gap-1.5">
                <span className="font-arcade text-xs font-extrabold text-amber-300">
                  {hud.levelIndex}/{hud.levelCount}
                </span>
                <span className="hidden text-xs font-semibold text-slate-200 md:inline">
                  {hud.levelName}
                </span>
              </div>

              <div className="h-4 w-px bg-white/15 sm:h-5" aria-hidden="true" />

              {/* Health */}
              <div
                className="flex items-center gap-1.5 sm:gap-2"
                aria-label={`Health ${hud.health} of ${hud.maxHealth}`}
              >
                <div className="flex items-center gap-0.5 sm:gap-1">
                  {Array.from({ length: hud.maxHealth }).map((_, idx) => {
                    const active = idx < hud.health;
                    return (
                      <Heart
                        key={idx}
                        className={`h-3.5 w-3.5 transition-transform duration-150 sm:h-4 sm:w-4 ${
                          active
                            ? 'scale-100 fill-rose-500 text-rose-400'
                            : 'scale-90 fill-slate-800 text-slate-700'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-arcade text-xs font-bold text-slate-300">
                  {hud.health}/{hud.maxHealth}
                </span>
              </div>

              <div className="h-4 w-px bg-white/15 sm:h-5" aria-hidden="true" />

              {/* Collected Lums */}
              <div
                className="flex items-center gap-1.5 sm:gap-2"
                aria-label={`Lums collected ${hud.lumsCollected} of ${hud.totalLums}`}
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" />
                <span className="hidden text-xs font-semibold text-amber-200 sm:inline">Lums</span>
                <span className="font-arcade text-xs font-bold text-amber-300 sm:text-sm">
                  {lumsStr}/{totalLumsStr}
                </span>
              </div>

              <div className="h-4 w-px bg-white/15 sm:h-5" aria-hidden="true" />

              {/* Cages Freed */}
              <div
                className="flex items-center gap-1.5 sm:gap-2"
                aria-label={`Cages freed ${hud.cagesFreed} of ${hud.totalCages}`}
              >
                <LockOpen className="h-3.5 w-3.5 text-cyan-300 sm:h-4 sm:w-4" />
                <span className="hidden text-xs font-semibold text-cyan-200 sm:inline">Cages</span>
                <span className="font-arcade text-xs font-bold text-cyan-300 sm:text-sm">
                  {hud.cagesFreed}/{hud.totalCages}
                </span>
              </div>
            </div>

            {/* Active Power-Up Timers */}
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
                      <span className="font-arcade text-[11px] opacity-90">
                        {Math.ceil(b.time)}s
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2">
            <span className="font-display text-sm font-bold tracking-tight text-amber-300 sm:text-base">
              Limbless Sky Islands · 10 Stages
            </span>
          </div>
        )}

        {/* Boss HP Bar (Stage 10) */}
        {hud.bossName && hud.phase === 'playing' && (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-rose-400/50 bg-slate-950/92 px-3.5 py-2 shadow-lg">
            <Flame className="h-4 w-4 text-rose-400" />
            <span className="text-xs font-bold text-rose-200">{hud.bossName}</span>
            <div className="h-2.5 w-24 overflow-hidden rounded bg-slate-800 sm:w-32">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                style={{ width: `${Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Right: Utility Actions */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {!hideHubUtilities && (
            <>
              <button
                type="button"
                onClick={() => onChangeControlMode(isTouchMode ? 'camera' : 'touch')}
                className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/90 px-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {isTouchMode ? <Gamepad2 className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                <span className="hidden md:inline">{isTouchMode ? 'Touch' : 'Camera'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={hud.soundEnabled ? 'Mute sound' : 'Unmute sound'}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-950/90 text-slate-200 hover:bg-slate-800"
              >
                {hud.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-500" />
                )}
              </button>
            </>
          )}

          {hud.phase === 'playing' || hud.phase === 'paused' ? (
            <>
              <button
                type="button"
                onClick={onPauseToggle}
                aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
                className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/90 px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {hud.phase === 'paused' ? (
                  <Play className="h-4 w-4" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {hud.phase === 'paused' ? 'Resume' : 'Pause'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onRestart(isTouchMode)}
                aria-label="Restart stage"
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-950/90 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Center Modal Overlays */}
      <div
        data-motion-modal={hud.phase !== 'playing' ? 'true' : undefined}
        className="flex flex-1 items-center justify-center overflow-hidden px-2"
      >
        {hud.phase === 'title' && (
          <div className="pointer-events-auto max-h-[88dvh] w-full max-w-xl touch-pan-y overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/92 p-4 text-center shadow-2xl sm:p-6 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3">
            <p className="text-[11px] font-semibold tracking-wider text-cyan-300 uppercase sm:text-xs">
              10-Stage 3D Floating Island Platformer
            </p>
            <h1 className="font-display mt-0.5 text-xl font-extrabold tracking-tight text-white sm:text-4xl [@media(max-height:540px)]:text-lg text-balance">
              Limbless Sky Islands
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Glide on your hair propeller, smash cages with telescopic punches, launch roundhouse &
              dive kicks, and grab Heavy Fist, Rocket Boots, Turbo Copter & Shockwave Slam power-ups.
            </p>

            {/* Stage 1-10 Selector Grid */}
            <div className="mt-4 text-left">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold tracking-wide text-amber-300 uppercase">
                  Select Stage (1–10)
                </span>
                <span className="text-slate-400">
                  {hud.clearedLevels.length}/{hud.levelCount} Cleared
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {SKY_LEVELS.map((lvl, idx) => {
                  const isCurrent = lvl.index === hud.levelIndex;
                  const isCleared = hud.clearedLevels.includes(lvl.index);
                  return (
                    <button
                      key={lvl.index}
                      type="button"
                      onClick={() => onSelectLevel(idx, isTouchMode)}
                      className={`flex min-h-[44px] flex-col items-start justify-between rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-400/20 text-white'
                          : isCleared
                          ? 'border-emerald-400/40 bg-slate-900/90 text-slate-100 hover:border-amber-300'
                          : 'border-white/12 bg-slate-900/80 text-slate-300 hover:border-amber-300/70'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-arcade text-[11px] font-bold text-amber-300">
                          {lvl.index}
                        </span>
                        {isCleared && <Check className="h-3 w-3 text-emerald-400" />}
                      </div>
                      <span className="line-clamp-1 w-full text-[11px] font-semibold">
                        {lvl.name}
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
                    ? 'Left Stick'
                    : 'WASD / Arrows'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Run & steer</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="font-semibold text-cyan-300">
                  {controlMode === 'camera'
                    ? 'Hands Up'
                    : isTouchMode
                    ? 'Hold Jump'
                    : 'Hold Space'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Jump & Hair-Glide</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="font-semibold text-amber-300">
                  {controlMode === 'camera'
                    ? 'Fast Jab'
                    : isTouchMode
                    ? 'Punch Btn'
                    : 'E / Click'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Telescopic Fist</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-2">
                <span className="font-semibold text-rose-300">
                  {controlMode === 'camera'
                    ? 'Knee / Squat'
                    : isTouchMode
                    ? 'Kick Btn'
                    : 'K / F / C+K'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Kick & Shockwave</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStart(isTouchMode)}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-7 py-3 text-sm font-bold text-slate-950 shadow-md transition-transform hover:bg-amber-300 active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>Play Stage {hud.levelIndex}</span>
            </button>
          </div>
        )}

        {hud.phase === 'paused' && (
          <div className="pointer-events-auto max-h-[88dvh] w-full max-w-md touch-pan-y overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/94 p-4 text-center shadow-2xl sm:p-6 [@media(max-height:540px)]:max-w-lg [@media(max-height:540px)]:p-3">
            <p className="text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
              Stage {hud.levelIndex} · {hud.levelName}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-white">Game Paused</h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Lums {hud.lumsCollected}/{hud.totalLums} · Cages {hud.cagesFreed}/{hud.totalCages}
            </p>

            {/* Control Mode Toggle in Pause Menu */}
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

            {/* Quick Stage Switcher */}
            <div className="mt-3 rounded-xl border border-white/10 bg-slate-900/90 p-3 text-left">
              <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Jump to Stage
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {SKY_LEVELS.map((lvl, idx) => {
                  const active = lvl.index === hud.levelIndex;
                  const cleared = hud.clearedLevels.includes(lvl.index);
                  return (
                    <button
                      key={lvl.index}
                      type="button"
                      onClick={() => onSelectLevel(idx, isTouchMode)}
                      title={lvl.name}
                      className={`flex min-h-[36px] items-center justify-center gap-1 rounded-md border font-arcade text-xs font-bold transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-400 text-slate-950'
                          : cleared
                          ? 'border-emerald-400/50 bg-slate-950 text-emerald-300 hover:border-amber-300'
                          : 'border-white/12 bg-slate-950 text-slate-300 hover:border-amber-300'
                      }`}
                    >
                      <span>{lvl.index}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onResume(isTouchMode)}
                className="min-h-[44px] rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => onRestart(isTouchMode)}
                className="min-h-[44px] rounded-lg border border-white/15 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                Restart Stage
              </button>
            </div>
          </div>
        )}

        {hud.phase === 'victory' && (
          <div className="pointer-events-auto max-h-[84dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-300/35 bg-slate-950/94 p-6 text-center shadow-2xl sm:p-7">
            <p className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
              Stage {hud.levelIndex}/{hud.levelCount} Cleared
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
              {hud.levelIndex === hud.levelCount ? 'Sky Citadel Conquered!' : `${hud.levelName} Freed!`}
            </h2>
            <p className="mt-2 text-xs text-slate-300 sm:text-sm">
              Every cage smashed and sanctuary restored.
            </p>
            <div className="mt-4 flex items-center justify-center gap-6 border-y border-white/10 py-3 text-sm sm:mt-5">
              <div>
                <div className="text-xs text-slate-400">Lums</div>
                <div className="font-arcade font-bold text-amber-300">
                  {hud.lumsCollected}/{hud.totalLums}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Cages</div>
                <div className="font-arcade font-bold text-cyan-300">
                  {hud.cagesFreed}/{hud.totalCages}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Health</div>
                <div className="font-arcade font-bold text-rose-400">
                  {hud.health}/{hud.maxHealth}
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {hud.levelIndex < hud.levelCount && (
                <button
                  type="button"
                  onClick={() => onNextLevel(isTouchMode)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0"
                >
                  <span>Next Stage ({hud.levelIndex + 1})</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onRestart(isTouchMode)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay</span>
              </button>
            </div>
          </div>
        )}

        {hud.phase === 'gameover' && (
          <div className="pointer-events-auto max-h-[84dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-rose-400/30 bg-slate-950/94 p-6 text-center shadow-2xl sm:p-7">
            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Out of Hearts
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Regroup on Stage {hud.levelIndex} ({hud.levelName}) and strike back!
            </p>
            <button
              type="button"
              onClick={() => onRestart(isTouchMode)}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry Stage</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Dock */}
      {hud.phase === 'playing' && (
        <div className="flex flex-col items-center gap-2">
          {/* Active Punch Charge or Glide Indicator */}
          {(hud.punchCharge > 0.04 || hud.isGliding) && (
            <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-slate-950/90 px-3.5 py-1.5 text-xs font-semibold shadow-md">
              {hud.isGliding && (
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <Wind className="h-3.5 w-3.5" />
                  <span>
                    {hud.activePowerUps.turbo_copter > 0 ? 'Turbo Copter' : 'Hair Glide'}
                  </span>
                </span>
              )}
              {hud.punchCharge > 0.04 && (
                <div className="flex items-center gap-2">
                  <Zap
                    className={`h-3.5 w-3.5 ${
                      hud.punchCharge >= 1 ? 'text-amber-300' : 'text-slate-300'
                    }`}
                  />
                  <div className="h-2 w-24 overflow-hidden rounded bg-slate-800 sm:w-28">
                    <div
                      className={`h-full transition-all duration-75 ${
                        hud.punchCharge >= 1 ? 'bg-amber-300' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.round(hud.punchCharge * 100)}%` }}
                    />
                  </div>
                  <span className="text-amber-200">
                    {hud.punchCharge >= 1 ? 'Charged!' : 'Charging'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Contextual Hint */}
          {hud.hintMessage && (
            <div className="max-w-[92vw] rounded-lg border border-white/15 bg-slate-950/90 px-3.5 py-1.5 text-center text-xs font-medium text-slate-100 shadow-md">
              {hud.hintMessage}
            </div>
          )}

          {controlMode === 'touch' ? (
            <TouchControls
              punchCharge={hud.punchCharge}
              isGliding={hud.isGliding}
              onMove={onTouchMove}
              onJumpChange={onTouchJump}
              onPunchChange={onTouchPunch}
              onKickChange={onTouchKick}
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
                  <span className="flex items-center gap-1 text-cyan-300 font-bold">
                    <Camera className="h-3.5 w-3.5" />
                    <span>Motion:</span>
                  </span>
                  <span>
                    <strong className="text-amber-300">Lean</strong> Move
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>
                    <strong className="text-cyan-300">Hands Up</strong> Jump / Glide
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>
                    <strong className="text-amber-300">Fast Jab</strong> Punch
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="flex items-center gap-1">
                    <Footprints className="h-3 w-3 text-rose-300" />
                    <strong className="text-rose-300">Knee / Squat</strong> Kick / Slam
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>
                    <strong className="text-slate-200">Keys:</strong> WASD · Space · E · K · P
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
