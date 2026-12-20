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
  Users,
} from 'lucide-react';
import {
  CHECKERS_LESSONS,
  CHECKERS_WORDS,
  type CheckersColor,
  type CheckersDifficulty,
  type CheckersLesson,
  type CheckersLessonTier,
  type CheckersStyleId,
} from '../games/checkersEngine';
import type { ControlMode } from '../games/types';

export type CheckersPhase = 'title' | 'playing' | 'lesson-complete' | 'game-over';
export type CheckersMode = 'lesson' | 'bot' | 'pvp';
export type CheckersCameraAngle = 'classic' | 'overhead' | 'flipped';
export type CheckersHudTab = CheckersLessonTier | 'words' | 'play';

export interface CheckersHudState {
  phase: CheckersPhase;
  mode: CheckersMode;
  activeTab: CheckersHudTab;
  styleId: CheckersStyleId;
  controlMode: ControlMode;
  selectedLessonId: string;
  completedIds: string[];
  totalLessonsCount: number;
  rankTitle: string;
  rankColor: string;
  stepIndex: number;
  totalSteps: number;
  botDifficulty: CheckersDifficulty;
  playerColor: CheckersColor;
  turn: CheckersColor;
  botThinking: boolean;
  mustJump: boolean;
  inChainJump: boolean;
  coachText: string;
  coachTone: 'info' | 'hint' | 'warn' | 'great';
  wordTerm: string | null;
  wordMeaning: string | null;
  whiteCount: number;
  whiteKings: number;
  blackCount: number;
  blackKings: number;
  canUndo: boolean;
  cameraAngle: CheckersCameraAngle;
  resultTitle: string;
  resultDetail: string;
  resultWin: boolean;
  moveCount: number;
}

interface CheckersHudOverlayProps {
  state: CheckersHudState;
  onSelectTab: (tab: CheckersHudTab) => void;
  onSelectStyle: (style: CheckersStyleId) => void;
  onStartLesson: (lessonId: string) => void;
  onBotConfigChange: (difficulty: CheckersDifficulty, color: CheckersColor) => void;
  onStartMatch: (mode: 'bot' | 'pvp', difficulty: CheckersDifficulty, color: CheckersColor) => void;
  onRequestHint: () => void;
  onUndo: () => void;
  onReset: () => void;
  onCycleCamera: () => void;
  onOpenMenu: () => void;
  onNextLesson: () => void;
  onControlModeChange: (mode: ControlMode) => void;
  onExitToLobby: () => void;
}

const TABS: { id: CheckersHudTab; label: string; count: string }[] = [
  { id: 'basics', label: '1. Basics', count: '4' },
  { id: 'jumps', label: '2. Multi-Jumps', count: '4' },
  { id: 'tricks', label: '3. Tricks', count: '4' },
  { id: 'words', label: 'Words', count: '10' },
  { id: 'play', label: 'Play Match', count: 'AI/2P' },
];

const STYLE_OPTIONS: {
  id: CheckersStyleId;
  short: string;
  swatchA: string;
  swatchB: string;
}[] = [
  { id: 'indian-royal', short: 'Indian Royal', swatchA: '#ec4899', swatchB: '#0f4c4c' },
  { id: 'crystal-palace', short: 'Crystal Palace', swatchA: '#38bdf8', swatchB: '#581c87' },
  { id: 'emerald-jade', short: 'Emerald Jade', swatchA: '#34d399', swatchB: '#064e3b' },
  { id: 'grandmaster-gold', short: 'Grandmaster', swatchA: '#fbbf24', swatchB: '#1e293b' },
];

export const CheckersHudOverlay: React.FC<CheckersHudOverlayProps> = ({
  state,
  onSelectTab,
  onSelectStyle,
  onStartLesson,
  onBotConfigChange,
  onStartMatch,
  onRequestHint,
  onUndo,
  onReset,
  onCycleCamera,
  onOpenMenu,
  onNextLesson,
  onControlModeChange,
  onExitToLobby,
}) => {
  const activeLesson: CheckersLesson =
    CHECKERS_LESSONS.find((l) => l.id === state.selectedLessonId) ?? CHECKERS_LESSONS[0];
  const tierLessons = CHECKERS_LESSONS.filter((l) => l.tier === state.activeTab);

  const coachBorder =
    state.coachTone === 'great'
      ? 'border-emerald-400/70 bg-emerald-950/90 text-emerald-100'
      : state.coachTone === 'warn'
      ? 'border-rose-400/75 bg-rose-950/90 text-rose-100'
      : state.coachTone === 'hint'
      ? 'border-cyan-400/80 bg-cyan-950/92 text-cyan-100'
      : 'border-amber-300/45 bg-slate-950/90 text-slate-100';

  const turnText =
    state.mode === 'pvp'
      ? state.turn === 'w'
        ? 'Pearl Ivory Turn'
        : 'Peacock Sapphire Turn'
      : state.turn === state.playerColor
      ? state.inChainJump
        ? 'Chain Jump!'
        : 'Your Turn'
      : state.botThinking
      ? 'Coach Thinking...'
      : 'Opponent Turn';

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between px-2.5 py-1.5 sm:px-4 sm:py-3 [@media(max-height:540px)]:py-1 safe-landscape-x">
      {/* Top Compact HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/88 px-3 py-1.5 shadow-lg">
          <Crown className="h-4 w-4 text-amber-300" />
          <div className="text-xs leading-tight">
            <div className="font-display font-black tracking-tight text-white">
              Royal Checkers 3D
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-300 tabular-nums">
              <span style={{ color: state.rankColor }}>{state.rankTitle}</span>
              <span aria-hidden="true">·</span>
              <span>
                {state.completedIds.length}/{state.totalLessonsCount} Lessons
              </span>
            </div>
          </div>
        </div>

        {state.phase === 'playing' && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <div className="hidden items-center gap-2 rounded-xl border border-white/15 bg-slate-950/88 px-3 py-1.5 text-[11px] font-bold text-slate-200 tabular-nums sm:flex">
              <span className="text-amber-200">
                Pearl {state.whiteCount}
                {state.whiteKings > 0 ? ` (${state.whiteKings}K)` : ''}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-cyan-300">
                Sapphire {state.blackCount}
                {state.blackKings > 0 ? ` (${state.blackKings}K)` : ''}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span
                className={
                  state.inChainJump || state.mustJump ? 'text-rose-300' : 'text-emerald-300'
                }
              >
                {turnText}
              </span>
              {state.mode === 'lesson' && (
                <>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="text-slate-300">
                    Step {state.stepIndex + 1}/{state.totalSteps}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onRequestHint}
              disabled={state.botThinking}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-cyan-400/55 bg-cyan-500/20 px-3 py-1.5 text-xs font-black text-cyan-200 transition-colors hover:bg-cyan-500/35 disabled:opacity-45"
            >
              <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
              <span>Hint</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              disabled={!state.canUndo || state.botThinking}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-slate-900/92 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-300/60 disabled:opacity-40"
              title="Undo Last Move"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Undo</span>
            </button>

            <button
              type="button"
              onClick={onCycleCamera}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-slate-900/92 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-300/60"
              title="Switch Camera Angle"
            >
              <Eye className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">{state.cameraAngle}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-slate-900/92 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-300/60"
              title="Restart Board"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onOpenMenu}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-300/50 bg-amber-400/20 px-3 py-1.5 text-xs font-black text-amber-200 hover:bg-amber-400/35"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Academy</span>
            </button>
          </div>
        )}
      </div>

      {/* Center Academy Modal or End Modal */}
      {(state.phase === 'title' ||
        state.phase === 'lesson-complete' ||
        state.phase === 'game-over') && (
        <div
          data-motion-modal="true"
          className="pointer-events-auto mx-auto my-auto max-h-[92dvh] w-full max-w-2xl touch-pan-y overflow-y-auto rounded-2xl border border-amber-300/35 bg-slate-950/94 p-4 text-white shadow-2xl sm:p-5 [@media(max-height:540px)]:max-w-3xl [@media(max-height:540px)]:p-3"
        >
          {state.phase === 'title' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Modern Indian Palace · 12 Lessons, Multi-Jumps &amp; Tricks</span>
                  </div>
                  <h1 className="font-display mt-0.5 text-2xl font-black tracking-tight text-white sm:text-3xl">
                    Royal Checkers Academy 3D
                  </h1>
                </div>

                <div className="text-right text-xs font-bold">
                  <div className="flex items-center justify-end gap-1.5 text-amber-300">
                    <Award className="h-4 w-4" />
                    <span>{state.rankTitle}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {state.completedIds.length}/{state.totalLessonsCount} Completed
                  </span>
                </div>
              </div>

              {/* 4 Cinematic 3D Style Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2">
                <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-200">
                  <Palette className="h-3.5 w-3.5 text-amber-300" />
                  <span>3D Board Style:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectStyle(opt.id)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                        state.styleId === opt.id
                          ? 'border-amber-300 bg-amber-400/20 text-amber-200 shadow'
                          : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full border border-white/40"
                        style={{
                          background: `linear-gradient(135deg, ${opt.swatchA}, ${opt.swatchB})`,
                        }}
                      />
                      <span>{opt.short}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Segmented Curriculum Tabs */}
              <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-900/90 p-1">
                {TABS.map((t) => {
                  const active = state.activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTab(t.id)}
                      className={`flex flex-1 min-w-[82px] items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-black transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span>{t.label}</span>
                      <span
                        className={`text-[10px] ${active ? 'text-slate-900' : 'text-slate-400'}`}
                      >
                        {t.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Lesson Cards Grid */}
              {(state.activeTab === 'basics' ||
                state.activeTab === 'jumps' ||
                state.activeTab === 'tricks') && (
                <div className="space-y-3">
                  <div className="grid max-h-56 [@media(max-height:540px)]:max-h-36 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {tierLessons.map((l) => {
                      const done = state.completedIds.includes(l.id);
                      const active = l.id === state.selectedLessonId;
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => onStartLesson(l.id)}
                          className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-amber-300 bg-amber-400/15'
                              : done
                              ? 'border-emerald-400/40 bg-emerald-950/35 hover:border-emerald-300'
                              : 'border-white/12 bg-slate-900/90 hover:border-amber-300/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-cyan-300">
                              Word: {l.wordTerm}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              {done && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                              )}
                              <span className="truncate text-xs font-black text-white">
                                {l.title}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                              {l.subtitle}
                            </p>
                          </div>
                          <Play className="mt-1 h-4 w-4 shrink-0 text-amber-300" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartLesson(tierLessons[0]?.id ?? activeLesson.id)}
                      className="flex flex-1 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-slate-950 shadow hover:bg-amber-300"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>PLAY {tierLessons[0]?.title.toUpperCase()}</span>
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
                      <span>{state.controlMode === 'camera' ? 'Motion ON' : 'Tap / Mouse'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Words Glossary */}
              {state.activeTab === 'words' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
                    <BookOpen className="h-4 w-4 text-cyan-300" />
                    <span>Essential Checkers Words &amp; Trick Terms</span>
                  </div>
                  <div className="grid max-h-56 [@media(max-height:540px)]:max-h-36 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {CHECKERS_WORDS.map((w) => (
                      <div
                        key={w.term}
                        className="rounded-xl border border-white/15 bg-slate-900/90 p-2.5 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-amber-300">{w.term}</span>
                          <span className="text-[10px] font-bold text-cyan-300">{w.category}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-200">{w.meaning}</p>
                        <p className="mt-1 text-[10px] italic text-emerald-300">Tip: {w.example}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Play Match: Bot or 2P Pass & Play */}
              {state.activeTab === 'play' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(
                      [
                        {
                          id: 'easy',
                          name: 'Pup Bot',
                          desc: 'Friendly beginner AI. Great for practicing single & double jumps!',
                        },
                        {
                          id: 'medium',
                          name: 'Squire Bot',
                          desc: 'Looks ahead for King rushes & sneaky forced-jump traps!',
                        },
                        {
                          id: 'hard',
                          name: 'Maharaja AI',
                          desc: 'Deep 5-ply search that sets up 2-for-1 Shots & Bridge defense!',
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
                      Play Pearl Ivory (First)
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
                      Play Peacock Sapphire
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() =>
                        onStartMatch('bot', state.botDifficulty, state.playerColor)
                      }
                      className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
                    >
                      <Swords className="h-4 w-4" />
                      <span>PLAY VS COACH BOT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartMatch('pvp', state.botDifficulty, 'w')}
                      className="flex items-center justify-center gap-2 rounded-xl border border-cyan-300/60 bg-cyan-500/20 py-3 text-xs font-black text-cyan-200 hover:bg-cyan-500/35"
                    >
                      <Users className="h-4 w-4" />
                      <span>2P PASS &amp; PLAY</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <HelpCircle className="h-3.5 w-3.5 text-cyan-300" />
                  Tap a glowing checker, then tap a green slide or red jump ring!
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
                    <span className="font-black text-cyan-300">
                      Word Learned — {state.wordTerm}:{' '}
                    </span>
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
                    <span>NEXT LESSON / TRICK</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onReset}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>PLAY AGAIN</span>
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

      {/* Bottom Coach Guidance Strip */}
      {state.phase === 'playing' && (
        <div className="flex items-end justify-center">
          <div
            className={`pointer-events-auto flex max-w-2xl items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs shadow-xl ${coachBorder}`}
          >
            <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
            <div>
              {state.wordTerm && (
                <span className="mr-1.5 font-black text-amber-300">{state.wordTerm}:</span>
              )}
              <span className="font-bold leading-snug">{state.coachText}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
