import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  StealthHudOverlay,
  type StealthAlertMode,
  type StealthGamePhase,
  type StealthHudState,
  type StealthRadarBlip,
} from '../components/StealthHudOverlay';
import { SoundEffects } from './audio';
import {
  STEALTH_LEVELS,
  type StealthCoverBlock,
  type StealthLevelDef,
} from './stealthLevels';
import {
  createGuardVisionCone,
  createSecurityCameraRig,
  createStealthRig,
  createStealthTexturePack,
  type SecurityCameraRig,
  type StealthCharacterRig,
} from './stealthModels';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
  PlayerMotionState,
} from './types';

const SQUAD_COLORS: Array<{ slot: 1 | 2 | 3 | 4; label: string; hex: number; css: string }> = [
  { slot: 1, label: 'P1', hex: 0x22d3ee, css: '#22d3ee' }, // Cyan
  { slot: 2, label: 'P2', hex: 0xf43f5e, css: '#f43f5e' }, // Crimson
  { slot: 3, label: 'P3', hex: 0x34d399, css: '#34d399' }, // Emerald
  { slot: 4, label: 'P4', hex: 0xfbbf24, css: '#fbbf24' }, // Amber
];

interface Operative {
  slot: 1 | 2 | 3 | 4;
  label: string;
  colorHex: string;
  rig: StealthCharacterRig;
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  downed: boolean;
  reviveProgress: number;
  invuln: number;
  crouching: boolean;
  squatStillTime: number;
  inBox: boolean;
  punchTimer: number;
  comboStep: number;
  comboResetTimer: number;
  kickTimer: number;
  stride: number;
}

interface GuardEntity {
  id: string;
  rig: StealthCharacterRig;
  cone: ReturnType<typeof createGuardVisionCone>;
  waypoints: Array<{ x: number; z: number }>;
  wpIndex: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  visionRange: number;
  visionHalfAngleRad: number;
  hp: number;
  knockedOut: boolean;
  koTimer: number;
  alerted: boolean;
  investigateX: number;
  investigateZ: number;
  investigateTimer: number;
  fireCooldown: number;
  stride: number;
  hitFlash: number;
}

interface CameraEntity {
  id: string;
  rig: SecurityCameraRig;
  x: number;
  z: number;
  height: number;
  baseYaw: number;
  sweepAmpRad: number;
  sweepSpeed: number;
  spotRadius: number;
  currentYaw: number;
  spotX: number;
  spotZ: number;
}

interface EnemyDart {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
}

interface SteamPuff {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
}

export const game5MetalGear: ArcadeGameModule = {
  meta: {
    id: 'shadow-ops-4p',
    title: 'Shadow Ops: Tactical 4P',
    subtitle: '1P / 2P / 4P Co-Op Stealth Action',
    genre: '3D Tactical Stealth',
    players: '1P - 4P Co-Op + Motion',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 4,
    description:
      'Sculpted arctic infiltration inspired by classic tactical espionage. Sneak solo or up to 4-player co-op, crouch still to deploy Cardboard Boxes, execute silent CQC takedowns, and pulse the Soliton Radar!',
    controlsSummary: [
      'WASD / Lean L-R-F: Sneak',
      'C / Hold Squat 1s: Cardboard Box',
      'E or J / Jab: Silent CQC Takedown',
      'Q or K / Knee: CQC Spin Kick',
      'R / Hand-to-Ear: Soliton Radar',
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
    rootEl.appendChild(canvas);

    const hudMount = document.createElement('div');
    hudMount.className = 'pointer-events-none absolute inset-0';
    rootEl.appendChild(hudMount);
    const hudRoot: Root = createRoot(hudMount);

    // Renderer & Environment
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch {
      rootEl.remove();
      throw new Error('WebGL 3D context could not be initialized on this browser.');
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1524);
    scene.fog = new THREE.FogExp2(0x0d1b2e, 0.017);

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.48;
      roomEnv.dispose();
    } catch {
      envTarget = null;
    }

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.2,
      160
    );

    // Arctic moonlight + cool cyan tactical rim lighting
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.45);
    keyLight.position.set(16, 28, 18);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 90;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.95);
    rimLight.position.set(-18, 12, -22);
    scene.add(rimLight);

    const texPack = createStealthTexturePack();

    // Persistent Groups
    const levelGroup = new THREE.Group();
    scene.add(levelGroup);
    const entitiesGroup = new THREE.Group();
    scene.add(entitiesGroup);

    // State
    let controlMode: ControlMode = callbacks.controlMode;
    let squadSize: 1 | 2 | 4 = 1;
    let levelIndex = 0;
    let phase: StealthGamePhase = 'title';
    let alertMode: StealthAlertMode = 'STEALTH';
    let alertTimer = 0;
    let radarPulseTimer = 0;
    let terminalHacked = false;
    let terminalProgress = 0;
    let score = 0;
    let takedowns = 0;
    let bannerText: string | null = null;
    let bannerTimer = 0;

    let operatives: Operative[] = [];
    let guards: GuardEntity[] = [];
    let cameras: CameraEntity[] = [];
    let covers: StealthCoverBlock[] = [];
    let darts: EnemyDart[] = [];
    let steamPuffs: SteamPuff[] = [];
    let terminalRingMat: THREE.MeshBasicMaterial | null = null;
    let extractionPadMat: THREE.MeshBasicMaterial | null = null;
    let steamEmitTimer = 0;

    // Input states (Keyboard + Touch + 4P Motion)
    const keys = new Set<string>();
    const touchState = {
      moveX: 0,
      moveY: 0,
      crouchToggled: false,
      punchEdge: false,
      kickEdge: false,
      radarEdge: false,
    };

    const motionSlots: Array<{
      hasPose: boolean;
      moveX: number;
      moveY: number;
      crouchHeld: boolean;
      punchEdge: boolean;
      kickEdge: boolean;
      radarEdge: boolean;
    }> = Array.from({ length: 4 }, () => ({
      hasPose: false,
      moveX: 0,
      moveY: 0,
      crouchHeld: false,
      punchEdge: false,
      kickEdge: false,
      radarEdge: false,
    }));

    const camLookTarget = new THREE.Vector3(0, 0.8, 12);
    const camPos = new THREE.Vector3(0, 15, 25);

    const showBanner = (text: string, duration = 2.6) => {
      bannerText = text;
      bannerTimer = duration;
    };

    const disposeGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material?.dispose();
            }
          }
        });
      }
    };

    const currentLevel = (): StealthLevelDef => STEALTH_LEVELS[levelIndex];

    const spawnSquad = (keepProgressPositions = false) => {
      const lv = currentLevel();
      const oldOps = [...operatives];

      // Remove old operative meshes from entitiesGroup
      for (const op of oldOps) {
        entitiesGroup.remove(op.rig.root);
      }

      const nextOps: Operative[] = [];
      const spacing = 1.65;
      const startOffset = -((squadSize - 1) * spacing) / 2;

      for (let i = 0; i < squadSize; i++) {
        const cfg = SQUAD_COLORS[i];
        const rig = createStealthRig({
          accentColor: cfg.hex,
          isGuard: false,
          cardboardMaps: texPack.cardboard,
        });

        const existing = keepProgressPositions ? oldOps[i] : undefined;
        const px = existing ? existing.x : lv.spawnCenter.x + startOffset + i * spacing;
        const pz = existing ? existing.z : lv.spawnCenter.z;

        rig.root.position.set(px, 0, pz);
        entitiesGroup.add(rig.root);

        nextOps.push({
          slot: cfg.slot,
          label: cfg.label,
          colorHex: cfg.css,
          rig,
          x: px,
          z: pz,
          yaw: existing ? existing.yaw : Math.PI,
          vx: 0,
          vz: 0,
          hp: existing ? existing.hp : 5,
          maxHp: 5,
          downed: existing ? existing.downed : false,
          reviveProgress: existing ? existing.reviveProgress : 0,
          invuln: 0,
          crouching: existing ? existing.crouching : false,
          squatStillTime: 0,
          inBox: existing ? existing.inBox : false,
          punchTimer: 0,
          comboStep: 0,
          comboResetTimer: 0,
          kickTimer: 0,
          stride: 0,
        });
      }

      operatives = nextOps;
    };

    const buildLevel = (idx: number) => {
      levelIndex = idx;
      const lv = currentLevel();

      disposeGroup(levelGroup);
      disposeGroup(entitiesGroup);
      operatives = [];
      guards = [];
      cameras = [];
      darts = [];
      steamPuffs = [];
      covers = lv.covers;

      alertMode = 'STEALTH';
      alertTimer = 0;
      radarPulseTimer = 0;
      terminalHacked = false;
      terminalProgress = 0;

      // Ground snowfield terrain
      const snowMat = new THREE.MeshStandardMaterial({
        map: texPack.snow.map,
        bumpMap: texPack.snow.bumpMap,
        bumpScale: 0.06,
        roughnessMap: texPack.snow.roughnessMap,
        roughness: 0.9,
        metalness: 0.04,
      });
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(lv.arenaW + 18, lv.arenaD + 18),
        snowMat
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      levelGroup.add(ground);

      // Steel perimeter walkway & boundary walls
      const wallMat = new THREE.MeshStandardMaterial({
        map: texPack.concrete.map,
        bumpMap: texPack.concrete.bumpMap,
        bumpScale: 0.05,
        roughnessMap: texPack.concrete.roughnessMap,
        roughness: 0.8,
        metalness: 0.15,
      });
      const steelMat = new THREE.MeshStandardMaterial({
        map: texPack.steel.map,
        bumpMap: texPack.steel.bumpMap,
        bumpScale: 0.04,
        roughnessMap: texPack.steel.roughnessMap,
        roughness: 0.42,
        metalness: 0.65,
      });
      const hazardMat = new THREE.MeshStandardMaterial({
        map: texPack.hazard.map,
        bumpMap: texPack.hazard.bumpMap,
        bumpScale: 0.03,
        roughnessMap: texPack.hazard.roughnessMap,
        roughness: 0.55,
        metalness: 0.35,
      });

      // Central steel infiltration walkway strip
      const walkway = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, lv.arenaD - 4),
        steelMat
      );
      walkway.rotation.x = -Math.PI / 2;
      walkway.position.y = 0.015;
      walkway.receiveShadow = true;
      levelGroup.add(walkway);

      // Perimeter concrete walls
      const hw = lv.arenaW / 2;
      const hd = lv.arenaD / 2;
      const wallDefs = [
        { x: 0, z: -hd - 1, w: lv.arenaW + 4, d: 2 },
        { x: 0, z: hd + 1, w: lv.arenaW + 4, d: 2 },
        { x: -hw - 1, z: 0, w: 2, d: lv.arenaD + 2 },
        { x: hw + 1, z: 0, w: 2, d: lv.arenaD + 2 },
      ];
      for (const wd of wallDefs) {
        const wm = new THREE.Mesh(new THREE.BoxGeometry(wd.w, 3.6, wd.d), wallMat);
        wm.position.set(wd.x, 1.8, wd.z);
        wm.castShadow = true;
        wm.receiveShadow = true;
        levelGroup.add(wm);
      }

      // Tactical Bunker & Crate Cover Blocks
      for (const c of lv.covers) {
        const mat =
          c.kind === 'concrete' ? wallMat : c.kind === 'hazard' ? hazardMat : steelMat;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), mat);
        mesh.position.set(c.x, c.h / 2, c.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        levelGroup.add(mesh);

        // Hazard trim band along top
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(c.w + 0.08, 0.16, c.d + 0.08),
          c.kind === 'hazard' ? steelMat : hazardMat
        );
        cap.position.set(c.x, c.h + 0.05, c.z);
        levelGroup.add(cap);
      }

      // Objective Terminal Console
      const termGroup = new THREE.Group();
      termGroup.position.set(lv.terminal.x, 0, lv.terminal.z);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.2, 16), steelMat);
      ped.position.y = 0.6;
      ped.castShadow = true;
      termGroup.add(ped);
      const holo = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.4,
        })
      );
      holo.position.y = 1.75;
      termGroup.add(holo);
      terminalRingMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      const tRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.65, 32), terminalRingMat);
      tRing.rotation.x = -Math.PI / 2;
      tRing.position.y = 0.04;
      termGroup.add(tRing);
      levelGroup.add(termGroup);

      // Extraction Helipad Zone
      const extGroup = new THREE.Group();
      extGroup.position.set(lv.extraction.x, 0.03, lv.extraction.z);
      const padBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.12, 24), hazardMat);
      extGroup.add(padBase);
      extractionPadMat = new THREE.MeshBasicMaterial({
        color: 0x475569,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      });
      const extRing = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.45, 32), extractionPadMat);
      extRing.rotation.x = -Math.PI / 2;
      extRing.position.y = 0.08;
      extGroup.add(extRing);
      levelGroup.add(extGroup);

      // Steam Vent Floor Grates
      for (const sv of lv.steamVents) {
        const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.08, 16), steelMat);
        grate.position.set(sv.x, 0.04, sv.z);
        levelGroup.add(grate);
      }

      // Spawn Guards with Volumetric Vision Cones
      for (const gd of lv.guards) {
        const rig = createStealthRig({ accentColor: 0xef4444, isGuard: true });
        const start = gd.waypoints[0];
        rig.root.position.set(start.x, 0, start.z);
        entitiesGroup.add(rig.root);

        const halfRad = (gd.visionHalfAngleDeg * Math.PI) / 180;
        const cone = createGuardVisionCone(gd.visionRange, halfRad, texPack.visionGradient);
        rig.root.add(cone.group);

        guards.push({
          id: gd.id,
          rig,
          cone,
          waypoints: gd.waypoints,
          wpIndex: 1 % gd.waypoints.length,
          x: start.x,
          z: start.z,
          yaw: 0,
          speed: gd.speed,
          visionRange: gd.visionRange,
          visionHalfAngleRad: halfRad,
          hp: 3,
          knockedOut: false,
          koTimer: 0,
          alerted: false,
          investigateX: start.x,
          investigateZ: start.z,
          investigateTimer: 0,
          fireCooldown: 0.8,
          stride: 0,
          hitFlash: 0,
        });
      }

      // Spawn Sweeping Security Cameras
      for (const cd of lv.cameras) {
        const rig = createSecurityCameraRig(cd.spotRadius, cd.height);
        rig.group.position.set(cd.x, 0, cd.z);
        entitiesGroup.add(rig.group);

        cameras.push({
          id: cd.id,
          rig,
          x: cd.x,
          z: cd.z,
          height: cd.height,
          baseYaw: cd.baseYaw,
          sweepAmpRad: (cd.sweepAmpDeg * Math.PI) / 180,
          sweepSpeed: cd.sweepSpeed,
          spotRadius: cd.spotRadius,
          currentYaw: cd.baseYaw,
          spotX: cd.x + Math.sin(cd.baseYaw) * 4.5,
          spotZ: cd.z + Math.cos(cd.baseYaw) * 4.5,
        });
      }

      spawnSquad(false);
      camLookTarget.set(0, 0.9, lv.spawnCenter.z - 2);
      camPos.set(0, 14.5, lv.spawnCenter.z + 10.5);
    };

    const resolveCoverCollision = (x: number, z: number, radius: number): { x: number; z: number } => {
      const lv = currentLevel();
      const hw = lv.arenaW / 2 - radius;
      const hd = lv.arenaD / 2 - radius;
      let nx = Math.max(-hw, Math.min(hw, x));
      let nz = Math.max(-hd, Math.min(hd, z));

      for (const c of covers) {
        const minX = c.x - c.w / 2 - radius;
        const maxX = c.x + c.w / 2 + radius;
        const minZ = c.z - c.d / 2 - radius;
        const maxZ = c.z + c.d / 2 + radius;
        if (nx > minX && nx < maxX && nz > minZ && nz < maxZ) {
          const dxL = Math.abs(nx - minX);
          const dxR = Math.abs(maxX - nx);
          const dzT = Math.abs(nz - minZ);
          const dzB = Math.abs(maxZ - nz);
          const m = Math.min(dxL, dxR, dzT, dzB);
          if (m === dxL) nx = minX;
          else if (m === dxR) nx = maxX;
          else if (m === dzT) nz = minZ;
          else nz = maxZ;
        }
      }
      return { x: nx, z: nz };
    };

    const segmentBlockedByCover = (x1: number, z1: number, x2: number, z2: number): boolean => {
      const steps = 10;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const px = x1 + (x2 - x1) * t;
        const pz = z1 + (z2 - z1) * t;
        for (const c of covers) {
          if (
            px >= c.x - c.w / 2 &&
            px <= c.x + c.w / 2 &&
            pz >= c.z - c.d / 2 &&
            pz <= c.z + c.d / 2
          ) {
            return true;
          }
        }
      }
      return false;
    };

    const triggerAlert = (spotX: number, spotZ: number) => {
      if (alertMode !== 'ALERT') {
        sfx.playHurt();
        showBanner('! ALERT PHASE — EVADE OR NEUTRALIZE GUARDS !', 3.0);
      }
      alertMode = 'ALERT';
      alertTimer = 11.0;
      for (const g of guards) {
        if (!g.knockedOut) {
          g.alerted = true;
          g.investigateX = spotX;
          g.investigateZ = spotZ;
          g.investigateTimer = 7.5;
        }
      }
    };

    const triggerRadarPulse = () => {
      if (radarPulseTimer <= 0.2) {
        sfx.playLumPickup(2);
        showBanner('SOLITON RADAR PULSE — VISION CONES ILLUMINATED', 2.2);
      }
      radarPulseTimer = 4.0;
    };

    const performCqcPunch = (op: Operative) => {
      if (op.downed || op.punchTimer > 0.08) return;
      op.inBox = false;
      op.squatStillTime = 0;
      op.comboStep = op.comboResetTimer > 0 ? (op.comboStep % 3) + 1 : 1;
      op.comboResetTimer = 0.65;
      op.punchTimer = 0.26;
      sfx.playPunch(op.comboStep === 3);

      const fwdX = Math.sin(op.yaw);
      const fwdZ = Math.cos(op.yaw);

      for (const g of guards) {
        if (g.knockedOut) continue;
        const dx = g.x - op.x;
        const dz = g.z - op.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 2.25) continue;

        const dirX = dx / Math.max(0.01, dist);
        const dirZ = dz / Math.max(0.01, dist);
        const facingDot = fwdX * dirX + fwdZ * dirZ;
        if (facingDot < 0.15) continue;

        // Check if attacking from behind an unaware guard -> Silent CQC Takedown!
        const guardFwdX = Math.sin(g.yaw);
        const guardFwdZ = Math.cos(g.yaw);
        const behindDot = dirX * guardFwdX + dirZ * guardFwdZ;
        if (!g.alerted && behindDot > 0.2) {
          g.hp = 0;
          g.knockedOut = true;
          g.koTimer = 18.0;
          g.alerted = false;
          takedowns += 1;
          score += 250;
          sfx.playShakeBreak();
          showBanner(`${op.label} SILENT CQC TAKEDOWN! +250`, 1.8);
        } else {
          const dmg = op.comboStep === 3 ? 2 : 1;
          g.hp -= dmg;
          g.hitFlash = 0.18;
          g.x += dirX * 0.45;
          g.z += dirZ * 0.45;
          if (g.hp <= 0) {
            g.knockedOut = true;
            g.koTimer = 15.0;
            g.alerted = false;
            takedowns += 1;
            score += 150;
            sfx.playEnemyHit(true);
          } else {
            g.alerted = true;
            g.investigateX = op.x;
            g.investigateZ = op.z;
            g.investigateTimer = 5.0;
            sfx.playEnemyHit(false);
          }
        }
      }
    };

    const performCqcKick = (op: Operative) => {
      if (op.downed || op.kickTimer > 0.08) return;
      op.inBox = false;
      op.squatStillTime = 0;
      op.kickTimer = 0.34;
      sfx.playKick(false);

      for (const g of guards) {
        if (g.knockedOut) continue;
        const dx = g.x - op.x;
        const dz = g.z - op.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 2.45) {
          const nx = dx / Math.max(0.01, dist);
          const nz = dz / Math.max(0.01, dist);
          g.hp -= 2;
          g.hitFlash = 0.22;
          g.x += nx * 1.1;
          g.z += nz * 1.1;
          if (g.hp <= 0) {
            g.knockedOut = true;
            g.koTimer = 15.0;
            g.alerted = false;
            takedowns += 1;
            score += 175;
            sfx.playEnemyHit(true);
          } else {
            g.alerted = true;
            g.investigateX = op.x;
            g.investigateZ = op.z;
            sfx.playEnemyHit(false);
          }
        }
      }
    };

    const damageOperative = (op: Operative, dmg: number) => {
      if (op.downed || op.invuln > 0) return;
      op.hp = Math.max(0, op.hp - dmg);
      op.invuln = 1.1;
      op.inBox = false;
      sfx.playHurt();
      if (op.hp <= 0) {
        op.downed = true;
        op.reviveProgress = 0;
        if (squadSize > 1) {
          showBanner(`${op.label} DOWN! Teammate stand close for 2s to revive!`, 2.6);
        }
      }
    };

    const animateCharacterRig = (
      rig: StealthCharacterRig,
      opts: {
        speed: number;
        stride: number;
        crouching: boolean;
        inBox: boolean;
        downed: boolean;
        punchTimer: number;
        comboStep: number;
        kickTimer: number;
        hitFlash: number;
        timeSec: number;
      }
    ) => {
      if (rig.boxDisguise) {
        rig.boxDisguise.visible = opts.inBox && !opts.downed;
        if (opts.inBox) {
          rig.boxDisguise.position.y = Math.sin(opts.timeSec * 3.5) * 0.015;
        }
      }
      rig.visual.visible = !opts.inBox;
      if (opts.inBox) return;

      if (opts.downed) {
        rig.visual.rotation.x = -Math.PI / 2 + 0.12;
        rig.visual.position.y = 0.25;
        rig.pelvis.position.y = 0.88;
        return;
      }

      rig.visual.rotation.x = 0;
      rig.visual.position.y = 0;

      const crouchLerp = opts.crouching ? 1 : 0;
      rig.pelvis.position.y = 0.88 - crouchLerp * 0.34;
      rig.torso.rotation.x = crouchLerp * 0.32 + Math.min(0.16, opts.speed * 0.025);

      const walkAmp = Math.min(1, opts.speed / 4.2);
      const s = Math.sin(opts.stride);
      const c = Math.cos(opts.stride);

      // Legs
      if (opts.kickTimer > 0) {
        const kt = opts.kickTimer / 0.34;
        rig.visual.rotation.y = (1 - kt) * Math.PI * 2;
        rig.rHip.rotation.x = -1.35;
        rig.rKnee.rotation.x = 0.15;
        rig.lHip.rotation.x = 0.2;
        rig.lKnee.rotation.x = 0.25;
      } else {
        rig.visual.rotation.y = 0;
        rig.lHip.rotation.x = s * 0.65 * walkAmp - crouchLerp * 0.55;
        rig.rHip.rotation.x = -s * 0.65 * walkAmp - crouchLerp * 0.55;
        rig.lKnee.rotation.x = Math.max(0, -c * 0.75 * walkAmp) + crouchLerp * 0.95;
        rig.rKnee.rotation.x = Math.max(0, c * 0.75 * walkAmp) + crouchLerp * 0.95;
      }

      // Arms & CQC Punch Combo
      if (opts.punchTimer > 0) {
        const pt = Math.sin((opts.punchTimer / 0.26) * Math.PI);
        if (opts.comboStep === 2) {
          rig.lShoulder.rotation.x = -1.55 * pt;
          rig.lElbow.rotation.x = -0.15;
          rig.rShoulder.rotation.x = 0.3;
          rig.rElbow.rotation.x = -0.85;
        } else {
          rig.rShoulder.rotation.x = -1.65 * pt;
          rig.rElbow.rotation.x = -0.15;
          rig.lShoulder.rotation.x = 0.25;
          rig.lElbow.rotation.x = -0.85;
        }
        rig.torso.rotation.y = (opts.comboStep === 2 ? 0.38 : -0.38) * pt;
      } else {
        rig.torso.rotation.y = 0;
        rig.lShoulder.rotation.x = -s * 0.52 * walkAmp - 0.18;
        rig.rShoulder.rotation.x = s * 0.52 * walkAmp - 0.18;
        rig.lElbow.rotation.x = -0.55 - crouchLerp * 0.35;
        rig.rElbow.rotation.x = -0.55 - crouchLerp * 0.35;
      }

      // Flowing bandana wave
      if (rig.bandanaLeft && rig.bandanaRight) {
        const wind = 0.12 + walkAmp * 0.35;
        rig.bandanaLeft.rotation.y = Math.sin(opts.timeSec * 6.5) * wind;
        rig.bandanaLeft.rotation.x = -0.12 - walkAmp * 0.24;
        rig.bandanaRight.rotation.y = Math.cos(opts.timeSec * 6.1) * wind;
        rig.bandanaRight.rotation.x = -0.14 - walkAmp * 0.22;
      }

      rig.visorMat.emissiveIntensity = opts.hitFlash > 0 ? 3.5 : 1.5;
    };

    const syncHud = () => {
      const lv = currentLevel();
      const radarBlips: StealthRadarBlip[] = [];

      radarBlips.push({
        x: lv.terminal.x,
        z: lv.terminal.z,
        yaw: 0,
        kind: 'terminal',
        color: terminalHacked ? '#34d399' : '#fbbf24',
      });
      radarBlips.push({
        x: lv.extraction.x,
        z: lv.extraction.z,
        yaw: 0,
        kind: 'extraction',
        color: terminalHacked ? '#34d399' : '#64748b',
      });
      for (const cam of cameras) {
        radarBlips.push({
          x: cam.x,
          z: cam.z,
          yaw: cam.currentYaw,
          kind: 'camera',
          color: '#22d3ee',
        });
      }
      for (const g of guards) {
        radarBlips.push({
          x: g.x,
          z: g.z,
          yaw: g.yaw,
          kind: 'guard',
          color: '#f43f5e',
          alerted: g.alerted,
          knockedOut: g.knockedOut,
        });
      }
      for (const op of operatives) {
        radarBlips.push({
          x: op.x,
          z: op.z,
          yaw: op.yaw,
          kind: 'player',
          color: op.downed ? '#94a3b8' : op.colorHex,
        });
      }

      const hudState: StealthHudState = {
        phase,
        squadSize,
        controlMode,
        levelIndex,
        totalLevels: STEALTH_LEVELS.length,
        levelName: lv.name,
        levelSubtitle: lv.subtitle,
        alertMode,
        alertTimer,
        radarPulseTimer,
        terminalHacked,
        terminalProgress,
        terminalLabel: lv.terminal.label,
        score,
        takedowns,
        arenaW: lv.arenaW,
        arenaD: lv.arenaD,
        squad: operatives.map((op) => ({
          slot: op.slot,
          label: op.label,
          colorHex: op.colorHex,
          hp: op.hp,
          maxHp: op.maxHp,
          downed: op.downed,
          reviveProgress: op.reviveProgress,
          crouching: op.crouching,
          inBox: op.inBox,
          boxCharge: Math.min(1, op.squatStillTime / 1.0),
          comboStep: op.comboStep,
        })),
        radarBlips,
        bannerText,
      };

      hudRoot.render(
        React.createElement(StealthHudOverlay, {
          state: hudState,
          onSelectSquad: (size: 1 | 2 | 4) => {
            sfx.unlock();
            squadSize = size;
            spawnSquad(phase === 'paused');
            syncHud();
          },
          onStartMission: () => {
            sfx.unlock();
            phase = 'playing';
            showBanner(`INFILTRATE: ${currentLevel().name.toUpperCase()}`, 2.4);
            syncHud();
          },
          onTogglePause: () => {
            if (phase === 'playing') phase = 'paused';
            else if (phase === 'paused') phase = 'playing';
            syncHud();
          },
          onRestartMission: () => {
            sfx.unlock();
            score = 0;
            takedowns = 0;
            buildLevel(0);
            phase = 'playing';
            syncHud();
          },
          onNextStage: () => {
            sfx.unlock();
            buildLevel(levelIndex + 1);
            phase = 'playing';
            syncHud();
          },
          onControlModeChange: (mode: ControlMode) => {
            controlMode = mode;
            callbacks.onRequestControlModeChange(mode);
            syncHud();
          },
          onTouchMove: (x: number, y: number) => {
            touchState.moveX = x;
            touchState.moveY = y;
          },
          onTouchPunch: (pressed: boolean) => {
            if (pressed) touchState.punchEdge = true;
          },
          onTouchKick: (pressed: boolean) => {
            if (pressed) touchState.kickEdge = true;
          },
          onTouchCrouchToggle: () => {
            touchState.crouchToggled = !touchState.crouchToggled;
          },
          onTouchRadarPulse: () => {
            touchState.radarEdge = true;
          },
          onExitToLobby: () => callbacks.onExitToLobby(),
        })
      );
    };

    // Keyboard & Resize listeners
    const onKeyDown = (e: KeyboardEvent) => {
      sfx.unlock();
      const k = e.key.toLowerCase();
      if (!e.repeat) {
        if (k === 'e' || k === 'j' || k === ' ') {
          touchState.punchEdge = true;
        }
        if (k === 'q' || k === 'k') {
          touchState.kickEdge = true;
        }
        if (k === 'r') {
          touchState.radarEdge = true;
        }
        if (k === 'p' || k === 'escape') {
          if (phase === 'playing') phase = 'paused';
          else if (phase === 'paused') phase = 'playing';
          syncHud();
        }
      }
      keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    const onResize = () => {
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      const asp = w / h;
      camera.aspect = asp;
      camera.fov = asp < 1.0 ? 54 : asp > 2.4 ? 41 : 46;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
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
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);
    onResize();

    buildLevel(0);
    syncHud();

    // Main loop
    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now * 0.001;

      if (phase === 'playing') {
        const lv = currentLevel();

        if (bannerTimer > 0) {
          bannerTimer -= dt;
          if (bannerTimer <= 0) bannerText = null;
        }
        if (radarPulseTimer > 0) {
          radarPulseTimer = Math.max(0, radarPulseTimer - dt);
        }
        if (alertTimer > 0) {
          alertTimer = Math.max(0, alertTimer - dt);
          if (alertTimer <= 0) {
            if (alertMode === 'ALERT') {
              alertMode = 'CAUTION';
              alertTimer = 5.0;
              for (const g of guards) g.alerted = false;
              showBanner('EVASION / CAUTION — STAY OUT OF SIGHT', 2.2);
            } else {
              alertMode = 'STEALTH';
            }
          }
        }

        // Update operatives
        for (let idx = 0; idx < operatives.length; idx++) {
          const op = operatives[idx];
          if (op.invuln > 0) op.invuln = Math.max(0, op.invuln - dt);
          if (op.punchTimer > 0) op.punchTimer = Math.max(0, op.punchTimer - dt);
          if (op.comboResetTimer > 0) op.comboResetTimer = Math.max(0, op.comboResetTimer - dt);
          if (op.kickTimer > 0) op.kickTimer = Math.max(0, op.kickTimer - dt);

          const m = motionSlots[idx];

          if (op.downed) {
            op.vx = 0;
            op.vz = 0;
            // Check if any living teammate stands next to this downed operative for 2 seconds
            let saviorNearby = false;
            for (const mate of operatives) {
              if (mate !== op && !mate.downed) {
                const dist = Math.hypot(mate.x - op.x, mate.z - op.z);
                if (dist <= 2.2) {
                  saviorNearby = true;
                  break;
                }
              }
            }
            if (saviorNearby) {
              op.reviveProgress = Math.min(1, op.reviveProgress + dt / 2.0);
              if (op.reviveProgress >= 1) {
                op.downed = false;
                op.hp = 3;
                op.invuln = 1.8;
                op.reviveProgress = 0;
                sfx.playCageBreak();
                showBanner(`${op.label} REVIVED!`, 2.0);
              }
            } else {
              op.reviveProgress = Math.max(0, op.reviveProgress - dt * 0.4);
            }
            if (op.rig.reviveRing) {
              op.rig.reviveRing.visible = true;
              const s = 0.85 + op.reviveProgress * 0.35;
              op.rig.reviveRing.scale.set(s, s, 1);
            }
          } else {
            if (op.rig.reviveRing) op.rig.reviveRing.visible = false;

            let mx = 0;
            let mz = 0;
            let crouch = false;

            if (idx === 0) {
              if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
              if (keys.has('d') || keys.has('arrowright')) mx += 1;
              if (keys.has('w') || keys.has('arrowup')) mz -= 1;
              if (keys.has('s') || keys.has('arrowdown')) mz += 1;
              if (Math.hypot(touchState.moveX, touchState.moveY) > 0.08) {
                mx += touchState.moveX;
                mz += touchState.moveY;
              }
              if (keys.has('c') || keys.has('shift') || touchState.crouchToggled) {
                crouch = true;
              }
              if (touchState.punchEdge) {
                performCqcPunch(op);
                touchState.punchEdge = false;
              }
              if (touchState.kickEdge) {
                performCqcKick(op);
                touchState.kickEdge = false;
              }
              if (touchState.radarEdge) {
                triggerRadarPulse();
                touchState.radarEdge = false;
              }
            }

            // Merge camera motion input if this slot has a tracked skeleton
            if (controlMode === 'camera' && m?.hasPose) {
              if (Math.abs(m.moveX) > 0.05) mx = m.moveX;
              if (Math.abs(m.moveY) > 0.05) mz = -m.moveY;
              if (m.crouchHeld) crouch = true;
              if (m.punchEdge) {
                performCqcPunch(op);
                m.punchEdge = false;
              }
              if (m.kickEdge) {
                performCqcKick(op);
                m.kickEdge = false;
              }
              if (m.radarEdge) {
                triggerRadarPulse();
                m.radarEdge = false;
              }
            }

            const mag = Math.hypot(mx, mz);
            if (mag > 1) {
              mx /= mag;
              mz /= mag;
            }

            op.crouching = crouch;
            const moveSpeed = crouch ? (op.inBox ? 1.8 : 3.2) : 5.6;
            op.vx = mx * moveSpeed;
            op.vz = mz * moveSpeed;

            const actualSpeed = Math.hypot(op.vx, op.vz);
            if (crouch && actualSpeed < 0.55) {
              op.squatStillTime += dt;
              if (op.squatStillTime >= 1.0 && !op.inBox) {
                op.inBox = true;
                sfx.playLumPickup(0);
                showBanner(`${op.label} CARDBOARD BOX DEPLOYED`, 1.6);
              }
            } else {
              op.squatStillTime = 0;
              if (!crouch || actualSpeed > 2.1) {
                op.inBox = false;
              }
            }

            const resolved = resolveCoverCollision(op.x + op.vx * dt, op.z + op.vz * dt, 0.42);
            op.x = resolved.x;
            op.z = resolved.z;

            if (actualSpeed > 0.25) {
              const targetYaw = Math.atan2(op.vx, op.vz);
              let diff = targetYaw - op.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              op.yaw += diff * Math.min(1, dt * 12);
              op.stride += actualSpeed * dt * 2.2;
            }
          }

          op.rig.root.position.set(op.x, 0, op.z);
          op.rig.root.rotation.y = op.yaw;
          animateCharacterRig(op.rig, {
            speed: Math.hypot(op.vx, op.vz),
            stride: op.stride,
            crouching: op.crouching,
            inBox: op.inBox,
            downed: op.downed,
            punchTimer: op.punchTimer,
            comboStep: op.comboStep,
            kickTimer: op.kickTimer,
            hitFlash: op.invuln > 0.85 ? 1 : 0,
            timeSec,
          });
        }

        // Check total squad defeat
        const livingOps = operatives.filter((o) => !o.downed);
        if (livingOps.length === 0) {
          phase = 'gameover';
          syncHud();
        }

        // Terminal hack check
        if (!terminalHacked) {
          const hackingOp = livingOps.find(
            (o) => Math.hypot(o.x - lv.terminal.x, o.z - lv.terminal.z) <= 2.35
          );
          if (hackingOp) {
            terminalProgress = Math.min(1, terminalProgress + dt / 1.8);
            if (terminalProgress >= 1) {
              terminalHacked = true;
              score += 400;
              sfx.playCageBreak();
              showBanner('TERMINAL HACKED! PROCEED TO EXTRACTION HELIPAD!', 3.2);
              if (terminalRingMat) terminalRingMat.color.setHex(0x34d399);
              if (extractionPadMat) extractionPadMat.color.setHex(0x34d399);
            }
          }
        } else {
          // Extraction check
          const extracted = livingOps.some(
            (o) => Math.hypot(o.x - lv.extraction.x, o.z - lv.extraction.z) <= 2.6
          );
          if (extracted) {
            score += 600 + livingOps.length * 100;
            sfx.playVictory();
            if (levelIndex + 1 < STEALTH_LEVELS.length) {
              phase = 'stage-clear';
            } else {
              phase = 'victory';
            }
            syncHud();
          }
        }

        // Update Guards & Vision Detection
        for (const g of guards) {
          if (g.hitFlash > 0) g.hitFlash = Math.max(0, g.hitFlash - dt);

          if (g.knockedOut) {
            g.koTimer -= dt;
            g.cone.group.visible = false;
            g.rig.root.position.set(g.x, 0, g.z);
            animateCharacterRig(g.rig, {
              speed: 0,
              stride: 0,
              crouching: false,
              inBox: false,
              downed: true,
              punchTimer: 0,
              comboStep: 0,
              kickTimer: 0,
              hitFlash: 0,
              timeSec,
            });
            if (g.koTimer <= 0) {
              g.knockedOut = false;
              g.hp = 3;
              g.cone.group.visible = true;
            }
            continue;
          }

          g.cone.group.visible = true;
          const pulseActive = radarPulseTimer > 0;
          const coneHex = g.alerted ? 0xf43f5e : pulseActive ? 0x22d3ee : 0x38bdf8;
          g.cone.floorMat.color.setHex(coneHex);
          g.cone.volumeMat.color.setHex(coneHex);
          g.cone.floorMat.opacity = pulseActive ? 0.56 : g.alerted ? 0.44 : 0.28;
          g.cone.volumeMat.opacity = pulseActive ? 0.34 : 0.16;

          // Choose target waypoint or chase/investigate target
          let tx = g.waypoints[g.wpIndex].x;
          let tz = g.waypoints[g.wpIndex].z;
          let moveSpeed = g.speed;

          if (g.alerted && livingOps.length > 0) {
            // Chase closest visible or known living player
            let closest = livingOps[0];
            let bestD = Infinity;
            for (const op of livingOps) {
              const d = Math.hypot(op.x - g.x, op.z - g.z);
              if (d < bestD) {
                bestD = d;
                closest = op;
              }
            }
            tx = closest.x;
            tz = closest.z;
            moveSpeed = g.speed * 1.35;

            g.fireCooldown -= dt;
            if (
              g.fireCooldown <= 0 &&
              bestD <= 10.5 &&
              !segmentBlockedByCover(g.x, g.z, closest.x, closest.z)
            ) {
              g.fireCooldown = 1.35;
              const dx = closest.x - g.x;
              const dz = closest.z - g.z;
              const len = Math.max(0.01, Math.hypot(dx, dz));
              const dartMesh = new THREE.Mesh(
                new THREE.SphereGeometry(0.14, 10, 8),
                new THREE.MeshBasicMaterial({ color: 0xfb7185 })
              );
              dartMesh.position.set(g.x, 1.15, g.z);
              entitiesGroup.add(dartMesh);
              darts.push({
                mesh: dartMesh,
                x: g.x,
                z: g.z,
                vx: (dx / len) * 11.5,
                vz: (dz / len) * 11.5,
                life: 1.5,
              });
              sfx.playKnifeThrow();
            }
          }

          const toX = tx - g.x;
          const toZ = tz - g.z;
          const distToTarget = Math.hypot(toX, toZ);
          let stepSpeed = 0;

          if (distToTarget > (g.alerted ? 3.2 : 0.35)) {
            const nx = toX / distToTarget;
            const nz = toZ / distToTarget;
            const resolved = resolveCoverCollision(
              g.x + nx * moveSpeed * dt,
              g.z + nz * moveSpeed * dt,
              0.42
            );
            g.x = resolved.x;
            g.z = resolved.z;
            stepSpeed = moveSpeed;

            const desiredYaw = Math.atan2(nx, nz);
            let diff = desiredYaw - g.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            g.yaw += diff * Math.min(1, dt * 7);
            g.stride += moveSpeed * dt * 2.1;
          } else if (!g.alerted) {
            g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
          }

          g.rig.root.position.set(g.x, 0, g.z);
          g.rig.root.rotation.y = g.yaw;
          animateCharacterRig(g.rig, {
            speed: stepSpeed,
            stride: g.stride,
            crouching: false,
            inBox: false,
            downed: false,
            punchTimer: 0,
            comboStep: 0,
            kickTimer: 0,
            hitFlash: g.hitFlash,
            timeSec,
          });

          // Vision Cone Detection against non-boxed living operatives
          const gFwdX = Math.sin(g.yaw);
          const gFwdZ = Math.cos(g.yaw);
          const cosThresh = Math.cos(g.visionHalfAngleRad);

          for (const op of livingOps) {
            const dx = op.x - g.x;
            const dz = op.z - g.z;
            const d = Math.hypot(dx, dz);
            if (op.inBox && d > 1.25) continue; // Cardboard box fools guards unless bumped!
            const effectiveRange = op.crouching ? g.visionRange * 0.72 : g.visionRange;
            if (d <= effectiveRange) {
              const dot = (dx / Math.max(0.01, d)) * gFwdX + (dz / Math.max(0.01, d)) * gFwdZ;
              if (dot >= cosThresh && !segmentBlockedByCover(g.x, g.z, op.x, op.z)) {
                triggerAlert(op.x, op.z);
              }
            }
          }
        }

        // Update Sweeping Security Cameras
        for (const cam of cameras) {
          cam.currentYaw =
            cam.baseYaw + Math.sin(timeSec * cam.sweepSpeed) * cam.sweepAmpRad;
          cam.rig.swivel.rotation.y = cam.currentYaw;
          cam.spotX = cam.x + Math.sin(cam.currentYaw) * 4.5;
          cam.spotZ = cam.z + Math.cos(cam.currentYaw) * 4.5;

          const pulseActive = radarPulseTimer > 0;
          const camColor = alertMode === 'ALERT' ? 0xf43f5e : pulseActive ? 0xfbbf24 : 0x22d3ee;
          cam.rig.beamMat.color.setHex(camColor);
          cam.rig.beamMat.opacity = pulseActive ? 0.34 : 0.16;
          cam.rig.spotMat.color.setHex(camColor);
          cam.rig.ledMat.color.setHex(camColor);

          for (const op of livingOps) {
            if (op.inBox) continue; // Stationary box evades optical camera!
            if (Math.hypot(op.x - cam.spotX, op.z - cam.spotZ) <= cam.spotRadius) {
              triggerAlert(op.x, op.z);
            }
          }
        }

        // Update Enemy Stun Darts
        for (let i = darts.length - 1; i >= 0; i--) {
          const d = darts[i];
          d.life -= dt;
          d.x += d.vx * dt;
          d.z += d.vz * dt;
          d.mesh.position.set(d.x, 1.15, d.z);

          let remove = d.life <= 0 || segmentBlockedByCover(d.x, d.z, d.x, d.z);
          for (const c of covers) {
            if (
              d.x >= c.x - c.w / 2 &&
              d.x <= c.x + c.w / 2 &&
              d.z >= c.z - c.d / 2 &&
              d.z <= c.z + c.d / 2
            ) {
              remove = true;
              break;
            }
          }
          if (!remove) {
            for (const op of livingOps) {
              if (Math.hypot(op.x - d.x, op.z - d.z) <= 0.65) {
                damageOperative(op, 1);
                remove = true;
                break;
              }
            }
          }
          if (remove) {
            entitiesGroup.remove(d.mesh);
            d.mesh.geometry.dispose();
            (d.mesh.material as THREE.Material).dispose();
            darts.splice(i, 1);
          }
        }

        // Steam Vents atmospheric puffs
        steamEmitTimer += dt;
        if (steamEmitTimer >= 0.28) {
          steamEmitTimer = 0;
          for (const sv of lv.steamVents) {
            const pMat = new THREE.MeshBasicMaterial({
              color: 0xdbeafe,
              transparent: true,
              opacity: 0.32,
              depthWrite: false,
            });
            const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), pMat);
            pMesh.position.set(sv.x, 0.2, sv.z);
            entitiesGroup.add(pMesh);
            steamPuffs.push({
              mesh: pMesh,
              x: sv.x + (Math.random() - 0.5) * 0.25,
              z: sv.z + (Math.random() - 0.5) * 0.25,
              y: 0.2,
              vy: 1.3 + Math.random() * 0.6,
              life: 0,
              maxLife: 1.4,
            });
          }
        }
        for (let i = steamPuffs.length - 1; i >= 0; i--) {
          const sp = steamPuffs[i];
          sp.life += dt;
          sp.y += sp.vy * dt;
          const t = sp.life / sp.maxLife;
          sp.mesh.position.set(sp.x, sp.y, sp.z);
          const sc = 1 + t * 2.2;
          sp.mesh.scale.set(sc, sc, sc);
          (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - t);
          if (t >= 1) {
            entitiesGroup.remove(sp.mesh);
            sp.mesh.geometry.dispose();
            (sp.mesh.material as THREE.Material).dispose();
            steamPuffs.splice(i, 1);
          }
        }
      }

      // Dynamic Squad-Framing Camera (tracks all living players & zooms out as they spread apart)
      const camPool = operatives.filter((o) => !o.downed);
      const frameList = camPool.length > 0 ? camPool : operatives;
      if (frameList.length > 0) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;
        for (const op of frameList) {
          minX = Math.min(minX, op.x);
          maxX = Math.max(maxX, op.x);
          minZ = Math.min(minZ, op.z);
          maxZ = Math.max(maxZ, op.z);
        }
        const cx = (minX + maxX) / 2;
        const cz = (minZ + maxZ) / 2;
        const spread = Math.max(maxX - minX, (maxZ - minZ) * 1.15);
        const zoomOut = Math.min(13.5, spread * 0.52);

        const wideScale = camera.aspect > 2.3 ? 0.92 : 1;
        const desiredLook = new THREE.Vector3(cx, 0.9, cz - 1.2);
        const desiredPos = new THREE.Vector3(
          cx,
          (13.5 + zoomOut * 0.72) * wideScale,
          cz + (11.2 + zoomOut * 0.85) * wideScale
        );
        camLookTarget.lerp(desiredLook, 1 - Math.exp(-5.5 * dt));
        camPos.lerp(desiredPos, 1 - Math.exp(-5.5 * dt));
        camera.position.copy(camPos);
        camera.lookAt(camLookTarget);
      }

      renderer.render(scene, camera);

      hudTick += dt;
      if (hudTick >= 0.08) {
        hudTick = 0;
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
        disposeGroup(levelGroup);
        disposeGroup(entitiesGroup);
        texPack.dispose();
        envTarget?.dispose();
        pmrem?.dispose();
        renderer.dispose();
        rootEl.remove();
        window.setTimeout(() => {
          try {
            hudRoot.unmount();
          } catch {
            // Ignore deferred React root teardown errors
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
        const list: PlayerMotionState[] =
          frame.players && frame.players.length > 0 ? frame.players : [frame];
        for (let i = 0; i < 4; i++) {
          const p = list[i];
          const slot = motionSlots[i];
          if (!p || !p.hasPose) {
            slot.hasPose = false;
            slot.moveX = 0;
            slot.moveY = 0;
            slot.crouchHeld = false;
            continue;
          }
          slot.hasPose = true;
          slot.moveX = p.moveX;
          slot.moveY = p.moveY;
          slot.crouchHeld = p.crouchHeld;
          if (p.punchTriggered) slot.punchEdge = true;
          if (p.kickTriggered) slot.kickEdge = true;
          if (p.radarTriggered) slot.radarEdge = true;
        }
      },
    };
  },
};
