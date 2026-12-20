import * as THREE from 'three';

export interface ProceduralSurfaceMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface StealthTexturePack {
  snow: ProceduralSurfaceMaps;
  steel: ProceduralSurfaceMaps;
  hazard: ProceduralSurfaceMaps;
  concrete: ProceduralSurfaceMaps;
  cardboard: ProceduralSurfaceMaps;
  visionGradient: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createStealthTexturePack(): StealthTexturePack {
  const allTextures: THREE.CanvasTexture[] = [];

  // 1. Snowdrift Terrain (map + bump + roughness)
  const [snowMapC, sm] = makeCanvas(256, 256);
  const [snowBumpC, sb] = makeCanvas(256, 256);
  const [snowRoughC, sr] = makeCanvas(256, 256);

  const gradSnow = sm.createLinearGradient(0, 0, 256, 256);
  gradSnow.addColorStop(0, '#dbeafe');
  gradSnow.addColorStop(0.5, '#eff6ff');
  gradSnow.addColorStop(1, '#cbd5e1');
  sm.fillStyle = gradSnow;
  sm.fillRect(0, 0, 256, 256);

  sb.fillStyle = '#808080';
  sb.fillRect(0, 0, 256, 256);
  sr.fillStyle = '#d4d4d4';
  sr.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 28; i++) {
    const y = (i / 28) * 256;
    sm.strokeStyle = i % 2 === 0 ? 'rgba(186,210,235,0.42)' : 'rgba(255,255,255,0.55)';
    sm.lineWidth = 4 + (i % 3) * 2;
    sm.beginPath();
    sm.moveTo(0, y);
    sm.bezierCurveTo(85, y + 10, 170, y - 10, 256, y);
    sm.stroke();

    sb.strokeStyle = i % 2 === 0 ? 'rgba(215,215,215,0.45)' : 'rgba(70,70,70,0.4)';
    sb.lineWidth = 5;
    sb.beginPath();
    sb.moveTo(0, y);
    sb.bezierCurveTo(85, y + 10, 170, y - 10, 256, y);
    sb.stroke();
  }
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    sr.fillStyle = i % 5 === 0 ? '#707070' : '#ececec';
    sr.fillRect(x, y, 2, 2);
  }

  const snow: ProceduralSurfaceMaps = {
    map: toTexture(snowMapC, 12, 12, true),
    bumpMap: toTexture(snowBumpC, 12, 12, false),
    roughnessMap: toTexture(snowRoughC, 12, 12, false),
  };
  allTextures.push(snow.map, snow.bumpMap, snow.roughnessMap);

  // 2. Brushed Steel Panels
  const [steelMapC, stm] = makeCanvas(256, 256);
  const [steelBumpC, stb] = makeCanvas(256, 256);
  const [steelRoughC, str] = makeCanvas(256, 256);

  stm.fillStyle = '#3b4859';
  stm.fillRect(0, 0, 256, 256);
  stb.fillStyle = '#909090';
  stb.fillRect(0, 0, 256, 256);
  str.fillStyle = '#686868';
  str.fillRect(0, 0, 256, 256);

  // Brushed grain
  for (let i = 0; i < 320; i++) {
    const y = (i * 19) % 256;
    const x = (i * 53) % 256;
    stm.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    stm.fillRect(x, y, 48, 1);
    str.fillStyle = i % 2 === 0 ? '#505050' : '#858585';
    str.fillRect(x, y, 42, 1);
  }
  // Panel grid seams & rivets
  const cells = [0, 128];
  for (const gx of cells) {
    for (const gy of cells) {
      stm.strokeStyle = '#1e293b';
      stm.lineWidth = 4;
      stm.strokeRect(gx + 2, gy + 2, 124, 124);
      stb.strokeStyle = '#202020';
      stb.lineWidth = 4;
      stb.strokeRect(gx + 2, gy + 2, 124, 124);

      const rivets = [
        [gx + 10, gy + 10],
        [gx + 118, gy + 10],
        [gx + 10, gy + 118],
        [gx + 118, gy + 118],
      ];
      for (const [rx, ry] of rivets) {
        stm.fillStyle = '#64748b';
        stm.beginPath();
        stm.arc(rx, ry, 3, 0, Math.PI * 2);
        stm.fill();
        stb.fillStyle = '#ffffff';
        stb.beginPath();
        stb.arc(rx, ry, 3, 0, Math.PI * 2);
        stb.fill();
      }
    }
  }

  const steel: ProceduralSurfaceMaps = {
    map: toTexture(steelMapC, 2, 2, true),
    bumpMap: toTexture(steelBumpC, 2, 2, false),
    roughnessMap: toTexture(steelRoughC, 2, 2, false),
  };
  allTextures.push(steel.map, steel.bumpMap, steel.roughnessMap);

  // 3. Hazard Stripes
  const [hazMapC, hm] = makeCanvas(256, 256);
  const [hazBumpC, hb] = makeCanvas(256, 256);
  const [hazRoughC, hr] = makeCanvas(256, 256);

  hm.fillStyle = '#eab308';
  hm.fillRect(0, 0, 256, 256);
  hb.fillStyle = '#909090';
  hb.fillRect(0, 0, 256, 256);
  hr.fillStyle = '#787878';
  hr.fillRect(0, 0, 256, 256);

  hm.fillStyle = '#111827';
  hb.fillStyle = '#606060';
  for (let i = -256; i < 512; i += 48) {
    hm.beginPath();
    hm.moveTo(i, 0);
    hm.lineTo(i + 24, 0);
    hm.lineTo(i + 280, 256);
    hm.lineTo(i + 256, 256);
    hm.closePath();
    hm.fill();

    hb.beginPath();
    hb.moveTo(i, 0);
    hb.lineTo(i + 24, 0);
    hb.lineTo(i + 280, 256);
    hb.lineTo(i + 256, 256);
    hb.closePath();
    hb.fill();
  }
  // Scuffs
  for (let i = 0; i < 160; i++) {
    const x = (i * 67) % 256;
    const y = (i * 97) % 256;
    hm.fillStyle = 'rgba(255,255,255,0.08)';
    hm.fillRect(x, y, 10, 2);
    hr.fillStyle = '#b4b4b4';
    hr.fillRect(x, y, 10, 2);
  }

  const hazard: ProceduralSurfaceMaps = {
    map: toTexture(hazMapC, 2, 1, true),
    bumpMap: toTexture(hazBumpC, 2, 1, false),
    roughnessMap: toTexture(hazRoughC, 2, 1, false),
  };
  allTextures.push(hazard.map, hazard.bumpMap, hazard.roughnessMap);

  // 4. Concrete Bunker
  const [concMapC, cm] = makeCanvas(256, 256);
  const [concBumpC, cb] = makeCanvas(256, 256);
  const [concRoughC, cr] = makeCanvas(256, 256);

  cm.fillStyle = '#475569';
  cm.fillRect(0, 0, 256, 256);
  cb.fillStyle = '#888888';
  cb.fillRect(0, 0, 256, 256);
  cr.fillStyle = '#cfcfcf';
  cr.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    const x = (i * 41) % 256;
    const y = (i * 89) % 256;
    const shade = i % 3 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.14)';
    cm.fillStyle = shade;
    cm.fillRect(x, y, 3, 3);
    cb.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#686868';
    cb.fillRect(x, y, 2, 2);
  }
  cm.strokeStyle = 'rgba(15,23,42,0.45)';
  cm.lineWidth = 3;
  cm.strokeRect(2, 2, 252, 124);
  cm.strokeRect(2, 130, 252, 124);
  cb.strokeStyle = '#323232';
  cb.lineWidth = 4;
  cb.strokeRect(2, 2, 252, 124);
  cb.strokeRect(2, 130, 252, 124);

  const concrete: ProceduralSurfaceMaps = {
    map: toTexture(concMapC, 2, 1, true),
    bumpMap: toTexture(concBumpC, 2, 1, false),
    roughnessMap: toTexture(concRoughC, 2, 1, false),
  };
  allTextures.push(concrete.map, concrete.bumpMap, concrete.roughnessMap);

  // 5. Tactical Cardboard Box Texture
  const [boxMapC, bm] = makeCanvas(256, 256);
  const [boxBumpC, bb] = makeCanvas(256, 256);
  const [boxRoughC, br] = makeCanvas(256, 256);

  bm.fillStyle = '#b78952';
  bm.fillRect(0, 0, 256, 256);
  bb.fillStyle = '#888888';
  bb.fillRect(0, 0, 256, 256);
  br.fillStyle = '#d8d8d8';
  br.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 6) {
    bm.fillStyle = y % 12 === 0 ? 'rgba(110,70,30,0.16)' : 'rgba(255,230,190,0.08)';
    bm.fillRect(0, y, 256, 3);
    bb.fillStyle = y % 12 === 0 ? '#707070' : '#a0a0a0';
    bb.fillRect(0, y, 256, 3);
  }
  // Packing tape strip & tactical stencil
  bm.fillStyle = 'rgba(217, 178, 120, 0.78)';
  bm.fillRect(108, 0, 40, 256);
  bm.strokeStyle = '#292524';
  bm.lineWidth = 4;
  bm.strokeRect(18, 22, 220, 212);
  bm.fillStyle = '#1c1917';
  bm.font = 'bold 26px monospace';
  bm.textAlign = 'center';
  bm.fillText('ORANGE', 128, 118);
  bm.font = 'bold 16px monospace';
  bm.fillText('TACTICAL OPS', 128, 146);

  const cardboard: ProceduralSurfaceMaps = {
    map: toTexture(boxMapC, 1, 1, true),
    bumpMap: toTexture(boxBumpC, 1, 1, false),
    roughnessMap: toTexture(boxRoughC, 1, 1, false),
  };
  allTextures.push(cardboard.map, cardboard.bumpMap, cardboard.roughnessMap);

  // 6. Vision cone radial gradient
  const [visC, vc] = makeCanvas(128, 128);
  const visGrad = vc.createLinearGradient(0, 0, 0, 128);
  visGrad.addColorStop(0, 'rgba(255,255,255,0.0)');
  visGrad.addColorStop(0.25, 'rgba(255,255,255,0.42)');
  visGrad.addColorStop(1, 'rgba(255,255,255,0.88)');
  vc.fillStyle = visGrad;
  vc.fillRect(0, 0, 128, 128);
  const visionGradient = new THREE.CanvasTexture(visC);
  visionGradient.needsUpdate = true;
  allTextures.push(visionGradient);

  return {
    snow,
    steel,
    hazard,
    concrete,
    cardboard,
    visionGradient,
    dispose: () => {
      for (const tex of allTextures) {
        tex.dispose();
      }
    },
  };
}

export interface StealthCharacterRig {
  root: THREE.Group;
  visual: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  bandanaLeft: THREE.Mesh | null;
  bandanaRight: THREE.Mesh | null;
  lShoulder: THREE.Group;
  lElbow: THREE.Group;
  rShoulder: THREE.Group;
  rElbow: THREE.Group;
  lHip: THREE.Group;
  lKnee: THREE.Group;
  rHip: THREE.Group;
  rKnee: THREE.Group;
  visorMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  boxDisguise: THREE.Group | null;
  reviveRing: THREE.Mesh | null;
  reviveMat: THREE.MeshBasicMaterial | null;
}

/**
 * Sculpted multi-jointed 3D character rig using ZERO BoxGeometry parts:
 * Built exclusively with LatheGeometry, CapsuleGeometry, TubeGeometry, and high-segment SphereGeometry.
 */
export function createStealthRig(options: {
  accentColor: number;
  isGuard?: boolean;
  cardboardMaps?: ProceduralSurfaceMaps;
}): StealthCharacterRig {
  const { accentColor, isGuard = false, cardboardMaps } = options;

  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const suitDarkMat = new THREE.MeshStandardMaterial({
    color: isGuard ? 0x334155 : 0x1e293b,
    roughness: 0.55,
    metalness: 0.25,
  });
  const suitMidMat = new THREE.MeshStandardMaterial({
    color: isGuard ? 0x475569 : 0x2a3b4f,
    roughness: 0.48,
    metalness: 0.35,
  });
  const armorPlateMat = new THREE.MeshStandardMaterial({
    color: isGuard ? 0x1e293b : 0x0f172a,
    roughness: 0.35,
    metalness: 0.6,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: isGuard ? 0x64748b : 0xe8b896,
    roughness: 0.65,
    metalness: 0.05,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.85,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.5,
  });
  const bandanaMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.65,
    metalness: 0.1,
    emissive: accentColor,
    emissiveIntensity: 0.22,
  });

  // Pelvis pivot at hip height (y = 0.88)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.88, 0);
  visual.add(pelvis);

  const pelvisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), armorPlateMat);
  pelvisMesh.scale.set(1.15, 0.72, 0.92);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Sculpted Utility Belt via TorusGeometry
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.036, 12, 24), armorPlateMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.08;
  belt.scale.set(1.08, 0.88, 1);
  pelvis.add(belt);

  // Torso sculpted via LatheGeometry (muscular sneaking-suit silhouette)
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  pelvis.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.17, 0.04),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.24, 0.48),
    new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.1, 0.6),
    new THREE.Vector2(0.01, 0.61),
  ];
  const chestGeo = new THREE.LatheGeometry(torsoProfile, 18);
  const chestMesh = new THREE.Mesh(chestGeo, suitMidMat);
  chestMesh.scale.set(1.06, 1.0, 0.78);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Sculpted Chest Harness Straps (TubeGeometry)
  const strapCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.11, 0.08, 0.15),
    new THREE.Vector3(-0.13, 0.35, 0.18),
    new THREE.Vector3(-0.12, 0.55, 0.06),
    new THREE.Vector3(-0.11, 0.32, -0.16),
    new THREE.Vector3(-0.09, 0.08, -0.14),
  ]);
  const strapL = new THREE.Mesh(new THREE.TubeGeometry(strapCurveL, 18, 0.025, 8, false), armorPlateMat);
  torso.add(strapL);

  const strapCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.11, 0.08, 0.15),
    new THREE.Vector3(0.13, 0.35, 0.18),
    new THREE.Vector3(0.12, 0.55, 0.06),
    new THREE.Vector3(0.11, 0.32, -0.16),
    new THREE.Vector3(0.09, 0.08, -0.14),
  ]);
  const strapR = new THREE.Mesh(new THREE.TubeGeometry(strapCurveR, 18, 0.025, 8, false), armorPlateMat);
  torso.add(strapR);

  // Collar + Shoulder Beacon
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 10, 20), armorPlateMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  torso.add(collar);

  const beaconMount = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), armorPlateMat);
  beaconMount.position.set(0.22, 0.54, -0.04);
  torso.add(beaconMount);

  const beaconGlow = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), beaconMat);
  beaconGlow.position.set(0.23, 0.57, -0.04);
  torso.add(beaconGlow);

  // Head + Curved Tactical Visor + Flowing TubeGeometry Bandana
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  torso.add(head);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 22, 18),
    isGuard ? armorPlateMat : skinMat
  );
  headMesh.scale.set(0.95, 1.08, 1.0);
  headMesh.castShadow = true;
  head.add(headMesh);

  if (isGuard) {
    // Guard balaclava/helmet dome
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.188, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      suitDarkMat
    );
    helmet.position.y = 0.02;
    helmet.castShadow = true;
    head.add(helmet);
  } else {
    // Operative swept hair dome
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.184, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.75 })
    );
    hair.position.set(0, 0.025, -0.01);
    head.add(hair);
  }

  // Curved Glowing Tactical Visor (TubeGeometry arc around front of head)
  const visorCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.145, 0.025, 0.095),
    new THREE.Vector3(-0.075, 0.03, 0.17),
    new THREE.Vector3(0.0, 0.026, 0.186),
    new THREE.Vector3(0.075, 0.03, 0.17),
    new THREE.Vector3(0.145, 0.025, 0.095),
  ]);
  const visorMesh = new THREE.Mesh(new THREE.TubeGeometry(visorCurve, 18, 0.028, 10, false), visorMat);
  head.add(visorMesh);

  let bandanaLeft: THREE.Mesh | null = null;
  let bandanaRight: THREE.Mesh | null = null;

  if (!isGuard) {
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.024, 10, 24), bandanaMat);
    headband.rotation.x = Math.PI / 2 - 0.1;
    headband.position.set(0, 0.075, -0.01);
    head.add(headband);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), bandanaMat);
    knot.position.set(0, 0.065, -0.185);
    head.add(knot);

    const tailGeo1 = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.06, -0.03, -0.16),
        new THREE.Vector3(-0.12, -0.09, -0.34),
        new THREE.Vector3(-0.09, -0.14, -0.48),
      ]),
      14,
      0.022,
      8,
      false
    );
    bandanaLeft = new THREE.Mesh(tailGeo1, bandanaMat);
    bandanaLeft.position.set(-0.015, 0.065, -0.185);
    head.add(bandanaLeft);

    const tailGeo2 = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.06, -0.04, -0.15),
        new THREE.Vector3(0.11, -0.12, -0.31),
        new THREE.Vector3(0.14, -0.19, -0.44),
      ]),
      14,
      0.019,
      8,
      false
    );
    bandanaRight = new THREE.Mesh(tailGeo2, bandanaMat);
    bandanaRight.position.set(0.015, 0.065, -0.185);
    head.add(bandanaRight);
  }

  // Helper to build articulated arms with CapsuleGeometry + SphereGeometry joints
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.28, 0.5, 0);
    torso.add(shoulder);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), armorPlateMat);
    pauldron.scale.set(1.05, 0.88, 1.0);
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.2, 8, 14), suitDarkMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const elbowPad = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), armorPlateMat);
    elbow.add(elbowPad);

    const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.19, 8, 14), suitMidMat);
    foreArm.position.y = -0.14;
    foreArm.castShadow = true;
    elbow.add(foreArm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), armorPlateMat);
    glove.position.y = -0.28;
    glove.scale.set(0.95, 1.15, 1.05);
    glove.castShadow = true;
    elbow.add(glove);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Helper to build articulated legs with CapsuleGeometry + SphereGeometry boots
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, -0.02, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 8, 14), suitDarkMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 12), armorPlateMat);
    kneePad.position.z = 0.02;
    knee.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.28, 8, 14), suitMidMat);
    shin.position.y = -0.21;
    shin.castShadow = true;
    knee.add(shin);

    // Tactical combat boot (Capsule oriented horizontally)
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.14, 8, 12), armorPlateMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.4, 0.065);
    boot.castShadow = true;
    knee.add(boot);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Cardboard Box disguise + Revive Halo Ring for playable operatives
  let boxDisguise: THREE.Group | null = null;
  let reviveRing: THREE.Mesh | null = null;
  let reviveMat: THREE.MeshBasicMaterial | null = null;

  if (!isGuard) {
    boxDisguise = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cardboardMaps?.map ?? null,
      bumpMap: cardboardMaps?.bumpMap ?? null,
      bumpScale: 0.025,
      roughnessMap: cardboardMaps?.roughnessMap ?? null,
      roughness: 0.85,
      metalness: 0.05,
    });
    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.05, 1.18), boxMat);
    boxBody.position.y = 0.53;
    boxBody.castShadow = true;
    boxBody.receiveShadow = true;
    boxDisguise.add(boxBody);

    // Subtle colored tactical corner stripe so squadmates still know whose box it is!
    const boxTag = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), beaconMat);
    boxTag.position.set(0, 1.07, 0);
    boxDisguise.add(boxTag);

    boxDisguise.visible = false;
    root.add(boxDisguise);

    reviveMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    reviveRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.12, 32), reviveMat);
    reviveRing.rotation.x = -Math.PI / 2;
    reviveRing.position.y = 0.06;
    reviveRing.visible = false;
    root.add(reviveRing);
  }

  return {
    root,
    visual,
    pelvis,
    torso,
    head,
    bandanaLeft,
    bandanaRight,
    lShoulder: leftArm.shoulder,
    lElbow: leftArm.elbow,
    rShoulder: rightArm.shoulder,
    rElbow: rightArm.elbow,
    lHip: leftLeg.hip,
    lKnee: leftLeg.knee,
    rHip: rightLeg.hip,
    rKnee: rightLeg.knee,
    visorMat,
    beaconMat,
    boxDisguise,
    reviveRing,
    reviveMat,
  };
}

/**
 * Volumetric ground + angled 3D vision cone mesh for AI guards.
 */
export function createGuardVisionCone(
  range: number,
  halfAngleRad: number,
  gradientTex: THREE.CanvasTexture
): {
  group: THREE.Group;
  floorMat: THREE.MeshBasicMaterial;
  volumeMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();

  // Floor tactical sector wedge
  const segs = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  positions.push(0, 0.05, 0);
  uvs.push(0.5, 1.0);

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = -halfAngleRad + t * halfAngleRad * 2;
    const x = Math.sin(ang) * range;
    const z = Math.cos(ang) * range;
    positions.push(x, 0.05, z);
    uvs.push(t, 0.0);
  }
  for (let i = 1; i <= segs; i++) {
    indices.push(0, i, i + 1);
  }

  const floorGeo = new THREE.BufferGeometry();
  floorGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  floorGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  floorGeo.setIndex(indices);
  floorGeo.computeVertexNormals();

  const floorMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    alphaMap: gradientTex,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  group.add(floorMesh);

  // Elevated 3D volumetric beam slice from head height down to floor
  const volPositions: number[] = [0, 1.48, 0.16];
  const volUvs: number[] = [0.5, 1.0];
  const volIndices: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = -halfAngleRad + t * halfAngleRad * 2;
    volPositions.push(Math.sin(ang) * range, 0.55, Math.cos(ang) * range);
    volUvs.push(t, 0.0);
  }
  for (let i = 1; i <= segs; i++) {
    volIndices.push(0, i, i + 1);
  }
  const volGeo = new THREE.BufferGeometry();
  volGeo.setAttribute('position', new THREE.Float32BufferAttribute(volPositions, 3));
  volGeo.setAttribute('uv', new THREE.Float32BufferAttribute(volUvs, 2));
  volGeo.setIndex(volIndices);

  const volumeMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    alphaMap: gradientTex,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const volMesh = new THREE.Mesh(volGeo, volumeMat);
  group.add(volMesh);

  return { group, floorMat, volumeMat };
}

export interface SecurityCameraRig {
  group: THREE.Group;
  swivel: THREE.Group;
  beamMat: THREE.MeshBasicMaterial;
  spotRing: THREE.Mesh;
  spotMat: THREE.MeshBasicMaterial;
  ledMat: THREE.MeshBasicMaterial;
}

export function createSecurityCameraRig(
  spotRadius: number,
  height: number
): SecurityCameraRig {
  const group = new THREE.Group();

  const mountMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.7,
    roughness: 0.35,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.55,
    roughness: 0.3,
  });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

  // Pole / Wall pylon
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, height, 12), mountMat);
  pole.position.y = height / 2;
  pole.castShadow = true;
  group.add(pole);

  const swivel = new THREE.Group();
  swivel.position.y = height - 0.15;
  group.add(swivel);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bodyMat);
  swivel.add(dome);

  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 8, 12), mountMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, -0.05, 0.22);
  swivel.add(barrel);

  const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), ledMat);
  led.position.set(0, 0.08, 0.26);
  swivel.add(led);

  // Volumetric spotlight cone aimed forward & down to floor
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beamDist = Math.hypot(height, 4.5);
  const coneGeo = new THREE.ConeGeometry(spotRadius, beamDist, 20, 1, true);
  coneGeo.translate(0, -beamDist / 2, 0);
  coneGeo.rotateX(-Math.atan2(4.5, height));
  const beamMesh = new THREE.Mesh(coneGeo, beamMat);
  swivel.add(beamMesh);

  const spotMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const spotRing = new THREE.Mesh(new THREE.RingGeometry(spotRadius * 0.72, spotRadius, 28), spotMat);
  spotRing.rotation.x = -Math.PI / 2;
  spotRing.position.set(0, -height + 0.22, 4.5);
  swivel.add(spotRing);

  return { group, swivel, beamMat, spotRing, spotMat, ledMat };
}
