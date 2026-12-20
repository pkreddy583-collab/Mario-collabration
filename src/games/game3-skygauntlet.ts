import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  GauntletHudOverlay,
  type GauntletHudState,
  type GauntletPhase,
} from '../components/GauntletHudOverlay';
import { SoundEffects } from './audio';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

type ChallengeKind = 'punch_cube' | 'kick_mine' | 'laser_high' | 'spike_low';

interface RunnerFighter {
  root: THREE.Group;
  torso: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  laneX: number;
  offsetX: number;
  y: number;
  vy: number;
  isCrouching: boolean;
  punchTimer: number;
  kickTimer: number;
  invulnTimer: number;
  health: number;
  lastHitMs: number;
  stride: number;
}

interface IncomingChallenge {
  id: number;
  playerSlot: 1 | 2;
  kind: ChallengeKind;
  mesh: THREE.Group;
  laneX: number;
  z: number;
  resolved: boolean;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const BEST_SCORE_KEY = 'sky_gauntlet_best_v1';

function loadBest(): number {
  try {
    return Number(localStorage.getItem(BEST_SCORE_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Ignore storage error
  }
}

function buildRunnerRig(bodyHex: number, accentHex: number): RunnerFighter {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.4, metalness: 0.2 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.3,
    roughness: 0.3,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

  const torso = new THREE.Group();
  torso.position.y = 0.95;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.62, 12), bodyMat);
  chest.castShadow = true;
  torso.add(chest);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), whiteMat);
  head.position.y = 0.56;
  torso.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.22), accentMat);
  visor.position.set(0, 0.57, -0.16);
  torso.add(visor);

  const makePart = (r: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    m.castShadow = true;
    g.add(m);
    return g;
  };

  const leftHand = makePart(0.16, accentMat);
  leftHand.position.set(-0.42, 0.95, -0.2);
  root.add(leftHand);

  const rightHand = makePart(0.16, accentMat);
  rightHand.position.set(0.42, 0.95, -0.2);
  root.add(rightHand);

  const leftFoot = makePart(0.18, accentMat);
  leftFoot.position.set(-0.18, 0.18, 0);
  root.add(leftFoot);

  const rightFoot = makePart(0.18, accentMat);
  rightFoot.position.set(0.18, 0.18, 0);
  root.add(rightFoot);

  return {
    root,
    torso,
    leftHand,
    rightHand,
    leftFoot,
    rightFoot,
    laneX: 0,
    offsetX: 0,
    y: 0,
    vy: 0,
    isCrouching: false,
    punchTimer: 0,
    kickTimer: 0,
    invulnTimer: 0,
    health: 5,
    lastHitMs: -9999,
    stride: 0,
  };
}

class SkyGauntletEngine {
  private container: HTMLElement;
  private sound: SoundEffects;
  private onHud: (hud: GauntletHudState) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private gridHelper!: THREE.GridHelper;
  private isSoftwareGl = false;
  private disposed = false;
  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private resizeObserver: ResizeObserver | null = null;

  private phase: GauntletPhase = 'title';
  private twoPlayer = true;
  private score = 0;
  private bestScore = loadBest();
  private combo = 0;
  private wave = 1;
  private maxHealth = 5;
  private syncBanner: string | null = null;
  private syncBannerTimer = 0;
  private hint: string | null = null;
  private hintTimer = 0;

  private p1!: RunnerFighter;
  private p2!: RunnerFighter;
  private p1Ring!: THREE.Mesh;
  private p2Ring!: THREE.Mesh;

  private challenges: IncomingChallenge[] = [];
  private particles: SparkParticle[] = [];
  private nextChallengeId = 1;
  private spawnTimer = 0.8;

  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchJump = false;
  private touchCrouch = false;
  private motionP1MoveX = 0;
  private motionP1Jump = false;
  private motionP1Crouch = false;
  private motionP2MoveX = 0;
  private motionP2Jump = false;
  private motionP2Crouch = false;
  private prevMotionP1Jump = false;
  private prevMotionP2Jump = false;

  private particleGeo = new THREE.OctahedronGeometry(0.14, 0);

  constructor(
    container: HTMLElement,
    sound: SoundEffects,
    onHud: (hud: GauntletHudState) => void
  ) {
    this.container = container;
    this.sound = sound;
    this.onHud = onHud;

    this.initScene();
    this.bindEvents();
    this.syncPlayerVisibility();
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
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050b1a);
    this.scene.fog = new THREE.FogExp2(0x050b1a, 0.017);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 120);
    this.camera.position.set(0, 4.4, 7.6);
    this.camera.lookAt(0, 1.3, -10);

    this.scene.add(new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 1.0));
    const dir = new THREE.DirectionalLight(0xfef08a, 2.0);
    dir.position.set(6, 14, 10);
    dir.castShadow = true;
    this.scene.add(dir);

    this.gridHelper = new THREE.GridHelper(120, 40, 0x22d3ee, 0x1e293b);
    this.gridHelper.position.set(0, 0, -40);
    this.scene.add(this.gridHelper);

    // P1 & P2 Neon Track Strips
    const makeTrack = (x: number, color: number) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.08, 90),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 })
      );
      strip.position.set(x, -0.02, -38);
      strip.receiveShadow = true;
      this.scene.add(strip);

      [-1.32, 1.32].forEach((edge) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.09, 90),
          new THREE.MeshBasicMaterial({ color })
        );
        rail.position.set(x + edge, 0.03, -38);
        this.scene.add(rail);
      });

      const strikeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.05, 8, 24),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7 })
      );
      strikeRing.rotation.x = Math.PI / 2;
      strikeRing.position.set(x, 0.06, -1.6);
      this.scene.add(strikeRing);
      return strikeRing;
    };

    this.p1Ring = makeTrack(-2.1, 0xfbbf24);
    this.p2Ring = makeTrack(2.1, 0x22d3ee);

    this.p1 = buildRunnerRig(0x92400e, 0xfbbf24);
    this.p1.laneX = -2.1;
    this.p1.root.position.set(-2.1, 0, 0);
    this.scene.add(this.p1.root);

    this.p2 = buildRunnerRig(0x0e7490, 0x22d3ee);
    this.p2.laneX = 2.1;
    this.p2.root.position.set(2.1, 0, 0);
    this.scene.add(this.p2.root);
  }

  private syncPlayerVisibility(): void {
    if (this.twoPlayer) {
      this.p1.laneX = -2.1;
      this.p1Ring.position.x = -2.1;
      this.p2.root.visible = true;
      this.p2Ring.visible = true;
    } else {
      this.p1.laneX = 0;
      this.p1Ring.position.x = 0;
      this.p2.root.visible = false;
      this.p2Ring.visible = false;
    }
  }

  public setTwoPlayer(enabled: boolean): void {
    this.twoPlayer = enabled;
    this.syncPlayerVisibility();
    this.pushHud();
  }

  public startGame(): void {
    this.sound.unlock();
    this.restartGame();
  }

  public restartGame(): void {
    this.sound.unlock();
    this.score = 0;
    this.combo = 0;
    this.wave = 1;
    this.spawnTimer = 0.75;
    this.syncBanner = null;

    this.challenges.forEach((c) => this.scene.remove(c.mesh));
    this.challenges = [];

    [this.p1, this.p2].forEach((p) => {
      p.health = this.maxHealth;
      p.y = 0;
      p.vy = 0;
      p.offsetX = 0;
      p.isCrouching = false;
      p.punchTimer = 0;
      p.kickTimer = 0;
      p.invulnTimer = 0;
      p.lastHitMs = -9999;
    });

    this.syncPlayerVisibility();
    this.phase = 'playing';
    this.showHint(
      this.twoPlayer
        ? 'P1 Left · P2 Right! Jab Gold Cubes · Kick Red Mines · Squat Lasers · Jump Spikes!'
        : 'Jab Gold Cubes · Kick Red Mines · Squat under Lasers · Jump over Spikes!'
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

  public setP1TouchMove(x: number): void {
    this.touchMoveX = x;
  }

  public setP1TouchJump(pressed: boolean): void {
    if (pressed && !this.touchJump) {
      this.triggerJump(this.p1);
    }
    this.touchJump = pressed;
  }

  public setP1TouchCrouch(crouch: boolean): void {
    this.touchCrouch = crouch;
  }

  public triggerP1Punch(): void {
    this.triggerPunch(this.p1, 1);
  }

  public triggerP1Kick(): void {
    this.triggerKick(this.p1, 1);
  }

  public applyMotionInput(frame: MotionInputFrame): void {
    if (!frame.active || this.phase !== 'playing') return;

    this.motionP1MoveX = frame.moveX;
    this.motionP1Crouch = frame.crouchHeld;
    this.motionP1Jump = frame.jumpHeld;
    if (frame.jumpHeld && !this.prevMotionP1Jump) {
      this.triggerJump(this.p1);
    }
    this.prevMotionP1Jump = frame.jumpHeld;
    if (frame.punchTriggered || frame.fireHeld) this.triggerPunch(this.p1, 1);
    if (frame.kickTriggered) this.triggerKick(this.p1, 1);

    if (this.twoPlayer && frame.player2) {
      const p2 = frame.player2;
      this.motionP2MoveX = p2.moveX;
      this.motionP2Crouch = p2.crouchHeld;
      this.motionP2Jump = p2.jumpHeld;
      if (p2.jumpHeld && !this.prevMotionP2Jump) {
        this.triggerJump(this.p2);
      }
      this.prevMotionP2Jump = p2.jumpHeld;
      if (p2.punchTriggered || p2.fireHeld) this.triggerPunch(this.p2, 2);
      if (p2.kickTriggered) this.triggerKick(this.p2, 2);
    }
  }

  private triggerJump(p: RunnerFighter): void {
    if (this.phase !== 'playing' || p.health <= 0) return;
    if (p.y <= 0.05) {
      p.vy = 11.8;
      p.isCrouching = false;
      this.sound.playJump();
    }
  }

  private triggerPunch(p: RunnerFighter, slot: 1 | 2): void {
    if (this.phase !== 'playing' || p.health <= 0 || p.punchTimer > 0) return;
    p.punchTimer = 0.24;
    this.sound.playPunch(false);
    this.checkStrike(p, slot, 'punch_cube');
  }

  private triggerKick(p: RunnerFighter, slot: 1 | 2): void {
    if (this.phase !== 'playing' || p.health <= 0 || p.kickTimer > 0) return;
    p.kickTimer = 0.26;
    this.sound.playKick(false);
    this.checkStrike(p, slot, 'kick_mine');
  }

  private checkStrike(p: RunnerFighter, slot: 1 | 2, targetKind: ChallengeKind): void {
    const now = performance.now();
    for (const c of this.challenges) {
      if (c.resolved || c.playerSlot !== slot || c.kind !== targetKind) continue;
      if (c.z >= -4.8 && c.z <= 1.2) {
        c.resolved = true;
        this.scene.remove(c.mesh);
        this.combo++;
        p.lastHitMs = now;

        // Check Co-Op Team Sync if 2P active
        const other = slot === 1 ? this.p2 : this.p1;
        let syncMult = 1;
        if (this.twoPlayer && Math.abs(now - other.lastHitMs) < 750) {
          syncMult = 2;
          this.syncBanner = 'CO-OP SYNC x2!';
          this.syncBannerTimer = 1.1;
          this.sound.playLumPickup(3);
        } else {
          this.sound.playEnemyHit(true);
        }

        this.score += 100 * Math.min(5, Math.max(1, Math.floor(this.combo / 2) + 1)) * syncMult;
        this.spawnBurst(c.laneX, targetKind === 'punch_cube' ? 1.15 : 0.45, c.z, targetKind === 'punch_cube' ? 0xfbbf24 : 0xf43f5e, 14);
        this.pushHud();
        return;
      }
    }
  }

  private showHint(msg: string, dur = 4.2): void {
    this.hint = msg;
    this.hintTimer = dur;
    this.pushHud();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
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
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private handleOrientationResize = (): void => {
    this.handleResize();
    window.setTimeout(this.handleResize, 120);
    window.setTimeout(this.handleResize, 320);
  };

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const asp = w / h;
    this.camera.aspect = asp;
    this.camera.fov = asp < 1.0 ? 62 : asp > 2.4 ? 46 : asp > 1.9 ? 50 : 56;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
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
      if (e.code === 'Space' || e.code === 'KeyW') this.triggerJump(this.p1);
      if (e.code === 'KeyE' || e.code === 'KeyJ') this.triggerPunch(this.p1, 1);
      if (e.code === 'KeyK' || e.code === 'KeyF') this.triggerKick(this.p1, 1);

      if (this.twoPlayer) {
        if (e.code === 'ArrowUp') this.triggerJump(this.p2);
        if (e.code === 'Enter' || e.code === 'Numpad0') this.triggerPunch(this.p2, 2);
        if (e.code === 'ShiftRight' || e.code === 'Slash') this.triggerKick(this.p2, 2);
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

      const speed = 13.5 + Math.min(14, (this.wave - 1) * 1.4);
      if (this.phase === 'playing') {
        this.gridHelper.position.z = ((this.gridHelper.position.z + speed * dt + 40) % 3) - 40;
        this.updateFighters(dt);
        this.updateChallenges(dt, speed);
      }
      this.updateParticles(dt);

      if (this.hintTimer > 0) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) {
          this.hint = null;
          this.pushHud();
        }
      }
      if (this.syncBannerTimer > 0) {
        this.syncBannerTimer -= dt;
        if (this.syncBannerTimer <= 0) {
          this.syncBanner = null;
          this.pushHud();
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

  private updateFighters(dt: number): void {
    const updateOne = (
      p: RunnerFighter,
      steerX: number,
      crouch: boolean,
      jumpHeld: boolean
    ) => {
      if (p.health <= 0) {
        p.root.visible = false;
        return;
      }
      p.root.visible = p.invulnTimer > 0 ? Math.floor(p.invulnTimer * 16) % 2 === 0 : true;
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.punchTimer > 0) p.punchTimer = Math.max(0, p.punchTimer - dt);
      if (p.kickTimer > 0) p.kickTimer = Math.max(0, p.kickTimer - dt);

      p.offsetX = THREE.MathUtils.damp(p.offsetX, THREE.MathUtils.clamp(steerX, -1, 1) * 0.65, 10, dt);

      p.isCrouching = p.y <= 0.05 && crouch;
      const grav = jumpHeld && p.vy < 0 ? 18 : 30;
      p.vy -= grav * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
      }

      p.root.position.set(p.laneX + p.offsetX, p.y, 0);
      p.torso.position.y = THREE.MathUtils.damp(p.torso.position.y, p.isCrouching ? 0.45 : 0.95, 16, dt);

      p.stride += dt * 11;
      const s = Math.sin(p.stride);
      if (p.kickTimer > 0) {
        p.rightFoot.position.set(0.18, 0.52, -1.3);
        p.leftFoot.position.set(-0.18, 0.15, 0);
      } else {
        p.leftFoot.position.set(-0.18, 0.16 + Math.max(0, s) * 0.18, s * 0.25);
        p.rightFoot.position.set(0.18, 0.16 + Math.max(0, -s) * 0.18, -s * 0.25);
      }

      if (p.punchTimer > 0) {
        p.rightHand.position.set(0.32, p.torso.position.y + 0.05, -1.55);
        p.leftHand.position.set(-0.42, p.torso.position.y, -0.15);
      } else {
        p.rightHand.position.set(0.42, p.torso.position.y, -0.25);
        p.leftHand.position.set(-0.42, p.torso.position.y, -0.25);
      }
    };

    const p1KeyX = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const p1X = this.touchMoveX !== 0 ? this.touchMoveX : Math.abs(this.motionP1MoveX) > 0.1 ? this.motionP1MoveX : p1KeyX;
    const p1Crouch = this.touchCrouch || this.motionP1Crouch || this.keys.has('KeyS');
    const p1Jump = this.touchJump || this.motionP1Jump || this.keys.has('Space') || this.keys.has('KeyW');
    updateOne(this.p1, p1X, p1Crouch, p1Jump);

    if (this.twoPlayer) {
      const p2KeyX = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
      const p2X = Math.abs(this.motionP2MoveX) > 0.1 ? this.motionP2MoveX : p2KeyX;
      const p2Crouch = this.motionP2Crouch || this.keys.has('ArrowDown');
      const p2Jump = this.motionP2Jump || this.keys.has('ArrowUp');
      updateOne(this.p2, p2X, p2Crouch, p2Jump);
    }
  }

  private spawnChallenge(slot: 1 | 2, kind: ChallengeKind): void {
    const laneX = this.twoPlayer ? (slot === 1 ? -2.1 : 2.1) : 0;
    const g = new THREE.Group();

    if (kind === 'punch_cube') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.9, 0.9),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.45,
          roughness: 0.25,
        })
      );
      box.position.y = 1.15;
      g.add(box);
    } else if (kind === 'kick_mine') {
      const mine = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: 0.5,
        })
      );
      mine.position.y = 0.48;
      g.add(mine);
    } else if (kind === 'laser_high') {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 2.5, 10),
        new THREE.MeshBasicMaterial({ color: 0xe879f9 })
      );
      beam.rotation.z = Math.PI / 2;
      beam.position.y = 1.25;
      g.add(beam);
    } else {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.45, 0.45),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee })
      );
      bar.position.y = 0.24;
      g.add(bar);
    }

    g.position.set(laneX, 0, -58);
    this.scene.add(g);
    this.challenges.push({
      id: this.nextChallengeId++,
      playerSlot: slot,
      kind,
      mesh: g,
      laneX,
      z: -58,
      resolved: false,
    });
  }

  private updateChallenges(dt: number, speed: number): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.75, 1.55 - this.wave * 0.08);
      const kinds: ChallengeKind[] = ['punch_cube', 'kick_mine', 'laser_high', 'spike_low'];
      const kindA = kinds[Math.floor(Math.random() * kinds.length)];
      if (this.p1.health > 0) this.spawnChallenge(1, kindA);
      if (this.twoPlayer && this.p2.health > 0) {
        const kindB = Math.random() < 0.65 ? kindA : kinds[Math.floor(Math.random() * kinds.length)];
        this.spawnChallenge(2, kindB);
      }
      this.wave = Math.min(12, 1 + Math.floor(this.score / 1200));
    }

    for (let i = this.challenges.length - 1; i >= 0; i--) {
      const c = this.challenges[i];
      if (c.resolved) {
        this.challenges.splice(i, 1);
        continue;
      }

      c.z += speed * dt;
      c.mesh.position.z = c.z;
      if (c.kind === 'punch_cube' || c.kind === 'kick_mine') {
        c.mesh.rotation.y += dt * 3.2;
      }

      const p = c.playerSlot === 1 ? this.p1 : this.p2;
      if (c.z >= -0.65 && c.z <= 0.65 && p.health > 0) {
        c.resolved = true;
        this.scene.remove(c.mesh);

        if (c.kind === 'laser_high') {
          if (p.isCrouching) {
            this.score += 75;
            this.combo++;
            this.sound.playLumPickup(1);
          } else {
            this.hurtPlayer(p);
          }
        } else if (c.kind === 'spike_low') {
          if (p.y > 0.45) {
            this.score += 75;
            this.combo++;
            this.sound.playLumPickup(2);
          } else {
            this.hurtPlayer(p);
          }
        } else {
          // Missed punching/kicking incoming cube or mine
          this.hurtPlayer(p);
        }
        this.pushHud();
      } else if (c.z > 4) {
        c.resolved = true;
        this.scene.remove(c.mesh);
        this.challenges.splice(i, 1);
      }
    }
  }

  private hurtPlayer(p: RunnerFighter): void {
    if (p.invulnTimer > 0) return;
    p.health = Math.max(0, p.health - 1);
    p.invulnTimer = 1.0;
    this.combo = 0;
    this.sound.playHurt();
    this.spawnBurst(p.laneX, 0.9, 0, 0xf43f5e, 12);

    const aliveCount =
      (this.p1.health > 0 ? 1 : 0) + (this.twoPlayer && this.p2.health > 0 ? 1 : 0);
    if (aliveCount === 0) {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        saveBest(this.bestScore);
      }
      this.phase = 'gameover';
    }
  }

  private spawnBurst(x: number, y: number, z: number, hex: number, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 7,
        vy: Math.random() * 6 + 1,
        vz: (Math.random() - 0.5) * 7,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= 14 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  private pushHud(): void {
    this.onHud({
      phase: this.phase,
      twoPlayer: this.twoPlayer,
      score: this.score,
      bestScore: this.bestScore,
      combo: this.combo,
      wave: this.wave,
      p1Health: this.p1.health,
      p2Health: this.p2.health,
      maxHealth: this.maxHealth,
      p1Status: null,
      p2Status: null,
      syncBanner: this.syncBanner,
      hint: this.hint,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.particleGeo.dispose();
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

export const game3SkyGauntlet: ArcadeGameModule = {
  meta: {
    id: 'sky-gauntlet-2p',
    title: 'Sky Gauntlet 2P',
    subtitle: '2-Player Co-Op Camera Motion Smash',
    genre: '2P Co-Op Motion',
    players: '1–2 Players',
    supportsTwoPlayerCamera: true,
    description:
      'Stand side-by-side in front of the iPhone camera on a 16:9 TV! Jab gold cubes, kick low mines, squat under lasers, and jump over spikes for Co-Op Sync x2 combos.',
    controlsSummary: ['2P Split Camera', 'Jab & Knee Kick', 'Squat & Jump Co-Op'],
    accentColor: 'cyan',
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
    let hudState: GauntletHudState = {
      phase: 'title',
      twoPlayer: true,
      score: 0,
      bestScore: loadBest(),
      combo: 0,
      wave: 1,
      p1Health: 5,
      p2Health: 5,
      maxHealth: 5,
      p1Status: null,
      p2Status: null,
      syncBanner: null,
      hint: null,
    };

    const root: Root = createRoot(hudHost);
    let engine: SkyGauntletEngine | null = null;

    const render = () => {
      root.render(
        React.createElement(GauntletHudOverlay, {
          hud: hudState,
          controlMode,
          onChangeControlMode: (nextMode: ControlMode) => {
            controlMode = nextMode;
            callbacks.onRequestControlModeChange(nextMode);
            render();
          },
          onToggleTwoPlayer: (two: boolean) => engine?.setTwoPlayer(two),
          onStart: () => engine?.startGame(),
          onResume: () => engine?.resumeGame(),
          onRestart: () => engine?.restartGame(),
          onPauseToggle: () => engine?.togglePause(),
          onP1Move: (x: number) => engine?.setP1TouchMove(x),
          onP1Jump: (pressed: boolean) => engine?.setP1TouchJump(pressed),
          onP1Crouch: (crouch: boolean) => engine?.setP1TouchCrouch(crouch),
          onP1Punch: () => engine?.triggerP1Punch(),
          onP1Kick: () => engine?.triggerP1Kick(),
        })
      );
    };

    engine = new SkyGauntletEngine(canvasHost, sound, (nextHud) => {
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
