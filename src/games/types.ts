export type ControlMode = 'touch' | 'camera';

export interface PlayerMotionState {
  hasPose: boolean;
  moveX: number; // -1..1 (lean/step left-right)
  moveY: number; // -1..1 (lean forward/back)
  aimDirX: -1 | 0 | 1; // explicit directional aim (-1 = shoot back/left, 1 = forward/right, 0 = neutral)
  facingDir?: -1 | 1; // sticky facing direction preserved across jumps and idle frames
  cursorX: number; // 0..1 smoothed mirrored face cursor X
  cursorY: number; // 0..1 smoothed face cursor Y
  fistHeld: boolean; // true when closed fist is detected (used for 3-4s dwell selection)
  fireHeld: boolean; // continuous trigger (e.g. fist held / rapid jab)
  punchTriggered: boolean; // edge-triggered forward jab
  kickTriggered: boolean; // edge-triggered knee raise / kick
  jumpTriggered?: boolean; // edge-triggered clean jump start (both hands up or real upward hop)
  jumpHeld: boolean; // continuous hands up / jump
  crouchHeld: boolean; // continuous squat / crouch
  radarTriggered: boolean; // edge-triggered hand-to-ear gesture
  fakeRunning?: boolean; // true when jogging/marching in place
  fakeRunSpeed?: number; // 0..1 intensity of stationary running cadence
  gestureLabel: string | null;
}

export interface MotionInputFrame extends PlayerMotionState {
  active: boolean;
  twoPlayerMode: boolean;
  maxPoses: 1 | 2 | 3 | 4;
  player2?: PlayerMotionState;
  players: PlayerMotionState[];
}

export interface ArcadeGameMeta {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  players: string;
  supportsTwoPlayerCamera?: boolean;
  maxCameraPoses?: 1 | 2 | 3 | 4;
  description: string;
  controlsSummary: string[];
  accentColor: 'amber' | 'rose' | 'cyan' | 'emerald';
  isTemplate?: boolean;
}

export interface ArcadeGameCallbacks {
  soundEnabled: boolean;
  controlMode: ControlMode;
  onRequestControlModeChange: (mode: ControlMode) => void;
  onCameraPosesChange?: (poses: 1 | 2 | 3 | 4) => void;
  onOpenTraining?: () => void;
  onExitToLobby: () => void;
}

export interface ArcadeGameInstance {
  unmount: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setControlMode: (mode: ControlMode) => void;
  applyMotionInput?: (frame: MotionInputFrame) => void;
}

export interface ArcadeGameModule {
  meta: ArcadeGameMeta;
  mount: (container: HTMLElement, callbacks: ArcadeGameCallbacks) => ArcadeGameInstance;
}
