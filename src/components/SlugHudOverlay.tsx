import React from 'react';
import {
  Bomb,
  Camera,
  Check,
  ChevronRight,
  Crosshair,
  Flame,
  Gamepad2,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { SLUG_MISSIONS, type SlugWeaponKind } from '../games/slugLevels';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type SlugPhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface SlugHudState {
  phase: SlugPhase;
  missionIndex: number;
  missionCount: number;
  missionName: string;
  clearedMissions: number[];
  twoPlayer: boolean;
  score: number;
  p1Hp: number;
  p2Hp: number;
  maxHp: number;
  weapon: SlugWeaponKind;
  ammo: number;
  grenades: number;
  inTank: boolean;
  tankArmor: number;
  powsRescued: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  progress: number;
  elapsedSec: number;
  sectorLabel: string;
  rearAlert: boolean;
  hint: string | null;
}

interface SlugHudProps {
  hud: SlugHudState;
  controlMode: ControlMode;
  onChangeControlMode: (mode: ControlMode) => void;
  onToggleTwoPlayer: (two: boolean) => void;
  onSelectMission: (idx: number) => void;
  onNextMission: () => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onPauseToggle: () => void;
  onP1Move: (x: number, y: number) => void;
  onP1Jump: (pressed: boolean) => void;
  onP1Fire: (pressed: boolean) => void;
  onP1Grenade: () => void;
}

const WEAPON_BADGE: Record<SlugWeaponKind, { code: string; label: string; color: string }> = {
  pistol: { code: 'P', label: 'Pistol', color: 'text-slate-200 border-white/20' },
  heavy: { code: 'H', label: 'Heavy MG', color: 'text-amber-300 border-amber-400/60' },
  shotgun: { code: 'S', label: 'Shotgun', color: 'text-orange-300 border-orange-400/60' },
  laser: { code: 'L', label: 'Laser', color: 'text-cyan-300 border-cyan-400/60' },
  rocket: { code: 'R', label: 'Rocket', color: 'text-rose-300 border-rose-400/60' },
};

export const SlugHudOverlay: React.FC<SlugHudProps> = ({
  hud,
  controlMode,
  onChangeControlMode,
  onToggleTwoPlayer,
  onSelectMission,
  onNextMission,
  onStart,
  onResume,
  onRestart,
  onPauseToggle,
  onP1Move,
  onP1Jump,
  onP1Fire,
  onP1Grenade,
}) => {
  const isTouchMode = controlMode === 'touch';
  const wInfo = WEAPON_BADGE[hud.weapon];

  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5"
      style={{
        paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Tactical HUD */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {hud.phase !== 'title' ? (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 shadow-lg sm:gap-4 sm:px-3.5">
            <div className="flex items-center gap-1.5">
              <span className="font-arcade text-xs font-extrabold text-emerald-300">
                M{hud.missionIndex}/{hud.missionCount}
              </span>
              <span className="hidden text-xs font-semibold text-slate-200 md:inline">
                {hud.missionName}
              </span>
            </div>

            <div className="h-4 w-px bg-white/15" aria-hidden="true" />

            {/* P1 / P2 HP */}
            <div className="flex items-center gap-1.5">
              <Heart className="h-4 w-4 fill-rose-500 text-rose-400" />
              <span className="font-arcade text-xs font-bold text-amber-300">
                P1:{hud.p1Hp}/{hud.maxHp}
              </span>
              {hud.twoPlayer && (
                <span className="font-arcade text-xs font-bold text-cyan-300">
                  · P2:{hud.p2Hp}/{hud.maxHp}
                </span>
              )}
            </div>

            {hud.inTank && (
              <>
                <div className="h-4 w-px bg-white/15" aria-hidden="true" />
                <div className="flex items-center gap-1 text-xs font-bold text-emerald-300">
                  <Shield className="h-3.5 w-3.5" />
                  <span>SLUG ARMOR {hud.tankArmor}</span>
                </div>
              </>
            )}

            <div className="h-4 w-px bg-white/15" aria-hidden="true" />

            {/* Weapon & Grenades */}
            <div className="flex items-center gap-2 text-xs">
              <span className={`rounded border px-1.5 py-0.5 font-arcade font-bold ${wInfo.color}`}>
                [{wInfo.code}] {hud.weapon === 'pistol' ? '∞' : hud.ammo}
              </span>
              <span className="flex items-center gap-1 font-arcade font-bold text-orange-300">
                <Bomb className="h-3.5 w-3.5" />
                {hud.grenades}
              </span>
            </div>

            <div className="hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />

            <div className="hidden items-center gap-2 sm:flex">
              <span className="font-arcade text-xs font-bold text-amber-300">
                {String(hud.score).padStart(6, '0')}
              </span>
              <span className="text-[11px] font-bold text-cyan-300">
                {Math.floor(hud.elapsedSec / 60)}:{String(hud.elapsedSec % 60).padStart(2, '0')}
              </span>
              <span className="text-[11px] text-emerald-300">POW:{hud.powsRescued}</span>
            </div>

            <div className="hidden h-4 w-px bg-white/15 lg:block" aria-hidden="true" />
            <span className="hidden text-[11px] font-semibold text-slate-300 lg:inline">
              {hud.sectorLabel}
            </span>
          </div>
        ) : (
          <div className="rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2">
            <span className="font-display text-sm font-bold text-emerald-300 sm:text-base">
              Iron Slug: Reloaded · 2.5D Run &amp; Gun
            </span>
          </div>
        )}

        {/* Rear Flank Warning & Boss HP Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {hud.rearAlert && hud.phase === 'playing' && (
            <div className="pointer-events-none rounded-xl border border-amber-400/60 bg-rose-950/95 px-3 py-1.5 text-xs font-black tracking-wide text-amber-300 shadow-lg">
              &larr; FLANK BEHIND! FIRE BACK
            </div>
          )}

          {hud.bossActive && hud.phase === 'playing' && (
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
        </div>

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
              aria-label="Restart mission"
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
        className="flex flex-1 flex-col items-center justify-center overflow-hidden px-2"
      >
        {hud.phase === 'title' && (
          <div className="pointer-events-auto max-h-[88dvh] w-full max-w-xl touch-pan-y overflow-y-auto rounded-2xl border border-emerald-400/30 bg-slate-950/92 p-4 text-center shadow-2xl sm:p-6 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3">
            <p className="text-[11px] font-semibold tracking-wider text-emerald-300 uppercase sm:text-xs">
              Modern 2.5D Metal Slug Action · 1–2P Camera Motion
            </p>
            <h1 className="font-display mt-0.5 text-xl font-extrabold text-white sm:text-4xl [@media(max-height:540px)]:text-lg text-balance">
              Iron Slug: Reloaded
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:mt-2 sm:text-sm [@media(max-height:540px)]:hidden">
              Blast rebel troops, rescue P.O.W. captives, grab [H] Heavy MG, [S] Shotgun, [L] Laser &amp;
              [R] Rockets, and pilot the armored Iron Slug Mini-Tank!
            </p>

            {/* 1P / 2P Co-Op Selector */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4">
              <button
                type="button"
                onClick={() => onToggleTwoPlayer(false)}
                className={`flex min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors sm:min-h-[42px] sm:text-sm ${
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
                className={`flex min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors sm:min-h-[42px] sm:text-sm ${
                  hud.twoPlayer
                    ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                    : 'border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>2 Players Co-Op</span>
              </button>
            </div>

            {/* 3 Mission Cards */}
            <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-left sm:mt-3">
              {SLUG_MISSIONS.map((m, idx) => {
                const active = m.index === hud.missionIndex;
                const cleared = hud.clearedMissions.includes(m.index);
                return (
                  <button
                    key={m.index}
                    type="button"
                    onClick={() => onSelectMission(idx)}
                    className={`flex min-h-[44px] flex-col justify-between rounded-lg border px-2.5 py-1.5 transition-colors sm:min-h-[48px] sm:px-3 sm:py-2 ${
                      active
                        ? 'border-emerald-400 bg-emerald-400/20 text-white'
                        : cleared
                        ? 'border-amber-400/40 bg-slate-900 text-slate-200 hover:border-emerald-300'
                        : 'border-white/12 bg-slate-900/80 text-slate-300 hover:border-emerald-300/70'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold sm:text-[11px]">
                      <span className="font-arcade text-emerald-300">M{m.index}</span>
                      {cleared && <Check className="h-3.5 w-3.5 text-amber-300" />}
                    </div>
                    <span className="truncate text-[11px] font-bold sm:text-xs">{m.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-left text-xs text-slate-200 sm:mt-3 sm:grid-cols-4 sm:gap-2 [@media(max-height:460px)]:hidden">
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-1.5 sm:py-2">
                <span className="font-semibold text-amber-300">
                  {controlMode === 'camera' ? 'Sit Lean L/R' : isTouchMode ? 'Stick L/R' : 'A/D + S'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Move &amp; Fire Back</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-1.5 sm:py-2">
                <span className="font-semibold text-cyan-300">
                  {controlMode === 'camera' ? 'Hand High' : isTouchMode ? 'Jump Btn' : 'Space'}
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Jump Gantries</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-1.5 sm:py-2">
                <span className="flex items-center gap-1 font-semibold text-emerald-300">
                  <Crosshair className="h-3.5 w-3.5" />
                  <span>{controlMode === 'camera' ? 'Fist / Jab' : 'E / Punch'}</span>
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Point L = Shoot Back</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/85 px-2.5 py-1.5 sm:py-2">
                <span className="flex items-center gap-1 font-semibold text-orange-300">
                  <Bomb className="h-3.5 w-3.5" />
                  <span>{controlMode === 'camera' ? 'Flick / Knee' : 'K / Kick'}</span>
                </span>
                <div className="mt-0.5 text-[11px] text-slate-400">Grenade / Melee</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-7 py-2.5 text-sm font-bold text-slate-950 shadow-md transition-transform hover:bg-emerald-300 active:scale-95 sm:mt-4 sm:w-auto sm:py-3"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>Deploy Mission {hud.missionIndex}</span>
            </button>
          </div>
        )}

        {hud.phase === 'paused' && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/15 bg-slate-950/94 p-6 text-center shadow-2xl">
            <p className="text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
              Mission {hud.missionIndex} · {hud.missionName}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-white">Paused</h2>
            <p className="mt-1.5 text-sm text-slate-300">Score {hud.score}</p>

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
                className="min-h-[44px] rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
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

        {hud.phase === 'victory' && (
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-emerald-400/40 bg-slate-950/94 p-6 text-center shadow-2xl">
            <p className="text-xs font-semibold tracking-wider text-emerald-300 uppercase">
              Mission {hud.missionIndex} Complete!
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
              {hud.bossName} Destroyed!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Score: <span className="font-arcade font-bold text-amber-300">{hud.score}</span> ·
              POWs Freed: <span className="font-arcade text-emerald-300">{hud.powsRescued}</span>
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {hud.missionIndex < hud.missionCount && (
                <button
                  type="button"
                  onClick={onNextMission}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-400 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
                >
                  <span>Next Mission ({hud.missionIndex + 1})</span>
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
            <h2 className="font-display text-3xl font-extrabold text-white">Mission Failed</h2>
            <p className="mt-2 text-sm text-slate-300">
              Score: <span className="font-arcade font-bold text-amber-300">{hud.score}</span>
            </p>
            <button
              type="button"
              onClick={onRestart}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-400 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry Mission</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      {hud.phase === 'playing' && (
        <div className="flex flex-col items-center gap-2">
          {hud.hint && (
            <div className="max-w-[92vw] rounded-lg border border-white/15 bg-slate-950/90 px-3.5 py-1.5 text-center text-xs font-medium text-emerald-200 shadow-md">
              {hud.hint}
            </div>
          )}

          {isTouchMode ? (
            <TouchControls
              onMove={onP1Move}
              onJumpChange={onP1Jump}
              onPunchChange={onP1Fire}
              onKickChange={(pressed) => {
                if (pressed) onP1Grenade();
              }}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-cyan-400/25 bg-slate-950/90 px-4 py-2 text-xs text-slate-300 shadow-lg">
              <span className="font-bold text-cyan-300">Sitting &amp; Standing Motion:</span>
              <span>Lean L/R Move &amp; Turn · Reach L Fire Back · Fist/Jab Shoot · Flick Grenade · Dip Duck</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-200">Keys: A/D · Q Turn · S · Space · E/Click Shoot · K Grenade</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
