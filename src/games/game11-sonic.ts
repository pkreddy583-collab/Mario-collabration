import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SonicHudOverlay,
  type SonicHudState,
  type SonicPhase,
} from '../components/SonicHudOverlay';
import { SoundEffects } from './audio';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

interface SonicPlatform {
  x: number;
  y: number;
  w: number;
  oneWay: boolean;
}

interface GoldRing {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scattered: boolean;
  life: number;
  collected: boolean;
}

interface LoopGate {
  centerX: number;
  baseY: number;
  radius: number;
}

interface BounceSpring {
  mesh: THREE.Group;
  x: number;
  y: number;
}

interface BoostPad {
  x: number;
  y: number;
}

interface BadnikEnemy {
  kind: 'motobug' | 'crab' | 'eggmech';
  mesh: THREE.Group;
  x: number;
  y: number;
  vx: number;
  minX: number;
  maxX: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface RunnerRig {
  root: THREE.Group;
  visual: THREE.Group;
  standingGroup: THREE.Group;
  spinBall: THREE.Mesh;
  lFoot: THREE.Mesh;
  rFoot: THREE.Mesh;
  tailsGroup?: THREE.Group;
  shieldMesh: THREE.Mesh;
}

interface SonicPlayer {
  slot: 0 | 1;
  isTails: boolean;
  rig: RunnerRig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  spinning: boolean;
  dashTimer: number;
  loopActive: boolean;
  loopIndex: number;
  loopAngle: number;
  invuln: number;
  stride: number;
  prevJump: boolean;
  bubbleTimer: number;
}

interface MotionBuf {
  hasPose: boolean;
  moveX: number;
  jumpHeld: boolean;
  fakeRunSpeed: number;
  punchEdge: boolean;
}

const ZONES = [
  {
    name: 'Emerald Coast',
    length: 132,
    skyHex: 0x0284c7,
    grassHex: 0x22c55e,
    dirtHex: 0x92400e,
    bossName: 'Dr. Egg-Mech Mk.I',
    bossHp: 6,
  },
  {
    name: 'Neon Chem Grid',
    length: 146,
    skyHex: 0x1e1b4b,
    grassHex: 0x06b6d4,
    dirtHex: 0x312e81,
    bossName: 'Hyper Chemical Pod',
    bossHp: 8,
  },
  {
    name: 'Egg Sky Fortress',
    length: 160,
    skyHex: 0x2e1065,
    grassHex: 0xf59e0b,
    dirtHex: 0x475569,
    bossName: 'Emperor Egg-Carrier',
    bossHp: 10,
  },
];

const _camGoal = new THREE.Vector3();

function createRunnerRig(isTails: boolean): RunnerRig {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const primaryHex = isTails ? 0xf59e0b : 0x2563eb;
  const bodyMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.38 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.62 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.38 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.2 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });
  const irisMat = new THREE.MeshBasicMaterial({ color: isTails ? 0x0284c7 : 0x16a34a });

  const standingGroup = new THREE.Group();
  visual.add(standingGroup);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.32, 10, 18), bodyMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  standingGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
  belly.scale.set(0.82, 1.15, 0.92);
  belly.position.set(0.11, 0.69, 0);
  standingGroup.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 18), bodyMat);
  head.position.y = 1.24;
  head.castShadow = true;
  standingGroup.add(head);

  // Sculpted peach cheeks & nose cone (+X forward)
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), skinMat);
  muzzle.scale.set(1.05, 0.78, 1.18);
  muzzle.position.set(0.22, 1.14, 0);
  standingGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), blackMat);
  nose.position.set(0.41, 1.18, 0);
  standingGroup.add(nose);

  // Expressive Eyes with white sclera, colored iris, dark pupil & glint
  for (const ez of [-0.09, 0.09]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), whiteMat);
    sclera.scale.set(0.55, 1.32, 0.85);
    sclera.position.set(0.27, 1.29, ez);
    standingGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), irisMat);
    iris.scale.set(0.5, 1.25, 0.8);
    iris.position.set(0.31, 1.28, ez);
    standingGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), blackMat);
    pupil.position.set(0.33, 1.28, ez);
    standingGroup.add(pupil);
  }

  // Sculpted Triangular Ears
  for (const ez of [-0.18, 0.18]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 10), bodyMat);
    ear.position.set(0.0, 1.56, ez);
    ear.rotation.x = ez > 0 ? 0.25 : -0.25;
    standingGroup.add(ear);
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), skinMat);
    innerEar.position.set(0.035, 1.55, ez);
    innerEar.rotation.x = ear.rotation.x;
    standingGroup.add(innerEar);
  }

  // Iconic swept-back quills (-X back)
  for (let i = 0; i < 4; i++) {
    const quill = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.54, 12), bodyMat);
    quill.rotation.z = Math.PI * 0.62 + i * 0.18;
    quill.position.set(-0.29, 1.38 - i * 0.15, 0);
    standingGroup.add(quill);
  }

  let tailsGroup: THREE.Group | undefined;
  if (isTails) {
    tailsGroup = new THREE.Group();
    tailsGroup.position.set(-0.26, 0.62, 0);
    for (let t = 0; t < 2; t++) {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.38, 8, 12), bodyMat);
      tail.rotation.z = Math.PI * 0.5;
      tail.rotation.x = t === 0 ? 0.38 : -0.38;
      tail.position.x = -0.28;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), whiteMat);
      tip.position.x = -0.5;
      tip.position.z = t === 0 ? 0.12 : -0.12;
      tailsGroup.add(tail, tip);
    }
    standingGroup.add(tailsGroup);
  }

  // Articulated Sleeves, Cuff Rings & Big White Gloves
  for (const az of [-0.28, 0.28]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.26, 8, 10), bodyMat);
    arm.rotation.z = 0.45;
    arm.position.set(0.06, 0.72, az);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.035, 8, 12), whiteMat);
    cuff.rotation.y = Math.PI * 0.5;
    cuff.position.set(0.15, 0.64, az);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), whiteMat);
    glove.position.set(0.22, 0.62, az);
    standingGroup.add(arm, cuff, glove);
  }

  // Sculpted Speed Shoes with white strap & gold buckle (+X toes)
  const buildShoe = (sz: number) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 8, 10), bodyMat);
    leg.position.set(0, 0.28, sz);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.035, 8, 12), whiteMat);
    cuff.rotation.x = Math.PI * 0.5;
    cuff.position.set(0.02, -0.08, 0);
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 8, 14), shoeMat);
    shoe.rotation.z = Math.PI * 0.5;
    shoe.position.set(0.08, -0.16, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.21, 0.23), whiteMat);
    stripe.position.set(0.06, -0.15, 0);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), goldMat);
    buckle.position.set(0.06, -0.12, sz > 0 ? 0.12 : -0.12);
    leg.add(cuff, shoe, stripe, buckle);
    standingGroup.add(leg);
    return leg;
  };
  const lFoot = buildShoe(0.14);
  const rFoot = buildShoe(-0.14);

  const spinBall = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.48, 2),
    new THREE.MeshStandardMaterial({
      color: primaryHex,
      emissive: primaryHex,
      emissiveIntensity: 0.45,
      roughness: 0.22,
    })
  );
  spinBall.position.y = 0.52;
  spinBall.visible = false;
  visual.add(spinBall);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.5 })
  );
  shieldMesh.position.y = 0.72;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return { root, visual, standingGroup, spinBall, lFoot, rFoot, tailsGroup, shieldMesh };
}

export const game11Sonic: ArcadeGameModule = {
  meta: {
    id: 'sonic-velocity-25d',
    title: 'Sonic: Turbo Loop 2.5D',
    subtitle: 'Supersonic Loops, Rings & 2P Co-Op',
    genre: '2.5D Speed Platformer',
    players: '1P - 2P Co-Op + Motion',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 2,
    description:
      'Race across 360° 3D Loop-de-Loops, bounce on red Springs, scatter & recover Golden Rings, and smash Badniks with Homing Spin-Dash!',
    controlsSummary: [
      'Fake-Run = Super Speed! · Lean L-R · A/D (P2: Arrows)',
      'Jump / Raise Hand: Curl into Spin-Ball · Space/W (P2: ↑)',
      'Throw Hand / E (P2: Enter): Homing Spin-Dash Attack!',
      'Keep at least 1 Ring to survive enemy hits!',
    ],
    accentColor: 'cyan',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    const sfx = new SoundEffects(callbacks.soundEnabled);

    const rootEl = document.createElement('div');
    rootEl.className = 'relative h-full w-full overflow-hidden bg-sky-900 select-none';
    container.appendChild(rootEl);

    const canvas = document.createElement('canvas');
    canvas.className = 'block h-full w-full';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    rootEl.appendChild(canvas);

    const hudMount = document.createElement('div');
    hudMount.className = 'pointer-events-none absolute inset-0';
    rootEl.appendChild(hudMount);
    const hudRoot: Root = createRoot(hudMount);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(ZONES[0].skyHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 200);
    camera.position.set(0, 4.5, 15.5);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.9);
    sun.position.set(10, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let phase: SonicPhase = 'title';
    let controlMode: ControlMode = callbacks.controlMode;
    let twoPlayer = true;
    let zoneIndex = 0;
    let rings = 0;
    let lives = 5;
    let score = 0;
    let hasShield = false;
    let bannerText: string | null = null;
    let bannerTimer = 0;
    let goalX = 120;

    let platforms: SonicPlatform[] = [];
    let ringObjs: GoldRing[] = [];
    let loops: LoopGate[] = [];
    let springs: BounceSpring[] = [];
    let boostPads: BoostPad[] = [];
    let badniks: BadnikEnemy[] = [];
    let players: SonicPlayer[] = [];

    const ringGeo = new THREE.TorusGeometry(0.32, 0.09, 8, 18);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      metalness: 0.75,
      roughness: 0.2,
    });

    const keys = new Set<string>();
    const touchState = { moveX: 0, jumpHeld: false, spinEdge: false };
    const motion: [MotionBuf, MotionBuf] = [
      { hasPose: false, moveX: 0, jumpHeld: false, fakeRunSpeed: 0, punchEdge: false },
      { hasPose: false, moveX: 0, jumpHeld: false, fakeRunSpeed: 0, punchEdge: false },
    ];

    function setBanner(msg: string, dur = 2.4): void {
      bannerText = msg;
      bannerTimer = dur;
    }

    function clearWorld(): void {
      while (worldGroup.children.length > 0) {
        worldGroup.remove(worldGroup.children[0]);
      }
      platforms = [];
      ringObjs = [];
      loops = [];
      springs = [];
      boostPads = [];
      badniks = [];
      players = [];
    }

    function addGround(x: number, y: number, w: number, h: number, topHex: number, baseHex: number, oneWay = false): void {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 4.2),
        new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.85 })
      );
      base.position.set(x, y - h * 0.5, 0);
      base.receiveShadow = true;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.34, 4.35),
        new THREE.MeshStandardMaterial({ color: topHex, roughness: 0.55 })
      );
      cap.position.set(x, y - 0.14, 0);
      cap.receiveShadow = true;
      worldGroup.add(base, cap);
      platforms.push({ x, y, w, oneWay });
    }

    function spawnRing(x: number, y: number, scattered = false, vx = 0, vy = 0): void {
      const m = new THREE.Mesh(ringGeo, ringMat);
      m.position.set(x, y, 0);
      worldGroup.add(m);
      ringObjs.push({ mesh: m, x, y, vx, vy, scattered, life: scattered ? 6.5 : 999, collected: false });
    }

    function spawnSpring(x: number, y: number): void {
      const g = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.5, 0.2, 12),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5 })
      );
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.18, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      pad.position.y = 0.25;
      g.add(base, pad);
      g.position.set(x, y, 0);
      worldGroup.add(g);
      springs.push({ mesh: g, x, y });
    }

    function spawnLoop(centerX: number, baseY: number): void {
      const radius = 3.8;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.65, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45, metalness: 0.2 })
      );
      arch.position.set(centerX, baseY + radius, -0.4);
      worldGroup.add(arch);

      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.2, 1.8),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      pad.position.set(centerX - radius - 1.4, baseY + 0.08, 0);
      worldGroup.add(pad);
      boostPads.push({ x: centerX - radius - 1.4, y: baseY });

      for (let a = 0; a < 8; a++) {
        const theta = -Math.PI * 0.5 + (a / 8) * Math.PI * 2;
        spawnRing(centerX + Math.cos(theta) * (radius - 0.5), baseY + radius + Math.sin(theta) * (radius - 0.5));
      }
      loops.push({ centerX, baseY, radius });
    }

    function spawnBadnik(kind: BadnikEnemy['kind'], x: number, y: number, span = 4.5, hp = 1): void {
      const g = new THREE.Group();
      if (kind === 'eggmech') {
        const pod = new THREE.Mesh(
          new THREE.SphereGeometry(1.4, 22, 18),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.58, roughness: 0.28 })
        );
        const bumper = new THREE.Mesh(
          new THREE.TorusGeometry(1.42, 0.16, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.35 })
        );
        bumper.rotation.x = Math.PI * 0.5;
        const pilotHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 16, 14),
          new THREE.MeshStandardMaterial({ color: 0xfdba8c, roughness: 0.6 })
        );
        pilotHead.position.set(-0.15, 0.98, 0.25);
        const stache = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.08, 0.44, 6, 10),
          new THREE.MeshStandardMaterial({ color: 0x92400e })
        );
        stache.rotation.z = Math.PI * 0.5;
        stache.position.set(-0.28, 0.88, 0.55);
        const canopy = new THREE.Mesh(
          new THREE.SphereGeometry(0.82, 18, 14),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.1 })
        );
        canopy.position.set(-0.15, 0.92, 0.25);
        g.add(pod, bumper, pilotHead, stache, canopy);
      } else {
        const shell = new THREE.Mesh(
          new THREE.SphereGeometry(0.58, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
          new THREE.MeshStandardMaterial({ color: kind === 'motobug' ? 0xe11d48 : 0xec4899, metalness: 0.3, roughness: 0.3 })
        );
        shell.position.y = 0.52;
        const eyeHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55 })
        );
        eyeHead.position.set(-0.46, 0.58, 0);
        const headlight = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        headlight.position.set(-0.66, 0.62, 0);
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.28, 16),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
        );
        wheel.rotation.x = Math.PI * 0.5;
        wheel.position.y = 0.32;
        g.add(shell, eyeHead, headlight, wheel);
      }
      g.position.set(x, y, 0);
      worldGroup.add(g);
      badniks.push({
        kind,
        mesh: g,
        x,
        y,
        vx: kind === 'eggmech' ? -3.0 : -2.6,
        minX: x - span,
        maxX: x + span,
        hp,
        maxHp: hp,
        hitFlash: 0,
      });
    }

    function buildZone(idx: number): void {
      clearWorld();
      const z = ZONES[idx];
      scene.background = new THREE.Color(z.skyHex);
      goalX = z.length - 8;

      // Ground segments with fun jumps
      addGround(22, 0, 56, 3.0, z.grassHex, z.dirtHex, false);
      addGround(64, 0, 22, 3.0, z.grassHex, z.dirtHex, false);
      addGround(98, 0, 36, 3.0, z.grassHex, z.dirtHex, false);
      addGround(goalX + 2, 0, 26, 3.0, z.grassHex, z.dirtHex, false);

      // Upper sky platforms & Ring arcs
      for (let x = 14; x < goalX - 18; x += 18) {
        addGround(x + 4, 3.6, 7.5, 0.6, z.grassHex, z.dirtHex, true);
        for (let r = -2; r <= 2; r++) {
          spawnRing(x + 4 + r * 1.2, 4.5);
        }
        spawnBadnik(x % 36 === 14 ? 'motobug' : 'crab', x, 0, 3.5, 1);
      }

      spawnSpring(42, 0);
      spawnLoop(28, 0);
      spawnLoop(90, 0);
      spawnSpring(76, 0);

      // Ring rows along ground
      for (let x = 6; x < goalX - 12; x += 6) {
        spawnRing(x, 0.75);
        spawnRing(x + 1.1, 0.75);
      }

      // Boss arena at goalX - 8
      spawnBadnik('eggmech', goalX - 4, 2.2, 6, z.bossHp);

      // Goal signpost
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 3.2, 10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 })
      );
      pole.position.set(goalX, 1.6, 0);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.1, 0.25),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x38bdf8, emissiveIntensity: 0.45 })
      );
      sign.position.set(goalX, 3.1, 0);
      worldGroup.add(pole, sign);

      const slots: Array<0 | 1> = twoPlayer ? [0, 1] : [0];
      for (const s of slots) {
        const rig = createRunnerRig(s === 1);
        rig.root.position.set(2 - s * 1.4, 0.4, s * 0.45);
        worldGroup.add(rig.root);
        players.push({
          slot: s,
          isTails: s === 1,
          rig,
          x: 2 - s * 1.4,
          y: 0.4,
          vx: 0,
          vy: 0,
          facing: 1,
          grounded: true,
          spinning: false,
          dashTimer: 0,
          loopActive: false,
          loopIndex: 0,
          loopAngle: 0,
          invuln: 1.5,
          stride: 0,
          prevJump: false,
          bubbleTimer: 0,
        });
      }

      rings = 5;
      hasShield = false;
      setBanner(`ZONE ${idx + 1}: ${z.name.toUpperCase()} — GRAB RINGS & SPIN-DASH!`, 2.6);
    }

    function scatterOrDamage(p: SonicPlayer): void {
      if (p.invuln > 0) return;
      if (hasShield) {
        hasShield = false;
        p.invuln = 1.6;
        sfx.playHurt();
        setBanner('SHIELD BROKEN — KEEP RUNNING!', 1.8);
        return;
      }
      if (rings > 0) {
        const dropCount = Math.min(12, rings);
        rings = 0;
        for (let i = 0; i < dropCount; i++) {
          const ang = (i / dropCount) * Math.PI * 0.9 + 0.15;
          spawnRing(p.x, p.y + 1.0, true, Math.cos(ang) * (i % 2 === 0 ? 5.5 : -5.5), 7.5 + Math.sin(ang) * 4);
        }
        p.invuln = 2.0;
        p.vy = 7.5;
        p.vx = -p.facing * 5.0;
        sfx.playHurt();
        setBanner('RINGS SCATTERED — GRAB THEM BACK!', 2.0);
        return;
      }

      lives = Math.max(0, lives - 1);
      sfx.playHurt();
      if (lives <= 0) {
        phase = 'gameover';
        pushHud();
      } else {
        p.y = 4.5;
        p.vy = 0;
        p.vx = 0;
        p.invuln = 2.2;
        rings = 3;
      }
    }

    function triggerSpinDash(p: SonicPlayer): void {
      p.spinning = true;
      p.dashTimer = 0.55;
      // Homing lock toward nearby badnik ahead
      const target = badniks.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < 7.5);
      if (target) {
        const dx = target.x - p.x;
        const dy = target.y + 0.5 - p.y;
        const len = Math.hypot(dx, dy) || 1;
        p.vx = (dx / len) * 18;
        p.vy = (dy / len) * 14;
        p.facing = dx >= 0 ? 1 : -1;
      } else {
        p.vx = p.facing * 18.5;
      }
      sfx.playShakeBreak();
    }

    function stepGame(dt: number): void {
      if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0) bannerText = null;
      }

      const lead = players[0];

      for (const p of players) {
        if (p.invuln > 0) p.invuln -= dt;
        if (p.dashTimer > 0) p.dashTimer -= dt;

        // Handle 360° Loop-de-Loop traversal
        if (p.loopActive) {
          const gate = loops[p.loopIndex];
          p.loopAngle += dt * 4.6;
          p.spinning = true;
          p.x = gate.centerX + Math.cos(p.loopAngle) * (gate.radius - 0.55);
          p.y = gate.baseY + gate.radius + Math.sin(p.loopAngle) * (gate.radius - 0.55);
          p.rig.root.position.set(p.x, p.y, 0);
          p.rig.standingGroup.visible = false;
          p.rig.spinBall.visible = true;
          p.rig.spinBall.rotation.z -= dt * 22;
          if (p.loopAngle >= Math.PI * 1.5) {
            p.loopActive = false;
            p.y = gate.baseY;
            p.vx = 16.5;
            p.vy = 0;
            p.grounded = true;
            score += 300;
            setBanner('360° LOOP BOOST! +300', 1.6);
          }
          continue;
        }

        const m = motion[p.slot];
        let moveX = 0;
        let jumpPressed = false;
        let spinEdge = false;

        if (p.slot === 0) {
          if (keys.has('KeyA')) moveX -= 1;
          if (keys.has('KeyD')) moveX += 1;
          if (keys.has('Space') || keys.has('KeyW')) jumpPressed = true;
          if (keys.has('KeyE') || keys.has('KeyF')) {
            if (p.dashTimer <= 0) spinEdge = true;
          }
          moveX += touchState.moveX;
          if (touchState.jumpHeld) jumpPressed = true;
          if (touchState.spinEdge) spinEdge = true;
        } else {
          if (keys.has('ArrowLeft')) moveX -= 1;
          if (keys.has('ArrowRight')) moveX += 1;
          if (keys.has('ArrowUp')) jumpPressed = true;
          if (keys.has('Enter')) {
            if (p.dashTimer <= 0) spinEdge = true;
          }
        }

        if (controlMode === 'camera' && m.hasPose) {
          if (Math.abs(m.moveX) > 0.14) moveX = THREE.MathUtils.clamp(m.moveX * 1.4, -1, 1);
          if (m.fakeRunSpeed > 0.25 && Math.abs(moveX) < 0.2) moveX = p.facing * 1.25;
          if (m.jumpHeld) jumpPressed = true;
          if (m.punchEdge) {
            spinEdge = true;
            m.punchEdge = false;
          }
        } else if (p.slot === 1 && !m.hasPose && !keys.has('ArrowLeft') && !keys.has('ArrowRight')) {
          const dx = lead.x - 1.5 - p.x;
          if (Math.abs(dx) > 1.2) moveX = Math.sign(dx) * 0.95;
          if (lead.y > p.y + 1.5 && p.grounded) jumpPressed = true;
        }

        if (spinEdge) triggerSpinDash(p);

        const maxSpeed = m.fakeRunSpeed > 0.35 ? 16.5 : 13.5;
        if (Math.abs(moveX) > 0.12) {
          p.facing = moveX > 0 ? 1 : -1;
          p.vx = THREE.MathUtils.lerp(p.vx, moveX * maxSpeed, dt * 6.5);
        } else if (p.dashTimer <= 0) {
          p.vx = THREE.MathUtils.lerp(p.vx, 0, dt * 5.0);
        }

        if (jumpPressed && !p.prevJump && p.grounded) {
          p.vy = 13.8;
          p.grounded = false;
          p.spinning = true;
          sfx.playJump();
        }
        p.prevJump = jumpPressed;

        const prevY = p.y;
        p.vy -= 28 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.x = Math.max(-2, p.x);

        p.grounded = false;
        if (p.vy <= 0) {
          for (const plat of platforms) {
            if (Math.abs(p.x - plat.x) <= plat.w * 0.5 + 0.3) {
              if (prevY >= plat.y - 0.18 && p.y <= plat.y + 0.08) {
                p.y = plat.y;
                p.vy = 0;
                p.grounded = true;
                if (p.dashTimer <= 0) p.spinning = false;
                break;
              }
            }
          }
        }

        // Loop trigger
        for (let li = 0; li < loops.length; li++) {
          const g = loops[li];
          if (Math.abs(p.x - (g.centerX - g.radius - 1.2)) < 1.1 && Math.abs(p.y - g.baseY) < 1.2 && p.vx > 4.5) {
            p.loopActive = true;
            p.loopIndex = li;
            p.loopAngle = -Math.PI * 0.5;
            sfx.playMushroomBounce();
            break;
          }
        }

        // Springs
        for (const sp of springs) {
          if (Math.hypot(p.x - sp.x, p.y - sp.y) < 1.0 && p.vy <= 0.5) {
            p.vy = 18.5;
            p.grounded = false;
            p.spinning = true;
            sfx.playMushroomBounce();
          }
        }

        // Pit safety
        if (p.y < -5) {
          scatterOrDamage(p);
          p.x = Math.max(2, p.x - 4);
          p.y = 4.5;
          p.vy = 0;
        }

        // Goal check (only once Egg-Mech defeated or passed goal post)
        const bossAlive = badniks.some((b) => b.kind === 'eggmech');
        if (p.x >= goalX && !bossAlive && phase === 'playing') {
          score += rings * 100 + 1500;
          sfx.playVictory();
          phase = 'victory';
          pushHud();
        }

        // Visual rig update
        p.rig.root.position.set(p.x, p.y, p.slot * 0.35);
        p.rig.visual.rotation.y = p.facing > 0 ? 0 : Math.PI;
        p.rig.root.visible = p.invuln <= 0 || Math.floor(p.invuln * 14) % 2 === 0;
        const showBall = p.spinning || p.dashTimer > 0;
        p.rig.standingGroup.visible = !showBall;
        p.rig.spinBall.visible = showBall;
        p.rig.shieldMesh.visible = hasShield;
        if (showBall) {
          p.rig.spinBall.rotation.z -= dt * 22;
        } else if (Math.abs(p.vx) > 0.6 && p.grounded) {
          p.stride += dt * (8 + Math.abs(p.vx) * 1.1);
          p.rig.lFoot.position.x = Math.sin(p.stride) * 0.28;
          p.rig.rFoot.position.x = -Math.sin(p.stride) * 0.28;
        }
        if (p.rig.tailsGroup) {
          p.rig.tailsGroup.rotation.x += dt * 16;
        }
      }
      touchState.spinEdge = false;

      // Update rings
      for (let i = ringObjs.length - 1; i >= 0; i--) {
        const r = ringObjs[i];
        r.mesh.rotation.y += dt * 4.5;
        if (r.scattered) {
          r.life -= dt;
          r.vy -= 22 * dt;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          if (r.y < 0.4) {
            r.y = 0.4;
            r.vy = Math.abs(r.vy) * 0.68;
          }
          r.mesh.position.set(r.x, r.y, 0);
          r.mesh.visible = r.life > 1.5 || Math.floor(r.life * 14) % 2 === 0;
          if (r.life <= 0) {
            worldGroup.remove(r.mesh);
            ringObjs.splice(i, 1);
            continue;
          }
        }
        for (const p of players) {
          if (Math.hypot(p.x - r.x, p.y + 0.6 - r.y) < 1.05) {
            rings += 1;
            score += 50;
            if (rings % 100 === 0) lives += 1;
            sfx.playLumPickup(rings);
            worldGroup.remove(r.mesh);
            ringObjs.splice(i, 1);
            break;
          }
        }
      }

      // Update Badniks & Boss
      for (let i = badniks.length - 1; i >= 0; i--) {
        const b = badniks[i];
        if (b.hitFlash > 0) b.hitFlash -= dt;
        b.x += b.vx * dt;
        if (b.x < b.minX) {
          b.x = b.minX;
          b.vx = Math.abs(b.vx);
        } else if (b.x > b.maxX) {
          b.x = b.maxX;
          b.vx = -Math.abs(b.vx);
        }
        if (b.kind === 'eggmech') {
          b.y = 2.0 + Math.sin(performance.now() * 0.003) * 1.1;
        }
        b.mesh.position.set(b.x, b.y, 0);

        for (const p of players) {
          const hitDist = b.kind === 'eggmech' ? 1.5 : 0.95;
          if (Math.hypot(p.x - b.x, p.y + 0.5 - (b.y + 0.5)) < hitDist) {
            if (p.spinning || p.dashTimer > 0 || p.vy < -1.0) {
              b.hp -= 1;
              b.hitFlash = 0.14;
              p.vy = 10.2;
              p.vx = -p.facing * 4.5;
              if (b.hp <= 0) {
                score += b.kind === 'eggmech' ? 3000 : 250;
                sfx.playEnemyHit(true);
                worldGroup.remove(b.mesh);
                badniks.splice(i, 1);
                if (b.kind === 'eggmech') {
                  setBanner('DR. EGG-MECH SMASHED — HIT THE GOAL SIGNPOST!', 3.0);
                }
              } else {
                sfx.playEnemyHit(false);
              }
              break;
            } else {
              scatterOrDamage(p);
            }
          }
        }
      }
    }

    function updateCameraAndFov(): void {
      const w = rootEl.clientWidth || 800;
      const h = rootEl.clientHeight || 500;
      const aspect = w / Math.max(1, h);
      camera.fov = aspect < 1.05 ? 58 : aspect > 2.55 ? 40 : aspect > 2.0 ? 43 : 46;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      const lead = players[0];
      if (!lead) return;
      const partner = players[1];
      const focusX = partner ? (lead.x + partner.x) * 0.5 : lead.x;
      const spreadX = partner ? Math.abs(lead.x - partner.x) : 0;
      const baseZ = aspect < 1.05 ? 19.5 : aspect > 2.55 ? 11.2 : aspect > 2.15 ? 12.4 : 15.0;

      _camGoal.set(
        Math.max(4, focusX + 2.6),
        Math.max(aspect > 2.3 ? 3.0 : 3.6, lead.y * 0.55 + (aspect > 2.3 ? 2.6 : 3.2)),
        baseZ + Math.min(7.5, spreadX * 0.55)
      );
      camera.position.lerp(_camGoal, 0.14);
      camera.lookAt(camera.position.x, camera.position.y - 0.7, 0);

      // Keep both P1 & P2 strictly inside the same screen
      if (partner && !partner.loopActive) {
        const halfVisW =
          Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * camera.position.z;
        const leftBound = camera.position.x - halfVisW + 1.0;
        const rightBound = camera.position.x + halfVisW - 1.0;
        for (const p of players) {
          p.x = THREE.MathUtils.clamp(p.x, leftBound, rightBound);
          p.rig.root.position.x = p.x;
        }
      }
    }

    function pushHud(): void {
      const lead = players[0];
      const z = ZONES[zoneIndex];
      const boss = badniks.find((b) => b.kind === 'eggmech');
      const speedMph = lead ? Math.min(240, Math.round(Math.hypot(lead.vx, lead.vy) * 11)) : 0;
      const state: SonicHudState = {
        phase,
        controlMode,
        twoPlayer,
        zoneIndex,
        zoneCount: ZONES.length,
        zoneName: z.name,
        rings,
        lives,
        score,
        speedMph,
        hasShield,
        progressPct: Math.min(100, Math.round(((lead?.x ?? 0) / Math.max(1, goalX)) * 100)),
        bossActive: Boolean(boss && lead && lead.x > goalX - 24),
        bossName: z.bossName,
        bossHp: boss ? boss.hp : 0,
        bossMaxHp: z.bossHp,
        bannerText,
      };
      hudRoot.render(
        React.createElement(SonicHudOverlay, {
          hud: state,
          onStart: () => {
            sfx.unlock();
            lives = 5;
            score = 0;
            phase = 'playing';
            buildZone(zoneIndex);
            pushHud();
          },
          onTogglePause: () => {
            phase = phase === 'playing' ? 'paused' : 'playing';
            pushHud();
          },
          onRestart: () => {
            sfx.unlock();
            lives = 5;
            score = 0;
            phase = 'playing';
            buildZone(zoneIndex);
            pushHud();
          },
          onNextZone: () => {
            zoneIndex = (zoneIndex + 1) % ZONES.length;
            phase = 'playing';
            buildZone(zoneIndex);
            pushHud();
          },
          onSelectZone: (idx) => {
            zoneIndex = idx;
            buildZone(zoneIndex);
            pushHud();
          },
          onToggleTwoPlayer: (two) => {
            twoPlayer = two;
            buildZone(zoneIndex);
            pushHud();
          },
          onControlModeChange: (mode) => {
            controlMode = mode;
            callbacks.onRequestControlModeChange(mode);
            pushHud();
          },
          onTouchMove: (x) => {
            touchState.moveX = x;
          },
          onTouchJumpChange: (pressed) => {
            touchState.jumpHeld = pressed;
          },
          onTouchSpinDash: () => {
            touchState.spinEdge = true;
          },
          onExitToLobby: () => callbacks.onExitToLobby(),
        })
      );
    }

    function onKeyDown(e: KeyboardEvent): void {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      keys.add(e.code);
      if (e.code === 'Escape' && (phase === 'playing' || phase === 'paused')) {
        phase = phase === 'playing' ? 'paused' : 'playing';
        pushHud();
      }
    }

    function onKeyUp(e: KeyboardEvent): void {
      keys.delete(e.code);
    }

    function onResize(): void {
      const w = Math.max(1, rootEl.clientWidth || window.innerWidth || 800);
      const h = Math.max(1, rootEl.clientHeight || window.innerHeight || 500);
      renderer.setSize(w, h, false);
    }
    const onOrientationResize = () => {
      onResize();
      window.setTimeout(onResize, 120);
      window.setTimeout(onResize, 320);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationResize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(rootEl);

    onResize();
    requestAnimationFrame(onResize);
    buildZone(0);
    pushHud();

    let hudAcc = 0;
    function animate(now: number): void {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (phase === 'playing') {
        stepGame(dt);
        hudAcc += dt;
        if (hudAcc > 0.12) {
          hudAcc = 0;
          pushHud();
        }
      }
      updateCameraAndFov();
      renderer.render(scene, camera);
    }
    rafId = requestAnimationFrame(animate);

    return {
      unmount() {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onOrientationResize);
        resizeObserver?.disconnect();
        clearWorld();
        ringGeo.dispose();
        ringMat.dispose();
        envTarget.dispose();
        renderer.dispose();
        window.setTimeout(() => {
          try {
            hudRoot.unmount();
          } catch {
            // Safe ignore
          }
        }, 0);
        rootEl.remove();
      },
      setSoundEnabled(enabled: boolean) {
        sfx.setEnabled(enabled);
      },
      setControlMode(mode: ControlMode) {
        controlMode = mode;
        pushHud();
      },
      applyMotionInput(frame: MotionInputFrame) {
        for (let i = 0; i < 2; i++) {
          const src = frame.players[i] ?? (i === 0 ? frame : undefined);
          const dst = motion[i];
          if (!src || !src.hasPose) {
            dst.hasPose = false;
            continue;
          }
          dst.hasPose = true;
          dst.moveX = src.moveX;
          dst.jumpHeld = src.jumpHeld;
          dst.fakeRunSpeed = src.fakeRunSpeed ?? 0;
          if (src.punchTriggered) dst.punchEdge = true;
        }
      },
    };
  },
};
