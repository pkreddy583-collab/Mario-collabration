import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  AARAV_LEVELS,
  AaravBirthdayHud,
  type AaravDisplayMode,
  type AaravHudState,
  type AaravKidId,
  type AaravPhase,
} from '../components/AaravBirthdayHud';
import { SoundEffects } from './audio';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

interface SpriteEntry {
  file: string;
  group: string;
  w: number;
  h: number;
}

interface ManifestData {
  title: string;
  version: string;
  sprites: Record<string, SpriteEntry>;
}

type BiomeId = 'sunny' | 'cave' | 'ice' | 'clouds' | 'dark' | 'grand';

type ItemKind =
  | 'star_coin'
  | 'heart'
  | 'gift_red'
  | 'gift_teal'
  | 'wing_shoe'
  | 'magnet'
  | 'bubble_shield'
  | 'lightning_coin'
  | 'candle'
  | 'power_mushroom';

type PropKind =
  | 'green_tree'
  | 'xmas_tree'
  | 'candy_cane'
  | 'wood_cave'
  | 'teal_arch'
  | 'hill_tunnel'
  | 'pennant_banner'
  | 'balloons'
  | 'star_flag'
  | 'birthday_cake'
  | 'goal_ring_pad'
  | 'danger_sign'
  | 'castle_lantern';

type PlatformKind =
  | 'ground_block'
  | 'ledge_left'
  | 'ledge_right'
  | 'floating_platform'
  | 'small_island'
  | 'grass_stairs'
  | 'rope_bridge'
  | 'ice_block';

type PipeKind = 'pipe_green' | 'pipe_ice' | 'pipe_dark';

interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  oneWay?: boolean;
  isStair?: boolean;
  slippery?: boolean;
}

interface CloudPlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  sprite: 'cloud_a' | 'cloud_b';
  phase: number;
  baseY: number;
  amp: number;
  bounceTimer: number;
}

interface PipeDef {
  x: number;
  y: number; // ground/surface y the pipe rests on
  w: number;
  h: number;
  kind: PipeKind;
  warpToX?: number;
  warpToY?: number;
  isBonus?: boolean;
}

interface HazardDef {
  x: number;
  y: number; // center y
  baseX: number;
  baseY: number;
  rangeX: number;
  rangeY: number;
  speed: number;
  phase: number;
  radius: number;
  stunTimer: number;
}

interface PropDef {
  x: number;
  y: number; // surface y prop rests on
  kind: PropKind;
  scale?: number;
  behind?: boolean;
}

interface ItemDef {
  x: number;
  y: number;
  kind: ItemKind;
  collected?: boolean;
  phase: number;
}

interface SpringDef {
  x: number;
  y: number;
  bounceTimer: number;
}

interface StarPadDef {
  x: number;
  y: number;
  used: boolean;
  pressTimer: number;
}

interface PortalDef {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  cooldown: number;
}

interface AmbientParticle {
  x: number; // screen-space normalized 0..1
  y: number; // screen-space normalized 0..1
  r: number;
  spdY: number;
  spdX: number;
  phase: number;
}

interface ForegroundTuft {
  x: number;
  kind: 'green_hills' | 'candy_cane' | 'castle_lantern' | 'cloud_b' | 'xmas_tree' | 'green_tree';
  scale: number;
}

interface HitBlockDef {
  x: number;
  y: number;
  size: number;
  kind: 'brick' | 'question' | 'used';
  reward: 'star_coin' | 'power_mushroom' | 'heart' | 'candle';
  hitsLeft: number;
  bumpTimer: number;
  broken?: boolean;
}

interface LevelData {
  biome: BiomeId;
  length: number;
  screenWidths: number;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  farHillColor: string;
  midHillColor: string;
  isDark: boolean;
  hasSnow: boolean;
  goalX: number;
  goalY: number;
  platforms: PlatformDef[];
  clouds: CloudPlatformDef[];
  pipes: PipeDef[];
  hitBlocks: HitBlockDef[];
  hazards: HazardDef[];
  props: PropDef[];
  items: ItemDef[];
  springs: SpringDef[];
  starPads: StarPadDef[];
  portals: PortalDef[];
  midScenery: Array<{ x: number; kind: PropKind; scale: number }>;
  fgScenery: ForegroundTuft[];
}

interface SparkleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  sprite: 'sparkle_cluster' | 'star_coin' | 'heart' | 'bubble_shield' | 'brick_block' | 'power_mushroom';
  rot?: number;
  vrot?: number;
}

interface KidPlayer {
  slot: 0 | 1 | 2 | 3;
  kidId: AaravKidId;
  x: number;
  y: number; // feet Y in world coordinates
  vx: number;
  vy: number;
  facing: -1 | 1;
  grounded: boolean;
  onIce: boolean;
  coyote: number;
  jumpsLeft: number;
  prevJumpHeld: boolean;
  prevDownHeld: boolean;
  runCycle: number;
  squashX: number;
  squashY: number;
  celebrating: boolean;
  safeX: number;
  safeY: number;
  rescueTimer: number;
  invulnTimer: number;
  mushroomTimer: number;
  wingTimer: number;
  magnetTimer: number;
  shieldTimer: number;
  speedTimer: number;
  dustTimer: number;
  portalCooldown: number;
  pipeCooldown: number;
  onPipeWarp: boolean;
}

// Logical world height is strictly decoupled from canvas pixel size.
// Character height ~118 world units => 118 / 720 = 16.4% of screen height (within 15–18%).
const WORLD_H = 720;
const REFERENCE_SCREEN_W = 1280; // 16:9 viewport width at scale = vh / WORLD_H
const GROUND_Y = 588;
const BASE_CAM_Y = GROUND_Y + 126 - WORLD_H; // -6: anchors ground near lower 18%, keeping sky balanced
const GRAVITY = 1220;
const SLOW_RUN_SPEED = 148; // ~3–5 minutes across 21–30 screen widths!
const SPEED_BOOST_RUN_SPEED = 225;
const MAX_HEARTS = 5;

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

const BIOME_PALETTES: Record<
  BiomeId,
  {
    skyTop: string;
    skyMid: string;
    skyLow: string;
    farHillColor: string;
    midHillColor: string;
    isDark: boolean;
    hasSnow: boolean;
    pipeKind: PipeKind;
    targetScreens: number;
  }
> = {
  sunny: {
    skyTop: '#2498ec',
    skyMid: '#79d0fa',
    skyLow: '#fef6bd',
    farHillColor: 'rgba(56, 178, 120, 0.42)',
    midHillColor: 'rgba(34, 155, 90, 0.56)',
    isDark: false,
    hasSnow: false,
    pipeKind: 'pipe_green',
    targetScreens: 30, // ~38,400 px (~4.3 min at slow speed)
  },
  cave: {
    skyTop: '#0f74a8',
    skyMid: '#5fd4e8',
    skyLow: '#fbeea8',
    farHillColor: 'rgba(20, 146, 138, 0.40)',
    midHillColor: 'rgba(15, 118, 110, 0.56)',
    isDark: false,
    hasSnow: false,
    pipeKind: 'pipe_green',
    targetScreens: 32, // ~40,960 px (~4.6 min)
  },
  ice: {
    skyTop: '#1d4ed8',
    skyMid: '#7dd3fc',
    skyLow: '#e0f7ff',
    farHillColor: 'rgba(147, 197, 253, 0.46)',
    midHillColor: 'rgba(186, 230, 253, 0.62)',
    isDark: false,
    hasSnow: true,
    pipeKind: 'pipe_ice',
    targetScreens: 34, // ~43,520 px (~4.9 min)
  },
  clouds: {
    skyTop: '#0284c7',
    skyMid: '#bae6fd',
    skyLow: '#fce7f3',
    farHillColor: 'rgba(191, 219, 254, 0.48)',
    midHillColor: 'rgba(224, 242, 254, 0.62)',
    isDark: false,
    hasSnow: false,
    pipeKind: 'pipe_ice',
    targetScreens: 36, // ~46,080 px (~5.2 min)
  },
  dark: {
    skyTop: '#0d0b24',
    skyMid: '#24174c',
    skyLow: '#4c1d5d',
    farHillColor: 'rgba(59, 31, 94, 0.58)',
    midHillColor: 'rgba(37, 20, 66, 0.72)',
    isDark: true,
    hasSnow: false,
    pipeKind: 'pipe_dark',
    targetScreens: 38, // ~48,640 px (~5.5 min)
  },
  grand: {
    skyTop: '#1e3a8a',
    skyMid: '#7dd3fc',
    skyLow: '#fbcfe8',
    farHillColor: 'rgba(74, 180, 145, 0.42)',
    midHillColor: 'rgba(52, 152, 118, 0.56)',
    isDark: false,
    hasSnow: true,
    pipeKind: 'pipe_green',
    targetScreens: 40, // ~51,200 px (~5.8 min)
  },
};

function getBiomeForLevel(index: number): BiomeId {
  const map: BiomeId[] = ['sunny', 'cave', 'ice', 'clouds', 'dark', 'grand'];
  return map[index] ?? 'sunny';
}

function makeLevel(index: number): LevelData {
  const biome = getBiomeForLevel(index);
  const pal = BIOME_PALETTES[biome];
  const targetLen = pal.targetScreens * REFERENCE_SCREEN_W;
  const rng = createRng(4040 + index * 919);

  const platforms: PlatformDef[] = [];
  const clouds: CloudPlatformDef[] = [];
  const pipes: PipeDef[] = [];
  const hitBlocks: HitBlockDef[] = [];
  const hazards: HazardDef[] = [];
  const props: PropDef[] = [];
  const items: ItemDef[] = [];
  const springs: SpringDef[] = [];
  const starPads: StarPadDef[] = [];
  const portals: PortalDef[] = [];
  const midScenery: Array<{ x: number; kind: PropKind; scale: number }> = [];
  const fgScenery: ForegroundTuft[] = [];

  const isIceWorld = biome === 'ice';
  const isDarkWorld = biome === 'dark';
  const isCloudWorld = biome === 'clouds';
  const isGrandWorld = biome === 'grand';

  const pickPipe = (alt?: boolean): PipeKind => {
    if (isGrandWorld) return alt ? 'pipe_ice' : rng() < 0.3 ? 'pipe_dark' : 'pipe_green';
    if (isCloudWorld) return alt ? 'pipe_green' : 'pipe_ice';
    return pal.pipeKind;
  };

  const addGroundRun = (x: number, count: number, y = GROUND_Y, ice = false) => {
    const segW = 240;
    const h = 156;
    for (let i = 0; i < count; i++) {
      let kind: PlatformKind = ice ? 'ice_block' : 'ground_block';
      if (!ice && count > 1 && i === 0) kind = 'ledge_right';
      else if (!ice && count > 1 && i === count - 1) kind = 'ledge_left';
      platforms.push({ x: x + i * segW, y, w: segW + 2, h, kind, slippery: ice });
    }
    return x + count * segW;
  };

  const addCoinArc = (cx: number, baseY: number, count: number, span: number, arcH: number) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      items.push({
        x: cx - span * 0.5 + span * t,
        y: baseY - Math.sin(t * Math.PI) * arcH,
        kind: 'star_coin',
        phase: (cx * 0.01 + i) * 0.55,
      });
    }
  };

  const addItem = (x: number, y: number, kind: ItemKind, seedPhase = 0) => {
    items.push({ x, y, kind, phase: seedPhase * 0.65 });
  };

  const addCloud = (x: number, y: number, w: number, sprite: 'cloud_a' | 'cloud_b', amp = 10) => {
    clouds.push({
      x,
      y,
      w,
      h: sprite === 'cloud_a' ? 86 : 68,
      sprite,
      phase: rng() * Math.PI * 2,
      baseY: y,
      amp,
      bounceTimer: 0,
    });
  };

  const addTreeOrDecor = (x: number, y: number, preferXmas = false) => {
    if (isIceWorld || (isGrandWorld && preferXmas)) {
      props.push({ x, y: y + 6, kind: 'xmas_tree', scale: 0.85 + rng() * 0.25, behind: true });
    } else if (isDarkWorld) {
      props.push({ x, y: y + 4, kind: 'castle_lantern', scale: 0.72 + rng() * 0.2, behind: true });
    } else {
      props.push({ x, y: y + 6, kind: 'green_tree', scale: 0.88 + rng() * 0.28, behind: true });
    }
  };

  const addHazard = (x: number, y: number, rangeX: number, rangeY: number, speed = 1.4) => {
    hazards.push({
      x,
      y,
      baseX: x,
      baseY: y,
      rangeX,
      rangeY,
      speed,
      phase: rng() * Math.PI * 2,
      radius: 32,
      stunTimer: 0,
    });
  };

  const addHitBlockRow = (
    startX: number,
    y: number,
    pattern: Array<'brick' | 'question'>,
    rewards?: Array<'star_coin' | 'power_mushroom' | 'heart' | 'candle'>,
    size = 62
  ) => {
    pattern.forEach((kind, i) => {
      const reward = rewards?.[i] ?? (kind === 'question' ? 'star_coin' : 'star_coin');
      hitBlocks.push({
        x: startX + i * size,
        y,
        size,
        kind,
        reward,
        hitsLeft: kind === 'brick' ? 2 : 1,
        bumpTimer: 0,
      });
    });
  };

  // --- Opening Welcome Stretch (Multi-level platforms, Start Power Mushroom, Bricks & Clouds right on screen!) ---
  let curX = 0;
  curX = addGroundRun(curX, 5, GROUND_Y, isIceWorld);
  addTreeOrDecor(130, GROUND_Y, true);
  props.push({ x: 340, y: GROUND_Y + 6, kind: 'pennant_banner', scale: 0.96, behind: true });
  props.push({ x: 560, y: GROUND_Y + 4, kind: 'balloons', scale: 0.95, behind: true });
  if (isIceWorld) props.push({ x: 760, y: GROUND_Y + 4, kind: 'candy_cane', scale: 0.75, behind: true });
  if (isDarkWorld) {
    props.push({ x: 460, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.8, behind: true });
    props.push({ x: 860, y: GROUND_Y + 4, kind: 'danger_sign', scale: 0.56, behind: true });
  }
  // Start Power Mushroom right ahead of spawn so heroes can power up immediately!
  addItem(462, GROUND_Y - 54, 'power_mushroom', 0);
  // Multi-level starting deck on the left so kids can run backward & jump between levels
  platforms.push({ x: 100, y: 448, w: 205, h: 64, kind: 'floating_platform', oneWay: true });
  addCoinArc(202, 386, 3, 120, 18);
  // Iconic Mario-style head-bumpable brick & golden ? coin block row right in the opening view!
  addHitBlockRow(
    555,
    404,
    ['brick', 'question', 'brick', 'question', 'brick'],
    ['star_coin', 'power_mushroom', 'star_coin', 'star_coin', 'star_coin'],
    62
  );
  // Upper sky deck directly above the brick row for true multi-level play!
  platforms.push({ x: 585, y: 266, w: 255, h: 62, kind: 'floating_platform', oneWay: true });
  addCoinArc(712, 206, 5, 180, 22);
  addItem(1035, 535, 'gift_red', 1);
  springs.push({ x: 925, y: GROUND_Y, bounceTimer: 0 });
  addCloud(905, 355, 190, 'cloud_a', 8);
  addCloud(1095, 255, 175, 'cloud_b', 9);
  addCoinArc(995, 286, 4, 150, 20);

  // --- Continuous Modular Set-Piece Generator (~20–29 screens of rich variety!) ---
  const finaleReserve = 1650;
  const chunkDeck: Record<BiomeId, string[]> = {
    sunny: [
      'meadow_run',
      'pipe_plaza',
      'rope_bridge',
      'cloud_chain',
      'stair_arch',
      'tunnel_gallery',
      'spring_bonus',
      'double_decker',
      'portal_hop',
      'danger_lite',
    ],
    cave: [
      'tunnel_gallery',
      'pipe_plaza',
      'rope_bridge',
      'spring_bonus',
      'stair_arch',
      'cloud_chain',
      'double_decker',
      'danger_lite',
      'portal_hop',
    ],
    ice: [
      'ice_village',
      'pipe_plaza',
      'cloud_chain',
      'rope_bridge',
      'spring_bonus',
      'ice_village',
      'tunnel_gallery',
      'double_decker',
      'danger_lite',
      'portal_hop',
    ],
    clouds: [
      'cloud_chain',
      'spring_bonus',
      'double_decker',
      'pipe_plaza',
      'rope_bridge',
      'cloud_chain',
      'portal_hop',
      'stair_arch',
      'danger_lite',
    ],
    dark: [
      'danger_gauntlet',
      'pipe_plaza',
      'rope_bridge',
      'tunnel_gallery',
      'cloud_chain',
      'danger_gauntlet',
      'double_decker',
      'spring_bonus',
      'portal_hop',
      'stair_arch',
    ],
    grand: [
      'meadow_run',
      'ice_village',
      'pipe_plaza',
      'cloud_chain',
      'danger_gauntlet',
      'rope_bridge',
      'spring_bonus',
      'tunnel_gallery',
      'double_decker',
      'portal_hop',
    ],
  };

  const pool = chunkDeck[biome];
  let chunkIdx = 0;
  let lastChunk = '';
  let giftCount = 1;

  while (curX < targetLen - finaleReserve) {
    // Avoid immediate repeats so new scenery keeps arriving continuously
    let kind = pool[(chunkIdx + Math.floor(rng() * 3)) % pool.length];
    if (kind === lastChunk) kind = pool[(chunkIdx + 1) % pool.length];
    lastChunk = kind;
    chunkIdx += 1;

    const sectionIce = isIceWorld || (isGrandWorld && kind === 'ice_village');
    const giftKind: ItemKind = giftCount % 2 === 0 ? 'gift_teal' : 'gift_red';

    if (kind === 'meadow_run') {
      const start = curX;
      curX = addGroundRun(curX, 5, GROUND_Y, sectionIce);
      addTreeOrDecor(start + 140, GROUND_Y);
      props.push({ x: start + 420, y: GROUND_Y + 6, kind: 'pennant_banner', scale: 0.96, behind: true });
      platforms.push({ x: start + 290, y: 445, w: 260, h: 72, kind: 'floating_platform', oneWay: true });
      addCloud(start + 660, 365, 190, 'cloud_b', 10);
      platforms.push({ x: start + 900, y: 430, w: 195, h: 92, kind: 'small_island', oneWay: true });
      addTreeOrDecor(start + 980, GROUND_Y);
      addCoinArc(start + 420, 385, 5, 210, 26);
      addCoinArc(start + 760, 295, 4, 170, 22);
      addItem(start + 995, 370, chunkIdx % 3 === 0 ? 'heart' : giftKind, chunkIdx);
      if (chunkIdx % 2 === 0) giftCount++;
      addItem(start + 540, 535, chunkIdx % 4 === 0 ? 'magnet' : 'star_coin', chunkIdx + 2);
      addHitBlockRow(
        start + 610,
        412,
        ['brick', 'question', 'brick'],
        ['star_coin', chunkIdx % 4 === 0 ? 'power_mushroom' : 'star_coin', 'star_coin']
      );
      if (rng() < 0.45) props.push({ x: start + 760, y: GROUND_Y + 4, kind: 'balloons', scale: 0.96, behind: true });
    } else if (kind === 'pipe_plaza') {
      // Interactive Mario plumbing pipes with high-altitude sky bonus deck!
      const start = curX;
      curX = addGroundRun(curX, 6, GROUND_Y, sectionIce);
      const pk = pickPipe();
      const entryPipeX = start + 260;
      const bonusStartX = start + 340;
      const exitPipeX = start + 1140;

      // Sky bonus deck reachable either by pressing Down/S on the glowing warp pipe OR bouncing up!
      platforms.push({ x: bonusStartX, y: 318, w: 290, h: 66, kind: 'floating_platform', oneWay: true });
      addCloud(bonusStartX + 340, 285, 185, 'cloud_a', 6);
      platforms.push({ x: bonusStartX + 560, y: 318, w: 260, h: 66, kind: 'floating_platform', oneWay: true });
      addCoinArc(bonusStartX + 145, 255, 5, 210, 28);
      addCoinArc(bonusStartX + 430, 220, 4, 165, 22);
      addItem(bonusStartX + 690, 256, chunkIdx % 2 === 0 ? 'candle' : giftKind, chunkIdx);
      giftCount++;
      starPads.push({ x: bonusStartX + 145, y: 318, used: false, pressTimer: 0 });

      // Warp entry pipe -> launches hero right onto the bonus sky deck
      pipes.push({
        x: entryPipeX,
        y: GROUND_Y,
        w: 112,
        h: 136,
        kind: pk,
        warpToX: bonusStartX + 140,
        warpToY: 290,
        isBonus: true,
      });
      // Mid decorative/step-up pipe
      pipes.push({
        x: start + 720,
        y: GROUND_Y,
        w: 108,
        h: 106,
        kind: pickPipe(true),
      });
      // Tall exit pipe
      pipes.push({
        x: exitPipeX,
        y: GROUND_Y,
        w: 112,
        h: 146,
        kind: pk,
      });
      addCoinArc(start + 500, 465, 4, 175, 52);
      addItem(start + 930, 535, chunkIdx % 3 === 0 ? 'wing_shoe' : 'heart', chunkIdx);
      if (isDarkWorld) {
        props.push({ x: start + 110, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.78, behind: true });
        props.push({ x: start + 980, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.78, behind: true });
      } else {
        addTreeOrDecor(start + 100, GROUND_Y);
      }
      addHitBlockRow(
        start + 425,
        408,
        ['question', 'brick', 'question'],
        ['power_mushroom', 'star_coin', 'star_coin']
      );
      if (isDarkWorld || chunkIdx > 3) {
        addHazard(start + 540, 518, 95, 0, 1.35);
      }
    } else if (kind === 'rope_bridge') {
      const start = curX;
      curX = addGroundRun(curX, 2, GROUND_Y, sectionIce);
      platforms.push({ x: curX - 6, y: GROUND_Y + 4, w: 225, h: 102, kind: 'rope_bridge', oneWay: true });
      addCoinArc(curX + 106, 470, 5, 195, 62);
      curX += 212;
      curX = addGroundRun(curX, 2, GROUND_Y, sectionIce);
      props.push({ x: curX - 240, y: GROUND_Y + 8, kind: 'teal_arch', scale: 1.0, behind: true });
      platforms.push({ x: curX - 6, y: GROUND_Y + 4, w: 225, h: 102, kind: 'rope_bridge', oneWay: true });
      addCloud(curX + 18, 392, 185, 'cloud_a', 12);
      addItem(curX + 110, 326, chunkIdx % 2 === 0 ? 'bubble_shield' : giftKind, chunkIdx);
      giftCount++;
      curX += 212;
      curX = addGroundRun(curX, 2, GROUND_Y, sectionIce);
      addTreeOrDecor(start + 180, GROUND_Y);
      if (isDarkWorld) {
        props.push({ x: start + 420, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.78, behind: true });
        props.push({ x: start + 1180, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.78, behind: true });
      }
    } else if (kind === 'cloud_chain') {
      // Iconic bouncy sky cloud sequence with safe lower ground & optional bonus upper route!
      const start = curX;
      curX = addGroundRun(curX, 1, GROUND_Y, sectionIce);
      springs.push({ x: start + 175, y: GROUND_Y, bounceTimer: 0 });
      const bridgeY = GROUND_Y + 4;
      platforms.push({ x: curX - 6, y: bridgeY, w: 230, h: 98, kind: 'rope_bridge', oneWay: true });
      const cloudStart = curX + 20;
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const cx = cloudStart + i * 255;
        const cy = 430 - (i % 2) * 85 - (isCloudWorld ? 28 : 0);
        addCloud(cx, cy, i % 2 === 0 ? 195 : 210, i % 2 === 0 ? 'cloud_a' : 'cloud_b', 12);
        addCoinArc(cx + 98, cy - 62, 4, 155, 24);
        if (i === 2) {
          addItem(cx + 98, cy - 72, chunkIdx % 3 === 0 ? 'wing_shoe' : 'heart', chunkIdx + i);
        }
      }
      // Continuous lower safety floor so kids aged 3–6 never get stuck!
      curX += 218;
      curX = addGroundRun(curX, 4, GROUND_Y, sectionIce);
      addItem(start + 740, 535, giftKind, chunkIdx);
      giftCount++;
      addItem(start + 1090, 535, chunkIdx % 2 === 0 ? 'magnet' : 'star_coin', chunkIdx + 4);
      if (isIceWorld || isGrandWorld) {
        props.push({ x: start + 520, y: GROUND_Y + 4, kind: 'candy_cane', scale: 0.72, behind: true });
        props.push({ x: start + 980, y: GROUND_Y + 6, kind: 'xmas_tree', scale: 0.9, behind: true });
      }
    } else if (kind === 'stair_arch') {
      const start = curX;
      curX = addGroundRun(curX, 5, GROUND_Y, sectionIce);
      platforms.push({ x: start + 180, y: 458, w: 195, h: 132, kind: 'grass_stairs', isStair: true });
      platforms.push({ x: start + 430, y: 375, w: 280, h: 70, kind: 'floating_platform', oneWay: true });
      starPads.push({ x: start + 570, y: 375, used: false, pressTimer: 0 });
      props.push({ x: start + 640, y: GROUND_Y + 8, kind: 'teal_arch', scale: 1.06, behind: true });
      platforms.push({ x: start + 790, y: 435, w: 220, h: 92, kind: 'small_island', oneWay: true });
      addCoinArc(start + 570, 308, 5, 220, 26);
      addCoinArc(start + 900, 372, 4, 160, 22);
      addItem(start + 640, 535, giftKind, chunkIdx);
      giftCount++;
      addTreeOrDecor(start + 1040, GROUND_Y);
    } else if (kind === 'tunnel_gallery') {
      const start = curX;
      curX = addGroundRun(curX, 5, GROUND_Y, sectionIce);
      props.push({ x: start + 240, y: GROUND_Y + 8, kind: 'wood_cave', scale: 1.08, behind: true });
      props.push({ x: start + 780, y: GROUND_Y + 8, kind: 'hill_tunnel', scale: 1.08, behind: true });
      platforms.push({ x: start + 420, y: 418, w: 255, h: 70, kind: 'floating_platform', oneWay: true });
      addCloud(start + 900, 360, 195, 'cloud_a', 9);
      addCoinArc(start + 545, 355, 5, 210, 24);
      addItem(start + 240, 535, chunkIdx % 3 === 0 ? 'heart' : 'star_coin', chunkIdx);
      addItem(start + 780, 535, 'lightning_coin', chunkIdx + 2);
      addItem(start + 995, 292, giftKind, chunkIdx + 3);
      giftCount++;
      if (isDarkWorld || biome === 'cave') {
        props.push({ x: start + 500, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.78, behind: true });
      }
      if (isDarkWorld || chunkIdx > 4) {
        addHazard(start + 640, 515, 110, 0, 1.3);
      }
    } else if (kind === 'spring_bonus') {
      const start = curX;
      curX = addGroundRun(curX, 5, GROUND_Y, sectionIce);
      springs.push({ x: start + 190, y: GROUND_Y, bounceTimer: 0 });
      platforms.push({ x: start + 280, y: 315, w: 270, h: 68, kind: 'floating_platform', oneWay: true });
      addCloud(start + 600, 275, 210, 'cloud_b', 8);
      platforms.push({ x: start + 860, y: 345, w: 265, h: 68, kind: 'floating_platform', oneWay: true });
      addCoinArc(start + 415, 250, 5, 220, 30);
      addCoinArc(start + 705, 210, 5, 195, 26);
      addItem(start + 990, 285, 'candle', chunkIdx);
      addItem(start + 480, 535, 'bubble_shield', chunkIdx + 1);
      addItem(start + 820, 535, giftKind, chunkIdx + 2);
      giftCount++;
      starPads.push({ x: start + 990, y: 345, used: false, pressTimer: 0 });
      props.push({ x: start + 640, y: GROUND_Y + 4, kind: 'balloons', scale: 1.0, behind: true });
    } else if (kind === 'ice_village') {
      // Dedicated Ice Christmas Village chunk with slippery ice tiles, pine trees & candy canes!
      const start = curX;
      curX = addGroundRun(curX, 6, GROUND_Y, true);
      props.push({ x: start + 150, y: GROUND_Y + 6, kind: 'xmas_tree', scale: 1.05, behind: true });
      props.push({ x: start + 340, y: GROUND_Y + 4, kind: 'candy_cane', scale: 0.78, behind: true });
      props.push({ x: start + 760, y: GROUND_Y + 6, kind: 'xmas_tree', scale: 1.15, behind: true });
      props.push({ x: start + 1090, y: GROUND_Y + 4, kind: 'candy_cane', scale: 0.8, behind: true });
      props.push({ x: start + 1260, y: GROUND_Y + 6, kind: 'xmas_tree', scale: 0.96, behind: true });
      pipes.push({ x: start + 540, y: GROUND_Y, w: 108, h: 112, kind: 'pipe_ice' });
      platforms.push({ x: start + 690, y: 420, w: 230, h: 90, kind: 'ice_block', oneWay: true, slippery: true });
      addCloud(start + 975, 345, 200, 'cloud_a', 10);
      addCoinArc(start + 540, 385, 5, 210, 48);
      addCoinArc(start + 805, 352, 4, 170, 20);
      addItem(start + 1070, 280, giftKind, chunkIdx);
      giftCount++;
      addItem(start + 920, 535, 'heart', chunkIdx + 1);
      addHitBlockRow(
        start + 275,
        408,
        ['brick', 'question', 'brick', 'question'],
        ['star_coin', 'heart', 'star_coin', 'power_mushroom']
      );
      addHazard(start + 860, 515, 130, 0, 1.35);
    } else if (kind === 'danger_gauntlet' || kind === 'danger_lite') {
      const heavy = kind === 'danger_gauntlet';
      const start = curX;
      curX = addGroundRun(curX, heavy ? 6 : 5, GROUND_Y, sectionIce);
      props.push({ x: start + 120, y: GROUND_Y + 4, kind: 'danger_sign', scale: 0.58, behind: true });
      if (isDarkWorld || heavy) {
        props.push({ x: start + 260, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.8, behind: true });
        props.push({ x: start + 660, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.84, behind: true });
        props.push({ x: start + 1080, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.8, behind: true });
      }
      // Protective Bubble Shield or Heart right ahead of bumpers
      addItem(start + 195, 520, heavy ? 'bubble_shield' : 'heart', chunkIdx);
      // Safe upper cloud bypass route + reward!
      addCloud(start + 340, 405, 185, 'cloud_a', 10);
      platforms.push({ x: start + 575, y: 345, w: 265, h: 68, kind: 'floating_platform', oneWay: true });
      addCloud(start + 895, 395, 195, 'cloud_b', 10);
      addCoinArc(start + 708, 280, 5, 220, 26);
      addItem(start + 708, 535, giftKind, chunkIdx + 2);
      giftCount++;
      // Ground & hovering friendly bumpers
      addHazard(start + 470, 520, 125, 0, heavy ? 1.55 : 1.15);
      addHitBlockRow(
        start + 375,
        406,
        ['brick', 'question', 'brick'],
        ['star_coin', heavy ? 'power_mushroom' : 'heart', 'star_coin']
      );
      if (heavy) {
        addHazard(start + 910, 515, 145, 0, 1.65);
        addHazard(start + 720, 250, 0, 44, 1.9);
        pipes.push({
          x: start + 1190,
          y: GROUND_Y,
          w: 112,
          h: 122,
          kind: pickPipe(),
        });
      }
    } else if (kind === 'double_decker') {
      const start = curX;
      curX = addGroundRun(curX, 6, GROUND_Y, sectionIce);
      platforms.push({ x: start + 180, y: 425, w: 290, h: 68, kind: 'floating_platform', oneWay: true });
      platforms.push({ x: start + 560, y: 390, w: 290, h: 68, kind: 'floating_platform', oneWay: true });
      platforms.push({ x: start + 940, y: 350, w: 290, h: 68, kind: 'floating_platform', oneWay: true });
      addCoinArc(start + 325, 360, 4, 190, 22);
      addCoinArc(start + 705, 325, 5, 210, 24);
      addCoinArc(start + 1085, 285, 5, 210, 26);
      addItem(start + 420, 535, giftKind, chunkIdx);
      giftCount++;
      addItem(start + 790, 535, 'magnet', chunkIdx + 1);
      addItem(start + 1085, 535, 'heart', chunkIdx + 2);
      addHitBlockRow(
        start + 475,
        420,
        ['question', 'brick'],
        ['star_coin', 'star_coin']
      );
      props.push({ x: start + 640, y: GROUND_Y + 8, kind: 'hill_tunnel', scale: 1.0, behind: true });
      addTreeOrDecor(start + 1260, GROUND_Y);
    } else if (kind === 'portal_hop') {
      const start = curX;
      curX = addGroundRun(curX, 5, GROUND_Y, sectionIce);
      props.push({ x: start + 160, y: GROUND_Y + 6, kind: 'teal_arch', scale: 1.0, behind: true });
      portals.push({
        x: start + 260,
        y: 502,
        targetX: start + 860,
        targetY: 310,
        cooldown: 0,
      });
      addCloud(start + 470, 415, 200, 'cloud_a', 12);
      platforms.push({ x: start + 760, y: 375, w: 270, h: 68, kind: 'floating_platform', oneWay: true });
      addCoinArc(start + 570, 345, 5, 200, 30);
      addCoinArc(start + 895, 308, 5, 210, 26);
      addItem(start + 895, 535, 'wing_shoe', chunkIdx);
      addItem(start + 1040, 535, giftKind, chunkIdx + 1);
      giftCount++;
    }
  }

  // --- Grand Birthday Cake Finale Plaza ---
  const finStart = curX;
  curX = addGroundRun(curX, 7, GROUND_Y, isIceWorld);
  props.push({ x: finStart + 180, y: GROUND_Y + 6, kind: 'pennant_banner', scale: 1.05, behind: true });
  addTreeOrDecor(finStart + 360, GROUND_Y, true);
  props.push({ x: finStart + 560, y: GROUND_Y + 4, kind: 'balloons', scale: 1.1, behind: true });
  if (isDarkWorld) {
    props.push({ x: finStart + 720, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.9, behind: true });
    props.push({ x: finStart + 1280, y: GROUND_Y + 4, kind: 'castle_lantern', scale: 0.9, behind: true });
  }
  addItem(finStart + 420, 520, 'heart', 90);
  addItem(finStart + 620, 520, 'bubble_shield', 91);
  addCoinArc(finStart + 820, 470, 7, 360, 68);
  props.push({ x: finStart + 920, y: GROUND_Y + 12, kind: 'goal_ring_pad', scale: 1.14, behind: true });
  props.push({ x: finStart + 1140, y: GROUND_Y + 4, kind: 'star_flag', scale: 0.96, behind: true });
  const goalX = finStart + 1320;
  props.push({ x: goalX + 18, y: GROUND_Y + 14, kind: 'birthday_cake', scale: 1.38 });
  props.push({ x: goalX + 190, y: GROUND_Y + 4, kind: 'balloons', scale: 1.2, behind: true });
  props.push({ x: goalX + 250, y: GROUND_Y + 6, kind: 'pennant_banner', scale: 1.05, behind: true });

  const totalLength = curX;

  // --- Scenic Checkpoint Star Flags & Bonus Power Mushrooms at 25%, 50%, 75% ---
  for (const frac of [0.25, 0.5, 0.75]) {
    const cx = Math.round(goalX * frac);
    props.push({ x: cx, y: GROUND_Y + 4, kind: 'star_flag', scale: 0.78, behind: true });
    props.push({ x: cx + 95, y: GROUND_Y + 4, kind: 'balloons', scale: 0.85, behind: true });
    addItem(cx + 42, GROUND_Y - 54, 'power_mushroom', frac * 10);
  }

  // --- Midground Parallax Scenery (0.48x scroll speed, distinct from hills & world!) ---
  const midStep = 340;
  const midCount = Math.ceil((totalLength * 0.55) / midStep) + 10;
  for (let i = 0; i < midCount; i++) {
    const mx = i * midStep + (rng() - 0.5) * 90;
    let kind: PropKind = 'green_tree';
    if (isIceWorld) kind = i % 3 === 0 ? 'candy_cane' : 'xmas_tree';
    else if (isDarkWorld) kind = i % 3 === 0 ? 'teal_arch' : 'castle_lantern';
    else if (isCloudWorld) kind = i % 2 === 0 ? 'balloons' : 'green_tree';
    else kind = i % 4 === 0 ? 'wood_cave' : i % 3 === 0 ? 'hill_tunnel' : 'green_tree';
    midScenery.push({ x: mx, kind, scale: 0.65 + rng() * 0.25 });
  }

  // --- Foreground Parallax Scenery (1.22x scroll speed, subtle low edge framing!) ---
  const fgStep = 640;
  const fgCount = Math.ceil((totalLength * 1.25) / fgStep) + 4;
  for (let i = 0; i < fgCount; i++) {
    const fx = 280 + i * fgStep + (rng() - 0.5) * 180;
    let kind: ForegroundTuft['kind'] = 'green_hills';
    if (isIceWorld) kind = i % 2 === 0 ? 'candy_cane' : 'xmas_tree';
    else if (isDarkWorld) kind = 'castle_lantern';
    else if (isCloudWorld) kind = 'cloud_b';
    else kind = i % 3 === 0 ? 'green_tree' : 'green_hills';
    fgScenery.push({ x: fx, kind, scale: 0.42 + rng() * 0.14 });
  }

  return {
    biome,
    length: totalLength,
    screenWidths: Math.round((totalLength / REFERENCE_SCREEN_W) * 10) / 10,
    skyTop: pal.skyTop,
    skyMid: pal.skyMid,
    skyLow: pal.skyLow,
    farHillColor: pal.farHillColor,
    midHillColor: pal.midHillColor,
    isDark: pal.isDark,
    hasSnow: pal.hasSnow,
    goalX,
    goalY: GROUND_Y,
    platforms,
    clouds,
    pipes,
    hitBlocks,
    hazards,
    props,
    items,
    springs,
    starPads,
    portals,
    midScenery,
    fgScenery,
  };
}

export const game17AaravBirthday: ArcadeGameModule = {
  meta: {
    id: 'aarav-birthday-adventure',
    title: "Aarav's Birthday",
    subtitle: '4th Birthday · 6 Long Worlds · 1–4P',
    genre: 'Platformer',
    players: '1–4 Players',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 4,
    description:
      "Celebrate Aarav's 4th birthday across 6 huge scrolling worlds (21–30 screens each!) with Mario, Rosina, Aarav, Maya, Leo & Zoe. Explore Ice Christmas Village, interactive plumbing pipes, bouncy cloud kingdoms, and the lantern-lit Danger Dark Castle.",
    controlsSummary: ['1–4P Co-Op', 'Touch / Keyboard', 'Calm Motion Camera', 'TV AirPlay'],
    accentColor: 'amber',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    const rootEl = document.createElement('div');
    rootEl.className = 'relative h-full w-full overflow-hidden bg-sky-950 select-none touch-manipulation';
    container.innerHTML = '';
    container.appendChild(rootEl);

    const canvas = document.createElement('canvas');
    canvas.className = 'block h-full w-full';
    rootEl.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const hudMount = document.createElement('div');
    hudMount.className = 'pointer-events-none absolute inset-0';
    rootEl.appendChild(hudMount);
    const hudRoot: Root = createRoot(hudMount);

    const sfx = new SoundEffects();
    sfx.setEnabled(callbacks.soundEnabled);

    const images: Record<string, HTMLImageElement> = {};
    let manifest: ManifestData | null = null;
    let phase: AaravPhase = 'loading';
    let loadProgress = 0;
    let levelIndex = 0;
    let playerCount: 1 | 2 | 3 | 4 = 1;
    let leadKid: AaravKidId = 'rosina';
    let playerKids: [AaravKidId, AaravKidId, AaravKidId, AaravKidId] = [
      'rosina',
      'mario',
      'aarav',
      'maya',
    ];
    let displayMode: AaravDisplayMode =
      typeof window !== 'undefined' && window.innerWidth >= 1100 ? 'tv' : 'mobile';
    let controlMode: ControlMode = callbacks.controlMode;

    let level: LevelData = makeLevel(0);
    let players: KidPlayer[] = [];
    let sparkles: SparkleFx[] = [];
    let hearts = MAX_HEARTS;
    let stars = 0;
    let gifts = 0;
    let totalGifts = 1;
    let toast: string | null = null;
    let toastTimer = 0;
    let camX = 0;
    let camY = BASE_CAM_Y;
    let smoothMinY = GROUND_Y;
    let disposed = false;

    const ambient: AmbientParticle[] = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 0.173) % 1,
      y: (i * 0.291) % 1,
      r: 1.8 + (i % 4) * 1.1,
      spdY: 0.04 + (i % 5) * 0.015,
      spdX: (i % 2 === 0 ? 1 : -1) * (0.008 + (i % 3) * 0.005),
      phase: i * 0.7,
    }));

    const keys = new Set<string>();
    let touchMoveDir: -1 | 0 | 1 = 0;
    let touchJumpHeld = false;
    const motionSlots: Array<{
      hasPose: boolean;
      moveX: number;
      jumpHeld: boolean;
      jumpQueued: boolean;
    }> = [
      { hasPose: false, moveX: 0, jumpHeld: false, jumpQueued: false },
      { hasPose: false, moveX: 0, jumpHeld: false, jumpQueued: false },
      { hasPose: false, moveX: 0, jumpHeld: false, jumpQueued: false },
      { hasPose: false, moveX: 0, jumpHeld: false, jumpQueued: false },
    ];

    const airPlayAvailable =
      typeof window !== 'undefined' &&
      'WebKitPlaybackTargetAvailabilityEvent' in window;

    const showToast = (msg: string, dur = 1.6) => {
      toast = msg;
      toastTimer = dur;
    };

    // Kids can pick any hero for any slot independently without restriction.

    const spawnSparkles = (
      x: number,
      y: number,
      count: number,
      sprite: SparkleFx['sprite'] = 'sparkle_cluster',
      speed = 180
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = speed * (0.45 + Math.random() * 0.7);
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          size: 20 + Math.random() * 18,
          sprite,
        });
      }
    };

    let lastCanvasW = 0;
    let lastCanvasH = 0;
    let lastDpr = 0;

    const syncCanvasSize = () => {
      const rect = rootEl.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || container.clientWidth || window.innerWidth || 1280));
      const h = Math.max(1, Math.round(rect.height || container.clientHeight || window.innerHeight || 720));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (pw !== lastCanvasW || ph !== lastCanvasH || dpr !== lastDpr) {
        canvas.width = pw;
        canvas.height = ph;
        lastCanvasW = pw;
        lastCanvasH = ph;
        lastDpr = dpr;
      }
      return { dpr, vw: w, vh: h };
    };

    const getViewportWorldMetrics = () => {
      const { dpr, vw, vh } = syncCanvasSize();
      const isPortrait = vw < vh * 0.92;
      // Strictly uniform scaling (ZERO stretching on tilt/rotation!).
      // Landscape locks hero height to ~16.4% of screen height (vh / WORLD_H).
      // Narrow portrait ensures at least 640 world units stay visible horizontally so players see ahead cleanly.
      const camScale = isPortrait ? Math.min(vh / WORLD_H, vw / 640) : vh / WORLD_H;
      const visW = vw / camScale;
      const visH = vh / camScale;
      return { dpr, vw, vh, isPortrait, camScale, visW, visH };
    };

    const resetLevel = (keepScore = false) => {
      level = makeLevel(levelIndex);
      sparkles = [];
      hearts = MAX_HEARTS;
      if (!keepScore) {
        stars = 0;
      }
      gifts = 0;
      totalGifts = level.items.filter((it) => it.kind === 'gift_red' || it.kind === 'gift_teal').length;
      toast = null;
      toastTimer = 0;

      // Place all starting players cleanly inside the left 35% of the opening viewport
      players = playerKids.slice(0, playerCount).map((kidId, idx) => ({
        slot: idx as 0 | 1 | 2 | 3,
        kidId,
        x: 340 - idx * 58,
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        onIce: level.biome === 'ice',
        coyote: 0.14,
        jumpsLeft: 1,
        prevJumpHeld: false,
        prevDownHeld: false,
        runCycle: idx * 1.1,
        squashX: 1,
        squashY: 1,
        celebrating: false,
        safeX: 340 - idx * 58,
        safeY: GROUND_Y,
        rescueTimer: 0,
        invulnTimer: 0,
        mushroomTimer: 0,
        wingTimer: 0,
        magnetTimer: 0,
        shieldTimer: 0,
        speedTimer: 0,
        dustTimer: 0,
        portalCooldown: 0,
        pipeCooldown: 0,
        onPipeWarp: false,
      }));
      camX = 0;
      camY = BASE_CAM_Y;
      smoothMinY = GROUND_Y;
    };

    const pushHud = () => {
      let leadX = 0;
      for (const p of players) {
        if (p.x > leadX) leadX = p.x;
      }
      const prog = Math.max(0, Math.min(1, leadX / Math.max(1, level.goalX)));
      const lead = players[0];
      const hudState: AaravHudState = {
        phase,
        loadProgress,
        levelIndex,
        playerCount,
        leadKid,
        playerKids: [...playerKids] as [AaravKidId, AaravKidId, AaravKidId, AaravKidId],
        displayMode,
        controlMode,
        hearts,
        maxHearts: MAX_HEARTS,
        stars,
        gifts,
        totalGifts,
        progress: prog,
        activePowers: {
          mushroom: lead?.mushroomTimer ?? 0,
          wing: lead?.wingTimer ?? 0,
          magnet: lead?.magnetTimer ?? 0,
          shield: lead?.shieldTimer ?? 0,
          speed: lead?.speedTimer ?? 0,
        },
        toast,
        airPlayAvailable,
      };
      hudRoot.render(
        React.createElement(AaravBirthdayHud, {
          state: hudState,
          onStart: () => {
            sfx.unlock();
            phase = 'playing';
            resetLevel(false);
            pushHud();
          },
          onRestart: () => {
            sfx.unlock();
            phase = 'playing';
            resetLevel(false);
            pushHud();
          },
          onNextLevel: () => {
            sfx.unlock();
            levelIndex = (levelIndex + 1) % AARAV_LEVELS.length;
            phase = 'playing';
            resetLevel(true);
            pushHud();
          },
          onBackToMenu: () => {
            phase = 'title';
            resetLevel(false);
            pushHud();
          },
          onSelectLevel: (idx: number) => {
            levelIndex = idx;
            resetLevel(false);
            pushHud();
          },
          onSelectPlayers: (cnt: 1 | 2 | 3 | 4) => {
            playerCount = cnt;
            callbacks.onCameraPosesChange?.(cnt);
            resetLevel(false);
            pushHud();
          },
          onSelectLeadKid: (id: AaravKidId) => {
            leadKid = id;
            playerKids[0] = id;
            if (players[0]) players[0].kidId = id;
            pushHud();
          },
          onSelectSlotKid: (slot: 0 | 1 | 2 | 3, id: AaravKidId) => {
            playerKids[slot] = id;
            if (slot === 0) leadKid = id;
            if (players[slot]) players[slot].kidId = id;
            pushHud();
          },
          onToggleDisplayMode: () => {
            displayMode = displayMode === 'mobile' ? 'tv' : 'mobile';
            pushHud();
          },
          onOpenTraining: callbacks.onOpenTraining,
          onAirPlay: () => {
            const vid = document.querySelector('video') as
              | (HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void })
              | null;
            vid?.webkitShowPlaybackTargetPicker?.();
          },
          onTouchMove: (dir: -1 | 0 | 1) => {
            touchMoveDir = dir;
          },
          onTouchJump: (pressed: boolean) => {
            touchJumpHeld = pressed;
          },
        })
      );
    };

    const loadAssets = async () => {
      try {
        const res = await fetch('/assets/aarav_bday/asset_manifest.json');
        manifest = (await res.json()) as ManifestData;
        const entries = Object.entries(manifest.sprites);
        let done = 0;
        await Promise.all(
          entries.map(
            ([key, info]) =>
              new Promise<void>((resolve) => {
                const img = new Image();
                img.onload = () => {
                  images[key] = img;
                  done += 1;
                  loadProgress = done / entries.length;
                  if (done % 5 === 0 || done === entries.length) pushHud();
                  resolve();
                };
                img.onerror = () => {
                  done += 1;
                  loadProgress = done / entries.length;
                  resolve();
                };
                img.src = info.file;
              })
          )
        );
      } catch {
        // Proceed with whatever loaded
      }
      if (disposed) return;
      resetLevel(false);
      phase = 'title';
      callbacks.onCameraPosesChange?.(playerCount);
      pushHud();
    };

    resetLevel(false);
    pushHud();
    void loadAssets();

    const resizeTimers: number[] = [];
    const onResize = () => {
      syncCanvasSize();
    };
    const onOrientationChange = () => {
      syncCanvasSize();
      // iOS Safari & Android Chrome often finish viewport reflow 100–350ms after tilt
      resizeTimers.push(window.setTimeout(syncCanvasSize, 120));
      resizeTimers.push(window.setTimeout(syncCanvasSize, 320));
    };
    syncCanvasSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(rootEl);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationChange);
    window.visualViewport?.addEventListener('resize', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (phase === 'playing') e.preventDefault();
      }
      keys.add(e.code);
      if (phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        sfx.unlock();
        phase = 'playing';
        resetLevel(false);
        pushHud();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const drawSprite = (
      c: CanvasRenderingContext2D,
      name: string,
      dx: number,
      dy: number,
      dw: number,
      dh: number
    ) => {
      const img = images[name];
      if (!img) return;
      c.drawImage(img, dx, dy, dw, dh);
    };

    let rafId = 0;
    let lastTs = performance.now();
    let timeSec = 0;
    let hudTimer = 0;

    const tick = (ts: number) => {
      rafId = requestAnimationFrame(tick);
      if (!ctx) return;
      const dt = Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      timeSec += dt;

      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) toast = null;
      }

      const { dpr, vw, vh, isPortrait, camScale, visW, visH } = getViewportWorldMetrics();

      // Update gentle ambient weather motes (snow in ice, embers in dark, sparkles elsewhere)
      for (const ap of ambient) {
        if (level.isDark) {
          ap.y -= ap.spdY * dt * 0.65;
          ap.x += Math.sin(timeSec * 1.1 + ap.phase) * 0.01 * dt;
          if (ap.y < -0.04) ap.y = 1.04;
        } else {
          ap.y += ap.spdY * dt * (level.hasSnow ? 1.35 : 0.45);
          ap.x += (ap.spdX + Math.sin(timeSec * 0.9 + ap.phase) * 0.012) * dt;
          if (ap.y > 1.04) ap.y = -0.04;
          if (ap.x > 1.04) ap.x = -0.04;
          if (ap.x < -0.04) ap.x = 1.04;
        }
      }

      // --- UPDATE ---
      if (phase === 'playing') {
        for (const sp of level.springs) {
          if (sp.bounceTimer > 0) sp.bounceTimer = Math.max(0, sp.bounceTimer - dt);
        }
        for (const pad of level.starPads) {
          if (pad.pressTimer > 0) pad.pressTimer = Math.max(0, pad.pressTimer - dt);
        }
        for (const po of level.portals) {
          if (po.cooldown > 0) po.cooldown = Math.max(0, po.cooldown - dt);
        }
        for (const bk of level.hitBlocks) {
          if (bk.bumpTimer > 0) bk.bumpTimer = Math.max(0, bk.bumpTimer - dt);
        }
        // Only animate clouds & hazards near the active viewport for crisp 60 FPS!
        for (const cl of level.clouds) {
          if (cl.x + cl.w < camX - 400 || cl.x > camX + visW + 400) continue;
          cl.y = cl.baseY + Math.sin(timeSec * 1.35 + cl.phase) * cl.amp;
          if (cl.bounceTimer > 0) cl.bounceTimer = Math.max(0, cl.bounceTimer - dt);
        }
        for (const hz of level.hazards) {
          if (hz.baseX < camX - 500 || hz.baseX > camX + visW + 500) continue;
          if (hz.stunTimer > 0) {
            hz.stunTimer = Math.max(0, hz.stunTimer - dt);
          } else {
            hz.x = hz.baseX + Math.sin(timeSec * hz.speed + hz.phase) * hz.rangeX;
            hz.y = hz.baseY + Math.cos(timeSec * hz.speed * 0.9 + hz.phase) * hz.rangeY;
          }
        }

        for (const pl of players) {
          if (pl.mushroomTimer > 0) pl.mushroomTimer = Math.max(0, pl.mushroomTimer - dt);
          if (pl.wingTimer > 0) pl.wingTimer = Math.max(0, pl.wingTimer - dt);
          if (pl.magnetTimer > 0) pl.magnetTimer = Math.max(0, pl.magnetTimer - dt);
          if (pl.shieldTimer > 0) pl.shieldTimer = Math.max(0, pl.shieldTimer - dt);
          if (pl.speedTimer > 0) pl.speedTimer = Math.max(0, pl.speedTimer - dt);
          if (pl.dustTimer > 0) pl.dustTimer = Math.max(0, pl.dustTimer - dt);
          if (pl.portalCooldown > 0) pl.portalCooldown = Math.max(0, pl.portalCooldown - dt);
          if (pl.pipeCooldown > 0) pl.pipeCooldown = Math.max(0, pl.pipeCooldown - dt);
          if (pl.invulnTimer > 0) pl.invulnTimer = Math.max(0, pl.invulnTimer - dt);

          // Soft bubble rescue floats kid gently back to safe ground
          if (pl.rescueTimer > 0) {
            pl.rescueTimer -= dt;
            pl.x += (pl.safeX - pl.x) * Math.min(1, dt * 6);
            pl.y += (pl.safeY - 40 - pl.y) * Math.min(1, dt * 6);
            pl.vx = 0;
            pl.vy = 0;
            if (pl.rescueTimer <= 0) {
              pl.y = pl.safeY;
              pl.grounded = true;
            }
            continue;
          }

          let moveX = 0;
          let jumpHeld = false;
          let downHeld = false;
          if (pl.slot === 0) {
            if (keys.has('KeyA') || (playerCount === 1 && keys.has('ArrowLeft'))) moveX -= 1;
            if (keys.has('KeyD') || (playerCount === 1 && keys.has('ArrowRight'))) moveX += 1;
            if (touchMoveDir !== 0) moveX = touchMoveDir;
            jumpHeld =
              keys.has('Space') ||
              keys.has('KeyW') ||
              (playerCount === 1 && keys.has('ArrowUp')) ||
              touchJumpHeld;
            downHeld = keys.has('KeyS') || (playerCount === 1 && keys.has('ArrowDown'));
          } else if (pl.slot === 1) {
            if (keys.has('ArrowLeft')) moveX -= 1;
            if (keys.has('ArrowRight')) moveX += 1;
            jumpHeld = keys.has('ArrowUp') || keys.has('Enter');
            downHeld = keys.has('ArrowDown');
          } else if (pl.slot === 2) {
            if (keys.has('KeyF')) moveX -= 1;
            if (keys.has('KeyH')) moveX += 1;
            jumpHeld = keys.has('KeyT');
            downHeld = keys.has('KeyG');
          } else {
            if (keys.has('KeyJ') || keys.has('Numpad4')) moveX -= 1;
            if (keys.has('KeyL') || keys.has('Numpad6')) moveX += 1;
            jumpHeld = keys.has('KeyI') || keys.has('Numpad8');
            downHeld = keys.has('KeyK') || keys.has('Numpad5');
          }

          // Clean Motion Camera for P1–P4: independent back-and-forth steering + latched jump trigger!
          let camJumpTriggered = false;
          if (controlMode === 'camera') {
            const ms = motionSlots[pl.slot];
            if (ms?.hasPose) {
              const dead = ms.jumpHeld ? 0.58 : 0.22;
              if (Math.abs(ms.moveX) > dead) {
                const scaled = Math.sign(ms.moveX) * Math.min(1, (Math.abs(ms.moveX) - dead) / 0.52);
                moveX = scaled;
              }
              if (ms.jumpHeld) jumpHeld = true;
              if (ms.jumpQueued) {
                camJumpTriggered = true;
                ms.jumpQueued = false;
              }
            }
          }

          if (Math.abs(moveX) > 0.08) pl.facing = moveX > 0 ? 1 : -1;

          // Relaxed slow-paced running speed so each 21–30 screen world lasts ~3–5 minutes!
          const runSpeed = pl.speedTimer > 0 ? SPEED_BOOST_RUN_SPEED : SLOW_RUN_SPEED;
          const targetVx = moveX * runSpeed;
          const accel = pl.grounded ? (pl.onIce ? 3.8 : 11) : 7.5;
          pl.vx += (targetVx - pl.vx) * Math.min(1, dt * accel);
          if (Math.abs(targetVx) < 4 && Math.abs(pl.vx) < 6) pl.vx = 0;

          if (pl.grounded) {
            pl.coyote = 0.14;
            pl.jumpsLeft = pl.wingTimer > 0 || pl.kidId === 'rosina' ? 2 : 1;
            pl.safeX = pl.x;
            pl.safeY = pl.y;
          } else {
            pl.coyote = Math.max(0, pl.coyote - dt);
          }

          const jumpEdge = (jumpHeld && !pl.prevJumpHeld) || camJumpTriggered;
          pl.prevJumpHeld = jumpHeld;
          const downEdge = downHeld && !pl.prevDownHeld;
          pl.prevDownHeld = downHeld;

          const baseJumpVy = pl.mushroomTimer > 0 ? -680 : -615;
          const airJumpVy = pl.mushroomTimer > 0 ? -600 : -550;

          if (jumpEdge) {
            if (pl.coyote > 0) {
              pl.vy = baseJumpVy;
              pl.grounded = false;
              pl.coyote = 0;
              pl.jumpsLeft = pl.wingTimer > 0 || pl.kidId === 'rosina' ? 1 : 0;
              pl.squashX = 0.84;
              pl.squashY = 1.18;
              sfx.playJump();
            } else if (pl.jumpsLeft > 0) {
              pl.vy = airJumpVy;
              pl.jumpsLeft -= 1;
              pl.squashX = 0.82;
              pl.squashY = 1.22;
              spawnSparkles(pl.x, pl.y - 12, 5, 'sparkle_cluster', 110);
              sfx.playJump();
            }
          }

          // Rosina's innate star flutter-glide & Wing Shoes glide!
          pl.vy += GRAVITY * dt;
          if ((pl.wingTimer > 0 || pl.kidId === 'rosina') && jumpHeld && pl.vy > 180) {
            pl.vy = 180;
          }

          const prevX = pl.x;
          const prevY = pl.y;
          let nextX = Math.max(46, Math.min(level.length - 46, pl.x + pl.vx * dt));
          const nextY = pl.y + pl.vy * dt;

          // Keep all multiplayer characters cleanly within the left half of the viewport with clean forward/backward room!
          if (playerCount > 1) {
            const leftMinX = camX + visW * 0.04;
            const leftMaxX = camX + visW * 0.50;
            if (nextX < leftMinX) {
              nextX = leftMinX;
              if (pl.vx < 0) pl.vx = 0;
            }
            if (nextX > leftMaxX && camX < level.length - visW - 40) {
              nextX = leftMaxX;
              if (pl.vx > 0) pl.vx *= 0.85;
            }
          }

          pl.x = nextX;
          pl.y = nextY;
          pl.grounded = false;
          pl.onIce = false;
          pl.onPipeWarp = false;

          // Platform collisions (culled near player for 60 FPS across massive worlds)
          for (const pf of level.platforms) {
            if (pf.x > pl.x + 220 || pf.x + pf.w < pl.x - 220) continue;
            if (pl.x + 22 > pf.x && pl.x - 22 < pf.x + pf.w) {
              let surfY = pf.y;
              if (pf.isStair) {
                const rel = (pl.x - pf.x) / pf.w;
                surfY = rel < 0.34 ? pf.y + 84 : rel < 0.67 ? pf.y + 42 : pf.y;
              }
              if (pl.vy >= 0 && prevY <= surfY + 26 && pl.y >= surfY) {
                if (prevY < surfY - 8) {
                  pl.squashX = 1.18;
                  pl.squashY = 0.84;
                }
                pl.y = surfY;
                pl.vy = 0;
                pl.grounded = true;
                if (pf.slippery) pl.onIce = true;
              }
            }
          }

          // Mario-style Brick & Golden Question Coin Blocks (stand on top, side collide, head-bump from underneath!)
          const sizeMul = pl.mushroomTimer > 0 ? 1.22 : 1.0;
          const heroHeadH = 108 * sizeMul;
          const prevHeadY = prevY - heroHeadH;
          const curHeadY = pl.y - heroHeadH;
          for (const bk of level.hitBlocks) {
            if (bk.broken || bk.x > pl.x + 140 || bk.x + bk.size < pl.x - 140) continue;
            const insideX = pl.x + 20 > bk.x && pl.x - 20 < bk.x + bk.size;
            if (insideX && pl.vy >= 0 && prevY <= bk.y + 22 && pl.y >= bk.y) {
              // Land cleanly on top of block
              if (prevY < bk.y - 8) {
                pl.squashX = 1.16;
                pl.squashY = 0.86;
              }
              pl.y = bk.y;
              pl.vy = 0;
              pl.grounded = true;
            } else if (
              insideX &&
              pl.vy < 0 &&
              prevHeadY >= bk.y + bk.size - 24 &&
              curHeadY <= bk.y + bk.size
            ) {
              // Head-bump block from underneath!
              pl.y = bk.y + bk.size + heroHeadH;
              pl.vy = 115;
              bk.bumpTimer = 0.22;
              if (bk.kind === 'question') {
                bk.kind = 'used';
                const cx = bk.x + bk.size * 0.5;
                if (bk.reward === 'power_mushroom') {
                  level.items.push({
                    x: cx,
                    y: bk.y - 38,
                    kind: 'power_mushroom',
                    phase: 0,
                  });
                  spawnSparkles(cx, bk.y - 16, 7, 'sparkle_cluster', 160);
                  showToast('POWER MUSHROOM!', 1.2);
                  sfx.playPowerUp();
                } else if (bk.reward === 'heart') {
                  level.items.push({ x: cx, y: bk.y - 38, kind: 'heart', phase: 0 });
                  spawnSparkles(cx, bk.y - 16, 6, 'heart', 140);
                  showToast('Bonus Heart!', 1.0);
                  sfx.playHeartCollect();
                } else if (bk.reward === 'candle') {
                  stars += 10;
                  spawnSparkles(cx, bk.y - 20, 9, 'sparkle_cluster', 190);
                  showToast('Birthday Candle! +10 Stars', 1.2);
                  sfx.playPowerUp();
                } else {
                  stars += 1;
                  sparkles.push({
                    x: cx,
                    y: bk.y - 18,
                    vx: 0,
                    vy: -260,
                    life: 0,
                    maxLife: 0.55,
                    size: 40,
                    sprite: 'star_coin',
                  });
                  spawnSparkles(cx, bk.y - 12, 4, 'sparkle_cluster', 120);
                  sfx.playLumPickup(stars);
                }
              } else if (bk.kind === 'brick') {
                const cx = bk.x + bk.size * 0.5;
                const cy = bk.y + bk.size * 0.5;
                if (pl.mushroomTimer > 0 || bk.hitsLeft <= 1) {
                  bk.broken = true;
                  stars += 2;
                  for (let si = 0; si < 6; si++) {
                    sparkles.push({
                      x: cx + (si % 2 === 0 ? -10 : 10),
                      y: cy,
                      vx: (si - 2.5) * 95 + (Math.random() - 0.5) * 40,
                      vy: -260 - Math.random() * 140,
                      life: 0,
                      maxLife: 0.72,
                      size: 26,
                      sprite: 'brick_block',
                      rot: Math.random() * Math.PI,
                      vrot: (si % 2 === 0 ? 1 : -1) * (5 + Math.random() * 4),
                    });
                  }
                  showToast('Brick Break! +2 Stars', 0.9);
                  sfx.playMushroomBounce();
                } else {
                  bk.hitsLeft -= 1;
                  stars += 1;
                  sparkles.push({
                    x: cx,
                    y: bk.y - 18,
                    vx: 0,
                    vy: -250,
                    life: 0,
                    maxLife: 0.5,
                    size: 38,
                    sprite: 'star_coin',
                  });
                  spawnSparkles(cx, bk.y - 8, 3, 'sparkle_cluster', 100);
                  sfx.playLumPickup(stars);
                }
              } else {
                sfx.playLumPickup(0);
              }
            } else if (insideX && pl.y > bk.y + 18 && curHeadY < bk.y + bk.size - 16) {
              if (prevX < bk.x) pl.x = bk.x - 20;
              else if (prevX > bk.x + bk.size) pl.x = bk.x + bk.size + 20;
              pl.vx = 0;
            }
          }

          // Bouncy Sky Cloud Platforms
          for (const cl of level.clouds) {
            if (cl.x > pl.x + 260 || cl.x + cl.w < pl.x - 260) continue;
            const topY = cl.y + 18;
            if (pl.x + 20 > cl.x + 14 && pl.x - 20 < cl.x + cl.w - 14) {
              if (pl.vy >= 0 && prevY <= topY + 28 && pl.y >= topY) {
                pl.y = topY;
                pl.vy = jumpHeld ? -635 : -515;
                pl.grounded = false;
                pl.jumpsLeft = pl.wingTimer > 0 || pl.kidId === 'rosina' ? 1 : 0;
                pl.squashX = 0.82;
                pl.squashY = 1.24;
                cl.bounceTimer = 0.32;
                spawnSparkles(pl.x, topY, 4, 'sparkle_cluster', 95);
                sfx.playMushroomBounce();
              }
            }
          }

          // Mario Plumbing Pipe solids + interactive warp trigger (press Down/S on glowing pipe!)
          for (const pp of level.pipes) {
            if (Math.abs(pp.x - pl.x) > 150) continue;
            const left = pp.x - pp.w * 0.44;
            const right = pp.x + pp.w * 0.44;
            const top = pp.y - pp.h + 14;
            const insideX = pl.x + 22 > left && pl.x - 22 < right;
            if (insideX && pl.vy >= 0 && prevY <= top + 24 && pl.y >= top) {
              pl.y = top;
              pl.vy = 0;
              pl.grounded = true;
              if (pp.warpToX !== undefined && pp.warpToY !== undefined) {
                pl.onPipeWarp = true;
                if (downEdge && pl.pipeCooldown <= 0) {
                  const wx = pp.warpToX;
                  const wy = pp.warpToY;
                  pl.x = wx;
                  pl.y = wy;
                  pl.vy = -220;
                  pl.pipeCooldown = 1.2;
                  if (playerCount > 1) {
                    players.forEach((other, idx) => {
                      if (other !== pl) {
                        other.x = Math.max(46, wx - (idx + 1) * 44);
                        other.y = wy;
                        other.vy = -180;
                        other.pipeCooldown = 1.2;
                      }
                    });
                    camX = Math.max(0, Math.min(level.length - visW, wx - visW * 0.36));
                  }
                  spawnSparkles(wx, wy - 24, 12, 'sparkle_cluster', 200);
                  showToast('PIPE WARP BONUS!', 1.4);
                  sfx.playPowerUp();
                }
              }
            } else if (pl.y > top + 22 && pl.y < pp.y + 8 && insideX) {
              if (prevX <= left) pl.x = left - 22;
              else if (prevX >= right) pl.x = right + 22;
              pl.vx = 0;
            }
          }

          // Soft rescue if kid slips below the world floor
          if (pl.y > WORLD_H + 140) {
            pl.rescueTimer = 0.85;
            spawnSparkles(pl.x, GROUND_Y, 6, 'bubble_shield', 120);
            showToast('Bubble Lift!', 1.0);
            sfx.playMushroomBounce();
          }

          // Bouncy Spring Pads
          for (const sp of level.springs) {
            if (Math.abs(pl.x - sp.x) > 90) continue;
            if (Math.abs(pl.x - sp.x) < 48 && pl.y >= sp.y - 46 && pl.y <= sp.y + 18 && pl.vy >= -40) {
              pl.vy = -805;
              pl.grounded = false;
              pl.jumpsLeft = pl.wingTimer > 0 || pl.kidId === 'rosina' ? 1 : 0;
              pl.squashX = 0.78;
              pl.squashY = 1.28;
              sp.bounceTimer = 0.3;
              spawnSparkles(sp.x, sp.y - 24, 7, 'sparkle_cluster', 160);
              sfx.playMushroomBounce();
            }
          }

          // Blue Star Switch Pads -> Bonus Star Coin shower!
          for (const pad of level.starPads) {
            if (pad.used || Math.abs(pl.x - pad.x) > 100) continue;
            if (Math.abs(pl.x - pad.x) < 56 && Math.abs(pl.y - pad.y) < 32) {
              pad.used = true;
              pad.pressTimer = 0.4;
              sfx.playPowerUp();
              showToast('STAR SHOWER!', 1.4);
              for (let k = -2; k <= 2; k++) {
                level.items.push({
                  x: pad.x + k * 56,
                  y: pad.y - 125 - Math.abs(k) * 14,
                  kind: 'star_coin',
                  phase: k * 0.6,
                });
              }
              spawnSparkles(pad.x, pad.y - 26, 10, 'sparkle_cluster', 200);
            }
          }

          // Rainbow Swirl Portal Warp
          for (const po of level.portals) {
            if (pl.portalCooldown > 0 || po.cooldown > 0 || Math.abs(pl.x - po.x) > 110) continue;
            if (Math.hypot(pl.x - po.x, pl.y - 52 - po.y) < 56) {
              pl.x = po.targetX;
              pl.y = po.targetY;
              pl.vy = -220;
              pl.portalCooldown = 1.6;
              po.cooldown = 1.0;
              if (playerCount > 1) {
                players.forEach((other, idx) => {
                  if (other !== pl) {
                    other.x = Math.max(46, po.targetX - (idx + 1) * 44);
                    other.y = po.targetY;
                    other.vy = -180;
                    other.portalCooldown = 1.6;
                  }
                });
                camX = Math.max(0, Math.min(level.length - visW, po.targetX - visW * 0.36));
              }
              spawnSparkles(po.targetX, po.targetY - 30, 12, 'sparkle_cluster', 210);
              showToast('RAINBOW WARP!', 1.3);
              sfx.playPowerUp();
            }
          }

          // Friendly Danger Bumpers (stompable OR blocked cleanly by Bubble Shield!)
          for (const hz of level.hazards) {
            if (hz.stunTimer > 0 || Math.abs(pl.x - hz.x) > 110) continue;
            const dist = Math.hypot(pl.x - hz.x, pl.y - 50 - hz.y);
            if (dist < hz.radius + 26) {
              // Playful bounce off top!
              if (pl.vy > 40 && pl.y < hz.y + 8) {
                pl.vy = -560;
                hz.stunTimer = 2.4;
                stars += 3;
                spawnSparkles(hz.x, hz.y, 7, 'sparkle_cluster', 160);
                showToast('Bonk! +3 Stars', 1.0);
                sfx.playMushroomBounce();
              } else if (pl.shieldTimer > 0) {
                pl.shieldTimer = Math.max(0, pl.shieldTimer - 2.5);
                hz.stunTimer = 2.2;
                spawnSparkles(hz.x, hz.y, 8, 'bubble_shield', 180);
                showToast('Shield Block!', 1.0);
                sfx.playMushroomBounce();
              } else if (pl.mushroomTimer > 0 && pl.invulnTimer <= 0) {
                pl.mushroomTimer = 0;
                pl.invulnTimer = 1.6;
                pl.vy = -340;
                hz.stunTimer = 2.0;
                spawnSparkles(pl.x, pl.y - 45, 7, 'sparkle_cluster', 150);
                showToast('Power Armor Saved You!', 1.2);
                sfx.playMushroomBounce();
              } else if (pl.invulnTimer <= 0) {
                hearts = Math.max(0, hearts - 1);
                pl.invulnTimer = 1.8;
                pl.vy = -380;
                pl.vx = -150 * pl.facing;
                spawnSparkles(pl.x, pl.y - 45, 7, 'heart', 140);
                sfx.playHurt();
                if (hearts <= 0) {
                  // Kid-friendly gentle bubble refill so toddlers never hit a frustrating game over!
                  hearts = MAX_HEARTS;
                  pl.rescueTimer = 0.9;
                  showToast('Fresh Hearts Rescue!', 1.6);
                } else {
                  showToast('Ouch! Watch Out!', 1.1);
                }
              }
            }
          }

          // Magnet pulls nearby Star Coins toward hero
          if (pl.magnetTimer > 0) {
            for (const it of level.items) {
              if (it.collected || it.kind !== 'star_coin' || Math.abs(pl.x - it.x) > 260) continue;
              const dx = pl.x - it.x;
              const dy = pl.y - 55 - it.y;
              const d = Math.hypot(dx, dy);
              if (d < 245 && d > 4) {
                it.x += (dx / d) * 430 * dt;
                it.y += (dy / d) * 430 * dt;
              }
            }
          }

          // Collectibles & Power-Ups
          for (const it of level.items) {
            if (it.collected || Math.abs(pl.x - it.x) > 95) continue;
            if (Math.hypot(pl.x - it.x, pl.y - 54 - it.y) < 58) {
              it.collected = true;
              if (it.kind === 'star_coin') {
                stars += 1;
                spawnSparkles(it.x, it.y, 4, 'sparkle_cluster', 120);
                sfx.playLumPickup(stars);
              } else if (it.kind === 'heart') {
                hearts = Math.min(MAX_HEARTS, hearts + 1);
                spawnSparkles(it.x, it.y, 6, 'heart', 140);
                showToast('+1 Heart!', 1.1);
                sfx.playHeartCollect();
              } else if (it.kind === 'gift_red' || it.kind === 'gift_teal') {
                gifts += 1;
                stars += 5;
                spawnSparkles(it.x, it.y, 8, 'sparkle_cluster', 175);
                showToast('Birthday Gift! +5 Stars', 1.4);
                sfx.playPowerUp();
              } else if (it.kind === 'wing_shoe') {
                pl.wingTimer = 11;
                spawnSparkles(it.x, it.y, 8, 'sparkle_cluster', 170);
                showToast('Wing Shoes! Double Jump!', 1.6);
                sfx.playPowerUp();
              } else if (it.kind === 'magnet') {
                pl.magnetTimer = 11;
                spawnSparkles(it.x, it.y, 8, 'sparkle_cluster', 170);
                showToast('Star Magnet!', 1.6);
                sfx.playPowerUp();
              } else if (it.kind === 'bubble_shield') {
                pl.shieldTimer = 12;
                spawnSparkles(it.x, it.y, 8, 'bubble_shield', 160);
                showToast('Bubble Shield!', 1.6);
                sfx.playPowerUp();
              } else if (it.kind === 'lightning_coin') {
                pl.speedTimer = 9;
                spawnSparkles(it.x, it.y, 8, 'sparkle_cluster', 190);
                showToast('Speed Dash!', 1.4);
                sfx.playPowerUp();
              } else if (it.kind === 'power_mushroom') {
                pl.mushroomTimer = 20;
                hearts = Math.min(MAX_HEARTS, hearts + 1);
                spawnSparkles(it.x, it.y, 10, 'sparkle_cluster', 200);
                showToast('SUPER MUSHROOM! Big Jump!', 1.8);
                sfx.playPowerUp();
              } else if (it.kind === 'candle') {
                stars += 10;
                spawnSparkles(it.x, it.y, 10, 'sparkle_cluster', 200);
                showToast('Birthday Candle! +10 Stars!', 1.6);
                sfx.playPowerUp();
              }
            }
          }

          // Smooth animations & lively heel dust puffs while running
          if (pl.grounded && Math.abs(pl.vx) > 16) {
            pl.runCycle += (Math.abs(pl.vx) / 140) * dt * 10.5;
            if (pl.dustTimer <= 0) {
              pl.dustTimer = 0.19;
              sparkles.push({
                x: pl.x - pl.facing * 18,
                y: pl.y - 6,
                vx: -pl.facing * 35,
                vy: -28 - Math.random() * 24,
                life: 0,
                maxLife: 0.34,
                size: 16,
                sprite: 'sparkle_cluster',
              });
            }
          }
          pl.squashX += (1 - pl.squashX) * Math.min(1, dt * 12);
          pl.squashY += (1 - pl.squashY) * Math.min(1, dt * 12);

          // Reach Aarav's Giant Birthday Cake Finale!
          if (pl.x >= level.goalX - 58) {
            phase = 'celebrate';
            players.forEach((p) => {
              p.celebrating = true;
              p.vx = 0;
            });
            spawnSparkles(level.goalX, level.goalY - 84, 20, 'sparkle_cluster', 270);
            spawnSparkles(level.goalX - 30, level.goalY - 120, 12, 'star_coin', 230);
            sfx.playVictory();
            pushHud();
            break;
          }
        }
      }

      // Sparkle & flying brick shard particles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const fx = sparkles[i];
        fx.life += dt;
        fx.vy += (fx.sprite === 'brick_block' ? 760 : 320) * dt;
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        if (fx.rot !== undefined && fx.vrot !== undefined) fx.rot += fx.vrot * dt;
        if (fx.life >= fx.maxLife) sparkles.splice(i, 1);
      }

      // --- MOVING VIEWPORT CAMERA ---
      // Anchor player(s) at 30–40% from the left edge so the right 60%+ showcases upcoming world!
      let minX = players[0]?.x ?? 260;
      let maxX = minX;
      let minY = players[0]?.y ?? GROUND_Y;
      for (const p of players) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
      }

      // In multiplayer, anchor leader near ~40% so ALL 4 characters stay within the left half!
      const anchorRatio = playerCount > 1 ? 0.40 : isPortrait ? 0.34 : 0.33;
      const focusX = playerCount > 1 ? maxX : players[0]?.x ?? 260;
      const targetCamX = Math.max(0, Math.min(level.length - visW, focusX - visW * anchorRatio));

      // Smooth right-to-left horizontal scrolling
      camX += (targetCamX - camX) * Math.min(1, dt * 4.8);

      // Anchor ground cleanly near the lower ~18% in both landscape AND portrait!
      const anchorCamY = isPortrait ? GROUND_Y + visH * 0.14 - visH : BASE_CAM_Y;
      smoothMinY += (minY - smoothMinY) * Math.min(1, dt * 2.5);
      const lift = smoothMinY < 370 ? (smoothMinY - 370) * 0.28 : 0;
      const targetCamY = Math.max(anchorCamY - 115, Math.min(anchorCamY + 8, anchorCamY + lift));
      camY += (targetCamY - camY) * Math.min(1, dt * 3.0);

      // --- RENDER ---
      ctx.save();
      ctx.scale(dpr, dpr);

      // 1) Sky Gradient Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
      skyGrad.addColorStop(0, level.skyTop);
      skyGrad.addColorStop(0.55, level.skyMid);
      skyGrad.addColorStop(1, level.skyLow);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, vw, vh);

      // Celestial sun / moon accent for dark castle vs sunny worlds
      const sunX = vw * 0.80 - (camX * 0.008) % (vw * 0.15);
      const sunY = vh * 0.18;
      const celGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, vh * 0.22);
      if (level.isDark) {
        celGrad.addColorStop(0, 'rgba(254, 243, 199, 0.85)');
        celGrad.addColorStop(0.24, 'rgba(196, 181, 253, 0.28)');
        celGrad.addColorStop(1, 'rgba(13, 11, 36, 0)');
      } else {
        celGrad.addColorStop(0, 'rgba(255, 251, 235, 0.82)');
        celGrad.addColorStop(0.32, 'rgba(253, 224, 71, 0.22)');
        celGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = celGrad;
      ctx.fillRect(0, 0, vw, vh * 0.6);

      // Ground screen Y for consistent horizon placement across portrait & landscape
      const horizonY = (GROUND_Y - camY) * camScale;

      // 2) Far Clouds Layer (0.10x parallax — native aspect scaled by camScale!)
      const farCloudSpan = vw + 520 * camScale;
      ctx.save();
      ctx.globalAlpha = level.isDark ? 0.24 : 0.72;
      for (let i = 0; i < 6; i++) {
        const sp = i % 2 === 0 ? 'cloud_a' : 'cloud_b';
        const en = manifest?.sprites[sp];
        const ch = (i % 2 === 0 ? 84 : 64) * camScale;
        const cw = ch * ((en?.w ?? 292) / Math.max(1, en?.h ?? 188));
        const cx =
          ((((i * 340 + timeSec * 9 - camX * 0.10) * camScale) % farCloudSpan) + farCloudSpan) %
            farCloudSpan -
          260 * camScale;
        const cy = Math.max(8, horizonY * (0.10 + (i % 2) * 0.16));
        drawSprite(ctx, sp, cx, cy, cw, ch);
      }
      ctx.restore();

      // 3) Mid Drifting Clouds Layer (0.18x parallax — native aspect scaled by camScale!)
      ctx.save();
      ctx.globalAlpha = level.isDark ? 0.34 : 0.86;
      for (let i = 0; i < 5; i++) {
        const sp = i % 2 === 0 ? 'cloud_b' : 'cloud_a';
        const en = manifest?.sprites[sp];
        const ch = (i % 2 === 0 ? 60 : 76) * camScale;
        const cw = ch * ((en?.w ?? 340) / Math.max(1, en?.h ?? 139));
        const cx =
          ((((i * 420 + 130 + timeSec * 15 - camX * 0.18) * camScale) % farCloudSpan) + farCloudSpan) %
            farCloudSpan -
          260 * camScale;
        const cy = Math.max(12, horizonY * (0.26 + (i % 3) * 0.11));
        drawSprite(ctx, sp, cx, cy, cw, ch);
      }
      ctx.restore();

      // 4) Distant Hills (0.28x parallax — native 363×145 aspect anchored cleanly to horizon!)
      const hillEntry = manifest?.sprites.green_hills;
      const hillAspect = (hillEntry?.w ?? 363) / Math.max(1, hillEntry?.h ?? 145);
      const farHillH = 195 * camScale;
      const farHillW = farHillH * hillAspect;
      const farStep = farHillW * 0.84;
      const farOffset = -(((camX * 0.28) * camScale) % farStep);
      ctx.save();
      ctx.globalAlpha = level.isDark ? 0.42 : 0.62;
      for (let hx = farOffset - farStep; hx < vw + farStep; hx += farStep) {
        drawSprite(ctx, 'green_hills', hx, horizonY - farHillH * 0.88, farHillW, farHillH);
      }
      ctx.fillStyle = level.farHillColor;
      ctx.fillRect(0, horizonY - 22 * camScale, vw, vh - (horizonY - 22 * camScale));
      ctx.restore();

      // Closer rolling hills band (0.36x parallax)
      const nearHillH = 165 * camScale;
      const nearHillW = nearHillH * hillAspect;
      const hillStep = nearHillW * 0.86;
      const hillOffset = -(((camX * 0.36) * camScale) % hillStep);
      ctx.save();
      ctx.globalAlpha = level.isDark ? 0.52 : 0.90;
      for (let hx = hillOffset - hillStep; hx < vw + hillStep; hx += hillStep) {
        drawSprite(ctx, 'green_hills', hx, horizonY - nearHillH * 0.72, nearHillW, nearHillH);
      }
      ctx.restore();

      // 5) Midground Scenery Layer (0.48x parallax — scaled cleanly with camScale!)
      ctx.save();
      ctx.globalAlpha = level.isDark ? 0.50 : 0.68;
      const midBaseY = horizonY + 18 * camScale;
      for (const ms of level.midScenery) {
        const sx = (ms.x - camX * 0.48) * camScale;
        if (sx < -260 * camScale || sx > vw + 260 * camScale) continue;
        const entry = manifest?.sprites[ms.kind];
        const w = (entry?.w ?? 200) * ms.scale * 0.62 * camScale;
        const h = (entry?.h ?? 220) * ms.scale * 0.62 * camScale;
        drawSprite(ctx, ms.kind, sx - w * 0.5, midBaseY - h, w, h);
      }
      ctx.restore();

      // --- 6) World Space Transform (1.0x scrolling viewport) ---
      ctx.save();
      ctx.scale(camScale, camScale);
      ctx.translate(-camX, -camY);

      // Behind props (trees, Xmas trees, candy canes, caves, tunnels, danger signs, lanterns, banners, balloons)
      for (const pr of level.props) {
        if (!pr.behind) continue;
        if (pr.x < camX - 380 || pr.x > camX + visW + 380) continue;
        const entry = manifest?.sprites[pr.kind];
        const mul =
          pr.kind === 'green_tree' || pr.kind === 'xmas_tree'
            ? 0.88
            : pr.kind === 'balloons'
            ? 0.54
            : pr.kind === 'star_flag'
            ? 0.58
            : pr.kind === 'pennant_banner'
            ? 0.72
            : pr.kind === 'candy_cane'
            ? 0.62
            : pr.kind === 'danger_sign'
            ? 0.56
            : pr.kind === 'castle_lantern'
            ? 0.62
            : 0.78;
        const sc = (pr.scale ?? 1) * mul;
        const w = (entry?.w ?? 180) * sc;
        const h = (entry?.h ?? 180) * sc;
        const bob = pr.kind === 'balloons' ? Math.sin(timeSec * 2.1 + pr.x * 0.01) * 9 : 0;

        // Warm glowing lantern halo in dark castle / night zones
        if (pr.kind === 'castle_lantern') {
          const lx = pr.x;
          const ly = pr.y - h * 0.62;
          const glow = ctx.createRadialGradient(lx, ly, 8, lx, ly, level.isDark ? 185 : 95);
          glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
          glow.addColorStop(0.45, 'rgba(251, 146, 60, 0.22)');
          glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lx, ly, level.isDark ? 185 : 95, 0, Math.PI * 2);
          ctx.fill();
        }

        drawSprite(ctx, pr.kind, pr.x - w * 0.5, pr.y - h + bob, w, h);
      }

      // Playable Platforms & Ground
      for (const pf of level.platforms) {
        if (pf.x + pf.w < camX - 80 || pf.x > camX + visW + 80) continue;
        drawSprite(ctx, pf.kind, pf.x, pf.y, pf.w, pf.h);
      }

      // Mario-style Brick & Question Coin Blocks
      for (const bk of level.hitBlocks) {
        if (bk.broken || bk.x + bk.size < camX - 80 || bk.x > camX + visW + 80) continue;
        const bumpOff = bk.bumpTimer > 0 ? Math.sin((bk.bumpTimer / 0.22) * Math.PI) * 14 : 0;
        if (bk.kind === 'question') {
          const glow = ctx.createRadialGradient(
            bk.x + bk.size * 0.5,
            bk.y + bk.size * 0.5 - bumpOff,
            8,
            bk.x + bk.size * 0.5,
            bk.y + bk.size * 0.5 - bumpOff,
            bk.size * 0.85
          );
          const alpha = 0.25 + Math.sin(timeSec * 5 + bk.x * 0.02) * 0.1;
          glow.addColorStop(0, `rgba(253, 224, 71, ${alpha})`);
          glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(bk.x + bk.size * 0.5, bk.y + bk.size * 0.5 - bumpOff, bk.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        const key =
          bk.kind === 'question' ? 'question_block' : bk.kind === 'used' ? 'used_block' : 'brick_block';
        drawSprite(ctx, key, bk.x, bk.y - bumpOff, bk.size, bk.size);
      }

      // Bouncy Sky Clouds
      for (const cl of level.clouds) {
        if (cl.x + cl.w < camX - 80 || cl.x > camX + visW + 80) continue;
        const squash = cl.bounceTimer > 0 ? Math.sin((cl.bounceTimer / 0.32) * Math.PI) * 0.18 : 0;
        const cw = cl.w * (1 + squash);
        const ch = cl.h * (1 - squash * 0.8);
        drawSprite(ctx, cl.sprite, cl.x - (cw - cl.w) * 0.5, cl.y + (cl.h - ch) * 0.5, cw, ch);
      }

      // Mario Plumbing Pipes
      for (const pp of level.pipes) {
        if (pp.x + pp.w < camX - 80 || pp.x - pp.w > camX + visW + 80) continue;
        if (pp.warpToX !== undefined) {
          // Subtle golden warp halo so players spot interactive warp pipes instantly
          const pulse = 0.22 + Math.sin(timeSec * 4 + pp.x * 0.01) * 0.10;
          const halo = ctx.createRadialGradient(
            pp.x,
            pp.y - pp.h + 12,
            10,
            pp.x,
            pp.y - pp.h + 12,
            68
          );
          halo.addColorStop(0, `rgba(253, 224, 71, ${pulse + 0.22})`);
          halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y - pp.h + 12, 68, 0, Math.PI * 2);
          ctx.fill();
        }
        drawSprite(ctx, pp.kind, pp.x - pp.w * 0.5, pp.y - pp.h + 8, pp.w, pp.h);
      }

      // Foreground birthday cake goal
      for (const pr of level.props) {
        if (pr.behind) continue;
        if (pr.x < camX - 380 || pr.x > camX + visW + 380) continue;
        const entry = manifest?.sprites[pr.kind];
        const sc = (pr.scale ?? 1) * 0.64;
        const w = (entry?.w ?? 180) * sc;
        const h = (entry?.h ?? 180) * sc;
        drawSprite(ctx, pr.kind, pr.x - w * 0.5, pr.y - h, w, h);
      }

      // Springs
      for (const sp of level.springs) {
        if (sp.x < camX - 80 || sp.x > camX + visW + 80) continue;
        const stretch = sp.bounceTimer > 0 ? 1 + Math.sin((sp.bounceTimer / 0.3) * Math.PI) * 0.38 : 1;
        const w = 70;
        const h = 78 * stretch;
        drawSprite(ctx, 'spring_pad', sp.x - w * 0.5, sp.y - h + 6, w, h);
      }

      // Blue Star Switch Pads
      for (const pad of level.starPads) {
        if (pad.x < camX - 100 || pad.x > camX + visW + 100) continue;
        const w = 96;
        const h = pad.used ? 30 : 42;
        drawSprite(ctx, 'blue_star_pad', pad.x - w * 0.5, pad.y - h + 6, w, h);
      }

      // Rainbow Swirl Portals
      for (const po of level.portals) {
        if (po.x < camX - 120 || po.x > camX + visW + 120) continue;
        const sz = 112;
        ctx.save();
        ctx.translate(po.x, po.y);
        ctx.rotate(timeSec * 2.2);
        drawSprite(ctx, 'rainbow_portal', -sz * 0.5, -sz * 0.5, sz, sz);
        ctx.restore();
      }

      // Collectibles & Power-Ups
      for (const it of level.items) {
        if (it.collected) continue;
        if (it.x < camX - 80 || it.x > camX + visW + 80) continue;
        const bob = Math.sin(timeSec * 3.2 + it.phase) * 7;
        const sz =
          it.kind === 'gift_red' || it.kind === 'gift_teal'
            ? 64
            : it.kind === 'power_mushroom'
            ? 64
            : it.kind === 'star_coin'
            ? 50
            : it.kind === 'candle'
            ? 62
            : 58;
        if (it.kind === 'power_mushroom') {
          const mg = ctx.createRadialGradient(it.x, it.y + bob, 6, it.x, it.y + bob, 48);
          mg.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
          mg.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(it.x, it.y + bob, 48, 0, Math.PI * 2);
          ctx.fill();
        }
        drawSprite(ctx, it.kind, it.x - sz * 0.5, it.y + bob - sz * 0.5, sz, sz);
      }

      // Friendly Danger Bumpers
      for (const hz of level.hazards) {
        if (hz.x < camX - 100 || hz.x > camX + visW + 100) continue;
        ctx.save();
        if (hz.stunTimer > 0) ctx.globalAlpha = 0.42;
        ctx.translate(hz.x, hz.y);
        ctx.rotate(Math.sin(timeSec * 4.5 + hz.phase) * 0.22);
        drawSprite(ctx, 'danger_bumper', -40, -44, 80, 92);
        ctx.restore();
      }

      // Playable Heroes — ~16.4% of screen height (118 / 720), scaled 1.24x with Super Mushroom & articulated running legs!
      for (const pl of players) {
        const isRunning = pl.grounded && Math.abs(pl.vx) > 16;
        const pose = pl.celebrating
          ? 'celebrate'
          : !pl.grounded
          ? 'jump'
          : isRunning
          ? 'run'
          : 'idle';
        const spriteKey = `${pl.kidId}_${pose}`;
        const img = images[spriteKey];
        const entry = manifest?.sprites[spriteKey];
        const sizeMul = pl.mushroomTimer > 0 ? 1.24 : 1.0;
        const targetH = (pose === 'celebrate' ? 126 : 118) * sizeMul;
        const aspect = entry ? entry.w / Math.max(1, entry.h) : 0.72;
        const drawW = targetH * aspect;
        const drawH = targetH;
        const hopBob = isRunning ? Math.abs(Math.sin(pl.runCycle)) * 9 : 0;
        const tilt = isRunning ? Math.sin(pl.runCycle) * 0.055 + 0.04 : 0;

        // Soft contact shadow
        ctx.fillStyle = level.isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.ellipse(pl.x, pl.y + 2, 27 * sizeMul * pl.squashX, 7 * sizeMul, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        if (pl.invulnTimer > 0 && Math.floor(timeSec * 12) % 2 === 0) ctx.globalAlpha = 0.48;
        ctx.translate(pl.x, pl.y - hopBob);
        ctx.scale(pl.facing * pl.squashX, pl.squashY);

        if (isRunning && img && img.width > 0 && img.height > 0) {
          if (pl.kidId === 'rosina') {
            // Smooth flowing gown animation for Rosalina
            const split = 0.62;
            const shTop = Math.round(img.height * split);
            const dhTop = drawH * split;
            const sway = Math.sin(pl.runCycle) * 5.5;
            ctx.save();
            ctx.rotate(tilt * 0.7);
            ctx.drawImage(img, 0, 0, img.width, shTop, -drawW * 0.5, -drawH + 6, drawW, dhTop + 2);
            ctx.drawImage(
              img,
              0,
              shTop,
              img.width,
              img.height - shTop,
              -drawW * 0.5 - sway,
              -drawH + 6 + dhTop,
              drawW + Math.abs(sway) * 0.5,
              drawH - dhTop
            );
            ctx.restore();
          } else {
            // True split-body running/walking leg stride for Mario, Aarav, Maya, Leo & Zoe!
            const split = 0.64;
            const shTop = Math.round(img.height * split);
            const shBot = img.height - shTop;
            const dhTop = drawH * split;
            const dhBot = drawH - dhTop;
            const hipY = -drawH + 6 + dhTop;
            const legHalfSrc = Math.round(img.width * 0.56); // slight overlap across center seam
            const legHalfDst = drawW * 0.56;
            const stride = Math.sin(pl.runCycle);
            const strideAmp = Math.min(1, Math.abs(pl.vx) / 145);
            const swingX = stride * 12 * strideAmp;
            const leftLift = Math.max(0, -stride) * 9 * strideAmp;
            const rightLift = Math.max(0, stride) * 9 * strideAmp;
            const leftRot = stride * 0.22 * strideAmp;
            const rightRot = -stride * 0.22 * strideAmp;

            // Back / left leg half
            ctx.save();
            ctx.translate(-drawW * 0.04 + swingX, hipY - leftLift);
            ctx.rotate(leftRot);
            ctx.drawImage(img, 0, shTop, legHalfSrc, shBot, -drawW * 0.46, 0, legHalfDst, dhBot);
            ctx.restore();

            // Front / right leg half
            ctx.save();
            ctx.translate(drawW * 0.04 - swingX, hipY - rightLift);
            ctx.rotate(rightRot);
            ctx.drawImage(
              img,
              img.width - legHalfSrc,
              shTop,
              legHalfSrc,
              shBot,
              -drawW * 0.1,
              0,
              legHalfDst,
              dhBot
            );
            ctx.restore();

            // Upper torso with lively counter-bounce & slight forward lean
            ctx.save();
            ctx.rotate(tilt);
            ctx.drawImage(img, 0, 0, img.width, shTop, -drawW * 0.5, -drawH + 6, drawW, dhTop + 4);
            ctx.restore();
          }
        } else {
          ctx.rotate(tilt);
          drawSprite(ctx, spriteKey, -drawW * 0.5, -drawH + 6, drawW, drawH);
        }
        ctx.restore();

        // Active Bubble Shield / Rescue Bubble overlay
        if (pl.shieldTimer > 0 || pl.rescueTimer > 0) {
          ctx.save();
          ctx.globalAlpha = pl.rescueTimer > 0 ? 0.74 : 0.36;
          const bSz = 128 * sizeMul;
          drawSprite(ctx, 'bubble_shield', pl.x - bSz * 0.5, pl.y - bSz * 0.96, bSz, bSz);
          ctx.restore();
        }
      }

      // Sparkle, spinning coins & brick shard bursts
      for (const fx of sparkles) {
        const a = Math.max(0, 1 - fx.life / fx.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        if (fx.rot !== undefined) {
          ctx.translate(fx.x, fx.y);
          ctx.rotate(fx.rot);
          drawSprite(ctx, fx.sprite, -fx.size * 0.5, -fx.size * 0.5, fx.size, fx.size);
        } else {
          drawSprite(ctx, fx.sprite, fx.x - fx.size * 0.5, fx.y - fx.size * 0.5, fx.size, fx.size);
        }
        ctx.restore();
      }

      ctx.restore(); // end world transform

      // 7) Subtle Foreground Parallax Scenery (1.22x speed, scaled cleanly by camScale!)
      ctx.save();
      ctx.globalAlpha = level.isDark ? 0.45 : 0.60;
      for (const fg of level.fgScenery) {
        const fx = (fg.x - camX * 1.22) * camScale;
        if (fx < -240 * camScale || fx > vw + 240 * camScale) continue;
        const entry = manifest?.sprites[fg.kind];
        const w = (entry?.w ?? 200) * fg.scale * camScale;
        const h = (entry?.h ?? 150) * fg.scale * camScale;
        drawSprite(ctx, fg.kind, fx - w * 0.5, vh - h * 0.44, w, h);
      }
      ctx.restore();

      // 8) Atmospheric snow / embers / sparkles
      ctx.save();
      for (const ap of ambient) {
        const px = ap.x * vw;
        const py = ap.y * vh;
        if (level.hasSnow) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.beginPath();
          ctx.arc(px, py, ap.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (level.isDark) {
          ctx.fillStyle = 'rgba(253, 186, 116, 0.55)';
          ctx.beginPath();
          ctx.arc(px, py, ap.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.beginPath();
          ctx.arc(px, py, ap.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.restore(); // end dpr scale

      hudTimer += dt;
      if (hudTimer >= 0.1 && phase === 'playing') {
        hudTimer = 0;
        pushHud();
      }
    };

    rafId = requestAnimationFrame(tick);

    return {
      unmount: () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        resizeTimers.forEach((id) => window.clearTimeout(id));
        ro?.disconnect();
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onOrientationChange);
        window.visualViewport?.removeEventListener('resize', onResize);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        hudRoot.unmount();
        rootEl.remove();
      },
      setSoundEnabled: (enabled: boolean) => sfx.setEnabled(enabled),
      setControlMode: (mode: ControlMode) => {
        controlMode = mode;
        pushHud();
      },
      applyMotionInput: (frame: MotionInputFrame) => {
        for (let i = 0; i < 4; i++) {
          const p = frame.players?.[i] ?? (i === 0 ? frame : i === 1 ? frame.player2 : undefined);
          const prevQueued = motionSlots[i]?.jumpQueued ?? false;
          motionSlots[i] = {
            hasPose: Boolean(p?.hasPose),
            moveX: p?.moveX ?? 0,
            jumpHeld: Boolean(p?.jumpHeld),
            jumpQueued: prevQueued || Boolean(p?.jumpTriggered),
          };
        }
      },
    };
  },
};
