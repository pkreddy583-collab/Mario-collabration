import React, { useEffect, useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import type { MotionInputFrame } from '../games/types';

const DWELL_MS = 1500; // 1.5-second closed-fist hold to select (kid-friendly!)
const GRACE_MS = 650; // generous grace window against hand-tracking flicker

interface MotionCursorControllerProps {
  frameRef: React.MutableRefObject<MotionInputFrame | null>;
  isInGame: boolean;
}

interface CursorVisualState {
  visible: boolean;
  x: number;
  y: number;
  fistHeld: boolean;
  progress: number; // 0..1
  remainingSec: number;
  targetRect: { left: number; top: number; width: number; height: number } | null;
  targetLabel: string | null;
  justTriggered: boolean;
}

function resolveMotionTarget(x: number, y: number): HTMLElement | null {
  const els = document.elementsFromPoint(x, y);
  for (const el of els) {
    if (!(el instanceof HTMLElement)) continue;
    if (el.closest('[data-motion-ignore="true"]')) return null;

    // Prefer explicit button first if hovering directly inside a modal/bar
    const btn = el.closest('button');
    if (btn && !btn.disabled) {
      return btn;
    }

    // Or whole Lobby Cartridge Card -> maps to its data-motion-launch button
    const card = el.closest<HTMLElement>('[data-motion-card="true"]');
    if (card) {
      const launchBtn = card.querySelector<HTMLButtonElement>('[data-motion-launch="true"]');
      if (launchBtn && !launchBtn.disabled) {
        return launchBtn;
      }
      return card;
    }
  }
  return null;
}

export const MotionCursorController: React.FC<MotionCursorControllerProps> = ({
  frameRef,
  isInGame,
}) => {
  const [vis, setVis] = useState<CursorVisualState>({
    visible: false,
    x: 0,
    y: 0,
    fistHeld: false,
    progress: 0,
    remainingSec: 3.5,
    targetRect: null,
    targetLabel: null,
    justTriggered: false,
  });

  const dwellMsRef = useRef(0);
  const graceMsRef = useRef(0);
  const lastTargetRef = useRef<HTMLElement | null>(null);
  const cooldownUntilRef = useRef(0);
  const flashUntilRef = useRef(0);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(80, Math.max(4, now - lastTime));
      lastTime = now;

      const frame = frameRef.current;
      if (!frame || !frame.active || !frame.hasPose) {
        dwellMsRef.current = 0;
        lastTargetRef.current = null;
        setVis((prev) => (prev.visible ? { ...prev, visible: false, targetRect: null } : prev));
        return;
      }

      const rawX = Number.isFinite(frame.cursorX) ? frame.cursorX : 0.5;
      const rawY = Number.isFinite(frame.cursorY) ? frame.cursorY : 0.5;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const sx = Math.max(16, Math.min(vw - 16, rawX * vw));
      const sy = Math.max(16, Math.min(vh - 16, rawY * vh));

      // While actively playing (no modal open), keep the 3D viewport completely unobstructed
      // unless looking directly into the top header bar to pause or return to Lobby.
      const hasModal = Boolean(document.querySelector('[data-motion-modal="true"]'));
      if (isInGame && !hasModal && sy >= 72) {
        dwellMsRef.current = 0;
        lastTargetRef.current = null;
        setVis((prev) => (prev.visible ? { ...prev, visible: false, targetRect: null } : prev));
        return;
      }

      // Auto-scroll Lobby or Modals smoothly when face aims near top/bottom edges
      const lobbyScroller = document.querySelector<HTMLElement>('[data-lobby-scroll="true"]');
      if (lobbyScroller && !isInGame) {
        if (rawY > 0.8) {
          const factor = (rawY - 0.8) / 0.2;
          lobbyScroller.scrollTop += factor * 5.5 * (dt / 16.6);
        } else if (rawY < 0.2) {
          const factor = (0.2 - rawY) / 0.2;
          lobbyScroller.scrollTop -= factor * 5.5 * (dt / 16.6);
        }
      }

      const target = Number.isFinite(sx) && Number.isFinite(sy) ? resolveMotionTarget(sx, sy) : null;

      // Keep cursor target highlight crisp when hovering any card or button
      if (target !== lastTargetRef.current) {
        lastTargetRef.current = target;
        dwellMsRef.current = 0;
        graceMsRef.current = 0;
      }

      if (target && now > cooldownUntilRef.current) {
        if (frame.fistHeld) {
          dwellMsRef.current += dt;
          graceMsRef.current = GRACE_MS;
        } else if (graceMsRef.current > 0) {
          graceMsRef.current = Math.max(0, graceMsRef.current - dt);
        } else {
          dwellMsRef.current = Math.max(0, dwellMsRef.current - dt * 0.65);
        }

        if (dwellMsRef.current >= DWELL_MS) {
          dwellMsRef.current = 0;
          cooldownUntilRef.current = now + 1100;
          flashUntilRef.current = now + 450;
          try {
            target.click();
          } catch {
            // Ignore transient DOM click failures during teardown
          }
        }
      } else {
        dwellMsRef.current = 0;
      }

      const rectEl = target?.closest<HTMLElement>('[data-motion-card="true"]') ?? target;
      const r = rectEl ? rectEl.getBoundingClientRect() : null;
      const progress = Math.min(1, dwellMsRef.current / DWELL_MS);
      const remainingSec = Math.max(0, (DWELL_MS - dwellMsRef.current) / 1000);
      const rawLabel =
        target?.getAttribute('data-motion-label') ||
        target?.getAttribute('aria-label') ||
        target?.textContent?.trim() ||
        null;

      setVis({
        visible: true,
        x: sx,
        y: sy,
        fistHeld: frame.fistHeld,
        progress,
        remainingSec,
        targetRect: r
          ? { left: r.left, top: r.top, width: r.width, height: r.height }
          : null,
        targetLabel: rawLabel ? rawLabel.slice(0, 26) : null,
        justTriggered: now < flashUntilRef.current,
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [frameRef, isInGame]);

  if (!vis.visible) return null;

  const isHovering = Boolean(vis.targetRect);
  // Closing circle animation: radius shrinks from 34 down to 12 as progress goes 0 -> 1
  const closingRadius = 34 - vis.progress * 22;
  const ringCircumference = 2 * Math.PI * 26;
  const dashOffset = ringCircumference * (1 - vis.progress);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {/* Target Highlight Box */}
      {vis.targetRect && (
        <div
          className={`fixed rounded-2xl border-2 transition-colors duration-100 ${
            vis.justTriggered
              ? 'border-emerald-300 bg-emerald-400/20 shadow-[0_0_24px_rgba(52,211,153,0.6)]'
              : vis.fistHeld
              ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
              : 'border-cyan-300/80 bg-cyan-400/5'
          }`}
          style={{
            left: vis.targetRect.left - 3,
            top: vis.targetRect.top - 3,
            width: vis.targetRect.width + 6,
            height: vis.targetRect.height + 6,
          }}
        />
      )}

      {/* Face Aim Reticle + 3.5s Closing Circle */}
      <div
        className="fixed -translate-x-1/2 -translate-y-1/2"
        style={{
          left: vis.x,
          top: vis.y,
          opacity: isInGame && !isHovering ? 0.32 : 1,
        }}
      >
        <div className="relative flex h-20 w-20 items-center justify-center">
          <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
            {/* Outer Closing Ring */}
            <circle
              cx="40"
              cy="40"
              r={closingRadius}
              fill="none"
              stroke={vis.fistHeld ? '#fbbf24' : '#22d3ee'}
              strokeWidth="2.5"
              strokeOpacity={isHovering ? 0.9 : 0.45}
            />
            {/* 3.5s Dwell Progress Arc */}
            {vis.progress > 0.01 && (
              <circle
                cx="40"
                cy="40"
                r="26"
                fill="none"
                stroke={vis.justTriggered ? '#34d399' : '#fbbf24'}
                strokeWidth="4.5"
                strokeDasharray={ringCircumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
              />
            )}
          </svg>

          {/* Center Face Aim Dot */}
          <div
            className={`absolute h-3 w-3 rounded-full border border-white shadow ${
              vis.fistHeld ? 'bg-amber-400 scale-125' : 'bg-cyan-400'
            }`}
          />
        </div>

        {/* Floating Selection Prompt Pill */}
        {isHovering && (
          <div className="mt-0.5 flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-white/20 bg-slate-950/92 px-2 py-0.5 text-[10px] font-black tracking-wide text-white shadow-lg">
            <Hand className={`h-3 w-3 ${vis.fistHeld ? 'text-amber-300' : 'text-cyan-300'}`} />
            {vis.fistHeld ? (
              <span className="text-amber-300">
                HOLD FIST {vis.remainingSec.toFixed(1)}s
              </span>
            ) : (
              <span className="text-cyan-200">FIST 1.5s TO SELECT</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
