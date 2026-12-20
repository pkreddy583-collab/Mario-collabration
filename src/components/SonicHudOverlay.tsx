import React from 'react';
import {
  Camera,
  Flame,
  Gamepad2,
  Gauge,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  User,
  Users,
  Zap,
} from 'lucide-react';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type SonicPhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface SonicHudState {
  phase: SonicPhase;
  controlMode: ControlMode;
  twoPlayer: boolean;
  zoneIndex: number;
  zoneCount: number;
  zoneName: string;
  rings: number;
  lives: number;
  score: number;
  speedMph: number;
  hasShield: boolean;
  progressPct: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bannerText: string | null;
}

interface SonicHudProps {
  hud: SonicHudState;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onNextZone: () => void;
  onSelectZone: (idx: number) => void;
  onToggleTwoPlayer: (two: boolean) => void;
  onControlModeChange: (mode: ControlMode) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchJumpChange: (pressed: boolean) => void;
  onTouchSpinDash: () => void;
  onExitToLobby: () => void;
}

const ZONE_META = [
  { name: 'Emerald Coast', sub: 'Loops & Springs' },
  { name: 'Neon Chem Grid', sub: 'Turbo Boosters' },
  { name: 'Egg Sky Fortress', sub: 'Final Showdown' },
];

export const SonicHudOverlay: React.FC<SonicHudProps> = ({
  hud,
  onStart,
  onTogglePause,
  onRestart,
  onNextZone,
  onSelectZone,
  onToggleTwoPlayer,
  onControlModeChange,
  onTouchMove,
  onTouchJumpChange,
  onTouchSpinDash,
  onExitToLobby,
}) => {
  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5 select-none"
      style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
    >
      {/* Split Corner HUD */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <div
            className={`flex items-center gap-1.5 rounded-xl border bg-slate-950/92 px-2.5 py-1.5 text-xs font-black tabular-nums shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px] ${
              hud.rings === 0
                ? 'border-rose-400/70 text-rose-300'
                : 'border-amber-300/60 text-amber-300'
            }`}
          >
            <span className="inline-block h-3 w-3 rounded-full border-[2.5px] border-amber-300" />
            <span>{hud.rings}</span>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-cyan-300/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-cyan-200 shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            <Gauge className="h-3.5 w-3.5 text-cyan-300" />
            <span>{hud.speedMph} MPH</span>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-rose-400/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-white shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
            <span>{hud.lives}</span>
          </div>

          {hud.hasShield && (
            <div className="flex items-center gap-1 rounded-xl border border-sky-300/60 bg-slate-950/92 px-2 py-1.5 text-xs font-bold text-sky-300 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:py-1">
              <Shield className="h-3.5 w-3.5" />
            </div>
          )}

          <div className="rounded-xl border border-emerald-400/35 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-emerald-300 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            Z{hud.zoneIndex + 1} · {hud.progressPct}%
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          {hud.bossActive && hud.phase === 'playing' && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-400/60 bg-slate-950/92 px-2.5 py-1.5 shadow [@media(max-height:540px)]:py-1">
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              <span className="hidden text-xs font-black text-rose-200 sm:inline">{hud.bossName}</span>
              <div className="h-2 w-16 overflow-hidden rounded bg-slate-800 sm:w-24">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                  style={{ width: `${Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                />
              </div>
            </div>
          )}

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
        <div className="mx-auto rounded-xl border border-amber-300/60 bg-slate-950/92 px-4 py-1 text-center text-xs font-black text-amber-200 shadow-lg">
          <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-cyan-300" />
          {hud.bannerText}
        </div>
      )}

      {/* Center Modals */}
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
                    Supersonic 2.5D Loops &amp; Ring Scatter · 1–2P
                  </p>
                  <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                    SONIC: TURBO LOOP 2.5D
                  </h2>
                  <p className="mt-1 text-xs text-slate-300 [@media(max-height:540px)]:text-[11px]">
                    Blast through 360° Loop-de-Loops, grab Golden Rings, smash Badniks with Spin-Dash, and defeat Dr. Egg-Mech!
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-slate-900/85 p-2 text-left text-[11px] text-slate-300 space-y-0.5 [@media(max-height:540px)]:text-[10px]">
                  <div>
                    <strong className="text-cyan-300">Sprint:</strong> Fake-Run / Lean L-R · A/D (P2: Arrows)
                  </div>
                  <div>
                    <strong className="text-amber-300">Spin-Ball:</strong> Jump · Space/W (P2: ↑)
                  </div>
                  <div>
                    <strong className="text-emerald-300">Spin-Dash:</strong> Throw Hand · E (P2: Enter)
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
                    <span>1P Sonic</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTwoPlayer(true)}
                    className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold ${
                      hud.twoPlayer
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>2P Co-Op</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {ZONE_META.map((z, i) => (
                    <button
                      key={z.name}
                      type="button"
                      onClick={() => onSelectZone(i)}
                      className={`rounded-xl border px-2 py-1.5 text-left text-[11px] ${
                        hud.zoneIndex === i
                          ? 'border-cyan-300 bg-cyan-400/20 text-white'
                          : 'border-white/15 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div className="font-black text-cyan-300">Z{i + 1}</div>
                      <div className="truncate font-bold">{z.name}</div>
                      <div className="text-[10px] text-slate-400">{z.sub}</div>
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
                  SPIN INTO {hud.zoneName.toUpperCase()}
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
                  hud.phase === 'victory' ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {hud.phase === 'victory' ? `${hud.zoneName} Cleared!` : 'Out of Rings & Lives'}
              </p>
              <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                {hud.phase === 'victory' ? 'SONIC GOT THROUGH!' : 'GAME OVER'}
              </h2>
              <p className="text-xs text-slate-300 tabular-nums">
                Score: <strong className="text-amber-300">{hud.score}</strong> · Rings:{' '}
                <strong className="text-amber-300">{hud.rings}</strong>
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {hud.phase === 'victory' && hud.zoneIndex + 1 < hud.zoneCount && (
                  <button
                    type="button"
                    onClick={onNextZone}
                    className="rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950"
                  >
                    NEXT ZONE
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
          onPunchChange={(pressed) => {
            if (pressed) onTouchSpinDash();
          }}
          onKickChange={(pressed) => {
            if (pressed) onTouchSpinDash();
          }}
        />
      )}

      {hud.phase === 'playing' && hud.controlMode === 'camera' && (
        <div className="mx-auto flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-slate-950/90 px-3 py-1 text-[11px] text-cyan-200">
          <Zap className="h-3.5 w-3.5 text-amber-300" />
          <span>Fake-Run = Super Speed · Jump = Spin-Ball · Throw Hand = Homing Spin-Dash!</span>
        </div>
      )}
    </div>
  );
};
