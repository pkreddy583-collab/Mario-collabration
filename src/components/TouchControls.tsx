import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Footprints, Gamepad2, Wind, Zap } from 'lucide-react';

interface TouchControlsProps {
  punchCharge?: number;
  isGliding?: boolean;
  isCrouching?: boolean;
  onMove: (x: number, y: number) => void;
  onJumpChange: (pressed: boolean) => void;
  onPunchChange: (pressed: boolean) => void;
  onKickChange: (pressed: boolean) => void;
}

const DEFAULT_STICK_MAX_RADIUS = 44;

interface TouchPointLike {
  readonly identifier: number;
  readonly clientX: number;
  readonly clientY: number;
}

interface TouchListLike {
  readonly length: number;
  [index: number]: TouchPointLike;
}

function hasTouchId(touches: TouchListLike, id: number): boolean {
  for (let i = 0; i < touches.length; i++) {
    if (touches[i].identifier === id) return true;
  }
  return false;
}

function findTouchById(touches: TouchListLike, id: number): TouchPointLike | null {
  for (let i = 0; i < touches.length; i++) {
    if (touches[i].identifier === id) return touches[i];
  }
  return null;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  punchCharge = 0,
  isGliding = false,
  isCrouching = false,
  onMove,
  onJumpChange,
  onPunchChange,
  onKickChange,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);

  const stickPointerId = useRef<number | null>(null);
  const stickPointerType = useRef<string | null>(null);
  const stickTouchId = useRef<number | null>(null);
  const stickActiveRef = useRef(false);

  const jumpPointerId = useRef<number | null>(null);
  const jumpPointerType = useRef<string | null>(null);
  const jumpTouchId = useRef<number | null>(null);
  const jumpActiveRef = useRef(false);

  const punchPointerId = useRef<number | null>(null);
  const punchPointerType = useRef<string | null>(null);
  const punchTouchId = useRef<number | null>(null);
  const punchActiveRef = useRef(false);

  const kickPointerId = useRef<number | null>(null);
  const kickPointerType = useRef<string | null>(null);
  const kickTouchId = useRef<number | null>(null);
  const kickActiveRef = useRef(false);

  const onMoveRef = useRef(onMove);
  const onJumpRef = useRef(onJumpChange);
  const onPunchRef = useRef(onPunchChange);
  const onKickRef = useRef(onKickChange);

  useEffect(() => {
    onMoveRef.current = onMove;
    onJumpRef.current = onJumpChange;
    onPunchRef.current = onPunchChange;
    onKickRef.current = onKickChange;
  }, [onMove, onJumpChange, onPunchChange, onKickChange]);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [jumpActive, setJumpActive] = useState(false);
  const [punchActive, setPunchActive] = useState(false);
  const [kickActive, setKickActive] = useState(false);
  const [padVisible, setPadVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(pointer: coarse)').matches ?? false;
  });

  const updateStick = useCallback((clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const maxRadius = Math.max(
      24,
      Math.min(DEFAULT_STICK_MAX_RADIUS, rect.width * 0.34)
    );
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onMoveRef.current(dx / maxRadius, dy / maxRadius);
  }, []);

  const resetStick = useCallback(() => {
    const pid = stickPointerId.current;
    const el = stickRef.current;
    if (
      pid === null &&
      stickTouchId.current === null &&
      !stickActiveRef.current
    ) {
      return;
    }
    stickPointerId.current = null;
    stickPointerType.current = null;
    stickTouchId.current = null;
    stickActiveRef.current = false;
    if (el && pid !== null) {
      try {
        if (el.hasPointerCapture?.(pid)) {
          el.releasePointerCapture(pid);
        }
      } catch {
        // Ignore capture release errors on detached or synthetic targets
      }
    }
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMoveRef.current(0, 0);
  }, []);

  const resetJump = useCallback(() => {
    if (
      jumpPointerId.current === null &&
      jumpTouchId.current === null &&
      !jumpActiveRef.current
    ) {
      return;
    }
    jumpPointerId.current = null;
    jumpPointerType.current = null;
    jumpTouchId.current = null;
    jumpActiveRef.current = false;
    setJumpActive(false);
    onJumpRef.current(false);
  }, []);

  const resetPunch = useCallback(() => {
    if (
      punchPointerId.current === null &&
      punchTouchId.current === null &&
      !punchActiveRef.current
    ) {
      return;
    }
    punchPointerId.current = null;
    punchPointerType.current = null;
    punchTouchId.current = null;
    punchActiveRef.current = false;
    setPunchActive(false);
    onPunchRef.current(false);
  }, []);

  const resetKick = useCallback(() => {
    if (
      kickPointerId.current === null &&
      kickTouchId.current === null &&
      !kickActiveRef.current
    ) {
      return;
    }
    kickPointerId.current = null;
    kickPointerType.current = null;
    kickTouchId.current = null;
    kickActiveRef.current = false;
    setKickActive(false);
    onKickRef.current(false);
  }, []);

  const resetAll = useCallback(() => {
    resetStick();
    resetJump();
    resetPunch();
    resetKick();
  }, [resetStick, resetJump, resetPunch, resetKick]);

  // Global window & document listeners guarantee release/centering even when
  // pointer capture drops, multi-touch ends off-target, focus blurs, or touch leaves iframe.
  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      if (stickPointerId.current !== e.pointerId) return;
      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        resetStick();
        return;
      }
      updateStick(e.clientX, e.clientY);
    };

    const onWindowPointerEnd = (e: PointerEvent) => {
      if (stickPointerId.current === e.pointerId) resetStick();
      if (jumpPointerId.current === e.pointerId) resetJump();
      if (punchPointerId.current === e.pointerId) resetPunch();
      if (kickPointerId.current === e.pointerId) resetKick();
    };

    const onWindowTouchMove = (e: TouchEvent) => {
      if (stickTouchId.current === null) return;
      const t = findTouchById(e.touches, stickTouchId.current);
      if (!t) {
        resetStick();
        return;
      }
      updateStick(t.clientX, t.clientY);
    };

    const onWindowTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        if (stickTouchId.current !== null || stickPointerType.current === 'touch') {
          resetStick();
        }
        if (jumpTouchId.current !== null || jumpPointerType.current === 'touch') {
          resetJump();
        }
        if (punchTouchId.current !== null || punchPointerType.current === 'touch') {
          resetPunch();
        }
        if (kickTouchId.current !== null || kickPointerType.current === 'touch') {
          resetKick();
        }
        return;
      }

      if (stickTouchId.current !== null && !hasTouchId(e.touches, stickTouchId.current)) {
        resetStick();
      }
      if (jumpTouchId.current !== null && !hasTouchId(e.touches, jumpTouchId.current)) {
        resetJump();
      }
      if (punchTouchId.current !== null && !hasTouchId(e.touches, punchTouchId.current)) {
        resetPunch();
      }
      if (kickTouchId.current !== null && !hasTouchId(e.touches, kickTouchId.current)) {
        resetKick();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) resetAll();
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('touchmove', onWindowTouchMove, { passive: true });
    window.addEventListener('touchend', onWindowTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onWindowTouchEnd, { passive: true });
    window.addEventListener('blur', resetAll);
    window.addEventListener('contextmenu', resetAll);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowTouchEnd);
      window.removeEventListener('touchcancel', onWindowTouchEnd);
      window.removeEventListener('blur', resetAll);
      window.removeEventListener('contextmenu', resetAll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [resetAll, resetJump, resetKick, resetPunch, resetStick, updateStick]);

  // Reset all touch inputs if controls unmount while held (pause, game over, phase change)
  useEffect(() => {
    return () => {
      onMoveRef.current(0, 0);
      onJumpRef.current(false);
      onPunchRef.current(false);
      onKickRef.current(false);
    };
  }, []);

  const chargeCircumference = 2 * Math.PI * 30;
  const chargeDashOffset = chargeCircumference * (1 - Math.min(1, punchCharge));

  if (!padVisible) {
    return (
      <div className="safe-landscape-x pointer-events-none flex w-full items-end justify-start pb-1 select-none">
        <button
          type="button"
          onClick={() => setPadVisible(true)}
          aria-label="Show touch controls"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-slate-300 shadow hover:border-amber-300/60 hover:text-white"
        >
          <Gamepad2 className="h-3.5 w-3.5 text-amber-300" />
          <Eye className="h-3 w-3" />
          <span>Show Pad</span>
        </button>
      </div>
    );
  }

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="safe-landscape-x pointer-events-none flex w-full touch-none items-end justify-between gap-2 pb-0.5 select-none sm:pb-2"
    >
      {/* Left: Translucent Multi-Touch Virtual Analog Thumbstick */}
      <div className="pointer-events-none flex flex-col items-start gap-1 [@media(max-height:460px)]:flex-row-reverse [@media(max-height:460px)]:items-end [@media(max-height:460px)]:gap-1.5">
        <button
          type="button"
          onClick={() => {
            resetAll();
            setPadVisible(false);
          }}
          aria-label="Hide touch controls"
          className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-white/15 bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white [@media(max-height:460px)]:px-1.5 [@media(max-height:460px)]:text-[9px]"
        >
          <EyeOff className="h-3 w-3" />
          <span className="[@media(max-height:460px)]:hidden">Hide Pad</span>
        </button>
        <div
          ref={stickRef}
          role="application"
          aria-label="Virtual analog thumbstick"
          onContextMenu={(e) => e.preventDefault()}
          onTouchStart={(e) => {
            if (
              stickTouchId.current !== null &&
              !hasTouchId(e.touches, stickTouchId.current)
            ) {
              resetStick();
            }
            if (stickTouchId.current === null && e.changedTouches.length > 0) {
              const t = e.changedTouches[0];
              stickTouchId.current = t.identifier;
              stickPointerType.current = 'touch';
              stickActiveRef.current = true;
              setStickActive(true);
              updateStick(t.clientX, t.clientY);
            }
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (
              stickPointerId.current !== null &&
              stickPointerId.current !== e.pointerId &&
              !(e.pointerType === 'mouse' && stickPointerType.current === 'mouse')
            ) {
              return;
            }
            stickPointerId.current = e.pointerId;
            stickPointerType.current = e.pointerType;
            stickActiveRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Window listeners still track and release even if capture is rejected
            }
            setStickActive(true);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (stickPointerId.current !== e.pointerId) return;
            e.preventDefault();
            if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
              resetStick();
              return;
            }
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (stickPointerId.current !== e.pointerId) return;
            e.preventDefault();
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (stickPointerId.current !== e.pointerId) return;
            resetStick();
          }}
          onLostPointerCapture={(e) => {
            if (stickPointerId.current !== e.pointerId) return;
            resetStick();
          }}
          className={`pointer-events-auto relative flex h-28 w-28 shrink-0 touch-none items-center justify-center rounded-full border-2 transition-colors sm:h-36 sm:w-36 [@media(max-height:460px)]:h-22 [@media(max-height:460px)]:w-22 [@media(max-height:360px)]:h-19 [@media(max-height:360px)]:w-19 ${
            isCrouching
              ? 'border-rose-400/80 bg-slate-950/75'
              : stickActive
              ? 'border-amber-300/80 bg-slate-950/70'
              : 'border-white/25 bg-slate-950/48'
          }`}
        >
          {/* Cardinal directional indicators */}
          <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-white/35" />
          <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-white/35" />
          <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-white/35" />
          <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-white/35" />

          {/* Analog Stick Puck */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-lg sm:h-14 sm:w-14 [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9 [@media(max-height:360px)]:h-8 [@media(max-height:360px)]:w-8 ${
              stickActive
                ? 'border-amber-200 bg-amber-400 text-slate-950 transition-colors'
                : 'border-white/40 bg-slate-800/85 text-white transition-[transform,background-color,border-color] duration-100 ease-out'
            }`}
          >
            <div className="h-3 w-3 rounded-full bg-current opacity-65 sm:h-3.5 sm:w-3.5" />
          </div>
        </div>
      </div>

      {/* Right: Ergonomic Thumb Cluster (KICK, PUNCH, JUMP) */}
      <div className="pointer-events-auto flex touch-none items-end gap-1.5 sm:gap-3">
        {/* KICK Button */}
        <button
          type="button"
          aria-label="Kick"
          onContextMenu={(e) => e.preventDefault()}
          onTouchStart={(e) => {
            if (
              kickTouchId.current !== null &&
              !hasTouchId(e.touches, kickTouchId.current)
            ) {
              resetKick();
            }
            if (kickTouchId.current === null && e.changedTouches.length > 0) {
              kickTouchId.current = e.changedTouches[0].identifier;
              kickPointerType.current = 'touch';
            }
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (
              kickPointerId.current !== null &&
              kickPointerId.current !== e.pointerId &&
              !(e.pointerType === 'mouse' && kickPointerType.current === 'mouse')
            ) {
              return;
            }
            kickPointerId.current = e.pointerId;
            kickPointerType.current = e.pointerType;
            kickActiveRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore capture error
            }
            setKickActive(true);
            onKickRef.current(true);
          }}
          onPointerUp={(e) => {
            if (kickPointerId.current !== e.pointerId) return;
            e.preventDefault();
            resetKick();
          }}
          onPointerCancel={(e) => {
            if (kickPointerId.current !== e.pointerId) return;
            resetKick();
          }}
          onLostPointerCapture={(e) => {
            if (kickPointerId.current !== e.pointerId) return;
            resetKick();
          }}
          className={`flex h-15 w-15 shrink-0 touch-none flex-col items-center justify-center rounded-full border-2 shadow-xl transition-transform active:scale-95 sm:h-[72px] sm:w-[72px] [@media(max-height:460px)]:h-12 [@media(max-height:460px)]:w-12 [@media(max-height:360px)]:h-11 [@media(max-height:360px)]:w-11 ${
            kickActive
              ? 'scale-95 border-rose-200 bg-rose-500 text-white'
              : 'border-rose-400/70 bg-slate-950/65 text-rose-300'
          }`}
        >
          <Footprints className="h-4 w-4 sm:h-5 sm:w-5 [@media(max-height:460px)]:h-3.5 [@media(max-height:460px)]:w-3.5" />
          <span className="mt-0.5 text-[10px] font-extrabold tracking-wide uppercase [@media(max-height:460px)]:text-[8px]">Kick</span>
        </button>

        {/* PUNCH Button (Hold to Charge in Game 1, Jab/Cross in Game 2) */}
        <button
          type="button"
          aria-label="Punch"
          onContextMenu={(e) => e.preventDefault()}
          onTouchStart={(e) => {
            if (
              punchTouchId.current !== null &&
              !hasTouchId(e.touches, punchTouchId.current)
            ) {
              resetPunch();
            }
            if (punchTouchId.current === null && e.changedTouches.length > 0) {
              punchTouchId.current = e.changedTouches[0].identifier;
              punchPointerType.current = 'touch';
            }
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (
              punchPointerId.current !== null &&
              punchPointerId.current !== e.pointerId &&
              !(e.pointerType === 'mouse' && punchPointerType.current === 'mouse')
            ) {
              return;
            }
            punchPointerId.current = e.pointerId;
            punchPointerType.current = e.pointerType;
            punchActiveRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore capture error
            }
            setPunchActive(true);
            onPunchRef.current(true);
          }}
          onPointerUp={(e) => {
            if (punchPointerId.current !== e.pointerId) return;
            e.preventDefault();
            resetPunch();
          }}
          onPointerCancel={(e) => {
            if (punchPointerId.current !== e.pointerId) return;
            resetPunch();
          }}
          onLostPointerCapture={(e) => {
            if (punchPointerId.current !== e.pointerId) return;
            resetPunch();
          }}
          className={`relative mb-2 flex h-16 w-16 shrink-0 touch-none flex-col items-center justify-center rounded-full border-2 shadow-xl transition-transform active:scale-95 sm:mb-3 sm:h-[76px] sm:w-[76px] [@media(max-height:460px)]:mb-1 [@media(max-height:460px)]:h-12 [@media(max-height:460px)]:w-12 [@media(max-height:360px)]:mb-0 [@media(max-height:360px)]:h-11 [@media(max-height:360px)]:w-11 ${
            punchActive
              ? 'scale-95 border-amber-200 bg-amber-400 text-slate-950'
              : 'border-amber-300/70 bg-slate-950/65 text-amber-300'
          }`}
        >
          {punchCharge > 0.02 && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 70 70"
            >
              <circle
                cx="35"
                cy="35"
                r="30"
                fill="none"
                stroke={punchCharge >= 1 ? '#fef08a' : '#f59e0b'}
                strokeWidth="4"
                strokeDasharray={chargeCircumference}
                strokeDashoffset={chargeDashOffset}
                strokeLinecap="round"
              />
            </svg>
          )}
          <Zap className="h-4 w-4 sm:h-5 sm:w-5 [@media(max-height:460px)]:h-3.5 [@media(max-height:460px)]:w-3.5" />
          <span className="mt-0.5 text-[10px] font-extrabold tracking-wide uppercase [@media(max-height:460px)]:text-[8px]">Punch</span>
        </button>

        {/* JUMP / GLIDE Button */}
        <button
          type="button"
          aria-label="Jump or Glide"
          onContextMenu={(e) => e.preventDefault()}
          onTouchStart={(e) => {
            if (
              jumpTouchId.current !== null &&
              !hasTouchId(e.touches, jumpTouchId.current)
            ) {
              resetJump();
            }
            if (jumpTouchId.current === null && e.changedTouches.length > 0) {
              jumpTouchId.current = e.changedTouches[0].identifier;
              jumpPointerType.current = 'touch';
            }
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (
              jumpPointerId.current !== null &&
              jumpPointerId.current !== e.pointerId &&
              !(e.pointerType === 'mouse' && jumpPointerType.current === 'mouse')
            ) {
              return;
            }
            jumpPointerId.current = e.pointerId;
            jumpPointerType.current = e.pointerType;
            jumpActiveRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore capture error
            }
            setJumpActive(true);
            onJumpRef.current(true);
          }}
          onPointerUp={(e) => {
            if (jumpPointerId.current !== e.pointerId) return;
            e.preventDefault();
            resetJump();
          }}
          onPointerCancel={(e) => {
            if (jumpPointerId.current !== e.pointerId) return;
            resetJump();
          }}
          onLostPointerCapture={(e) => {
            if (jumpPointerId.current !== e.pointerId) return;
            resetJump();
          }}
          className={`mb-4 flex h-17 w-17 shrink-0 touch-none flex-col items-center justify-center rounded-full border-2 shadow-xl transition-transform active:scale-95 sm:mb-6 sm:h-20 sm:w-20 [@media(max-height:460px)]:mb-2 [@media(max-height:460px)]:h-12 [@media(max-height:460px)]:w-12 [@media(max-height:360px)]:mb-0.5 [@media(max-height:360px)]:h-11 [@media(max-height:360px)]:w-11 ${
            isGliding
              ? 'scale-95 border-cyan-100 bg-cyan-400 text-slate-950'
              : jumpActive
              ? 'scale-95 border-cyan-200 bg-cyan-500 text-slate-950'
              : 'border-cyan-300/70 bg-slate-950/65 text-cyan-200'
          }`}
        >
          <Wind className="h-4 w-4 sm:h-5 sm:w-5 [@media(max-height:460px)]:h-3.5 [@media(max-height:460px)]:w-3.5" />
          <span className="mt-0.5 text-[10px] font-extrabold tracking-wide uppercase [@media(max-height:460px)]:text-[8px]">
            {isGliding ? 'Glide' : 'Jump'}
          </span>
        </button>
      </div>
    </div>
  );
};
