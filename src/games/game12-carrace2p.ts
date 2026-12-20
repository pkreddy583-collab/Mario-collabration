import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CarRaceHudOverlay,
  type CarRaceHudState,
  type CarRacePhase,
  type RacerHudSlot,
} from '../components/CarRaceHudOverlay';
import { SoundEffects } from './audio';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

interface CarRig {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Mesh[];
  flameL: THREE.Mesh;
  flameR: THREE.Mesh;
}

interface RacerState {
  slot: 0 | 1;
  label: string;
  colorHex: number;
  colorCss: string;
  rig: CarRig;
  u: number; // parametric track coordinate 0..1
  lateral: number; // -HALF_TRACK .. +HALF_TRACK
  speed: number;
  steerAngle: number;
  nitro: number;
  boostTimer: number;
  lap: number;
  maxCheckpoint: number;
  totalProgress: number;
  finished: boolean;
}

interface BoostPad {
  u: number;
  lateral: number;
  mesh: THREE.Mesh;
}

interface TurboOrb {
  u: number;
  lateral: number;
  mesh: THREE.Mesh;
  cooldown: number;
}

interface MotionBuf {
  hasPose: boolean;
  moveX: number;
  fakeRunSpeed: number;
  punchEdge: boolean;
}

const TRACK_DEFS = [
  { name: 'Sunset Circuit', skyHex: 0x1e293b, groundHex: 0x1e3a2f, roadHex: 0x334155, rx: 54, rz: 32, lobe: 0.22 },
  { name: 'Neon Cyber GP', skyHex: 0x090d24, groundHex: 0x111827, roadHex: 0x1e293b, rx: 60, rz: 36, lobe: 0.34 },
  { name: 'Alpine Drift', skyHex: 0x082f49, groundHex: 0x14532d, roadHex: 0x475569, rx: 64, rz: 34, lobe: -0.28 },
];

const TOTAL_LAPS = 3;
const HALF_TRACK_W = 5.4;

const _ptA = new THREE.Vector3();
const _ptB = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _right = new THREE.Vector3();
const _camTarget1 = new THREE.Vector3();
const _camTarget2 = new THREE.Vector3();
const _sharedCamPos = new THREE.Vector3();

function evalTrackPoint(u: number, trackIdx: number, out: THREE.Vector3): THREE.Vector3 {
  const tr = TRACK_DEFS[trackIdx];
  const th = ((u % 1) + 1) % 1 * Math.PI * 2;
  const mod = 1 + tr.lobe * Math.sin(th * 2) + 0.12 * Math.cos(th * 3);
  const x = Math.cos(th) * tr.rx * mod;
  const z = Math.sin(th) * tr.rz * mod;
  const y = 1.6 * Math.sin(th * 2);
  return out.set(x, y, z);
}

function createCarRig(colorHex: number): CarRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paintMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.62, roughness: 0.22 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.3 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.25 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.9, roughness: 0.1 });

  // Sculpted tapered monocoque fuselage (+Z forward)
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, 2.2, 16), paintMat);
  nose.rotation.x = Math.PI * 0.5;
  nose.scale.set(1.15, 1.0, 0.62);
  nose.position.set(0, 0.46, 0.85);
  nose.castShadow = true;
  body.add(nose);

  const rearBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.35, 10, 16), paintMat);
  rearBody.rotation.x = Math.PI * 0.5;
  rearBody.scale.set(1.2, 1.0, 0.68);
  rearBody.position.set(0, 0.54, -0.65);
  rearBody.castShadow = true;
  body.add(rearBody);

  // Aerodynamic Sidepods with dark radiator intakes
  for (const sx of [-0.62, 0.62]) {
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.15, 8, 12), paintMat);
    pod.rotation.x = Math.PI * 0.5;
    pod.position.set(sx, 0.42, -0.35);
    body.add(pod);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), carbonMat);
    intake.rotation.x = Math.PI * 0.5;
    intake.position.set(sx, 0.44, 0.32);
    body.add(intake);
  }

  // Open Cockpit Halo + Visible Sculpted 3D Driver with Helmet & Tinted Visor
  const cockpitWell = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.3, 14), carbonMat);
  cockpitWell.position.set(0, 0.62, -0.05);
  body.add(cockpitWell);

  const driverShoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 8, 12), wingMat);
  driverShoulders.rotation.z = Math.PI * 0.5;
  driverShoulders.position.set(0, 0.72, -0.08);
  body.add(driverShoulders);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), paintMat);
  helmet.position.set(0, 0.92, -0.02);
  body.add(helmet);

  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.11, 16, 1, false, -0.9, 1.8), visorMat);
  visor.position.set(0, 0.92, 0.01);
  body.add(visor);

  const haloBar = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 8, 18, Math.PI), carbonMat);
  haloBar.rotation.x = Math.PI * 0.38;
  haloBar.position.set(0, 0.85, 0.06);
  body.add(haloBar);

  // Dual-Plane Wings + Endplates
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 0.52), wingMat);
  frontWing.position.set(0, 0.25, 1.85);
  body.add(frontWing);

  const rearSpoiler = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 0.54), paintMat);
  rearSpoiler.position.set(0, 1.08, -1.62);
  body.add(rearSpoiler);

  const wheels: THREE.Mesh[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.36, 18);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.39, 14);
  const wPos: [number, number, number][] = [
    [-0.95, 0.38, 1.15],
    [0.95, 0.38, 1.15],
    [-0.95, 0.38, -1.15],
    [0.95, 0.38, -1.15],
  ];
  for (const [wx, wy, wz] of wPos) {
    const w = new THREE.Mesh(tireGeo, carbonMat);
    w.rotation.z = Math.PI * 0.5;
    w.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    w.add(rim);
    body.add(w);
    wheels.push(w);
  }

  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 10), flameMat);
  flameL.rotation.x = -Math.PI * 0.5;
  flameL.position.set(-0.32, 0.46, -2.05);
  flameL.visible = false;
  const flameR = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 10), flameMat);
  flameR.rotation.x = -Math.PI * 0.5;
  flameR.position.set(0.32, 0.46, -2.05);
  flameR.visible = false;
  body.add(flameL, flameR);

  return { root, body, wheels, flameL, flameR };
}

export const game12CarRace2p: ArcadeGameModule = {
  meta: {
    id: 'turbo-twin-racer-2p',
    title: 'Turbo Twin Racer 2P',
    subtitle: 'Split-Screen & Same-Screen 3D Grand Prix',
    genre: '2P 3D Circuit Racer',
    players: '1P vs AI / 2P Split or Same-Screen',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 2,
    description:
      'Head-to-head 2-player 3D Grand Prix! Toggle Split-Screen or Same-Screen Overhead Chase Cam, steer with Camera Motion or Keys, hit Nitro pads, and take the 3-lap checkered flag!',
    controlsSummary: [
      'P1: WASD + E/Space (Nitro) · P2: Arrows + Enter',
      'Camera (2P): Lean L/R Steer · Fake-Run Turbo Gas',
      'Throw Hand: Fire Nitro Boost!',
      'Switch Split-Screen 2P or Same-Screen Chase Cam anytime',
    ],
    accentColor: 'amber',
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
    scene.background = new THREE.Color(TRACK_DEFS[0].skyHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const cam1 = new THREE.PerspectiveCamera(58, 16 / 9, 0.2, 260);
    const cam2 = new THREE.PerspectiveCamera(58, 16 / 9, 0.2, 260);
    const sharedCam = new THREE.PerspectiveCamera(52, 16 / 9, 0.2, 280);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sun.position.set(30, 55, 25);
    sun.castShadow = true;
    scene.add(sun);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let phase: CarRacePhase = 'title';
    let controlMode: ControlMode = callbacks.controlMode;
    let twoPlayer = true;
    let sameScreenCam = false;
    let trackIndex = 0;
    let winnerLabel: string | null = null;
    let bannerText: string | null = null;
    let bannerTimer = 0;

    let boostPads: BoostPad[] = [];
    let turboOrbs: TurboOrb[] = [];
    let racers: [RacerState, RacerState] | null = null;

    const keys = new Set<string>();
    const touchState = { moveX: 0, brake: false, nitroEdge: false };
    const motion: [MotionBuf, MotionBuf] = [
      { hasPose: false, moveX: 0, fakeRunSpeed: 0, punchEdge: false },
      { hasPose: false, moveX: 0, fakeRunSpeed: 0, punchEdge: false },
    ];

    function setBanner(msg: string, dur = 2.2): void {
      bannerText = msg;
      bannerTimer = dur;
    }

    function clearWorld(): void {
      while (worldGroup.children.length > 0) {
        worldGroup.remove(worldGroup.children[0]);
      }
      boostPads = [];
      turboOrbs = [];
      racers = null;
    }

    function buildTrack(idx: number): void {
      clearWorld();
      const tr = TRACK_DEFS[idx];
      scene.background = new THREE.Color(tr.skyHex);
      winnerLabel = null;

      // Ground plane
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(240, 180),
        new THREE.MeshStandardMaterial({ color: tr.groundHex, roughness: 0.92 })
      );
      ground.rotation.x = -Math.PI * 0.5;
      ground.position.y = -2.2;
      ground.receiveShadow = true;
      worldGroup.add(ground);

      // Build ribbon segments & red/white curbs around closed spline
      const SEGMENTS = 140;
      const roadMat = new THREE.MeshStandardMaterial({ color: tr.roadHex, roughness: 0.65 });
      const curbRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
      const curbWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

      for (let i = 0; i < SEGMENTS; i++) {
        const u0 = i / SEGMENTS;
        const u1 = (i + 1) / SEGMENTS;
        evalTrackPoint(u0, idx, _ptA);
        evalTrackPoint(u1, idx, _ptB);
        _tan.subVectors(_ptB, _ptA);
        const segLen = _tan.length() + 0.4;
        const midX = (_ptA.x + _ptB.x) * 0.5;
        const midY = (_ptA.y + _ptB.y) * 0.5;
        const midZ = (_ptA.z + _ptB.z) * 0.5;
        const yaw = Math.atan2(_tan.x, _tan.z);

        const slab = new THREE.Mesh(new THREE.BoxGeometry(HALF_TRACK_W * 2, 0.35, segLen), roadMat);
        slab.position.set(midX, midY - 0.18, midZ);
        slab.rotation.y = yaw;
        slab.receiveShadow = true;
        worldGroup.add(slab);

        const cMat = i % 2 === 0 ? curbRed : curbWhite;
        _right.set(_tan.z, 0, -_tan.x).normalize();
        for (const side of [-1, 1]) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, segLen), cMat);
          curb.position.set(midX + _right.x * side * (HALF_TRACK_W + 0.3), midY, midZ + _right.z * side * (HALF_TRACK_W + 0.3));
          curb.rotation.y = yaw;
          worldGroup.add(curb);
        }
      }

      // Checkered Start/Finish Gantry at u = 0
      evalTrackPoint(0, idx, _ptA);
      evalTrackPoint(0.01, idx, _ptB);
      _tan.subVectors(_ptB, _ptA);
      const startYaw = Math.atan2(_tan.x, _tan.z);
      const gantry = new THREE.Group();
      const postL = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 5.5, 0.7),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc })
      );
      postL.position.set(-HALF_TRACK_W - 0.5, 2.7, 0);
      const postR = postL.clone();
      postR.position.x = HALF_TRACK_W + 0.5;
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(HALF_TRACK_W * 2 + 1.8, 1.1, 0.6),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35 })
      );
      banner.position.set(0, 5.2, 0);
      gantry.add(postL, postR, banner);
      gantry.position.copy(_ptA);
      gantry.rotation.y = startYaw;
      worldGroup.add(gantry);

      // Nitro Boost Pads & Floating Turbo Orbs
      for (let b = 0; b < 7; b++) {
        const u = (b + 0.5) / 7;
        const lat = (b % 2 === 0 ? -1 : 1) * 2.1;
        evalTrackPoint(u, idx, _ptA);
        evalTrackPoint(u + 0.005, idx, _ptB);
        _tan.subVectors(_ptB, _ptA).normalize();
        _right.set(_tan.z, 0, -_tan.x);

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.14, 3.2),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        pad.position.set(_ptA.x + _right.x * lat, _ptA.y + 0.08, _ptA.z + _right.z * lat);
        pad.rotation.y = Math.atan2(_tan.x, _tan.z);
        worldGroup.add(pad);
        boostPads.push({ u, lateral: lat, mesh: pad });

        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.6, 0),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.7 })
        );
        orb.position.set(_ptA.x - _right.x * lat, _ptA.y + 0.85, _ptA.z - _right.z * lat);
        worldGroup.add(orb);
        turboOrbs.push({ u, lateral: -lat, mesh: orb, cooldown: 0 });
      }

      const rig1 = createCarRig(0x22d3ee);
      const rig2 = createCarRig(0xf43f5e);
      worldGroup.add(rig1.root, rig2.root);

      racers = [
        {
          slot: 0,
          label: 'P1',
          colorHex: 0x22d3ee,
          colorCss: '#22d3ee',
          rig: rig1,
          u: 0.992,
          lateral: -2.0,
          speed: 0,
          steerAngle: 0,
          nitro: 100,
          boostTimer: 0,
          lap: 1,
          maxCheckpoint: 0,
          totalProgress: -0.008,
          finished: false,
        },
        {
          slot: 1,
          label: twoPlayer ? 'P2' : 'CPU',
          colorHex: 0xf43f5e,
          colorCss: '#f43f5e',
          rig: rig2,
          u: 0.992,
          lateral: 2.0,
          speed: 0,
          steerAngle: 0,
          nitro: 100,
          boostTimer: 0,
          lap: 1,
          maxCheckpoint: 0,
          totalProgress: -0.008,
          finished: false,
        },
      ];

      setBanner(`GRAND PRIX ${idx + 1}: ${tr.name.toUpperCase()} — 3 LAPS!`, 2.4);
    }

    function positionCarMesh(r: RacerState, cam: THREE.PerspectiveCamera, isLeadSameScreen = false): void {
      evalTrackPoint(r.u, trackIndex, _ptA);
      evalTrackPoint(r.u + 0.004, trackIndex, _ptB);
      _tan.subVectors(_ptB, _ptA).normalize();
      _right.set(_tan.z, 0, -_tan.x).normalize();

      r.rig.root.position.set(
        _ptA.x + _right.x * r.lateral,
        _ptA.y,
        _ptA.z + _right.z * r.lateral
      );
      const trackYaw = Math.atan2(_tan.x, _tan.z);
      r.rig.root.rotation.y = trackYaw - r.steerAngle * 0.25;
      r.rig.flameL.visible = r.boostTimer > 0;
      r.rig.flameR.visible = r.boostTimer > 0;

      if (!isLeadSameScreen) {
        const backDist = 7.4 + (r.boostTimer > 0 ? 1.2 : 0);
        const targetPos = r.slot === 0 ? _camTarget1 : _camTarget2;
        targetPos.set(
          r.rig.root.position.x - _tan.x * backDist,
          r.rig.root.position.y + 3.4,
          r.rig.root.position.z - _tan.z * backDist
        );
        cam.position.lerp(targetPos, 0.14);
        cam.lookAt(
          r.rig.root.position.x + _tan.x * 6,
          r.rig.root.position.y + 1.1,
          r.rig.root.position.z + _tan.z * 6
        );
      }
    }

    function stepRace(dt: number): void {
      if (!racers) return;
      if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0) bannerText = null;
      }

      for (const orb of turboOrbs) {
        orb.mesh.rotation.y += dt * 3.5;
        if (orb.cooldown > 0) {
          orb.cooldown -= dt;
          orb.mesh.visible = orb.cooldown <= 0;
        }
      }

      for (const r of racers) {
        r.label = r.slot === 0 ? 'P1' : twoPlayer ? 'P2' : 'CPU';
        if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);

        let steer = 0;
        let throttle = 1;
        let wantNitro = false;

        if (r.slot === 0) {
          if (keys.has('KeyA')) steer -= 1;
          if (keys.has('KeyD')) steer += 1;
          if (keys.has('KeyS') || touchState.brake) throttle = 0.25;
          if (keys.has('KeyE') || keys.has('Space') || touchState.nitroEdge) wantNitro = true;
          steer += touchState.moveX;
          if (controlMode === 'camera' && motion[0].hasPose) {
            if (Math.abs(motion[0].moveX) > 0.1) steer = THREE.MathUtils.clamp(motion[0].moveX * 1.4, -1, 1);
            if (motion[0].fakeRunSpeed > 0.25) throttle = 1.18;
            if (motion[0].punchEdge) {
              wantNitro = true;
              motion[0].punchEdge = false;
            }
          }
        } else if (twoPlayer) {
          if (keys.has('ArrowLeft')) steer -= 1;
          if (keys.has('ArrowRight')) steer += 1;
          if (keys.has('ArrowDown')) throttle = 0.25;
          if (keys.has('Enter') || keys.has('ShiftRight')) wantNitro = true;
          if (controlMode === 'camera' && motion[1].hasPose) {
            if (Math.abs(motion[1].moveX) > 0.1) steer = THREE.MathUtils.clamp(motion[1].moveX * 1.4, -1, 1);
            if (motion[1].fakeRunSpeed > 0.25) throttle = 1.18;
            if (motion[1].punchEdge) {
              wantNitro = true;
              motion[1].punchEdge = false;
            }
          }
        } else {
          // Smart CPU rival in 1P vs AI mode
          const leaderU = racers[0].totalProgress;
          const aiDiff = leaderU - r.totalProgress;
          throttle = THREE.MathUtils.clamp(0.95 + aiDiff * 2.2, 0.78, 1.15);
          const targetLat = Math.sin(r.u * Math.PI * 6) * 2.4;
          steer = THREE.MathUtils.clamp((targetLat - r.lateral) * 0.45, -0.7, 0.7);
          if (r.nitro >= 60 && aiDiff > 0.04) wantNitro = true;
        }

        if (wantNitro && r.nitro >= 30 && r.boostTimer <= 0) {
          r.nitro = Math.max(0, r.nitro - 40);
          r.boostTimer = 1.5;
          sfx.playShakeBreak();
        }
        r.nitro = Math.min(100, r.nitro + dt * 7.5);

        const maxSpd = (r.boostTimer > 0 ? 0.072 : 0.048) * throttle;
        r.speed = THREE.MathUtils.lerp(r.speed, maxSpd, dt * 3.2);
        r.steerAngle = THREE.MathUtils.lerp(r.steerAngle, THREE.MathUtils.clamp(steer, -1, 1), dt * 8);
        r.lateral = THREE.MathUtils.clamp(r.lateral + r.steerAngle * dt * 11.5, -HALF_TRACK_W + 0.9, HALF_TRACK_W - 0.9);

        const prevU = r.u;
        r.u = (r.u + r.speed * dt) % 1;

        // Checkpoints & Lap tracking
        if (r.u > 0.3 && r.u < 0.45 && r.maxCheckpoint === 0) r.maxCheckpoint = 1;
        if (r.u > 0.65 && r.u < 0.85 && r.maxCheckpoint === 1) r.maxCheckpoint = 2;
        if (prevU > 0.85 && r.u < 0.15 && r.maxCheckpoint === 2) {
          r.maxCheckpoint = 0;
          r.lap += 1;
          sfx.playLumPickup(r.lap);
          if (r.lap > TOTAL_LAPS && !r.finished) {
            r.finished = true;
            winnerLabel = r.label;
            sfx.playVictory();
            phase = 'victory';
            pushHud();
          } else {
            setBanner(`${r.label} LAP ${r.lap}/${TOTAL_LAPS}!`, 1.8);
          }
        }
        r.totalProgress = (r.lap - 1) + r.u;

        // Boost pads
        for (const pad of boostPads) {
          if (Math.abs(r.u - pad.u) < 0.015 && Math.abs(r.lateral - pad.lateral) < 1.8) {
            r.boostTimer = Math.max(r.boostTimer, 1.3);
            sfx.playMushroomBounce();
          }
        }
        // Turbo Orbs
        for (const orb of turboOrbs) {
          if (orb.cooldown <= 0 && Math.abs(r.u - orb.u) < 0.015 && Math.abs(r.lateral - orb.lateral) < 1.5) {
            orb.cooldown = 6.0;
            orb.mesh.visible = false;
            r.nitro = Math.min(100, r.nitro + 45);
            sfx.playLumPickup(1);
          }
        }

        // Same-Screen rubber band assist when Same-Screen Cam is active
        if (sameScreenCam && racers) {
          const other = racers[r.slot === 0 ? 1 : 0];
          const gap = other.totalProgress - r.totalProgress;
          if (gap > 0.08) {
            r.u = (r.u + dt * 0.025) % 1;
          }
        }

        for (const w of r.rig.wheels) {
          w.rotation.x += r.speed * dt * 220;
        }
      }
      touchState.nitroEdge = false;

      positionCarMesh(racers[0], cam1, sameScreenCam);
      positionCarMesh(racers[1], cam2, sameScreenCam);

      if (sameScreenCam) {
        const midX = (racers[0].rig.root.position.x + racers[1].rig.root.position.x) * 0.5;
        const midZ = (racers[0].rig.root.position.z + racers[1].rig.root.position.z) * 0.5;
        const spread = Math.hypot(
          racers[0].rig.root.position.x - racers[1].rig.root.position.x,
          racers[0].rig.root.position.z - racers[1].rig.root.position.z
        );
        _sharedCamPos.set(midX, 22 + Math.min(26, spread * 0.8), midZ + 22 + Math.min(24, spread * 0.7));
        sharedCam.position.lerp(_sharedCamPos, 0.1);
        sharedCam.lookAt(midX, 0.5, midZ);
      }
    }

    function renderViewports(): void {
      const w = rootEl.clientWidth || 800;
      const h = rootEl.clientHeight || 500;
      const isPortrait = w < h;

      if (sameScreenCam) {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        const asp = w / Math.max(1, h);
        sharedCam.aspect = asp;
        sharedCam.fov = isPortrait ? 60 : asp > 2.4 ? 42 : 48;
        sharedCam.updateProjectionMatrix();
        renderer.render(scene, sharedCam);
        return;
      }

      renderer.setScissorTest(true);
      if (isPortrait) {
        const halfH = Math.floor(h * 0.5);
        // P1 Top Half
        cam1.aspect = w / Math.max(1, halfH);
        cam1.fov = 62;
        cam1.updateProjectionMatrix();
        renderer.setViewport(0, halfH, w, h - halfH);
        renderer.setScissor(0, halfH, w, h - halfH);
        renderer.render(scene, cam1);

        // P2 Bottom Half
        cam2.aspect = w / Math.max(1, halfH);
        cam2.fov = 62;
        cam2.updateProjectionMatrix();
        renderer.setViewport(0, 0, w, halfH);
        renderer.setScissor(0, 0, w, halfH);
        renderer.render(scene, cam2);
      } else {
        const halfW = Math.floor(w * 0.5);
        const splitAsp = halfW / Math.max(1, h);
        const splitFov = splitAsp > 1.75 ? 48 : 54;
        // P1 Left Half
        cam1.aspect = splitAsp;
        cam1.fov = splitFov;
        cam1.updateProjectionMatrix();
        renderer.setViewport(0, 0, halfW, h);
        renderer.setScissor(0, 0, halfW, h);
        renderer.render(scene, cam1);

        // P2 Right Half
        cam2.aspect = (w - halfW) / Math.max(1, h);
        cam2.fov = splitFov;
        cam2.updateProjectionMatrix();
        renderer.setViewport(halfW, 0, w - halfW, h);
        renderer.setScissor(halfW, 0, w - halfW, h);
        renderer.render(scene, cam2);
      }
    }

    function pushHud(): void {
      if (!racers) return;
      const [r1, r2] = racers;
      const p1First = r1.totalProgress >= r2.totalProgress;
      const toSlot = (r: RacerState, isFirst: boolean): RacerHudSlot => ({
        label: r.label,
        colorCss: r.colorCss,
        rank: isFirst ? 1 : 2,
        lap: r.lap,
        totalLaps: TOTAL_LAPS,
        speedMph: Math.round(r.speed * 3100),
        nitro: r.nitro,
        finished: r.finished,
      });

      const state: CarRaceHudState = {
        phase,
        controlMode,
        twoPlayer,
        sameScreenCam,
        trackIndex,
        trackCount: TRACK_DEFS.length,
        trackName: TRACK_DEFS[trackIndex].name,
        winnerLabel,
        bannerText,
        racers: [toSlot(r1, p1First), toSlot(r2, !p1First)],
      };

      hudRoot.render(
        React.createElement(CarRaceHudOverlay, {
          hud: state,
          onStart: () => {
            sfx.unlock();
            phase = 'playing';
            buildTrack(trackIndex);
            pushHud();
          },
          onTogglePause: () => {
            phase = phase === 'playing' ? 'paused' : 'playing';
            pushHud();
          },
          onRestart: () => {
            sfx.unlock();
            phase = 'playing';
            buildTrack(trackIndex);
            pushHud();
          },
          onNextTrack: () => {
            trackIndex = (trackIndex + 1) % TRACK_DEFS.length;
            phase = 'playing';
            buildTrack(trackIndex);
            pushHud();
          },
          onSelectTrack: (idx) => {
            trackIndex = idx;
            buildTrack(trackIndex);
            pushHud();
          },
          onToggleTwoPlayer: (two) => {
            twoPlayer = two;
            buildTrack(trackIndex);
            pushHud();
          },
          onToggleSameScreenCam: (same) => {
            sameScreenCam = same;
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
          onTouchNitro: () => {
            touchState.nitroEdge = true;
          },
          onTouchBrake: (pressed) => {
            touchState.brake = pressed;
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
    buildTrack(0);
    if (racers) {
      positionCarMesh(racers[0], cam1, false);
      positionCarMesh(racers[1], cam2, false);
    }
    pushHud();

    let hudAcc = 0;
    function animate(now: number): void {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (phase === 'playing') {
        stepRace(dt);
        hudAcc += dt;
        if (hudAcc > 0.14) {
          hudAcc = 0;
          pushHud();
        }
      }
      renderViewports();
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
        renderer.setScissorTest(false);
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
        for (let i = 0; i < 2; i++) {
          const src = frame.players[i] ?? (i === 0 ? frame : undefined);
          const dst = motion[i];
          if (!src || !src.hasPose) {
            dst.hasPose = false;
            continue;
          }
          dst.hasPose = true;
          dst.moveX = src.moveX;
          dst.fakeRunSpeed = src.fakeRunSpeed ?? 0;
          if (src.punchTriggered) dst.punchEdge = true;
        }
      },
    };
  },
};
