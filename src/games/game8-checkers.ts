import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CheckersHudOverlay,
  type CheckersCameraAngle,
  type CheckersHudState,
} from '../components/CheckersHudOverlay';
import { SoundEffects } from './audio';
import {
  applyCheckersStep,
  applyFullMove,
  CHECKERS_LESSONS,
  chooseCheckersBotMove,
  countPieces,
  createInitialCheckersState,
  createStateFromSetup,
  findCheckersHintMove,
  getCheckersRank,
  getCheckersWinner,
  getStepMovesForPiece,
  hasAnyCaptureForSide,
  loadCompletedCheckersIds,
  loadSavedCheckersStyle,
  parseSq,
  sameSq,
  saveCheckersStyle,
  saveCompletedCheckersId,
  sqName,
  type CheckersColor,
  type CheckersDifficulty,
  type CheckersLesson,
  type CheckersMove,
  type CheckersPiece,
  type CheckersState,
  type CheckersStyleId,
  type Square,
} from './checkersEngine';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

const BOARD_SQ = 1.15;

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3(0, 0.1, 0);

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface CheckersThemeSpec {
  id: CheckersStyleId;
  bgHex: string;
  keyHex: string;
  rimHex: string;
  lightSqDraw: (ctx: CanvasRenderingContext2D) => void;
  darkSqDraw: (ctx: CanvasRenderingContext2D) => void;
  frameDraw: (ctx: CanvasRenderingContext2D) => void;
  tableDraw: (ctx: CanvasRenderingContext2D) => void;
  coordColor: string;
  whitePieceColor: string;
  whiteTrimColor: string;
  blackPieceColor: string;
  blackTrimColor: string;
  frameAccentColor: string;
  sparkPrimary: string;
  sparkSecondary: string;
}

const CHECKERS_THEMES: Record<CheckersStyleId, CheckersThemeSpec> = {
  'indian-royal': {
    id: 'indian-royal',
    bgHex: '#0b0e1f',
    keyHex: '#fff3d6',
    rimHex: '#f59e0b',
    lightSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#fcf7ec');
      g.addColorStop(1, '#efe2c6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(217, 155, 58, 0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    darkSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#0f5152');
      g.addColorStop(1, '#102a45');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    frameDraw: (ctx) => {
      ctx.fillStyle = '#1e1024';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 5;
      ctx.strokeRect(6, 6, 244, 244);
    },
    tableDraw: (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 130);
      g.addColorStop(0, '#17203e');
      g.addColorStop(1, '#090c1c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    },
    coordColor: '#fde047',
    whitePieceColor: '#faf5ea',
    whiteTrimColor: '#ec4899',
    blackPieceColor: '#132a4a',
    blackTrimColor: '#fbbf24',
    frameAccentColor: '#f59e0b',
    sparkPrimary: '#fbbf24',
    sparkSecondary: '#2dd4bf',
  },
  'crystal-palace': {
    id: 'crystal-palace',
    bgHex: '#100824',
    keyHex: '#eef2ff',
    rimHex: '#c084fc',
    lightSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#eef6ff');
      g.addColorStop(1, '#cbdcf8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    },
    darkSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#3b1c6d');
      g.addColorStop(1, '#1e1042');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    frameDraw: (ctx) => {
      ctx.fillStyle = '#1b1136';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 5;
      ctx.strokeRect(7, 7, 242, 242);
    },
    tableDraw: (ctx) => {
      ctx.fillStyle = '#0b0618';
      ctx.fillRect(0, 0, 256, 256);
    },
    coordColor: '#e9d5ff',
    whitePieceColor: '#e0f2fe',
    whiteTrimColor: '#38bdf8',
    blackPieceColor: '#581c87',
    blackTrimColor: '#f472b6',
    frameAccentColor: '#a78bfa',
    sparkPrimary: '#e879f9',
    sparkSecondary: '#38bdf8',
  },
  'emerald-jade': {
    id: 'emerald-jade',
    bgHex: '#041410',
    keyHex: '#ecfdf5',
    rimHex: '#34d399',
    lightSqDraw: (ctx) => {
      ctx.fillStyle = '#e7f5ec';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    darkSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#065f46');
      g.addColorStop(1, '#022c22');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    frameDraw: (ctx) => {
      ctx.fillStyle = '#052e16';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 5;
      ctx.strokeRect(7, 7, 242, 242);
    },
    tableDraw: (ctx) => {
      ctx.fillStyle = '#03120e';
      ctx.fillRect(0, 0, 256, 256);
    },
    coordColor: '#6ee7b7',
    whitePieceColor: '#f0fdf4',
    whiteTrimColor: '#10b981',
    blackPieceColor: '#064e3b',
    blackTrimColor: '#fbbf24',
    frameAccentColor: '#34d399',
    sparkPrimary: '#34d399',
    sparkSecondary: '#fde047',
  },
  'grandmaster-gold': {
    id: 'grandmaster-gold',
    bgHex: '#0f131a',
    keyHex: '#fff7e6',
    rimHex: '#fbbf24',
    lightSqDraw: (ctx) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, 124, 124);
    },
    darkSqDraw: (ctx) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 124, 124);
    },
    frameDraw: (ctx) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.strokeRect(7, 7, 242, 242);
    },
    tableDraw: (ctx) => {
      ctx.fillStyle = '#0c111a';
      ctx.fillRect(0, 0, 256, 256);
    },
    coordColor: '#fbbf24',
    whitePieceColor: '#f8fafc',
    whiteTrimColor: '#e11d48',
    blackPieceColor: '#111827',
    blackTrimColor: '#fbbf24',
    frameAccentColor: '#fbbf24',
    sparkPrimary: '#fde047',
    sparkSecondary: '#f8fafc',
  },
};

function makeCoordLabelTex(
  label: string,
  color: string,
  disposables: THREE.Texture[]
): THREE.CanvasTexture {
  const tex = makeCanvasTex(64, 64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = color;
    ctx.font = '900 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 32, 34);
  });
  disposables.push(tex);
  return tex;
}

function makeSoftSparkTex(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const tex = makeCanvasTex(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,240,180,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
  disposables.push(tex);
  return tex;
}

function sqToWorld(r: number, c: number, out: THREE.Vector3): THREE.Vector3 {
  return out.set((c - 3.5) * BOARD_SQ, 0.08, (r - 3.5) * BOARD_SQ);
}

interface DiscAnim {
  from: THREE.Vector3;
  to: THREE.Vector3;
  elapsed: number;
  duration: number;
  jumpArc: boolean;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface MoveTrailDot {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface LegalMarkerSlot {
  group: THREE.Group;
  quietDisc: THREE.Mesh;
  quietRing: THREE.Mesh;
  capPad: THREE.Mesh;
  capTorus: THREE.Mesh;
  isCapture: boolean;
}

export const game8Checkers: ArcadeGameModule = {
  meta: {
    id: 'royal-checkers-academy',
    title: 'Royal Checkers 3D',
    subtitle: 'Modern Indian Palace · Jumps, Traps & 2P',
    genre: '3D Strategy & Draughts',
    players: '1P vs AI / 2P Pass & Play',
    supportsTwoPlayerCamera: false,
    maxCameraPoses: 1,
    description:
      'Play Classic Checkers in a gleaming Modern Indian & Crystal 3D Palace! Master 12 interactive lessons, Double & Triple Jumps, Pitch Sacrifices, and challenge 3 AI Bots or 2P Pass & Play.',
    controlsSummary: [
      'Tap / Click any glowing checker to jump or slide',
      'Mandatory Jumps + Chain Double/Triple Jumps supported',
      'Includes 12 Kid Tricks, 10 Checkers Words & 4 Board Styles',
    ],
    accentColor: 'emerald',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    const disposablesGeo: THREE.BufferGeometry[] = [];
    const disposablesMat: THREE.Material[] = [];
    const disposablesTex: THREE.Texture[] = [];
    let styleTextures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposablesGeo.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposablesMat.push(m);
      return m;
    };

    const sfx = new SoundEffects(callbacks.soundEnabled);
    let currentStyleId: CheckersStyleId = loadSavedCheckersStyle();
    let theme = CHECKERS_THEMES[currentStyleId];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      throw new Error('WebGL 3D context could not be initialized on this browser.');
    }

    const gl = renderer.getContext();
    let gpuRenderer = '';
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      gpuRenderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    }
    const isSoftwareGl = !gl || /SwiftShader|llvmpipe|Software Rasterizer|WARP/i.test(gpuRenderer);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    if (!isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    const width = Math.max(container.clientWidth || window.innerWidth, 320);
    const height = Math.max(container.clientHeight || window.innerHeight, 240);
    renderer.setSize(width, height, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const hudMount = document.createElement('div');
    hudMount.style.position = 'absolute';
    hudMount.style.inset = '0';
    hudMount.style.pointerEvents = 'none';
    container.appendChild(hudMount);
    const hudRoot: Root = createRoot(hudMount);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme.bgHex);
    scene.fog = new THREE.FogExp2(theme.bgHex, 0.02);

    let envMapRT: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envMapRT = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envMapRT.texture;
        scene.environmentIntensity = 0.72;
        roomEnv.dispose();
        pmrem.dispose();
      } catch {
        envMapRT = null;
      }
    }

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);

    const hemi = new THREE.HemisphereLight('#fff7e6', '#111827', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(theme.keyHex, 2.2);
    keyLight.position.set(7.5, 13.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 32;
      keyLight.shadow.camera.left = -6.5;
      keyLight.shadow.camera.right = 6.5;
      keyLight.shadow.camera.top = 6.5;
      keyLight.shadow.camera.bottom = -6.5;
      keyLight.shadow.bias = -0.0008;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(theme.rimHex, 1.05);
    rimLight.position.set(-8.5, 7, -8.5);
    scene.add(rimLight);

    // Materials
    const lightSqMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        roughness: 0.22,
        metalness: 0.06,
        clearcoat: isSoftwareGl ? 0 : 0.72,
        clearcoatRoughness: 0.18,
      })
    );
    const darkSqMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        roughness: 0.24,
        metalness: 0.12,
        clearcoat: isSoftwareGl ? 0 : 0.78,
        clearcoatRoughness: 0.16,
      })
    );
    const frameMat = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.24 }));
    const tableMat = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.08 }));
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: theme.frameAccentColor, roughness: 0.2, metalness: 0.88 })
    );

    const whiteMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: theme.whitePieceColor,
        roughness: 0.14,
        metalness: 0.16,
        clearcoat: isSoftwareGl ? 0 : 0.82,
      })
    );
    const blackMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: theme.blackPieceColor,
        roughness: 0.16,
        metalness: 0.36,
        clearcoat: isSoftwareGl ? 0 : 0.82,
      })
    );
    const whiteTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: theme.whiteTrimColor, roughness: 0.2, metalness: 0.84 })
    );
    const blackTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: theme.blackTrimColor, roughness: 0.18, metalness: 0.88 })
    );

    const burstGoldMat = trackMat(new THREE.MeshBasicMaterial({ color: theme.sparkPrimary }));
    const burstCyanMat = trackMat(new THREE.MeshBasicMaterial({ color: theme.sparkSecondary }));
    const coordMats: { mat: THREE.MeshBasicMaterial; label: string }[] = [];

    function applyThemeTextures(): void {
      theme = CHECKERS_THEMES[currentStyleId];
      for (const t of styleTextures) t.dispose();
      styleTextures = [];

      const lTex = makeCanvasTex(128, 128, theme.lightSqDraw);
      const dTex = makeCanvasTex(128, 128, theme.darkSqDraw);
      const fTex = makeCanvasTex(256, 256, theme.frameDraw);
      const tTex = makeCanvasTex(256, 256, theme.tableDraw);
      styleTextures.push(lTex, dTex, fTex, tTex);

      lightSqMat.map = lTex;
      lightSqMat.needsUpdate = true;
      darkSqMat.map = dTex;
      darkSqMat.needsUpdate = true;
      frameMat.map = fTex;
      frameMat.needsUpdate = true;
      tableMat.map = tTex;
      tableMat.needsUpdate = true;

      brassMat.color.set(theme.frameAccentColor);
      whiteMat.color.set(theme.whitePieceColor);
      whiteTrimMat.color.set(theme.whiteTrimColor);
      blackMat.color.set(theme.blackPieceColor);
      blackTrimMat.color.set(theme.blackTrimColor);

      (scene.background as THREE.Color).set(theme.bgHex);
      (scene.fog as THREE.FogExp2).color.set(theme.bgHex);
      rimLight.color.set(theme.rimHex);
      keyLight.color.set(theme.keyHex);
      burstGoldMat.color.set(theme.sparkPrimary);
      burstCyanMat.color.set(theme.sparkSecondary);

      for (const cItem of coordMats) {
        const tex = makeCoordLabelTex(cItem.label, theme.coordColor, styleTextures);
        cItem.mat.map = tex;
        cItem.mat.needsUpdate = true;
      }
    }

    // Table, Frame, Brass Grid Bed & 64 Squares (strictly layered below tile top y=+0.080)
    const tableMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(24, 24, 0.5, 48)),
      tableMat
    );
    tableMesh.position.y = -0.38;
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    const boardSpan = BOARD_SQ * 8;
    const frameMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(boardSpan + 1.24, 0.24, boardSpan + 1.24)),
      frameMat
    );
    frameMesh.position.y = -0.08; // top at +0.040
    frameMesh.receiveShadow = true;
    frameMesh.castShadow = true;
    scene.add(frameMesh);

    const trimMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(boardSpan + 0.18, 0.14, boardSpan + 0.18)),
      brassMat
    );
    trimMesh.position.y = -0.015; // top at +0.055 (grout bed 25mm below tiles)
    trimMesh.receiveShadow = true;
    scene.add(trimMesh);

    const tileGeo = trackGeo(new THREE.BoxGeometry(BOARD_SQ * 0.964, 0.16, BOARD_SQ * 0.964));
    const boardClickTargets: THREE.Object3D[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        const tile = new THREE.Mesh(tileGeo, isLight ? lightSqMat : darkSqMat);
        tile.position.set((c - 3.5) * BOARD_SQ, 0, (r - 3.5) * BOARD_SQ); // top at +0.080
        tile.receiveShadow = true;
        tile.userData = { r, c };
        scene.add(tile);
        boardClickTargets.push(tile);
      }
    }

    const labelGeo = trackGeo(new THREE.PlaneGeometry(0.42, 0.42));
    for (let i = 0; i < 8; i++) {
      const fMat = trackMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      coordMats.push({ mat: fMat, label: String.fromCharCode(65 + i) });
      const lblBottom = new THREE.Mesh(labelGeo, fMat);
      lblBottom.rotation.x = -Math.PI / 2;
      lblBottom.position.set((i - 3.5) * BOARD_SQ, 0.048, boardSpan / 2 + 0.34);
      scene.add(lblBottom);

      const rMat = trackMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      coordMats.push({ mat: rMat, label: String(8 - i) });
      const lblLeft = new THREE.Mesh(labelGeo, rMat);
      lblLeft.rotation.x = -Math.PI / 2;
      lblLeft.position.set(-boardSpan / 2 - 0.34, 0.048, (i - 3.5) * BOARD_SQ);
      scene.add(lblLeft);
    }

    // Sculpted Checkers Disc + Maharaja King Crown Geometry
    const discProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.41, 0),
      new THREE.Vector2(0.42, 0.04),
      new THREE.Vector2(0.39, 0.14),
      new THREE.Vector2(0.35, 0.17),
      new THREE.Vector2(0.28, 0.15),
      new THREE.Vector2(0.22, 0.175),
      new THREE.Vector2(0.11, 0.15),
      new THREE.Vector2(0, 0.17),
    ];
    const discGeo = trackGeo(new THREE.LatheGeometry(discProfile, 36));
    const rimRingGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.025, 12, 32));
    const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 1));
    const kalashDomeGeo = trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.17, 0.02),
          new THREE.Vector2(0.2, 0.09),
          new THREE.Vector2(0.12, 0.17),
          new THREE.Vector2(0.03, 0.24),
          new THREE.Vector2(0, 0.29),
        ],
        24
      )
    );

    function buildCheckerMesh(piece: CheckersPiece): THREE.Group {
      const grp = new THREE.Group();
      const mainMat = piece.color === 'w' ? whiteMat : blackMat;
      const trimMat = piece.color === 'w' ? whiteTrimMat : blackTrimMat;

      const base = new THREE.Mesh(discGeo, mainMat);
      base.castShadow = true;
      base.receiveShadow = true;
      grp.add(base);

      const trimRing = new THREE.Mesh(rimRingGeo, trimMat);
      trimRing.rotation.x = Math.PI / 2;
      trimRing.position.y = 0.165;
      grp.add(trimRing);

      if (piece.king) {
        // Double-stacked Royal Crown Disc + Kalash Spire!
        const crown = new THREE.Mesh(discGeo, mainMat);
        crown.position.y = 0.17;
        crown.castShadow = true;
        grp.add(crown);

        const crownRing = new THREE.Mesh(rimRingGeo, trimMat);
        crownRing.rotation.x = Math.PI / 2;
        crownRing.position.y = 0.34;
        grp.add(crownRing);

        const kalash = new THREE.Mesh(kalashDomeGeo, trimMat);
        kalash.position.y = 0.34;
        kalash.castShadow = true;
        grp.add(kalash);
      } else {
        const gem = new THREE.Mesh(gemGeo, trimMat);
        gem.position.y = 0.19;
        gem.scale.set(1, 0.55, 1);
        grp.add(gem);
      }

      return grp;
    }

    // Indicators (Selection, Hover, Legal 3D Quiet Discs, Capture Torus Rings, Hint Arrow)
    const selectMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const selectRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.46, 0.04, 12, 36)),
      selectMat
    );
    selectRing.rotation.x = Math.PI / 2;
    selectRing.position.y = 0.094;
    selectRing.visible = false;
    scene.add(selectRing);

    const hoverMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const hoverRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.41, 0.51, 4)), hoverMat);
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.rotation.z = Math.PI / 4;
    hoverRing.position.y = 0.09;
    hoverRing.visible = false;
    scene.add(hoverRing);

    const lastFromMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const lastToMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const lastSqGeo = trackGeo(new THREE.PlaneGeometry(BOARD_SQ * 0.9, BOARD_SQ * 0.9));
    const lastFromMesh = new THREE.Mesh(lastSqGeo, lastFromMat);
    lastFromMesh.rotation.x = -Math.PI / 2;
    lastFromMesh.position.y = 0.084;
    lastFromMesh.visible = false;
    scene.add(lastFromMesh);

    const lastToMesh = new THREE.Mesh(lastSqGeo, lastToMat);
    lastToMesh.rotation.x = -Math.PI / 2;
    lastToMesh.position.y = 0.085;
    lastToMesh.visible = false;
    scene.add(lastToMesh);

    const quietDiscGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.045, 24));
    const quietDiscMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#10b981',
        emissive: '#34d399',
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    );
    const quietOuterRingGeo = trackGeo(new THREE.RingGeometry(0.27, 0.36, 28));
    const quietOuterRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#6ee7b7',
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const capturePadGeo = trackGeo(new THREE.RingGeometry(0.36, 0.51, 28));
    const capturePadMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fb7185',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const captureTorusGeo = trackGeo(new THREE.TorusGeometry(0.43, 0.042, 10, 28));
    const captureTorusMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f43f5e',
        emissive: '#fb7185',
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    const legalMarkerPool: LegalMarkerSlot[] = [];
    for (let i = 0; i < 16; i++) {
      const group = new THREE.Group();
      const quietDisc = new THREE.Mesh(quietDiscGeo, quietDiscMat);
      quietDisc.position.y = 0.03;
      group.add(quietDisc);

      const quietRing = new THREE.Mesh(quietOuterRingGeo, quietOuterRingMat);
      quietRing.rotation.x = -Math.PI / 2;
      quietRing.position.y = 0.012;
      group.add(quietRing);

      const capPad = new THREE.Mesh(capturePadGeo, capturePadMat);
      capPad.rotation.x = -Math.PI / 2;
      capPad.position.y = 0.014;
      capPad.visible = false;
      group.add(capPad);

      const capTorus = new THREE.Mesh(captureTorusGeo, captureTorusMat);
      capTorus.rotation.x = Math.PI / 2;
      capTorus.position.y = 0.06;
      capTorus.visible = false;
      group.add(capTorus);

      group.position.y = 0.082;
      group.visible = false;
      scene.add(group);
      legalMarkerPool.push({
        group,
        quietDisc,
        quietRing,
        capPad,
        capTorus,
        isCapture: false,
      });
    }

    // Hint 3D Arrow
    const hintArrowGroup = new THREE.Group();
    const hintMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.95 })
    );
    const hintFromRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.36, 0.49, 28)), hintMat);
    hintFromRing.rotation.x = -Math.PI / 2;
    hintFromRing.position.y = 0.11;
    hintArrowGroup.add(hintFromRing);
    const hintToRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.36, 0.49, 28)), hintMat);
    hintToRing.rotation.x = -Math.PI / 2;
    hintToRing.position.y = 0.11;
    hintArrowGroup.add(hintToRing);
    const hintShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1, 14)), hintMat);
    hintShaft.rotation.x = Math.PI / 2;
    hintArrowGroup.add(hintShaft);
    const hintTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.45, 16)), hintMat);
    hintTip.rotation.x = Math.PI / 2;
    hintArrowGroup.add(hintTip);
    hintArrowGroup.visible = false;
    scene.add(hintArrowGroup);

    // Particles + Ambient Dust
    const burstGeo = trackGeo(new THREE.OctahedronGeometry(0.08, 0));
    const particles: BurstParticle[] = [];
    const sparkTex = makeSoftSparkTex(disposablesTex);
    const ambientCount = 36;
    const ambientPositions = new Float32Array(ambientCount * 3);
    for (let i = 0; i < ambientCount; i++) {
      ambientPositions[i * 3] = (Math.random() - 0.5) * 14;
      ambientPositions[i * 3 + 1] = 0.6 + Math.random() * 4.5;
      ambientPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const ambientGeo = trackGeo(new THREE.BufferGeometry());
    ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPositions, 3));
    const ambientMat = trackMat(
      new THREE.PointsMaterial({
        map: sparkTex,
        color: '#fde68a',
        size: 0.2,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(new THREE.Points(ambientGeo, ambientMat));

    applyThemeTextures();

    const pieceMeshes = new Map<
      number,
      { group: THREE.Group; piece: CheckersPiece; r: number; c: number }
    >();
    const activeAnims = new Map<number, DiscAnim>();

    const trailDotGeo = trackGeo(new THREE.SphereGeometry(0.085, 12, 10));
    const trailDotMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.92 })
    );
    const trailDots: MoveTrailDot[] = [];

    function spawnMoveTrail(pair: { from: Square; to: Square }, isJump: boolean): void {
      const pFrom = sqToWorld(pair.from.r, pair.from.c, new THREE.Vector3());
      const pTo = sqToWorld(pair.to.r, pair.to.c, new THREE.Vector3());
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const m = new THREE.Mesh(trailDotGeo, trailDotMat.clone());
        m.position.lerpVectors(pFrom, pTo, t);
        m.position.y += 0.14 + Math.sin(t * Math.PI) * (isJump ? 0.95 : 0.45);
        scene.add(m);
        trailDots.push({ mesh: m, life: -t * 0.12, maxLife: 0.9 });
      }
    }

    function spawnBurst(pos: THREE.Vector3, count: number, accent = false): void {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(burstGeo, accent && i % 2 === 0 ? burstCyanMat : burstGoldMat);
        mesh.position.copy(pos).add(new THREE.Vector3(0, 0.3, 0));
        scene.add(mesh);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 2.8;
        particles.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(angle) * speed,
            2.4 + Math.random() * 2.8,
            Math.sin(angle) * speed
          ),
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
        });
      }
    }

    // ---------- Game State ----------
    let checkersState: CheckersState = createInitialCheckersState();
    let historyStack: {
      state: CheckersState;
      lastMove: { from: Square; to: Square } | null;
      stepIndex: number;
      chainLockedSq: Square | null;
    }[] = [];

    let selectedSq: Square | null = null;
    let legalMovesForSelected: CheckersMove[] = [];
    let chainLockedSq: Square | null = null;
    let lastMovePair: { from: Square; to: Square } | null = null;
    let activeHintMove: CheckersMove | null = null;
    let hoveredSq: Square | null = null;
    let botTimer: number | null = null;
    let replyTimer: number | null = null;

    const initialCompleted = loadCompletedCheckersIds();
    const initialRank = getCheckersRank(initialCompleted.length);

    let hudState: CheckersHudState = {
      phase: 'title',
      mode: 'lesson',
      activeTab: 'basics',
      styleId: currentStyleId,
      controlMode: callbacks.controlMode,
      selectedLessonId: CHECKERS_LESSONS[0].id,
      completedIds: initialCompleted,
      totalLessonsCount: CHECKERS_LESSONS.length,
      rankTitle: initialRank.title,
      rankColor: initialRank.badgeColor,
      stepIndex: 0,
      totalSteps: CHECKERS_LESSONS[0].steps.length,
      botDifficulty: 'easy',
      playerColor: 'w',
      turn: 'w',
      botThinking: false,
      mustJump: false,
      inChainJump: false,
      coachText: 'Pick a Checkers Lesson, Jump Combo, Trick, or Play Match!',
      coachTone: 'info',
      wordTerm: CHECKERS_LESSONS[0].wordTerm,
      wordMeaning: CHECKERS_LESSONS[0].wordMeaning,
      whiteCount: 12,
      whiteKings: 0,
      blackCount: 12,
      blackKings: 0,
      canUndo: false,
      cameraAngle: 'classic',
      resultTitle: '',
      resultDetail: '',
      resultWin: true,
      moveCount: 0,
    };

    function clearTimers(): void {
      if (botTimer !== null) {
        window.clearTimeout(botTimer);
        botTimer = null;
      }
      if (replyTimer !== null) {
        window.clearTimeout(replyTimer);
        replyTimer = null;
      }
    }

    function syncBoardMeshes(animateJump: boolean): void {
      const seenIds = new Set<number>();
      let movedPiece = false;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = checkersState.board[r][c];
          if (!piece) continue;
          seenIds.add(piece.id);

          let entry = pieceMeshes.get(piece.id);
          let preservedPos: THREE.Vector3 | null = null;
          if (entry && entry.piece.king !== piece.king) {
            preservedPos = entry.group.position.clone();
            scene.remove(entry.group);
            pieceMeshes.delete(piece.id);
            entry = undefined;
          }

          const targetPos = sqToWorld(r, c, new THREE.Vector3());
          if (!entry) {
            const grp = buildCheckerMesh(piece);
            grp.userData.pieceId = piece.id;
            grp.position.copy(preservedPos ?? targetPos);
            scene.add(grp);
            entry = { group: grp, piece: { ...piece }, r, c };
            pieceMeshes.set(piece.id, entry);
            if (preservedPos && preservedPos.distanceToSquared(targetPos) > 0.01) {
              movedPiece = true;
              activeAnims.set(piece.id, {
                from: preservedPos,
                to: targetPos,
                elapsed: 0,
                duration: animateJump ? 0.44 : 0.34,
                jumpArc: animateJump,
              });
            }
          } else {
            entry.r = r;
            entry.c = c;
            const distSq = entry.group.position.distanceToSquared(targetPos);
            if (distSq > 0.01) {
              movedPiece = true;
              activeAnims.set(piece.id, {
                from: entry.group.position.clone(),
                to: targetPos,
                elapsed: 0,
                duration: animateJump ? 0.44 : 0.34,
                jumpArc: animateJump,
              });
            }
          }
        }
      }

      if (movedPiece && lastMovePair) {
        spawnMoveTrail(lastMovePair, animateJump);
      }

      for (const [id, entry] of pieceMeshes.entries()) {
        if (!seenIds.has(id)) {
          spawnBurst(entry.group.position, 18, false);
          scene.remove(entry.group);
          pieceMeshes.delete(id);
          activeAnims.delete(id);
        }
      }

      if (lastMovePair) {
        sqToWorld(lastMovePair.from.r, lastMovePair.from.c, _vec3A);
        lastFromMesh.position.set(_vec3A.x, 0.084, _vec3A.z);
        lastFromMesh.visible = true;
        sqToWorld(lastMovePair.to.r, lastMovePair.to.c, _vec3A);
        lastToMesh.position.set(_vec3A.x, 0.085, _vec3A.z);
        lastToMesh.visible = true;
      } else {
        lastFromMesh.visible = false;
        lastToMesh.visible = false;
      }

      legalMarkerPool.forEach((slot) => (slot.group.visible = false));
      if (selectedSq) {
        sqToWorld(selectedSq.r, selectedSq.c, _vec3A);
        selectRing.position.set(_vec3A.x, 0.094, _vec3A.z);
        selectRing.visible = true;

        let idx = 0;
        for (const mv of legalMovesForSelected) {
          if (idx >= legalMarkerPool.length) break;
          const slot = legalMarkerPool[idx++];
          const isCap = mv.captures.length > 0;
          slot.isCapture = isCap;
          slot.quietDisc.visible = !isCap;
          slot.quietRing.visible = !isCap;
          slot.capPad.visible = isCap;
          slot.capTorus.visible = isCap;
          sqToWorld(mv.to.r, mv.to.c, _vec3B);
          slot.group.position.set(_vec3B.x, 0.082, _vec3B.z);
          slot.group.visible = true;
        }
      } else {
        selectRing.visible = false;
      }

      if (activeHintMove) {
        const pFrom = sqToWorld(activeHintMove.from.r, activeHintMove.from.c, _vec3A);
        const pTo = sqToWorld(activeHintMove.to.r, activeHintMove.to.c, _vec3B);
        hintFromRing.position.set(pFrom.x, 0.11, pFrom.z);
        hintToRing.position.set(pTo.x, 0.11, pTo.z);

        const dx = pTo.x - pFrom.x;
        const dz = pTo.z - pFrom.z;
        const dist = Math.hypot(dx, dz) || 1;
        const midX = (pFrom.x + pTo.x) * 0.5;
        const midZ = (pFrom.z + pTo.z) * 0.5;
        const yaw = Math.atan2(dx, dz);

        hintShaft.scale.set(1, Math.max(0.2, dist - 0.55), 1);
        hintShaft.position.set(midX - (dx / dist) * 0.15, 0.3, midZ - (dz / dist) * 0.15);
        hintShaft.rotation.set(Math.PI / 2, 0, -yaw);

        hintTip.position.set(pTo.x - (dx / dist) * 0.22, 0.3, pTo.z - (dz / dist) * 0.22);
        hintTip.rotation.set(Math.PI / 2, 0, -yaw);
        hintArrowGroup.visible = true;
      } else {
        hintArrowGroup.visible = false;
      }
    }

    function updatePieceCountsAndTurn(): void {
      const counts = countPieces(checkersState.board);
      hudState.whiteCount = counts.wMen + counts.wKings;
      hudState.whiteKings = counts.wKings;
      hudState.blackCount = counts.bMen + counts.bKings;
      hudState.blackKings = counts.bKings;
      hudState.turn = checkersState.turn;
      hudState.mustJump = hasAnyCaptureForSide(checkersState);
      hudState.inChainJump = chainLockedSq !== null;
    }

    function rebuildAllPieces(): void {
      activeAnims.clear();
      for (const entry of pieceMeshes.values()) scene.remove(entry.group);
      pieceMeshes.clear();
      syncBoardMeshes(false);
    }

    function renderHud(): void {
      hudRoot.render(
        React.createElement(CheckersHudOverlay, {
          state: hudState,
          onSelectTab: (tab) => {
            hudState = { ...hudState, activeTab: tab };
            renderHud();
          },
          onSelectStyle: (styleId) => {
            if (styleId === currentStyleId) return;
            currentStyleId = styleId;
            saveCheckersStyle(styleId);
            applyThemeTextures();
            rebuildAllPieces();
            sfx.playLumPickup(1);
            hudState = { ...hudState, styleId };
            renderHud();
          },
          onStartLesson: (id) => startLesson(id),
          onBotConfigChange: (difficulty, color) => {
            hudState = { ...hudState, botDifficulty: difficulty, playerColor: color };
            renderHud();
          },
          onStartMatch: (mode, difficulty, color) => startMatch(mode, difficulty, color),
          onRequestHint: () => handleRequestHint(),
          onUndo: () => handleUndo(),
          onReset: () => handleReset(),
          onCycleCamera: () => {
            const order: CheckersCameraAngle[] = ['classic', 'overhead', 'flipped'];
            const next = order[(order.indexOf(hudState.cameraAngle) + 1) % order.length];
            hudState = { ...hudState, cameraAngle: next };
            renderHud();
          },
          onOpenMenu: () => {
            clearTimers();
            hudState = { ...hudState, phase: 'title' };
            renderHud();
          },
          onNextLesson: () => {
            const idx = CHECKERS_LESSONS.findIndex((l) => l.id === hudState.selectedLessonId);
            const next = CHECKERS_LESSONS[(idx + 1) % CHECKERS_LESSONS.length];
            startLesson(next.id);
          },
          onControlModeChange: (mode) => {
            hudState = { ...hudState, controlMode: mode };
            callbacks.onRequestControlModeChange(mode);
            renderHud();
          },
          onExitToLobby: callbacks.onExitToLobby,
        })
      );
    }

    function getCurrentLesson(): CheckersLesson {
      return CHECKERS_LESSONS.find((l) => l.id === hudState.selectedLessonId) ?? CHECKERS_LESSONS[0];
    }

    function startLesson(lessonId: string): void {
      sfx.unlock();
      clearTimers();
      activeAnims.clear();
      const lesson = CHECKERS_LESSONS.find((l) => l.id === lessonId) ?? CHECKERS_LESSONS[0];
      checkersState = createStateFromSetup(lesson.setup, lesson.playerColor);
      historyStack = [];
      selectedSq = null;
      legalMovesForSelected = [];
      chainLockedSq = null;
      lastMovePair = null;
      activeHintMove = null;

      hudState = {
        ...hudState,
        phase: 'playing',
        mode: 'lesson',
        selectedLessonId: lesson.id,
        stepIndex: 0,
        totalSteps: lesson.steps.length,
        playerColor: lesson.playerColor,
        botThinking: false,
        coachText: lesson.steps[0].coachPrompt,
        coachTone: 'info',
        wordTerm: lesson.wordTerm,
        wordMeaning: lesson.wordMeaning,
        canUndo: false,
        cameraAngle: 'classic',
        moveCount: 0,
      };
      updatePieceCountsAndTurn();
      syncBoardMeshes(false);
      renderHud();
    }

    function startMatch(
      mode: 'bot' | 'pvp',
      difficulty: CheckersDifficulty,
      playerColor: CheckersColor
    ): void {
      sfx.unlock();
      clearTimers();
      activeAnims.clear();
      checkersState = createInitialCheckersState();
      historyStack = [];
      selectedSq = null;
      legalMovesForSelected = [];
      chainLockedSq = null;
      lastMovePair = null;
      activeHintMove = null;

      hudState = {
        ...hudState,
        phase: 'playing',
        mode,
        botDifficulty: difficulty,
        playerColor,
        botThinking: mode === 'bot' && playerColor === 'b',
        coachText:
          mode === 'pvp'
            ? '2-Player Pass & Play! Pearl Ivory moves first—remember, jumps are mandatory!'
            : playerColor === 'w'
            ? 'Your turn! Advance toward the center and watch for Double Jumps!'
            : 'Coach Bot moves first!',
        coachTone: 'info',
        wordTerm: 'Forced Jump',
        wordMeaning: 'Whenever a jump is open, you must take it!',
        canUndo: false,
        cameraAngle: mode === 'bot' && playerColor === 'b' ? 'flipped' : 'classic',
        moveCount: 0,
      };
      updatePieceCountsAndTurn();
      syncBoardMeshes(false);
      renderHud();

      if (mode === 'bot' && playerColor === 'b') {
        scheduleBotTurn();
      }
    }

    function scheduleBotTurn(): void {
      clearTimers();
      hudState = { ...hudState, botThinking: true };
      renderHud();
      botTimer = window.setTimeout(() => {
        botTimer = null;
        if (hudState.phase !== 'playing') return;
        const mv = chooseCheckersBotMove(checkersState, hudState.botDifficulty);
        if (!mv) {
          finishMatchCheck();
          return;
        }
        checkersState = applyFullMove(checkersState, mv);
        lastMovePair = { from: mv.from, to: mv.to };
        selectedSq = null;
        legalMovesForSelected = [];
        chainLockedSq = null;
        activeHintMove = null;
        if (mv.captures.length > 0) sfx.playCageBreak();
        else sfx.playJump();
        if (mv.promotes) {
          spawnBurst(sqToWorld(mv.to.r, mv.to.c, new THREE.Vector3()), 24, true);
        }

        hudState.botThinking = false;
        hudState.moveCount += 1;
        updatePieceCountsAndTurn();

        const winner = getCheckersWinner(checkersState);
        if (winner) {
          finishMatchWithWinner(winner);
          syncBoardMeshes(mv.captures.length > 0);
          renderHud();
          return;
        }

        hudState.coachText = hudState.mustJump
          ? 'Forced Jump open for you! Tap the highlighted checker and take the capture!'
          : mv.captures.length >= 2
          ? 'Coach Bot landed a Multi-Jump! Watch out for back-row defenses!'
          : 'Your turn! Aim for the center or build a Double Jump trap!';
        hudState.coachTone = hudState.mustJump ? 'hint' : 'info';
        syncBoardMeshes(mv.captures.length > 0);
        renderHud();
      }, 460);
    }

    function finishMatchWithWinner(winner: CheckersColor): void {
      const userWon = hudState.mode === 'pvp' || winner === hudState.playerColor;
      if (userWon) sfx.playVictory();
      else sfx.playHurt();

      hudState = {
        ...hudState,
        phase: 'game-over',
        botThinking: false,
        resultTitle:
          hudState.mode === 'pvp'
            ? winner === 'w'
              ? 'Pearl Ivory Wins!'
              : 'Peacock Sapphire Wins!'
            : userWon
            ? 'ROYAL VICTORY!'
            : 'Coach Bot Wins!',
        resultDetail: userWon
          ? `Awesome Checkers match finished in ${hudState.moveCount} moves!`
          : 'Great match! Try asking Coach Hint for Double Jumps & Pitch tricks next time.',
        resultWin: userWon,
      };
    }

    function finishMatchCheck(): void {
      const winner = getCheckersWinner(checkersState);
      if (winner) {
        finishMatchWithWinner(winner);
        renderHud();
      }
    }

    function executePlayerStep(mv: CheckersMove): void {
      historyStack.push({
        state: {
          board: checkersState.board.map((row) => row.map((p) => (p ? { ...p } : null))),
          turn: checkersState.turn,
        },
        lastMove: lastMovePair,
        stepIndex: hudState.stepIndex,
        chainLockedSq,
      });

      if (hudState.mode === 'lesson') {
        const lesson = getCurrentLesson();
        const step = lesson.steps[hudState.stepIndex];
        const ok =
          step.expectedFrom === sqName(mv.from.r, mv.from.c) &&
          step.expectedTo === sqName(mv.to.r, mv.to.c);

        if (!ok) {
          historyStack.pop();
          sfx.playHurt();
          hudState = {
            ...hudState,
            coachText: step.wrongMoveTip,
            coachTone: 'warn',
          };
          renderHud();
          return;
        }

        const res = applyCheckersStep(checkersState, mv);
        checkersState = res.nextState;
        lastMovePair = { from: mv.from, to: mv.to };
        activeHintMove = null;
        chainLockedSq = res.canContinueJump ? mv.to : null;

        if (res.crowned) {
          sfx.playVictory();
          spawnBurst(sqToWorld(mv.to.r, mv.to.c, new THREE.Vector3()), 28, true);
        } else if (mv.captures.length > 0) {
          sfx.playCageBreak();
        } else {
          sfx.playLumPickup(hudState.stepIndex);
        }

        const nextIdx = hudState.stepIndex + 1;
        if (nextIdx >= lesson.steps.length) {
          const updatedIds = saveCompletedCheckersId(lesson.id);
          const rank = getCheckersRank(updatedIds.length);
          sfx.playVictory();
          spawnBurst(sqToWorld(mv.to.r, mv.to.c, new THREE.Vector3()), 32, true);
          selectedSq = null;
          legalMovesForSelected = [];
          chainLockedSq = null;

          hudState = {
            ...hudState,
            phase: 'lesson-complete',
            completedIds: updatedIds,
            rankTitle: rank.title,
            rankColor: rank.badgeColor,
            canUndo: true,
            resultTitle: `${lesson.title} Complete!`,
            resultDetail: lesson.rewardText,
            resultWin: true,
          };
          updatePieceCountsAndTurn();
          syncBoardMeshes(mv.captures.length > 0);
          renderHud();
          return;
        }

        if (chainLockedSq) {
          selectedSq = chainLockedSq;
          legalMovesForSelected = getStepMovesForPiece(
            checkersState,
            chainLockedSq.r,
            chainLockedSq.c,
            chainLockedSq
          ).moves;
        } else {
          selectedSq = null;
          legalMovesForSelected = [];
        }

        hudState = {
          ...hudState,
          stepIndex: nextIdx,
          canUndo: true,
          botThinking: Boolean(step.reply),
          coachText: step.reply?.banner ?? lesson.steps[nextIdx].coachPrompt,
          coachTone: 'great',
        };
        updatePieceCountsAndTurn();
        syncBoardMeshes(mv.captures.length > 0);
        renderHud();

        if (step.reply) {
          const rSpec = step.reply;
          replyTimer = window.setTimeout(() => {
            replyTimer = null;
            if (hudState.phase !== 'playing') return;
            const rf = parseSq(rSpec.from);
            const rt = parseSq(rSpec.to);
            const rMoves = getStepMovesForPiece(checkersState, rf.r, rf.c, null).moves;
            const rMv = rMoves.find((m) => sameSq(m.to, rt));
            if (rMv) {
              checkersState = applyCheckersStep(checkersState, rMv).nextState;
              lastMovePair = { from: rf, to: rt };
              sfx.playJump();
            }
            hudState = {
              ...hudState,
              botThinking: false,
              coachText: lesson.steps[nextIdx].coachPrompt,
              coachTone: 'info',
            };
            updatePieceCountsAndTurn();
            syncBoardMeshes(true);
            renderHud();
          }, 560);
        }
        return;
      }

      // Live Bot or 2P Pass & Play Match
      const res = applyCheckersStep(checkersState, mv);
      checkersState = res.nextState;
      lastMovePair = { from: mv.from, to: mv.to };
      activeHintMove = null;

      if (res.crowned) {
        sfx.playVictory();
        spawnBurst(sqToWorld(mv.to.r, mv.to.c, new THREE.Vector3()), 28, true);
      } else if (mv.captures.length > 0) {
        sfx.playCageBreak();
      } else {
        sfx.playLumPickup(0);
      }

      if (res.canContinueJump) {
        // Multi-Jump Chain continues immediately on the same piece!
        chainLockedSq = mv.to;
        selectedSq = mv.to;
        legalMovesForSelected = getStepMovesForPiece(
          checkersState,
          mv.to.r,
          mv.to.c,
          chainLockedSq
        ).moves;
        hudState = {
          ...hudState,
          canUndo: true,
          coachText: 'CHAIN JUMP! Keep hopping with the same checker!',
          coachTone: 'great',
        };
        updatePieceCountsAndTurn();
        syncBoardMeshes(true);
        renderHud();
        return;
      }

      chainLockedSq = null;
      selectedSq = null;
      legalMovesForSelected = [];
      hudState.moveCount += 1;
      hudState.canUndo = true;
      updatePieceCountsAndTurn();

      const winner = getCheckersWinner(checkersState);
      if (winner) {
        finishMatchWithWinner(winner);
        syncBoardMeshes(mv.captures.length > 0);
        renderHud();
        return;
      }

      if (hudState.mode === 'bot' && checkersState.turn !== hudState.playerColor) {
        hudState.coachText = res.crowned
          ? 'LONG LIVE THE KING! Coach Bot is planning a reply...'
          : 'Coach Bot is planning its move...';
        hudState.coachTone = res.crowned ? 'great' : 'info';
        syncBoardMeshes(mv.captures.length > 0);
        scheduleBotTurn();
      } else {
        hudState.coachText = hudState.mustJump
          ? `${checkersState.turn === 'w' ? 'Pearl Ivory' : 'Peacock Sapphire'} has a Forced Jump!`
          : `${checkersState.turn === 'w' ? 'Pearl Ivory' : 'Peacock Sapphire'} to move!`;
        hudState.coachTone = hudState.mustJump ? 'hint' : 'info';
        syncBoardMeshes(mv.captures.length > 0);
        renderHud();
      }
    }

    function handleSquareTap(r: number, c: number): void {
      if (hudState.phase !== 'playing' || hudState.botThinking) return;
      if (hudState.mode === 'bot' && checkersState.turn !== hudState.playerColor) return;
      sfx.unlock();

      if (selectedSq) {
        const mv = legalMovesForSelected.find((m) => m.to.r === r && m.to.c === c);
        if (mv) {
          executePlayerStep(mv);
          return;
        }
      }

      // During a chain multi-jump, player must finish jumping with the locked checker
      if (chainLockedSq) {
        selectedSq = chainLockedSq;
        legalMovesForSelected = getStepMovesForPiece(
          checkersState,
          chainLockedSq.r,
          chainLockedSq.c,
          chainLockedSq
        ).moves;
        syncBoardMeshes(false);
        return;
      }

      const piece = checkersState.board[r][c];
      if (piece && piece.color === checkersState.turn) {
        const { moves, mustJumpAny } = getStepMovesForPiece(checkersState, r, c, null);
        if (mustJumpAny && moves.length === 0) {
          sfx.playHurt();
          hudState = {
            ...hudState,
            coachText: 'Forced Jump rule! Pick a checker that can capture an enemy!',
            coachTone: 'warn',
          };
          renderHud();
          return;
        }
        selectedSq = { r, c };
        legalMovesForSelected = moves;
        sfx.playJump();
        syncBoardMeshes(false);
      } else {
        selectedSq = null;
        legalMovesForSelected = [];
        syncBoardMeshes(false);
      }
    }

    function handleRequestHint(): void {
      if (hudState.phase !== 'playing' || hudState.botThinking) return;
      sfx.unlock();
      sfx.playLumPickup(2);

      if (hudState.mode === 'lesson') {
        const lesson = getCurrentLesson();
        const step = lesson.steps[hudState.stepIndex];
        const from = parseSq(step.expectedFrom);
        const to = parseSq(step.expectedTo);
        activeHintMove = { from, to, path: [from, to], captures: [], promotes: false };
        selectedSq = from;
        legalMovesForSelected = getStepMovesForPiece(
          checkersState,
          from.r,
          from.c,
          chainLockedSq
        ).moves;
        hudState = { ...hudState, coachText: step.hintNote, coachTone: 'hint' };
        syncBoardMeshes(false);
        renderHud();
        return;
      }

      const best = findCheckersHintMove(checkersState, chainLockedSq);
      if (best) {
        activeHintMove = best;
        selectedSq = best.from;
        legalMovesForSelected = getStepMovesForPiece(
          checkersState,
          best.from.r,
          best.from.c,
          chainLockedSq
        ).moves;
        hudState = {
          ...hudState,
          coachText:
            best.captures.length > 0
              ? `Coach Hint: Jump ${sqName(best.from.r, best.from.c)} to ${sqName(best.to.r, best.to.c)} to capture!`
              : `Coach Hint: Advance ${sqName(best.from.r, best.from.c)} to ${sqName(best.to.r, best.to.c)} toward the King Row!`,
          coachTone: 'hint',
        };
        syncBoardMeshes(false);
        renderHud();
      }
    }

    function handleUndo(): void {
      if (historyStack.length === 0 || hudState.botThinking) return;
      clearTimers();
      activeAnims.clear();
      const prev = historyStack.pop()!;
      checkersState = prev.state;
      lastMovePair = prev.lastMove;
      chainLockedSq = prev.chainLockedSq;
      selectedSq = chainLockedSq;
      legalMovesForSelected = chainLockedSq
        ? getStepMovesForPiece(checkersState, chainLockedSq.r, chainLockedSq.c, chainLockedSq).moves
        : [];
      activeHintMove = null;

      hudState = {
        ...hudState,
        phase: 'playing',
        stepIndex: prev.stepIndex,
        canUndo: historyStack.length > 0,
        coachText:
          hudState.mode === 'lesson'
            ? getCurrentLesson().steps[prev.stepIndex]?.coachPrompt ?? ''
            : 'Undid last move! Pick your next step!',
        coachTone: 'info',
      };
      updatePieceCountsAndTurn();
      syncBoardMeshes(false);
      renderHud();
    }

    function handleReset(): void {
      if (hudState.mode === 'lesson') startLesson(hudState.selectedLessonId);
      else startMatch(hudState.mode, hudState.botDifficulty, hudState.playerColor);
    }

    // Raycaster Input (Pointer + Motion)
    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    function pickBoardSquare(clientX: number, clientY: number): Square | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);

      if (pieceMeshes.size > 0) {
        const pieceRoots: THREE.Object3D[] = [];
        for (const entry of pieceMeshes.values()) pieceRoots.push(entry.group);
        const pieceHits = raycaster.intersectObjects(pieceRoots, true);
        if (pieceHits.length > 0) {
          let obj: THREE.Object3D | null = pieceHits[0].object;
          while (obj && typeof obj.userData.pieceId !== 'number') {
            obj = obj.parent;
          }
          if (obj && typeof obj.userData.pieceId === 'number') {
            const hitEntry = pieceMeshes.get(obj.userData.pieceId);
            if (hitEntry && hitEntry.piece.color === checkersState.turn) {
              return { r: hitEntry.r, c: hitEntry.c };
            }
          }
        }
      }

      const hits = raycaster.intersectObjects(boardClickTargets, false);
      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        return typeof ud.r === 'number' && typeof ud.c === 'number' ? { r: ud.r, c: ud.c } : null;
      }

      const bedHits = raycaster.intersectObject(trimMesh, false);
      if (bedHits.length > 0) {
        const pt = bedHits[0].point;
        const c = Math.round(pt.x / BOARD_SQ + 3.5);
        const r = Math.round(pt.z / BOARD_SQ + 3.5);
        if (r >= 0 && r < 8 && c >= 0 && c < 8) return { r, c };
      }

      return null;
    }

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      hoveredSq = pickBoardSquare(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 28) return;
      const sq = pickBoardSquare(e.clientX, e.clientY);
      if (sq) handleSquareTap(sq.r, sq.c);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let motionFistDwell = 0;
    let motionCooldown = 0;
    function handleMotionFrame(frame: MotionInputFrame): void {
      if (hudState.controlMode !== 'camera' || hudState.phase !== 'playing') return;
      if (!frame.active || !frame.hasPose) return;

      const rect = renderer.domElement.getBoundingClientRect();
      hoveredSq = pickBoardSquare(
        rect.left + frame.cursorX * rect.width,
        rect.top + frame.cursorY * rect.height
      );

      if (motionCooldown > 0) return;
      if (frame.punchTriggered && hoveredSq) {
        handleSquareTap(hoveredSq.r, hoveredSq.c);
        motionCooldown = 0.5;
        motionFistDwell = 0;
      } else if (frame.fistHeld && hoveredSq) {
        motionFistDwell += 0.016;
        if (motionFistDwell >= 1.1) {
          handleSquareTap(hoveredSq.r, hoveredSq.c);
          motionCooldown = 0.6;
          motionFistDwell = 0;
        }
      } else {
        motionFistDwell = 0;
      }
    }

    let viewportW = width;
    let viewportH = height;
    const updateSize = () => {
      viewportW = Math.max(container.clientWidth || window.innerWidth, 320);
      viewportH = Math.max(container.clientHeight || window.innerHeight, 240);
      renderer.setSize(viewportW, viewportH, false);
      const aspect = viewportW / viewportH;
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 52 : aspect > 2.25 ? 47 : 42;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    updateSize();

    syncBoardMeshes(false);
    renderHud();

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (motionCooldown > 0) motionCooldown = Math.max(0, motionCooldown - dt);

      const aspect = viewportW / viewportH;
      const portraitExtra = aspect < 1 ? (1 - aspect) * 6.5 : 0;
      const wideExtra = aspect > 2.25 ? (aspect - 2.15) * 1.1 : 0;
      const isFlipped = hudState.cameraAngle === 'flipped';
      const isTop = hudState.cameraAngle === 'overhead';
      const signZ = isFlipped ? -1 : 1;

      if (hudState.phase === 'title' || hudState.phase === 'lesson-complete') {
        const orbit = now * 0.00028;
        _camTarget.set(
          Math.sin(orbit) * (8.4 + wideExtra * 0.5),
          8.6 + portraitExtra * 0.4 + wideExtra * 0.45,
          Math.cos(orbit) * (8.4 + wideExtra * 0.5)
        );
        _lookTarget.set(0, 0.16, 0);
      } else if (isTop) {
        _camTarget.set(0, 13.6 + portraitExtra + wideExtra * 0.8, 1.2 * signZ);
        _lookTarget.set(0, 0, 0);
      } else {
        const driftX = Math.sin(now * 0.00045) * 0.3;
        _camTarget.set(
          driftX,
          8.8 + portraitExtra * 0.6 + wideExtra * 0.55,
          (9.1 + portraitExtra * 0.5 + wideExtra * 0.45) * signZ
        );
        _lookTarget.set(0, 0.1, -0.3 * signZ);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTarget.x, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTarget.y, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTarget.z, 5.5, dt);
      camera.lookAt(_lookTarget);

      const posAttr = ambientGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < ambientCount; i++) {
        let ay = posAttr.getY(i) + dt * 0.22;
        if (ay > 5.0) ay = 0.4;
        posAttr.setY(i, ay);
      }
      posAttr.needsUpdate = true;

      for (const [id, anim] of activeAnims.entries()) {
        const entry = pieceMeshes.get(id);
        if (!entry) {
          activeAnims.delete(id);
          continue;
        }
        anim.elapsed += dt;
        const t = Math.min(1, anim.elapsed / anim.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        entry.group.position.lerpVectors(anim.from, anim.to, eased);
        entry.group.position.y += Math.sin(t * Math.PI) * (anim.jumpArc ? 1.45 : 0.35);
        if (t >= 1) {
          entry.group.position.copy(anim.to);
          activeAnims.delete(id);
        }
      }

      if (selectedSq && hudState.phase === 'playing') {
        const p = checkersState.board[selectedSq.r][selectedSq.c];
        if (p && !activeAnims.has(p.id)) {
          const entry = pieceMeshes.get(p.id);
          if (entry) {
            entry.group.position.y = THREE.MathUtils.damp(
              entry.group.position.y,
              0.24 + Math.sin(now * 0.007) * 0.05,
              12,
              dt
            );
          }
        }
      }

      if (hoveredSq && hudState.phase === 'playing') {
        sqToWorld(hoveredSq.r, hoveredSq.c, _vec3A);
        hoverRing.position.set(_vec3A.x, 0.09, _vec3A.z);
        hoverRing.visible = true;
      } else {
        hoverRing.visible = false;
      }

      if (selectRing.visible) {
        const selPulse = 1 + Math.sin(now * 0.008) * 0.06;
        selectRing.scale.set(selPulse, selPulse, 1);
      }

      for (let i = 0; i < legalMarkerPool.length; i++) {
        const slot = legalMarkerPool[i];
        if (!slot.group.visible) continue;
        if (slot.isCapture) {
          const pulse = 1 + Math.sin(now * 0.009 + i) * 0.09;
          slot.capTorus.scale.set(pulse, pulse, 1);
        } else {
          slot.quietDisc.position.y = 0.032 + Math.sin(now * 0.007 + i) * 0.016;
          const rp = 1 + Math.sin(now * 0.007 + i) * 0.07;
          slot.quietRing.scale.set(rp, rp, 1);
        }
      }

      if (hintArrowGroup.visible) {
        hintMat.opacity = 0.65 + Math.sin(now * 0.008) * 0.3;
      }

      for (let i = trailDots.length - 1; i >= 0; i--) {
        const td = trailDots[i];
        td.life += dt;
        if (td.life < 0) {
          td.mesh.visible = false;
          continue;
        }
        if (td.life >= td.maxLife) {
          scene.remove(td.mesh);
          (td.mesh.material as THREE.Material).dispose();
          trailDots.splice(i, 1);
          continue;
        }
        td.mesh.visible = true;
        const frac = td.life / td.maxLife;
        (td.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - frac) * 0.85;
        td.mesh.scale.setScalar(1 - frac * 0.45);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
          continue;
        }
        p.vel.y -= 9.5 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += 6 * dt;
        const sc = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(Math.max(0.01, sc));
      }

      if (!gl || !gl.isContextLost()) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 32);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return {
      unmount() {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
        clearTimers();
        ro.disconnect();
        window.removeEventListener('resize', updateSize);
        window.removeEventListener('orientationchange', updateSize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);

        for (const p of particles) scene.remove(p.mesh);
        for (const td of trailDots) {
          scene.remove(td.mesh);
          (td.mesh.material as THREE.Material).dispose();
        }
        for (const g of disposablesGeo) g.dispose();
        for (const m of disposablesMat) m.dispose();
        for (const t of disposablesTex) t.dispose();
        for (const t of styleTextures) t.dispose();
        envMapRT?.dispose();
        renderer.dispose();

        hudMount.remove();
        renderer.domElement.remove();
        window.setTimeout(() => {
          try {
            hudRoot.unmount();
          } catch {
            // ignore deferred unmount errors
          }
        }, 0);
      },
      setSoundEnabled(enabled: boolean) {
        sfx.setEnabled(enabled);
      },
      setControlMode(mode: ControlMode) {
        hudState = { ...hudState, controlMode: mode };
        renderHud();
      },
      applyMotionInput(frame: MotionInputFrame) {
        handleMotionFrame(frame);
      },
    };
  },
};
