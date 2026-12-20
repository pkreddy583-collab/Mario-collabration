import {
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import type { MotionInputFrame, PlayerMotionState } from '../games/types';

export type TrackerStatus = 'initializing' | 'running' | 'error';

const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const POSE_CONNECTIONS: [number, number][] = [
  [11, 12], // shoulders
  [11, 13],
  [13, 15], // left arm
  [12, 14],
  [14, 16], // right arm
  [11, 23],
  [12, 24], // torso
  [23, 24], // hips
  [23, 25],
  [25, 27], // left leg
  [24, 26],
  [26, 28], // right leg
];

const SLOT_COLORS = ['#22d3ee', '#f43f5e', '#34d399', '#fbbf24'];

interface PoseSlotState {
  baselineAnchorX: number;
  baselineNoseY: number;
  baselineShoulderY: number;
  baselineHipY: number;
  baselineShoulderWidth: number;
  baselineHeadRoll: number;
  calibrated: boolean;
  calibrationSamples: number;
  smoothCursorX: number;
  smoothCursorY: number;
  prevShoulderY: number;
  prevLeftWristX: number;
  prevLeftWristY: number;
  prevLeftWristZ: number;
  prevRightWristX: number;
  prevRightWristY: number;
  prevRightWristZ: number;
  prevLeftKneeY: number;
  prevRightKneeY: number;
  prevLeftAnkleY: number;
  prevRightAnkleY: number;
  prevHipY: number;
  prevNoseY: number;
  hipHistory: number[];
  shHistory: number[];
  noseHistory: number[];
  prevFrameMs: number;
  fakeRunEnergy: number;
  smoothSpeed: number;
  lastTrackedX: number;
  lastTrackedY: number;
  lastVelX: number;
  lastSeenMs: number;
  torsoRgb: [number, number, number] | null;
  stickyFacingDir: -1 | 1;
  lastPunchMs: number;
  lastKickMs: number;
  lastRadarMs: number;
  lastFistMs: number;
  lastJumpMs: number;
  prevJumpActive: boolean;
  jumpLatchUntilMs: number;
  fireLatchUntilMs: number;
  labelUntilMs: number;
  currentLabel: string | null;
}

function createSlotState(): PoseSlotState {
  return {
    baselineAnchorX: 0.5,
    baselineNoseY: 0.42,
    baselineShoulderY: 0.46,
    baselineHipY: 0.72,
    baselineShoulderWidth: 0.2,
    baselineHeadRoll: 0,
    calibrated: false,
    calibrationSamples: 0,
    smoothCursorX: 0.5,
    smoothCursorY: 0.5,
    prevShoulderY: 0.46,
    prevLeftWristX: 0.5,
    prevLeftWristY: 0.5,
    prevLeftWristZ: 0,
    prevRightWristX: 0.5,
    prevRightWristY: 0.5,
    prevRightWristZ: 0,
    prevLeftKneeY: 0.8,
    prevRightKneeY: 0.8,
    prevLeftAnkleY: 0.92,
    prevRightAnkleY: 0.92,
    prevHipY: 0.72,
    prevNoseY: 0.42,
    hipHistory: [],
    shHistory: [],
    noseHistory: [],
    prevFrameMs: 0,
    fakeRunEnergy: 0,
    smoothSpeed: 0,
    lastTrackedX: -1,
    lastTrackedY: 0.5,
    lastVelX: 0,
    lastSeenMs: 0,
    torsoRgb: null,
    stickyFacingDir: 1,
    lastPunchMs: 0,
    lastKickMs: 0,
    lastRadarMs: 0,
    lastFistMs: 0,
    lastJumpMs: 0,
    prevJumpActive: false,
    jumpLatchUntilMs: 0,
    fireLatchUntilMs: 0,
    labelUntilMs: 0,
    currentLabel: null,
  };
}

function emptyPlayerState(label: string | null = null): PlayerMotionState {
  return {
    hasPose: false,
    moveX: 0,
    moveY: 0,
    aimDirX: 0,
    facingDir: 1,
    cursorX: 0.5,
    cursorY: 0.5,
    fistHeld: false,
    fireHeld: false,
    punchTriggered: false,
    kickTriggered: false,
    jumpTriggered: false,
    jumpHeld: false,
    crouchHeld: false,
    radarTriggered: false,
    fakeRunning: false,
    fakeRunSpeed: 0,
    gestureLabel: label,
  };
}

function getMirroredAnchorX(lm: NormalizedLandmark[]): number {
  const lHip = lm[23];
  const rHip = lm[24];
  const lSh = lm[11];
  const rSh = lm[12];
  const nose = lm[0];
  const hipsOk = (lHip?.visibility ?? 0) > 0.35 && (rHip?.visibility ?? 0) > 0.35;
  const shOk = (lSh?.visibility ?? 0) > 0.3 && (rSh?.visibility ?? 0) > 0.3;
  const rawX = hipsOk
    ? (lHip.x + rHip.x) * 0.5
    : shOk
    ? (lSh.x + rSh.x) * 0.5
    : nose?.x ?? 0.5;
  return 1 - rawX;
}

/**
 * Detect whether a 21-point MediaPipe hand skeleton is formed into a closed fist.
 * Uses both wrist-relative curl ratios AND palm-center compactness so front-facing
 * and small kid fists trigger reliably at any camera angle!
 */
function isHandClosedFist(hand: NormalizedLandmark[]): boolean {
  if (!hand || hand.length < 21) return false;
  const wrist = hand[0];
  const iMcp = hand[5];
  const mMcp = hand[9];
  const rMcp = hand[13];
  const pMcp = hand[17];
  if (!wrist || !iMcp || !mMcp || !rMcp || !pMcp) return false;

  const palmX = (wrist.x + iMcp.x + mMcp.x + rMcp.x + pMcp.x) / 5;
  const palmY = (wrist.y + iMcp.y + mMcp.y + rMcp.y + pMcp.y) / 5;
  const palmSize = Math.max(0.025, Math.hypot(mMcp.x - wrist.x, mMcp.y - wrist.y));

  // [tip, pip, mcp] for index, middle, ring, pinky
  const fingerTriplets: [number, number, number][] = [
    [8, 6, 5],
    [12, 10, 9],
    [16, 14, 13],
    [20, 18, 17],
  ];

  let curled = 0;
  let compactCount = 0;
  for (const [tipIdx, pipIdx, mcpIdx] of fingerTriplets) {
    const tip = hand[tipIdx];
    const pip = hand[pipIdx];
    const mcp = hand[mcpIdx];
    if (!tip || !pip || !mcp) continue;

    const dTipWrist = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
    const dPipWrist = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);
    const dTipMcp = Math.hypot(tip.x - mcp.x, tip.y - mcp.y);
    const dPipMcp = Math.hypot(pip.x - mcp.x, pip.y - mcp.y);
    const dTipPalm = Math.hypot(tip.x - palmX, tip.y - palmY);

    if (dTipWrist < dPipWrist * 1.24 || dTipMcp < dPipMcp * 1.22) {
      curled++;
    }
    if (dTipPalm < palmSize * 1.12) {
      compactCount++;
    }
  }

  // Thumb tuck check (tip near palm center or index MCP)
  const thumbTip = hand[4];
  const thumbTucked =
    Boolean(thumbTip) &&
    (Math.hypot(thumbTip.x - palmX, thumbTip.y - palmY) < palmSize * 1.08 ||
      Math.hypot(thumbTip.x - iMcp.x, thumbTip.y - iMcp.y) < palmSize * 0.72);

  return curled >= 3 || compactCount >= 3 || (curled >= 2 && compactCount >= 2 && thumbTucked);
}

export class MotionTracker {
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stream: MediaStream | null = null;
  private landmarker: PoseLandmarker | null = null;
  private handLandmarker: HandLandmarker | null = null;
  private disposed = false;
  private rafId = 0;
  private maxPoses: 1 | 2 | 3 | 4 = 1;

  private onFrame: (frame: MotionInputFrame) => void;
  private onStatus: (status: TrackerStatus, message?: string) => void;

  private slotStates: PoseSlotState[] = [
    createSlotState(),
    createSlotState(),
    createSlotState(),
    createSlotState(),
  ];
  private lastVideoTime = -1;
  private lastDetectMs = 0;
  private updatingOptions = false;
  private frameIndex = 0;
  private sampleCanvas: HTMLCanvasElement | null = null;
  private sampleCtx: CanvasRenderingContext2D | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    maxPoses: 1 | 2 | 3 | 4,
    onFrame: (frame: MotionInputFrame) => void,
    onStatus: (status: TrackerStatus, message?: string) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas preview context is unavailable.');
    }
    this.ctx = ctx;
    this.maxPoses = maxPoses;
    this.onFrame = onFrame;
    this.onStatus = onStatus;
  }

  public setMaxPoses(poses: 1 | 2 | 3 | 4): void {
    if (this.maxPoses === poses) return;
    this.maxPoses = poses;
    this.calibrate();
    if (this.landmarker && !this.disposed) {
      this.updatingOptions = true;
      void this.landmarker
        .setOptions({ numPoses: poses })
        .catch(() => {
          // Ignore transient MediaPipe option update errors
        })
        .finally(() => {
          this.updatingOptions = false;
        });
    }
  }

  public calibrate(): void {
    const now = performance.now();
    this.slotStates.forEach((s) => {
      s.calibrated = false;
      s.calibrationSamples = 0;
      s.baselineAnchorX = 0;
      s.baselineNoseY = 0;
      s.baselineShoulderY = 0;
      s.baselineHipY = 0;
      s.baselineShoulderWidth = 0;
      s.baselineHeadRoll = 0;
      s.prevFrameMs = 0;
      s.hipHistory = [];
      s.shHistory = [];
      s.noseHistory = [];
      s.fakeRunEnergy = 0;
      s.smoothSpeed = 0;
      s.lastTrackedX = -1;
      s.lastTrackedY = 0.5;
      s.lastVelX = 0;
      s.lastSeenMs = 0;
      s.torsoRgb = null;
      s.lastFistMs = 0;
      s.lastJumpMs = 0;
      s.prevJumpActive = false;
      s.currentLabel = 'CALIBRATED';
      s.labelUntilMs = now + 900;
    });
  }

  private prepareTorsoSampleFrame(video: HTMLVideoElement): boolean {
    if (!this.sampleCanvas) {
      this.sampleCanvas = document.createElement('canvas');
      this.sampleCanvas.width = 48;
      this.sampleCanvas.height = 36;
      this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    }
    const sc = this.sampleCtx;
    if (!sc) return false;
    try {
      sc.drawImage(video, 0, 0, 48, 36);
      return true;
    } catch {
      return false;
    }
  }

  private sampleTorsoColor(lm: NormalizedLandmark[]): [number, number, number] | null {
    const sc = this.sampleCtx;
    const ls = lm[11];
    const rs = lm[12];
    const lh = lm[23];
    const rh = lm[24];
    if (!sc || !ls || !rs) return null;
    try {
      const cx =
        lh && rh && (lh.visibility ?? 0) > 0.3 && (rh.visibility ?? 0) > 0.3
          ? (ls.x + rs.x + lh.x + rh.x) * 0.25
          : (ls.x + rs.x) * 0.5;
      const cy =
        lh && rh && (lh.visibility ?? 0) > 0.3 && (rh.visibility ?? 0) > 0.3
          ? (ls.y + rs.y + lh.y + rh.y) * 0.25
          : (ls.y + rs.y) * 0.5 + 0.1;
      const px = Math.max(2, Math.min(45, Math.round(cx * 48)));
      const py = Math.max(2, Math.min(33, Math.round(cy * 36)));
      const data = sc.getImageData(px - 2, py - 2, 5, 5).data;
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        n++;
      }
      if (n === 0) return null;
      return [r / n, g / n, b / n];
    } catch {
      return null;
    }
  }

  private setSlotLabel(slot: PoseSlotState, label: string, durationMs = 650): void {
    slot.currentLabel = label;
    slot.labelUntilMs = performance.now() + durationMs;
  }

  public async start(): Promise<void> {
    this.onStatus('initializing', 'Starting camera & MediaPipe Pose + Fist...');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access is not supported on this browser.');
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });

      if (this.disposed) {
        this.stopStream();
        return;
      }

      const video = document.createElement('video');
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      video.srcObject = this.stream;
      await video.play();
      if (this.disposed) {
        this.stopStream();
        return;
      }
      this.video = video;

      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      if (this.disposed) {
        this.stopStream();
        return;
      }

      let delegate: 'GPU' | 'CPU' = 'GPU';
      try {
        this.landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: POSE_MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: this.maxPoses,
          minPoseDetectionConfidence: 0.28,
          minPosePresenceConfidence: 0.28,
          minTrackingConfidence: 0.28,
        });
      } catch {
        if (this.disposed) {
          this.stopStream();
          return;
        }
        delegate = 'CPU';
        this.landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: POSE_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: this.maxPoses,
          minPoseDetectionConfidence: 0.28,
          minPosePresenceConfidence: 0.28,
          minTrackingConfidence: 0.28,
        });
      }

      if (this.disposed) {
        try {
          this.landmarker?.close();
        } catch {
          // Ignore close error on teardown
        }
        this.landmarker = null;
        this.stopStream();
        return;
      }

      // Initialize HandLandmarker for true closed-fist detection (non-blocking fallback if unsupported)
      try {
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: HAND_MODEL_URL,
            delegate,
          },
          runningMode: 'VIDEO',
          numHands: 4,
          minHandDetectionConfidence: 0.3,
          minHandPresenceConfidence: 0.3,
          minTrackingConfidence: 0.3,
        });
      } catch {
        this.handLandmarker = null;
      }

      if (this.disposed) {
        try {
          this.landmarker?.close();
        } catch {
          // Ignore close error on teardown
        }
        this.landmarker = null;
        try {
          this.handLandmarker?.close();
        } catch {
          // Ignore close error on teardown
        }
        this.handLandmarker = null;
        this.stopStream();
        return;
      }

      this.onStatus('running');
      this.loop();
    } catch (err) {
      if (this.disposed) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to access front camera. Check Safari camera permissions.';
      this.onStatus('error', msg);
    }
  }

  private lastFistDetected = false;
  private lastHands: NormalizedLandmark[][] = [];

  private loop = (): void => {
    if (this.disposed) return;

    const video = this.video;
    const landmarker = this.landmarker;
    if (
      video &&
      landmarker &&
      !this.updatingOptions &&
      video.readyState >= 2 &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      const nowMs = performance.now();
      const detectTs = Math.max(this.lastDetectMs + 1, Math.floor(nowMs));
      let poses: NormalizedLandmark[][] = [];

      if (video.currentTime !== this.lastVideoTime) {
        this.lastVideoTime = video.currentTime;
        this.lastDetectMs = detectTs;
        this.frameIndex++;

        try {
          const result = landmarker.detectForVideo(video, detectTs);
          if (result?.landmarks && result.landmarks.length > 0) {
            poses = [...result.landmarks];
          }
        } catch {
          poses = [];
        }

        // Run HandLandmarker for closed-fist detection
        if (this.handLandmarker) {
          try {
            const handRes = this.handLandmarker.detectForVideo(video, detectTs);
            this.lastHands = handRes?.landmarks ?? [];
            this.lastFistDetected = this.lastHands.some((h) => isHandClosedFist(h));
          } catch {
            this.lastHands = [];
            this.lastFistDetected = false;
          }
        }
      }

      // Persistent Free-Roam Identity Tracking:
      // Once a kid is recognized as P1..P4, they KEEP their character even when walking across
      // each other or changing places anywhere in front of the camera!
      const sampleReady = poses.length > 0 && this.prepareTorsoSampleFrame(video);
      const rawPoses = poses.map((lm) => {
        const anchorX = getMirroredAnchorX(lm);
        const lSh = lm[11];
        const rSh = lm[12];
        const anchorY = lSh && rSh ? (lSh.y + rSh.y) * 0.5 : lm[0]?.y ?? 0.5;
        const shW = lSh && rSh ? Math.hypot(lSh.x - rSh.x, lSh.y - rSh.y) : 0.16;
        const rgb = sampleReady ? this.sampleTorsoColor(lm) : null;
        return { lm, anchorX, anchorY, shW, rgb };
      });

      const assignedPoses: Array<{ lm: NormalizedLandmark[]; anchorX: number } | null> = Array(
        this.maxPoses
      ).fill(null);

      if (this.maxPoses === 1) {
        if (rawPoses[0]) {
          const st = this.slotStates[0];
          const prevX = st.lastTrackedX >= 0 ? st.lastTrackedX : rawPoses[0].anchorX;
          st.lastVelX = st.lastVelX * 0.6 + (rawPoses[0].anchorX - prevX) * 0.4;
          st.lastTrackedX = rawPoses[0].anchorX;
          st.lastTrackedY = rawPoses[0].anchorY;
          st.lastSeenMs = nowMs;
          if (rawPoses[0].rgb) {
            st.torsoRgb = st.torsoRgb
              ? [
                  st.torsoRgb[0] * 0.85 + rawPoses[0].rgb[0] * 0.15,
                  st.torsoRgb[1] * 0.85 + rawPoses[0].rgb[1] * 0.15,
                  st.torsoRgb[2] * 0.85 + rawPoses[0].rgb[2] * 0.15,
                ]
              : rawPoses[0].rgb;
          }
          assignedPoses[0] = { lm: rawPoses[0].lm, anchorX: rawPoses[0].anchorX };
        }
      } else {
        const usedSlot = Array(this.maxPoses).fill(false);
        const usedPose = Array(rawPoses.length).fill(false);
        const candidates: Array<{ poseIdx: number; slotIdx: number; cost: number }> = [];

        for (let pi = 0; pi < rawPoses.length; pi++) {
          const p = rawPoses[pi];
          for (let si = 0; si < this.maxPoses; si++) {
            const st = this.slotStates[si];
            const activeMemory = st.lastSeenMs > 0 && nowMs - st.lastSeenMs < 6500 && st.lastTrackedX >= 0;
            if (!activeMemory) continue;
            // Capped velocity prediction so a brief flicker never jumps across the room!
            const ageSec = Math.min(0.35, (nowMs - st.lastSeenMs) * 0.001);
            const predDelta = Math.max(-0.08, Math.min(0.08, st.lastVelX * ageSec * 5));
            const predX = Math.max(0.05, Math.min(0.95, st.lastTrackedX + predDelta));
            const posDist = Math.hypot(p.anchorX - predX, (p.anchorY - st.lastTrackedY) * 0.7);
            let colorDist = 0;
            if (p.rgb && st.torsoRgb) {
              colorDist =
                Math.hypot(
                  p.rgb[0] - st.torsoRgb[0],
                  p.rgb[1] - st.torsoRgb[1],
                  p.rgb[2] - st.torsoRgb[2]
                ) / 442;
            }
            const scaleDist = st.calibrated
              ? Math.abs(p.shW - st.baselineShoulderWidth) * 1.4
              : 0;
            // Position leads (1.25) with shirt color (0.65) and body scale (0.40) preventing swaps!
            const cost = posDist * 1.25 + colorDist * 0.65 + scaleDist * 0.40;
            candidates.push({ poseIdx: pi, slotIdx: si, cost });
          }
        }
        candidates.sort((a, b) => a.cost - b.cost);
        for (const c of candidates) {
          if (usedPose[c.poseIdx] || usedSlot[c.slotIdx]) continue;
          if (c.cost > 0.95) continue;
          const p = rawPoses[c.poseIdx];
          const st = this.slotStates[c.slotIdx];
          st.lastVelX = st.lastVelX * 0.55 + (p.anchorX - st.lastTrackedX) * 0.45;
          st.lastTrackedX = st.lastTrackedX * 0.35 + p.anchorX * 0.65;
          st.lastTrackedY = st.lastTrackedY * 0.35 + p.anchorY * 0.65;
          st.lastSeenMs = nowMs;
          if (p.rgb) {
            st.torsoRgb = st.torsoRgb
              ? [
                  st.torsoRgb[0] * 0.88 + p.rgb[0] * 0.12,
                  st.torsoRgb[1] * 0.88 + p.rgb[1] * 0.12,
                  st.torsoRgb[2] * 0.88 + p.rgb[2] * 0.12,
                ]
              : p.rgb;
          }
          assignedPoses[c.slotIdx] = { lm: p.lm, anchorX: p.anchorX };
          usedPose[c.poseIdx] = true;
          usedSlot[c.slotIdx] = true;
        }
        // Assign newly arriving kids to any open slot (left-to-right initial order, then locked forever!)
        const openPoses = rawPoses
          .map((p, idx) => ({ p, idx }))
          .filter((x) => !usedPose[x.idx])
          .sort((a, b) => a.p.anchorX - b.p.anchorX);
        for (const { p, idx } of openPoses) {
          let freeSlot = -1;
          for (let si = 0; si < this.maxPoses; si++) {
            if (!usedSlot[si]) {
              freeSlot = si;
              break;
            }
          }
          if (freeSlot >= 0) {
            const st = this.slotStates[freeSlot];
            st.lastTrackedX = p.anchorX;
            st.lastTrackedY = p.anchorY;
            st.lastVelX = 0;
            st.lastSeenMs = nowMs;
            st.baselineAnchorX = p.anchorX;
            if (p.rgb) st.torsoRgb = p.rgb;
            assignedPoses[freeSlot] = { lm: p.lm, anchorX: p.anchorX };
            usedPose[idx] = true;
            usedSlot[freeSlot] = true;
          }
        }
      }

      // Match each detected hand (closed fist) to its closest assigned slot P1..P4
      const slotFist: boolean[] = [false, false, false, false];
      const slotHasHand: boolean[] = [false, false, false, false];
      for (const hand of this.lastHands) {
        const wrist = hand[0];
        if (!wrist) continue;
        const closed = isHandClosedFist(hand);
        if (this.maxPoses === 1) {
          slotHasHand[0] = true;
          if (closed) slotFist[0] = true;
          continue;
        }
        const mirroredHandX = 1 - wrist.x;
        let bestIdx = -1;
        let bestDist = Infinity;
        for (let i = 0; i < this.maxPoses; i++) {
          const ap = assignedPoses[i];
          const refX = ap ? ap.anchorX : (i + 0.5) / this.maxPoses;
          const d = Math.abs(refX - mirroredHandX);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        const maxHandDist = this.maxPoses === 4 ? 0.28 : this.maxPoses === 3 ? 0.34 : 0.42;
        if (bestIdx >= 0 && bestDist < maxHandDist) {
          slotHasHand[bestIdx] = true;
          if (closed) {
            slotFist[bestIdx] = true;
          }
        }
      }

      const players: PlayerMotionState[] = [];
      for (let i = 0; i < this.maxPoses; i++) {
        const entry = assignedPoses[i];
        if (entry) {
          const st = this.slotStates[i];
          st.lastTrackedX =
            st.lastTrackedX < 0 ? entry.anchorX : st.lastTrackedX * 0.65 + entry.anchorX * 0.35;
          st.lastSeenMs = nowMs;
          const laneCenter = (i + 0.5) / this.maxPoses;
          players.push(
            this.interpretPose(
              entry.lm,
              st,
              laneCenter,
              nowMs,
              slotFist[i],
              slotHasHand[i]
            )
          );
        } else {
          // Decay running speed softly on brief flicker while keeping sticky facing direction!
          const st = this.slotStates[i];
          st.fakeRunEnergy = Math.max(0, st.fakeRunEnergy - 0.08);
          st.smoothSpeed = Math.max(0, st.smoothSpeed - 0.12);
          const empty = emptyPlayerState(
            this.maxPoses === 1 ? 'STEP INTO VIEW' : `P${i + 1} WAIT`
          );
          empty.facingDir = st.stickyFacingDir;
          empty.aimDirX = st.stickyFacingDir;
          players.push(empty);
        }
      }

      try {
        this.drawPreview(video, assignedPoses, this.lastHands, this.lastFistDetected);
      } catch {
        // Ignore transient video frame draw errors
      }

      const p1 = players[0] ?? emptyPlayerState();
      this.onFrame({
        active: true,
        twoPlayerMode: this.maxPoses >= 2,
        maxPoses: this.maxPoses,
        ...p1,
        player2: players[1],
        players,
      });
    }

    if (!this.disposed) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  private interpretPose(
    lm: NormalizedLandmark[],
    slot: PoseSlotState,
    centerTargetX: number,
    nowMs: number,
    handModelFist: boolean,
    slotHasHandModel: boolean
  ): PlayerMotionState {
    const nose = lm[0];
    const lEye = lm[2];
    const rEye = lm[5];
    const lEar = lm[7];
    const rEar = lm[8];
    const lShoulder = lm[11];
    const rShoulder = lm[12];
    const lElbow = lm[13] ?? lShoulder;
    const rElbow = lm[14] ?? rShoulder;
    const lWrist = lm[15] ?? lElbow;
    const rWrist = lm[16] ?? rElbow;
    const lHip = lm[23] ?? lShoulder;
    const rHip = lm[24] ?? rShoulder;
    const lKnee = lm[25] ?? lHip;
    const rKnee = lm[26] ?? rHip;
    const lAnkle = lm[27] ?? lKnee;
    const rAnkle = lm[28] ?? rKnee;

    if (!lShoulder || !rShoulder || !lWrist || !rWrist || !lHip || !rHip || !lKnee || !rKnee || !lAnkle || !rAnkle) {
      return emptyPlayerState('STEP INTO VIEW');
    }

    const mirroredNoseX = 1 - (nose?.x ?? 0.5);
    const noseY = nose?.y ?? 0.42;
    const shOk = (lShoulder.visibility ?? 0) > 0.25 && (rShoulder.visibility ?? 0) > 0.25;
    const mirroredShoulderX = shOk ? 1 - (lShoulder.x + rShoulder.x) * 0.5 : mirroredNoseX;
    const upperAnchorX = mirroredNoseX * 0.5 + mirroredShoulderX * 0.5;
    const rawHeadRoll =
      lEye && rEye && (lEye.visibility ?? 0) > 0.3 && (rEye.visibility ?? 0) > 0.3
        ? rEye.y - lEye.y
        : lEar && rEar
        ? rEar.y - lEar.y
        : 0;

    const hipsVisible = (lHip.visibility ?? 0) > 0.4 && (rHip.visibility ?? 0) > 0.4;
    const kneesVisible = (lKnee.visibility ?? 0) > 0.5 || (rKnee.visibility ?? 0) > 0.5;
    const midShoulderY = (lShoulder.y + rShoulder.y) * 0.5;
    const midHipY = hipsVisible ? (lHip.y + rHip.y) * 0.5 : midShoulderY + 0.26;
    const shoulderWidth = Math.hypot(lShoulder.x - rShoulder.x, lShoulder.y - rShoulder.y);
    const seatedMode = !hipsVisible || !kneesVisible || midHipY - midShoulderY < 0.24;

    if (!slot.calibrated) {
      slot.baselineAnchorX += upperAnchorX;
      slot.baselineNoseY += noseY;
      slot.baselineShoulderY += midShoulderY;
      slot.baselineHipY += midHipY;
      slot.baselineShoulderWidth += shoulderWidth;
      slot.baselineHeadRoll += rawHeadRoll;
      slot.calibrationSamples++;
      if (slot.calibrationSamples >= 6) {
        const rawAvgX = slot.baselineAnchorX / slot.calibrationSamples;
        // Free-roam anchor: do NOT clamp players into narrow lane walls!
        slot.baselineAnchorX = Math.max(0.08, Math.min(0.92, rawAvgX));
        slot.baselineNoseY = Math.max(
          0.14,
          Math.min(0.76, slot.baselineNoseY / slot.calibrationSamples)
        );
        slot.baselineShoulderY /= slot.calibrationSamples;
        slot.baselineHipY /= slot.calibrationSamples;
        slot.baselineShoulderWidth = Math.max(
          0.045,
          slot.baselineShoulderWidth / slot.calibrationSamples
        );
        slot.baselineHeadRoll /= slot.calibrationSamples;
        slot.calibrated = true;
      }
      slot.prevShoulderY = midShoulderY;
      slot.prevLeftWristX = lWrist.x;
      slot.prevLeftWristY = lWrist.y;
      slot.prevLeftWristZ = lWrist.z;
      slot.prevRightWristX = rWrist.x;
      slot.prevRightWristY = rWrist.y;
      slot.prevRightWristZ = rWrist.z;
      slot.prevLeftKneeY = lKnee.y;
      slot.prevRightKneeY = rKnee.y;
      slot.prevLeftAnkleY = lAnkle.y;
      slot.prevRightAnkleY = rAnkle.y;
      slot.prevHipY = midHipY;
      slot.prevNoseY = noseY;
      slot.prevFrameMs = nowMs;
    }

    const dtSec =
      slot.prevFrameMs > 0 ? Math.min(0.12, Math.max(0.01, (nowMs - slot.prevFrameMs) * 0.001)) : 0.033;
    slot.prevFrameMs = nowMs;

    // Body-size normalization so a 4-year-old standing farther away gets the SAME responsiveness as an adult!
    const bodyScale = Math.max(0.55, Math.min(1.5, slot.baselineShoulderWidth / 0.16));

    // Face Cursor Aim (0..1 screen space) anchored gently to user's calibrated sitting/standing eye height
    const curOriginX = this.maxPoses === 1 ? slot.baselineAnchorX : centerTargetX;
    const targetCurX = Math.max(0.03, Math.min(0.97, 0.5 + (mirroredNoseX - curOriginX) * 2.2));
    const targetCurY = Math.max(
      0.04,
      Math.min(0.96, 0.5 + (noseY - slot.baselineNoseY) * 2.4)
    );
    slot.smoothCursorX += (targetCurX - slot.smoothCursorX) * 0.32;
    slot.smoothCursorY += (targetCurY - slot.smoothCursorY) * 0.32;

    // Gentle adaptive resting center ONLY when upright & calm — never eats a real lean or step!
    const bodyAnchorX =
      this.maxPoses === 1
        ? upperAnchorX
        : seatedMode
        ? upperAnchorX
        : getMirroredAnchorX(lm);
    const shoulderTilt = rShoulder.y - lShoulder.y;
    const headTilt = rawHeadRoll - slot.baselineHeadRoll;
    const headLean = mirroredNoseX - mirroredShoulderX;
    if (
      slot.calibrated &&
      Math.abs(shoulderTilt) < 0.032 &&
      Math.abs(headTilt) < 0.025 &&
      Math.abs(bodyAnchorX - slot.baselineAnchorX) < 0.045
    ) {
      slot.baselineAnchorX += (bodyAnchorX - slot.baselineAnchorX) * Math.min(1, dtSec * 0.18);
    }
    const neutralX = slot.calibrated ? slot.baselineAnchorX : centerTargetX;
    const laneGain = (this.maxPoses >= 3 ? 4.8 : 4.2) / Math.max(0.72, bodyScale * 0.9);
    const rawSteer =
      (bodyAnchorX - neutralX) * laneGain +
      shoulderTilt * 4.0 +
      headTilt * 6.0 +
      headLean * 3.0;

    const lWristVisible = (lWrist.visibility ?? 0) > 0.35;
    const rWristVisible = (rWrist.visibility ?? 0) > 0.35;
    const lWristMirrorX = 1 - lWrist.x;
    const rWristMirrorX = 1 - rWrist.x;

    // Early jump check scaled to body size so vertical hops NEVER flip previous facing direction!
    const bothHandsHighEarly =
      lWristVisible && rWristVisible && lWrist.y < noseY - 0.045 * bodyScale && rWrist.y < noseY - 0.045 * bodyScale;
    const isHoppingNow =
      slot.prevHipY - midHipY > 0.017 * bodyScale ||
      slot.prevShoulderY - midShoulderY > 0.018 * bodyScale ||
      slot.prevNoseY - noseY > 0.02 * bodyScale ||
      nowMs < slot.jumpLatchUntilMs;

    // Pointing hand left/right also sets directional aim from a stationary spot
    let pointDirX: -1 | 0 | 1 = 0;
    const pointReach = 0.14 * bodyScale;
    if (!bothHandsHighEarly) {
      if (
        (lWristVisible && lWristMirrorX < mirroredShoulderX - pointReach && lWrist.y < lShoulder.y + 0.18) ||
        (rWristVisible && rWristMirrorX < mirroredShoulderX - pointReach && rWrist.y < rShoulder.y + 0.18)
      ) {
        pointDirX = -1;
      } else if (
        (lWristVisible && lWristMirrorX > mirroredShoulderX + pointReach && lWrist.y < lShoulder.y + 0.18) ||
        (rWristVisible && rWristMirrorX > mirroredShoulderX + pointReach && rWrist.y < rShoulder.y + 0.18)
      ) {
        pointDirX = 1;
      }
    }

    // Preserve previous direction cleanly: update only on deliberate steering/pointing (never on mid-hop wobble)
    if (!isHoppingNow || Math.abs(rawSteer) > 0.34) {
      if (rawSteer < -0.085 || pointDirX === -1) {
        slot.stickyFacingDir = -1;
      } else if (rawSteer > 0.085 || pointDirX === 1) {
        slot.stickyFacingDir = 1;
      }
    }

    // Proportional lean speed: gentle lean -> slow walk (~0.28..0.52), big lean -> brisk run (~0.65..1.0)
    const steerDeadzone = 0.08;
    let leanSpeed = 0;
    if (Math.abs(rawSteer) > steerDeadzone && !(isHoppingNow && Math.abs(rawSteer) < 0.24)) {
      const normalized = (Math.abs(rawSteer) - steerDeadzone) / 0.56;
      leanSpeed = Math.max(0.24, Math.min(1, Math.pow(Math.max(0, normalized), 0.92)));
    }

    // 1B. Stepping / Marching / Running In Place -> Analog Kid Speed Energy!
    const lKneeLift = slot.prevLeftKneeY - lKnee.y;
    const rKneeLift = slot.prevRightKneeY - rKnee.y;
    const lAnkleLift = slot.prevLeftAnkleY - lAnkle.y;
    const rAnkleLift = slot.prevRightAnkleY - rAnkle.y;
    const legActivity =
      !seatedMode && kneesVisible
        ? (Math.abs(lKneeLift) + Math.abs(rKneeLift) + (Math.abs(lAnkleLift) + Math.abs(rAnkleLift)) * 0.7) /
          bodyScale
        : 0;
    const lWristDy = lWrist.y - slot.prevLeftWristY;
    const rWristDy = rWrist.y - slot.prevRightWristY;
    const oppositeArms =
      lWristVisible &&
      rWristVisible &&
      lWrist.y > noseY - 0.02 &&
      rWrist.y > noseY - 0.02 &&
      lWristDy * rWristDy < -0.00012;
    const armActivity = oppositeArms ? (Math.abs(lWristDy) + Math.abs(rWristDy)) / bodyScale : 0;
    const bounceActivity = Math.abs(midShoulderY - slot.prevShoulderY) / bodyScale;

    // Map ONLY deliberate alternating knee/arm marching (NOT vertical bounce!) to marching speed
    const stepSignal = Math.max(
      legActivity > 0.028 ? (legActivity - 0.028) * 10.0 : 0,
      armActivity > 0.032 ? (armActivity - 0.032) * 8.0 : 0
    );

    if (stepSignal > 0.12 && !isHoppingNow) {
      const targetEnergy = Math.max(0.32, Math.min(1, stepSignal));
      slot.fakeRunEnergy += (targetEnergy - slot.fakeRunEnergy) * Math.min(1, dtSec * 7.5);
    } else {
      slot.fakeRunEnergy = Math.max(0, slot.fakeRunEnergy - dtSec * 2.8);
    }
    const fakeRunning = slot.fakeRunEnergy > 0.25;

    // Horizontal motion comes strictly from deliberate left/right lean or step — NOT hand raises or vertical bounce!
    const rawTargetSpeed = Math.max(leanSpeed, fakeRunning ? 0.28 + slot.fakeRunEnergy * 0.62 : 0);
    slot.smoothSpeed +=
      (rawTargetSpeed - slot.smoothSpeed) *
      Math.min(1, dtSec * (rawTargetSpeed > slot.smoothSpeed ? 9.5 : 7.5));
    if (slot.smoothSpeed < 0.06) slot.smoothSpeed = 0;

    let moveX = 0;
    if (slot.smoothSpeed > 0.08 && !bothHandsHighEarly) {
      const moveDir =
        Math.abs(rawSteer) > 0.08
          ? (Math.sign(rawSteer) as -1 | 1)
          : slot.stickyFacingDir;
      moveX = moveDir * Math.min(1, slot.smoothSpeed);
    }

    // Forward/Back lean
    const depthRatio =
      (shoulderWidth - slot.baselineShoulderWidth) / Math.max(0.05, slot.baselineShoulderWidth);
    let moveY = 0;
    if (Math.abs(depthRatio) > 0.11) {
      moveY = Math.max(-1, Math.min(1, -(depthRatio - Math.sign(depthRatio) * 0.11) * 3.0));
    }

    // Fist Held Detection: Reliable HandLandmarker closed fist with 320ms anti-flicker latch,
    // plus fallback when a hand is held clearly in front of chest/chin without hand skeleton!
    const poseHandRaised =
      (lWristVisible && lWrist.y < lShoulder.y + 0.16 && lWrist.y > noseY - 0.06) ||
      (rWristVisible && rWrist.y < rShoulder.y + 0.16 && rWrist.y > noseY - 0.06);
    if (handModelFist) {
      slot.lastFistMs = nowMs;
    }
    const fistLatched = nowMs - slot.lastFistMs < 320;
    const fistHeld =
      handModelFist || fistLatched || (!slotHasHandModel && poseHandRaised && shoulderWidth < 0.34);

    // Always preserve previous facing direction in aimDirX so idle/jump keeps facing left or right cleanly!
    let aimDirX: -1 | 0 | 1 = slot.stickyFacingDir;
    if (moveX < -0.08) {
      aimDirX = -1;
    } else if (moveX > 0.08) {
      aimDirX = 1;
    } else if (pointDirX !== 0) {
      aimDirX = pointDirX;
    }

    // 2. Hand-to-Ear Gesture -> Soliton Radar Pulse
    const lEarDist = lEar ? Math.hypot(lWrist.x - lEar.x, lWrist.y - lEar.y) : 9;
    const rEarDist = rEar ? Math.hypot(rWrist.x - rEar.x, rWrist.y - rEar.y) : 9;
    const bothHandsHigh =
      lWristVisible && rWristVisible && lWrist.y < noseY - 0.055 && rWrist.y < noseY - 0.055;
    let radarTriggered = false;
    if (
      !bothHandsHigh &&
      nowMs - slot.lastRadarMs > 1200 &&
      (lEarDist < 0.105 || rEarDist < 0.105)
    ) {
      radarTriggered = true;
      slot.lastRadarMs = nowMs;
      this.setSlotLabel(slot, 'RADAR PULSE', 900);
    }

    // 3. Throw Hand Forward / Outward Jab -> POWER THROW / SHOOT!
    const lVelZ = slot.prevLeftWristZ - lWrist.z;
    const rVelZ = slot.prevRightWristZ - rWrist.z;
    const lReachOut =
      Math.hypot(lWrist.x - lShoulder.x, lWrist.y - lShoulder.y) -
      Math.hypot(slot.prevLeftWristX - lShoulder.x, slot.prevLeftWristY - lShoulder.y);
    const rReachOut =
      Math.hypot(rWrist.x - rShoulder.x, rWrist.y - rShoulder.y) -
      Math.hypot(slot.prevRightWristX - rShoulder.x, slot.prevRightWristY - rShoulder.y);
    const lArmExtended = Math.abs(lWrist.x - lElbow.x) > 0.06 && lWrist.z < lShoulder.z - 0.07;
    const rArmExtended = Math.abs(rWrist.x - rElbow.x) > 0.06 && rWrist.z < rShoulder.z - 0.07;

    let punchTriggered = false;
    if (
      !radarTriggered &&
      nowMs - slot.lastPunchMs > 190 &&
      (lVelZ > 0.042 ||
        rVelZ > 0.042 ||
        lReachOut > 0.044 ||
        rReachOut > 0.044 ||
        (lVelZ > 0.024 && lArmExtended) ||
        (rVelZ > 0.024 && rArmExtended))
    ) {
      punchTriggered = true;
      slot.lastPunchMs = nowMs;
      slot.fireLatchUntilMs = nowMs + 380;
      this.setSlotLabel(slot, aimDirX === -1 ? 'POWER BACK!' : 'POWER THROW!');
    }

    const fireHeld = handModelFist || nowMs < slot.fireLatchUntilMs;

    // 4. Clean Multi-Frame Jump Detection (catches real hops on 15–60 FPS cameras, ZERO bounce-walk!):
    slot.hipHistory.push(midHipY);
    slot.shHistory.push(midShoulderY);
    slot.noseHistory.push(noseY);
    if (slot.hipHistory.length > 4) slot.hipHistory.shift();
    if (slot.shHistory.length > 4) slot.shHistory.shift();
    if (slot.noseHistory.length > 4) slot.noseHistory.shift();

    const refHipY = slot.hipHistory.length > 0 ? Math.max(...slot.hipHistory) : slot.prevHipY;
    const refShY = slot.shHistory.length > 0 ? Math.max(...slot.shHistory) : slot.prevShoulderY;
    const refNoseY = slot.noseHistory.length > 0 ? Math.max(...slot.noseHistory) : slot.prevNoseY;

    const bothHandsClearlyUp =
      lWristVisible &&
      rWristVisible &&
      lWrist.y < noseY - 0.035 * bodyScale &&
      rWrist.y < noseY - 0.035 * bodyScale;
    const hipRose = refHipY - midHipY > 0.024 * bodyScale;
    const shRose = refShY - midShoulderY > 0.024 * bodyScale;
    const noseRose = refNoseY - noseY > 0.022 * bodyScale;
    const aboveStanding =
      slot.calibrated &&
      (slot.baselineShoulderY - midShoulderY > 0.036 * bodyScale ||
        (!seatedMode && slot.baselineHipY - midHipY > 0.038 * bodyScale));
    const cleanBodyJump =
      ((hipRose || shRose) && noseRose) || (aboveStanding && (shRose || hipRose || noseRose));

    const rawJumpActive = bothHandsClearlyUp || cleanBodyJump;
    // Gently adapt resting height when standing calm & upright (so moving closer/farther never sticks!)
    if (slot.calibrated && !rawJumpActive && Math.abs(shoulderTilt) < 0.038 && !fakeRunning) {
      const shDrop = midShoulderY - slot.baselineShoulderY;
      if (shDrop < 0.045) {
        slot.baselineShoulderY += (midShoulderY - slot.baselineShoulderY) * Math.min(1, dtSec * 0.24);
        slot.baselineHipY += (midHipY - slot.baselineHipY) * Math.min(1, dtSec * 0.24);
        slot.baselineNoseY += (noseY - slot.baselineNoseY) * Math.min(1, dtSec * 0.24);
      }
    }

    let jumpTriggered = false;
    if (rawJumpActive && nowMs - slot.lastJumpMs > 280) {
      slot.lastJumpMs = nowMs;
      slot.jumpLatchUntilMs = nowMs + 260;
      jumpTriggered = !slot.prevJumpActive;
      this.setSlotLabel(slot, 'JUMP!', 420);
    }
    const jumpHeld = bothHandsClearlyUp || nowMs < slot.jumpLatchUntilMs;
    slot.prevJumpActive = jumpHeld;
    if (cleanBodyJump && Math.abs(rawSteer) < 0.48) {
      // Straight physical jump ONLY jumps vertically — zero sideways drift!
      moveX = 0;
    }

    // 5. Kick / Shell-Kick / Grenade (Side Hand Swipe OR High Deliberate Kick when NOT fake-running)
    const highSingleKick =
      !seatedMode &&
      kneesVisible &&
      !fakeRunning &&
      (lAnkle.y < midHipY + 0.08 ||
        rAnkle.y < midHipY + 0.08 ||
        lKneeLift > 0.068 ||
        rKneeLift > 0.068);
    const sideHandSwipe =
      (lWristVisible && Math.abs(lWrist.x - slot.prevLeftWristX) > 0.082 && lWrist.y > noseY - 0.04) ||
      (rWristVisible && Math.abs(rWrist.x - slot.prevRightWristX) > 0.082 && rWrist.y > noseY - 0.04);

    let kickTriggered = false;
    if (
      nowMs - slot.lastKickMs > 340 &&
      !cleanBodyJump &&
      !bothHandsClearlyUp &&
      (highSingleKick || sideHandSwipe)
    ) {
      kickTriggered = true;
      slot.lastKickMs = nowMs;
      this.setSlotLabel(slot, 'KICK / GRENADE');
    }

    // 6. Squat / Seated Forward Dip -> CROUCH
    const shoulderDrop = midShoulderY - slot.baselineShoulderY;
    const hipDrop = midHipY - slot.baselineHipY;
    const crouchThresh = seatedMode ? 0.052 : 0.072;
    const crouchHeld =
      !jumpHeld &&
      !fakeRunning &&
      (shoulderDrop > crouchThresh || (!seatedMode && hipsVisible && hipDrop > 0.086));
    if (crouchHeld && !kickTriggered) {
      this.setSlotLabel(slot, 'CROUCH', 220);
    }

    if (fistHeld && !punchTriggered) {
      this.setSlotLabel(slot, aimDirX === -1 ? 'FIST BACK' : 'FIST HOLD', 180);
    }

    slot.prevShoulderY = midShoulderY;
    slot.prevLeftWristX = lWrist.x;
    slot.prevLeftWristY = lWrist.y;
    slot.prevLeftWristZ = lWrist.z;
    slot.prevRightWristX = rWrist.x;
    slot.prevRightWristY = rWrist.y;
    slot.prevRightWristZ = rWrist.z;
    slot.prevLeftKneeY = lKnee.y;
    slot.prevRightKneeY = rKnee.y;
    slot.prevLeftAnkleY = lAnkle.y;
    slot.prevRightAnkleY = rAnkle.y;
    slot.prevHipY = midHipY;
    slot.prevNoseY = noseY;

    const gestureLabel =
      nowMs < slot.labelUntilMs
        ? slot.currentLabel
        : slot.smoothSpeed >= 0.6
        ? slot.stickyFacingDir < 0
          ? 'RUN ←'
          : 'RUN →'
        : slot.smoothSpeed >= 0.18
        ? slot.stickyFacingDir < 0
          ? 'WALK ←'
          : 'WALK →'
        : aimDirX === -1
        ? '← READY'
        : '→ READY';

    return {
      hasPose: true,
      moveX,
      moveY,
      aimDirX,
      facingDir: slot.stickyFacingDir,
      cursorX: slot.smoothCursorX,
      cursorY: slot.smoothCursorY,
      fistHeld,
      fireHeld,
      punchTriggered,
      kickTriggered,
      jumpTriggered,
      jumpHeld,
      crouchHeld,
      radarTriggered,
      fakeRunning,
      fakeRunSpeed: slot.smoothSpeed,
      gestureLabel,
    };
  }

  private drawPreview(
    video: HTMLVideoElement,
    assignedPoses: Array<{ lm: NormalizedLandmark[]; anchorX: number } | null>,
    hands: NormalizedLandmark[][],
    fistActive: boolean
  ): void {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const ctx = this.ctx;

    // Aspect-preserving cover crop so the camera & skeletons NEVER stretch on phone or TV!
    const videoAspect = vw / vh;
    const canvasAspect = w / Math.max(1, h);
    let sx = 0,
      sy = 0,
      sw = vw,
      sh = vh;
    if (videoAspect > canvasAspect) {
      sw = vh * canvasAspect;
      sx = (vw - sw) * 0.5;
    } else {
      sh = vw / canvasAspect;
      sy = (vh - sh) * 0.5;
    }
    const mapX = (nx: number) => ((nx * vw - sx) / sw) * w;
    const mapY = (ny: number) => ((ny * vh - sy) / sh) * h;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.globalAlpha = 0.78;
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
    ctx.globalAlpha = 1;

    assignedPoses.forEach((entry, idx) => {
      if (!entry) return;
      const lm = entry.lm;
      const strokeColor =
        this.maxPoses === 1 ? '#38bdf8' : SLOT_COLORS[idx % SLOT_COLORS.length];

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      for (const [aIdx, bIdx] of POSE_CONNECTIONS) {
        const a = lm[aIdx];
        const b = lm[bIdx];
        if (!a || !b || (a.visibility ?? 0) < 0.25 || (b.visibility ?? 0) < 0.25) continue;
        ctx.beginPath();
        ctx.moveTo(mapX(a.x), mapY(a.y));
        ctx.lineTo(mapX(b.x), mapY(b.y));
        ctx.stroke();
      }

      const nose = lm[0];
      if (nose) {
        ctx.fillStyle = fistActive ? '#facc15' : '#22d3ee';
        ctx.beginPath();
        ctx.arc(mapX(nose.x), mapY(nose.y), 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const keyPoints = [11, 12, 15, 16, 23, 24, 25, 26];
      for (const kp of keyPoints) {
        const pt = lm[kp];
        if (!pt || (pt.visibility ?? 0) < 0.25) continue;
        ctx.fillStyle = kp === 15 || kp === 16 ? '#fde047' : kp >= 25 ? '#f43f5e' : '#ffffff';
        ctx.beginPath();
        ctx.arc(mapX(pt.x), mapY(pt.y), kp === 15 || kp === 16 ? 3.5 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    for (const hand of hands) {
      const closed = isHandClosedFist(hand);
      ctx.fillStyle = closed ? '#fbbf24' : '#34d399';
      for (let i = 0; i < hand.length; i += 2) {
        const pt = hand[i];
        ctx.beginPath();
        ctx.arc(mapX(pt.x), mapY(pt.y), closed ? 2.6 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      if (closed && hand[9]) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(mapX(hand[9].x), mapY(hand[9].y), 14, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();

    if (this.maxPoses > 1) {
      ctx.save();
      ctx.font = 'bold 10px monospace';
      assignedPoses.forEach((entry, i) => {
        if (!entry) return;
        const nose = entry.lm[0];
        const lSh = entry.lm[11];
        const rSh = entry.lm[12];
        const rawX = nose?.x ?? (lSh && rSh ? (lSh.x + rSh.x) * 0.5 : 0.5);
        const rawY = nose ? Math.max(0.14, nose.y - 0.10) : 0.16;
        const bx = w - mapX(rawX);
        const by = Math.max(14, Math.min(h - 14, mapY(rawY)));
        const col = SLOT_COLORS[i % SLOT_COLORS.length];
        const st = this.slotStates[i];
        const label = `P${i + 1}${st.stickyFacingDir < 0 ? '←' : '→'}`;
        ctx.fillStyle = 'rgba(15,23,42,0.88)';
        ctx.fillRect(bx - 16, by - 10, 32, 13);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx - 16, by - 10, 32, 13);
        ctx.fillStyle = col;
        ctx.fillText(label, bx - 12, by);
      });
      ctx.restore();
    }
  }

  private stopStream(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video = null;
    }
  }

  public stop(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // Ignore WASM teardown error
      }
      this.landmarker = null;
    }
    if (this.handLandmarker) {
      try {
        this.handLandmarker.close();
      } catch {
        // Ignore WASM teardown error
      }
      this.handLandmarker = null;
    }
    this.stopStream();
  }
}
