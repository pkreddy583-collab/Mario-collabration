import React from 'react';
import {
  Camera,
  Columns2,
  Flag,
  Flame,
  Gamepad2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  User,
  Users,
  Zap,
} from 'lucide-react';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type CarRacePhase = 'title' | 'playing' | 'paused' | 'victory';

export interface RacerHudSlot {
  label: string;
  colorCss: string;
  rank: 1 | 2;
  lap: number;
  totalLaps: number;
  speedMph: number;
  nitro: number;
  finished: boolean;
}

export interface CarRaceHudState {
  phase: CarRacePhase;
  controlMode: ControlMode;
  twoPlayer: boolean;
  sameScreenCam: boolean;
  trackIndex: number;
  trackCount: number;
  trackName: string;
  winnerLabel: string | null;
  bannerText: string | null;
  racers: [RacerHudSlot, RacerHudSlot];
}

interface CarRaceHudProps {
  hud: CarRaceHudState;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onNextTrack: () => void;
  onSelectTrack: (idx: number) => void;
  onToggleTwoPlayer: (two: boolean) => void;
  onToggleSameScreenCam: (same: boolean) => void;
  onControlModeChange: (mode: ControlMode) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchNitro: () => void;
  onTouchBrake: (pressed: boolean) => void;
  onExitToLobby: () => void;
}

const TRACK_INFO = [
  { name: 'Sunset Circuit', sub: 'Fast Sweepers' },
  { name: 'Neon Cyber GP', sub: 'Night Hairpins' },
  { name: 'Alpine Drift', sub: 'S-Curve Canyon' },
];

export const CarRaceHudOverlay: React.FC<CarRaceHudProps> = ({
  hud,
  onStart,
  onTogglePause,
  onRestart,
  onNextTrack,
  onSelectTrack,
  onToggleTwoPlayer,
  onToggleSameScreenCam,
  onControlModeChange,
  onTouchMove,
  onTouchNitro,
  onTouchBrake,
  onExitToLobby,
}) => {
  const p1 = hud.racers[0];
  const p2 = hud.racers[1];

  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5 select-none"
      style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
    >
      {/* Top Telemetry Strip */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {[p1, p2].map((r) => (
            <div
              key={r.label}
              className="flex items-center gap-1.5 rounded-xl border bg-slate-950/92 px-2.5 py-1.5 text-[11px] font-extrabold tabular-nums shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[10px]"
              style={{ borderColor: r.colorCss }}
            >
              <span style={{ color: r.colorCss }}>{r.label}</span>
              <span className="rounded bg-slate-800 px-1 py-0.5 text-amber-300">
                {r.rank === 1 ? '1ST' : '2ND'}
              </span>
              <span className="text-white">
                L{Math.min(r.lap, r.totalLaps)}/{r.totalLaps}
              </span>
              <span className="text-cyan-200">{r.speedMph}</span>
              <div className="h-1.5 w-8 overflow-hidden rounded bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                  style={{ width: `${Math.round(r.nitro)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <div className="hidden items-center gap-1 rounded-xl border border-white/15 bg-slate-950/92 px-2.5 py-1.5 text-xs font-bold text-slate-200 md:flex">
            <Flag className="h-3.5 w-3.5 text-amber-300" />
            <span>{hud.trackName}</span>
          </div>
          {hud.phase === 'playing' && (
            <button
              type="button"
              onClick={onTogglePause}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-slate-950/92 text-white hover:border-amber-300 [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:w-7 [@media(max-height:540px)]:rounded-lg"
              aria-label="Pause"
            >
              <Pause className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Split-Screen Center Divider Line during Play */}
      {hud.phase === 'playing' && !hud.sameScreenCam && (
        <div className="pointer-events-none fixed inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-white/25 sm:block" />
      )}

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
          className="pointer-events-auto mx-auto my-auto max-h-[90dvh] w-full max-w-md touch-pan-y overflow-y-auto rounded-2xl border border-amber-300/40 bg-slate-950/95 p-4 text-center shadow-2xl sm:p-5 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3"
        >
          {hud.phase === 'title' && (
            <div className="space-y-3 [@media(max-height:540px)]:grid [@media(max-height:540px)]:grid-cols-[1fr_1.15fr] [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-3.5 [@media(max-height:540px)]:space-y-0">
              <div className="space-y-2.5 [@media(max-height:540px)]:text-left">
                <div>
                  <p className="text-[11px] font-black tracking-widest text-amber-300 uppercase">
                    Split-Screen &amp; Same-Screen 3D GP · 2P
                  </p>
                  <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                    TURBO TWIN RACER 2P
                  </h2>
                  <p className="mt-1 text-xs text-slate-300 [@media(max-height:540px)]:text-[11px]">
                    Race 3 banked circuits side-by-side in horizontal split-screen, hit Nitro pads &amp; cross 3 laps first!
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-slate-900/85 p-2 text-left text-[11px] text-slate-300 space-y-0.5 [@media(max-height:540px)]:text-[10px]">
                  <div>
                    <strong className="text-cyan-300">Camera 2P:</strong> Lean L/R Steer · Fake-Run Turbo · Throw = Nitro
                  </div>
                  <div>
                    <strong className="text-amber-300">Keys 2P:</strong> P1 WASD + E/Space · P2 Arrows + Enter
                  </div>
                </div>
              </div>

              <div className="space-y-2 [@media(max-height:540px)]:space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleTwoPlayer(false)}
                    className={`flex min-h-[34px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold ${
                      !hud.twoPlayer
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>1P vs AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTwoPlayer(true)}
                    className={`flex min-h-[34px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold ${
                      hud.twoPlayer
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>2P Versus</span>
                  </button>
                </div>

                {/* Camera Mode: Side-by-Side Split vs Shared Cam */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleSameScreenCam(false)}
                    className={`flex min-h-[32px] items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-bold ${
                      !hud.sameScreenCam
                        ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                    <span>Split L/R</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSameScreenCam(true)}
                    className={`flex min-h-[32px] items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-bold ${
                      hud.sameScreenCam
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span>Shared Cam</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {TRACK_INFO.map((tr, i) => (
                    <button
                      key={tr.name}
                      type="button"
                      onClick={() => onSelectTrack(i)}
                      className={`rounded-xl border px-2 py-1.5 text-left text-[11px] ${
                        hud.trackIndex === i
                          ? 'border-amber-300 bg-amber-400/20 text-white'
                          : 'border-white/15 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div className="font-black text-amber-300">GP {i + 1}</div>
                      <div className="truncate font-bold">{tr.name}</div>
                      <div className="text-[10px] text-slate-400">{tr.sub}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onControlModeChange('touch')}
                    className={`flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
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
                    className={`flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                      hud.controlMode === 'camera'
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    2P Camera
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onStart}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300"
                >
                  <Play className="h-4 w-4 fill-current" />
                  RACE — {hud.trackName.toUpperCase()}
                </button>
              </div>
            </div>
          )}

          {hud.phase === 'paused' && (
            <div className="space-y-3">
              <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                RACE PAUSED
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSameScreenCam(!hud.sameScreenCam)}
                  className="col-span-2 rounded-xl border border-cyan-300/40 bg-slate-900 py-2 text-xs font-bold text-cyan-200"
                >
                  Camera: {hud.sameScreenCam ? 'Same-Screen Shared' : 'Side-by-Side Split 2P'} (Tap Switch)
                </button>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="rounded-xl bg-amber-400 py-2.5 text-xs font-black text-slate-950"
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

          {hud.phase === 'victory' && (
            <div className="space-y-3">
              <Trophy className="mx-auto h-9 w-9 text-amber-300" />
              <p className="text-xs font-black tracking-widest text-emerald-300 uppercase">
                Checkered Flag · {hud.trackName}
              </p>
              <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                {hud.winnerLabel} WINS THE CUP!
              </h2>
              <div className="flex flex-wrap justify-center gap-2">
                {hud.trackIndex + 1 < hud.trackCount && (
                  <button
                    type="button"
                    onClick={onNextTrack}
                    className="rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950"
                  >
                    NEXT CIRCUIT
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRestart}
                  className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950"
                >
                  RACE AGAIN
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
          onJumpChange={(pressed) => {
            if (pressed) onTouchNitro();
          }}
          onPunchChange={(pressed) => {
            if (pressed) onTouchNitro();
          }}
          onKickChange={onTouchBrake}
        />
      )}

      {hud.phase === 'playing' && hud.controlMode === 'camera' && (
        <div className="mx-auto flex items-center gap-2 rounded-xl border border-amber-400/30 bg-slate-950/90 px-3 py-1 text-[11px] text-amber-200">
          {hud.sameScreenCam ? <Flame className="h-3.5 w-3.5 text-rose-400" /> : <Zap className="h-3.5 w-3.5 text-cyan-300" />}
          <span>Lean L/R Steer · Fake-Run Turbo Gas · Throw Hand = Nitro Boost!</span>
        </div>
      )}
    </div>
  );
};
