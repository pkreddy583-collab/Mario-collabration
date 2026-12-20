import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SlugHudOverlay,
  type SlugHudState,
  type SlugPhase,
} from '../components/SlugHudOverlay';
import { SoundEffects } from './audio';
import {
  SLUG_MISSIONS,
  type SlugMissionDef,
  type SlugWeaponKind,
} from './slugLevels';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

interface SoldierRig {
  root: THREE.Group;
  visual: THREE.Group;
  torso: THREE.Group;
  gunPivot: THREE.Group;
  muzzleFlash: THREE.Mesh;
  tankGroup?: THREE.Group;
  leftFoot: THREE.Object3D;
  rightFoot: THREE.Object3D;
}

interface PlayerState {
  slot: 1 | 2;
  rig: SoldierRig;
  x: number;
  y: number;
  vy: number;
  facing: 1 | -1;
  aimUp: boolean;
  crouching: boolean;
  grounded: boolean;
  hp: number;
  invuln: number;
  fireCooldown: number;
  muzzleTimer: number;
  motionBurstTimer: number;
  inTank: boolean;
  tankArmor: number;
  stride: number;
}

interface Bullet {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  fromPlayer: boolean;
  isGrenade?: boolean;
  isPiercing?: boolean;
  life: number;
  hitIds: Set<number>;
}

interface RebelEnemy {
  id: number;
  kind: 'rifle' | 'flank' | 'bazooka' | 'para' | 'pillbox' | 'miniboss' | 'boss';
  mesh: THREE.Group;
  chute?: THREE.Mesh;
  rotor?: THREE.Group;
  x: number;
  y: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  speed: number;
  fireTimer: number;
  vehicleKind?: 'apc' | 'tank' | 'gunship' | 'mech';
  bossPhase: number;
  hitFlash: number;
}

interface CrateEntity {
  id: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  reward: SlugWeaponKind | 'heal' | 'grenades';
  broken: boolean;
}

interface BarrelEntity {
  id: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  exploded: boolean;
}

interface PowEntity {
  id: number;
  mesh: THREE.Group;
  x: number;
  freed: boolean;
}

interface TankPickupEntity {
  mesh: THREE.Group;
  x: number;
  taken: boolean;
}

interface PickupDrop {
  mesh: THREE.Group;
  reward: SlugWeaponKind | 'heal' | 'grenades';
  x: number;
  y: number;
  phase: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SlugTexturePack {
  road: THREE.CanvasTexture;
  steel: THREE.CanvasTexture;
  crate: THREE.CanvasTexture;
  dispose: () => void;
}

const SLUG_STORAGE_KEY = 'iron_slug_cleared_v1';
const _v1 = new THREE.Vector3();

function loadCleared(): number[] {
  try {
    const raw = localStorage.getItem(SLUG_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function saveCleared(idx: number, current: number[]): number[] {
  if (current.includes(idx)) return current;
  const next = [...current, idx].sort((a, b) => a - b);
  try {
    localStorage.setItem(SLUG_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
  return next;
}

function createSlugTextures(
  renderer: THREE.WebGLRenderer,
  groundHex: number,
  trimHex: number
): SlugTexturePack {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const gCol = new THREE.Color(groundHex);
  const tCol = new THREE.Color(trimHex);

  // 1. Tactical Road / Dirt Texture
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = `#${gCol.getHexString()}`;
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 1 + Math.random() * 3;
    rctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.08)';
    rctx.fillRect(x, y, w, w);
  }
  // Tire tread marks & dashed road trim
  rctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  rctx.fillRect(0, 74, 256, 18);
  rctx.fillRect(0, 162, 256, 18);
  rctx.fillStyle = `#${tCol.getHexString()}`;
  for (let x = 0; x < 256; x += 48) {
    rctx.fillRect(x, 124, 26, 6);
  }
  const road = new THREE.CanvasTexture(roadCanvas);
  road.colorSpace = THREE.SRGBColorSpace;
  road.wrapS = THREE.RepeatWrapping;
  road.wrapT = THREE.RepeatWrapping;
  road.repeat.set(90, 2);
  road.anisotropy = maxAniso;

  // 2. Riveted Steel Plate Texture
  const steelCanvas = document.createElement('canvas');
  steelCanvas.width = 128;
  steelCanvas.height = 128;
  const sctx = steelCanvas.getContext('2d')!;
  sctx.fillStyle = '#475569';
  sctx.fillRect(0, 0, 128, 128);
  sctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  sctx.lineWidth = 3;
  sctx.strokeRect(4, 4, 120, 120);
  sctx.fillStyle = '#94a3b8';
  [12, 114].forEach((rx) =>
    [12, 114].forEach((ry) => {
      sctx.beginPath();
      sctx.arc(rx, ry, 4, 0, Math.PI * 2);
      sctx.fill();
    })
  );
  const steel = new THREE.CanvasTexture(steelCanvas);
  steel.colorSpace = THREE.SRGBColorSpace;
  steel.wrapS = THREE.RepeatWrapping;
  steel.wrapT = THREE.RepeatWrapping;
  steel.anisotropy = maxAniso;

  // 3. Stenciled Wooden Crate Texture
  const crateCanvas = document.createElement('canvas');
  crateCanvas.width = 128;
  crateCanvas.height = 128;
  const cctx = crateCanvas.getContext('2d')!;
  cctx.fillStyle = '#b45309';
  cctx.fillRect(0, 0, 128, 128);
  cctx.strokeStyle = '#78350f';
  cctx.lineWidth = 10;
  cctx.strokeRect(5, 5, 118, 118);
  cctx.beginPath();
  cctx.moveTo(10, 10);
  cctx.lineTo(118, 118);
  cctx.stroke();
  const crate = new THREE.CanvasTexture(crateCanvas);
  crate.colorSpace = THREE.SRGBColorSpace;
  crate.anisotropy = maxAniso;

  return {
    road,
    steel,
    crate,
    dispose: () => {
      road.dispose();
      steel.dispose();
      crate.dispose();
    },
  };
}

function buildSoldierRig(
  vestHex: number,
  bandanaHex: number,
  includeTank: boolean
): SoldierRig {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const vestMat = new THREE.MeshStandardMaterial({ color: vestHex, roughness: 0.52, metalness: 0.14 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba8c, roughness: 0.56 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62 });
  const bandMat = new THREE.MeshStandardMaterial({ color: bandanaHex, roughness: 0.42 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.24 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.2 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.65 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.25 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.72 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12 });

  // Sculpted articulated legs & combat boots (+X forward)
  const buildLeg = (zOffset: number, xInit: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xInit, 0, zOffset);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 6, 12), pantsMat);
    thigh.position.set(-0.02, 0.36, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.17, 6, 12), bootMat);
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.05, 0.11, 0);
    boot.castShadow = true;
    leg.add(boot);

    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.18, 4, 10), beltMat);
    sole.rotation.z = Math.PI / 2;
    sole.scale.set(0.45, 1, 1.04);
    sole.position.set(0.05, 0.045, 0);
    leg.add(sole);

    return leg;
  };

  const leftFoot = buildLeg(-0.15, -0.06);
  visual.add(leftFoot);

  const rightFoot = buildLeg(0.15, 0.06);
  visual.add(rightFoot);

  // Articulated Upper Body (+X forward)
  const torso = new THREE.Group();
  torso.position.y = 0.85;
  visual.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.3, 8, 14), vestMat);
  chest.scale.set(0.92, 1, 1.06);
  chest.castShadow = true;
  torso.add(chest);

  const armorPlate = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.2, 6, 12), vestMat);
  armorPlate.scale.set(0.5, 1, 0.96);
  armorPlate.position.set(0.15, 0.04, 0);
  torso.add(armorPlate);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.09, 16), beltMat);
  belt.position.y = -0.17;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.11), goldMat);
  buckle.position.set(0.24, -0.17, 0);
  torso.add(buckle);

  // Backpack & bedroll on back (-X)
  const backpack = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 6, 12), packMat);
  backpack.scale.set(0.75, 1, 1.12);
  backpack.position.set(-0.27, 0.02, 0);
  backpack.castShadow = true;
  torso.add(backpack);

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 12), bandMat);
  bedroll.rotation.x = Math.PI / 2;
  bedroll.position.set(-0.27, 0.25, 0);
  torso.add(bedroll);

  // Sculpted head with hair, expressive eyes, nose & flowing bandana (+X forward)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.52, 0);
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.252, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.rotation.z = 0.12;
  headGroup.add(hairCap);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
  nose.position.set(0.245, -0.02, 0);
  headGroup.add(nose);

  [-0.085, 0.085].forEach((ez) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 10), scleraMat);
    sclera.scale.set(0.65, 1.1, 0.9);
    sclera.position.set(0.205, 0.035, ez);
    headGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), pupilMat);
    pupil.position.set(0.232, 0.035, ez);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 4, 6), hairMat);
    brow.rotation.x = Math.PI / 2;
    brow.rotation.y = ez > 0 ? -0.18 : 0.18;
    brow.position.set(0.22, 0.095, ez);
    headGroup.add(brow);
  });

  const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.045, 8, 20), bandMat);
  bandana.rotation.x = Math.PI / 2;
  bandana.position.y = 0.08;
  headGroup.add(bandana);

  // Flowing bandana twin ribbons pointing behind head (-X)
  [-0.05, 0.05].forEach((rz, idx) => {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 4, 8), bandMat);
    tail.rotation.z = Math.PI / 2 + (idx === 0 ? 0.24 : 0.42);
    tail.position.set(-0.34, 0.04 - idx * 0.04, rz);
    headGroup.add(tail);
  });

  // Left support arm gripping forward (+X)
  const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), vestMat);
  leftShoulder.position.set(0.02, 0.16, -0.25);
  torso.add(leftShoulder);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 6, 10), skinMat);
  leftArm.rotation.z = -Math.PI * 0.38;
  leftArm.rotation.y = -0.3;
  leftArm.position.set(0.16, 0.06, -0.22);
  torso.add(leftArm);

  const leftGlove = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), bootMat);
  leftGlove.position.set(0.3, 0.04, -0.06);
  torso.add(leftGlove);

  // Right shoulder & articulated gun arm
  const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), vestMat);
  rightShoulder.position.set(0.0, 0.16, 0.25);
  torso.add(rightShoulder);

  const gunPivot = new THREE.Group();
  gunPivot.position.set(0.14, 0.08, 0.22);
  torso.add(gunPivot);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.2, 6, 10), skinMat);
  rightArm.rotation.z = Math.PI / 2;
  rightArm.position.set(0.04, 0.0, 0.04);
  gunPivot.add(rightArm);

  const rightGlove = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), bootMat);
  rightGlove.position.set(0.15, -0.02, 0.01);
  gunPivot.add(rightGlove);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.09), packMat);
  stock.position.set(0.05, 0.0, 0);
  gunPivot.add(stock);

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.11), gunMat);
  receiver.position.set(0.24, 0.02, 0);
  gunPivot.add(receiver);

  const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.07), chromeMat);
  magazine.rotation.z = 0.2;
  magazine.position.set(0.28, -0.1, 0);
  gunPivot.add(magazine);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.42, 12), chromeMat);
  barrel.rotation.z = -Math.PI / 2;
  barrel.position.set(0.54, 0.03, 0);
  gunPivot.add(barrel);

  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.36, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  muzzleFlash.rotation.z = -Math.PI / 2;
  muzzleFlash.position.set(0.86, 0.03, 0);
  muzzleFlash.visible = false;
  gunPivot.add(muzzleFlash);

  let tankGroup: THREE.Group | undefined;
  if (includeTank) {
    tankGroup = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.3 });
    const treadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
    const tread = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.5, 6, 12), treadMat);
    tread.rotation.z = Math.PI / 2;
    tread.scale.set(1, 1, 2.2);
    tread.position.y = 0.26;
    tankGroup.add(tread);

    // Tank drive wheels with rims
    [-0.65, 0, 0.65].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.28, 16), hullMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.24, 0);
      tankGroup!.add(wheel);
    });

    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.85, 8, 14), hullMat);
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(0.95, 1, 1.28);
    hull.position.y = 0.78;
    hull.castShadow = true;
    tankGroup.add(hull);

    const turretDome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 14), hullMat);
    turretDome.position.set(-0.05, 1.1, 0);
    tankGroup.add(turretDome);

    const headlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    headlight.position.set(0.84, 0.78, 0.35);
    tankGroup.add(headlight);

    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 1.48, 14), gunMat);
    cannon.rotation.z = -Math.PI / 2;
    cannon.position.set(1.02, 0.92, 0);
    tankGroup.add(cannon);

    tankGroup.visible = false;
    visual.add(tankGroup);
  }

  return {
    root,
    visual,
    torso,
    gunPivot,
    muzzleFlash,
    tankGroup,
    leftFoot,
    rightFoot,
  };
}

function buildEnemyMesh(
  kind: RebelEnemy['kind'],
  vehicleKind: RebelEnemy['vehicleKind']
): { mesh: THREE.Group; chute?: THREE.Mesh; rotor?: THREE.Group } {
  const g = new THREE.Group();
  let chute: THREE.Mesh | undefined;
  let rotor: THREE.Group | undefined;

  if (kind === 'boss' || kind === 'miniboss') {
    const isMini = kind === 'miniboss';
    const scale = isMini ? 0.76 : 1.08;
    const color =
      vehicleKind === 'gunship'
        ? 0x0f766e
        : vehicleKind === 'mech'
        ? 0x7f1d1d
        : vehicleKind === 'apc'
        ? 0x475569
        : 0x334155;
    const armorMat = new THREE.MeshStandardMaterial({ color, metalness: 0.68, roughness: 0.32 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

    const chassis = new THREE.Group();
    chassis.scale.setScalar(scale);
    g.add(chassis);

    if (vehicleKind === 'gunship') {
      const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 2.4, 8, 12), armorMat);
      fuselage.rotation.z = Math.PI / 2;
      fuselage.position.y = 1.1;
      chassis.add(fuselage);

      const cockpit = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.4 })
      );
      cockpit.position.set(-1.1, 1.0, 0);
      chassis.add(cockpit);

      rotor = new THREE.Group();
      rotor.position.set(0, 2.05, 0);
      const bladeA = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.25), darkMat);
      const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 4.4), darkMat);
      rotor.add(bladeA, bladeB);
      chassis.add(rotor);
    } else if (vehicleKind === 'mech') {
      [-0.75, 0.75].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.6, 0.55), darkMat);
        leg.position.set(0, 0.8, lz);
        chassis.add(leg);
      });
      const pod = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.85, 2.0), armorMat);
      pod.position.y = 2.15;
      chassis.add(pod);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), trimMat);
      eye.position.set(-1.32, 2.2, 0);
      chassis.add(eye);
    } else {
      const treads = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.75, 2.1), darkMat);
      treads.position.y = 0.38;
      chassis.add(treads);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 1.95), armorMat);
      hull.position.y = 1.4;
      chassis.add(hull);
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 2.1, 12), trimMat);
      turret.rotation.z = Math.PI / 2;
      turret.position.set(-1.95, 1.75, 0);
      chassis.add(turret);
    }
    return { mesh: g, rotor };
  }

  if (kind === 'pillbox') {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.92 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.75, 12), sandMat);
    base.position.y = 0.38;
    g.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), steelMat);
    dome.position.y = 0.72;
    g.add(dome);
    const gun = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 1.1, 8),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e })
    );
    gun.rotation.z = Math.PI / 2;
    gun.position.set(-0.6, 0.92, 0);
    g.add(gun);
    return { mesh: g };
  }

  // Sculpted Foot Soldiers (Rifle, Rear Flanker, Bazooka, Paratrooper)
  const shirtHex =
    kind === 'flank'
      ? 0xe11d48
      : kind === 'bazooka'
      ? 0x991b1b
      : kind === 'para'
      ? 0x065f46
      : 0x3f6212;
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.62 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba8c, roughness: 0.58 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.28 });

  [-0.12, 0.12].forEach((lz) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 10), beltMat);
    leg.position.set(0, 0.28, lz);
    g.add(leg);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.12, 4, 8), bootMat);
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.04, 0.09, lz);
    g.add(boot);
  });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.34, 8, 12), shirtMat);
  body.position.y = 0.68;
  body.castShadow = true;
  g.add(body);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 14), beltMat);
  belt.position.y = 0.52;
  g.add(belt);

  // Peach face + helmet + goggles/visor
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  face.position.y = 1.1;
  g.add(face);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
  nose.position.set(0.21, 1.08, 0);
  g.add(nose);

  [-0.075, 0.075].forEach((ez) => {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 })
    );
    eye.position.set(0.19, 1.11, ez);
    g.add(eye);
  });

  const helmColor = kind === 'flank' ? 0xfbbf24 : 0x334155;
  const helmMat = new THREE.MeshStandardMaterial({ color: helmColor, roughness: 0.42, metalness: 0.36 });
  const helm = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    helmMat
  );
  helm.position.y = 1.12;
  g.add(helm);

  const helmRim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 6, 16), helmMat);
  helmRim.rotation.x = Math.PI / 2;
  helmRim.position.y = 1.14;
  g.add(helmRim);

  // Articulated arms & weapon
  [-0.24, 0.24].forEach((az) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 4, 8), shirtMat);
    arm.rotation.z = Math.PI / 2.3;
    arm.position.set(0.14, 0.78, az);
    g.add(arm);
  });

  if (kind === 'bazooka') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 12), gunMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0.2, 0.98, 0.24);
    g.add(tube);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.16, 12), beltMat);
    bell.rotation.z = Math.PI / 2;
    bell.position.set(0.68, 0.98, 0.24);
    g.add(bell);
  } else {
    const weapon = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.64, 10), gunMat);
    weapon.rotation.z = Math.PI / 2;
    weapon.position.set(0.32, 0.74, 0.2);
    g.add(weapon);
  }

  if (kind === 'para') {
    chute = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.85 })
    );
    chute.position.y = 2.05;
    g.add(chute);
  }

  return { mesh: g, chute };
}

class IronSlugEngine {
  private container: HTMLElement;
  private sound: SoundEffects;
  private onHud: (hud: SlugHudState) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private skyMat!: THREE.ShaderMaterial;
  private worldGroup = new THREE.Group();
  private texPack: SlugTexturePack | null = null;
  private isSoftwareGl = false;
  private disposed = false;
  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private resizeObserver: ResizeObserver | null = null;

  private phase: SlugPhase = 'title';
  private missionIndex = 0;
  private clearedMissions: number[] = loadCleared();
  private twoPlayer = true;
  private score = 0;
  private maxHp = 8;
  private weapon: SlugWeaponKind = 'pistol';
  private ammo = 0;
  private grenades = 12;
  private powsRescued = 0;
  private hint: string | null = null;
  private hintTimer = 0;
  private camShake = 0;

  // Long 3-4 minute sector progression state
  private missionTimeSec = 0;
  private sectorIndex = 0;
  private sectorActive = false;
  private sectorKills = 0;
  private sectorTarget = 12;
  private sectorName = 'Approach';
  private rearAlertTimer = 0;
  private maxReachedX = 0;
  private lastFlankSpawnTime = -10;
  private hudSyncAccum = 0;

  private p1!: PlayerState;
  private p2!: PlayerState;
  private tankPickups: TankPickupEntity[] = [];

  private platforms: { x: number; y: number; halfW: number }[] = [];
  private crates: CrateEntity[] = [];
  private barrels: BarrelEntity[] = [];
  private pows: PowEntity[] = [];
  private pickups: PickupDrop[] = [];
  private enemies: RebelEnemy[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];

  private nextId = 1;
  private waveCooldown = 1.0;
  private bossTriggered = false;
  private arenaMinX = -8;
  private arenaMaxX = 472;

  // Inputs
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchJump = false;
  private touchFire = false;
  private motionP1MoveX = 0;
  private motionP1AimDirX: -1 | 0 | 1 = 0;
  private motionP1Crouch = false;
  private motionP1Jump = false;
  private motionP1Fire = false;
  private prevMotionP1Jump = false;
  private motionP2MoveX = 0;
  private motionP2AimDirX: -1 | 0 | 1 = 0;
  private motionP2Crouch = false;
  private motionP2Jump = false;
  private motionP2Fire = false;
  private prevMotionP2Jump = false;

  private particleGeo = new THREE.IcosahedronGeometry(0.15, 0);

  constructor(
    container: HTMLElement,
    sound: SoundEffects,
    onHud: (hud: SlugHudState) => void
  ) {
    this.container = container;
    this.sound = sound;
    this.onHud = onHud;

    this.initScene();
    this.initPlayers();
    this.buildMission(SLUG_MISSIONS[this.missionIndex]);
    this.bindEvents();
    this.pushHud();
    this.startLoop();
  }

  private detectSoftwareGl(): boolean {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private initScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x92400e, 0.009);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 240);
    this.camera.position.set(0, 4.0, 13.8);

    this.scene.add(new THREE.HemisphereLight(0xfef08a, 0x292524, 0.95));
    const dir = new THREE.DirectionalLight(0xffedd5, 2.2);
    dir.position.set(-12, 18, 14);
    dir.castShadow = true;
    this.scene.add(dir);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.7);
    rim.position.set(16, 10, -14);
    this.scene.add(rim);

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x1e3a8a) },
        uLow: { value: new THREE.Color(0xf59e0b) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vPos;
        uniform vec3 uTop;
        uniform vec3 uLow;
        void main() {
          float h = smoothstep(-0.1, 0.65, normalize(vPos).y);
          gl_FragColor = vec4(mix(uLow, uTop, h), 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 18, 12), this.skyMat));
    this.scene.add(this.worldGroup);
  }

  private initPlayers(): void {
    const r1 = buildSoldierRig(0x4d7c0f, 0xef4444, true);
    this.scene.add(r1.root);
    this.p1 = {
      slot: 1,
      rig: r1,
      x: 0,
      y: 0,
      vy: 0,
      facing: 1,
      aimUp: false,
      crouching: false,
      grounded: true,
      hp: this.maxHp,
      invuln: 0,
      fireCooldown: 0,
      muzzleTimer: 0,
      motionBurstTimer: 0,
      inTank: false,
      tankArmor: 0,
      stride: 0,
    };

    const r2 = buildSoldierRig(0x0369a1, 0xfbbf24, false);
    this.scene.add(r2.root);
    this.p2 = {
      slot: 2,
      rig: r2,
      x: 1.6,
      y: 0,
      vy: 0,
      facing: 1,
      aimUp: false,
      crouching: false,
      grounded: true,
      hp: this.maxHp,
      invuln: 0,
      fireCooldown: 0,
      muzzleTimer: 0,
      motionBurstTimer: 0,
      inTank: false,
      tankArmor: 0,
      stride: 0,
    };
    this.p2.rig.root.visible = this.twoPlayer;
  }

  private clearWorld(): void {
    this.platforms = [];
    this.crates = [];
    this.barrels = [];
    this.pows = [];
    this.tankPickups = [];
    this.pickups.forEach((p) => this.scene.remove(p.mesh));
    this.pickups = [];
    this.enemies.forEach((e) => this.scene.remove(e.mesh));
    this.enemies = [];
    this.bullets.forEach((b) => this.scene.remove(b.mesh));
    this.bullets = [];

    this.texPack?.dispose();
    this.texPack = null;

    while (this.worldGroup.children.length > 0) {
      const ch = this.worldGroup.children[0];
      this.worldGroup.remove(ch);
      ch.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  }

  private buildMission(m: SlugMissionDef): void {
    this.clearWorld();

    this.texPack = createSlugTextures(this.renderer, m.groundColor, m.roadTrimColor);
    this.skyMat.uniforms.uTop.value.setHex(m.skyTop);
    this.skyMat.uniforms.uLow.value.setHex(m.skyBottom);
    this.scene.fog = new THREE.FogExp2(m.fogColor, 0.0085);
    this.arenaMinX = -8;
    this.arenaMaxX = m.corridorEnd + 14;
    this.maxReachedX = 0;

    const totalLen = m.corridorEnd + 120;
    const midX = totalLen * 0.5 - 40;

    // Extended procedural textured combat highway & outer horizon floor
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(totalLen, 2, 16),
      new THREE.MeshStandardMaterial({
        map: this.texPack.road,
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    ground.position.set(midX, -1, 0);
    ground.receiveShadow = true;
    this.worldGroup.add(ground);

    const outerTerrain = new THREE.Mesh(
      new THREE.PlaneGeometry(totalLen + 80, 120),
      new THREE.MeshStandardMaterial({ color: m.groundColor, roughness: 0.95 })
    );
    outerTerrain.rotation.x = -Math.PI / 2;
    outerTerrain.position.set(midX, -0.08, -32);
    this.worldGroup.add(outerTerrain);

    // Distant canyon / fortress silhouettes & foreground guardrails (natural depth)
    const bunkerMat = new THREE.MeshStandardMaterial({
      color: m.bunkerColor,
      map: this.texPack.steel,
      roughness: 0.72,
      metalness: 0.22,
    });
    const cliffMat = new THREE.MeshStandardMaterial({ color: m.bunkerColor, roughness: 0.92 });
    for (let x = -28; x <= m.corridorEnd + 44; x += 18) {
      const h = 4.5 + ((Math.abs(x * 13) % 7) * 1.1);
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(7.5, h * 2.2, 6), cliffMat);
      ridge.position.set(x, h * 0.8, -22 - (Math.abs(x) % 9));
      this.worldGroup.add(ridge);

      const wall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 1.5), bunkerMat);
      wall.position.set(x, 1.5, -5.2);
      this.worldGroup.add(wall);
    }

    // Sector Ambush Marker Pillars along the road
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    });
    for (const sec of m.sectors) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.2, 10), pillarMat);
      pylon.position.set(sec.lockX, 2.1, -3.4);
      this.worldGroup.add(pylon);
    }

    // Elevated Steel Gantry Platforms
    const platMat = new THREE.MeshStandardMaterial({
      map: this.texPack.steel,
      color: 0x64748b,
      metalness: 0.55,
      roughness: 0.45,
    });
    for (const pl of m.platforms) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(pl.width, 0.35, 2.2), platMat);
      mesh.position.set(pl.x, pl.y - 0.175, 0);
      mesh.receiveShadow = true;
      this.worldGroup.add(mesh);
      this.platforms.push({ x: pl.x, y: pl.y, halfW: pl.width * 0.5 });
    }

    // Weapon & Ration Supply Crates
    const crateMat = new THREE.MeshStandardMaterial({
      map: this.texPack.crate,
      roughness: 0.78,
    });
    for (const cr of m.crates) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), crateMat);
      g.add(box);
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.99, 0.22, 0.99),
        new THREE.MeshBasicMaterial({
          color:
            cr.reward === 'heal'
              ? 0x4ade80
              : cr.reward === 'grenades'
              ? 0xf97316
              : 0xfacc15,
        })
      );
      g.add(stripe);
      g.position.set(cr.x, cr.y, 0);
      this.worldGroup.add(g);
      this.crates.push({
        id: this.nextId++,
        mesh: g,
        x: cr.x,
        y: cr.y,
        reward: cr.reward,
        broken: false,
      });
    }

    // Explosive Red Barrels
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const bandMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const bx of m.barrels) {
      const bg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.05, 12), barrelMat);
      bg.add(body);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.16, 12), bandMat);
      bg.add(ring);
      bg.position.set(bx, 0.52, 0);
      this.worldGroup.add(bg);
      this.barrels.push({ id: this.nextId++, mesh: bg, x: bx, y: 0.52, exploded: false });
    }

    // Sculpted P.O.W. Captives
    const powClothMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68 });
    const powSkinMat = new THREE.MeshStandardMaterial({ color: 0xfdba8c, roughness: 0.6 });
    const powHairMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
    const powBarMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.3 });
    for (const px of m.powSpots) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.38, 6, 12), powClothMat);
      body.position.y = 0.52;
      g.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), powSkinMat);
      head.position.y = 1.04;
      g.add(head);

      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.5), powHairMat);
      beard.position.set(0.03, 0.98, 0);
      g.add(beard);

      [-0.36, 0.36].forEach((bx) =>
        [-0.36, 0.36].forEach((bz) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.28, 6), powBarMat);
          post.position.set(bx, 0.64, bz);
          g.add(post);
        })
      );
      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.82), powBarMat);
      topFrame.position.y = 1.28;
      g.add(topFrame);

      g.position.set(px, 0, -0.35);
      this.worldGroup.add(g);
      this.pows.push({ id: this.nextId++, mesh: g, x: px, freed: false });
    }

    // Armored Pillbox Turrets along the long run
    for (const pbx of m.pillboxes) {
      this.spawnEnemy('pillbox', pbx, 0);
    }

    // Multiple SV-01 Iron Slug Mini-Tank Pickups across the 3-4 min run
    for (const tx of m.tankSpawns) {
      const tankG = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.85, 1.1),
        new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x059669,
          emissiveIntensity: 0.45,
          metalness: 0.5,
          roughness: 0.35,
        })
      );
      hull.position.y = 0.65;
      tankG.add(hull);
      const cannon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 1.3, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 })
      );
      cannon.rotation.z = -Math.PI / 2;
      cannon.position.set(0.95, 0.85, 0);
      tankG.add(cannon);
      tankG.position.set(tx, 0, 0);
      this.worldGroup.add(tankG);
      this.tankPickups.push({ mesh: tankG, x: tx, taken: false });
    }
  }

  public setTwoPlayer(two: boolean): void {
    this.twoPlayer = two;
    this.p2.rig.root.visible = two;
    this.pushHud();
  }

  public selectMission(idx: number): void {
    this.missionIndex = THREE.MathUtils.clamp(idx, 0, SLUG_MISSIONS.length - 1);
    this.restartGame();
  }

  public nextMission(): void {
    this.selectMission((this.missionIndex + 1) % SLUG_MISSIONS.length);
  }

  public startGame(): void {
    this.sound.unlock();
    this.restartGame();
  }

  public restartGame(): void {
    this.sound.unlock();
    const m = SLUG_MISSIONS[this.missionIndex];
    this.score = 0;
    this.weapon = 'pistol';
    this.ammo = 0;
    this.grenades = 12;
    this.powsRescued = 0;
    this.missionTimeSec = 0;
    this.sectorIndex = 0;
    this.sectorActive = false;
    this.sectorKills = 0;
    this.sectorTarget = m.sectors[0]?.targetKills ?? 12;
    this.sectorName = 'Forward Advance';
    this.rearAlertTimer = 0;
    this.bossTriggered = false;
    this.waveCooldown = 0.8;
    this.lastFlankSpawnTime = -10;

    [this.p1, this.p2].forEach((p, idx) => {
      p.x = idx === 0 ? 0 : 1.6;
      p.y = 0;
      p.vy = 0;
      p.facing = 1;
      p.hp = this.maxHp;
      p.invuln = 0;
      p.fireCooldown = 0;
      p.muzzleTimer = 0;
      p.motionBurstTimer = 0;
      p.inTank = false;
      p.tankArmor = 0;
      if (p.rig.tankGroup) p.rig.tankGroup.visible = false;
      p.rig.muzzleFlash.visible = false;
      p.rig.root.visible = idx === 0 || this.twoPlayer;
    });

    this.buildMission(m);
    this.phase = 'playing';
    this.showHint(
      `Mission ${m.index}: ${m.name} — 4 Sector Ambushes! Lean/Aim Left to move & fire back!`,
      4.5
    );
    this.pushHud();
  }

  public resumeGame(): void {
    this.sound.unlock();
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.pushHud();
    }
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.pushHud();
    } else if (this.phase === 'paused') {
      this.resumeGame();
    }
  }

  public setP1TouchMove(x: number, y: number): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  public setP1TouchJump(pressed: boolean): void {
    if (pressed && !this.touchJump) this.triggerJump(this.p1);
    this.touchJump = pressed;
  }

  public setP1TouchFire(pressed: boolean): void {
    this.touchFire = pressed;
    if (pressed) this.fireWeapon(this.p1);
  }

  public triggerP1Grenade(): void {
    this.triggerGrenadeOrMelee(this.p1);
  }

  public applyMotionInput(frame: MotionInputFrame): void {
    if (!frame.active || this.phase !== 'playing') {
      this.motionP1Fire = false;
      this.motionP2Fire = false;
      this.motionP1AimDirX = 0;
      this.motionP2AimDirX = 0;
      return;
    }

    const p1State = frame.players?.[0] ?? frame;
    this.motionP1MoveX = p1State.moveX;
    this.motionP1AimDirX = p1State.aimDirX ?? 0;
    this.motionP1Crouch = p1State.crouchHeld;
    this.motionP1Jump = p1State.jumpHeld;
    this.motionP1Fire = p1State.fireHeld;
    if (p1State.jumpHeld && !this.prevMotionP1Jump) {
      this.triggerJump(this.p1);
    }
    this.prevMotionP1Jump = p1State.jumpHeld;
    if (p1State.punchTriggered) {
      this.p1.motionBurstTimer = 0.48;
      this.fireWeapon(this.p1);
    }
    if (p1State.kickTriggered) {
      this.triggerGrenadeOrMelee(this.p1);
    }

    const f2 = frame.players?.[1] ?? frame.player2;
    if (this.twoPlayer && f2) {
      this.motionP2MoveX = f2.moveX;
      this.motionP2AimDirX = f2.aimDirX ?? 0;
      this.motionP2Crouch = f2.crouchHeld;
      this.motionP2Jump = f2.jumpHeld;
      this.motionP2Fire = f2.fireHeld;
      if (f2.jumpHeld && !this.prevMotionP2Jump) {
        this.triggerJump(this.p2);
      }
      this.prevMotionP2Jump = f2.jumpHeld;
      if (f2.punchTriggered) {
        this.p2.motionBurstTimer = 0.48;
        this.fireWeapon(this.p2);
      }
      if (f2.kickTriggered) {
        this.triggerGrenadeOrMelee(this.p2);
      }
    }
  }

  private triggerJump(p: PlayerState): void {
    if (this.phase !== 'playing' || p.hp <= 0) return;
    if (p.grounded) {
      p.vy = 13.0;
      p.grounded = false;
      this.sound.playJump();
    }
  }

  private triggerGrenadeOrMelee(p: PlayerState): void {
    if (this.phase !== 'playing' || p.hp <= 0) return;

    // Close-quarters knife/boot melee if enemy within 2.3m (ahead OR behind!)
    let hitMelee = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.abs(e.x - p.x) < 2.35 && Math.abs(e.y - p.y) < 1.7) {
        this.damageEnemy(e, 3);
        hitMelee = true;
      }
    }
    if (hitMelee) {
      this.sound.playKick(false);
      this.spawnBurst(p.x + p.facing * 1.1, p.y + 0.9, 0xfef08a, 10);
      return;
    }

    if (p.inTank) {
      this.sound.playPunch(true);
      this.spawnBullet(p.x + p.facing * 1.1, p.y + 0.9, p.facing * 18, 4.5, 5, true, true);
      this.camShake = 0.25;
    } else if (this.grenades > 0) {
      this.grenades--;
      this.sound.playPunch(true);
      this.spawnBullet(p.x + p.facing * 0.5, p.y + 1.15, p.facing * 11, 8.5, 5, true, true);
      this.pushHud();
    }
  }

  private fireWeapon(p: PlayerState): void {
    if (this.phase !== 'playing' || p.hp <= 0 || p.fireCooldown > 0) return;

    p.muzzleTimer = 0.08;
    const dirX = p.aimUp ? 0 : p.facing;
    const dirY = p.aimUp ? 1 : 0;
    const muzzleX = p.x + dirX * 0.65;
    const muzzleY = p.y + (p.crouching ? 0.55 : 0.95) + dirY * 0.65;

    if (p.inTank) {
      p.fireCooldown = 0.14;
      this.sound.playPunch(false);
      this.spawnBullet(muzzleX, muzzleY, dirX * 22, dirY * 22, 2, true, false);
      return;
    }

    if (this.weapon === 'heavy' && this.ammo > 0) {
      this.ammo--;
      p.fireCooldown = 0.09;
      this.sound.playPunch(false);
      const spread = (Math.random() - 0.5) * 2.2;
      this.spawnBullet(
        muzzleX,
        muzzleY,
        dirX * 24 + (p.aimUp ? spread : 0),
        dirY * 24 + (p.aimUp ? 0 : spread),
        2,
        true,
        false
      );
    } else if (this.weapon === 'shotgun' && this.ammo > 0) {
      this.ammo--;
      p.fireCooldown = 0.34;
      this.sound.playPunch(true);
      [-2.2, -0.7, 0.7, 2.2].forEach((sp) => {
        this.spawnBullet(
          muzzleX,
          muzzleY,
          dirX * 19 + (p.aimUp ? sp : 0),
          dirY * 19 + (p.aimUp ? 0 : sp),
          2,
          true,
          false
        );
      });
    } else if (this.weapon === 'laser' && this.ammo > 0) {
      this.ammo--;
      p.fireCooldown = 0.16;
      this.sound.playKnifeThrow();
      this.spawnBullet(muzzleX, muzzleY, dirX * 28, dirY * 28, 3, true, false, true);
    } else if (this.weapon === 'rocket' && this.ammo > 0) {
      this.ammo--;
      p.fireCooldown = 0.36;
      this.sound.playPunch(true);
      this.spawnBullet(muzzleX, muzzleY, dirX * 16, dirY * 16, 5, true, false);
    } else {
      p.fireCooldown = 0.19;
      this.sound.playPunch(false);
      this.spawnBullet(muzzleX, muzzleY, dirX * 20, dirY * 20, 1, true, false);
    }

    if (this.weapon !== 'pistol' && this.ammo <= 0) {
      this.weapon = 'pistol';
    }
    this.pushHud();
  }

  private spawnBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    dmg: number,
    fromPlayer: boolean,
    isGrenade: boolean,
    isPiercing = false
  ): void {
    const color = !fromPlayer
      ? 0xf43f5e
      : isGrenade
      ? 0xf97316
      : isPiercing
      ? 0x22d3ee
      : 0xfde047;
    const mesh = new THREE.Mesh(
      isPiercing
        ? new THREE.BoxGeometry(1.15, 0.14, 0.14)
        : new THREE.SphereGeometry(isGrenade ? 0.22 : 0.14, 8, 6),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.set(x, y, 0);
    this.scene.add(mesh);
    this.bullets.push({
      mesh,
      x,
      y,
      vx,
      vy,
      dmg,
      fromPlayer,
      isGrenade,
      isPiercing,
      life: isGrenade ? 2.0 : 1.4,
      hitIds: new Set(),
    });
  }

  private showHint(msg: string, dur = 3.8): void {
    this.hint = msg;
    this.hintTimer = dur;
    this.pushHud();
  }

  private handleOrientationResize = (): void => {
    this.handleResize();
    window.setTimeout(this.handleResize, 120);
    window.setTimeout(this.handleResize, 320);
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const asp = w / h;
    this.camera.aspect = asp;
    this.camera.fov = asp < 1.05 ? 58 : asp > 2.5 ? 40 : asp > 2.0 ? 44 : 48;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.button === 0) this.fireWeapon(this.p1);
    else if (e.button === 2) this.triggerGrenadeOrMelee(this.p1);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (this.phase !== 'playing') return;
    this.keys.add(e.code);

    if (!e.repeat) {
      if (e.code === 'Space') this.triggerJump(this.p1);
      if (e.code === 'KeyQ') this.p1.facing = this.p1.facing === 1 ? -1 : 1; // quick turn-around
      if (e.code === 'KeyE' || e.code === 'KeyJ') this.fireWeapon(this.p1);
      if (e.code === 'KeyK' || e.code === 'KeyF') this.triggerGrenadeOrMelee(this.p1);
      if (this.twoPlayer) {
        if (e.code === 'ArrowUp') this.triggerJump(this.p2);
        if (e.code === 'Enter' || e.code === 'Numpad0') this.fireWeapon(this.p2);
        if (e.code === 'ShiftRight' || e.code === 'Slash') this.triggerGrenadeOrMelee(this.p2);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      if (this.phase === 'playing') {
        this.missionTimeSec += dt;
        if (this.rearAlertTimer > 0) this.rearAlertTimer = Math.max(0, this.rearAlertTimer - dt);

        this.updatePlayers(dt);
        this.updateWaves(dt);
        this.updateEnemies(dt);
        this.updateBullets(dt);
        this.updatePickups(dt);

        this.hudSyncAccum += dt;
        if (this.hudSyncAccum >= 0.45) {
          this.hudSyncAccum = 0;
          this.pushHud();
        }
      }
      this.updateParticles(dt);
      this.updateCamera(dt);

      if (this.hintTimer > 0) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) {
          this.hint = null;
          this.pushHud();
        }
      }

      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePlayers(dt: number): void {
    const updateOne = (
      p: PlayerState,
      moveX: number,
      aimDirX: -1 | 0 | 1,
      crouch: boolean,
      aimUp: boolean,
      holdFire: boolean
    ) => {
      if (p.hp <= 0) {
        p.rig.root.visible = false;
        return;
      }
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      if (p.muzzleTimer > 0) p.muzzleTimer = Math.max(0, p.muzzleTimer - dt);

      // Update direction BEFORE firing so moving back or pointing back shoots behind immediately!
      if (Math.abs(moveX) > 0.08) {
        p.facing = moveX > 0 ? 1 : -1;
      } else if (aimDirX !== 0) {
        p.facing = aimDirX;
      }

      p.crouching = p.grounded && crouch && !p.inTank;
      p.aimUp = aimUp;

      if (p.motionBurstTimer > 0) {
        p.motionBurstTimer = Math.max(0, p.motionBurstTimer - dt);
        this.fireWeapon(p);
      } else if (holdFire) {
        this.fireWeapon(p);
      }

      const speed = p.inTank ? 7.6 : p.crouching ? 3.2 : 6.4;
      const prevY = p.y;
      p.x = THREE.MathUtils.clamp(p.x + moveX * speed * dt, this.arenaMinX, this.arenaMaxX);
      if (p.x > this.maxReachedX) this.maxReachedX = p.x;

      p.vy -= 30 * dt;
      p.y += p.vy * dt;

      // Landing on gantries or floor
      p.grounded = false;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
        p.grounded = true;
      } else if (p.vy <= 0) {
        for (const pl of this.platforms) {
          if (Math.abs(p.x - pl.x) <= pl.halfW && prevY >= pl.y - 0.15 && p.y <= pl.y) {
            p.y = pl.y;
            p.vy = 0;
            p.grounded = true;
            break;
          }
        }
      }

      // Check SV-01 Tank Pickups along the long run (either Co-Op soldier!)
      for (const tp of this.tankPickups) {
        if (!tp.taken && Math.abs(p.x - tp.x) < 1.5 && p.y < 1.2) {
          tp.taken = true;
          this.worldGroup.remove(tp.mesh);
          p.inTank = true;
          p.tankArmor = 5;
          if (p.rig.tankGroup) p.rig.tankGroup.visible = true;
          this.sound.playCageBreak();
          this.showHint(`P${p.slot} BOARDED SV-01 IRON SLUG! +5 Armor!`, 3.6);
          this.pushHud();
          break;
        }
      }

      // Animate Soldier Rig
      p.rig.root.position.set(p.x, p.y, 0);
      p.rig.visual.rotation.y = p.facing === 1 ? 0 : Math.PI;
      p.rig.visual.visible = p.invuln > 0 ? Math.floor(p.invuln * 16) % 2 === 0 : true;
      p.rig.torso.position.y = p.inTank ? 1.12 : p.crouching ? 0.52 : 0.85;
      p.rig.gunPivot.rotation.z = p.aimUp ? Math.PI * 0.48 : 0;
      p.rig.muzzleFlash.visible = p.muzzleTimer > 0 && !p.inTank;

      if (Math.abs(moveX) > 0.08 && p.grounded && !p.inTank) {
        p.stride += dt * 13;
        const s = Math.sin(p.stride);
        p.rig.leftFoot.position.x = s * 0.25;
        p.rig.rightFoot.position.x = -s * 0.25;
      } else {
        p.rig.leftFoot.position.x = -0.14;
        p.rig.rightFoot.position.x = 0.14;
      }
    };

    const p1KeyX = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const p1X =
      this.touchMoveX !== 0
        ? this.touchMoveX
        : Math.abs(this.motionP1MoveX) > 0.06
        ? this.motionP1MoveX
        : p1KeyX;
    const p1Crouch = this.touchMoveY > 0.48 || this.motionP1Crouch || this.keys.has('KeyS');
    const p1AimUp = this.keys.has('KeyW') || this.touchMoveY < -0.55;
    const p1HoldFire =
      this.touchFire || this.motionP1Fire || this.keys.has('KeyE') || this.keys.has('KeyJ');
    updateOne(this.p1, p1X, this.motionP1AimDirX, p1Crouch, p1AimUp, p1HoldFire);

    if (this.twoPlayer) {
      const p2KeyX = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
      const p2X = Math.abs(this.motionP2MoveX) > 0.06 ? this.motionP2MoveX : p2KeyX;
      const p2Crouch = this.motionP2Crouch || this.keys.has('ArrowDown');
      const p2HoldFire = this.motionP2Fire || this.keys.has('Enter');
      updateOne(this.p2, p2X, this.motionP2AimDirX, p2Crouch, false, p2HoldFire);
    }
  }

  private spawnEnemy(
    kind: RebelEnemy['kind'],
    x: number,
    y = 0,
    vehicleKind?: RebelEnemy['vehicleKind'],
    customHp?: number
  ): void {
    const m = SLUG_MISSIONS[this.missionIndex];
    const resolvedVehicle = vehicleKind ?? (kind === 'boss' ? m.bossKind : undefined);
    const { mesh, chute, rotor } = buildEnemyMesh(kind, resolvedVehicle);

    mesh.position.set(x, y, 0);
    this.scene.add(mesh);

    const hp =
      customHp ??
      (kind === 'boss'
        ? m.bossHp
        : kind === 'miniboss'
        ? 22
        : kind === 'pillbox'
        ? 8
        : kind === 'bazooka'
        ? 3
        : 2);

    this.enemies.push({
      id: this.nextId++,
      kind,
      mesh,
      chute,
      rotor,
      x,
      y,
      vy: 0,
      facing: -1,
      hp,
      maxHp: hp,
      speed:
        kind === 'boss' || kind === 'miniboss'
          ? 2.2
          : kind === 'flank'
          ? 5.0
          : kind === 'rifle'
          ? 3.8
          : kind === 'pillbox'
          ? 0
          : 2.6,
      fireTimer: kind === 'flank' ? 1.1 : 1.0,
      vehicleKind: resolvedVehicle,
      bossPhase: 0,
      hitFlash: 0,
    });
  }

  private updateWaves(dt: number): void {
    const m = SLUG_MISSIONS[this.missionIndex];
    const leadX = this.twoPlayer && this.p2.hp > 0 ? Math.max(this.p1.x, this.p2.x) : this.p1.x;
    const bossTriggerX = m.corridorEnd - 15;

    // 1. Check Final Mission Boss Trigger
    if (!this.bossTriggered && leadX >= bossTriggerX) {
      this.bossTriggered = true;
      this.sectorActive = false;
      this.arenaMinX = bossTriggerX - 8;
      this.arenaMaxX = m.corridorEnd + 10;
      this.sectorName = `FINAL BOSS: ${m.bossName}`;
      this.spawnEnemy('boss', m.corridorEnd + 4, m.bossKind === 'gunship' ? 3.5 : 0, m.bossKind);
      this.showHint(`FINAL BOSS INCOMING: ${m.bossName}! Watch your flanks too!`, 4.2);
      this.pushHud();
      return;
    }

    if (this.bossTriggered) {
      // Occasional flankers or paratroopers during boss phase for dynamic combat
      this.waveCooldown -= dt;
      if (this.waveCooldown <= 0 && this.enemies.length < 4) {
        this.waveCooldown = 4.6;
        const fromBehind = Math.random() < 0.45;
        if (fromBehind) {
          this.spawnEnemy('flank', this.arenaMinX + 0.5, 0);
          this.rearAlertTimer = 2.6;
        } else {
          this.spawnEnemy('para', THREE.MathUtils.clamp(leadX + 4, this.arenaMinX + 2, this.arenaMaxX - 3), 8);
        }
      }
      return;
    }

    // 2. Check Sector Ambush Holdout Trigger
    const currentSec = m.sectors[this.sectorIndex];
    if (!this.sectorActive && currentSec && leadX >= currentSec.lockX) {
      this.sectorActive = true;
      this.sectorKills = 0;
      this.sectorTarget = currentSec.targetKills;
      this.sectorName = `SECTOR ${currentSec.id}/4: ${currentSec.name}`;
      this.arenaMinX = currentSec.lockX - 11.5;
      this.arenaMaxX = currentSec.lockX + 12.5;
      this.waveCooldown = 0.4;

      if (currentSec.miniBoss) {
        this.spawnEnemy(
          'miniboss',
          currentSec.lockX + 10,
          currentSec.miniBoss.kind === 'gunship' ? 3.2 : 0,
          currentSec.miniBoss.kind,
          currentSec.miniBoss.hp
        );
      }
      this.showHint(
        `AMBUSH ${currentSec.id}/4: ${currentSec.name}! Defend BOTH Front & Back!`,
        3.8
      );
      this.pushHud();
    }

    // 3. Sector Clear Check
    if (this.sectorActive) {
      const miniAlive = this.enemies.some((e) => e.kind === 'miniboss');
      if (this.sectorKills >= this.sectorTarget && !miniAlive) {
        this.sectorActive = false;
        this.sectorIndex++;
        this.arenaMinX = Math.max(-8, this.maxReachedX - 24);
        this.arenaMaxX = m.corridorEnd + 14;
        this.sectorName = 'GO -> Advance!';
        this.spawnCrateDrop(this.sectorIndex % 2 === 1 ? 'heal' : 'heavy', leadX + 2.5, 0.7);
        if (this.twoPlayer && this.p1.hp <= 0) {
          this.p1.hp = 4;
          this.p1.x = this.p2.x - 1.5;
          this.p1.rig.root.visible = true;
        }
        if (this.twoPlayer && this.p2.hp <= 0) {
          this.p2.hp = 4;
          this.p2.x = this.p1.x - 1.5;
          this.p2.rig.root.visible = true;
        }
        this.sound.playCageBreak();
        this.showHint(`GO -> SECTOR CLEARED! Supply dropped! Keep pushing!`, 3.4);
        this.pushHud();
        return;
      }
    } else {
      // Allow moving freely back up to 24m behind furthest progress during traversal!
      this.arenaMinX = Math.max(-8, this.maxReachedX - 24);
      this.arenaMaxX = m.corridorEnd + 14;
    }

    // 4. Dynamic Front & Rear Flank Wave Spawning
    this.waveCooldown -= dt;
    const maxCap = this.sectorActive ? 6 : 5;
    if (this.waveCooldown <= 0 && this.enemies.length < maxCap) {
      this.waveCooldown = this.sectorActive
        ? 1.55 - this.missionIndex * 0.14
        : 2.05 - this.missionIndex * 0.16;

      // Every ~10 seconds (or 32% during ambush), flankers attack from BEHIND!
      const canFlank =
        this.elapsed - this.lastFlankSpawnTime > 8.5 && leadX > 14 && Math.random() < (this.sectorActive ? 0.36 : 0.25);

      if (canFlank) {
        this.lastFlankSpawnTime = this.elapsed;
        const behindX = Math.max(this.arenaMinX + 1.0, leadX - 10.5);
        this.spawnEnemy('flank', behindX, 0);
        this.rearAlertTimer = 2.8;
        this.showHint('<- REAR FLANKER! Move/Aim Left to Fire Back!', 2.5);
      } else {
        const roll = Math.random();
        const frontLimit = this.arenaMaxX - 1.5;
        if (roll < 0.26) {
          const dropX = THREE.MathUtils.clamp(
            leadX + (Math.random() < 0.35 ? -6.5 : 6.5),
            this.arenaMinX + 1.5,
            frontLimit
          );
          this.spawnEnemy('para', dropX, 8.0);
        } else if (roll < 0.54) {
          this.spawnEnemy(
            'bazooka',
            THREE.MathUtils.clamp(leadX + 12.5, 4, frontLimit),
            0
          );
        } else {
          this.spawnEnemy(
            'rifle',
            THREE.MathUtils.clamp(leadX + 12.5, 4, frontLimit),
            0
          );
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const target = this.p1.hp > 0 ? this.p1 : this.p2;
    for (const e of this.enemies) {
      const dir: 1 | -1 = target.x >= e.x ? 1 : -1;
      e.facing = dir;
      const dist = Math.abs(target.x - e.x);

      if (e.kind === 'para' && e.y > 0) {
        e.y = Math.max(0, e.y - dt * 3.6);
        if (e.y <= 0.05 && e.chute) {
          e.chute.visible = false;
        }
      } else if (e.kind === 'boss' || e.kind === 'miniboss') {
        if (e.vehicleKind === 'gunship') {
          e.y = 3.2 + Math.sin(this.elapsed * 2.3 + e.id) * 0.65;
          e.x += Math.sin(this.elapsed * 1.3 + e.id) * dt * 2.8;
        } else {
          if (dist > 6.2) e.x += dir * e.speed * dt;
        }
        if (e.rotor) {
          e.rotor.rotation.y += dt * 18;
        }
      } else if (e.kind !== 'pillbox') {
        const stopDist = e.kind === 'flank' ? 2.8 : e.kind === 'bazooka' ? 7.2 : 4.2;
        if (dist > stopDist) {
          e.x += dir * e.speed * dt;
        }
      }

      // Fire only when reasonably close to camera (~15m) so off-screen pillboxes don't snipe miles away
      if (dist <= 14.5) {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          if (e.kind === 'boss' || e.kind === 'miniboss') {
            e.fireTimer = e.kind === 'boss' ? 1.05 : 1.35;
            e.bossPhase = (e.bossPhase + 1) % 3;
            this.spawnBullet(
              e.x + dir * 1.4,
              e.y + 1.0,
              dir * 10.5,
              e.vehicleKind === 'gunship' ? -3.6 : 0,
              1,
              false,
              false
            );
            if (e.bossPhase === 2) {
              this.spawnBullet(e.x + dir * 1.3, e.y + 1.6, dir * 8.0, 4.8, 1, false, true);
            }
          } else if (e.kind === 'pillbox') {
            e.fireTimer = 1.65;
            this.spawnBullet(e.x + dir * 0.85, e.y + 0.9, dir * 9.5, 0, 1, false, false);
          } else {
            e.fireTimer = e.kind === 'flank' ? 1.45 : 1.85;
            this.spawnBullet(e.x + dir * 0.5, e.y + 0.9, dir * 9.2, 0, 1, false, false);
          }
        }
      }

      e.mesh.position.set(e.x, e.y, 0);
      if (e.kind !== 'boss' && e.kind !== 'miniboss' && e.kind !== 'pillbox') {
        e.mesh.rotation.y = e.facing === 1 ? 0 : Math.PI;
      } else if (e.kind === 'pillbox') {
        e.mesh.rotation.y = e.facing === 1 ? Math.PI : 0;
      }
    }
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      if (b.isGrenade) {
        b.vy -= 20 * dt;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.mesh.position.set(b.x, b.y, 0);

      if (b.isGrenade && b.y <= 0.15) {
        this.explodeArea(b.x, 0.5, 3.2, b.dmg, b.fromPlayer);
        b.life = 0;
      } else if (b.fromPlayer) {
        // Check Crates
        for (const cr of this.crates) {
          if (!cr.broken && Math.abs(cr.x - b.x) < 0.72 && Math.abs(cr.y - b.y) < 0.82) {
            cr.broken = true;
            this.worldGroup.remove(cr.mesh);
            this.spawnCrateDrop(cr.reward, cr.x, cr.y);
            this.sound.playCageBreak();
            if (!b.isPiercing) b.life = 0;
          }
        }

        // Check POWs
        for (const pow of this.pows) {
          if (!pow.freed && Math.abs(pow.x - b.x) < 0.82 && b.y < 1.6) {
            pow.freed = true;
            this.worldGroup.remove(pow.mesh);
            this.powsRescued++;
            this.score += 500;
            const rewards: (SlugWeaponKind | 'heal' | 'grenades')[] = [
              'heavy',
              'shotgun',
              'laser',
              'rocket',
              'heal',
              'grenades',
            ];
            this.spawnCrateDrop(rewards[this.powsRescued % rewards.length], pow.x, 0.5);
            this.sound.playCageBreak();
            this.showHint('P.O.W. RESCUED! Supply Crate dropped!', 2.4);
          }
        }

        // Check Barrels
        for (const br of this.barrels) {
          if (!br.exploded && Math.abs(br.x - b.x) < 0.65 && b.y < 1.25) {
            br.exploded = true;
            this.worldGroup.remove(br.mesh);
            this.explodeArea(br.x, 0.6, 4.5, 6, true);
            b.life = 0;
          }
        }

        // Check Enemies
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          if (b.hitIds.has(e.id)) continue;
          const hitW = e.kind === 'boss' ? 2.1 : e.kind === 'miniboss' ? 1.6 : e.kind === 'pillbox' ? 1.1 : 0.78;
          const hitH = e.kind === 'boss' ? 2.6 : e.kind === 'miniboss' ? 2.0 : 1.45;
          if (Math.abs(e.x - b.x) < hitW && b.y >= e.y && b.y <= e.y + hitH) {
            b.hitIds.add(e.id);
            this.damageEnemy(e, b.dmg);
            if (!b.isPiercing) b.life = 0;
          }
        }
      } else {
        // Enemy bullet vs players
        const targets = this.twoPlayer ? [this.p1, this.p2] : [this.p1];
        for (const pl of targets) {
          if (pl.hp <= 0 || pl.invuln > 0) continue;
          const hTop = pl.y + (pl.crouching ? 0.95 : 1.55);
          if (Math.abs(pl.x - b.x) < 0.55 && b.y >= pl.y && b.y <= hTop) {
            this.damagePlayer(pl);
            b.life = 0;
            break;
          }
        }
      }

      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        (b.mesh.material as THREE.Material).dispose();
        this.bullets.splice(i, 1);
      }
    }
  }

  private explodeArea(x: number, y: number, radius: number, dmg: number, fromPlayer: boolean): void {
    this.sound.playEnemyHit(true);
    this.camShake = 0.28;
    this.spawnBurst(x, y, 0xf97316, 18);
    if (fromPlayer) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (Math.abs(e.x - x) <= radius) {
          this.damageEnemy(e, dmg);
        }
      }
    } else {
      const targets = this.twoPlayer ? [this.p1, this.p2] : [this.p1];
      for (const pl of targets) {
        if (pl.hp > 0 && Math.abs(pl.x - x) <= radius * 0.75) {
          this.damagePlayer(pl);
        }
      }
    }
  }

  private spawnCrateDrop(reward: SlugWeaponKind | 'heal' | 'grenades', x: number, y: number): void {
    const g = new THREE.Group();
    const color =
      reward === 'heal'
        ? 0x4ade80
        : reward === 'grenades'
        ? 0xf97316
        : reward === 'laser'
        ? 0x22d3ee
        : 0xfacc15;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshBasicMaterial({ color })
    );
    g.add(gem);
    g.position.set(x, y, 0);
    this.scene.add(g);
    this.pickups.push({ mesh: g, reward, x, y, phase: 0 });
  }

  private updatePickups(dt: number): void {
    const players = this.twoPlayer ? [this.p1, this.p2] : [this.p1];
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.phase += dt * 4;
      pk.mesh.position.y = pk.y + Math.sin(pk.phase) * 0.14;
      pk.mesh.rotation.y += dt * 3;

      let taken = false;
      for (const pl of players) {
        if (pl.hp > 0 && Math.abs(pl.x - pk.x) < 0.95 && Math.abs(pl.y + 0.5 - pk.y) < 1.3) {
          taken = true;
          if (pk.reward === 'heal') {
            pl.hp = Math.min(this.maxHp, pl.hp + 3);
            this.showHint('Field Ration! +3 HP', 2.0);
          } else if (pk.reward === 'grenades') {
            this.grenades += 6;
            this.showHint('+6 Heavy Grenades!', 2.0);
          } else {
            this.weapon = pk.reward;
            this.ammo =
              pk.reward === 'heavy'
                ? 95
                : pk.reward === 'shotgun'
                ? 32
                : pk.reward === 'laser'
                ? 52
                : 26;
            this.showHint(`Equipped [${pk.reward.toUpperCase()}]!`, 2.4);
          }
          this.sound.playLumPickup(2);
          this.scene.remove(pk.mesh);
          this.pickups.splice(i, 1);
          this.pushHud();
          break;
        }
      }
      if (taken) continue;
    }
  }

  private damageEnemy(e: RebelEnemy, dmg: number): void {
    e.hp -= dmg;
    this.spawnBurst(e.x, e.y + 0.8, 0xfde047, 8);
    if (e.hp <= 0) {
      this.sound.playEnemyHit(true);
      this.spawnBurst(e.x, e.y + 1.0, 0xf97316, 16);
      this.scene.remove(e.mesh);
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);

      if (this.sectorActive && e.kind !== 'boss') {
        this.sectorKills++;
      }

      if (e.kind === 'boss') {
        const m = SLUG_MISSIONS[this.missionIndex];
        this.score += 4000;
        this.clearedMissions = saveCleared(m.index, this.clearedMissions);
        this.phase = 'victory';
        this.sound.playVictory();
      } else if (e.kind === 'miniboss') {
        this.score += 1200;
        this.showHint('ARMORED UNIT DESTROYED!', 2.4);
      } else {
        this.score += e.kind === 'bazooka' || e.kind === 'pillbox' ? 280 : 160;
      }
      this.pushHud();
    } else {
      this.sound.playEnemyHit(false);
    }
  }

  private damagePlayer(p: PlayerState): void {
    if (p.invuln > 0) return;
    if (p.inTank) {
      p.tankArmor--;
      p.invuln = 0.85;
      this.sound.playShakeBreak();
      if (p.tankArmor <= 0) {
        p.inTank = false;
        if (p.rig.tankGroup) p.rig.tankGroup.visible = false;
        this.showHint('Iron Slug Armor depleted — ejected!', 2.4);
      }
      this.pushHud();
      return;
    }

    p.hp = Math.max(0, p.hp - 1);
    p.invuln = 1.15;
    this.camShake = 0.25;
    this.sound.playHurt();

    const alive = (this.p1.hp > 0 ? 1 : 0) + (this.twoPlayer && this.p2.hp > 0 ? 1 : 0);
    if (alive === 0) {
      this.phase = 'gameover';
    } else if (this.twoPlayer && p.hp <= 0) {
      // Teammate parachute reinforcement after 3.5 seconds!
      const fallen = p;
      window.setTimeout(() => {
        if (this.disposed || this.phase !== 'playing' || !this.twoPlayer) return;
        const partner = fallen.slot === 1 ? this.p2 : this.p1;
        if (partner.hp > 0 && fallen.hp <= 0) {
          fallen.hp = Math.max(4, Math.floor(this.maxHp * 0.6));
          fallen.x = partner.x - 1.2;
          fallen.y = 5.5;
          fallen.vy = 0;
          fallen.invuln = 2.4;
          fallen.rig.root.visible = true;
          this.showHint(`P${fallen.slot} PARACHUTE REINFORCEMENT!`, 2.2);
          this.pushHud();
        }
      }, 3500);
    }
    this.pushHud();
  }

  private spawnBurst(x: number, y: number, hex: number, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, 0);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.5;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + 2.5,
        vz: (Math.random() - 0.5) * 3.0,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number): void {
    const m = SLUG_MISSIONS[this.missionIndex];
    const lead = this.p1.hp > 0 ? this.p1 : this.p2;
    const focusX =
      this.twoPlayer && this.p2.hp > 0 && this.p1.hp > 0
        ? (this.p1.x + this.p2.x) * 0.5
        : lead.x;

    // Look slightly ahead of whichever way P1 is facing so running/firing back shows behind clearly!
    const lookOffset = lead.facing === -1 ? -1.4 : 1.8;
    const targetX = this.bossTriggered
      ? m.corridorEnd - 4
      : this.sectorActive
      ? (this.arenaMinX + this.arenaMaxX) * 0.5
      : THREE.MathUtils.clamp(focusX + lookOffset, -2, m.corridorEnd - 5);

    const sx = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
    const sy = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 1.4);

    const spread =
      this.twoPlayer && this.p2.hp > 0 && this.p1.hp > 0
        ? Math.abs(this.p1.x - this.p2.x)
        : 0;
    const baseZ = this.camera.aspect < 1.05 ? 18.4 : this.camera.aspect > 2.4 ? 10.8 : 13.0;
    _v1.set(targetX + sx, 3.6 + sy, baseZ + Math.min(9.0, spread * 0.55));
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(this.camera.position.x, 1.7, 0);

    // Same-Screen Co-Op Tether: guarantee both P1 and P2 stay strictly visible on the same screen
    if (this.twoPlayer && this.p1.hp > 0 && this.p2.hp > 0) {
      const halfVisW =
        Math.tan((this.camera.fov * Math.PI) / 360) *
        this.camera.aspect *
        this.camera.position.z;
      const minVisX = Math.max(this.arenaMinX, this.camera.position.x - halfVisW + 1.05);
      const maxVisX = Math.min(this.arenaMaxX, this.camera.position.x + halfVisW - 1.05);
      for (const pl of [this.p1, this.p2]) {
        pl.x = THREE.MathUtils.clamp(pl.x, minVisX, maxVisX);
        pl.rig.root.position.x = pl.x;
      }
    }
  }

  private pushHud(): void {
    const m = SLUG_MISSIONS[this.missionIndex];
    const activeBig =
      this.enemies.find((e) => e.kind === 'boss') ||
      this.enemies.find((e) => e.kind === 'miniboss');
    const secDef = m.sectors[this.sectorIndex];
    const enemyBehind = this.enemies.some((e) => e.x < this.p1.x - 1.5 && this.p1.x - e.x < 13);

    this.onHud({
      phase: this.phase,
      missionIndex: m.index,
      missionCount: SLUG_MISSIONS.length,
      missionName: m.name,
      clearedMissions: this.clearedMissions,
      twoPlayer: this.twoPlayer,
      score: this.score,
      p1Hp: this.p1.hp,
      p2Hp: this.p2.hp,
      maxHp: this.maxHp,
      weapon: this.weapon,
      ammo: this.ammo,
      grenades: this.grenades,
      inTank: this.p1.inTank || (this.twoPlayer && this.p2.inTank),
      tankArmor: Math.max(this.p1.tankArmor, this.twoPlayer ? this.p2.tankArmor : 0),
      powsRescued: this.powsRescued,
      bossActive: Boolean(activeBig),
      bossName: activeBig?.kind === 'miniboss' && secDef?.miniBoss ? secDef.miniBoss.name : m.bossName,
      bossHp: activeBig?.hp ?? 0,
      bossMaxHp: activeBig?.maxHp ?? m.bossHp,
      progress: THREE.MathUtils.clamp(this.p1.x / (m.corridorEnd - 15), 0, 1),
      elapsedSec: Math.floor(this.missionTimeSec),
      sectorLabel: this.sectorActive
        ? `${this.sectorName} (${this.sectorKills}/${this.sectorTarget})`
        : this.bossTriggered
        ? 'FINAL BOSS ARENA'
        : `${Math.round(THREE.MathUtils.clamp((this.p1.x / (m.corridorEnd - 15)) * 100, 0, 100))}% · Sector ${Math.min(this.sectorIndex + 1, 4)}/4`,
      rearAlert: this.rearAlertTimer > 0 || enemyBehind,
      hint: this.hint,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.texPack?.dispose();
    this.texPack = null;
    this.particleGeo.dispose();
    this.skyMat.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export const game4MetalSlug: ArcadeGameModule = {
  meta: {
    id: 'iron-slug-reloaded',
    title: 'Iron Slug: Reloaded',
    subtitle: '3–4 Min Marathon Run & Gun · Sitting Motion Co-Op',
    genre: '2.5D Run & Gun',
    players: '1–2 Players Co-Op',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 2,
    description:
      'Epic 3–4 minute run-and-gun missions with 4 ambush sectors, rear flankers, seated motion capture (lean/point left to move & fire back), Heavy MG/Laser/Rocket crates, and drivable Iron Slug Tanks.',
    controlsSummary: ['3–4 Min Missions', 'Sitting Motion OK', 'Fire Back & Forward'],
    accentColor: 'emerald',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    container.innerHTML = '';

    const canvasHost = document.createElement('div');
    canvasHost.style.position = 'absolute';
    canvasHost.style.inset = '0';
    canvasHost.style.width = '100%';
    canvasHost.style.height = '100%';
    container.appendChild(canvasHost);

    const hudHost = document.createElement('div');
    hudHost.style.position = 'absolute';
    hudHost.style.inset = '0';
    hudHost.style.pointerEvents = 'none';
    container.appendChild(hudHost);

    const sound = new SoundEffects(callbacks.soundEnabled);
    let controlMode: ControlMode = callbacks.controlMode;
    let hudState: SlugHudState = {
      phase: 'title',
      missionIndex: 1,
      missionCount: SLUG_MISSIONS.length,
      missionName: SLUG_MISSIONS[0].name,
      clearedMissions: loadCleared(),
      twoPlayer: true,
      score: 0,
      p1Hp: 8,
      p2Hp: 8,
      maxHp: 8,
      weapon: 'pistol',
      ammo: 0,
      grenades: 12,
      inTank: false,
      tankArmor: 0,
      powsRescued: 0,
      bossActive: false,
      bossName: SLUG_MISSIONS[0].bossName,
      bossHp: 0,
      bossMaxHp: SLUG_MISSIONS[0].bossHp,
      progress: 0,
      elapsedSec: 0,
      sectorLabel: '0% · Sector 1/4',
      rearAlert: false,
      hint: null,
    };

    const root: Root = createRoot(hudHost);
    let engine: IronSlugEngine | null = null;

    const render = () => {
      root.render(
        React.createElement(SlugHudOverlay, {
          hud: hudState,
          controlMode,
          onChangeControlMode: (nextMode: ControlMode) => {
            controlMode = nextMode;
            callbacks.onRequestControlModeChange(nextMode);
            render();
          },
          onToggleTwoPlayer: (two: boolean) => engine?.setTwoPlayer(two),
          onSelectMission: (idx: number) => engine?.selectMission(idx),
          onNextMission: () => engine?.nextMission(),
          onStart: () => engine?.startGame(),
          onResume: () => engine?.resumeGame(),
          onRestart: () => engine?.restartGame(),
          onPauseToggle: () => engine?.togglePause(),
          onP1Move: (x: number, y: number) => engine?.setP1TouchMove(x, y),
          onP1Jump: (pressed: boolean) => engine?.setP1TouchJump(pressed),
          onP1Fire: (pressed: boolean) => engine?.setP1TouchFire(pressed),
          onP1Grenade: () => engine?.triggerP1Grenade(),
        })
      );
    };

    engine = new IronSlugEngine(canvasHost, sound, (nextHud) => {
      hudState = nextHud;
      render();
    });
    render();

    return {
      setSoundEnabled(enabled: boolean) {
        sound.setEnabled(enabled);
      },
      setControlMode(mode: ControlMode) {
        controlMode = mode;
        render();
      },
      applyMotionInput(frame: MotionInputFrame) {
        engine?.applyMotionInput(frame);
      },
      unmount() {
        engine?.dispose();
        engine = null;
        root.unmount();
        container.innerHTML = '';
      },
    };
  },
};
