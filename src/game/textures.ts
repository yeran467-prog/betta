import * as THREE from 'three';
import { ArenaDef, BettaSpecies } from './types';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates a high-detail 512px Betta body albedo texture oriented to match our
 * anatomical torso UVs: u = 0 (snout/head) -> u = 1 (caudal peduncle),
 * v = 0 (belly) -> v = 1 (dorsal ridge), so overlapping fish scales face backward.
 */
export function createBettaBodyTexture(
  species: BettaSpecies,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(hashString(species.id + '_body_v3'));

  const isKoi = species.finStyle === 'koi' || species.id === 'koi_galaxy';
  const isGalaxy = species.pattern === 'galaxy';
  const isCosmic = species.pattern === 'cosmic';
  const isAvatar = species.pattern === 'avatar';
  const isDragon = species.pattern === 'dragon';
  const isSamurai = species.pattern === 'samurai';
  const isCopper = species.pattern === 'copper';
  const isNemo = species.pattern === 'nemo';
  const isMarble = species.pattern === 'marble';
  const isOrchid = species.pattern === 'orchid';

  // 1. Base coat gradient (dorsal top -> belly bottom)
  if (isKoi) {
    // Classic bright ivory/pearl white Koi canvas with vivid red & black patches layered over
    const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0, '#fff7ed');
    baseGrad.addColorStop(0.5, '#f8fafc');
    baseGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);
  } else if (isDragon) {
    // Deep crimson body with iconic thick pearlescent white dragon armor flanks
    const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0, species.primaryColor);
    baseGrad.addColorStop(0.28, species.primaryColor);
    baseGrad.addColorStop(0.52, '#f1f5f9');
    baseGrad.addColorStop(0.84, '#cbd5e1');
    baseGrad.addColorStop(1, species.primaryColor);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);
  } else if (isGalaxy || isAvatar || isCosmic) {
    // Deep velvety dark-to-primary canvas so metallic iridescent scales pop dramatically
    const baseGrad = ctx.createLinearGradient(0, 0, size, size);
    baseGrad.addColorStop(0, '#070914');
    baseGrad.addColorStop(0.45, species.primaryColor);
    baseGrad.addColorStop(1, '#090d1f');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);
  } else {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0, species.primaryColor);
    baseGrad.addColorStop(0.52, species.secondaryColor);
    baseGrad.addColorStop(1, species.primaryColor);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);
  }

  // 2. Species-specific organic pigment patches
  if (isKoi) {
    // Vivid Koi red/vermilion Hi patches (classic Kohaku / Sanke / Showa look)
    const redPatches = [
      { x: 0.22, y: 0.28, rx: 0.16, ry: 0.19, a: -0.3 },
      { x: 0.56, y: 0.25, rx: 0.2, ry: 0.24, a: 0.25 },
      { x: 0.84, y: 0.45, rx: 0.15, ry: 0.22, a: -0.1 },
      { x: 0.42, y: 0.72, rx: 0.14, ry: 0.16, a: 0.4 },
      { x: 0.14, y: 0.58, rx: 0.09, ry: 0.11, a: 0.1 },
    ];
    for (const p of redPatches) {
      const gx = p.x * size;
      const gy = p.y * size;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(p.a);
      const rg = ctx.createRadialGradient(0, 0, p.rx * size * 0.2, 0, 0, p.rx * size);
      rg.addColorStop(0, '#ef4444');
      rg.addColorStop(0.75, '#dc2626');
      rg.addColorStop(1, 'rgba(190, 18, 60, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * size, p.ry * size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Crisp jet-black sumi ink blotches for authentic Red / White / Black Koi contrast
    const blackPatches = [
      { x: 0.34, y: 0.42, rx: 0.11, ry: 0.13, a: 0.4 },
      { x: 0.68, y: 0.38, rx: 0.12, ry: 0.15, a: -0.35 },
      { x: 0.49, y: 0.62, rx: 0.09, ry: 0.1, a: 0.15 },
      { x: 0.79, y: 0.66, rx: 0.08, ry: 0.12, a: -0.2 },
      { x: 0.16, y: 0.32, rx: 0.06, ry: 0.07, a: 0.2 },
      { x: 0.9, y: 0.32, rx: 0.07, ry: 0.1, a: -0.1 },
    ];
    for (const p of blackPatches) {
      ctx.save();
      ctx.translate(p.x * size, p.y * size);
      ctx.rotate(p.a);
      ctx.fillStyle = '#090b12';
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * size, p.ry * size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Organic white pearl breakup spots
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#f8fafc';
      ctx.globalAlpha = 0.68;
      ctx.beginPath();
      ctx.ellipse(
        (0.18 + rand() * 0.7) * size,
        (0.25 + rand() * 0.55) * size,
        14 + rand() * 24,
        10 + rand() * 18,
        rand() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Galaxy metallic blue/cyan/violet star-scales scattered over Koi body
    if (isGalaxy) {
      for (let i = 0; i < 120; i++) {
        const sx = rand() * size;
        const sy = size * 0.1 + rand() * size * 0.8;
        const pick = i % 3;
        ctx.fillStyle = pick === 0 ? '#38bdf8' : pick === 1 ? '#22d3ee' : '#c084fc';
        ctx.globalAlpha = 0.45 + rand() * 0.48;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2 + rand() * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  } else if (isNemo) {
    // Rich tangerine/orange with crisp ivory-white and ink-black koi bands
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#0f172a' : i % 3 === 1 ? '#fffbeb' : species.primaryColor;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.ellipse(
        size * 0.15 + rand() * size * 0.78,
        size * 0.15 + rand() * size * 0.7,
        24 + rand() * 48,
        18 + rand() * 40,
        rand() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (isSamurai) {
    // Obsidian dark body with bold metallic silver dragon-plate helmet & saddle mask
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, size, size);
    const maskGrad = ctx.createLinearGradient(0, size * 0.12, size * 0.9, size * 0.65);
    maskGrad.addColorStop(0, '#f1f5f9');
    maskGrad.addColorStop(0.55, '#cbd5e1');
    maskGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = maskGrad;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(size * 0.04, size * 0.12);
    ctx.quadraticCurveTo(size * 0.35, 0, size * 0.86, size * 0.24);
    ctx.quadraticCurveTo(size * 0.96, size * 0.45, size * 0.76, size * 0.56);
    ctx.quadraticCurveTo(size * 0.42, size * 0.52, size * 0.12, size * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (isMarble) {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 3 === 0 ? species.accentColor : species.secondaryColor;
      ctx.globalAlpha = 0.36 + rand() * 0.32;
      ctx.beginPath();
      ctx.ellipse(
        rand() * size,
        size * 0.16 + rand() * size * 0.7,
        28 + rand() * 64,
        18 + rand() * 42,
        rand() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (isOrchid) {
    // Velvet obsidian body with electric iridescent streaks between dark scales
    ctx.fillStyle = species.primaryColor;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 18; i++) {
      const gx = size * 0.2 + rand() * size * 0.8;
      const gy = rand() * size;
      const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 44 + rand() * 52);
      rg.addColorStop(0, species.secondaryColor);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(0, 0, size, size);
    }
    ctx.globalAlpha = 1;
  } else if (isCopper) {
    // Brushed metallic bronze-to-teal copper sheen gradient
    const cg = ctx.createLinearGradient(0, 0, size, size * 0.8);
    cg.addColorStop(0, '#451a03');
    cg.addColorStop(0.28, '#b45309');
    cg.addColorStop(0.55, '#f59e0b');
    cg.addColorStop(0.82, '#0284c7');
    cg.addColorStop(1, '#78350f');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, size, size);
  } else if (isGalaxy || isAvatar || isCosmic) {
    // Nebulous cosmic clouds
    for (let i = 0; i < 16; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const r = 44 + rand() * 88;
      const rg = ctx.createRadialGradient(gx, gy, 4, gx, gy, r);
      rg.addColorStop(0, i % 3 === 0 ? species.accentColor : i % 2 === 0 ? species.secondaryColor : species.iridescenceColor);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.globalAlpha = 0.58;
      ctx.fillRect(0, 0, size, size);
    }
    // Starlight micro-specks
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 4 === 0 ? '#ffffff' : i % 3 === 0 ? species.accentColor : species.iridescenceColor;
      ctx.globalAlpha = 0.5 + rand() * 0.5;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 1.2 + rand() * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 3. Anatomically-oriented overlapping Betta fish scales (rounded edges facing +u toward tail!)
  const cols = 22; // head -> tail
  const rows = 15; // belly -> dorsal
  const cw = size / cols;
  const ch = size / rows;
  const headLimitX = size * 0.24; // smoother face/operculum plates near head

  for (let c = 0; c <= cols; c++) {
    for (let r = -1; r <= rows; r++) {
      const sx = c * cw;
      const sy = r * ch + (c % 2 === 0 ? ch * 0.5 : 0);
      const isHead = sx < headLimitX;
      const scaleRad = cw * 0.62;

      if (!isHead) {
        // Individual scale inner iridescent fill
        const sparkleChance = isGalaxy || isAvatar || isCosmic ? 0.55 : isCopper || isDragon ? 0.65 : 0.34;
        if (rand() < sparkleChance) {
          const sg = ctx.createRadialGradient(sx - 2, sy, 1, sx, sy, scaleRad);
          if (isKoi && isGalaxy) {
            sg.addColorStop(0, iModColor(r + c, ['#38bdf8', '#c084fc', '#22d3ee', '#fbbf24']));
          } else {
            sg.addColorStop(0, species.iridescenceColor);
          }
          sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sg;
          ctx.globalAlpha = isDragon ? 0.38 : isGalaxy || isCosmic ? 0.5 : isCopper ? 0.42 : 0.22;
          ctx.beginPath();
          ctx.arc(sx, sy, scaleRad, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.closePath();
          ctx.fill();
        }

        // Subtle rim outline defining each crisp overlapping scale crescent
        ctx.globalAlpha = isDragon || isSamurai ? 0.58 : isKoi ? 0.32 : 0.28;
        ctx.strokeStyle = isDragon || isSamurai ? 'rgba(15,23,42,0.75)' : isKoi ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = isDragon ? 2.1 : 1.35;
        ctx.beginPath();
        ctx.arc(sx, sy, scaleRad * 0.92, -0.44 * Math.PI, 0.44 * Math.PI);
        ctx.stroke();

        // Dark overlap pocket shadow beneath scale trailing edge
        ctx.globalAlpha = isDragon ? 0.35 : 0.22;
        ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx + 1.8, sy, scaleRad * 0.94, -0.42 * Math.PI, 0.42 * Math.PI);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;

  // 4. Anatomical shading: darker dorsal back, warm pearly belly, operculum gill crease line
  const vShade = ctx.createLinearGradient(0, 0, 0, size);
  vShade.addColorStop(0, 'rgba(0,0,0,0.34)');
  vShade.addColorStop(0.28, 'rgba(255,255,255,0.05)');
  vShade.addColorStop(0.76, 'rgba(255,255,255,0.06)');
  vShade.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vShade;
  ctx.fillRect(0, 0, size, size);

  // Subtle head darkening (typical of Betta mask/face)
  if (!isSamurai && !isDragon && !isKoi) {
    const hShade = ctx.createLinearGradient(0, 0, size * 0.28, 0);
    hShade.addColorStop(0, 'rgba(5,10,22,0.35)');
    hShade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hShade;
    ctx.fillRect(0, 0, size * 0.3, size);
  }

  // Fine curved operculum crease behind head
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(size * 0.14, size * 0.5, size * 0.15, -0.36 * Math.PI, 0.38 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function iModColor(idx: number, palette: string[]): string {
  return palette[Math.abs(idx) % palette.length];
}

/**
 * Generates linear grayscale bump map of backward-pointing overlapping fish scales
 * matched to the anatomical torso UV layout (u: head -> tail, v: belly -> dorsal).
 */
export function createBettaScaleBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3c3c3c';
  ctx.fillRect(0, 0, size, size);

  const cols = 22;
  const rows = 15;
  const cw = size / cols;
  const ch = size / rows;
  const headLimitX = size * 0.22;

  for (let c = 0; c <= cols; c++) {
    for (let r = -1; r <= rows; r++) {
      const sx = c * cw;
      const sy = r * ch + (c % 2 === 0 ? ch * 0.5 : 0);
      if (sx < headLimitX) continue;

      const rad = cw * 0.64;
      const g = ctx.createRadialGradient(sx - cw * 0.1, sy, 1, sx, sy, rad);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.68, '#b4b4b4');
      g.addColorStop(0.92, '#424242');
      g.addColorStop(1, '#181818');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, -Math.PI * 0.52, Math.PI * 0.52);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Smooth anatomical operculum crease ridge
  ctx.strokeStyle = '#121212';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(size * 0.14, size * 0.5, size * 0.15, -0.36 * Math.PI, 0.38 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates linear RGB scale data mask for the custom PBR scale shader:
 * - R: metallic / iridescent intensity per scale
 * - G: micro-roughness modulation
 * - B: per-scale glint phase seed (creates dynamic dancing shimmer across Galaxy/Copper/Dragon)
 */
export function createBettaScaleMaskTexture(
  species: BettaSpecies,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(hashString(species.id + '_mask'));

  const isGalaxy = species.pattern === 'galaxy' || species.pattern === 'cosmic' || species.pattern === 'avatar';
  const isMetallic = species.pattern === 'copper' || species.pattern === 'dragon' || species.pattern === 'samurai';

  ctx.fillStyle = isMetallic ? 'rgb(165, 65, 80)' : isGalaxy ? 'rgb(120, 80, 128)' : 'rgb(95, 90, 100)';
  ctx.fillRect(0, 0, size, size);

  const cols = 22;
  const rows = 15;
  const cw = size / cols;
  const ch = size / rows;

  for (let c = 0; c <= cols; c++) {
    for (let r = -1; r <= rows; r++) {
      const sx = c * cw;
      const sy = r * ch + (c % 2 === 0 ? ch * 0.5 : 0);
      if (sx < size * 0.2) continue;

      const iridVal = isGalaxy
        ? Math.floor(150 + rand() * 105)
        : isMetallic
          ? Math.floor(185 + rand() * 70)
          : Math.floor(70 + rand() * 145);
      const roughVal = Math.floor(35 + rand() * 85);
      const seedVal = Math.floor(rand() * 255);

      ctx.fillStyle = `rgb(${iridVal}, ${roughVal}, ${seedVal})`;
      ctx.beginPath();
      ctx.arc(sx, sy, cw * 0.56, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-detail 512px translucent Betta fin texture with branching primary
 * and secondary bony fin rays, authentic Koi tri-color streaks, Galaxy sparkle,
 * and vibrant root-to-tip translucency color gradients.
 */
export function createBettaFinTexture(
  species: BettaSpecies,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(hashString(species.id + '_fin_v3'));

  const isKoi = species.finStyle === 'koi' || species.id === 'koi_galaxy';
  const isGalaxy = species.pattern === 'galaxy' || species.pattern === 'cosmic' || species.pattern === 'avatar';
  const isCrowntail = species.finStyle === 'crowntail';
  const isDragon = species.pattern === 'dragon';
  const isOrchid = species.pattern === 'orchid';

  // Root (u=0, left) -> outer margin (u=1, right)
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  if (isKoi) {
    grad.addColorStop(0, '#dc2626');
    grad.addColorStop(0.32, '#f8fafc');
    grad.addColorStop(0.68, '#fb7185');
    grad.addColorStop(0.88, '#e2e8f0');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0.85)');
  } else if (isDragon) {
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.28, species.primaryColor);
    grad.addColorStop(0.75, species.accentColor);
    grad.addColorStop(1, species.iridescenceColor);
  } else {
    grad.addColorStop(0, species.primaryColor);
    grad.addColorStop(0.42, species.secondaryColor);
    grad.addColorStop(0.8, species.accentColor);
    grad.addColorStop(1, species.iridescenceColor);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Koi tri-color sweeping blotches (Red, White, Black) on fins
  if (isKoi) {
    for (let i = 0; i < 12; i++) {
      const col = i % 3 === 0 ? '#dc2626' : i % 3 === 1 ? '#0a0c14' : '#ffffff';
      ctx.fillStyle = col;
      ctx.globalAlpha = col === '#ffffff' ? 0.78 : 0.86;
      ctx.beginPath();
      ctx.ellipse(
        w * 0.14 + rand() * w * 0.65,
        rand() * h,
        28 + rand() * 72,
        18 + rand() * 44,
        (rand() - 0.5) * 0.6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Iridescent nebula flecks for Galaxy / Avatar / Cosmic / Nemo
  if (isGalaxy || species.pattern === 'nemo') {
    for (let i = 0; i < 130; i++) {
      ctx.fillStyle = i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? species.accentColor : species.iridescenceColor;
      ctx.globalAlpha = 0.3 + rand() * 0.55;
      ctx.beginPath();
      ctx.arc(rand() * w * 0.94, rand() * h, 1.8 + rand() * 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Dramatic outer dark rim on Black Orchid / Crowntail / Samurai
  if (isOrchid || species.pattern === 'samurai') {
    const edge = ctx.createLinearGradient(w * 0.6, 0, w, 0);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(2,6,23,0.62)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle concentric marble/silk banding lines
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = species.iridescenceColor;
  ctx.lineWidth = 2.0;
  for (let i = 1; i <= 5; i++) {
    const rx = (i / 5.5) * w;
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    for (let y = 0; y <= h; y += 24) {
      ctx.lineTo(rx + Math.sin((y / h) * Math.PI * 10) * 8, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Bifurcating (branching) radial bony fin rays matching mesh UVs (u: 0->1, v: 0->1)
  const rayCount = isCrowntail ? 11 : species.finStyle === 'plakat' ? 22 : species.finStyle === 'halfmoon' || species.finStyle === 'cosmic' ? 32 : 26;
  for (let i = 0; i < rayCount; i++) {
    const yBase = ((i + 0.5) / rayCount) * h;

    // Dark recessed webbing shadow beside ray
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = isCrowntail ? 5.5 : 3.2;
    ctx.beginPath();
    ctx.moveTo(0, yBase + 3);
    ctx.lineTo(w, yBase + 3);
    ctx.stroke();

    // Primary thick ray from root to tip
    ctx.strokeStyle = isCrowntail ? 'rgba(255,255,255,0.85)' : isKoi ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = isCrowntail ? 7.2 : species.finStyle === 'halfmoon' ? 2.6 : 3.4;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    ctx.lineTo(w, yBase);
    ctx.stroke();

    // Secondary forked ray branches in outer half (authentic Betta fin ray bifurcation!)
    if (!isCrowntail) {
      const spread = (h / rayCount) * 0.24;
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.42, yBase);
      ctx.quadraticCurveTo(w * 0.68, yBase + spread * 0.5, w, yBase + spread);
      ctx.moveTo(w * 0.42, yBase);
      ctx.quadraticCurveTo(w * 0.68, yBase - spread * 0.5, w, yBase - spread);
      ctx.stroke();
    } else {
      // Crowntail highlighted glossy core along protruding spines
      ctx.strokeStyle = species.accentColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(w * 0.45, yBase);
      ctx.lineTo(w, yBase);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-contrast 512px alpha map matching our branching ray layout.
 * Crowntail features deeply retracted webbing between 11 bold protruding rays;
 * Halfmoon/Veiltail/Koi/Cosmic feature silky cellophane translucency toward outer margins.
 */
export function createBettaFinAlphaTexture(
  species: BettaSpecies,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isCrowntail = species.finStyle === 'crowntail';
  const isPlakat = species.finStyle === 'plakat' || species.finStyle === 'giant';

  // Root-to-margin base translucency
  const g = ctx.createLinearGradient(0, 0, w, 0);
  if (isPlakat) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.75, '#e8e8e8');
    g.addColorStop(0.95, '#b8b8b8');
    g.addColorStop(1, '#787878');
  } else if (isCrowntail) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#f0f0f0');
    g.addColorStop(0.66, '#bcbcbc');
    g.addColorStop(1, '#080808');
  } else {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#dcdcdc');
    g.addColorStop(0.84, '#9a9a9a');
    g.addColorStop(1, '#4c4c4c');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const rayCount = isCrowntail ? 11 : species.finStyle === 'halfmoon' || species.finStyle === 'cosmic' ? 32 : 24;
  for (let i = 0; i < rayCount; i++) {
    const yBase = ((i + 0.5) / rayCount) * h;

    if (isCrowntail) {
      // Deep arched crescent cutout between adjacent bony rays
      const nextY = ((i + 1.5) / rayCount) * h;
      const midY = (yBase + nextY) * 0.5;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.moveTo(w, yBase + 4);
      ctx.quadraticCurveTo(w * 0.42, midY, w, nextY - 4);
      ctx.closePath();
      ctx.fill();

      // Solid protruding ray spike itself
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.lineTo(w, yBase);
      ctx.stroke();
    } else {
      // Rays stay slightly more opaque than delicate translucent webbing between them
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.lineTo(w * 0.99, yBase);
      ctx.stroke();

      // Delicate translucent trough along outer margin
      const trough = ctx.createLinearGradient(w * 0.35, 0, w, 0);
      trough.addColorStop(0, 'rgba(0,0,0,0)');
      trough.addColorStop(1, 'rgba(0,0,0,0.32)');
      ctx.fillStyle = trough;
      ctx.fillRect(w * 0.35, yBase + h / (rayCount * 2.8), w * 0.65, h / (rayCount * 3.4));
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic radial Betta iris + dark limbal ring + pupil eye texture.
 */
export function createBettaEyeTexture(species: BettaSpecies): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Dark outer sclera/limbal ring
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, size, size);

  // Metallic iris ring
  const irisGrad = ctx.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.44);
  irisGrad.addColorStop(0, '#02040a');
  irisGrad.addColorStop(0.55, species.eyeColor);
  irisGrad.addColorStop(0.82, species.accentColor);
  irisGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris striations
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * size * 0.24, cy + Math.sin(a) * size * 0.24);
    ctx.lineTo(cx + Math.cos(a) * size * 0.4, cy + Math.sin(a) * size * 0.4);
    ctx.stroke();
  }

  // Deep glossy pupil
  ctx.fillStyle = '#020308';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.24, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an underwater arena floor texture with subtle caustic light ripples.
 */
export function createArenaFloorTexture(
  arena: ArenaDef,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(hashString(arena.id));

  // Radial depth gradient
  const rad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  rad.addColorStop(0, arena.floorPrimary);
  rad.addColorStop(0.75, arena.floorSecondary);
  rad.addColorStop(1, arena.fogColor);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Organic sand / stone grain
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1 + rand() * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved colosseum combat ring
  ctx.strokeStyle = arena.accentColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.29, 0, Math.PI * 2);
  ctx.stroke();

  // Inner compass star lines
  if (arena.id === 'ancient_temple' || arena.id === 'abyssal_kingdom') {
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(size / 2 + Math.cos(a) * size * 0.08, size / 2 + Math.sin(a) * size * 0.08);
      ctx.lineTo(size / 2 + Math.cos(a) * size * 0.34, size / 2 + Math.sin(a) * size * 0.34);
      ctx.stroke();
    }
  }

  // Soft caustic shimmer patches
  ctx.globalAlpha = 0.09;
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 24; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18 + rand() * 32, 10 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft radial contact shadow texture beneath each floating fish.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 8, 20, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 8, 20, 0.22)');
  grad.addColorStop(1, 'rgba(0, 8, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft glowing particle texture for plankton, bubbles, and VFX sparks.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(200,245,255,0.65)');
  grad.addColorStop(1, 'rgba(100,210,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
