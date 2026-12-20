import React, { useState } from 'react';
import {
  Camera,
  Check,
  Coins,
  Crown,
  Fan,
  Flame,
  Gamepad2,
  Heart,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { MARIO_FLOOR_COUNT, MARIO_WORLDS } from '../games/marioLevels';
import type { ControlMode } from '../games/types';
import { TouchControls } from './TouchControls';

export type MarioCharacterId = 'mario' | 'luigi' | 'toad' | 'peach';
export type MarioPowerTier = 'small' | 'super' | 'fire' | 'propeller' | 'ice' | 'heart';
export type MarioPhase = 'title' | 'playing' | 'paused' | 'world-clear' | 'gameover' | 'victory';

export interface MarioCharacterMeta {
  id: MarioCharacterId;
  name: string;
  perk: string;
  accentHex: string;
  activeBorder: string;
  activeBg: string;
  textAccent: string;
}

export const MARIO_CHARACTERS: MarioCharacterMeta[] = [
  {
    id: 'mario',
    name: 'Mario',
    perk: 'All-Round Hero',
    accentHex: '#ef4444',
    activeBorder: 'border-rose-400',
    activeBg: 'bg-rose-500/15',
    textAccent: 'text-rose-300',
  },
  {
    id: 'luigi',
    name: 'Luigi',
    perk: 'High Jump',
    accentHex: '#22c55e',
    activeBorder: 'border-emerald-400',
    activeBg: 'bg-emerald-500/15',
    textAccent: 'text-emerald-300',
  },
  {
    id: 'toad',
    name: 'Toad',
    perk: 'Turbo Speed',
    accentHex: '#38bdf8',
    activeBorder: 'border-sky-400',
    activeBg: 'bg-sky-500/15',
    textAccent: 'text-sky-300',
  },
  {
    id: 'peach',
    name: 'Peach',
    perk: 'Float Glide',
    accentHex: '#f472b6',
    activeBorder: 'border-pink-400',
    activeBg: 'bg-pink-500/15',
    textAccent: 'text-pink-300',
  },
];

export interface MarioPlayerHudInfo {
  slot: number;
  character: MarioCharacterId;
  power: MarioPowerTier;
  starTimer: number;
  inBubble: boolean;
}

export interface MarioHudState {
  phase: MarioPhase;
  controlMode: ControlMode;
  playerCount: 1 | 2 | 3 | 4;
  selectedChars: [MarioCharacterId, MarioCharacterId, MarioCharacterId, MarioCharacterId];
  players: MarioPlayerHudInfo[];
  kidMode: boolean;
  worldIndex: number;
  totalWorlds: number;
  worldCode: string;
  worldName: string;
  worldSubtitle: string;
  currentFloor: number;
  totalFloors: number;
  lives: number;
  coins: number;
  heartsCollected: number;
  score: number;
  timeLeft: number;
  checkpointReached: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bannerText: string | null;
}

interface MarioHudOverlayProps {
  state: MarioHudState;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onNextWorld: () => void;
  onSelectWorld: (idx: number) => void;
  onPlayerCountChange: (count: 1 | 2 | 3 | 4) => void;
  onSelectCharacter: (slot: 0 | 1 | 2 | 3, charId: MarioCharacterId) => void;
  onToggleKidMode: (kid: boolean) => void;
  onControlModeChange: (mode: ControlMode) => void;
  onOpenTraining?: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchJumpChange: (pressed: boolean) => void;
  onTouchFireChange: (pressed: boolean) => void;
  onTouchKickChange: (pressed: boolean) => void;
  onExitToLobby: () => void;
}

function getCharMeta(id: MarioCharacterId): MarioCharacterMeta {
  return MARIO_CHARACTERS.find((c) => c.id === id) ?? MARIO_CHARACTERS[0];
}

function getPowerShortLabel(power: MarioPowerTier, starTimer: number, inBubble: boolean): string {
  if (inBubble) return 'Bubble';
  if (starTimer > 0) return `Star ${Math.ceil(starTimer)}s`;
  if (power === 'fire') return 'Fire';
  if (power === 'propeller') return 'Prop';
  if (power === 'ice') return 'Ice';
  if (power === 'heart') return 'Hearts';
  if (power === 'super') return 'Super';
  return 'Ready';
}

const HeroPortrait: React.FC<{ id: MarioCharacterId; size?: number }> = ({ id, size = 56 }) => {
  if (id === 'mario' || id === 'luigi') {
    const capColor = id === 'mario' ? '#ef4444' : '#16a34a';
    const brimColor = id === 'mario' ? '#b91c1c' : '#15803d';
    const bgTint = id === 'mario' ? '#450a0a' : '#052e16';
    const letter = id === 'mario' ? 'M' : 'L';
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="35%" r="60%">
            <stop offset="0%" stopColor={capColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={bgTint} stopOpacity="0.95" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="34" r="26" fill={`url(#bg-${id})`} stroke={capColor} strokeWidth="2" />
        {/* Ears & Sideburns */}
        <circle cx="17" cy="37" r="3.6" fill="#fdba8c" />
        <circle cx="47" cy="37" r="3.6" fill="#fdba8c" />
        <circle cx="32" cy="38" r="14.2" fill="#fdba8c" />
        <path d="M18 32 Q19 25 23 26 L22 36 Z" fill="#451a03" />
        <path d="M46 32 Q45 25 41 26 L42 36 Z" fill="#451a03" />
        {/* Cap */}
        <path d="M14 28 C14 13, 50 13, 50 28 Z" fill={capColor} />
        <path d="M15 28 Q32 23 49 28 Q32 32 15 28 Z" fill={brimColor} />
        <circle cx="32" cy="19.5" r="6.8" fill="#f8fafc" />
        <text x="32" y="22.4" textAnchor="middle" fontSize="9" fontWeight="900" fill={capColor}>
          {letter}
        </text>
        {/* Eyes */}
        <ellipse cx="26.5" cy="35" rx="2.7" ry="3.6" fill="#ffffff" />
        <ellipse cx="37.5" cy="35" rx="2.7" ry="3.6" fill="#ffffff" />
        <circle cx="26.8" cy="35.3" r="1.7" fill="#0284c7" />
        <circle cx="37.2" cy="35.3" r="1.7" fill="#0284c7" />
        <circle cx="26.8" cy="35.5" r="0.9" fill="#0f172a" />
        <circle cx="37.2" cy="35.5" r="0.9" fill="#0f172a" />
        <circle cx="26" cy="34.1" r="0.7" fill="#ffffff" />
        <circle cx="36.4" cy="34.1" r="0.7" fill="#ffffff" />
        {/* Mustache & Nose */}
        <path d="M21.5 42.5 Q27 46.5 32 42.5 Q37 46.5 42.5 42.5 Q37 39 32 41 Q27 39 21.5 42.5 Z" fill="#451a03" />
        <ellipse cx="32" cy="39.2" rx="4.4" ry="3.2" fill="#f9a876" />
        {/* Overalls Shoulder Trim */}
        <path d="M21 51 Q32 49 43 51 L45 57 Q32 60 19 57 Z" fill={id === 'mario' ? '#2563eb' : '#1d4ed8'} />
        <circle cx="25.5" cy="53" r="1.8" fill="#facc15" />
        <circle cx="38.5" cy="53" r="1.8" fill="#facc15" />
      </svg>
    );
  }

  if (id === 'toad') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
        <defs>
          <radialGradient id="bg-toad" cx="50%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="0.95" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="34" r="26" fill="url(#bg-toad)" stroke="#38bdf8" strokeWidth="2" />
        {/* Mushroom Cap */}
        <ellipse cx="32" cy="24" rx="20.5" ry="15" fill="#f8fafc" />
        <circle cx="32" cy="17.5" r="5.6" fill="#ef4444" />
        <circle cx="17.5" cy="24" r="4.3" fill="#ef4444" />
        <circle cx="46.5" cy="24" r="4.3" fill="#ef4444" />
        {/* Face */}
        <ellipse cx="32" cy="40" rx="12.6" ry="11.5" fill="#fdba8c" />
        {/* Shiny Dark Eyes */}
        <ellipse cx="27" cy="38" rx="2.3" ry="3.5" fill="#0f172a" />
        <ellipse cx="37" cy="38" rx="2.3" ry="3.5" fill="#0f172a" />
        <circle cx="26.4" cy="36.6" r="1" fill="#ffffff" />
        <circle cx="36.4" cy="36.6" r="1" fill="#ffffff" />
        {/* Smile & Rosy Cheeks */}
        <circle cx="22.5" cy="41.5" r="2" fill="#fb7185" opacity="0.45" />
        <circle cx="41.5" cy="41.5" r="2" fill="#fb7185" opacity="0.45" />
        <path d="M28 44.2 Q32 48.2 36 44.2" fill="none" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" />
        {/* Blue Vest */}
        <path d="M21 50 L27 55 L22 57 Z" fill="#2563eb" />
        <path d="M43 50 L37 55 L42 57 Z" fill="#2563eb" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="bg-peach" cx="50%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#f472b6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#500724" stopOpacity="0.95" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="34" r="26" fill="url(#bg-peach)" stroke="#f472b6" strokeWidth="2" />
      {/* Blonde Hair */}
      <path d="M15 43 C13 24, 21 17, 32 17 C43 17, 51 24, 49 43 L45 52 L19 52 Z" fill="#facc15" />
      {/* Crown */}
      <path d="M24 19 L25 10.5 L29 15 L32 8.5 L35 15 L39 10.5 L40 19 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1" />
      <circle cx="32" cy="15" r="1.7" fill="#f43f5e" />
      {/* Face */}
      <ellipse cx="32" cy="36" rx="12.2" ry="12.6" fill="#fdba8c" />
      {/* Bangs */}
      <path d="M19.5 30 Q26 23.5 32 27.5 Q38 23.5 44.5 30 Q38 20.5 32 21.5 Q26 20.5 19.5 30 Z" fill="#facc15" />
      {/* Blue Eyes */}
      <ellipse cx="27" cy="36" rx="2.5" ry="3.3" fill="#ffffff" />
      <ellipse cx="37" cy="36" rx="2.5" ry="3.3" fill="#ffffff" />
      <circle cx="27.2" cy="36.2" r="1.6" fill="#0284c7" />
      <circle cx="36.8" cy="36.2" r="1.6" fill="#0284c7" />
      <circle cx="26.5" cy="35.1" r="0.65" fill="#ffffff" />
      <circle cx="36.1" cy="35.1" r="0.65" fill="#ffffff" />
      <path d="M29 42.5 Q32 45 35 42.5" fill="none" stroke="#e11d48" strokeWidth="1.7" strokeLinecap="round" />
      {/* Gown Collar & Brooch */}
      <path d="M20 49.5 Q32 45.5 44 49.5 L46 57 Q32 60 18 57 Z" fill="#ec4899" />
      <circle cx="32" cy="52" r="2.7" fill="#38bdf8" stroke="#fef3c7" strokeWidth="1" />
    </svg>
  );
};

export const MarioHudOverlay: React.FC<MarioHudOverlayProps> = ({
  state,
  onStart,
  onTogglePause,
  onRestart,
  onNextWorld,
  onSelectWorld,
  onPlayerCountChange,
  onSelectCharacter,
  onToggleKidMode,
  onControlModeChange,
  onOpenTraining,
  onTouchMove,
  onTouchJumpChange,
  onTouchFireChange,
  onTouchKickChange,
  onExitToLobby,
}) => {
  const [editingSlot, setEditingSlot] = useState<0 | 1 | 2 | 3>(0);
  const [showKeyHelp, setShowKeyHelp] = useState(false);

  const activeSlot: 0 | 1 | 2 | 3 = editingSlot < state.playerCount ? editingSlot : 0;
  const selectedWorld = MARIO_WORLDS[state.worldIndex] ?? MARIO_WORLDS[0];
  const floorPct = Math.max(0, Math.min(100, Math.round((state.currentFloor / Math.max(1, state.totalFloors)) * 100)));

  return (
    <div
      className="safe-landscape-x pointer-events-none absolute inset-0 z-10 flex flex-col justify-between py-2 sm:py-4 [@media(max-height:520px)]:py-1.5 select-none"
      style={{
        paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Split Corner Gameplay HUD (keeps center sky & upper floors 100% open!) */}
      <div className="mx-auto flex w-full max-w-7xl items-start justify-between gap-2">
        {/* Top-Left Cluster: Lives, Coins & Floor Progress */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/78 px-3 py-1.5 text-xs font-bold tabular-nums text-white shadow-lg sm:gap-3.5 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1 [@media(max-height:520px)]:text-[11px]">
          <div className="flex items-center gap-1 text-rose-300" title="Team Lives">
            <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
            <span>{state.lives}</span>
          </div>

          <div className="flex items-center gap-1 text-amber-300" title="Coins Collected">
            <Coins className="h-3.5 w-3.5" />
            <span>{String(state.coins).padStart(2, '0')}</span>
          </div>

          <div className="flex items-center gap-1 text-pink-300" title="Hearts Collected">
            <Heart className="h-3.5 w-3.5 fill-pink-400 text-pink-400" />
            <span>{String(state.heartsCollected).padStart(2, '0')}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-cyan-300 whitespace-nowrap">
              Z {state.currentFloor}/{state.totalFloors}
            </span>
            <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-slate-800 sm:block">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                style={{ width: `${floorPct}%` }}
              />
            </div>
          </div>

          <div className="hidden items-center gap-1 text-slate-300 lg:flex">
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-white">{state.worldCode}</span>
            <span className="truncate max-w-[120px] text-slate-400">{state.worldName}</span>
          </div>

          {state.checkpointReached && state.phase === 'playing' && (
            <div className="hidden items-center gap-1 text-emerald-300 sm:flex">
              <Check className="h-3.5 w-3.5" />
              <span>Saved</span>
            </div>
          )}
        </div>

        {/* Top-Right Cluster: Squad Power Tokens (wide) + Score, Timer & Pause */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/78 px-3 py-1 text-xs shadow-lg sm:gap-3.5 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[11px]">
          <div className="hidden items-center gap-2.5 xl:flex">
            {state.players.map((p) => {
              const cm = getCharMeta(p.character);
              return (
                <div key={p.slot} className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                  <span className={`font-black ${cm.textAccent}`}>P{p.slot + 1}</span>
                  {p.power === 'fire' && <Flame className="h-3 w-3 text-orange-400" />}
                  {p.power === 'propeller' && <Fan className="h-3 w-3 text-amber-300" />}
                  {p.power === 'ice' && <Snowflake className="h-3 w-3 text-sky-300" />}
                  {p.power === 'heart' && <Heart className="h-3 w-3 fill-pink-400 text-pink-400" />}
                  <span>{getPowerShortLabel(p.power, p.starTimer, p.inBubble)}</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 font-mono font-bold tabular-nums sm:gap-2.5">
            <span className="text-amber-200">{String(state.score).padStart(6, '0')}</span>
            <span className="text-slate-600" aria-hidden="true">/</span>
            <span className="text-cyan-300">{Math.ceil(state.timeLeft)}s</span>
            {state.phase === 'playing' && (
              <button
                type="button"
                onClick={onTogglePause}
                className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-white transition-colors hover:border-amber-300 focus-visible:outline-2 focus-visible:outline-amber-300"
                aria-label="Pause"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Boss Health Bar */}
      {state.bossName && state.bossHp > 0 && state.phase === 'playing' && (
        <div className="mx-auto w-full max-w-sm rounded-xl border border-rose-400/50 bg-slate-950/94 px-3.5 py-2 shadow-lg">
          <div className="flex items-center justify-between text-[11px] font-extrabold tracking-wide text-rose-300">
            <span>{state.bossName}</span>
            <span className="tabular-nums">
              {state.bossHp}/{state.bossMaxHp}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-rose-500 transition-all"
              style={{ width: `${Math.max(0, (state.bossHp / state.bossMaxHp) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Event Banner */}
      {state.bannerText && state.phase === 'playing' && (
        <div className="mx-auto rounded-lg border border-amber-300/50 bg-slate-950/94 px-4 py-1.5 text-center text-xs font-extrabold text-amber-200 shadow-lg">
          <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-amber-300" />
          {state.bannerText}
        </div>
      )}

      {/* Center Menu / Studio Setup Overlay */}
      {state.phase !== 'playing' && (
        <div
          data-motion-modal="true"
          className={`pointer-events-auto mx-auto my-auto max-h-[88dvh] w-full touch-pan-y overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/95 p-4 text-left shadow-2xl sm:p-6 [@media(max-height:540px)]:max-h-[92dvh] [@media(max-height:540px)]:p-3 ${
            state.phase === 'title' ? 'max-w-5xl' : 'max-w-md'
          }`}
        >
          {state.phase === 'title' && (
            <div className="space-y-4 [@media(max-height:540px)]:space-y-2.5">
              {/* Studio Header Bar */}
              <div className="flex flex-col gap-2.5 border-b border-white/10 pb-3 sm:flex-row sm:items-center sm:justify-between [@media(max-height:540px)]:flex-row [@media(max-height:540px)]:items-center [@media(max-height:540px)]:justify-between [@media(max-height:540px)]:pb-2">
                <div>
                  <h2 className="font-display text-xl font-black tracking-tight text-white sm:text-[26px] [@media(max-height:540px)]:text-lg">
                    Plumber Odyssey 2.5D
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-sky-300 [@media(max-height:540px)]:text-[11px]">
                    Happy 4th Birthday Aarav · Snowy Christmas Edition
                  </p>
                </div>

                {/* Top Right Controls: 1P–4P Segmented Bar + Kid Mode + Help */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-lg border border-white/10 bg-slate-900 p-1">
                    {([1, 2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onPlayerCountChange(cnt)}
                        className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          state.playerCount === cnt
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {cnt}P
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleKidMode(!state.kidMode)}
                    className={`min-h-[40px] rounded-lg border px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      state.kidMode
                        ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                        : 'border-white/15 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {state.kidMode ? 'Kid Mode: On' : 'Classic Mode'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowKeyHelp((v) => !v)}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      showKeyHelp
                        ? 'border-amber-300/60 bg-amber-400/15 text-amber-200'
                        : 'border-white/15 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                    aria-expanded={showKeyHelp}
                  >
                    {showKeyHelp ? <X className="h-3.5 w-3.5" /> : <HelpCircle className="h-3.5 w-3.5" />}
                    <span>Controls</span>
                  </button>

                  {onOpenTraining && (
                    <button
                      type="button"
                      onClick={onOpenTraining}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 whitespace-nowrap transition-colors hover:bg-cyan-500/25 focus-visible:outline-2 focus-visible:outline-cyan-300"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Train Kids</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Optional Collapsible Keybinding Drawer */}
              {showKeyHelp && (
                <div className="grid grid-cols-1 gap-2 border-b border-white/10 pb-4 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <div className="font-bold text-rose-300">Player 1</div>
                    <div className="mt-0.5 text-slate-400">A/D Move · W/Space Jump · E Power · Q Kick</div>
                  </div>
                  <div>
                    <div className="font-bold text-emerald-300">Player 2</div>
                    <div className="mt-0.5 text-slate-400">Arrows Move/Jump · Enter Power · RShift Kick</div>
                  </div>
                  <div>
                    <div className="font-bold text-sky-300">Player 3</div>
                    <div className="mt-0.5 text-slate-400">F/H Move · T Jump · Y Power · R Kick</div>
                  </div>
                  <div>
                    <div className="font-bold text-pink-300">Player 4</div>
                    <div className="mt-0.5 text-slate-400">J/L Move · I Jump · O Power · U Kick</div>
                  </div>
                </div>
              )}

              {/* 2-Column Studio Body (Squad Heroes Left, Tower Atlas + Launch Right) */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-12 [@media(max-height:540px)]:grid-cols-12 [@media(max-height:540px)]:gap-4">
                {/* Left Column: Squad Slot Tabs & 4 Illustrated Heroes */}
                <div className="space-y-3 md:col-span-7 [@media(max-height:540px)]:col-span-7 [@media(max-height:540px)]:space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-300">
                      Squad Roster {state.playerCount > 1 ? `· Selecting for P${activeSlot + 1}` : ''}
                    </span>

                    {state.playerCount > 1 && (
                      <div className="flex flex-wrap gap-1">
                        {Array.from({ length: state.playerCount }, (_, idx) => {
                          const slot = idx as 0 | 1 | 2 | 3;
                          const cm = getCharMeta(state.selectedChars[slot]);
                          const isEditing = activeSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setEditingSlot(slot)}
                              className={`min-h-[32px] rounded-lg border px-2 py-1 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 [@media(max-height:540px)]:min-h-[28px] [@media(max-height:540px)]:px-1.5 [@media(max-height:540px)]:text-[11px] ${
                                isEditing
                                  ? 'border-amber-300 bg-amber-400/20 text-white'
                                  : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              <span className={cm.textAccent}>P{slot + 1}</span>
                              <span className="mx-1 text-slate-600" aria-hidden="true">/</span>
                              <span>{cm.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 4 Hero Portraits */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 [@media(max-height:540px)]:grid-cols-4 [@media(max-height:540px)]:gap-1.5">
                    {MARIO_CHARACTERS.map((ch) => {
                      const isAssignedToEditing = state.selectedChars[activeSlot] === ch.id;
                      const assignedSlots = Array.from({ length: state.playerCount }, (_, i) => i).filter(
                        (i) => state.selectedChars[i] === ch.id
                      );
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            onSelectCharacter(activeSlot, ch.id);
                            if (state.playerCount > 1) {
                              setEditingSlot(((activeSlot + 1) % state.playerCount) as 0 | 1 | 2 | 3);
                            }
                          }}
                          className={`flex min-h-[134px] flex-col items-center justify-between rounded-xl border p-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 [@media(max-height:540px)]:min-h-[98px] [@media(max-height:540px)]:p-1.5 ${
                            isAssignedToEditing
                              ? `${ch.activeBorder} ${ch.activeBg}`
                              : 'border-white/10 bg-slate-900/80 hover:border-white/25 hover:bg-slate-900'
                          }`}
                        >
                          <div className="[@media(max-height:540px)]:scale-75 [@media(max-height:540px)]:-my-2">
                            <HeroPortrait id={ch.id} size={56} />
                          </div>
                          <div className="mt-1.5 [@media(max-height:540px)]:mt-0.5">
                            <div className="text-sm font-black text-white [@media(max-height:540px)]:text-xs">{ch.name}</div>
                            <div className={`text-[11px] font-semibold ${ch.textAccent} [@media(max-height:540px)]:text-[10px]`}>{ch.perk}</div>
                          </div>
                          <div className="mt-1 min-h-[14px] text-[11px] font-bold text-amber-300 [@media(max-height:540px)]:mt-0.5 [@media(max-height:540px)]:text-[10px]">
                            {assignedSlots.length > 0
                              ? assignedSlots.map((s) => `P${s + 1}`).join(' · ')
                              : '\u00A0'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active World Lore & Preview Strip */}
                  <div className="border-t border-white/10 pt-2.5 [@media(max-height:540px)]:pt-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-white truncate">
                        World {selectedWorld.code} — {selectedWorld.name}
                      </span>
                      <span className="font-semibold text-slate-400 shrink-0">
                        {selectedWorld.hasBoss ? 'Huge Level · Boss Finale' : 'Huge Level'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400 [@media(max-height:540px)]:truncate">
                      {selectedWorld.subtitle}
                    </p>
                  </div>
                </div>

                {/* Right Column: 10-World Selector & Launch Actions */}
                <div className="flex flex-col justify-between gap-3.5 border-t border-white/10 pt-4 md:col-span-5 md:border-t-0 md:border-l md:border-white/10 md:pl-5 md:pt-0 [@media(max-height:540px)]:col-span-5 [@media(max-height:540px)]:gap-2 [@media(max-height:540px)]:border-t-0 [@media(max-height:540px)]:border-l [@media(max-height:540px)]:border-white/10 [@media(max-height:540px)]:pl-4 [@media(max-height:540px)]:pt-0">
                  <div className="space-y-2 [@media(max-height:540px)]:space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-300">Select World</span>
                      <span className="text-slate-400 tabular-nums">{state.worldIndex + 1} / {state.totalWorlds}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 [@media(max-height:540px)]:gap-1">
                      {MARIO_WORLDS.map((w, i) => {
                        const selected = state.worldIndex === i;
                        return (
                          <button
                            key={w.code}
                            type="button"
                            onClick={() => onSelectWorld(i)}
                            className={`flex min-h-[38px] items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 [@media(max-height:540px)]:min-h-[28px] [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-0.5 [@media(max-height:540px)]:text-[11px] ${
                              selected
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : 'border-white/10 bg-slate-900/90 text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <span className="truncate">
                              <span className={`mr-1.5 tabular-nums ${selected ? 'text-slate-950' : 'text-amber-300'}`}>
                                {w.code}
                              </span>
                              <span>{w.name}</span>
                            </span>
                            {w.hasBoss && (
                              <Crown
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  selected ? 'text-rose-700' : 'text-amber-400'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Input Mode + Primary Start CTA */}
                  <div className="space-y-2 border-t border-white/10 pt-2.5 [@media(max-height:540px)]:pt-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onControlModeChange('touch')}
                        className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 [@media(max-height:540px)]:min-h-[32px] [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px] ${
                          state.controlMode === 'touch'
                            ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-slate-900 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Gamepad2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Touch / Keys</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onControlModeChange('camera')}
                        className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 [@media(max-height:540px)]:min-h-[32px] [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px] ${
                          state.controlMode === 'camera'
                            ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200'
                            : 'border-white/10 bg-slate-900 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Camera className="h-3.5 w-3.5 shrink-0" />
                        <span>Camera (1–4P)</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={onStart}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-black text-slate-950 shadow-lg transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-white [@media(max-height:540px)]:min-h-[38px] [@media(max-height:540px)]:py-1.5"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Start World {state.worldCode}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {state.phase === 'paused' && (
            <div className="space-y-4 text-center">
              <h2 className="font-display text-2xl font-black text-white">Paused</h2>
              <div className="flex justify-center gap-1.5">
                {([1, 2, 3, 4] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onPlayerCountChange(cnt)}
                    className={`min-h-[40px] rounded-lg border px-4 py-2 text-xs font-black ${
                      state.playerCount === cnt
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-white/15 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {cnt}P
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onControlModeChange('touch')}
                  className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold ${
                    state.controlMode === 'touch'
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-white/15 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Touch / Keys</span>
                </button>
                <button
                  type="button"
                  onClick={() => onControlModeChange('camera')}
                  className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold ${
                    state.controlMode === 'camera'
                      ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                      : 'border-white/15 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Camera Motion</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="min-h-[44px] rounded-xl bg-amber-400 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onExitToLobby}
                className="min-h-[40px] w-full rounded-xl border border-white/10 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Back to Lobby
              </button>
            </div>
          )}

          {state.phase === 'world-clear' && (
            <div className="space-y-4 text-center">
              <p className="text-xs font-bold text-emerald-400">Huge World Cleared!</p>
              <h2 className="font-display text-2xl font-black text-white">
                World {state.worldCode} Complete
              </h2>
              <p className="text-xs text-slate-300 tabular-nums">
                Score: <strong className="text-amber-300">{state.score}</strong> · Coins:{' '}
                <strong className="text-amber-300">{state.coins}</strong> · Hearts:{' '}
                <strong className="text-pink-300">{state.heartsCollected}</strong>
              </p>
              <button
                type="button"
                onClick={onNextWorld}
                className="min-h-[46px] w-full rounded-xl bg-emerald-400 py-3 text-sm font-black text-slate-950 hover:bg-emerald-300"
              >
                Next World ({MARIO_WORLDS[Math.min(state.totalWorlds - 1, state.worldIndex + 1)]?.code})
              </button>
            </div>
          )}

          {(state.phase === 'gameover' || state.phase === 'victory') && (
            <div className="space-y-4 text-center">
              {state.phase === 'victory' && (
                <Trophy className="mx-auto h-10 w-10 text-amber-300" />
              )}
              <p
                className={`text-xs font-bold ${
                  state.phase === 'victory' ? 'text-amber-300' : 'text-rose-400'
                }`}
              >
                {state.phase === 'victory' ? 'All 10 Worlds Conquered' : 'Out of Lives'}
              </p>
              <h2 className="font-display text-2xl font-black text-white">
                {state.phase === 'victory' ? 'Super Victory!' : 'Game Over'}
              </h2>
              <p className="text-xs text-slate-300 tabular-nums">
                Final Score: <strong className="text-amber-300">{state.score}</strong> · Coins:{' '}
                <strong className="text-amber-300">{state.coins}</strong> · Hearts:{' '}
                <strong className="text-pink-300">{state.heartsCollected}</strong>
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="min-h-[44px] rounded-xl border border-white/20 bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Lobby
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Touch Dongle Controls (Controls Player 1) */}
      {state.phase === 'playing' && state.controlMode === 'touch' && (
        <TouchControls
          onMove={onTouchMove}
          onJumpChange={onTouchJumpChange}
          onPunchChange={onTouchFireChange}
          onKickChange={onTouchKickChange}
        />
      )}
    </div>
  );
};
