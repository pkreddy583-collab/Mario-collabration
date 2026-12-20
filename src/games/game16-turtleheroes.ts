import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ArcadeGameCallbacks, ArcadeGameInstance, ArcadeGameModule, ControlMode, MotionInputFrame } from './types';
import { SoundEffects } from './audio';
import {
  TurtleHeroesHud,
  type TurtleControlPreset,
  type TurtleDifficulty,
  type TurtleDisplayMode,
  type TurtleHeroesPhase,
  type TurtlePlayers,
} from '../components/TurtleHeroesHud';

interface ManifestFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  trimX: number;
  trimY: number;
  trimW: number;
  trimH: number;
  topY: number;
  bottomY: number;
  centerX: number;
}

interface AssetManifest {
  title: string;
  background: { file: string; width: number; height: number };
  foregroundOverlay: { file: string; width: number; height: number };
  atlases: {
    hero_gold: { file: string; frames: Record<HeroPose, ManifestFrame> };
    hero_violet: { file: string; frames: Record<HeroPose, ManifestFrame> };
    environment: { file: string; frames: Record<string, ManifestFrame> };
    robot_ui: { file: string; frames: Record<string, ManifestFrame> };
  };
}

type HeroPose =
  | 'idle'
  | 'run_a'
  | 'run_b'
  | 'jump_air'
  | 'jump_takeoff'
  | 'land'
  | 'punch'
  | 'kick'
  | 'dodge'
  | 'block'
  | 'celebrate'
  | 'recover';

interface PlatformDef {
  x0: number;
  x1: number;
  topY: number;
  kind: 'rooftop' | 'floating';
  pillar?: boolean;
}

interface PropDef {
  key: 'roof_edge' | 'flower_trellis' | 'brick_pillar' | 'lantern' | 'tomato_planter' | 'ivy' | 'lilac_vine';
  x: number;
  y: number;
  scale: number;
  behind?: boolean;
  hangTop?: boolean;
}

interface LevelDef {
  name: string;
  endX: number;
  platforms: PlatformDef[];
  props: PropDef[];
  crates: [number, number, boolean?][]; // x, y, holdsPowerOrb
  stars: [number, number][];
  robots: [number, number, number][]; // x, y, patrolHalf
}

const LEVELS: LevelDef[] = [
  {
    name: 'Wisteria Terrace',
    endX: 62,
    platforms: [
      { x0: -4, x1: 15, topY: 0, kind: 'rooftop' },
      { x0: 16.5, x1: 27, topY: 0.9, kind: 'rooftop' },
      { x0: 21.0, x1: 25.0, topY: 3.1, kind: 'floating' },
      { x0: 28.5, x1: 39.5, topY: 0.25, kind: 'rooftop' },
      { x0: 32.2, x1: 36.2, topY: 2.5, kind: 'floating' },
      { x0: 41.0, x1: 50.5, topY: 1.3, kind: 'rooftop', pillar: true },
      { x0: 52.0, x1: 70, topY: 0.2, kind: 'rooftop' },
    ],
    props: [
      { key: 'flower_trellis', x: 3.2, y: 0, scale: 1.25, behind: true },
      { key: 'tomato_planter', x: 8.6, y: 0, scale: 0.72, behind: true },
      { key: 'lantern', x: 3.2, y: 2.9, scale: 0.62, hangTop: true },
      { key: 'lilac_vine', x: 12.2, y: 0, scale: 0.78, hangTop: false },
      { key: 'roof_edge', x: 20.4, y: 0.9, scale: 1.05, behind: true },
      { key: 'lantern', x: 22.8, y: 3.1, scale: 0.56, hangTop: true },
      { key: 'ivy', x: 29.2, y: 0.25, scale: 0.7, hangTop: true },
      { key: 'flower_trellis', x: 34.2, y: 0.25, scale: 1.22, behind: true },
      { key: 'tomato_planter', x: 44.5, y: 1.3, scale: 0.72, behind: true },
      { key: 'lantern', x: 48.2, y: 4.1, scale: 0.62, hangTop: true },
      { key: 'flower_trellis', x: 60.5, y: 0.2, scale: 1.36, behind: true },
      { key: 'lantern', x: 60.5, y: 3.4, scale: 0.68, hangTop: true },
      { key: 'tomato_planter', x: 56.2, y: 0.2, scale: 0.72, behind: true },
    ],
    crates: [
      [11.2, 0, true],
      [23.2, 3.1, false],
      [34.2, 2.5, true],
      [47.0, 1.3, false],
    ],
    stars: [
      [5.5, 1.35], [7.8, 1.35], [10.0, 1.65],
      [15.8, 2.3], [19.0, 2.25], [22.2, 4.45], [24.0, 4.45],
      [27.8, 2.45], [31.5, 1.6], [33.4, 3.85], [35.2, 3.85],
      [40.2, 2.95], [43.2, 2.65], [45.8, 2.65],
      [51.2, 2.8], [55.0, 1.55], [58.0, 1.55], [60.8, 1.75],
    ],
    robots: [
      [13.0, 0, 2.0],
      [22.4, 0.9, 2.4],
      [34.0, 0.25, 2.6],
      [45.6, 1.3, 2.4],
      [57.5, 0.2, 2.5],
    ],
  },
  {
    name: 'Lantern Viaduct',
    endX: 66,
    platforms: [
      { x0: -4, x1: 12, topY: 0, kind: 'rooftop' },
      { x0: 13.6, x1: 22.5, topY: 1.25, kind: 'rooftop', pillar: true },
      { x0: 24.0, x1: 28.4, topY: 2.75, kind: 'floating' },
      { x0: 30.0, x1: 40.5, topY: 0.7, kind: 'rooftop' },
      { x0: 33.4, x1: 37.8, topY: 3.1, kind: 'floating' },
      { x0: 42.0, x1: 52.0, topY: 1.85, kind: 'rooftop', pillar: true },
      { x0: 53.6, x1: 57.6, topY: 3.15, kind: 'floating' },
      { x0: 59.0, x1: 74, topY: 0.35, kind: 'rooftop' },
    ],
    props: [
      { key: 'roof_edge', x: 5.0, y: 0, scale: 1.1, behind: true },
      { key: 'lantern', x: 8.6, y: 2.8, scale: 0.62, hangTop: true },
      { key: 'flower_trellis', x: 17.8, y: 1.25, scale: 1.22, behind: true },
      { key: 'lilac_vine', x: 26.2, y: 2.75, scale: 0.72, hangTop: true },
      { key: 'tomato_planter', x: 31.8, y: 0.7, scale: 0.72, behind: true },
      { key: 'ivy', x: 35.6, y: 3.1, scale: 0.68, hangTop: true },
      { key: 'flower_trellis', x: 47.0, y: 1.85, scale: 1.28, behind: true },
      { key: 'lantern', x: 47.0, y: 4.8, scale: 0.64, hangTop: true },
      { key: 'flower_trellis', x: 64.5, y: 0.35, scale: 1.38, behind: true },
      { key: 'lantern', x: 64.5, y: 3.6, scale: 0.68, hangTop: true },
    ],
    crates: [
      [8.2, 0, true],
      [26.2, 2.75, false],
      [35.6, 3.1, true],
      [49.8, 1.85, false],
      [55.6, 3.15, true],
    ],
    stars: [
      [5.2, 1.4], [7.8, 1.5], [12.8, 2.8],
      [16.2, 2.6], [19.4, 2.6], [25.2, 4.1], [27.2, 4.1],
      [32.0, 2.1], [34.6, 4.45], [36.6, 4.45], [39.2, 2.1],
      [41.2, 3.4], [44.8, 3.2], [47.8, 3.2],
      [54.6, 4.5], [56.6, 4.5], [58.3, 3.1],
      [62.2, 1.75], [64.8, 1.75],
    ],
    robots: [
      [10.2, 0, 1.8],
      [18.2, 1.25, 2.3],
      [34.8, 0.7, 2.8],
      [46.8, 1.85, 2.4],
      [61.8, 0.35, 2.2],
      [66.2, 0.35, 2.2],
    ],
  },
  {
    name: 'Sunset Pagoda Spire',
    endX: 70,
    platforms: [
      { x0: -4, x1: 11, topY: 0, kind: 'rooftop' },
      { x0: 12.6, x1: 21, topY: 1.4, kind: 'rooftop', pillar: true },
      { x0: 22.5, x1: 27, topY: 2.8, kind: 'floating' },
      { x0: 28.6, x1: 37.5, topY: 1.2, kind: 'rooftop' },
      { x0: 39.2, x1: 43.8, topY: 2.6, kind: 'floating' },
      { x0: 45.4, x1: 54.5, topY: 3.45, kind: 'rooftop', pillar: true },
      { x0: 56.2, x1: 60.8, topY: 2.1, kind: 'floating' },
      { x0: 62.4, x1: 80, topY: 0.45, kind: 'rooftop' },
    ],
    props: [
      { key: 'flower_trellis', x: 3.5, y: 0, scale: 1.26, behind: true },
      { key: 'lantern', x: 3.5, y: 3.0, scale: 0.62, hangTop: true },
      { key: 'roof_edge', x: 17.0, y: 1.4, scale: 1.1, behind: true },
      { key: 'lilac_vine', x: 24.8, y: 2.8, scale: 0.72, hangTop: true },
      { key: 'tomato_planter', x: 33.2, y: 1.2, scale: 0.72, behind: true },
      { key: 'flower_trellis', x: 49.8, y: 3.45, scale: 1.25, behind: true },
      { key: 'lantern', x: 49.8, y: 6.2, scale: 0.62, hangTop: true },
      { key: 'ivy', x: 58.5, y: 2.1, scale: 0.68, hangTop: true },
      { key: 'flower_trellis', x: 69.5, y: 0.45, scale: 1.42, behind: true },
      { key: 'lantern', x: 69.5, y: 3.8, scale: 0.7, hangTop: true },
      { key: 'tomato_planter', x: 65.4, y: 0.45, scale: 0.75, behind: true },
    ],
    crates: [
      [7.8, 0, true],
      [24.8, 2.8, false],
      [41.5, 2.6, true],
      [51.2, 3.45, false],
      [58.5, 2.1, true],
    ],
    stars: [
      [5.0, 1.35], [9.0, 1.6], [11.8, 2.9],
      [15.2, 2.8], [18.4, 2.8], [24.0, 4.15], [25.8, 4.15],
      [31.4, 2.55], [34.6, 2.55], [40.8, 3.95], [42.6, 3.95],
      [47.8, 4.8], [50.4, 4.8], [53.2, 4.8],
      [57.5, 3.45], [59.5, 3.45], [61.6, 2.9],
      [65.5, 1.85], [68.0, 1.85], [70.2, 2.05],
    ],
    robots: [
      [16.8, 1.4, 2.3],
      [24.8, 2.8, 1.4],
      [33.0, 1.2, 2.4],
      [49.8, 3.45, 2.4],
      [65.0, 0.45, 2.3],
      [69.8, 0.45, 2.3],
    ],
  },
];

interface HeroActor {
  atlasKey: 'hero_gold' | 'hero_violet';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyote: number;
  stride: number;
  pose: HeroPose;
  attackKind: 'none' | 'punch' | 'kick';
  attackTimer: number;
  attackHitIds: Set<number>;
  dodgeTimer: number;
  blockHeld: boolean;
  landTimer: number;
  recoverTimer: number;
  invulnTimer: number;
  prevJumpHeld: boolean;
  comboNextKick: boolean;
  safeX: number;
  safeY: number;
}

interface RuntimeRobot {
  id: number;
  x: number;
  y: number;
  homeX: number;
  patrolHalf: number;
  dir: 1 | -1;
  state: 'walk' | 'idle' | 'stumble' | 'powered_off';
  timer: number;
  phase: number;
}

interface RuntimeCrate {
  id: number;
  x: number;
  y: number;
  holdsPowerOrb: boolean;
  broken: boolean;
}

interface RuntimePickup {
  x: number;
  y: number;
  kind: 'star' | 'power_orb';
  taken: boolean;
  phase: number;
  vy?: number;
}

interface SpriteFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  key: 'ui.star' | 'ui.power_orb';
  size: number;
  life: number;
  maxLife: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error(`Failed to load ${src}`));
    im.src = src;
  });
}

export const game16TurtleHeroes: ArcadeGameModule = {
  meta: {
    id: 'turtle-heroes-rooftop-adventure',
    title: 'Turtle Heroes',
    subtitle: 'Rooftop Adventure · 1–2P · 9:16 & 16:9',
    genre: 'Platformer',
    players: '1–2 Players Co-op',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 2,
    description:
      'Play as Jade (Gold Scarf) and Violet in a cinematic golden-hour rooftop adventure built exclusively from the supplied sprite atlases! Supports 1P & 2P co-op, Easy mode for ages 3–6, Mobile touch UI, Couch upper-body motion, and TV AirPlay.',
    controlsSummary: ['1P / 2P Co-op', 'Easy (3–6) & Adventure', '9:16 & 16:9 Adaptive', 'Motion & Couch Mode'],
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

    const sfx = new SoundEffects();
    sfx.setEnabled(callbacks.soundEnabled);

    const airPlayVideoCheck = document.createElement('video');
    const airPlayAvailable =
      typeof (airPlayVideoCheck as HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void })
        .webkitShowPlaybackTargetPicker === 'function';

    let phase: TurtleHeroesPhase = 'loading';
    let loadProgress = 0;
    let levelIndex = 0;
    let hearts = 3;
    const maxHearts = 3;
    let stars = 0;
    let robotsHelped = 0;
    let powerLeft = 0;
    let lastHudPowerSec = -1;
    let difficulty: TurtleDifficulty = 'easy';
    let players: TurtlePlayers = 1;
    let displayMode: TurtleDisplayMode = (container.clientWidth || 1280) >= 900 ? 'tv' : 'mobile';
    let controlPreset: TurtleControlPreset = 'couch';
    let controlMode: ControlMode = callbacks.controlMode;

    let manifest: AssetManifest | null = null;
    let imgBg: HTMLImageElement | null = null;
    let imgFg: HTMLImageElement | null = null;
    let imgGold: HTMLImageElement | null = null;
    let imgViolet: HTMLImageElement | null = null;
    let imgEnv: HTMLImageElement | null = null;
    let imgRobotUi: HTMLImageElement | null = null;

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

    const makeHero = (atlasKey: 'hero_gold' | 'hero_violet', x: number): HeroActor => ({
      atlasKey,
      x,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyote: 0.18,
      stride: 0,
      pose: 'idle',
      attackKind: 'none',
      attackTimer: 0,
      attackHitIds: new Set(),
      dodgeTimer: 0,
      blockHeld: false,
      landTimer: 0,
      recoverTimer: 0,
      invulnTimer: 0,
      prevJumpHeld: false,
      comboNextKick: false,
      safeX: x,
      safeY: 0,
    });

    let heroes: HeroActor[] = [makeHero('hero_gold', 2.8)];
    let robots: RuntimeRobot[] = [];
    let crates: RuntimeCrate[] = [];
    let pickups: RuntimePickup[] = [];
    let fxList: SpriteFx[] = [];
    let camX = 7.5;
    let camY = 1.6;
    let camZoom = 1.0;

    // Input states
    const keys = new Set<string>();
    let joyX = 0;
    let touchJumpHeld = false;
    let queuedAttackP1: 'none' | 'punch' | 'kick' = 'none';
    let queuedDodgeP1 = false;
    let motionP1: { hasPose: boolean; moveX: number; jump: boolean; crouch: boolean; punch: boolean; kick: boolean; autoDir: 1 | -1 } = {
      hasPose: false, moveX: 0, jump: false, crouch: false, punch: false, kick: false, autoDir: 1,
    };
    let motionP2: { hasPose: boolean; moveX: number; jump: boolean; crouch: boolean; punch: boolean; kick: boolean; autoDir: 1 | -1 } = {
      hasPose: false, moveX: 0, jump: false, crouch: false, punch: false, kick: false, autoDir: 1,
    };

    const spawnFx = (x: number, y: number, key: 'ui.star' | 'ui.power_orb', count = 6, spd = 4.0) => {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        fxList.push({
          x,
          y,
          vx: Math.cos(ang) * spd * (0.45 + Math.random() * 0.55),
          vy: Math.sin(ang) * spd + 1.8,
          key,
          size: 0.34 + Math.random() * 0.25,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.28,
        });
      }
    };

    const loadLevel = (idx: number) => {
      const lvl = LEVELS[idx] ?? LEVELS[0];
      heroes = players === 2 ? [makeHero('hero_gold', 3.4), makeHero('hero_violet', 1.7)] : [makeHero('hero_gold', 2.8)];
      robots = lvl.robots.map(([x, y, patrolHalf], i) => ({
        id: i + 1,
        x,
        y,
        homeX: x,
        patrolHalf,
        dir: i % 2 === 0 ? -1 : 1,
        state: 'walk',
        timer: 0,
        phase: i * 1.15,
      }));
      crates = lvl.crates.map(([x, y, holdsPowerOrb], i) => ({
        id: i + 100,
        x,
        y,
        holdsPowerOrb: Boolean(holdsPowerOrb),
        broken: false,
      }));
      pickups = lvl.stars.map(([x, y], i) => ({
        x,
        y,
        kind: 'star',
        taken: false,
        phase: i * 0.65,
      }));
      fxList = [];
      powerLeft = 0;
      lastHudPowerSec = 0;
      camX = isPortrait ? 3.5 : 8.2;
      camY = isPortrait ? 1.9 : 1.5;
      camZoom = 1.0;
    };

    const triggerAttack = (hero: HeroActor, requested?: 'punch' | 'kick') => {
      if (hero.attackTimer > 0.1) return;
      const kind: 'punch' | 'kick' = requested ?? (hero.comboNextKick ? 'kick' : 'punch');
      hero.comboNextKick = kind === 'punch';
      hero.attackKind = kind;
      hero.attackTimer = 0.28;
      hero.attackHitIds.clear();
      hero.pose = kind;
      sfx.playHeartThrow();
    };

    const triggerDodge = (hero: HeroActor) => {
      if (hero.dodgeTimer > 0) return;
      hero.dodgeTimer = 0.34;
      hero.invulnTimer = Math.max(hero.invulnTimer, 0.38);
      hero.vx = hero.facing * (difficulty === 'easy' ? 6.8 : 8.6);
      hero.pose = 'dodge';
      spawnFx(hero.x, hero.y + 0.55, 'ui.star', 3, 2.2);
      sfx.playJump();
    };

    const pushHud = () => {
      const lvl = LEVELS[levelIndex] ?? LEVELS[0];
      hudRoot.render(
        React.createElement(TurtleHeroesHud, {
          state: {
            phase,
            loadProgress,
            levelIndex,
            levelCount: LEVELS.length,
            levelName: lvl.name,
            hearts,
            maxHearts,
            stars,
            totalStars: lvl.stars.length + lvl.crates.length * 2,
            robotsHelped,
            powerLeft,
            difficulty,
            players,
            displayMode,
            controlPreset,
            cameraControlActive: controlMode === 'camera',
            isPortrait,
            airPlayAvailable,
          },
          onStart: () => {
            sfx.unlock();
            levelIndex = 0;
            hearts = maxHearts;
            stars = 0;
            robotsHelped = 0;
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
          onRestart: () => {
            sfx.unlock();
            if (phase === 'complete' || phase === 'gameover') {
              levelIndex = 0;
              hearts = maxHearts;
              stars = 0;
              robotsHelped = 0;
            }
            loadLevel(levelIndex);
            phase = 'playing';
            pushHud();
          },
          onSetDifficulty: (d) => {
            difficulty = d;
            pushHud();
          },
          onSetPlayers: (p) => {
            players = p;
            callbacks.onCameraPosesChange?.(p);
            loadLevel(levelIndex);
            pushHud();
          },
          onSetDisplayMode: (m) => {
            displayMode = m;
            pushHud();
          },
          onSetControlPreset: (c) => {
            controlPreset = c;
            pushHud();
          },
          onAirPlay: () => {
            const v = airPlayVideoCheck as HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void };
            v.webkitShowPlaybackTargetPicker?.();
          },
          onJoyMove: (x) => {
            joyX = x;
          },
          onJumpChange: (held) => {
            if (held) sfx.unlock();
            touchJumpHeld = held;
          },
          onAttack: (kind) => {
            sfx.unlock();
            queuedAttackP1 = kind;
          },
          onDodge: () => {
            sfx.unlock();
            queuedDodgeP1 = true;
          },
        })
      );
    };

    // Preload manifest and all supplied PNG atlases!
    let disposed = false;
    (async () => {
      try {
        const res = await fetch('/assets/turtle_heroes/asset_manifest.json');
        const m: AssetManifest = await res.json();
        if (disposed) return;
        manifest = m;
        let done = 0;
        const bump = () => {
          done += 1;
          loadProgress = done / 6;
          if (!disposed) pushHud();
        };
        const [bg, fg, gold, violet, env, botUi] = await Promise.all([
          loadImage(m.background.file).then((i) => { bump(); return i; }),
          loadImage(m.foregroundOverlay.file).then((i) => { bump(); return i; }),
          loadImage(m.atlases.hero_gold.file).then((i) => { bump(); return i; }),
          loadImage(m.atlases.hero_violet.file).then((i) => { bump(); return i; }),
          loadImage(m.atlases.environment.file).then((i) => { bump(); return i; }),
          loadImage(m.atlases.robot_ui.file).then((i) => { bump(); return i; }),
        ]);
        if (disposed) return;
        imgBg = bg;
        imgFg = fg;
        imgGold = gold;
        imgViolet = violet;
        imgEnv = env;
        imgRobotUi = botUi;
        loadLevel(0);
        phase = 'title';
        pushHud();
      } catch {
        // Retry gracefully stays on loading indicator
      }
    })();

    resizeCanvas();
    callbacks.onCameraPosesChange?.(players);
    window.addEventListener('resize', resizeCanvas);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && phase === 'playing') {
        e.preventDefault();
      }
      keys.add(e.code);
      if (phase === 'playing') {
        if (e.code === 'KeyF') { sfx.unlock(); queuedAttackP1 = 'punch'; }
        else if (e.code === 'KeyG') { sfx.unlock(); queuedAttackP1 = 'kick'; }
        else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { sfx.unlock(); queuedDodgeP1 = true; }
        else if (players === 2 && heroes[1] && (e.code === 'KeyK' || e.code === 'KeyL')) {
          sfx.unlock();
          triggerAttack(heroes[1], e.code === 'KeyL' ? 'kick' : 'punch');
        }
      } else if (phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        sfx.unlock();
        levelIndex = 0;
        hearts = maxHearts;
        stars = 0;
        robotsHelped = 0;
        loadLevel(0);
        phase = 'playing';
        pushHud();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Draw helper using exact source rect + pixel-measured per-pose foot alignment!
    const drawFrameAnchored = (
      atlasImg: HTMLImageElement,
      fr: ManifestFrame,
      footScreenX: number,
      footScreenY: number,
      worldHeightUnits: number,
      ppu: number,
      flipX = false,
      alpha = 1
    ) => {
      if (!ctx) return;
      const scale = (worldHeightUnits * ppu) / Math.max(1, fr.trimH);
      const dw = fr.w * scale;
      const dh = fr.h * scale;
      const dxOffset = -(fr.centerX - fr.x) * scale;
      const dyOffset = -(fr.bottomY - fr.y) * scale;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(footScreenX, footScreenY);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(atlasImg, fr.x, fr.y, fr.w, fr.h, dxOffset, dyOffset, dw, dh);
      ctx.restore();
    };

    const drawTopAnchored = (
      atlasImg: HTMLImageElement,
      fr: ManifestFrame,
      centerX: number,
      topY: number,
      worldHeightUnits: number,
      ppu: number
    ) => {
      if (!ctx) return;
      const scale = (worldHeightUnits * ppu) / Math.max(1, fr.trimH);
      const dw = fr.w * scale;
      const dh = fr.h * scale;
      const dxOffset = -(fr.centerX - fr.x) * scale;
      const dyOffset = -(fr.topY - fr.y) * scale;
      ctx.drawImage(atlasImg, fr.x, fr.y, fr.w, fr.h, centerX + dxOffset, topY + dyOffset, dw, dh);
    };

    let rafId = 0;
    let lastTs = performance.now();
    let timeSec = 0;

    const tick = (ts: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      timeSec += dt;

      if (!ctx || !manifest || !imgBg || !imgFg || !imgGold || !imgViolet || !imgEnv || !imgRobotUi) {
        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, viewW, viewH);
        }
        return;
      }

      const lvl = LEVELS[levelIndex] ?? LEVELS[0];
      const isEasy = difficulty === 'easy';

      if (phase === 'playing') {
        let hudDirty = false;
        if (powerLeft > 0) {
          powerLeft = Math.max(0, powerLeft - dt);
          const sec = Math.ceil(powerLeft);
          if (sec !== lastHudPowerSec) {
            lastHudPowerSec = sec;
            hudDirty = true;
          }
        }

        // Update patrolling friendly robots
        for (const r of robots) {
          if (r.state === 'stumble') {
            r.timer -= dt;
            if (r.timer <= 0) {
              r.state = 'powered_off';
              r.timer = isEasy ? 6.0 : 4.2;
            }
          } else if (r.state === 'powered_off') {
            r.timer -= dt;
            if (r.timer <= 0) r.state = 'walk';
          } else {
            const rSpd = isEasy ? 0.9 : 1.5;
            r.x += r.dir * rSpd * dt;
            if (r.x > r.homeX + r.patrolHalf) { r.x = r.homeX + r.patrolHalf; r.dir = -1; }
            if (r.x < r.homeX - r.patrolHalf) { r.x = r.homeX - r.patrolHalf; r.dir = 1; }
            r.state = Math.sin(timeSec * 0.9 + r.phase) > -0.78 ? 'walk' : 'idle';
          }
        }

        // Update pickups (bounced crates pop stars & power orbs)
        for (const pk of pickups) {
          if (pk.taken || pk.vy === undefined) continue;
          pk.vy -= 14 * dt;
          pk.y += pk.vy * dt;
          if (pk.vy < 0) {
            for (const pl of lvl.platforms) {
              if (pk.x >= pl.x0 && pk.x <= pl.x1 && pk.y <= pl.topY + 0.85 && pk.y >= pl.topY - 0.5) {
                pk.y = pl.topY + 0.85;
                pk.vy = undefined;
              }
            }
          }
        }

        // Update each active hero (1P or 2P co-op!)
        heroes.forEach((h, idx) => {
          h.attackTimer = Math.max(0, h.attackTimer - dt);
          if (h.attackTimer <= 0) h.attackKind = 'none';
          h.dodgeTimer = Math.max(0, h.dodgeTimer - dt);
          h.landTimer = Math.max(0, h.landTimer - dt);
          h.recoverTimer = Math.max(0, h.recoverTimer - dt);
          h.invulnTimer = Math.max(0, h.invulnTimer - dt);

          let moveX = 0;
          let jumpHeld = false;
          let downHeld = false;

          if (idx === 0) {
            if (controlMode === 'camera' && motionP1.hasPose) {
              // Motion / Couch Mode: gentle automatic forward movement + head tilt to steer!
              if (Math.abs(motionP1.moveX) > 0.22) motionP1.autoDir = motionP1.moveX > 0 ? 1 : -1;
              moveX = motionP1.autoDir * (controlPreset === 'couch' ? 0.82 : 0.95);
              jumpHeld = motionP1.jump;
              downHeld = motionP1.crouch;
              if (motionP1.punch) { triggerAttack(h, 'punch'); motionP1.punch = false; }
              if (motionP1.kick) { triggerAttack(h, 'kick'); motionP1.kick = false; }
            } else {
              moveX = joyX;
              if (keys.has('KeyA') || (players === 1 && keys.has('ArrowLeft'))) moveX -= 1;
              if (keys.has('KeyD') || (players === 1 && keys.has('ArrowRight'))) moveX += 1;
              jumpHeld = touchJumpHeld || keys.has('Space') || keys.has('KeyW') || (players === 1 && keys.has('ArrowUp'));
              downHeld = keys.has('KeyS') || (players === 1 && keys.has('ArrowDown'));
            }
            if (queuedAttackP1 !== 'none') { triggerAttack(h, queuedAttackP1); queuedAttackP1 = 'none'; }
            if (queuedDodgeP1) { triggerDodge(h); queuedDodgeP1 = false; }
          } else {
            if (controlMode === 'camera' && motionP2.hasPose) {
              if (Math.abs(motionP2.moveX) > 0.22) motionP2.autoDir = motionP2.moveX > 0 ? 1 : -1;
              moveX = motionP2.autoDir * 0.86;
              jumpHeld = motionP2.jump;
              downHeld = motionP2.crouch;
              if (motionP2.punch) { triggerAttack(h, 'punch'); motionP2.punch = false; }
              if (motionP2.kick) { triggerAttack(h, 'kick'); motionP2.kick = false; }
            } else {
              if (keys.has('ArrowLeft')) moveX -= 1;
              if (keys.has('ArrowRight')) moveX += 1;
              jumpHeld = keys.has('ArrowUp');
              downHeld = keys.has('ArrowDown');
            }
          }

          moveX = Math.max(-1, Math.min(1, moveX));
          h.blockHeld = downHeld && h.grounded && Math.abs(moveX) < 0.2;

          const speedBoost = powerLeft > 0 ? 1.28 : 1.0;
          const maxSpd = (isEasy ? 4.3 : 6.1) * speedBoost;
          if (h.dodgeTimer <= 0 && h.recoverTimer <= 0) {
            if (Math.abs(moveX) > 0.12) h.facing = moveX > 0 ? 1 : -1;
            const targetVx = h.blockHeld ? 0 : moveX * maxSpd;
            h.vx += (targetVx - h.vx) * Math.min(1, dt * 11);
          }

          h.x += h.vx * dt;
          h.x = Math.max(-2.6, Math.min(lvl.endX + 4.5, h.x));

          const jumpEdge = jumpHeld && !h.prevJumpHeld;
          h.prevJumpHeld = jumpHeld;
          if (h.grounded) h.coyote = isEasy ? 0.26 : 0.15;
          else h.coyote = Math.max(0, h.coyote - dt);

          if (jumpEdge && h.coyote > 0) {
            h.vy = isEasy ? 12.8 : 14.0;
            h.grounded = false;
            h.coyote = 0;
            h.pose = 'jump_takeoff';
            sfx.playJump();
          }

          const prevY = h.y;
          h.vy -= (isEasy ? 21.0 : 25.5) * dt;
          h.y += h.vy * dt;
          const wasGrounded = h.grounded;
          h.grounded = false;

          for (const pl of lvl.platforms) {
            if (h.x >= pl.x0 - 0.35 && h.x <= pl.x1 + 0.35) {
              if (h.vy <= 0 && prevY >= pl.topY - 0.45 && h.y <= pl.topY + 0.08) {
                if (!wasGrounded && h.vy < -3.8) {
                  h.landTimer = 0.12;
                  spawnFx(h.x, pl.topY + 0.1, 'ui.star', 2, 1.8);
                }
                h.y = pl.topY;
                h.vy = 0;
                h.grounded = true;
                h.safeX = h.x;
                h.safeY = pl.topY;
              }
            }
          }

          // Wooden crates act as climbable steps + break on punch/kick!
          for (const cr of crates) {
            if (cr.broken) continue;
            const dx = Math.abs(h.x - cr.x);
            if (dx < 0.72 && h.vy <= 0 && prevY >= cr.y + 0.92 - 0.35 && h.y <= cr.y + 1.05) {
              h.y = cr.y + 0.92;
              h.vy = 0;
              h.grounded = true;
            }
          }

          // Cozy gap rescue in Easy (Ages 3–6) vs gentle heart loss in Adventure
          if (h.y < -3.8) {
            if (isEasy) {
              h.x = h.safeX;
              h.y = h.safeY + 1.4;
              h.vy = 8.0;
              sfx.playMushroomBounce();
              spawnFx(h.x, h.y, 'ui.star', 5, 3.0);
            } else {
              hearts = Math.max(0, hearts - 1);
              hudDirty = true;
              sfx.playHurt();
              if (hearts <= 0) phase = 'gameover';
              else {
                h.x = h.safeX;
                h.y = h.safeY + 1.8;
                h.vy = 0;
                h.invulnTimer = 1.6;
                h.recoverTimer = 0.35;
              }
            }
          }

          // Active punch/kick attack hit detection against crates & robots
          if (h.attackTimer > 0.05) {
            const reach = powerLeft > 0 ? 2.5 : 1.95;
            for (const cr of crates) {
              if (cr.broken || h.attackHitIds.has(cr.id)) continue;
              const adx = (cr.x - h.x) * h.facing;
              if (adx > -0.35 && adx < reach && Math.abs(cr.y - h.y) < 1.35) {
                cr.broken = true;
                h.attackHitIds.add(cr.id);
                sfx.playCageBreak();
                spawnFx(cr.x, cr.y + 0.6, cr.holdsPowerOrb ? 'ui.power_orb' : 'ui.star', 8, 4.4);
                if (cr.holdsPowerOrb) {
                  pickups.push({ x: cr.x, y: cr.y + 0.9, kind: 'power_orb', taken: false, phase: 0, vy: 5.5 });
                } else {
                  pickups.push({ x: cr.x - 0.35, y: cr.y + 0.85, kind: 'star', taken: false, phase: 0.2, vy: 6.2 });
                  pickups.push({ x: cr.x + 0.35, y: cr.y + 0.85, kind: 'star', taken: false, phase: 1.0, vy: 5.4 });
                }
              }
            }
            for (const r of robots) {
              if (r.state === 'powered_off' || h.attackHitIds.has(r.id)) continue;
              const adx = (r.x - h.x) * h.facing;
              if (adx > -0.35 && adx < reach && Math.abs(r.y - h.y) < 1.45) {
                h.attackHitIds.add(r.id);
                r.state = 'stumble';
                r.timer = 0.55;
                robotsHelped += 1;
                stars += 2;
                hudDirty = true;
                sfx.playEnemyHit(true);
                spawnFx(r.x, r.y + 0.75, powerLeft > 0 ? 'ui.power_orb' : 'ui.star', 8, 4.6);
              }
            }
          }

          // Friendly stomp bounce & gentle robot contact
          for (const r of robots) {
            if (r.state === 'powered_off') continue;
            const dx = Math.abs(r.x - h.x);
            const dy = h.y - r.y;
            if (dx < 0.88 && dy > 0.25 && dy < 1.45 && h.vy < -0.5) {
              h.vy = 11.4;
              h.grounded = false;
              r.state = 'stumble';
              r.timer = 0.48;
              robotsHelped += 1;
              stars += 2;
              hudDirty = true;
              sfx.playMushroomBounce();
              spawnFx(r.x, r.y + 0.75, 'ui.star', 7, 3.8);
            } else if (dx < 0.72 && Math.abs(dy) < 0.65 && h.invulnTimer <= 0 && r.state === 'walk') {
              if (isEasy || powerLeft > 0) {
                // Friendly knockback hop — never hurts young kids!
                r.state = 'stumble';
                r.timer = 0.55;
                h.vy = 6.5;
                h.vx = -h.facing * 3.8;
                sfx.playMushroomBounce();
                spawnFx(r.x, r.y + 0.7, 'ui.star', 4, 2.8);
              } else if (h.blockHeld) {
                h.vx = -h.facing * 2.2;
                r.state = 'stumble';
                r.timer = 0.45;
                sfx.playCageBreak();
              } else {
                hearts = Math.max(0, hearts - 1);
                h.invulnTimer = 1.6;
                h.recoverTimer = 0.35;
                h.vy = 7.2;
                h.vx = -h.facing * 4.5;
                sfx.playHurt();
                hudDirty = true;
                if (hearts <= 0) phase = 'gameover';
              }
            }
          }

          // Collect stars & power orbs
          for (const pk of pickups) {
            if (pk.taken) continue;
            if (Math.hypot(pk.x - h.x, pk.y - (h.y + 0.85)) < 1.25) {
              pk.taken = true;
              if (pk.kind === 'star') {
                stars += 1;
                sfx.playLumPickup(stars);
                spawnFx(pk.x, pk.y, 'ui.star', 5, 3.2);
              } else {
                powerLeft = 12.0;
                lastHudPowerSec = 12;
                sfx.playPowerUp();
                spawnFx(pk.x, pk.y, 'ui.power_orb', 10, 4.2);
              }
              hudDirty = true;
            }
          }

          // Select exact key pose from the supplied 12-pose hero sprite atlas!
          if (h.recoverTimer > 0) h.pose = 'recover';
          else if (h.dodgeTimer > 0) h.pose = 'dodge';
          else if (h.attackTimer > 0) h.pose = h.attackKind === 'kick' ? 'kick' : 'punch';
          else if (h.blockHeld) h.pose = 'block';
          else if (!h.grounded) h.pose = h.vy > 3.5 ? 'jump_takeoff' : 'jump_air';
          else if (h.landTimer > 0) h.pose = 'land';
          else if (Math.abs(h.vx) > 0.45) {
            h.stride += Math.abs(h.vx) * dt * 2.15;
            h.pose = Math.floor(h.stride) % 2 === 0 ? 'run_a' : 'run_b';
          } else {
            h.pose = 'idle';
          }

          if (h.x >= lvl.endX) {
            phase = levelIndex < LEVELS.length - 1 ? 'level-clear' : 'complete';
            heroes.forEach((hr) => { hr.pose = 'celebrate'; });
            sfx.playVictory();
            spawnFx(h.x, h.y + 2.0, 'ui.star', 16, 5.2);
            hudDirty = true;
          }
        });

        if (hudDirty) pushHud();
      } else if (phase === 'level-clear' || phase === 'complete') {
        heroes.forEach((hr) => { hr.pose = 'celebrate'; });
      } else {
        heroes.forEach((hr) => { hr.pose = 'idle'; });
      }

      // Animate sprite burst particles
      for (let i = fxList.length - 1; i >= 0; i--) {
        const fx = fxList[i];
        fx.life += dt;
        fx.vy -= 12 * dt;
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        if (fx.life >= fx.maxLife) fxList.splice(i, 1);
      }

      // === ADAPTIVE CAMERA: Supports 9:16 Portrait & 16:9 Landscape with ZERO stretching or black bars ===
      let midX = heroes[0]?.x ?? 4;
      let midY = heroes[0]?.y ?? 0;
      let spread = 0;
      if (heroes.length > 1) {
        midX = (heroes[0].x + heroes[1].x) * 0.5;
        midY = (heroes[0].y + heroes[1].y) * 0.5;
        spread = Math.hypot(heroes[0].x - heroes[1].x, heroes[0].y - heroes[1].y);
      }
      const targetZoom = spread > 7 ? Math.max(0.72, 1 - (spread - 7) * 0.04) : 1.0;
      camZoom += (targetZoom - camZoom) * Math.min(1, dt * 4);
      const lead = heroes[0]?.facing ?? 1;
      const targetCamX = Math.max(isPortrait ? 3.2 : 6.8, Math.min(lvl.endX + (isPortrait ? 0.5 : 2.0), midX + lead * (isPortrait ? 0.6 : 2.0)));
      const targetCamY = Math.max(1.2, Math.min(3.8, midY + (isPortrait ? 1.8 : 1.5)));
      camX += (targetCamX - camX) * Math.min(1, dt * 4.8);
      camY += (targetCamY - camY) * Math.min(1, dt * 4.0);

      const baseWorldW = isPortrait ? 8.8 : 17.6;
      const baseWorldH = isPortrait ? 14.8 : 9.8;
      const ppu = Math.min(viewW / baseWorldW, viewH / baseWorldH) * camZoom;
      const toSX = (wx: number) => viewW * 0.5 + (wx - camX) * ppu;
      const toSY = (wy: number) => viewH * (isPortrait ? 0.61 : 0.68) - (wy - (camY - 1.5)) * ppu;

      // LAYER 1: Full-bleed Dreamy Rooftop City at Sunset (zero black bars!)
      const bgRatio = imgBg.naturalWidth / imgBg.naturalHeight;
      const bgH = Math.max(viewH, viewW / bgRatio) * 1.05;
      const bgW = bgH * bgRatio;
      const bgOverflow = Math.max(0, bgW - viewW);
      const normX = Math.max(0, Math.min(1, camX / Math.max(1, lvl.endX)));
      ctx.drawImage(imgBg, -bgOverflow * normX, (viewH - bgH) * 0.5, bgW, bgH);

      const envFrames = manifest.atlases.environment.frames;
      const botUiFrames = manifest.atlases.robot_ui.frames;

      // LAYER 2: Behind-player rooftop props (trellises, roof edges, tomato planters)
      for (const pr of lvl.props) {
        if (!pr.behind) continue;
        const fr = envFrames[pr.key];
        if (!fr) continue;
        const sx = toSX(pr.x);
        if (sx < -320 || sx > viewW + 320) continue;
        drawFrameAnchored(imgEnv, fr, sx, toSY(pr.y), 2.85 * pr.scale, ppu);
      }

      // LAYER 3: Rooftop Tile Platforms (exact walkway, platform_left, platform_right, floating_platform, brick_pillar!)
      for (const pl of lvl.platforms) {
        const sx0 = toSX(pl.x0);
        const sx1 = toSX(pl.x1);
        if (sx1 < -200 || sx0 > viewW + 200) continue;
        const sy = toSY(pl.topY);
        const pw = sx1 - sx0;

        if (pl.kind === 'floating') {
          const fr = envFrames.floating_platform;
          const tileH = 1.9 * ppu;
          const scale = tileH / fr.trimH;
          const drawnW = fr.trimW * scale;
          const count = Math.max(1, Math.round(pw / (drawnW * 0.9)));
          const segW = pw / count;
          for (let i = 0; i < count; i++) {
            drawTopAnchored(imgEnv, fr, sx0 + (i + 0.5) * segW, sy - 0.14 * ppu, 1.9, ppu);
          }
        } else {
          // Optional supporting brick pillars descending underneath elevated rooftops
          if (pl.pillar) {
            const pFr = envFrames.brick_pillar;
            for (let pxP = sx0 + 1.4 * ppu; pxP < sx1 - 1.2 * ppu; pxP += 4.2 * ppu) {
              for (let pyP = sy + 1.4 * ppu; pyP < viewH + 2.4 * ppu; pyP += 2.6 * ppu) {
                drawTopAnchored(imgEnv, pFr, pxP, pyP, 2.75, ppu);
              }
            }
          }
          // Left cap, repeated walkway tiles, right cap!
          const lFr = envFrames.platform_left;
          const wFr = envFrames.walkway;
          const rFr = envFrames.platform_right;
          drawTopAnchored(imgEnv, lFr, sx0 + 1.2 * ppu, sy - 0.08 * ppu, 2.4, ppu);
          drawTopAnchored(imgEnv, rFr, sx1 - 1.2 * ppu, sy - 0.08 * ppu, 2.4, ppu);
          const step = 2.6 * ppu;
          for (let tx = sx0 + 2.1 * ppu; tx < sx1 - 1.8 * ppu; tx += step) {
            drawTopAnchored(imgEnv, wFr, tx, sy - 0.06 * ppu, 1.42, ppu);
          }
        }
      }

      // Hanging vines & glowing paper lanterns
      for (const pr of lvl.props) {
        if (pr.behind) continue;
        const fr = envFrames[pr.key];
        if (!fr) continue;
        const sx = toSX(pr.x);
        if (sx < -220 || sx > viewW + 220) continue;
        if (pr.key === 'lantern') {
          ctx.save();
          ctx.translate(sx, toSY(pr.y));
          ctx.rotate(Math.sin(timeSec * 1.9 + pr.x) * 0.06);
          drawTopAnchored(imgEnv, fr, 0, 0, 1.6 * pr.scale, ppu);
          ctx.restore();
        } else {
          drawTopAnchored(imgEnv, fr, sx, toSY(pr.y), 1.9 * pr.scale, ppu);
        }
      }

      // Wooden Crates
      const crateFr = envFrames.wood_crate;
      for (const cr of crates) {
        if (cr.broken) continue;
        const sx = toSX(cr.x);
        if (sx < -120 || sx > viewW + 120) continue;
        drawFrameAnchored(imgEnv, crateFr, sx, toSY(cr.y), 1.02, ppu);
      }

      // Floating Stars & Power Orbs (exact robot_ui atlas frames!)
      for (const pk of pickups) {
        if (pk.taken) continue;
        const sx = toSX(pk.x);
        if (sx < -100 || sx > viewW + 100) continue;
        const bob = Math.sin(timeSec * 3.1 + pk.phase) * 0.14;
        const fr = botUiFrames[pk.kind === 'star' ? 'ui.star' : 'ui.power_orb'];
        const sz = pk.kind === 'star' ? 0.92 : 1.05;
        drawFrameAnchored(imgRobotUi, fr, sx, toSY(pk.y + bob - sz * 0.45), sz, ppu);
      }

      // Friendly Robots (exact robot.idle / walk / stumble / powered_off frames!)
      for (const r of robots) {
        const sx = toSX(r.x);
        if (sx < -160 || sx > viewW + 160) continue;
        const frKey =
          r.state === 'stumble'
            ? 'robot.stumble'
            : r.state === 'powered_off'
            ? 'robot.powered_off'
            : r.state === 'walk'
            ? 'robot.walk'
            : 'robot.idle';
        const fr = botUiFrames[frKey];
        const hop = r.state === 'walk' ? Math.abs(Math.sin(timeSec * 5.2 + r.phase)) * 0.08 : 0;
        drawFrameAnchored(imgRobotUi, fr, sx, toSY(r.y + hop), 1.48, ppu, r.dir === -1);
      }

      // Heroes (EXACT supplied 12-pose transparent PNG atlases with per-pose foot anchor!)
      for (const h of heroes) {
        const atlasImg = h.atlasKey === 'hero_gold' ? imgGold : imgViolet;
        const frames = manifest.atlases[h.atlasKey].frames;
        const fr = frames[h.pose] ?? frames.idle;
        const blink = h.invulnTimer > 0 && Math.floor(h.invulnTimer * 12) % 2 === 0 ? 0.45 : 1;
        // Subtle Power Orb aura using ui.power_orb sprite behind hero (zero basic shapes!)
        if (powerLeft > 0) {
          const orbFr = botUiFrames['ui.power_orb'];
          ctx.save();
          ctx.globalAlpha = 0.34 + Math.sin(timeSec * 9) * 0.1;
          drawFrameAnchored(imgRobotUi, orbFr, toSX(h.x), toSY(h.y - 0.15), 2.55, ppu);
          ctx.restore();
        }
        drawFrameAnchored(atlasImg, fr, toSX(h.x), toSY(h.y), 2.15, ppu, h.facing === -1, blink);
      }

      // Impact & sparkle effects using ui.star / ui.power_orb sprites exclusively!
      for (const fx of fxList) {
        const fr = botUiFrames[fx.key];
        const alpha = Math.max(0, 1 - fx.life / fx.maxLife);
        drawFrameAnchored(imgRobotUi, fr, toSX(fx.x), toSY(fx.y), fx.size * 1.8, ppu, false, alpha);
      }

      // LAYER 4: Transparent Foreground Lanternlit Roofs & Violet Flowers Overlay (1.2× parallax!)
      const fgRatio = imgFg.naturalWidth / imgFg.naturalHeight;
      const fgH = Math.min(viewH * (isPortrait ? 0.24 : 0.32), viewW / fgRatio * 1.25);
      const fgW = fgH * fgRatio;
      const fgSpan = Math.max(fgW, viewW * 1.4);
      const fgShift = -((camX * ppu * 0.32) % fgW);
      for (let fx = fgShift - fgW; fx < viewW + fgSpan; fx += fgW) {
        ctx.drawImage(imgFg, fx, viewH - fgH + fgH * 0.22, fgW, fgH);
      }
    };

    rafId = requestAnimationFrame(tick);

    return {
      unmount: () => {
        disposed = true;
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
        const p1 = frame.players[0];
        if (p1 && p1.hasPose) {
          motionP1.hasPose = true;
          motionP1.moveX = p1.moveX;
          motionP1.jump = p1.jumpHeld;
          motionP1.crouch = p1.crouchHeld;
          if (p1.punchTriggered) motionP1.punch = true;
          if (p1.kickTriggered) motionP1.kick = true;
        } else {
          motionP1.hasPose = false;
        }
        const p2 = frame.players[1];
        if (p2 && p2.hasPose) {
          motionP2.hasPose = true;
          motionP2.moveX = p2.moveX;
          motionP2.jump = p2.jumpHeld;
          motionP2.crouch = p2.crouchHeld;
          if (p2.punchTriggered) motionP2.punch = true;
          if (p2.kickTriggered) motionP2.kick = true;
        } else {
          motionP2.hasPose = false;
        }
      },
    };
  },
};
