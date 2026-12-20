export type SlugWeaponKind = 'pistol' | 'heavy' | 'shotgun' | 'laser' | 'rocket';

export interface SlugPlatformDef {
  x: number;
  y: number;
  width: number;
}

export interface SlugCrateDef {
  x: number;
  y: number;
  reward: SlugWeaponKind | 'heal' | 'grenades';
}

export interface SlugSectorDef {
  id: number;
  lockX: number;
  name: string;
  targetKills: number;
  miniBoss?: {
    name: string;
    kind: 'apc' | 'gunship' | 'mech';
    hp: number;
  };
}

export interface SlugMissionDef {
  index: number;
  name: string;
  subtitle: string;
  bossName: string;
  bossKind: 'tank' | 'gunship' | 'mech';
  bossHp: number;
  corridorEnd: number;
  tankSpawns: number[];
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  groundColor: number;
  roadTrimColor: number;
  bunkerColor: number;
  platforms: SlugPlatformDef[];
  crates: SlugCrateDef[];
  barrels: number[];
  powSpots: number[];
  pillboxes: number[];
  sectors: SlugSectorDef[];
}

export const SLUG_MISSIONS: SlugMissionDef[] = [
  {
    index: 1,
    name: 'Desert Outpost',
    subtitle: '3–4 min long-haul canyon assault: 4 ambush sectors + Land Cruiser Tank',
    bossName: 'Land Cruiser Tank',
    bossKind: 'tank',
    bossHp: 64,
    corridorEnd: 460,
    tankSpawns: [152, 340],
    skyTop: 0x1e3a8a,
    skyBottom: 0xf59e0b,
    fogColor: 0x92400e,
    groundColor: 0x78350f,
    roadTrimColor: 0xfbbf24,
    bunkerColor: 0xa16207,
    platforms: [
      { x: 22, y: 2.1, width: 7.0 },
      { x: 46, y: 2.4, width: 7.5 },
      { x: 88, y: 2.2, width: 7.5 },
      { x: 100, y: 3.6, width: 6.5 },
      { x: 132, y: 2.3, width: 7.0 },
      { x: 186, y: 2.2, width: 8.0 },
      { x: 204, y: 3.4, width: 6.5 },
      { x: 245, y: 2.3, width: 7.5 },
      { x: 294, y: 2.2, width: 8.0 },
      { x: 312, y: 3.5, width: 6.5 },
      { x: 358, y: 2.4, width: 7.5 },
      { x: 396, y: 2.3, width: 8.5 },
      { x: 444, y: 2.5, width: 7.5 },
    ],
    crates: [
      { x: 14, y: 0.45, reward: 'heavy' },
      { x: 46, y: 2.85, reward: 'shotgun' },
      { x: 78, y: 0.45, reward: 'grenades' },
      { x: 100, y: 4.05, reward: 'heal' },
      { x: 138, y: 0.45, reward: 'rocket' },
      { x: 186, y: 2.65, reward: 'heavy' },
      { x: 215, y: 0.45, reward: 'heal' },
      { x: 256, y: 0.45, reward: 'laser' },
      { x: 294, y: 2.65, reward: 'shotgun' },
      { x: 332, y: 0.45, reward: 'grenades' },
      { x: 368, y: 0.45, reward: 'heal' },
      { x: 396, y: 2.75, reward: 'rocket' },
      { x: 432, y: 0.45, reward: 'heavy' },
    ],
    barrels: [28, 62, 94, 124, 166, 198, 234, 270, 304, 348, 384, 418, 448],
    powSpots: [34, 82, 120, 174, 224, 276, 326, 380, 426],
    pillboxes: [58, 146, 238, 322, 414],
    sectors: [
      { id: 1, lockX: 94, name: 'Checkpoint Bravo', targetKills: 12 },
      {
        id: 2,
        lockX: 194,
        name: 'Refinery Convoy',
        targetKills: 13,
        miniBoss: { name: 'Rebel Half-Track APC', kind: 'apc', hp: 22 },
      },
      { id: 3, lockX: 300, name: 'Canyon Switchback', targetKills: 15 },
      {
        id: 4,
        lockX: 394,
        name: 'Outer Redoubt',
        targetKills: 16,
        miniBoss: { name: 'Sandstorm Gunship', kind: 'gunship', hp: 26 },
      },
    ],
  },
  {
    index: 2,
    name: 'Jungle River Raid',
    subtitle: '3–4 min midnight bridge campaign: riverboats, ambush gates & Twin-Rotor Gunship',
    bossName: 'Twin-Rotor Gunship',
    bossKind: 'gunship',
    bossHp: 74,
    corridorEnd: 490,
    tankSpawns: [164, 362],
    skyTop: 0x064e3b,
    skyBottom: 0x38bdf8,
    fogColor: 0x0f766e,
    groundColor: 0x1e293b,
    roadTrimColor: 0x34d399,
    bunkerColor: 0x334155,
    platforms: [
      { x: 20, y: 2.2, width: 7.0 },
      { x: 52, y: 2.6, width: 7.5 },
      { x: 96, y: 2.3, width: 8.0 },
      { x: 112, y: 3.7, width: 6.5 },
      { x: 148, y: 2.4, width: 7.5 },
      { x: 200, y: 2.3, width: 8.0 },
      { x: 218, y: 3.6, width: 6.5 },
      { x: 264, y: 2.4, width: 7.5 },
      { x: 312, y: 2.3, width: 8.5 },
      { x: 330, y: 3.7, width: 6.5 },
      { x: 382, y: 2.5, width: 7.5 },
      { x: 422, y: 2.4, width: 8.5 },
      { x: 472, y: 2.6, width: 8.0 },
    ],
    crates: [
      { x: 12, y: 0.45, reward: 'shotgun' },
      { x: 52, y: 3.05, reward: 'laser' },
      { x: 84, y: 0.45, reward: 'heavy' },
      { x: 112, y: 4.15, reward: 'heal' },
      { x: 156, y: 0.45, reward: 'rocket' },
      { x: 200, y: 2.75, reward: 'grenades' },
      { x: 236, y: 0.45, reward: 'heal' },
      { x: 274, y: 0.45, reward: 'laser' },
      { x: 312, y: 2.75, reward: 'heavy' },
      { x: 350, y: 0.45, reward: 'heal' },
      { x: 392, y: 0.45, reward: 'shotgun' },
      { x: 422, y: 2.85, reward: 'rocket' },
      { x: 458, y: 0.45, reward: 'heal' },
    ],
    barrels: [30, 68, 102, 136, 178, 210, 250, 290, 322, 370, 410, 444, 476],
    powSpots: [38, 86, 130, 188, 242, 296, 344, 404, 452],
    pillboxes: [64, 154, 256, 348, 440],
    sectors: [
      { id: 1, lockX: 102, name: 'South Timber Bridge', targetKills: 13 },
      {
        id: 2,
        lockX: 208,
        name: 'Jungle Patrol Camp',
        targetKills: 14,
        miniBoss: { name: 'Swamp Siege APC', kind: 'apc', hp: 26 },
      },
      { id: 3, lockX: 320, name: 'Dam Spillway', targetKills: 16 },
      {
        id: 4,
        lockX: 420,
        name: 'Helipad Approach',
        targetKills: 17,
        miniBoss: { name: 'Vanguard Walker', kind: 'mech', hp: 28 },
      },
    ],
  },
  {
    index: 3,
    name: 'Iron Citadel',
    subtitle: '3–4 min crimson fortress finale: heavy armor, rear commandos & Mega Slug Mech',
    bossName: 'Mega Iron Slug Mech',
    bossKind: 'mech',
    bossHp: 88,
    corridorEnd: 520,
    tankSpawns: [172, 384],
    skyTop: 0x1e1b4b,
    skyBottom: 0xe11d48,
    fogColor: 0x4c0519,
    groundColor: 0x18181b,
    roadTrimColor: 0xf43f5e,
    bunkerColor: 0x27272a,
    platforms: [
      { x: 22, y: 2.3, width: 7.0 },
      { x: 56, y: 2.6, width: 7.5 },
      { x: 104, y: 2.4, width: 8.0 },
      { x: 120, y: 3.8, width: 6.5 },
      { x: 158, y: 2.5, width: 7.5 },
      { x: 214, y: 2.4, width: 8.5 },
      { x: 232, y: 3.7, width: 6.5 },
      { x: 280, y: 2.5, width: 7.5 },
      { x: 332, y: 2.4, width: 8.5 },
      { x: 350, y: 3.8, width: 6.5 },
      { x: 404, y: 2.5, width: 8.0 },
      { x: 446, y: 2.5, width: 8.5 },
      { x: 500, y: 2.7, width: 8.0 },
    ],
    crates: [
      { x: 14, y: 0.45, reward: 'heavy' },
      { x: 56, y: 3.05, reward: 'rocket' },
      { x: 92, y: 0.45, reward: 'laser' },
      { x: 120, y: 4.25, reward: 'heal' },
      { x: 164, y: 0.45, reward: 'shotgun' },
      { x: 214, y: 2.85, reward: 'heavy' },
      { x: 252, y: 0.45, reward: 'heal' },
      { x: 292, y: 0.45, reward: 'grenades' },
      { x: 332, y: 2.85, reward: 'rocket' },
      { x: 372, y: 0.45, reward: 'heal' },
      { x: 412, y: 0.45, reward: 'laser' },
      { x: 446, y: 2.95, reward: 'heavy' },
      { x: 486, y: 0.45, reward: 'heal' },
    ],
    barrels: [32, 74, 110, 146, 188, 224, 266, 308, 342, 392, 434, 468, 504],
    powSpots: [40, 96, 142, 200, 260, 316, 368, 428, 478],
    pillboxes: [70, 166, 272, 364, 462],
    sectors: [
      { id: 1, lockX: 110, name: 'Outer Bastion', targetKills: 14 },
      {
        id: 2,
        lockX: 222,
        name: 'Foundry Rail',
        targetKills: 16,
        miniBoss: { name: 'Siege Rail APC', kind: 'apc', hp: 28 },
      },
      { id: 3, lockX: 340, name: ' Munitions Yard', targetKills: 17 },
      {
        id: 4,
        lockX: 444,
        name: 'Command Bunker',
        targetKills: 18,
        miniBoss: { name: 'Crimson Gunship', kind: 'gunship', hp: 32 },
      },
    ],
  },
];
