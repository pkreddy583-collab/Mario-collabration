import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Contra4pHudOverlay,
  type Contra4pHudState,
  type ContraPhase,
  type ContraPlayerHud,
  type ContraWeapon,
} from '../components/Contra4pHudOverlay';
import { SoundEffects } from './audio';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

interface ContraPlatform {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  w: number;
  oneWay: boolean;
}

interface ContraEnemy {
  id: number;
  kind: 'runner' | 'sniper' | 'turret' | 'boulder' | 'boss';
  mesh: THREE.Group;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  fireTimer: number;
  hitFlash: number;
}

interface WeaponPod {
  mesh: THREE.Group;
  weapon: ContraWeapon | 'barrier';
  x: number;
  y: number;
  vx: number;
  opened: boolean;
  bobPhase: number;
}

interface ContraBullet {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  piercing: boolean;
  fromPlayer: boolean;
  life: number;
  hitIds: Set<number>;
}

interface CommandoRig {
  root: THREE.Group;
  visual: THREE.Group;
  torso: THREE.Group;
  gunPivot: THREE.Group;
  muzzle: THREE.Mesh;
  lLeg: THREE.Mesh;
  rLeg: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  chuteMesh: THREE.Mesh;
}

interface CommandoPlayer {
  slot: 1 | 2 | 3 | 4;
  label: string;
  colorHex: number;
  colorCss: string;
  rig: CommandoRig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  aimY: -1 | 0 | 1;
  grounded: boolean;
  crouching: boolean;
  lives: number;
  alive: boolean;
  reviveTimer: number;
  invuln: number;
  shieldTimer: number;
  weapon: ContraWeapon;
  fireCooldown: number;
  muzzleTimer: number;
  stride: number;
  prevJump: boolean;
}

interface SlotMotion {
  hasPose: boolean;
  moveX: number;
  moveY: number;
  aimDirX: -1 | 0 | 1;
  jumpHeld: boolean;
  crouchHeld: boolean;
  fireHeld: boolean;
  punchEdge: boolean;
}

const SQUAD_COLORS: Array<{ slot: 1 | 2 | 3 | 4; label: string; hex: number; css: string }> = [
  { slot: 1, label: 'P1', hex: 0x22d3ee, css: '#22d3ee' },
  { slot: 2, label: 'P2', hex: 0xf43f5e, css: '#f43f5e' },
  { slot: 3, label: 'P3', hex: 0x34d399, css: '#34d399' },
  { slot: 4, label: 'P4', hex: 0xfbbf24, css: '#fbbf24' },
];

const STAGES = [
  {
    name: 'Jungle Beach',
    vertical: false,
    length: 112,
    skyHex: 0x0b1e36,
    groundHex: 0x1e3a2b,
    bossName: 'Steel Defense Wall',
    bossHp: 64,
  },
  {
    name: 'Waterfall Ascent',
    vertical: true,
    length: 64,
    skyHex: 0x062033,
    groundHex: 0x1e293b,
    bossName: 'Waterfall Guardian Pod',
    bossHp: 72,
  },
  {
    name: 'Red Falcon Core',
    vertical: false,
    length: 120,
    skyHex: 0x1f0a1d,
    groundHex: 0x291829,
    bossName: 'Alien Emperor Heart',
    bossHp: 90,
  },
];

const _camTarget = new THREE.Vector3();

function createCommandoRig(colorHex: number): CommandoRig {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const armorMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38, metalness: 0.28 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58, metalness: 0.22 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba8c, roughness: 0.62 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.82 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const torso = new THREE.Group();
  torso.position.y = 0.78;
  visual.add(torso);

  // Muscular tactical torso & armored chest plate (+X forward)
  const core = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.34, 10, 18), vestMat);
  core.scale.set(0.95, 1.0, 1.15);
  core.castShadow = true;
  torso.add(core);

  const chestArmor = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), armorMat);
  chestArmor.scale.set(0.75, 0.92, 1.08);
  chestArmor.position.set(0.08, 0.08, 0);
  torso.add(chestArmor);

  // Utility ammo belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.09, 16), vestMat);
  belt.position.y = -0.2;
  torso.add(belt);
  const buckle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7 }));
  buckle.position.set(0.25, -0.2, 0);
  torso.add(buckle);

  // Sculpted shoulder pauldrons
  for (const sz of [-0.3, 0.3]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), armorMat);
    pad.position.set(0, 0.2, sz);
    torso.add(pad);
  }

  // Sculpted Head facing +X
  const head = new THREE.Group();
  head.position.y = 0.54;
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 16), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
  hairCap.position.y = 0.03;
  hairCap.rotation.z = 0.16;
  head.add(hairCap);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skinMat);
  nose.position.set(0.25, -0.02, 0);
  head.add(nose);

  for (const ez of [-0.085, 0.085]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), scleraMat);
    sclera.scale.set(0.65, 1.0, 0.9);
    sclera.position.set(0.22, 0.04, ez);
    head.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), irisMat);
    pupil.position.set(0.245, 0.04, ez);
    head.add(pupil);
  }

  const bandanaMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.3, roughness: 0.45 });
  const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.085, 18), bandanaMat);
  headband.position.y = 0.09;
  head.add(headband);

  // Flowing bandana ribbons sweeping back (-X)
  for (const rz of [-0.05, 0.05]) {
    const ribbon = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.26, 6, 8), bandanaMat);
    ribbon.rotation.z = Math.PI * 0.38;
    ribbon.position.set(-0.31, 0.05, rz);
    head.add(ribbon);
  }

  // Articulated Arms & Detailed Multi-Part Assault Rifle
  const lArm = new THREE.Group();
  lArm.position.set(0.08, 0.14, -0.28);
  torso.add(lArm);
  const lBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 8, 12), skinMat);
  lBicep.rotation.z = -Math.PI * 0.35;
  lBicep.position.set(0.14, -0.08, 0.08);
  lArm.add(lBicep);

  const gunPivot = new THREE.Group();
  gunPivot.position.set(0.16, 0.06, 0.22);
  torso.add(gunPivot);

  const rBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 8, 12), skinMat);
  rBicep.rotation.z = -Math.PI * 0.38;
  rBicep.position.set(-0.04, -0.06, 0.04);
  gunPivot.add(rBicep);

  const stock = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 10), gunMat);
  stock.rotation.z = Math.PI * 0.5;
  stock.position.x = 0.05;
  const receiver = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 8, 12), gunMat);
  receiver.rotation.z = Math.PI * 0.5;
  receiver.position.x = 0.32;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.42, 10), chromeMat);
  barrel.rotation.z = Math.PI * 0.5;
  barrel.position.set(0.62, 0.03, 0);
  const mag = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 6, 8), chromeMat);
  mag.position.set(0.32, -0.14, 0);
  gunPivot.add(stock, receiver, barrel, mag);

  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  muzzle.position.set(0.86, 0.03, 0);
  muzzle.visible = false;
  gunPivot.add(muzzle);

  // Articulated Sculpted Legs + Capsule Combat Boots (+X toes)
  const makeLeg = (sz: number) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 8, 12), pantsMat);
    leg.position.set(0, 0.28, sz);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 8, 12), bootMat);
    boot.rotation.z = Math.PI * 0.5;
    boot.position.set(0.05, -0.18, 0);
    leg.add(boot);
    visual.add(leg);
    return leg;
  };
  const lLeg = makeLeg(-0.15);
  const rLeg = makeLeg(0.15);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.88, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.45 })
  );
  shieldMesh.position.y = 0.82;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  const chuteMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55, side: THREE.DoubleSide })
  );
  chuteMesh.position.y = 2.05;
  chuteMesh.visible = false;
  root.add(chuteMesh);

  return { root, visual, torso, gunPivot, muzzle, lLeg, rLeg, shieldMesh, chuteMesh };
}

export const game10Contra4p: ArcadeGameModule = {
  meta: {
    id: 'contra-squad-4p',
    title: 'Contra Squad: 4P Force',
    subtitle: '1P–4P Simultaneous Co-Op Run & Gun',
    genre: '4P Arcade Shooter',
    players: '1P - 4P Co-Op + Motion',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 4,
    description:
      'Up to 4 players battle side by side with [S] 5-Way Spread, [L] Piercing Laser, [M] Rapid MG, [F] Fire Wave, and Waterfall vertical climb!',
    controlsSummary: [
      'P1: WASD + Space + E/F · P2: Arrows + Enter',
      'Camera (4P): Fake-Run / Lean L-R · Jump',
      'Throw Hand / Jab: Auto-Fire Weapon!',
      'Shoot Flying Pods: [S] Spread [L] Laser [M] MG [F] Fire',
    ],
    accentColor: 'rose',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    const sfx = new SoundEffects(callbacks.soundEnabled);

    const rootEl = document.createElement('div');
    rootEl.className = 'relative h-full w-full overflow-hidden bg-slate-950 select-none';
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
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(STAGES[0].skyHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 180);
    camera.position.set(0, 4.5, 16);

    const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.9);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sun.position.set(8, 16, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let phase: ContraPhase = 'title';
    let controlMode: ControlMode = callbacks.controlMode;
    let playerCount: 1 | 2 | 3 | 4 = 4;
    let stageIndex = 0;
    let score = 0;
    let bannerText: string | null = null;
    let bannerTimer = 0;
    let nextId = 1;
    let podSpawnTimer = 4.0;

    let platforms: ContraPlatform[] = [];
    let enemies: ContraEnemy[] = [];
    let pods: WeaponPod[] = [];
    let bullets: ContraBullet[] = [];
    let players: CommandoPlayer[] = [];

    const keys = new Set<string>();
    const touchState = { moveX: 0, moveY: 0, jumpHeld: false, fireHeld: false, burstEdge: false };
    const motionSlots: SlotMotion[] = Array.from({ length: 4 }, () => ({
      hasPose: false,
      moveX: 0,
      moveY: 0,
      aimDirX: 0,
      jumpHeld: false,
      crouchHeld: false,
      fireHeld: false,
      punchEdge: false,
    }));

    function setBanner(msg: string, dur = 2.6): void {
      bannerText = msg;
      bannerTimer = dur;
    }

    function clearWorld(): void {
      while (worldGroup.children.length > 0) {
        worldGroup.remove(worldGroup.children[0]);
      }
      platforms = [];
      enemies = [];
      pods = [];
      bullets = [];
      players = [];
    }

    function addPlatform(x: number, y: number, w: number, h: number, colorHex: number, oneWay = true): void {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 3.6),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.72, metalness: 0.18 })
      );
      mesh.position.set(x, y - h * 0.5, 0);
      mesh.receiveShadow = true;
      worldGroup.add(mesh);
      platforms.push({ mesh, x, y, w, oneWay });
    }

    function spawnEnemy(kind: ContraEnemy['kind'], x: number, y: number, hp = 2): void {
      const g = new THREE.Group();
      const bodyHex =
        kind === 'boss' ? 0xdc2626 : kind === 'turret' ? 0x64748b : kind === 'sniper' ? 0xa855f7 : 0xef4444;
      if (kind === 'boss') {
        const chassis = new THREE.Mesh(
          new THREE.CapsuleGeometry(1.55, 1.4, 12, 20),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.28 })
        );
        const coreArmor = new THREE.Mesh(
          new THREE.TorusGeometry(1.3, 0.22, 12, 24),
          new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 })
        );
        coreArmor.position.z = 0.85;
        const heart = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 20, 16),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.9, roughness: 0.2 })
        );
        heart.position.set(-0.25, 0.15, 1.15);
        for (const cy of [-0.7, 0.85]) {
          const cannon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.34, 1.7, 14),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75 })
          );
          cannon.rotation.z = Math.PI * 0.5;
          cannon.position.set(-1.65, cy, 0.35);
          g.add(cannon);
        }
        g.add(chassis, coreArmor, heart);
      } else if (kind === 'turret') {
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 18, 14),
          new THREE.MeshStandardMaterial({ color: bodyHex, metalness: 0.6, roughness: 0.3 })
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.62, 0.1, 10, 20),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 })
        );
        ring.rotation.x = Math.PI * 0.5;
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e })
        );
        eye.position.set(-0.5, 0.12, 0.2);
        g.add(dome, ring, eye);
      } else if (kind === 'boulder') {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.65, 1),
          new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 })
        );
        g.add(rock);
      } else {
        const torso = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.24, 0.36, 8, 14),
          new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.52 })
        );
        torso.position.y = 0.68;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 16, 14),
          new THREE.MeshStandardMaterial({ color: 0xfdba8c, roughness: 0.65 })
        );
        head.position.y = 1.12;
        const helm = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.4 })
        );
        helm.position.y = 1.15;
        const visor = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.055, 0.18, 6, 8),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e })
        );
        visor.rotation.x = Math.PI * 0.5;
        visor.position.set(-0.22, 1.12, 0);
        const legL = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.09, 0.24, 6, 10),
          new THREE.MeshStandardMaterial({ color: 0x0f172a })
        );
        legL.position.set(0, 0.22, -0.13);
        const legR = legL.clone();
        legR.position.z = 0.13;
        g.add(torso, head, helm, visor, legL, legR);
      }
      g.position.set(x, y, 0);
      worldGroup.add(g);
      enemies.push({
        id: nextId++,
        kind,
        mesh: g,
        x,
        y,
        vx: kind === 'runner' ? -2.8 : 0,
        vy: kind === 'boulder' ? -4.4 : 0,
        hp,
        maxHp: hp,
        fireTimer: 0.8 + Math.random() * 1.4,
        hitFlash: 0,
      });
    }

    function spawnWeaponPod(x: number, y: number): void {
      const pool: Array<ContraWeapon | 'barrier'> = ['spread', 'laser', 'machine', 'fire', 'barrier'];
      const weapon = pool[Math.floor(Math.random() * pool.length)];
      const badgeColor =
        weapon === 'spread'
          ? 0xf43f5e
          : weapon === 'laser'
          ? 0x22d3ee
          : weapon === 'machine'
          ? 0xfbbf24
          : weapon === 'fire'
          ? 0xf97316
          : 0x38bdf8;
      const g = new THREE.Group();
      const shell = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: badgeColor,
          emissive: badgeColor,
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      );
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.16, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 })
      );
      g.add(shell, wing);
      g.position.set(x, y, 0);
      worldGroup.add(g);
      pods.push({ mesh: g, weapon, x, y, vx: -2.4, opened: false, bobPhase: Math.random() * 6.2 });
    }

    function buildStage(idx: number): void {
      clearWorld();
      const st = STAGES[idx];
      scene.background = new THREE.Color(st.skyHex);

      if (st.vertical) {
        // Panoramic Horizontal-Wide Waterfall Ascent Stage
        const backdrop = new THREE.Mesh(
          new THREE.PlaneGeometry(150, st.length + 36),
          new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.55 })
        );
        backdrop.position.set(0, st.length * 0.5, -5.5);
        worldGroup.add(backdrop);

        // Twin flanking canyon cliffs + triple waterfall streams across horizontal view
        for (const wx of [-12, 0, 12]) {
          const stream = new THREE.Mesh(
            new THREE.PlaneGeometry(wx === 0 ? 6.5 : 3.8, st.length + 28),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: wx === 0 ? 0.3 : 0.2 })
          );
          stream.position.set(wx, st.length * 0.5, -3.2);
          worldGroup.add(stream);
        }

        addPlatform(0, 0, 32, 1.4, st.groundHex, false);
        for (let f = 1; f <= 16; f++) {
          const y = f * 3.6;
          if (f % 2 === 1) {
            addPlatform(-7.5, y, 7.6, 0.55, 0x475569, true);
            addPlatform(7.5, y + 1.3, 7.6, 0.55, 0x475569, true);
          } else {
            addPlatform(0, y, 12.5, 0.55, 0x334155, true);
          }
          if (f % 2 === 0 && f < 15) {
            spawnEnemy('turret', f % 4 === 0 ? -7.5 : 7.5, y + 0.45, 3 + idx);
          }
          if (f % 3 === 0 && f < 15) {
            spawnEnemy('sniper', 0, y + 0.1, 2);
          }
        }
        addPlatform(0, st.length - 4, 24, 1.0, 0x334155, false);
        spawnEnemy('boss', 0, st.length - 2.0, st.bossHp);
      } else {
        // Horizontal Run & Gun Stage + Panoramic Backdrop Scenery
        const bgHillMat = new THREE.MeshStandardMaterial({
          color: idx === 0 ? 0x064e3b : 0x3b0764,
          roughness: 0.9,
        });
        for (let hx = -18; hx <= st.length + 28; hx += 16) {
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(11, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
            bgHillMat
          );
          dome.scale.set(1.4, 0.72, 0.5);
          dome.position.set(hx, -0.5, -14 - (Math.abs(hx) % 5));
          worldGroup.add(dome);
        }
        addPlatform(st.length * 0.5 - 6, 0, st.length + 34, 2.0, st.groundHex, false);
        for (let x = 10; x < st.length - 10; x += 9) {
          const tier = (x / 9) % 2 === 0 ? 2.8 : 4.8;
          addPlatform(x, tier, 5.8, 0.55, 0x475569, true);
          if (x % 18 === 1) {
            spawnEnemy('turret', x, tier + 0.45, 3 + idx);
          } else {
            spawnEnemy('sniper', x, tier + 0.1, 2 + idx);
          }
          if (x % 14 < 7) {
            spawnEnemy('runner', x + 4.5, 0.1, 1 + Math.floor(idx / 2));
          }
        }
        spawnWeaponPod(18, 5.2);
        spawnWeaponPod(48, 5.5);
        spawnWeaponPod(80, 5.4);
        spawnEnemy('boss', st.length - 3, 2.1, st.bossHp);
      }

      // Spawn 1..4 Commandos
      for (let i = 0; i < playerCount; i++) {
        const meta = SQUAD_COLORS[i];
        const rig = createCommandoRig(meta.hex);
        const startX = st.vertical ? -3.0 + i * 2.0 : 1.5 + i * 1.3;
        rig.root.position.set(startX, 0.2, 0);
        worldGroup.add(rig.root);
        players.push({
          slot: meta.slot,
          label: meta.label,
          colorHex: meta.hex,
          colorCss: meta.css,
          rig,
          x: startX,
          y: 0.2,
          vx: 0,
          vy: 0,
          facing: 1,
          aimY: 0,
          grounded: true,
          crouching: false,
          lives: 5,
          alive: true,
          reviveTimer: 0,
          invuln: 2.0,
          shieldTimer: 0,
          weapon: 'rifle',
          fireCooldown: 0,
          muzzleTimer: 0,
          stride: 0,
          prevJump: false,
        });
      }

      podSpawnTimer = 4.5;
      score = phase === 'title' ? 0 : score;
      setBanner(`STAGE ${idx + 1}: ${st.name.toUpperCase()} — ${playerCount}P SQUAD GO!`, 2.6);
    }

    function spawnPlayerBullets(p: CommandoPlayer): void {
      const baseSpeed = p.weapon === 'laser' ? 28 : p.weapon === 'machine' ? 23 : 20;
      const dx = p.aimY !== 0 && Math.abs(p.vx) < 1.2 ? 0.25 * p.facing : p.facing;
      const dy = p.aimY === 1 ? (Math.abs(p.vx) < 1.2 ? 0.96 : 0.65) : p.aimY === -1 ? -0.45 : 0;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const muzzleX = p.x + ux * 0.85;
      const muzzleY = p.y + (p.crouching ? 0.55 : 0.95) + uy * 0.45;

      const makeShot = (angOffset: number, color: number, size: number, dmg: number, piercing: boolean) => {
        const baseAng = Math.atan2(uy, ux) + angOffset;
        const vx = Math.cos(baseAng) * baseSpeed;
        const vy = Math.sin(baseAng) * baseSpeed;
        const geo =
          p.weapon === 'laser'
            ? new THREE.BoxGeometry(1.1, 0.14, 0.14)
            : new THREE.SphereGeometry(size, 8, 8);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
        mesh.position.set(muzzleX, muzzleY, 0);
        if (p.weapon === 'laser') mesh.rotation.z = baseAng;
        worldGroup.add(mesh);
        bullets.push({
          mesh,
          x: muzzleX,
          y: muzzleY,
          vx,
          vy,
          dmg,
          piercing,
          fromPlayer: true,
          life: 1.5,
          hitIds: new Set(),
        });
      };

      if (p.weapon === 'spread') {
        [-0.36, -0.18, 0, 0.18, 0.36].forEach((a) => makeShot(a, 0xf43f5e, 0.18, 1.4, false));
        p.fireCooldown = 0.24;
      } else if (p.weapon === 'laser') {
        makeShot(0, 0x22d3ee, 0.2, 3.0, true);
        p.fireCooldown = 0.26;
      } else if (p.weapon === 'machine') {
        makeShot((Math.random() - 0.5) * 0.06, 0xfbbf24, 0.16, 1.3, false);
        p.fireCooldown = 0.11;
      } else if (p.weapon === 'fire') {
        [-0.14, 0.14].forEach((a) => makeShot(a, 0xf97316, 0.24, 2.2, true));
        p.fireCooldown = 0.22;
      } else {
        makeShot(0, 0xfef08a, 0.15, 1.2, false);
        p.fireCooldown = 0.22;
      }

      p.muzzleTimer = 0.07;
      p.rig.muzzle.visible = true;
      sfx.playPunch(p.weapon !== 'rifle');
    }

    function hurtPlayer(p: CommandoPlayer): void {
      if (!p.alive || p.invuln > 0 || p.shieldTimer > 0) return;
      sfx.playHurt();
      p.lives = Math.max(0, p.lives - 1);
      p.weapon = 'rifle';
      if (p.lives > 0) {
        p.alive = false;
        p.reviveTimer = 2.2;
        p.rig.root.visible = false;
      } else {
        p.alive = false;
        p.rig.root.visible = false;
      }
      if (players.every((q) => !q.alive && q.lives <= 0)) {
        phase = 'gameover';
        pushHud();
      }
    }

    function updateCameraAndFov(): void {
      const w = rootEl.clientWidth || 800;
      const h = rootEl.clientHeight || 500;
      const aspect = w / Math.max(1, h);
      const targetFov = aspect < 1.05 ? 58 : aspect > 2.55 ? 39 : aspect > 2.0 ? 42 : 45;
      if (Math.abs(camera.fov - targetFov) > 0.2) {
        camera.fov = targetFov;
      }
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      const alive = players.filter((p) => p.alive);
      const focus = alive.length ? alive : players;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of focus) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const centerX = (minX + maxX) * 0.5;
      const spreadX = Math.max(0, maxX - minX);
      const st = STAGES[stageIndex];
      const baseZ = aspect < 1.05 ? 20.0 : aspect > 2.55 ? 11.4 : aspect > 2.15 ? 12.6 : 15.2;
      const zoomZ = baseZ + Math.min(8.5, spreadX * 0.55);

      if (st.vertical) {
        _camTarget.set(
          THREE.MathUtils.clamp(centerX * 0.55, -6.5, 6.5),
          Math.max(4.0, maxY + 1.8),
          zoomZ
        );
      } else {
        _camTarget.set(
          Math.max(4, Math.min(st.length - 3, centerX + 2.8)),
          Math.max(3.6, maxY * 0.5 + 3.2),
          zoomZ
        );
      }
      camera.position.lerp(_camTarget, 0.14);
      camera.lookAt(camera.position.x, camera.position.y - 0.8, 0);

      // Strict Same-Screen Viewport Clamping: keep ALL active squad mates visible on the same screen
      const halfVisH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const halfVisW = halfVisH * camera.aspect;
      const leftBound = camera.position.x - halfVisW + 1.05;
      const rightBound = camera.position.x + halfVisW - 1.05;
      const botBound = camera.position.y - halfVisH + 0.5;

      for (const p of alive) {
        p.x = THREE.MathUtils.clamp(p.x, leftBound, rightBound);
        if (st.vertical && p.y < botBound && maxY - p.y > 4.0) {
          p.x = THREE.MathUtils.clamp(focus[0].x + (p.slot - 2) * 0.8, leftBound, rightBound);
          p.y = maxY + 1.8;
          p.vy = -1.2;
          p.invuln = Math.max(p.invuln, 1.4);
          p.rig.chuteMesh.visible = true;
        }
        p.rig.root.position.set(p.x, p.y, (p.slot - 1) * 0.15);
      }
    }

    function pushHud(): void {
      const st = STAGES[stageIndex];
      const boss = enemies.find((e) => e.kind === 'boss');
      const leadProgress = players.reduce((acc, p) => Math.max(acc, st.vertical ? p.y : p.x), 0);
      const squadHud: ContraPlayerHud[] = players.map((p) => ({
        slot: p.slot,
        label: p.label,
        colorCss: p.colorCss,
        lives: p.lives,
        alive: p.alive,
        weapon: p.weapon,
        shieldTimer: p.shieldTimer,
        revivesIn: p.reviveTimer,
      }));
      const state: Contra4pHudState = {
        phase,
        controlMode,
        playerCount,
        stageIndex,
        stageCount: STAGES.length,
        stageName: st.name,
        isVerticalStage: st.vertical,
        score,
        progressPct: Math.min(100, Math.round((leadProgress / Math.max(1, st.length - 4)) * 100)),
        bossActive: Boolean(boss && (st.vertical ? leadProgress > st.length - 16 : leadProgress > st.length - 20)),
        bossName: st.bossName,
        bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
        bossMaxHp: st.bossHp,
        bannerText,
        squad: squadHud,
      };
      hudRoot.render(
        React.createElement(Contra4pHudOverlay, {
          hud: state,
          onStart: () => {
            sfx.unlock();
            score = 0;
            phase = 'playing';
            buildStage(stageIndex);
            pushHud();
          },
          onTogglePause: () => {
            phase = phase === 'playing' ? 'paused' : 'playing';
            pushHud();
          },
          onRestart: () => {
            sfx.unlock();
            score = 0;
            phase = 'playing';
            buildStage(stageIndex);
            pushHud();
          },
          onNextStage: () => {
            stageIndex = (stageIndex + 1) % STAGES.length;
            phase = 'playing';
            buildStage(stageIndex);
            pushHud();
          },
          onSelectStage: (idx) => {
            stageIndex = idx;
            buildStage(stageIndex);
            pushHud();
          },
          onSelectPlayerCount: (cnt) => {
            playerCount = cnt;
            buildStage(stageIndex);
            pushHud();
          },
          onControlModeChange: (mode) => {
            controlMode = mode;
            callbacks.onRequestControlModeChange(mode);
            pushHud();
          },
          onTouchMove: (x, y) => {
            touchState.moveX = x;
            touchState.moveY = y;
          },
          onTouchJumpChange: (pressed) => {
            touchState.jumpHeld = pressed;
          },
          onTouchFireChange: (pressed) => {
            touchState.fireHeld = pressed;
          },
          onTouchSpreadBurst: () => {
            touchState.burstEdge = true;
          },
          onExitToLobby: () => callbacks.onExitToLobby(),
        })
      );
    }

    function stepGame(dt: number): void {
      if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0) bannerText = null;
      }

      const st = STAGES[stageIndex];
      const activeAlive = players.filter((p) => p.alive);
      const anchor = activeAlive[0] ?? players[0];

      // Periodic flying weapon pods
      podSpawnTimer -= dt;
      if (podSpawnTimer <= 0 && anchor) {
        podSpawnTimer = 8.5;
        spawnWeaponPod((st.vertical ? 8 : anchor.x + 14), st.vertical ? anchor.y + 4.5 : 4.8);
      }

      for (const p of players) {
        if (!p.alive) {
          if (p.lives > 0) {
            p.reviveTimer -= dt;
            if (p.reviveTimer <= 0 && anchor) {
              p.alive = true;
              p.x = anchor.x + (p.slot - 2) * 0.9;
              p.y = anchor.y + 6.5;
              p.vy = -1.5;
              p.invuln = 2.6;
              p.rig.root.visible = true;
              p.rig.chuteMesh.visible = true;
            }
          }
          continue;
        }

        if (p.invuln > 0) p.invuln -= dt;
        if (p.shieldTimer > 0) p.shieldTimer -= dt;
        if (p.fireCooldown > 0) p.fireCooldown -= dt;
        if (p.muzzleTimer > 0) {
          p.muzzleTimer -= dt;
          if (p.muzzleTimer <= 0) p.rig.muzzle.visible = false;
        }
        p.rig.shieldMesh.visible = p.shieldTimer > 0;
        p.rig.chuteMesh.visible = !p.grounded && p.vy < -0.5 && p.invuln > 1.2;
        p.rig.root.visible = p.invuln <= 0 || Math.floor(p.invuln * 14) % 2 === 0;

        // Inputs: Camera motion for each slot OR Keyboard P1/P2 + Touch
        const m = motionSlots[p.slot - 1];
        let moveX = 0;
        let jumpPressed = false;
        let crouch = false;
        let fire = false;
        let aimUp = false;

        if (p.slot === 1) {
          if (keys.has('KeyA')) moveX -= 1;
          if (keys.has('KeyD')) moveX += 1;
          if (keys.has('KeyS')) crouch = true;
          if (keys.has('KeyW')) aimUp = true;
          if (keys.has('Space') || keys.has('KeyW')) jumpPressed = keys.has('Space');
          if (keys.has('KeyE') || keys.has('KeyF') || keys.has('KeyJ') || touchState.fireHeld || touchState.burstEdge) {
            fire = true;
          }
          moveX += touchState.moveX;
          if (touchState.moveY > 0.45) crouch = true;
          if (touchState.moveY < -0.45) aimUp = true;
          if (touchState.jumpHeld) jumpPressed = true;
        } else if (p.slot === 2) {
          if (keys.has('ArrowLeft')) moveX -= 1;
          if (keys.has('ArrowRight')) moveX += 1;
          if (keys.has('ArrowDown')) crouch = true;
          if (keys.has('ArrowUp')) jumpPressed = true;
          if (keys.has('Enter') || keys.has('ShiftRight')) fire = true;
        }

        if (controlMode === 'camera' && m.hasPose) {
          if (Math.abs(m.moveX) > 0.14) moveX = THREE.MathUtils.clamp(m.moveX * 1.35, -1, 1);
          if (m.jumpHeld) jumpPressed = true;
          if (m.crouchHeld) crouch = true;
          if (m.moveY > 0.35) aimUp = true;
          if (m.fireHeld || m.punchEdge) fire = true;
          if (m.aimDirX !== 0) p.facing = m.aimDirX;
          m.punchEdge = false;
        } else if (!m.hasPose && p.slot > 2 && anchor) {
          // Helpful Wingman AI for P3/P4 when extra keyboard/camera poses aren't present
          const dx = anchor.x + (p.slot === 3 ? -1.8 : 1.8) - p.x;
          moveX = Math.abs(dx) > 0.8 ? Math.sign(dx) * 0.75 : 0;
          if (anchor.y > p.y + 1.8 && Math.random() < 0.08) jumpPressed = true;
          const nearestEnemy = enemies.find((e) => Math.hypot(e.x - p.x, e.y - p.y) < 12);
          if (nearestEnemy) {
            p.facing = nearestEnemy.x >= p.x ? 1 : -1;
            aimUp = nearestEnemy.y > p.y + 1.8;
            fire = true;
          }
        }

        if (Math.abs(moveX) > 0.15) {
          p.facing = moveX > 0 ? 1 : -1;
        }
        p.crouching = crouch && p.grounded;
        p.aimY = aimUp ? 1 : crouch && !p.grounded ? -1 : 0;

        p.vx = THREE.MathUtils.clamp(moveX, -1, 1) * 7.2;
        if (jumpPressed && !p.prevJump && p.grounded) {
          p.vy = 12.6;
          p.grounded = false;
          sfx.playJump();
        }
        p.prevJump = jumpPressed;

        const prevY = p.y;
        p.vy -= 26 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (st.vertical) {
          p.x = THREE.MathUtils.clamp(p.x, -7.2, 7.2);
        } else {
          p.x = THREE.MathUtils.clamp(p.x, -4, st.length + 2);
        }

        // Platform collisions
        p.grounded = false;
        if (p.vy <= 0) {
          for (const plat of platforms) {
            if (Math.abs(p.x - plat.x) <= plat.w * 0.5 + 0.25) {
              if (prevY >= plat.y - 0.15 && p.y <= plat.y + 0.06) {
                p.y = plat.y;
                p.vy = 0;
                p.grounded = true;
                break;
              }
            }
          }
        }
        if (p.y < -4) {
          hurtPlayer(p);
          continue;
        }

        if (fire && p.fireCooldown <= 0) {
          spawnPlayerBullets(p);
        }

        // Visual rig update
        p.rig.root.position.set(p.x, p.y, 0);
        p.rig.visual.rotation.y = p.facing > 0 ? 0 : Math.PI;
        p.rig.torso.position.y = p.crouching ? 0.52 : 0.75;
        p.rig.gunPivot.rotation.z = p.aimY === 1 ? 0.85 : p.aimY === -1 ? -0.55 : 0;
        if (Math.abs(p.vx) > 0.5 && p.grounded) {
          p.stride += dt * 14;
          p.rig.lLeg.rotation.z = Math.sin(p.stride) * 0.55;
          p.rig.rLeg.rotation.z = -Math.sin(p.stride) * 0.55;
        } else {
          p.rig.lLeg.rotation.z = 0;
          p.rig.rLeg.rotation.z = 0;
        }
      }
      touchState.burstEdge = false;

      // Update weapon pods
      for (let i = pods.length - 1; i >= 0; i--) {
        const pod = pods[i];
        pod.bobPhase += dt * 3.5;
        if (!pod.opened) {
          pod.x += pod.vx * dt;
          pod.mesh.position.set(pod.x, pod.y + Math.sin(pod.bobPhase) * 0.55, 0);
          pod.mesh.rotation.y += dt * 2.2;
        } else {
          pod.y = Math.max(0.55, pod.y - 3.6 * dt);
          pod.mesh.position.set(pod.x, pod.y, 0);
          pod.mesh.rotation.y += dt * 4;
          for (const p of players) {
            if (p.alive && Math.hypot(p.x - pod.x, p.y + 0.7 - pod.y) < 1.15) {
              if (pod.weapon === 'barrier') {
                p.shieldTimer = 10;
                setBanner(`${p.label} BARRIER SHIELD [B]!`, 2.0);
              } else {
                p.weapon = pod.weapon;
                setBanner(`${p.label} EQUIPPED [${pod.weapon.toUpperCase()}]!`, 2.0);
              }
              sfx.playLumPickup(2);
              score += 500;
              worldGroup.remove(pod.mesh);
              pods.splice(i, 1);
              break;
            }
          }
        }
      }

      // Update bullets
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.mesh.position.set(b.x, b.y, 0);
        let remove = b.life <= 0;

        if (b.fromPlayer) {
          // Hit flying pods
          for (const pod of pods) {
            if (!pod.opened && Math.hypot(b.x - pod.x, b.y - pod.y) < 0.95) {
              pod.opened = true;
              sfx.playShakeBreak();
              remove = !b.piercing;
            }
          }
          // Hit enemies
          for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (b.hitIds.has(e.id)) continue;
            const hitRad = e.kind === 'boss' ? 2.2 : 0.85;
            if (Math.hypot(b.x - e.x, b.y - (e.y + 0.6)) < hitRad) {
              b.hitIds.add(e.id);
              e.hp -= b.dmg;
              e.hitFlash = 0.1;
              if (!b.piercing) remove = true;
              if (e.hp <= 0) {
                score += e.kind === 'boss' ? 5000 : 250;
                sfx.playEnemyHit(true);
                worldGroup.remove(e.mesh);
                enemies.splice(j, 1);
                if (e.kind === 'boss') {
                  sfx.playVictory();
                  phase = 'victory';
                }
              } else {
                sfx.playEnemyHit(false);
              }
              if (remove) break;
            }
          }
        } else {
          for (const p of players) {
            if (p.alive && Math.hypot(b.x - p.x, b.y - (p.y + 0.7)) < 0.65) {
              hurtPlayer(p);
              remove = true;
              break;
            }
          }
        }

        if (remove) {
          worldGroup.remove(b.mesh);
          bullets.splice(i, 1);
        }
      }

      // Update enemies
      for (const e of enemies) {
        if (e.hitFlash > 0) e.hitFlash -= dt;
        const target = anchor;
        if (!target) continue;
        const dist = Math.hypot(target.x - e.x, target.y - e.y);
        if (dist > 22) continue;

        if (e.kind === 'runner') {
          e.x += e.vx * dt;
          if (e.x < target.x - 14) e.x = target.x + 14;
        } else if (e.kind === 'boss') {
          e.y += Math.sin(performance.now() * 0.002) * 0.9 * dt;
        }
        e.mesh.position.set(e.x, e.y, 0);

        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.kind === 'boss' ? 1.15 : 2.3;
          const dx = target.x - e.x;
          const dy = target.y + 0.6 - e.y;
          const len = Math.hypot(dx, dy) || 1;
          const shots = e.kind === 'boss' ? [-0.25, 0, 0.25] : [0];
          for (const off of shots) {
            const ang = Math.atan2(dy / len, dx / len) + off;
            const bm = new THREE.Mesh(
              new THREE.SphereGeometry(0.22, 8, 8),
              new THREE.MeshBasicMaterial({ color: 0xf43f5e })
            );
            bm.position.set(e.x, e.y + 0.6, 0);
            worldGroup.add(bm);
            bullets.push({
              mesh: bm,
              x: e.x,
              y: e.y + 0.6,
              vx: Math.cos(ang) * 7.8,
              vy: Math.sin(ang) * 7.8,
              dmg: 1,
              piercing: false,
              fromPlayer: false,
              life: 2.6,
              hitIds: new Set(),
            });
          }
        }

        for (const p of players) {
          if (p.alive && Math.hypot(p.x - e.x, p.y + 0.6 - (e.y + 0.5)) < (e.kind === 'boss' ? 2.0 : 0.8)) {
            hurtPlayer(p);
          }
        }
      }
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
    buildStage(0);
    pushHud();

    let hudAccumulator = 0;
    function animate(now: number): void {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (phase === 'playing') {
        stepGame(dt);
        hudAccumulator += dt;
        if (hudAccumulator > 0.14) {
          hudAccumulator = 0;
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
        for (let i = 0; i < 4; i++) {
          const src = frame.players[i] ?? (i === 0 ? frame : undefined);
          const dst = motionSlots[i];
          if (!src || !src.hasPose) {
            dst.hasPose = false;
            continue;
          }
          dst.hasPose = true;
          dst.moveX = src.moveX;
          dst.moveY = src.moveY;
          dst.aimDirX = src.aimDirX;
          dst.jumpHeld = src.jumpHeld;
          dst.crouchHeld = src.crouchHeld;
          dst.fireHeld = src.fireHeld;
          if (src.punchTriggered) dst.punchEdge = true;
        }
      },
    };
  },
};
