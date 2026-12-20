import React from 'react';
import {
  Box,
  Camera,
  Eye,
  Gamepad2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type StealthAlertMode = 'STEALTH' | 'CAUTION' | 'ALERT';
export type StealthGamePhase = 'title' | 'playing' | 'paused' | 'stage-clear' | 'gameover' | 'victory';

export interface StealthSquadMemberHud {
  slot: 1 | 2 | 3 | 4;
  label: string;
  colorHex: string;
  hp: number;
  maxHp: number;
  downed: boolean;
  reviveProgress: number;
  crouching: boolean;
  inBox: boolean;
  boxCharge: number;
  comboStep: number;
}

export interface StealthRadarBlip {
  x: number;
  z: number;
  yaw: number;
  kind: 'player' | 'guard' | 'camera' | 'terminal' | 'extraction';
  color: string;
  alerted?: boolean;
  knockedOut?: boolean;
}

export interface StealthHudState {
  phase: StealthGamePhase;
  squadSize: 1 | 2 | 4;
  controlMode: ControlMode;
  levelIndex: number;
  totalLevels: number;
  levelName: string;
  levelSubtitle: string;
  alertMode: StealthAlertMode;
  alertTimer: number;
  radarPulseTimer: number;
  terminalHacked: boolean;
  terminalProgress: number;
  terminalLabel: string;
  score: number;
  takedowns: number;
  arenaW: number;
  arenaD: number;
  squad: StealthSquadMemberHud[];
  radarBlips: StealthRadarBlip[];
  bannerText: string | null;
}

interface StealthHudOverlayProps {
  state: StealthHudState;
  onSelectSquad: (size: 1 | 2 | 4) => void;
  onStartMission: () => void;
  onTogglePause: () => void;
  onRestartMission: () => void;
  onNextStage: () => void;
  onControlModeChange: (mode: ControlMode) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchPunch: (pressed: boolean) => void;
  onTouchKick: (pressed: boolean) => void;
  onTouchCrouchToggle: () => void;
  onTouchRadarPulse: () => void;
  onExitToLobby: () => void;
}

export const StealthHudOverlay: React.FC<StealthHudOverlayProps> = ({
  state,
  onSelectSquad,
  onStartMission,
  onTogglePause,
  onRestartMission,
  onNextStage,
  onControlModeChange,
  onTouchMove,
  onTouchPunch,
  onTouchKick,
  onTouchCrouchToggle,
  onTouchRadarPulse,
  onExitToLobby,
}) => {
  const p1 = state.squad[0];

  const phaseStyle =
    state.alertMode === 'ALERT'
      ? 'border-rose-400 bg-rose-600/90 text-white'
      : state.alertMode === 'CAUTION'
      ? 'border-amber-300 bg-amber-500/90 text-slate-950'
      : 'border-emerald-400/70 bg-emerald-950/90 text-emerald-300';

  const SquadPicker = (
    <div className="space-y-1.5">
      <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
        <Users className="h-3.5 w-3.5" />
        <span>Squad Deployment</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {([1, 2, 4] as const).map((sz) => {
          const active = state.squadSize === sz;
          return (
            <button
              key={sz}
              type="button"
              onClick={() => onSelectSquad(sz)}
              className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition-all ${
                active
                  ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-lg'
                  : 'border-white/15 bg-slate-900/90 text-slate-300 hover:border-cyan-400/50 hover:text-white'
              }`}
            >
              {sz === 1 ? '1P Solo' : `${sz}P Co-Op`}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-2 pt-0.5 text-[10px] font-semibold text-slate-300">
        <span className="text-cyan-300">P1 Cyan</span>
        {state.squadSize >= 2 && <span className="text-rose-400">• P2 Crimson</span>}
        {state.squadSize === 4 && (
          <>
            <span className="text-emerald-400">• P3 Emerald</span>
            <span className="text-amber-300">• P4 Amber</span>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between px-2.5 py-2 sm:px-4 sm:py-3 [@media(max-height:540px)]:py-1.5 safe-landscape-x select-none">
      {/* Top Bar: Mission / Phase / Objective / Soliton Radar */}
      <div className="flex items-start justify-between gap-2">
        {/* Left: Alert Status + Squad Roster */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black tracking-widest shadow-lg ${phaseStyle}`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>
                {state.alertMode}
                {state.alertMode !== 'STEALTH' ? ` ${state.alertTimer.toFixed(1)}s` : ''}
              </span>
            </div>

            <div className="rounded-xl border border-white/15 bg-slate-950/85 px-2.5 py-1.5 text-xs font-bold text-slate-200">
              <span className="text-cyan-300">
                OP {state.levelIndex + 1}/{state.totalLevels}:
              </span>{' '}
              {state.levelName}
            </div>

            {state.radarPulseTimer > 0 && (
              <div className="flex items-center gap-1 rounded-xl border border-cyan-300 bg-cyan-400/20 px-2.5 py-1.5 text-[11px] font-extrabold text-cyan-200">
                <Radio className="h-3.5 w-3.5" />
                <span>SOLITON {state.radarPulseTimer.toFixed(1)}s</span>
              </div>
            )}
          </div>

          {/* Squad HP & Status Chips */}
          <div className="flex flex-wrap gap-1.5">
            {state.squad.map((m) => (
              <div
                key={m.slot}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold shadow ${
                  m.downed
                    ? 'border-rose-400/80 bg-rose-950/90 text-rose-200'
                    : m.inBox
                    ? 'border-amber-300/80 bg-amber-950/90 text-amber-200'
                    : 'border-white/15 bg-slate-950/85 text-white'
                }`}
              >
                <span
                  className="h-3 w-1 rounded-sm shrink-0"
                  style={{ backgroundColor: m.colorHex }}
                />
                <span className="tabular-nums">{m.label}</span>
                {m.downed ? (
                  <span className="text-rose-300">
                    DOWN {m.reviveProgress > 0 ? `${Math.round(m.reviveProgress * 100)}%` : '2s REVIVE'}
                  </span>
                ) : (
                  <span className="text-slate-300">
                    HP {m.hp}/{m.maxHp}
                  </span>
                )}
                {m.inBox && (
                  <span className="rounded bg-amber-400/25 px-1 text-[10px] text-amber-200">
                    BOX
                  </span>
                )}
                {!m.inBox && m.crouching && m.boxCharge > 0.05 && (
                  <span className="text-[10px] text-amber-300">
                    BOX {Math.round(m.boxCharge * 100)}%
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Mission Objective Strip */}
          <div className="max-w-xs rounded-xl border border-cyan-400/30 bg-slate-950/85 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
            {state.terminalHacked ? (
              <span className="text-emerald-300 font-bold">
                EXTRACT: Reach the Hazard Helipad! ({state.takedowns} CQC)
              </span>
            ) : (
              <span>
                OBJ: Hack <strong className="text-amber-300">{state.terminalLabel}</strong>{' '}
                {state.terminalProgress > 0 && (
                  <span className="text-cyan-300 font-bold">
                    ({Math.round(state.terminalProgress * 100)}%)
                  </span>
                )}
              </span>
            )}
          </div>
        </div>

        {/* Right: Soliton Radar + Pause Button */}
        <div className="pointer-events-auto flex items-start gap-2">
          {/* Soliton Minimap Radar */}
          <div
            className={`relative hidden h-28 w-24 overflow-hidden rounded-xl border bg-slate-950/90 shadow-xl sm:block ${
              state.radarPulseTimer > 0
                ? 'border-cyan-300 ring-2 ring-cyan-400/40'
                : 'border-emerald-500/45'
            }`}
          >
            <svg viewBox="0 0 100 115" className="h-full w-full">
              {/* Grid lines */}
              <line x1="50" y1="0" x2="50" y2="115" stroke="#10b981" strokeOpacity="0.18" strokeWidth="0.8" />
              <line x1="0" y1="57" x2="100" y2="57" stroke="#10b981" strokeOpacity="0.18" strokeWidth="0.8" />
              {state.radarBlips.map((b, i) => {
                const nx = ((b.x / state.arenaW) + 0.5) * 90 + 5;
                const nz = ((b.z / state.arenaD) + 0.5) * 105 + 5;
                if (b.kind === 'terminal') {
                  return (
                    <rect
                      key={`t-${i}`}
                      x={nx - 3}
                      y={nz - 3}
                      width="6"
                      height="6"
                      fill={b.color}
                    />
                  );
                }
                if (b.kind === 'extraction') {
                  return (
                    <circle
                      key={`e-${i}`}
                      cx={nx}
                      cy={nz}
                      r="4.2"
                      fill="none"
                      stroke={b.color}
                      strokeWidth="1.6"
                    />
                  );
                }
                if (b.kind === 'camera') {
                  return (
                    <polygon
                      key={`c-${i}`}
                      points={`${nx},${nz - 3.5} ${nx + 3.5},${nz + 2.5} ${nx - 3.5},${nz + 2.5}`}
                      fill={b.color}
                      opacity={0.85}
                    />
                  );
                }
                if (b.kind === 'guard') {
                  if (b.knockedOut) {
                    return (
                      <circle key={`g-${i}`} cx={nx} cy={nz} r="2" fill="#64748b" opacity="0.6" />
                    );
                  }
                  const vx = nx + Math.sin(b.yaw) * 11;
                  const vz = nz + Math.cos(b.yaw) * 11;
                  return (
                    <g key={`g-${i}`}>
                      <line
                        x1={nx}
                        y1={nz}
                        x2={vx}
                        y2={vz}
                        stroke={b.alerted ? '#f43f5e' : '#22d3ee'}
                        strokeWidth={state.radarPulseTimer > 0 ? 3 : 1.5}
                        strokeOpacity={state.radarPulseTimer > 0 ? 0.9 : 0.45}
                      />
                      <circle cx={nx} cy={nz} r="2.8" fill={b.alerted ? '#fb7185' : '#f43f5e'} />
                    </g>
                  );
                }
                return <circle key={`p-${i}`} cx={nx} cy={nz} r="3.2" fill={b.color} />;
              })}
            </svg>
            <span className="absolute right-1 bottom-0.5 text-[8px] font-black tracking-wider text-emerald-300/80 uppercase">
              SOLITON
            </span>
          </div>

          {state.phase === 'playing' && (
            <button
              type="button"
              onClick={onTogglePause}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/85 text-white hover:border-cyan-300"
              aria-label="Pause mission"
            >
              <Pause className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Transient Event Banner */}
      {state.bannerText && state.phase === 'playing' && (
        <div className="mx-auto rounded-xl border border-cyan-300/50 bg-slate-950/90 px-4 py-1.5 text-center text-xs font-extrabold tracking-wide text-cyan-200 shadow-lg">
          {state.bannerText}
        </div>
      )}

      {/* Center Modals: Title / Pause / Stage Clear / Gameover / Victory */}
      {state.phase !== 'playing' && (
        <div
          data-motion-modal="true"
          className="pointer-events-auto mx-auto my-auto max-h-[90dvh] w-full max-w-md touch-pan-y overflow-y-auto rounded-2xl border border-cyan-400/35 bg-slate-950/95 p-4 text-center shadow-2xl sm:p-5 [@media(max-height:540px)]:max-w-2xl [@media(max-height:540px)]:p-3"
        >
          {state.phase === 'title' && (
            <div className="space-y-4 [@media(max-height:540px)]:grid [@media(max-height:540px)]:grid-cols-[1fr_1.1fr] [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-3 [@media(max-height:540px)]:space-y-0">
              <div className="space-y-3 [@media(max-height:540px)]:space-y-2">
                <div>
                  <p className="text-[11px] font-black tracking-widest text-cyan-400 uppercase">
                    Tactical Espionage Action
                  </p>
                  <h2 className="font-display text-2xl font-black text-white [@media(max-height:540px)]:text-xl">
                    SHADOW OPS: TACTICAL 4P
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">{state.levelSubtitle}</p>
                </div>

                {SquadPicker}

                {/* Control Mode Toggle inside Overlay */}
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onControlModeChange('touch')}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      state.controlMode === 'touch'
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    Touch / Keyboard
                  </button>
                  <button
                    type="button"
                    onClick={() => onControlModeChange('camera')}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      state.controlMode === 'camera'
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Camera Motion (4P)
                  </button>
                </div>
              </div>

              <div className="space-y-3 [@media(max-height:540px)]:space-y-2">
                <div className="rounded-xl border border-white/10 bg-slate-900/80 p-2.5 text-left text-[11px] text-slate-300 space-y-1">
                  <div>
                    <strong className="text-cyan-300">Move:</strong> WASD / Lean L-R-Forward
                  </div>
                  <div>
                    <strong className="text-amber-300">CQC Jab (E / J):</strong> Silent takedown behind guard, or 3-hit combo
                  </div>
                  <div>
                    <strong className="text-rose-300">Spin Kick (Q / K):</strong> Knee-lift crowd sweep
                  </div>
                  <div>
                    <strong className="text-emerald-300">Cardboard Box (C / Squat 1s):</strong> Hold squat still 1s to disguise
                  </div>
                  <div>
                    <strong className="text-cyan-300">Soliton Radar (R / Hand-to-Ear):</strong> Reveals vision cones for 4s
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onStartMission}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-3 text-sm font-black tracking-wide text-slate-950 shadow-lg hover:bg-cyan-300 [@media(max-height:540px)]:py-2.5"
                >
                  <Play className="h-4 w-4 fill-current" />
                  START INFILTRATION
                </button>
              </div>
            </div>
          )}

          {state.phase === 'paused' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-black text-white">CODEC PAUSE</h2>

              {SquadPicker}

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onControlModeChange('touch')}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    state.controlMode === 'touch'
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
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    state.controlMode === 'camera'
                      ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                      : 'border-white/15 bg-slate-900 text-slate-300'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Camera Motion
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="rounded-xl bg-cyan-400 py-2.5 text-xs font-black text-slate-950 hover:bg-cyan-300"
                >
                  RESUME
                </button>
                <button
                  type="button"
                  onClick={onRestartMission}
                  className="flex items-center justify-center gap-1 rounded-xl border border-white/20 bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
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
                Return to Arcade Lobby
              </button>
            </div>
          )}

          {state.phase === 'stage-clear' && (
            <div className="space-y-4">
              <p className="text-xs font-black tracking-widest text-emerald-400 uppercase">
                Sector Secured
              </p>
              <h2 className="font-display text-2xl font-black text-white">
                {state.levelName} Cleared
              </h2>
              <p className="text-xs text-slate-300">
                Score: <strong className="text-amber-300">{state.score}</strong> • CQC Takedowns:{' '}
                <strong className="text-cyan-300">{state.takedowns}</strong>
              </p>
              <button
                type="button"
                onClick={onNextStage}
                className="w-full rounded-xl bg-emerald-400 py-3 text-sm font-black text-slate-950 hover:bg-emerald-300"
              >
                DEPLOY TO NEXT SECTOR
              </button>
            </div>
          )}

          {(state.phase === 'gameover' || state.phase === 'victory') && (
            <div className="space-y-4">
              <p
                className={`text-xs font-black tracking-widest uppercase ${
                  state.phase === 'victory' ? 'text-amber-300' : 'text-rose-400'
                }`}
              >
                {state.phase === 'victory' ? 'Foxhound Rank S' : 'Squad Eliminated'}
              </p>
              <h2 className="font-display text-2xl font-black text-white">
                {state.phase === 'victory' ? 'INFILTRATION COMPLETE' : 'MISSION FAILED'}
              </h2>
              <p className="text-xs text-slate-300">
                Final Score: <strong className="text-amber-300">{state.score}</strong> • CQC:{' '}
                <strong className="text-cyan-300">{state.takedowns}</strong>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRestartMission}
                  className="rounded-xl bg-cyan-400 py-2.5 text-xs font-black text-slate-950 hover:bg-cyan-300"
                >
                  PLAY AGAIN
                </button>
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="rounded-xl border border-white/20 bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  LOBBY
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Controls: Touch Dongle + Quick Stealth Buttons (Box & Soliton Radar) */}
      {state.phase === 'playing' && state.controlMode === 'touch' && (
        <div className="flex flex-col gap-1.5">
          <div className="pointer-events-auto mx-auto flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchCrouchToggle();
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold touch-none shadow ${
                p1?.crouching
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-white/20 bg-slate-950/80 text-amber-200'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>{p1?.inBox ? 'BOX ON' : p1?.crouching ? 'CROUCHING' : 'CROUCH / BOX'}</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchRadarPulse();
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold touch-none shadow ${
                state.radarPulseTimer > 0
                  ? 'border-cyan-200 bg-cyan-400 text-slate-950'
                  : 'border-cyan-400/50 bg-slate-950/80 text-cyan-200'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>SOLITON PULSE</span>
            </button>
          </div>

          <TouchControls
            isCrouching={Boolean(p1?.crouching)}
            onMove={onTouchMove}
            onJumpChange={(pressed) => {
              if (pressed) onTouchRadarPulse();
            }}
            onPunchChange={onTouchPunch}
            onKickChange={onTouchKick}
          />
        </div>
      )}
    </div>
  );
};
