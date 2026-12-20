import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEffects } from '../games/audio';
import type { MotionInputFrame } from '../games/types';
import { SKY_LEVELS } from './levelData';
import { createGameMaterials, type GameMaterials } from './materials';
import {
  createCageModel,
  createCrystalClusterModel,
  createEnemyModel,
  createGearLandmarkModel,
  createHeavyCrateModel,
  createHeroModel,
  createLumModel,
  createMovingPlatformMesh,
  createMushroomModel,
  createPowerUpCanModel,
  createRuinArch,
  createRuinPillar,
  createTreeModel,
  createWindmillModel,
  type CageRig,
  type EnemyRig,
  type HeroRig,
  type LumRig,
  type MushroomRig,
} from './models';
import type {
  ActivePowerUpTimers,
  ColliderPlatform,
  GamePhase,
  HUDState,
  SkyPowerUpKind,
} from './types';

interface MovingPlatformRuntime {
  collider: ColliderPlatform;
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
  phaseOffset: number;
  prevPos: THREE.Vector3;
}

interface MushroomRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  bounceVelocity: number;
  rig: MushroomRig;
  squashAnim: number;
}

interface LumRuntime {
  id: string;
  rig: LumRig;
  basePos: THREE.Vector3;
  collected: boolean;
  phase: number;
}

interface CageRuntime {
  id: string;
  rig: CageRig;
  pos: THREE.Vector3;
  freed: boolean;
  freeTimer: number;
}

interface CrateRuntime {
  id: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  heavy: boolean;
  broken: boolean;
}

interface PowerUpRuntime {
  id: string;
  kind: SkyPowerUpKind;
  mesh: THREE.Group;
  basePos: THREE.Vector3;
  collected: boolean;
  phase: number;
}

interface EnemyRuntime {
  id: string;
  rig: EnemyRig;
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
  pos: THREE.Vector3;
  dir: number;
  hp: number;
  maxHp: number;
  armored: boolean;
  isBoss: boolean;
  alive: boolean;
  fireCooldown: number;
  telegraphTimer: number;
  hitFlash: number;
  knockVel: THREE.Vector3;
}

interface Projectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
}

interface ShockwaveRingRuntime {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  initialScale: number;
}

const STORAGE_KEY = 'luminwood_cleared_levels_v1';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _dummy = new THREE.Object3D();

function loadClearedLevels(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function saveClearedLevel(levelIdx: number, current: number[]): number[] {
  if (current.includes(levelIdx)) return current;
  const next = [...current, levelIdx].sort((a, b) => a - b);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HUDState) => void;
  private onWebGLError: (msg: string) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private keyLight!: THREE.DirectionalLight;
  private materials!: GameMaterials;
  private skyMat!: THREE.ShaderMaterial;
  private sunDisc!: THREE.Mesh;
  private cloudsInstanced!: THREE.InstancedMesh;
  private firefliesPoints!: THREE.Points;

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;

  public sound = new SoundEffects();

  // Level & Game State
  private levelIndex = 0;
  private clearedLevels: number[] = loadClearedLevels();
  private phase: GamePhase = 'title';
  private lumsCollected = 0;
  private totalLums = 0;
  private cagesFreed = 0;
  private totalCages = 0;
  private health = 5;
  private maxHealth = 5;
  private hintMessage: string | null = null;
  private hintTimer = 0;
  private lastHudPush = 0;

  // Power-Ups (durations in seconds)
  private activePowerUps: ActivePowerUpTimers = {
    heavy_fist: 0,
    rocket_boots: 0,
    turbo_copter: 0,
    shockwave_slam: 0,
  };

  // World Entities
  private platforms: ColliderPlatform[] = [];
  private movingPlatforms: MovingPlatformRuntime[] = [];
  private mushrooms: MushroomRuntime[] = [];
  private lums: LumRuntime[] = [];
  private cages: CageRuntime[] = [];
  private crates: CrateRuntime[] = [];
  private powerUps: PowerUpRuntime[] = [];
  private enemies: EnemyRuntime[] = [];
  private rotatingProps: THREE.Object3D[] = [];
  private projectiles: Projectile[] = [];
  private shockwaveRings: ShockwaveRingRuntime[] = [];
  private particles: Particle[] = [];
  private worldGroup = new THREE.Group();

  // Hero State
  private hero!: HeroRig;
  private heroPos = new THREE.Vector3(0, 0.2, 6.2);
  private heroVel = new THREE.Vector3();
  private heroYaw = Math.PI;
  private safeCheckpoint = new THREE.Vector3(0, 0.3, 6.2);
  private grounded = false;
  private groundedPlatform: ColliderPlatform | null = null;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private isGliding = false;
  private invulnTimer = 0;
  private squashY = 1;
  private squashVel = 0;
  private stridePhase = 0;
  private hairFlare = 0;

  // Telescopic Punch State
  private punchCharging = false;
  private punchChargeTime = 0;
  private punchState: 'idle' | 'extend' | 'retract' = 'idle';
  private punchTimer = 0;
  private punchIsCharged = false;
  private punchOrigin = new THREE.Vector3();
  private punchTarget = new THREE.Vector3();
  private punchCurrentWorld = new THREE.Vector3();
  private punchHitIds = new Set<string>();

  // Kick & Shockwave Slam State
  private kickState: 'idle' | 'roundhouse' | 'divekick' | 'slam' = 'idle';
  private kickTimer = 0;
  private kickHitIds = new Set<string>();

  // Camera State
  private camYaw = 0;
  private camPitch = 0.36;
  private camDist = 9.2;
  private camTarget = new THREE.Vector3(0, 1.4, 6.2);
  private camCurrentPos = new THREE.Vector3(0, 5.0, 15.0);
  private isRightDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private isPointerLocked = false;

  // Input State (Keyboard + Touch Dongle + Camera Motion)
  private keys = new Set<string>();
  private spaceHeld = false;
  private crouchHeld = false;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private motionMoveX = 0;
  private motionMoveZ = 0;
  private motionJumpHeld = false;
  private motionCrouchHeld = false;
  private activeCamTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;
  private resizeObserver: ResizeObserver | null = null;

  // Shared geometries
  private particleGeo = new THREE.IcosahedronGeometry(0.14, 0);
  private splinterGeo = new THREE.BoxGeometry(0.12, 0.45, 0.12);
  private projectileGeo = new THREE.SphereGeometry(0.24, 10, 10);
  private projectileMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HUDState) => void,
    onWebGLError: (msg: string) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onWebGLError = onWebGLError;

    try {
      this.initRendererAndScene();
      this.buildEnvironment();
      this.buildLevel(0);
      this.initHero();
      this.bindEvents();

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.pushHud(true);
      this.startLoop();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize 3D WebGL context.';
      this.onWebGLError(msg);
    }
  }

  private detectSoftwareGl(): boolean {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x6fd8e6, 0.0072);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 260);
    this.camera.position.copy(this.camCurrentPos);

    const hemi = new THREE.HemisphereLight(0x9be7ff, 0x1e5952, 0.95);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff1cf, 2.25);
    this.keyLight.position.set(18, 32, 16);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 95;
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.7);
    rimLight.position.set(-20, 14, -26);
    this.scene.add(rimLight);

    this.materials = createGameMaterials(this.renderer, this.isSoftwareGl);
    this.scene.add(this.worldGroup);
  }

  private buildEnvironment(): void {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x0ea5e9) },
        uHorizon: { value: new THREE.Color(0x7be6ed) },
        uAbyss: { value: new THREE.Color(0x134e4a) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uAbyss;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.65, max(h, 0.0)));
          col = mix(col, uAbyss, smoothstep(0.0, -0.45, min(h, 0.0)));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), this.skyMat);
    this.scene.add(skyDome);

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0.78,
        fog: false,
      })
    );
    this.sunDisc.position.set(55, 68, -95);
    this.sunDisc.lookAt(0, 0, 0);
    this.scene.add(this.sunDisc);

    // Distant floating background islands
    const distantRocks = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      this.materials.cliffRock,
      24
    );
    const distantTops = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1.1, 0.9, 0.35, 8),
      this.materials.grassTop,
      24
    );
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 + 0.2;
      const dist = 56 + (i % 4) * 16;
      const x = Math.cos(angle) * dist;
      const z = -15 + Math.sin(angle) * dist;
      const y = -8 + (i % 5) * 4.5;
      const s = 3.2 + (i % 3) * 1.8;

      _dummy.position.set(x, y, z);
      _dummy.scale.set(s, s * 1.4, s);
      _dummy.rotation.set(0, angle, 0);
      _dummy.updateMatrix();
      distantRocks.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(x, y + s * 1.15, z);
      _dummy.scale.set(s * 0.95, s * 0.95, s * 0.95);
      _dummy.updateMatrix();
      distantTops.setMatrixAt(i, _dummy.matrix);
    }
    distantRocks.computeBoundingSphere();
    distantTops.computeBoundingSphere();
    this.scene.add(distantRocks);
    this.scene.add(distantTops);

    const cloudMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      gradientMap: this.materials.toonGradient,
    });
    this.cloudsInstanced = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      cloudMat,
      36
    );
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const dist = 38 + (i % 6) * 12;
      _dummy.position.set(
        Math.cos(angle) * dist,
        14 + (i % 4) * 5,
        -18 + Math.sin(angle) * dist
      );
      _dummy.scale.set(4.5 + (i % 3) * 1.8, 1.5, 2.8 + (i % 2) * 1.2);
      _dummy.rotation.set(0, angle, 0);
      _dummy.updateMatrix();
      this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.cloudsInstanced.computeBoundingSphere();
    this.scene.add(this.cloudsInstanced);

    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 75;
      positions[i * 3 + 1] = Math.random() * 20 - 3;
      positions[i * 3 + 2] = -15 + (Math.random() - 0.5) * 75;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
    });
    this.firefliesPoints = new THREE.Points(pGeo, pMat);
    this.scene.add(this.firefliesPoints);
  }

  private buildLevel(idx: number): void {
    const levelDef = SKY_LEVELS[THREE.MathUtils.clamp(idx, 0, SKY_LEVELS.length - 1)];
    this.levelIndex = levelDef.index - 1;

    // Update level atmosphere colors
    this.skyMat.uniforms.uZenith.value.setHex(levelDef.skyZenith);
    this.skyMat.uniforms.uHorizon.value.setHex(levelDef.skyHorizon);
    this.skyMat.uniforms.uAbyss.value.setHex(levelDef.skyAbyss);
    (this.scene.fog as THREE.FogExp2).color.setHex(levelDef.fogColor);
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(levelDef.sunColor);

    this.worldGroup.clear();
    this.platforms = [];
    this.movingPlatforms = [];
    this.mushrooms = [];
    this.lums = [];
    this.cages = [];
    this.crates = [];
    this.powerUps = [];
    this.enemies = [];
    this.rotatingProps = [];
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];
    this.shockwaveRings.forEach((r) => this.scene.remove(r.mesh));
    this.shockwaveRings = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];

    // 1. Static Platforms
    for (const def of levelDef.staticPlatforms) {
      const [x, y, z] = def.position;
      const topCapH = 0.45;
      const bodyH = Math.max(0.5, def.thickness - topCapH);

      const islandGroup = new THREE.Group();
      islandGroup.position.set(x, y, z);

      const topMat =
        def.variant === 'grass'
          ? this.materials.grassTop
          : def.variant === 'ruin'
          ? this.materials.mossyStone
          : this.materials.ruinStone;

      if (def.shape === 'cylinder') {
        const r = def.radius ?? 4;
        const topMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r * 1.02, topCapH, 24),
          topMat
        );
        topMesh.position.y = -topCapH / 2;
        topMesh.receiveShadow = true;
        topMesh.castShadow = true;
        islandGroup.add(topMesh);

        const underBody = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.96, r * 0.34, bodyH, 14),
          this.materials.cliffRock
        );
        underBody.position.y = -topCapH - bodyH / 2;
        underBody.castShadow = true;
        underBody.receiveShadow = true;
        islandGroup.add(underBody);

        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(r * 0.34, r * 0.55, 8),
          this.materials.cliffRock
        );
        spire.rotation.x = Math.PI;
        spire.position.y = -def.thickness - r * 0.25;
        islandGroup.add(spire);

        this.platforms.push({
          id: def.id,
          shape: 'cylinder',
          x,
          topY: y,
          bottomY: y - def.thickness,
          z,
          radius: r,
          halfW: r,
          halfD: r,
          isMoving: false,
          deltaX: 0,
          deltaY: 0,
          deltaZ: 0,
        });
      } else {
        const w = def.width ?? 4;
        const d = def.depth ?? 4;

        const topMesh = new THREE.Mesh(new THREE.BoxGeometry(w, topCapH, d), topMat);
        topMesh.position.y = -topCapH / 2;
        topMesh.receiveShadow = true;
        topMesh.castShadow = true;
        islandGroup.add(topMesh);

        const underBody = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.92, bodyH, d * 0.92),
          this.materials.cliffRock
        );
        underBody.position.y = -topCapH - bodyH / 2;
        underBody.castShadow = true;
        underBody.receiveShadow = true;
        islandGroup.add(underBody);

        this.platforms.push({
          id: def.id,
          shape: 'box',
          x,
          topY: y,
          bottomY: y - def.thickness,
          z,
          radius: Math.max(w, d) * 0.5,
          halfW: w * 0.5,
          halfD: d * 0.5,
          isMoving: false,
          deltaX: 0,
          deltaY: 0,
          deltaZ: 0,
        });
      }

      this.worldGroup.add(islandGroup);
    }

    // 2. Moving Platforms
    for (const def of levelDef.movingPlatforms) {
      const mesh = createMovingPlatformMesh(
        this.materials,
        def.width,
        def.depth,
        def.thickness
      );
      const start = new THREE.Vector3(...def.start);
      const end = new THREE.Vector3(...def.end);
      mesh.position.copy(start);
      this.worldGroup.add(mesh);

      const collider: ColliderPlatform = {
        id: def.id,
        shape: 'box',
        x: start.x,
        topY: start.y,
        bottomY: start.y - def.thickness,
        z: start.z,
        radius: Math.max(def.width, def.depth) * 0.5,
        halfW: def.width * 0.5,
        halfD: def.depth * 0.5,
        isMoving: true,
        deltaX: 0,
        deltaY: 0,
        deltaZ: 0,
        mesh,
      };
      this.platforms.push(collider);
      this.movingPlatforms.push({
        collider,
        mesh,
        start,
        end,
        speed: def.speed,
        phaseOffset: def.phaseOffset ?? 0,
        prevPos: start.clone(),
      });
    }

    // 3. Bouncy Mushrooms
    for (const def of levelDef.mushrooms) {
      const rig = createMushroomModel(this.materials, def.radius, def.height, def.capColor);
      rig.root.position.set(...def.position);
      this.worldGroup.add(rig.root);
      this.mushrooms.push({
        id: def.id,
        x: def.position[0],
        y: def.position[1],
        z: def.position[2],
        radius: def.radius,
        height: def.height,
        bounceVelocity: def.bounceVelocity,
        rig,
        squashAnim: 0,
      });
    }

    // 4. Waterfalls / Lavafalls
    for (const def of levelDef.waterfalls) {
      const wfGroup = new THREE.Group();
      wfGroup.position.set(def.position[0], def.position[1], def.position[2]);
      wfGroup.rotation.y = def.rotationY;

      const mat = def.isLava ? this.materials.lavaShader : this.materials.waterfallShader;
      const sheetGeo = new THREE.PlaneGeometry(def.width, def.height, 8, 16);
      const sheet = new THREE.Mesh(sheetGeo, mat);
      sheet.position.set(0, -def.height / 2, 0);
      wfGroup.add(sheet);

      const lip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, def.width, 10, 1, false, 0, Math.PI),
        mat
      );
      lip.rotation.z = Math.PI / 2;
      lip.position.set(0, 0, -0.15);
      wfGroup.add(lip);

      if (def.hasPool && def.poolRadius) {
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(def.poolRadius, 24),
          this.materials.waterPoolShader
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(0, -def.height + 0.06, 0.8);
        wfGroup.add(pool);
      }

      this.worldGroup.add(wfGroup);
    }

    // 5. Ruins, Windmills, Gears, Crystals, Trees
    levelDef.props.forEach((prop, pIdx) => {
      let obj: THREE.Group;
      if (prop.type === 'arch') obj = createRuinArch(this.materials);
      else if (prop.type === 'pillar') obj = createRuinPillar(this.materials);
      else if (prop.type === 'windmill') {
        obj = createWindmillModel(this.materials);
        const rotor = obj.getObjectByName('windmill-rotor');
        if (rotor) this.rotatingProps.push(rotor);
      } else if (prop.type === 'gear') {
        obj = createGearLandmarkModel(this.materials);
        this.rotatingProps.push(obj.children[0]);
      } else if (prop.type === 'crystal') obj = createCrystalClusterModel(this.materials);
      else obj = createTreeModel(this.materials, pIdx);

      obj.position.set(...prop.position);
      obj.rotation.y = prop.rotationY ?? 0;
      obj.scale.setScalar(prop.scale ?? 1);
      this.worldGroup.add(obj);
    });

    // 6. Glowing Yellow Lums
    levelDef.lums.forEach((def, lIdx) => {
      const rig = createLumModel(this.materials);
      rig.root.position.set(...def.position);
      this.worldGroup.add(rig.root);
      this.lums.push({
        id: def.id,
        rig,
        basePos: new THREE.Vector3(...def.position),
        collected: false,
        phase: lIdx * 0.7,
      });
    });
    this.totalLums = this.lums.length;
    this.lumsCollected = 0;

    // 7. Wooden Cages
    for (const def of levelDef.cages) {
      const rig = createCageModel(this.materials, def.creatureColor);
      rig.root.position.set(...def.position);
      this.worldGroup.add(rig.root);
      this.cages.push({
        id: def.id,
        rig,
        pos: new THREE.Vector3(...def.position),
        freed: false,
        freeTimer: 0,
      });
    }
    this.totalCages = this.cages.length;
    this.cagesFreed = 0;

    // 8. Heavy Crates
    for (const def of levelDef.crates) {
      const mesh = createHeavyCrateModel(this.materials, !!def.heavy);
      mesh.position.set(...def.position);
      this.worldGroup.add(mesh);
      this.crates.push({
        id: def.id,
        mesh,
        pos: new THREE.Vector3(...def.position),
        heavy: !!def.heavy,
        broken: false,
      });
    }

    // 9. Power-Up Cans / Orbs
    levelDef.powerUps.forEach((def, puIdx) => {
      const mesh = createPowerUpCanModel(def.kind);
      mesh.position.set(...def.position);
      this.worldGroup.add(mesh);
      this.powerUps.push({
        id: def.id,
        kind: def.kind,
        mesh,
        basePos: new THREE.Vector3(...def.position),
        collected: false,
        phase: puIdx * 1.3,
      });
    });

    // 10. Enemies & Boss
    for (const def of levelDef.enemies) {
      const rig = createEnemyModel(this.materials, !!def.armored, !!def.isBoss);
      const start = new THREE.Vector3(...def.patrolStart);
      const end = new THREE.Vector3(...def.patrolEnd);
      rig.root.position.copy(start);
      this.worldGroup.add(rig.root);
      const maxHp = def.isBoss ? 10 : def.armored ? 3 : 2;
      this.enemies.push({
        id: def.id,
        rig,
        start,
        end,
        speed: def.speed,
        pos: start.clone(),
        dir: 1,
        hp: maxHp,
        maxHp,
        armored: !!def.armored,
        isBoss: !!def.isBoss,
        alive: true,
        fireCooldown: def.isBoss ? 1.1 : 1.6,
        telegraphTimer: 0,
        hitFlash: 0,
        knockVel: new THREE.Vector3(),
      });
    }
  }

  private initHero(): void {
    this.hero = createHeroModel(this.materials);
    this.hero.root.position.copy(this.heroPos);
    this.scene.add(this.hero.root);
  }

  public selectLevel(index: number, fromTouch = false): void {
    this.levelIndex = THREE.MathUtils.clamp(index, 0, SKY_LEVELS.length - 1);
    this.restartGame(fromTouch);
  }

  public nextLevel(fromTouch = false): void {
    const nextIdx = (this.levelIndex + 1) % SKY_LEVELS.length;
    this.selectLevel(nextIdx, fromTouch);
  }

  public startGame(fromTouch = false): void {
    this.sound.unlock();
    if (this.phase === 'title' || this.phase === 'paused') {
      this.phase = 'playing';
      const lvl = SKY_LEVELS[this.levelIndex];
      this.showHint(
        `${lvl.index}. ${lvl.name} — Hold Jump to Glide · K/Kick Button for Roundhouse & Dive-Kick!`,
        5.0
      );
      if (!fromTouch && !('ontouchstart' in window)) {
        this.requestLockSafe();
      }
      this.pushHud(true);
    }
  }

  public restartGame(fromTouch = false): void {
    this.sound.unlock();
    const lvl = SKY_LEVELS[this.levelIndex];
    this.health = this.maxHealth;
    this.heroPos.set(...lvl.spawnPos);
    this.heroVel.set(0, 0, 0);
    this.heroYaw = Math.PI;
    this.safeCheckpoint.set(...lvl.spawnPos);
    this.camYaw = 0;
    this.camPitch = 0.36;
    this.punchState = 'idle';
    this.punchCharging = false;
    this.punchChargeTime = 0;
    this.kickState = 'idle';
    this.kickTimer = 0;
    this.invulnTimer = 0;
    this.isGliding = false;
    this.spaceHeld = false;
    this.crouchHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.activeCamTouchId = null;
    this.activePowerUps = {
      heavy_fist: 0,
      rocket_boots: 0,
      turbo_copter: 0,
      shockwave_slam: 0,
    };
    this.buildLevel(this.levelIndex);
    this.phase = 'playing';
    this.showHint(
      lvl.bossName
        ? `Stage 10: Break all Cages & defeat ${lvl.bossName}!`
        : `Stage ${lvl.index}: ${lvl.name} — Collect Lums & shatter Cages!`,
      4.5
    );
    if (!fromTouch && !('ontouchstart' in window)) {
      this.requestLockSafe();
    }
    this.pushHud(true);
  }

  public resumeGame(fromTouch = false): void {
    this.sound.unlock();
    if (this.phase === 'paused') {
      this.phase = 'playing';
      if (!fromTouch && !('ontouchstart' in window)) {
        this.requestLockSafe();
      }
      this.pushHud(true);
    }
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.spaceHeld = false;
      this.punchCharging = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.activeCamTouchId = null;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.pushHud(true);
    } else if (this.phase === 'paused') {
      this.resumeGame();
    }
  }

  public toggleSound(): void {
    this.sound.setEnabled(!this.sound.isEnabled());
    this.pushHud(true);
  }

  public setSoundEnabled(enabled: boolean): void {
    this.sound.setEnabled(enabled);
    this.pushHud(true);
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setTouchJump(pressed: boolean): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (pressed) {
      if (!this.spaceHeld) {
        this.jumpBufferTimer = 0.14;
      }
      this.spaceHeld = true;
    } else {
      this.spaceHeld = false;
    }
  }

  public setTouchPunch(pressed: boolean): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (pressed) {
      this.beginPunchCharge();
    } else {
      this.releasePunch();
    }
  }

  public setTouchKick(pressed: boolean): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (pressed) {
      this.triggerKick();
    }
  }

  public applyMotionInput(frame: MotionInputFrame): void {
    if (!frame.active || this.phase !== 'playing') return;
    this.motionMoveX = frame.moveX;
    this.motionMoveZ = frame.moveY;
    this.motionCrouchHeld = frame.crouchHeld;

    if (frame.jumpHeld && !this.motionJumpHeld) {
      this.jumpBufferTimer = 0.15;
    }
    this.motionJumpHeld = frame.jumpHeld;

    if (frame.punchTriggered) {
      this.launchPunch(this.activePowerUps.heavy_fist > 0);
    }
    if (frame.kickTriggered) {
      this.triggerKick();
    }
  }

  private requestLockSafe(): void {
    try {
      const p = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Ignore pointer lock rejection
        });
      }
    } catch {
      // Ignore
    }
  }

  private showHint(msg: string, duration = 3.2): void {
    this.hintMessage = msg;
    this.hintTimer = duration;
    this.pushHud(true);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.handleTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', this.handleTouchEnd, { passive: false });
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    canvas.removeEventListener('touchstart', this.handleTouchStart);
    canvas.removeEventListener('touchmove', this.handleTouchMove);
    canvas.removeEventListener('touchend', this.handleTouchEnd);
    canvas.removeEventListener('touchcancel', this.handleTouchEnd);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.onWebGLError('WebGL graphics context was interrupted. Please reload to continue.');
  };

  private handleResize = (): void => {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleTouchStart = (e: TouchEvent): void => {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (this.activeCamTouchId === null && e.changedTouches.length > 0) {
      const touch = e.changedTouches[0];
      this.activeCamTouchId = touch.identifier;
      this.lastTouchX = touch.clientX;
      this.lastTouchY = touch.clientY;
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.phase !== 'playing' || this.activeCamTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === this.activeCamTouchId) {
        e.preventDefault();
        const dx = touch.clientX - this.lastTouchX;
        const dy = touch.clientY - this.lastTouchY;
        this.lastTouchX = touch.clientX;
        this.lastTouchY = touch.clientY;
        this.camYaw -= dx * 0.0062;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0048, 0.08, 1.08);
        break;
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (this.activeCamTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.activeCamTouchId) {
        this.activeCamTouchId = null;
        break;
      }
    }
  };

  private handlePointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.pushHud(true);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.005, 5.5, 14.5);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.sound.unlock();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (this.phase !== 'playing') return;

    this.keys.add(e.code);

    if (e.code === 'Space' && !e.repeat) {
      this.spaceHeld = true;
      this.jumpBufferTimer = 0.14;
    }
    if ((e.code === 'KeyC' || e.code === 'ControlLeft') && !e.repeat) {
      this.crouchHeld = true;
    }
    if (e.code === 'KeyE' && !e.repeat) {
      this.beginPunchCharge();
    }
    if ((e.code === 'KeyK' || e.code === 'KeyF') && !e.repeat) {
      this.triggerKick();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space') this.spaceHeld = false;
    if (e.code === 'KeyC' || e.code === 'ControlLeft') this.crouchHeld = false;
    if (e.code === 'KeyE') this.releasePunch();
  };

  private handleMouseDown = (e: MouseEvent): void => {
    this.sound.unlock();
    if (this.phase !== 'playing') return;

    if (e.button === 0) {
      if (!this.isPointerLocked) {
        this.requestLockSafe();
      }
      this.beginPunchCharge();
    } else if (e.button === 2) {
      this.isRightDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.releasePunch();
    } else if (e.button === 2) {
      this.isRightDragging = false;
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    if (this.isPointerLocked) {
      this.camYaw -= e.movementX * 0.0028;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.0024, 0.08, 1.08);
    } else if (this.isRightDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0055;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.08, 1.08);
    }
  };

  private beginPunchCharge(): void {
    if (this.punchState !== 'idle') return;
    this.punchCharging = true;
    this.punchChargeTime = 0;
  }

  private releasePunch(): void {
    if (!this.punchCharging) return;
    this.punchCharging = false;
    const isCharged = this.punchChargeTime >= 0.42 || this.activePowerUps.heavy_fist > 0;
    this.punchChargeTime = 0;
    this.launchPunch(isCharged);
  }

  private launchPunch(isCharged: boolean): void {
    if (this.punchState !== 'idle') return;
    this.punchState = 'extend';
    this.punchTimer = 0;
    this.punchIsCharged = isCharged || this.activePowerUps.heavy_fist > 0;
    this.punchHitIds.clear();

    this.punchOrigin.set(
      this.heroPos.x + Math.cos(this.heroYaw) * 0.45,
      this.heroPos.y + 0.96,
      this.heroPos.z - Math.sin(this.heroYaw) * 0.45
    );

    const fwdX = Math.sin(this.heroYaw);
    const fwdZ = Math.cos(this.heroYaw);
    let aimX = fwdX;
    let aimZ = fwdZ;
    let aimY = 0;

    const maxReach = this.punchIsCharged ? 8.2 : 5.4;
    let bestScore = Infinity;

    const considerTarget = (tx: number, ty: number, tz: number) => {
      const dx = tx - this.heroPos.x;
      const dz = tz - this.heroPos.z;
      const horiz = Math.hypot(dx, dz);
      if (horiz > maxReach + 1.2 || horiz < 0.3) return;
      const dot = (dx * fwdX + dz * fwdZ) / horiz;
      if (dot > 0.72 && horiz < bestScore) {
        bestScore = horiz;
        aimX = dx / horiz;
        aimZ = dz / horiz;
        aimY = THREE.MathUtils.clamp((ty - (this.heroPos.y + 0.9)) / horiz, -0.35, 0.35);
      }
    };

    for (const cage of this.cages) {
      if (!cage.freed) considerTarget(cage.pos.x, cage.pos.y + 0.9, cage.pos.z);
    }
    for (const crate of this.crates) {
      if (!crate.broken) considerTarget(crate.pos.x, crate.pos.y + 0.7, crate.pos.z);
    }
    for (const enemy of this.enemies) {
      if (enemy.alive) considerTarget(enemy.pos.x, enemy.pos.y + 0.9, enemy.pos.z);
    }

    this.punchTarget.set(
      this.heroPos.x + aimX * maxReach,
      this.heroPos.y + 0.96 + aimY * maxReach,
      this.heroPos.z + aimZ * maxReach
    );
    this.punchCurrentWorld.copy(this.punchOrigin);
    this.sound.playPunch(this.punchIsCharged);
  }

  private triggerKick(): void {
    if (this.kickState !== 'idle') return;
    this.kickHitIds.clear();
    this.kickTimer = 0;

    const crouchingNow = this.crouchHeld || this.motionCrouchHeld;

    if (!this.grounded && (crouchingNow || this.activePowerUps.shockwave_slam > 0)) {
      this.kickState = 'slam';
      this.heroVel.y = -24;
      this.isGliding = false;
      this.sound.playKick(true);
      return;
    }

    if (!this.grounded) {
      this.kickState = 'divekick';
      const boost = this.activePowerUps.rocket_boots > 0 ? 18.5 : 13.5;
      this.heroVel.x = Math.sin(this.heroYaw) * boost;
      this.heroVel.z = Math.cos(this.heroYaw) * boost;
      this.heroVel.y = -3.5;
      this.isGliding = false;
      this.sound.playKick(true);
    } else {
      this.kickState = 'roundhouse';
      const dash = this.activePowerUps.rocket_boots > 0 ? 11.5 : 6.0;
      this.heroVel.x = Math.sin(this.heroYaw) * dash;
      this.heroVel.z = Math.cos(this.heroYaw) * dash;
      this.sound.playKick(false);
    }
  }

  private triggerShockwaveImpact(): void {
    const hasPower = this.activePowerUps.shockwave_slam > 0;
    const radius = hasPower ? 6.8 : 4.6;
    this.sound.playCageBreak();

    // Expanding shockwave ring mesh
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.16, 8, 28),
      new THREE.MeshBasicMaterial({
        color: hasPower ? 0xe879f9 : 0xfef08a,
        transparent: true,
        opacity: 0.9,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(this.heroPos.x, this.heroPos.y + 0.18, this.heroPos.z);
    this.scene.add(ring);
    this.shockwaveRings.push({
      mesh: ring,
      life: 0.45,
      maxLife: 0.45,
      maxScale: radius * 1.15,
    });
    this.spawnBurst(this.heroPos, hasPower ? 0xe879f9 : 0xfde047, 18, 7.5);

    // Damage / shatter everything inside shockwave radius
    for (const cage of this.cages) {
      if (!cage.freed && cage.pos.distanceTo(this.heroPos) <= radius) {
        this.breakCage(cage);
      }
    }
    for (const crate of this.crates) {
      if (!crate.broken && crate.pos.distanceTo(this.heroPos) <= radius) {
        this.breakCrate(crate);
      }
    }
    for (const enemy of this.enemies) {
      if (enemy.alive && enemy.pos.distanceTo(this.heroPos) <= radius) {
        this.hitEnemy(enemy, true);
      }
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      this.updateWorldAnimations(dt);
      if (this.phase === 'playing') {
        this.updatePowerUpTimers(dt);
        this.updateHero(dt);
        this.updatePunch(dt);
        this.updateKick(dt);
        this.updateEnemies(dt);
        this.updateProjectiles(dt);
        this.updateCollectiblesAndCages(dt);
        this.updateCamera(dt);
      } else if (this.phase === 'title') {
        this.updateTitleCamera(dt);
      }
      this.updateShockwaveRings(dt);
      this.updateParticles(dt);

      if (this.hintTimer > 0) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) {
          this.hintMessage = null;
          this.pushHud(true);
        }
      }

      this.pushHud(false);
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
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePowerUpTimers(dt: number): void {
    const keys: SkyPowerUpKind[] = [
      'heavy_fist',
      'rocket_boots',
      'turbo_copter',
      'shockwave_slam',
    ];
    for (const k of keys) {
      if (this.activePowerUps[k] > 0) {
        this.activePowerUps[k] = Math.max(0, this.activePowerUps[k] - dt);
      }
    }
    const heavyActive = this.activePowerUps.heavy_fist > 0;
    this.hero.leftFistMetal.visible = heavyActive;
    this.hero.rightFistMetal.visible = heavyActive;

    const bootsActive = this.activePowerUps.rocket_boots > 0;
    this.hero.leftBootFlame.visible = bootsActive;
    this.hero.rightBootFlame.visible = bootsActive;
  }

  private updateWorldAnimations(dt: number): void {
    this.materials.waterfallShader.uniforms.uTime.value = this.elapsed;
    this.materials.lavaShader.uniforms.uTime.value = this.elapsed;
    this.materials.waterPoolShader.uniforms.uTime.value = this.elapsed;

    for (const prop of this.rotatingProps) {
      prop.rotation.z += dt * 1.4;
    }

    for (const mp of this.movingPlatforms) {
      const t = (Math.sin(this.elapsed * mp.speed + mp.phaseOffset) + 1) * 0.5;
      const smoothT = t * t * (3 - 2 * t);
      _v1.lerpVectors(mp.start, mp.end, smoothT);

      mp.collider.deltaX = _v1.x - mp.prevPos.x;
      mp.collider.deltaY = _v1.y - mp.prevPos.y;
      mp.collider.deltaZ = _v1.z - mp.prevPos.z;
      mp.prevPos.copy(_v1);

      mp.mesh.position.copy(_v1);
      mp.collider.x = _v1.x;
      mp.collider.topY = _v1.y;
      mp.collider.bottomY = _v1.y - 0.75;
      mp.collider.z = _v1.z;
    }

    for (const m of this.mushrooms) {
      if (m.squashAnim > 0) {
        m.squashAnim = Math.max(0, m.squashAnim - dt * 3.8);
        const s = 1 + Math.sin(m.squashAnim * Math.PI * 3) * 0.34 * m.squashAnim;
        m.rig.capGroup.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      } else {
        m.rig.capGroup.scale.set(1, 1, 1);
      }
    }

    for (let i = 0; i < 36; i++) {
      this.cloudsInstanced.getMatrixAt(i, _mat4);
      _mat4.decompose(_v1, _dummy.quaternion, _v2);
      const angle = Math.atan2(_v1.z + 18, _v1.x) + dt * 0.015;
      const dist = Math.hypot(_v1.x, _v1.z + 18);
      _dummy.position.set(Math.cos(angle) * dist, _v1.y, -18 + Math.sin(angle) * dist);
      _dummy.scale.copy(_v2);
      _dummy.rotation.set(0, angle, 0);
      _dummy.updateMatrix();
      this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.cloudsInstanced.instanceMatrix.needsUpdate = true;

    this.firefliesPoints.rotation.y = this.elapsed * 0.03;

    for (const lum of this.lums) {
      if (lum.collected) continue;
      lum.rig.root.position.y = lum.basePos.y + Math.sin(this.elapsed * 3.2 + lum.phase) * 0.22;
      lum.rig.root.rotation.y = this.elapsed * 1.8 + lum.phase;
      const flap = Math.sin(this.elapsed * 16 + lum.phase) * 0.55;
      lum.rig.wingL.rotation.z = flap;
      lum.rig.wingR.rotation.z = -flap;
    }

    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      pu.mesh.position.y = pu.basePos.y + Math.sin(this.elapsed * 3.0 + pu.phase) * 0.25;
      pu.mesh.rotation.y = this.elapsed * 2.2;
    }

    for (const cage of this.cages) {
      if (!cage.freed) {
        cage.rig.creature.position.y = 0.52 + Math.abs(Math.sin(this.elapsed * 4.2)) * 0.24;
        cage.rig.creature.rotation.y = Math.sin(this.elapsed * 2.1) * 0.45;
      } else if (cage.freeTimer < 2.5) {
        cage.freeTimer += dt;
        cage.rig.creature.position.y += dt * 4.5;
        cage.rig.creature.rotation.y += dt * 7.5;
        const scale = Math.max(0.01, 1 - cage.freeTimer / 2.5);
        cage.rig.creature.scale.setScalar(scale);
        if (cage.freeTimer >= 2.5) {
          cage.rig.creature.visible = false;
        }
      }
    }
  }

  private updateTitleCamera(dt: number): void {
    const orbitAngle = this.elapsed * 0.16;
    const targetX = Math.sin(orbitAngle) * 16;
    const targetZ = 14 + Math.cos(orbitAngle) * 14;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 3, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 10.5, 3, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 3, dt);
    this.camera.lookAt(0, 3.5, -14);

    this.hero.torsoGroup.position.y = 0.92 + Math.sin(this.elapsed * 3.0) * 0.05;
    this.hero.leftHand.position.y = 0.95 + Math.sin(this.elapsed * 3.2 + 0.5) * 0.06;
    this.hero.rightHand.position.y = 0.95 + Math.sin(this.elapsed * 3.2 + 1.2) * 0.06;
    this.hero.hairPropeller.rotation.y += dt * 1.4;
  }

  private updateHero(dt: number): void {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.grounded && this.groundedPlatform?.isMoving) {
      this.heroPos.x += this.groundedPlatform.deltaX;
      this.heroPos.y += this.groundedPlatform.deltaY;
      this.heroPos.z += this.groundedPlatform.deltaZ;
    }

    let inX = this.touchMoveX + this.motionMoveX;
    let inZ = this.touchMoveZ + this.motionMoveZ;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;

    if (this.keys.has('KeyQ')) this.camYaw += dt * 2.2;

    const rawMag = Math.hypot(inX, inZ);
    const hasInput = rawMag > 0.08;
    const inputStrength = Math.min(1, rawMag);
    let moveDirX = 0;
    let moveDirZ = 0;

    if (hasInput) {
      inX /= rawMag;
      inZ /= rawMag;
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      moveDirX = inX * cos + inZ * sin;
      moveDirZ = -inX * sin + inZ * cos;

      const desiredYaw = Math.atan2(moveDirX, moveDirZ);
      let diff = desiredYaw - this.heroYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heroYaw += diff * (1 - Math.exp(-14 * dt));

      if (
        !this.isPointerLocked &&
        !this.isRightDragging &&
        this.activeCamTouchId === null &&
        Math.abs(inX) > 0.25
      ) {
        this.camYaw -= inX * dt * 0.65;
      }
    }

    const bootsBonus = this.activePowerUps.rocket_boots > 0 ? 1.24 : 1.0;
    const maxSpeed = (this.isGliding ? 9.6 : 10.6) * bootsBonus * (hasInput ? inputStrength : 1);
    const accel = this.grounded ? 16 : 8.5;

    if (this.kickState !== 'divekick') {
      this.heroVel.x = THREE.MathUtils.damp(this.heroVel.x, moveDirX * maxSpeed, accel, dt);
      this.heroVel.z = THREE.MathUtils.damp(this.heroVel.z, moveDirZ * maxSpeed, accel, dt);
    }

    if (this.grounded) {
      this.coyoteTimer = 0.14;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.heroVel.y = 12.8;
      this.grounded = false;
      this.groundedPlatform = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashY = 1.28;
      this.sound.playJump();
      this.spawnBurst(this.heroPos, 0xe2e8f0, 6, 3.2);
    }

    const holdingJump = this.spaceHeld || this.motionJumpHeld;
    const shouldGlide =
      !this.grounded && holdingJump && this.kickState !== 'slam' && this.heroVel.y < 1.8;
    this.isGliding = shouldGlide;

    if (this.isGliding) {
      const targetGlideVy = this.activePowerUps.turbo_copter > 0 ? 1.8 : -2.2;
      this.heroVel.y = THREE.MathUtils.damp(this.heroVel.y, targetGlideVy, 10, dt);
      this.sound.playGlidePulse(performance.now());
      if (Math.random() < dt * 14) {
        this.spawnBurst(
          _v1.set(this.heroPos.x, this.heroPos.y + 1.85, this.heroPos.z),
          this.activePowerUps.turbo_copter > 0 ? 0x22d3ee : 0xfef08a,
          1,
          1.8
        );
      }
    } else {
      this.heroVel.y -= 28.0 * dt;
      this.heroVel.y = Math.max(this.heroVel.y, -28);
    }

    const prevY = this.heroPos.y;
    this.heroPos.x += this.heroVel.x * dt;
    this.heroPos.y += this.heroVel.y * dt;
    this.heroPos.z += this.heroVel.z * dt;

    const wasAirborneSlamming = this.kickState === 'slam' && !this.grounded;
    this.resolvePlatformCollisions(prevY);

    if (wasAirborneSlamming && this.grounded) {
      this.kickState = 'idle';
      this.triggerShockwaveImpact();
    }

    // Bouncy Mushroom Collision
    for (const m of this.mushrooms) {
      const dx = this.heroPos.x - m.x;
      const dz = this.heroPos.z - m.z;
      const dist = Math.hypot(dx, dz);
      const capTop = m.y + m.height;
      if (
        dist < m.radius + 0.35 &&
        this.heroPos.y >= m.y + 0.3 &&
        this.heroPos.y <= capTop + 0.45 &&
        this.heroVel.y <= 3.5
      ) {
        this.heroPos.y = capTop + 0.15;
        this.heroVel.y = m.bounceVelocity;
        this.grounded = false;
        this.groundedPlatform = null;
        this.isGliding = false;
        this.kickState = 'idle';
        m.squashAnim = 1.0;
        this.squashY = 1.35;
        this.sound.playMushroomBounce();
        this.spawnBurst(_v1.set(m.x, capTop, m.z), 0xfde047, 10, 5.2);
      }
    }

    if (this.heroPos.y < -14) {
      this.damageHero(1, true);
    }

    this.animateHeroRig(dt, hasInput);
  }

  private resolvePlatformCollisions(prevY: number): void {
    const heroR = 0.42;
    let landed: ColliderPlatform | null = null;
    let bestTop = -Infinity;
    let nearestBelowDist = 25;

    for (const p of this.platforms) {
      let insideHoriz = false;
      if (p.shape === 'cylinder') {
        const dx = this.heroPos.x - p.x;
        const dz = this.heroPos.z - p.z;
        insideHoriz = Math.hypot(dx, dz) <= p.radius + heroR * 0.65;
      } else {
        insideHoriz =
          Math.abs(this.heroPos.x - p.x) <= p.halfW + heroR * 0.65 &&
          Math.abs(this.heroPos.z - p.z) <= p.halfD + heroR * 0.65;
      }

      if (!insideHoriz) continue;

      if (this.heroPos.y >= p.topY - 0.1) {
        const dist = this.heroPos.y - p.topY;
        if (dist < nearestBelowDist) nearestBelowDist = dist;
      }

      if (
        this.heroVel.y <= 0.5 &&
        prevY >= p.topY - 0.35 &&
        this.heroPos.y <= p.topY + 0.16 &&
        p.topY > bestTop
      ) {
        bestTop = p.topY;
        landed = p;
      } else if (this.heroPos.y < p.topY - 0.35 && this.heroPos.y > p.bottomY - 1.4) {
        if (p.shape === 'cylinder') {
          const dx = this.heroPos.x - p.x;
          const dz = this.heroPos.z - p.z;
          const d = Math.hypot(dx, dz) || 0.001;
          const minR = p.radius + heroR;
          if (d < minR) {
            this.heroPos.x = p.x + (dx / d) * minR;
            this.heroPos.z = p.z + (dz / d) * minR;
          }
        } else {
          const ox = p.halfW + heroR - Math.abs(this.heroPos.x - p.x);
          const oz = p.halfD + heroR - Math.abs(this.heroPos.z - p.z);
          if (ox > 0 && oz > 0) {
            if (ox < oz) {
              this.heroPos.x += this.heroPos.x > p.x ? ox : -ox;
            } else {
              this.heroPos.z += this.heroPos.z > p.z ? oz : -oz;
            }
          }
        }
      }
    }

    if (landed) {
      if (!this.grounded && this.heroVel.y < -6) {
        this.squashY = 0.76;
      }
      this.heroPos.y = bestTop;
      this.heroVel.y = 0;
      this.grounded = true;
      this.groundedPlatform = landed;
      this.isGliding = false;
      if (this.kickState === 'divekick') this.kickState = 'idle';
      if (!landed.isMoving) {
        this.safeCheckpoint.set(this.heroPos.x, bestTop + 0.3, this.heroPos.z);
      }
      nearestBelowDist = 0;
    } else {
      this.grounded = false;
      this.groundedPlatform = null;
    }

    this.hero.contactShadow.position.y = -nearestBelowDist + 0.04;
    const shadowScale = Math.max(0.3, 1 - nearestBelowDist * 0.07);
    this.hero.contactShadow.scale.setScalar(shadowScale);
    (this.hero.contactShadow.material as THREE.MeshBasicMaterial).opacity =
      0.62 * Math.max(0.1, 1 - nearestBelowDist * 0.09);
  }

  private animateHeroRig(dt: number, hasInput: boolean): void {
    this.hero.root.position.copy(this.heroPos);

    // Extra visual spin during roundhouse kick
    const kickSpin =
      this.kickState === 'roundhouse' ? (this.kickTimer / 0.28) * Math.PI * 2 : 0;
    this.hero.visual.rotation.y = this.heroYaw + kickSpin;

    if (this.invulnTimer > 0) {
      this.hero.visual.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.hero.visual.visible = true;
    }

    const springForce = (1 - this.squashY) * 140 - this.squashVel * 14;
    this.squashVel += springForce * dt;
    this.squashY += this.squashVel * dt;
    const xzScale = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.hero.visual.scale.set(xzScale, this.squashY, xzScale);

    const horizSpeed = Math.hypot(this.heroVel.x, this.heroVel.z);
    if (this.kickState === 'roundhouse') {
      const ext = Math.sin((this.kickTimer / 0.28) * Math.PI);
      const dist = (this.activePowerUps.rocket_boots > 0 ? 1.85 : 1.05) * ext;
      this.hero.rightFoot.position.set(0.24, 0.55, 0.25 + dist);
      this.hero.rightFoot.rotation.x = -0.8;
    } else if (this.kickState === 'divekick') {
      const dist = this.activePowerUps.rocket_boots > 0 ? 1.45 : 0.95;
      this.hero.rightFoot.position.set(0.24, 0.3, dist);
      this.hero.rightFoot.rotation.x = -0.6;
      this.hero.torsoGroup.rotation.x = 0.45;
    } else if (this.grounded && horizSpeed > 0.6 && hasInput) {
      this.stridePhase += dt * horizSpeed * 1.45;
      const s = Math.sin(this.stridePhase);
      const c = Math.cos(this.stridePhase);

      this.hero.leftFoot.position.set(-0.24, 0.04 + Math.max(0, c) * 0.24, s * 0.34);
      this.hero.rightFoot.position.set(0.24, 0.04 + Math.max(0, -c) * 0.24, -s * 0.34);
      this.hero.leftFoot.rotation.x = -c * 0.35;
      this.hero.rightFoot.rotation.x = c * 0.35;

      this.hero.torsoGroup.position.y = 0.92 + Math.abs(c) * 0.1;
      this.hero.torsoGroup.rotation.x = THREE.MathUtils.damp(this.hero.torsoGroup.rotation.x, 0.18, 10, dt);

      this.hero.leftHand.position.set(-0.56, 0.95 + Math.sin(this.stridePhase) * 0.1, -s * 0.28);
      if (this.punchState === 'idle') {
        this.hero.rightHand.position.set(0.56, 0.95 - Math.sin(this.stridePhase) * 0.1, s * 0.28);
      }
    } else if (!this.grounded) {
      this.hero.leftFoot.position.set(-0.24, 0.18 + Math.sin(this.elapsed * 6) * 0.05, -0.1);
      this.hero.rightFoot.position.set(0.24, 0.12 - Math.sin(this.elapsed * 6) * 0.05, 0.1);
      this.hero.leftFoot.rotation.x = 0.25;
      this.hero.rightFoot.rotation.x = 0.25;
      this.hero.torsoGroup.position.y = 0.94;
      this.hero.torsoGroup.rotation.x = THREE.MathUtils.damp(
        this.hero.torsoGroup.rotation.x,
        this.isGliding ? 0.12 : -0.08,
        8,
        dt
      );
      this.hero.leftHand.position.set(-0.66, this.isGliding ? 1.18 : 1.05, 0.05);
      if (this.punchState === 'idle') {
        this.hero.rightHand.position.set(0.66, this.isGliding ? 1.18 : 1.05, 0.05);
      }
    } else {
      this.hero.leftFoot.position.lerp(_v1.set(-0.24, 0.04, 0), 1 - Math.exp(-12 * dt));
      this.hero.rightFoot.position.lerp(_v1.set(0.24, 0.04, 0), 1 - Math.exp(-12 * dt));
      this.hero.leftFoot.rotation.x = THREE.MathUtils.damp(this.hero.leftFoot.rotation.x, 0, 12, dt);
      this.hero.rightFoot.rotation.x = THREE.MathUtils.damp(this.hero.rightFoot.rotation.x, 0, 12, dt);
      this.hero.torsoGroup.position.y = 0.92 + Math.sin(this.elapsed * 3.2) * 0.05;
      this.hero.torsoGroup.rotation.x = THREE.MathUtils.damp(this.hero.torsoGroup.rotation.x, 0, 10, dt);
      this.hero.leftHand.position.lerp(
        _v1.set(-0.56, 0.95 + Math.sin(this.elapsed * 3.4 + 0.8) * 0.06, 0.12),
        1 - Math.exp(-10 * dt)
      );
      if (this.punchState === 'idle') {
        this.hero.rightHand.position.lerp(
          _v1.set(0.56, 0.95 + Math.sin(this.elapsed * 3.4 + 1.6) * 0.06, 0.12),
          1 - Math.exp(-10 * dt)
        );
      }
    }

    const targetFlare = this.isGliding ? 1 : 0;
    this.hairFlare = THREE.MathUtils.damp(this.hairFlare, targetFlare, 14, dt);
    const bladeAngle = THREE.MathUtils.lerp(0.62, 1.44, this.hairFlare);
    this.hero.hairBladeL.rotation.z = bladeAngle;
    this.hero.hairBladeR.rotation.z = -bladeAngle;
    const spinSpeed = this.isGliding
      ? this.activePowerUps.turbo_copter > 0
        ? 40
        : 28
      : !this.grounded
      ? 5.5
      : 1.2;
    this.hero.hairPropeller.rotation.y += dt * spinSpeed;

    const baseFistScale = this.activePowerUps.heavy_fist > 0 ? 1.45 : 1.0;
    if (this.punchCharging) {
      this.punchChargeTime = Math.min(0.6, this.punchChargeTime + dt);
      const ratio = Math.min(1, this.punchChargeTime / 0.42);
      if (this.punchState === 'idle') {
        this.hero.rightHand.position.set(0.52, 0.96, -0.25 - ratio * 0.18);
      }
      const glowMat = this.hero.rightFistGlow.material as THREE.MeshBasicMaterial;
      glowMat.opacity = ratio * 0.72;
      this.hero.rightFistGlow.scale.setScalar(0.85 + ratio * 0.8 + Math.sin(this.elapsed * 22) * 0.08);
      this.hero.rightHand.scale.setScalar(baseFistScale + ratio * 0.42);
    } else if (this.punchState === 'idle') {
      (this.hero.rightFistGlow.material as THREE.MeshBasicMaterial).opacity = 0;
      this.hero.rightHand.scale.setScalar(baseFistScale);
    }
    this.hero.leftHand.scale.setScalar(baseFistScale);
  }

  private updateKick(dt: number): void {
    if (this.kickState === 'idle') return;
    this.kickTimer += dt;

    if (this.kickState === 'roundhouse' && this.kickTimer >= 0.28) {
      this.kickState = 'idle';
      return;
    }
    if (this.kickState === 'divekick' && this.kickTimer >= 0.42) {
      this.kickState = 'idle';
      return;
    }

    const boostReach = this.activePowerUps.rocket_boots > 0 ? 2.45 : 1.35;
    const kickCenter = _v1.set(
      this.heroPos.x + Math.sin(this.heroYaw) * boostReach,
      this.heroPos.y + 0.6,
      this.heroPos.z + Math.cos(this.heroYaw) * boostReach
    );

    if (this.activePowerUps.rocket_boots > 0 && Math.random() < dt * 28) {
      this.spawnBurst(kickCenter, 0xf97316, 1, 3.2);
    }

    const hitR = this.activePowerUps.rocket_boots > 0 ? 2.15 : 1.45;
    for (const cage of this.cages) {
      if (cage.freed || this.kickHitIds.has(cage.id)) continue;
      if (kickCenter.distanceTo(_v2.set(cage.pos.x, cage.pos.y + 0.8, cage.pos.z)) < hitR + 0.6) {
        this.kickHitIds.add(cage.id);
        this.breakCage(cage);
      }
    }
    for (const crate of this.crates) {
      if (crate.broken || this.kickHitIds.has(crate.id)) continue;
      if (kickCenter.distanceTo(_v2.set(crate.pos.x, crate.pos.y + 0.7, crate.pos.z)) < hitR + 0.6) {
        this.kickHitIds.add(crate.id);
        if (!crate.heavy || this.activePowerUps.rocket_boots > 0) {
          this.breakCrate(crate);
        }
      }
    }
    for (const enemy of this.enemies) {
      if (!enemy.alive || this.kickHitIds.has(enemy.id)) continue;
      if (kickCenter.distanceTo(_v2.set(enemy.pos.x, enemy.pos.y + 0.85, enemy.pos.z)) < hitR + 0.6) {
        this.kickHitIds.add(enemy.id);
        this.hitEnemy(enemy, this.activePowerUps.rocket_boots > 0);
      }
    }
  }

  private updatePunch(dt: number): void {
    if (this.punchState === 'idle') {
      for (const dot of this.hero.trailDots) dot.visible = false;
      return;
    }

    const extendDur = this.punchIsCharged ? 0.19 : 0.14;
    const retractDur = this.punchIsCharged ? 0.22 : 0.17;
    this.punchTimer += dt;

    this.punchOrigin.set(
      this.heroPos.x + Math.cos(this.heroYaw) * 0.45,
      this.heroPos.y + 0.96,
      this.heroPos.z - Math.sin(this.heroYaw) * 0.45
    );

    if (this.punchState === 'extend') {
      const t = Math.min(1, this.punchTimer / extendDur);
      const easeOut = 1 - Math.pow(1 - t, 3);
      this.punchCurrentWorld.lerpVectors(this.punchOrigin, this.punchTarget, easeOut);
      const curveOffset = Math.sin(t * Math.PI) * 0.35;
      this.punchCurrentWorld.x += Math.cos(this.heroYaw) * curveOffset;
      this.punchCurrentWorld.z -= Math.sin(this.heroYaw) * curveOffset;

      if (t >= 1) {
        this.punchState = 'retract';
        this.punchTimer = 0;
      }
    } else {
      const t = Math.min(1, this.punchTimer / retractDur);
      const easeIn = t * t;
      this.punchCurrentWorld.lerpVectors(this.punchTarget, this.punchOrigin, easeIn);
      if (t >= 1) {
        this.punchState = 'idle';
        this.hero.rightHand.scale.setScalar(this.activePowerUps.heavy_fist > 0 ? 1.45 : 1);
        (this.hero.rightFistGlow.material as THREE.MeshBasicMaterial).opacity = 0;
        for (const dot of this.hero.trailDots) dot.visible = false;
        return;
      }
    }

    _v1.copy(this.punchCurrentWorld).sub(this.heroPos);
    const cos = Math.cos(-this.heroYaw);
    const sin = Math.sin(-this.heroYaw);
    const lx = _v1.x * cos + _v1.z * sin;
    const lz = -_v1.x * sin + _v1.z * cos;
    this.hero.rightHand.position.set(lx, _v1.y, lz);
    const heavyBonus = this.activePowerUps.heavy_fist > 0 ? 1.85 : this.punchIsCharged ? 1.55 : 1.15;
    this.hero.rightHand.scale.setScalar(heavyBonus);
    (this.hero.rightFistGlow.material as THREE.MeshBasicMaterial).opacity = this.punchIsCharged
      ? 0.78
      : 0.22;

    for (let i = 0; i < this.hero.trailDots.length; i++) {
      const f = (i + 1) / (this.hero.trailDots.length + 1);
      _v2.lerpVectors(this.punchOrigin, this.punchCurrentWorld, f).sub(this.heroPos);
      const dot = this.hero.trailDots[i];
      dot.visible = true;
      dot.position.copy(_v2);
      dot.scale.setScalar((this.punchIsCharged ? 1.4 : 0.85) * (0.5 + f * 0.6));
    }

    const hitRadius = this.punchIsCharged ? 1.65 : 1.15;

    for (const cage of this.cages) {
      if (cage.freed || this.punchHitIds.has(cage.id)) continue;
      _v3.set(cage.pos.x, cage.pos.y + 0.95, cage.pos.z);
      if (this.punchCurrentWorld.distanceTo(_v3) < hitRadius + 0.85) {
        this.punchHitIds.add(cage.id);
        this.breakCage(cage);
      }
    }

    for (const crate of this.crates) {
      if (crate.broken || this.punchHitIds.has(crate.id)) continue;
      _v3.set(crate.pos.x, crate.pos.y + 0.7, crate.pos.z);
      if (this.punchCurrentWorld.distanceTo(_v3) < hitRadius + 0.8) {
        this.punchHitIds.add(crate.id);
        if (!crate.heavy || this.punchIsCharged || this.activePowerUps.heavy_fist > 0) {
          this.breakCrate(crate);
        } else {
          this.sound.playEnemyHit(false);
          this.showHint('Heavy iron crate! Charge punch (Hold E/Punch) or grab Heavy Metal Fist!', 2.6);
        }
      }
    }

    for (const enemy of this.enemies) {
      if (!enemy.alive || this.punchHitIds.has(enemy.id)) continue;
      _v3.set(enemy.pos.x, enemy.pos.y + 0.95, enemy.pos.z);
      if (this.punchCurrentWorld.distanceTo(_v3) < hitRadius + 0.75) {
        this.punchHitIds.add(enemy.id);
        this.hitEnemy(enemy, this.punchIsCharged);
      }
    }

    for (const lum of this.lums) {
      if (lum.collected) continue;
      if (this.punchCurrentWorld.distanceTo(lum.rig.root.position) < hitRadius + 0.5) {
        this.collectLum(lum);
      }
    }
  }

  private breakCage(cage: CageRuntime): void {
    cage.freed = true;
    cage.freeTimer = 0;
    cage.rig.cageParts.visible = false;
    this.cagesFreed++;
    this.sound.playCageBreak();

    const center = _v1.set(cage.pos.x, cage.pos.y + 0.9, cage.pos.z);
    this.spawnSplinters(center, 14);
    this.spawnBurst(center, 0x38bdf8, 16, 6.5);
    this.spawnBurst(center, 0xfde047, 10, 5.5);

    this.checkVictory();
    this.pushHud(true);
  }

  private breakCrate(crate: CrateRuntime): void {
    crate.broken = true;
    crate.mesh.visible = false;
    this.sound.playCageBreak();
    this.spawnSplinters(crate.pos, 12);
    this.spawnBurst(crate.pos, 0xfbbf24, 12, 5.5);
    if (this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + 1);
      this.showHint('Crate smashed! +1 Heart restored!', 2.2);
    }
    this.pushHud(true);
  }

  private hitEnemy(enemy: EnemyRuntime, isCharged: boolean): void {
    const heavyBonus = this.activePowerUps.heavy_fist > 0 ? 2 : 0;
    const damage = (isCharged ? 2 : 1) + heavyBonus;

    if (enemy.armored && damage < 2) {
      this.sound.playEnemyHit(false);
      this.showHint('Armored Dark Hood! Use Charged Punch, Heavy Metal Fist, or Shockwave Slam!', 2.8);
      return;
    }

    enemy.hp -= damage;
    enemy.hitFlash = 0.25;

    const pushDir = _v1.subVectors(enemy.pos, this.heroPos).setY(0).normalize();
    enemy.knockVel.copy(pushDir).multiplyScalar(isCharged ? 12 : 7.5);

    if (enemy.hp <= 0) {
      enemy.alive = false;
      enemy.rig.root.visible = false;
      this.sound.playEnemyHit(true);
      const burstPos = _v2.set(enemy.pos.x, enemy.pos.y + 0.9, enemy.pos.z);
      this.spawnBurst(burstPos, 0x7c3aed, 18, 7.2);
      this.spawnBurst(burstPos, 0xfde047, 10, 5.2);
      if (enemy.isBoss) {
        this.checkVictory();
      }
    } else {
      this.sound.playEnemyHit(false);
    }
    this.pushHud(true);
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;

      if (enemy.hitFlash > 0) enemy.hitFlash -= dt;

      if (enemy.knockVel.lengthSq() > 0.05) {
        enemy.pos.addScaledVector(enemy.knockVel, dt);
        enemy.knockVel.multiplyScalar(Math.exp(-8 * dt));
      } else {
        const target = enemy.dir > 0 ? enemy.end : enemy.start;
        _v1.subVectors(target, enemy.pos);
        const dist = _v1.length();
        if (dist < 0.25) {
          enemy.dir *= -1;
        } else {
          _v1.normalize();
          enemy.pos.addScaledVector(_v1, enemy.speed * dt);
          enemy.rig.root.rotation.y = Math.atan2(_v1.x, _v1.z);
        }
      }

      enemy.rig.root.position.copy(enemy.pos);
      enemy.rig.body.position.y = Math.sin(this.elapsed * 5 + enemy.pos.x) * 0.07;

      const distToHero = enemy.pos.distanceTo(this.heroPos);
      if (distToHero < (enemy.isBoss ? 19 : 13.5) && Math.abs(enemy.pos.y - this.heroPos.y) < 5) {
        const aimAngle = Math.atan2(this.heroPos.x - enemy.pos.x, this.heroPos.z - enemy.pos.z);
        enemy.rig.root.rotation.y = aimAngle;

        enemy.fireCooldown -= dt;
        if (enemy.fireCooldown <= 0.65 && enemy.fireCooldown > 0) {
          enemy.telegraphTimer = 1 - enemy.fireCooldown / 0.65;
          (enemy.rig.alertRing.material as THREE.MeshBasicMaterial).opacity = 0.75;
          enemy.rig.alertRing.scale.setScalar(1.3 - enemy.telegraphTimer * 0.5);
        } else if (enemy.fireCooldown <= 0) {
          (enemy.rig.alertRing.material as THREE.MeshBasicMaterial).opacity = 0;
          enemy.fireCooldown = enemy.isBoss ? 1.65 : 2.6;
          this.fireEnemyProjectile(enemy);
        }
      } else {
        (enemy.rig.alertRing.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      if (distToHero < (enemy.isBoss ? 1.45 : 0.95) && Math.abs(enemy.pos.y - this.heroPos.y) < 1.3) {
        this.damageHero(1, false);
      }
    }
  }

  private fireEnemyProjectile(enemy: EnemyRuntime): void {
    const spread = enemy.isBoss ? [-0.25, 0, 0.25] : [0];
    const startPos = new THREE.Vector3(enemy.pos.x, enemy.pos.y + (enemy.isBoss ? 1.8 : 1.05), enemy.pos.z);
    const baseDir = new THREE.Vector3(
      this.heroPos.x - startPos.x,
      this.heroPos.y + 0.85 - startPos.y,
      this.heroPos.z - startPos.z
    ).normalize();

    for (const yawOffset of spread) {
      const mesh = new THREE.Mesh(this.projectileGeo, this.projectileMat);
      mesh.position.copy(startPos);
      this.scene.add(mesh);
      const vel = baseDir.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, yawOffset).multiplyScalar(11.5);
      this.projectiles.push({ mesh, pos: startPos.clone(), vel, life: 2.6 });
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      const hitHero =
        p.pos.distanceTo(_v1.set(this.heroPos.x, this.heroPos.y + 0.9, this.heroPos.z)) < 0.72;
      if (hitHero) {
        this.damageHero(1, false);
        p.life = 0;
      }

      if (p.life <= 0) {
        this.spawnBurst(p.pos, 0xf43f5e, 6, 4.0);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private damageHero(amount: number, fellIntoAbyss: boolean): void {
    if (!fellIntoAbyss && this.invulnTimer > 0) return;

    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = 1.4;
    this.sound.playHurt();
    this.spawnBurst(_v1.set(this.heroPos.x, this.heroPos.y + 0.9, this.heroPos.z), 0xf87171, 12, 5.5);

    if (this.health <= 0) {
      this.phase = 'gameover';
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.pushHud(true);
      return;
    }

    if (fellIntoAbyss) {
      this.heroPos.copy(this.safeCheckpoint);
      this.heroVel.set(0, 0, 0);
      this.isGliding = false;
      this.kickState = 'idle';
      this.showHint('Hold Jump in mid-air to Hair-Glide across the sky islands!', 2.5);
    } else {
      this.heroVel.y = 6.5;
    }

    this.pushHud(true);
  }

  private updateCollectiblesAndCages(dt: number): void {
    const heroCenter = _v1.set(this.heroPos.x, this.heroPos.y + 0.9, this.heroPos.z);

    for (const lum of this.lums) {
      if (lum.collected) continue;
      const dist = lum.rig.root.position.distanceTo(heroCenter);
      if (dist < 2.2) {
        lum.rig.root.position.lerp(heroCenter, 1 - Math.exp(-14 * dt));
      }
      if (dist < 1.15) {
        this.collectLum(lum);
      }
    }

    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      if (pu.mesh.position.distanceTo(heroCenter) < 1.45) {
        pu.collected = true;
        pu.mesh.visible = false;
        this.activePowerUps[pu.kind] = 22;
        this.sound.playCageBreak();
        this.spawnBurst(pu.mesh.position, 0x38bdf8, 16, 6.2);
        const label =
          pu.kind === 'heavy_fist'
            ? 'Heavy Metal Fist! Smash Armored enemies & heavy crates!'
            : pu.kind === 'rocket_boots'
            ? 'Rocket Kick Boots! Double kick range & blazing dash!'
            : pu.kind === 'turbo_copter'
            ? 'Turbo Helicopter! Hold Jump to soar upward while gliding!'
            : 'Shockwave Slam! Kick in mid-air for seismic ground-pound!';
        this.showHint(label, 4.0);
        this.pushHud(true);
      }
    }
  }

  private collectLum(lum: LumRuntime): void {
    if (lum.collected) return;
    lum.collected = true;
    lum.rig.root.visible = false;
    this.lumsCollected++;
    this.sound.playLumPickup(this.lumsCollected);
    this.spawnBurst(lum.rig.root.position, 0xfef08a, 10, 4.8);
    this.checkVictory();
    this.pushHud(true);
  }

  private checkVictory(): void {
    const bossAlive = this.enemies.some((e) => e.isBoss && e.alive);
    if (this.lumsCollected >= this.totalLums && this.cagesFreed >= this.totalCages && !bossAlive) {
      this.phase = 'victory';
      this.clearedLevels = saveClearedLevel(this.levelIndex + 1, this.clearedLevels);
      this.sound.playVictory();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.pushHud(true);
    }
  }

  private updateShockwaveRings(dt: number): void {
    for (let i = this.shockwaveRings.length - 1; i >= 0; i--) {
      const r = this.shockwaveRings[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(1 + t * r.maxScale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.shockwaveRings.splice(i, 1);
      }
    }
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: number, count: number, speed: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(origin);
      this.scene.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = speed * (0.4 + Math.random() * 0.7);
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd * 0.8 + 1.5,
        Math.sin(phi) * Math.sin(theta) * spd
      );
      this.particles.push({
        mesh,
        vel,
        rotVel: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.75,
        gravity: 9.0,
        initialScale: 0.7 + Math.random() * 0.6,
      });
    }
  }

  private spawnSplinters(origin: THREE.Vector3, count: number): void {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.splinterGeo, this.materials.woodPlank);
      mesh.position.copy(origin);
      this.scene.add(mesh);

      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 4.5 + Math.random() * 4.5;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, 4.5 + Math.random() * 4.5, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12),
        life: 0.9,
        maxLife: 0.9,
        gravity: 16.0,
        initialScale: 1.0,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.scale.setScalar(Math.max(0.01, (p.life / p.maxLife) * p.initialScale));

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (p.mesh.material !== this.materials.woodPlank) {
          (p.mesh.material as THREE.Material).dispose();
        }
        this.particles.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number): void {
    const isPortrait = this.camera.aspect < 1;
    const effectiveDist = isPortrait ? this.camDist * 1.18 : this.camDist;

    _v1.set(this.heroPos.x, this.heroPos.y + 1.45, this.heroPos.z);
    this.camTarget.lerp(_v1, 1 - Math.exp(-12 * dt));

    const horizDist = Math.cos(this.camPitch) * effectiveDist;
    const vertDist = Math.sin(this.camPitch) * effectiveDist;

    _v2.set(
      this.camTarget.x + Math.sin(this.camYaw) * horizDist,
      this.camTarget.y + vertDist,
      this.camTarget.z + Math.cos(this.camYaw) * horizDist
    );

    this.camCurrentPos.lerp(_v2, 1 - Math.exp(-14 * dt));
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camTarget);

    const baseFov = isPortrait
      ? Math.min(78, 60 / Math.pow(Math.max(0.45, this.camera.aspect), 0.36))
      : this.camera.aspect > 2.5
      ? 48
      : this.camera.aspect > 2.0
      ? 54
      : 60;
    const targetFov = this.isGliding ? baseFov + 6 : baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    this.keyLight.position.set(this.heroPos.x + 18, this.heroPos.y + 32, this.heroPos.z + 16);
    this.keyLight.target.position.copy(this.heroPos);
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 75) return;
    this.lastHudPush = now;

    const lvl = SKY_LEVELS[this.levelIndex];
    const boss = this.enemies.find((e) => e.isBoss && e.alive);

    this.onHudUpdate({
      phase: this.phase,
      levelIndex: lvl.index,
      levelCount: SKY_LEVELS.length,
      levelName: lvl.name,
      clearedLevels: this.clearedLevels,
      lumsCollected: this.lumsCollected,
      totalLums: this.totalLums,
      cagesFreed: this.cagesFreed,
      totalCages: this.totalCages,
      health: this.health,
      maxHealth: this.maxHealth,
      punchCharge: this.punchCharging ? Math.min(1, this.punchChargeTime / 0.42) : 0,
      isGliding: this.isGliding,
      isPointerLocked: this.isPointerLocked,
      soundEnabled: this.sound.isEnabled(),
      hintMessage: this.hintMessage,
      activePowerUps: { ...this.activePowerUps },
      bossName: boss ? lvl.bossName ?? 'Sky Overlord' : null,
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 10,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock();
    }
    this.unbindEvents();

    this.particleGeo.dispose();
    this.splinterGeo.dispose();
    this.projectileGeo.dispose();
    this.projectileMat.dispose();
    this.skyMat.dispose();
    this.materials.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
