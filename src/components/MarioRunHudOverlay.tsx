import React from 'react';
import {
  Camera,
  Flag,
  Heart,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type { MarioCharacterId } from './MarioHudOverlay';

export type MarioRunPhase = 'title' | 'countdown' | 'racing' | 'finished';

export interface MarioRunStanding {
  slot: number;
  charId: MarioCharacterId;
  label: string;
  isHuman: boolean;
  progress: number; // 0..1
  place: number; // 1..4
  finishTime: number | null;
  colorHex: string;
}

export interface MarioRunTrackDef {
  id: string;
  name: string;
  accent: string;
  badge: string;
}

export const MARIO_RUN_TRACKS: MarioRunTrackDef[] = [
  { id: 'snow-xmas', name: 'Snowy Christmas Dash', accent: '#38bdf8', badge: 'SNOW' },
  { id: 'candy-sky', name: 'Candy Rainbow Run', accent: '#f472b6', badge: 'SWEET' },
  { id: 'sunny-hills', name: 'Sunny Meadow Sprint', accent: '#4ade80', badge: 'SUNNY' },
  { id: 'aurora-ice', name: 'Frosty Aurora Track', accent: '#22d3ee', badge: 'AURORA' },
  { id: 'golden-cup', name: 'Golden Castle Cup', accent: '#fbbf24', badge: 'CUP' },
];

export interface MarioRunHudState {
  phase: MarioRunPhase;
  playerCount: 1 | 2 | 3 | 4;
  leadChar: MarioCharacterId;
  trackIndex: number;
  countdownVal: number;
  elapsedTime: number;
  coins: number;
  hearts: number;
  leadPlace: number;
  leadBoosting: boolean;
  controlMode: 'touch' | 'camera';
  standings: MarioRunStanding[];
  winnerLabel: string;
  banner: string | null;
}

interface MarioRunHudOverlayProps {
  state: MarioRunHudState;
  onStartRace: () => void;
  onRestartRace: () => void;
  onNextTrack: () => void;
  onSelectTrack: (idx: number) => void;
  onSelectPlayerCount: (count: 1 | 2 | 3 | 4) => void;
  onSelectLeadChar: (charId: MarioCharacterId) => void;
  onTouchJump: (pressed: boolean) => void;
  onOpenTraining?: () => void;
  onBackToSetup: () => void;
}

const CHAR_BUTTONS: { id: MarioCharacterId; label: string; bg: string; ring: string }[] = [
  { id: 'mario', label: 'Mario', bg: 'bg-red-600', ring: 'ring-red-300' },
  { id: 'luigi', label: 'Luigi', bg: 'bg-emerald-600', ring: 'ring-emerald-300' },
  { id: 'toad', label: 'Toad', bg: 'bg-blue-600', ring: 'ring-sky-300' },
  { id: 'peach', label: 'Peach', bg: 'bg-pink-500', ring: 'ring-pink-200' },
];

function ordinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

export const MarioRunHudOverlay: React.FC<MarioRunHudOverlayProps> = ({
  state,
  onStartRace,
  onRestartRace,
  onNextTrack,
  onSelectTrack,
  onSelectPlayerCount,
  onSelectLeadChar,
  onTouchJump,
  onOpenTraining,
  onBackToSetup,
}) => {
  const track = MARIO_RUN_TRACKS[state.trackIndex] ?? MARIO_RUN_TRACKS[0];

  if (state.phase === 'title') {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-3 sm:p-5">
        <div className="pointer-events-auto w-full max-w-3xl rounded-3xl border border-white/20 bg-slate-950/88 p-4 shadow-2xl sm:p-6">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="text-[11px] font-bold tracking-widest text-amber-300 uppercase">
                Mobile Style · Auto-Run · Zero Drops
              </p>
              <h1 className="font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                Mario Run Race
              </h1>
            </div>
            <div className="flex items-center gap-2">
              {onOpenTraining && (
                <button
                  type="button"
                  onClick={onOpenTraining}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 transition-colors hover:bg-cyan-500/25"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Train Kids</span>
                </button>
              )}
              <button
                type="button"
                data-motion-card="true"
                onClick={onStartRace}
                className="flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-400 px-5 py-2 text-sm font-black text-slate-950 shadow-lg transition-transform hover:scale-[1.03] hover:bg-amber-300"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>START RACE</span>
              </button>
            </div>
          </div>

          {/* Horizontal Controls Row: Players + Lead Hero */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-3">
              <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Players (Others Auto-Race!)
              </div>
              <div className="grid grid-cols-4 gap-2">
                {([1, 2, 3, 4] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    data-motion-card="true"
                    onClick={() => onSelectPlayerCount(cnt)}
                    className={`min-h-[38px] rounded-xl text-sm font-black transition-all ${
                      state.playerCount === cnt
                        ? 'bg-cyan-400 text-slate-950 shadow-md'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cnt}P
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-3">
              <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Your Lead Hero
              </div>
              <div className="grid grid-cols-4 gap-2">
                {CHAR_BUTTONS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    data-motion-card="true"
                    onClick={() => onSelectLeadChar(ch.id)}
                    className={`min-h-[38px] rounded-xl text-xs font-extrabold text-white transition-all ${ch.bg} ${
                      state.leadChar === ch.id
                        ? `ring-2 ${ch.ring} scale-[1.03] shadow-lg`
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tracks Row */}
          <div className="mt-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3">
            <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Choose Track
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {MARIO_RUN_TRACKS.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  data-motion-card="true"
                  onClick={() => onSelectTrack(idx)}
                  className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-all ${
                    state.trackIndex === idx
                      ? 'border-amber-400 bg-amber-500/20 text-white shadow-md'
                      : 'border-white/10 bg-slate-800/80 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <span
                    className="text-[9px] font-black tracking-widest uppercase"
                    style={{ color: t.accent }}
                  >
                    {t.badge}
                  </span>
                  <span className="mt-0.5 text-[11px] font-bold leading-tight">{t.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Simple Kid-Friendly Hint */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-300">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-emerald-300">✓ Runs forward automatically</span>
              <span className="text-sky-300">✓ No falling pits</span>
              <span className="text-amber-300">✓ Tap screen / Space to jump (tap again to flip!)</span>
            </div>
            <span className="text-slate-400">
              {state.playerCount > 1 ? 'P1 Tap/Space · P2 ↑ · P3 T · P4 I' : 'Tap anywhere to jump!'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Race Strip */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Left Stats */}
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/80 px-3 py-1.5 shadow-lg">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-lg font-black text-amber-300 sm:text-xl">
              {ordinal(state.leadPlace)}
            </span>
            <span className="text-[10px] font-bold text-slate-400">/4</span>
          </div>
          <span aria-hidden="true" className="h-4 w-px bg-white/15" />
          <div className="flex items-center gap-1 text-xs font-extrabold text-yellow-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{state.coins}</span>
          </div>
          <div className="flex items-center gap-1 text-xs font-extrabold text-rose-400">
            <Heart className="h-3.5 w-3.5 fill-rose-400" />
            <span>{state.hearts}</span>
          </div>
          {state.leadBoosting && (
            <div className="flex items-center gap-0.5 rounded-lg bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
              <Zap className="h-3 w-3 fill-slate-950" />
              <span>BOOST</span>
            </div>
          )}
        </div>

        {/* Center Horizontal Progress Bar (All 4 Racers!) */}
        <div className="hidden min-w-[240px] max-w-md flex-1 items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/80 px-3.5 py-2 shadow-lg sm:flex">
          <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase whitespace-nowrap">
            {track.badge}
          </span>
          <div className="relative h-2.5 flex-1 rounded-full bg-slate-800">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sky-400 via-amber-300 to-emerald-400 opacity-50"
              style={{
                width: `${Math.min(100, Math.max(4, Math.max(...state.standings.map((s) => s.progress)) * 100))}%`,
              }}
            />
            {state.standings.map((st) => (
              <div
                key={st.slot}
                title={st.label}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white text-[8px] font-black text-slate-950 shadow-md transition-[left] duration-75"
                style={{
                  left: `${Math.min(99, Math.max(2, st.progress * 100))}%`,
                  backgroundColor: st.colorHex,
                  zIndex: st.slot === 0 ? 20 : 10 + st.slot,
                }}
              >
                {st.label[0]}
              </div>
            ))}
          </div>
          <Flag className="h-4 w-4 text-emerald-300" />
        </div>

        {/* Right Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-1.5 text-xs font-black tabular-nums text-white shadow-lg">
            {state.elapsedTime.toFixed(1)}s
          </div>
          <button
            type="button"
            onClick={onRestartRace}
            className="flex min-h-[34px] items-center gap-1 rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-slate-800"
            title="Restart Race"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onBackToSetup}
            className="flex min-h-[34px] items-center rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-slate-800"
          >
            Tracks
          </button>
        </div>
      </div>

      {/* Countdown or Celebratory Banner */}
      <div className="flex flex-1 flex-col items-center justify-center">
        {state.phase === 'countdown' && (
          <div className="font-display text-7xl font-black tracking-tight text-amber-300 drop-shadow-[0_6px_18px_rgba(0,0,0,0.8)] sm:text-8xl">
            {state.countdownVal > 0 ? state.countdownVal : 'GO!'}
          </div>
        )}
        {state.phase === 'racing' && state.banner && (
          <div className="rounded-2xl border border-amber-300/60 bg-slate-950/85 px-5 py-2 text-lg font-black text-amber-300 shadow-2xl">
            {state.banner}
          </div>
        )}
        {state.phase === 'finished' && (
          <div className="pointer-events-auto w-full max-w-md rounded-3xl border border-amber-400/50 bg-slate-950/92 p-5 text-center shadow-2xl">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              {state.winnerLabel}
            </h2>
            <p className="mt-1 text-xs font-bold text-amber-300">
              {track.name} · Coins {state.coins} · Hearts {state.hearts}
            </p>

            <div className="mt-4 space-y-1.5">
              {[...state.standings]
                .sort((a, b) => a.place - b.place)
                .map((st) => (
                  <div
                    key={st.slot}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                      st.place === 1
                        ? 'border border-amber-400/40 bg-amber-500/20 text-amber-200'
                        : 'bg-slate-900/90 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-7 text-left font-black">{ordinal(st.place)}</span>
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: st.colorHex }}
                      />
                      <span>{st.label}</span>
                      {!st.isHuman && (
                        <span className="rounded bg-white/10 px-1 text-[9px] text-slate-400">
                          BOT
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums text-slate-300">
                      {st.finishTime !== null ? `${st.finishTime.toFixed(1)}s` : 'Racing...'}
                    </span>
                  </div>
                ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-motion-card="true"
                onClick={onRestartRace}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-sm font-black text-white hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Race Again</span>
              </button>
              <button
                type="button"
                data-motion-card="true"
                onClick={onNextTrack}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 hover:bg-amber-300"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>Next Track</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Touch Jump Button + Quick Cue */}
      {state.phase === 'racing' && (
        <div className="flex items-end justify-between gap-2">
          <div className="rounded-xl border border-white/12 bg-slate-950/65 px-3 py-1.5 text-[11px] font-bold text-slate-200">
            {state.controlMode === 'camera'
              ? 'Jump in front of camera or Tap anywhere!'
              : 'Tap anywhere to Jump · Double-tap to Flip!'}
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTouchJump(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onTouchJump(false);
            }}
            onPointerCancel={() => onTouchJump(false)}
            onPointerLeave={() => onTouchJump(false)}
            className="pointer-events-auto flex h-16 w-28 select-none items-center justify-center rounded-2xl border-2 border-amber-200/80 bg-amber-400/90 text-base font-black tracking-wider text-slate-950 shadow-xl active:scale-95"
          >
            JUMP
          </button>
        </div>
      )}
    </div>
  );
};
