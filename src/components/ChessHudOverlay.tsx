import React from 'react';
import {
  Award,
  BookOpen,
  Bot,
  Camera,
  CheckCircle2,
  ChevronRight,
  Crown,
  Eye,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Palette,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  Undo2,
} from 'lucide-react';
import {
  CHESS_LESSONS,
  CHESS_WORDS,
  type BotDifficulty,
  type ChessLesson,
  type ChessStyleId,
  type GameStatus,
  type LessonTier,
  type PieceColor,
  type PieceType,
} from '../games/chessCurriculum';
import type { ControlMode } from '../games/types';

export type ChessPhase = 'title' | 'playing' | 'lesson-complete' | 'game-over';
export type ChessMode = 'lesson' | 'bot';
export type ChessCameraAngle = 'classic' | 'overhead' | 'flipped';
export type ChessHudTab = LessonTier | 'words' | 'bot';

export interface ChessHudState {
  phase: ChessPhase;
  mode: ChessMode;
  activeTab: ChessHudTab;
  styleId: ChessStyleId;
  controlMode: ControlMode;
  selectedLessonId: string;
  completedIds: string[];
  totalLessonsCount: number;
  rankTitle: string;
  rankColor: string;
  stepIndex: number;
  totalSteps: number;
  botDifficulty: BotDifficulty;
  playerColor: PieceColor;
  turn: PieceColor;
  status: GameStatus;
  botThinking: boolean;
  coachText: string;
  coachTone: 'info' | 'hint' | 'warn' | 'great';
  wordTerm: string | null;
  wordMeaning: string | null;
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  canUndo: boolean;
  pendingPromotion: boolean;
  cameraAngle: ChessCameraAngle;
  resultTitle: string;
  resultDetail: string;
  resultWin: boolean;
  moveCount: number;
}

interface ChessHudOverlayProps {
  state: ChessHudState;
  onSelectTab: (tab: ChessHudTab) => void;
  onSelectStyle: (style: ChessStyleId) => void;
  onStartLesson: (lessonId: string) => void;
  onStartBotMatch: (difficulty: BotDifficulty, color: PieceColor) => void;
  onBotConfigChange: (difficulty: BotDifficulty, color: PieceColor) => void;
  onRequestHint: () => void;
  onUndo: () => void;
  onReset: () => void;
  onCycleCamera: () => void;
  onOpenMenu: () => void;
  onNextLesson: () => void;
  onSelectPromo: (promo: PieceType) => void;
  onControlModeChange: (mode: ControlMode) => void;
  onExitToLobby: () => void;
}

const PIECE_GLYPH: Record<PieceType, string> = {
  p: '♙',
  n: '♘',
  b: '♗',
  r: '♖',
  q: '♕',
  k: '♔',
};

const TIER_LABELS: { id: ChessHudTab; label: string; badge: string }[] = [
  { id: 'basics', label: '1. Basics', badge: '6' },
  { id: 'tricks', label: '2. Tricks', badge: '6' },
  { id: 'better', label: '3. Combos', badge: '6' },
  { id: 'attacks', label: '4. Attacks', badge: '6' },
  { id: 'words', label: 'Chess Words', badge: '14' },
  { id: 'bot', label: 'Play Bot', badge: 'AI' },
];

const STYLE_OPTIONS: {
  id: ChessStyleId;
  label: string;
  short: string;
  swatchA: string;
  swatchB: string;
}[] = [
  {
    id: 'indian-royal',
    label: 'Modern Indian Royal',
    short: 'Indian Royal',
    swatchA: '#ec4899',
    swatchB: '#0f766e',
  },
  {
    id: 'crystal-palace',
    label: 'Crystal Jewel Palace',
    short: 'Crystal',
    swatchA: '#38bdf8',
    swatchB: '#7e22ce',
  },
  {
    id: 'neon-cyber',
    label: 'Holo Neon Lotus',
    short: 'Neon',
    swatchA: '#22d3ee',
    swatchB: '#f43f5e',
  },
  {
    id: 'grandmaster-gold',
    label: 'Obsidian 24K Gold',
    short: '24K Gold',
    swatchA: '#f8fafc',
    swatchB: '#fbbf24',
  },
];

export const ChessHudOverlay: React.FC<ChessHudOverlayProps> = ({
  state,
  onSelectTab,
  onSelectStyle,
  onStartLesson,
  onStartBotMatch,
  onBotConfigChange,
  onRequestHint,
  onUndo,
  onReset,
  onCycleCamera,
  onOpenMenu,
  onNextLesson,
  onSelectPromo,
  onControlModeChange,
  onExitToLobby,
}) => {
  const activeLesson: ChessLesson | undefined = CHESS_LESSONS.find(
    (l) => l.id === state.selectedLessonId
  );

  const isLessonTab =
    state.activeTab === 'basics' ||
    state.activeTab === 'tricks' ||
    state.activeTab === 'better' ||
    state.activeTab === 'attacks';

  const visibleLessons = isLessonTab
    ? CHESS_LESSONS.filter((l) => l.tier === state.activeTab)
    : [];

  const nextUnfinished =
    CHESS_LESSONS.find((l) => !state.completedIds.includes(l.id)) ?? CHESS_LESSONS[0];

  const currentStyleMeta =
    STYLE_OPTIONS.find((s) => s.id === state.styleId) ?? STYLE_OPTIONS[0];

  const cycleNextStyle = () => {
    const idx = STYLE_OPTIONS.findIndex((s) => s.id === state.styleId);
    onSelectStyle(STYLE_OPTIONS[(idx + 1) % STYLE_OPTIONS.length].id);
  };

  const coachBorder =
    state.coachTone === 'great'
      ? 'border-emerald-400/70 bg-slate-950/95 text-emerald-100'
      : state.coachTone === 'warn'
      ? 'border-rose-400/70 bg-slate-950/95 text-rose-100'
      : state.coachTone === 'hint'
      ? 'border-cyan-400/80 bg-slate-950/95 text-cyan-100'
      : 'border-amber-300/50 bg-slate-950/95 text-amber-50';

  const progressPct = Math.round(
    (state.completedIds.length / Math.max(1, state.totalLessonsCount)) * 100
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between px-2 py-1.5 sm:px-3.5 sm:py-3 [@media(max-height:540px)]:py-1 safe-landscape-x select-none">
      {/* Top Bar during active play */}
      {state.phase === 'playing' && (
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenMenu}
              className="flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold text-amber-200 hover:border-amber-300"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Academy</span>
            </button>

            <div className="rounded-xl border border-white/15 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold text-white">
              {state.mode === 'lesson' && activeLesson ? (
                <>
                  <span className="text-amber-300">#{activeLesson.number}</span>{' '}
                  <span>{activeLesson.title}</span>{' '}
                  <span className="ml-1 text-[10px] text-slate-400">
                    ({Math.min(state.stepIndex + 1, state.totalSteps)}/{state.totalSteps})
                  </span>
                </>
              ) : (
                <>
                  <span className="text-cyan-300">VS BOT:</span>{' '}
                  <span>
                    {state.botDifficulty === 'easy'
                      ? 'Pawn Pup'
                      : state.botDifficulty === 'medium'
                      ? 'Knight Squire'
                      : 'Grandmaster Owl'}
                  </span>
                </>
              )}
            </div>

            {state.wordTerm && (
              <div className="hidden rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-black text-amber-200 lg:block">
                WORD: {state.wordTerm}
              </div>
            )}

            {state.status === 'check' && (
              <div className="rounded-xl border border-rose-400 bg-rose-600 px-2.5 py-1.5 text-xs font-black tracking-wide text-white shadow">
                CHECK!
              </div>
            )}

            {state.botThinking && (
              <div className="rounded-xl border border-cyan-400/50 bg-slate-950/92 px-2.5 py-1.5 text-xs font-bold text-cyan-200">
                Thinking…
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleNextStyle}
              className="flex h-8 items-center gap-1 rounded-xl border border-fuchsia-300/45 bg-slate-950/92 px-2.5 text-[11px] font-bold text-fuchsia-200 hover:border-fuchsia-300"
              title="Switch Piece & Board Style"
            >
              <Palette className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">{currentStyleMeta.short}</span>
            </button>

            <button
              type="button"
              onClick={onRequestHint}
              className="flex items-center gap-1 rounded-xl border border-cyan-300/60 bg-cyan-500/20 px-2.5 py-1.5 text-xs font-black text-cyan-200 hover:bg-cyan-500/35"
              title="Show Coach Hint"
            >
              <Lightbulb className="h-3.5 w-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Coach Hint</span>
              <span className="sm:hidden">Hint</span>
            </button>

            {state.canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="flex h-8 items-center gap-1 rounded-xl border border-white/20 bg-slate-950/92 px-2.5 text-xs font-bold text-white hover:border-amber-300"
                title="Undo Last Move"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Undo</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReset}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-slate-950/92 text-white hover:border-amber-300"
              title="Reset Board"
              aria-label="Reset Board"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onCycleCamera}
              className="flex h-8 items-center gap-1 rounded-xl border border-white/20 bg-slate-950/92 px-2 text-[11px] font-bold text-slate-200 hover:border-amber-300"
              title="Switch Camera Angle"
            >
              <Eye className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">
                {state.cameraAngle === 'classic'
                  ? '3D'
                  : state.cameraAngle === 'overhead'
                  ? 'Top'
                  : 'Flip'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Center Curriculum / Bot Setup / Words Guide / Promotion / Result Modal */}
      {(state.phase !== 'playing' || state.pendingPromotion) && (
        <div
          data-motion-modal="true"
          className="pointer-events-auto mx-auto my-auto max-h-[92dvh] w-full max-w-2xl touch-pan-y overflow-y-auto rounded-2xl border border-amber-300/50 bg-slate-950/96 p-4 shadow-2xl sm:p-5 [@media(max-height:540px)]:max-w-3xl [@media(max-height:540px)]:p-3"
        >
          {state.pendingPromotion && state.phase === 'playing' && (
            <div className="space-y-4 text-center">
              <Crown className="mx-auto h-9 w-9 text-amber-300" />
              <div>
                <p className="text-[11px] font-black tracking-widest text-amber-300 uppercase">
                  Pawn Promotion!
                </p>
                <h2 className="font-display text-xl font-black text-white">
                  CHOOSE YOUR SUPER PIECE
                </h2>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { type: 'q', name: 'Queen', pts: '9 pts (Best!)' },
                    { type: 'r', name: 'Rook', pts: '5 pts' },
                    { type: 'b', name: 'Bishop', pts: '3 pts' },
                    { type: 'n', name: 'Knight', pts: '3 pts' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => onSelectPromo(item.type)}
                    className="flex flex-col items-center rounded-xl border border-amber-300/40 bg-slate-900 p-3 text-white transition-colors hover:border-amber-300 hover:bg-amber-400 hover:text-slate-950"
                  >
                    <span className="text-3xl leading-none">{PIECE_GLYPH[item.type]}</span>
                    <span className="mt-1.5 text-xs font-black">{item.name}</span>
                    <span className="text-[10px] opacity-75">{item.pts}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {state.phase === 'title' && (
            <div className="space-y-3">
              {/* Header + Progression Rank */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-black tracking-widest text-amber-300 uppercase">
                    Modern Indian &amp; Cinematic 3D Chess Academy
                  </p>
                  <h2 className="font-display text-2xl font-black text-white [@media(max-height:480px)]:text-xl">
                    ROYAL CHESS ACADEMY 3D
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className={`flex items-center gap-1.5 rounded-xl border bg-slate-900 px-3 py-1.5 text-xs font-black ${state.rankColor}`}
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>{state.rankTitle}</span>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-black text-emerald-300">
                    <Award className="h-3.5 w-3.5" />
                    <span>
                      {state.completedIds.length}/{state.totalLessonsCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-pink-400 to-emerald-400 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* 3D Piece & Board Style Picker */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-slate-900/75 p-2">
                <span className="flex items-center gap-1.5 text-[11px] font-black text-amber-200">
                  <Palette className="h-3.5 w-3.5 text-amber-300" />
                  3D Piece Style:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_OPTIONS.map((opt) => {
                    const active = state.styleId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectStyle(opt.id)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-extrabold transition-colors ${
                          active
                            ? 'border-amber-300 bg-amber-400 text-slate-950'
                            : 'border-white/15 bg-slate-950 text-slate-200 hover:border-amber-300/60'
                        }`}
                      >
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full border border-white/40"
                          style={{
                            background: `linear-gradient(135deg, ${opt.swatchA}, ${opt.swatchB})`,
                          }}
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Curriculum + Words + Bot Tabs */}
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {TIER_LABELS.map((tab) => {
                  const active = state.activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onSelectTab(tab.id)}
                      className={`flex items-center justify-between rounded-xl border px-2 py-1.5 text-[11px] font-extrabold transition-colors ${
                        active
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : 'border-white/15 bg-slate-900 text-slate-200 hover:border-amber-300/50'
                      }`}
                    >
                      <span className="truncate">{tab.label}</span>
                      <span
                        className={`ml-1 rounded px-1 py-0.5 text-[9px] font-black ${
                          active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-amber-300'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Lessons Grid */}
              {isLessonTab && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {visibleLessons.map((lesson) => {
                      const done = state.completedIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => onStartLesson(lesson.id)}
                          className={`group flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                            done
                              ? 'border-emerald-400/45 bg-emerald-950/25 hover:border-emerald-300'
                              : 'border-white/15 bg-slate-900/90 hover:border-amber-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                                #{lesson.number}
                              </span>
                              <span className="truncate text-xs font-black text-white">
                                {lesson.title}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-1 text-[11px] text-slate-300">
                              {lesson.tagline}
                            </p>
                            <span className="mt-1 inline-block rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-300">
                              Word: {lesson.wordTerm}
                            </span>
                          </div>
                          {done ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 group-hover:text-amber-300" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onStartLesson(nextUnfinished.id)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>
                        PLAY NEXT: #{nextUnfinished.number} {nextUnfinished.title.toUpperCase()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onControlModeChange(state.controlMode === 'camera' ? 'touch' : 'camera')
                      }
                      className={`flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold ${
                        state.controlMode === 'camera'
                          ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                          : 'border-white/15 bg-slate-900 text-slate-200 hover:border-cyan-300/60'
                      }`}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>
                        {state.controlMode === 'camera' ? 'Motion Cursor ON' : 'Tap / Mouse'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Common Chess Words Guide Tab */}
              {state.activeTab === 'words' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
                    <BookOpen className="h-4 w-4 text-cyan-300" />
                    <span>Common Chess Words &amp; Attack Terms for Her Progression</span>
                  </div>
                  <div className="grid max-h-56 [@media(max-height:540px)]:max-h-36 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {CHESS_WORDS.map((w) => (
                      <div
                        key={w.term}
                        className="rounded-xl border border-white/15 bg-slate-900/90 p-2.5 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-amber-300">{w.term}</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-300">
                            {w.category}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-200">{w.meaning}</p>
                        <p className="mt-1 text-[10px] italic text-emerald-300">Tip: {w.example}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Play Coach Bot Tab */}
              {state.activeTab === 'bot' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(
                      [
                        {
                          id: 'easy',
                          name: 'Pawn Pup',
                          desc: 'Friendly beginner bot! Great for practicing piece captures.',
                        },
                        {
                          id: 'medium',
                          name: 'Knight Squire',
                          desc: 'Spots Forks & Pins! Fun challenge for rising stars.',
                        },
                        {
                          id: 'hard',
                          name: 'Grandmaster Owl',
                          desc: 'Calculates 3 moves ahead! Bring your best attacks!',
                        },
                      ] as const
                    ).map((bot) => (
                      <button
                        key={bot.id}
                        type="button"
                        onClick={() => onBotConfigChange(bot.id, state.playerColor)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          state.botDifficulty === bot.id
                            ? 'border-cyan-300 bg-cyan-500/20 text-white'
                            : 'border-white/15 bg-slate-900 text-slate-300 hover:border-cyan-300/50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
                          <Bot className="h-4 w-4" />
                          <span>{bot.name}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-300">{bot.desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onBotConfigChange(state.botDifficulty, 'w')}
                      className={`rounded-xl border px-4 py-2 text-xs font-black ${
                        state.playerColor === 'w'
                          ? 'border-amber-300 bg-amber-100 text-slate-950'
                          : 'border-white/15 bg-slate-900 text-slate-300'
                      }`}
                    >
                      ♔ Play as Pearl Ivory
                    </button>
                    <button
                      type="button"
                      onClick={() => onBotConfigChange(state.botDifficulty, 'b')}
                      className={`rounded-xl border px-4 py-2 text-xs font-black ${
                        state.playerColor === 'b'
                          ? 'border-amber-300 bg-slate-800 text-amber-200'
                          : 'border-white/15 bg-slate-900 text-slate-300'
                      }`}
                    >
                      ♚ Play as Royal Obsidian
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartBotMatch(state.botDifficulty, state.playerColor)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-sm font-black text-slate-950 shadow hover:bg-amber-300"
                  >
                    <Swords className="h-4 w-4" />
                    <span>START FULL CHESS MATCH</span>
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <HelpCircle className="h-3.5 w-3.5 text-cyan-300" />
                  Tap a piece, then tap a glowing emerald or ruby ring!
                </span>
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="font-bold text-slate-300 hover:text-white"
                >
                  Arcade Lobby
                </button>
              </div>
            </div>
          )}

          {(state.phase === 'lesson-complete' || state.phase === 'game-over') && (
            <div className="space-y-4 text-center">
              {state.resultWin ? (
                <Trophy className="mx-auto h-11 w-11 text-amber-300" />
              ) : (
                <Sparkles className="mx-auto h-10 w-10 text-cyan-300" />
              )}

              <div>
                <p
                  className={`text-xs font-black tracking-widest uppercase ${
                    state.resultWin ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {state.mode === 'lesson'
                    ? `Mastery Unlocked · Rank: ${state.rankTitle}`
                    : 'Match Complete'}
                </p>
                <h2 className="font-display text-2xl font-black text-white">{state.resultTitle}</h2>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-200">
                  {state.resultDetail}
                </p>

                {state.mode === 'lesson' && state.wordTerm && state.wordMeaning && (
                  <div className="mx-auto mt-3 max-w-md rounded-xl border border-cyan-400/40 bg-cyan-950/30 p-2.5 text-left text-xs">
                    <span className="font-black text-cyan-300">Word Learned — {state.wordTerm}: </span>
                    <span className="text-slate-200">{state.wordMeaning}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {state.mode === 'lesson' && (
                  <button
                    type="button"
                    onClick={onNextLesson}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-300"
                  >
                    <span>NEXT LESSON / ATTACK</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onReset}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>REPLAY</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenMenu}
                  className="rounded-xl border border-white/20 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:border-amber-300"
                >
                  ACADEMY MENU
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Compact Coach Tip Strip & Captured Material */}
      {state.phase === 'playing' && !state.pendingPromotion && (
        <div className="flex items-end justify-between gap-2">
          <div
            className={`pointer-events-auto mx-auto flex max-w-2xl items-center gap-2.5 rounded-xl border px-3 py-2 text-xs shadow-xl ${coachBorder}`}
          >
            <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
            <div>
              {state.wordTerm && (
                <span className="mr-1.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                  {state.wordTerm}
                </span>
              )}
              <span className="font-bold leading-snug">{state.coachText}</span>
            </div>
          </div>

          {(state.capturedByWhite.length > 0 || state.capturedByBlack.length > 0) && (
            <div className="hidden rounded-xl border border-white/15 bg-slate-950/90 px-2.5 py-1.5 text-xs text-slate-200 md:block">
              <div className="flex items-center gap-1 text-amber-200">
                <span className="text-[10px] font-bold text-slate-400">W:</span>
                <span>{state.capturedByWhite.map((p) => PIECE_GLYPH[p]).join('') || '—'}</span>
              </div>
              <div className="flex items-center gap-1 text-slate-300">
                <span className="text-[10px] font-bold text-slate-400">B:</span>
                <span>{state.capturedByBlack.map((p) => PIECE_GLYPH[p]).join('') || '—'}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
