import type * as THREE from 'three';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type SkyPowerUpKind =
  | 'heavy_fist'
  | 'rocket_boots'
  | 'turbo_copter'
  | 'shockwave_slam';

export interface ActivePowerUpTimers {
  heavy_fist: number;
  rocket_boots: number;
  turbo_copter: number;
  shockwave_slam: number;
}

export interface HUDState {
  phase: GamePhase;
  levelIndex: number;
  levelCount: number;
  levelName: string;
  clearedLevels: number[];
  lumsCollected: number;
  totalLums: number;
  cagesFreed: number;
  totalCages: number;
  health: number;
  maxHealth: number;
  punchCharge: number; // 0 to 1
  isGliding: boolean;
  isPointerLocked: boolean;
  soundEnabled: boolean;
  hintMessage: string | null;
  activePowerUps: ActivePowerUpTimers;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
}

export interface StaticPlatformDef {
  id: string;
  shape: 'cylinder' | 'box';
  position: [number, number, number];
  radius?: number;
  width?: number;
  depth?: number;
  thickness: number;
  variant: 'grass' | 'stone' | 'ruin';
}

export interface MovingPlatformDef {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  width: number;
  depth: number;
  thickness: number;
  speed: number;
  phaseOffset?: number;
}

export interface MushroomDef {
  id: string;
  position: [number, number, number];
  radius: number;
  height: number;
  bounceVelocity: number;
  capColor: number;
}

export interface WaterfallDef {
  id: string;
  position: [number, number, number];
  width: number;
  height: number;
  rotationY: number;
  hasPool?: boolean;
  poolRadius?: number;
  isLava?: boolean;
}

export interface LumDef {
  id: string;
  position: [number, number, number];
}

export interface CageDef {
  id: string;
  position: [number, number, number];
  creatureColor: number;
}

export interface CrateDef {
  id: string;
  position: [number, number, number];
  heavy?: boolean;
}

export interface PowerUpDef {
  id: string;
  kind: SkyPowerUpKind;
  position: [number, number, number];
}

export interface EnemyDef {
  id: string;
  patrolStart: [number, number, number];
  patrolEnd: [number, number, number];
  speed: number;
  armored?: boolean;
  isBoss?: boolean;
}

export interface RuinPropDef {
  type: 'arch' | 'pillar' | 'tree' | 'fern' | 'crystal' | 'windmill' | 'gear';
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}

export interface SkyLevelDef {
  index: number;
  name: string;
  subtitle: string;
  skyZenith: number;
  skyHorizon: number;
  skyAbyss: number;
  fogColor: number;
  sunColor: number;
  bossName?: string;
  spawnPos: [number, number, number];
  staticPlatforms: StaticPlatformDef[];
  movingPlatforms: MovingPlatformDef[];
  mushrooms: MushroomDef[];
  waterfalls: WaterfallDef[];
  lums: LumDef[];
  cages: CageDef[];
  crates: CrateDef[];
  powerUps: PowerUpDef[];
  enemies: EnemyDef[];
  props: RuinPropDef[];
}

export interface ColliderPlatform {
  id: string;
  shape: 'cylinder' | 'box';
  x: number;
  topY: number;
  bottomY: number;
  z: number;
  radius: number;
  halfW: number;
  halfD: number;
  isMoving: boolean;
  deltaX: number;
  deltaY: number;
  deltaZ: number;
  mesh?: THREE.Object3D;
}
