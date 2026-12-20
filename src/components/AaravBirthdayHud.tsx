import React from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Play,
  RotateCcw,
  Smartphone,
  Tv,
} from 'lucide-react';

export type AaravKidId = 'aarav' | 'maya' | 'leo' | 'zoe' | 'rosina' | 'mario';
export type AaravPhase = 'loading' | 'title' | 'playing' | 'celebrate';
export type AaravDisplayMode = 'mobile' | 'tv';

export interface AaravLevelMeta {
  index: number;
  name: string;
  badge: string;
  tag: 'sunny' | 'cave' | 'ice' | 'clouds' | 'dark' | 'grand';
}

export const AARAV_LEVELS: AaravLevelMeta[] = [
  { index: 0, name: 'Sunny Meadow Pipes', badge: 'WORLD 1', tag: 'sunny' },
  { index: 1, name: 'Treehouse Cave Quest', badge: 'WORLD 2', tag: 'cave' },
  { index: 2, name: 'Ice Christmas Village', badge: 'WORLD 3', tag: 'ice' },
  { index: 3, name: 'Cloud Jump Kingdom', badge: 'WORLD 4', tag: 'clouds' },
  { index: 4, name: 'Danger Dark Castle', badge: 'WORLD 5', tag: 'dark' },
  { index: 5, name: 'Grand Birthday Summit', badge: 'WORLD 6', tag: 'grand' },
];

export interface AaravKidProfile {
  id: AaravKidId;
  name: string;
  accent: string;
  ringClass: string;
  preview: string;
}

export const AARAV_KIDS: AaravKidProfile[] = [
  {
    id: 'rosina',
    name: 'Rosalina',
    accent: '#38bdf8',
    ringClass: 'ring-sky-300 border-sky-400 bg-sky-500/25',
    preview: '/assets/aarav_bday/rosina_celebrate.png',
  },
  {
    id: 'mario',
    name: 'Mario',
    accent: '#ef4444',
    ringClass: 'ring-red-300 border-red-400 bg-red-500/25',
    preview: '/assets/aarav_bday/mario_celebrate.png',
  },
  {
    id: 'aarav',
    name: 'Aarav',
    accent: '#f97316',
    ringClass: 'ring-orange-300 border-orange-400 bg-orange-500/25',
    preview: '/assets/aarav_bday/aarav_celebrate.png',
  },
  {
    id: 'maya',
    name: 'Maya',
    accent: '#a855f7',
    ringClass: 'ring-purple-300 border-purple-400 bg-purple-500/25',
    preview: '/assets/aarav_bday/maya_celebrate.png',
  },
  {
    id: 'leo',
    name: 'Leo',
    accent: '#22c55e',
    ringClass: 'ring-emerald-300 border-emerald-400 bg-emerald-500/25',
    preview: '/assets/aarav_bday/leo_celebrate.png',
  },
  {
    id: 'zoe',
    name: 'Zoe',
    accent: '#ec4899',
    ringClass: 'ring-pink-300 border-pink-400 bg-pink-500/25',
    preview: '/assets/aarav_bday/zoe_celebrate.png',
  },
];

export interface AaravHudState {
  phase: AaravPhase;
  loadProgress: number;
  levelIndex: number;
  playerCount: 1 | 2 | 3 | 4;
  leadKid: AaravKidId;
  playerKids: [AaravKidId, AaravKidId, AaravKidId, AaravKidId];
  displayMode: AaravDisplayMode;
  controlMode: 'touch' | 'camera';
  hearts: number;
  maxHearts: number;
  stars: number;
  gifts: number;
  totalGifts: number;
  progress: number;
  activePowers: {
    mushroom: number;
    wing: number;
    magnet: number;
    shield: number;
    speed: number;
  };
  toast: string | null;
  airPlayAvailable: boolean;
}

interface AaravBirthdayHudProps {
  state: AaravHudState;
  onStart: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onBackToMenu: () => void;
  onSelectLevel: (idx: number) => void;
  onSelectPlayers: (cnt: 1 | 2 | 3 | 4) => void;
  onSelectLeadKid: (id: AaravKidId) => void;
  onSelectSlotKid: (slot: 0 | 1 | 2 | 3, id: AaravKidId) => void;
  onToggleDisplayMode: () => void;
  onOpenTraining?: () => void;
  onAirPlay: () => void;
  onTouchMove: (dir: -1 | 0 | 1) => void;
  onTouchJump: (pressed: boolean) => void;
}

function levelChipClass(tag: AaravLevelMeta['tag'], active: boolean): string {
  if (active) {
    if (tag === 'ice') return 'border-cyan-300 bg-cyan-400/25 text-white shadow-md';
    if (tag === 'dark') return 'border-rose-400 bg-rose-500/25 text-white shadow-md';
    if (tag === 'clouds') return 'border-sky-200 bg-sky-400/25 text-white shadow-md';
    return 'border-amber-300 bg-amber-400/25 text-white shadow-md';
  }
  return 'border-white/12 bg-slate-900/65 text-slate-200 hover:border-white/30';
}

function levelBadgeColor(tag: AaravLevelMeta['tag']): string {
  if (tag === 'ice') return 'text-cyan-300';
  if (tag === 'dark') return 'text-rose-300';
  if (tag === 'clouds') return 'text-sky-200';
  if (tag === 'grand') return 'text-amber-300';
  return 'text-emerald-300';
}

export const AaravBirthdayHud: React.FC<AaravBirthdayHudProps> = ({
  state,
  onStart,
  onRestart,
  onNextLevel,
  onBackToMenu,
  onSelectLevel,
  onSelectPlayers,
  onSelectLeadKid,
  onSelectSlotKid,
  onToggleDisplayMode,
  onOpenTraining,
  onAirPlay,
  onTouchMove,
  onTouchJump,
}) => {
  if (state.phase === 'loading') {
    return (
      <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center bg-sky-950/90 p-6 text-center">
        <img
          src="/assets/aarav_bday/birthday_cake.png"
          alt="Aarav 4 Birthday Cake"
          className="h-28 w-28 object-contain drop-shadow-2xl"
          draggable={false}
        />
        <h1 className="mt-3 font-display text-2xl font-black text-white sm:text-3xl">
          Aarav&apos;s 4th Birthday Adventure
        </h1>
        <div className="mt-4 h-3 w-60 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-sky-300 to-emerald-300 transition-[width] duration-150"
            style={{ width: `${Math.round(state.loadProgress * 100)}%` }}
          />
        </div>
        <p className="mt-2 text-xs font-bold text-sky-200">
          Loading 69 party, Mario, Rosalina, block &amp; castle sprites... {Math.round(state.loadProgress * 100)}%
        </p>
      </div>
    );
  }

  if (state.phase === 'title') {
    return (
      <div className="safe-landscape-x pointer-events-none absolute inset-0 flex items-center justify-center p-2 sm:p-4">
        <div className="pointer-events-auto max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/25 bg-sky-950/90 p-3.5 shadow-2xl sm:rounded-3xl sm:p-4 [@media(max-height:520px)]:max-w-3xl [@media(max-height:520px)]:p-2.5">
          {/* Header */}
          <div className="flex items-center justify-between gap-2.5 border-b border-white/15 pb-2.5 [@media(max-height:520px)]:pb-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/assets/aarav_bday/birthday_cake.png"
                alt=""
                className="h-11 w-11 shrink-0 object-contain drop-shadow-lg sm:h-12 sm:w-12 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:w-9"
                draggable={false}
              />
              <div className="min-w-0">
                <p className="truncate text-[9px] font-black tracking-widest text-amber-300 uppercase">
                  6 Worlds · Ice Xmas · Pipes · Dark Castle
                </p>
                <h1 className="font-display truncate text-lg font-black tracking-tight text-white sm:text-2xl [@media(max-height:520px)]:text-base">
                  Aarav&apos;s Birthday
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {onOpenTraining && (
                <button
                  type="button"
                  onClick={onOpenTraining}
                  className="flex min-h-[34px] items-center gap-1 rounded-xl border border-cyan-300/50 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/30 [@media(max-height:520px)]:min-h-[30px]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Motion</span>
                </button>
              )}
              <button
                type="button"
                data-motion-card="true"
                onClick={onStart}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow-lg transition-transform hover:scale-[1.03] hover:bg-amber-300 sm:min-h-[42px] sm:rounded-2xl sm:px-5 sm:text-sm [@media(max-height:520px)]:min-h-[32px] [@media(max-height:520px)]:px-3.5"
              >
                <Play className="h-3.5 w-3.5 fill-slate-950" />
                <span>PLAY</span>
              </button>
            </div>
          </div>

          {/* Horizontal 2-column layout on landscape phones; clean compact stack otherwise */}
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 [@media(max-height:520px)]:mt-2 [@media(max-height:520px)]:grid-cols-2 [@media(max-height:520px)]:gap-2">
            {/* Left: 6-Hero Lead Picker + P1–P4 slot swap */}
            <div className="rounded-2xl border border-white/12 bg-white/5 p-2.5 [@media(max-height:520px)]:p-2">
              <div className="mb-1.5 text-[10px] font-black tracking-wider text-sky-200 uppercase">
                {state.playerCount > 1 ? 'Pick Heroes (Tap P1–P4 Below)' : 'Choose Hero'}
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 [@media(max-height:520px)]:grid-cols-3">
                {AARAV_KIDS.map((kid) => {
                  const selected = state.leadKid === kid.id;
                  return (
                    <button
                      key={kid.id}
                      type="button"
                      data-motion-card="true"
                      onClick={() => onSelectLeadKid(kid.id)}
                      className={`flex flex-col items-center rounded-xl border p-1 transition-all ${
                        selected
                          ? `${kid.ringClass} ring-2 scale-[1.03] shadow-lg`
                          : 'border-white/10 bg-slate-900/55 hover:border-white/30'
                      }`}
                    >
                      <img
                        src={kid.preview}
                        alt={kid.name}
                        className="h-11 w-11 object-contain sm:h-12 sm:w-12 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:w-9"
                        draggable={false}
                      />
                      <span className="mt-0.5 text-[10px] font-black text-white">{kid.name}</span>
                    </button>
                  );
                })}
              </div>

              {state.playerCount > 1 && (
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 [@media(max-height:520px)]:grid-cols-2">
                  {Array.from({ length: state.playerCount }).map((_, idx) => {
                    const slot = idx as 0 | 1 | 2 | 3;
                    const curKid = state.playerKids[slot];
                    const nextKid =
                      AARAV_KIDS[
                        (AARAV_KIDS.findIndex((k) => k.id === curKid) + 1) % AARAV_KIDS.length
                      ];
                    const prof = AARAV_KIDS.find((k) => k.id === curKid) ?? AARAV_KIDS[0];
                    const badgeBg = [
                      'border-cyan-400/60 bg-cyan-950/70 text-cyan-200',
                      'border-rose-400/60 bg-rose-950/70 text-rose-200',
                      'border-emerald-400/60 bg-emerald-950/70 text-emerald-200',
                      'border-amber-400/60 bg-amber-950/70 text-amber-200',
                    ][idx];
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => onSelectSlotKid(slot, nextKid.id)}
                        className={`flex items-center gap-1.5 rounded-lg border px-1.5 py-1 text-left transition-transform active:scale-95 ${badgeBg}`}
                        title={`Tap to switch Player ${idx + 1}'s character`}
                      >
                        <img src={prof.preview} alt="" className="h-6 w-6 object-contain" draggable={false} />
                        <div className="min-w-0 leading-tight">
                          <div className="text-[8px] font-black tracking-wider opacity-85">P{idx + 1}</div>
                          <div className="truncate text-[10px] font-black text-white">{prof.name}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Players, Screen Mode & 6 Worlds */}
            <div className="flex flex-col gap-2.5 [@media(max-height:520px)]:gap-2">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-white/12 bg-white/5 p-2.5 [@media(max-height:520px)]:p-2">
                  <div className="mb-1.5 text-[10px] font-black tracking-wider text-sky-200 uppercase">
                    Players
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {([1, 2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        data-motion-card="true"
                        onClick={() => onSelectPlayers(cnt)}
                        className={`min-h-[32px] rounded-lg text-xs font-black transition-all ${
                          state.playerCount === cnt
                            ? 'bg-emerald-400 text-slate-950 shadow-md'
                            : 'bg-slate-900/70 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        {cnt}P
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/12 bg-white/5 p-2.5 [@media(max-height:520px)]:p-2">
                  <div className="mb-1.5 text-[10px] font-black tracking-wider text-sky-200 uppercase">
                    Screen
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (state.displayMode !== 'mobile') onToggleDisplayMode();
                      }}
                      className={`flex min-h-[32px] items-center justify-center gap-1 rounded-lg text-[11px] font-black ${
                        state.displayMode === 'mobile'
                          ? 'bg-sky-400 text-slate-950 shadow-md'
                          : 'bg-slate-900/70 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" />
                      <span>Touch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (state.displayMode !== 'tv') onToggleDisplayMode();
                      }}
                      className={`flex min-h-[32px] items-center justify-center gap-1 rounded-lg text-[11px] font-black ${
                        state.displayMode === 'tv'
                          ? 'bg-amber-400 text-slate-950 shadow-md'
                          : 'bg-slate-900/70 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Monitor className="h-3 w-3" />
                      <span>TV</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/5 p-2.5 [@media(max-height:520px)]:p-2">
                <div className="mb-1.5 text-[10px] font-black tracking-wider text-sky-200 uppercase">
                  World
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 [@media(max-height:520px)]:grid-cols-2">
                  {AARAV_LEVELS.map((lvl) => (
                    <button
                      key={lvl.index}
                      type="button"
                      data-motion-card="true"
                      onClick={() => onSelectLevel(lvl.index)}
                      className={`flex flex-col items-start rounded-xl border px-2.5 py-1.5 text-left transition-all ${levelChipClass(
                        lvl.tag,
                        state.levelIndex === lvl.index
                      )}`}
                    >
                      <span className={`text-[8px] font-black tracking-widest uppercase ${levelBadgeColor(lvl.tag)}`}>
                        {lvl.badge}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-[11px] font-extrabold leading-tight">
                        {lvl.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 text-center text-[10px] font-bold text-sky-100/80 [@media(max-height:520px)]:mt-1.5">
            {state.controlMode === 'camera'
              ? 'Camera: Lean left/right to move · Jump straight up to jump'
              : state.playerCount > 1
              ? 'P1 A/D+Space · P2 ←/→+↑ · P3 F/H+T · P4 J/L+I · Down/S warps on pipes'
              : 'A/D or Arrows walk · Space jump · Down/S warps on glowing pipes'}
          </div>
        </div>
      </div>
    );
  }

  const currentLvl = AARAV_LEVELS[state.levelIndex] ?? AARAV_LEVELS[0];

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2 sm:p-3">
      {/* Top Minimal HUD */}
      <div className="safe-landscape-x flex flex-wrap items-start justify-between gap-2">
        {/* Hearts + Active Power Icons */}
        <div className="flex flex-col gap-1.5">
          <div
            className={`flex items-center gap-0.5 rounded-2xl border px-2 py-1 shadow-lg ${
              state.hearts <= 1
                ? 'border-rose-400 bg-rose-950/85'
                : 'border-white/25 bg-sky-950/72'
            }`}
          >
            {Array.from({ length: state.maxHearts }).map((_, i) => (
              <img
                key={i}
                src="/assets/aarav_bday/heart.png"
                alt=""
                className={`h-5 w-5 object-contain transition-all sm:h-6 sm:w-6 ${
                  i < state.hearts ? 'opacity-100 scale-100' : 'opacity-20 scale-90 grayscale'
                }`}
                draggable={false}
              />
            ))}
          </div>

          {(state.activePowers.mushroom > 0 ||
            state.activePowers.wing > 0 ||
            state.activePowers.magnet > 0 ||
            state.activePowers.shield > 0 ||
            state.activePowers.speed > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {state.activePowers.mushroom > 0 && (
                <div className="flex items-center gap-1 rounded-xl border border-rose-300/70 bg-slate-950/82 px-2 py-0.5 text-[10px] font-black text-rose-200">
                  <img src="/assets/aarav_bday/power_mushroom.png" alt="" className="h-5 w-5 object-contain" />
                  <span>{Math.ceil(state.activePowers.mushroom)}s</span>
                </div>
              )}
              {state.activePowers.wing > 0 && (
                <div className="flex items-center gap-1 rounded-xl border border-emerald-300/60 bg-slate-950/78 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                  <img src="/assets/aarav_bday/wing_shoe.png" alt="" className="h-5 w-5 object-contain" />
                  <span>{Math.ceil(state.activePowers.wing)}s</span>
                </div>
              )}
              {state.activePowers.magnet > 0 && (
                <div className="flex items-center gap-1 rounded-xl border border-amber-300/60 bg-slate-950/78 px-2 py-0.5 text-[10px] font-black text-amber-200">
                  <img src="/assets/aarav_bday/magnet.png" alt="" className="h-5 w-5 object-contain" />
                  <span>{Math.ceil(state.activePowers.magnet)}s</span>
                </div>
              )}
              {state.activePowers.shield > 0 && (
                <div className="flex items-center gap-1 rounded-xl border border-sky-300/60 bg-slate-950/78 px-2 py-0.5 text-[10px] font-black text-sky-200">
                  <img src="/assets/aarav_bday/bubble_shield.png" alt="" className="h-5 w-5 object-contain" />
                  <span>{Math.ceil(state.activePowers.shield)}s</span>
                </div>
              )}
              {state.activePowers.speed > 0 && (
                <div className="flex items-center gap-1 rounded-xl border border-orange-300/60 bg-slate-950/78 px-2 py-0.5 text-[10px] font-black text-orange-200">
                  <img src="/assets/aarav_bday/lightning_coin.png" alt="" className="h-5 w-5 object-contain" />
                  <span>{Math.ceil(state.activePowers.speed)}s</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center Compact Cake Progress Strip with 25/50/75% Milestone Ticks */}
        <div className="hidden min-w-[200px] max-w-xs flex-1 items-center gap-2 rounded-2xl border border-white/25 bg-sky-950/68 px-3 py-1.5 shadow-lg sm:flex">
          <span className={`text-[9px] font-black tracking-wider whitespace-nowrap uppercase ${levelBadgeColor(currentLvl.tag)}`}>
            {currentLvl.badge}
          </span>
          <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-pink-400 transition-[width] duration-100"
              style={{ width: `${Math.min(100, Math.max(3, state.progress * 100))}%` }}
            />
            <span className="pointer-events-none absolute top-0 bottom-0 left-1/4 w-0.5 bg-white/45" />
            <span className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/60" />
            <span className="pointer-events-none absolute top-0 bottom-0 left-3/4 w-0.5 bg-white/45" />
          </div>
          <img
            src="/assets/aarav_bday/birthday_cake.png"
            alt=""
            className="h-6 w-6 object-contain"
            draggable={false}
          />
        </div>

        {/* Right: Stars + Gifts + Minimal Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="flex items-center gap-2 rounded-2xl border border-white/25 bg-sky-950/72 px-2.5 py-1.5 text-sm font-black text-amber-200 shadow-lg">
            <img src="/assets/aarav_bday/star_coin.png" alt="" className="h-5 w-5 object-contain sm:h-6 sm:w-6" draggable={false} />
            <span className="tabular-nums">{state.stars}</span>
            <span className="h-4 w-px bg-white/20" />
            <img src="/assets/aarav_bday/gift_red.png" alt="" className="h-5 w-5 object-contain sm:h-6 sm:w-6" draggable={false} />
            <span className="tabular-nums text-white">
              {state.gifts}/{state.totalGifts}
            </span>
          </div>

          {state.displayMode === 'tv' && state.airPlayAvailable && (
            <button
              type="button"
              onClick={onAirPlay}
              title="AirPlay to Apple TV"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-sky-950/75 text-white hover:bg-sky-900"
            >
              <Tv className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            title="Restart"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-sky-950/75 text-white hover:bg-sky-900"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="h-9 rounded-xl border border-white/25 bg-sky-950/75 px-2.5 text-[11px] font-black text-white hover:bg-sky-900"
          >
            Menu
          </button>
        </div>
      </div>

      {/* Center Toast / Birthday Celebration Card */}
      <div className="flex flex-1 flex-col items-center justify-center">
        {state.phase === 'playing' && state.toast && (
          <div className="rounded-2xl border border-amber-300/70 bg-sky-950/88 px-5 py-2 text-base font-black text-amber-300 shadow-2xl">
            {state.toast}
          </div>
        )}

        {state.phase === 'celebrate' && (
          <div className="pointer-events-auto w-full max-w-md rounded-3xl border-2 border-amber-300/70 bg-sky-950/92 p-5 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-3">
              <img src="/assets/aarav_bday/balloons.png" alt="" className="h-16 w-16 object-contain" draggable={false} />
              <img src="/assets/aarav_bday/birthday_cake.png" alt="" className="h-24 w-24 object-contain drop-shadow-xl" draggable={false} />
              <img src="/assets/aarav_bday/star_flag.png" alt="" className="h-16 w-16 object-contain" draggable={false} />
            </div>
            <h2 className="mt-2 font-display text-2xl font-black text-amber-300 sm:text-3xl">
              Happy 4th Birthday Aarav!
            </h2>
            <p className="mt-1 text-xs font-bold text-sky-100">
              {currentLvl.name} Complete!
            </p>
            <div className="mt-4 flex items-center justify-center gap-6">
              <div className="flex items-center gap-2 text-lg font-black text-amber-200">
                <img src="/assets/aarav_bday/star_coin.png" alt="" className="h-8 w-8 object-contain" />
                <span>{state.stars}</span>
              </div>
              <div className="flex items-center gap-2 text-lg font-black text-white">
                <img src="/assets/aarav_bday/gift_teal.png" alt="" className="h-8 w-8 object-contain" />
                <span>
                  {state.gifts}/{state.totalGifts}
                </span>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-motion-card="true"
                onClick={onRestart}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-slate-800 px-4 py-2 text-sm font-black text-white hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                data-motion-card="true"
                onClick={onNextLevel}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 hover:bg-amber-300"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>{state.levelIndex < AARAV_LEVELS.length - 1 ? 'Next World' : 'World 1'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Touch Controls (hidden cleanly in TV mode; compact on tilted landscape phones) */}
      {state.phase === 'playing' && state.displayMode === 'mobile' && (
        <div className="safe-landscape-x flex items-end justify-between gap-2 pb-1">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onTouchMove(-1);
              }}
              onPointerUp={() => onTouchMove(0)}
              onPointerCancel={() => onTouchMove(0)}
              onPointerLeave={() => onTouchMove(0)}
              aria-label="Move Left"
              className="flex h-16 w-16 select-none items-center justify-center rounded-2xl border-2 border-white/40 bg-sky-950/65 text-white shadow-xl active:scale-95 active:bg-sky-800/80 [@media(max-height:520px)]:h-12 [@media(max-height:520px)]:w-12"
            >
              <ChevronLeft className="h-8 w-8 [@media(max-height:520px)]:h-6 [@media(max-height:520px)]:w-6" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onTouchMove(1);
              }}
              onPointerUp={() => onTouchMove(0)}
              onPointerCancel={() => onTouchMove(0)}
              onPointerLeave={() => onTouchMove(0)}
              aria-label="Move Right"
              className="flex h-16 w-16 select-none items-center justify-center rounded-2xl border-2 border-white/40 bg-sky-950/65 text-white shadow-xl active:scale-95 active:bg-sky-800/80 [@media(max-height:520px)]:h-12 [@media(max-height:520px)]:w-12"
            >
              <ChevronRight className="h-8 w-8 [@media(max-height:520px)]:h-6 [@media(max-height:520px)]:w-6" />
            </button>
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTouchJump(true);
            }}
            onPointerUp={() => onTouchJump(false)}
            onPointerCancel={() => onTouchJump(false)}
            onPointerLeave={() => onTouchJump(false)}
            className="pointer-events-auto flex h-16 w-28 select-none items-center justify-center gap-1 rounded-2xl border-2 border-amber-200 bg-amber-400/92 text-base font-black tracking-wide text-slate-950 shadow-xl active:scale-95 [@media(max-height:520px)]:h-12 [@media(max-height:520px)]:w-24 [@media(max-height:520px)]:text-sm"
          >
            <img src="/assets/aarav_bday/wing_shoe.png" alt="" className="h-7 w-7 object-contain [@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-5" draggable={false} />
            <span>JUMP</span>
          </button>
        </div>
      )}
    </div>
  );
};
