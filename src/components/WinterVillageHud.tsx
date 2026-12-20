import React, { useRef } from 'react';
import { FolderOpen, Play, RotateCcw } from 'lucide-react';

export type WinterVillagePhase = 'title' | 'playing' | 'level-clear' | 'complete';

export interface WinterVillageHudState {
  phase: WinterVillagePhase;
  levelIndex: number;
  levelCount: number;
  levelName: string;
  hearts: number; // 0..3
  stars: number;
  totalStars: number;
  presents: number;
  totalPresents: number;
  frozenCount: number;
  frostPowerLeft: number; // seconds remaining for shimmering winter skin power
  loadedGlbCount: number;
  controlMode: 'touch' | 'camera';
}

interface WinterVillageHudProps {
  state: WinterVillageHudState;
  onStart: () => void;
  onNextLevel: () => void;
  onPlayAgain: () => void;
  onThrowSnowball: () => void;
  onImportGlbFiles: (files: FileList) => void;
}

/** Crisp glossy vector heart icon (no emojis). */
const GlossyHeart: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    viewBox="0 0 64 60"
    className={`h-9 w-9 sm:h-11 sm:w-11 drop-shadow-[0_4px_10px_rgba(244,63,94,0.45)] transition-transform duration-300 ${
      filled ? 'scale-100 opacity-100' : 'scale-90 opacity-35'
    }`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id={filled ? 'wvHeartFill' : 'wvHeartEmpty'} cx="35%" cy="28%" r="72%">
        {filled ? (
          <>
            <stop offset="0%" stopColor="#fda4af" />
            <stop offset="42%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#be123c" />
          </>
        ) : (
          <>
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#475569" />
          </>
        )}
      </radialGradient>
    </defs>
    <path
      d="M32 54 C14 41 4 30 4 18 C4 9 11 3 19 3 C25 3 29 7 32 12 C35 7 39 3 45 3 C53 3 60 9 60 18 C60 30 50 41 32 54 Z"
      fill={`url(#${filled ? 'wvHeartFill' : 'wvHeartEmpty'})`}
      stroke={filled ? '#fff1f2' : '#94a3b8'}
      strokeWidth="2.5"
    />
    {filled && (
      <ellipse
        cx="20"
        cy="15"
        rx="6.5"
        ry="4"
        transform="rotate(-24 20 15)"
        fill="#ffffff"
        opacity="0.72"
      />
    )}
  </svg>
);

/** Crisp glossy golden star icon (no emojis). */
const GlossyStar: React.FC<{ className?: string }> = ({ className = 'h-9 w-9 sm:h-11 sm:w-11' }) => (
  <svg
    viewBox="0 0 64 64"
    className={`${className} drop-shadow-[0_4px_12px_rgba(250,204,21,0.55)]`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="wvStarGold" cx="38%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#fef9c3" />
        <stop offset="48%" stopColor="#facc15" />
        <stop offset="100%" stopColor="#d97706" />
      </radialGradient>
    </defs>
    <path
      d="M32 4 L40.5 21.5 L59.8 24.3 L45.9 37.8 L49.2 57 L32 47.9 L14.8 57 L18.1 37.8 L4.2 24.3 L23.5 21.5 Z"
      fill="url(#wvStarGold)"
      stroke="#fefce8"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <ellipse cx="26" cy="24" rx="5.5" ry="3.2" transform="rotate(-18 26 24)" fill="#ffffff" opacity="0.65" />
  </svg>
);

/** Crisp glossy snowflake-ball icon for the big snowball button. */
const SnowballIcon: React.FC<{ superGlow: boolean }> = ({ superGlow }) => (
  <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-md" aria-hidden="true">
    <defs>
      <radialGradient id={superGlow ? 'sbFrost' : 'sbNorm'} cx="34%" cy="30%" r="70%">
        {superGlow ? (
          <>
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="48%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#0284c7" />
          </>
        ) : (
          <>
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#93c5fd" />
          </>
        )}
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="24" fill={`url(#${superGlow ? 'sbFrost' : 'sbNorm'})`} stroke="#ffffff" strokeWidth="3" />
    <ellipse cx="24" cy="22" rx="7" ry="4.5" transform="rotate(-24 24 22)" fill="#ffffff" opacity="0.82" />
    <path d="M32 19 V45 M19 32 H45 M23 23 L41 41 M41 23 L23 41" stroke={superGlow ? '#e0f2fe' : '#38bdf8'} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
  </svg>
);

const GiftIcon: React.FC = () => (
  <svg viewBox="0 0 64 64" className="h-8 w-8 drop-shadow-md" aria-hidden="true">
    <rect x="8" y="24" width="48" height="34" rx="5" fill="#e11d48" stroke="#fff1f2" strokeWidth="2" />
    <rect x="5" y="16" width="54" height="12" rx="4" fill="#f43f5e" stroke="#fff1f2" strokeWidth="2" />
    <rect x="27" y="16" width="10" height="42" fill="#facc15" />
    <rect x="8" y="36" width="48" height="8" fill="#facc15" />
    <path d="M32 16 C22 4 12 10 20 16 Z" fill="#fde047" />
    <path d="M32 16 C42 4 52 10 44 16 Z" fill="#fde047" />
  </svg>
);

export const WinterVillageHud: React.FC<WinterVillageHudProps> = ({
  state,
  onStart,
  onNextLevel,
  onPlayAgain,
  onThrowSnowball,
  onImportGlbFiles,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const frostActive = state.frostPowerLeft > 0;

  if (state.phase === 'title') {
    return (
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-5 sm:p-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-1.5">
            <GlossyHeart filled />
            <GlossyHeart filled />
            <GlossyHeart filled />
          </div>
          <div className="flex items-center gap-2 rounded-full bg-slate-950/45 px-4 py-1.5">
            <GlossyStar className="h-8 w-8" />
            <span className="font-display text-2xl font-black text-amber-200 tabular-nums">
              {state.totalStars}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col items-center text-center">
          <h1 className="font-display text-4xl font-black tracking-tight text-white drop-shadow-[0_4px_18px_rgba(15,23,42,0.72)] sm:text-6xl">
            Winter Village
          </h1>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-motion-card="true"
              onClick={onStart}
              className="flex min-h-[60px] items-center gap-3 rounded-full border-4 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 px-10 py-3 text-2xl font-black tracking-wide text-slate-950 shadow-[0_10px_28px_rgba(245,158,11,0.45)] transition-transform hover:scale-105 active:scale-95"
            >
              <Play className="h-7 w-7 fill-slate-950" />
              <span>PLAY</span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex min-h-[48px] items-center gap-2 rounded-full border border-white/50 bg-slate-900/55 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-900/75"
              title="Optional: import licensed PolyKart .glb models locally"
            >
              <FolderOpen className="h-4 w-4 text-amber-200" />
              <span>
                {state.loadedGlbCount > 0
                  ? `${state.loadedGlbCount} GLB Loaded`
                  : 'Load .GLB Pack'}
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".glb,.gltf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onImportGlbFiles(e.target.files);
                }
                e.target.value = '';
              }}
            />
          </div>
          <p className="mt-3 rounded-full bg-slate-950/48 px-4 py-1 text-xs font-bold text-white sm:text-sm">
            {state.controlMode === 'camera'
              ? 'Tilt head to turn · Raise hands to jump · Jab / Fist to throw giant snowball!'
              : 'Tap to jump · Arrows to turn · Press F or tap Snowball to freeze animals!'}
          </p>
        </div>

        <div className="h-2" />
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
      {/* Ultra-clean TV Interface: 3 glossy hearts (left) + golden star counter & level badge (right) */}
      <div className="flex w-full items-start justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2" aria-label="Hearts">
            {[0, 1, 2].map((i) => (
              <GlossyHeart key={i} filled={i < state.hearts} />
            ))}
          </div>
          {frostActive && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-cyan-200/70 bg-sky-600/80 px-3 py-0.5 text-xs font-black text-white shadow-lg">
              <span>FROST SUIT</span>
              <span className="tabular-nums text-cyan-100">{Math.ceil(state.frostPowerLeft)}s</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-full border border-white/40 bg-slate-950/45 px-3 py-1 text-xs font-black tracking-wider text-sky-100 uppercase">
            L{state.levelIndex + 1}/{state.levelCount}
          </div>
          <div
            className="flex items-center gap-2 rounded-full border border-amber-100/50 bg-slate-950/45 px-4 py-1.5 shadow-lg"
            aria-label="Stars collected"
          >
            <GlossyStar />
            <span className="font-display text-3xl font-black tracking-tight text-amber-100 tabular-nums drop-shadow sm:text-4xl">
              {state.stars}
            </span>
          </div>
        </div>
      </div>

      {/* Level Clear or Final Victory Celebration */}
      {(state.phase === 'level-clear' || state.phase === 'complete') && (
        <div className="pointer-events-auto flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center rounded-[2rem] border-4 border-amber-200/80 bg-slate-950/84 px-8 py-7 text-center shadow-2xl">
            <GlossyStar className="h-16 w-16" />
            <h2 className="font-display mt-2 text-3xl font-black text-white sm:text-4xl">
              {state.phase === 'complete' ? 'Merry Christmas!' : `${state.levelName} Clear!`}
            </h2>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
              <div className="flex items-center gap-2">
                <GlossyStar className="h-8 w-8" />
                <span className="text-2xl font-black text-amber-200 tabular-nums">
                  {state.stars}/{state.totalStars}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <GiftIcon />
                <span className="text-2xl font-black text-rose-200 tabular-nums">
                  {state.presents}/{state.totalPresents}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <SnowballIcon superGlow />
                <span className="text-2xl font-black text-cyan-200 tabular-nums">
                  {state.frozenCount}
                </span>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                data-motion-card="true"
                onClick={onPlayAgain}
                className="flex min-h-[52px] items-center gap-2 rounded-full border-2 border-white/40 bg-slate-800 px-6 py-2 text-base font-black text-white transition-transform hover:scale-105 active:scale-95"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Play Again</span>
              </button>
              {state.phase === 'level-clear' && (
                <button
                  type="button"
                  data-motion-card="true"
                  onClick={onNextLevel}
                  className="flex min-h-[52px] items-center gap-2 rounded-full border-4 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 px-7 py-2 text-lg font-black text-slate-950 shadow-xl transition-transform hover:scale-105 active:scale-95"
                >
                  <Play className="h-5 w-5 fill-slate-950" />
                  <span>Next Level</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Single Big Round Snowball Button (bottom-right) during gameplay */}
      {state.phase === 'playing' && (
        <div className="flex justify-end">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onThrowSnowball();
            }}
            className={`pointer-events-auto flex h-20 w-20 select-none items-center justify-center rounded-full border-4 shadow-2xl transition-transform active:scale-90 ${
              frostActive
                ? 'border-cyan-100 bg-sky-500/85 ring-4 ring-cyan-300/60'
                : 'border-white/90 bg-sky-400/75 hover:bg-sky-400/90'
            }`}
            aria-label="Throw Big Snowball"
            title="Throw Big Snowball (F / Shift)"
          >
            <SnowballIcon superGlow={frostActive} />
          </button>
        </div>
      )}
    </div>
  );
};
