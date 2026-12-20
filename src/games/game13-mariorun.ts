import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ArcadeGameCallbacks, ArcadeGameInstance, ArcadeGameModule, ControlMode, MotionInputFrame } from './types';
import { SoundEffects } from './audio';
import type { MarioCharacterId } from '../components/MarioHudOverlay';
import {
  MARIO_RUN_TRACKS,
  MarioRunHudOverlay,
  type MarioRunHudState,
  type MarioRunPhase,
  type MarioRunStanding,
} from '../components/MarioRunHudOverlay';

const TRACK_LENGTH = 260;
const GRAVITY = 24.0;

interface TrackPalette {
  skyTop: number;
  skyBottom: number;
  fog: number;
  groundTop: number;
  groundSide: number;
  stripe: number;
  hill1: number;
  hill2: number;
  snowy: boolean;
}

const TRACK_PALETTES: TrackPalette[] = [
  { skyTop: 0x0369a1, skyBottom: 0xdbeafe, fog: 0xbfdbfe, groundTop: 0xf8fafc, groundSide: 0x92400e, stripe: 0xef4444, hill1: 0x0284c7, hill2: 0xe0f2fe, snowy: true },
  { skyTop: 0xdb2777, skyBottom: 0xfce7f3, fog: 0xfbcfe8, groundTop: 0xfdf2f8, groundSide: 0xc026d3, stripe: 0xfacc15, hill1: 0xf472b6, hill2: 0xec4899, snowy: false },
  { skyTop: 0x0284c7, skyBottom: 0xbae6fd, fog: 0xbae6fd, groundTop: 0x22c55e, groundSide: 0xb45309, stripe: 0xfef08a, hill1: 0x16a34a, hill2: 0x15803d, snowy: false },
  { skyTop: 0x0f172a, skyBottom: 0x155e75, fog: 0x0e7490, groundTop: 0xecfeff, groundSide: 0x1e3a8a, stripe: 0x22d3ee, hill1: 0x0891b2, hill2: 0x164e63, snowy: true },
  { skyTop: 0x7c2d12, skyBottom: 0xfde68a, fog: 0xfcd34d, groundTop: 0xfef3c7, groundSide: 0x92400e, stripe: 0xf59e0b, hill1: 0xd97706, hill2: 0xb45309, snowy: false },
];

interface CharPal {
  cap: number;
  shirt: number;
  overalls: number;
  scarf: number;
  label: string;
  hexStr: string;
  dotHex: number;
  scaleX: number;
  scaleY: number;
}

const CHAR_PALS: Record<MarioCharacterId, CharPal> = {
  mario: { cap: 0xef4444, shirt: 0xdc2626, overalls: 0x2563eb, scarf: 0xfef08a, label: 'Mario', hexStr: '#ef4444', dotHex: 0xef4444, scaleX: 1.0, scaleY: 1.0 },
  luigi: { cap: 0x16a34a, shirt: 0x22c55e, overalls: 0x1d4ed8, scarf: 0xf8fafc, label: 'Luigi', hexStr: '#22c55e', dotHex: 0x22c55e, scaleX: 0.94, scaleY: 1.08 },
  toad: { cap: 0xffffff, shirt: 0xf8fafc, overalls: 0x2563eb, scarf: 0xef4444, label: 'Toad', hexStr: '#38bdf8', dotHex: 0x38bdf8, scaleX: 1.02, scaleY: 0.88 },
  peach: { cap: 0xf472b6, shirt: 0xf9a8d4, overalls: 0xec4899, scarf: 0xfef08a, label: 'Peach', hexStr: '#f472b6', dotHex: 0xf472b6, scaleX: 0.94, scaleY: 1.04 },
};

function makeCanvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeToadSpotTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ef4444';
    const spots: [number, number, number][] = [
      [28, 36, 18], [96, 36, 18], [64, 86, 20], [18, 92, 14], [110, 92, 14],
    ];
    for (const [x, y, r] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function makeEmblemTex(letter: 'M' | 'L', color: string): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = '900 76px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 64, 70);
  });
}

function makeBannerTex(text: string, bg: string, fg: string): THREE.CanvasTexture {
  return makeCanvasTex(512, 96, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = fg;
    ctx.font = '900 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 50);
  });
}

function makeCheckerTex(): THREE.CanvasTexture {
  const tex = makeCanvasTex(128, 128, (ctx) => {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(x * 16, y * 16, 16, 16);
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

interface RunnerRig {
  root: THREE.Group;
  spinPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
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
  spinRing: THREE.Group;
  spinArcMat: THREE.MeshBasicMaterial;
  shadow: THREE.Mesh;
}

function createRunnerRig(
  charId: MarioCharacterId,
  marioEmblem: THREE.CanvasTexture,
  luigiEmblem: THREE.CanvasTexture,
  toadTex: THREE.CanvasTexture,
  fabricBump: THREE.CanvasTexture
): RunnerRig {
  const pal = CHAR_PALS[charId];
  const root = new THREE.Group();
  const spinPivot = new THREE.Group();
  spinPivot.position.y = 0.68;
  root.add(spinPivot);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 18),
    new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.28 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const capMat = new THREE.MeshPhysicalMaterial({
    color: pal.cap,
    map: charId === 'toad' ? toadTex : null,
    bumpMap: fabricBump,
    bumpScale: 0.012,
    roughness: 0.42,
    sheen: 0.65,
    sheenColor: new THREE.Color(0xffffff),
    clearcoat: charId === 'toad' ? 0.3 : 0.1,
  });
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: pal.shirt,
    bumpMap: fabricBump,
    bumpScale: 0.012,
    roughness: 0.54,
    sheen: 0.7,
    sheenColor: new THREE.Color(0xffffff),
  });
  const overallsMat = new THREE.MeshPhysicalMaterial({
    color: pal.overalls,
    bumpMap: fabricBump,
    bumpScale: 0.016,
    roughness: 0.52,
    sheen: 0.58,
    sheenColor: new THREE.Color(0xe0f2fe),
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xfdc29a,
    roughness: 0.44,
    sheen: 0.38,
    sheenColor: new THREE.Color(0xff9e8a),
    clearcoat: 0.14,
  });
  const gloveMat = new THREE.MeshPhysicalMaterial({ color: 0xfafcff, roughness: 0.38, sheen: 0.45 });
  const bootMat = new THREE.MeshPhysicalMaterial({ color: 0x7c3410, roughness: 0.34, clearcoat: 0.55 });
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 });
  const hairMat = new THREE.MeshPhysicalMaterial({ color: charId === 'peach' ? 0xfacc15 : 0x451a03, roughness: 0.5, sheen: 0.55 });
  const scarfMat = new THREE.MeshPhysicalMaterial({ color: pal.scarf, roughness: 0.56, sheen: 0.8 });

  const torso = new THREE.Group();
  torso.position.y = 0.04;
  spinPivot.add(torso);

  if (charId === 'peach') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.46, 0.74, 20), overallsMat);
    skirt.position.y = -0.22;
    skirt.castShadow = true;
    torso.add(skirt);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.042, 8, 22), gloveMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.56;
    torso.add(hem);
    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.32, 16), shirtMat);
    bodice.position.y = 0.2;
    torso.add(bodice);
  } else if (charId === 'toad') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), shirtMat);
    body.scale.set(1.0, 1.0, 0.92);
    body.castShadow = true;
    torso.add(body);
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.35, 0.36), overallsMat);
      panel.position.set(side * 0.15, 0.12, 0.02);
      torso.add(panel);
    }
  } else {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), overallsMat);
    belly.scale.set(pal.scaleX, 1.05, 0.95);
    belly.position.y = -0.05;
    belly.castShadow = true;
    torso.add(belly);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), shirtMat);
    chest.position.y = 0.16;
    chest.scale.set(pal.scaleX, 0.82, 0.88);
    torso.add(chest);
    for (const sx of [-0.12, 0.12]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.22), overallsMat);
      strap.position.set(sx, 0.2, 0.05);
      torso.add(strap);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), goldMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(sx, 0.12, 0.265);
      torso.add(btn);
    }
  }

  // Flowing winter scarf
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 8, 18), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.3;
  torso.add(collar);
  const scarfTail = new THREE.Group();
  scarfTail.position.set(0, 0.28, -0.2);
  torso.add(scarfTail);
  const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.32, 5, 8), scarfMat);
  seg1.rotation.x = Math.PI * 0.45;
  seg1.scale.set(1.4, 1, 0.45);
  seg1.position.set(0, -0.04, -0.2);
  scarfTail.add(seg1);

  const head = new THREE.Group();
  head.position.y = charId === 'luigi' ? 0.56 : 0.52;
  torso.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), skinMat);
  headSphere.castShadow = true;
  head.add(headSphere);

  // Expressive glossy eyes + cheeks + blinking lids
  const scleraMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1.0 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: charId === 'toad' ? 0x0f172a : 0x0284c7, roughness: 0.06, clearcoat: 1.0 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x070a12 });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.34 });
  const lidGeo = new THREE.SphereGeometry(0.058, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  let lLid: THREE.Mesh | null = null;
  let rLid: THREE.Mesh | null = null;
  for (const side of [-1, 1]) {
    const ex = side * 0.09;
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), blushMat);
    cheek.scale.set(1.1, 0.7, 0.35);
    cheek.position.set(side * 0.16, -0.045, 0.232);
    head.add(cheek);

    if (charId !== 'toad') {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), scleraMat);
      sclera.scale.set(0.85, 1.25, 0.45);
      sclera.position.set(ex, 0.055, 0.245);
      head.add(sclera);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), irisMat);
      iris.scale.set(0.85, 1.15, 0.45);
      iris.position.set(ex - side * 0.006, 0.055, 0.264);
      head.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), pupilMat);
      pupil.scale.set(0.85, 1.1, 0.45);
      pupil.position.set(ex - side * 0.006, 0.055, 0.274);
      head.add(pupil);
      const lid = new THREE.Mesh(lidGeo, skinMat);
      lid.scale.set(0.88, 1.28, 0.55);
      lid.position.set(ex, 0.06, 0.25);
      lid.rotation.x = -Math.PI * 0.58;
      head.add(lid);
      if (side === -1) lLid = lid;
      else rLid = lid;
    } else {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), pupilMat);
      eye.scale.set(0.76, 1.25, 0.5);
      eye.position.set(ex, 0.04, 0.255);
      head.add(eye);
    }
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), scleraMat);
    glint.position.set(ex + 0.014, 0.075, 0.283);
    head.add(glint);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(charId === 'peach' ? 0.045 : charId === 'toad' ? 0.035 : 0.088, 14, 12), skinMat);
  nose.scale.set(1.1, 0.9, 1.0);
  nose.position.set(0, -0.025, 0.285);
  head.add(nose);

  if (charId === 'mario' || charId === 'luigi') {
    for (const side of [-1, 1]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), hairMat);
      lobe.scale.set(1.35, 0.72, 0.7);
      lobe.position.set(side * 0.07, -0.095, 0.252);
      head.add(lobe);
    }
    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.31, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
    capDome.scale.set(1.06, 0.96, 1.12);
    capDome.position.set(0, 0.07, -0.02);
    capDome.rotation.x = -0.16;
    head.add(capDome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.055, 18, 1, false, -Math.PI * 0.42, Math.PI * 0.84), capMat);
    brim.position.set(0, 0.14, 0.17);
    brim.rotation.x = 0.16;
    head.add(brim);
    const badge = new THREE.Mesh(
      new THREE.CircleGeometry(0.088, 18),
      new THREE.MeshBasicMaterial({ map: charId === 'luigi' ? luigiEmblem : marioEmblem })
    );
    badge.position.set(0, 0.22, 0.28);
    badge.rotation.x = -0.18;
    head.add(badge);
  } else if (charId === 'toad') {
    const mush = new THREE.Mesh(new THREE.SphereGeometry(0.41, 22, 16), capMat);
    mush.scale.set(1.1, 0.85, 1.08);
    mush.position.set(0, 0.25, -0.02);
    head.add(mush);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), hairMat);
    hair.scale.set(1.05, 1.25, 0.98);
    hair.position.set(0, 0.02, -0.08);
    head.add(hair);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.14, 14), goldMat);
    crown.position.set(0, 0.34, 0.01);
    head.add(crown);
  }

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.33, 0.21, 0);
    torso.add(arm);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.11, 5, 10), charId === 'toad' ? skinMat : shirtMat);
    upper.position.y = -0.08;
    arm.add(upper);
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.15, 0);
    arm.add(forearm);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), gloveMat);
    glove.position.y = -0.14;
    forearm.add(glove);
    return { arm, forearm };
  };
  const { arm: lArm, forearm: lForearm } = makeArm(-1);
  const { arm: rArm, forearm: rForearm } = makeArm(1);

  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.15, -0.26, 0);
    spinPivot.add(leg);
    const legMat = charId === 'peach' ? gloveMat : charId === 'toad' ? skinMat : overallsMat;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.11, 5, 10), legMat);
    thigh.position.y = -0.08;
    leg.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -0.16, 0);
    leg.add(knee);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.15, 6, 12), charId === 'peach' ? overallsMat : bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.17, 0.065);
    knee.add(boot);
    return { leg, knee };
  };
  const { leg: lLeg, knee: lKnee } = makeLeg(-1);
  const { leg: rLeg, knee: rKnee } = makeLeg(1);

  const spinRing = new THREE.Group();
  spinRing.position.y = 0.68;
  spinRing.visible = false;
  root.add(spinRing);
  const spinArcMat = new THREE.MeshBasicMaterial({ color: pal.dotHex, transparent: true, opacity: 0, depthWrite: false });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 8, 28, Math.PI * 1.45), spinArcMat);
  arc.rotation.y = Math.PI * 0.5;
  spinRing.add(arc);

  return { root, spinPivot, torso, head, scarfTail, lLid, rLid, lArm, rArm, lForearm, rForearm, lLeg, rLeg, lKnee, rKnee, spinRing, spinArcMat, shadow };
}

function disposeObj(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry && !child.geometry.userData?.shared) child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material?.dispose();
    }
  });
}

interface Racer {
  slot: 0 | 1 | 2 | 3;
  charId: MarioCharacterId;
  rig: RunnerRig;
  isHuman: boolean;
  laneZ: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  jumpsLeft: number;
  jumpHeld: boolean;
  prevJumpHeld: boolean;
  coyote: number;
  stride: number;
  boostTimer: number;
  stumbleTimer: number;
  vaultTimer: number;
  rolling: boolean;
  rollAngle: number;
  rollGlow: number;
  squashX: number;
  squashY: number;
  blinkTimer: number;
  blinkPhase: number;
  finishTime: number | null;
  aiSpeedJitter: number;
  aiPhase: number;
  trailCd: number;
}

export const game13MarioRun: ArcadeGameModule = {
  meta: {
    id: 'mario-run-race',
    title: 'Mario Run Race',
    subtitle: 'Mobile-Style Auto-Run · Zero Drops',
    genre: 'Race',
    players: '1–4 Players',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 4,
    description:
      'Tap anywhere to jump and double-flip as Mario, Luigi, Toad & Peach auto-run horizontally across snowy & rainbow tracks with zero falling pits!',
    controlsSummary: ['Auto-Run ON', 'Tap / Space to Jump', 'Double-Tap to Flip', '1–4P Camera Jump'],
    accentColor: 'rose',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    const rootEl = document.createElement('div');
    rootEl.className = 'relative h-full w-full overflow-hidden bg-slate-950 select-none touch-manipulation';
    container.innerHTML = '';
    container.appendChild(rootEl);

    const canvas = document.createElement('canvas');
    canvas.className = 'block h-full w-full';
    rootEl.appendChild(canvas);

    const hudMount = document.createElement('div');
    hudMount.className = 'pointer-events-none absolute inset-0';
    rootEl.appendChild(hudMount);
    const hudRoot: Root = createRoot(hudMount);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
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
      const env = new RoomEnvironment();
      envTarget = pmrem.fromScene(env, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.72;
      env.dispose();
    } catch {
      envTarget = null;
    }

    const camera = new THREE.PerspectiveCamera(44, (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720), 0.2, 320);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.98);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sun.position.set(16, 32, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -35;
    sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -28;
    scene.add(sun);
    scene.add(sun.target);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rim.position.set(-14, 16, -18);
    scene.add(rim);

    const sfx = new SoundEffects();
    sfx.setEnabled(callbacks.soundEnabled);

    const marioEmblem = makeEmblemTex('M', '#ef4444');
    const luigiEmblem = makeEmblemTex('L', '#16a34a');
    const toadTex = makeToadSpotTex();
    const checkerTex = makeCheckerTex();
    const bannerTexA = makeBannerTex('HAPPY BIRTHDAY AARAV', '#dc2626', '#ffffff');
    const bannerTexB = makeBannerTex('4 YEARS! GO MARIO!', '#2563eb', '#fef08a');
    const fabricBump = makeCanvasTex(64, 64, (ctx) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 2) {
        for (let x = 0; x < 64; x += 2) {
          ctx.fillStyle = ((x + y) >> 1) & 1 ? '#949494' : '#6c6c6c';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    });
    fabricBump.repeat.set(3, 3);

    // Shared geometries
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.24);
    heartShape.bezierCurveTo(0.06, -0.18, 0.3, 0.02, 0.3, 0.18);
    heartShape.bezierCurveTo(0.3, 0.34, 0.12, 0.38, 0, 0.22);
    heartShape.bezierCurveTo(-0.12, 0.38, -0.3, 0.34, -0.3, 0.18);
    heartShape.bezierCurveTo(-0.3, 0.02, -0.06, -0.18, 0, -0.24);
    const sharedHeartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 1 });
    sharedHeartGeo.center();
    sharedHeartGeo.userData.shared = true;

    const sharedCoinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 14);
    sharedCoinGeo.rotateX(Math.PI / 2);
    sharedCoinGeo.userData.shared = true;

    const sharedPuffGeo = new THREE.SphereGeometry(0.16, 8, 6);
    sharedPuffGeo.userData.shared = true;

    const worldGroup = new THREE.Group();
    const entityGroup = new THREE.Group();
    scene.add(worldGroup, entityGroup);

    let phase: MarioRunPhase = 'title';
    let controlMode: ControlMode = callbacks.controlMode;
    let playerCount: 1 | 2 | 3 | 4 = 1;
    let leadChar: MarioCharacterId = 'mario';
    let trackIndex = 0;
    let countdownTimer = 0;
    let lastBeep = 4;
    let elapsedTime = 0;
    let totalCoins = 0;
    let totalHearts = 0;
    let banner: string | null = null;
    let bannerTimer = 0;

    interface TrackCoin { mesh: THREE.Mesh; x: number; y: number; collected: boolean }
    interface TrackHeart { mesh: THREE.Mesh; x: number; y: number; collected: boolean; phase: number }
    interface TrackObstacle { mesh: THREE.Object3D; x: number; h: number; r: number; kind: 'pipe' | 'hurdle' | 'spring' | 'boost'; triggeredBy: Set<number> }
    interface TrackShroom { mesh: THREE.Group; x: number; minX: number; maxX: number; vx: number; bumped: Set<number> }
    interface Particle { mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number; maxLife: number }
    interface PlaneFlyer { grp: THREE.Group; speed: number; baseY: number }

    let trackCoins: TrackCoin[] = [];
    let trackHearts: TrackHeart[] = [];
    let obstacles: TrackObstacle[] = [];
    let shrooms: TrackShroom[] = [];
    let particles: Particle[] = [];
    let planes: PlaneFlyer[] = [];
    let snowPoints: THREE.Points | null = null;
    let racers: Racer[] = [];

    const keys = new Set<string>();
    let touchJumpHeld = false;
    const motionJumpHeld: [boolean, boolean, boolean, boolean] = [false, false, false, false];

    const getOrderedChars = (lead: MarioCharacterId): MarioCharacterId[] => {
      const base: MarioCharacterId[] = ['mario', 'luigi', 'toad', 'peach'];
      return [lead, ...base.filter((c) => c !== lead)];
    };

    const spawnPuff = (x: number, y: number, z: number, color: number, count = 4, speed = 2.6, scale = 0.85) => {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(
          sharedPuffGeo,
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78, depthWrite: false })
        );
        m.scale.setScalar(scale * (0.7 + Math.random() * 0.55));
        m.position.set(x + (Math.random() - 0.5) * 0.25, y, z + (Math.random() - 0.5) * 0.25);
        entityGroup.add(m);
        particles.push({
          mesh: m,
          vx: (Math.random() - 0.6) * speed,
          vy: 0.8 + Math.random() * speed * 0.7,
          vz: (Math.random() - 0.5) * 0.9,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.22,
        });
      }
    };

    const clearGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const c = grp.children[0];
        grp.remove(c);
        disposeObj(c);
      }
    };

    const buildWorld = () => {
      clearGroup(worldGroup);
      clearGroup(entityGroup);
      trackCoins = [];
      trackHearts = [];
      obstacles = [];
      shrooms = [];
      particles = [];
      planes = [];
      snowPoints = null;

      const pal = TRACK_PALETTES[trackIndex] ?? TRACK_PALETTES[0];
      scene.background = new THREE.Color(pal.skyBottom);
      scene.fog = new THREE.Fog(pal.fog, 52, 165);

      // Continuous zero-drop solid track slab from x=-20 to x=TRACK_LENGTH+50!
      const slabLen = TRACK_LENGTH + 70;
      const groundTop = new THREE.Mesh(
        new THREE.BoxGeometry(slabLen, 0.55, 11.5),
        new THREE.MeshStandardMaterial({ color: pal.groundTop, roughness: pal.snowy ? 0.48 : 0.72 })
      );
      groundTop.position.set(TRACK_LENGTH * 0.5 + 10, -0.275, 0);
      groundTop.receiveShadow = true;
      worldGroup.add(groundTop);

      const groundSub = new THREE.Mesh(
        new THREE.BoxGeometry(slabLen, 6.0, 10.6),
        new THREE.MeshStandardMaterial({ color: pal.groundSide, roughness: 0.88 })
      );
      groundSub.position.set(TRACK_LENGTH * 0.5 + 10, -3.55, 0);
      worldGroup.add(groundSub);

      // Racing lane stripes
      const stripeMat = new THREE.MeshBasicMaterial({ color: pal.stripe, transparent: true, opacity: 0.55 });
      for (const lz of [-1.6, 1.6]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LENGTH + 18, 0.04, 0.14), stripeMat);
        strip.position.set(TRACK_LENGTH * 0.5, 0.015, lz);
        worldGroup.add(strip);
      }

      // Cheerful background rolling hills
      const hillMat1 = new THREE.MeshStandardMaterial({ color: pal.hill1, roughness: 0.85 });
      const hillMat2 = new THREE.MeshStandardMaterial({ color: pal.hill2, roughness: 0.85 });
      for (let hx = 4; hx < TRACK_LENGTH + 30; hx += 18) {
        const h1 = new THREE.Mesh(new THREE.SphereGeometry(7 + (hx % 4), 16, 12), hillMat1);
        h1.scale.set(1.5, 0.72, 0.65);
        h1.position.set(hx, -0.6, -15 - (hx % 3) * 2);
        worldGroup.add(h1);

        const h2 = new THREE.Mesh(new THREE.SphereGeometry(5 + (hx % 3), 14, 10), hillMat2);
        h2.scale.set(1.3, 0.85, 0.7);
        h2.position.set(hx + 8, -0.4, -10.5);
        worldGroup.add(h2);
      }

      // Decorated trees along the back edge
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
      const pineMat = new THREE.MeshStandardMaterial({ color: pal.snowy ? 0x15803d : 0x16a34a, roughness: 0.8 });
      const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
      for (let tx = 8; tx < TRACK_LENGTH + 12; tx += 11) {
        const tree = new THREE.Group();
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.8, 8), trunkMat);
        tr.position.y = 0.4;
        tree.add(tr);
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.5, 8), pineMat);
        c1.position.y = 1.4;
        tree.add(c1);
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.2, 8), pineMat);
        c2.position.y = 2.3;
        tree.add(c2);
        if (pal.snowy) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.55, 8), snowCapMat);
          cap.position.y = 2.7;
          tree.add(cap);
        }
        tree.position.set(tx, 0, -5.2 - (tx % 2) * 1.4);
        tree.scale.setScalar(0.9 + (tx % 3) * 0.22);
        worldGroup.add(tree);
      }

      // Overhead Birthday Banner Airplanes!
      const makePlane = (tex: THREE.CanvasTexture, x: number, y: number, z: number, speed: number) => {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.25, 6, 10), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
        body.rotation.z = Math.PI / 2;
        grp.add(body);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.75), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
        grp.add(wing);
        const bnr = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
        bnr.position.set(-4.0, 0, 0);
        grp.add(bnr);
        grp.position.set(x, y, z);
        worldGroup.add(grp);
        planes.push({ grp, speed, baseY: y });
      };
      makePlane(bannerTexA, 18, 4.9, -10.5, 3.6);
      makePlane(bannerTexB, 82, 5.5, -12.0, 4.1);

      // Gentle Falling Snow on snowy tracks
      if (pal.snowy) {
        const count = 260;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          pos[i * 3] = (Math.random() - 0.1) * (TRACK_LENGTH + 40);
          pos[i * 3 + 1] = Math.random() * 9.5;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        snowPoints = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.24, transparent: true, opacity: 0.82 }));
        worldGroup.add(snowPoints);
      }

      // Start & Checkered Finish Gates + Royal Castle!
      const startArch = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 6.2), new THREE.MeshBasicMaterial({ map: checkerTex }));
      startArch.position.set(1.5, 2.6, 0);
      worldGroup.add(startArch);

      const finishMat = new THREE.MeshBasicMaterial({ map: checkerTex });
      const postGeo = new THREE.CylinderGeometry(0.22, 0.26, 6.6, 12);
      const postMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.22 });
      const fp1 = new THREE.Mesh(postGeo, postMat);
      fp1.position.set(TRACK_LENGTH, 3.3, -3.2);
      const fp2 = new THREE.Mesh(postGeo, postMat);
      fp2.position.set(TRACK_LENGTH, 3.3, 3.2);
      const bannerTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 6.8), finishMat);
      bannerTop.position.set(TRACK_LENGTH, 6.1, 0);
      worldGroup.add(fp1, fp2, bannerTop);

      const castle = new THREE.Mesh(new THREE.BoxGeometry(5.5, 7.2, 5.5), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }));
      castle.position.set(TRACK_LENGTH + 9, 3.6, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
      roof.position.set(TRACK_LENGTH + 9, 8.9, 0);
      worldGroup.add(castle, roof);

      // Obstacles, Boost Pads, Springs, Coins & Hearts (friendly spacing, zero pits!)
      const coinMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.48, metalness: 0.72, roughness: 0.2 });
      const pipeMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.32 });
      const pipeLipMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.28 });
      const boostMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

      const addCoin = (x: number, y: number) => {
        const cm = new THREE.Mesh(sharedCoinGeo, coinMat);
        cm.position.set(x, y, 0);
        entityGroup.add(cm);
        trackCoins.push({ mesh: cm, x, y, collected: false });
      };
      const addHeart = (x: number, y: number, idx: number) => {
        const hm = new THREE.Mesh(sharedHeartGeo, new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.6, roughness: 0.22 }));
        hm.scale.setScalar(1.02);
        hm.position.set(x, y, 0);
        entityGroup.add(hm);
        trackHearts.push({ mesh: hm, x, y, collected: false, phase: idx * 0.7 });
      };

      for (let x = 18; x < TRACK_LENGTH - 12; x += 14) {
        const pat = Math.floor(x / 14) % 5;
        if (pat === 0) {
          // Low Warp Pipe (auto-vaultable!) + inviting coin arc overhead
          const pg = new THREE.Group();
          const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 1.45, 16), pipeMat);
          pBody.position.y = 0.725;
          pBody.castShadow = true;
          const pLip = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.34, 16), pipeLipMat);
          pLip.position.y = 1.42;
          pg.add(pBody, pLip);
          pg.position.set(x, 0, 0);
          entityGroup.add(pg);
          obstacles.push({ mesh: pg, x, h: 1.55, r: 0.8, kind: 'pipe', triggeredBy: new Set() });
          for (let c = -2; c <= 2; c++) addCoin(x + c * 1.15, 2.35 + (2 - Math.abs(c)) * 0.48);
        } else if (pat === 1) {
          // Golden Speed Boost Pad!
          const bg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 4.4), boostMat);
          bg.position.set(x, 0.04, 0);
          entityGroup.add(bg);
          obstacles.push({ mesh: bg, x, h: 0.2, r: 1.35, kind: 'boost', triggeredBy: new Set() });
          for (let c = 0; c < 4; c++) addCoin(x + 2.2 + c * 1.4, 1.85);
          addHeart(x + 8.5, 2.45, x);
        } else if (pat === 2) {
          // Festive Candy-Cane Hurdle (auto-vaultable!)
          const hg = new THREE.Group();
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 4.6), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.38 }));
          bar.position.y = 0.55;
          const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 4.8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32 }));
          topBar.position.y = 1.15;
          hg.add(bar, topBar);
          hg.position.set(x, 0, 0);
          entityGroup.add(hg);
          obstacles.push({ mesh: hg, x, h: 1.25, r: 0.55, kind: 'hurdle', triggeredBy: new Set() });
          for (let c = -1; c <= 1; c++) addCoin(x + c * 1.2, 2.65);
        } else if (pat === 3) {
          // Bouncy Spring Pad (big Contra rolling air jump!)
          const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.45, 16), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.35 }));
          sg.position.set(x, 0.22, 0);
          entityGroup.add(sg);
          obstacles.push({ mesh: sg, x, h: 0.5, r: 1.0, kind: 'spring', triggeredBy: new Set() });
          for (let c = 0; c < 5; c++) addCoin(x + 1.8 + c * 1.35, 2.9 + Math.sin((c / 4) * Math.PI) * 1.6);
          addHeart(x + 4.5, 4.9, x);
        } else {
          // Friendly bouncing shroom + coin line above head
          const eg = new THREE.Group();
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 }));
          cap.scale.set(1.1, 0.82, 1.0);
          cap.position.y = 0.42;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0xfde68a }));
          stem.position.y = 0.16;
          eg.add(cap, stem);
          eg.position.set(x, 0, 0);
          entityGroup.add(eg);
          shrooms.push({ mesh: eg, x, minX: x - 2.6, maxX: x + 2.6, vx: 1.8, bumped: new Set() });
          for (let c = -2; c <= 2; c++) addCoin(x + c * 1.15, 1.85);
        }
      }

      // Build all 4 racers in tidy horizontal lanes
      const order = getOrderedChars(leadChar);
      racers = order.map((charId, idx) => {
        const slot = idx as 0 | 1 | 2 | 3;
        const rig = createRunnerRig(charId, marioEmblem, luigiEmblem, toadTex, fabricBump);
        const laneZ = (idx - 1.5) * 0.92;
        rig.root.position.set(1.0, 0, laneZ);
        rig.root.rotation.y = Math.PI * 0.5;
        rig.root.scale.setScalar(0.86);
        entityGroup.add(rig.root);
        return {
          slot,
          charId,
          rig,
          isHuman: idx < playerCount,
          laneZ,
          x: 1.0 - idx * 0.35,
          y: 0,
          vy: 0,
          grounded: true,
          jumpsLeft: 2,
          jumpHeld: false,
          prevJumpHeld: false,
          coyote: 0.14,
          stride: idx * 1.1,
          boostTimer: 0,
          stumbleTimer: 0,
          vaultTimer: 0,
          rolling: false,
          rollAngle: 0,
          rollGlow: 0,
          squashX: 1,
          squashY: 1,
          blinkTimer: 1.8 + idx * 0.7,
          blinkPhase: 0,
          finishTime: null,
          aiSpeedJitter: 0.92 + idx * 0.04,
          aiPhase: idx * 1.7,
          trailCd: 0,
        };
      });
    };

    const getStandings = (): MarioRunStanding[] => {
      const sorted = [...racers].sort((a, b) => {
        if (a.finishTime !== null && b.finishTime !== null) return a.finishTime - b.finishTime;
        if (a.finishTime !== null) return -1;
        if (b.finishTime !== null) return 1;
        return b.x - a.x;
      });
      const placeMap = new Map<number, number>();
      sorted.forEach((r, idx) => placeMap.set(r.slot, idx + 1));
      return racers.map((r) => ({
        slot: r.slot,
        charId: r.charId,
        label: CHAR_PALS[r.charId].label,
        isHuman: r.isHuman,
        progress: Math.max(0, Math.min(1, r.x / TRACK_LENGTH)),
        place: placeMap.get(r.slot) ?? 1,
        finishTime: r.finishTime,
        colorHex: CHAR_PALS[r.charId].hexStr,
      }));
    };

    const pushHud = () => {
      const standings = getStandings();
      const lead = standings.find((s) => s.slot === 0);
      const winner = standings.find((s) => s.place === 1);
      const hudState: MarioRunHudState = {
        phase,
        playerCount,
        leadChar,
        trackIndex,
        countdownVal: Math.max(0, Math.ceil(countdownTimer)),
        elapsedTime,
        coins: totalCoins,
        hearts: totalHearts,
        leadPlace: lead?.place ?? 1,
        leadBoosting: (racers[0]?.boostTimer ?? 0) > 0,
        controlMode,
        standings,
        winnerLabel: winner ? `${winner.label.toUpperCase()} WINS!` : 'RACE FINISHED!',
        banner,
      };
      hudRoot.render(
        React.createElement(MarioRunHudOverlay, {
          state: hudState,
          onStartRace: startRace,
          onRestartRace: startRace,
          onNextTrack: () => {
            trackIndex = (trackIndex + 1) % MARIO_RUN_TRACKS.length;
            startRace();
          },
          onSelectTrack: (idx: number) => {
            trackIndex = idx;
            buildWorld();
            pushHud();
          },
          onSelectPlayerCount: (cnt: 1 | 2 | 3 | 4) => {
            playerCount = cnt;
            callbacks.onCameraPosesChange?.(cnt);
            buildWorld();
            pushHud();
          },
          onSelectLeadChar: (ch: MarioCharacterId) => {
            leadChar = ch;
            buildWorld();
            pushHud();
          },
          onTouchJump: (pressed: boolean) => {
            touchJumpHeld = pressed;
          },
          onOpenTraining: callbacks.onOpenTraining,
          onBackToSetup: () => {
            phase = 'title';
            buildWorld();
            pushHud();
          },
        })
      );
    };

    const startRace = () => {
      sfx.unlock();
      totalCoins = 0;
      totalHearts = 0;
      elapsedTime = 0;
      countdownTimer = 2.6;
      lastBeep = 4;
      banner = null;
      bannerTimer = 0;
      phase = 'countdown';
      buildWorld();
      pushHud();
    };

    buildWorld();
    callbacks.onCameraPosesChange?.(playerCount);
    pushHud();

    // Tap / Click anywhere on canvas jumps P1 immediately (true Mobile Mario style!)
    const onCanvasDown = (e: PointerEvent) => {
      if (phase === 'racing') {
        e.preventDefault();
        touchJumpHeld = true;
      }
    };
    const onCanvasUp = () => {
      touchJumpHeld = false;
    };
    canvas.addEventListener('pointerdown', onCanvasDown);
    window.addEventListener('pointerup', onCanvasUp);
    window.addEventListener('pointercancel', onCanvasUp);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.code)) {
        if (phase === 'racing' || phase === 'countdown') e.preventDefault();
      }
      keys.add(e.code);
      if (phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        startRace();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const triggerJump = (r: Racer, isDouble: boolean, strength = 15.2) => {
      r.vy = strength;
      r.grounded = false;
      r.coyote = 0;
      r.squashX = 0.8;
      r.squashY = 1.3;
      if (isDouble) {
        r.rolling = true;
        r.rollAngle = 0;
        spawnPuff(r.x, r.y + 0.5, r.laneZ, CHAR_PALS[r.charId].dotHex, 5, 2.8, 0.78);
      } else {
        r.rolling = false;
        spawnPuff(r.x, 0.08, r.laneZ, 0xf8fafc, 4, 2.4, 0.82);
      }
      if (r.isHuman) sfx.playJump();
    };

    let rafId = 0;
    let lastTs = performance.now();
    let timeSec = 0;
    let hudTick = 0;

    const tick = (ts: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      timeSec += dt;

      // Overhead birthday airplanes
      for (const pl of planes) {
        pl.grp.position.x += pl.speed * dt;
        pl.grp.position.y = pl.baseY + Math.sin(timeSec * 1.4 + pl.speed) * 0.45;
        if (pl.grp.position.x > TRACK_LENGTH + 35) pl.grp.position.x = -18;
      }

      // Snowfall drift
      if (snowPoints) {
        const attr = snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let sy = attr.getY(i) - 2.1 * dt;
          if (sy < 0) sy = 9.5;
          attr.setY(i, sy);
        }
        attr.needsUpdate = true;
      }

      // Coin / heart animations
      for (const c of trackCoins) {
        if (c.collected) continue;
        c.mesh.rotation.z += 4.2 * dt;
        c.mesh.position.y = c.y + Math.sin(timeSec * 4.0 + c.x * 0.4) * 0.09;
      }
      for (const h of trackHearts) {
        if (h.collected) continue;
        h.mesh.rotation.y += 2.6 * dt;
        h.mesh.position.y = h.y + Math.sin(timeSec * 3.2 + h.phase) * 0.16;
      }

      // Friendly shroom patrol
      for (const sh of shrooms) {
        sh.x += sh.vx * dt;
        if (sh.x < sh.minX || sh.x > sh.maxX) sh.vx *= -1;
        sh.mesh.position.x = sh.x;
      }

      if (phase === 'countdown') {
        countdownTimer -= dt;
        const sec = Math.ceil(countdownTimer);
        if (sec < lastBeep && sec >= 0) {
          lastBeep = sec;
          if (sec === 0) sfx.playPowerUp();
          else sfx.playLumPickup(1);
          pushHud();
        }
        if (countdownTimer <= 0) {
          phase = 'racing';
          pushHud();
        }
      } else if (phase === 'racing') {
        elapsedTime += dt;
        if (bannerTimer > 0) {
          bannerTimer -= dt;
          if (bannerTimer <= 0) banner = null;
        }

        const p0x = racers[0]?.x ?? 0;

        for (const r of racers) {
          // Read Jump Input (Touch/Click/Keys/Camera for humans; smart cozy AI for bots!)
          let wantJump = false;
          if (r.isHuman) {
            if (r.slot === 0) {
              wantJump = touchJumpHeld || keys.has('Space') || keys.has('KeyW') || keys.has('KeyF') || (playerCount === 1 && keys.has('ArrowUp'));
            } else if (r.slot === 1) {
              wantJump = keys.has('ArrowUp') || keys.has('Enter');
            } else if (r.slot === 2) {
              wantJump = keys.has('KeyT');
            } else {
              wantJump = keys.has('KeyI') || keys.has('Numpad8');
            }
            if (controlMode === 'camera' && motionJumpHeld[r.slot]) wantJump = true;
          } else {
            // Simple joyful AI: hops near pipes, hurdles, and shrooms!
            const nearDanger =
              obstacles.some((o) => (o.kind === 'pipe' || o.kind === 'hurdle') && o.x > r.x + 0.4 && o.x < r.x + 2.8) ||
              shrooms.some((sh) => sh.x > r.x + 0.4 && sh.x < r.x + 2.4);
            wantJump = nearDanger && r.grounded && Math.random() < 0.16;
          }

          const jumpEdge = wantJump && !r.prevJumpHeld;
          r.prevJumpHeld = wantJump;
          r.jumpHeld = wantJump;

          if (r.grounded) {
            r.coyote = 0.14;
            r.jumpsLeft = 2;
          } else {
            r.coyote = Math.max(0, r.coyote - dt);
          }

          if (r.vaultTimer > 0) r.vaultTimer = Math.max(0, r.vaultTimer - dt);
          if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);
          if (r.stumbleTimer > 0) r.stumbleTimer = Math.max(0, r.stumbleTimer - dt);

          if (jumpEdge) {
            if (r.coyote > 0) {
              triggerJump(r, false, 13.2);
              r.jumpsLeft = 1;
            } else if (r.jumpsLeft > 0) {
              triggerJump(r, true, 12.6);
              r.jumpsLeft = 0;
            }
          }

          // Variable jump height (short tap = quick hop, hold = floatier arc!)
          if (!wantJump && r.vy > 5.2) r.vy = Math.max(5.2, r.vy - 30.0 * dt);

          // Auto-run horizontal speed (calm kid-friendly pace!)
          let speed = 6.8;
          if (!r.isHuman) {
            const catchup = Math.max(-0.8, Math.min(1.0, (p0x - r.x) * 0.08));
            speed = 6.4 * r.aiSpeedJitter + Math.sin(timeSec * 0.9 + r.aiPhase) * 0.45 + catchup;
          }
          if (r.boostTimer > 0) speed += 2.8;
          if (r.stumbleTimer > 0) speed *= 0.65;
          if (r.finishTime !== null) speed *= 0.45;

          r.x += speed * dt;
          r.stride += speed * dt * 2.25;

          // Gravity & Solid Zero-Drop Floor
          r.vy -= GRAVITY * dt;
          r.y += r.vy * dt;
          if (r.y <= 0) {
            if (!r.grounded) {
              r.squashX = 1.28;
              r.squashY = 0.74;
              r.rolling = false;
              r.rollAngle = 0;
              spawnPuff(r.x, 0.06, r.laneZ, 0xf8fafc, 5, 2.6, 0.8);
            }
            r.y = 0;
            r.vy = 0;
            r.grounded = true;
          }

          // Obstacles: auto-vault over low pipes & hurdles, boost on pads, flip on springs!
          for (const ob of obstacles) {
            if (Math.abs(r.x - ob.x) < ob.r) {
              if (ob.kind === 'boost' && r.y < 0.7 && !ob.triggeredBy.has(r.slot)) {
                ob.triggeredBy.add(r.slot);
                r.boostTimer = 1.8;
                r.squashX = 0.82;
                r.squashY = 1.24;
                spawnPuff(r.x, 0.2, r.laneZ, 0xfacc15, 7, 3.8, 0.85);
                if (r.isHuman) {
                  sfx.playPowerUp();
                  banner = 'SPEED BOOST!';
                  bannerTimer = 1.0;
                }
              } else if (ob.kind === 'spring' && r.y < 1.1 && !ob.triggeredBy.has(r.slot)) {
                ob.triggeredBy.add(r.slot);
                r.vy = 15.8;
                r.grounded = false;
                r.rolling = true;
                r.rollAngle = 0;
                r.jumpsLeft = 1;
                r.squashX = 0.74;
                r.squashY = 1.38;
                spawnPuff(r.x, 0.35, r.laneZ, 0xf9a8d4, 7, 3.4, 0.9);
                if (r.isHuman) sfx.playMushroomBounce();
              } else if ((ob.kind === 'pipe' || ob.kind === 'hurdle') && r.y < ob.h - 0.12 && !ob.triggeredBy.has(r.slot)) {
                ob.triggeredBy.add(r.slot);
                // Smooth Mario Run automatic parkour vault right over the obstacle!
                r.vy = Math.max(r.vy, ob.kind === 'pipe' ? 10.8 : 9.8);
                r.grounded = false;
                r.vaultTimer = 0.28;
                r.rolling = false;
                r.squashX = 0.84;
                r.squashY = 1.22;
                spawnPuff(r.x, ob.h * 0.85, r.laneZ, 0xf8fafc, 4, 2.2, 0.75);
                if (r.isHuman) sfx.playJump();
              }
            }
          }

          // Friendly shroom bumps (gentle giggle slow-down, never kills!)
          for (const sh of shrooms) {
            if (Math.abs(r.x - sh.x) < 0.72 && r.y < 0.85 && !sh.bumped.has(r.slot)) {
              sh.bumped.add(r.slot);
              if (r.vy < -1.0) {
                r.vy = 11.5;
                r.rolling = true;
                spawnPuff(sh.x, 0.45, r.laneZ, 0xfef08a, 5, 2.8, 0.8);
                if (r.isHuman) sfx.playEnemyHit(false);
              } else {
                r.stumbleTimer = 0.55;
                r.vy = 7.2;
                r.grounded = false;
                spawnPuff(r.x, 0.55, r.laneZ, 0xffffff, 5, 2.5, 0.8);
                if (r.isHuman) sfx.playHurt();
              }
            }
          }

          // Coin & Heart pickups
          if (r.isHuman) {
            for (const c of trackCoins) {
              if (!c.collected && Math.hypot(c.x - r.x, c.y - (r.y + 0.65)) < 1.15) {
                c.collected = true;
                c.mesh.visible = false;
                totalCoins += 1;
                sfx.playLumPickup(totalCoins);
              }
            }
            for (const h of trackHearts) {
              if (!h.collected && Math.hypot(h.x - r.x, h.y - (r.y + 0.7)) < 1.25) {
                h.collected = true;
                h.mesh.visible = false;
                totalHearts += 1;
                r.boostTimer = Math.max(r.boostTimer, 1.0);
                sfx.playHeartCollect();
                spawnPuff(h.x, h.y, 0, 0xf472b6, 6, 3.0, 0.85);
              }
            }
          }

          // Roll / boost trail puffs
          if (r.rolling || r.boostTimer > 0) {
            r.trailCd -= dt;
            if (r.trailCd <= 0) {
              r.trailCd = 0.05;
              spawnPuff(r.x - 0.25, r.y + 0.55, r.laneZ, r.boostTimer > 0 ? 0xfacc15 : CHAR_PALS[r.charId].dotHex, 1, 1.0, 0.62);
            }
          }

          // Finish line check!
          if (r.finishTime === null && r.x >= TRACK_LENGTH) {
            r.finishTime = elapsedTime;
            spawnPuff(TRACK_LENGTH, 2.2, r.laneZ, 0xfacc15, 14, 4.8, 1.1);
            if (r.slot === 0 || (r.isHuman && phase === 'racing')) {
              sfx.playVictory();
              if (r.slot === 0) {
                phase = 'finished';
                pushHud();
              }
            }
          }
        }
      }

      // Animate particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        pt.vy -= 5.0 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.multiplyScalar(1 + dt * 1.1);
        const mat = pt.mesh.material;
        if (mat instanceof THREE.MeshBasicMaterial) {
          mat.opacity = Math.max(0, (1 - pt.life / pt.maxLife) * 0.75);
        }
        if (pt.life >= pt.maxLife) {
          entityGroup.remove(pt.mesh);
          if (pt.mesh.material instanceof THREE.Material) pt.mesh.material.dispose();
          particles.splice(i, 1);
        }
      }

      // Animate Pixar runners
      for (const r of racers) {
        const sr = Math.min(1, dt * 13);
        r.squashX += (1 - r.squashX) * sr;
        r.squashY += (1 - r.squashY) * sr;
        const sc = 0.86;
        r.rig.root.position.set(r.x, r.y, r.laneZ);
        r.rig.root.scale.set(sc * CHAR_PALS[r.charId].scaleX * r.squashX, sc * CHAR_PALS[r.charId].scaleY * r.squashY, sc * r.squashX);
        r.rig.shadow.position.y = -r.y + 0.025;
        r.rig.shadow.scale.setScalar(Math.max(0.42, 1 - r.y * 0.1));

        r.blinkTimer -= dt;
        if (r.blinkTimer <= 0) {
          r.blinkPhase = 0.15;
          r.blinkTimer = 2.4 + Math.random() * 2.5;
        }
        if (r.blinkPhase > 0) r.blinkPhase = Math.max(0, r.blinkPhase - dt);
        const blink = r.blinkPhase > 0 ? Math.sin((r.blinkPhase / 0.15) * Math.PI) : 0;
        const lidRot = r.rolling ? -0.52 : -Math.PI * 0.58 + blink * Math.PI * 0.48;
        if (r.rig.lLid) r.rig.lLid.rotation.x = lidRot;
        if (r.rig.rLid) r.rig.rLid.rotation.x = lidRot;

        const targetGlow = r.rolling ? 1 : 0;
        r.rollGlow += (targetGlow - r.rollGlow) * Math.min(1, dt * 14);
        r.rig.spinRing.visible = r.rollGlow > 0.04;
        if (r.rig.spinRing.visible) {
          r.rig.spinRing.rotation.x += 18 * dt;
          r.rig.spinArcMat.opacity = r.rollGlow * 0.68;
          r.rig.spinArcMat.color.setHex(r.boostTimer > 0 ? 0xfacc15 : CHAR_PALS[r.charId].dotHex);
        }

        const s = Math.sin(r.stride);
        const c = Math.cos(r.stride);
        r.rig.scarfTail.rotation.x = -0.58 + Math.sin(timeSec * 16 + r.slot) * 0.24;

        if (r.rolling && !r.grounded) {
          r.rollAngle += 16.8 * dt;
          r.rig.spinPivot.rotation.x = r.rollAngle;
          r.rig.spinPivot.position.y = 0.72;
          r.rig.torso.rotation.x = 0.45;
          r.rig.lLeg.rotation.x = -1.5;
          r.rig.rLeg.rotation.x = -1.42;
          r.rig.lKnee.rotation.x = 1.62;
          r.rig.rKnee.rotation.x = 1.58;
          r.rig.lArm.rotation.x = -0.85;
          r.rig.rArm.rotation.x = -0.85;
          r.rig.lForearm.rotation.x = -1.25;
          r.rig.rForearm.rotation.x = -1.25;
        } else if (r.vaultTimer > 0 && !r.grounded) {
          const vt = Math.sin((1 - r.vaultTimer / 0.28) * Math.PI);
          r.rig.spinPivot.rotation.x = 0.3 * vt;
          r.rig.spinPivot.position.y = 0.7;
          r.rig.torso.rotation.x = 0.45 * vt;
          r.rig.rArm.rotation.x = 0.55 * vt;
          r.rig.lArm.rotation.x = -1.3 * vt;
          r.rig.lLeg.rotation.x = -1.22 * vt;
          r.rig.lKnee.rotation.x = 1.35 * vt;
          r.rig.rLeg.rotation.x = -0.45 * vt;
          r.rig.rKnee.rotation.x = 1.0 * vt;
        } else if (r.grounded && phase === 'racing') {
          r.rig.spinPivot.rotation.x = 0;
          r.rig.spinPivot.position.y = 0.68 + Math.abs(c) * 0.095;
          r.rig.torso.rotation.x = r.boostTimer > 0 ? 0.36 : 0.22;
          r.rig.head.rotation.x = -0.14;
          r.rig.lLeg.rotation.x = s * 1.05;
          r.rig.rLeg.rotation.x = -s * 1.05;
          r.rig.lKnee.rotation.x = Math.max(0.08, -s * 1.15 + 0.22);
          r.rig.rKnee.rotation.x = Math.max(0.08, s * 1.15 + 0.22);
          r.rig.lArm.rotation.x = -s * 0.95;
          r.rig.rArm.rotation.x = s * 0.95;
          r.rig.lForearm.rotation.x = -0.95;
          r.rig.rForearm.rotation.x = -0.95;
        } else if (!r.grounded) {
          r.rig.spinPivot.rotation.x *= Math.max(0, 1 - dt * 10);
          r.rig.spinPivot.position.y = 0.68;
          r.rig.torso.rotation.x = r.vy > 0 ? -0.1 : 0.08;
          r.rig.lLeg.rotation.x = -1.0;
          r.rig.rLeg.rotation.x = 0.42;
          r.rig.lKnee.rotation.x = 1.2;
          r.rig.rKnee.rotation.x = 0.35;
          r.rig.rArm.rotation.x = -2.1;
          r.rig.lArm.rotation.x = 0.45;
          r.rig.rForearm.rotation.x = -0.35;
          r.rig.lForearm.rotation.x = -0.55;
        } else {
          r.rig.spinPivot.rotation.x = 0;
          r.rig.spinPivot.position.y = 0.68 + Math.sin(timeSec * 3.5 + r.slot) * 0.025;
          r.rig.torso.rotation.x = 0.04;
          r.rig.lLeg.rotation.x = 0;
          r.rig.rLeg.rotation.x = 0;
          r.rig.lKnee.rotation.x = 0;
          r.rig.rKnee.rotation.x = 0;
          r.rig.lArm.rotation.x = 0;
          r.rig.rArm.rotation.x = 0;
          r.rig.lForearm.rotation.x = -0.25;
          r.rig.rForearm.rotation.x = -0.25;
        }
      }

      // Smooth closer horizontal side camera with reduced sky space
      const leadX = racers[0]?.x ?? 4;
      const targetCamX = Math.max(5.5, Math.min(TRACK_LENGTH + 6, leadX + 5.6));
      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 7.5);
      camera.position.y = 3.0;
      camera.position.z = camera.aspect < 1.05 ? 16.0 : 12.8;
      camera.lookAt(camera.position.x + 1.2, 1.55, 0);
      sun.position.set(camera.position.x + 10, 32, 22);
      sun.target.position.set(camera.position.x, 0, 0);

      renderer.render(scene, camera);

      hudTick += dt;
      if (hudTick >= 0.08 && phase === 'racing') {
        hudTick = 0;
        pushHud();
      }
    };

    rafId = requestAnimationFrame(tick);

    return {
      unmount: () => {
        cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerdown', onCanvasDown);
        window.removeEventListener('pointerup', onCanvasUp);
        window.removeEventListener('pointercancel', onCanvasUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', onResize);
        clearGroup(worldGroup);
        clearGroup(entityGroup);
        sharedHeartGeo.dispose();
        sharedCoinGeo.dispose();
        sharedPuffGeo.dispose();
        marioEmblem.dispose();
        luigiEmblem.dispose();
        toadTex.dispose();
        checkerTex.dispose();
        bannerTexA.dispose();
        bannerTexB.dispose();
        fabricBump.dispose();
        envTarget?.dispose();
        pmrem?.dispose();
        renderer.dispose();
        hudRoot.unmount();
        rootEl.remove();
      },
      setSoundEnabled: (enabled: boolean) => sfx.setEnabled(enabled),
      setControlMode: (mode: ControlMode) => {
        controlMode = mode;
        pushHud();
      },
      applyMotionInput: (frame: MotionInputFrame) => {
        for (let i = 0; i < 4; i++) {
          const p = frame.players[i];
          motionJumpHeld[i] = Boolean(p && p.hasPose && p.jumpHeld);
        }
      },
    };
  },
};
