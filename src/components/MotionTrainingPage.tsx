import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Crosshair,
  Hand,
  Heart,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { MotionTracker, type TrackerStatus } from '../controls/MotionTracker';
import { SoundEffects } from '../games/audio';
import type { MotionInputFrame } from '../games/types';

interface MotionTrainingPageProps {
  soundEnabled: boolean;
  onPlayMario: (playerCount: 1 | 2 | 3 | 4) => void;
  onBackToLobby: () => void;
  onMotionFrame?: (frame: MotionInputFrame) => void;
}

interface PlayerProgress {
  seenLeft: boolean;
  seenRight: boolean;
  walkedSlow: boolean;
  ranFast: boolean;
  jumped: boolean;
  madeFist: boolean;
  threwPower: boolean;
  liveSpeed: number;
  liveFacing: -1 | 1;
  liveFist: boolean;
  liveJump: boolean;
  liveLabel: string;
  hasPose: boolean;
  fistHoldMs: number;
}

const SLOT_META = [
  { name: 'P1', border: 'border-cyan-400/50', bg: 'bg-cyan-500/10', text: 'text-cyan-300', bar: 'bg-cyan-400' },
  { name: 'P2', border: 'border-rose-400/50', bg: 'bg-rose-500/10', text: 'text-rose-300', bar: 'bg-rose-400' },
  { name: 'P3', border: 'border-emerald-400/50', bg: 'bg-emerald-500/10', text: 'text-emerald-300', bar: 'bg-emerald-400' },
  { name: 'P4', border: 'border-amber-400/50', bg: 'bg-amber-500/10', text: 'text-amber-300', bar: 'bg-amber-400' },
] as const;

function emptyProgress(): PlayerProgress {
  return {
    seenLeft: false,
    seenRight: false,
    walkedSlow: false,
    ranFast: false,
    jumped: false,
    madeFist: false,
    threwPower: false,
    liveSpeed: 0,
    liveFacing: 1,
    liveFist: false,
    liveJump: false,
    liveLabel: 'STEP INTO VIEW',
    hasPose: false,
    fistHoldMs: 0,
  };
}

export const MotionTrainingPage: React.FC<MotionTrainingPageProps> = ({
  soundEnabled,
  onPlayMario,
  onBackToLobby,
  onMotionFrame,
}) => {
  const [playerCount, setPlayerCount] = useState<1 | 2 | 3 | 4>(2);
  const [status, setStatus] = useState<TrackerStatus>('initializing');
  const [statusMsg, setStatusMsg] = useState('Starting camera for 1–4 player training...');
  const [targetHits, setTargetHits] = useState(0);
  const [targetFlash, setTargetFlash] = useState(false);
  const [progress, setProgress] = useState<PlayerProgress[]>(() => [
    emptyProgress(),
    emptyProgress(),
    emptyProgress(),
    emptyProgress(),
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackerRef = useRef<MotionTracker | null>(null);
  const sfxRef = useRef<SoundEffects | null>(null);
  const onFrameRef = useRef(onMotionFrame);
  onFrameRef.current = onMotionFrame;
  const lastFrameMsRef = useRef(performance.now());
  const progressRef = useRef<PlayerProgress[]>(progress);
  const playerCountRef = useRef<1 | 2 | 3 | 4>(playerCount);
  playerCountRef.current = playerCount;

  useEffect(() => {
    const sfx = new SoundEffects();
    sfx.setEnabled(soundEnabled);
    sfxRef.current = sfx;
    return () => {
      sfxRef.current = null;
    };
  }, []);

  useEffect(() => {
    sfxRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let uiSyncTick = 0;
    const tracker = new MotionTracker(
      canvas,
      playerCount,
      (frame) => {
        onFrameRef.current?.(frame);
        const now = performance.now();
        const dt = Math.min(120, Math.max(8, now - lastFrameMsRef.current));
        lastFrameMsRef.current = now;

        const next = progressRef.current.map((p) => ({ ...p }));
        let chimeKind: 'coin' | 'heart' | 'star' | null = null;

        const cnt = playerCountRef.current;
        for (let i = 0; i < cnt; i++) {
          const src = frame.players[i];
          const cur = next[i];
          if (!src || !src.hasPose) {
            cur.hasPose = false;
            cur.liveSpeed = 0;
            cur.liveFist = false;
            cur.liveJump = false;
            cur.liveLabel = `P${i + 1} WAIT`;
            cur.fistHoldMs = Math.max(0, cur.fistHoldMs - dt * 0.5);
            continue;
          }

          cur.hasPose = true;
          const spd = src.fakeRunSpeed ?? Math.abs(src.moveX);
          const dir: -1 | 1 = src.facingDir ?? (src.moveX < 0 ? -1 : 1);
          cur.liveSpeed = spd;
          cur.liveFacing = dir;
          cur.liveFist = src.fistHeld;
          cur.liveJump = src.jumpHeld;
          cur.liveLabel = src.gestureLabel ?? (dir < 0 ? '← READY' : '→ READY');

          if (dir === -1 && !cur.seenLeft && Math.abs(src.moveX) > 0.14) {
            cur.seenLeft = true;
            chimeKind = chimeKind ?? 'coin';
          }
          if (dir === 1 && !cur.seenRight && Math.abs(src.moveX) > 0.14) {
            cur.seenRight = true;
            chimeKind = chimeKind ?? 'coin';
          }
          if (spd >= 0.18 && spd < 0.58 && !cur.walkedSlow) {
            cur.walkedSlow = true;
            chimeKind = chimeKind ?? 'coin';
          }
          if (spd >= 0.6 && !cur.ranFast) {
            cur.ranFast = true;
            chimeKind = chimeKind ?? 'coin';
          }
          if (src.jumpHeld && !cur.jumped) {
            cur.jumped = true;
            chimeKind = 'star';
          }
          if (src.fistHeld) {
            cur.fistHoldMs = Math.min(1500, cur.fistHoldMs + dt);
            if (cur.fistHoldMs >= 900 && !cur.madeFist) {
              cur.madeFist = true;
              chimeKind = 'star';
            }
          } else {
            cur.fistHoldMs = Math.max(0, cur.fistHoldMs - dt * 0.45);
          }
          if (src.punchTriggered && !cur.threwPower) {
            cur.threwPower = true;
            chimeKind = 'heart';
          }
        }

        progressRef.current = next;
        if (chimeKind === 'heart') sfxRef.current?.playHeartCollect();
        else if (chimeKind === 'star') sfxRef.current?.playPowerUp();
        else if (chimeKind === 'coin') sfxRef.current?.playLumPickup(1);

        uiSyncTick += dt;
        if (uiSyncTick >= 70 || chimeKind !== null) {
          uiSyncTick = 0;
          setProgress(next);
        }
      },
      (nextStatus, msg) => {
        setStatus(nextStatus);
        if (msg) setStatusMsg(msg);
      }
    );

    trackerRef.current = tracker;
    void tracker.start();

    return () => {
      tracker.stop();
      trackerRef.current = null;
    };
  }, []);

  useEffect(() => {
    trackerRef.current?.setMaxPoses(playerCount);
  }, [playerCount]);

  const handleReset = () => {
    const fresh = [emptyProgress(), emptyProgress(), emptyProgress(), emptyProgress()];
    progressRef.current = fresh;
    setProgress(fresh);
    setTargetHits(0);
    trackerRef.current?.calibrate();
  };

  const handleTargetClick = () => {
    sfxRef.current?.unlock();
    sfxRef.current?.playPowerUp();
    setTargetHits((h) => h + 1);
    setTargetFlash(true);
    window.setTimeout(() => setTargetFlash(false), 650);
  };

  const activeCards = progress.slice(0, playerCount);
  const doneCount = (p: PlayerProgress) =>
    [p.seenLeft && p.seenRight, p.walkedSlow, p.ranFast, p.jumped, p.madeFist, p.threwPower].filter(
      Boolean
    ).length;

  return (
    <div
      data-motion-modal="true"
      className="safe-landscape-x flex h-full w-full flex-col gap-2.5 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(14,116,144,0.32)_0%,_#020617_72%)] py-2.5 sm:py-4 [@media(max-height:520px)]:gap-1.5 [@media(max-height:520px)]:py-1.5"
    >
      {/* Top Toolbar */}
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 [@media(max-height:520px)]:min-h-[30px] [@media(max-height:520px)]:py-1"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
            <span>Lobby</span>
          </button>
          <div>
            <h1 className="font-display text-base font-black text-white sm:text-xl [@media(max-height:520px)]:text-sm">
              Kids Motion Training
            </h1>
            <p className="hidden text-[11px] font-semibold text-cyan-300 sm:block">
              Practice Left/Right, Slow Walk, Fast Run, Forward Jump, Closed Fist &amp; Heart Throw!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* 1P - 4P Selector */}
          <div className="flex rounded-xl border border-white/15 bg-slate-900 p-0.5">
            {([1, 2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setPlayerCount(cnt)}
                className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-black transition-colors [@media(max-height:520px)]:min-h-[26px] [@media(max-height:520px)]:px-2 ${
                  playerCount === cnt
                    ? 'bg-cyan-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {cnt}P
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => trackerRef.current?.calibrate()}
            className="flex min-h-[36px] items-center gap-1 rounded-xl border border-white/15 bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-slate-800 [@media(max-height:520px)]:min-h-[30px]"
          >
            <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Calibrate</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="flex min-h-[36px] items-center gap-1 rounded-xl border border-white/15 bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-slate-800 [@media(max-height:520px)]:min-h-[30px]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => onPlayMario(playerCount)}
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1 text-xs font-black text-slate-950 shadow hover:bg-amber-300 [@media(max-height:520px)]:min-h-[30px]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Play Mario!</span>
          </button>
        </div>
      </div>

      {/* Main Horizontal Split: Live Camera Mirror Left + Kid Practice Cards Right */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-3 lg:grid-cols-12 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-2">
        {/* Live Big Mirrored Camera Stage */}
        <div className="relative flex flex-col overflow-hidden rounded-2xl border border-cyan-400/40 bg-slate-900 shadow-2xl lg:col-span-6 [@media(max-height:520px)]:col-span-6">
          <div className="relative flex-1 min-h-[200px] [@media(max-height:520px)]:min-h-[160px]">
            <canvas
              ref={canvasRef}
              width={640}
              height={360}
              className="block h-full w-full bg-slate-950 object-contain"
            />

            {status === 'initializing' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/88 p-4 text-center">
                <Camera className="mb-2 h-8 w-8 animate-pulse text-cyan-300" />
                <p className="text-sm font-bold text-white">{statusMsg}</p>
              </div>
            )}

            {status === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/94 p-4 text-center">
                <p className="max-w-xs text-xs font-semibold text-rose-300 sm:text-sm">{statusMsg}</p>
                <p className="mt-2 text-[11px] text-slate-400">
                  Allow camera access in your browser settings, then tap Retry.
                </p>
              </div>
            )}
          </div>

          {/* Interactive Fist-Hold Test Star Button */}
          <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-slate-950/95 px-3 py-2 [@media(max-height:520px)]:py-1.5">
            <div className="text-[11px] text-slate-300 sm:text-xs">
              <strong className="text-amber-300">Closed Fist Test:</strong> Aim your nose dot at the button &amp; hold a <strong className="text-white">fist 1.5s</strong>!
            </div>
            <button
              type="button"
              data-motion-card="true"
              data-motion-label="Test Fist Select"
              onClick={handleTargetClick}
              className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-black transition-all [@media(max-height:520px)]:min-h-[32px] [@media(max-height:520px)]:px-2.5 ${
                targetFlash
                  ? 'scale-105 border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.75)]'
                  : 'border-amber-300 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
              }`}
            >
              {targetFlash ? (
                <Sparkles className="h-4 w-4" />
              ) : (
                <Hand className="h-4 w-4" />
              )}
              <span>{targetFlash ? 'AWESOME!' : `Star Target (${targetHits})`}</span>
            </button>
          </div>
        </div>

        {/* Right Side: Live Per-Player Kid Checklist Cards */}
        <div
          className={`grid gap-2 lg:col-span-6 [@media(max-height:520px)]:col-span-6 ${
            playerCount === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {activeCards.map((p, idx) => {
            const meta = SLOT_META[idx];
            const completed = doneCount(p);
            const speedPct = Math.round(Math.min(1, p.liveSpeed) * 100);
            const fistPct = Math.round(Math.min(1, p.fistHoldMs / 900) * 100);

            return (
              <div
                key={meta.name}
                className={`flex flex-col justify-between rounded-2xl border p-3 shadow-lg ${meta.border} ${meta.bg} [@media(max-height:520px)]:p-2`}
              >
                {/* Card Header */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`font-display text-sm font-black sm:text-base ${meta.text}`}>
                      {meta.name}
                    </span>
                    <span className="rounded-md bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {p.liveFacing < 0 ? '← LEFT' : 'RIGHT →'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-extrabold text-amber-300 tabular-nums">
                    <Trophy className="h-3.5 w-3.5" />
                    <span>{completed}/6</span>
                  </div>
                </div>

                {/* Live Gesture Badge + Speed Meter */}
                <div className="mt-2 space-y-1 [@media(max-height:520px)]:mt-1">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className={p.liveFist ? 'text-amber-300' : p.hasPose ? 'text-white' : 'text-slate-400'}>
                      {p.liveLabel}
                    </span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      {speedPct >= 60 ? 'RUN' : speedPct >= 18 ? 'WALK' : 'IDLE'} {speedPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950/80">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        speedPct >= 60 ? 'bg-amber-400' : meta.bar
                      }`}
                      style={{ width: `${speedPct}%` }}
                    />
                  </div>
                </div>

                {/* 6 Kid-Friendly Practice Badges */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px] font-bold [@media(max-height:520px)]:mt-1.5 [@media(max-height:520px)]:gap-1">
                  <SkillBadge
                    done={p.seenLeft && p.seenRight}
                    label="Left / Right"
                    icon={<ArrowRight className="h-3 w-3" />}
                  />
                  <SkillBadge
                    done={p.walkedSlow}
                    label="Slow Walk"
                    icon={<Zap className="h-3 w-3" />}
                  />
                  <SkillBadge
                    done={p.ranFast}
                    label="Fast Run"
                    icon={<Zap className="h-3 w-3 text-amber-300" />}
                  />
                  <SkillBadge
                    done={p.jumped}
                    label="Forward Jump"
                    icon={<Sparkles className="h-3 w-3" />}
                  />
                  <SkillBadge
                    done={p.madeFist}
                    label={p.madeFist ? 'Fist Ready!' : `Fist (${fistPct}%)`}
                    icon={<Hand className="h-3 w-3" />}
                  />
                  <SkillBadge
                    done={p.threwPower}
                    label="Throw Heart"
                    icon={<Heart className="h-3 w-3 text-pink-300" />}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const SkillBadge: React.FC<{ done: boolean; label: string; icon: React.ReactNode }> = ({
  done,
  label,
  icon,
}) => (
  <div
    className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 transition-colors [@media(max-height:520px)]:px-1.5 [@media(max-height:520px)]:py-1 ${
      done
        ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
        : 'border-white/10 bg-slate-950/65 text-slate-300'
    }`}
  >
    {done ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" /> : icon}
    <span className="truncate">{label}</span>
  </div>
);
