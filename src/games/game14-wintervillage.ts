import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ArcadeGameCallbacks, ArcadeGameInstance, ArcadeGameModule, ControlMode, MotionInputFrame } from './types';
import { SoundEffects } from './audio';
import { WinterVillageHud, type WinterVillagePhase } from '../components/WinterVillageHud';
import bgLaneUrl from '../assets/images/winter_bg_lane_1797651844000.jpg';
import bgAuroraUrl from '../assets/images/winter_bg_aurora_1797651843848.jpg';
import bgSummitUrl from '../assets/images/winter_bg_summit_1797651844871.jpg';

type AnimalKind = 'penguin' | 'bunny' | 'reindeer';

interface PlatformDef {
  x0: number;
  x1: number;
  topY: number;
}

interface LevelDef {
  name: string;
  bgUrl: string;
  endX: number;
  ridgeColor: string;
  pineFarColor: string;
  snowTopA: string;
  snowTopB: string;
  snowLip: string;
  cliffA: string;
  cliffB: string;
  fgPine: string;
  fgSnow: string;
  platforms: PlatformDef[];
  cottages: [number, number, number, string, string][]; // x, y, scale, wallColor, roofColor
  trees: [number, number, number, boolean?][]; // x, y, scale, grand
  snowmen: [number, number, number][]; // x, y, scale
  canes: [number, number, number, number][]; // x, y, scale, flip
  lamps: [number, number][];
  stars: [number, number][];
  presents: [number, number, string, string][]; // x, y, boxCol, ribCol
  crystals: [number, number][];
  animals: [AnimalKind, number, number, number][]; // kind, x, y, patrolHalf
}

// World units: 1 unit = 1 meter, zoom-out scale ~56 px/unit on 1280x720 so kids see way ahead!
const LEVEL_DEFS: LevelDef[] = [
  {
    name: 'Candy Cottage Lane',
    bgUrl: bgLaneUrl,
    endX: 72,
    ridgeColor: 'rgba(155, 184, 224, 0.58)',
    pineFarColor: 'rgba(92, 126, 174, 0.55)',
    snowTopA: '#f5f9ff',
    snowTopB: '#c8def6',
    snowLip: '#8bb4df',
    cliffA: '#6c4d3e',
    cliffB: '#3e2c24',
    fgPine: '#16382b',
    fgSnow: '#86a7cb',
    platforms: [
      { x0: -6, x1: 20, topY: 0 },
      { x0: 21.6, x1: 36, topY: 1.05 },
      { x0: 25.5, x1: 32, topY: 3.1 },
      { x0: 37.6, x1: 53, topY: 0.3 },
      { x0: 42.2, x1: 48.5, topY: 2.35 },
      { x0: 54.6, x1: 64.5, topY: 1.3 },
      { x0: 66.0, x1: 86, topY: 0.0 },
    ],
    cottages: [
      [6.2, 0, 1.08, '#f0cda8', '#a62639'],
      [28.5, 1.05, 0.96, '#ecc1cb', '#7c2d5e'],
      [45.0, 0.3, 1.06, '#a8cde8', '#b91c1c'],
      [68.4, 0, 1.04, '#f0cda8', '#991b1b'],
      [79.2, 0, 1.06, '#ecc1cb', '#7f1d1d'],
    ],
    trees: [
      [-1.0, 0, 0.96],
      [12.2, 0, 1.12],
      [23.3, 1.05, 0.94],
      [39.2, 0.3, 1.05],
      [56.8, 1.3, 0.98],
      [73.8, 0, 1.48, true],
    ],
    snowmen: [
      [15.6, 0, 0.98],
      [50.2, 0.3, 0.95],
      [70.6, 0, 1.0],
      [76.8, 0, 0.96],
    ],
    canes: [
      [18.2, 0, 1.0, 1],
      [33.8, 1.05, 0.95, -1],
      [61.8, 1.3, 1.0, 1],
      [71.6, 0, 1.08, 1],
      [76.0, 0, 1.08, -1],
    ],
    lamps: [
      [3.8, 0],
      [17.0, 0],
      [47.4, 0.3],
      [67.2, 0],
      [80.8, 0],
    ],
    stars: [
      [6.5, 1.85], [9.8, 1.85], [13.2, 2.25],
      [20.7, 2.8], [24.2, 2.75], [27.2, 4.7], [30.0, 4.7],
      [36.7, 2.85], [40.5, 2.05], [43.8, 3.95], [46.6, 3.95],
      [53.7, 3.05], [57.2, 2.95], [60.8, 2.95],
      [65.2, 2.65], [69.5, 1.95],
    ],
    presents: [
      [11.2, 0.0, '#e11d48', '#facc15'],
      [28.6, 3.1, '#16a34a', '#fef08a'],
      [45.3, 2.35, '#2563eb', '#f9a8d4'],
      [73.2, 0.0, '#d946ef', '#fef08a'],
    ],
    crystals: [
      [8.2, 1.25],
      [41.0, 1.65],
    ],
    animals: [
      ['penguin', 14.0, 0, 2.3],
      ['bunny', 29.0, 1.05, 2.6],
      ['reindeer', 43.8, 0.3, 3.0],
      ['penguin', 59.0, 1.3, 2.3],
      ['bunny', 70.0, 0, 2.4],
    ],
  },
  {
    name: 'Starlight Pine Forest',
    bgUrl: bgAuroraUrl,
    endX: 76,
    ridgeColor: 'rgba(67, 102, 148, 0.56)',
    pineFarColor: 'rgba(30, 58, 92, 0.6)',
    snowTopA: '#e7f4ff',
    snowTopB: '#9ec4e8',
    snowLip: '#5f90c2',
    cliffA: '#3d4c66',
    cliffB: '#222c42',
    fgPine: '#0c2329',
    fgSnow: '#5f87a8',
    platforms: [
      { x0: -6, x1: 18, topY: 0 },
      { x0: 19.6, x1: 31, topY: 1.25 },
      { x0: 32.6, x1: 42, topY: 2.2 },
      { x0: 34.8, x1: 40, topY: 4.1 },
      { x0: 43.6, x1: 56, topY: 0.65 },
      { x0: 57.6, x1: 68, topY: 1.75 },
      { x0: 69.5, x1: 90, topY: 0.2 },
    ],
    cottages: [
      [5.5, 0, 1.0, '#c4b5fd', '#4338ca'],
      [25.5, 1.25, 0.94, '#93c5fd', '#0f766e'],
      [50.0, 0.65, 1.06, '#fde68a', '#b45309'],
      [72.6, 0.2, 1.02, '#a5f3fc', '#1d4ed8'],
      [83.4, 0.2, 1.06, '#f9a8d4', '#9d174d'],
    ],
    trees: [
      [-1.2, 0, 1.1],
      [10.8, 0, 1.2],
      [15.4, 0, 0.96],
      [21.5, 1.25, 1.08],
      [34.2, 2.2, 1.05],
      [45.5, 0.65, 1.15],
      [54.2, 0.65, 0.96],
      [60.0, 1.75, 1.12],
      [77.8, 0.2, 1.5, true],
    ],
    snowmen: [
      [13.4, 0, 0.95],
      [39.8, 2.2, 0.92],
      [65.5, 1.75, 0.96],
      [74.6, 0.2, 1.02],
    ],
    canes: [
      [16.2, 0, 0.95, 1],
      [29.2, 1.25, 0.98, -1],
      [46.8, 0.65, 1.02, 1],
      [75.4, 0.2, 1.1, 1],
      [80.2, 0.2, 1.1, -1],
    ],
    lamps: [
      [3.5, 0],
      [23.5, 1.25],
      [48.2, 0.65],
      [62.5, 1.75],
      [71.0, 0.2],
      [84.8, 0.2],
    ],
    stars: [
      [6.8, 1.9], [10.0, 2.1], [13.4, 2.35],
      [18.8, 2.95], [22.2, 3.1], [25.6, 3.1],
      [31.8, 3.85], [36.0, 5.75], [38.6, 5.75],
      [42.8, 3.65], [47.2, 2.4], [50.8, 2.6], [54.2, 2.4],
      [56.8, 3.5], [60.8, 3.65], [64.2, 3.65],
      [68.8, 3.35], [73.0, 2.15],
    ],
    presents: [
      [9.4, 0.0, '#06b6d4', '#fef08a'],
      [26.8, 1.25, '#e11d48', '#ffffff'],
      [37.4, 4.1, '#8b5cf6', '#facc15'],
      [52.0, 0.65, '#10b981', '#fef08a'],
      [77.0, 0.2, '#f43f5e', '#fde047'],
    ],
    crystals: [
      [7.6, 1.2],
      [45.0, 1.9],
    ],
    animals: [
      ['bunny', 12.2, 0, 2.3],
      ['reindeer', 25.0, 1.25, 2.7],
      ['penguin', 37.2, 2.2, 2.2],
      ['bunny', 48.8, 0.65, 2.6],
      ['reindeer', 62.2, 1.75, 2.7],
      ['penguin', 73.8, 0.2, 2.2],
    ],
  },
  {
    name: "Santa's Summit Plaza",
    bgUrl: bgSummitUrl,
    endX: 80,
    ridgeColor: 'rgba(148, 118, 148, 0.56)',
    pineFarColor: 'rgba(86, 68, 102, 0.58)',
    snowTopA: '#fff4eb',
    snowTopB: '#d9c4dc',
    snowLip: '#a58cb3',
    cliffA: '#5f4656',
    cliffB: '#352633',
    fgPine: '#281d30',
    fgSnow: '#b592ac',
    platforms: [
      { x0: -6, x1: 18, topY: 0 },
      { x0: 19.6, x1: 31, topY: 1.35 },
      { x0: 23.0, x1: 28.0, topY: 3.35 },
      { x0: 32.8, x1: 46, topY: 0.5 },
      { x0: 36.2, x1: 42.5, topY: 2.6 },
      { x0: 47.6, x1: 60, topY: 1.8 },
      { x0: 61.6, x1: 71, topY: 0.85 },
      { x0: 72.5, x1: 94, topY: 0.0 },
    ],
    cottages: [
      [5.8, 0, 1.1, '#f7d8a8', '#be123c'],
      [25.6, 1.35, 1.0, '#f3c6d4', '#9d174d'],
      [39.5, 0.5, 1.08, '#fde6c2', '#b91c1c'],
      [53.8, 1.8, 1.05, '#bae6fd', '#7e22ce'],
      [75.2, 0, 1.1, '#f3c6d4', '#991b1b'],
      [86.4, 0, 1.1, '#f7d8a8', '#be123c'],
    ],
    trees: [
      [-1.0, 0, 1.15],
      [11.8, 0, 1.12],
      [21.6, 1.35, 1.02],
      [34.2, 0.5, 1.08],
      [49.8, 1.8, 1.05],
      [64.5, 0.85, 1.1],
      [81.0, 0, 1.56, true],
    ],
    snowmen: [
      [14.8, 0, 1.0],
      [43.8, 0.5, 0.96],
      [58.0, 1.8, 0.96],
      [77.8, 0, 1.04],
      [84.4, 0, 1.02],
    ],
    canes: [
      [16.6, 0, 1.0, 1],
      [29.5, 1.35, 1.0, -1],
      [45.0, 0.5, 1.0, 1],
      [68.8, 0.85, 1.04, -1],
      [78.6, 0, 1.14, 1],
      [83.4, 0, 1.14, -1],
    ],
    lamps: [
      [3.2, 0],
      [16.0, 0],
      [37.2, 0.5],
      [51.8, 1.8],
      [66.8, 0.85],
      [73.8, 0],
      [88.2, 0],
    ],
    stars: [
      [6.2, 1.9], [9.4, 1.9], [12.8, 2.25], [16.2, 2.1],
      [21.4, 3.2], [24.2, 4.95], [26.8, 4.95],
      [31.8, 3.1], [35.2, 2.2], [38.0, 4.25], [40.8, 4.25],
      [46.8, 3.5], [50.8, 3.65], [54.8, 3.65],
      [60.8, 3.45], [64.2, 2.7], [67.8, 2.7],
      [71.8, 2.8], [75.8, 1.95], [79.0, 2.15],
    ],
    presents: [
      [10.4, 0.0, '#e11d48', '#facc15'],
      [25.5, 3.35, '#2563eb', '#fef08a'],
      [39.4, 2.6, '#16a34a', '#f9a8d4'],
      [55.6, 1.8, '#d946ef', '#ffffff'],
      [79.6, 0.0, '#f59e0b', '#fffbeb'],
      [82.4, 0.0, '#0ea5e9', '#facc15'],
    ],
    crystals: [
      [7.4, 1.25],
      [35.0, 1.75],
      [63.2, 2.05],
    ],
    animals: [
      ['reindeer', 12.8, 0, 2.4],
      ['penguin', 25.0, 1.35, 2.6],
      ['bunny', 38.6, 0.5, 2.8],
      ['reindeer', 53.0, 1.8, 2.8],
      ['penguin', 65.8, 0.85, 2.4],
      ['bunny', 76.2, 0, 2.2],
      ['reindeer', 85.2, 0, 2.3],
    ],
  },
];

function makeOffscreen(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx);
  return c;
}

/** Bake crisp storybook 2.5D illustrated snowy cottage onto a cached canvas sprite. */
function bakeCottageSprite(wallCol: string, roofCol: string): HTMLCanvasElement {
  return makeOffscreen(260, 260, (ctx) => {
    // Contact shadow
    ctx.fillStyle = 'rgba(25, 45, 80, 0.24)';
    ctx.beginPath();
    ctx.ellipse(130, 244, 114, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone chimney
    ctx.fillStyle = '#5a6a80';
    ctx.fillRect(166, 38, 34, 72);
    ctx.fillStyle = '#3f4c5e';
    ctx.fillRect(184, 38, 16, 72);
    // Chimney snow cap
    ctx.fillStyle = '#e5f0fb';
    ctx.beginPath();
    ctx.roundRect(160, 32, 46, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#9fc0e3';
    ctx.beginPath();
    ctx.roundRect(160, 41, 46, 7, 4);
    ctx.fill();

    // Stone foundation
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(38, 214, 184, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(148, 214, 74, 30);

    // Timber house walls (2.5D front + shaded side wall!)
    ctx.fillStyle = wallCol;
    ctx.fillRect(42, 124, 134, 94);
    // Shaded right 3/4 side wall
    ctx.fillStyle = 'rgba(25, 38, 65, 0.22)';
    ctx.fillRect(176, 124, 42, 94);
    ctx.fillStyle = wallCol;
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillRect(176, 124, 42, 94);
    ctx.globalCompositeOperation = 'source-over';
    // Horizontal plank shading
    ctx.strokeStyle = 'rgba(80, 46, 22, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 140; y < 218; y += 16) {
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(218, y);
      ctx.stroke();
    }

    // Timber corner beams
    ctx.fillStyle = '#522914';
    ctx.fillRect(40, 122, 10, 96);
    ctx.fillRect(170, 122, 10, 96);
    ctx.fillRect(212, 122, 8, 96);

    // Gabled roof + thick sculpted 2.5D drifted snow blanket
    ctx.fillStyle = roofCol;
    ctx.beginPath();
    ctx.moveTo(18, 136);
    ctx.lineTo(108, 42);
    ctx.lineTo(192, 136);
    ctx.lineTo(234, 130);
    ctx.lineTo(148, 46);
    ctx.lineTo(108, 42);
    ctx.closePath();
    ctx.fill();

    // Right roof face shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.moveTo(108, 42);
    ctx.lineTo(148, 46);
    ctx.lineTo(234, 130);
    ctx.lineTo(192, 136);
    ctx.closePath();
    ctx.fill();

    // Sculpted thick snow blanket with ice-blue shadow lip!
    const sg = ctx.createLinearGradient(0, 40, 0, 136);
    sg.addColorStop(0, '#f8fbff');
    sg.addColorStop(0.6, '#d9e9fa');
    sg.addColorStop(1, '#9fc2e6');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(14, 134);
    ctx.quadraticCurveTo(45, 76, 108, 38);
    ctx.quadraticCurveTo(175, 72, 236, 126);
    ctx.quadraticCurveTo(212, 146, 188, 132);
    ctx.quadraticCurveTo(160, 146, 132, 126);
    ctx.quadraticCurveTo(100, 144, 72, 128);
    ctx.quadraticCurveTo(42, 146, 14, 134);
    ctx.fill();

    // Warm arched wooden door + green wreath
    ctx.fillStyle = '#451f0e';
    ctx.beginPath();
    ctx.roundRect(62, 152, 46, 66, [22, 22, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#9f1239';
    ctx.beginPath();
    ctx.roundRect(67, 157, 36, 61, [18, 18, 2, 2]);
    ctx.fill();
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(85, 180, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(96, 194, 3, 0, Math.PI * 2);
    ctx.fill();

    // Warm glowing mullioned window with soft radial light halo
    const wg = ctx.createRadialGradient(140, 166, 6, 140, 166, 54);
    wg.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    wg.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(140, 166, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#451f0e';
    ctx.fillRect(118, 144, 44, 44);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(122, 148, 36, 36);
    ctx.fillStyle = '#451f0e';
    ctx.fillRect(138, 148, 4, 36);
    ctx.fillRect(122, 164, 36, 4);
    // Snow sill
    ctx.fillStyle = '#ebf4ff';
    ctx.beginPath();
    ctx.roundRect(113, 186, 54, 10, 5);
    ctx.fill();
  });
}

/** Bake lush decorated Christmas tree onto a cached canvas sprite. */
function bakeTreeSprite(isGrand: boolean): HTMLCanvasElement {
  return makeOffscreen(200, 290, (ctx) => {
    ctx.fillStyle = 'rgba(22, 42, 72, 0.25)';
    ctx.beginPath();
    ctx.ellipse(100, 274, 72, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#5c3419';
    ctx.fillRect(86, 224, 28, 52);
    ctx.fillStyle = '#3e210e';
    ctx.fillRect(102, 224, 12, 52);

    const tiers: [number, number, number][] = [
      [230, 84, 76],
      [178, 70, 68],
      [128, 55, 62],
      [82, 38, 54],
    ];
    for (const [baseY, halfW, h] of tiers) {
      // Shaded pine gradient
      const pg = ctx.createLinearGradient(100 - halfW, baseY - h, 100 + halfW, baseY);
      pg.addColorStop(0, isGrand ? '#1c6d42' : '#1f7a46');
      pg.addColorStop(0.55, isGrand ? '#124e2d' : '#145832');
      pg.addColorStop(1, '#0b341e');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(100, baseY - h);
      ctx.lineTo(100 + halfW, baseY);
      ctx.quadraticCurveTo(100, baseY + 14, 100 - halfW, baseY);
      ctx.closePath();
      ctx.fill();

      // Thick sculpted snow tufts draped along each tier
      const sg = ctx.createLinearGradient(0, baseY - h, 0, baseY - h * 0.45);
      sg.addColorStop(0, '#f5f9ff');
      sg.addColorStop(1, '#a9c7e6');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(100, baseY - h - 2);
      ctx.lineTo(100 + halfW * 0.62, baseY - h * 0.42);
      ctx.quadraticCurveTo(100 + halfW * 0.25, baseY - h * 0.28, 100, baseY - h * 0.45);
      ctx.quadraticCurveTo(100 - halfW * 0.25, baseY - h * 0.28, 100 - halfW * 0.62, baseY - h * 0.42);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing ornaments
    const bulbCols = ['#ef4444', '#facc15', '#38bdf8', '#fb7185', '#fef08a'];
    const count = isGrand ? 22 : 12;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const by = 78 + t * 145;
      const span = 18 + t * 56;
      const bx = 100 + Math.sin(i * 2.35) * span;
      ctx.fillStyle = bulbCols[i % bulbCols.length];
      ctx.beginPath();
      ctx.arc(bx, by, isGrand ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(bx - 1.5, by - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing golden star topper
    const glow = ctx.createRadialGradient(100, 26, 2, 100, 26, 30);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(100, 26, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 18 : 8;
      if (i === 0) ctx.moveTo(100 + Math.cos(a) * r, 26 + Math.sin(a) * r);
      else ctx.lineTo(100 + Math.cos(a) * r, 26 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}

/** Bake shaded storybook snowman sprite. */
function bakeSnowmanSprite(): HTMLCanvasElement {
  return makeOffscreen(140, 185, (ctx) => {
    ctx.fillStyle = 'rgba(25, 45, 78, 0.24)';
    ctx.beginPath();
    ctx.ellipse(70, 174, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twig arms
    ctx.strokeStyle = '#5c3317';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(36, 98); ctx.lineTo(12, 74);
    ctx.moveTo(104, 98); ctx.lineTo(128, 72);
    ctx.stroke();

    const drawBall = (cy: number, r: number) => {
      const g = ctx.createRadialGradient(60, cy - r * 0.35, r * 0.15, 70, cy, r);
      g.addColorStop(0, '#f8fbff');
      g.addColorStop(0.65, '#d5e6f8');
      g.addColorStop(1, '#92b6dc');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(70, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };
    drawBall(140, 36);
    drawBall(96, 27);
    drawBall(58, 20);

    // Scarf
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.roundRect(48, 70, 44, 11, 5);
    ctx.fill();
    ctx.fillRect(80, 76, 12, 26);

    // Coal eyes & carrot nose
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(63, 52, 2.8, 0, Math.PI * 2);
    ctx.arc(77, 52, 2.8, 0, Math.PI * 2);
    ctx.arc(70, 92, 3, 0, Math.PI * 2);
    ctx.arc(70, 104, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(70, 56);
    ctx.lineTo(94, 60);
    ctx.lineTo(70, 64);
    ctx.closePath();
    ctx.fill();

    // Top hat
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(44, 36, 52, 7, 3);
    ctx.fill();
    ctx.fillRect(54, 10, 32, 28);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(54, 30, 32, 6);
  });
}

/** Bake glossy peppermint candy cane sprite. */
function bakeCandyCaneSprite(): HTMLCanvasElement {
  return makeOffscreen(90, 140, (ctx) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(30, 130);
    ctx.lineTo(30, 44);
    ctx.arc(50, 44, 20, Math.PI, 0, false);
    ctx.lineTo(70, 56);
    ctx.stroke();

    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = '#e11d48';
    ctx.stroke();
    ctx.restore();
  });
}

/** Bake warm glowing Victorian streetlamp sprite. */
function bakeLampSprite(): HTMLCanvasElement {
  return makeOffscreen(110, 210, (ctx) => {
    const g = ctx.createRadialGradient(55, 42, 4, 55, 42, 48);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    g.addColorStop(0.45, 'rgba(253, 224, 71, 0.35)');
    g.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(55, 42, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(51, 56, 8, 146);
    ctx.beginPath();
    ctx.roundRect(42, 194, 26, 10, 4);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(55, 42, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(39, 34);
    ctx.lineTo(55, 16);
    ctx.lineTo(71, 34);
    ctx.closePath();
    ctx.fill();
  });
}

/** Bake crisp glossy golden 5-point star sprite. */
function bakeStarSprite(): HTMLCanvasElement {
  return makeOffscreen(72, 72, (ctx) => {
    const g = ctx.createRadialGradient(36, 36, 6, 36, 36, 34);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    g.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(36, 36, 34, 0, Math.PI * 2);
    ctx.fill();

    const fg = ctx.createRadialGradient(30, 26, 4, 36, 36, 26);
    fg.addColorStop(0, '#fef9c3');
    fg.addColorStop(0.55, '#facc15');
    fg.addColorStop(1, '#d97706');
    ctx.fillStyle = fg;
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 22 : 10;
      if (i === 0) ctx.moveTo(36 + Math.cos(a) * r, 36 + Math.sin(a) * r);
      else ctx.lineTo(36 + Math.cos(a) * r, 36 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}

/** Bake shimmering cyan Frost-Suit Crystal power orb. */
function bakeCrystalSprite(): HTMLCanvasElement {
  return makeOffscreen(80, 80, (ctx) => {
    const g = ctx.createRadialGradient(40, 40, 4, 40, 40, 38);
    g.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
    g.addColorStop(0.5, 'rgba(56, 189, 248, 0.42)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(40, 40, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(40, 12);
    ctx.lineTo(60, 40);
    ctx.lineTo(40, 68);
    ctx.lineTo(20, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.moveTo(40, 14);
    ctx.lineTo(50, 38);
    ctx.lineTo(40, 42);
    ctx.lineTo(28, 38);
    ctx.closePath();
    ctx.fill();
  });
}

/** Bake cute 2.5D winter animal sprites (rendered facing RIGHT). */
function bakeAnimalSprite(kind: AnimalKind): HTMLCanvasElement {
  return makeOffscreen(110, 110, (ctx) => {
    ctx.fillStyle = 'rgba(22, 42, 72, 0.25)';
    ctx.beginPath();
    ctx.ellipse(55, 98, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'penguin') {
      // Feet
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(48, 94, 12, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(66, 94, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Body
      const bg = ctx.createRadialGradient(48, 52, 6, 55, 62, 34);
      bg.addColorStop(0, '#334155');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(55, 62, 26, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      // Soft cream belly
      ctx.fillStyle = '#eef5fb';
      ctx.beginPath();
      ctx.ellipse(62, 66, 16, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wing
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(40, 64, 8, 17, 0.35, 0, Math.PI * 2);
      ctx.fill();
      // Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(75, 44);
      ctx.lineTo(94, 49);
      ctx.lineTo(75, 55);
      ctx.closePath();
      ctx.fill();
      // Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(68, 42, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(69.5, 40.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Tiny Santa hat
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(36, 36);
      ctx.lineTo(54, 10);
      ctx.lineTo(72, 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(34, 31, 40, 9, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(52, 10, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'bunny') {
      const fg = ctx.createRadialGradient(50, 66, 4, 56, 72, 26);
      fg.addColorStop(0, '#f8f5f2');
      fg.addColorStop(1, '#c9d6e8');
      // Tail
      ctx.fillStyle = '#e2ebf7';
      ctx.beginPath();
      ctx.arc(27, 74, 10, 0, Math.PI * 2);
      ctx.fill();
      // Ears
      ctx.fillStyle = '#e6e0da';
      ctx.beginPath();
      ctx.ellipse(54, 28, 7, 20, -0.25, 0, Math.PI * 2);
      ctx.ellipse(66, 26, 7, 20, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(54, 28, 3.5, 13, -0.25, 0, Math.PI * 2);
      ctx.ellipse(66, 26, 3.5, 13, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Body & Head
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(52, 74, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(68, 54, 18, 0, Math.PI * 2);
      ctx.fill();
      // Eye & Pink nose
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(73, 50, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(85, 55, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Baby Reindeer with glowing red nose & antlers
      ctx.strokeStyle = '#7c4422';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(34, 68); ctx.lineTo(30, 94);
      ctx.moveTo(46, 68); ctx.lineTo(44, 94);
      ctx.moveTo(64, 68); ctx.lineTo(66, 94);
      ctx.moveTo(74, 68); ctx.lineTo(78, 94);
      ctx.stroke();

      // Body
      const rg = ctx.createLinearGradient(24, 48, 82, 78);
      rg.addColorStop(0, '#b97745');
      rg.addColorStop(1, '#7c4422');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(54, 64, 28, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tail
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(24, 58, 7, 0, Math.PI * 2);
      ctx.fill();
      // Neck & Head
      ctx.fillStyle = '#9c5c30';
      ctx.beginPath();
      ctx.roundRect(66, 36, 16, 28, 8);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(80, 36, 18, 13, 0.12, 0, Math.PI * 2);
      ctx.fill();
      // Antlers
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(72, 24); ctx.lineTo(64, 8);
      ctx.moveTo(68, 16); ctx.lineTo(60, 14);
      ctx.moveTo(78, 24); ctx.lineTo(82, 8);
      ctx.stroke();
      // Eye & glowing red nose!
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(82, 33, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(97, 37, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(95.5, 35.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawPresent(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, boxCol: string, ribCol: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(22, 40, 72, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = boxCol;
  ctx.beginPath();
  ctx.roundRect(-18, -32, 36, 32, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(15,23,42,0.16)';
  ctx.fillRect(4, -32, 14, 32);
  ctx.fillStyle = boxCol;
  ctx.beginPath();
  ctx.roundRect(-21, -40, 42, 10, 4);
  ctx.fill();
  ctx.fillStyle = ribCol;
  ctx.fillRect(-4, -40, 8, 40);
  ctx.fillRect(-18, -20, 36, 7);
  ctx.beginPath();
  ctx.ellipse(-7, -45, 7, 4, -0.45, 0, Math.PI * 2);
  ctx.ellipse(7, -45, 7, 4, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw the original animated storybook Winter Child with parka, scarf, blinking eyes, mittens & Frost Suit! */
function drawWinterChild(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  stride: number,
  grounded: boolean,
  isFrost: boolean,
  throwAnim: number,
  blinkAmt: number,
  timeSec: number,
  squashX: number,
  squashY: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * squashX, squashY);

  // Shimmering Frost-Suit aura ring
  if (isFrost) {
    const pulse = 0.72 + Math.sin(timeSec * 8) * 0.2;
    const ag = ctx.createRadialGradient(0, -40, 12, 0, -40, 56);
    ag.addColorStop(0, `rgba(125, 211, 252, ${0.42 * pulse})`);
    ag.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(0, -40, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -40, 38, 12, Math.sin(timeSec * 3.5) * 0.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  const coatMain = isFrost ? '#0ea5e9' : '#0d9488';
  const coatDark = isFrost ? '#0369a1' : '#0f766e';
  const beanieCol = isFrost ? '#7dd3fc' : '#e11d48';
  const furCol = '#ede4da';

  const swing = grounded ? Math.sin(stride) * 0.6 : 0.45;
  const bob = grounded ? Math.abs(Math.cos(stride)) * 4 : 0;
  ctx.translate(0, -bob);

  // Trailing fluttering scarf
  ctx.save();
  ctx.translate(-8, -46);
  ctx.rotate(-0.2 + Math.sin(timeSec * 9) * 0.14);
  ctx.fillStyle = beanieCol;
  ctx.beginPath();
  ctx.roundRect(-24, -4, 24, 10, 5);
  ctx.fill();
  ctx.restore();

  // Legs + fur-trimmed boots
  const drawLeg = (ang: number, offsetX: number) => {
    ctx.save();
    ctx.translate(offsetX, -22);
    ctx.rotate(ang);
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 16, 5);
    ctx.fill();
    ctx.fillStyle = furCol;
    ctx.beginPath();
    ctx.roundRect(-7, 10, 14, 5, 3);
    ctx.fill();
    ctx.fillStyle = '#7c3f1e';
    ctx.beginPath();
    ctx.roundRect(-7, 13, 20, 10, 5);
    ctx.fill();
    ctx.restore();
  };
  drawLeg(-swing, -4);
  drawLeg(swing, 4);

  // Quilted puffy winter parka
  const cg = ctx.createLinearGradient(-16, -54, 16, -18);
  cg.addColorStop(0, coatMain);
  cg.addColorStop(1, coatDark);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.roundRect(-18, -54, 36, 36, 14);
  ctx.fill();
  ctx.fillStyle = furCol;
  ctx.beginPath();
  ctx.roundRect(-20, -24, 40, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(6, -50, 3, 28);

  // Head + rosy cheek + blinking glossy eye
  ctx.save();
  ctx.translate(0, -68);
  const sg = ctx.createRadialGradient(-4, -4, 3, 0, 0, 20);
  sg.addColorStop(0, '#ffe0c7');
  sg.addColorStop(1, '#f3b794');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek & smile
  ctx.fillStyle = 'rgba(251, 113, 133, 0.48)';
  ctx.beginPath();
  ctx.ellipse(9, 4, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9f1239';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(7, 6, 4.5, 0.2, Math.PI * 0.8);
  ctx.stroke();

  // Eye (with blink!)
  if (blinkAmt > 0.5) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(12, -2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(8, -2, 3, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(9.2, -3.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Knitted pom-pom beanie
  ctx.fillStyle = beanieCol;
  ctx.beginPath();
  ctx.arc(-1, -4, 19, Math.PI, 0, false);
  ctx.fill();
  ctx.fillStyle = furCol;
  ctx.beginPath();
  ctx.roundRect(-20, -10, 40, 9, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-6, -24, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cozy scarf collar
  ctx.fillStyle = beanieCol;
  ctx.beginPath();
  ctx.roundRect(-14, -56, 28, 8, 4);
  ctx.fill();

  // Front arm (cheers up on jump, swings forward on snowball throw!)
  ctx.save();
  ctx.translate(2, -45);
  const armAng = throwAnim > 0 ? -1.4 : !grounded ? -2.4 : -swing * 0.9;
  ctx.rotate(armAng);
  ctx.fillStyle = coatMain;
  ctx.beginPath();
  ctx.roundRect(-5, 0, 11, 20, 5);
  ctx.fill();
  ctx.fillStyle = furCol;
  ctx.beginPath();
  ctx.roundRect(-6, 15, 13, 5, 3);
  ctx.fill();
  ctx.fillStyle = beanieCol;
  ctx.beginPath();
  ctx.arc(1, 22, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export const game14WinterVillage: ArcadeGameModule = {
  meta: {
    id: 'winter-village-kids',
    title: 'Winter Village',
    subtitle: '2.5D Storybook · 3 Levels · Snowballs!',
    genre: 'Platformer',
    players: '1 Player (Motion)',
    supportsTwoPlayerCamera: false,
    maxCameraPoses: 1,
    description:
      'Silky-smooth 2.5D illustrated Christmas village across 3 painted worlds! Walk gently, throw big snowballs to freeze cute penguins, bunnies & reindeer into sparkling ice cubes, and grab Frost Crystals for Frost Suit power.',
    controlsSummary: ['Smooth 2.5D Art', 'Slow Auto-Walk', 'Raise Hands to Jump', 'Throw Big Snowballs'],
    accentColor: 'cyan',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    const rootEl = document.createElement('div');
    rootEl.className = 'relative h-full w-full overflow-hidden bg-slate-900 select-none touch-manipulation';
    container.innerHTML = '';
    container.appendChild(rootEl);

    const canvas = document.createElement('canvas');
    canvas.className = 'block h-full w-full';
    canvas.setAttribute('playsinline', 'true');
    rootEl.appendChild(canvas);
    const ctx = canvas.getContext('2d', { alpha: false });

    const hudMount = document.createElement('div');
    hudMount.className = 'pointer-events-none absolute inset-0';
    rootEl.appendChild(hudMount);
    const hudRoot: Root = createRoot(hudMount);

    // Pre-bake all lightweight 2.5D storybook illustrated sprites ONCE (zero per-frame allocations!)
    const treeSprite = bakeTreeSprite(false);
    const grandTreeSprite = bakeTreeSprite(true);
    const snowmanSprite = bakeSnowmanSprite();
    const caneSprite = bakeCandyCaneSprite();
    const lampSprite = bakeLampSprite();
    const starSprite = bakeStarSprite();
    const crystalSprite = bakeCrystalSprite();
    const animalSprites: Record<AnimalKind, HTMLCanvasElement> = {
      penguin: bakeAnimalSprite('penguin'),
      bunny: bakeAnimalSprite('bunny'),
      reindeer: bakeAnimalSprite('reindeer'),
    };
    const cottageCache = new Map<string, HTMLCanvasElement>();
    const getCottageSprite = (wall: string, roof: string) => {
      const k = `${wall}|${roof}`;
      let sp = cottageCache.get(k);
      if (!sp) {
        sp = bakeCottageSprite(wall, roof);
        cottageCache.set(k, sp);
      }
      return sp;
    };

    // Load generated painted 2.5D parallax background images cleanly
    const bgImages: HTMLImageElement[] = LEVEL_DEFS.map((l) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = l.bgUrl;
      return img;
    });

    const sfx = new SoundEffects();
    sfx.setEnabled(callbacks.soundEnabled);

    let viewW = container.clientWidth || 1280;
    let viewH = container.clientHeight || 720;
    const resizeCanvas = () => {
      viewW = container.clientWidth || 1280;
      viewH = container.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // State
    let levelIndex = 0;
    let phase: WinterVillagePhase = 'title';
    let controlMode: ControlMode = callbacks.controlMode;
    let hearts = 3;
    let stars = 0;
    let presents = 0;
    let frozenCount = 0;
    let frostPowerLeft = 0;
    let lastHudFrostSec = -1;
    let loadedGlbCount = 0;

    interface RuntimeCollectible {
      x: number;
      y: number;
      kind: 'star' | 'present' | 'crystal';
      taken: boolean;
      phase: number;
      boxCol?: string;
      ribCol?: string;
    }
    interface RuntimeAnimal {
      kind: AnimalKind;
      homeX: number;
      x: number;
      y: number;
      patrolHalf: number;
      dir: 1 | -1;
      phase: number;
      frozenTimer: number;
      hopY: number;
    }
    interface Snowball { x: number; y: number; vx: number; vy: number; life: number; giant: boolean }
    interface Puff { x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; color: string }
    interface Flake { x: number; y: number; r: number; spd: number; drift: number; phase: number }

    let collectibles: RuntimeCollectible[] = [];
    let animals: RuntimeAnimal[] = [];
    let snowballs: Snowball[] = [];
    let puffs: Puff[] = [];
    const flakes: Flake[] = Array.from({ length: 110 }, (_, i) => ({
      x: Math.random() * 1400,
      y: Math.random() * 800,
      r: 1.5 + (i % 4) * 1.15,
      spd: 26 + (i % 5) * 11,
      drift: 14 + (i % 3) * 8,
      phase: i * 0.7,
    }));

    // Player kinematics
    let px = 2.5;
    let py = 0;
    let vy = 0;
    let grounded = true;
    let facing: 1 | -1 = 1;
    let coyote = 0.2;
    let stride = 0;
    let squashX = 1;
    let squashY = 1;
    let blinkTimer = 2.4;
    let blinkPhase = 0;
    let throwCooldown = 0;
    let throwAnim = 0;
    let smokeCd = 0;
    let frostSparkCd = 0;
    let camX = 10;

    let jumpHeld = false;
    let prevJumpHeld = false;
    let touchJumpHeld = false;
    let motionJump = false;
    let motionHeadDir: -1 | 0 | 1 = 0;
    let prevMotionFist = false;
    let motionThrowQueued = false;
    const keys = new Set<string>();

    const spawnPuff = (x: number, y: number, color: string, count: number, spd: number, r = 6, maxLife = 0.5) => {
      for (let i = 0; i < count; i++) {
        puffs.push({
          x: x + (Math.random() - 0.5) * 0.35,
          y: y + (Math.random() - 0.5) * 0.25,
          vx: (Math.random() - 0.5) * spd,
          vy: 0.6 + Math.random() * 1.8,
          r: r * (0.7 + Math.random() * 0.6),
          life: 0,
          maxLife: maxLife * (0.75 + Math.random() * 0.5),
          color,
        });
      }
    };

    const loadLevel = (idx: number) => {
      const lvl = LEVEL_DEFS[idx] ?? LEVEL_DEFS[0];
      px = 2.5;
      py = 0;
      vy = 0;
      grounded = true;
      facing = 1;
      camX = 10;
      hearts = 3;
      stars = 0;
      presents = 0;
      frostPowerLeft = 0;
      lastHudFrostSec = 0;
      throwCooldown = 0;
      throwAnim = 0;
      squashX = 1;
      squashY = 1;
      snowballs = [];
      puffs = [];

      collectibles = [
        ...lvl.stars.map(([x, y], i) => ({ x, y, kind: 'star' as const, taken: false, phase: i * 0.65 })),
        ...lvl.presents.map(([x, y, boxCol, ribCol], i) => ({ x, y: y + 0.35, kind: 'present' as const, taken: false, phase: i * 0.9, boxCol, ribCol })),
        ...lvl.crystals.map(([x, y], i) => ({ x, y, kind: 'crystal' as const, taken: false, phase: i * 1.3 })),
      ];
      animals = lvl.animals.map(([kind, x, y, patrolHalf], i) => ({
        kind,
        homeX: x,
        x,
        y,
        patrolHalf,
        dir: i % 2 === 0 ? -1 : 1,
        phase: i * 1.1,
        frozenTimer: 0,
        hopY: 0,
      }));
    };

    const throwSnowball = () => {
      if (phase !== 'playing' || throwCooldown > 0) return;
      throwCooldown = 0.25;
      throwAnim = 0.26;
      const giant = frostPowerLeft > 0;
      snowballs.push({
        x: px + facing * 0.78,
        y: py + 0.95,
        vx: facing * (giant ? 14.0 : 11.8),
        vy: 3.2,
        life: 0,
        giant,
      });
      spawnPuff(px + facing * 0.75, py + 0.95, giant ? '#7dd3fc' : '#f1f5f9', giant ? 6 : 3, 2.2, 6, 0.35);
      sfx.playHeartThrow();
    };

    const pushHud = () => {
      const lvl = LEVEL_DEFS[levelIndex] ?? LEVEL_DEFS[0];
      hudRoot.render(
        React.createElement(WinterVillageHud, {
          state: {
            phase,
            levelIndex,
            levelCount: LEVEL_DEFS.length,
            levelName: lvl.name,
            hearts,
            stars,
            totalStars: lvl.stars.length,
            presents,
            totalPresents: lvl.presents.length,
            frozenCount,
            frostPowerLeft,
            loadedGlbCount,
            controlMode,
          },
          onStart: () => {
            sfx.unlock();
            levelIndex = 0;
            frozenCount = 0;
            loadLevel(levelIndex);
            phase = 'playing';
            pushHud();
          },
          onNextLevel: () => {
            sfx.unlock();
            levelIndex = Math.min(LEVEL_DEFS.length - 1, levelIndex + 1);
            loadLevel(levelIndex);
            phase = 'playing';
            pushHud();
          },
          onPlayAgain: () => {
            sfx.unlock();
            if (phase === 'complete') {
              levelIndex = 0;
              frozenCount = 0;
            }
            loadLevel(levelIndex);
            phase = 'playing';
            pushHud();
          },
          onThrowSnowball: () => {
            sfx.unlock();
            throwSnowball();
          },
          onImportGlbFiles: (files: FileList) => {
            loadedGlbCount += files.length;
            pushHud();
          },
        })
      );
    };

    loadLevel(0);
    callbacks.onCameraPosesChange?.(1);
    pushHud();

    const onPointerDown = (e: PointerEvent) => {
      if (phase === 'playing') {
        touchJumpHeld = true;
        const rect = canvas.getBoundingClientRect();
        const rel = (e.clientX - rect.left) / Math.max(1, rect.width);
        if (rel < 0.22) facing = -1;
        else if (rel > 0.78) facing = 1;
      }
    };
    const onPointerUp = () => { touchJumpHeld = false; };
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code) && phase === 'playing') e.preventDefault();
      keys.add(e.code);
      if (phase === 'playing' && (e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Enter')) {
        sfx.unlock();
        throwSnowball();
      } else if (phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        sfx.unlock();
        levelIndex = 0;
        frozenCount = 0;
        loadLevel(0);
        phase = 'playing';
        pushHud();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTs = performance.now();
    let timeSec = 0;

    const tick = (ts: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      timeSec += dt;

      const lvl = LEVEL_DEFS[levelIndex] ?? LEVEL_DEFS[0];

      // Animate cute animals
      for (const a of animals) {
        if (a.frozenTimer > 0) {
          a.frozenTimer = Math.max(0, a.frozenTimer - dt);
          if (a.frozenTimer <= 0) {
            spawnPuff(a.x, a.y + 0.6, '#bae6fd', 7, 2.5, 7, 0.5);
          }
        } else {
          const speed = a.kind === 'reindeer' ? 1.55 : a.kind === 'bunny' ? 1.25 : 0.95;
          a.x += a.dir * speed * dt;
          if (a.x > a.homeX + a.patrolHalf) { a.x = a.homeX + a.patrolHalf; a.dir = -1; }
          if (a.x < a.homeX - a.patrolHalf) { a.x = a.homeX - a.patrolHalf; a.dir = 1; }
          a.hopY = a.kind === 'bunny' ? Math.abs(Math.sin(timeSec * 4.5 + a.phase)) * 0.36 : 0;
        }
      }

      if (phase === 'playing') {
        let hudDirty = false;
        throwCooldown = Math.max(0, throwCooldown - dt);
        throwAnim = Math.max(0, throwAnim - dt);

        if (frostPowerLeft > 0) {
          frostPowerLeft = Math.max(0, frostPowerLeft - dt);
          frostSparkCd -= dt;
          if (frostSparkCd <= 0) {
            frostSparkCd = 0.14;
            spawnPuff(px, py + 0.9, '#7dd3fc', 1, 1.4, 5, 0.4);
          }
          const secInt = Math.ceil(frostPowerLeft);
          if (secInt !== lastHudFrostSec) {
            lastHudFrostSec = secInt;
            hudDirty = true;
          }
        }

        if (motionThrowQueued) {
          motionThrowQueued = false;
          throwSnowball();
        }

        if (keys.has('ArrowLeft') || keys.has('KeyA')) facing = -1;
        else if (keys.has('ArrowRight') || keys.has('KeyD')) facing = 1;
        else if (controlMode === 'camera' && motionHeadDir !== 0) facing = motionHeadDir;

        jumpHeld = touchJumpHeld || keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || (controlMode === 'camera' && motionJump);
        const jumpEdge = jumpHeld && !prevJumpHeld;
        prevJumpHeld = jumpHeld;

        if (grounded) coyote = 0.2;
        else coyote = Math.max(0, coyote - dt);

        if (jumpEdge && coyote > 0) {
          vy = 12.2;
          grounded = false;
          coyote = 0;
          squashX = 0.86;
          squashY = 1.2;
          spawnPuff(px, py + 0.08, '#f1f5f9', 5, 2.0, 6, 0.4);
          sfx.playJump();
        }

        // Calm toddler-friendly slow auto-walk speed!
        const walkSpeed = frostPowerLeft > 0 ? 3.1 : 2.65;
        px += facing * walkSpeed * dt;
        if (px < -3.0) { px = -3.0; facing = 1; }
        if (px > lvl.endX + 7.5) { px = lvl.endX + 7.5; facing = -1; }
        stride += walkSpeed * dt * 2.9;

        const prevY = py;
        vy -= 19.2 * dt;
        py += vy * dt;
        grounded = false;

        for (const p of lvl.platforms) {
          if (px >= p.x0 - 0.35 && px <= p.x1 + 0.35) {
            if (vy <= 0 && prevY >= p.topY - 0.44 && py <= p.topY + 0.08) {
              if (vy < -4.2) {
                squashX = 1.18;
                squashY = 0.84;
                spawnPuff(px, p.topY + 0.05, '#e2eefc', 4, 1.8, 5, 0.35);
              }
              py = p.topY;
              vy = 0;
              grounded = true;
            }
          }
        }

        // Cozy zero-hurt snow cushion bounce if hopping into a gap
        if (py < -2.6) {
          py = -1.2;
          vy = 13.6;
          spawnPuff(px, py, '#bae6fd', 8, 2.6, 8, 0.5);
          sfx.playMushroomBounce();
        }

        // Big Snowballs flying & freezing cute animals into sparkling ice cubes
        for (let i = snowballs.length - 1; i >= 0; i--) {
          const sb = snowballs[i];
          sb.life += dt;
          sb.vy -= 9.5 * dt;
          sb.x += sb.vx * dt;
          sb.y += sb.vy * dt;

          let hit = false;
          for (const a of animals) {
            const dist = sb.giant ? 1.55 : 1.18;
            if (Math.hypot(a.x - sb.x, a.y + 0.65 - sb.y) < dist) {
              hit = true;
              const wasFrozen = a.frozenTimer > 0;
              a.frozenTimer = sb.giant ? 7.0 : 5.5;
              if (!wasFrozen) {
                frozenCount += 1;
                hudDirty = true;
              }
              spawnPuff(a.x, a.y + 0.8, '#7dd3fc', 12, 3.8, 7, 0.55);
              spawnPuff(a.x, a.y + 0.8, '#f1f5f9', 6, 2.4, 6, 0.42);
              sfx.playCageBreak();
              break;
            }
          }
          if (hit || sb.life > 1.85 || sb.y < -3.0) {
            if (!hit) spawnPuff(sb.x, sb.y, sb.giant ? '#bae6fd' : '#f1f5f9', 4, 2.0, 5, 0.35);
            snowballs.splice(i, 1);
          }
        }

        // Fun high bounce off frozen ice-cube animals
        for (const a of animals) {
          if (Math.abs(a.x - px) < 0.95 && py > a.y - 0.1 && py < a.y + 1.5 && vy < -0.5) {
            vy = a.frozenTimer > 0 ? 15.0 : 11.2;
            grounded = false;
            squashX = 0.82;
            squashY = 1.24;
            spawnPuff(a.x, a.y + 1.05, a.frozenTimer > 0 ? '#7dd3fc' : '#f1f5f9', 7, 2.8, 6, 0.45);
            sfx.playMushroomBounce();
          }
        }

        // Collect stars, presents & Frost Crystals
        for (const c of collectibles) {
          if (c.taken) continue;
          if (Math.hypot(c.x - px, c.y - (py + 0.8)) < 1.35) {
            c.taken = true;
            if (c.kind === 'star') {
              stars += 1;
              sfx.playLumPickup(stars);
              spawnPuff(c.x, c.y, '#fef08a', 7, 3.0, 6, 0.48);
            } else if (c.kind === 'crystal') {
              frostPowerLeft = 14.0;
              lastHudFrostSec = 14;
              sfx.playPowerUp();
              spawnPuff(c.x, c.y, '#38bdf8', 14, 4.0, 7, 0.65);
            } else {
              presents += 1;
              sfx.playPowerUp();
              spawnPuff(c.x, c.y, '#fda4af', 9, 3.2, 6, 0.52);
            }
            hudDirty = true;
          }
        }

        if (px >= lvl.endX) {
          phase = levelIndex < LEVEL_DEFS.length - 1 ? 'level-clear' : 'complete';
          sfx.playVictory();
          spawnPuff(px, py + 2.0, '#fef08a', 20, 4.4, 8, 0.8);
          hudDirty = true;
        }
        if (hudDirty) pushHud();
      }

      // Ambient cozy chimney smoke puffs
      smokeCd -= dt;
      if (smokeCd <= 0) {
        smokeCd = 0.55;
        const c = lvl.cottages[Math.floor(Math.random() * lvl.cottages.length)];
        if (c) spawnPuff(c[0] + 0.85 * c[2], c[1] + 3.45 * c[2], 'rgba(226, 236, 248, 0.72)', 1, 0.45, 11, 1.45);
      }

      // Update puffs
      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i];
        pf.life += dt;
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.r += dt * 7;
        if (pf.life >= pf.maxLife) puffs.splice(i, 1);
      }

      // Blink & squash recovery
      const sr = Math.min(1, dt * 12);
      squashX += (1 - squashX) * sr;
      squashY += (1 - squashY) * sr;
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkPhase = 0.16;
        blinkTimer = 2.4 + Math.random() * 2.6;
      }
      if (blinkPhase > 0) blinkPhase = Math.max(0, blinkPhase - dt);
      const blinkAmt = blinkPhase > 0 ? Math.sin((blinkPhase / 0.16) * Math.PI) : 0;

      // Zoomed-out smooth camera follow
      const targetCamX = Math.max(7.5, Math.min(lvl.endX + 1.5, px + facing * 3.0));
      camX += (targetCamX - camX) * Math.min(1, dt * 4.5);

      // ====== RENDER ULTRA-SMOOTH 2.5D ILLUSTRATED STORYBOOK SCENE ======
      if (!ctx) return;
      // Zoomed-out scale so kids see a wide panoramic view across islands!
      const ppu = Math.max(36, Math.min(62, viewW / 24.5));
      const baseScreenY = viewH * 0.73;
      const toSX = (wx: number) => viewW * 0.5 + (wx - camX) * ppu;
      const toSY = (wy: number) => baseScreenY - wy * ppu;

      // LAYER 1: Painted Panoramic Generated Background (soft 0.16× parallax!)
      const bgImg = bgImages[levelIndex];
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
        const drawH = Math.max(viewH, viewW / imgRatio) * 1.06;
        const drawW = drawH * imgRatio;
        const overflow = Math.max(0, drawW - viewW);
        const normX = Math.max(0, Math.min(1, camX / Math.max(1, lvl.endX)));
        const bgX = -overflow * normX;
        ctx.drawImage(bgImg, bgX, viewH - drawH, drawW, drawH);
      } else {
        ctx.fillStyle = '#3b5278';
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // LAYER 2: Rolling shaded mid-distance snow ridge + far pines (0.4× parallax)
      ctx.fillStyle = lvl.ridgeColor;
      ctx.beginPath();
      ctx.moveTo(0, viewH);
      const ridgeScroll = camX * ppu * 0.36;
      for (let sx = -40; sx <= viewW + 40; sx += 40) {
        const wx = sx + ridgeScroll;
        const ry = viewH * 0.66 + Math.sin(wx * 0.0055) * 34 + Math.cos(wx * 0.011) * 18;
        ctx.lineTo(sx, ry);
      }
      ctx.lineTo(viewW, viewH);
      ctx.closePath();
      ctx.fill();

      // Subtle distant pine silhouettes along the mid ridge
      ctx.fillStyle = lvl.pineFarColor;
      for (let i = 0; i < 26; i++) {
        const tx = ((i * 115 - ridgeScroll * 0.95) % (viewW + 240) + (viewW + 240)) % (viewW + 240) - 120;
        const ty = viewH * 0.67 + Math.sin((tx + ridgeScroll) * 0.0055) * 30;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 42);
        ctx.lineTo(tx + 17, ty + 6);
        ctx.lineTo(tx - 17, ty + 6);
        ctx.closePath();
        ctx.fill();
      }

      // LAYER 3: 2.5D Illustrated Village Backdrop Props (behind play plane)
      for (const p of lvl.platforms) {
        const w = p.x1 - p.x0;
        if (w <= 8) continue;
        const sx0 = toSX(p.x0 + 1.1);
        const sx1 = toSX(p.x1 - 1.1);
        const sy = toSY(p.topY);
        if (sx1 < -60 || sx0 > viewW + 60) continue;
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx0, sy - 22); ctx.lineTo(sx1, sy - 22);
        ctx.moveTo(sx0, sy - 10); ctx.lineTo(sx1, sy - 10);
        ctx.stroke();
        ctx.fillStyle = '#5c361e';
        for (let fx = sx0; fx <= sx1; fx += 44) {
          ctx.fillRect(fx - 3, sy - 32, 6, 32);
          ctx.fillStyle = '#dceaf8';
          ctx.beginPath();
          ctx.ellipse(fx, sy - 32, 6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#5c361e';
        }
      }

      for (const [x, y, s, wall, roof] of lvl.cottages) {
        const sx = toSX(x);
        if (sx < -220 || sx > viewW + 220) continue;
        const dw = 4.6 * s * ppu;
        const dh = 4.6 * s * ppu;
        ctx.drawImage(getCottageSprite(wall, roof), sx - dw * 0.5, toSY(y) - dh * 0.94, dw, dh);
      }

      for (const [x, y, s, grand] of lvl.trees) {
        const sx = toSX(x);
        if (sx < -200 || sx > viewW + 200) continue;
        const dw = (grand ? 4.2 : 2.95) * s * ppu;
        const dh = (grand ? 6.1 : 4.25) * s * ppu;
        ctx.drawImage(grand ? grandTreeSprite : treeSprite, sx - dw * 0.5, toSY(y) - dh * 0.95, dw, dh);
      }

      for (const [x, y] of lvl.lamps) {
        const sx = toSX(x);
        if (sx < -90 || sx > viewW + 90) continue;
        const dw = 1.9 * ppu;
        const dh = 3.6 * ppu;
        ctx.drawImage(lampSprite, sx - dw * 0.5, toSY(y) - dh * 0.95, dw, dh);
      }

      for (let i = 0; i < lvl.snowmen.length; i++) {
        const [x, y, s] = lvl.snowmen[i];
        const sx = toSX(x);
        if (sx < -120 || sx > viewW + 120) continue;
        const dw = 1.8 * s * ppu;
        const dh = 2.38 * s * ppu;
        ctx.save();
        ctx.translate(sx, toSY(y));
        ctx.rotate(Math.sin(timeSec * 1.5 + i) * 0.045);
        ctx.drawImage(snowmanSprite, -dw * 0.5, -dh * 0.95, dw, dh);
        ctx.restore();
      }

      for (const [x, y, s, flip] of lvl.canes) {
        const sx = toSX(x);
        if (sx < -90 || sx > viewW + 90) continue;
        const dw = 1.3 * s * ppu;
        const dh = 2.02 * s * ppu;
        ctx.save();
        ctx.translate(sx, toSY(y));
        ctx.scale(flip, 1);
        ctx.drawImage(caneSprite, -dw * 0.5, -dh * 0.95, dw, dh);
        ctx.restore();
      }

      // LAYER 4: Thick 2.5D Sculpted Snowy Island Platforms (with shades of blue/cream, cliff strata & icicles!)
      for (const p of lvl.platforms) {
        const sx0 = toSX(p.x0);
        const sx1 = toSX(p.x1);
        if (sx1 < -40 || sx0 > viewW + 40) continue;
        const sy = toSY(p.topY);
        const pw = sx1 - sx0;
        const cliffH = viewH - sy + 60;

        // 2.5D top extruded back snow shelf for isometric storybook depth!
        const shelfH = 18;
        const topShelf = ctx.createLinearGradient(0, sy - shelfH, 0, sy + 16);
        topShelf.addColorStop(0, lvl.snowTopA);
        topShelf.addColorStop(1, lvl.snowTopB);
        ctx.fillStyle = topShelf;
        ctx.beginPath();
        ctx.roundRect(sx0 + 6, sy - shelfH, pw - 12, shelfH + 14, [14, 14, 0, 0]);
        ctx.fill();

        // Rocky cliff body with cool horizontal depth bands
        const cg = ctx.createLinearGradient(0, sy + 14, 0, sy + 165);
        cg.addColorStop(0, lvl.cliffA);
        cg.addColorStop(1, lvl.cliffB);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.roundRect(sx0 + 4, sy + 14, pw - 8, cliffH, [0, 0, 12, 12]);
        ctx.fill();

        // Subtle strata lines for painted tactile texture
        ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        for (let dy = 38; dy < 150; dy += 26) {
          ctx.fillRect(sx0 + 12, sy + dy, pw - 24, 5);
        }

        // Crisp glacier-blue overhanging snow lip
        ctx.fillStyle = lvl.snowLip;
        ctx.beginPath();
        ctx.roundRect(sx0, sy + 2, pw, 22, 11);
        ctx.fill();

        // Highlight sunlit snow cap along top edge
        ctx.fillStyle = lvl.snowTopA;
        ctx.beginPath();
        ctx.roundRect(sx0 + 2, sy - 4, pw - 4, 14, 7);
        ctx.fill();

        // Hanging sparkling icicles along overhang
        ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
        for (let ix = sx0 + 24; ix < sx1 - 24; ix += 52) {
          const ih = 14 + Math.abs(Math.sin(ix * 0.08)) * 18;
          ctx.beginPath();
          ctx.moveTo(ix - 5, sy + 18);
          ctx.lineTo(ix + 5, sy + 18);
          ctx.lineTo(ix, sy + 18 + ih);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Collectibles (Stars, Presents & Shimmering Frost Crystals)
      for (const c of collectibles) {
        if (c.taken) continue;
        const sx = toSX(c.x);
        if (sx < -60 || sx > viewW + 60) continue;
        const bob = Math.sin(timeSec * 3.1 + c.phase) * 7;
        const sy = toSY(c.y) + bob;
        if (c.kind === 'star') {
          const s = 0.96 * ppu;
          ctx.drawImage(starSprite, sx - s * 0.5, sy - s * 0.5, s, s);
        } else if (c.kind === 'crystal') {
          const s = 1.2 * ppu;
          ctx.drawImage(crystalSprite, sx - s * 0.5, sy - s * 0.5, s, s);
        } else {
          drawPresent(ctx, sx, toSY(c.y - 0.35), ppu / 52, c.boxCol || '#e11d48', c.ribCol || '#facc15');
        }
      }

      // Cute Winter Animals + Sparkling Translucent Ice Cube Freeze Effect!
      for (const a of animals) {
        const sx = toSX(a.x);
        if (sx < -100 || sx > viewW + 100) continue;
        const sy = toSY(a.y + a.hopY);
        const dw = 1.45 * ppu;
        const dh = 1.45 * ppu;
        ctx.save();
        ctx.translate(sx, sy);
        if (a.frozenTimer > 0 && a.frozenTimer < 1.2) {
          ctx.rotate(Math.sin(timeSec * 24) * 0.08);
        } else if (a.frozenTimer <= 0 && a.kind === 'penguin') {
          ctx.rotate(Math.sin(timeSec * 5.2 + a.phase) * 0.1);
        }
        ctx.scale(a.dir, 1);
        ctx.drawImage(animalSprites[a.kind], -dw * 0.5, -dh * 0.9, dw, dh);
        ctx.restore();

        if (a.frozenTimer > 0) {
          const cw = 1.42 * ppu;
          const ch = 1.46 * ppu;
          ctx.save();
          ctx.translate(sx - cw * 0.5, sy - ch * 0.94);
          const ig = ctx.createLinearGradient(0, 0, cw, ch);
          ig.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
          ig.addColorStop(0.5, 'rgba(125, 211, 252, 0.45)');
          ig.addColorStop(1, 'rgba(14, 165, 233, 0.62)');
          ctx.fillStyle = ig;
          ctx.strokeStyle = 'rgba(240, 249, 255, 0.92)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(0, 0, cw, ch, 10);
          ctx.fill();
          ctx.stroke();
          // Glossy diagonal ice reflection streaks
          ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
          ctx.beginPath();
          ctx.moveTo(cw * 0.14, ch * 0.12);
          ctx.lineTo(cw * 0.36, ch * 0.12);
          ctx.lineTo(cw * 0.18, ch * 0.56);
          ctx.lineTo(cw * 0.08, ch * 0.56);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Soft contact shadow + Animated Storybook Winter Child!
      const psx = toSX(px);
      const psy = toSY(py);
      ctx.fillStyle = 'rgba(20, 40, 72, 0.28)';
      ctx.beginPath();
      ctx.ellipse(psx, toSY(Math.max(0, grounded ? py : py - 0.1)) + 2, grounded ? 24 : 15, grounded ? 6 : 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(psx, psy);
      const cs = ppu / 54;
      ctx.scale(cs, cs);
      drawWinterChild(ctx, 0, 0, facing, stride, grounded, frostPowerLeft > 0, throwAnim, blinkAmt, timeSec, squashX, squashY);
      ctx.restore();

      // Big flying snowballs
      for (const sb of snowballs) {
        const sx = toSX(sb.x);
        const sy = toSY(sb.y);
        const r = (sb.giant ? 0.56 : 0.38) * ppu;
        const sg = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.65, sb.giant ? '#7dd3fc' : '#d8e8f8');
        sg.addColorStop(1, sb.giant ? '#0284c7' : '#8cb4de');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft snow, smoke & sparkle puffs
      for (const pf of puffs) {
        const alpha = Math.max(0, 1 - pf.life / pf.maxLife) * 0.85;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pf.color;
        ctx.beginPath();
        ctx.arc(toSX(pf.x), toSY(pf.y), pf.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // LAYER 5: Gentle Foreground Pine Tips (1.28× parallax for lush diorama framing!)
      const fgScroll = camX * ppu * 1.28;
      for (let i = 0; i < 12; i++) {
        const fx = ((i * 270 - fgScroll) % (viewW + 420) + (viewW + 420)) % (viewW + 420) - 210;
        const fh = 86 + (i % 3) * 26;
        ctx.fillStyle = lvl.fgPine;
        ctx.beginPath();
        ctx.moveTo(fx, viewH - fh);
        ctx.lineTo(fx + 54, viewH + 10);
        ctx.lineTo(fx - 54, viewH + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = lvl.fgSnow;
        ctx.beginPath();
        ctx.moveTo(fx, viewH - fh);
        ctx.lineTo(fx + 22, viewH - fh * 0.6);
        ctx.lineTo(fx - 22, viewH - fh * 0.6);
        ctx.closePath();
        ctx.fill();
      }

      // Gentle falling snow particles (zero allocation!)
      ctx.fillStyle = 'rgba(245, 250, 255, 0.86)';
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.spd * dt;
        f.x += Math.sin(timeSec * 0.9 + f.phase) * f.drift * dt;
        if (f.y > viewH + 10) { f.y = -10; f.x = Math.random() * viewW; }
        if (f.x > viewW + 10) f.x = -10;
        if (f.x < -10) f.x = viewW + 10;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(tick);

    return {
      unmount: () => {
        cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', resizeCanvas);
        cottageCache.clear();
        hudRoot.unmount();
        rootEl.remove();
      },
      setSoundEnabled: (enabled: boolean) => sfx.setEnabled(enabled),
      setControlMode: (mode: ControlMode) => {
        controlMode = mode;
        pushHud();
      },
      applyMotionInput: (frame: MotionInputFrame) => {
        const p = frame.players[0];
        if (!p || !p.hasPose) {
          motionJump = false;
          motionHeadDir = 0;
          prevMotionFist = false;
          return;
        }
        motionJump = p.jumpHeld;
        motionHeadDir = Math.abs(p.moveX) > 0.24 ? (p.moveX > 0 ? 1 : -1) : 0;
        if (p.punchTriggered || (p.fistHeld && !prevMotionFist)) {
          motionThrowQueued = true;
        }
        prevMotionFist = p.fistHeld;
      },
    };
  },
};
