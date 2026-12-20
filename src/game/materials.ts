import * as THREE from 'three';

export interface GameMaterials {
  toonGradient: THREE.DataTexture;
  grassTop: THREE.MeshToonMaterial;
  cliffRock: THREE.MeshStandardMaterial;
  ruinStone: THREE.MeshStandardMaterial;
  mossyStone: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  ironBand: THREE.MeshStandardMaterial;
  waterfallShader: THREE.ShaderMaterial;
  lavaShader: THREE.ShaderMaterial;
  waterPoolShader: THREE.ShaderMaterial;
  bark: THREE.MeshToonMaterial;
  canopyColors: THREE.MeshToonMaterial[];
  crystalMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

function createToonGradientTexture(): THREE.DataTexture {
  // 4-step stylized cel-shading ramp for bright Rayman-style lighting
  const colors = new Uint8Array([82, 138, 205, 255]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function createCanvasTexture(
  size: number,
  maxAnisotropy: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGameMaterials(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): GameMaterials {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const toonGradient = createToonGradientTexture();
  const textures: THREE.Texture[] = [toonGradient];
  const materials: THREE.Material[] = [];

  // Lush painted forest grass texture
  const grassTex = createCanvasTexture(256, maxAniso, (ctx, s) => {
    ctx.fillStyle = '#38a852';
    ctx.fillRect(0, 0, s, s);
    // Painted clover/blade strokes
    for (let i = 0; i < 420; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 19341.123) % 1;
      const px = Math.abs(x) * s;
      const py = Math.abs(y) * s;
      ctx.fillStyle = i % 3 === 0 ? '#55c763' : i % 3 === 1 ? '#298a42' : '#7ae376';
      ctx.beginPath();
      ctx.ellipse(px, py, 7 + (i % 6), 3 + (i % 3), (i % 5) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiny wildflowers
    for (let i = 0; i < 28; i++) {
      const px = ((i * 97) % 230) + 12;
      const py = ((i * 151) % 230) + 12;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f9a8d4';
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);
  textures.push(grassTex);

  // Earthy cliff rock strata texture
  const cliffTex = createCanvasTexture(256, maxAniso, (ctx, s) => {
    ctx.fillStyle = '#57463b';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? '#46372e' : '#6b5648';
      ctx.fillRect(0, y, s, 10);
    }
    for (let i = 0; i < 180; i++) {
      const px = (i * 53) % s;
      const py = (i * 89) % s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(30,22,18,0.28)' : 'rgba(130,108,88,0.25)';
      ctx.fillRect(px, py, 14 + (i % 12), 5 + (i % 4));
    }
  }, 2, 1);
  textures.push(cliffTex);

  // Carved mossy ruin stone texture
  const ruinTex = createCanvasTexture(256, maxAniso, (ctx, s) => {
    ctx.fillStyle = '#8b939c';
    ctx.fillRect(0, 0, s, s);
    // Stone block mortar lines
    ctx.strokeStyle = '#525b66';
    ctx.lineWidth = 3;
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
      const offset = (row % 2) * 32;
      for (let col = 0; col < 4; col++) {
        const x = (col * 64 + offset) % s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 64);
        ctx.stroke();
      }
    }
    // Moss patches
    for (let i = 0; i < 45; i++) {
      const px = (i * 71) % s;
      const py = (i * 43) % s;
      ctx.fillStyle = 'rgba(72, 168, 86, 0.45)';
      ctx.beginPath();
      ctx.arc(px, py, 6 + (i % 10), 0, Math.PI * 2);
      ctx.fill();
    }
    // Glowing cyan ancient rune glyph center
    ctx.strokeStyle = 'rgba(56, 232, 215, 0.6)';
    ctx.lineWidth = 3;
    ctx.strokeRect(96, 96, 64, 64);
    ctx.beginPath();
    ctx.arc(128, 128, 18, 0, Math.PI * 2);
    ctx.stroke();
  });
  textures.push(ruinTex);

  // Wood plank texture
  const woodTex = createCanvasTexture(256, maxAniso, (ctx, s) => {
    ctx.fillStyle = '#9a6234';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      ctx.fillStyle = i % 2 === 0 ? '#8c5529' : '#ab703d';
      ctx.fillRect(0, y, s, 30);
      ctx.fillStyle = '#4f2c12';
      ctx.fillRect(0, y + 30, s, 2);
    }
    // Grain streaks
    ctx.strokeStyle = 'rgba(65, 34, 14, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const y = (i * 19) % s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.3, y + 3, s * 0.7, y - 3, s, y);
      ctx.stroke();
    }
  });
  textures.push(woodTex);

  const grassTop = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: grassTex,
    gradientMap: toonGradient,
  });

  const cliffRock = new THREE.MeshStandardMaterial({
    map: cliffTex,
    roughness: 0.92,
    metalness: 0.04,
  });

  const ruinStone = new THREE.MeshStandardMaterial({
    map: ruinTex,
    roughness: 0.78,
    metalness: 0.08,
  });

  const mossyStone = new THREE.MeshStandardMaterial({
    map: ruinTex,
    color: 0xc2e6c8,
    roughness: 0.85,
    metalness: 0.05,
  });

  const woodPlank = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.75,
    metalness: 0.05,
  });

  const ironBand = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    roughness: 0.38,
    metalness: 0.82,
  });

  const bark = new THREE.MeshToonMaterial({
    color: 0x6f4729,
    gradientMap: toonGradient,
  });

  const canopyPalette = [0x2ecc71, 0x20b566, 0x55d967, 0x1ea87a];
  const canopyColors = canopyPalette.map(
    (hex) =>
      new THREE.MeshToonMaterial({
        color: hex,
        gradientMap: toonGradient,
      })
  );

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x38f2e6,
    emissive: 0x0c7a78,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.65,
    transparent: isSoftwareGl,
    opacity: isSoftwareGl ? 0.75 : 1.0,
    ior: 1.55,
    thickness: 1.0,
    clearcoat: 1.0,
  });

  // Animated glowing waterfall shader
  const waterfallShader = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x28e7e0) },
      uBotColor: { value: new THREE.Color(0x0ea5e9) },
      uFoamColor: { value: new THREE.Color(0xe0faff) },
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(uv.y * 12.0 + uTime * 7.0) * 0.08 * (1.0 - uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uBotColor;
      uniform vec3 uFoamColor;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec2 flowUv = vec2(vUv.x * 4.5, vUv.y * 3.0 + uTime * 1.9);
        float streak1 = noise(flowUv * vec2(2.0, 1.0));
        float streak2 = noise(flowUv * vec2(5.0, 2.2) + vec2(1.7, uTime * 0.8));
        float streaks = smoothstep(0.48, 0.86, streak1 * 0.6 + streak2 * 0.45);

        // Top crest & bottom splash foam
        float edgeFoam = smoothstep(0.84, 1.0, vUv.y) + smoothstep(0.16, 0.0, vUv.y);
        float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        vec3 base = mix(uBotColor, uTopColor, vUv.y);
        vec3 col = mix(base, uFoamColor, clamp(streaks * 0.85 + edgeFoam * 0.9, 0.0, 1.0));
        float alpha = clamp((0.78 + streaks * 0.22) * (0.45 + 0.55 * sideFade), 0.0, 0.95);
        gl_FragColor = vec4(col * 1.15, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const waterPoolShader = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x0ea5e9) },
      uColorB: { value: new THREE.Color(0x4ef5e2) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;

      void main() {
        float dist = distance(vUv, vec2(0.5)) * 2.0;
        float ripple = sin(dist * 18.0 - uTime * 4.2) * 0.5 + 0.5;
        float ring = smoothstep(0.7, 0.95, ripple) * (1.0 - smoothstep(0.4, 1.0, dist));
        vec3 col = mix(uColorA, uColorB, 0.35 + ring * 0.65);
        float alpha = (1.0 - smoothstep(0.85, 1.0, dist)) * 0.85;
        gl_FragColor = vec4(col * 1.15, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const lavaShader = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0xfbbf24) },
      uBotColor: { value: new THREE.Color(0xdc2626) },
      uFoamColor: { value: new THREE.Color(0xfef08a) },
    },
    vertexShader: waterfallShader.vertexShader,
    fragmentShader: waterfallShader.fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  materials.push(
    grassTop,
    cliffRock,
    ruinStone,
    mossyStone,
    woodPlank,
    ironBand,
    bark,
    ...canopyColors,
    crystalMat,
    waterfallShader,
    lavaShader,
    waterPoolShader
  );

  return {
    toonGradient,
    grassTop,
    cliffRock,
    ruinStone,
    mossyStone,
    woodPlank,
    ironBand,
    waterfallShader,
    lavaShader,
    waterPoolShader,
    bark,
    canopyColors,
    crystalMat,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
