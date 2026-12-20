import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ArcadeGameCallbacks, ArcadeGameInstance, ArcadeGameModule, ControlMode, MotionInputFrame } from './types';
import { SoundEffects } from './audio';
import { TurtleRooftopsHud, type TurtlePhase } from '../components/TurtleRooftopsHud';

const ASSET_BASE = '/assets/turtle_bundle';

const ASSETS = {
  bg: `${ASSET_BASE}/sunset_sky_bg.jpg`,
  platform: `${ASSET_BASE}/stone_platform_tile.png`,
  robot: `${ASSET_BASE}/mini_robot.png`,
  lantern: `${ASSET_BASE}/paper_lantern.png`,
  wisteria: `${ASSET_BASE}/wisteria_ivy.png`,
  star: `${ASSET_BASE}/golden_star.png`,
  heart: `${ASSET_BASE}/glossy_heart.png`,
  heroGold: `${ASSET_BASE}/hero_turtle_gold.png`,
  heroPurple: `${ASSET_BASE}/hero_turtle_purple.png`,
  karateGoldIdle: `${ASSET_BASE}/turtle_red_idle.png`,
  karateGoldPunch: `${ASSET_BASE}/turtle_red_gloves.png`,
  karateGoldCrouch: `${ASSET_BASE}/turtle_red_crouch.png`,
  karateGoldLeap: `${ASSET_BASE}/turtle_red_leap.png`,
  karateGoldPower: `${ASSET_BASE}/turtle_red_power.png`,
  karatePurpleIdle: `${ASSET_BASE}/turtle_orange_idle.png`,
  karatePurplePunch: `${ASSET_BASE}/turtle_orange_gloves.png`,
  karatePurpleCheer: `${ASSET_BASE}/turtle_white_cheer.png`,
  karatePurpleStance: `${ASSET_BASE}/turtle_white_stance.png`,
  roofTerracotta: `${ASSET_BASE}/roof_terracotta.png`,
  roofSlate: `${ASSET_BASE}/roof_slate.png`,
  roofJadeGold: `${ASSET_BASE}/roof_jade_gold.png`,
  roofTimber: `${ASSET_BASE}/roof_timber.png`,
  roofBamboo: `${ASSET_BASE}/roof_bamboo.png`,
} as const;

type RoofKey = 'roofTerracotta' | 'roofSlate' | 'roofJadeGold' | 'roofTimber' | 'roofBamboo';

interface PlatformDef {
  x0: number;
  x1: number;
  topY: number;
  roof?: RoofKey;
}

interface LevelDef {
  name: string;
  endX: number;
  platforms: PlatformDef[];
  roofs: [number, number, number, RoofKey][]; // x, y, width, roofKey
  wisterias: [number, number, number][]; // x, y, scale
  lanterns: [number, number, number][]; // x, y, scale
  stars: [number, number][];
  robots: [number, number, number][]; // x, y, patrolHalf
}

const LEVELS: LevelDef[] = [
  {
    name: 'Wisteria Bridge',
    endX: 64,
    platforms: [
      { x0: -4, x1: 14, topY: 0 },
      { x0: 15.2, x1: 24, topY: 1.05 },
      { x0: 25.4, x1: 35, topY: 0.35 },
      { x0: 28.0, x1: 32.8, topY: 2.55 },
      { x0: 36.6, x1: 47, topY: 1.35 },
      { x0: 48.5, x1: 56, topY: 2.2 },
      { x0: 57.5, x1: 72, topY: 0.25 },
    ],
    roofs: [
      [3.5, 4.35, 6.2, 'roofJadeGold'],
      [19.5, 5.1, 5.6, 'roofTerracotta'],
      [30.4, 5.8, 5.4, 'roofSlate'],
      [42.0, 5.4, 6.0, 'roofJadeGold'],
      [52.2, 6.1, 5.6, 'roofTimber'],
      [64.5, 4.8, 7.2, 'roofBamboo'],
    ],
    wisterias: [
      [1.8, 3.65, 1.05],
      [5.5, 3.7, 0.92],
      [18.2, 4.45, 0.95],
      [40.4, 4.8, 1.0],
      [63.2, 4.15, 1.1],
    ],
    lanterns: [
      [4.2, 3.25, 0.95],
      [19.8, 4.05, 0.92],
      [30.4, 4.75, 0.9],
      [43.4, 4.35, 0.96],
      [52.2, 5.05, 0.9],
      [64.5, 3.75, 1.08],
      [66.2, 3.65, 0.9],
    ],
    stars: [
      [5.2, 1.4], [8.2, 1.4], [11.2, 1.7],
      [14.6, 2.5], [17.8, 2.4], [21.2, 2.4],
      [24.7, 2.5], [29.4, 3.85], [31.5, 3.85],
      [35.8, 3.0], [39.6, 2.7], [43.2, 2.7],
      [47.7, 3.7], [51.2, 3.55], [53.8, 3.55],
      [56.7, 2.9], [60.2, 1.7], [62.5, 1.7],
    ],
    robots: [
      [18.8, 1.05, 2.2],
      [30.2, 0.35, 2.4],
      [42.2, 1.35, 2.8],
      [52.0, 2.2, 2.1],
      [61.5, 0.25, 2.4],
    ],
  },
  {
    name: 'Jade Pagoda Market',
    endX: 68,
    platforms: [
      { x0: -4, x1: 12, topY: 0 },
      { x0: 13.4, x1: 21, topY: 1.35 },
      { x0: 22.6, x1: 31, topY: 2.3 },
      { x0: 32.6, x1: 42, topY: 0.9 },
      { x0: 35.2, x1: 39.8, topY: 3.1 },
      { x0: 43.6, x1: 52, topY: 1.9 },
      { x0: 53.6, x1: 61, topY: 2.85 },
      { x0: 62.6, x1: 76, topY: 0.4 },
    ],
    roofs: [
      [3.0, 4.4, 6.0, 'roofBamboo'],
      [17.2, 5.4, 5.6, 'roofJadeGold'],
      [26.8, 6.2, 5.8, 'roofTerracotta'],
      [37.4, 6.4, 5.2, 'roofSlate'],
      [47.8, 5.9, 6.0, 'roofTimber'],
      [57.2, 6.6, 5.6, 'roofJadeGold'],
      [68.4, 5.0, 7.2, 'roofJadeGold'],
    ],
    wisterias: [
      [1.4, 3.7, 1.05],
      [16.0, 4.75, 0.95],
      [25.2, 5.5, 1.0],
      [46.2, 5.25, 1.02],
      [66.8, 4.35, 1.1],
    ],
    lanterns: [
      [3.6, 3.3, 0.95],
      [17.8, 4.3, 0.95],
      [27.2, 5.1, 0.94],
      [37.4, 5.3, 0.92],
      [48.2, 4.85, 0.96],
      [57.6, 5.5, 0.94],
      [68.4, 3.9, 1.1],
    ],
    stars: [
      [5.5, 1.4], [8.5, 1.6], [12.7, 2.9],
      [16.5, 2.7], [19.4, 2.8], [21.8, 3.7],
      [25.2, 3.65], [28.6, 3.65], [31.8, 3.2],
      [36.5, 4.4], [38.6, 4.4], [42.8, 3.4],
      [46.6, 3.25], [49.8, 3.25], [52.8, 4.1],
      [56.2, 4.2], [59.0, 4.2], [61.8, 3.4],
      [65.2, 1.8], [67.4, 1.8],
    ],
    robots: [
      [17.0, 1.35, 2.2],
      [26.8, 2.3, 2.5],
      [37.2, 0.9, 2.6],
      [47.8, 1.9, 2.4],
      [57.2, 2.85, 2.2],
      [65.8, 0.4, 2.4],
    ],
  },
  {
    name: 'Sunset Spire Run',
    endX: 72,
    platforms: [
      { x0: -4, x1: 11, topY: 0 },
      { x0: 12.6, x1: 20, topY: 1.4 },
      { x0: 21.8, x1: 30, topY: 2.65 },
      { x0: 31.8, x1: 40, topY: 1.1 },
      { x0: 41.8, x1: 50, topY: 2.3 },
      { x0: 51.8, x1: 60, topY: 3.35 },
      { x0: 61.8, x1: 66, topY: 1.9 },
      { x0: 67.4, x1: 82, topY: 0.5 },
    ],
    roofs: [
      [2.8, 4.4, 6.2, 'roofJadeGold'],
      [16.2, 5.5, 5.6, 'roofTerracotta'],
      [25.8, 6.5, 6.0, 'roofSlate'],
      [35.8, 5.2, 5.6, 'roofBamboo'],
      [45.8, 6.2, 6.0, 'roofJadeGold'],
      [55.8, 7.1, 6.0, 'roofTimber'],
      [72.2, 5.2, 7.6, 'roofJadeGold'],
    ],
    wisterias: [
      [1.2, 3.7, 1.08],
      [14.8, 4.85, 0.96],
      [24.2, 5.8, 1.02],
      [44.2, 5.55, 1.0],
      [54.2, 6.4, 1.0],
      [70.2, 4.5, 1.15],
    ],
    lanterns: [
      [3.4, 3.3, 0.95],
      [16.8, 4.4, 0.94],
      [26.2, 5.4, 0.96],
      [36.2, 4.1, 0.94],
      [46.2, 5.1, 0.98],
      [56.2, 6.0, 0.98],
      [72.2, 4.1, 1.12],
      [74.4, 4.0, 0.94],
    ],
    stars: [
      [5.0, 1.4], [8.2, 1.6], [11.8, 3.0],
      [15.4, 2.8], [18.2, 2.9], [20.9, 3.9],
      [24.4, 4.0], [27.6, 4.0], [30.9, 3.4],
      [34.6, 2.45], [37.4, 2.45], [40.9, 3.7],
      [44.4, 3.65], [47.6, 3.65], [50.9, 4.6],
      [54.4, 4.7], [57.6, 4.7], [60.9, 3.9],
      [63.9, 3.25], [66.7, 2.7], [70.0, 1.9], [72.0, 1.9],
    ],
    robots: [
      [16.0, 1.4, 2.1],
      [25.8, 2.65, 2.4],
      [35.8, 1.1, 2.4],
      [45.8, 2.3, 2.5],
      [55.8, 3.35, 2.4],
      [69.8, 0.5, 2.4],
      [74.2, 0.5, 2.2],
    ],
  },
];

export const game15TurtleRooftops: ArcadeGameModule = {
  meta: {
    id: 'sunset-turtle-rooftops',
    title: 'Ninja Rooftops',
    subtitle: '9:16 & 16:9 Adaptive · Asset Bundle',
    genre: 'Platformer',
    players: '1–2 Players (Duo)',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 2,
    description:
      'Built exclusively from the Sunset Rooftops concept asset bundle! Leap across wisteria-draped stone terraces, switch between the Scarf Duo and Karate Sprite Sheet heroes, bop mini-robots, and play seamlessly in portrait 9:16 or landscape 16:9.',
    controlsSummary: ['9:16 & 16:9 Adaptive', 'Jump & Karate Punch', 'Scarf Duo / Karate Poses', 'Motion & Touch'],
    accentColor: 'amber',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    const rootEl = document.createElement('div');
    rootEl.className = 'relative h-full w-full overflow-hidden bg-slate-950 select-none touch-manipulation';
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

    // Preload ALL reusable assets from /assets/turtle_bundle/
    const imgs: Record<keyof typeof ASSETS, HTMLImageElement> = {} as Record<keyof typeof ASSETS, HTMLImageElement>;
    (Object.keys(ASSETS) as (keyof typeof ASSETS)[]).forEach((key) => {
      const im = new Image();
      im.decoding = 'async';
      im.src = ASSETS[key];
      imgs[key] = im;
    });
    const isReady = (im: HTMLImageElement | undefined): im is HTMLImageElement =>
      Boolean(im && im.complete && im.naturalWidth > 0);

    const sfx = new SoundEffects();
    sfx.setEnabled(callbacks.soundEnabled);

    let viewW = container.clientWidth || 1280;
    let viewH = container.clientHeight || 720;
    let isPortrait = viewH > viewW;
    const resizeCanvas = () => {
      viewW = container.clientWidth || 1280;
      viewH = container.clientHeight || 720;
      isPortrait = viewW / Math.max(1, viewH) < 1.12;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pushHud();
    };

    let phase: TurtlePhase = 'title';
    let levelIndex = 0;
    let hearts = 3;
    let stars = 0;
    let robotsBopped = 0;
    let controlMode: ControlMode = callbacks.controlMode;
    let activeHero: 'duo' | 'karate' = 'duo';

    interface RuntimeStar { x: number; y: number; taken: boolean; phase: number }
    interface RuntimeRobot { x: number; y: number; homeX: number; patrolHalf: number; dir: 1 | -1; knocked: boolean; vy: number; rot: number; phase: number }
    interface Sparkle { x: number; y: number; vx: number; vy: number; size: number; life: number; maxLife: number }

    let rtStars: RuntimeStar[] = [];
    let rtRobots: RuntimeRobot[] = [];
    let sparkles: Sparkle[] = [];

    // Player 1 (Gold scarf / Red karate turtle)
    let px = 2.6;
    let py = 0;
    let pvx = 0;
    let pvy = 0;
    let grounded = true;
    let facing: 1 | -1 = 1;
    let coyote = 0.16;
    let punchTimer = 0;
    let invulnTimer = 0;
    let crouchHeld = false;
    let stride = 0;

    // Player 2 Companion (Purple scarf / Orange karate turtle follows smoothly like concept master!)
    let fx = 1.0;
    let fy = 0;
    let fFacing: 1 | -1 = 1;
    let camX = 7.0;
    let camY = 1.6;

    // Inputs
    const keys = new Set<string>();
    let joyX = 0;
    let touchJumpHeld = false;
    let prevJumpHeld = false;
    let motionMoveX = 0;
    let motionJump = false;
    let motionCrouch = false;
    let motionPunchQueued = false;

    const spawnStarBurst = (x: number, y: number, count = 6, speed = 4.2) => {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * (speed * 0.4 + Math.random() * speed * 0.6),
          vy: Math.sin(ang) * speed + 1.8,
          size: 0.24 + Math.random() * 0.22,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
        });
      }
    };

    const loadLevel = (idx: number) => {
      const lvl = LEVELS[idx] ?? LEVELS[0];
      px = 2.6;
      py = 0;
      pvx = 0;
      pvy = 0;
      fx = 1.0;
      fy = 0;
      facing = 1;
      fFacing = 1;
      grounded = true;
      coyote = 0.16;
      punchTimer = 0;
      invulnTimer = 0;
      camX = isPortrait ? 3.5 : 8.2;
      camY = isPortrait ? 1.8 : 1.5;
      sparkles = [];
      rtStars = lvl.stars.map(([x, y], i) => ({ x, y, taken: false, phase: i * 0.7 }));
      rtRobots = lvl.robots.map(([x, y, patrolHalf], i) => ({
        x, y, homeX: x, patrolHalf, dir: i % 2 === 0 ? -1 : 1, knocked: false, vy: 0, rot: 0, phase: i * 1.1,
      }));
    };

    const triggerPunch = () => {
      if (phase !== 'playing' || punchTimer > 0.16) return;
      punchTimer = 0.32;
      sfx.playHeartThrow();
      const lvl = LEVELS[levelIndex] ?? LEVELS[0];
      void lvl;
      let hitAny = false;
      for (const r of rtRobots) {
        if (r.knocked) continue;
        const dx = (r.x - px) * facing;
        const dy = Math.abs(r.y - py);
        if (dx > -0.5 && dx < 2.6 && dy < 1.65) {
          r.knocked = true;
          r.vy = 8.5;
          robotsBopped += 1;
          stars += 2;
          hitAny = true;
          spawnStarBurst(r.x, r.y + 0.7, 9, 4.8);
          sfx.playEnemyHit(true);
        }
      }
      if (hitAny) pushHud();
    };

    const pushHud = () => {
      const lvl = LEVELS[levelIndex] ?? LEVELS[0];
      hudRoot.render(
        React.createElement(TurtleRooftopsHud, {
          state: {
            phase,
            levelIndex,
            levelCount: LEVELS.length,
            levelName: lvl.name,
            hearts,
            stars,
            robotsBopped,
            isPortrait,
            controlMode,
            activeHero,
          },
          onStart: () => {
            sfx.unlock();
            levelIndex = 0;
            hearts = 3;
            stars = 0;
            robotsBopped = 0;
            loadLevel(0);
            phase = 'playing';
            pushHud();
          },
          onNextLevel: () => {
            sfx.unlock();
            levelIndex = Math.min(LEVELS.length - 1, levelIndex + 1);
            loadLevel(levelIndex);
            phase = 'playing';
            pushHud();
          },
          onPlayAgain: () => {
            sfx.unlock();
            if (phase === 'gameover' || phase === 'complete') {
              levelIndex = 0;
              hearts = 3;
              stars = 0;
              robotsBopped = 0;
            }
            loadLevel(levelIndex);
            phase = 'playing';
            pushHud();
          },
          onToggleHeroStyle: () => {
            activeHero = activeHero === 'duo' ? 'karate' : 'duo';
            pushHud();
          },
          onJoyMove: (x: number) => { joyX = x; },
          onJumpChange: (held: boolean) => {
            if (held) sfx.unlock();
            touchJumpHeld = held;
          },
          onPunch: () => {
            sfx.unlock();
            triggerPunch();
          },
        })
      );
    };

    resizeCanvas();
    loadLevel(0);
    callbacks.onCameraPosesChange?.(2);
    window.addEventListener('resize', resizeCanvas);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && phase === 'playing') e.preventDefault();
      keys.add(e.code);
      if (phase === 'playing' && (e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Enter')) {
        sfx.unlock();
        triggerPunch();
      } else if (phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        sfx.unlock();
        levelIndex = 0;
        hearts = 3;
        stars = 0;
        robotsBopped = 0;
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

      const lvl = LEVELS[levelIndex] ?? LEVELS[0];

      if (phase === 'playing') {
        let hudDirty = false;
        punchTimer = Math.max(0, punchTimer - dt);
        invulnTimer = Math.max(0, invulnTimer - dt);
        if (motionPunchQueued) {
          motionPunchQueued = false;
          triggerPunch();
        }

        let inputX = joyX;
        if (keys.has('ArrowLeft') || keys.has('KeyA')) inputX -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD')) inputX += 1;
        if (controlMode === 'camera' && Math.abs(motionMoveX) > 0.16) inputX = motionMoveX;
        inputX = Math.max(-1, Math.min(1, inputX));

        crouchHeld = keys.has('ArrowDown') || keys.has('KeyS') || (controlMode === 'camera' && motionCrouch);
        const jumpHeld = touchJumpHeld || keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || (controlMode === 'camera' && motionJump);
        const jumpEdge = jumpHeld && !prevJumpHeld;
        prevJumpHeld = jumpHeld;

        if (Math.abs(inputX) > 0.1) facing = inputX > 0 ? 1 : -1;
        const maxSpeed = crouchHeld ? 2.8 : 5.6;
        pvx += (inputX * maxSpeed - pvx) * Math.min(1, dt * 11);
        px += pvx * dt;
        px = Math.max(-2.6, Math.min(lvl.endX + 4.5, px));
        if (Math.abs(pvx) > 0.25 && grounded) stride += Math.abs(pvx) * dt * 2.4;

        if (grounded) coyote = 0.16;
        else coyote = Math.max(0, coyote - dt);
        if (jumpEdge && coyote > 0) {
          pvy = 13.4;
          grounded = false;
          coyote = 0;
          spawnStarBurst(px, py + 0.15, 3, 2.2);
          sfx.playJump();
        }

        const prevY = py;
        pvy -= 25.0 * dt;
        py += pvy * dt;
        grounded = false;
        for (const p of lvl.platforms) {
          if (px >= p.x0 - 0.35 && px <= p.x1 + 0.35) {
            if (pvy <= 0 && prevY >= p.topY - 0.45 && py <= p.topY + 0.08) {
              py = p.topY;
              pvy = 0;
              grounded = true;
            }
          }
        }

        // Forgiving bounce / soft reset if falling below rooftops
        if (py < -4.2) {
          hearts = Math.max(0, hearts - 1);
          hudDirty = true;
          sfx.playHurt();
          if (hearts <= 0) {
            phase = 'gameover';
          } else {
            px = Math.max(2.0, px - 2.4);
            py = 3.2;
            pvy = 0;
            invulnTimer = 1.6;
          }
        }

        // Companion Purple Turtle trails joyfully right behind P1 (just like concept master!)
        const targetFx = px - facing * 1.45;
        const targetFy = py + (grounded ? 0 : 0.22);
        fx += (targetFx - fx) * Math.min(1, dt * 6.2);
        fy += (targetFy - fy) * Math.min(1, dt * 5.8);
        fFacing = facing;

        // Collect golden stars
        for (const s of rtStars) {
          if (s.taken) continue;
          if (Math.hypot(s.x - px, s.y - (py + 0.85)) < 1.25 || Math.hypot(s.x - fx, s.y - (fy + 0.85)) < 1.05) {
            s.taken = true;
            stars += 1;
            spawnStarBurst(s.x, s.y, 6, 3.8);
            sfx.playLumPickup(stars);
            hudDirty = true;
          }
        }

        // Mini-robots patrol & bop/knock logic
        for (const r of rtRobots) {
          if (r.knocked) {
            r.vy -= 22 * dt;
            r.y += r.vy * dt;
            r.x += facing * 4.5 * dt;
            r.rot += 9 * dt;
            continue;
          }
          r.x += r.dir * 1.45 * dt;
          if (r.x > r.homeX + r.patrolHalf) { r.x = r.homeX + r.patrolHalf; r.dir = -1; }
          if (r.x < r.homeX - r.patrolHalf) { r.x = r.homeX - r.patrolHalf; r.dir = 1; }

          const dx = Math.abs(r.x - px);
          const dy = py - r.y;
          if (dx < 0.95 && dy > 0.25 && dy < 1.5 && pvy < -0.5) {
            // Stomp bounce on mini-robot!
            r.knocked = true;
            r.vy = 8.0;
            pvy = 11.8;
            grounded = false;
            robotsBopped += 1;
            stars += 2;
            spawnStarBurst(r.x, r.y + 0.8, 8, 4.5);
            sfx.playMushroomBounce();
            hudDirty = true;
          } else if (dx < 0.82 && Math.abs(dy) < 0.65 && invulnTimer <= 0) {
            hearts = Math.max(0, hearts - 1);
            invulnTimer = 1.6;
            pvy = 7.5;
            pvx = -facing * 4.5;
            sfx.playHurt();
            hudDirty = true;
            if (hearts <= 0) phase = 'gameover';
          }
        }

        if (px >= lvl.endX) {
          phase = levelIndex < LEVELS.length - 1 ? 'level-clear' : 'complete';
          sfx.playVictory();
          spawnStarBurst(px, py + 2.0, 14, 5.2);
          hudDirty = true;
        }

        if (hudDirty) pushHud();
      } else {
        // Gentle title idle animation
        for (const r of rtRobots) {
          if (r.knocked) continue;
          r.x += r.dir * 0.9 * dt;
          if (r.x > r.homeX + r.patrolHalf) r.dir = -1;
          if (r.x < r.homeX - r.patrolHalf) r.dir = 1;
        }
      }

      // Sparkle star particles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.life += dt;
        sp.vy -= 10 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.life >= sp.maxLife) sparkles.splice(i, 1);
      }

      // === ADAPTIVE CAMERA: Preserves crisp 1:1 proportions in BOTH 9:16 Portrait & 16:9 Landscape ===
      const targetCamX = Math.max(isPortrait ? 2.5 : 6.2, Math.min(lvl.endX + (isPortrait ? 0.5 : 2.0), px + facing * (isPortrait ? 0.8 : 2.6)));
      const targetCamY = Math.max(1.2, Math.min(3.5, py + (isPortrait ? 2.1 : 1.8)));
      camX += (targetCamX - camX) * Math.min(1, dt * 5.2);
      camY += (targetCamY - camY) * Math.min(1, dt * 4.0);

      // Compute uniform pixels-per-unit preserving true sprite aspect ratios across 9:16 & 16:9
      const visibleWorldW = isPortrait ? 8.8 : 17.6;
      const visibleWorldH = isPortrait ? 14.5 : 9.8;
      const ppu = Math.min(viewW / visibleWorldW, viewH / visibleWorldH);
      const toSX = (wx: number) => viewW * 0.5 + (wx - camX) * ppu;
      const toSY = (wy: number) => viewH * (isPortrait ? 0.62 : 0.67) - (wy - (camY - 1.5)) * ppu;

      if (!ctx) return;

      // LAYER 1: Concept-master sunset pagoda & viaduct waterfall background (adaptive cover + parallax!)
      const bg = imgs.bg;
      if (isReady(bg)) {
        const imgRatio = bg.naturalWidth / bg.naturalHeight;
        const coverH = Math.max(viewH, viewW / imgRatio) * 1.08;
        const coverW = coverH * imgRatio;
        const overflow = Math.max(0, coverW - viewW);
        const normX = Math.max(0, Math.min(1, camX / Math.max(1, lvl.endX)));
        ctx.drawImage(bg, -overflow * normX, (viewH - coverH) * 0.5, coverW, coverH);
      }

      // LAYER 2: Extracted Curved Pagoda Roofs from user's sheet (0.85× slight parallax depth)
      for (const [rx, ry, rw, roofKey] of lvl.roofs) {
        const im = imgs[roofKey];
        if (!isReady(im)) continue;
        const sx = viewW * 0.5 + (rx - camX * 0.88) * ppu;
        const sy = toSY(ry);
        const dw = rw * ppu;
        const dh = dw * (im.naturalHeight / im.naturalWidth);
        if (sx + dw < -100 || sx - dw > viewW + 100) continue;
        ctx.drawImage(im, sx - dw * 0.5, sy - dh * 0.5, dw, dh);
      }

      // LAYER 3: Hanging Wisteria & Glowing Paper Lanterns
      for (const [wx, wy, s] of lvl.wisterias) {
        const im = imgs.wisteria;
        if (!isReady(im)) continue;
        const sx = viewW * 0.5 + (wx - camX * 0.88) * ppu;
        if (sx < -240 || sx > viewW + 240) continue;
        const dw = 2.6 * s * ppu;
        const dh = dw * (im.naturalHeight / im.naturalWidth);
        ctx.drawImage(im, sx - dw * 0.5, toSY(wy), dw, dh);
      }
      for (const [lx, ly, s] of lvl.lanterns) {
        const im = imgs.lantern;
        if (!isReady(im)) continue;
        const sx = viewW * 0.5 + (lx - camX * 0.88) * ppu;
        if (sx < -160 || sx > viewW + 160) continue;
        const dw = 1.45 * s * ppu;
        const dh = dw * (im.naturalHeight / im.naturalWidth);
        ctx.save();
        ctx.translate(sx, toSY(ly));
        ctx.rotate(Math.sin(timeSec * 1.9 + lx) * 0.06);
        ctx.drawImage(im, -dw * 0.5, 0, dw, dh);
        ctx.restore();
      }

      // LAYER 4: Warm Sunset Beveled Stone Ledge Platforms (exclusively stone_platform_tile.png!)
      const tile = imgs.platform;
      for (const p of lvl.platforms) {
        const sx0 = toSX(p.x0);
        const sx1 = toSX(p.x1);
        if (sx1 < -120 || sx0 > viewW + 120) continue;
        const sy = toSY(p.topY);
        if (isReady(tile)) {
          const tileAspect = tile.naturalWidth / tile.naturalHeight;
          const th = 2.25 * ppu;
          const tw = th * tileAspect;
          const count = Math.max(1, Math.ceil((sx1 - sx0) / (tw * 0.84)));
          const step = (sx1 - sx0) / count;
          for (let i = 0; i < count; i++) {
            const tx = sx0 + i * step - tw * 0.08;
            ctx.drawImage(tile, tx, sy - th * 0.24, Math.max(step * 1.2, tw * 0.92), th);
          }
          // Repeat sturdy darker lower masonry under each ledge so tall drops feel grounded (fast Safari-safe shading!)
          for (let dy = th * 0.55; sy + dy < viewH + th; dy += th * 0.58) {
            for (let i = 0; i < count; i++) {
              const tx = sx0 + i * step - tw * 0.08;
              ctx.drawImage(tile, tx, sy + dy, Math.max(step * 1.2, tw * 0.92), th * 0.72);
            }
          }
          ctx.fillStyle = 'rgba(28, 18, 26, 0.34)';
          ctx.fillRect(sx0, sy + th * 0.55, sx1 - sx0, viewH - (sy + th * 0.55) + th);
        }
      }

      // LAYER 5: Floating Golden Stars (exclusively golden_star.png!)
      const starImg = imgs.star;
      if (isReady(starImg)) {
        for (const s of rtStars) {
          if (s.taken) continue;
          const sx = toSX(s.x);
          if (sx < -80 || sx > viewW + 80) continue;
          const bob = Math.sin(timeSec * 3.1 + s.phase) * 0.14;
          const sy = toSY(s.y + bob);
          const sz = (0.98 + Math.sin(timeSec * 4 + s.phase) * 0.06) * ppu;
          ctx.drawImage(starImg, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
        }
      }

      // LAYER 6: Cute Hovering Mini-Robots (exclusively mini_robot.png!)
      const botImg = imgs.robot;
      if (isReady(botImg)) {
        for (const r of rtRobots) {
          const sx = toSX(r.x);
          if (sx < -120 || sx > viewW + 120) continue;
          const hover = r.knocked ? 0 : Math.sin(timeSec * 3.6 + r.phase) * 0.12;
          const sy = toSY(r.y + hover);
          const bh = 1.48 * ppu;
          const bw = bh * (botImg.naturalWidth / botImg.naturalHeight);
          ctx.save();
          ctx.translate(sx, sy - bh * 0.45);
          if (r.knocked) ctx.rotate(r.rot);
          ctx.scale(r.dir, 1);
          ctx.drawImage(botImg, -bw * 0.5, -bh * 0.5, bw, bh);
          ctx.restore();
        }
      }

      // Helper preserving exact 1:1 sprite aspect ratio for both hero modes
      const drawSpriteFooted = (im: HTMLImageElement, wx: number, wy: number, hUnits: number, dir: 1 | -1, tilt = 0, alpha = 1) => {
        if (!isReady(im)) return;
        const dh = hUnits * ppu;
        const dw = dh * (im.naturalWidth / im.naturalHeight);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(toSX(wx), toSY(wy));
        ctx.rotate(tilt);
        ctx.scale(dir, 1);
        ctx.drawImage(im, -dw * 0.5, -dh * 0.94, dw, dh);
        ctx.restore();
      };

      // LAYER 7: Trailing Purple Companion Turtle (exact duo composition!)
      const p2Sprite =
        activeHero === 'duo'
          ? imgs.heroPurple
          : punchTimer > 0
          ? imgs.karatePurplePunch
          : !grounded
          ? imgs.karatePurpleCheer
          : imgs.karatePurpleIdle;
      const p2Bob = grounded && Math.abs(pvx) > 0.3 ? Math.abs(Math.cos(stride + 1.0)) * 0.12 : 0;
      drawSpriteFooted(p2Sprite, fx, fy + p2Bob, 2.02, fFacing, grounded ? Math.sin(stride + 1) * 0.04 : -0.08, 1);

      // LAYER 8: Lead Gold/Karate Turtle Hero
      const blink = invulnTimer > 0 && Math.floor(invulnTimer * 12) % 2 === 0 ? 0.45 : 1;
      const p1Sprite =
        activeHero === 'duo'
          ? punchTimer > 0
            ? imgs.karateGoldPunch
            : crouchHeld
            ? imgs.karateGoldCrouch
            : imgs.heroGold
          : punchTimer > 0
          ? imgs.karateGoldPunch
          : crouchHeld
          ? imgs.karateGoldCrouch
          : !grounded
          ? imgs.karateGoldLeap
          : Math.abs(pvx) > 0.3
          ? imgs.karateGoldPower
          : imgs.karateGoldIdle;
      const p1Bob = grounded && Math.abs(pvx) > 0.3 ? Math.abs(Math.sin(stride)) * 0.15 : 0;
      const p1Tilt = punchTimer > 0 ? 0.09 * facing : !grounded ? -0.08 * facing : Math.sin(stride) * 0.04;
      drawSpriteFooted(p1Sprite, px, py + p1Bob, crouchHeld ? 1.85 : 2.18, facing, p1Tilt, blink);

      // Punch golden star shockwave flash!
      if (punchTimer > 0.12 && isReady(starImg)) {
        const fxX = toSX(px + facing * 1.45);
        const fxY = toSY(py + 1.05);
        const sz = (0.95 + (0.32 - punchTimer) * 3.0) * ppu;
        ctx.save();
        ctx.globalAlpha = Math.max(0, punchTimer / 0.32);
        ctx.drawImage(starImg, fxX - sz * 0.5, fxY - sz * 0.5, sz, sz);
        ctx.restore();
      }

      // Burst sparkles using golden_star.png exclusively!
      if (isReady(starImg)) {
        for (const sp of sparkles) {
          const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
          const sz = sp.size * 2.2 * ppu;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.drawImage(starImg, toSX(sp.x) - sz * 0.5, toSY(sp.y) - sz * 0.5, sz, sz);
          ctx.restore();
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    return {
      unmount: () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resizeCanvas);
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
        const p = frame.players[0];
        if (!p || !p.hasPose) {
          motionMoveX = 0;
          motionJump = false;
          motionCrouch = false;
          return;
        }
        motionMoveX = p.moveX;
        motionJump = p.jumpHeld;
        motionCrouch = p.crouchHeld;
        if (p.punchTriggered) motionPunchQueued = true;
      },
    };
  },
};
