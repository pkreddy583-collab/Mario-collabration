import type {
  CageDef,
  CrateDef,
  EnemyDef,
  LumDef,
  MovingPlatformDef,
  MushroomDef,
  PowerUpDef,
  RuinPropDef,
  SkyLevelDef,
  SkyPowerUpKind,
  StaticPlatformDef,
  WaterfallDef,
} from './types';

function makeLevelTemplate(
  index: number,
  name: string,
  subtitle: string,
  theme: {
    skyZenith: number;
    skyHorizon: number;
    skyAbyss: number;
    fogColor: number;
    sunColor: number;
    mushroomColor: number;
    primaryVariant: 'grass' | 'stone' | 'ruin';
    secondaryVariant: 'grass' | 'stone' | 'ruin';
    isLava?: boolean;
    powerUpA: SkyPowerUpKind;
    powerUpB: SkyPowerUpKind;
    armoredCount: number;
    propFlavor: 'tree' | 'windmill' | 'gear' | 'crystal';
    hasBoss?: boolean;
  }
): SkyLevelDef {
  const spreadX = 9 + (index % 3) * 3.5;
  const climbStep = 1.6 + (index % 4) * 0.55;
  const zScale = 1 + (index - 1) * 0.04;

  const staticPlatforms: StaticPlatformDef[] = [
    {
      id: `lvl${index}-home`,
      shape: 'cylinder',
      position: [0, 0, 0],
      radius: 10.5,
      thickness: 5.5,
      variant: theme.primaryVariant,
    },
    {
      id: `lvl${index}-terrace-w`,
      shape: 'cylinder',
      position: [-spreadX * 0.85, climbStep * 0.8, -8 * zScale],
      radius: 4.5,
      thickness: 4.2,
      variant: theme.secondaryVariant,
    },
    {
      id: `lvl${index}-east-isle`,
      shape: 'cylinder',
      position: [spreadX, climbStep * 1.6, -12 * zScale],
      radius: 6.2,
      thickness: 5.5,
      variant: theme.primaryVariant,
    },
    {
      id: `lvl${index}-west-sanctuary`,
      shape: 'cylinder',
      position: [-spreadX * 1.45, climbStep * 1.9, -18 * zScale],
      radius: 7.4,
      thickness: 6.2,
      variant: theme.primaryVariant,
    },
    {
      id: `lvl${index}-mid-ruin`,
      shape: 'box',
      position: [0, climbStep * 2.1, -20 * zScale],
      width: 7.2,
      depth: 7.2,
      thickness: 4.0,
      variant: 'ruin',
    },
    {
      id: `lvl${index}-citadel`,
      shape: 'box',
      position: [0, climbStep * 3.1, -38 * zScale],
      width: theme.hasBoss ? 24 : 18,
      depth: theme.hasBoss ? 22 : 16,
      thickness: 7.2,
      variant: theme.secondaryVariant,
    },
  ];

  const movingPlatforms: MovingPlatformDef[] = [
    {
      id: `lvl${index}-mover-center`,
      start: [0, climbStep * 2.3, -25 * zScale],
      end: [0, climbStep * 3.0, -30 * zScale],
      width: 4.4,
      depth: 4.4,
      thickness: 0.75,
      speed: 0.55 + index * 0.05,
      phaseOffset: 0,
    },
    {
      id: `lvl${index}-mover-east`,
      start: [spreadX * 0.8, climbStep * 2.0, -20 * zScale],
      end: [spreadX * 0.45, climbStep * 3.1, -31 * zScale],
      width: 4.2,
      depth: 4.2,
      thickness: 0.75,
      speed: 0.5 + index * 0.04,
      phaseOffset: 1.4,
    },
    {
      id: `lvl${index}-mover-west`,
      start: [-spreadX * 1.1, climbStep * 2.1, -25 * zScale],
      end: [-spreadX * 0.55, climbStep * 3.1, -33 * zScale],
      width: 4.2,
      depth: 4.2,
      thickness: 0.75,
      speed: 0.55 + index * 0.04,
      phaseOffset: 0.7,
    },
  ];

  const mushrooms: MushroomDef[] = [
    {
      id: `lvl${index}-mush-1`,
      position: [5.8, 0, -2.5],
      radius: 1.45,
      height: 1.15,
      bounceVelocity: 18.2,
      capColor: theme.mushroomColor,
    },
    {
      id: `lvl${index}-mush-2`,
      position: [0, 0, -8.2],
      radius: 1.45,
      height: 1.15,
      bounceVelocity: 18.6,
      capColor: theme.mushroomColor,
    },
    {
      id: `lvl${index}-mush-3`,
      position: [-spreadX * 1.35, climbStep * 1.9, -22.5 * zScale],
      radius: 1.4,
      height: 1.15,
      bounceVelocity: 19.0,
      capColor: 0xec4899,
    },
  ];

  const waterfalls: WaterfallDef[] = [
    {
      id: `lvl${index}-wf-west`,
      position: [-spreadX * 1.45, climbStep * 1.9, -11.5 * zScale],
      width: 3.4,
      height: 22,
      rotationY: 0,
      hasPool: false,
      isLava: theme.isLava,
    },
    {
      id: `lvl${index}-wf-citadel-e`,
      position: [theme.hasBoss ? 12.1 : 9.1, climbStep * 3.1, -38 * zScale],
      width: 3.8,
      height: 26,
      rotationY: Math.PI * 0.5,
      hasPool: false,
      isLava: theme.isLava,
    },
    {
      id: `lvl${index}-wf-citadel-w`,
      position: [theme.hasBoss ? -12.1 : -9.1, climbStep * 3.1, -38 * zScale],
      width: 3.8,
      height: 26,
      rotationY: -Math.PI * 0.5,
      hasPool: false,
      isLava: theme.isLava,
    },
  ];

  const lums: LumDef[] = [
    { id: `lvl${index}-l1`, position: [0, 1.0, 2.5] },
    { id: `lvl${index}-l2`, position: [0, 1.0, -0.5] },
    { id: `lvl${index}-l3`, position: [0, 1.0, -3.5] },
    { id: `lvl${index}-l4`, position: [3.5, 1.1, -1.8] },
    { id: `lvl${index}-l5`, position: [-spreadX * 0.85, climbStep * 0.8 + 1.1, -8 * zScale] },
    { id: `lvl${index}-l6`, position: [spreadX * 0.85, climbStep * 1.6 + 1.2, -10.5 * zScale] },
    { id: `lvl${index}-l7`, position: [spreadX * 1.15, climbStep * 1.6 + 1.2, -13 * zScale] },
    { id: `lvl${index}-l8`, position: [-spreadX * 1.45, climbStep * 1.9 + 1.2, -15.5 * zScale] },
    { id: `lvl${index}-l9`, position: [-spreadX * 1.55, climbStep * 1.9 + 1.2, -19.5 * zScale] },
    { id: `lvl${index}-l10`, position: [0, climbStep * 2.1 + 1.1, -18 * zScale] },
    { id: `lvl${index}-l11`, position: [0, climbStep * 2.1 + 1.1, -21.5 * zScale] },
    { id: `lvl${index}-l12`, position: [0, climbStep * 3.0 + 1.4, -28 * zScale] },
    { id: `lvl${index}-l13`, position: [-4.5, climbStep * 3.1 + 1.1, -35 * zScale] },
    { id: `lvl${index}-l14`, position: [4.5, climbStep * 3.1 + 1.1, -35 * zScale] },
    { id: `lvl${index}-l15`, position: [0, climbStep * 3.1 + 1.2, -43 * zScale] },
  ];

  const cages: CageDef[] = [
    {
      id: `lvl${index}-c1`,
      position: [-spreadX * 0.85, climbStep * 0.8, -8 * zScale],
      creatureColor: 0x38bdf8,
    },
    {
      id: `lvl${index}-c2`,
      position: [spreadX, climbStep * 1.6, -12 * zScale],
      creatureColor: 0x4ade80,
    },
    {
      id: `lvl${index}-c3`,
      position: [-spreadX * 1.45, climbStep * 1.9, -18 * zScale],
      creatureColor: 0xf472b6,
    },
    {
      id: `lvl${index}-c4`,
      position: [-4.8, climbStep * 3.1, -41.5 * zScale],
      creatureColor: 0xc084fc,
    },
    {
      id: `lvl${index}-c5`,
      position: [4.8, climbStep * 3.1, -41.5 * zScale],
      creatureColor: 0xfbbf24,
    },
  ];

  const crates: CrateDef[] = [
    { id: `lvl${index}-kr1`, position: [3.2, 0, -4.5], heavy: index >= 4 },
    { id: `lvl${index}-kr2`, position: [-spreadX * 1.25, climbStep * 1.9, -15 * zScale], heavy: true },
    { id: `lvl${index}-kr3`, position: [0, climbStep * 3.1, -33.5 * zScale], heavy: true },
  ];

  const powerUps: PowerUpDef[] = [
    {
      id: `lvl${index}-pu1`,
      kind: theme.powerUpA,
      position: [-3.8, 1.0, 2.0],
    },
    {
      id: `lvl${index}-pu2`,
      kind: theme.powerUpB,
      position: [0, climbStep * 2.1 + 1.0, -20 * zScale],
    },
  ];

  const enemies: EnemyDef[] = [
    {
      id: `lvl${index}-e1`,
      patrolStart: [spreadX - 2.2, climbStep * 1.6, -10.5 * zScale],
      patrolEnd: [spreadX + 2.2, climbStep * 1.6, -13.5 * zScale],
      speed: 2.3 + index * 0.14,
      armored: theme.armoredCount >= 1,
    },
    {
      id: `lvl${index}-e2`,
      patrolStart: [-spreadX * 1.45 - 2.5, climbStep * 1.9, -16 * zScale],
      patrolEnd: [-spreadX * 1.45 + 2.5, climbStep * 1.9, -20 * zScale],
      speed: 2.4 + index * 0.14,
      armored: theme.armoredCount >= 2,
    },
    {
      id: `lvl${index}-e3`,
      patrolStart: [-5.5, climbStep * 3.1, -36 * zScale],
      patrolEnd: [5.5, climbStep * 3.1, -36 * zScale],
      speed: 2.6 + index * 0.15,
      armored: theme.armoredCount >= 3,
    },
  ];

  if (theme.hasBoss) {
    enemies.push({
      id: `lvl${index}-boss`,
      patrolStart: [-4.5, climbStep * 3.1, -40 * zScale],
      patrolEnd: [4.5, climbStep * 3.1, -40 * zScale],
      speed: 3.8,
      armored: true,
      isBoss: true,
    });
  }

  const props: RuinPropDef[] = [
    { type: 'arch', position: [0, 0, -2.5], rotationY: 0, scale: 1 },
    { type: 'arch', position: [0, climbStep * 3.1, -31.5 * zScale], rotationY: 0, scale: 1.15 },
    {
      type: theme.propFlavor === 'windmill' ? 'windmill' : theme.propFlavor === 'gear' ? 'gear' : 'tree',
      position: [-6.8, 0, 4.2],
      rotationY: 0.4,
      scale: 1.0,
    },
    {
      type: theme.propFlavor === 'crystal' ? 'crystal' : theme.propFlavor === 'gear' ? 'gear' : 'tree',
      position: [6.8, 0, 4.4],
      rotationY: 1.8,
      scale: 0.95,
    },
    {
      type: theme.propFlavor === 'windmill' ? 'windmill' : 'pillar',
      position: [-6.5, climbStep * 3.1, -42.5 * zScale],
      rotationY: 0.2,
      scale: 1.1,
    },
    {
      type: theme.propFlavor === 'gear' ? 'gear' : 'pillar',
      position: [6.5, climbStep * 3.1, -42.5 * zScale],
      rotationY: -0.2,
      scale: 1.1,
    },
  ];

  return {
    index,
    name,
    subtitle,
    skyZenith: theme.skyZenith,
    skyHorizon: theme.skyHorizon,
    skyAbyss: theme.skyAbyss,
    fogColor: theme.fogColor,
    sunColor: theme.sunColor,
    bossName: theme.hasBoss ? 'Sky Citadel Overlord' : undefined,
    spawnPos: [0, 0.2, 6.2],
    staticPlatforms,
    movingPlatforms,
    mushrooms,
    waterfalls,
    lums,
    cages,
    crates,
    powerUps,
    enemies,
    props,
  };
}

export const SKY_LEVELS: SkyLevelDef[] = [
  makeLevelTemplate(1, 'Whispering Meadows', 'Lush starter valley of mossy ruins and golden Lums', {
    skyZenith: 0x0ea5e9,
    skyHorizon: 0x7be6ed,
    skyAbyss: 0x134e4a,
    fogColor: 0x6fd8e6,
    sunColor: 0xfff1cf,
    mushroomColor: 0xf43f5e,
    primaryVariant: 'grass',
    secondaryVariant: 'ruin',
    powerUpA: 'heavy_fist',
    powerUpB: 'turbo_copter',
    armoredCount: 0,
    propFlavor: 'tree',
  }),
  makeLevelTemplate(2, 'Canopy Bridges', 'Timber walkways suspended over sun-dappled forest canopies', {
    skyZenith: 0x0284c7,
    skyHorizon: 0x86efac,
    skyAbyss: 0x14532d,
    fogColor: 0x7ae5b8,
    sunColor: 0xfef3c7,
    mushroomColor: 0xf97316,
    primaryVariant: 'grass',
    secondaryVariant: 'stone',
    powerUpA: 'rocket_boots',
    powerUpB: 'heavy_fist',
    armoredCount: 1,
    propFlavor: 'tree',
  }),
  makeLevelTemplate(3, 'Crystal Waterfalls', 'Sparkling turquoise falls fed by floating sky springs', {
    skyZenith: 0x0369a1,
    skyHorizon: 0x67e8f9,
    skyAbyss: 0x0f172a,
    fogColor: 0x5eead4,
    sunColor: 0xe0f2fe,
    mushroomColor: 0x38bdf8,
    primaryVariant: 'stone',
    secondaryVariant: 'ruin',
    powerUpA: 'turbo_copter',
    powerUpB: 'shockwave_slam',
    armoredCount: 1,
    propFlavor: 'crystal',
  }),
  makeLevelTemplate(4, 'Bouncy Mushroom Marsh', 'Bioluminescent toadstool springs over emerald mist', {
    skyZenith: 0x312e81,
    skyHorizon: 0x2dd4bf,
    skyAbyss: 0x064e3b,
    fogColor: 0x26b5a5,
    sunColor: 0xc4b5fd,
    mushroomColor: 0xd946ef,
    primaryVariant: 'grass',
    secondaryVariant: 'stone',
    powerUpA: 'rocket_boots',
    powerUpB: 'shockwave_slam',
    armoredCount: 1,
    propFlavor: 'tree',
  }),
  makeLevelTemplate(5, 'Windmill Ruins', 'Ancient turning stone windmills riding high mountain gusts', {
    skyZenith: 0x1d4ed8,
    skyHorizon: 0xfde68a,
    skyAbyss: 0x1e3a8a,
    fogColor: 0xdbeafe,
    sunColor: 0xfef08a,
    mushroomColor: 0xf43f5e,
    primaryVariant: 'ruin',
    secondaryVariant: 'grass',
    powerUpA: 'turbo_copter',
    powerUpB: 'heavy_fist',
    armoredCount: 2,
    propFlavor: 'windmill',
  }),
  makeLevelTemplate(6, 'Lava Caverns', 'Volcanic basalt shelves above glowing magma rivers', {
    skyZenith: 0x450a0a,
    skyHorizon: 0xea580c,
    skyAbyss: 0x1c0705,
    fogColor: 0xb45309,
    sunColor: 0xfdba74,
    mushroomColor: 0xfb923c,
    primaryVariant: 'stone',
    secondaryVariant: 'ruin',
    isLava: true,
    powerUpA: 'heavy_fist',
    powerUpB: 'rocket_boots',
    armoredCount: 2,
    propFlavor: 'crystal',
  }),
  makeLevelTemplate(7, 'Clockwork Towers', 'Spinning brass cogs and rhythmic iron sky lifts', {
    skyZenith: 0x1e293b,
    skyHorizon: 0xf59e0b,
    skyAbyss: 0x0f172a,
    fogColor: 0xb49158,
    sunColor: 0xfde68a,
    mushroomColor: 0x06b6d4,
    primaryVariant: 'ruin',
    secondaryVariant: 'stone',
    powerUpA: 'rocket_boots',
    powerUpB: 'shockwave_slam',
    armoredCount: 2,
    propFlavor: 'gear',
  }),
  makeLevelTemplate(8, 'Cloud Sanctuary', 'Sunlit marble arches floating high in the stratosphere', {
    skyZenith: 0x0ea5e9,
    skyHorizon: 0xe0f2fe,
    skyAbyss: 0x1e40af,
    fogColor: 0xbae6fd,
    sunColor: 0xffffff,
    mushroomColor: 0xec4899,
    primaryVariant: 'ruin',
    secondaryVariant: 'grass',
    powerUpA: 'turbo_copter',
    powerUpB: 'shockwave_slam',
    armoredCount: 2,
    propFlavor: 'crystal',
  }),
  makeLevelTemplate(9, 'Dark Fortress', 'Storm-lit obsidian bastions guarded by Armored Hoods', {
    skyZenith: 0x1e1b4b,
    skyHorizon: 0x7e22ce,
    skyAbyss: 0x090514,
    fogColor: 0x4c1d95,
    sunColor: 0xe9d5ff,
    mushroomColor: 0xa855f7,
    primaryVariant: 'stone',
    secondaryVariant: 'ruin',
    powerUpA: 'heavy_fist',
    powerUpB: 'shockwave_slam',
    armoredCount: 3,
    propFlavor: 'gear',
  }),
  makeLevelTemplate(10, 'Sky Citadel Boss Arena', 'Final celestial showdown atop the Sky Overlord Citadel', {
    skyZenith: 0x311042,
    skyHorizon: 0xf43f5e,
    skyAbyss: 0x090514,
    fogColor: 0x9f1239,
    sunColor: 0xfde047,
    mushroomColor: 0xfacc15,
    primaryVariant: 'ruin',
    secondaryVariant: 'stone',
    powerUpA: 'heavy_fist',
    powerUpB: 'rocket_boots',
    armoredCount: 3,
    propFlavor: 'crystal',
    hasBoss: true,
  }),
];

export const STATIC_PLATFORMS = SKY_LEVELS[0].staticPlatforms;
export const MOVING_PLATFORMS = SKY_LEVELS[0].movingPlatforms;
export const MUSHROOMS = SKY_LEVELS[0].mushrooms;
export const WATERFALLS = SKY_LEVELS[0].waterfalls;
export const LUMS = SKY_LEVELS[0].lums;
export const CAGES = SKY_LEVELS[0].cages;
export const ENEMIES = SKY_LEVELS[0].enemies;
export const RUIN_PROPS = SKY_LEVELS[0].props;
