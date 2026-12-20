export const MARIO_FLOOR_COUNT = 15;
export const MARIO_FLOOR_HEIGHT = 3.8;

export type MarioBlockKind = 'brick' | 'question' | 'stone' | 'cloud';
export type MarioBlockReward =
  | 'coin'
  | 'mushroom'
  | 'fireflower'
  | 'propeller'
  | 'iceflower'
  | 'heartpower'
  | 'heartlife'
  | 'star'
  | 'oneup';
export type MarioEnemyKind = 'shroom' | 'turtle' | 'wingturtle' | 'piranha' | 'boss';

export interface MarioPlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'grass' | 'cavern' | 'cloud' | 'castle' | 'coral' | 'obsidian';
  oneWay?: boolean;
  moving?: { axis: 'x' | 'y'; amp: number; speed: number; phase?: number };
}

export interface MarioBlockDef {
  x: number;
  y: number;
  kind: MarioBlockKind;
  reward?: MarioBlockReward;
}

export interface MarioPipeDef {
  x: number;
  y: number;
  height: number;
  hasPiranha?: boolean;
}

export interface MarioSpringDef {
  x: number;
  y: number;
}

export interface MarioFireBarDef {
  x: number;
  y: number;
  length: number;
  speed: number;
}

export interface MarioEnemyDef {
  x: number;
  y: number;
  kind: MarioEnemyKind;
  minX: number;
  maxX: number;
  speed: number;
}

export interface MarioCoinDef {
  x: number;
  y: number;
}

export interface MarioHeartDef {
  x: number;
  y: number;
}

export interface MarioFloorSignpostDef {
  floor: number;
  x: number;
  y: number;
}

export interface MarioWorldDef {
  index: number;
  code: string;
  name: string;
  subtitle: string;
  theme: 'meadow' | 'cavern' | 'sky' | 'fortress' | 'lagoon' | 'citadel';
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  length: number;
  pitY: number;
  floors: number;
  floorHeight: number;
  checkpointX: number;
  checkpointY: number;
  goalX: number;
  goalY: number;
  isVerticalClimb: boolean;
  hasBoss?: boolean;
  bossName?: string;
  floorSignposts: MarioFloorSignpostDef[];
  platforms: MarioPlatformDef[];
  blocks: MarioBlockDef[];
  pipes: MarioPipeDef[];
  springs: MarioSpringDef[];
  fireBars: MarioFireBarDef[];
  enemies: MarioEnemyDef[];
  coins: MarioCoinDef[];
  hearts: MarioHeartDef[];
}

interface WorldRecipe {
  index: number;
  code: string;
  name: string;
  subtitle: string;
  theme: MarioWorldDef['theme'];
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  platformStyle: MarioPlatformDef['style'];
  accentStyle: MarioPlatformDef['style'];
  enemySpeed: number;
  fireBarCount: number;
  piranhaEvery: number;
  hasBoss?: boolean;
  bossName?: string;
}

/**
 * Builds a TRUE large classic horizontal scrolling Super Mario world (228 units wide)!
 * Smooth rolling meadows, broad ground plateaus, fun jumpable gaps, optional elevated bonus bridges
 * and high sky coin highways — NO vertical staircase climbing!
 */
function buildGiantHorizontalWorld(recipe: WorldRecipe): MarioWorldDef {
  const stageLength = 228;
  const totalZones = MARIO_FLOOR_COUNT; // 15 horizontal progress zones across the giant world

  const platforms: MarioPlatformDef[] = [];
  const rawBlocks: MarioBlockDef[] = [];
  const pipes: MarioPipeDef[] = [];
  const springs: MarioSpringDef[] = [];
  const fireBars: MarioFireBarDef[] = [];
  const enemies: MarioEnemyDef[] = [];
  const rawCoins: MarioCoinDef[] = [];
  const rawHearts: MarioHeartDef[] = [];
  const floorSignposts: MarioFloorSignpostDef[] = [];

  const powerCycle: MarioBlockReward[] = [
    'heartpower',
    'fireflower',
    'propeller',
    'iceflower',
    'mushroom',
    'heartlife',
    'star',
    'oneup',
  ];

  const addGroundSegment = (
    xStart: number,
    xEnd: number,
    topY: number,
    style: MarioPlatformDef['style'] = recipe.platformStyle
  ) => {
    const w = xEnd - xStart;
    const h = 3.2;
    platforms.push({
      x: (xStart + xEnd) * 0.5,
      y: topY - h * 0.5,
      w,
      h,
      style,
      oneWay: false,
    });
  };

  // --- SECTION 1: Grand Opening Snowy Christmas Meadow (x = -2 .. 42, y = 0) ---
  addGroundSegment(-2, 42, 0);

  // Starter ? power blocks right in easy view near spawn (including Heart Power & Heart Life!)
  rawBlocks.push(
    { x: 11.2, y: 2.35, kind: 'question', reward: 'mushroom' },
    { x: 12.6, y: 2.35, kind: 'brick' },
    { x: 14.0, y: 2.35, kind: 'question', reward: 'heartpower' },
    { x: 15.4, y: 2.35, kind: 'brick' },
    { x: 16.8, y: 2.35, kind: 'question', reward: 'fireflower' },
    { x: 18.2, y: 2.35, kind: 'question', reward: 'propeller' },
    { x: 19.6, y: 2.35, kind: 'question', reward: 'iceflower' },
    { x: 21.0, y: 2.35, kind: 'question', reward: 'heartlife' }
  );
  // Optional overhead sky coin deck right above starter area
  platforms.push({
    x: 16.1,
    y: 5.1,
    w: 11.0,
    h: 0.65,
    style: recipe.accentStyle,
    oneWay: true,
  });
  for (let i = 0; i < 6; i++) {
    rawCoins.push({ x: 12.1 + i * 1.6, y: 6.2 });
  }
  rawHearts.push({ x: 16.1, y: 7.0 });

  springs.push({ x: 24.4, y: 0 }, { x: 37.8, y: 0 });
  pipes.push({ x: 28.6, y: 0, height: 1.55, hasPiranha: false });

  for (let i = 0; i < 8; i++) {
    rawCoins.push({ x: 5.0 + i * 1.35, y: 1.0 + Math.sin((i / 7) * Math.PI) * 0.85 });
  }
  for (let i = 0; i < 6; i++) {
    rawCoins.push({ x: 30.8 + i * 1.25, y: 1.05 + (i % 2 === 0 ? 0 : 0.45) });
  }
  rawHearts.push({ x: 8.6, y: 1.5 }, { x: 26.2, y: 2.9 }, { x: 34.4, y: 2.2 });

  enemies.push(
    { x: 23.0, y: 0.55, kind: 'shroom', minX: 16.0, maxX: 26.0, speed: recipe.enemySpeed * 0.82 },
    { x: 34.8, y: 0.55, kind: 'shroom', minX: 30.2, maxX: 39.5, speed: recipe.enemySpeed * 0.88 }
  );

  // --- SECTIONS 2..6: Sweeping Classic Mario Plains, Pipes & Bonus Cloud Bridges (x = 45 .. 101) ---
  const firstHalfSegs: Array<{
    x0: number;
    x1: number;
    topY: number;
    bonusY?: number;
    movingBridge?: boolean;
    pipeOffset?: number;
    enemyKind?: MarioEnemyKind;
  }> = [
    { x0: 45.2, x1: 63.0, topY: 0, bonusY: 3.6, pipeOffset: 5.5, enemyKind: 'turtle' },
    { x0: 66.2, x1: 83.4, topY: 0.6, bonusY: 4.5, movingBridge: true, enemyKind: 'shroom' },
    { x0: 86.6, x1: 101.2, topY: 0, bonusY: 3.8, pipeOffset: 9.8, enemyKind: 'turtle' },
  ];

  firstHalfSegs.forEach((seg, sIdx) => {
    addGroundSegment(seg.x0, seg.x1, seg.topY);
    const midX = (seg.x0 + seg.x1) * 0.5;
    const width = seg.x1 - seg.x0;

    // Coin arc guiding the player right across the gap into this segment!
    for (let g = -2; g <= 2; g++) {
      rawCoins.push({
        x: seg.x0 - 1.6 + g * 0.72,
        y: Math.max(seg.topY, 0) + 1.9 + (2 - Math.abs(g)) * 0.48,
      });
    }

    // Ground coin run & floating heart
    for (let c = 0; c < 6; c++) {
      const cx = seg.x0 + 2.2 + c * ((width - 4.4) / 5);
      rawCoins.push({ x: cx, y: seg.topY + 1.05 + (c % 2 === 0 ? 0 : 0.4) });
    }
    rawHearts.push({ x: midX, y: seg.topY + 2.1 });

    // Classic question/brick block cluster
    const rw1 = powerCycle[(sIdx * 2 + recipe.index) % powerCycle.length];
    const rw2 = powerCycle[(sIdx * 2 + recipe.index + 3) % powerCycle.length];
    rawBlocks.push(
      { x: midX - 2.6, y: seg.topY + 2.45, kind: 'question', reward: rw1 },
      { x: midX - 1.3, y: seg.topY + 2.45, kind: 'brick' },
      { x: midX, y: seg.topY + 2.45, kind: 'question', reward: rw2 },
      { x: midX + 1.3, y: seg.topY + 2.45, kind: 'brick' }
    );

    if (seg.pipeOffset !== undefined) {
      pipes.push({
        x: seg.x0 + seg.pipeOffset,
        y: seg.topY,
        height: 1.6 + (sIdx % 2) * 0.4,
        hasPiranha: (sIdx + recipe.index) % recipe.piranhaEvery === 0,
      });
    }

    springs.push({ x: seg.x1 - 2.2, y: seg.topY });

    if (seg.bonusY !== undefined) {
      platforms.push({
        x: midX,
        y: seg.bonusY,
        w: 9.6,
        h: 0.62,
        style: recipe.accentStyle,
        oneWay: true,
        moving: seg.movingBridge
          ? { axis: 'x', amp: 2.2, speed: 1.25, phase: sIdx + recipe.index }
          : undefined,
      });
      for (let c = -3.2; c <= 3.2; c += 1.6) {
        rawCoins.push({ x: midX + c, y: seg.bonusY + 1.15 });
      }
      rawHearts.push({ x: midX + 2.2, y: seg.bonusY + 1.85 });
    }

    enemies.push({
      x: midX + 3.0,
      y: seg.topY + 0.55,
      kind: seg.enemyKind ?? 'shroom',
      minX: seg.x0 + 2.0,
      maxX: seg.x1 - 2.8,
      speed: recipe.enemySpeed,
    });
  });

  // --- SECTION 7: Grand Mid-Level Checkpoint Courtyard (x = 104 .. 124, y = 0) ---
  const checkpointX = 114.0;
  const checkpointY = 0;
  addGroundSegment(104.2, 124.2, 0);

  rawBlocks.push(
    { x: checkpointX - 6.0, y: 2.45, kind: 'question', reward: 'heartpower' },
    { x: checkpointX - 4.6, y: 2.45, kind: 'question', reward: 'mushroom' },
    { x: checkpointX - 3.2, y: 2.45, kind: 'question', reward: 'fireflower' },
    { x: checkpointX + 3.2, y: 2.45, kind: 'question', reward: 'propeller' },
    { x: checkpointX + 4.6, y: 2.45, kind: 'question', reward: 'heartlife' },
    { x: checkpointX + 6.0, y: 2.45, kind: 'question', reward: 'star' }
  );
  for (let c = 0; c < 9; c++) {
    rawCoins.push({ x: checkpointX - 7.4 + c * 1.85, y: 1.15 + Math.sin((c / 8) * Math.PI) * 0.7 });
  }
  rawHearts.push(
    { x: checkpointX - 2.0, y: 1.9 },
    { x: checkpointX + 2.0, y: 1.9 }
  );
  springs.push({ x: checkpointX - 8.2, y: 0 }, { x: checkpointX + 8.2, y: 0 });

  // --- SECTIONS 8..13: Wide Classic Action Valley, Sky Bridges & Fortress Gauntlet (x = 127 .. 190) ---
  const secondHalfSegs: Array<{
    x0: number;
    x1: number;
    topY: number;
    bonusY?: number;
    skyY?: number;
    moving?: 'x' | 'y';
    pipeOffset?: number;
    enemyKind: MarioEnemyKind;
    fireBar?: boolean;
  }> = [
    { x0: 127.6, x1: 145.6, topY: 0, bonusY: 3.7, skyY: 6.8, pipeOffset: 4.4, enemyKind: 'turtle' },
    { x0: 149.0, x1: 168.0, topY: 0.9, bonusY: 4.6, moving: 'y', pipeOffset: 13.8, enemyKind: 'wingturtle', fireBar: true },
    { x0: 171.4, x1: 189.4, topY: 0, bonusY: 3.6, skyY: 6.6, enemyKind: 'turtle', fireBar: true },
  ];

  secondHalfSegs.forEach((seg, sIdx) => {
    addGroundSegment(seg.x0, seg.x1, seg.topY);
    const midX = (seg.x0 + seg.x1) * 0.5;
    const width = seg.x1 - seg.x0;

    // Gap jump guiding coin arc
    for (let g = -2; g <= 2; g++) {
      rawCoins.push({
        x: seg.x0 - 1.7 + g * 0.72,
        y: Math.max(seg.topY, 0) + 1.95 + (2 - Math.abs(g)) * 0.48,
      });
    }

    for (let c = 0; c < 7; c++) {
      const cx = seg.x0 + 2.0 + c * ((width - 4.0) / 6);
      rawCoins.push({ x: cx, y: seg.topY + 1.05 + Math.sin((c / 6) * Math.PI) * 0.6 });
    }
    rawHearts.push({ x: midX - 4.0, y: seg.topY + 2.0 }, { x: midX + 4.0, y: seg.topY + 2.0 });

    const rw1 = powerCycle[(sIdx * 3 + recipe.index + 1) % powerCycle.length];
    const rw2 = powerCycle[(sIdx * 3 + recipe.index + 4) % powerCycle.length];
    rawBlocks.push(
      { x: midX - 2.6, y: seg.topY + 2.45, kind: 'question', reward: rw1 },
      { x: midX - 1.3, y: seg.topY + 2.45, kind: 'brick' },
      { x: midX, y: seg.topY + 2.45, kind: 'question', reward: rw2 },
      { x: midX + 1.3, y: seg.topY + 2.45, kind: 'brick' }
    );

    if (seg.pipeOffset !== undefined) {
      pipes.push({
        x: seg.x0 + seg.pipeOffset,
        y: seg.topY,
        height: 1.75,
        hasPiranha: true,
      });
    }

    springs.push({ x: seg.x1 - 2.4, y: seg.topY });

    if (seg.bonusY !== undefined) {
      platforms.push({
        x: midX,
        y: seg.bonusY,
        w: 10.6,
        h: 0.62,
        style: recipe.accentStyle,
        oneWay: true,
        moving: seg.moving
          ? { axis: seg.moving, amp: seg.moving === 'y' ? 0.65 : 2.1, speed: 1.35, phase: sIdx + 2 }
          : undefined,
      });
      for (let c = -3.6; c <= 3.6; c += 1.5) {
        rawCoins.push({ x: midX + c, y: seg.bonusY + 1.15 });
      }
      rawHearts.push({ x: midX, y: seg.bonusY + 1.9 });
    }

    if (seg.skyY !== undefined) {
      platforms.push({
        x: midX + 1.2,
        y: seg.skyY,
        w: 8.8,
        h: 0.58,
        style: 'cloud',
        oneWay: true,
      });
      for (let c = -3.0; c <= 3.0; c += 1.2) {
        rawCoins.push({ x: midX + 1.2 + c, y: seg.skyY + 1.05 });
      }
      rawHearts.push({ x: midX + 1.2, y: seg.skyY + 1.95 });
    }

    enemies.push(
      {
        x: midX - 2.5,
        y: seg.topY + 0.55,
        kind: seg.enemyKind,
        minX: seg.x0 + 2.0,
        maxX: midX + 1.5,
        speed: recipe.enemySpeed * 1.05,
      },
      {
        x: midX + 4.0,
        y: seg.topY + 0.55,
        kind: sIdx % 2 === 0 ? 'shroom' : 'wingturtle',
        minX: midX + 1.0,
        maxX: seg.x1 - 2.6,
        speed: recipe.enemySpeed,
      }
    );

    if (seg.fireBar && recipe.fireBarCount > 0) {
      fireBars.push({
        x: midX + 2.0,
        y: seg.topY + 2.0,
        length: 2.05,
        speed: (sIdx % 2 === 0 ? 1 : -1) * (1.35 + recipe.index * 0.08),
      });
    }
  });

  // --- SECTION 14..15: Grand Castle Approach & Victory Flagpole Plaza (x = 192.6 .. 228, y = 0) ---
  addGroundSegment(192.6, 228, 0);

  rawBlocks.push(
    { x: 196.2, y: 2.45, kind: 'question', reward: 'star' },
    { x: 197.8, y: 2.45, kind: 'question', reward: 'heartpower' },
    { x: 199.4, y: 2.45, kind: 'question', reward: 'oneup' }
  );
  for (let c = 0; c < 10; c++) {
    rawCoins.push({ x: 195.0 + c * 1.55, y: 1.15 + Math.sin((c / 9) * Math.PI) * 0.85 });
  }
  rawHearts.push(
    { x: 198.2, y: 1.9 },
    { x: 203.0, y: 2.4 },
    { x: 207.8, y: 1.9 }
  );

  if (recipe.hasBoss) {
    enemies.push({
      x: 204.0,
      y: 1.1,
      kind: 'boss',
      minX: 194.5,
      maxX: 208.5,
      speed: 2.35 + recipe.index * 0.1,
    });
  }

  // 15 evenly spaced horizontal milestone signposts along the ground path (Zone 1..15)
  for (let z = 1; z <= totalZones; z++) {
    const sx = Math.round((8 + ((z - 1) / (totalZones - 1)) * 196) * 10) / 10;
    const platUnder = platforms.find(
      (p) => !p.oneWay && sx >= p.x - p.w * 0.5 + 0.8 && sx <= p.x + p.w * 0.5 - 0.8
    );
    if (platUnder) {
      floorSignposts.push({
        floor: z,
        x: sx,
        y: platUnder.y + platUnder.h * 0.5,
      });
    }
  }

  // Strict Non-Overlap Sanitizer: guarantees NO block, coin, or heart overlaps another solid object!
  const blocks: MarioBlockDef[] = [];
  for (const b of rawBlocks) {
    const hitsBlock = blocks.some(
      (o) => Math.abs(o.x - b.x) < 1.08 && Math.abs(o.y - b.y) < 1.08
    );
    const hitsPipe = pipes.some(
      (pp) => Math.abs(pp.x - b.x) < 1.45 && b.y - 0.5 < pp.y + pp.height + 0.45 && b.y + 0.5 > pp.y
    );
    const hitsSpring = springs.some(
      (sp) => Math.abs(sp.x - b.x) < 1.25 && Math.abs(sp.y + 0.4 - b.y) < 1.15
    );
    const hitsPlatform = platforms.some((p) => {
      const top = p.y + p.h / 2;
      const bot = p.y - p.h / 2;
      return Math.abs(p.x - b.x) < p.w / 2 + 0.48 && b.y + 0.5 > bot - 0.08 && b.y - 0.5 < top + 0.08;
    });
    if (!hitsBlock && !hitsPipe && !hitsSpring && !hitsPlatform) {
      blocks.push(b);
    }
  }

  // Raise coins and hearts gently so they float cleanly above Mario's head rather than brushing his cap!
  const coins: MarioCoinDef[] = [];
  for (const rawC of rawCoins) {
    const c = { x: rawC.x, y: rawC.y + 0.56 };
    const dupCoin = coins.some((o) => Math.abs(o.x - c.x) < 0.85 && Math.abs(o.y - c.y) < 0.85);
    const hitsBlock = blocks.some((b) => Math.abs(b.x - c.x) < 0.96 && Math.abs(b.y - c.y) < 0.94);
    const hitsPipe = pipes.some(
      (pp) => Math.abs(pp.x - c.x) < 1.25 && c.y < pp.y + pp.height + 0.7 && c.y > pp.y - 0.2
    );
    const hitsSpring = springs.some(
      (sp) => Math.abs(sp.x - c.x) < 1.25 && Math.abs(sp.y + 0.45 - c.y) < 1.1
    );
    const hitsPlatform = platforms.some((p) => {
      const top = p.y + p.h / 2;
      const bot = p.y - p.h / 2;
      return Math.abs(p.x - c.x) < p.w / 2 + 0.35 && c.y + 0.35 > bot && c.y - 0.35 < top + 0.1;
    });
    if (!dupCoin && !hitsBlock && !hitsPipe && !hitsSpring && !hitsPlatform) {
      coins.push(c);
    }
  }

  const hearts: MarioHeartDef[] = [];
  for (const rawH of rawHearts) {
    const h = { x: rawH.x, y: rawH.y + 0.48 };
    const dupHeart = hearts.some((o) => Math.abs(o.x - h.x) < 1.1 && Math.abs(o.y - h.y) < 1.1);
    const hitsBlock = blocks.some((b) => Math.abs(b.x - h.x) < 1.0 && Math.abs(b.y - h.y) < 0.98);
    const hitsPipe = pipes.some(
      (pp) => Math.abs(pp.x - h.x) < 1.25 && h.y < pp.y + pp.height + 0.7 && h.y > pp.y - 0.2
    );
    const hitsPlatform = platforms.some((p) => {
      const top = p.y + p.h / 2;
      const bot = p.y - p.h / 2;
      return Math.abs(p.x - h.x) < p.w / 2 + 0.35 && h.y + 0.4 > bot && h.y - 0.4 < top + 0.1;
    });
    if (!dupHeart && !hitsBlock && !hitsPipe && !hitsPlatform) {
      hearts.push(h);
    }
  }

  return {
    index: recipe.index,
    code: recipe.code,
    name: recipe.name,
    subtitle: recipe.subtitle,
    theme: recipe.theme,
    skyTop: recipe.skyTop,
    skyBottom: recipe.skyBottom,
    fogColor: recipe.fogColor,
    length: stageLength,
    pitY: -6.5,
    floors: totalZones,
    floorHeight: MARIO_FLOOR_HEIGHT,
    checkpointX,
    checkpointY,
    goalX: 212.0,
    goalY: 0,
    isVerticalClimb: false,
    hasBoss: recipe.hasBoss,
    bossName: recipe.bossName,
    floorSignposts,
    platforms,
    blocks,
    pipes,
    springs,
    fireBars,
    enemies,
    coins,
    hearts,
  };
}

const WORLD_RECIPES: WorldRecipe[] = [
  {
    index: 0,
    code: '1-1',
    name: 'Aarav Winter Wonderland',
    subtitle: 'Giant snowy Christmas run! Walk, run & forward-jump, collect coins & hearts, and spot the Birthday Planes!',
    theme: 'meadow',
    skyTop: 0x0c4a6e,
    skyBottom: 0xe0f2fe,
    fogColor: 0xbae6fd,
    platformStyle: 'grass',
    accentStyle: 'cloud',
    enemySpeed: 1.5,
    fireBarCount: 0,
    piranhaEvery: 5,
  },
  {
    index: 1,
    code: '1-2',
    name: 'Crystal Cavern',
    subtitle: 'Race through glowing underground crystal plains with moving bridges and Ice Flowers!',
    theme: 'cavern',
    skyTop: 0x090d1f,
    skyBottom: 0x1e1b4b,
    fogColor: 0x1e1b4b,
    platformStyle: 'cavern',
    accentStyle: 'cloud',
    enemySpeed: 1.7,
    fireBarCount: 1,
    piranhaEvery: 5,
  },
  {
    index: 2,
    code: '1-3',
    name: 'Cloud Kingdom',
    subtitle: 'Dash across giant golden sky meadows using bounce springs and Propeller spin-boosts!',
    theme: 'sky',
    skyTop: 0x0369a1,
    skyBottom: 0xfde68a,
    fogColor: 0xbae6fd,
    platformStyle: 'cloud',
    accentStyle: 'grass',
    enemySpeed: 1.8,
    fireBarCount: 0,
    piranhaEvery: 6,
  },
  {
    index: 3,
    code: '1-4',
    name: 'Sunset Fortress',
    subtitle: 'Storm wide castle battlements past rotating Fire-Bars to defeat Iron Koopa Warden!',
    theme: 'fortress',
    skyTop: 0x450a0a,
    skyBottom: 0xd97706,
    fogColor: 0x7c2d12,
    platformStyle: 'castle',
    accentStyle: 'obsidian',
    enemySpeed: 1.9,
    fireBarCount: 2,
    piranhaEvery: 5,
    hasBoss: true,
    bossName: 'IRON KOOPA WARDEN',
  },
  {
    index: 4,
    code: '1-5',
    name: 'Coral Reef Coast',
    subtitle: 'Sprint across sweeping turquoise ocean boardwalks loaded with coins, hearts & Super Stars!',
    theme: 'lagoon',
    skyTop: 0x0f766e,
    skyBottom: 0x67e8f9,
    fogColor: 0x22d3ee,
    platformStyle: 'coral',
    accentStyle: 'cloud',
    enemySpeed: 1.95,
    fireBarCount: 0,
    piranhaEvery: 4,
  },
  {
    index: 5,
    code: '2-1',
    name: 'Golden Canyon',
    subtitle: 'Cross massive sandstone plains packed with bounce springs, bonus decks & Wing-Koopas!',
    theme: 'sky',
    skyTop: 0xb45309,
    skyBottom: 0xfef08a,
    fogColor: 0xf59e0b,
    platformStyle: 'grass',
    accentStyle: 'castle',
    enemySpeed: 2.05,
    fireBarCount: 1,
    piranhaEvery: 5,
  },
  {
    index: 6,
    code: '2-2',
    name: 'Frost Peak Ridge',
    subtitle: 'Vast snowy winter valley! Freeze Koopas with Ice Flowers and soar across sky bridges!',
    theme: 'lagoon',
    skyTop: 0x1e3a8a,
    skyBottom: 0xe0f2fe,
    fogColor: 0x93c5fd,
    platformStyle: 'cloud',
    accentStyle: 'coral',
    enemySpeed: 2.15,
    fireBarCount: 1,
    piranhaEvery: 5,
  },
  {
    index: 7,
    code: '2-3',
    name: 'Starlight Skyway',
    subtitle: 'Race across cosmic aurora plains under the stars with huge coin & heart chains!',
    theme: 'cavern',
    skyTop: 0x0f172a,
    skyBottom: 0x4338ca,
    fogColor: 0x312e81,
    platformStyle: 'cloud',
    accentStyle: 'cavern',
    enemySpeed: 2.2,
    fireBarCount: 2,
    piranhaEvery: 4,
  },
  {
    index: 8,
    code: '2-4',
    name: 'Shadow Keep',
    subtitle: 'Brave sweeping haunted castle bridges and topple Shadow King Koopa at the gate!',
    theme: 'fortress',
    skyTop: 0x1e1b4b,
    skyBottom: 0x7f1d1d,
    fogColor: 0x3b0764,
    platformStyle: 'castle',
    accentStyle: 'obsidian',
    enemySpeed: 2.3,
    fireBarCount: 3,
    piranhaEvery: 4,
    hasBoss: true,
    bossName: 'SHADOW KING KOOPA',
  },
  {
    index: 9,
    code: '2-5',
    name: 'Crown Citadel',
    subtitle: 'Grand Finale! Dash across volcanic lands as a 4-hero squad to beat Emperor Magma Rex!',
    theme: 'citadel',
    skyTop: 0x090514,
    skyBottom: 0x991b1b,
    fogColor: 0x450a0a,
    platformStyle: 'obsidian',
    accentStyle: 'castle',
    enemySpeed: 2.4,
    fireBarCount: 4,
    piranhaEvery: 4,
    hasBoss: true,
    bossName: 'EMPEROR MAGMA REX',
  },
];

export const MARIO_WORLDS: MarioWorldDef[] = WORLD_RECIPES.map(buildGiantHorizontalWorld);
