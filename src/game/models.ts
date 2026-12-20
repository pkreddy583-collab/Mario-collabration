import * as THREE from 'three';
import type { GameMaterials } from './materials';

export interface HeroRig {
  root: THREE.Group;
  visual: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  hairPropeller: THREE.Group;
  hairBladeL: THREE.Mesh;
  hairBladeR: THREE.Mesh;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  rightFistGlow: THREE.Mesh;
  leftFistMetal: THREE.Mesh;
  rightFistMetal: THREE.Mesh;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  leftBootFlame: THREE.Mesh;
  rightBootFlame: THREE.Mesh;
  trailDots: THREE.Mesh[];
  contactShadow: THREE.Mesh;
}

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  leftHand: THREE.Mesh;
  rightHand: THREE.Mesh;
  orbMesh: THREE.Mesh;
  alertRing: THREE.Mesh;
  armorMesh?: THREE.Mesh;
}

export interface CageRig {
  root: THREE.Group;
  cageParts: THREE.Group;
  bars: THREE.Mesh[];
  creature: THREE.Group;
}

export interface LumRig {
  root: THREE.Group;
  orb: THREE.Mesh;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  halo: THREE.Mesh;
}

export interface MushroomRig {
  root: THREE.Group;
  capGroup: THREE.Group;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(10, 22, 18, 0.55)');
  grad.addColorStop(0.6, 'rgba(10, 22, 18, 0.25)');
  grad.addColorStop(1, 'rgba(10, 22, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShoe(toonGradient: THREE.DataTexture): THREE.Group {
  const shoe = new THREE.Group();
  const yellowMat = new THREE.MeshToonMaterial({
    color: 0xfacc15,
    gradientMap: toonGradient,
  });
  const whiteMat = new THREE.MeshToonMaterial({
    color: 0xf8fafc,
    gradientMap: toonGradient,
  });

  // Main upper shoe body
  const bodyGeo = new THREE.SphereGeometry(0.22, 14, 12);
  bodyGeo.scale(0.85, 0.72, 1.38);
  const body = new THREE.Mesh(bodyGeo, yellowMat);
  body.position.set(0, 0.14, 0.06);
  body.castShadow = true;
  shoe.add(body);

  // White chunky sole
  const soleGeo = new THREE.CylinderGeometry(0.19, 0.21, 0.08, 14);
  soleGeo.scale(0.9, 1, 1.4);
  const sole = new THREE.Mesh(soleGeo, whiteMat);
  sole.position.set(0, 0.04, 0.05);
  sole.castShadow = true;
  shoe.add(sole);

  // White toe cap
  const toeGeo = new THREE.SphereGeometry(0.14, 12, 10);
  toeGeo.scale(0.95, 0.65, 1.0);
  const toe = new THREE.Mesh(toeGeo, whiteMat);
  toe.position.set(0, 0.11, 0.24);
  shoe.add(toe);

  // Ankle cuff
  const cuffGeo = new THREE.CylinderGeometry(0.12, 0.13, 0.07, 12);
  const cuff = new THREE.Mesh(cuffGeo, whiteMat);
  cuff.position.set(0, 0.25, -0.04);
  shoe.add(cuff);

  return shoe;
}

function createGlovedHand(toonGradient: THREE.DataTexture): THREE.Group {
  const hand = new THREE.Group();
  const gloveMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    gradientMap: toonGradient,
  });
  const cuffMat = new THREE.MeshToonMaterial({
    color: 0xe2e8f0,
    gradientMap: toonGradient,
  });

  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), gloveMat);
  fist.scale.set(1.0, 0.92, 1.12);
  fist.castShadow = true;
  hand.add(fist);

  const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), gloveMat);
  thumb.position.set(0.12, 0.08, 0.08);
  hand.add(thumb);

  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 14), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, 0, -0.14);
  hand.add(cuff);

  return hand;
}

export function createHeroModel(mats: GameMaterials): HeroRig {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const { toonGradient } = mats;

  // Floating Feet (positioned at y ~ 0.02..0.28)
  const leftFoot = createShoe(toonGradient);
  leftFoot.position.set(-0.24, 0.04, 0);
  visual.add(leftFoot);

  const rightFoot = createShoe(toonGradient);
  rightFoot.position.set(0.24, 0.04, 0);
  visual.add(rightFoot);

  // Hovering Torso (purple hoodie tunic)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.92, 0);
  visual.add(torsoGroup);

  const tunicMat = new THREE.MeshToonMaterial({
    color: 0x6d28d9, // Iconic vibrant Rayman violet-purple
    gradientMap: toonGradient,
  });
  const collarMat = new THREE.MeshToonMaterial({
    color: 0xef4444, // Red-coral scarf/hood collar
    gradientMap: toonGradient,
  });
  const emblemMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
  });

  const torsoGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.56, 16);
  const torsoMesh = new THREE.Mesh(torsoGeo, tunicMat);
  torsoMesh.castShadow = true;
  torsoGroup.add(torsoMesh);

  // Rounded shoulder cap
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), tunicMat);
  shoulderCap.position.y = 0.22;
  shoulderCap.scale.set(1.05, 0.72, 0.95);
  torsoGroup.add(shoulderCap);

  // Iconic chest ring emblem (front +Z)
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 20), emblemMat);
  emblemRing.position.set(0, 0.04, 0.29);
  torsoGroup.add(emblemRing);

  // Scarf / hood rim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 18), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 0.3, -0.02);
  collar.castShadow = true;
  torsoGroup.add(collar);

  // Hood back drape
  const hoodBack = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 12), collarMat);
  hoodBack.rotation.x = -Math.PI * 0.62;
  hoodBack.position.set(0, 0.26, -0.26);
  torsoGroup.add(hoodBack);

  // Head Group (floating slightly above collar)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.64, 0.02);
  torsoGroup.add(headGroup);

  const skinMat = new THREE.MeshToonMaterial({
    color: 0xfdba8c,
    gradientMap: toonGradient,
  });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1e3a8a });
  const hairMat = new THREE.MeshToonMaterial({
    color: 0xfbbf24,
    gradientMap: toonGradient,
  });

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
  headSphere.scale.set(1.04, 0.96, 1.0);
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Expressive prominent cartoon nose (+Z is forward)
  const noseGeo = new THREE.SphereGeometry(0.115, 12, 10);
  noseGeo.scale(0.9, 0.85, 1.35);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, -0.03, 0.28);
  nose.castShadow = true;
  headGroup.add(nose);

  // Eyes
  [-0.09, 0.09].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), eyeWhiteMat);
    eye.scale.set(0.85, 1.25, 0.6);
    eye.position.set(ex, 0.07, 0.22);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), pupilMat);
    pupil.position.set(ex * 0.95, 0.07, 0.255);
    headGroup.add(pupil);
  });

  // Hair Propeller (two golden curved tufts that flare out & spin during helicopter glide!)
  const hairPropeller = new THREE.Group();
  hairPropeller.position.set(0, 0.25, 0);
  headGroup.add(hairPropeller);

  const bladeGeo = new THREE.ConeGeometry(0.1, 0.48, 8);
  bladeGeo.scale(1.2, 1.0, 0.35);
  // Shift base to origin so rotation flares blade outward cleanly
  bladeGeo.translate(0, 0.24, 0);

  const hairBladeL = new THREE.Mesh(bladeGeo, hairMat);
  hairBladeL.rotation.z = 0.65;
  hairBladeL.castShadow = true;
  hairPropeller.add(hairBladeL);

  const hairBladeR = new THREE.Mesh(bladeGeo, hairMat);
  hairBladeR.rotation.z = -0.65;
  hairBladeR.castShadow = true;
  hairPropeller.add(hairBladeR);

  // Floating White Gloved Hands
  const leftHand = createGlovedHand(toonGradient);
  leftHand.position.set(-0.56, 0.95, 0.12);
  visual.add(leftHand);

  const rightHand = createGlovedHand(toonGradient);
  rightHand.position.set(0.56, 0.95, 0.12);
  visual.add(rightHand);

  // Golden charge glow sphere around right fist + Heavy Metal Fist gauntlets
  const metalFistMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.18,
  });
  const leftFistMetal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), metalFistMat);
  leftFistMetal.visible = false;
  leftHand.add(leftFistMetal);

  const rightFistMetal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), metalFistMat);
  rightFistMetal.visible = false;
  rightHand.add(rightFistMetal);

  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.85,
  });
  const leftBootFlame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), flameMat);
  leftBootFlame.rotation.x = -Math.PI / 2;
  leftBootFlame.position.set(0, 0.12, -0.28);
  leftBootFlame.visible = false;
  leftFoot.add(leftBootFlame);

  const rightBootFlame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), flameMat);
  rightBootFlame.rotation.x = -Math.PI / 2;
  rightBootFlame.position.set(0, 0.12, -0.28);
  rightBootFlame.visible = false;
  rightFoot.add(rightBootFlame);

  const rightFistGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 12),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  rightHand.add(rightFistGlow);

  // Telescopic punch energy trail dots
  const trailDots: THREE.Mesh[] = [];
  const trailGeo = new THREE.SphereGeometry(0.075, 8, 8);
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.75,
  });
  for (let i = 0; i < 6; i++) {
    const dot = new THREE.Mesh(trailGeo, trailMat);
    dot.visible = false;
    root.add(dot);
    trailDots.push(dot);
  }

  // Grounding contact shadow
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: makeContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  return {
    root,
    visual,
    torsoGroup,
    headGroup,
    hairPropeller,
    hairBladeL,
    hairBladeR,
    leftHand,
    rightHand,
    rightFistGlow,
    leftFistMetal,
    rightFistMetal,
    leftFoot,
    rightFoot,
    leftBootFlame,
    rightBootFlame,
    trailDots,
    contactShadow,
  };
}

export function createEnemyModel(
  mats: GameMaterials,
  armored = false,
  isBoss = false
): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  if (isBoss) {
    body.scale.setScalar(1.85);
  } else if (armored) {
    body.scale.setScalar(1.18);
  }

  const { toonGradient } = mats;
  const cloakMat = new THREE.MeshToonMaterial({
    color: 0x2e1b46,
    gradientMap: toonGradient,
  });
  const trimMat = new THREE.MeshToonMaterial({
    color: 0x5b21b6,
    gradientMap: toonGradient,
  });
  const hatMat = new THREE.MeshToonMaterial({
    color: 0x1e1433,
    gradientMap: toonGradient,
  });
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff6b2b });

  // Tattered cloak body
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.05, 12), cloakMat);
  cloak.position.y = 0.62;
  cloak.castShadow = true;
  body.add(cloak);

  // Shoulder mantle
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.28, 12), trimMat);
  mantle.position.y = 0.98;
  body.add(mantle);

  // Dark shadowed head under hood
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x0b0714 })
  );
  head.position.set(0, 1.26, 0);
  body.add(head);

  // Glowing angry eyes
  [-0.08, 0.08].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeGlowMat);
    eye.scale.set(1.2, 0.75, 0.6);
    eye.position.set(ex, 1.26, 0.21);
    body.add(eye);
  });

  // Wide crooked Hoodlum hat brim + pointed crown
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.06, 14), hatMat);
  brim.position.set(0, 1.38, 0);
  brim.rotation.x = 0.12;
  brim.castShadow = true;
  body.add(brim);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.62, 12), hatMat);
  cone.position.set(0, 1.68, -0.05);
  cone.rotation.x = -0.2;
  cone.castShadow = true;
  body.add(cone);

  // Floating armored gauntlets
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x3f3f46,
    roughness: 0.4,
    metalness: 0.75,
  });
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), gloveMat);
  leftHand.position.set(-0.46, 0.9, 0.15);
  body.add(leftHand);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), gloveMat);
  rightHand.position.set(0.46, 0.95, 0.25);
  body.add(rightHand);

  // Energy orb held by enemy
  const orbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  orbMesh.position.set(0, 0, 0.18);
  rightHand.add(orbMesh);

  // Telegraph ring when aiming
  const alertRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0,
    })
  );
  alertRing.rotation.x = Math.PI / 2;
  alertRing.position.y = 0.12;
  root.add(alertRing);

  let armorMesh: THREE.Mesh | undefined;
  if (armored || isBoss) {
    const armorMat = new THREE.MeshStandardMaterial({
      color: isBoss ? 0xfbbf24 : 0x94a3b8,
      metalness: 0.88,
      roughness: 0.24,
    });
    armorMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.42, 8), armorMat);
    armorMesh.position.y = 0.88;
    body.add(armorMesh);
  }

  return { root, body, leftHand, rightHand, orbMesh, alertRing, armorMesh };
}

export function createCageModel(mats: GameMaterials, creatureColor: number): CageRig {
  const root = new THREE.Group();
  const cageParts = new THREE.Group();
  root.add(cageParts);

  // Base wooden plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 1.7), mats.woodPlank);
  base.position.y = 0.09;
  base.castShadow = true;
  base.receiveShadow = true;
  cageParts.add(base);

  // Top wooden cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 1.75), mats.woodPlank);
  roof.position.y = 1.85;
  roof.castShadow = true;
  cageParts.add(roof);

  // Iron crown ring + padlock
  const capDome = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.45, 4), mats.ironBand);
  capDome.rotation.y = Math.PI / 4;
  capDome.position.y = 2.15;
  cageParts.add(capDome);

  const lock = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.34, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.85 })
  );
  lock.position.set(0, 0.95, 0.82);
  cageParts.add(lock);

  // Corner posts & slatted wooden bars
  const bars: THREE.Mesh[] = [];
  const barPositions: [number, number][] = [
    [-0.72, -0.72],
    [0.72, -0.72],
    [-0.72, 0.72],
    [0.72, 0.72],
    [-0.26, 0.72],
    [0.26, 0.72],
    [-0.26, -0.72],
    [0.26, -0.72],
    [0.72, -0.26],
    [0.72, 0.26],
    [-0.72, -0.26],
    [-0.72, 0.26],
  ];

  const barGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.65, 8);
  barPositions.forEach(([bx, bz], i) => {
    const mat = i < 4 ? mats.ironBand : mats.woodPlank;
    const bar = new THREE.Mesh(barGeo, mat);
    bar.position.set(bx, 0.98, bz);
    bar.castShadow = true;
    cageParts.add(bar);
    bars.push(bar);
  });

  // Trapped Friendly Creature inside (cute glowing forest Teensie/Electoon)
  const creature = new THREE.Group();
  creature.position.set(0, 0.55, 0);
  root.add(creature);

  const creatureMat = new THREE.MeshToonMaterial({
    color: creatureColor,
    emissive: creatureColor,
    emissiveIntensity: 0.28,
    gradientMap: mats.toonGradient,
  });

  const cBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), creatureMat);
  cBody.scale.set(1, 1.12, 0.95);
  creature.add(cBody);

  // Cute round ears/tufts
  [-0.2, 0.2].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), creatureMat);
    ear.position.set(ex, 0.3, 0);
    creature.add(ear);
  });

  // Big bright eyes
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  [-0.1, 0.1].forEach((ex) => {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), whiteMat);
    ew.position.set(ex, 0.06, 0.27);
    creature.add(ew);

    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), darkMat);
    ep.position.set(ex, 0.06, 0.32);
    creature.add(ep);
  });

  return { root, cageParts, bars, creature };
}

export function createLumModel(mats: GameMaterials): LumRig {
  const root = new THREE.Group();

  const orbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), orbMat);
  root.add(orb);

  // Soft outer glow halo
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  root.add(halo);

  // Translucent fairy wings
  const wingGeo = new THREE.PlaneGeometry(0.36, 0.22);
  wingGeo.translate(0.18, 0, 0);
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.14, 0.08, 0);
  wingL.rotation.y = Math.PI;
  root.add(wingL);

  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.14, 0.08, 0);
  root.add(wingR);

  // Tiny orbiting ring accent
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.02, 6, 20),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.65,
    })
  );
  ring.rotation.x = Math.PI / 3;
  root.add(ring);

  // Keep reference to mats for gradient consistency if needed
  void mats;

  return { root, orb, wingL, wingR, halo };
}

export function createMushroomModel(
  mats: GameMaterials,
  radius: number,
  height: number,
  capColor: number
): MushroomRig {
  const root = new THREE.Group();
  const capGroup = new THREE.Group();
  capGroup.position.y = height * 0.62;
  root.add(capGroup);

  const stemMat = new THREE.MeshToonMaterial({
    color: 0xfef3c7,
    gradientMap: mats.toonGradient,
  });
  const capMat = new THREE.MeshToonMaterial({
    color: capColor,
    gradientMap: mats.toonGradient,
  });
  const spotMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.2,
    gradientMap: mats.toonGradient,
  });

  // Flared ribbed stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.42, height * 0.68, 12),
    stemMat
  );
  stem.position.y = height * 0.34;
  stem.castShadow = true;
  stem.receiveShadow = true;
  root.add(stem);

  // Dome bouncy cap
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capMat
  );
  cap.scale.set(1, 0.55, 1);
  cap.castShadow = true;
  cap.receiveShadow = true;
  capGroup.add(cap);

  // Bioluminescent under-gill ring
  const gillRing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.3, 0.14, 16),
    new THREE.MeshBasicMaterial({ color: 0xfde68a })
  );
  gillRing.position.y = -0.02;
  capGroup.add(gillRing);

  // Decorative spots on cap
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const dist = i === 0 ? 0 : radius * 0.54;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.15, 8, 8), spotMat);
    const sx = Math.cos(angle) * dist;
    const sz = Math.sin(angle) * dist;
    const sy = Math.sqrt(Math.max(0.01, radius * radius - dist * dist)) * 0.52;
    spot.position.set(sx, sy, sz);
    spot.scale.set(1, 0.5, 1);
    capGroup.add(spot);
  }

  return { root, capGroup };
}

export function createTreeModel(mats: GameMaterials, seed = 0): THREE.Group {
  const tree = new THREE.Group();

  // Gnarled trunk + roots
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.58, 3.8, 10),
    mats.bark
  );
  trunk.position.y = 1.9;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Root buttresses
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + seed;
    const rootMesh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.3, 6), mats.bark);
    rootMesh.position.set(Math.cos(a) * 0.45, 0.55, Math.sin(a) * 0.45);
    rootMesh.rotation.z = -Math.cos(a) * 0.5;
    rootMesh.rotation.x = Math.sin(a) * 0.5;
    tree.add(rootMesh);
  }

  // Multi-tiered lush foliage clusters
  const foliageOffsets: [number, number, number, number][] = [
    [0, 4.1, 0, 1.9],
    [-1.1, 3.5, 0.6, 1.35],
    [1.15, 3.6, -0.5, 1.4],
    [0.2, 5.1, 0.1, 1.3],
  ];

  foliageOffsets.forEach(([fx, fy, fz, r], idx) => {
    const mat = mats.canopyColors[(seed + idx) % mats.canopyColors.length];
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.position.set(fx, fy, fz);
    puff.scale.set(1.1, 0.85, 1.1);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  return tree;
}

export function createRuinArch(mats: GameMaterials): THREE.Group {
  const arch = new THREE.Group();

  // Left and right stone columns
  [-2.2, 2.2].forEach((px) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.1), mats.mossyStone);
    plinth.position.set(px, 0.225, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    arch.add(plinth);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.8, 0.8), mats.ruinStone);
    col.position.set(px, 2.15, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    arch.add(col);
  });

  // Carved lintel beam
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 1.15), mats.mossyStone);
  lintel.position.set(0, 4.4, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;
  arch.add(lintel);

  // Glowing cyan rune crystal keystone
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.crystalMat);
  keystone.position.set(0, 4.4, 0.58);
  arch.add(keystone);

  return arch;
}

export function createRuinPillar(mats: GameMaterials): THREE.Group {
  const pillar = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 0.4, 8), mats.mossyStone);
  base.position.y = 0.2;
  base.castShadow = true;
  base.receiveShadow = true;
  pillar.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 2.4, 8), mats.ruinStone);
  shaft.position.y = 1.6;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  pillar.add(shaft);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.crystalMat);
  crystal.position.y = 3.15;
  pillar.add(crystal);

  return pillar;
}

export function createMovingPlatformMesh(
  mats: GameMaterials,
  width: number,
  depth: number,
  thickness: number
): THREE.Group {
  const group = new THREE.Group();

  // Main wooden deck (top surface at y = 0)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, depth), mats.woodPlank);
  deck.position.y = -thickness / 2;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Iron frame bands
  const bandGeo = new THREE.BoxGeometry(width + 0.14, thickness * 0.42, 0.24);
  [-depth * 0.36, depth * 0.36].forEach((bz) => {
    const band = new THREE.Mesh(bandGeo, mats.ironBand);
    band.position.set(0, -thickness * 0.5, bz);
    group.add(band);
  });

  // Glowing corner lantern post
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8), mats.ironBand);
  post.position.set(width * 0.42, 0.45, -depth * 0.42);
  group.add(post);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x38f2e6 })
  );
  lantern.position.set(width * 0.42, 0.95, -depth * 0.42);
  group.add(lantern);

  return group;
}

export function createHeavyCrateModel(mats: GameMaterials, heavy: boolean): THREE.Group {
  const group = new THREE.Group();
  const mat = heavy ? mats.ironBand : mats.woodPlank;
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), mat);
  box.position.y = 0.675;
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  const trimMat = new THREE.MeshStandardMaterial({
    color: heavy ? 0xf59e0b : 0x475569,
    metalness: 0.78,
    roughness: 0.3,
  });
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.2, 1.42), trimMat);
  band.position.y = 0.68;
  group.add(band);

  return group;
}

export function createPowerUpCanModel(kind: string): THREE.Group {
  const group = new THREE.Group();
  const color =
    kind === 'heavy_fist'
      ? 0x94a3b8
      : kind === 'rocket_boots'
      ? 0xf97316
      : kind === 'turbo_copter'
      ? 0x22d3ee
      : 0xe879f9;

  const canMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    metalness: 0.82,
    roughness: 0.2,
  });

  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 14), canMat);
  can.castShadow = true;
  group.add(can);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.9, roughness: 0.15 })
  );
  cap.position.y = 0.38;
  group.add(cap);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.035, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })
  );
  halo.rotation.x = Math.PI / 3;
  group.add(halo);

  return group;
}

export function createWindmillModel(mats: GameMaterials): THREE.Group {
  const group = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 4.2, 8), mats.mossyStone);
  tower.position.y = 2.1;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.1, 8), mats.woodPlank);
  roof.position.y = 4.75;
  group.add(roof);

  const rotor = new THREE.Group();
  rotor.position.set(0, 3.6, 0.85);
  rotor.name = 'windmill-rotor';
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.08), mats.woodPlank);
    arm.position.y = 1.1;
    const pivot = new THREE.Group();
    pivot.rotation.z = (i * Math.PI) / 2;
    pivot.add(arm);
    rotor.add(pivot);
  }
  group.add(rotor);
  return group;
}

export function createGearLandmarkModel(mats: GameMaterials): THREE.Group {
  const group = new THREE.Group();
  const gearMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.85,
    roughness: 0.25,
  });
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.35, 12), gearMat);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.y = 2.1;
  group.add(wheel);

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.4, 0.55), mats.ironBand);
  post.position.y = 1.2;
  group.add(post);

  return group;
}

export function createCrystalClusterModel(mats: GameMaterials): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 - i * 0.1, 0), mats.crystalMat);
    spike.scale.set(0.65, 2.2 - i * 0.3, 0.65);
    spike.position.set((i - 1) * 0.45, 0.9, (i % 2) * 0.3);
    spike.rotation.z = (i - 1) * 0.25;
    group.add(spike);
  }
  return group;
}

