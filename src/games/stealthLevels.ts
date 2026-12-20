export interface StealthCoverBlock {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  kind: 'concrete' | 'steel' | 'hazard';
}

export interface StealthGuardDef {
  id: string;
  waypoints: Array<{ x: number; z: number }>;
  speed: number;
  visionRange: number;
  visionHalfAngleDeg: number;
}

export interface StealthCameraDef {
  id: string;
  x: number;
  z: number;
  height: number;
  baseYaw: number;
  sweepAmpDeg: number;
  sweepSpeed: number;
  spotRadius: number;
}

export interface SteamVentDef {
  x: number;
  z: number;
}

export interface StealthLevelDef {
  index: number;
  name: string;
  subtitle: string;
  arenaW: number;
  arenaD: number;
  spawnCenter: { x: number; z: number };
  terminal: { x: number; z: number; label: string };
  extraction: { x: number; z: number };
  covers: StealthCoverBlock[];
  guards: StealthGuardDef[];
  cameras: StealthCameraDef[];
  steamVents: SteamVentDef[];
}

export const STEALTH_LEVELS: StealthLevelDef[] = [
  {
    index: 0,
    name: 'Helipad Perimeter',
    subtitle: 'Infiltrate Shadow Moses outer snowfield, hack the comms terminal, and reach the cargo lift.',
    arenaW: 38,
    arenaD: 42,
    spawnCenter: { x: 0, z: 16.5 },
    terminal: { x: 0, z: -2.5, label: 'COMMS UPLINK A-1' },
    extraction: { x: 0, z: -17.5 },
    covers: [
      { x: -7.5, z: 9.5, w: 4.5, d: 2.2, h: 1.9, kind: 'concrete' },
      { x: 7.5, z: 9.5, w: 4.5, d: 2.2, h: 1.9, kind: 'concrete' },
      { x: 0, z: 5.5, w: 3.4, d: 2.4, h: 1.8, kind: 'steel' },
      { x: -9.5, z: -1.5, w: 3.5, d: 4.2, h: 2.4, kind: 'steel' },
      { x: 9.5, z: -1.5, w: 3.5, d: 4.2, h: 2.4, kind: 'steel' },
      { x: -5.2, z: -10.5, w: 4.4, d: 2.0, h: 2.1, kind: 'hazard' },
      { x: 5.2, z: -10.5, w: 4.4, d: 2.0, h: 2.1, kind: 'hazard' },
    ],
    guards: [
      {
        id: 'g1',
        waypoints: [
          { x: -5.5, z: 4.2 },
          { x: 5.5, z: 4.2 },
        ],
        speed: 2.35,
        visionRange: 8.6,
        visionHalfAngleDeg: 30,
      },
      {
        id: 'g2',
        waypoints: [
          { x: -7.2, z: -5.5 },
          { x: 7.2, z: -5.5 },
          { x: 7.2, z: -13.5 },
          { x: -7.2, z: -13.5 },
        ],
        speed: 2.55,
        visionRange: 8.8,
        visionHalfAngleDeg: 32,
      },
      {
        id: 'g3',
        waypoints: [
          { x: 11.5, z: 5.0 },
          { x: 11.5, z: -11.5 },
        ],
        speed: 2.25,
        visionRange: 8.2,
        visionHalfAngleDeg: 28,
      },
    ],
    cameras: [
      {
        id: 'c1',
        x: -13.5,
        z: -6.5,
        height: 4.2,
        baseYaw: Math.PI * 0.5,
        sweepAmpDeg: 42,
        sweepSpeed: 1.05,
        spotRadius: 2.35,
      },
    ],
    steamVents: [
      { x: -4.2, z: 12.2 },
      { x: 6.5, z: -7.2 },
    ],
  },
  {
    index: 1,
    name: 'Tank Hangar B1',
    subtitle: 'Bypass dual surveillance cameras and armored patrols to override the hangar blast doors.',
    arenaW: 42,
    arenaD: 46,
    spawnCenter: { x: 0, z: 18.5 },
    terminal: { x: -11.5, z: -5.5, label: 'BLAST DOOR KEYGEN' },
    extraction: { x: 0, z: -19.5 },
    covers: [
      { x: -8.5, z: 12.0, w: 4.2, d: 2.4, h: 2.0, kind: 'steel' },
      { x: 8.5, z: 12.0, w: 4.2, d: 2.4, h: 2.0, kind: 'steel' },
      { x: 0, z: 7.0, w: 4.8, d: 2.8, h: 2.3, kind: 'hazard' },
      { x: -6.8, z: -0.5, w: 3.6, d: 3.8, h: 2.4, kind: 'concrete' },
      { x: 6.8, z: -0.5, w: 3.6, d: 3.8, h: 2.4, kind: 'concrete' },
      { x: -11.0, z: -11.0, w: 4.0, d: 2.2, h: 2.1, kind: 'steel' },
      { x: 11.0, z: -11.0, w: 4.0, d: 2.2, h: 2.1, kind: 'steel' },
      { x: 0, z: -12.5, w: 4.2, d: 2.2, h: 2.0, kind: 'hazard' },
    ],
    guards: [
      {
        id: 'g1',
        waypoints: [
          { x: -12.0, z: 8.5 },
          { x: 12.0, z: 8.5 },
        ],
        speed: 2.6,
        visionRange: 9.0,
        visionHalfAngleDeg: 32,
      },
      {
        id: 'g2',
        waypoints: [
          { x: -3.2, z: 3.0 },
          { x: -3.2, z: -9.5 },
          { x: -14.5, z: -9.5 },
          { x: -14.5, z: 3.0 },
        ],
        speed: 2.7,
        visionRange: 9.2,
        visionHalfAngleDeg: 32,
      },
      {
        id: 'g3',
        waypoints: [
          { x: 3.2, z: 3.0 },
          { x: 14.5, z: 3.0 },
          { x: 14.5, z: -9.5 },
          { x: 3.2, z: -9.5 },
        ],
        speed: 2.7,
        visionRange: 9.2,
        visionHalfAngleDeg: 32,
      },
      {
        id: 'g4',
        waypoints: [
          { x: -7.5, z: -15.8 },
          { x: 7.5, z: -15.8 },
        ],
        speed: 2.85,
        visionRange: 9.5,
        visionHalfAngleDeg: 34,
      },
    ],
    cameras: [
      {
        id: 'c1',
        x: -14.8,
        z: 3.0,
        height: 4.3,
        baseYaw: Math.PI * 0.48,
        sweepAmpDeg: 45,
        sweepSpeed: 1.25,
        spotRadius: 2.45,
      },
      {
        id: 'c2',
        x: 14.8,
        z: -13.5,
        height: 4.3,
        baseYaw: -Math.PI * 0.52,
        sweepAmpDeg: 46,
        sweepSpeed: 1.3,
        spotRadius: 2.45,
      },
    ],
    steamVents: [
      { x: -3.5, z: 13.5 },
      { x: 4.2, z: 1.5 },
      { x: -4.5, z: -14.0 },
    ],
  },
  {
    index: 2,
    name: 'Rex Core Silo',
    subtitle: 'Final extraction: disable the PAL detonation core under heavy elite guard & camera sweeps.',
    arenaW: 44,
    arenaD: 50,
    spawnCenter: { x: 0, z: 20.5 },
    terminal: { x: 0, z: -5.5, label: 'PAL DETONATION CORE' },
    extraction: { x: 0, z: -21.5 },
    covers: [
      { x: -9.5, z: 14.0, w: 4.2, d: 2.2, h: 2.1, kind: 'hazard' },
      { x: 9.5, z: 14.0, w: 4.2, d: 2.2, h: 2.1, kind: 'hazard' },
      { x: 0, z: 9.5, w: 5.0, d: 2.6, h: 2.3, kind: 'concrete' },
      { x: -10.5, z: 2.5, w: 3.6, d: 4.4, h: 2.5, kind: 'steel' },
      { x: 10.5, z: 2.5, w: 3.6, d: 4.4, h: 2.5, kind: 'steel' },
      { x: -5.8, z: -4.5, w: 3.2, d: 3.2, h: 2.4, kind: 'concrete' },
      { x: 5.8, z: -4.5, w: 3.2, d: 3.2, h: 2.4, kind: 'concrete' },
      { x: -9.0, z: -14.0, w: 4.6, d: 2.2, h: 2.2, kind: 'hazard' },
      { x: 9.0, z: -14.0, w: 4.6, d: 2.2, h: 2.2, kind: 'hazard' },
    ],
    guards: [
      {
        id: 'g1',
        waypoints: [
          { x: -12.5, z: 10.0 },
          { x: 12.5, z: 10.0 },
        ],
        speed: 2.8,
        visionRange: 9.4,
        visionHalfAngleDeg: 33,
      },
      {
        id: 'g2',
        waypoints: [
          { x: -4.5, z: 5.0 },
          { x: -4.5, z: -11.5 },
          { x: -15.0, z: -11.5 },
          { x: -15.0, z: 5.0 },
        ],
        speed: 2.95,
        visionRange: 9.6,
        visionHalfAngleDeg: 34,
      },
      {
        id: 'g3',
        waypoints: [
          { x: 4.5, z: 5.0 },
          { x: 15.0, z: 5.0 },
          { x: 15.0, z: -11.5 },
          { x: 4.5, z: -11.5 },
        ],
        speed: 2.95,
        visionRange: 9.6,
        visionHalfAngleDeg: 34,
      },
      {
        id: 'g4',
        waypoints: [
          { x: -10.5, z: -17.5 },
          { x: 10.5, z: -17.5 },
        ],
        speed: 3.1,
        visionRange: 9.8,
        visionHalfAngleDeg: 35,
      },
      {
        id: 'g5',
        waypoints: [
          { x: 0, z: -1.5 },
          { x: 0, z: -12.0 },
        ],
        speed: 2.6,
        visionRange: 9.2,
        visionHalfAngleDeg: 34,
      },
    ],
    cameras: [
      {
        id: 'c1',
        x: -15.5,
        z: 6.5,
        height: 4.4,
        baseYaw: Math.PI * 0.45,
        sweepAmpDeg: 48,
        sweepSpeed: 1.35,
        spotRadius: 2.55,
      },
      {
        id: 'c2',
        x: 15.5,
        z: -6.5,
        height: 4.4,
        baseYaw: -Math.PI * 0.55,
        sweepAmpDeg: 48,
        sweepSpeed: 1.4,
        spotRadius: 2.55,
      },
      {
        id: 'c3',
        x: -14.5,
        z: -16.5,
        height: 4.4,
        baseYaw: Math.PI * 0.45,
        sweepAmpDeg: 40,
        sweepSpeed: 1.5,
        spotRadius: 2.4,
      },
    ],
    steamVents: [
      { x: -5.5, z: 16.0 },
      { x: 5.5, z: 16.0 },
      { x: -2.8, z: -9.5 },
      { x: 2.8, z: -9.5 },
    ],
  },
];
