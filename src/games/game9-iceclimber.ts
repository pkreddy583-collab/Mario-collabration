import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  IceClimberHudOverlay,
  type IceClimberHudState,
  type IceClimberPhase,
} from '../components/IceClimberHudOverlay';
import { SoundEffects } from './audio';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

interface IceTile {
  mesh: THREE.Mesh;
  floor: number;
  x: number;
  y: number;
  w: number;
  breakable: boolean;
  broken: boolean;
  movingSpeed: number;
  baseX: number;
  conveyor: number;
}

interface IceEnemy {
  kind: 'topi' | 'nitpicker' | 'bear';
  mesh: THREE.Group;
  floor: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  stunTimer: number;
}

interface IceVeggie {
  mesh: THREE.Group;
  x: number;
  y: number;
  points: number;
  collected: boolean;
}

interface ClimberRig {
  root: THREE.Group;
  visual: THREE.Group;
  torso: THREE.Group;
  malletPivot: THREE.Group;
  lLeg: THREE.Group;
  rLeg: THREE.Group;
  bubbleMesh: THREE.Mesh;
}

interface ClimberPlayer {
  slot: 0 | 1;
  isNana: boolean;
  rig: ClimberRig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  swingTimer: number;
  invuln: number;
  inBubble: boolean;
  bubbleTimer: number;
  stride: number;
  prevJumpHeld: boolean;
  coyoteTimer: number;
  jumpBuffer: number;
}

interface MotionBuffer {
  hasPose: boolean;
  moveX: number;
  jumpHeld: boolean;
  punchEdge: boolean;
}

const MOUNTAIN_DEFS = [
  { name: 'Frostbite Ridge', floors: 24, skyTop: 0x082f49, iceHex: 0x38bdf8 },
  { name: 'Glacier Spire', floors: 28, skyTop: 0x1e1b4b, iceHex: 0x67e8f9 },
  { name: 'Aurora Crown', floors: 32, skyTop: 0x042f2e, iceHex: 0xa5f3fc },
];

function createClimberRig(isNana: boolean): ClimberRig {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const parkaColor = isNana ? 0xec4899 : 0x0284c7;
  const trimColor = 0xfef3c7;
  const parkaMat = new THREE.MeshStandardMaterial({ color: parkaColor, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba8c, roughness: 0.62 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.75 });

  const torso = new THREE.Group();
  torso.position.y = 0.68;
  visual.add(torso);

  // Sculpted puffy winter parka body
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 10, 18), parkaMat);
  coat.scale.set(1.06, 1.0, 0.96);
  coat.castShadow = true;
  torso.add(coat);

  // Fur lower trim & winter utility belt + gold buckle
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.085, 10, 20), trimMat);
  hem.rotation.x = Math.PI * 0.5;
  hem.position.y = -0.26;
  torso.add(hem);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.09, 18), beltMat);
  belt.position.y = -0.06;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.08), goldMat);
  buckle.position.set(0, -0.06, 0.31);
  torso.add(buckle);

  // Sculpted hooded head (+Z forward)
  const head = new THREE.Group();
  head.position.y = 0.52;
  torso.add(head);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), parkaMat);
  hood.castShadow = true;
  head.add(hood);

  const furRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 12, 20), trimMat);
  furRim.position.set(0, 0.0, 0.12);
  head.add(furRim);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.235, 20, 16), skinMat);
  face.position.set(0, -0.01, 0.14);
  head.add(face);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skinMat);
  nose.position.set(0, -0.03, 0.37);
  head.add(nose);

  for (const sx of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), cheekMat);
    blush.scale.set(1.2, 0.75, 0.5);
    blush.position.set(sx * 0.115, -0.055, 0.32);
    head.add(blush);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), scleraMat);
    sclera.scale.set(0.85, 1.18, 0.65);
    sclera.position.set(sx * 0.075, 0.045, 0.34);
    head.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), irisMat);
    pupil.position.set(sx * 0.075, 0.045, 0.365);
    head.add(pupil);
  }

  // Left mittened support arm
  const lArm = new THREE.Group();
  lArm.position.set(-0.34, 0.15, 0.04);
  torso.add(lArm);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.2, 8, 12), parkaMat);
  lSleeve.position.y = -0.14;
  lArm.add(lSleeve);
  const lMitten = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), trimMat);
  lMitten.position.y = -0.3;
  lArm.add(lMitten);

  // Right arm & Detailed Wood+Iron Mallet Pivot
  const malletPivot = new THREE.Group();
  malletPivot.position.set(0.32, 0.14, 0.1);
  torso.add(malletPivot);

  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.2, 8, 12), parkaMat);
  rSleeve.rotation.z = -Math.PI * 0.25;
  rSleeve.position.set(0.1, -0.06, 0.04);
  malletPivot.add(rSleeve);

  const rMitten = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), trimMat);
  rMitten.position.set(0.22, -0.14, 0.08);
  malletPivot.add(rMitten);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.68, 10), woodMat);
  handle.rotation.z = -Math.PI * 0.38;
  handle.position.set(0.32, 0.14, 0.1);
  malletPivot.add(handle);

  const hammerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.38, 16), woodMat);
  hammerHead.position.set(0.58, 0.34, 0.12);
  malletPivot.add(hammerHead);

  for (const capY of [-0.19, 0.19]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16), ironMat);
    cap.position.set(0.58, 0.34 + capY, 0.12);
    malletPivot.add(cap);
  }

  // Sculpted snow pants + fur-trimmed rounded snow boots
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx, 0.4, 0);
    visual.add(leg);
    const pant = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.18, 8, 12), parkaMat);
    pant.position.y = -0.12;
    leg.add(pant);
    const furCuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.04, 8, 14), trimMat);
    furCuff.rotation.x = Math.PI * 0.5;
    furCuff.position.y = -0.24;
    leg.add(furCuff);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 8, 12), bootMat);
    boot.rotation.x = Math.PI * 0.5;
    boot.position.set(0, -0.32, 0.06);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };
  const lLeg = makeLeg(-0.14);
  const rLeg = makeLeg(0.14);

  const bubbleMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 16, 12),
    new THREE.MeshBasicMaterial({
      color: isNana ? 0xf9a8d4 : 0x38bdf8,
      transparent: true,
      opacity: 0.35,
      wireframe: true,
    })
  );
  bubbleMesh.position.y = 0.65;
  bubbleMesh.visible = false;
  root.add(bubbleMesh);

  return { root, visual, torso, malletPivot, lLeg, rLeg, bubbleMesh };
}

export const game9IceClimber: ArcadeGameModule = {
  meta: {
    id: 'ice-climber-3d',
    title: 'Ice Climber: Frost Peak',
    subtitle: 'Vertical Mountain Smash · 1–2P Co-Op',
    genre: 'Vertical Platformer',
    players: '1–2 Players Co-Op',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 2,
    description:
      'Classic vertical Ice Climber ascent in crisp 3D! Break frozen ceiling blocks with your jump or mallet, dodge Topis & Nitpickers, collect summit veggies, and ride the Giant Condor!',
    controlsSummary: [
      'A/D or Fake-Run / Tilt L-R: Climb',
      'Space/W or Jump / Hand Up: Smash Ice',
      'E / Throw Hand: Mallet Strike',
      '1P Popo or 2P Popo + Nana Co-Op',
    ],
    accentColor: 'cyan',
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
    const initW = Math.max(1, container.clientWidth || window.innerWidth || 1280);
    const initH = Math.max(1, container.clientHeight || window.innerHeight || 720);
    renderer.setSize(initW, initH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.5;
      roomEnv.dispose();
    } catch {
      envTarget = null;
    }

    const initAspect = initW / Math.max(1, initH);
    const camera = new THREE.PerspectiveCamera(initAspect < 1.05 ? 58 : 45, initAspect, 0.2, 200);

    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95));
    const sun = new THREE.DirectionalLight(0xffffff, 1.45);
    sun.position.set(10, 24, 16);
    scene.add(sun);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const makePlayer = (slot: 0 | 1, isNana: boolean): ClimberPlayer => {
      const rig = createClimberRig(isNana);
      scene.add(rig.root);
      return {
        slot,
        isNana,
        rig,
        x: slot === 0 ? -1.8 : 1.8,
        y: 0.5,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: false,
        swingTimer: 0,
        invuln: 0,
        inBubble: false,
        bubbleTimer: 0,
        stride: 0,
        prevJumpHeld: false,
        coyoteTimer: 0,
        jumpBuffer: 0,
      };
    };

    const p1 = makePlayer(0, false);
    const p2 = makePlayer(1, true);
    p2.rig.root.visible = false;

    let controlMode: ControlMode = callbacks.controlMode;
    let twoPlayer = false;
    let mountainIndex = 0;
    let phase: IceClimberPhase = 'title';
    let lives = 5;
    let score = 0;
    let veggies = 0;
    let highestFloor = 0;
    let bannerText: string | null = null;
    let bannerTimer = 0;

    const FLOOR_STEP_Y = 2.75;
    const HALF_WALL_X = 19.6;

    let tiles: IceTile[] = [];
    let enemies: IceEnemy[] = [];
    let veggieItems: IceVeggie[] = [];
    let condorMesh: THREE.Group | null = null;
    let condorX = 0;
    let condorY = 20;
    let particles: { mesh: THREE.Mesh; vx: number; vy: number; life: number }[] = [];

    const keys = new Set<string>();
    const touch = { moveX: 0, jumpHeld: false, hammerHeld: false };
    const motionP1: MotionBuffer = { hasPose: false, moveX: 0, jumpHeld: false, punchEdge: false };
    const motionP2: MotionBuffer = { hasPose: false, moveX: 0, jumpHeld: false, punchEdge: false };

    const showBanner = (txt: string, dur = 2.0) => {
      bannerText = txt;
      bannerTimer = dur;
    };

    const disposeGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        ch.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material?.dispose();
          }
        });
      }
    };

    const spawnIceShards = (x: number, y: number, color = 0xbae6fd) => {
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.18, 0.18),
          new THREE.MeshBasicMaterial({ color })
        );
        m.position.set(x, y, 0);
        worldGroup.add(m);
        particles.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 6.5,
          vy: 2.5 + Math.random() * 4.0,
          life: 0.45,
        });
      }
    };

    const buildMountain = (idx: number) => {
      mountainIndex = THREE.MathUtils.clamp(idx, 0, MOUNTAIN_DEFS.length - 1);
      const def = MOUNTAIN_DEFS[mountainIndex];
      disposeGroup(worldGroup);
      tiles = [];
      enemies = [];
      veggieItems = [];
      particles = [];
      highestFloor = 0;

      scene.background = new THREE.Color(def.skyTop);
      scene.fog = new THREE.FogExp2(def.skyTop, 0.008);

      const maxY = def.floors * FLOOR_STEP_Y + 14;
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72 });
      const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.45 });
      const crystalMat = new THREE.MeshStandardMaterial({
        color: def.iceHex,
        roughness: 0.15,
        metalness: 0.15,
        emissive: def.iceHex,
        emissiveIntensity: 0.14,
      });

      // Stepped snowy cliffside shelves at far horizontal edges + crystal clusters
      for (const side of [-1, 1]) {
        const outerCliff = new THREE.Mesh(new THREE.BoxGeometry(14, maxY + 18, 5.2), wallMat);
        outerCliff.position.set(side * (HALF_WALL_X + 7.2), maxY * 0.5 - 5, -0.8);
        worldGroup.add(outerCliff);

        for (let cy = 2; cy <= maxY; cy += 4.5) {
          const ledge = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.65, 3.8), snowCapMat);
          ledge.position.set(side * (HALF_WALL_X + 2.2 + ((cy * 2) % 4)), cy, 0.2);
          worldGroup.add(ledge);

          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), crystalMat);
          crystal.scale.set(0.85, 1.75, 0.85);
          crystal.position.set(side * (HALF_WALL_X + 1.4 + ((cy * 3) % 5)), cy + 1.05, 0.35);
          worldGroup.add(crystal);
        }
      }

      // Expansive rolling alpine snow hills & pine silhouettes across full horizontal vista (-68..68)
      const farHillMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 });
      const midHillMat = new THREE.MeshStandardMaterial({ color: 0x162a47, roughness: 0.88 });
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.82 });
      const auroraMat = new THREE.MeshBasicMaterial({
        color: def.iceHex,
        transparent: true,
        opacity: 0.2,
      });
      for (let py = 0; py <= maxY + 6; py += 11) {
        // Soft rolling alpine ridges (no sharp cone pyramids)
        for (let hx = -56; hx <= 56; hx += 18) {
          const hill = new THREE.Mesh(
            new THREE.SphereGeometry(12.5 + (Math.abs(hx) % 5), 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
            Math.abs(hx + py) % 2 === 0 ? midHillMat : farHillMat
          );
          hill.scale.set(1.45, 0.72, 0.55);
          hill.position.set(hx + ((py * 3) % 6) - 3, py - 2.5, -16 - (Math.abs(hx) % 6));
          worldGroup.add(hill);

          const snowDrift = new THREE.Mesh(
            new THREE.SphereGeometry(7.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
            snowCapMat
          );
          snowDrift.scale.set(1.3, 0.35, 0.5);
          snowDrift.position.set(hill.position.x, py + 3.4, hill.position.z + 0.15);
          worldGroup.add(snowDrift);
        }

        // Frosted alpine pines along flank shelves
        for (let tx = -34; tx <= 34; tx += 8.5) {
          if (Math.abs(tx) < HALF_WALL_X - 1) continue;
          const tree = new THREE.Mesh(new THREE.CapsuleGeometry(0.65, 1.8, 6, 10), pineMat);
          tree.position.set(tx, py + 0.8, -3.5);
          worldGroup.add(tree);
        }

        // Glowing horizontal aurora ribbon in sky background
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(140, 1.4, 0.4), auroraMat);
        ribbon.position.set(0, py + 6.5, -26);
        ribbon.rotation.z = (py % 2 === 0 ? 1 : -1) * 0.04;
        worldGroup.add(ribbon);
      }

      const solidMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      const breakMat = new THREE.MeshStandardMaterial({ color: def.iceHex, roughness: 0.2 });
      const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });

      // Floor 0 solid wide base extending seamlessly into cliffs
      const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(HALF_WALL_X * 2 + 28, 1.4, 3.4), solidMat);
      baseMesh.position.set(0, -0.7, 0);
      worldGroup.add(baseMesh);
      tiles.push({
        mesh: baseMesh,
        floor: 0,
        x: 0,
        y: -0.6,
        w: HALF_WALL_X * 2,
        breakable: false,
        broken: false,
        movingSpeed: 0,
        baseX: 0,
        conveyor: 0,
      });

      const bonusStart = def.floors - 5;
      for (let f = 1; f <= def.floors; f++) {
        const fy = f * FLOOR_STEP_Y;
        const isBonus = f >= bonusStart;

        if (f === def.floors) {
          // Wide Summit platform
          const sum = new THREE.Mesh(new THREE.BoxGeometry(16, 0.72, 3.0), cloudMat);
          sum.position.set(0, fy, 0);
          worldGroup.add(sum);
          tiles.push({
            mesh: sum,
            floor: f,
            x: 0,
            y: fy,
            w: 16,
            breakable: false,
            broken: false,
            movingSpeed: 0,
            baseX: 0,
            conveyor: 0,
          });
          break;
        }

        if (isBonus) {
          // Dual wide Bonus Cloud Steps + Golden Veggies across horizontal view
          const cx = ((f % 2 === 0 ? 1 : -1) * 5.6);
          const cloud = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.55, 2.4), cloudMat);
          cloud.position.set(cx, fy, 0);
          worldGroup.add(cloud);
          tiles.push({
            mesh: cloud,
            floor: f,
            x: cx,
            y: fy,
            w: 5.8,
            breakable: false,
            broken: false,
            movingSpeed: f % 2 === 0 ? 1.4 : -1.4,
            baseX: cx,
            conveyor: 0,
          });

          const veg = new THREE.Group();
          const vCol = f % 3 === 0 ? 0xfacc15 : f % 2 === 0 ? 0xf97316 : 0xa855f7;
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.35, 12, 10),
            new THREE.MeshStandardMaterial({ color: vCol, emissive: vCol, emissiveIntensity: 0.35 })
          );
          veg.add(bulb);
          const leaf = new THREE.Mesh(
            new THREE.ConeGeometry(0.15, 0.32, 8),
            new THREE.MeshStandardMaterial({ color: 0x22c55e })
          );
          leaf.position.y = 0.34;
          veg.add(leaf);
          veg.position.set(cx, fy + 0.92, 0);
          worldGroup.add(veg);
          veggieItems.push({ mesh: veg, x: cx, y: fy + 0.92, points: 400, collected: false });
          continue;
        }

        // Wide horizontal breakable ice row with solid anchor ledges & multi-route gaps
        const segW = 1.78;
        const count = 21;
        const startX = -((count - 1) * segW) * 0.5;
        const gapSlot = 2 + ((f * 3 + mountainIndex) % (count - 4));
        const gapSlot2 = 2 + ((f * 7 + 4) % (count - 4));
        const gapSlot3 = f > 6 ? 2 + ((f * 11 + 1) % (count - 4)) : -1;
        for (let i = 0; i < count; i++) {
          if (i === gapSlot || i === gapSlot2 || i === gapSlot3) continue;
          const tx = startX + i * segW;
          const isEdge = i <= 1 || i >= count - 2;
          const conv = !isEdge && mountainIndex >= 1 && f % 4 === 2 ? (f % 8 === 2 ? 1.65 : -1.65) : 0;
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(segW - 0.08, 0.52, 2.4),
            isEdge ? solidMat : breakMat
          );
          m.position.set(tx, fy, 0);
          worldGroup.add(m);
          tiles.push({
            mesh: m,
            floor: f,
            x: tx,
            y: fy,
            w: segW - 0.06,
            breakable: !isEdge,
            broken: false,
            movingSpeed: 0,
            baseX: tx,
            conveyor: conv,
          });
        }

        // Patrol Topi Yeti on every 2nd/3rd floor, Nitpicker swoopers higher up
        if (f >= 2 && f < bonusStart && f % 2 === 0) {
          const eGrp = new THREE.Group();
          const yetiMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
          const snoutMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.55 });
          const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.28, 8, 16), yetiMat);
          body.position.y = 0.44;
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), yetiMat);
          head.position.y = 0.82;
          const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), snoutMat);
          snout.position.set(0, 0.78, 0.22);
          eGrp.add(body, head, snout);
          for (const ex of [-0.1, 0.1]) {
            const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), yetiMat);
            ear.position.set(ex * 2.2, 1.04, 0);
            eGrp.add(ear);
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
            eye.position.set(ex, 0.86, 0.25);
            eGrp.add(eye);
          }
          const ex = ((f % 3) - 1) * 3.0;
          eGrp.position.set(ex, fy + 0.28, 0);
          worldGroup.add(eGrp);
          enemies.push({
            kind: 'topi',
            mesh: eGrp,
            floor: f,
            x: ex,
            y: fy + 0.28,
            vx: (f % 4 === 0 ? 1 : -1) * (2.2 + mountainIndex * 0.4),
            vy: 0,
            stunTimer: 0,
          });
        } else if (f >= 7 && f < bonusStart && f % 5 === 0) {
          const bird = new THREE.Group();
          const bBody = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.24, 0.28, 8, 14),
            new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 })
          );
          bBody.rotation.z = Math.PI * 0.5;
          const beak = new THREE.Mesh(
            new THREE.ConeGeometry(0.11, 0.28, 8),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
          );
          beak.rotation.z = -Math.PI * 0.5;
          beak.position.x = 0.34;
          const crest = new THREE.Mesh(
            new THREE.ConeGeometry(0.09, 0.24, 8),
            new THREE.MeshStandardMaterial({ color: 0xfde047 })
          );
          crest.position.set(-0.08, 0.26, 0);
          bird.add(bBody, beak, crest);
          for (const side of [-1, 1]) {
            const wing = new THREE.Mesh(
              new THREE.CapsuleGeometry(0.1, 0.52, 6, 10),
              new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 })
            );
            wing.rotation.x = side * 1.15;
            wing.position.set(0, 0.14, side * 0.34);
            bird.add(wing);
          }
          bird.position.set(-HALF_WALL_X + 2, fy + 1.2, 0);
          worldGroup.add(bird);
          enemies.push({
            kind: 'nitpicker',
            mesh: bird,
            floor: f,
            x: -HALF_WALL_X + 2,
            y: fy + 1.2,
            vx: 3.4,
            vy: 0,
            stunTimer: 0,
          });
        }
      }

      // Giant Sculpted Summit Condor!
      condorY = def.floors * FLOOR_STEP_Y + 2.8;
      condorX = 0;
      condorMesh = new THREE.Group();
      const cBody = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.45, 0.72, 10, 16),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 })
      );
      cBody.rotation.z = Math.PI * 0.5;
      const cHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 })
      );
      cHead.position.set(0.55, 0.22, 0);
      const cBeak = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.42, 10),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
      );
      cBeak.rotation.z = -Math.PI * 0.5;
      cBeak.position.set(0.95, 0.18, 0);
      condorMesh.add(cBody, cHead, cBeak);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.2, 1.45, 8, 12),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 })
        );
        wing.rotation.x = side * 1.32;
        wing.position.set(0, 0.24, side * 0.85);
        condorMesh.add(wing);
      }
      condorMesh.position.set(condorX, condorY, 0);
      worldGroup.add(condorMesh);

      // Reset Players
      [p1, p2].forEach((pl) => {
        pl.x = pl.slot === 0 ? -1.8 : 1.8;
        pl.y = 0.4;
        pl.vx = 0;
        pl.vy = 0;
        pl.grounded = false;
        pl.inBubble = false;
        pl.rig.bubbleMesh.visible = false;
        pl.invuln = 1.2;
      });
      p2.rig.root.visible = twoPlayer;
    };

    const triggerHammer = (pl: ClimberPlayer) => {
      if (pl.swingTimer > 0 || pl.inBubble) return;
      pl.swingTimer = 0.28;
      sfx.playPunch(false);
      // Bonk nearby enemies
      for (const en of enemies) {
        if (en.stunTimer > 0) continue;
        if (Math.hypot(en.x - (pl.x + pl.facing * 0.8), en.y - pl.y) < 1.55) {
          en.stunTimer = 4.5;
          score += 200;
          spawnIceShards(en.x, en.y + 0.3, 0xfacc15);
          sfx.playEnemyHit(true);
        }
      }
    };

    const damagePlayer = (pl: ClimberPlayer) => {
      if (pl.invuln > 0 || pl.inBubble) return;
      const partner = pl.slot === 0 ? p2 : p1;
      if (twoPlayer && !partner.inBubble) {
        if (lives > 1) lives -= 1;
        pl.inBubble = true;
        pl.bubbleTimer = 1.5;
        pl.rig.bubbleMesh.visible = true;
        sfx.playHurt();
        showBanner(`${pl.isNana ? 'NANA' : 'POPO'} BUBBLE RESCUE!`, 1.4);
        return;
      }
      lives -= 1;
      sfx.playHurt();
      if (lives <= 0) {
        phase = 'gameover';
      } else {
        const safeY = Math.max(0.5, highestFloor * FLOOR_STEP_Y + 0.5);
        pl.x = 0;
        pl.y = safeY;
        pl.vy = 0;
        pl.invuln = 2.0;
        showBanner(`LIVES x${lives}`, 1.6);
      }
    };

    const syncHud = () => {
      const def = MOUNTAIN_DEFS[mountainIndex];
      const hud: IceClimberHudState = {
        phase,
        controlMode,
        twoPlayer,
        mountainIndex,
        mountainCount: MOUNTAIN_DEFS.length,
        mountainName: def.name,
        floor: highestFloor,
        maxFloor: def.floors,
        lives,
        score,
        veggies,
        bannerText,
      };

      hudRoot.render(
        React.createElement(IceClimberHudOverlay, {
          hud,
          onStart: () => {
            sfx.unlock();
            phase = 'playing';
            showBanner(`CLIMB ${MOUNTAIN_DEFS[mountainIndex].name.toUpperCase()}!`, 2.0);
            syncHud();
          },
          onTogglePause: () => {
            if (phase === 'playing') phase = 'paused';
            else if (phase === 'paused') phase = 'playing';
            syncHud();
          },
          onRestart: () => {
            sfx.unlock();
            lives = 5;
            score = 0;
            veggies = 0;
            buildMountain(mountainIndex);
            phase = 'playing';
            syncHud();
          },
          onNextMountain: () => {
            sfx.unlock();
            buildMountain((mountainIndex + 1) % MOUNTAIN_DEFS.length);
            phase = 'playing';
            syncHud();
          },
          onSelectMountain: (idx: number) => {
            sfx.unlock();
            buildMountain(idx);
            syncHud();
          },
          onToggleTwoPlayer: (two: boolean) => {
            twoPlayer = two;
            p2.rig.root.visible = two;
            if (two) {
              p2.x = p1.x + 1.5;
              p2.y = p1.y;
            }
            syncHud();
          },
          onControlModeChange: (mode: ControlMode) => {
            controlMode = mode;
            callbacks.onRequestControlModeChange(mode);
            syncHud();
          },
          onTouchMove: (x: number) => {
            touch.moveX = x;
          },
          onTouchJumpChange: (p: boolean) => {
            touch.jumpHeld = p;
          },
          onTouchHammerChange: (p: boolean) => {
            if (p && !touch.hammerHeld) triggerHammer(p1);
            touch.hammerHeld = p;
          },
          onExitToLobby: () => callbacks.onExitToLobby(),
        })
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      sfx.unlock();
      const k = e.key.toLowerCase();
      if (!e.repeat) {
        if (k === 'e' || k === 'j') triggerHammer(p1);
        if (twoPlayer && (k === 'enter' || k === '/')) triggerHammer(p2);
        if (k === 'p' || k === 'escape') {
          if (phase === 'playing') phase = 'paused';
          else if (phase === 'paused') phase = 'playing';
          syncHud();
        }
      }
      keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const onResize = () => {
      const cw = Math.max(1, container.clientWidth || window.innerWidth);
      const ch = Math.max(1, container.clientHeight || window.innerHeight);
      const asp = cw / ch;
      camera.aspect = asp;
      camera.fov = asp < 1.05 ? 56 : asp > 2.6 ? 38 : asp > 2.0 ? 41 : 45;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch, false);
    };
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
    resizeObserver?.observe(container);
    requestAnimationFrame(onResize);

    buildMountain(0);
    syncHud();

    let rafId = 0;
    let lastTime = performance.now();
    let hudAccum = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = now * 0.001;
      const players = twoPlayer ? [p1, p2] : [p1];

      if (phase === 'playing') {
        if (bannerTimer > 0) {
          bannerTimer -= dt;
          if (bannerTimer <= 0) bannerText = null;
        }

        // Update moving cloud floors
        for (const tl of tiles) {
          if (tl.movingSpeed !== 0) {
            tl.x = tl.baseX + Math.sin(tSec * Math.abs(tl.movingSpeed)) * 3.6;
            tl.mesh.position.x = tl.x;
          }
        }

        // Condor Flight
        if (condorMesh) {
          condorX = Math.sin(tSec * 1.45) * 5.2;
          condorMesh.position.set(condorX, condorY + Math.sin(tSec * 4) * 0.35, 0);
        }

        // Update Players
        for (const pl of players) {
          if (pl.invuln > 0) pl.invuln = Math.max(0, pl.invuln - dt);
          if (pl.swingTimer > 0) pl.swingTimer = Math.max(0, pl.swingTimer - dt);

          if (pl.inBubble) {
            const partner = pl.slot === 0 ? p2 : p1;
            pl.bubbleTimer -= dt;
            pl.x += (partner.x - pl.x) * Math.min(1, dt * 6);
            pl.y += (partner.y + 1.4 - pl.y) * Math.min(1, dt * 6);
            if (pl.bubbleTimer <= 0) {
              pl.inBubble = false;
              pl.rig.bubbleMesh.visible = false;
              pl.invuln = 1.8;
              pl.vy = 2;
            }
            continue;
          }

          const mBuf = pl.slot === 0 ? motionP1 : motionP2;
          let moveX = 0;
          let jumpHeld = false;
          if (pl.slot === 0) {
            if (keys.has('a') || (!twoPlayer && keys.has('arrowleft'))) moveX -= 1;
            if (keys.has('d') || (!twoPlayer && keys.has('arrowright'))) moveX += 1;
            if (Math.abs(touch.moveX) > 0.1) moveX += touch.moveX;
            jumpHeld = keys.has(' ') || keys.has('w') || (!twoPlayer && keys.has('arrowup')) || touch.jumpHeld;
          } else {
            if (keys.has('arrowleft')) moveX -= 1;
            if (keys.has('arrowright')) moveX += 1;
            jumpHeld = keys.has('arrowup');
          }
          if (controlMode === 'camera' && mBuf.hasPose) {
            if (Math.abs(mBuf.moveX) > 0.06) moveX = mBuf.moveX;
            if (mBuf.jumpHeld) jumpHeld = true;
            if (mBuf.punchEdge) {
              triggerHammer(pl);
              mBuf.punchEdge = false;
            }
          }

          moveX = THREE.MathUtils.clamp(moveX, -1, 1);
          const jumpEdge = jumpHeld && !pl.prevJumpHeld;
          if (jumpEdge) pl.jumpBuffer = 0.16;
          else if (pl.jumpBuffer > 0) pl.jumpBuffer = Math.max(0, pl.jumpBuffer - dt);
          if (pl.grounded) pl.coyoteTimer = 0.14;
          else if (pl.coyoteTimer > 0) pl.coyoteTimer = Math.max(0, pl.coyoteTimer - dt);

          if (pl.jumpBuffer > 0 && pl.coyoteTimer > 0) {
            pl.vy = 14.8;
            pl.grounded = false;
            pl.coyoteTimer = 0;
            pl.jumpBuffer = 0;
            sfx.playJump();
          }
          pl.prevJumpHeld = jumpHeld;

          pl.vx = moveX * 7.8;
          if (Math.abs(pl.vx) > 0.15) pl.facing = pl.vx > 0 ? 1 : -1;

          pl.x = THREE.MathUtils.clamp(pl.x + pl.vx * dt, -HALF_WALL_X + 0.45, HALF_WALL_X - 0.45);
          pl.vy -= 28 * dt;
          const prevY = pl.y;
          pl.y += pl.vy * dt;
          pl.grounded = false;

          for (const tl of tiles) {
            if (tl.broken) continue;
            const halfW = tl.w * 0.5 + 0.32;
            if (Math.abs(pl.x - tl.x) <= halfW) {
              const top = tl.y + 0.28;
              const bot = tl.y - 0.28;
              if (pl.vy <= 0 && prevY >= top - 0.38 && pl.y <= top + 0.08) {
                pl.y = top;
                pl.vy = 0;
                pl.grounded = true;
                pl.x = THREE.MathUtils.clamp(pl.x + tl.conveyor * dt, -HALF_WALL_X + 0.45, HALF_WALL_X - 0.45);
                if (tl.floor > highestFloor) highestFloor = tl.floor;
              } else if (pl.vy > 0 && prevY + 1.15 <= bot + 0.35 && pl.y + 1.15 >= bot) {
                if (tl.breakable) {
                  tl.broken = true;
                  tl.mesh.visible = false;
                  score += 50;
                  sfx.playCageBreak();
                  spawnIceShards(tl.x, tl.y);
                } else {
                  pl.vy = -2.0;
                  sfx.playShakeBreak();
                }
              }
            }
          }

          // Fall behind mountain bottom check
          const minAllowedY = Math.max(-3, highestFloor * FLOOR_STEP_Y - 12.5);
          if (pl.y < minAllowedY) {
            damagePlayer(pl);
          }

          // Check Condor Summit Victory!
          if (Math.hypot(pl.x - condorX, pl.y + 0.7 - condorY) < 1.85) {
            score += 2000;
            sfx.playVictory();
            phase = 'victory';
            syncHud();
          }

          if (pl.grounded && Math.abs(pl.vx) > 0.25) pl.stride += Math.abs(pl.vx) * dt * 2.4;
        }

        // Veggies
        for (const vg of veggieItems) {
          if (vg.collected) continue;
          vg.mesh.rotation.y += 2.6 * dt;
          for (const pl of players) {
            if (!pl.inBubble && Math.hypot(pl.x - vg.x, pl.y + 0.5 - vg.y) < 1.1) {
              vg.collected = true;
              vg.mesh.visible = false;
              veggies += 1;
              score += vg.points;
              sfx.playLumPickup(veggies);
              showBanner(`BONUS VEGGIE +${vg.points}!`, 1.4);
              break;
            }
          }
        }

        // Enemies
        for (const en of enemies) {
          if (en.stunTimer > 0) {
            en.stunTimer = Math.max(0, en.stunTimer - dt);
            en.mesh.rotation.y += 12 * dt;
            continue;
          }
          en.x += en.vx * dt;
          if (en.x < -HALF_WALL_X + 0.8 || en.x > HALF_WALL_X - 0.8) en.vx *= -1;
          en.mesh.position.set(
            en.x,
            en.kind === 'nitpicker' ? en.y + Math.sin(tSec * 5 + en.floor) * 0.45 : en.y,
            0
          );

          for (const pl of players) {
            if (pl.inBubble) continue;
            if (Math.hypot(pl.x - en.x, pl.y + 0.5 - en.y) < 0.88) {
              if (pl.vy < -0.5 && pl.y > en.y + 0.25) {
                pl.vy = 10.5;
                en.stunTimer = 4.0;
                score += 200;
                spawnIceShards(en.x, en.y + 0.3, 0xfacc15);
                sfx.playEnemyHit(true);
              } else {
                damagePlayer(pl);
              }
            }
          }
        }

        // Shards
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          pt.vy -= 18 * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          if (pt.life <= 0) {
            worldGroup.remove(pt.mesh);
            pt.mesh.geometry.dispose();
            (pt.mesh.material as THREE.Material).dispose();
            particles.splice(i, 1);
          }
        }
      }

      // Visuals
      for (const pl of players) {
        pl.rig.root.position.set(pl.x, pl.y, pl.slot === 1 ? 0.22 : 0);
        pl.rig.root.rotation.y = pl.facing === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
        pl.rig.root.visible = pl.invuln <= 0 || pl.inBubble || Math.floor(tSec * 16) % 2 === 0;
        const swingRatio = pl.swingTimer > 0 ? Math.sin((1 - pl.swingTimer / 0.28) * Math.PI) : 0;
        pl.rig.malletPivot.rotation.x = swingRatio * 1.45;
        const amp = pl.grounded ? Math.min(1, Math.abs(pl.vx) / 6) : 0;
        pl.rig.lLeg.rotation.x = Math.sin(pl.stride) * 0.75 * amp;
        pl.rig.rLeg.rotation.x = -Math.sin(pl.stride) * 0.75 * amp;
      }

      // Smooth Horizontal + Vertical Adaptive Camera (big crisp climbers on landscape screens)
      const isPortrait = camera.aspect < 1.05;
      const isUltrawide = camera.aspect > 2.25;
      const focusY = twoPlayer ? Math.max(p1.y, p2.y) : p1.y;
      const focusX = twoPlayer ? (p1.x + p2.x) * 0.5 : p1.x;
      const targetCamX = THREE.MathUtils.clamp(focusX * 0.62, -9.2, 9.2);
      const targetY = Math.max(isUltrawide ? 2.5 : 3.2, focusY + (isUltrawide ? 1.85 : 2.5));
      const targetZ = isPortrait ? 18.6 : isUltrawide ? 10.2 : 12.2;
      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 6);
      camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 5);
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 6);
      camera.lookAt(camera.position.x, camera.position.y - 0.5, 0);

      renderer.render(scene, camera);

      hudAccum += dt;
      if (hudAccum >= 0.09) {
        hudAccum = 0;
        syncHud();
      }
    };

    rafId = requestAnimationFrame(tick);

    return {
      unmount() {
        cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onOrientationResize);
        resizeObserver?.disconnect();
        disposeGroup(worldGroup);
        envTarget?.dispose();
        pmrem?.dispose();
        renderer.dispose();
        rootEl.remove();
        window.setTimeout(() => {
          try {
            hudRoot.unmount();
          } catch {
            // Ignore teardown race
          }
        }, 0);
      },
      setSoundEnabled(enabled: boolean) {
        sfx.setEnabled(enabled);
      },
      setControlMode(mode: ControlMode) {
        controlMode = mode;
        syncHud();
      },
      applyMotionInput(frame: MotionInputFrame) {
        const s1 = frame.players?.[0] ?? frame;
        motionP1.hasPose = s1.hasPose;
        motionP1.moveX = s1.moveX;
        motionP1.jumpHeld = s1.jumpHeld;
        if (s1.punchTriggered) motionP1.punchEdge = true;

        const s2 = frame.players?.[1] ?? frame.player2;
        if (s2) {
          motionP2.hasPose = s2.hasPose;
          motionP2.moveX = s2.moveX;
          motionP2.jumpHeld = s2.jumpHeld;
          if (s2.punchTriggered) motionP2.punchEdge = true;
        }
      },
    };
  },
};
