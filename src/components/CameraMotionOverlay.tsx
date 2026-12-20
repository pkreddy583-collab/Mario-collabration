import React, { useEffect, useRef, useState } from 'react';
import { Camera, Crosshair, Gamepad2, Maximize2, Minimize2, Users } from 'lucide-react';
import { MotionTracker, type TrackerStatus } from '../controls/MotionTracker';
import type { MotionInputFrame } from '../games/types';

interface CameraMotionOverlayProps {
  maxPoses: 1 | 2 | 3 | 4;
  onMotionFrame: (frame: MotionInputFrame) => void;
  onFallbackToTouch: () => void;
}

const BADGE_CLASSES = [
  'text-cyan-300',
  'text-rose-300',
  'text-emerald-300',
  'text-amber-300',
];

export const CameraMotionOverlay: React.FC<CameraMotionOverlayProps> = ({
  maxPoses,
  onMotionFrame,
  onFallbackToTouch,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackerRef = useRef<MotionTracker | null>(null);
  const onFrameRef = useRef(onMotionFrame);
  onFrameRef.current = onMotionFrame;

  const [status, setStatus] = useState<TrackerStatus>('initializing');
  const [statusMsg, setStatusMsg] = useState<string>('Starting front camera...');
  const [playerLabels, setPlayerLabels] = useState<(string | null)[]>([null, null, null, null]);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const tracker = new MotionTracker(
      canvas,
      maxPoses,
      (frame) => {
        const nextLabels = frame.players.map((p) => p.gestureLabel);
        setPlayerLabels((prev) => {
          if (
            prev.length === nextLabels.length &&
            prev.every((v, idx) => v === nextLabels[idx])
          ) {
            return prev;
          }
          return nextLabels;
        });
        onFrameRef.current(frame);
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
    trackerRef.current?.setMaxPoses(maxPoses);
  }, [maxPoses]);

  const previewWidth = maxPoses === 4 ? 220 : maxPoses === 3 ? 208 : maxPoses === 2 ? 196 : 168;
  const previewHeight = Math.round(previewWidth * 0.68);

  return (
    <div
      data-motion-ignore="true"
      className="pointer-events-auto fixed right-2 bottom-2 z-25 overflow-hidden rounded-xl border border-cyan-400/40 bg-slate-950/92 shadow-2xl sm:right-3 sm:bottom-3 [@media(max-height:480px)]:w-[138px]"
      style={{ maxWidth: minimized ? '156px' : `${previewWidth + 4}px` }}
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-1.5 border-b border-white/10 px-2 py-1 text-[10px] sm:px-2.5 sm:py-1.5 sm:text-[11px]">
        <div className="flex items-center gap-1 font-semibold text-cyan-300">
          {maxPoses > 1 ? <Users className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
          <span>{maxPoses > 1 ? `${maxPoses}P Cam` : 'Motion Cam'}</span>
        </div>
        <div className="flex items-center gap-0.5">
          {status === 'running' && (
            <button
              type="button"
              onClick={() => trackerRef.current?.calibrate()}
              title="Recalibrate standing posture"
              aria-label="Recalibrate posture"
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? 'Expand skeleton preview' : 'Minimize skeleton preview'}
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            {minimized ? (
              <Maximize2 className="h-3.5 w-3.5" />
            ) : (
              <Minimize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Skeleton Preview Viewport */}
      <div className={minimized ? 'hidden' : 'relative'}>
        <canvas
          ref={canvasRef}
          width={previewWidth}
          height={previewHeight}
          className="block w-full bg-slate-900"
          style={{ aspectRatio: `${previewWidth} / ${previewHeight}` }}
        />

        {status === 'running' && (
          <div className="pointer-events-none absolute right-1 bottom-1 left-1 flex flex-wrap gap-1">
            {playerLabels.slice(0, maxPoses).map((lbl, idx) =>
              lbl ? (
                <span
                  key={idx}
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${
                    lbl.includes('FIST')
                      ? 'bg-amber-400 text-slate-950'
                      : `bg-slate-950/90 ${BADGE_CLASSES[idx % BADGE_CLASSES.length]}`
                  }`}
                >
                  {maxPoses > 1 ? `P${idx + 1}:${lbl}` : lbl}
                </span>
              ) : null
            )}
          </div>
        )}

        {status === 'initializing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 p-3 text-center text-[11px] text-slate-200">
            <span>{statusMsg}</span>
          </div>
        )}

        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/95 p-3 text-center">
            <p className="text-[11px] leading-snug text-rose-300">{statusMsg}</p>
            <button
              type="button"
              onClick={onFallbackToTouch}
              className="mt-2 inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
            >
              <Gamepad2 className="h-3 w-3" />
              <span>Use Touch Dongle</span>
            </button>
          </div>
        )}
      </div>

      {minimized && (
        <div className="px-2.5 py-1 text-[11px] text-slate-300">
          {status === 'error' ? (
            <button
              type="button"
              onClick={onFallbackToTouch}
              className="font-semibold text-amber-300 underline"
            >
              Switch to Touch
            </button>
          ) : (
            <span>{playerLabels[0] ?? `${maxPoses}P Tracking Active`}</span>
          )}
        </div>
      )}
    </div>
  );
};
