import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SpartanHudOverlay,
  type SpartanActivePowerUps,
  type SpartanGamePhase as GamePhase,
  type SpartanHudState,
} from '../components/SpartanHudOverlay';
import { SoundEffects } from './audio';
import {
  SPARTAN_FLOORS,
  type SpartanBossArchetype,
  type SpartanFloorDef,
  type SpartanPowerUpKind,
} from './spartanLevels';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

type AttackType = 'none' | 'punch1' | 'punch2' | 'roundhouse' | 'sweep' | 'jumpkick';
type EnemyKind = 'striker' | 'grabber' | 'thrower' | 'elite' | 'boss';

interface LimblessFighterRig {
  root: THREE.Group;
  visual: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  trailRings: THREE.Mesh[];
  shieldRing?: THREE.Mesh;
}

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  bossArchetype?: SpartanBossArchetype;
  rig: LimblessFighterRig;
  x: number;
  y: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  speed: number;
  state: 'approach' | 'windup' | 'attack' | 'grabbing' | 'cooldown' | 'stagger';
  stateTimer: number;
  grabTick: number;
  hitFlash: number;
  stride: number;
  comboStep: number;
}

interface KnifeProjectile {
  mesh: THREE.Group;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isLow: boolean;
  isBoomerang?: boolean;
  boomerangReturn?: boolean;
  life: number;
}

interface HeroFireball {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  life: number;
  hitIds: Set<number>;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  x: number;
  vx: number;
  life: number;
}

interface BreakableLantern {
  id: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  broken: boolean;
}

interface PickupItem {
  mesh: THREE.Group;
  kind: 'heal' | SpartanPowerUpKind;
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
  gravity: number;
}

const FLOOR_STORAGE_KEY = 'temple_fist_cleared_floors_v1';
const _v1 = new THREE.Vector3();

function loadClearedFloors(): number[] {
  try {
    const raw = localStorage.getItem(FLOOR_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function saveClearedFloor(floorIndex: number, current: number[]): number[] {
  if (current.includes(floorIndex)) return current;
  const next = [...current, floorIndex].sort((a, b) => a - b);
  try {
    localStorage.setItem(FLOOR_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

function createToonGradient(): THREE.DataTexture {
  const colors = new Uint8Array([75, 140, 210, 255]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildLimblessFighter(
  gradient: THREE.DataTexture,
  options: {
    tunicColor: number;
    accentColor: number;
    shoeColor: number;
    gloveColor: number;
    skinColor: number;
    hairColor: number;
    scale?: number;
    isBoss?: boolean;
    isThrower?: boolean;
    isHero?: boolean;
  }
): LimblessFighterRig {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  const s = options.scale ?? 1;
  visual.scale.setScalar(s);
  root.add(visual);

  const tunicMat = new THREE.MeshToonMaterial({ color: options.tunicColor, gradientMap: gradient });
  const accentMat = new THREE.MeshToonMaterial({ color: options.accentColor, gradientMap: gradient });
  const shoeMat = new THREE.MeshToonMaterial({ color: options.shoeColor, gradientMap: gradient });
  const gloveMat = new THREE.MeshToonMaterial({ color: options.gloveColor, gradientMap: gradient });
  const skinMat = new THREE.MeshToonMaterial({ color: options.skinColor, gradientMap: gradient });
  const hairMat = new THREE.MeshToonMaterial({ color: options.hairColor, gradientMap: gradient });

  const makeFoot = () => {
    const g = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), shoeMat);
    upper.scale.set(1.3, 0.72, 0.9);
    upper.position.set(0.05, 0.14, 0);
    upper.castShadow = true;
    g.add(upper);

    const sole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.22, 0.07, 12),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    sole.scale.set(1.3, 1, 0.9);
    sole.position.set(0.05, 0.04, 0);
    g.add(sole);
    return g;
  };

  const leftFoot = makeFoot();
  leftFoot.position.set(-0.14, 0.02, -0.2);
  visual.add(leftFoot);

  const rightFoot = makeFoot();
  rightFoot.position.set(0.14, 0.02, 0.2);
  visual.add(rightFoot);

  const torso = new THREE.Group();
  torso.position.set(0, 0.92, 0);
  visual.add(torso);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.33, 0.56, 14), tunicMat);
  body.castShadow = true;
  torso.add(body);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.11, 14), accentMat);
  belt.position.y = -0.14;
  torso.add(belt);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.27;
  torso.add(collar);

  if (options.isBoss) {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: options.accentColor })
    );
    core.position.set(0.26, 0.05, 0);
    torso.add(core);

    [-0.28, 0.28].forEach((pz) => {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.22), accentMat);
      pauldron.position.set(0, 0.26, pz);
      torso.add(pauldron);
    });
  }

  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  torso.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
  headSphere.castShadow = true;
  head.add(headSphere);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), skinMat);
  nose.scale.set(1.3, 0.85, 0.9);
  nose.position.set(0.26, -0.02, 0);
  head.add(nose);

  const eyeColor = options.isBoss ? 0xfbbf24 : options.isThrower ? 0xf43f5e : 0xffffff;
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  [-0.08, 0.08].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), eyeMat);
    eye.position.set(0.21, 0.06, ez);
    head.add(eye);
  });

  if (options.isBoss) {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      tunicMat
    );
    helm.position.y = 0.06;
    head.add(helm);

    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 4), accentMat);
    crest.rotation.z = -0.35;
    crest.position.set(0.12, 0.36, 0);
    head.add(crest);
  } else if (options.isThrower) {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.45, 10), tunicMat);
    hood.position.y = 0.24;
    hood.rotation.z = 0.25;
    head.add(hood);
  } else {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 8, 16), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.12;
    head.add(band);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), hairMat);
    tuft.position.set(0.02, 0.34, 0);
    tuft.rotation.z = -0.3;
    head.add(tuft);
  }

  const makeHand = () => {
    const g = new THREE.Group();
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), gloveMat);
    fist.scale.set(1.15, 0.95, 0.95);
    fist.castShadow = true;
    g.add(fist);
    return g;
  };

  const leftHand = makeHand();
  leftHand.position.set(0.22, 0.98, -0.4);
  visual.add(leftHand);

  const rightHand = makeHand();
  rightHand.position.set(0.32, 0.94, 0.38);
  visual.add(rightHand);

  const trailRings: THREE.Mesh[] = [];
  const ringGeo = new THREE.TorusGeometry(0.14, 0.03, 6, 14);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.78,
  });
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.y = Math.PI / 2;
    ring.visible = false;
    visual.add(ring);
    trailRings.push(ring);
  }

  let shieldRing: THREE.Mesh | undefined;
  if (options.isHero) {
    shieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8 })
    );
    shieldRing.position.set(0, 0.95, 0);
    shieldRing.visible = false;
    visual.add(shieldRing);
  }

  return {
    root,
    visual,
    torso,
    head,
    leftHand,
    rightHand,
    leftFoot,
    rightFoot,
    trailRings,
    shieldRing,
  };
}

function buildPickupMesh(kind: PickupItem['kind']): THREE.Group {
  const g = new THREE.Group();
  const colorMap: Record<PickupItem['kind'], number> = {
    heal: 0x4ade80,
    dragon_flame: 0xf97316,
    lightning_tornado: 0x22d3ee,
    iron_shield: 0x10b981,
    golden_tea: 0xfacc15,
  };
  const color = colorMap[kind];
  const core = new THREE.Mesh(
    kind === 'heal'
      ? new THREE.SphereGeometry(0.24, 10, 8)
      : new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color })
  );
  g.add(core);

  if (kind !== 'heal') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.035, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    halo.rotation.x = Math.PI * 0.35;
    g.add(halo);
  }
  return g;
}

class TempleFistEngine {
  private container: HTMLElement;
  private onHud: (hud: SpartanHudState) => void;
  private sound: SoundEffects;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private gradient!: THREE.DataTexture;
  private skyMat!: THREE.ShaderMaterial;
  private sunDisc!: THREE.Mesh;
  private isSoftwareGl = false;
  private disposed = false;
  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private resizeObserver: ResizeObserver | null = null;

  private floorIndex = 0;
  private clearedFloors: number[] = loadClearedFloors();
  private phase: GamePhase = 'title';
  private health = 8;
  private maxHealth = 8;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private hitStopTimer = 0;
  private camShake = 0;
  private hint: string | null = null;
  private hintTimer = 0;

  // Power-Ups
  private activePowerUps: SpartanActivePowerUps = {
    dragon_flame: 0,
    lightning_tornado: 0,
    iron_shield_hits: 0,
    golden_tea: 0,
  };

  // Hero state (Z=0 lane)
  private hero!: LimblessFighterRig;
  private heroX = 0;
  private heroY = 0;
  private heroVx = 0;
  private heroVy = 0;
  private heroFacing: 1 | -1 = 1;
  private isGrounded = true;
  private isCrouching = false;
  private invulnTimer = 0;
  private attackType: AttackType = 'none';
  private attackTimer = 0;
  private punchComboToggle = false;
  private attackHitIds = new Set<number>();
  private heroStride = 0;

  // Grab state
  private grabbedBy: EnemyEntity | null = null;
  private shakeProgress = 0;
  private lastShakeDir = 0;

  // World & Waves
  private arenaMinX = -10;
  private arenaMaxX = 112;
  private bossTriggered = false;
  private nextEnemyId = 1;
  private waveCooldown = 1.0;
  private enemies: EnemyEntity[] = [];
  private knives: KnifeProjectile[] = [];
  private fireballs: HeroFireball[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private pickups: PickupItem[] = [];
  private breakableLanterns: BreakableLantern[] = [];
  private particles: Particle[] = [];
  private lanterns: THREE.Group[] = [];
  private rainDrops: THREE.Mesh[] = [];
  private worldGroup = new THREE.Group();

  // Inputs (Keyboard + Touch + Camera Motion)
  private keys = new Set<string>();
  private touchDir = 0;
  private touchCrouch = false;
  private motionDir = 0;
  private motionCrouch = false;
  private motionJumpHeld = false;

  // Shared Geometries
  private particleGeo = new THREE.IcosahedronGeometry(0.13, 0);

  constructor(
    container: HTMLElement,
    sound: SoundEffects,
    onHud: (hud: SpartanHudState) => void
  ) {
    this.container = container;
    this.sound = sound;
    this.onHud = onHud;

    this.initRenderer();
    this.buildTempleScenery(SPARTAN_FLOORS[this.floorIndex]);
    this.initHero();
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

  private initRenderer(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x7c2d12, 0.011);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 200);
    this.camera.position.set(0, 3.6, 13.5);

    this.gradient = createToonGradient();

    const hemi = new THREE.HemisphereLight(0xfdba74, 0x3b1d2a, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffedd5, 2.2);
    sun.position.set(-12, 16, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -25;
    sun.shadow.camera.right = 25;
    sun.shadow.camera.top = 15;
    sun.shadow.camera.bottom = -15;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0xf43f5e, 0.75);
    rim.position.set(18, 8, -14);
    this.scene.add(rim);

    // Sky Dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x311042) },
        uMid: { value: new THREE.Color(0xe11d48) },
        uLow: { value: new THREE.Color(0xfbbf24) },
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
        uniform vec3 uMid;
        uniform vec3 uLow;
        void main() {
          float h = normalize(vPos).y;
          vec3 col = mix(uLow, uMid, smoothstep(-0.08, 0.25, h));
          col = mix(col, uTop, smoothstep(0.25, 0.75, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), this.skyMat));

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 28),
      new THREE.MeshBasicMaterial({ color: 0xfde047, fog: false })
    );
    this.sunDisc.position.set(58, 13, -52);
    this.scene.add(this.sunDisc);

    this.scene.add(this.worldGroup);
  }

  private clearWorldGroup(): void {
    this.lanterns = [];
    this.rainDrops = [];
    this.breakableLanterns = [];
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  }

  private buildTempleScenery(floorDef: SpartanFloorDef): void {
    this.clearWorldGroup();

    this.skyMat.uniforms.uTop.value.setHex(floorDef.skyTop);
    this.skyMat.uniforms.uMid.value.setHex(floorDef.skyMid);
    this.skyMat.uniforms.uLow.value.setHex(floorDef.skyLow);
    this.scene.fog = new THREE.FogExp2(floorDef.fogColor, 0.011);
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(floorDef.sunColor);

    const endX = floorDef.corridorEnd + 16;

    const floorMat = new THREE.MeshStandardMaterial({
      color: floorDef.floorColor,
      roughness: 0.78,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(180, 2, 10), floorMat);
    floor.position.set(60, -1, 0);
    floor.receiveShadow = true;
    this.worldGroup.add(floor);

    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(170, 0.05, 2.2),
      new THREE.MeshStandardMaterial({ color: floorDef.carpetColor, roughness: 0.85 })
    );
    carpet.position.set(60, 0.025, 0);
    carpet.receiveShadow = true;
    this.worldGroup.add(carpet);

    [-1.12, 1.12].forEach((bz) => {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(170, 0.06, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.7 })
      );
      trim.position.set(60, 0.03, bz);
      this.worldGroup.add(trim);
    });

    const pillarMat = new THREE.MeshToonMaterial({
      color: floorDef.pillarColor,
      gradientMap: this.gradient,
    });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
    const roofMat = new THREE.MeshToonMaterial({
      color: floorDef.roofColor,
      gradientMap: this.gradient,
    });
    const lanternMat = new THREE.MeshBasicMaterial({ color: floorDef.lanternColor });
    const bambooMat = new THREE.MeshToonMaterial({
      color: floorDef.bambooColor,
      gradientMap: this.gradient,
    });

    for (let x = -12; x <= endX + 8; x += 10) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 7.2, 10), pillarMat);
      pillar.position.set(x, 3.6, -4.4);
      pillar.castShadow = true;
      this.worldGroup.add(pillar);

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.4), stoneMat);
      base.position.set(x, 0.25, -4.4);
      this.worldGroup.add(base);

      const lanternGroup = new THREE.Group();
      lanternGroup.position.set(x + 5, 5.5, -3.5);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), stoneMat);
      cord.position.y = 0.6;
      lanternGroup.add(cord);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), lanternMat);
      glow.scale.set(1, 1.25, 1);
      lanternGroup.add(glow);
      this.worldGroup.add(lanternGroup);
      this.lanterns.push(lanternGroup);

      for (let b = 0; b < 3; b++) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 9.5, 6), bambooMat);
        stalk.position.set(x + b * 2.3 - 2, 4.2, -10.5 - (b % 2) * 3.5);
        this.worldGroup.add(stalk);
      }

      if (x % 20 === 0) {
        const fgPost = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.2, 0.55), stoneMat);
        fgPost.position.set(x, 0.5, 4.3);
        this.worldGroup.add(fgPost);
      }
    }

    const eave = new THREE.Mesh(new THREE.BoxGeometry(176, 0.75, 2.2), roofMat);
    eave.position.set(60, 7.3, -4.4);
    this.worldGroup.add(eave);

    const mtMat = new THREE.MeshBasicMaterial({ color: floorDef.skyTop });
    for (let i = 0; i < 9; i++) {
      const mt = new THREE.Mesh(new THREE.ConeGeometry(14 + (i % 3) * 5, 22 + (i % 4) * 6, 4), mtMat);
      mt.rotation.y = Math.PI * 0.25;
      mt.position.set(-10 + i * 20, 4, -34);
      this.worldGroup.add(mt);
    }

    // Sanctum Gate at end of floor
    const gateGroup = new THREE.Group();
    gateGroup.position.set(floorDef.corridorEnd + 11.5, 0, 0);
    [-3.2, 3.2].forEach((gz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 8.2, 10), pillarMat);
      col.position.set(0, 4.1, gz);
      gateGroup.add(col);
    });
    const gateRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 9.5), roofMat);
    gateRoof.position.set(0, 8.4, 0);
    gateGroup.add(gateRoof);
    this.worldGroup.add(gateGroup);

    // Breakable Glowing Power-Up Lanterns along Z=0 combat lane
    const lanternSpots = [18, 38, 60, 84];
    lanternSpots.forEach((lx, idx) => {
      const lg = new THREE.Group();
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.65, 8), stoneMat);
      stand.position.y = 0.82;
      lg.add(stand);

      const paper = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      paper.scale.set(1, 1.25, 1);
      paper.position.y = 1.78;
      lg.add(paper);

      lg.position.set(lx, 0, -0.55);
      this.worldGroup.add(lg);
      this.breakableLanterns.push({
        id: idx + 1,
        mesh: lg,
        x: lx,
        y: 1.75,
        broken: false,
      });
    });

    // Optional Rain Streaks (Bamboo Rain & Grand Altar)
    if (floorDef.rainEnabled) {
      const rainMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.45,
      });
      const rainGeo = new THREE.BoxGeometry(0.03, 0.65, 0.03);
      for (let i = 0; i < 42; i++) {
        const drop = new THREE.Mesh(rainGeo, rainMat);
        drop.position.set((Math.random() - 0.2) * 32, Math.random() * 9 + 1, (Math.random() - 0.5) * 6);
        this.worldGroup.add(drop);
        this.rainDrops.push(drop);
      }
    }
  }

  private initHero(): void {
    this.hero = buildLimblessFighter(this.gradient, {
      tunicColor: 0x5b21b6,
      accentColor: 0xef4444,
      shoeColor: 0xfacc15,
      gloveColor: 0xffffff,
      skinColor: 0xfdba8c,
      hairColor: 0xfbbf24,
      isHero: true,
    });
    this.scene.add(this.hero.root);
  }

  private spawnEnemy(kind: EnemyKind, x: number): void {
    const fl = SPARTAN_FLOORS[this.floorIndex];
    const isBoss = kind === 'boss';
    const isThrower = kind === 'thrower';
    const isGrabber = kind === 'grabber';
    const isElite = kind === 'elite';

    const rig = buildLimblessFighter(this.gradient, {
      tunicColor: isBoss
        ? fl.bossTunic
        : isElite
        ? 0xb45309
        : isThrower
        ? 0x991b1b
        : isGrabber
        ? 0x4c1d95
        : 0x27272a,
      accentColor: isBoss
        ? fl.bossAccent
        : isElite
        ? 0xfde047
        : isThrower
        ? 0xf43f5e
        : isGrabber
        ? 0xc084fc
        : 0xdc2626,
      shoeColor: isBoss || isElite ? 0xfbbf24 : 0x3f3f46,
      gloveColor: isBoss ? 0xf43f5e : isElite ? 0xfbbf24 : isGrabber ? 0xa855f7 : 0xd4d4d8,
      skinColor: isBoss ? 0x475569 : 0xe2b49a,
      hairColor: 0x18181b,
      scale: isBoss ? fl.bossScale : isElite ? 1.22 : isGrabber ? 1.12 : 0.98,
      isBoss,
      isThrower,
    });

    rig.root.position.set(x, 0, 0);
    this.scene.add(rig.root);

    const floorScale = Math.floor(this.floorIndex / 3);
    const hp = isBoss
      ? fl.bossHp
      : isElite
      ? 4 + floorScale
      : isGrabber
      ? 3
      : 2;

    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      bossArchetype: isBoss ? fl.bossArchetype : undefined,
      rig,
      x,
      y: 0,
      vy: 0,
      facing: x > this.heroX ? -1 : 1,
      hp,
      maxHp: hp,
      speed: isBoss ? fl.bossSpeed : isElite ? 4.5 : isGrabber ? 4.9 : isThrower ? 3.4 : 4.2,
      state: 'approach',
      stateTimer: 0,
      grabTick: 0,
      hitFlash: 0,
      stride: 0,
      comboStep: 0,
    });
  }

  public selectFloor(index: number): void {
    this.floorIndex = THREE.MathUtils.clamp(index, 0, SPARTAN_FLOORS.length - 1);
    this.restartGame();
  }

  public nextFloor(): void {
    const next = (this.floorIndex + 1) % SPARTAN_FLOORS.length;
    this.selectFloor(next);
  }

  public startGame(): void {
    this.sound.unlock();
    this.phase = 'playing';
    const fl = SPARTAN_FLOORS[this.floorIndex];
    this.showHint(
      `Floor ${fl.index}: ${fl.name} — E/Click Punch · K Kick · S+K Sweep · Space+K Dragon Kick!`
    );
    this.pushHud();
  }

  public restartGame(): void {
    this.sound.unlock();
    const fl = SPARTAN_FLOORS[this.floorIndex];
    this.health = this.maxHealth;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.heroX = 0;
    this.heroY = 0;
    this.heroVx = 0;
    this.heroVy = 0;
    this.heroFacing = 1;
    this.isGrounded = true;
    this.isCrouching = false;
    this.invulnTimer = 0;
    this.attackType = 'none';
    this.attackTimer = 0;
    this.grabbedBy = null;
    this.shakeProgress = 0;
    this.bossTriggered = false;
    this.arenaMinX = -10;
    this.arenaMaxX = fl.corridorEnd + 12;
    this.waveCooldown = 0.8;
    this.activePowerUps = {
      dragon_flame: 0,
      lightning_tornado: 0,
      iron_shield_hits: 0,
      golden_tea: 0,
    };

    this.enemies.forEach((e) => this.scene.remove(e.rig.root));
    this.enemies = [];
    this.knives.forEach((k) => this.scene.remove(k.mesh));
    this.knives = [];
    this.fireballs.forEach((f) => this.scene.remove(f.mesh));
    this.fireballs = [];
    this.shockwaves.forEach((s) => this.scene.remove(s.mesh));
    this.shockwaves = [];
    this.pickups.forEach((p) => this.scene.remove(p.mesh));
    this.pickups = [];

    this.buildTempleScenery(fl);
    this.phase = 'playing';
    this.showHint(`Floor ${fl.index}: ${fl.name} — Break glowing lanterns for Power-Ups!`);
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

  public setTouchDir(dx: number): void {
    if (this.grabbedBy && dx !== 0 && dx !== this.lastShakeDir) {
      this.lastShakeDir = dx;
      this.registerShakeTap();
    }
    this.touchDir = dx;
  }

  public setTouchCrouch(crouch: boolean): void {
    this.touchCrouch = crouch;
  }

  public triggerJump(): void {
    this.sound.unlock();
    if (this.phase !== 'playing' || this.grabbedBy) return;
    if (this.isGrounded) {
      this.heroVy = 12.8;
      this.isGrounded = false;
      this.isCrouching = false;
      this.sound.playJump();
    }
  }

  public triggerPunch(): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (this.grabbedBy) {
      this.registerShakeTap();
      return;
    }
    if (this.attackType !== 'none') return;

    this.attackHitIds.clear();
    this.attackTimer = 0;
    if (!this.isGrounded) {
      this.attackType = 'jumpkick';
      this.heroVx = this.heroFacing * 8.6;
      this.sound.playKick(true);
    } else if (this.isCrouching) {
      this.attackType = 'sweep';
      this.sound.playKick(false);
    } else {
      this.punchComboToggle = !this.punchComboToggle;
      this.attackType = this.punchComboToggle ? 'punch1' : 'punch2';
      this.sound.playPunch(this.attackType === 'punch2');

      if (this.activePowerUps.dragon_flame > 0) {
        this.spawnHeroFireball();
      }
    }
  }

  public triggerKick(): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (this.grabbedBy) {
      this.registerShakeTap();
      return;
    }
    if (this.attackType !== 'none') return;

    this.attackHitIds.clear();
    this.attackTimer = 0;
    if (!this.isGrounded) {
      this.attackType = 'jumpkick';
      this.heroVx = this.heroFacing * 9.2;
      this.sound.playKick(true);
    } else if (this.isCrouching) {
      this.attackType = 'sweep';
      this.sound.playKick(false);
    } else {
      this.attackType = 'roundhouse';
      this.sound.playKick(this.activePowerUps.lightning_tornado > 0);
    }
  }

  public applyMotionInput(frame: MotionInputFrame): void {
    if (!frame.active || this.phase !== 'playing') return;

    const dir = Math.abs(frame.moveX) > 0.2 ? (frame.moveX > 0 ? 1 : -1) : 0;
    if (this.grabbedBy && dir !== 0 && dir !== this.lastShakeDir) {
      this.lastShakeDir = dir;
      this.registerShakeTap();
    }
    this.motionDir = frame.moveX;
    this.motionCrouch = frame.crouchHeld;

    if (frame.jumpHeld && !this.motionJumpHeld) {
      this.triggerJump();
    }
    this.motionJumpHeld = frame.jumpHeld;

    if (frame.punchTriggered) {
      this.triggerPunch();
    }
    if (frame.kickTriggered) {
      this.triggerKick();
    }
  }

  private spawnHeroFireball(): void {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    const x = this.heroX + this.heroFacing * 1.1;
    const y = this.heroY + 1.05;
    mesh.position.set(x, y, 0);
    this.scene.add(mesh);
    this.fireballs.push({
      mesh,
      x,
      y,
      vx: this.heroFacing * 13.5,
      life: 0.72,
      hitIds: new Set(),
    });
  }

  private registerShakeTap(): void {
    if (!this.grabbedBy) return;
    this.shakeProgress += 0.28;
    this.sound.playShakeBreak();
    if (this.shakeProgress >= 1) {
      const g = this.grabbedBy;
      this.grabbedBy = null;
      this.shakeProgress = 0;
      g.state = 'stagger';
      g.stateTimer = 0.65;
      g.hp -= 1;
      g.x += this.heroFacing * 2.2;
      this.spawnBurst(this.heroX, 1.0, 0xfde047, 12);
      if (g.hp <= 0) {
        this.defeatEnemy(g);
      }
      this.pushHud();
    }
  }

  private showHint(msg: string, dur = 3.8): void {
    this.hint = msg;
    this.hintTimer = dur;
    this.pushHud();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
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
    window.removeEventListener('orientationchange', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const asp = w / h;
    this.camera.aspect = asp;
    this.camera.fov = asp < 1.0 ? 56 : asp > 2.5 ? 40 : asp > 2.0 ? 44 : 48;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.button === 0) {
      this.triggerPunch();
    } else if (e.button === 2) {
      this.triggerKick();
    }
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
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        if (this.grabbedBy && this.lastShakeDir !== -1) {
          this.lastShakeDir = -1;
          this.registerShakeTap();
        }
      }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        if (this.grabbedBy && this.lastShakeDir !== 1) {
          this.lastShakeDir = 1;
          this.registerShakeTap();
        }
      }
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.triggerJump();
      }
      if (e.code === 'KeyE' || e.code === 'KeyJ') {
        this.triggerPunch();
      }
      if (e.code === 'KeyK' || e.code === 'KeyF') {
        this.triggerKick();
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

      this.lanterns.forEach((l, idx) => {
        l.rotation.z = Math.sin(this.elapsed * 2.0 + idx) * 0.08;
      });
      if (this.rainDrops.length > 0) {
        for (const r of this.rainDrops) {
          r.position.y -= dt * 16;
          if (r.position.y < 0) {
            r.position.y = 9.5;
            r.position.x = this.camera.position.x + (Math.random() - 0.5) * 28;
          }
        }
      }

      if (this.phase === 'playing') {
        if (this.hitStopTimer > 0) {
          this.hitStopTimer -= dt;
        } else {
          this.updatePowerUpTimers(dt);
          this.updateHero(dt);
          this.updateWaves(dt);
          this.updateEnemies(dt);
          this.updateProjectiles(dt);
          this.updatePickups(dt);
        }
        this.updateParticles(dt);
        this.updateCamera(dt);
      } else {
        this.updateParticles(dt);
        this.updateCamera(dt);
      }

      if (this.hintTimer > 0) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) {
          this.hint = null;
          this.pushHud();
        }
      }

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
        }
      }

      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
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
      if (st === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePowerUpTimers(dt: number): void {
    let changed = false;
    if (this.activePowerUps.dragon_flame > 0) {
      this.activePowerUps.dragon_flame = Math.max(0, this.activePowerUps.dragon_flame - dt);
      changed = true;
    }
    if (this.activePowerUps.lightning_tornado > 0) {
      this.activePowerUps.lightning_tornado = Math.max(
        0,
        this.activePowerUps.lightning_tornado - dt
      );
      changed = true;
    }
    if (this.activePowerUps.golden_tea > 0) {
      this.activePowerUps.golden_tea = Math.max(0, this.activePowerUps.golden_tea - dt);
      changed = true;
    }
    if (this.hero.shieldRing) {
      this.hero.shieldRing.visible = this.activePowerUps.iron_shield_hits > 0;
      if (this.hero.shieldRing.visible) {
        this.hero.shieldRing.rotation.y += dt * 2.5;
        this.hero.shieldRing.rotation.x = Math.sin(this.elapsed * 3) * 0.35;
      }
    }
    if (changed && Math.floor(this.elapsed * 4) !== Math.floor((this.elapsed - dt) * 4)) {
      this.pushHud();
    }
  }

  private updateHero(dt: number): void {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    const keyDir =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const moveInput =
      this.touchDir !== 0 ? this.touchDir : Math.abs(this.motionDir) > 0.12 ? this.motionDir : keyDir;

    const wantsCrouch =
      this.touchCrouch ||
      this.motionCrouch ||
      this.keys.has('KeyS') ||
      this.keys.has('ArrowDown');
    this.isCrouching = this.isGrounded && wantsCrouch && !this.grabbedBy;

    const furyBoost = this.activePowerUps.golden_tea > 0 ? 1.55 : 1.0;

    if (this.grabbedBy) {
      this.heroVx = 0;
      this.shakeProgress = Math.max(0, this.shakeProgress - dt * 0.25);
    } else if (this.attackType === 'jumpkick') {
      // Keep momentum from flying dragon kick
    } else if (this.isCrouching) {
      this.heroVx = 0;
      if (moveInput !== 0) this.heroFacing = moveInput > 0 ? 1 : -1;
    } else {
      const targetVx = moveInput * 7.8 * furyBoost;
      this.heroVx = THREE.MathUtils.damp(this.heroVx, targetVx, 18, dt);
      if (moveInput !== 0 && this.attackType === 'none') {
        this.heroFacing = moveInput > 0 ? 1 : -1;
      }
    }

    if (!this.isGrounded) {
      this.heroVy -= 30 * dt;
    }

    this.heroX = THREE.MathUtils.clamp(
      this.heroX + this.heroVx * dt,
      this.arenaMinX,
      this.arenaMaxX
    );
    this.heroY += this.heroVy * dt;

    if (this.heroY <= 0) {
      this.heroY = 0;
      this.heroVy = 0;
      this.isGrounded = true;
      if (this.attackType === 'jumpkick') {
        this.attackType = 'none';
      }
    }

    // Active Attack Window & Hitboxes
    if (this.attackType !== 'none') {
      const speedMult = this.activePowerUps.golden_tea > 0 ? 1.35 : 1;
      this.attackTimer += dt * speedMult;

      const isTornado =
        this.attackType === 'roundhouse' && this.activePowerUps.lightning_tornado > 0;
      const dur =
        this.attackType === 'jumpkick'
          ? 0.36
          : isTornado
          ? 0.34
          : this.attackType === 'roundhouse'
          ? 0.26
          : 0.22;
      const reach =
        this.attackType === 'punch1'
          ? 3.4
          : this.attackType === 'punch2'
          ? 3.8
          : isTornado
          ? 4.2
          : this.attackType === 'roundhouse'
          ? 3.3
          : this.attackType === 'sweep'
          ? 2.85
          : 3.1;
      const baseDmg =
        this.attackType === 'jumpkick' || this.attackType === 'punch2' || isTornado ? 2 : 1;
      const dmg = this.activePowerUps.golden_tea > 0 ? baseDmg + 1 : baseDmg;

      const hitCenterX = isTornado ? this.heroX : this.heroX + this.heroFacing * (reach * 0.6);
      const hitCenterY =
        this.attackType === 'sweep'
          ? 0.35
          : this.attackType === 'jumpkick'
          ? this.heroY + 0.65
          : this.heroY + 1.0;

      // Destroy incoming knives
      for (let i = this.knives.length - 1; i >= 0; i--) {
        const k = this.knives[i];
        if (Math.abs(k.x - hitCenterX) < 1.5 && Math.abs(k.y - hitCenterY) < 0.95) {
          this.spawnBurst(k.x, k.y, 0xfef08a, 6);
          this.scene.remove(k.mesh);
          this.knives.splice(i, 1);
          this.score += 50;
        }
      }

      // Break glowing lanterns to spawn Power-Ups!
      for (const lan of this.breakableLanterns) {
        if (lan.broken) continue;
        if (Math.abs(lan.x - hitCenterX) < 1.6 && Math.abs(lan.y - hitCenterY) < 1.4) {
          this.breakLantern(lan);
        }
      }

      // Hit enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (this.attackHitIds.has(e.id)) continue;
        const dx = Math.abs(e.x - hitCenterX);
        const dy = Math.abs(e.y + 0.85 - hitCenterY);
        const horizThreshold = isTornado ? 3.5 : reach * 0.68;
        if (dx < horizThreshold && dy < 1.35) {
          this.attackHitIds.add(e.id);
          const knockDir: 1 | -1 = e.x >= this.heroX ? 1 : -1;
          this.damageEnemy(e, dmg, isTornado ? knockDir : this.heroFacing);
        }
      }

      if (this.attackTimer >= dur) {
        this.attackType = 'none';
        this.hero.visual.rotation.y = this.heroFacing === 1 ? 0 : Math.PI;
      }
    }

    // Animate Hero Rig
    this.hero.root.position.set(this.heroX, this.heroY, 0);
    if (
      this.attackType === 'roundhouse' &&
      this.activePowerUps.lightning_tornado > 0
    ) {
      this.hero.visual.rotation.y = this.attackTimer * 28;
    } else {
      this.hero.visual.rotation.y = this.heroFacing === 1 ? 0 : Math.PI;
    }
    this.hero.visual.visible =
      this.invulnTimer > 0 ? Math.floor(this.invulnTimer * 18) % 2 === 0 : true;

    const crouchY = this.isCrouching ? 0.56 : 0.92;
    this.hero.torso.position.y = THREE.MathUtils.damp(this.hero.torso.position.y, crouchY, 16, dt);

    if (this.isGrounded && Math.abs(this.heroVx) > 0.6) {
      this.heroStride += dt * Math.abs(this.heroVx) * 1.6;
      const s = Math.sin(this.heroStride);
      const c = Math.cos(this.heroStride);
      this.hero.leftFoot.position.set(s * 0.34, 0.02 + Math.max(0, c) * 0.2, -0.2);
      this.hero.rightFoot.position.set(-s * 0.34, 0.02 + Math.max(0, -c) * 0.2, 0.2);
    } else if (!this.isGrounded) {
      this.hero.leftFoot.position.set(-0.2, 0.25, -0.2);
      this.hero.rightFoot.position.set(
        this.attackType === 'jumpkick' ? 1.15 : 0.2,
        this.attackType === 'jumpkick' ? 0.48 : 0.15,
        0.15
      );
    } else {
      this.hero.leftFoot.position.set(-0.14, 0.02, -0.2);
      this.hero.rightFoot.position.set(0.14, 0.02, 0.2);
    }

    for (const r of this.hero.trailRings) r.visible = false;
    if (this.attackType === 'punch1' || this.attackType === 'punch2') {
      const p = Math.sin((this.attackTimer / 0.22) * Math.PI);
      const ext = 0.35 + p * (this.attackType === 'punch2' ? 3.2 : 2.75);
      const activeHand = this.attackType === 'punch1' ? this.hero.rightHand : this.hero.leftHand;
      const offHand = this.attackType === 'punch1' ? this.hero.leftHand : this.hero.rightHand;
      activeHand.position.set(ext, 1.0, 0.08);
      offHand.position.set(-0.22, 0.95, -0.32);
      for (let i = 0; i < this.hero.trailRings.length; i++) {
        const f = (i + 1) / (this.hero.trailRings.length + 1);
        const r = this.hero.trailRings[i];
        r.visible = true;
        r.position.set(0.32 + (ext - 0.32) * f, 1.0, 0.08);
      }
    } else if (this.attackType === 'roundhouse') {
      const p = Math.sin((this.attackTimer / 0.26) * Math.PI);
      this.hero.rightFoot.position.set(0.2 + p * 2.6, 0.95, 0.08);
      this.hero.leftFoot.position.set(-0.15, 0.02, -0.2);
      this.hero.rightHand.position.set(-0.25, 1.05, 0.3);
      this.hero.leftHand.position.set(0.25, 1.05, -0.3);
    } else if (this.attackType === 'sweep') {
      const p = Math.sin((this.attackTimer / 0.22) * Math.PI);
      this.hero.rightFoot.position.set(0.14 + p * 2.3, 0.08, 0.05);
      this.hero.rightHand.position.set(0.28, 0.62, 0.3);
      this.hero.leftHand.position.set(-0.25, 0.68, -0.3);
    } else if (this.attackType === 'jumpkick') {
      this.hero.rightFoot.position.set(1.3, 0.5, 0.05);
      this.hero.rightHand.position.set(-0.35, 1.15, 0.28);
      this.hero.leftHand.position.set(0.25, 1.15, -0.28);
    } else {
      const handY = this.isCrouching ? 0.62 : 0.96 + Math.sin(this.elapsed * 4) * 0.05;
      this.hero.rightHand.position.set(0.32, handY, 0.34);
      this.hero.leftHand.position.set(0.22, handY + 0.04, -0.36);
    }
  }

  private breakLantern(lan: BreakableLantern): void {
    lan.broken = true;
    this.worldGroup.remove(lan.mesh);
    this.sound.playCageBreak();
    this.spawnBurst(lan.x, lan.y, 0xfde047, 14);
    this.score += 150;

    const kinds: SpartanPowerUpKind[] = [
      'dragon_flame',
      'lightning_tornado',
      'iron_shield',
      'golden_tea',
    ];
    const kind = kinds[(lan.id + this.floorIndex) % kinds.length];
    this.spawnPickup(kind, lan.x, 0.52);
  }

  private spawnPickup(kind: PickupItem['kind'], x: number, y: number): void {
    const mesh = buildPickupMesh(kind);
    mesh.position.set(x, y, 0);
    this.scene.add(mesh);
    this.pickups.push({ mesh, kind, x, y, phase: Math.random() * 6 });
  }

  private damageEnemy(e: EnemyEntity, dmg: number, dir: 1 | -1): void {
    e.hp -= dmg;
    e.hitFlash = 0.16;
    e.x += dir * (e.kind === 'boss' ? 0.4 : 1.1);
    this.hitStopTimer = this.activePowerUps.golden_tea > 0 ? 0.05 : 0.032;
    this.camShake = 0.22;
    this.combo++;
    this.comboTimer = 2.4;
    this.score += (e.kind === 'boss' ? 220 : 100) * Math.min(4, this.combo);

    this.spawnBurst(e.x, e.y + 0.9, 0xfde047, 10);

    if (e.hp <= 0) {
      this.defeatEnemy(e);
    } else {
      if (e.kind !== 'boss') {
        e.state = 'stagger';
        e.stateTimer = 0.28;
      }
      this.sound.playEnemyHit(false);
    }
    this.pushHud();
  }

  private defeatEnemy(e: EnemyEntity): void {
    this.sound.playEnemyHit(true);
    this.spawnBurst(e.x, e.y + 0.9, 0xf43f5e, 18);
    this.scene.remove(e.rig.root);
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) this.enemies.splice(idx, 1);

    const fl = SPARTAN_FLOORS[this.floorIndex];
    if (e.kind === 'boss') {
      this.score += 1500 + this.floorIndex * 300;
      this.clearedFloors = saveClearedFloor(fl.index, this.clearedFloors);
      this.phase = 'victory';
      this.sound.playVictory();
      this.pushHud();
      return;
    }

    if (e.kind === 'elite') {
      const kinds: SpartanPowerUpKind[] = [
        'dragon_flame',
        'lightning_tornado',
        'iron_shield',
        'golden_tea',
      ];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.spawnPickup(kind, e.x, 0.5);
    } else if (Math.random() < 0.26 && this.health < this.maxHealth) {
      this.spawnPickup('heal', e.x, 0.45);
    }
  }

  private updateWaves(dt: number): void {
    const fl = SPARTAN_FLOORS[this.floorIndex];
    const bossTriggerX = fl.corridorEnd - 12;

    if (!this.bossTriggered && this.heroX >= bossTriggerX) {
      this.bossTriggered = true;
      this.arenaMinX = bossTriggerX - 6;
      this.arenaMaxX = fl.corridorEnd + 10;
      this.spawnEnemy('boss', fl.corridorEnd + 5);
      this.showHint(`Floor ${fl.index} Boss: ${fl.bossName}!`, 4.2);
      this.pushHud();
      return;
    }

    if (this.bossTriggered) return;

    this.waveCooldown -= dt;
    if (this.waveCooldown <= 0 && this.enemies.length < fl.maxActiveEnemies) {
      this.waveCooldown = fl.waveInterval;
      const fromRight = Math.random() < 0.64;
      const spawnX = THREE.MathUtils.clamp(
        this.heroX + (fromRight ? 12.5 : -12.5),
        -9,
        bossTriggerX - 2
      );
      const roll = Math.random();
      let kind: EnemyKind = 'striker';
      if (roll < fl.eliteChance * 0.45) {
        kind = 'elite';
      } else if (roll < fl.eliteChance * 0.45 + fl.throwerChance) {
        kind = 'thrower';
      } else if (roll < fl.eliteChance * 0.45 + fl.throwerChance + fl.grabberChance) {
        kind = 'grabber';
      }
      this.spawnEnemy(kind, spawnX);
    }
  }

  private executeBossPattern(e: EnemyEntity, dirToHero: 1 | -1): void {
    const arch = e.bossArchetype ?? 'emperor_kuro';
    e.comboStep = (e.comboStep + 1) % 3;

    switch (arch) {
      case 'stick_master':
        e.x += dirToHero * 3.0;
        this.spawnShockwave(e.x, dirToHero);
        if (Math.abs(e.x - this.heroX) < 2.3 && this.heroY < 1.1) this.damageHero(1);
        break;
      case 'boomerang_ninja':
        this.fireKnife(e.x, dirToHero, e.comboStep === 1, true);
        break;
      case 'twin_blade':
        e.x += dirToHero * 4.2;
        if (Math.abs(e.x - this.heroX) < 1.9 && this.heroY < 1.3) this.damageHero(1);
        if (e.comboStep === 2) this.fireKnife(e.x, dirToHero, false);
        break;
      case 'gale_fan':
        this.spawnShockwave(e.x, dirToHero);
        if (e.comboStep === 0) this.fireKnife(e.x, dirToHero, false);
        break;
      case 'iron_flail':
        this.spawnShockwave(e.x, dirToHero);
        this.spawnShockwave(e.x, (dirToHero === 1 ? -1 : 1));
        break;
      case 'fire_breather':
        this.fireKnife(e.x, dirToHero, true);
        this.fireKnife(e.x, dirToHero, false);
        if (e.comboStep === 2) e.x += dirToHero * 3.2;
        break;
      case 'phantom_kunoichi':
        if (e.comboStep === 1) {
          this.spawnBurst(e.x, 1.0, 0xc084fc, 10);
          e.x = THREE.MathUtils.clamp(this.heroX + dirToHero * 4.5, this.arenaMinX + 1, this.arenaMaxX - 1);
          this.spawnBurst(e.x, 1.0, 0xc084fc, 10);
        }
        this.fireKnife(e.x, this.heroX >= e.x ? 1 : -1, e.comboStep === 2);
        break;
      case 'giant_grappler':
        e.x += dirToHero * 4.0;
        if (Math.abs(e.x - this.heroX) < 2.2 && this.heroY < 1.1) {
          if (!this.grabbedBy && this.activePowerUps.iron_shield_hits === 0) {
            this.grabbedBy = e;
            e.state = 'grabbing';
            e.grabTick = 0.35;
            this.shakeProgress = 0;
            this.pushHud();
            return;
          } else {
            this.damageHero(1);
          }
        }
        this.spawnShockwave(e.x, dirToHero);
        break;
      case 'thunder_monk':
        this.spawnShockwave(e.x, 1);
        this.spawnShockwave(e.x, -1);
        e.x += dirToHero * 2.8;
        break;
      case 'emperor_kuro':
      default:
        if (e.comboStep === 0) {
          this.spawnShockwave(e.x, dirToHero);
          this.fireKnife(e.x, dirToHero, false, true);
        } else if (e.comboStep === 1) {
          e.x += dirToHero * 4.2;
          if (Math.abs(e.x - this.heroX) < 2.0 && this.heroY < 1.2) this.damageHero(1);
        } else {
          this.spawnShockwave(e.x, 1);
          this.spawnShockwave(e.x, -1);
        }
        break;
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (e.hitFlash > 0) e.hitFlash -= dt;

      const dist = Math.abs(e.x - this.heroX);
      const dirToHero: 1 | -1 = this.heroX >= e.x ? 1 : -1;

      if (e.state === 'grabbing') {
        e.x = this.heroX + (e.facing === 1 ? -0.75 : 0.75);
        e.grabTick += dt;
        if (e.grabTick >= 1.1) {
          e.grabTick = 0;
          this.damageHero(1);
        }
      } else if (e.state === 'stagger') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'approach';
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          if (e.kind === 'thrower') {
            this.fireKnife(e.x, dirToHero, Math.random() < 0.5);
            e.state = 'cooldown';
            e.stateTimer = 1.55;
          } else if (e.kind === 'boss') {
            this.executeBossPattern(e, dirToHero);
            if ((e.state as EnemyEntity['state']) !== 'grabbing') {
              e.state = 'cooldown';
              e.stateTimer = Math.max(0.8, 1.3 - this.floorIndex * 0.04);
            }
          } else {
            if (dist < 1.75 && this.heroY < 0.9) {
              if (e.kind === 'grabber' && !this.grabbedBy) {
                if (this.activePowerUps.iron_shield_hits > 0) {
                  // Iron Shield auto-knocks away grabbers!
                  this.activePowerUps.iron_shield_hits--;
                  e.state = 'stagger';
                  e.stateTimer = 0.75;
                  e.x -= dirToHero * 2.6;
                  this.spawnBurst(this.heroX, 1.0, 0x34d399, 12);
                  this.sound.playShakeBreak();
                  this.pushHud();
                } else {
                  this.grabbedBy = e;
                  e.state = 'grabbing';
                  e.grabTick = 0.4;
                  this.shakeProgress = 0;
                  this.pushHud();
                }
              } else {
                this.damageHero(1);
              }
            }
            if (e.state !== 'grabbing') {
              e.state = 'cooldown';
              e.stateTimer = 0.88;
            }
          }
        }
      } else if (e.state === 'cooldown') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'approach';
      } else {
        e.facing = dirToHero;
        if (e.kind === 'thrower') {
          if (dist > 8.5) {
            e.x += dirToHero * e.speed * dt;
          } else if (dist < 5.0) {
            e.x -= dirToHero * e.speed * dt;
          } else {
            e.state = 'windup';
            e.stateTimer = 0.52;
          }
        } else {
          const stopDist = e.kind === 'boss' ? 2.6 : 1.38;
          if (dist > stopDist) {
            e.x += dirToHero * e.speed * dt;
            e.stride += dt * e.speed * 1.5;
          } else {
            e.state = 'windup';
            e.stateTimer = e.kind === 'boss' ? 0.46 : 0.34;
          }
        }
      }

      e.rig.root.position.set(e.x, e.y, 0);
      e.rig.visual.rotation.y = e.facing === 1 ? 0 : Math.PI;
      const s = Math.sin(e.stride);
      e.rig.leftFoot.position.set(s * 0.28, 0.02, -0.2);
      e.rig.rightFoot.position.set(-s * 0.28, 0.02, 0.2);
      e.rig.rightHand.position.set(
        e.state === 'windup' ? -0.15 : 0.34,
        0.96 + Math.sin(this.elapsed * 5 + e.id) * 0.05,
        0.34
      );
    }
  }

  private fireKnife(x: number, dir: 1 | -1, isLow: boolean, isBoomerang = false): void {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(
      isBoomerang ? new THREE.TorusGeometry(0.24, 0.05, 6, 10, Math.PI * 1.2) : new THREE.ConeGeometry(0.11, 0.52, 4),
      new THREE.MeshBasicMaterial({ color: isBoomerang ? 0x38bdf8 : 0xe2e8f0 })
    );
    if (!isBoomerang) {
      blade.rotation.z = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
    }
    g.add(blade);

    const y = isLow ? 0.52 : 1.38;
    g.position.set(x + dir * 0.6, y, 0);
    this.scene.add(g);
    this.sound.playKnifeThrow();

    this.knives.push({
      mesh: g,
      x: x + dir * 0.6,
      y,
      vx: dir * (isBoomerang ? 11.5 : 10.5),
      vy: 0,
      isLow,
      isBoomerang,
      life: isBoomerang ? 2.8 : 2.5,
    });
  }

  private spawnShockwave(x: number, dir: 1 | -1): void {
    const mesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.1, 8),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    mesh.position.set(x + dir * 1.0, 0.55, 0);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, x: x + dir * 1.0, vx: dir * 9.5, life: 2.2 });
    this.camShake = 0.25;
  }

  private updateProjectiles(dt: number): void {
    // Hero Dragon Flame fireballs
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const f = this.fireballs[i];
      f.life -= dt;
      f.x += f.vx * dt;
      f.mesh.position.set(f.x, f.y, 0);
      f.mesh.rotation.z += dt * 12;

      for (const e of this.enemies) {
        if (f.hitIds.has(e.id)) continue;
        if (Math.abs(e.x - f.x) < 1.1 && Math.abs(e.y + 0.9 - f.y) < 1.2) {
          f.hitIds.add(e.id);
          this.damageEnemy(e, 2, f.vx >= 0 ? 1 : -1);
          f.life = 0;
          break;
        }
      }

      if (f.life <= 0) {
        this.scene.remove(f.mesh);
        (f.mesh.material as THREE.Material).dispose();
        f.mesh.geometry.dispose();
        this.fireballs.splice(i, 1);
      }
    }

    // Enemy Knives & Boomerangs
    for (let i = this.knives.length - 1; i >= 0; i--) {
      const k = this.knives[i];
      k.life -= dt;
      if (k.isBoomerang && k.life < 1.4 && !k.boomerangReturn) {
        k.boomerangReturn = true;
        k.vx = -k.vx;
      }
      k.x += k.vx * dt;
      k.mesh.position.set(k.x, k.y, 0);
      k.mesh.rotation.z += dt * 16;

      const heroBottom = this.heroY;
      const heroTop = this.heroY + (this.isCrouching ? 0.95 : 1.75);
      if (Math.abs(k.x - this.heroX) < 0.55 && k.y >= heroBottom && k.y <= heroTop) {
        this.damageHero(1);
        k.life = 0;
      }

      if (k.life <= 0) {
        this.scene.remove(k.mesh);
        this.knives.splice(i, 1);
      }
    }

    // Boss Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.mesh.position.x = s.x;

      if (Math.abs(s.x - this.heroX) < 0.7 && this.heroY < 0.85) {
        this.damageHero(1);
        s.life = 0;
      }

      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.phase += dt * 4;
      p.mesh.position.y = p.y + Math.sin(p.phase) * 0.14;
      p.mesh.rotation.y += dt * 2.5;
      if (Math.abs(p.x - this.heroX) < 0.95 && this.heroY < 1.3) {
        if (p.kind === 'heal') {
          this.health = Math.min(this.maxHealth, this.health + 2);
          this.showHint('Restored +2 HP!', 2.0);
        } else if (p.kind === 'dragon_flame') {
          this.activePowerUps.dragon_flame = 12;
          this.showHint('Dragon Flame Fists — Punches shoot fireballs!', 3.2);
        } else if (p.kind === 'lightning_tornado') {
          this.activePowerUps.lightning_tornado = 12;
          this.showHint('Lightning Tornado Kicks — Spinning 360° multi-hit kicks!', 3.2);
        } else if (p.kind === 'iron_shield') {
          this.activePowerUps.iron_shield_hits = 3;
          this.showHint('Iron Chi Shield — Absorbs 3 hits & repels grabbers!', 3.2);
        } else if (p.kind === 'golden_tea') {
          this.health = Math.min(this.maxHealth, this.health + 3);
          this.activePowerUps.golden_tea = 10;
          this.showHint('Golden Ginseng Tea — +3 HP & 2x Fury Speed!', 3.2);
        }

        this.sound.playLumPickup(2);
        this.spawnBurst(p.x, p.y, 0xfde047, 12);
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
        this.pushHud();
      }
    }
  }

  private damageHero(dmg: number): void {
    if (this.invulnTimer > 0 && !this.grabbedBy) return;

    if (this.activePowerUps.iron_shield_hits > 0 && !this.grabbedBy) {
      this.activePowerUps.iron_shield_hits--;
      this.invulnTimer = 0.75;
      this.sound.playShakeBreak();
      this.spawnBurst(this.heroX, this.heroY + 1.0, 0x34d399, 12);
      this.pushHud();
      return;
    }

    this.health = Math.max(0, this.health - dmg);
    this.invulnTimer = 1.0;
    this.combo = 0;
    this.camShake = 0.28;
    this.sound.playHurt();
    this.spawnBurst(this.heroX, this.heroY + 0.9, 0xf43f5e, 10);

    if (this.health <= 0) {
      this.grabbedBy = null;
      this.phase = 'gameover';
    }
    this.pushHud();
  }

  private spawnBurst(x: number, y: number, colorHex: number, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, 0);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.0;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + 2.5,
        vz: (Math.random() - 0.5) * 3.0,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
        gravity: 14,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= p.gravity * dt;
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
    const fl = SPARTAN_FLOORS[this.floorIndex];
    const bossCamX = fl.corridorEnd - 3;
    const isPortrait = this.camera.aspect < 1;
    const camZ = isPortrait ? 16.5 : this.camera.aspect > 2.3 ? 10.6 : 12.2;
    const targetX = this.bossTriggered
      ? bossCamX
      : THREE.MathUtils.clamp(this.heroX + 1.5, -2, bossCamX - 1);

    const shakeX = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
    const shakeY = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 1.4);

    _v1.set(targetX + shakeX, 3.3 + shakeY, camZ);
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(this.camera.position.x, 1.55, 0);
  }

  private pushHud(): void {
    const fl = SPARTAN_FLOORS[this.floorIndex];
    const boss = this.enemies.find((e) => e.kind === 'boss');
    this.onHud({
      phase: this.phase,
      floorIndex: fl.index,
      floorCount: SPARTAN_FLOORS.length,
      floorName: fl.name,
      clearedFloors: this.clearedFloors,
      health: this.health,
      maxHealth: this.maxHealth,
      score: this.score,
      combo: this.combo,
      progress: THREE.MathUtils.clamp(this.heroX / (fl.corridorEnd - 12), 0, 1),
      grabbed: this.grabbedBy !== null,
      shakeProgress: this.shakeProgress,
      bossActive: Boolean(boss),
      bossName: fl.bossName,
      bossHealth: boss?.hp ?? 0,
      bossMaxHealth: boss?.maxHp ?? fl.bossHp,
      isCrouching: this.isCrouching,
      activePowerUps: { ...this.activePowerUps },
      hint: this.hint,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();

    this.particleGeo.dispose();
    this.gradient.dispose();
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

export const game2SpartanX: ArcadeGameModule = {
  meta: {
    id: 'temple-fist-25d',
    title: 'Temple Fist 2.5D',
    subtitle: '10-Floor Martial-Arts Beat-Em-Up',
    genre: "2.5D Beat-'Em-Up",
    players: '1 Player',
    description:
      'Battle across 10 escalating temple floors—from Sunset Courtyard to Emperor Kuro—with Jab/Cross combos, Roundhouse & Flying Dragon Kicks, 10 unique Floor Bosses, and 4 dojo power-ups.',
    controlsSummary: ['10 Floors & Bosses', 'Jab, Sweep & Dragon Kick', 'Touch & Camera Motion'],
    accentColor: 'rose',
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
    let hudState: SpartanHudState = {
      phase: 'title',
      floorIndex: 1,
      floorCount: SPARTAN_FLOORS.length,
      floorName: SPARTAN_FLOORS[0].name,
      clearedFloors: loadClearedFloors(),
      health: 8,
      maxHealth: 8,
      score: 0,
      combo: 0,
      progress: 0,
      grabbed: false,
      shakeProgress: 0,
      bossActive: false,
      bossName: SPARTAN_FLOORS[0].bossName,
      bossHealth: 0,
      bossMaxHealth: SPARTAN_FLOORS[0].bossHp,
      isCrouching: false,
      activePowerUps: {
        dragon_flame: 0,
        lightning_tornado: 0,
        iron_shield_hits: 0,
        golden_tea: 0,
      },
      hint: null,
    };

    const root: Root = createRoot(hudHost);
    let engine: TempleFistEngine | null = null;

    const render = () => {
      root.render(
        React.createElement(SpartanHudOverlay, {
          hud: hudState,
          controlMode,
          onChangeControlMode: (nextMode: ControlMode) => {
            controlMode = nextMode;
            callbacks.onRequestControlModeChange(nextMode);
            render();
          },
          onStart: () => engine?.startGame(),
          onResume: () => engine?.resumeGame(),
          onRestart: () => engine?.restartGame(),
          onSelectFloor: (idx: number) => engine?.selectFloor(idx),
          onNextFloor: () => engine?.nextFloor(),
          onPauseToggle: () => engine?.togglePause(),
          onMoveDir: (dx: number) => engine?.setTouchDir(dx),
          onCrouchChange: (c: boolean) => engine?.setTouchCrouch(c),
          onJumpPress: () => engine?.triggerJump(),
          onPunchPress: () => engine?.triggerPunch(),
          onKickPress: () => engine?.triggerKick(),
        })
      );
    };

    engine = new TempleFistEngine(canvasHost, sound, (nextHud) => {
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
