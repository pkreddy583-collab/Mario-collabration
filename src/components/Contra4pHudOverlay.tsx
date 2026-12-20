import React from 'react';
import {
  Camera,
  Crosshair,
  Flame,
  Gamepad2,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type ContraPhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';
export type ContraWeapon = 'rifle' | 'spread' | 'laser' | 'machine' | 'fire';

export interface ContraPlayerHud {
  slot: 1 | 2 | 3 | 4;
  label: string;
  colorCss: string;
  lives: number;
  alive: boolean;
  weapon: ContraWeapon;
  shieldTimer: number;
  revivesIn: number;
}

export interface Contra4pHudState {
  phase: ContraPhase;
  controlMode: ControlMode;
  playerCount: 1 | 2 | 3 | 4;
  stageIndex: number;
  stageCount: number;
  stageName: string;
  isVerticalStage: boolean;
  score: number;
  progressPct: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bannerText: string | null;
  squad: ContraPlayerHud[];
}

interface Contra4pHudProps {
  hud: Contra4pHudState;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onSelectStage: (idx: number) => void;
  onSelectPlayerCount: (count: 1 | 2 | 3 | 4) => void;
  onControlModeChange: (mode: ControlMode) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchJumpChange: (pressed: boolean) => void;
  onTouchFireChange: (pressed: boolean) => void;
  onTouchSpreadBurst: () => void;
  onExitToLobby: () => void;
}

const WEAPON_META: Record<ContraWeapon, { badge: string; name: string; cls: string }> = {
  rifle: { badge: 'R', name: 'Pulse Rifle', cls: 'border-slate-400/50 text-slate-200' },
  spread: { badge: 'S', name: '5-Way Spread', cls: 'border-rose-400/70 text-rose-300' },
  laser: { badge: 'L', name: 'Laser Beam', cls: 'border-cyan-300/70 text-cyan-200' },
  machine: { badge: 'M', name: 'Rapid MG', cls: 'border-amber-300/70 text-amber-300' },
  fire: { badge: 'F', name: 'Fire Wave', cls: 'border-orange-400/70 text-orange-300' },
};

const STAGE_LABELS = [
  { name: 'Jungle Beach', tag: 'Run & Gun' },
  { name: 'Waterfall Ascent', tag: 'Vertical Climb' },
  { name: 'Red Falcon Core', tag: 'Alien Boss' },
];

export const Contra4pHudOverlay: React.FC<Contra4pHudProps> = ({
  hud,
  onStart,
  onTogglePause,
  onRestart,
  onNextStage,
  onSelectStage,
  onSelectPlayerCount,
  onControlModeChange,
  onTouchMove,
  onTouchJumpChange,
  onTouchFireChange,
  onTouchSpreadBurst,
  onExitToLobby,
}) => {
  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-3 [@media(max-height:540px)]:py-1.5 select-none"
      style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
    >
      {/* Top Squad Strip */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <div className="rounded-xl border border-rose-400/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-black tabular-nums text-rose-200 shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            S{hud.stageIndex + 1}/{hud.stageCount} · {hud.progressPct}%
          </div>
          {hud.squad.map((p) => {
            const w = WEAPON_META[p.weapon];
            return (
              <div
                key={p.slot}
                className="flex items-center gap-1 rounded-xl border bg-slate-950/92 px-2 py-1 text-[11px] font-extrabold tabular-nums shadow [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-1.5 [@media(max-height:540px)]:py-0.5 [@media(max-height:540px)]:text-[10px]"
                style={{ borderColor: p.alive ? p.colorCss : 'rgba(148,163,184,0.3)' }}
              >
                <span style={{ color: p.colorCss }}>{p.label}</span>
                <span className="flex items-center gap-0.5 text-white">
                  <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                  {p.lives}
                </span>
                <span className={`rounded border px-1 py-0.5 text-[10px] font-black ${w.cls}`}>
                  {w.badge}
                </span>
                {p.shieldTimer > 0 && <Shield className="h-3 w-3 text-cyan-300" />}
                {!p.alive && p.revivesIn > 0 && (
                  <span className="text-[10px] text-amber-300">{Math.ceil(p.revivesIn)}s</span>
                )}
              </div>
            );
          })}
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
          <div className="rounded-xl border border-white/15 bg-slate-950/92 px-2.5 py-1.5 text-xs font-black tabular-nums text-amber-300 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]">
            {String(hud.score).padStart(6, '0')}
          </div>
          {hud.phase === 'playing' && (
            <button
              type="button"
              onClick={onTogglePause}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-slate-950/92 text-white hover:border-rose-300 [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:w-7 [@media(max-height:540px)]:rounded-lg"
              aria-label="Pause"
            >
              <Pause className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" />
            </button>
          )}
        </div>
      </div>

      {hud.bannerText && hud.phase === 'playing' && (
        <div className="mx-auto rounded-xl border border-rose-400/60 bg-slate-950/92 px-4 py-1 text-center text-xs font-black text-amber-200 shadow-lg">
          <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-rose-300" />
          {hud.bannerText}
        </div>
      )}

      {/* Center Modals */}
      {hud.phase !== 'playing' && (
        <div
          data-motion-modal="true"
          className="pointer-events-auto mx-auto my-auto max-h-[90dvh] w-full max-w-lg touch-pan-y overflow-y-auto rounded-2xl border border-rose-400/40 bg-slate-950/95 p-4 text-center shadow-2xl sm:p-5 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3"
        >
          {hud.phase === 'title' && (
            <div className="space-y-3 [@media(max-height:540px)]:grid [@media(max-height:540px)]:grid-cols-[1fr_1.15fr] [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-3.5 [@media(max-height:540px)]:space-y-0">
              <div className="space-y-2.5 [@media(max-height:540px)]:text-left">
                <div>
                  <p className="text-[11px] font-black tracking-widest text-rose-300 uppercase">
                    1P – 4P Simultaneous Co-Op · Camera &amp; Keys
                  </p>
                  <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                    CONTRA SQUAD: 4P FORCE
                  </h2>
                  <p className="mt-1 text-xs text-slate-300 [@media(max-height:540px)]:text-[11px]">
                    Team up with up to 4 commandos! Shoot flying Pods for Spread, Laser, Rapid MG, Fire Wave &amp; Barrier Shield.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-slate-900/85 p-2 text-left text-[11px] text-slate-300 space-y-0.5 [@media(max-height:540px)]:text-[10px]">
                  <div>
                    <strong className="text-cyan-300">Camera (up to 4P):</strong> Fake-Run / Lean Move · Jump · Jab = Auto-Fire
                  </div>
                  <div>
                    <strong className="text-amber-300">Keys:</strong> P1 WASD + Space + E/F · P2 Arrows + Enter
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 [@media(max-height:540px)]:space-y-2">
                {/* 1P / 2P / 3P / 4P Selector */}
                <div className="grid grid-cols-4 gap-1.5">
                  {([1, 2, 3, 4] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => onSelectPlayerCount(cnt)}
                      className={`flex min-h-[34px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-black transition-colors ${
                        hud.playerCount === cnt
                          ? 'border-rose-300 bg-rose-500 text-white'
                          : 'border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>{cnt}P</span>
                    </button>
                  ))}
                </div>

                {/* 3 Stage Cards */}
                <div className="grid grid-cols-3 gap-1.5">
                  {STAGE_LABELS.map((st, i) => (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => onSelectStage(i)}
                      className={`rounded-xl border px-2 py-1.5 text-left text-[11px] transition-colors ${
                        hud.stageIndex === i
                          ? 'border-amber-300 bg-amber-400/20 text-white'
                          : 'border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="font-black text-rose-300">S{i + 1}</div>
                      <div className="truncate font-bold">{st.name}</div>
                      <div className="text-[10px] text-slate-400">{st.tag}</div>
                    </button>
                  ))}
                </div>

                {/* Control Mode */}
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
                    4P Camera
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onStart}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-2.5 text-sm font-black text-white shadow-lg hover:bg-rose-400"
                >
                  <Play className="h-4 w-4 fill-current" />
                  DEPLOY {hud.playerCount}P — {hud.stageName.toUpperCase()}
                </button>
              </div>
            </div>
          )}

          {hud.phase === 'paused' && (
            <div className="space-y-3">
              <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                MISSION PAUSED
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="rounded-xl bg-rose-500 py-2.5 text-xs font-black text-white"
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
                {hud.phase === 'victory' ? `${hud.stageName} Cleared!` : 'Squad Down'}
              </p>
              <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-lg">
                {hud.phase === 'victory' ? 'RED FALCON DEFEATED!' : 'MISSION FAILED'}
              </h2>
              <p className="text-xs text-slate-300 tabular-nums">
                Squad Score: <strong className="text-amber-300">{hud.score}</strong>
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {hud.phase === 'victory' && hud.stageIndex + 1 < hud.stageCount && (
                  <button
                    type="button"
                    onClick={onNextStage}
                    className="rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950"
                  >
                    NEXT STAGE
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRestart}
                  className="rounded-xl bg-rose-500 px-5 py-2.5 text-xs font-black text-white"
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
          onPunchChange={onTouchFireChange}
          onKickChange={(pressed) => {
            if (pressed) onTouchSpreadBurst();
          }}
        />
      )}

      {hud.phase === 'playing' && hud.controlMode === 'camera' && (
        <div className="mx-auto flex items-center gap-2 rounded-xl border border-rose-400/30 bg-slate-950/90 px-3 py-1 text-[11px] text-rose-200">
          <Crosshair className="h-3.5 w-3.5 text-amber-300" />
          <span>4P Motion: Fake-Run / Lean Move · Jump · Throw Hand = Auto-Fire!</span>
        </div>
      )}
    </div>
  );
};
