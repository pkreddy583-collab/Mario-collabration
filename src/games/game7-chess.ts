import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChessHudOverlay,
  type ChessCameraAngle,
  type ChessHudState,
} from '../components/ChessHudOverlay';
import { SoundEffects } from './audio';
import {
  applyMoveRaw,
  CHESS_LESSONS,
  chooseBotMove,
  explainMoveForKid,
  findCoachBestMove,
  findKing,
  getGameStatus,
  getLegalMoves,
  getProgressionRank,
  loadCompletedLessonIds,
  loadSavedChessStyle,
  parseFen,
  parseSq,
  resetPieceIdCounter,
  sameSq,
  saveChessStyle,
  saveCompletedLessonId,
  sqName,
  type BotDifficulty,
  type ChessLesson,
  type ChessMove,
  type ChessPiece,
  type ChessState,
  type ChessStyleId,
  type PieceColor,
  type PieceType,
  type Square,
} from './chessCurriculum';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const BOARD_SQ = 1.15;

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3(0, 0.15, 0);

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

interface StyleThemeSpec {
  id: ChessStyleId;
  bgHex: string;
  rimHex: string;
  keyHex: string;
  lightSqDraw: (ctx: CanvasRenderingContext2D) => void;
  darkSqDraw: (ctx: CanvasRenderingContext2D) => void;
  frameDraw: (ctx: CanvasRenderingContext2D) => void;
  tableDraw: (ctx: CanvasRenderingContext2D) => void;
  coordColor: string;
  whitePieceColor: string;
  whiteRoughness: number;
  whiteMetalness: number;
  whiteEmissive: string;
  whiteTrimColor: string;
  blackPieceColor: string;
  blackRoughness: number;
  blackMetalness: number;
  blackEmissive: string;
  blackTrimColor: string;
  frameAccentColor: string;
  sparkPrimary: string;
  sparkSecondary: string;
}

const STYLE_THEMES: Record<ChessStyleId, StyleThemeSpec> = {
  'indian-royal': {
    id: 'indian-royal',
    bgHex: '#0b0e1f',
    rimHex: '#f59e0b',
    keyHex: '#fff3d6',
    lightSqDraw: (ctx) => {
      // Jaipur Warm Cream Marble with delicate gold/peach veins
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#fcf7ec');
      g.addColorStop(1, '#efe2c6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(217, 155, 58, 0.28)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 18 + i * 28);
        ctx.bezierCurveTo(42, 6 + i * 26, 86, 36 + i * 24, 128, 16 + i * 28);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(202, 138, 4, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    darkSqDraw: (ctx) => {
      // Deep Peacock Emerald-Jade & Lapis Marble
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#0f4c4c');
      g.addColorStop(0.55, '#0b3642');
      g.addColorStop(1, '#112a46');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 20 + i * 26);
        ctx.bezierCurveTo(40, 34 + i * 22, 90, 6 + i * 26, 128, 22 + i * 25);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    frameDraw: (ctx) => {
      // Carved Rosewood & Jaipur Gold Mandala Border
      ctx.fillStyle = '#1e1024';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 5;
      ctx.strokeRect(6, 6, 244, 244);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
      ctx.lineWidth = 2;
      for (let i = 16; i < 248; i += 24) {
        ctx.beginPath();
        ctx.arc(i, 16, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    tableDraw: (ctx) => {
      // Royal Midnight Sapphire Carpet
      const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 130);
      g.addColorStop(0, '#17203e');
      g.addColorStop(1, '#090c1c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(128, 128, 108, 0, Math.PI * 2);
      ctx.stroke();
    },
    coordColor: '#fde047',
    whitePieceColor: '#faf5ea',
    whiteRoughness: 0.16,
    whiteMetalness: 0.14,
    whiteEmissive: '#1c1204',
    whiteTrimColor: '#ec4899', // Lotus Ruby Rose-Gold accent
    blackPieceColor: '#132a4a', // Peacock Sapphire Blue
    blackRoughness: 0.18,
    blackMetalness: 0.38,
    blackEmissive: '#061326',
    blackTrimColor: '#fbbf24', // Gleaming 24k Gold Lotus trim
    frameAccentColor: '#f59e0b',
    sparkPrimary: '#fbbf24',
    sparkSecondary: '#2dd4bf',
  },

  'crystal-palace': {
    id: 'crystal-palace',
    bgHex: '#100824',
    rimHex: '#c084fc',
    keyHex: '#eef2ff',
    lightSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#eef6ff');
      g.addColorStop(1, '#cbdcf8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, 122, 122);
    },
    darkSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#3b1c6d');
      g.addColorStop(1, '#1e1042');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.42)';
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
      const g = ctx.createRadialGradient(128, 128, 15, 128, 128, 130);
      g.addColorStop(0, '#1e153d');
      g.addColorStop(1, '#0b0618');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    },
    coordColor: '#e9d5ff',
    whitePieceColor: '#e0f2fe',
    whiteRoughness: 0.08,
    whiteMetalness: 0.28,
    whiteEmissive: '#0c2338',
    whiteTrimColor: '#38bdf8',
    blackPieceColor: '#581c87',
    blackRoughness: 0.1,
    blackMetalness: 0.36,
    blackEmissive: '#270944',
    blackTrimColor: '#f472b6',
    frameAccentColor: '#a78bfa',
    sparkPrimary: '#e879f9',
    sparkSecondary: '#38bdf8',
  },

  'neon-cyber': {
    id: 'neon-cyber',
    bgHex: '#040a16',
    rimHex: '#22d3ee',
    keyHex: '#e0f2fe',
    lightSqDraw: (ctx) => {
      ctx.fillStyle = '#162844';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, 120, 120);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(14, 14, 100, 100);
    },
    darkSqDraw: (ctx) => {
      ctx.fillStyle = '#070f1f';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(4, 4, 120, 120);
    },
    frameDraw: (ctx) => {
      ctx.fillStyle = '#050b18';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 5;
      ctx.strokeRect(7, 7, 242, 242);
    },
    tableDraw: (ctx) => {
      ctx.fillStyle = '#040812';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 256; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.stroke();
      }
    },
    coordColor: '#22d3ee',
    whitePieceColor: '#cffafe',
    whiteRoughness: 0.16,
    whiteMetalness: 0.55,
    whiteEmissive: '#083344',
    whiteTrimColor: '#22d3ee',
    blackPieceColor: '#3b0764',
    blackRoughness: 0.16,
    blackMetalness: 0.58,
    blackEmissive: '#4c0519',
    blackTrimColor: '#f43f5e',
    frameAccentColor: '#06b6d4',
    sparkPrimary: '#22d3ee',
    sparkSecondary: '#fb7185',
  },

  'grandmaster-gold': {
    id: 'grandmaster-gold',
    bgHex: '#0f131a',
    rimHex: '#fbbf24',
    keyHex: '#fff7e6',
    lightSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#f8fafc');
      g.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, 124, 124);
    },
    darkSqDraw: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#1e293b');
      g.addColorStop(1, '#0f172a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 1.5;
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
    whiteRoughness: 0.14,
    whiteMetalness: 0.18,
    whiteEmissive: '#0f172a',
    whiteTrimColor: '#cbd5e1',
    blackPieceColor: '#111827',
    blackRoughness: 0.16,
    blackMetalness: 0.42,
    blackEmissive: '#030712',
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

interface PieceGeometryLibrary {
  geometries: THREE.BufferGeometry[];
  buildPiece: (
    type: PieceType,
    color: PieceColor,
    style: ChessStyleId,
    whiteMat: THREE.Material,
    blackMat: THREE.Material,
    whiteTrimMat: THREE.Material,
    blackTrimMat: THREE.Material
  ) => THREE.Group;
}

function createPieceGeometryLibrary(): PieceGeometryLibrary {
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Sculpted high-segment Lotus Kalash & Modern Royal silhouettes (zero low-poly look)
  const pawnProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.34, 0),
    new THREE.Vector2(0.34, 0.08),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.14, 0.52),
    new THREE.Vector2(0.24, 0.6),
    new THREE.Vector2(0.11, 0.68),
    new THREE.Vector2(0, 0.68),
  ];
  const pawnLathe = track(new THREE.LatheGeometry(pawnProfile, 32));
  const pawnHead = track(new THREE.SphereGeometry(0.19, 28, 22));

  // Rajput Fort / Palace Minar Tower for Rook
  const towerProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.37, 0),
    new THREE.Vector2(0.37, 0.09),
    new THREE.Vector2(0.27, 0.16),
    new THREE.Vector2(0.21, 0.66),
    new THREE.Vector2(0.31, 0.75),
    new THREE.Vector2(0.31, 0.88),
    new THREE.Vector2(0, 0.88),
  ];
  const rookLathe = track(new THREE.LatheGeometry(towerProfile, 32));
  const rookMerlon = track(new THREE.BoxGeometry(0.12, 0.16, 0.12));
  const indianDome = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.22, 0.02),
        new THREE.Vector2(0.25, 0.11),
        new THREE.Vector2(0.17, 0.22),
        new THREE.Vector2(0.05, 0.3),
        new THREE.Vector2(0, 0.38),
      ],
      28
    )
  );

  // Pedestal base shared by Knights & Royal ornaments
  const basePedestalProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.37, 0),
    new THREE.Vector2(0.37, 0.09),
    new THREE.Vector2(0.27, 0.16),
    new THREE.Vector2(0.25, 0.29),
    new THREE.Vector2(0, 0.29),
  ];
  const pedestalLathe = track(new THREE.LatheGeometry(basePedestalProfile, 32));

  // Modern Royal Marwari Charger Horse (smooth curved silhouette + beveled crest)
  const horseShape = new THREE.Shape();
  horseShape.moveTo(-0.22, 0);
  horseShape.lineTo(0.2, 0);
  horseShape.lineTo(0.17, 0.24);
  horseShape.lineTo(0.3, 0.45);
  horseShape.lineTo(0.24, 0.58);
  horseShape.lineTo(0.08, 0.66);
  horseShape.lineTo(0.03, 0.8);
  horseShape.lineTo(-0.1, 0.69);
  horseShape.bezierCurveTo(-0.26, 0.55, -0.28, 0.25, -0.22, 0);
  const knightBody = track(
    new THREE.ExtrudeGeometry(horseShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 16,
    })
  );
  knightBody.center();
  const knightEar = track(new THREE.ConeGeometry(0.05, 0.16, 12));
  const knightPlume = track(new THREE.SphereGeometry(0.075, 16, 14));

  // Temple Sikharam / Chakra Spire for Bishop
  const bishopProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.36, 0.09),
    new THREE.Vector2(0.26, 0.17),
    new THREE.Vector2(0.15, 0.72),
    new THREE.Vector2(0.25, 0.78),
    new THREE.Vector2(0.15, 0.84),
    new THREE.Vector2(0, 0.84),
  ];
  const bishopLathe = track(new THREE.LatheGeometry(bishopProfile, 32));
  const bishopMitre = track(new THREE.SphereGeometry(0.19, 26, 22));
  const bishopFinial = track(new THREE.OctahedronGeometry(0.08, 1));

  // Royal Maharaja / Maharani Spire
  const royalProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.4, 0),
    new THREE.Vector2(0.4, 0.1),
    new THREE.Vector2(0.28, 0.18),
    new THREE.Vector2(0.16, 0.85),
    new THREE.Vector2(0.28, 0.93),
    new THREE.Vector2(0.19, 1.0),
    new THREE.Vector2(0.27, 1.18),
    new THREE.Vector2(0, 1.18),
  ];
  const royalLathe = track(new THREE.LatheGeometry(royalProfile, 36));
  const queenGem = track(new THREE.OctahedronGeometry(0.065, 1));
  const queenOrb = track(new THREE.SphereGeometry(0.095, 20, 16));
  const lotusPetal = track(new THREE.ConeGeometry(0.065, 0.16, 10));
  const collarTorus = track(new THREE.TorusGeometry(0.23, 0.036, 14, 32));
  const haloTorus = track(new THREE.TorusGeometry(0.19, 0.025, 12, 28));
  const kingCrossV = track(new THREE.BoxGeometry(0.08, 0.26, 0.08));
  const kingCrossH = track(new THREE.BoxGeometry(0.22, 0.075, 0.08));

  const addLotusPetals = (
    grp: THREE.Group,
    y: number,
    radius: number,
    count: number,
    mat: THREE.Material
  ) => {
    for (let i = 0; i < count; i++) {
      const ang = (i * Math.PI * 2) / count;
      const p = new THREE.Mesh(lotusPetal, mat);
      p.position.set(Math.cos(ang) * radius, y, Math.sin(ang) * radius);
      p.rotation.z = -Math.cos(ang) * 0.55;
      p.rotation.x = Math.sin(ang) * 0.55;
      grp.add(p);
    }
  };

  const buildPiece = (
    type: PieceType,
    color: PieceColor,
    style: ChessStyleId,
    whiteMat: THREE.Material,
    blackMat: THREE.Material,
    whiteTrimMat: THREE.Material,
    blackTrimMat: THREE.Material
  ): THREE.Group => {
    const grp = new THREE.Group();
    const mainMat = color === 'w' ? whiteMat : blackMat;
    const trimMat = color === 'w' ? whiteTrimMat : blackTrimMat;
    const isIndian = style === 'indian-royal';

    if (type === 'p') {
      const body = new THREE.Mesh(pawnLathe, mainMat);
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      const head = new THREE.Mesh(pawnHead, mainMat);
      head.position.y = 0.82;
      head.castShadow = true;
      grp.add(head);

      const collar = new THREE.Mesh(collarTorus, trimMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.58;
      collar.scale.setScalar(0.86);
      grp.add(collar);

      if (isIndian) {
        addLotusPetals(grp, 0.25, 0.24, 6, trimMat);
        const crest = new THREE.Mesh(queenGem, trimMat);
        crest.position.y = 1.03;
        grp.add(crest);
      }
    } else if (type === 'r') {
      const body = new THREE.Mesh(rookLathe, mainMat);
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      if (isIndian) {
        // Rajput Palace Dome + Chhatri Corner Minars!
        const dome = new THREE.Mesh(indianDome, trimMat);
        dome.position.y = 0.86;
        dome.castShadow = true;
        grp.add(dome);
        addLotusPetals(grp, 0.72, 0.27, 8, trimMat);
      } else {
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2 + Math.PI / 4;
          const m = new THREE.Mesh(rookMerlon, mainMat);
          m.position.set(Math.cos(ang) * 0.2, 0.94, Math.sin(ang) * 0.2);
          m.rotation.y = -ang;
          m.castShadow = true;
          grp.add(m);
        }
      }

      const ring = new THREE.Mesh(collarTorus, trimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.75;
      ring.scale.setScalar(1.14);
      grp.add(ring);
    } else if (type === 'n') {
      const ped = new THREE.Mesh(pedestalLathe, mainMat);
      ped.castShadow = true;
      ped.receiveShadow = true;
      grp.add(ped);

      const horse = new THREE.Mesh(knightBody, mainMat);
      horse.position.set(0, 0.65, 0);
      horse.rotation.y = color === 'w' ? Math.PI / 2 : -Math.PI / 2;
      horse.castShadow = true;
      grp.add(horse);

      const earL = new THREE.Mesh(knightEar, trimMat);
      earL.position.set(-0.06, 1.04, color === 'w' ? -0.02 : 0.02);
      grp.add(earL);
      const earR = new THREE.Mesh(knightEar, trimMat);
      earR.position.set(0.06, 1.04, color === 'w' ? -0.02 : 0.02);
      grp.add(earR);

      if (isIndian) {
        // Royal Marwari Horse Plume & Jewel Forehead!
        const plume = new THREE.Mesh(knightPlume, trimMat);
        plume.position.set(0, 1.12, color === 'w' ? -0.08 : 0.08);
        grp.add(plume);
        addLotusPetals(grp, 0.27, 0.25, 8, trimMat);
      }

      const ring = new THREE.Mesh(collarTorus, trimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.27;
      ring.scale.setScalar(1.08);
      grp.add(ring);
    } else if (type === 'b') {
      const body = new THREE.Mesh(bishopLathe, mainMat);
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      const mitre = new THREE.Mesh(bishopMitre, mainMat);
      mitre.scale.set(0.95, 1.35, 0.95);
      mitre.position.y = 1.01;
      mitre.castShadow = true;
      grp.add(mitre);

      const fin = new THREE.Mesh(bishopFinial, trimMat);
      fin.position.y = 1.3;
      grp.add(fin);

      if (isIndian) {
        // Sacred Chakra Halo behind Bishop mitre!
        const halo = new THREE.Mesh(haloTorus, trimMat);
        halo.position.y = 1.03;
        grp.add(halo);
        addLotusPetals(grp, 0.77, 0.23, 8, trimMat);
      } else {
        const ring = new THREE.Mesh(collarTorus, trimMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.76;
        grp.add(ring);
      }
    } else if (type === 'q') {
      const body = new THREE.Mesh(royalLathe, mainMat);
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      const ring = new THREE.Mesh(collarTorus, trimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.93;
      ring.scale.setScalar(1.22);
      grp.add(ring);

      if (isIndian) {
        addLotusPetals(grp, 1.17, 0.22, 8, trimMat);
      }

      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI * 2) / 6;
        const gem = new THREE.Mesh(queenGem, trimMat);
        gem.position.set(Math.cos(ang) * 0.23, 1.24, Math.sin(ang) * 0.23);
        grp.add(gem);
      }

      const orb = new THREE.Mesh(queenOrb, trimMat);
      orb.position.y = 1.34;
      grp.add(orb);
    } else {
      // King
      const body = new THREE.Mesh(royalLathe, mainMat);
      body.scale.set(1.07, 1.08, 1.07);
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      const ring = new THREE.Mesh(collarTorus, trimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.99;
      ring.scale.setScalar(1.28);
      grp.add(ring);

      if (isIndian) {
        // Maharaja Lotus Kalash Crown Finial
        addLotusPetals(grp, 1.25, 0.24, 8, trimMat);
        const kalash = new THREE.Mesh(indianDome, trimMat);
        kalash.scale.set(0.95, 1.1, 0.95);
        kalash.position.y = 1.25;
        kalash.castShadow = true;
        grp.add(kalash);
        const crest = new THREE.Mesh(queenGem, trimMat);
        crest.position.y = 1.68;
        grp.add(crest);
      } else {
        const cv = new THREE.Mesh(kingCrossV, trimMat);
        cv.position.y = 1.4;
        cv.castShadow = true;
        grp.add(cv);

        const ch = new THREE.Mesh(kingCrossH, trimMat);
        ch.position.y = 1.44;
        ch.castShadow = true;
        grp.add(ch);
      }
    }

    return grp;
  };

  return { geometries, buildPiece };
}

function sqToWorld(r: number, c: number, out: THREE.Vector3): THREE.Vector3 {
  return out.set((c - 3.5) * BOARD_SQ, 0.08, (r - 3.5) * BOARD_SQ);
}

interface ActivePieceAnim {
  pieceId: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  elapsed: number;
  duration: number;
  highArc: boolean;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface Shockwave {
  mesh: THREE.Mesh;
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

export const game7Chess: ArcadeGameModule = {
  meta: {
    id: 'royal-chess-academy',
    title: 'Royal Chess Academy 3D',
    subtitle: 'Modern Indian & Cinematic 3D · 24 Tricks & Attacks',
    genre: '3D Strategy & Tactics',
    players: '1P Kid + Coach',
    supportsTwoPlayerCamera: false,
    maxCameraPoses: 1,
    description:
      'Learn chess in a dazzling Modern Indian & Crystal 3D Palace! Master 24 Lessons, Forks, Pins, Skewers, Attacks, and Common Chess Words, or spar against 3 Coach Bots.',
    controlsSummary: [
      'Tap / Click any piece to illuminate legal moves & captures',
      'Ask Coach Hint anytime for a glowing 3D arrow & Chess Word tip',
      'Switch between 4 cinematic 3D board & piece styles anytime!',
    ],
    accentColor: 'amber',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    resetPieceIdCounter();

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
    let currentStyleId: ChessStyleId = loadSavedChessStyle();
    let theme = STYLE_THEMES[currentStyleId];

    // WebGL Renderer + Studio Environment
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
    renderer.toneMappingExposure = 1.18;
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

    // Three-point Cinematic Palace Lighting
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

    const counterRim = new THREE.DirectionalLight('#38bdf8', 0.55);
    counterRim.position.set(9, 4.5, -7);
    scene.add(counterRim);

    // Core Materials (High-Craft MeshPhysicalMaterial with Clearcoat sheen!)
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
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({
        roughness: 0.3,
        metalness: 0.24,
      })
    );
    const tableMat = trackMat(
      new THREE.MeshStandardMaterial({
        roughness: 0.82,
        metalness: 0.08,
      })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.frameAccentColor,
        roughness: 0.2,
        metalness: 0.88,
      })
    );
    const whiteMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: theme.whitePieceColor,
        roughness: theme.whiteRoughness,
        metalness: theme.whiteMetalness,
        emissive: theme.whiteEmissive,
        emissiveIntensity: 0.22,
        clearcoat: isSoftwareGl ? 0 : 0.8,
        clearcoatRoughness: 0.14,
      })
    );
    const blackMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: theme.blackPieceColor,
        roughness: theme.blackRoughness,
        metalness: theme.blackMetalness,
        emissive: theme.blackEmissive,
        emissiveIntensity: 0.28,
        clearcoat: isSoftwareGl ? 0 : 0.82,
        clearcoatRoughness: 0.14,
      })
    );
    const whiteTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.whiteTrimColor,
        roughness: 0.2,
        metalness: 0.84,
      })
    );
    const blackTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.blackTrimColor,
        roughness: 0.18,
        metalness: 0.88,
      })
    );

    const coordMats: { mat: THREE.MeshBasicMaterial; label: string }[] = [];

    function applyThemeTextures(): void {
      theme = STYLE_THEMES[currentStyleId];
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
      whiteMat.roughness = theme.whiteRoughness;
      whiteMat.metalness = theme.whiteMetalness;
      whiteMat.emissive.set(theme.whiteEmissive);
      whiteTrimMat.color.set(theme.whiteTrimColor);

      blackMat.color.set(theme.blackPieceColor);
      blackMat.roughness = theme.blackRoughness;
      blackMat.metalness = theme.blackMetalness;
      blackMat.emissive.set(theme.blackEmissive);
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

    // Study Table Surface
    const tableGeo = trackGeo(new THREE.CylinderGeometry(24, 24, 0.5, 48));
    const tableMesh = new THREE.Mesh(tableGeo, tableMat);
    tableMesh.position.y = -0.38;
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    // Board Outer Frame & Recessed Brass Grid Bed (strictly BELOW tile top y=+0.080!)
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
    trimMesh.position.y = -0.015; // top at +0.055 (forms crisp brass rim & grid grout 25mm below tiles)
    trimMesh.receiveShadow = true;
    scene.add(trimMesh);

    // 64 Interactive Squares + Coordinate Labels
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
      const fLabel = String.fromCharCode(65 + i);
      const fMat = trackMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      coordMats.push({ mat: fMat, label: fLabel });
      const lblBottom = new THREE.Mesh(labelGeo, fMat);
      lblBottom.rotation.x = -Math.PI / 2;
      lblBottom.position.set((i - 3.5) * BOARD_SQ, 0.048, boardSpan / 2 + 0.34);
      scene.add(lblBottom);

      const rLabel = String(8 - i);
      const rMat = trackMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      coordMats.push({ mat: rMat, label: rLabel });
      const lblLeft = new THREE.Mesh(labelGeo, rMat);
      lblLeft.rotation.x = -Math.PI / 2;
      lblLeft.position.set(-boardSpan / 2 - 0.34, 0.048, (i - 3.5) * BOARD_SQ);
      scene.add(lblLeft);
    }

    // Visual Indicators (strictly layered above tile top +0.080 with DoubleSide + depthWrite: false)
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
      trackGeo(new THREE.TorusGeometry(0.45, 0.04, 12, 36)),
      selectMat
    );
    selectRing.rotation.x = Math.PI / 2;
    selectRing.position.y = 0.095;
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
    const hoverRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.41, 0.51, 4)),
      hoverMat
    );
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

    const checkMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#f43f5e',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const checkBeacon = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.34, 0.54, 32)),
      checkMat
    );
    checkBeacon.rotation.x = -Math.PI / 2;
    checkBeacon.position.y = 0.092;
    checkBeacon.visible = false;
    scene.add(checkBeacon);

    // 3D Legal Move & Capture Target Markers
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
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const capturePadGeo = trackGeo(new THREE.RingGeometry(0.35, 0.51, 28));
    const capturePadMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fb7185',
        transparent: true,
        opacity: 0.9,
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
    for (let i = 0; i < 32; i++) {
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

    // Piece Geometry Library & Mesh Cache
    const pieceLib = createPieceGeometryLibrary();
    disposablesGeo.push(...pieceLib.geometries);
    const pieceMeshes = new Map<
      number,
      { group: THREE.Group; piece: ChessPiece; r: number; c: number }
    >();
    const activeAnims = new Map<number, ActivePieceAnim>();

    // Move Arc Trail Dots (highlights path of last move)
    const trailDotGeo = trackGeo(new THREE.SphereGeometry(0.085, 12, 10));
    const trailDotMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.92 })
    );
    const trailDots: MoveTrailDot[] = [];

    function spawnMoveTrail(mv: ChessMove): void {
      const pFrom = sqToWorld(mv.from.r, mv.from.c, new THREE.Vector3());
      const pTo = sqToWorld(mv.to.r, mv.to.c, new THREE.Vector3());
      const steps = 7;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const m = new THREE.Mesh(trailDotGeo, trailDotMat.clone());
        m.position.lerpVectors(pFrom, pTo, t);
        m.position.y += 0.14 + Math.sin(t * Math.PI) * 0.65;
        scene.add(m);
        trailDots.push({ mesh: m, life: -t * 0.14, maxLife: 0.95 });
      }
    }

    // Particle burst + Expanding Shockwave Rings + Atmospheric Golden Embers
    const burstGeo = trackGeo(new THREE.OctahedronGeometry(0.08, 0));
    const burstGoldMat = trackMat(new THREE.MeshBasicMaterial({ color: theme.sparkPrimary }));
    const burstCyanMat = trackMat(new THREE.MeshBasicMaterial({ color: theme.sparkSecondary }));
    const particles: BurstParticle[] = [];

    const shockGeo = trackGeo(new THREE.RingGeometry(0.25, 0.36, 32));
    const shockMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const shockwaves: Shockwave[] = [];

    // Ambient Palace Dust Motes
    const sparkTex = makeSoftSparkTex(disposablesTex);
    const ambientCount = 42;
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
        size: 0.22,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
    scene.add(ambientPoints);

    // Apply initial Modern Indian Royal textures & materials
    applyThemeTextures();

    function spawnBurst(pos: THREE.Vector3, count: number, accent = false): void {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(burstGeo, accent && i % 2 === 0 ? burstCyanMat : burstGoldMat);
        mesh.position.copy(pos).add(new THREE.Vector3(0, 0.5, 0));
        scene.add(mesh);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 3.2;
        particles.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(angle) * speed,
            2.6 + Math.random() * 3.1,
            Math.sin(angle) * speed
          ),
          life: 0,
          maxLife: 0.6 + Math.random() * 0.35,
        });
      }
      const sw = new THREE.Mesh(shockGeo, shockMat);
      sw.rotation.x = -Math.PI / 2;
      sw.position.set(pos.x, 0.12, pos.z);
      scene.add(sw);
      shockwaves.push({ mesh: sw, life: 0, maxLife: 0.55 });
    }

    function rebuildAllPieces(): void {
      activeAnims.clear();
      for (const entry of pieceMeshes.values()) {
        scene.remove(entry.group);
      }
      pieceMeshes.clear();
      syncBoardMeshes(null);
    }

    // ---------- Game State ----------
    let chessState: ChessState = parseFen(START_FEN);
    let historyStack: {
      state: ChessState;
      lastMove: ChessMove | null;
      stepIndex: number;
      capW: PieceType[];
      capB: PieceType[];
    }[] = [];

    let selectedSq: Square | null = null;
    let legalMovesForSelected: ChessMove[] = [];
    let lastMove: ChessMove | null = null;
    let activeHintMove: ChessMove | null = null;
    let hoveredSq: Square | null = null;
    let pendingPromoMove: { from: Square; to: Square } | null = null;
    let botTimer: number | null = null;
    let replyTimer: number | null = null;
    let cameraActionShake = 0;

    const initialCompleted = loadCompletedLessonIds();
    const initialRank = getProgressionRank(initialCompleted.length);

    let hudState: ChessHudState = {
      phase: 'title',
      mode: 'lesson',
      activeTab: 'basics',
      styleId: currentStyleId,
      controlMode: callbacks.controlMode,
      selectedLessonId: CHESS_LESSONS[0].id,
      completedIds: initialCompleted,
      totalLessonsCount: CHESS_LESSONS.length,
      rankTitle: initialRank.title,
      rankColor: initialRank.badgeColor,
      stepIndex: 0,
      totalSteps: CHESS_LESSONS[0].steps.length,
      botDifficulty: 'easy',
      playerColor: 'w',
      turn: 'w',
      status: 'playing',
      botThinking: false,
      coachText: 'Pick a Lesson, Trick, Attack, or Words Guide to start!',
      coachTone: 'info',
      wordTerm: CHESS_LESSONS[0].wordTerm,
      wordMeaning: CHESS_LESSONS[0].wordMeaning,
      capturedByWhite: [],
      capturedByBlack: [],
      canUndo: false,
      pendingPromotion: false,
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

    function syncBoardMeshes(animateMove: ChessMove | null): void {
      const seenIds = new Set<number>();

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = chessState.board[r][c];
          if (!piece) continue;
          seenIds.add(piece.id);

          let entry = pieceMeshes.get(piece.id);
          let preservedPos: THREE.Vector3 | null = null;
          if (entry && entry.piece.type !== piece.type) {
            preservedPos = entry.group.position.clone();
            scene.remove(entry.group);
            pieceMeshes.delete(piece.id);
            entry = undefined;
          }

          const targetPos = sqToWorld(r, c, new THREE.Vector3());

          if (!entry) {
            const grp = pieceLib.buildPiece(
              piece.type,
              piece.color,
              currentStyleId,
              whiteMat,
              blackMat,
              whiteTrimMat,
              blackTrimMat
            );
            grp.userData.pieceId = piece.id;
            grp.position.copy(preservedPos ?? targetPos);
            scene.add(grp);
            entry = { group: grp, piece: { ...piece }, r, c };
            pieceMeshes.set(piece.id, entry);
            if (animateMove && preservedPos && preservedPos.distanceToSquared(targetPos) > 0.01) {
              activeAnims.set(piece.id, {
                pieceId: piece.id,
                from: preservedPos,
                to: targetPos,
                elapsed: 0,
                duration: 0.42,
                highArc: true,
              });
            }
          } else {
            entry.r = r;
            entry.c = c;
            const distSq = entry.group.position.distanceToSquared(targetPos);
            if (animateMove && distSq > 0.01) {
              activeAnims.set(piece.id, {
                pieceId: piece.id,
                from: entry.group.position.clone(),
                to: targetPos,
                elapsed: 0,
                duration: 0.4,
                highArc: piece.type === 'n' || Boolean(animateMove.castle),
              });
            } else if (!activeAnims.has(piece.id)) {
              entry.group.position.copy(targetPos);
            }
          }
        }
      }

      if (animateMove) {
        spawnMoveTrail(animateMove);
      }

      for (const [id, entry] of pieceMeshes.entries()) {
        if (!seenIds.has(id)) {
          spawnBurst(entry.group.position, 18, false);
          cameraActionShake = Math.max(cameraActionShake, 0.12);
          scene.remove(entry.group);
          pieceMeshes.delete(id);
          activeAnims.delete(id);
        }
      }

      if (lastMove) {
        sqToWorld(lastMove.from.r, lastMove.from.c, _vec3A);
        lastFromMesh.position.set(_vec3A.x, 0.084, _vec3A.z);
        lastFromMesh.visible = true;
        sqToWorld(lastMove.to.r, lastMove.to.c, _vec3A);
        lastToMesh.position.set(_vec3A.x, 0.085, _vec3A.z);
        lastToMesh.visible = true;
      } else {
        lastFromMesh.visible = false;
        lastToMesh.visible = false;
      }

      const status = getGameStatus(chessState);
      if (status === 'check' || status === 'checkmate') {
        const kSq = findKing(chessState.board, chessState.turn);
        if (kSq) {
          sqToWorld(kSq.r, kSq.c, _vec3A);
          checkBeacon.position.set(_vec3A.x, 0.092, _vec3A.z);
          checkBeacon.visible = true;
        }
      } else {
        checkBeacon.visible = false;
      }

      legalMarkerPool.forEach((slot) => (slot.group.visible = false));
      if (selectedSq) {
        sqToWorld(selectedSq.r, selectedSq.c, _vec3A);
        selectRing.position.set(_vec3A.x, 0.094, _vec3A.z);
        selectRing.visible = true;

        const shownKeys = new Set<string>();
        let poolIdx = 0;
        for (const mv of legalMovesForSelected) {
          const key = `${mv.to.r},${mv.to.c}`;
          if (shownKeys.has(key)) continue;
          shownKeys.add(key);
          if (poolIdx >= legalMarkerPool.length) break;
          const slot = legalMarkerPool[poolIdx++];
          const isCap = Boolean(mv.capture);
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

        const shaftLen = Math.max(0.2, dist - 0.55);
        hintShaft.scale.set(1, shaftLen, 1);
        hintShaft.position.set(midX - (dx / dist) * 0.15, 0.34, midZ - (dz / dist) * 0.15);
        hintShaft.rotation.set(Math.PI / 2, 0, -yaw);

        hintTip.position.set(pTo.x - (dx / dist) * 0.22, 0.34, pTo.z - (dz / dist) * 0.22);
        hintTip.rotation.set(Math.PI / 2, 0, -yaw);
        hintArrowGroup.visible = true;
      } else {
        hintArrowGroup.visible = false;
      }
    }

    function handleSelectStyle(styleId: ChessStyleId): void {
      if (styleId === currentStyleId) return;
      currentStyleId = styleId;
      saveChessStyle(styleId);
      applyThemeTextures();
      rebuildAllPieces();
      sfx.playLumPickup(1);
      hudState = { ...hudState, styleId };
      renderHud();
    }

    function renderHud(): void {
      hudRoot.render(
        React.createElement(ChessHudOverlay, {
          state: hudState,
          onSelectTab: (tab) => {
            hudState = { ...hudState, activeTab: tab };
            renderHud();
          },
          onSelectStyle: handleSelectStyle,
          onStartLesson: (id) => startLesson(id),
          onBotConfigChange: (difficulty, color) => {
            hudState = { ...hudState, botDifficulty: difficulty, playerColor: color };
            renderHud();
          },
          onStartBotMatch: (difficulty, color) => startBotMatch(difficulty, color),
          onRequestHint: () => handleRequestHint(),
          onUndo: () => handleUndo(),
          onReset: () => handleReset(),
          onCycleCamera: () => handleCycleCamera(),
          onOpenMenu: () => {
            clearTimers();
            hudState = { ...hudState, phase: 'title', pendingPromotion: false };
            renderHud();
          },
          onNextLesson: () => handleNextLesson(),
          onSelectPromo: (promo) => completePendingPromotion(promo),
          onControlModeChange: (mode) => {
            hudState = { ...hudState, controlMode: mode };
            callbacks.onRequestControlModeChange(mode);
            renderHud();
          },
          onExitToLobby: callbacks.onExitToLobby,
        })
      );
    }

    function getCurrentLesson(): ChessLesson {
      return CHESS_LESSONS.find((l) => l.id === hudState.selectedLessonId) ?? CHESS_LESSONS[0];
    }

    function startLesson(lessonId: string): void {
      sfx.unlock();
      clearTimers();
      activeAnims.clear();
      const lesson = CHESS_LESSONS.find((l) => l.id === lessonId) ?? CHESS_LESSONS[0];
      chessState = parseFen(lesson.fen);
      historyStack = [];
      selectedSq = null;
      legalMovesForSelected = [];
      lastMove = null;
      activeHintMove = null;
      pendingPromoMove = null;

      const step0 = lesson.steps[0];
      hudState = {
        ...hudState,
        phase: 'playing',
        mode: 'lesson',
        selectedLessonId: lesson.id,
        stepIndex: 0,
        totalSteps: lesson.steps.length,
        playerColor: lesson.playerColor,
        turn: chessState.turn,
        status: getGameStatus(chessState),
        botThinking: false,
        coachText: step0.coachPrompt,
        coachTone: 'info',
        wordTerm: lesson.wordTerm,
        wordMeaning: lesson.wordMeaning,
        capturedByWhite: [],
        capturedByBlack: [],
        canUndo: false,
        pendingPromotion: false,
        cameraAngle: 'classic',
        moveCount: 0,
      };
      syncBoardMeshes(null);
      renderHud();
    }

    function startBotMatch(difficulty: BotDifficulty, playerColor: PieceColor): void {
      sfx.unlock();
      clearTimers();
      activeAnims.clear();
      chessState = parseFen(START_FEN);
      historyStack = [];
      selectedSq = null;
      legalMovesForSelected = [];
      lastMove = null;
      activeHintMove = null;
      pendingPromoMove = null;

      hudState = {
        ...hudState,
        phase: 'playing',
        mode: 'bot',
        botDifficulty: difficulty,
        playerColor,
        turn: 'w',
        status: 'playing',
        botThinking: playerColor === 'b',
        coachText:
          playerColor === 'w'
            ? 'Your turn! Control the center squares (e4, d4), develop Knights & Bishops, and Castle early!'
            : 'Coach Bot plays first! Watch closely and look for Forks & Pins!',
        coachTone: 'info',
        wordTerm: 'Center & Development',
        wordMeaning: 'Control the center 4 squares early and Castle your King to safety!',
        capturedByWhite: [],
        capturedByBlack: [],
        canUndo: false,
        pendingPromotion: false,
        cameraAngle: playerColor === 'b' ? 'flipped' : 'classic',
        moveCount: 0,
      };
      syncBoardMeshes(null);
      renderHud();

      if (playerColor === 'b') {
        scheduleBotTurn();
      }
    }

    function recordCapture(mv: ChessMove, prevState: ChessState): void {
      let captured = prevState.board[mv.to.r][mv.to.c];
      if (!captured && mv.enPassant) {
        captured = prevState.board[mv.from.r][mv.to.c];
      }
      if (!captured) return;
      if (captured.color === 'b') {
        hudState.capturedByWhite = [...hudState.capturedByWhite, captured.type];
      } else {
        hudState.capturedByBlack = [...hudState.capturedByBlack, captured.type];
      }
    }

    function executeBotMove(mv: ChessMove): void {
      const prev = chessState;
      recordCapture(mv, prev);
      chessState = applyMoveRaw(prev, mv);
      lastMove = mv;
      activeHintMove = null;
      selectedSq = null;
      legalMovesForSelected = [];

      const status = getGameStatus(chessState);
      if (mv.capture) sfx.playEnemyHit(false);
      else sfx.playJump();

      hudState = {
        ...hudState,
        turn: chessState.turn,
        status,
        botThinking: false,
        moveCount: hudState.moveCount + 1,
      };

      if (status === 'checkmate') {
        sfx.playHurt();
        hudState = {
          ...hudState,
          phase: 'game-over',
          resultTitle: 'Checkmate — Coach Bot Wins!',
          resultDetail: 'Great battle! Try a rematch and ask Coach Hint anytime.',
          resultWin: false,
        };
      } else if (status === 'stalemate') {
        hudState = {
          ...hudState,
          phase: 'game-over',
          resultTitle: 'Stalemate Draw!',
          resultDetail: 'Zero legal moves without Check — that’s called Stalemate!',
          resultWin: true,
        };
      } else if (status === 'check') {
        sfx.playKnifeThrow();
        cameraActionShake = 0.14;
        hudState.coachText = 'CHECK! Watch out—rescue your King by Stepping, Blocking, or Capturing!';
        hudState.coachTone = 'warn';
      }

      syncBoardMeshes(mv);
      renderHud();
    }

    function scheduleBotTurn(): void {
      clearTimers();
      hudState = { ...hudState, botThinking: true };
      renderHud();
      botTimer = window.setTimeout(() => {
        botTimer = null;
        if (hudState.phase !== 'playing') return;
        const mv = chooseBotMove(chessState, hudState.botDifficulty);
        if (mv) executeBotMove(mv);
      }, 420);
    }

    function executePlayerMove(mv: ChessMove): void {
      const prev = chessState;
      historyStack.push({
        state: prev,
        lastMove,
        stepIndex: hudState.stepIndex,
        capW: [...hudState.capturedByWhite],
        capB: [...hudState.capturedByBlack],
      });

      if (hudState.mode === 'lesson') {
        const lesson = getCurrentLesson();
        const step = lesson.steps[hudState.stepIndex];
        const nextCandidate = applyMoveRaw(prev, mv);
        const candidateStatus = getGameStatus(nextCandidate);

        const matchesExpected = step.expectedMoves.some(
          (em) =>
            em.from === sqName(mv.from.r, mv.from.c) &&
            em.to === sqName(mv.to.r, mv.to.c) &&
            (!em.promo || em.promo === mv.promo)
        );
        const mateAccepted = Boolean(step.acceptAnyMate && candidateStatus === 'checkmate');

        if (!matchesExpected && !mateAccepted) {
          historyStack.pop();
          sfx.playHurt();
          selectedSq = null;
          legalMovesForSelected = [];
          hudState = {
            ...hudState,
            coachText: step.wrongMoveTip,
            coachTone: 'warn',
          };
          syncBoardMeshes(null);
          renderHud();
          return;
        }

        recordCapture(mv, prev);
        chessState = nextCandidate;
        lastMove = mv;
        activeHintMove = null;
        selectedSq = null;
        legalMovesForSelected = [];

        if (mv.capture || candidateStatus === 'checkmate') sfx.playCageBreak();
        else sfx.playLumPickup(hudState.stepIndex);

        const nextStepIdx = hudState.stepIndex + 1;
        if (nextStepIdx >= lesson.steps.length) {
          const updatedIds = saveCompletedLessonId(lesson.id);
          const nextRank = getProgressionRank(updatedIds.length);
          sfx.playVictory();
          cameraActionShake = 0.18;
          const kingSq = findKing(chessState.board, lesson.playerColor === 'w' ? 'b' : 'w');
          if (kingSq) spawnBurst(sqToWorld(kingSq.r, kingSq.c, new THREE.Vector3()), 34, true);

          hudState = {
            ...hudState,
            phase: 'lesson-complete',
            completedIds: updatedIds,
            rankTitle: nextRank.title,
            rankColor: nextRank.badgeColor,
            turn: chessState.turn,
            status: candidateStatus,
            canUndo: true,
            resultTitle: `${lesson.title} Complete!`,
            resultDetail: lesson.rewardText,
            resultWin: true,
          };
          syncBoardMeshes(mv);
          renderHud();
          return;
        }

        hudState = {
          ...hudState,
          stepIndex: nextStepIdx,
          turn: chessState.turn,
          status: candidateStatus,
          coachText: step.replyBanner ?? 'Great move! Watch what Black plays next…',
          coachTone: 'great',
          canUndo: true,
          botThinking: Boolean(step.reply),
        };
        syncBoardMeshes(mv);
        renderHud();

        if (step.reply) {
          const replySpec = step.reply;
          replyTimer = window.setTimeout(() => {
            replyTimer = null;
            if (hudState.phase !== 'playing') return;
            const rMv: ChessMove = {
              from: parseSq(replySpec.from),
              to: parseSq(replySpec.to),
              promo: replySpec.promo,
              capture: Boolean(
                chessState.board[parseSq(replySpec.to).r][parseSq(replySpec.to).c]
              ),
            };
            recordCapture(rMv, chessState);
            chessState = applyMoveRaw(chessState, rMv);
            lastMove = rMv;
            sfx.playJump();

            const nextStep = lesson.steps[nextStepIdx];
            hudState = {
              ...hudState,
              turn: chessState.turn,
              status: getGameStatus(chessState),
              botThinking: false,
              coachText: nextStep.coachPrompt,
              coachTone: 'info',
            };
            syncBoardMeshes(rMv);
            renderHud();
          }, 520);
        }
        return;
      }

      recordCapture(mv, prev);
      chessState = applyMoveRaw(prev, mv);
      lastMove = mv;
      activeHintMove = null;
      selectedSq = null;
      legalMovesForSelected = [];

      const status = getGameStatus(chessState);
      if (mv.capture) sfx.playCageBreak();
      else sfx.playLumPickup(0);

      hudState = {
        ...hudState,
        turn: chessState.turn,
        status,
        canUndo: true,
        moveCount: hudState.moveCount + 1,
      };

      if (status === 'checkmate') {
        sfx.playVictory();
        cameraActionShake = 0.2;
        const oppKing = findKing(chessState.board, chessState.turn);
        if (oppKing) spawnBurst(sqToWorld(oppKing.r, oppKing.c, new THREE.Vector3()), 36, true);
        hudState = {
          ...hudState,
          phase: 'game-over',
          resultTitle: 'CHECKMATE! YOU WIN!',
          resultDetail: `Brilliant victory in ${hudState.moveCount} moves! Ready for a stronger Coach Bot?`,
          resultWin: true,
        };
        syncBoardMeshes(mv);
        renderHud();
        return;
      }

      if (status === 'stalemate') {
        hudState = {
          ...hudState,
          phase: 'game-over',
          resultTitle: 'Stalemate Draw!',
          resultDetail: 'Watch out for Stalemate—leave the enemy King a square or keep giving Check!',
          resultWin: true,
        };
        syncBoardMeshes(mv);
        renderHud();
        return;
      }

      hudState.coachText =
        status === 'check'
          ? 'Nice Check! Let’s see how Coach Bot escapes…'
          : 'Coach Bot is planning its reply…';
      hudState.coachTone = 'info';
      syncBoardMeshes(mv);
      scheduleBotTurn();
    }

    function completePendingPromotion(promo: PieceType): void {
      if (!pendingPromoMove) return;
      const { from, to } = pendingPromoMove;
      pendingPromoMove = null;
      hudState = { ...hudState, pendingPromotion: false };
      const match = legalMovesForSelected.find(
        (m) => sameSq(m.from, from) && sameSq(m.to, to) && m.promo === promo
      );
      if (match) executePlayerMove(match);
      else executePlayerMove({ from, to, promo, capture: Boolean(chessState.board[to.r][to.c]) });
    }

    function handleSquareTap(r: number, c: number): void {
      if (hudState.phase !== 'playing' || hudState.botThinking || hudState.pendingPromotion) return;
      if (chessState.turn !== hudState.playerColor) return;
      sfx.unlock();

      if (selectedSq) {
        const matchingMoves = legalMovesForSelected.filter((m) => m.to.r === r && m.to.c === c);
        if (matchingMoves.length > 0) {
          if (matchingMoves.some((m) => Boolean(m.promo))) {
            pendingPromoMove = { from: selectedSq, to: { r, c } };
            hudState = { ...hudState, pendingPromotion: true };
            renderHud();
            return;
          }
          executePlayerMove(matchingMoves[0]);
          return;
        }
      }

      const clickedPiece = chessState.board[r][c];
      if (clickedPiece && clickedPiece.color === hudState.playerColor) {
        if (selectedSq && selectedSq.r === r && selectedSq.c === c) {
          selectedSq = null;
          legalMovesForSelected = [];
        } else {
          selectedSq = { r, c };
          legalMovesForSelected = getLegalMoves(chessState, r, c);
          sfx.playJump();
        }
        syncBoardMeshes(null);
      } else {
        selectedSq = null;
        legalMovesForSelected = [];
        syncBoardMeshes(null);
      }
    }

    function handleRequestHint(): void {
      if (hudState.phase !== 'playing' || hudState.botThinking) return;
      sfx.unlock();
      sfx.playLumPickup(2);

      if (hudState.mode === 'lesson') {
        const lesson = getCurrentLesson();
        const step = lesson.steps[hudState.stepIndex];
        const em = step.expectedMoves[0];
        if (em) {
          const from = parseSq(em.from);
          const to = parseSq(em.to);
          activeHintMove = { from, to, promo: em.promo };
          selectedSq = from;
          legalMovesForSelected = getLegalMoves(chessState, from.r, from.c);
          hudState = {
            ...hudState,
            coachText: step.hintNote,
            coachTone: 'hint',
          };
          syncBoardMeshes(null);
          renderHud();
        }
        return;
      }

      const best = findCoachBestMove(chessState);
      if (best) {
        activeHintMove = best;
        selectedSq = best.from;
        legalMovesForSelected = getLegalMoves(chessState, best.from.r, best.from.c);
        hudState = {
          ...hudState,
          coachText: explainMoveForKid(chessState, best),
          coachTone: 'hint',
        };
        syncBoardMeshes(null);
        renderHud();
      }
    }

    function handleUndo(): void {
      if (historyStack.length === 0 || hudState.botThinking) return;
      clearTimers();
      activeAnims.clear();
      const prev = historyStack.pop()!;
      chessState = prev.state;
      lastMove = prev.lastMove;
      selectedSq = null;
      legalMovesForSelected = [];
      activeHintMove = null;
      pendingPromoMove = null;

      const stepPrompt =
        hudState.mode === 'lesson'
          ? getCurrentLesson().steps[prev.stepIndex]?.coachPrompt ?? ''
          : 'Undid last move! Take another look at the board.';

      hudState = {
        ...hudState,
        phase: 'playing',
        stepIndex: prev.stepIndex,
        turn: chessState.turn,
        status: getGameStatus(chessState),
        capturedByWhite: prev.capW,
        capturedByBlack: prev.capB,
        canUndo: historyStack.length > 0,
        pendingPromotion: false,
        coachText: stepPrompt,
        coachTone: 'info',
      };
      syncBoardMeshes(null);
      renderHud();
    }

    function handleReset(): void {
      if (hudState.mode === 'lesson') startLesson(hudState.selectedLessonId);
      else startBotMatch(hudState.botDifficulty, hudState.playerColor);
    }

    function handleNextLesson(): void {
      const idx = CHESS_LESSONS.findIndex((l) => l.id === hudState.selectedLessonId);
      const next = CHESS_LESSONS[(idx + 1) % CHESS_LESSONS.length];
      startLesson(next.id);
    }

    function handleCycleCamera(): void {
      const order: ChessCameraAngle[] = ['classic', 'overhead', 'flipped'];
      const next = order[(order.indexOf(hudState.cameraAngle) + 1) % order.length];
      hudState = { ...hudState, cameraAngle: next };
      renderHud();
    }

    // ---------- Pointer & Motion Raycasting ----------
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

      // 1. Check 3D piece bodies first so tapping a tall King/Queen crown hits its own square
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
            if (hitEntry) {
              const isOwnPiece = hitEntry.piece.color === hudState.playerColor;
              const isLegalTarget =
                selectedSq !== null &&
                legalMovesForSelected.some((m) => m.to.r === hitEntry.r && m.to.c === hitEntry.c);
              if (isOwnPiece || isLegalTarget) {
                return { r: hitEntry.r, c: hitEntry.c };
              }
            }
          }
        }
      }

      // 2. Fall back to 64 board tiles (plus trimMesh nearest square if tapped between tiles)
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
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 28) return;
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
      const px = rect.left + frame.cursorX * rect.width;
      const py = rect.top + frame.cursorY * rect.height;
      hoveredSq = pickBoardSquare(px, py);

      if (motionCooldown > 0) return;

      if (frame.punchTriggered && hoveredSq) {
        handleSquareTap(hoveredSq.r, hoveredSq.c);
        motionCooldown = 0.55;
        motionFistDwell = 0;
      } else if (frame.fistHeld && hoveredSq) {
        motionFistDwell += 0.016;
        if (motionFistDwell >= 1.1) {
          handleSquareTap(hoveredSq.r, hoveredSq.c);
          motionCooldown = 0.65;
          motionFistDwell = 0;
        }
      } else {
        motionFistDwell = 0;
      }
    }

    // ---------- Responsive Resize & Studio Camera ----------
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

    syncBoardMeshes(null);
    renderHud();

    // ---------- Main Animation Loop ----------
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (motionCooldown > 0) motionCooldown = Math.max(0, motionCooldown - dt);
      if (cameraActionShake > 0) cameraActionShake = Math.max(0, cameraActionShake - dt * 0.65);

      const aspect = viewportW / viewportH;
      const portraitExtra = aspect < 1 ? (1 - aspect) * 6.5 : 0;
      const wideExtra = aspect > 2.25 ? (aspect - 2.15) * 1.1 : 0;
      const isFlipped = hudState.cameraAngle === 'flipped';
      const isTop = hudState.cameraAngle === 'overhead';
      const signZ = isFlipped ? -1 : 1;

      if (hudState.phase === 'title' || hudState.phase === 'lesson-complete') {
        const orbit = now * 0.00028;
        _camTarget.set(
          Math.sin(orbit) * (8.6 + wideExtra * 0.5),
          8.8 + portraitExtra * 0.4 + wideExtra * 0.45,
          Math.cos(orbit) * (8.6 + wideExtra * 0.5)
        );
        _lookTarget.set(0, 0.28, 0);
      } else if (isTop) {
        _camTarget.set(0, 13.8 + portraitExtra + wideExtra * 0.8, 1.2 * signZ);
        _lookTarget.set(0, 0, 0);
      } else {
        // Slight subtle cinematic drift even during focus
        const driftX = Math.sin(now * 0.00045) * 0.35;
        _camTarget.set(
          driftX + (cameraActionShake > 0 ? Math.sin(now * 0.05) * cameraActionShake : 0),
          9.0 + portraitExtra * 0.6 + wideExtra * 0.55,
          (9.3 + portraitExtra * 0.5 + wideExtra * 0.45) * signZ
        );
        _lookTarget.set(0, 0.12, -0.35 * signZ);
      }

      const camLambda = 5.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTarget.x, camLambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTarget.y, camLambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTarget.z, camLambda, dt);
      camera.lookAt(_lookTarget);

      // Gentle ambient dust float
      const posAttr = ambientGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < ambientCount; i++) {
        let ay = posAttr.getY(i) + dt * 0.24;
        if (ay > 5.2) ay = 0.4;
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
        entry.group.position.y += Math.sin(t * Math.PI) * (anim.highArc ? 1.55 : 0.48);
        if (t >= 1) {
          entry.group.position.copy(anim.to);
          activeAnims.delete(id);
        }
      }

      if (selectedSq && hudState.phase === 'playing') {
        const selPiece = chessState.board[selectedSq.r][selectedSq.c];
        if (selPiece && !activeAnims.has(selPiece.id)) {
          const entry = pieceMeshes.get(selPiece.id);
          if (entry) {
            entry.group.position.y = THREE.MathUtils.damp(
              entry.group.position.y,
              0.26 + Math.sin(now * 0.007) * 0.05,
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

      if (checkBeacon.visible) {
        const pulse = 1 + Math.sin(now * 0.009) * 0.14;
        checkBeacon.scale.set(pulse, pulse, 1);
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

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life += dt;
        if (sw.life >= sw.maxLife) {
          scene.remove(sw.mesh);
          shockwaves.splice(i, 1);
          continue;
        }
        const k = 1 + (sw.life / sw.maxLife) * 3.8;
        sw.mesh.scale.set(k, k, 1);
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
        p.mesh.rotation.y += 5 * dt;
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
        for (const sw of shockwaves) scene.remove(sw.mesh);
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
            // Ignore deferred React root teardown errors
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
