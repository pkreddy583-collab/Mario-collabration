import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  MarioHudOverlay,
  type MarioCharacterId,
  type MarioHudState,
  type MarioPhase,
  type MarioPowerTier,
} from '../components/MarioHudOverlay';
import { SoundEffects } from './audio';
import {
  MARIO_FLOOR_COUNT,
  MARIO_FLOOR_HEIGHT,
  MARIO_WORLDS,
  type MarioBlockReward,
  type MarioEnemyKind,
  type MarioPlatformDef,
  type MarioWorldDef,
} from './marioLevels';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface MarioTexPack {
  brick: THREE.CanvasTexture;
  question: THREE.CanvasTexture;
  usedBlock: THREE.CanvasTexture;
  soilBrick: THREE.CanvasTexture;
  grassTurf: THREE.CanvasTexture;
  castleStone: THREE.CanvasTexture;
  cavernRock: THREE.CanvasTexture;
  coralWood: THREE.CanvasTexture;
  obsidian: THREE.CanvasTexture;
  marioEmblem: THREE.CanvasTexture;
  luigiEmblem: THREE.CanvasTexture;
  toadCap: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeEmblemTex(letter: 'M' | 'L', color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = '900 78px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeToadCapTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  // Crisp polka dots around equator + crown
  ctx.fillStyle = '#ef4444';
  const dots: Array<[number, number, number]> = [
    [32, 68, 22],
    [96, 68, 22],
    [160, 68, 22],
    [224, 68, 22],
    [64, 24, 18],
    [192, 24, 18],
  ];
  for (const [x, y, r] of dots) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createMarioTexPack(): MarioTexPack {
  const brick = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#d97706';
    for (let row = 0; row < 4; row++) {
      const y = row * 32;
      const offset = row % 2 === 0 ? 0 : 32;
      for (let col = -1; col < 3; col++) {
        ctx.fillRect(col * 64 + offset + 3, y + 3, 58, 26);
      }
    }
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4;
    for (let y = 0; y <= 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  });

  const question = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = '#78350f';
    for (const [rx, ry] of [
      [16, 16],
      [112, 16],
      [16, 112],
      [112, 112],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 76px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 64, 68);
  });

  const usedBlock = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#78716c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
  });

  const soilBrick = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#b45309';
    for (let r = 0; r < 2; r++) {
      const off = r % 2 === 0 ? 0 : 32;
      for (let c = -1; c < 3; c++) {
        ctx.fillRect(c * 64 + off + 4, r * 64 + 4, 56, 56);
      }
    }
    ctx.fillStyle = '#78350f';
    for (let i = 0; i < 18; i++) {
      ctx.fillRect((i * 41) % 118, (i * 29) % 118, 6, 6);
    }
  });

  const grassTurf = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#22c55e';
    for (let i = 0; i < 24; i++) {
      ctx.fillRect((i * 29) % 116, (i * 43) % 116, 12, 12);
    }
    ctx.fillStyle = '#4ade80';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect((i * 53) % 120, (i * 19) % 120, 6, 6);
    }
  });

  const castleStone = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#475569';
    ctx.fillRect(4, 4, 56, 56);
    ctx.fillRect(68, 4, 56, 56);
    ctx.fillRect(36, 68, 56, 56);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(6, 6, 52, 8);
    ctx.fillRect(70, 6, 52, 8);
    ctx.fillRect(38, 70, 52, 8);
  });

  const cavernRock = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#312e81';
    ctx.fillRect(4, 4, 58, 54);
    ctx.fillRect(66, 8, 56, 52);
    ctx.fillRect(10, 66, 52, 54);
    ctx.fillRect(68, 66, 54, 54);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.lineTo(128, 62);
    ctx.stroke();
  });

  const coralWood = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#14b8a6';
    for (let x = 4; x < 128; x += 32) {
      ctx.fillRect(x, 4, 24, 120);
    }
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(0, 0, 128, 10);
  });

  const obsidian = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#292524';
    ctx.fillRect(6, 6, 54, 54);
    ctx.fillRect(66, 6, 54, 54);
    ctx.fillRect(36, 66, 56, 54);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 120, 120);
  });

  const marioEmblem = makeEmblemTex('M', '#ef4444');
  const luigiEmblem = makeEmblemTex('L', '#16a34a');
  const toadCap = makeToadCapTex();

  // Subtle woven cotton/denim micro-bump map for Pixar-style fabric sheen
  const fabricBump = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const diag = ((x + y) >> 1) & 1;
        const alt = (x >> 1) & 1;
        const v = diag ? (alt ? 156 : 138) : alt ? 112 : 96;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });
  fabricBump.repeat.set(3, 3);

  // Subtle pebbled leather micro-bump map for boots and belts
  const leatherBump = makeCanvasTex(64, 64, (ctx) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 180; i++) {
      const px = (i * 29) % 64;
      const py = (i * 47 + Math.floor(i / 4) * 11) % 64;
      const rad = 1.5 + (i % 3) * 0.65;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(180,180,180,0.45)' : 'rgba(92,92,92,0.45)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  leatherBump.repeat.set(2, 2);

  return {
    brick,
    question,
    usedBlock,
    soilBrick,
    grassTurf,
    castleStone,
    cavernRock,
    coralWood,
    obsidian,
    marioEmblem,
    luigiEmblem,
    toadCap,
    fabricBump,
    leatherBump,
    dispose: () => {
      brick.dispose();
      question.dispose();
      usedBlock.dispose();
      soilBrick.dispose();
      grassTurf.dispose();
      castleStone.dispose();
      cavernRock.dispose();
      coralWood.dispose();
      obsidian.dispose();
      marioEmblem.dispose();
      luigiEmblem.dispose();
      toadCap.dispose();
      fabricBump.dispose();
      leatherBump.dispose();
    },
  };
}

interface CharPalette {
  capHex: number;
  shirtHex: number;
  overallsHex: number;
  fireCapHex: number;
  fireShirtHex: number;
  fireOverallsHex: number;
  bubbleHex: number;
  label: string;
  scaleX: number;
  scaleY: number;
}

const CHAR_PALETTES: Record<MarioCharacterId, CharPalette> = {
  mario: {
    capHex: 0xef4444,
    shirtHex: 0xef4444,
    overallsHex: 0x2563eb,
    fireCapHex: 0xf8fafc,
    fireShirtHex: 0xef4444,
    fireOverallsHex: 0xef4444,
    bubbleHex: 0x38bdf8,
    label: 'MARIO',
    scaleX: 1.0,
    scaleY: 1.0,
  },
  luigi: {
    capHex: 0x16a34a,
    shirtHex: 0x16a34a,
    overallsHex: 0x1d4ed8,
    fireCapHex: 0xecfeff,
    fireShirtHex: 0x22c55e,
    fireOverallsHex: 0x0ea5e9,
    bubbleHex: 0x4ade80,
    label: 'LUIGI',
    scaleX: 0.94,
    scaleY: 1.08,
  },
  toad: {
    capHex: 0xf8fafc,
    shirtHex: 0xfef3c7,
    overallsHex: 0x2563eb,
    fireCapHex: 0xfef08a,
    fireShirtHex: 0xf97316,
    fireOverallsHex: 0xdc2626,
    bubbleHex: 0x60a5fa,
    label: 'TOAD',
    scaleX: 0.95,
    scaleY: 0.9,
  },
  peach: {
    capHex: 0xf472b6,
    shirtHex: 0xf9a8d4,
    overallsHex: 0xec4899,
    fireCapHex: 0xfef2f2,
    fireShirtHex: 0xfb7185,
    fireOverallsHex: 0xe11d48,
    bubbleHex: 0xf472b6,
    label: 'PEACH',
    scaleX: 0.94,
    scaleY: 1.04,
  },
};

interface MarioHeroRig {
  root: THREE.Group;
  visual: THREE.Group;
  spinPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  capPivot: THREE.Group | null;
  mustachePivot: THREE.Group | null;
  scarfTail: THREE.Group;
  lLid: THREE.Mesh | null;
  rLid: THREE.Mesh | null;
  lArm: THREE.Group;
  rArm: THREE.Group;
  lForearm: THREE.Group;
  rForearm: THREE.Group;
  lLeg: THREE.Group;
  rLeg: THREE.Group;
  lKnee: THREE.Group;
  rKnee: THREE.Group;
  propellerGroup: THREE.Group;
  propellerBlades: THREE.Group;
  spinRingGroup: THREE.Group;
  spinArcMat: THREE.MeshBasicMaterial;
  spinGlowMat: THREE.MeshBasicMaterial;
  footShadow: THREE.Mesh;
  bubbleMesh: THREE.Mesh;
  capMat: THREE.MeshPhysicalMaterial;
  overallsMat: THREE.MeshPhysicalMaterial;
  shirtMat: THREE.MeshPhysicalMaterial;
}

function createMarioHeroRig(charId: MarioCharacterId, texPack: MarioTexPack): MarioHeroRig {
  const pal = CHAR_PALETTES[charId];
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  // Center-of-mass pivot so Contra somersault flips tumble cleanly around the belly!
  const spinPivot = new THREE.Group();
  spinPivot.position.y = 0.68;
  visual.add(spinPivot);

  // Subtle soft ground contact shadow disc at feet (stays grounded even while flipping)
  const footShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.3 })
  );
  footShadow.rotation.x = -Math.PI / 2;
  footShadow.position.y = 0.02;
  root.add(footShadow);

  // Pixar-grade Physical Materials (fabric sheen, soft skin blush, glossy leather, polished gold)
  const capMat = new THREE.MeshPhysicalMaterial({
    color: charId === 'toad' ? 0xffffff : pal.capHex,
    map: charId === 'toad' ? texPack.toadCap : null,
    bumpMap: texPack.fabricBump,
    bumpScale: 0.012,
    roughness: 0.44,
    sheen: 0.65,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffffff),
    clearcoat: charId === 'toad' ? 0.35 : 0.1,
    clearcoatRoughness: 0.35,
  });
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: pal.shirtHex,
    bumpMap: texPack.fabricBump,
    bumpScale: 0.014,
    roughness: 0.56,
    sheen: 0.72,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xfff1f2),
  });
  const overallsMat = new THREE.MeshPhysicalMaterial({
    color: pal.overallsHex,
    bumpMap: texPack.fabricBump,
    bumpScale: 0.018,
    roughness: 0.54,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xe0f2fe),
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xfdc29a,
    roughness: 0.44,
    sheen: 0.42,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xff9e8a),
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
  });
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.34,
  });
  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: 0xfafcff,
    bumpMap: texPack.fabricBump,
    bumpScale: 0.009,
    roughness: 0.38,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xe2e8f0),
  });
  const bootMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c3410,
    bumpMap: texPack.leatherBump,
    bumpScale: 0.016,
    roughness: 0.34,
    clearcoat: 0.58,
    clearcoatRoughness: 0.25,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.82 });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    metalness: 0.88,
    roughness: 0.16,
    clearcoat: 0.45,
    clearcoatRoughness: 0.15,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: charId === 'peach' ? 0xfacc15 : 0x451a03,
    roughness: 0.48,
    sheen: 0.65,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(charId === 'peach' ? 0xfef08a : 0x92400e),
  });
  const scarfHex =
    charId === 'mario' ? 0xfef08a : charId === 'luigi' ? 0xf8fafc : charId === 'toad' ? 0xef4444 : 0xf472b6;
  const scarfMat = new THREE.MeshPhysicalMaterial({
    color: scarfHex,
    bumpMap: texPack.fabricBump,
    bumpScale: 0.014,
    roughness: 0.6,
    sheen: 0.85,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffffff),
  });

  // Torso positioned relative to spinPivot (y=0.68 -> world y=0.72)
  const torso = new THREE.Group();
  torso.position.y = 0.04;
  spinPivot.add(torso);

  if (charId === 'peach') {
    const gownUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.36, 0.5, 22), overallsMat);
    gownUpper.position.y = -0.08;
    gownUpper.castShadow = true;
    torso.add(gownUpper);

    const gownFlounce = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.34, 24), overallsMat);
    gownFlounce.position.y = -0.4;
    gownFlounce.castShadow = true;
    torso.add(gownFlounce);

    const laceHem = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.045, 10, 26), gloveMat);
    laceHem.rotation.x = Math.PI / 2;
    laceHem.position.y = -0.56;
    torso.add(laceHem);

    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.042, 10, 22),
      new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.35, clearcoat: 0.35 })
    );
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.08;
    torso.add(sash);

    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.34, 20), shirtMat);
    bodice.position.y = 0.22;
    bodice.castShadow = true;
    torso.add(bodice);

    const brooch = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 14, 12),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        metalness: 0.35,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      })
    );
    brooch.scale.set(1, 1.2, 0.6);
    brooch.position.set(0, 0.25, 0.22);
    torso.add(brooch);
  } else if (charId === 'toad') {
    const tunic = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 16), shirtMat);
    tunic.scale.set(0.95, 1.05, 0.9);
    tunic.position.y = 0.06;
    torso.add(tunic);

    const pants = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), gloveMat);
    pants.scale.set(1.05, 0.72, 1.0);
    pants.position.y = -0.18;
    pants.castShadow = true;
    torso.add(pants);

    for (const side of [-1, 1]) {
      const vestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.36), overallsMat);
      vestPanel.position.set(side * 0.16, 0.14, 0.02);
      vestPanel.castShadow = true;
      torso.add(vestPanel);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.37, 0.05), goldMat);
      trim.position.set(side * 0.08, 0.14, 0.19);
      torso.add(trim);
    }
  } else {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.325, 22, 18), overallsMat);
    belly.scale.set(pal.scaleX, 1.06, 0.95);
    belly.position.y = -0.05;
    belly.castShadow = true;
    torso.add(belly);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 16), shirtMat);
    chest.position.y = 0.16;
    chest.scale.set(pal.scaleX, 0.82, 0.88);
    chest.castShadow = true;
    torso.add(chest);

    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.16), overallsMat);
    bib.position.set(0, 0.08, 0.18);
    torso.add(bib);

    for (const sx of [-0.12, 0.12]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.28, 0.24), overallsMat);
      strap.position.set(sx, 0.21, 0.04);
      torso.add(strap);

      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.032, 14), goldMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(sx, 0.12, 0.268);
      torso.add(btn);
    }
  }

  // Festive Winter Scarf Collar + Trailing Animated Ribbon Tail (secondary motion!)
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.052, 10, 20), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 0.3, 0);
  torso.add(scarfCollar);

  const scarfTail = new THREE.Group();
  scarfTail.position.set(0, 0.28, -0.2);
  torso.add(scarfTail);
  const scarfSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.26, 6, 10), scarfMat);
  scarfSeg1.rotation.x = Math.PI * 0.42;
  scarfSeg1.scale.set(1.5, 1, 0.45);
  scarfSeg1.position.set(0, -0.04, -0.16);
  scarfTail.add(scarfSeg1);
  const scarfSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.22, 6, 10), scarfMat);
  scarfSeg2.rotation.x = Math.PI * 0.48;
  scarfSeg2.scale.set(1.35, 1, 0.4);
  scarfSeg2.position.set(0, -0.06, -0.36);
  scarfTail.add(scarfSeg2);

  // Head + Expressive Pixar Eyes, Eyelids, Rosy Cheeks, Nose, Ears, Brows
  const head = new THREE.Group();
  head.position.y = charId === 'luigi' ? 0.56 : 0.52;
  torso.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.285, 24, 20), skinMat);
  headSphere.scale.set(1.0, charId === 'luigi' ? 1.08 : 1.0, 1.0);
  headSphere.castShadow = true;
  head.add(headSphere);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), skinMat);
    ear.scale.set(0.58, 1.02, 0.8);
    ear.position.set(side * 0.275, -0.01, -0.02);
    head.add(ear);

    // Subtle warm Pixar rosy cheek flush
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), blushMat);
    cheek.scale.set(1.15, 0.72, 0.35);
    cheek.position.set(side * 0.165, -0.045, 0.235);
    head.add(cheek);
  }

  // Glossy Clearcoat Pixar Eyes + Dual Specular Catchlights + Animated Blinking Eyelids
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: charId === 'toad' ? 0x0f172a : 0x0284c7,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x070a12 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidGeo = new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  let lLid: THREE.Mesh | null = null;
  let rLid: THREE.Mesh | null = null;

  for (const side of [-1, 1]) {
    const ex = side * 0.09;
    if (charId !== 'toad') {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), scleraMat);
      sclera.scale.set(0.86, 1.26, 0.45);
      sclera.position.set(ex, 0.055, 0.248);
      head.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), irisMat);
      iris.scale.set(0.86, 1.16, 0.45);
      iris.position.set(ex - side * 0.008, 0.055, 0.267);
      head.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), pupilMat);
      pupil.scale.set(0.85, 1.1, 0.45);
      pupil.position.set(ex - side * 0.008, 0.055, 0.277);
      head.add(pupil);

      const lid = new THREE.Mesh(lidGeo, skinMat);
      lid.scale.set(0.88, 1.28, 0.56);
      lid.position.set(ex, 0.06, 0.252);
      lid.rotation.x = -Math.PI * 0.58; // open by default
      head.add(lid);
      if (side === -1) lLid = lid;
      else rLid = lid;
    } else {
      const toadEye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), pupilMat);
      toadEye.scale.set(0.76, 1.28, 0.52);
      toadEye.position.set(ex, 0.04, 0.258);
      head.add(toadEye);
    }
    const bigGlint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), glintMat);
    bigGlint.position.set(ex + 0.015, 0.077, 0.285);
    head.add(bigGlint);

    const tinyGlint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), glintMat);
    tinyGlint.position.set(ex - 0.012, 0.036, 0.283);
    head.add(tinyGlint);

    if (charId !== 'toad') {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.068, 4, 10), hairMat);
      brow.rotation.z = Math.PI / 2 - side * 0.16;
      brow.position.set(ex, 0.145, 0.252);
      head.add(brow);
    }
  }

  // Sculpted Nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(charId === 'peach' ? 0.046 : charId === 'toad' ? 0.036 : 0.09, 16, 14),
    skinMat
  );
  nose.scale.set(1.12, 0.9, 1.02);
  nose.position.set(0, -0.025, 0.29);
  head.add(nose);

  let capPivot: THREE.Group | null = null;
  let mustachePivot: THREE.Group | null = null;

  if (charId === 'mario' || charId === 'luigi') {
    mustachePivot = new THREE.Group();
    mustachePivot.position.set(0, -0.09, 0.245);
    head.add(mustachePivot);

    for (const side of [-1, 1]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), hairMat);
      lobe.scale.set(1.38, 0.74, 0.72);
      lobe.rotation.z = side * -0.18;
      lobe.position.set(side * 0.068, -0.005, 0.01);
      mustachePivot.add(lobe);

      const outerLobe = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), hairMat);
      outerLobe.position.set(side * 0.136, 0.01, -0.025);
      mustachePivot.add(outerLobe);

      const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.09), hairMat);
      sideburn.position.set(side * 0.255, 0.04, 0.06);
      head.add(sideburn);
    }

    const backHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.288, 18, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.45),
      hairMat
    );
    backHair.position.set(0, 0.01, -0.05);
    head.add(backHair);

    capPivot = new THREE.Group();
    capPivot.position.set(0, 0.07, -0.02);
    head.add(capPivot);

    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.315, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      capMat
    );
    capDome.scale.set(1.06, 0.96, 1.12);
    capDome.rotation.x = -0.16;
    capDome.castShadow = true;
    capPivot.add(capDome);

    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.282, 0.058, 20, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      capMat
    );
    brim.position.set(0, 0.07, 0.19);
    brim.rotation.x = 0.16;
    capPivot.add(brim);

    const emblemTex = charId === 'luigi' ? texPack.luigiEmblem : texPack.marioEmblem;
    const badge = new THREE.Mesh(
      new THREE.CircleGeometry(0.09, 20),
      new THREE.MeshBasicMaterial({ map: emblemTex })
    );
    badge.position.set(0, 0.15, 0.302);
    badge.rotation.x = -0.18;
    capPivot.add(badge);
  } else if (charId === 'toad') {
    capPivot = new THREE.Group();
    capPivot.position.set(0, 0.25, -0.02);
    head.add(capPivot);
    const mushCap = new THREE.Mesh(new THREE.SphereGeometry(0.415, 26, 20), capMat);
    mushCap.scale.set(1.1, 0.85, 1.08);
    mushCap.castShadow = true;
    capPivot.add(mushCap);
  } else {
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 18), hairMat);
    hairBack.scale.set(1.05, 1.25, 0.98);
    hairBack.position.set(0, 0.02, -0.08);
    head.add(hairBack);

    for (const side of [-1, 1]) {
      const curl = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.24, 6, 12), hairMat);
      curl.rotation.z = side * -0.18;
      curl.position.set(side * 0.22, -0.08, -0.02);
      head.add(curl);
    }

    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
    bangs.position.set(0, 0.09, 0.05);
    bangs.rotation.x = 0.25;
    head.add(bangs);

    capPivot = new THREE.Group();
    capPivot.position.set(0, 0.34, 0.01);
    head.add(capPivot);

    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.11, 0.13, 18), goldMat);
    capPivot.add(crownBase);

    for (let p = 0; p < 4; p++) {
      const ang = (p / 4) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 8), goldMat);
      spike.position.set(Math.cos(ang) * 0.095, 0.09, Math.sin(ang) * 0.095);
      capPivot.add(spike);
    }
    const ruby = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 12, 10),
      new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.08, clearcoat: 1.0 })
    );
    ruby.position.set(0, 0.01, 0.125);
    capPivot.add(ruby);
  }

  // Propeller Cap Power Attachment
  const propellerGroup = new THREE.Group();
  propellerGroup.position.set(0, charId === 'toad' ? 0.58 : 0.42, 0);
  propellerGroup.visible = false;
  head.add(propellerGroup);

  const propCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.18, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.32, clearcoat: 0.35 })
  );
  propellerGroup.add(propCone);

  const propMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.2 })
  );
  propMast.position.y = 0.14;
  propellerGroup.add(propMast);

  const propellerBlades = new THREE.Group();
  propellerBlades.position.y = 0.22;
  propellerGroup.add(propellerBlades);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22 });
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.025, 0.1), bladeMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.68), bladeMat);
  propellerBlades.add(blade1, blade2);

  // Articulated Shoulder -> Forearm -> Glove (bends cleanly during Contra tuck roll!)
  const makeArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.335, 0.21, 0);
    torso.add(arm);
    const sleeveMat = charId === 'toad' ? skinMat : shirtMat;
    const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.11, 6, 12), sleeveMat);
    upperSleeve.position.y = -0.08;
    upperSleeve.castShadow = true;
    arm.add(upperSleeve);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.15, 0);
    arm.add(forearm);

    const lowerSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.08, 6, 10), sleeveMat);
    lowerSleeve.position.y = -0.05;
    forearm.add(lowerSleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.086, 0.06, 12), gloveMat);
    cuff.position.y = -0.11;
    forearm.add(cuff);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 14), gloveMat);
    glove.scale.set(1.0, 1.08, 1.14);
    glove.position.y = -0.19;
    glove.castShadow = true;
    forearm.add(glove);
    return { arm, forearm };
  };
  const { arm: lArm, forearm: lForearm } = makeArm(-1);
  const { arm: rArm, forearm: rForearm } = makeArm(1);

  // Articulated Hip -> Knee -> Boot (attached to spinPivot so legs tuck tightly in Contra flips!)
  const makeLeg = (side: -1 | 1): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.15, -0.26, 0);
    spinPivot.add(leg);
    const legMat = charId === 'peach' ? gloveMat : charId === 'toad' ? skinMat : overallsMat;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.11, 6, 12), legMat);
    thigh.position.y = -0.08;
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.16, 0);
    leg.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.08, 6, 12), legMat);
    shin.position.y = -0.05;
    shin.castShadow = true;
    knee.add(shin);

    const shoeMat =
      charId === 'peach'
        ? new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.28, clearcoat: 0.65 })
        : bootMat;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.155, 8, 14), shoeMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.17, 0.065);
    boot.castShadow = true;
    knee.add(boot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.33), soleMat);
    sole.position.set(0, -0.24, 0.065);
    knee.add(sole);
    return { leg, knee };
  };
  const { leg: lLeg, knee: lKnee } = makeLeg(-1);
  const { leg: rLeg, knee: rKnee } = makeLeg(1);

  // Contra-Style Airborne Spin-Arc Trail Ring + Whoosh Halo (fades in during flips!)
  const spinRingGroup = new THREE.Group();
  spinRingGroup.position.y = 0.68;
  spinRingGroup.visible = false;
  visual.add(spinRingGroup);

  const spinArcMat = new THREE.MeshBasicMaterial({
    color: pal.bubbleHex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const spinArc1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.046, 8, 28, Math.PI * 1.45),
    spinArcMat
  );
  spinArc1.rotation.y = Math.PI * 0.5;
  spinRingGroup.add(spinArc1);

  const spinArc2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.03, 8, 24, Math.PI * 1.1),
    spinArcMat
  );
  spinArc2.rotation.y = Math.PI * 0.5;
  spinArc2.rotation.x = Math.PI * 0.9;
  spinRingGroup.add(spinArc2);

  const spinGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const spinGlow = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 14), spinGlowMat);
  spinGlow.scale.set(0.68, 1.0, 1.0);
  spinRingGroup.add(spinGlow);

  // Co-Op Rescue Bubble mesh
  const bubbleMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 18, 14),
    new THREE.MeshBasicMaterial({
      color: pal.bubbleHex,
      transparent: true,
      opacity: 0.38,
      wireframe: true,
    })
  );
  bubbleMesh.position.y = 0.68;
  bubbleMesh.visible = false;
  root.add(bubbleMesh);

  return {
    root,
    visual,
    spinPivot,
    torso,
    head,
    capPivot,
    mustachePivot,
    scarfTail,
    lLid,
    rLid,
    lArm,
    rArm,
    lForearm,
    rForearm,
    lLeg,
    rLeg,
    lKnee,
    rKnee,
    propellerGroup,
    propellerBlades,
    spinRingGroup,
    spinArcMat,
    spinGlowMat,
    footShadow,
    bubbleMesh,
    capMat,
    overallsMat,
    shirtMat,
  };
}

function disposeThreeObj(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry && !child.geometry.userData?.shared) {
        child.geometry.dispose();
      }
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material?.dispose();
    }
  });
}

interface MarioPlayerRuntime {
  slot: 0 | 1 | 2 | 3;
  charId: MarioCharacterId;
  rig: MarioHeroRig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  crouching: boolean;
  stride: number;
  power: MarioPowerTier;
  propellerReady: boolean;
  propellerSpinTimer: number;
  starTimer: number;
  invuln: number;
  fireCooldown: number;
  kickAnim: number;
  kickAirDive: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  wallTouchDir: -1 | 0 | 1;
  wallJumpLockTimer: number;
  forwardJumpDir: -1 | 0 | 1;
  forwardJumpSpeed: number;
  forwardJumpTimer: number;
  prevJumpHeld: boolean;
  inBubble: boolean;
  bubbleTimer: number;
  finishedFlagpole: boolean;
  wasGrounded: boolean;
  airRollActive: boolean;
  airRollAngle: number;
  airRollSpeed: number;
  squashX: number;
  squashY: number;
  runTilt: number;
  rollGlow: number;
  blinkTimer: number;
  blinkPhase: number;
  trailCooldown: number;
  stepPuffCooldown: number;
  capBounce: number;
  vaultTimer: number;
  vaultDir: -1 | 0 | 1;
  crouchBlend: number;
}

interface MarioMotionBuffer {
  hasPose: boolean;
  moveX: number;
  aimDirX: -1 | 0 | 1;
  facingDir: -1 | 1;
  fakeRunSpeed: number;
  jumpHeld: boolean;
  crouchHeld: boolean;
  fireHeld: boolean;
  punchEdge: boolean;
  kickEdge: boolean;
}

function createMotionBuffer(): MarioMotionBuffer {
  return {
    hasPose: false,
    moveX: 0,
    aimDirX: 0,
    facingDir: 1,
    fakeRunSpeed: 0,
    jumpHeld: false,
    crouchHeld: false,
    fireHeld: false,
    punchEdge: false,
    kickEdge: false,
  };
}

interface PlatformRuntime {
  mesh: THREE.Group;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number;
  dy: number;
  style: MarioPlatformDef['style'];
  oneWay: boolean;
  moving?: { axis: 'x' | 'y'; amp: number; speed: number; phase?: number };
}

interface BlockRuntime {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  kind: 'brick' | 'question' | 'stone' | 'cloud';
  reward: MarioBlockReward;
  used: boolean;
  broken: boolean;
  bounceY: number;
}

interface PipeRuntime {
  x: number;
  y: number;
  topY: number;
  radius: number;
  hasPiranha: boolean;
  piranhaMesh?: THREE.Group;
  piranhaY: number;
  piranhaDefeated: boolean;
}

interface SpringRuntime {
  x: number;
  y: number;
  capMesh: THREE.Mesh;
  compression: number;
}

interface FireBarRuntime {
  x: number;
  y: number;
  length: number;
  speed: number;
  angle: number;
  orbs: THREE.Mesh[];
}

interface EnemyRuntime {
  kind: MarioEnemyKind;
  mesh: THREE.Group;
  x: number;
  y: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  speed: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'shell-idle' | 'shell-sliding' | 'frozen' | 'dead';
  shellTimer: number;
  freezeTimer: number;
  hitFlash: number;
  stride: number;
}

interface PowerDropRuntime {
  mesh: THREE.Group;
  kind: 'mushroom' | 'fireflower' | 'propeller' | 'iceflower' | 'heartpower' | 'heartlife' | 'star' | 'oneup';
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

interface FireballRuntime {
  mesh: THREE.Object3D;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: 'fire' | 'ice' | 'wave' | 'heart';
}

interface CoinRuntime {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  collected: boolean;
}

interface HeartRuntime {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  collected: boolean;
  phase: number;
}

interface BirthdayPlaneRuntime {
  group: THREE.Group;
  propeller: THREE.Mesh;
  banner: THREE.Mesh;
  offsetX: number;
  speed: number;
  dir: 1 | -1;
  tierFraction: number;
  zDepth: number;
}

interface ParticleRuntime {
  mesh: THREE.Object3D;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export const game6Mario25d: ArcadeGameModule = {
  meta: {
    id: 'plumber-odyssey-25d',
    title: 'Plumber Odyssey 2.5D',
    subtitle: '10 Horizontal 15-Floor Worlds · 1–4P Same-Screen Co-Op',
    genre: 'Horizontal 2.5D Platformer',
    players: '1–4 Players Co-Op',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 4,
    description:
      'Play 1 to 4 players together on the same horizontal screen! Pick Mario, Luigi, Toad, or Peach and dash across 10 wide 15-floor worlds packed with coins, Propeller Caps, Ice & Fire Flowers, bounce springs, and Flagpole summits!',
    controlsSummary: [
      'P1: A/D + W/Space + E (Power) + Q (Kick) · Touch / Cam 1',
      'P2: ←/→ + ↑ + Enter (Power) + RShift (Kick) · Cam 2',
      'P3: F/H + T + Y (Power) + R (Kick) · Cam 3',
      'P4: J/L + I + O (Power) + U (Kick) · Cam 4',
      'Run, jump & throw hearts across 10 huge Snowy Christmas Worlds!',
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
    rootEl.appendChild(canvas);

    const hudMount = document.createElement('div');
    hudMount.className = 'pointer-events-none absolute inset-0';
    rootEl.appendChild(hudMount);
    const hudRoot: Root = createRoot(hudMount);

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
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.72;
      roomEnv.dispose();
    } catch {
      envTarget = null;
    }

    const initW = container.clientWidth || 1280;
    const initH = container.clientHeight || 720;
    const initAspect = initW / Math.max(1, initH);
    const camera = new THREE.PerspectiveCamera(
      initAspect < 1.05 ? 52 : initAspect > 2.6 ? 44 : initAspect > 2.0 ? 45 : 46,
      initAspect,
      0.2,
      340
    );

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.96);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.48);
    sun.position.set(16, 36, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -44;
    sun.shadow.camera.right = 44;
    sun.shadow.camera.top = 44;
    sun.shadow.camera.bottom = -44;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 130;
    scene.add(sun);
    scene.add(sun.target);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.68);
    rimLight.position.set(-14, 18, -16);
    scene.add(rimLight);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    const texPack = createMarioTexPack();
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);
    const entityGroup = new THREE.Group();
    scene.add(entityGroup);
    const skyFxGroup = new THREE.Group();
    scene.add(skyFxGroup);

    // Shared 3D Heart Geometry for collectibles, thrown projectiles & heart bursts!
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.26);
    heartShape.bezierCurveTo(0.06, -0.2, 0.34, 0.02, 0.34, 0.2);
    heartShape.bezierCurveTo(0.34, 0.38, 0.14, 0.42, 0, 0.25);
    heartShape.bezierCurveTo(-0.14, 0.42, -0.34, 0.38, -0.34, 0.2);
    heartShape.bezierCurveTo(-0.34, 0.02, -0.06, -0.2, 0, -0.26);
    const sharedHeartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    sharedHeartGeo.center();
    sharedHeartGeo.userData.shared = true;

    const sharedPuffGeo = new THREE.SphereGeometry(0.18, 10, 8);
    sharedPuffGeo.userData.shared = true;

    const makeHeartMesh = (color = 0xf43f5e, emissive = 0xe11d48, scale = 1.0): THREE.Mesh => {
      const m = new THREE.Mesh(
        sharedHeartGeo,
        new THREE.MeshStandardMaterial({
          color,
          emissive,
          emissiveIntensity: 0.65,
          roughness: 0.22,
          metalness: 0.15,
        })
      );
      m.scale.setScalar(scale);
      return m;
    };

    // Decorated Snow-Capped Christmas Tree helper
    const makeChristmasTree = (scale = 1.0): THREE.Group => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 0.72, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
      );
      trunk.position.y = 0.36;
      tree.add(trunk);

      const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
      const tierDefs: [number, number, number][] = [
        [1.15, 1.3, 1.15],
        [0.9, 1.15, 1.9],
        [0.64, 0.95, 2.55],
      ];
      tierDefs.forEach(([r, h, y]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), pineMat);
        cone.position.y = y;
        cone.castShadow = true;
        tree.add(cone);

        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.56, h * 0.42, 8), snowMat);
        snowCap.position.y = y + h * 0.31;
        tree.add(snowCap);
      });

      const ornamentColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xf472b6];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const rad = i % 2 === 0 ? 0.86 : 0.58;
        const oy = i % 2 === 0 ? 1.08 : 1.85;
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshBasicMaterial({ color: ornamentColors[i % ornamentColors.length] })
        );
        orb.position.set(Math.cos(ang) * rad, oy, Math.sin(ang) * rad);
        tree.add(orb);
      }

      const topper = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.0,
        })
      );
      topper.position.y = 3.16;
      tree.add(topper);

      tree.scale.setScalar(scale);
      return tree;
    };

    const makeCandyCanePost = (): THREE.Group => {
      const grp = new THREE.Group();
      const caneTex = makeCanvasTex(32, 128, (ctx) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 32, 128);
        ctx.fillStyle = '#ef4444';
        for (let y = -32; y < 160; y += 28) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(32, y - 16);
          ctx.lineTo(32, y - 2);
          ctx.lineTo(0, y + 14);
          ctx.closePath();
          ctx.fill();
        }
      });
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 1.9, 10),
        new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.35 })
      );
      pole.position.y = 0.95;
      grp.add(pole);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      bulb.position.y = 1.98;
      grp.add(bulb);
      return grp;
    };

    // Upper Sky Birthday Planes towing festive banners ("HAPPY BIRTHDAY AARAV" & "4 YEARS!")
    const createBirthdayPlane = (
      bannerTextStr: string,
      fuselageColor: number,
      bannerBg: string,
      bannerAccent: string,
      dir: 1 | -1,
      tierFraction: number,
      zDepth: number,
      offsetX: number,
      speed: number
    ): BirthdayPlaneRuntime => {
      const grp = new THREE.Group();

      const bodyMat = new THREE.MeshStandardMaterial({
        color: fuselageColor,
        roughness: 0.35,
        metalness: 0.25,
      });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });

      const fuselage = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.78), bodyMat);
      grp.add(fuselage);

      const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.55, 10), goldMat);
      nose.rotation.z = -Math.PI * 0.5;
      nose.position.set(1.5, 0, 0);
      grp.add(nose);

      const topWing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 3.2), goldMat);
      topWing.position.set(0.2, 0.58, 0);
      grp.add(topWing);

      const botWing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 2.7), bodyMat);
      botWing.position.set(0.2, -0.38, 0);
      grp.add(botWing);

      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.1), bodyMat);
      tailFin.position.set(-1.15, 0.52, 0);
      grp.add(tailFin);

      const prop = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 1.35, 0.16),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      prop.position.set(1.85, 0, 0);
      grp.add(prop);

      // Rope connecting plane tail to banner
      const rope = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.06, 0.06),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      rope.position.set(-2.05, 0.05, 0);
      grp.add(rope);

      // Crisp wide double-sided banner canvas texture
      const bTex = makeCanvasTex(1024, 192, (ctx) => {
        ctx.fillStyle = bannerBg;
        ctx.fillRect(0, 0, 1024, 192);
        ctx.strokeStyle = bannerAccent;
        ctx.lineWidth = 14;
        ctx.strokeRect(10, 10, 1004, 172);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeRect(24, 24, 976, 144);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 72px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 8;
        ctx.fillText(bannerTextStr, 512, 98);
      });

      const bWidth = bannerTextStr.length > 14 ? 13.8 : 9.4;
      const bGeo = new THREE.PlaneGeometry(bWidth, 2.35);
      const bMat = new THREE.MeshBasicMaterial({
        map: bTex,
        side: THREE.DoubleSide,
      });
      const banner = new THREE.Mesh(bGeo, bMat);
      banner.position.set(-2.85 - bWidth * 0.5, 0.05, 0);
      if (dir === -1) {
        // Flip plane visually while keeping banner text readable left-to-right!
        grp.rotation.y = Math.PI;
        banner.rotation.y = Math.PI;
      }
      grp.add(banner);

      skyFxGroup.add(grp);
      return {
        group: grp,
        propeller: prop,
        banner,
        offsetX,
        speed,
        dir,
        tierFraction,
        zDepth,
      };
    };

    const birthdayPlanes: BirthdayPlaneRuntime[] = [
      createBirthdayPlane(
        'HAPPY BIRTHDAY AARAV',
        0xef4444,
        '#be123c',
        '#facc15',
        1,
        0.34,
        -11,
        -10,
        5.8
      ),
      createBirthdayPlane(
        '4 YEARS!',
        0x0ea5e9,
        '#0369a1',
        '#fde047',
        -1,
        0.24,
        -13,
        14,
        4.6
      ),
      createBirthdayPlane(
        'HAPPY 4TH BIRTHDAY',
        0x16a34a,
        '#15803d',
        '#facc15',
        1,
        0.39,
        -15,
        24,
        3.9
      ),
    ];

    // Falling Snowy Christmas Particle Layer (tracks camera smoothly so it snows across the whole view!)
    const snowCount = 340;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowOffsets = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowOffsets[i * 3] = (Math.random() - 0.5) * 90;
      snowOffsets[i * 3 + 1] = (Math.random() - 0.5) * 38;
      snowOffsets[i * 3 + 2] = -6 + Math.random() * 14;
      snowPositions[i * 3] = snowOffsets[i * 3];
      snowPositions[i * 3 + 1] = snowOffsets[i * 3 + 1];
      snowPositions[i * 3 + 2] = snowOffsets[i * 3 + 2];
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowSpriteTex = makeCanvasTex(32, 32, (ctx) => {
      const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
      grad.addColorStop(0, 'rgba(255,255,255,0.98)');
      grad.addColorStop(0.55, 'rgba(224,242,254,0.7)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    });
    const snowPoints = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({
        map: snowSpriteTex,
        size: 0.42,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    skyFxGroup.add(snowPoints);

    const selectedChars: [MarioCharacterId, MarioCharacterId, MarioCharacterId, MarioCharacterId] = [
      'mario',
      'luigi',
      'toad',
      'peach',
    ];

    const makePlayer = (slot: 0 | 1 | 2 | 3, charId: MarioCharacterId): MarioPlayerRuntime => {
      const rig = createMarioHeroRig(charId, texPack);
      scene.add(rig.root);
      return {
        slot,
        charId,
        rig,
        x: 10 + slot * 2.4,
        y: 0.9,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: false,
        crouching: false,
        stride: 0,
        power: 'small',
        propellerReady: false,
        propellerSpinTimer: 0,
        starTimer: 0,
        invuln: 0,
        fireCooldown: 0,
        kickAnim: 0,
        kickAirDive: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        wallTouchDir: 0,
        wallJumpLockTimer: 0,
        forwardJumpDir: 0,
        forwardJumpSpeed: 0.65,
        forwardJumpTimer: 0,
        prevJumpHeld: false,
        inBubble: false,
        bubbleTimer: 0,
        finishedFlagpole: false,
        wasGrounded: false,
        airRollActive: false,
        airRollAngle: 0,
        airRollSpeed: 15.0,
        squashX: 1,
        squashY: 1,
        runTilt: 0,
        rollGlow: 0,
        blinkTimer: 2.2 + slot * 0.7,
        blinkPhase: 0,
        trailCooldown: 0,
        stepPuffCooldown: 0,
        capBounce: 0,
        vaultTimer: 0,
        vaultDir: 0,
        crouchBlend: 0,
      };
    };

    const allPlayers: [MarioPlayerRuntime, MarioPlayerRuntime, MarioPlayerRuntime, MarioPlayerRuntime] = [
      makePlayer(0, selectedChars[0]),
      makePlayer(1, selectedChars[1]),
      makePlayer(2, selectedChars[2]),
      makePlayer(3, selectedChars[3]),
    ];

    const rebuildPlayerRig = (slot: 0 | 1 | 2 | 3, charId: MarioCharacterId) => {
      selectedChars[slot] = charId;
      const pl = allPlayers[slot];
      if (pl.charId === charId) return;
      scene.remove(pl.rig.root);
      disposeThreeObj(pl.rig.root);
      pl.charId = charId;
      pl.rig = createMarioHeroRig(charId, texPack);
      pl.rig.root.position.set(pl.x, pl.y, 0);
      pl.rig.root.visible = slot < playerCount;
      scene.add(pl.rig.root);
    };

    // Shared Game State
    let controlMode: ControlMode = callbacks.controlMode;
    let playerCount: 1 | 2 | 3 | 4 = 4; // Default 4P ready so all 4 characters shine!
    let kidMode = true;
    let worldIndex = 0;
    let phase: MarioPhase = 'title';
    let lives = 6;
    let coins = 0;
    let heartsCollected = 0;
    let score = 0;
    let timeLeft = 540;
    let currentFloor = 0;
    let checkpointReached = false;
    let bannerText: string | null = null;
    let bannerTimer = 0;
    let flagpoleSliding = false;
    let goalWalkTimer = 0;
    let flagMesh: THREE.Mesh | null = null;
    let checkpointBannerMesh: THREE.Mesh | null = null;

    let platforms: PlatformRuntime[] = [];
    let blocks: BlockRuntime[] = [];
    let pipes: PipeRuntime[] = [];
    let springs: SpringRuntime[] = [];
    let fireBars: FireBarRuntime[] = [];
    let enemies: EnemyRuntime[] = [];
    let drops: PowerDropRuntime[] = [];
    let fireballs: FireballRuntime[] = [];
    let coinPickups: CoinRuntime[] = [];
    let heartPickups: HeartRuntime[] = [];
    let particles: ParticleRuntime[] = [];

    // Input State (Code-based for clean 4P multi-key tracking)
    const keys = new Set<string>();
    const touch = {
      moveX: 0,
      moveY: 0,
      jumpHeld: false,
      fireHeld: false,
      kickEdge: false,
    };
    const motionSlots: [MarioMotionBuffer, MarioMotionBuffer, MarioMotionBuffer, MarioMotionBuffer] = [
      createMotionBuffer(),
      createMotionBuffer(),
      createMotionBuffer(),
      createMotionBuffer(),
    ];

    const activePlayers = (): MarioPlayerRuntime[] => allPlayers.slice(0, playerCount);

    const showBanner = (txt: string, dur = 2.0) => {
      bannerText = txt;
      bannerTimer = dur;
    };

    const disposeGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        disposeThreeObj(ch);
      }
    };

    const spawnBurst = (x: number, y: number, color: number, count = 10) => {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.18, 0.18),
          new THREE.MeshBasicMaterial({ color })
        );
        m.position.set(x, y, (Math.random() - 0.5) * 0.5);
        entityGroup.add(m);
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 2.5 + Math.random() * 4.5;
        particles.push({
          mesh: m,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd + 2.5,
          vz: (Math.random() - 0.5) * 2.5,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25,
          gravity: 14,
        });
      }
    };

    const spawnHeartBurst = (x: number, y: number, count = 7) => {
      for (let i = 0; i < count; i++) {
        const hm = makeHeartMesh(i % 2 === 0 ? 0xf43f5e : 0xf472b6, 0xe11d48, 0.45);
        hm.position.set(x, y, (Math.random() - 0.5) * 0.4);
        entityGroup.add(hm);
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.3;
        const spd = 2.4 + Math.random() * 3.8;
        particles.push({
          mesh: hm,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd + 3.2,
          vz: (Math.random() - 0.5) * 1.5,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.25,
          gravity: 10,
        });
      }
    };

    const spawnSoftPuff = (
      x: number,
      y: number,
      color: number,
      count = 5,
      spreadSpeed = 2.4,
      scaleBase = 0.85,
      gravity = 2.2,
      zJitter = 0.35
    ) => {
      for (let i = 0; i < count; i++) {
        const pm = new THREE.Mesh(
          sharedPuffGeo,
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.78,
            depthWrite: false,
          })
        );
        const sc = scaleBase * (0.65 + Math.random() * 0.65);
        pm.scale.setScalar(sc);
        pm.position.set(x + (Math.random() - 0.5) * 0.25, y + (Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * zJitter);
        entityGroup.add(pm);
        const ang = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.6;
        const spd = spreadSpeed * (0.35 + Math.random() * 0.75);
        particles.push({
          mesh: pm,
          vx: Math.cos(ang) * spd,
          vy: Math.abs(Math.sin(ang)) * spd * 0.55 + 0.5,
          vz: (Math.random() - 0.5) * 0.8,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.2,
          gravity,
        });
      }
    };

    const spawnPowerDrop = (x: number, y: number, reward: MarioBlockReward) => {
      if (reward === 'coin') {
        coins += 1;
        score += 100;
        sfx.playLumPickup(coins);
        spawnBurst(x, y + 0.6, 0xfacc15, 7);
        if (coins >= 100) {
          coins -= 100;
          lives += 1;
          sfx.playCageBreak();
          showBanner('100 COINS -> 1-UP!', 2.2);
        }
        return;
      }

      const grp = new THREE.Group();
      grp.position.set(x, y + 0.7, 0);

      if (reward === 'mushroom' || reward === 'oneup') {
        const capCol = reward === 'oneup' ? 0x22c55e : 0xef4444;
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
          new THREE.MeshStandardMaterial({ color: capCol, roughness: 0.35 })
        );
        cap.position.y = 0.08;
        grp.add(cap);
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 0.3, 12),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
        );
        stem.position.y = -0.05;
        grp.add(stem);
      } else if (reward === 'fireflower') {
        const petal = new THREE.Mesh(
          new THREE.TorusGeometry(0.22, 0.09, 10, 16),
          new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: 0xea580c,
            emissiveIntensity: 0.7,
          })
        );
        petal.position.y = 0.16;
        grp.add(petal);
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xfacc15 })
        );
        core.position.y = 0.16;
        grp.add(core);
      } else if (reward === 'iceflower') {
        const petal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.28, 0),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.75,
          })
        );
        petal.position.y = 0.16;
        grp.add(petal);
      } else if (reward === 'propeller') {
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
        );
        cap.position.y = 0.04;
        grp.add(cap);
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.05, 0.12),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.45 })
        );
        blade.position.y = 0.38;
        grp.add(blade);
      } else if (reward === 'heartpower') {
        const h = makeHeartMesh(0xf43f5e, 0xe11d48, 1.15);
        h.position.y = 0.2;
        grp.add(h);
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.05, 8, 16),
          new THREE.MeshBasicMaterial({ color: 0xfde047 })
        );
        halo.position.y = 0.2;
        grp.add(halo);
      } else if (reward === 'heartlife') {
        const h = makeHeartMesh(0xfb7185, 0xf43f5e, 1.3);
        h.position.y = 0.22;
        grp.add(h);
      } else {
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.34, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xf59e0b,
            emissiveIntensity: 1.0,
          })
        );
        star.position.y = 0.12;
        grp.add(star);
      }

      entityGroup.add(grp);
      drops.push({
        mesh: grp,
        kind: reward,
        x,
        y: y + 0.7,
        vx: reward === 'fireflower' || reward === 'iceflower' || reward === 'heartpower' ? 0 : 2.1,
        vy: reward === 'star' ? 5.2 : 3.2,
        age: 0,
      });
      sfx.playMushroomBounce();
    };

    const currentWorld = (): MarioWorldDef => MARIO_WORLDS[worldIndex];

    const resetPlayerAtSpawn = (pl: MarioPlayerRuntime, sx: number, sy: number, resetPower: boolean) => {
      pl.x = sx;
      pl.y = sy;
      pl.vx = 0;
      pl.vy = 0;
      pl.facing = 1;
      pl.grounded = false;
      pl.crouching = false;
      pl.coyoteTimer = 0;
      pl.jumpBufferTimer = 0;
      pl.wallTouchDir = 0;
      pl.wallJumpLockTimer = 0;
      pl.forwardJumpDir = 0;
      pl.forwardJumpSpeed = 0.65;
      pl.forwardJumpTimer = 0;
      pl.kickAnim = 0;
      pl.kickAirDive = false;
      pl.inBubble = false;
      pl.bubbleTimer = 0;
      pl.rig.bubbleMesh.visible = false;
      pl.finishedFlagpole = false;
      pl.starTimer = 0;
      pl.invuln = 1.2;
      pl.propellerReady = true;
      pl.propellerSpinTimer = 0;
      pl.wasGrounded = false;
      pl.airRollActive = false;
      pl.airRollAngle = 0;
      pl.squashX = 1;
      pl.squashY = 1;
      pl.runTilt = 0;
      pl.rollGlow = 0;
      pl.capBounce = 0;
      pl.vaultTimer = 0;
      pl.vaultDir = 0;
      pl.crouchBlend = 0;
      pl.rig.spinPivot.rotation.x = 0;
      pl.rig.spinPivot.rotation.z = 0;
      pl.rig.spinRingGroup.visible = false;
      if (resetPower) pl.power = kidMode ? 'heart' : 'small';
    };

    const buildWorld = (idx: number, resetPower = false, fromCheckpoint = false) => {
      worldIndex = idx;
      const w = currentWorld();

      disposeGroup(worldGroup);
      disposeGroup(entityGroup);
      platforms = [];
      blocks = [];
      pipes = [];
      springs = [];
      fireBars = [];
      enemies = [];
      drops = [];
      fireballs = [];
      coinPickups = [];
      heartPickups = [];
      particles = [];
      flagMesh = null;
      checkpointBannerMesh = null;

      scene.background = new THREE.Color(w.skyTop);
      scene.fog = new THREE.FogExp2(w.fogColor, 0.0055);
      timeLeft = kidMode ? 540 : 360;
      flagpoleSliding = false;
      goalWalkTimer = 0;
      if (!fromCheckpoint) {
        checkpointReached = false;
        currentFloor = 0;
      }

      const spawnBaseX = fromCheckpoint && checkpointReached ? w.checkpointX - 3.0 : 4.2;
      const spawnY = fromCheckpoint && checkpointReached ? w.checkpointY + 1.0 : 0.9;
      allPlayers.forEach((pl, i) => {
        resetPlayerAtSpawn(pl, spawnBaseX + i * 1.7, spawnY, resetPower);
        pl.rig.root.visible = i < playerCount;
      });

      // Open Atmospheric Sky Backdrop + Wide Horizontal Parallax Scenery
      const skyGradTex = makeCanvasTex(16, 256, (ctx) => {
        const topC = new THREE.Color(w.skyTop);
        const botC = new THREE.Color(w.skyBottom);
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, `#${topC.getHexString()}`);
        grad.addColorStop(1, `#${botC.getHexString()}`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 16, 256);
      });
      const skyBackdrop = new THREE.Mesh(
        new THREE.PlaneGeometry(640, 120),
        new THREE.MeshBasicMaterial({ map: skyGradTex })
      );
      skyBackdrop.position.set(w.length / 2, 18, -32);
      worldGroup.add(skyBackdrop);

      // Wide Side Landscape Ground Wings matching the foreground deck theme (textured & seamless)
      const wingTex =
        w.theme === 'meadow' || w.theme === 'sky'
          ? texPack.soilBrick.clone()
          : w.theme === 'cavern'
          ? texPack.cavernRock.clone()
          : w.theme === 'lagoon'
          ? texPack.coralWood.clone()
          : w.theme === 'citadel'
          ? texPack.obsidian.clone()
          : texPack.castleStone.clone();
      wingTex.repeat.set(22, 1);
      wingTex.needsUpdate = true;
      const wingFloorMat = new THREE.MeshStandardMaterial({ map: wingTex, roughness: 0.85 });
      const wingCapColor =
        w.theme === 'meadow' || w.theme === 'sky'
          ? 0xf8fafc
          : w.theme === 'cavern'
          ? 0x38bdf8
          : w.theme === 'lagoon'
          ? 0xe0f2fe
          : w.theme === 'citadel'
          ? 0xf97316
          : 0xe2e8f0;
      const wingCapMat = new THREE.MeshStandardMaterial({ color: wingCapColor, roughness: 0.55 });
      for (const sideX of [-54, w.length + 54]) {
        const wingGround = new THREE.Mesh(new THREE.BoxGeometry(108, 2.75, 4.0), wingFloorMat);
        wingGround.position.set(sideX, -1.62, -0.35);
        wingGround.receiveShadow = true;
        worldGroup.add(wingGround);

        const wingCap = new THREE.Mesh(new THREE.BoxGeometry(108, 0.34, 4.18), wingCapMat);
        wingCap.position.set(sideX, -0.14, -0.35);
        wingCap.receiveShadow = true;
        worldGroup.add(wingCap);
      }

      // Smooth Rounded Snowy Christmas Rolling Hills & Background Pines across the huge panorama
      for (let hx = -96; hx <= w.length + 96; hx += 12) {
        if (w.theme === 'meadow' || w.theme === 'sky' || w.theme === 'lagoon') {
          const idxSeed = Math.abs(Math.round(hx));
          const hillScaleY = 0.78 + (idxSeed % 3) * 0.25;
          const hill = new THREE.Mesh(
            new THREE.SphereGeometry(7.2, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
            new THREE.MeshStandardMaterial({
              color: idxSeed % 2 === 0 ? 0xf8fafc : 0xe0f2fe,
              roughness: 0.85,
            })
          );
          hill.scale.set(1.24, hillScaleY, 0.55);
          hill.position.set(hx, -2.5, -18 - (idxSeed % 5));
          worldGroup.add(hill);

          if (idxSeed % 24 === 0) {
            const bgTree = makeChristmasTree(1.25 + (idxSeed % 3) * 0.18);
            bgTree.position.set(hx + 2, -0.4, -7.2);
            worldGroup.add(bgTree);
          }
        } else if (w.theme === 'cavern') {
          const spire = new THREE.Mesh(
            new THREE.ConeGeometry(2.4, 12, 6),
            new THREE.MeshStandardMaterial({
              color: 0x312e81,
              emissive: 0x1e1b4b,
              roughness: 0.6,
            })
          );
          spire.position.set(hx, 3.2, -18);
          worldGroup.add(spire);
        } else {
          const distantTower = new THREE.Mesh(
            new THREE.BoxGeometry(4.8, 28, 3.2),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
          );
          distantTower.position.set(hx, 8.0, -18);
          worldGroup.add(distantTower);
        }
      }

      // Foreground Festive Christmas Trees & Candy-Cane Light Posts spread across the ENTIRE giant level!
      const festTrees: [number, number, number, number][] = [
        [2.4, 0, -1.65, 1.05],
        [27.2, 0, -1.8, 0.95],
        [40.4, 0, -1.65, 1.1],
        [54.2, 0, -1.75, 1.0],
        [75.0, 0.6, -1.75, 1.05],
        [94.2, 0, -1.75, 0.95],
        [w.checkpointX - 8.8, w.checkpointY, -1.65, 1.1],
        [w.checkpointX + 8.8, w.checkpointY, -1.65, 1.1],
        [136.5, 0, -1.75, 1.0],
        [158.0, 0.9, -1.75, 1.05],
        [180.5, 0, -1.75, 1.05],
        [w.goalX - 5.5, w.goalY, -1.65, 1.15],
        [w.goalX + 6.8, w.goalY, -1.65, 1.25],
      ];
      festTrees.forEach(([tx, ty, tz, sc]) => {
        const tree = makeChristmasTree(sc);
        tree.position.set(tx, ty, tz);
        worldGroup.add(tree);
      });
      const canePositions: [number, number][] = [
        [7.4, 0],
        [15.8, 0],
        [25.6, 0],
        [34.5, 0],
        [49.5, 0],
        [60.0, 0],
        [70.2, 0.6],
        [90.2, 0],
        [w.checkpointX - 5.2, w.checkpointY],
        [w.checkpointX + 5.2, w.checkpointY],
        [131.5, 0],
        [152.5, 0.9],
        [174.5, 0],
        [196.0, 0],
        [w.goalX - 2.8, w.goalY],
      ];
      canePositions.forEach(([cx, cy]) => {
        const cane = makeCandyCanePost();
        cane.position.set(cx, cy, -1.45);
        worldGroup.add(cane);
      });

      // Crisp Horizontal Zone Signposts along the Giant Stage (Z1 .. Z15)
      const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.4 });
      for (const sp of w.floorSignposts) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.35, 8), postMat);
        post.position.set(sp.x, sp.y + 0.68, -1.25);
        worldGroup.add(post);

        const plaqueTex = makeCanvasTex(128, 64, (ctx) => {
          ctx.fillStyle = sp.floor === w.floors ? '#f59e0b' : sp.floor === 8 ? '#10b981' : '#1e293b';
          ctx.fillRect(0, 0, 128, 64);
          ctx.strokeStyle = sp.floor === w.floors ? '#fef3c7' : '#94a3b8';
          ctx.lineWidth = 6;
          ctx.strokeRect(3, 3, 122, 58);
          ctx.fillStyle = sp.floor === w.floors ? '#0f172a' : '#f8fafc';
          ctx.font = '900 32px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`Z${sp.floor}`, 64, 34);
        });
        const plaque = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.65, 0.12),
          new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.45 })
        );
        plaque.position.set(sp.x, sp.y + 1.25, -1.18);
        worldGroup.add(plaque);
      }

      // Parallax Sky Clouds / Crystals / Torches distributed across the wide horizontal horizon
      for (const bandY of [6.5, 11.2, 16.0]) {
        for (let cx = 6 + (bandY % 4) * 3; cx <= w.length + 14; cx += 20) {
          if (w.theme === 'meadow' || w.theme === 'sky' || w.theme === 'lagoon') {
            const cloud = new THREE.Group();
            const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
            for (const [ox, oy, r] of [
              [-1.1, 0, 0.9],
              [0, 0.42, 1.15],
              [1.1, 0.05, 0.85],
            ]) {
              const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cMat);
              puff.position.set(ox, oy, 0);
              cloud.add(puff);
            }
            cloud.position.set(cx, bandY + Math.sin(cx * 0.13) * 0.9, -10.5 - (bandY > 12 ? 3 : 0));
            worldGroup.add(cloud);
          } else if (w.theme === 'cavern') {
            const crystal = new THREE.Mesh(
              new THREE.ConeGeometry(0.65, 2.5, 6),
              new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                emissive: 0x0284c7,
                emissiveIntensity: 0.75,
                roughness: 0.25,
              })
            );
            crystal.position.set(cx, bandY * 0.7, -5.5);
            worldGroup.add(crystal);
          } else {
            const torch = new THREE.Mesh(
              new THREE.SphereGeometry(0.38, 10, 8),
              new THREE.MeshBasicMaterial({ color: 0xf97316 })
            );
            torch.position.set(cx, bandY * 0.65, -3.5);
            worldGroup.add(torch);
          }
        }
      }

      if (w.theme === 'fortress' || w.theme === 'citadel') {
        const lava = new THREE.Mesh(
          new THREE.PlaneGeometry(w.length + 140, 34),
          new THREE.MeshBasicMaterial({ color: 0xea580c })
        );
        lava.rotation.x = -Math.PI / 2;
        lava.position.set(w.length / 2, -4.6, -2);
        worldGroup.add(lava);
      } else if (w.theme === 'lagoon') {
        const water = new THREE.Mesh(
          new THREE.PlaneGeometry(w.length + 140, 34),
          new THREE.MeshBasicMaterial({ color: 0x0891b2, transparent: true, opacity: 0.72 })
        );
        water.rotation.x = -Math.PI / 2;
        water.position.set(w.length / 2, -3.5, -2);
        worldGroup.add(water);
      }

      // Sculpted Multi-Part 3D Floor Decks (Proper Per-Unit UV Scaling + Turf/Cloud/Stone Trims)
      const buildPlatformGroup = (p: MarioPlatformDef): THREE.Group => {
        const grp = new THREE.Group();
        const repX = Math.max(1, Math.round(p.w / 2.4));

        if (p.style === 'cloud') {
          // Multi-puff cumulus cloud platform with sturdy golden sky-rail trim
          const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
          const underMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.82 });
          const core = new THREE.Mesh(
            new THREE.BoxGeometry(Math.max(1, p.w - 0.6), p.h * 0.72, 3.1),
            cloudMat
          );
          core.receiveShadow = true;
          core.castShadow = true;
          grp.add(core);

          const count = Math.max(3, Math.round(p.w * 0.85));
          for (let i = 0; i < count; i++) {
            const t = count > 1 ? i / (count - 1) - 0.5 : 0;
            const px = t * (p.w - 0.85);
            const r = 0.56 + (i % 2) * 0.1;
            const puffFront = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
            puffFront.scale.set(1.15, 0.72, 0.9);
            puffFront.position.set(px, 0.04, 1.35);
            grp.add(puffFront);

            const puffUnder = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 10, 8), underMat);
            puffUnder.scale.set(1.1, 0.65, 0.9);
            puffUnder.position.set(px, -0.14, 1.1);
            grp.add(puffUnder);
          }

          const topRail = new THREE.Mesh(
            new THREE.BoxGeometry(p.w, 0.16, 3.35),
            new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
          );
          topRail.position.y = p.h / 2 - 0.08;
          topRail.receiveShadow = true;
          grp.add(topRail);
          return grp;
        }

        // Base Deck Body with world-proportional UVs
        const baseTex =
          p.style === 'grass'
            ? texPack.soilBrick.clone()
            : p.style === 'cavern'
            ? texPack.cavernRock.clone()
            : p.style === 'coral'
            ? texPack.coralWood.clone()
            : p.style === 'obsidian'
            ? texPack.obsidian.clone()
            : texPack.castleStone.clone();
        baseTex.repeat.set(repX, Math.max(1, Math.round(p.h * 0.8)));
        baseTex.needsUpdate = true;

        const baseMat = new THREE.MeshStandardMaterial({
          map: baseTex,
          roughness: p.style === 'obsidian' ? 0.45 : 0.72,
        });

        const capH = Math.min(0.28, p.h * 0.42);
        const bodyH = Math.max(0.25, p.h - capH);
        const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, bodyH, 3.4), baseMat);
        body.position.y = -capH * 0.5;
        body.receiveShadow = true;
        body.castShadow = true;
        grp.add(body);

        // Overhanging Top Cap Material & Sculpted Snow-Frosted Trim
        if (p.style === 'grass') {
          const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
          const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.26, capH + 0.04, 3.68), snowCapMat);
          cap.position.y = p.h / 2 - capH * 0.5;
          cap.receiveShadow = true;
          cap.castShadow = true;
          grp.add(cap);

          // Lush rounded grass edge rim + decorative tiny flowers on wider decks
          const edgeRim = new THREE.Mesh(
            new THREE.BoxGeometry(p.w + 0.26, 0.08, 3.7),
            new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 })
          );
          edgeRim.position.y = p.h / 2 - 0.03;
          grp.add(edgeRim);

          if (p.w >= 8) {
            const flowerColors = [0xfacc15, 0xf43f5e, 0xf8fafc];
            const stemMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
            const tuftCount = Math.min(4, Math.floor(p.w / 5));
            for (let t = 0; t < tuftCount; t++) {
              const fx = -p.w * 0.35 + (t / Math.max(1, tuftCount - 1)) * (p.w * 0.7);
              const stem = new THREE.Mesh(
                new THREE.CylinderGeometry(0.03, 0.04, 0.22, 6),
                stemMat
              );
              stem.position.set(fx, p.h / 2 + 0.1, -1.25);
              grp.add(stem);
              const blossom = new THREE.Mesh(
                new THREE.SphereGeometry(0.11, 8, 8),
                new THREE.MeshBasicMaterial({ color: flowerColors[t % flowerColors.length] })
              );
              blossom.position.set(fx, p.h / 2 + 0.24, -1.25);
              grp.add(blossom);
            }
          }
        } else {
          const trimColor =
            p.style === 'cavern'
              ? 0x38bdf8
              : p.style === 'coral'
              ? 0xfde68a
              : p.style === 'obsidian'
              ? 0xf97316
              : 0x94a3b8;
          const capMat = new THREE.MeshStandardMaterial({
            color: trimColor,
            emissive: p.style === 'cavern' || p.style === 'obsidian' ? trimColor : 0x000000,
            emissiveIntensity: p.style === 'cavern' || p.style === 'obsidian' ? 0.25 : 0,
            roughness: 0.42,
            metalness: p.style === 'castle' ? 0.35 : 0.1,
          });
          const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.2, capH, 3.62), capMat);
          cap.position.y = p.h / 2 - capH * 0.5;
          cap.receiveShadow = true;
          cap.castShadow = true;
          grp.add(cap);
        }

        return grp;
      };

      // Platforms
      for (const p of w.platforms) {
        const mesh = buildPlatformGroup(p);
        mesh.position.set(p.x, p.y, 0);
        worldGroup.add(mesh);

        platforms.push({
          mesh,
          baseX: p.x,
          baseY: p.y,
          x: p.x,
          y: p.y,
          w: p.w,
          h: p.h,
          dx: 0,
          dy: 0,
          style: p.style,
          oneWay: Boolean(p.oneWay || p.style === 'cloud' || p.moving),
          moving: p.moving,
        });
      }

      // Floor 7 Mid-Tower Checkpoint Flagpole
      const cpPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 3.2, 10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 })
      );
      cpPole.position.set(w.checkpointX, w.checkpointY + 1.6, -0.6);
      worldGroup.add(cpPole);

      checkpointBannerMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.65, 0.08),
        new THREE.MeshStandardMaterial({
          color: checkpointReached ? 0x22c55e : 0xf43f5e,
          emissive: checkpointReached ? 0x16a34a : 0xe11d48,
          emissiveIntensity: 0.5,
        })
      );
      checkpointBannerMesh.position.set(w.checkpointX + 0.5, w.checkpointY + 2.8, -0.6);
      worldGroup.add(checkpointBannerMesh);

      // Interactive Blocks (? and Brick)
      for (const b of w.blocks) {
        const mat = new THREE.MeshStandardMaterial({
          map: b.kind === 'question' ? texPack.question : texPack.brick,
          roughness: 0.5,
          emissive: b.kind === 'question' ? 0xf59e0b : 0x000000,
          emissiveIntensity: b.kind === 'question' ? 0.25 : 0,
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), mat);
        mesh.position.set(b.x, b.y, 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        worldGroup.add(mesh);
        blocks.push({
          mesh,
          x: b.x,
          y: b.y,
          kind: b.kind,
          reward: b.reward ?? 'coin',
          used: false,
          broken: false,
          bounceY: 0,
        });
      }

      // Warp Pipes & Piranha Plants
      const pipeMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35, metalness: 0.15 });
      for (const pp of w.pipes) {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, pp.height, 18), pipeMat);
        body.position.set(pp.x, pp.y + pp.height / 2, 0);
        body.castShadow = true;
        body.receiveShadow = true;
        worldGroup.add(body);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.4, 18), pipeMat);
        rim.position.set(pp.x, pp.y + pp.height - 0.18, 0);
        rim.castShadow = true;
        worldGroup.add(rim);

        let piranhaMesh: THREE.Group | undefined;
        if (pp.hasPiranha) {
          piranhaMesh = new THREE.Group();
          const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 14, 12),
            new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 })
          );
          piranhaMesh.add(head);
          const spots = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI, 0, Math.PI * 0.5),
            new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })
          );
          piranhaMesh.add(spots);
          piranhaMesh.position.set(pp.x, pp.y + pp.height, 0);
          entityGroup.add(piranhaMesh);
        }

        pipes.push({
          x: pp.x,
          y: pp.y,
          topY: pp.y + pp.height,
          radius: 0.78,
          hasPiranha: Boolean(pp.hasPiranha),
          piranhaMesh,
          piranhaY: pp.y + pp.height,
          piranhaDefeated: false,
        });
      }

      // Bounce Springs
      for (const sp of w.springs) {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.6, 0.25, 16),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 })
        );
        base.position.set(sp.x, sp.y + 0.12, 0);
        worldGroup.add(base);

        const capMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.58, 0.22, 16),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.35 })
        );
        capMesh.position.set(sp.x, sp.y + 0.42, 0);
        worldGroup.add(capMesh);

        springs.push({ x: sp.x, y: sp.y, capMesh, compression: 0 });
      }

      // Rotating Fire-Bars
      for (const fb of w.fireBars) {
        const pivot = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.55, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x475569 })
        );
        pivot.position.set(fb.x, fb.y, 0);
        worldGroup.add(pivot);

        const orbs: THREE.Mesh[] = [];
        for (let o = 1; o <= 4; o++) {
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 12, 10),
            new THREE.MeshBasicMaterial({ color: o % 2 === 0 ? 0xfacc15 : 0xf97316 })
          );
          entityGroup.add(orb);
          orbs.push(orb);
        }
        fireBars.push({ x: fb.x, y: fb.y, length: fb.length, speed: fb.speed, angle: 0, orbs });
      }

      // Floor 15 Summit Goal Flagpole + Castle
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 6.8, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })
      );
      pole.position.set(w.goalX, w.goalY + 3.4, 0);
      worldGroup.add(pole);

      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.65 })
      );
      finial.position.set(w.goalX, w.goalY + 6.9, 0);
      worldGroup.add(finial);

      flagMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.85, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.45 })
      );
      flagMesh.position.set(w.goalX + 0.65, w.goalY + 6.1, 0);
      worldGroup.add(flagMesh);

      const castleBody = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 4.0, 3.0),
        new THREE.MeshStandardMaterial({ map: texPack.castleStone, roughness: 0.7 })
      );
      castleBody.position.set(w.goalX + 3.4, w.goalY + 2.0, -0.5);
      worldGroup.add(castleBody);

      const castleDoor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 1.6, 14),
        new THREE.MeshBasicMaterial({ color: 0x090d16 })
      );
      castleDoor.position.set(w.goalX + 3.4, w.goalY + 0.8, 0.98);
      worldGroup.add(castleDoor);

      // Coins
      const coinMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.5,
        metalness: 0.6,
        roughness: 0.25,
      });
      for (const c of w.coins) {
        const cm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16), coinMat);
        cm.rotation.x = Math.PI / 2;
        cm.position.set(c.x, c.y, 0);
        entityGroup.add(cm);
        coinPickups.push({ mesh: cm, x: c.x, y: c.y, collected: false });
      }

      // Floating Collectible 3D Hearts across all 15 floors!
      for (let i = 0; i < w.hearts.length; i++) {
        const hDef = w.hearts[i];
        const hm = makeHeartMesh(0xf43f5e, 0xe11d48, 1.08);
        hm.position.set(hDef.x, hDef.y, 0);
        entityGroup.add(hm);
        heartPickups.push({ mesh: hm, x: hDef.x, y: hDef.y, collected: false, phase: i * 0.7 });
      }

      // Enemies
      const speedMult = kidMode ? 0.62 : 0.78;
      for (const ed of w.enemies) {
        const eGrp = new THREE.Group();
        let hp = 1;
        if (ed.kind === 'shroom') {
          const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 14, 12),
            new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })
          );
          cap.scale.set(1.1, 0.82, 1.0);
          cap.position.y = 0.22;
          eGrp.add(cap);
          const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.3, 0.32, 12),
            new THREE.MeshStandardMaterial({ color: 0xfde68a })
          );
          body.position.y = -0.05;
          eGrp.add(body);
        } else if (ed.kind === 'turtle' || ed.kind === 'wingturtle') {
          const shell = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 16, 12),
            new THREE.MeshStandardMaterial({
              color: ed.kind === 'wingturtle' ? 0xe11d48 : 0x16a34a,
              roughness: 0.4,
            })
          );
          shell.scale.set(1.05, 0.85, 0.95);
          shell.position.y = 0.12;
          eGrp.add(shell);
          const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0xfacc15 })
          );
          head.position.set(0.34, 0.24, 0);
          eGrp.add(head);
          if (ed.kind === 'wingturtle') {
            const wing = new THREE.Mesh(
              new THREE.BoxGeometry(0.14, 0.5, 0.36),
              new THREE.MeshStandardMaterial({ color: 0xf8fafc })
            );
            wing.position.set(-0.1, 0.48, 0.3);
            eGrp.add(wing);
          }
        } else if (ed.kind === 'boss') {
          hp = kidMode ? (w.index === 9 ? 7 : 5) : w.index === 9 ? 10 : 6;
          const shell = new THREE.Mesh(
            new THREE.SphereGeometry(1.0, 18, 14),
            new THREE.MeshStandardMaterial({
              color: w.index === 9 ? 0x7f1d1d : w.index === 8 ? 0x4c1d95 : 0x15803d,
              roughness: 0.45,
            })
          );
          shell.scale.set(1.05, 0.95, 0.95);
          shell.position.y = 0.65;
          eGrp.add(shell);
          const horns = new THREE.Mesh(
            new THREE.ConeGeometry(0.26, 0.72, 10),
            new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
          );
          horns.position.set(-0.52, 1.4, 0);
          eGrp.add(horns);
          const visor = new THREE.Mesh(
            new THREE.SphereGeometry(0.3, 12, 10),
            new THREE.MeshBasicMaterial({ color: 0xf97316 })
          );
          visor.position.set(-0.8, 0.8, 0);
          eGrp.add(visor);
        }

        eGrp.position.set(ed.x, ed.y, 0);
        entityGroup.add(eGrp);

        enemies.push({
          kind: ed.kind,
          mesh: eGrp,
          x: ed.x,
          y: ed.y,
          vx: -ed.speed * speedMult,
          vy: 0,
          minX: ed.minX,
          maxX: ed.maxX,
          speed: ed.speed * speedMult,
          hp,
          maxHp: hp,
          state: 'patrol',
          shellTimer: 0,
          freezeTimer: 0,
          hitFlash: 0,
          stride: 0,
        });
      }
    };

    const findHighestActivePlayer = (exclude?: MarioPlayerRuntime): MarioPlayerRuntime => {
      const players = activePlayers();
      let best = players.find((p) => p !== exclude && !p.inBubble) ?? players[0];
      let bestScore = best.x * 0.55 + best.y * 0.85;
      for (const p of players) {
        if (p !== exclude && !p.inBubble) {
          const s = p.x * 0.55 + p.y * 0.85;
          if (s > bestScore) {
            best = p;
            bestScore = s;
          }
        }
      }
      return best;
    };

    const damageHero = (pl: MarioPlayerRuntime, fromPit = false) => {
      if (pl.invuln > 0 || pl.starTimer > 0 || pl.inBubble || flagpoleSliding) return;
      const charName = CHAR_PALETTES[pl.charId].label;

      if (!fromPit && (pl.power === 'fire' || pl.power === 'propeller' || pl.power === 'ice' || pl.power === 'heart')) {
        pl.power = 'super';
        pl.invuln = 1.8;
        sfx.playHurt();
        showBanner(`${charName} -> SUPER!`, 1.3);
        return;
      }
      if (!fromPit && pl.power === 'super') {
        pl.power = 'small';
        pl.invuln = 1.8;
        sfx.playHurt();
        showBanner(`${charName} CAREFUL!`, 1.3);
        return;
      }

      // Teammate Bubble Revival in 2P–4P Co-Op!
      const players = activePlayers();
      const healthyPartner = players.find((p) => p !== pl && !p.inBubble);
      if (playerCount > 1 && healthyPartner && phase === 'playing') {
        if (lives > 1 || kidMode) {
          if (lives > 1) lives -= 1;
          pl.inBubble = true;
          pl.bubbleTimer = 1.4;
          pl.power = kidMode ? 'super' : 'small';
          pl.vx = 0;
          pl.vy = 0;
          pl.rig.bubbleMesh.visible = true;
          sfx.playHurt();
          showBanner(`${charName} BUBBLE RESCUE!`, 1.5);
          return;
        }
      }

      lives -= 1;
      sfx.playHurt();
      if (lives <= 0) {
        phase = 'gameover';
        sfx.playGameOver();
      } else {
        buildWorld(worldIndex, true, checkpointReached);
        showBanner(
          checkpointReached ? `CHECKPOINT RESPAWN — x${lives}` : `TRY AGAIN — LIVES x${lives}`,
          1.8
        );
      }
    };

    const triggerBlockHit = (b: BlockRuntime) => {
      b.bounceY = 0.25;
      if (b.kind === 'question' && !b.used) {
        b.used = true;
        (b.mesh.material as THREE.MeshStandardMaterial).map = texPack.usedBlock;
        (b.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
        (b.mesh.material as THREE.MeshStandardMaterial).needsUpdate = true;
        spawnPowerDrop(b.x, b.y, b.reward);
      }
    };

    const triggerPropellerBoost = (pl: MarioPlayerRuntime) => {
      if (pl.power !== 'propeller' || !pl.propellerReady || pl.inBubble || flagpoleSliding) return;
      pl.propellerReady = false;
      pl.propellerSpinTimer = 0.85;
      pl.vy = 16.0;
      pl.grounded = false;
      sfx.playMushroomBounce();
      spawnBurst(pl.x, pl.y + 0.5, 0xfacc15, 10);
    };

    const throwHandPower = (pl: MarioPlayerRuntime) => {
      if (pl.fireCooldown > 0 || pl.inBubble || flagpoleSliding) return;
      if (pl.power === 'propeller' && !pl.grounded && pl.propellerReady) {
        triggerPropellerBoost(pl);
        return;
      }

      if (pl.power === 'fire') {
        pl.fireCooldown = 0.24;
        const fbMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xf97316 })
        );
        fbMesh.position.set(pl.x + pl.facing * 0.6, pl.y + 0.75, 0);
        entityGroup.add(fbMesh);
        fireballs.push({
          mesh: fbMesh,
          x: pl.x + pl.facing * 0.6,
          y: pl.y + 0.75,
          vx: pl.facing * 13.5,
          vy: -1.4,
          life: 2.3,
          kind: 'fire',
        });
        sfx.playPunch(true);
      } else if (pl.power === 'ice') {
        pl.fireCooldown = 0.26;
        const iceMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        iceMesh.position.set(pl.x + pl.facing * 0.6, pl.y + 0.75, 0);
        entityGroup.add(iceMesh);
        fireballs.push({
          mesh: iceMesh,
          x: pl.x + pl.facing * 0.6,
          y: pl.y + 0.75,
          vx: pl.facing * 12.8,
          vy: -1.0,
          life: 2.4,
          kind: 'ice',
        });
        sfx.playPunch(true);
      } else if (pl.power === 'heart') {
        // Spinning Glowing 3D Heart Projectile!
        pl.fireCooldown = 0.24;
        const heartProj = makeHeartMesh(0xf43f5e, 0xfb7185, 0.92);
        heartProj.position.set(pl.x + pl.facing * 0.65, pl.y + 0.7, 0);
        entityGroup.add(heartProj);
        fireballs.push({
          mesh: heartProj,
          x: pl.x + pl.facing * 0.65,
          y: pl.y + 0.7,
          vx: pl.facing * 14.5,
          vy: 1.0,
          life: 2.2,
          kind: 'heart',
        });
        sfx.playHeartThrow();
      } else {
        // Throw-Hand Heart-Wave (every player can throw playful hearts too!)
        pl.fireCooldown = 0.32;
        const heartWave = makeHeartMesh(0xf472b6, 0xe11d48, 0.78);
        heartWave.position.set(pl.x + pl.facing * 0.65, pl.y + 0.62, 0);
        entityGroup.add(heartWave);
        fireballs.push({
          mesh: heartWave,
          x: pl.x + pl.facing * 0.65,
          y: pl.y + 0.62,
          vx: pl.facing * 14.0,
          vy: 0.4,
          life: 0.95,
          kind: 'heart',
        });
        pl.vx = pl.facing * 7.8;
        sfx.playHeartThrow();
      }
    };

    const spawnKickSlash = (x: number, y: number, dir: 1 | -1, airDive: boolean) => {
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.56, 16, 1, -Math.PI * 0.42, Math.PI * 0.84),
        new THREE.MeshBasicMaterial({
          color: airDive ? 0xf43f5e : 0xfacc15,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        })
      );
      arc.position.set(x + dir * 0.58, y + (airDive ? -0.25 : 0.08), 0.12);
      if (airDive) arc.rotation.z = -Math.PI * 0.5;
      else if (dir === -1) arc.rotation.y = Math.PI;
      entityGroup.add(arc);
      particles.push({
        mesh: arc,
        vx: dir * (airDive ? 0 : 4.2),
        vy: airDive ? -5.0 : 0.6,
        vz: 0,
        life: 0,
        maxLife: 0.2,
        gravity: 0,
      });
    };

    const performKickOrDiveStomp = (pl: MarioPlayerRuntime) => {
      if (pl.kickAnim > 0 || pl.inBubble || flagpoleSliding) return;
      pl.kickAnim = 0.32;
      pl.kickAirDive = !pl.grounded;
      sfx.playKick(!pl.grounded);
      spawnKickSlash(pl.x, pl.y, pl.facing, pl.kickAirDive);

      if (!pl.grounded) {
        pl.vy = Math.min(pl.vy, -13.5);
      } else {
        pl.vx = pl.facing * 6.5;
      }

      if (pl.power !== 'small') {
        for (const b of blocks) {
          if (b.broken || b.kind !== 'brick') continue;
          const dx = b.x - pl.x;
          if (dx * pl.facing > -0.25 && dx * pl.facing < 1.35 && Math.abs(b.y - pl.y) < 0.95) {
            b.broken = true;
            b.mesh.visible = false;
            score += 50;
            sfx.playCageBreak();
            spawnBurst(b.x, b.y, 0xd97706, 10);
          }
        }
      }

      for (const en of enemies) {
        if (en.state === 'dead') continue;
        const dx = en.x - pl.x;
        const inFront = pl.kickAirDive || dx * pl.facing >= -0.45;
        if (inFront && Math.abs(dx) < 2.25 && Math.abs(en.y - pl.y) < 1.35) {
          if (en.state === 'frozen') {
            en.state = 'dead';
            en.mesh.visible = false;
            score += 250;
            spawnBurst(en.x, en.y + 0.4, 0x38bdf8, 12);
            sfx.playCageBreak();
          } else if (en.kind === 'turtle' || en.kind === 'wingturtle') {
            en.state = 'shell-sliding';
            en.vx = (dx >= 0 ? 1 : -1) * 12.8;
            score += 200;
            spawnBurst(en.x, en.y + 0.35, 0x22c55e, 8);
            showBanner('SHELL LAUNCH!', 1.1);
          } else if (en.kind === 'boss') {
            en.hp -= 1;
            en.hitFlash = 0.2;
            if (en.hp <= 0) {
              en.state = 'dead';
              en.mesh.visible = false;
              score += 1500;
              spawnBurst(en.x, en.y + 1, 0xfacc15, 18);
              sfx.playCageBreak();
            }
          } else {
            en.state = 'dead';
            en.mesh.visible = false;
            score += 150;
            spawnBurst(en.x, en.y + 0.4, 0xf43f5e, 8);
          }
        }
      }
    };

    const syncHud = () => {
      const w = currentWorld();
      const boss = enemies.find((e) => e.kind === 'boss');
      const hudState: MarioHudState = {
        phase,
        controlMode,
        playerCount,
        selectedChars: [...selectedChars] as [
          MarioCharacterId,
          MarioCharacterId,
          MarioCharacterId,
          MarioCharacterId,
        ],
        players: activePlayers().map((pl) => ({
          slot: pl.slot,
          character: pl.charId,
          power: pl.power,
          starTimer: pl.starTimer,
          inBubble: pl.inBubble,
        })),
        kidMode,
        worldIndex,
        totalWorlds: MARIO_WORLDS.length,
        worldCode: w.code,
        worldName: w.name,
        worldSubtitle: w.subtitle,
        currentFloor,
        totalFloors: MARIO_FLOOR_COUNT,
        lives,
        coins,
        heartsCollected,
        score,
        timeLeft,
        checkpointReached,
        bossName: boss ? w.bossName ?? 'FORTRESS BOSS' : null,
        bossHp: boss ? Math.max(0, boss.hp) : 0,
        bossMaxHp: boss ? boss.maxHp : 1,
        bannerText,
      };

      hudRoot.render(
        React.createElement(MarioHudOverlay, {
          state: hudState,
          onStart: () => {
            sfx.unlock();
            phase = 'playing';
            showBanner(
              `${playerCount}P · HAPPY 4TH BIRTHDAY AARAV! WORLD ${currentWorld().code}`,
              2.8
            );
            syncHud();
          },
          onTogglePause: () => {
            if (phase === 'playing') phase = 'paused';
            else if (phase === 'paused') phase = 'playing';
            syncHud();
          },
          onRestart: () => {
            sfx.unlock();
            lives = kidMode ? 6 : 3;
            coins = 0;
            heartsCollected = 0;
            score = 0;
            checkpointReached = false;
            buildWorld(worldIndex, true, false);
            phase = 'playing';
            showBanner(`LEVEL ${currentWorld().code} RESTARTED — LET'S GO!`, 2.0);
            syncHud();
          },
          onNextWorld: () => {
            sfx.unlock();
            buildWorld(worldIndex + 1, false, false);
            phase = 'playing';
            syncHud();
          },
          onSelectWorld: (idx: number) => {
            sfx.unlock();
            buildWorld(idx, false, false);
            syncHud();
          },
          onPlayerCountChange: (count: 1 | 2 | 3 | 4) => {
            playerCount = count;
            callbacks.onCameraPosesChange?.(count);
            const anchor = allPlayers[0];
            allPlayers.forEach((pl, i) => {
              pl.rig.root.visible = i < playerCount;
              if (i < playerCount && phase === 'title') {
                pl.x = Math.max(2.5, Math.min(28.0, anchor.x + i * 1.7));
                pl.y = anchor.y;
                pl.inBubble = false;
                pl.rig.bubbleMesh.visible = false;
              }
            });
            syncHud();
          },
          onSelectCharacter: (slot: 0 | 1 | 2 | 3, charId: MarioCharacterId) => {
            rebuildPlayerRig(slot, charId);
            syncHud();
          },
          onOpenTraining: () => {
            callbacks.onOpenTraining?.();
          },
          onToggleKidMode: (kid: boolean) => {
            kidMode = kid;
            lives = kid ? 6 : 3;
            buildWorld(worldIndex, false, false);
            syncHud();
          },
          onControlModeChange: (mode: ControlMode) => {
            controlMode = mode;
            callbacks.onRequestControlModeChange(mode);
            syncHud();
          },
          onTouchMove: (x: number, y: number) => {
            touch.moveX = x;
            touch.moveY = y;
          },
          onTouchJumpChange: (pressed: boolean) => {
            touch.jumpHeld = pressed;
          },
          onTouchFireChange: (pressed: boolean) => {
            touch.fireHeld = pressed;
          },
          onTouchKickChange: (pressed: boolean) => {
            if (pressed) touch.kickEdge = true;
          },
          onExitToLobby: () => callbacks.onExitToLobby(),
        })
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      sfx.unlock();
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        // P1 Power/Kick
        if (code === 'KeyE') throwHandPower(allPlayers[0]);
        if (code === 'KeyQ') performKickOrDiveStomp(allPlayers[0]);
        // P2 Power/Kick
        if (playerCount >= 2) {
          if (code === 'Enter' || code === 'Slash') throwHandPower(allPlayers[1]);
          if (code === 'ShiftRight') performKickOrDiveStomp(allPlayers[1]);
        }
        // P3 Power/Kick
        if (playerCount >= 3) {
          if (code === 'KeyY') throwHandPower(allPlayers[2]);
          if (code === 'KeyR') performKickOrDiveStomp(allPlayers[2]);
        }
        // P4 Power/Kick
        if (playerCount >= 4) {
          if (code === 'KeyO' || code === 'Numpad0') throwHandPower(allPlayers[3]);
          if (code === 'KeyU' || code === 'NumpadEnter') performKickOrDiveStomp(allPlayers[3]);
        }
        if (code === 'KeyP' || code === 'Escape') {
          if (phase === 'playing') phase = 'paused';
          else if (phase === 'paused') phase = 'playing';
          syncHud();
        }
      }
      keys.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const onResize = () => {
      const cw = Math.max(1, container.clientWidth || window.innerWidth);
      const ch = Math.max(1, container.clientHeight || window.innerHeight);
      const asp = cw / ch;
      camera.aspect = asp;
      camera.fov = asp < 1.05 ? 52 : asp > 2.6 ? 44 : asp > 2.0 ? 45 : 46;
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
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    callbacks.onCameraPosesChange?.(4);
    buildWorld(0, true, false);
    syncHud();

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now * 0.001;
      const w = currentWorld();
      const players = activePlayers();

      if (phase === 'playing') {
        if (bannerTimer > 0) {
          bannerTimer -= dt;
          if (bannerTimer <= 0) bannerText = null;
        }

        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0) {
          lives -= 1;
          if (lives <= 0) {
            phase = 'gameover';
            sfx.playGameOver();
          } else {
            buildWorld(worldIndex, true, checkpointReached);
          }
          syncHud();
        }

        // Update moving platforms
        for (const p of platforms) {
          const prevX = p.x;
          const prevY = p.y;
          if (p.moving) {
            const delta = Math.sin(timeSec * p.moving.speed + (p.moving.phase ?? 0)) * p.moving.amp;
            if (p.moving.axis === 'x') p.x = p.baseX + delta;
            else p.y = p.baseY + delta;
          }
          p.dx = p.x - prevX;
          p.dy = p.y - prevY;
          p.mesh.position.set(p.x, p.y, 0);
        }

        // Flagpole Slide -> Walk into Floor 15 Castle
        if (flagpoleSliding) {
          for (const pl of players) {
            pl.y = Math.max(w.goalY + 0.5, pl.y - 5.5 * dt);
            if (pl.y <= w.goalY + 0.52) {
              pl.x = Math.min(w.goalX + 3.4, pl.x + 3.2 * dt);
              pl.stride += 9 * dt;
            }
          }
          if (flagMesh) {
            flagMesh.position.y = Math.max(w.goalY + 1.0, flagMesh.position.y - 5.5 * dt);
          }
          const lead = findHighestActivePlayer();
          if (lead.y <= w.goalY + 0.55) {
            goalWalkTimer += dt;
            if (goalWalkTimer > 1.35) {
              score += Math.round(timeLeft) * 10;
              sfx.playVictory();
              if (worldIndex + 1 < MARIO_WORLDS.length) phase = 'world-clear';
              else phase = 'victory';
              syncHud();
            }
          }
        } else {
          let maxFloorSeen = currentFloor;

          // Update each active player simultaneously!
          for (const pl of players) {
            if (pl.invuln > 0) pl.invuln = Math.max(0, pl.invuln - dt);
            if (pl.starTimer > 0) pl.starTimer = Math.max(0, pl.starTimer - dt);
            if (pl.fireCooldown > 0) pl.fireCooldown = Math.max(0, pl.fireCooldown - dt);
            if (pl.kickAnim > 0) pl.kickAnim = Math.max(0, pl.kickAnim - dt);
            if (pl.propellerSpinTimer > 0) pl.propellerSpinTimer = Math.max(0, pl.propellerSpinTimer - dt);

            // Bubble Rescue Co-Op State
            if (pl.inBubble) {
              const partner = findHighestActivePlayer(pl);
              pl.bubbleTimer -= dt;
              const targetX = Math.max(2.5, Math.min(w.length - 2.5, partner.x + (pl.slot - 1.5) * 1.1));
              const targetY = partner.y + 1.6;
              pl.x += (targetX - pl.x) * Math.min(1, dt * 6);
              pl.y += (targetY - pl.y) * Math.min(1, dt * 6);
              if (pl.bubbleTimer <= 0) {
                pl.inBubble = false;
                pl.rig.bubbleMesh.visible = false;
                pl.invuln = 2.0;
                pl.vy = 2.8;
                spawnBurst(pl.x, pl.y, CHAR_PALETTES[pl.charId].bubbleHex, 8);
              }
              continue;
            }

            // Inputs per player slot (0..3)
            const mBuf = motionSlots[pl.slot];
            let moveX = 0;
            let crouchInput = false;
            let jumpHeld = false;
            let fireInput = false;
            let kickEdgeInput = false;

            if (pl.slot === 0) {
              if (keys.has('KeyA') || (playerCount === 1 && keys.has('ArrowLeft'))) moveX -= 1;
              if (keys.has('KeyD') || (playerCount === 1 && keys.has('ArrowRight'))) moveX += 1;
              if (Math.abs(touch.moveX) > 0.1) moveX += touch.moveX;
              crouchInput =
                keys.has('KeyS') || (playerCount === 1 && keys.has('ArrowDown')) || touch.moveY > 0.55;
              jumpHeld =
                keys.has('Space') ||
                keys.has('KeyW') ||
                (playerCount === 1 && keys.has('ArrowUp')) ||
                touch.jumpHeld;
              fireInput = keys.has('KeyE') || touch.fireHeld;
              kickEdgeInput = touch.kickEdge;
              if (touch.kickEdge) touch.kickEdge = false;
            } else if (pl.slot === 1) {
              if (keys.has('ArrowLeft')) moveX -= 1;
              if (keys.has('ArrowRight')) moveX += 1;
              crouchInput = keys.has('ArrowDown');
              jumpHeld = keys.has('ArrowUp');
              fireInput = keys.has('Enter') || keys.has('Slash');
            } else if (pl.slot === 2) {
              if (keys.has('KeyF')) moveX -= 1;
              if (keys.has('KeyH')) moveX += 1;
              crouchInput = keys.has('KeyG');
              jumpHeld = keys.has('KeyT');
              fireInput = keys.has('KeyY');
            } else {
              if (keys.has('KeyJ') || keys.has('Numpad4')) moveX -= 1;
              if (keys.has('KeyL') || keys.has('Numpad6')) moveX += 1;
              crouchInput = keys.has('KeyK') || keys.has('Numpad5');
              jumpHeld = keys.has('KeyI') || keys.has('Numpad8');
              fireInput = keys.has('KeyO') || keys.has('Numpad0');
            }

            if (controlMode === 'camera' && mBuf.hasPose) {
              // Ignore small posture sway and jump-bounce wobble so standing/jumping on camera does NOT make players drift sideways
              const camJumpActive = mBuf.jumpHeld;
              if (Math.abs(mBuf.moveX) > (camJumpActive ? 0.62 : 0.3)) {
                moveX = mBuf.moveX * 0.85;
              }
              if (mBuf.crouchHeld) crouchInput = true;
              if (mBuf.jumpHeld) jumpHeld = true;
              if (mBuf.punchEdge || mBuf.fireHeld) fireInput = true;
              if (mBuf.kickEdge) {
                kickEdgeInput = true;
                mBuf.kickEdge = false;
              }
            }

            moveX = Math.max(-1, Math.min(1, moveX));
            pl.crouching = crouchInput;

            // Update sticky facing from previous left/right motion (never flips to default right when idle/jumping!)
            if (Math.abs(moveX) > 0.12) {
              pl.facing = moveX > 0 ? 1 : -1;
            } else if (controlMode === 'camera' && mBuf.hasPose && mBuf.facingDir) {
              pl.facing = mBuf.facingDir;
            }

            const jumpPressedEdge = jumpHeld && !pl.prevJumpHeld;
            if (jumpPressedEdge) pl.jumpBufferTimer = 0.18;
            else if (pl.jumpBufferTimer > 0) pl.jumpBufferTimer = Math.max(0, pl.jumpBufferTimer - dt);

            if (pl.grounded) {
              pl.coyoteTimer = 0.16;
              pl.propellerReady = true;
              pl.forwardJumpTimer = 0;
              pl.forwardJumpDir = 0;
            } else if (pl.coyoteTimer > 0) {
              pl.coyoteTimer = Math.max(0, pl.coyoteTimer - dt);
            }

            if (pl.wallJumpLockTimer > 0) pl.wallJumpLockTimer = Math.max(0, pl.wallJumpLockTimer - dt);
            if (pl.forwardJumpTimer > 0) pl.forwardJumpTimer = Math.max(0, pl.forwardJumpTimer - dt);

            const baseJumpPower = pl.charId === 'luigi' ? 15.8 : 14.8;
            const liveRunEnergy = Math.abs(moveX);
            // Slow walk = cozy gentle hop, Full run = big energetic Mario forward jump!
            const jumpPower = baseJumpPower * (0.94 + Math.min(1, liveRunEnergy) * 0.12);

            if (pl.vaultTimer > 0) pl.vaultTimer = Math.max(0, pl.vaultTimer - dt);

            // Standard Jump: jumping straight up on camera only jumps vertically; running sideways performs a tucked roll!
            if (pl.jumpBufferTimer > 0 && pl.coyoteTimer > 0) {
              pl.vy = jumpPower;
              pl.grounded = false;
              pl.coyoteTimer = 0;
              pl.jumpBufferTimer = 0;
              pl.vaultTimer = 0;
              pl.squashX = 0.8;
              pl.squashY = 1.3;
              pl.capBounce = -0.16;
              const movingForwardForRoll =
                controlMode === 'camera'
                  ? Math.abs(moveX) >= 0.42
                  : Math.max(Math.abs(pl.vx) / 6.8, Math.abs(moveX)) >= 0.38;
              if (movingForwardForRoll) {
                pl.airRollActive = true;
                pl.airRollAngle = 0;
                pl.airRollSpeed = 12.2 + Math.min(1, liveRunEnergy) * 4.0;
                pl.trailCooldown = 0.02;
              } else {
                pl.airRollActive = false;
                pl.airRollAngle = 0;
              }
              spawnSoftPuff(pl.x, pl.y - (pl.power === 'small' ? 0.42 : 0.56), 0xf8fafc, 5, 2.6, 0.88, 1.5);
              // Do NOT force forward horizontal jump momentum on camera jumps — jumping should only jump!
              pl.forwardJumpTimer = 0;
              pl.forwardJumpDir = 0;
              pl.forwardJumpSpeed = 0;
              sfx.playJump();
            } else if (pl.jumpBufferTimer > 0 && !pl.grounded && pl.wallTouchDir !== 0) {
              pl.vy = 15.6;
              pl.vx = -pl.wallTouchDir * 7.8;
              pl.facing = (-pl.wallTouchDir) as 1 | -1;
              pl.forwardJumpDir = pl.facing;
              pl.forwardJumpSpeed = 0.78;
              pl.forwardJumpTimer = 0.42;
              pl.wallJumpLockTimer = 0.16;
              pl.jumpBufferTimer = 0;
              // Super crisp Contra wall-kick somersault!
              pl.squashX = 0.76;
              pl.squashY = 1.32;
              pl.capBounce = -0.16;
              pl.airRollActive = true;
              pl.airRollAngle = 0;
              pl.airRollSpeed = 18.8;
              spawnSoftPuff(pl.x + pl.wallTouchDir * 0.36, pl.y, 0xe0f2fe, 6, 3.0, 0.95, 2.0);
              spawnBurst(pl.x + pl.wallTouchDir * 0.36, pl.y, 0xe2e8f0, 5);
              sfx.playJump();
            } else if (jumpPressedEdge && !pl.grounded && pl.power === 'propeller' && pl.propellerReady) {
              pl.jumpBufferTimer = 0;
              pl.airRollActive = false;
              pl.airRollAngle = 0;
              pl.squashX = 0.82;
              pl.squashY = 1.28;
              pl.forwardJumpTimer = 0;
              pl.forwardJumpDir = 0;
              pl.forwardJumpSpeed = 0;
              triggerPropellerBoost(pl);
            }

            if (!jumpHeld && pl.vy > 5.4 && pl.propellerSpinTimer <= 0) {
              pl.vy = Math.max(5.4, pl.vy - 40.0 * dt);
            }
            pl.prevJumpHeld = jumpHeld;

            if (fireInput) {
              if (controlMode === 'camera' && mBuf.hasPose && mBuf.aimDirX !== 0) pl.facing = mBuf.aimDirX;
              throwHandPower(pl);
              mBuf.punchEdge = false;
            }
            if (kickEdgeInput) {
              performKickOrDiveStomp(pl);
            }

            const charSpeed = pl.charId === 'toad' ? 7.4 : 6.2;
            const maxRun = pl.starTimer > 0 ? charSpeed + 1.2 : charSpeed;
            if (pl.wallJumpLockTimer <= 0) {
              const targetVx = moveX * (pl.crouching && pl.grounded ? maxRun * 0.45 : maxRun);
              const accel = pl.grounded ? 14.0 : 10.5;
              pl.vx += (targetVx - pl.vx) * Math.min(1, dt * accel);
              if (Math.abs(targetVx) < 0.05 && Math.abs(pl.vx) < 0.1) pl.vx = 0;
            }
            if (Math.abs(pl.vx) > 0.35 && pl.forwardJumpTimer <= 0) {
              pl.facing = pl.vx > 0 ? 1 : -1;
            }

            // Gravity (with Peach Float Glide & Propeller slow descent!)
            pl.vy -= 24.0 * dt;
            if (pl.charId === 'peach' && jumpHeld && !pl.grounded && pl.vy < -2.2) {
              pl.vy = -2.2;
            } else if (pl.propellerSpinTimer > 0 && pl.vy < -3.0) {
              pl.vy = -3.0;
            }
            if (pl.crouching && !pl.grounded) pl.vy -= 14.0 * dt;

            const heroHalfH = pl.power === 'small' ? 0.48 : 0.62;
            const heroHalfW = 0.36;

            // X Move + Tower Side Clamping & Collisions
            pl.x = Math.max(1.25, Math.min(w.length - 1.25, pl.x + pl.vx * dt));
            pl.wallTouchDir = 0;
            const heroBotX = pl.y - heroHalfH;
            const heroTopX = pl.y + heroHalfH;

            const tryNearObjectVault = (obsX: number, obsTopY: number): boolean => {
              if (pl.crouching || pl.vaultTimer > 0 || pl.inBubble) return false;
              const stepH = obsTopY - heroBotX;
              if (stepH < 0.38 || stepH > 2.35) return false;
              const approachDir: -1 | 1 = obsX >= pl.x ? 1 : -1;
              const pushingInto =
                (moveX * approachDir > 0.25) || (pl.vx * approachDir > 2.1);
              if (!pushingInto) return false;
              // Smooth Super Mario Run parkour vault hop onto low pipe/ledge/block!
              pl.vy = Math.max(pl.vy, Math.min(14.8, Math.max(10.6, Math.sqrt(2 * 28.0 * (stepH + 0.58)))));
              pl.vx = approachDir * Math.max(Math.abs(pl.vx), 6.8);
              pl.facing = approachDir;
              pl.grounded = false;
              pl.coyoteTimer = 0;
              pl.airRollActive = false;
              pl.airRollAngle = 0;
              pl.vaultTimer = 0.28;
              pl.vaultDir = approachDir;
              pl.squashX = 0.84;
              pl.squashY = 1.24;
              pl.capBounce = -0.14;
              spawnSoftPuff(pl.x + approachDir * 0.28, obsTopY + 0.05, 0xf8fafc, 4, 2.2, 0.78, 1.4);
              sfx.playJump();
              return true;
            };

            for (const pp of pipes) {
              if (heroBotX < pp.topY - 0.22 && heroTopX > pp.y + 0.05) {
                const limit = pp.radius + heroHalfW;
                if (Math.abs(pl.x - pp.x) < limit) {
                  if (!tryNearObjectVault(pp.x, pp.topY)) {
                    if (pl.x < pp.x) {
                      pl.x = pp.x - limit;
                      pl.wallTouchDir = 1;
                    } else {
                      pl.x = pp.x + limit;
                      pl.wallTouchDir = -1;
                    }
                  }
                }
              }
            }

            for (const p of platforms) {
              if (p.oneWay) continue;
              const top = p.y + p.h / 2;
              const bot = p.y - p.h / 2;
              if (top > 0.25 && heroBotX < top - 0.24 && heroTopX > bot + 0.12) {
                const limit = p.w / 2 + heroHalfW;
                if (Math.abs(pl.x - p.x) < limit) {
                  if (!tryNearObjectVault(p.x, top)) {
                    if (pl.x < p.x) {
                      pl.x = p.x - limit;
                      pl.wallTouchDir = 1;
                    } else {
                      pl.x = p.x + limit;
                      pl.wallTouchDir = -1;
                    }
                  }
                }
              }
            }

            for (const b of blocks) {
              if (b.broken) continue;
              const bTop = b.y + 0.5;
              const bBot = b.y - 0.5;
              if (pl.vy <= 3.0 && heroBotX < bTop - 0.26 && heroTopX > bBot + 0.34) {
                const limit = 0.5 + 0.28;
                if (Math.abs(pl.x - b.x) < limit) {
                  if (!tryNearObjectVault(b.x, bTop)) {
                    if (pl.x < b.x) {
                      pl.x = b.x - limit;
                      pl.wallTouchDir = 1;
                    } else {
                      pl.x = b.x + limit;
                      pl.wallTouchDir = -1;
                    }
                  }
                }
              }
            }

            // Y Move + Landing + Bonk
            const prevY = pl.y;
            pl.y += pl.vy * dt;
            pl.grounded = false;

            for (const p of platforms) {
              const top = p.y + p.h / 2;
              const prevTop = top - p.dy;
              const halfW = p.w / 2 + 0.34;
              if (Math.abs(pl.x - p.x) <= halfW) {
                if (
                  pl.vy <= Math.max(0, p.dy / Math.max(0.001, dt)) + 0.5 &&
                  prevY - heroHalfH >= prevTop - 0.46 &&
                  pl.y - heroHalfH <= top + 0.1
                ) {
                  pl.y = top + heroHalfH;
                  pl.vy = 0;
                  pl.grounded = true;
                  pl.x = Math.max(1.25, Math.min(w.length - 1.25, pl.x + p.dx));
                }
              }
            }

            for (const pp of pipes) {
              if (Math.abs(pl.x - pp.x) <= pp.radius + 0.32) {
                if (pl.vy <= 0 && prevY - heroHalfH >= pp.topY - 0.42 && pl.y - heroHalfH <= pp.topY + 0.1) {
                  pl.y = pp.topY + heroHalfH;
                  pl.vy = 0;
                  pl.grounded = true;
                }
              }
            }

            for (const b of blocks) {
              if (b.broken) continue;
              if (Math.abs(pl.x - b.x) <= 0.72) {
                const bTop = b.y + 0.5;
                const bBot = b.y - 0.5;
                if (pl.vy <= 0 && prevY - heroHalfH >= bTop - 0.36 && pl.y - heroHalfH <= bTop + 0.08) {
                  pl.y = bTop + heroHalfH;
                  pl.vy = 0;
                  pl.grounded = true;
                } else if (pl.vy > 0 && prevY + heroHalfH <= bBot + 0.32 && pl.y + heroHalfH >= bBot - 0.05) {
                  pl.y = bBot - heroHalfH - 0.04;
                  pl.vy = -2.2;
                  if (b.kind === 'question' && !b.used) {
                    triggerBlockHit(b);
                  } else if (b.kind === 'brick') {
                    b.bounceY = 0.25;
                    if (pl.power !== 'small') {
                      b.broken = true;
                      b.mesh.visible = false;
                      score += 50;
                      sfx.playCageBreak();
                      spawnBurst(b.x, b.y, 0xd97706, 10);
                    } else {
                      sfx.playShakeBreak();
                    }
                  }
                }
              }
            }

            // Bounce Springs
            for (const sp of springs) {
              if (Math.abs(pl.x - sp.x) < 0.88 && Math.abs(pl.y - heroHalfH - (sp.y + 0.45)) < 0.5 && pl.vy <= 0) {
                pl.vy = 19.6;
                pl.grounded = false;
                pl.propellerReady = true;
                pl.squashX = 0.72;
                pl.squashY = 1.42;
                pl.capBounce = -0.22;
                pl.airRollActive = true;
                pl.airRollAngle = 0;
                pl.airRollSpeed = 20.5;
                spawnSoftPuff(pl.x, sp.y + 0.45, 0xfef08a, 7, 3.4, 1.0, 1.2);
                sp.compression = 1;
                sfx.playMushroomBounce();
              }
            }

            // Track Horizontal Zone Progress (1..15) smoothly across the giant level!
            const plZone = Math.max(
              1,
              Math.min(w.floors, Math.floor((pl.x / Math.max(1, w.goalX)) * w.floors) + 1)
            );
            if (plZone > maxFloorSeen) maxFloorSeen = plZone;

            // Mid-Level Checkpoint Check
            if (!checkpointReached && Math.abs(pl.x - w.checkpointX) < 2.6 && Math.abs(pl.y - w.checkpointY) < 4.5) {
              checkpointReached = true;
              if (checkpointBannerMesh) {
                const mat = checkpointBannerMesh.material as THREE.MeshStandardMaterial;
                mat.color.setHex(0x22c55e);
                mat.emissive.setHex(0x16a34a);
              }
              score += 500;
              sfx.playCageBreak();
              spawnBurst(w.checkpointX, w.checkpointY + 2.5, 0x22c55e, 14);
              showBanner('CHECKPOINT SAVED!', 2.2);
            }

            // Pit Fall Check
            if (pl.y < w.pitY) {
              damageHero(pl, true);
            }

            // Goal Flagpole Check
            const activeBoss = enemies.find((e) => e.kind === 'boss' && e.state !== 'dead');
            if (!activeBoss && Math.abs(pl.x - w.goalX) < 1.25 && Math.abs(pl.y - w.goalY) < 7.2 && pl.y >= w.goalY - 0.5) {
              flagpoleSliding = true;
              const heightBonus = Math.min(2000, Math.max(500, Math.round((pl.y - w.goalY + 1) * 300)));
              score += heightBonus;
              sfx.playCageBreak();
              showBanner(`GOAL FLAGPOLE +${heightBonus}!`, 2.2);
            }

            // Landing squash & fluffy snow puff (mobile Mario elastic impact feel!)
            if (pl.grounded && !pl.wasGrounded) {
              pl.squashX = 1.3;
              pl.squashY = 0.72;
              pl.capBounce = 0.16;
              pl.airRollActive = false;
              pl.airRollAngle = 0;
              spawnSoftPuff(pl.x, pl.y - heroHalfH + 0.06, 0xf8fafc, 6, 2.9, 0.92, 1.6);
            }
            pl.wasGrounded = pl.grounded;

            if (pl.grounded && Math.abs(pl.vx) > 0.25) {
              pl.stride += Math.abs(pl.vx) * dt * 2.35;
              pl.stepPuffCooldown -= dt;
              if (Math.abs(pl.vx) > 4.2 && pl.stepPuffCooldown <= 0) {
                pl.stepPuffCooldown = 0.19;
                spawnSoftPuff(pl.x - pl.facing * 0.25, pl.y - heroHalfH + 0.05, 0xf1f5f9, 1, 0.9, 0.72, 0.8);
              }
            }

            // Sparkle/air-trail while Contra-rolling in midair!
            const isGlideOrPropeller =
              (pl.charId === 'peach' && pl.vy < -1.5 && jumpHeld) || pl.propellerSpinTimer > 0;
            if (!pl.grounded && pl.airRollActive && !isGlideOrPropeller && !pl.inBubble) {
              pl.trailCooldown -= dt;
              if (pl.trailCooldown <= 0) {
                pl.trailCooldown = 0.045;
                const trailColor =
                  pl.starTimer > 0
                    ? 0xfef08a
                    : pl.power === 'fire'
                      ? 0xf97316
                      : pl.power === 'ice'
                        ? 0x7dd3fc
                        : pl.power === 'heart'
                          ? 0xf9a8d4
                          : CHAR_PALETTES[pl.charId].bubbleHex;
                spawnSoftPuff(pl.x, pl.y, trailColor, 1, 0.65, 0.58, 0.3, 0.22);
              }
            }
          }

          currentFloor = maxFloorSeen;

          // Multi-Player Rescue Tether (generous for our huge zoomed-out world!)
          if (playerCount > 1) {
            const lead = findHighestActivePlayer();
            for (const pl of players) {
              if (pl === lead || pl.inBubble) continue;
              if (lead.y - pl.y > 14.0 || Math.abs(lead.x - pl.x) > 22.0) {
                pl.inBubble = true;
                pl.bubbleTimer = 1.05;
                pl.rig.bubbleMesh.visible = true;
                showBanner(`${CHAR_PALETTES[pl.charId].label} CO-OP LIFT!`, 1.1);
              }
            }
          }
        }

        // Spring compression decay
        for (const sp of springs) {
          if (sp.compression > 0) sp.compression = Math.max(0, sp.compression - dt * 4);
          sp.capMesh.position.y = sp.y + 0.42 - sp.compression * 0.2;
        }

        // Block bounce decay
        for (const b of blocks) {
          if (b.bounceY > 0) {
            b.bounceY = Math.max(0, b.bounceY - dt * 1.8);
            b.mesh.position.y = b.y + b.bounceY;
          }
        }

        // Coins (gentle bobbing float above head height + crisp pickup radius)
        for (const c of coinPickups) {
          if (c.collected) continue;
          c.mesh.rotation.z += 4.2 * dt;
          c.mesh.position.y = c.y + Math.sin(timeSec * 3.8 + c.x * 0.45) * 0.08;
          for (const pl of players) {
            if (!pl.inBubble && Math.hypot(c.x - pl.x, c.y - pl.y) < 0.98) {
              c.collected = true;
              c.mesh.visible = false;
              coins += 1;
              score += 100;
              sfx.playLumPickup(coins);
              break;
            }
          }
        }

        // Collectible Floating Hearts!
        for (const h of heartPickups) {
          if (h.collected) continue;
          h.mesh.rotation.y += 2.6 * dt;
          h.mesh.position.y = h.y + Math.sin(timeSec * 3.2 + h.phase) * 0.16;
          for (const pl of players) {
            if (!pl.inBubble && Math.hypot(h.x - pl.x, h.y - pl.y) < 1.1) {
              h.collected = true;
              h.mesh.visible = false;
              heartsCollected += 1;
              score += 250;
              spawnHeartBurst(h.x, h.y, 7);
              sfx.playHeartCollect();
              if (heartsCollected % 5 === 0) {
                lives += 1;
                showBanner(`5 HEARTS! +1 LIFE (x${lives})`, 1.9);
              }
              break;
            }
          }
        }

        // Power Drops
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.age += dt;
          d.mesh.rotation.y += 2.5 * dt;
          d.vy -= 18 * dt;
          d.x = Math.max(2.0, Math.min(w.length - 2.0, d.x + d.vx * dt));
          if (d.x <= 2.1 || d.x >= w.length - 2.1) d.vx *= -1;
          d.y += d.vy * dt;
          for (const p of platforms) {
            const top = p.y + p.h / 2;
            if (Math.abs(d.x - p.x) <= p.w / 2 && d.y - 0.3 <= top && d.y >= top - 0.6 && d.vy <= 0) {
              d.y = top + 0.3;
              d.vy = d.kind === 'star' ? 6.8 : 0;
            }
          }
          d.mesh.position.set(d.x, d.y, 0);

          let picked = false;
          for (const pl of players) {
            if (!pl.inBubble && Math.hypot(d.x - pl.x, d.y - pl.y) < 1.25) {
              picked = true;
              const name = CHAR_PALETTES[pl.charId].label;
              if (d.kind === 'mushroom') {
                if (pl.power === 'small') pl.power = 'super';
                score += 500;
                showBanner(`${name} SUPER MUSHROOM!`, 1.4);
                sfx.playPowerUp();
              } else if (d.kind === 'fireflower') {
                pl.power = 'fire';
                score += 800;
                showBanner(`${name} FIRE FLOWER!`, 1.6);
                sfx.playPowerUp();
              } else if (d.kind === 'propeller') {
                pl.power = 'propeller';
                pl.propellerReady = true;
                score += 850;
                showBanner(`${name} PROPELLER CAP!`, 1.8);
                sfx.playPowerUp();
              } else if (d.kind === 'iceflower') {
                pl.power = 'ice';
                score += 800;
                showBanner(`${name} ICE FLOWER!`, 1.6);
                sfx.playPowerUp();
              } else if (d.kind === 'heartpower') {
                pl.power = 'heart';
                score += 900;
                spawnHeartBurst(d.x, d.y, 10);
                showBanner(`${name} HEART BLASTER!`, 1.8);
                sfx.playHeartCollect();
              } else if (d.kind === 'heartlife') {
                lives += 1;
                heartsCollected += 1;
                score += 600;
                spawnHeartBurst(d.x, d.y, 10);
                showBanner(`MEGA HEART! +1 LIFE`, 1.8);
                sfx.playHeartCollect();
              } else if (d.kind === 'star') {
                pl.starTimer = 9.0;
                score += 1000;
                showBanner(`${name} SUPER STAR!`, 1.8);
                sfx.playPowerUp();
              } else {
                lives += 1;
                showBanner('1-UP MUSHROOM!', 1.8);
                sfx.playPowerUp();
              }
              break;
            }
          }

          if (picked || d.y < w.pitY - 2) {
            entityGroup.remove(d.mesh);
            disposeThreeObj(d.mesh);
            drops.splice(i, 1);
          }
        }

        // Fireballs, Ice Balls, Heart Projectiles & Power Waves
        for (let i = fireballs.length - 1; i >= 0; i--) {
          const fb = fireballs[i];
          fb.life -= dt;
          if (fb.kind === 'fire' || fb.kind === 'ice') {
            fb.vy -= 22 * dt;
          } else if (fb.kind === 'heart') {
            fb.vy = Math.sin(timeSec * 12 + i) * 1.4;
            fb.mesh.rotation.y += 6.5 * dt;
            fb.mesh.rotation.z = Math.sin(timeSec * 10 + i) * 0.25;
          }
          fb.x += fb.vx * dt;
          fb.y += fb.vy * dt;
          if (fb.kind === 'fire' || fb.kind === 'ice') {
            for (const p of platforms) {
              const top = p.y + p.h / 2;
              if (Math.abs(fb.x - p.x) <= p.w / 2 && fb.y - 0.2 <= top && fb.y >= top - 0.5 && fb.vy < 0) {
                fb.y = top + 0.22;
                fb.vy = 6.2;
              }
            }
          } else {
            if (fb.kind === 'wave') fb.mesh.rotation.z += 16 * dt;
            for (const b of blocks) {
              if (!b.broken && b.kind === 'question' && !b.used && Math.hypot(b.x - fb.x, b.y - fb.y) < 0.8) {
                triggerBlockHit(b);
                fb.life = 0;
              }
            }
          }
          fb.mesh.position.set(fb.x, fb.y, 0);

          let hit = false;
          for (const en of enemies) {
            if (en.state === 'dead') continue;
            const r = en.kind === 'boss' ? 1.35 : 0.9;
            if (Math.hypot(en.x - fb.x, en.y - fb.y) < r) {
              hit = true;
              if (fb.kind === 'ice' && en.kind !== 'boss') {
                en.state = 'frozen';
                en.freezeTimer = 5.0;
                en.hp = 1;
                en.mesh.scale.set(1.08, 1.08, 1.08);
                spawnBurst(en.x, en.y + 0.4, 0x38bdf8, 10);
                sfx.playEnemyHit(false);
              } else {
                en.hp -= fb.kind === 'ice' || fb.kind === 'heart' ? 2 : 1;
                en.hitFlash = 0.16;
                if (en.hp <= 0) {
                  en.state = 'dead';
                  en.mesh.visible = false;
                  score += en.kind === 'boss' ? 1500 : 250;
                  if (fb.kind === 'heart') {
                    spawnHeartBurst(en.x, en.y + 0.4, en.kind === 'boss' ? 16 : 9);
                    sfx.playHeartCollect();
                  } else {
                    spawnBurst(en.x, en.y + 0.4, fb.kind === 'ice' ? 0x38bdf8 : 0xf97316, en.kind === 'boss' ? 20 : 8);
                    sfx.playEnemyHit(true);
                  }
                  if (en.kind === 'boss') showBanner(`${w.bossName ?? 'BOSS'} DEFEATED!`, 2.4);
                } else {
                  if (fb.kind === 'heart') spawnHeartBurst(en.x, en.y + 0.4, 4);
                  sfx.playEnemyHit(false);
                }
              }
              break;
            }
          }
          if (hit || fb.life <= 0 || fb.y < w.pitY) {
            entityGroup.remove(fb.mesh);
            if (fb.mesh instanceof THREE.Mesh && fb.mesh.geometry !== sharedHeartGeo) {
              fb.mesh.geometry.dispose();
            }
            if (fb.mesh instanceof THREE.Mesh) {
              (fb.mesh.material as THREE.Material).dispose();
            }
            fireballs.splice(i, 1);
          }
        }

        // Piranha Plants
        for (const pp of pipes) {
          if (!pp.hasPiranha || !pp.piranhaMesh || pp.piranhaDefeated) continue;
          const wave = Math.sin(timeSec * 2.1 + pp.x);
          pp.piranhaY = pp.topY - 0.35 + Math.max(0, wave) * 1.15;
          pp.piranhaMesh.position.y = pp.piranhaY;
          if (wave > 0.25) {
            for (const pl of players) {
              if (!pl.inBubble && Math.hypot(pl.x - pp.x, pl.y - pp.piranhaY) < 0.85) {
                if (pl.starTimer > 0) {
                  pp.piranhaDefeated = true;
                  pp.piranhaMesh.visible = false;
                  score += 300;
                  spawnBurst(pp.x, pp.piranhaY, 0xe11d48, 8);
                } else {
                  damageHero(pl);
                }
              }
            }
          }
        }

        // FireBars
        for (const fb of fireBars) {
          fb.angle += fb.speed * dt;
          for (let o = 0; o < fb.orbs.length; o++) {
            const dist = ((o + 1) / fb.orbs.length) * fb.length;
            const ox = fb.x + Math.cos(fb.angle) * dist;
            const oy = fb.y + Math.sin(fb.angle) * dist;
            fb.orbs[o].position.set(ox, oy, 0);
            for (const pl of players) {
              if (!pl.inBubble && Math.hypot(pl.x - ox, pl.y - oy) < 0.5) {
                damageHero(pl);
              }
            }
          }
        }

        // Enemies
        for (const en of enemies) {
          if (en.state === 'dead') continue;
          if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);

          if (en.state === 'frozen') {
            en.freezeTimer -= dt;
            if (en.freezeTimer <= 0) {
              en.state = 'patrol';
              en.mesh.scale.set(1, 1, 1);
            }
          } else if (en.state === 'shell-idle') {
            en.shellTimer += dt;
            if (en.shellTimer > 6.5) {
              en.state = 'patrol';
              en.mesh.scale.set(1, 1, 1);
            }
          } else if (en.state === 'shell-sliding') {
            en.x += en.vx * dt;
            if (en.x < en.minX - 4 || en.x > en.maxX + 4) en.vx *= -1;
            en.mesh.rotation.y += 14 * dt;
            for (const other of enemies) {
              if (other !== en && other.state !== 'dead' && Math.hypot(other.x - en.x, other.y - en.y) < 0.9) {
                other.state = 'dead';
                other.mesh.visible = false;
                score += 300;
                spawnBurst(other.x, other.y + 0.4, 0x22c55e, 10);
                sfx.playEnemyHit(true);
              }
            }
          } else {
            en.x += en.vx * dt;
            if (en.x <= en.minX) en.vx = Math.abs(en.speed);
            if (en.x >= en.maxX) en.vx = -Math.abs(en.speed);
            if (en.kind === 'wingturtle') {
              en.y = en.mesh.position.y;
              en.mesh.position.y += Math.sin(timeSec * 4.5 + en.x) * 0.022;
            }
            en.mesh.rotation.y = en.vx >= 0 ? 0 : Math.PI;
          }
          en.mesh.position.x = en.x;

          const hitR = en.kind === 'boss' ? 1.25 : 0.72;
          for (const pl of players) {
            if (pl.inBubble || en.state === 'dead') continue;
            if (Math.hypot(pl.x - en.x, pl.y - en.y) < hitR) {
              if (pl.starTimer > 0 || en.state === 'frozen') {
                const wasFrozen = en.state === 'frozen';
                en.hp = 0;
                en.state = 'dead';
                en.mesh.visible = false;
                score += 300;
                spawnBurst(en.x, en.y + 0.5, wasFrozen ? 0x38bdf8 : 0xfacc15, 10);
                sfx.playEnemyHit(true);
              } else if (en.state === 'shell-idle') {
                en.state = 'shell-sliding';
                en.vx = (pl.x < en.x ? 1 : -1) * 12.0;
                sfx.playKick(false);
              } else if (pl.vy < -0.4 && pl.y > en.y + (en.kind === 'boss' ? 0.55 : 0.22)) {
                pl.vy = 11.2;
                pl.propellerReady = true;
                sfx.playEnemyHit(true);
                if (en.kind === 'boss') {
                  en.hp -= 1;
                  en.hitFlash = 0.2;
                  if (en.hp <= 0) {
                    en.state = 'dead';
                    en.mesh.visible = false;
                    score += 1500;
                    spawnBurst(en.x, en.y + 1, 0xfacc15, 22);
                    sfx.playCageBreak();
                    showBanner(`${w.bossName ?? 'BOSS'} DEFEATED!`, 2.5);
                  }
                } else if (en.kind === 'turtle' || en.kind === 'wingturtle') {
                  en.kind = 'turtle';
                  en.state = 'shell-idle';
                  en.shellTimer = 0;
                  en.mesh.scale.set(1, 0.58, 1);
                  score += 100;
                } else {
                  en.state = 'dead';
                  en.mesh.visible = false;
                  score += 100;
                  spawnBurst(en.x, en.y + 0.3, 0x92400e, 8);
                }
              } else {
                damageHero(pl);
              }
            }
          }
        }

        // Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life += dt;
          pt.vy -= pt.gravity * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          pt.mesh.rotation.x += 8 * dt;
          pt.mesh.rotation.y += 7 * dt;
          if (pt.mesh instanceof THREE.Mesh && pt.mesh.geometry === sharedPuffGeo) {
            const t = pt.life / Math.max(0.01, pt.maxLife);
            pt.mesh.scale.multiplyScalar(1 + dt * 1.45);
            const mat = pt.mesh.material;
            if (mat instanceof THREE.MeshBasicMaterial) {
              mat.opacity = Math.max(0, (1 - t) * 0.72);
            }
          }
          if (pt.life >= pt.maxLife) {
            entityGroup.remove(pt.mesh);
            if (pt.mesh instanceof THREE.Mesh) {
              if (!pt.mesh.geometry.userData?.shared) {
                pt.mesh.geometry.dispose();
              }
              if (Array.isArray(pt.mesh.material)) {
                pt.mesh.material.forEach((m) => m.dispose());
              } else {
                pt.mesh.material.dispose();
              }
            } else {
              disposeThreeObj(pt.mesh);
            }
            particles.splice(i, 1);
          }
        }
      }

      // Pixar-level Visual Animation updates for all active players (P1..P4)
      for (const pl of players) {
        const pal = CHAR_PALETTES[pl.charId];
        const scaleH = pl.power === 'small' ? 0.62 : 0.78;
        const heroZ = (pl.slot - (playerCount - 1) * 0.5) * 0.22;

        // Smooth elastic spring recovery for squash & stretch + cap bounce
        const springRate = Math.min(1, dt * 13.5);
        pl.squashX += (1 - pl.squashX) * springRate;
        pl.squashY += (1 - pl.squashY) * springRate;
        pl.capBounce += (0 - pl.capBounce) * Math.min(1, dt * 11.0);

        // Smooth crouch blend (keeps head & cap round instead of squishing vertically!)
        const targetCrouch = pl.crouching && pl.grounded ? 1 : 0;
        pl.crouchBlend += (targetCrouch - pl.crouchBlend) * Math.min(1, dt * 16.0);

        pl.rig.root.position.set(
          pl.x,
          pl.y - (pl.power === 'small' ? 0.44 : 0.58),
          heroZ
        );
        pl.rig.root.scale.set(
          scaleH * pal.scaleX * pl.squashX * (1 + pl.crouchBlend * 0.04),
          scaleH * pal.scaleY * pl.squashY * (1 - pl.crouchBlend * 0.03),
          scaleH * pl.squashX * (1 + pl.crouchBlend * 0.03)
        );
        pl.rig.root.rotation.y = pl.facing === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
        pl.rig.root.visible = pl.invuln <= 0 || pl.inBubble || Math.floor(timeSec * 16) % 2 === 0;

        // Subtle dynamic contact shadow fade & shrink as hero jumps higher
        pl.rig.footShadow.scale.setScalar(pl.grounded ? 1.0 : Math.max(0.45, 0.92 - Math.abs(pl.vy) * 0.02));
        const shadowMat = pl.rig.footShadow.material as THREE.MeshBasicMaterial;
        shadowMat.opacity = pl.grounded ? 0.3 : 0.14;

        pl.rig.propellerGroup.visible = pl.power === 'propeller';
        if (pl.power === 'propeller') {
          pl.rig.propellerBlades.rotation.y += (pl.propellerSpinTimer > 0 ? 32 : 7.5) * dt;
        }

        // Power-tier material tinting (preserves Toad's crisp white mushroom cap!)
        if (pl.starTimer > 0) {
          const hue = (timeSec * 3.5 + pl.slot * 0.25) % 1;
          pl.rig.capMat.color.setHSL(hue, 0.9, 0.56);
          pl.rig.overallsMat.color.setHSL((hue + 0.35) % 1, 0.9, 0.52);
          pl.rig.shirtMat.color.setHSL((hue + 0.65) % 1, 0.85, 0.62);
        } else if (pl.power === 'fire') {
          pl.rig.capMat.color.setHex(pl.charId === 'toad' ? 0xfef2f2 : pal.fireCapHex);
          pl.rig.shirtMat.color.setHex(pal.fireShirtHex);
          pl.rig.overallsMat.color.setHex(pal.fireOverallsHex);
        } else if (pl.power === 'ice') {
          pl.rig.capMat.color.setHex(0xe0f2fe);
          pl.rig.shirtMat.color.setHex(0x0284c7);
          pl.rig.overallsMat.color.setHex(0x38bdf8);
        } else if (pl.power === 'heart') {
          pl.rig.capMat.color.setHex(pl.charId === 'toad' ? 0xfce7f3 : 0xf43f5e);
          pl.rig.shirtMat.color.setHex(0xfce7f3);
          pl.rig.overallsMat.color.setHex(0xec4899);
        } else {
          pl.rig.capMat.color.setHex(pl.charId === 'toad' ? 0xffffff : pal.capHex);
          pl.rig.shirtMat.color.setHex(pal.shirtHex);
          pl.rig.overallsMat.color.setHex(pal.overallsHex);
        }

        // Natural Pixar eye blinking (plus happy squint during Contra air roll!)
        pl.blinkTimer -= dt;
        if (pl.blinkTimer <= 0) {
          pl.blinkPhase = 0.16;
          pl.blinkTimer = 2.6 + Math.random() * 2.8;
        }
        if (pl.blinkPhase > 0) pl.blinkPhase = Math.max(0, pl.blinkPhase - dt);
        const blinkAmt = pl.blinkPhase > 0 ? Math.sin((pl.blinkPhase / 0.16) * Math.PI) : 0;

        const speedNorm = Math.min(1, Math.abs(pl.vx) / 8.5);
        const runAmp = pl.grounded ? Math.min(1, Math.abs(pl.vx) / 5.2) : 0;
        const s = Math.sin(pl.stride);
        const c = Math.cos(pl.stride);
        const breath = Math.sin(timeSec * 3.4 + pl.slot * 1.3);

        const isPeachFloating = pl.charId === 'peach' && !pl.grounded && pl.vy < -1.5 && pl.prevJumpHeld;
        const isPropellerLift = !pl.grounded && pl.propellerSpinTimer > 0;
        const isContraRolling =
          !pl.grounded && pl.airRollActive && !isPeachFloating && !isPropellerLift && !pl.inBubble && pl.kickAnim <= 0;

        // Eyelid rotation (happy slight squint when rolling or jumping fast)
        const targetLidRot =
          isContraRolling ? -0.52 : -Math.PI * 0.58 + blinkAmt * Math.PI * 0.48;
        if (pl.rig.lLid) pl.rig.lLid.rotation.x = targetLidRot;
        if (pl.rig.rLid) pl.rig.rLid.rotation.x = targetLidRot;

        // Secondary motion: Scarf streams back with velocity, flutters while running & tumbling!
        const scarfWave = Math.sin(timeSec * (8 + speedNorm * 16) + pl.slot) * (0.14 + speedNorm * 0.22);
        pl.rig.scarfTail.rotation.x = isContraRolling
          ? -0.95 + scarfWave * 0.8
          : pl.grounded
            ? -0.15 - speedNorm * 0.55 + scarfWave * 0.55
            : -0.45 + Math.max(-0.4, Math.min(0.6, pl.vy * 0.04)) + scarfWave * 0.6;
        pl.rig.scarfTail.rotation.y = Math.cos(timeSec * 7.5 + pl.slot) * (0.1 + speedNorm * 0.2);

        // Cap & mustache lively bounce
        if (pl.rig.capPivot) {
          pl.rig.capPivot.rotation.x = pl.capBounce + (pl.grounded ? runAmp * Math.abs(c) * -0.06 : 0);
        }
        if (pl.rig.mustachePivot) {
          pl.rig.mustachePivot.rotation.x = (pl.grounded ? runAmp * s * 0.08 : 0.1) + pl.capBounce * 0.4;
        }

        // Glow ribbon for Contra rolling air-jump
        const targetGlow = isContraRolling ? 1 : 0;
        pl.rollGlow += (targetGlow - pl.rollGlow) * Math.min(1, dt * 14);
        pl.rig.spinRingGroup.visible = pl.rollGlow > 0.04;
        if (pl.rig.spinRingGroup.visible) {
          pl.rig.spinRingGroup.rotation.x += (pl.airRollSpeed * 1.15) * dt;
          pl.rig.spinArcMat.opacity = pl.rollGlow * 0.68;
          pl.rig.spinGlowMat.opacity = pl.rollGlow * 0.16;
          if (pl.starTimer > 0) {
            pl.rig.spinArcMat.color.setHSL((timeSec * 4.5 + pl.slot * 0.2) % 1, 0.95, 0.65);
          } else if (pl.power === 'fire') {
            pl.rig.spinArcMat.color.setHex(0xf97316);
          } else if (pl.power === 'ice') {
            pl.rig.spinArcMat.color.setHex(0x7dd3fc);
          } else if (pl.power === 'heart') {
            pl.rig.spinArcMat.color.setHex(0xf472b6);
          } else {
            pl.rig.spinArcMat.color.setHex(pal.bubbleHex);
          }
        }

        const isVaulting = pl.vaultTimer > 0 && !pl.grounded && pl.kickAnim <= 0;

        if (pl.kickAnim > 0) {
          pl.rig.spinPivot.rotation.x = 0;
          pl.rig.spinPivot.rotation.y = 0;
          pl.rig.spinPivot.rotation.z *= Math.max(0, 1 - dt * 12);
          const kt = Math.max(0, Math.min(1, 1 - pl.kickAnim / 0.32));
          const snap = Math.sin(kt * Math.PI);
          if (pl.kickAirDive) {
            pl.rig.torso.rotation.x = 0.42 * snap;
            pl.rig.torso.rotation.y = 0;
            pl.rig.head.rotation.x = -0.22 * snap;
            pl.rig.rLeg.rotation.x = -1.18 * snap;
            pl.rig.rKnee.rotation.x = 0.22 * snap;
            pl.rig.lLeg.rotation.x = 0.62 * snap;
            pl.rig.lKnee.rotation.x = 0.65 * snap;
            pl.rig.lArm.rotation.x = 0.92 * snap;
            pl.rig.rArm.rotation.x = 0.92 * snap;
            pl.rig.lForearm.rotation.x = -0.5 * snap;
            pl.rig.rForearm.rotation.x = -0.5 * snap;
          } else {
            pl.rig.torso.rotation.x = -0.28 * snap;
            pl.rig.torso.rotation.y = -0.4 * snap;
            pl.rig.head.rotation.x = 0.12 * snap;
            pl.rig.rLeg.rotation.x = -1.65 * snap;
            pl.rig.rKnee.rotation.x = 0.15 * snap;
            pl.rig.lLeg.rotation.x = 0.42 * snap;
            pl.rig.lKnee.rotation.x = 0.32 * snap;
            pl.rig.lArm.rotation.x = -0.95 * snap;
            pl.rig.rArm.rotation.x = 0.72 * snap;
            pl.rig.lForearm.rotation.x = -0.45 * snap;
            pl.rig.rForearm.rotation.x = -0.35 * snap;
          }
          pl.rig.rLeg.rotation.z = 0;
          pl.rig.lArm.rotation.z = 0.18;
          pl.rig.rArm.rotation.z = -0.18;
        } else if (isVaulting) {
          // Sleek Super Mario Run one-handed parkour vault over low pipes, ledges & blocks!
          const vt = Math.max(0, Math.min(1, 1 - pl.vaultTimer / 0.28));
          const vSnap = Math.sin(vt * Math.PI);
          pl.rig.spinPivot.rotation.x = 0.28 * vSnap;
          pl.rig.spinPivot.rotation.y = -0.16 * vSnap;
          pl.rig.spinPivot.rotation.z = -0.26 * vSnap * (pl.vaultDir || pl.facing);
          pl.rig.spinPivot.position.y = 0.7;

          pl.rig.torso.position.y = 0.04;
          pl.rig.torso.rotation.x = 0.48 * vSnap;
          pl.rig.torso.rotation.y = 0.2 * vSnap;
          pl.rig.head.rotation.x = -0.26 * vSnap;

          // Bracing hand presses down on edge while trailing hand balances high!
          pl.rig.rArm.rotation.x = 0.55 * vSnap;
          pl.rig.rArm.rotation.z = -0.42;
          pl.rig.rForearm.rotation.x = -0.25;
          pl.rig.lArm.rotation.x = -1.35 * vSnap;
          pl.rig.lArm.rotation.z = 0.55;
          pl.rig.lForearm.rotation.x = -0.6;

          // Scissored tuck clearance over obstacle top
          pl.rig.lLeg.rotation.x = -1.25 * vSnap;
          pl.rig.lKnee.rotation.x = 1.4 * vSnap;
          pl.rig.rLeg.rotation.x = -0.48 * vSnap;
          pl.rig.rKnee.rotation.x = 1.05 * vSnap;
          pl.rig.rLeg.rotation.z = -0.12 * vSnap;
        } else if (isContraRolling) {
          // Iconic Contra-style tucked cannonball somersault flip on running/forward jumps!
          pl.airRollAngle += pl.airRollSpeed * dt;
          pl.rig.spinPivot.rotation.x = pl.airRollAngle;
          pl.rig.spinPivot.rotation.y = 0;
          pl.rig.spinPivot.rotation.z *= Math.max(0, 1 - dt * 12);
          pl.rig.spinPivot.position.y = 0.72;

          pl.rig.torso.position.y = 0.0;
          pl.rig.torso.rotation.x = 0.48;
          pl.rig.torso.rotation.y = 0;
          pl.rig.head.rotation.x = 0.38;

          pl.rig.lLeg.rotation.x = -1.55;
          pl.rig.rLeg.rotation.x = -1.42;
          pl.rig.rLeg.rotation.z = 0;
          pl.rig.lKnee.rotation.x = 1.65;
          pl.rig.rKnee.rotation.x = 1.62;

          pl.rig.lArm.rotation.x = -0.88;
          pl.rig.rArm.rotation.x = -0.88;
          pl.rig.lArm.rotation.z = 0.32;
          pl.rig.rArm.rotation.z = -0.32;
          pl.rig.lForearm.rotation.x = -1.35;
          pl.rig.rForearm.rotation.x = -1.35;
        } else if (isPropellerLift) {
          pl.rig.spinPivot.rotation.x *= Math.max(0, 1 - dt * 12);
          pl.rig.spinPivot.rotation.y += dt * 15.0;
          pl.rig.spinPivot.rotation.z *= Math.max(0, 1 - dt * 12);
          pl.rig.spinPivot.position.y = 0.68;
          pl.rig.torso.position.y = 0.04;
          pl.rig.torso.rotation.x = 0.08;
          pl.rig.torso.rotation.y = 0;
          pl.rig.head.rotation.x = -0.14;
          pl.rig.lArm.rotation.x = -0.45;
          pl.rig.rArm.rotation.x = -0.45;
          pl.rig.lArm.rotation.z = 1.15;
          pl.rig.rArm.rotation.z = -1.15;
          pl.rig.lForearm.rotation.x = -0.2;
          pl.rig.rForearm.rotation.x = -0.2;
          pl.rig.lLeg.rotation.x = 0.25;
          pl.rig.rLeg.rotation.x = -0.2;
          pl.rig.lKnee.rotation.x = 0.3;
          pl.rig.rKnee.rotation.x = 0.45;
        } else if (isPeachFloating) {
          pl.rig.spinPivot.rotation.x *= Math.max(0, 1 - dt * 12);
          pl.rig.spinPivot.rotation.y = 0;
          pl.rig.spinPivot.rotation.z *= Math.max(0, 1 - dt * 12);
          pl.rig.spinPivot.position.y = 0.68 + Math.sin(timeSec * 8) * 0.04;
          pl.rig.torso.position.y = 0.04;
          pl.rig.torso.rotation.x = -0.12;
          pl.rig.torso.rotation.y = Math.sin(timeSec * 5.5) * 0.1;
          pl.rig.head.rotation.x = 0.08;
          pl.rig.lArm.rotation.x = -0.9;
          pl.rig.rArm.rotation.x = -0.9;
          pl.rig.lArm.rotation.z = 0.55;
          pl.rig.rArm.rotation.z = -0.55;
          pl.rig.lForearm.rotation.x = -0.3;
          pl.rig.rForearm.rotation.x = -0.3;
          pl.rig.lLeg.rotation.x = Math.sin(timeSec * 6) * 0.16;
          pl.rig.rLeg.rotation.x = -Math.sin(timeSec * 6) * 0.16;
          pl.rig.lKnee.rotation.x = 0.28;
          pl.rig.rKnee.rotation.x = 0.28;
        } else if (pl.grounded) {
          pl.rig.spinPivot.rotation.x = 0;
          pl.rig.spinPivot.rotation.y = 0;
          pl.rig.spinPivot.rotation.z *= Math.max(0, 1 - dt * 14);
          const cb = pl.crouchBlend;
          const runBounce = (1 - cb) * (runAmp > 0.08 ? Math.abs(c) * 0.095 * runAmp : breath * 0.024);
          // Proper clean crouch: hips sink down toward boots, knees bend deep, round head stays un-squished!
          pl.rig.spinPivot.position.y = 0.68 - cb * 0.23 + runBounce;

          const targetTilt = cb * 0.52 + (1 - cb) * (0.04 + speedNorm * 0.26);
          pl.runTilt += (targetTilt - pl.runTilt) * Math.min(1, dt * 12);
          pl.rig.torso.position.y = 0.04;
          pl.rig.torso.rotation.x = pl.runTilt;
          pl.rig.torso.rotation.y = -s * 0.18 * runAmp * (1 - cb * 0.8);
          pl.rig.head.rotation.x =
            cb * -0.36 + (1 - cb) * (-pl.runTilt * 0.6 + (runAmp > 0.1 ? -0.05 * Math.abs(c) : breath * 0.035));

          // Cleanly blend between squat crouch and lively mobile Mario run stride!
          const standLLeg = s * 0.98 * runAmp;
          const standRLeg = -s * 0.98 * runAmp;
          const standLKnee = Math.max(0.05, -s * 1.15 * runAmp + 0.18 * runAmp);
          const standRKnee = Math.max(0.05, s * 1.15 * runAmp + 0.18 * runAmp);
          pl.rig.lLeg.rotation.x = standLLeg * (1 - cb) + -1.06 * cb;
          pl.rig.rLeg.rotation.x = standRLeg * (1 - cb) + -0.94 * cb;
          pl.rig.rLeg.rotation.z = 0;
          pl.rig.lKnee.rotation.x = standLKnee * (1 - cb) + 1.48 * cb;
          pl.rig.rKnee.rotation.x = standRKnee * (1 - cb) + 1.42 * cb;

          // Arms tuck neatly beside knees while crouching, pump energetically while running
          const standLArm = -s * 0.92 * runAmp + (runAmp < 0.08 ? breath * 0.04 : 0);
          const standRArm = s * 0.92 * runAmp - (runAmp < 0.08 ? breath * 0.04 : 0);
          pl.rig.lArm.rotation.x = standLArm * (1 - cb) + -0.58 * cb;
          pl.rig.rArm.rotation.x = standRArm * (1 - cb) + -0.58 * cb;
          pl.rig.lArm.rotation.z = 0.16 + runAmp * 0.14 * (1 - cb) + 0.18 * cb;
          pl.rig.rArm.rotation.z = -0.16 - runAmp * 0.14 * (1 - cb) - 0.18 * cb;
          pl.rig.lForearm.rotation.x = (-0.25 - runAmp * 0.85) * (1 - cb) + -0.86 * cb;
          pl.rig.rForearm.rotation.x = (-0.25 - runAmp * 0.85) * (1 - cb) + -0.86 * cb;
        } else {
          // Classic iconic normal upright Mario standing jump (raised fist, front knee tucked, crisp silhouette!)
          pl.rig.spinPivot.rotation.x *= Math.max(0, 1 - dt * 12);
          pl.rig.spinPivot.rotation.y = 0;
          pl.rig.spinPivot.rotation.z *= Math.max(0, 1 - dt * 12);
          pl.rig.spinPivot.position.y = 0.68;
          pl.rig.torso.position.y = 0.04;
          pl.rig.torso.rotation.x = pl.wallTouchDir !== 0 ? 0.18 : pl.vy > 0 ? -0.1 : 0.08;
          pl.rig.torso.rotation.y = 0;
          pl.rig.head.rotation.x = pl.vy > 0 ? -0.14 : 0.08;
          pl.rig.rLeg.rotation.z = 0;
          pl.rig.lLeg.rotation.x = -1.02;
          pl.rig.rLeg.rotation.x = 0.44;
          pl.rig.lKnee.rotation.x = 1.22;
          pl.rig.rKnee.rotation.x = 0.36;
          pl.rig.rArm.rotation.x = pl.vy > 0 ? -2.18 : -1.35;
          pl.rig.lArm.rotation.x = 0.48;
          pl.rig.lArm.rotation.z = 0.32;
          pl.rig.rArm.rotation.z = -0.22;
          pl.rig.rForearm.rotation.x = -0.35;
          pl.rig.lForearm.rotation.x = -0.6;
        }
      }

      // Same-Screen Horizontal + Vertical Side-Scrolling Camera (tracks all 1–4 players)
      const isPortrait = camera.aspect < 1.05;
      let minX = players[0].x;
      let maxX = players[0].x;
      let minY = players[0].y;
      let maxY = players[0].y;
      for (const pl of players) {
        if (pl.x < minX) minX = pl.x;
        if (pl.x > maxX) maxX = pl.x;
        if (pl.y < minY) minY = pl.y;
        if (pl.y > maxY) maxY = pl.y;
      }
      const focusX = minX * 0.35 + maxX * 0.65;
      const focusY = minY * 0.35 + maxY * 0.65;
      const spread = Math.max((maxX - minX) * 0.9, (maxY - minY) * 1.35);

      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const baseZ = isPortrait ? 20.0 : camera.aspect > 2.5 ? 17.5 : camera.aspect > 2.0 ? 18.5 : 19.5;
      const spreadZoomCap = 9.0;
      const desiredZ = baseZ + Math.min(spreadZoomCap, spread * 0.34);
      const visH = 2 * desiredZ * tanHalfFov;
      const visW = visH * camera.aspect;
      const halfVisW = visW * 0.5;
      const minCamX = Math.min(w.length * 0.5, halfVisW - 5.0);
      const maxCamX = Math.max(w.length * 0.5, w.length - halfVisW + 5.0);
      const targetCamX = Math.max(minCamX, Math.min(maxCamX, focusX + (isPortrait ? 0 : 2.6)));
      const minCamY = isPortrait ? 5.2 : 5.4;
      const yBias = isPortrait ? 3.2 : 3.4;
      const lookDrop = isPortrait ? 0.3 : 0.2;
      const targetCamY = Math.max(minCamY, focusY + yBias);

      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 6);
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 5.2);
      camera.position.z += (desiredZ - camera.position.z) * Math.min(1, dt * 6);
      camera.lookAt(camera.position.x, camera.position.y - lookDrop, 0);

      // Update Upper Sky Birthday Planes (ALWAYS clearly visible cruising across the top sky!)
      const planeSpan = Math.max(76, visW + 42);
      for (const bp of birthdayPlanes) {
        bp.propeller.rotation.x += 26 * dt;
        bp.offsetX += bp.dir * bp.speed * dt;
        if (bp.dir === 1 && bp.offsetX > planeSpan * 0.58) bp.offsetX = -planeSpan * 0.58;
        if (bp.dir === -1 && bp.offsetX < -planeSpan * 0.58) bp.offsetX = planeSpan * 0.58;
        const bobY = Math.sin(timeSec * 1.9 + bp.zDepth) * 0.32;
        bp.group.position.set(
          camera.position.x + bp.offsetX,
          camera.position.y + visH * bp.tierFraction + bobY,
          bp.zDepth
        );
        bp.banner.rotation.z = Math.sin(timeSec * 4.5 + bp.zDepth) * 0.025;
      }

      // Animate Falling Snowflakes tracking camera viewport continuously
      const sAttr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        snowOffsets[i * 3 + 1] -= (1.8 + (i % 5) * 0.35) * dt;
        snowOffsets[i * 3] += Math.sin(timeSec * 1.1 + i) * 0.65 * dt;
        if (snowOffsets[i * 3 + 1] < -20) snowOffsets[i * 3 + 1] = 20;
        if (snowOffsets[i * 3] < -48) snowOffsets[i * 3] = 48;
        if (snowOffsets[i * 3] > 48) snowOffsets[i * 3] = -48;
        sAttr.setXYZ(
          i,
          camera.position.x + snowOffsets[i * 3],
          camera.position.y + snowOffsets[i * 3 + 1],
          snowOffsets[i * 3 + 2]
        );
      }
      sAttr.needsUpdate = true;

      sun.position.set(camera.position.x + 14, camera.position.y + 24, 18);
      sun.target.position.set(camera.position.x, camera.position.y, 0);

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
        canvas.removeEventListener('webglcontextlost', onContextLost);
        resizeObserver?.disconnect();
        allPlayers.forEach((pl) => {
          scene.remove(pl.rig.root);
          disposeThreeObj(pl.rig.root);
        });
        disposeGroup(worldGroup);
        disposeGroup(entityGroup);
        disposeGroup(skyFxGroup);
        sharedHeartGeo.dispose();
        sharedPuffGeo.dispose();
        snowSpriteTex.dispose();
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
        for (let i = 0; i < 4; i++) {
          const src = frame.players?.[i] ?? (i === 0 ? frame : i === 1 ? frame.player2 : undefined);
          const buf = motionSlots[i];
          if (!src) {
            buf.hasPose = false;
            continue;
          }
          buf.hasPose = src.hasPose;
          buf.moveX = src.moveX;
          buf.aimDirX = src.aimDirX ?? 0;
          if (src.facingDir === -1 || src.facingDir === 1) {
            buf.facingDir = src.facingDir;
          }
          buf.fakeRunSpeed = src.fakeRunSpeed ?? Math.abs(src.moveX);
          buf.jumpHeld = src.jumpHeld;
          buf.crouchHeld = src.crouchHeld;
          buf.fireHeld = src.fireHeld;
          if (src.punchTriggered) buf.punchEdge = true;
          if (src.kickTriggered) buf.kickEdge = true;
        }
      },
    };
  },
};
