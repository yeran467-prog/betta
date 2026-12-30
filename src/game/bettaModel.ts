import * as THREE from 'three';
import {
  createBettaBodyTexture,
  createBettaEyeTexture,
  createBettaFinAlphaTexture,
  createBettaFinTexture,
  createBettaScaleBumpTexture,
  createBettaScaleMaskTexture,
} from './textures';
import { BettaSpecies, FinStyle, SkinId } from './types';

export type BettaAnimState =
  | 'idle'
  | 'swim'
  | 'forward'
  | 'backward'
  | 'up'
  | 'down'
  | 'fast'
  | 'attack'
  | 'dash'
  | 'skill'
  | 'fin_storm'
  | 'defend'
  | 'dodge'
  | 'hit'
  | 'ultimate'
  | 'ko'
  | 'defeat'
  | 'victory';

export interface BettaRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoMesh: THREE.Mesh;
  torsoBasePositions: Float32Array;
  torsoBaseNormals: Float32Array;
  torsoMinX: number;
  torsoMaxX: number;
  tailAnchorX: number;
  tailAnchorY: number;
  tailMesh: THREE.Mesh;
  tailBasePositions: Float32Array;
  dorsalMesh: THREE.Mesh;
  dorsalBasePositions: Float32Array;
  analMesh: THREE.Mesh;
  analBasePositions: Float32Array;
  pectoralLeft: THREE.Mesh;
  pectoralRight: THREE.Mesh;
  pectoralLeftBase: Float32Array;
  pectoralRightBase: Float32Array;
  pectoralBaseZ: number;
  ventralLeft: THREE.Mesh;
  ventralRight: THREE.Mesh;
  ventralLeftBase: Float32Array;
  ventralRightBase: Float32Array;
  jawMesh: THREE.Mesh;
  gillLeft: THREE.Mesh;
  gillRight: THREE.Mesh;
  beardLeft: THREE.Mesh;
  beardRight: THREE.Mesh;
  eyeLeft: THREE.Group;
  eyeRight: THREE.Group;
  auraRing: THREE.Mesh | null;
  crownGroup: THREE.Group | null;
  shieldMesh: THREE.Mesh;
  bodyMat: THREE.MeshPhysicalMaterial;
  finMat: THREE.MeshPhysicalMaterial;
  pecMat: THREE.MeshPhysicalMaterial;
  animState: BettaAnimState;
  animTimer: number;
  animDuration: number;
  swimPhase: number;
  hitFlash: number;
  curSpeedMult: number;
  curWaveAmp: number;
  curPecMult: number;
  curFlare: number;
  curJawOpen: number;
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>;
  species: BettaSpecies;
}

interface AnatomyProfile {
  lenScale: number;
  depthScale: number;
  widthScale: number;
  peduncleHeight: number;
  snoutX: number;
  tailX: number;
  dorsalYAt: (x: number) => number;
  ventralYAt: (x: number) => number;
  halfWidthAt: (x: number) => number;
}

/**
 * Returns species-specific anatomical proportions matching real Betta splendens
 * varieties (muscular Plakat, massive Giant, sleek Veiltail, balanced Halfmoon,
 * plump Koi, armored Dragon, agile Crowntail, regal Cosmic).
 */
function getAnatomyProfile(style: FinStyle): AnatomyProfile {
  let lenScale = 1.0;
  let depthScale = 1.0;
  let widthScale = 1.0;
  let peduncleHeight = 0.16;

  switch (style) {
    case 'plakat':
      lenScale = 0.94;
      depthScale = 1.15;
      widthScale = 1.22;
      peduncleHeight = 0.19;
      break;
    case 'giant':
      lenScale = 1.08;
      depthScale = 1.26;
      widthScale = 1.32;
      peduncleHeight = 0.22;
      break;
    case 'koi':
      lenScale = 0.98;
      depthScale = 1.14;
      widthScale = 1.18;
      peduncleHeight = 0.185;
      break;
    case 'dragon':
      lenScale = 1.02;
      depthScale = 1.12;
      widthScale = 1.16;
      peduncleHeight = 0.185;
      break;
    case 'crowntail':
      lenScale = 1.02;
      depthScale = 1.0;
      widthScale = 0.98;
      peduncleHeight = 0.155;
      break;
    case 'veiltail':
      lenScale = 1.04;
      depthScale = 0.96;
      widthScale = 0.94;
      peduncleHeight = 0.145;
      break;
    case 'cosmic':
      lenScale = 1.06;
      depthScale = 1.1;
      widthScale = 1.08;
      peduncleHeight = 0.17;
      break;
    case 'halfmoon':
    default:
      lenScale = 1.02;
      depthScale = 1.06;
      widthScale = 1.04;
      peduncleHeight = 0.165;
      break;
  }

  const snoutX = 1.02 * lenScale;
  const tailX = -1.0 * lenScale;
  const totalLen = snoutX - tailX;

  // Normalized spine t: 0 = snout tip, 1 = caudal peduncle tip
  const dorsalAtT = (t: number): number => {
    if (t < 0.04) return (0.04 + t * 2.2) * depthScale; // upturned nose top
    if (t < 0.24) {
      // Gently sloped forehead / flattened Betta brow
      const k = (t - 0.04) / 0.2;
      return (0.128 + Math.sin(k * Math.PI * 0.5) * 0.215) * depthScale;
    }
    if (t < 0.55) {
      // Graceful arched muscular back
      const k = (t - 0.24) / 0.31;
      return (0.343 + Math.sin(k * Math.PI * 0.85) * 0.068) * depthScale;
    }
    // Smooth taper down to caudal peduncle top
    const k = (t - 0.55) / 0.45;
    return THREE.MathUtils.lerp(0.373 * depthScale, peduncleHeight, Math.pow(k, 1.15));
  };

  const ventralAtT = (t: number): number => {
    if (t < 0.04) return (0.01 - t * 1.8) * depthScale; // bottom lip curves down sharply
    if (t < 0.28) {
      // Distinct rounded Betta throat & broad thoracic chest
      const k = (t - 0.04) / 0.24;
      return (-0.062 - Math.sin(k * Math.PI * 0.5) * 0.31) * depthScale;
    }
    if (t < 0.52) {
      const k = (t - 0.28) / 0.24;
      return (-0.372 - Math.sin(k * Math.PI) * 0.032) * depthScale;
    }
    // Smooth upward taper along anal fin base to peduncle bottom
    const k = (t - 0.52) / 0.48;
    return THREE.MathUtils.lerp(-0.372 * depthScale, -peduncleHeight * 0.92, Math.pow(k, 1.12));
  };

  const halfWidthAtT = (t: number): number => {
    if (t < 0.03) return 0.02 + t * 2.4;
    if (t < 0.28) {
      // Broad cheek / operculum fullness
      const k = (t - 0.03) / 0.25;
      return (0.092 + Math.sin(k * Math.PI * 0.5) * 0.145) * widthScale;
    }
    if (t < 0.48) {
      // Thickest muscular flank
      const k = (t - 0.28) / 0.2;
      return (0.237 + Math.sin(k * Math.PI) * 0.016) * widthScale;
    }
    // Strong lateral compression toward caudal peduncle
    const k = (t - 0.48) / 0.52;
    return THREE.MathUtils.lerp(0.237 * widthScale, 0.042 * widthScale, Math.pow(k, 1.08));
  };

  const toT = (x: number): number => THREE.MathUtils.clamp((snoutX - x) / totalLen, 0, 1);

  return {
    lenScale,
    depthScale,
    widthScale,
    peduncleHeight,
    snoutX,
    tailX,
    dorsalYAt: (x: number) => dorsalAtT(toT(x)),
    ventralYAt: (x: number) => ventralAtT(toT(x)),
    halfWidthAt: (x: number) => halfWidthAtT(toT(x)),
  };
}

/**
 * Builds a high-detail custom anatomical Betta torso with pinched dorsal ridge,
 * fuller chest/belly, upturned supraterminal snout, laterally flattened caudal peduncle,
 * and bilateral seamless UVs (u: 0 head -> 1 tail, v: 0 belly -> 1 dorsal).
 */
function buildBettaTorsoGeometry(
  profile: AnatomyProfile,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
): { geo: THREE.BufferGeometry; basePositions: Float32Array; baseNormals: Float32Array } {
  const segX = 28;
  const segRing = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segX; i++) {
    const t = i / segX; // 0 = snout tip, 1 = tail peduncle
    const x = THREE.MathUtils.lerp(profile.snoutX, profile.tailX, t);
    const yTop = profile.dorsalYAt(x);
    const yBot = profile.ventralYAt(x);
    const yMid = (yTop + yBot) * 0.5;
    const halfH = Math.max(0.015, (yTop - yBot) * 0.5);
    const halfW = profile.halfWidthAt(x);

    // Subtle snout cap & tail peduncle closure
    const capScale = i === 0 ? 0.12 : i === segX ? 0.86 : 1.0;

    for (let j = 0; j <= segRing; j++) {
      // Angle around cross-section: 0 = dorsal top, PI/2 = left flank (+Z), PI = belly, 3PI/2 = right flank (-Z)
      const theta = (j / segRing) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Pinch dorsal ridge slightly narrower than plump rounded chest/belly (real fish anatomy!)
      const ridgeNarrow = cosT > 0 ? 1.0 - 0.24 * Math.pow(cosT, 2) : 1.0 - 0.08 * Math.pow(-cosT, 2);
      const vy = yMid + cosT * halfH * capScale;
      const vz = sinT * halfW * ridgeNarrow * capScale;

      // Very slight anatomical cheek bump around operculum (t ≈ 0.20..0.30)
      const cheek = Math.exp(-Math.pow((t - 0.24) / 0.065, 2)) * Math.abs(sinT) * 0.018 * profile.widthScale;

      positions.push(x, vy, vz + Math.sign(sinT) * cheek);

      // Mirror V bilaterally so both left & right flanks receive full clean scale/koi patterns with zero seam!
      const vCoord = 0.5 + 0.5 * cosT; // 1.0 at dorsal top, 0.5 at mid-flank, 0.0 at belly
      uvs.push(t, vCoord);
    }
  }

  const stride = segRing + 1;
  for (let i = 0; i < segX; i++) {
    for (let j = 0; j < segRing; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  disposables.push(geo);

  const normals = geo.attributes.normal.array as Float32Array;
  return {
    geo,
    basePositions: new Float32Array(positions),
    baseNormals: new Float32Array(normals),
  };
}

/**
 * Builds distinct variety-specific fin geometries with high segment density,
 * true anatomical base curves locking dorsal & anal fins onto the torso spine,
 * distinct Halfmoon 180° D-shape, Crowntail spiky protruding rays, compact Plakat,
 * cascading Veiltail, broad Giant, armored Dragon, rounded Koi, and pleated Cosmic rosetail!
 */
function buildFanFinGeometry(
  style: FinStyle,
  kind: 'caudal' | 'dorsal' | 'anal' | 'ventral' | 'pectoral',
  profile: AnatomyProfile,
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>,
): { geo: THREE.BufferGeometry; basePositions: Float32Array } {
  const segR = kind === 'caudal' ? 20 : kind === 'dorsal' || kind === 'anal' ? 12 : kind === 'ventral' ? 10 : 8;
  const segA = kind === 'caudal' ? 32 : kind === 'dorsal' ? 20 : kind === 'anal' ? 22 : kind === 'ventral' ? 6 : 10;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segA; i++) {
    const v = i / segA; // 0 -> 1 across fan sweep
    for (let j = 0; j <= segR; j++) {
      const u = j / segR; // 0 (root) -> 1 (outer margin)
      let x = 0;
      let y = 0;
      let z = 0;

      if (kind === 'caudal') {
        if (style === 'halfmoon') {
          // Authentic show-grade 180° Halfmoon D-shape: straight vertical leading edges!
          const angle = (v - 0.5) * Math.PI * 0.99; // -89° to +89°
          const radius = 1.88;
          const ruffle = Math.sin(v * Math.PI * 22) * 0.042 * u * u;
          const rayRidge = Math.sin(v * Math.PI * 30) * 0.022 * u;
          const r = u * radius * (0.97 + 0.03 * Math.cos(angle * 2));
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r + (v - 0.5) * 0.06 * (1 - u);
          z = ruffle + rayRidge;
        } else if (style === 'crowntail') {
          // Dramatic 11-ray Crowntail: deeply scalloped webbing + bold protruding bony spines!
          const spread = 1.38;
          const angle = (v - 0.5) * 2 * spread;
          const rayCount = 11;
          // Sharp spikes at exact UV centers matching createBettaFinTexture/Alpha
          const rayWave = Math.abs(Math.sin(v * Math.PI * rayCount));
          const spikeMask = Math.pow(rayWave, 2.8); // sharp needle ray peaks
          const baseLen = 1.36;
          const spineExtra = 0.64 * spikeMask;
          const outerFactor = Math.max(0, (u - 0.54) / 0.46);
          const scalloped = 1.0 - (1.0 - spikeMask) * 0.28 * outerFactor;
          const r = u * (baseLen + spineExtra * outerFactor) * scalloped;
          // Raised 3D bony ray relief along Z so spines catch crisp highlights!
          const ribRelief = spikeMask * 0.042 * (0.25 + 0.75 * u);
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r;
          z = ribRelief + Math.sin(v * Math.PI * 8) * 0.02 * u;
        } else if (style === 'plakat') {
          // Short, broad, muscular fighter D-spade tail
          const angle = (v - 0.5) * Math.PI * 0.88;
          const radius = 0.94 * profile.lenScale;
          const r = u * radius * (0.92 + 0.08 * Math.cos(angle * 1.2));
          const rayRidge = Math.sin(v * Math.PI * 22) * 0.015 * u;
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r;
          z = rayRidge;
        } else if (style === 'veiltail') {
          // Long, lush, cascading teardrop veil sweeping downward
          const angle = (v - 0.5) * 1.72;
          const maxLen = 2.18 * (0.86 + 0.22 * (1 - v)); // lower veil flows longest
          const droop = -0.92 * u * u * (0.65 + 0.35 * (1 - v));
          const r = u * maxLen * (0.88 + 0.12 * Math.cos(angle * 0.8));
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r + droop;
          z = Math.sin(v * Math.PI * 10) * 0.065 * u * u;
        } else if (style === 'giant') {
          // Broad, sturdy HMPK tail scaled proportionally to the massive Giant body
          const angle = (v - 0.5) * Math.PI * 0.92;
          const radius = 1.48 * profile.lenScale;
          const r = u * radius * (0.94 + 0.06 * Math.cos(angle * 1.3));
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r;
          z = Math.sin(v * Math.PI * 18) * 0.028 * u;
        } else if (style === 'dragon') {
          // Bold armored Halfmoon-Plakat fan with subtle regal scallop
          const angle = (v - 0.5) * Math.PI * 0.94;
          const scallop = Math.abs(Math.sin(v * Math.PI * 14)) * 0.09 * Math.max(0, (u - 0.72) / 0.28);
          const r = u * (1.62 + scallop);
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r;
          z = Math.sin(v * Math.PI * 16) * 0.032 * u;
        } else if (style === 'koi') {
          // Show-grade rounded Koi HMPK / Halfmoon fan
          const angle = (v - 0.5) * Math.PI * 0.94;
          const r = u * 1.44 * (0.94 + 0.06 * Math.cos(angle * 1.15));
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r;
          z = Math.sin(v * Math.PI * 14) * 0.03 * u;
        } else {
          // Cosmic Rosetail (>188° lavish pleated silk fan + trailing star filaments!)
          const angle = (v - 0.5) * Math.PI * 1.04;
          const filament = Math.pow(Math.abs(Math.sin(v * Math.PI * 12)), 3.2) * 0.28 * Math.max(0, (u - 0.7) / 0.3);
          const r = u * (2.15 + filament);
          // Lush layered rosetail pleating waves
          const pleat = Math.sin(v * Math.PI * 18) * 0.14 * Math.pow(u, 1.4);
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r;
          z = pleat;
        }
      } else if (kind === 'dorsal') {
        // Locked directly onto the torso's true dorsal ridge curve!
        const xStart = 0.24 * profile.lenScale;
        const xEnd = -0.82 * profile.lenScale;
        const bx = THREE.MathUtils.lerp(xStart, xEnd, v);
        const by = profile.dorsalYAt(bx) - 0.03;

        const lenScale =
          style === 'plakat'
            ? 0.58
            : style === 'giant'
              ? 0.76
              : style === 'koi'
                ? 0.82
                : style === 'crowntail'
                  ? 1.06
                  : style === 'cosmic'
                    ? 1.32
                    : style === 'halfmoon'
                      ? 1.16
                      : 1.04;

        const arch = Math.sin(v * Math.PI * 0.92 + 0.14);
        const spike =
          style === 'crowntail'
            ? Math.pow(Math.abs(Math.sin(v * Math.PI * 9)), 2.6) * 0.34 * u
            : style === 'cosmic'
              ? Math.sin(v * Math.PI * 14) * 0.08 * u
              : 0;
        const scallopRetract =
          style === 'crowntail'
            ? 1 - (1 - Math.pow(Math.abs(Math.sin(v * Math.PI * 9)), 2.4)) * 0.2 * Math.max(0, (u - 0.58) / 0.42)
            : 1;

        const height = (0.62 + arch * 0.52) * lenScale * scallopRetract + spike;
        const sweepBack = -u * (0.28 + v * (style === 'halfmoon' || style === 'cosmic' ? 0.62 : 0.46)) * lenScale;
        x = bx + sweepBack;
        y = by + u * height;
        z = (style === 'cosmic' ? Math.sin(v * Math.PI * 12) * 0.065 : Math.sin(v * Math.PI * 6) * 0.024) * u;
      } else if (kind === 'anal') {
        // Broad keel fin locked cleanly along the torso belly curve!
        const xStart = 0.18 * profile.lenScale;
        const xEnd = -0.84 * profile.lenScale;
        const bx = THREE.MathUtils.lerp(xStart, xEnd, v);
        const by = profile.ventralYAt(bx) + 0.03;

        const lenScale =
          style === 'plakat'
            ? 0.56
            : style === 'giant'
              ? 0.78
              : style === 'koi'
                ? 0.84
                : style === 'veiltail'
                  ? 1.24
                  : style === 'cosmic'
                    ? 1.3
                    : style === 'halfmoon'
                      ? 1.14
                      : 1.02;

        const rearDrop = 0.58 + Math.pow(v, 0.75) * 0.62;
        const spike =
          style === 'crowntail'
            ? Math.pow(Math.abs(Math.sin(v * Math.PI * 10)), 2.6) * 0.34 * u
            : 0;
        const scallopRetract =
          style === 'crowntail'
            ? 1 - (1 - Math.pow(Math.abs(Math.sin(v * Math.PI * 10)), 2.4)) * 0.2 * Math.max(0, (u - 0.58) / 0.42)
            : 1;

        const depth = rearDrop * lenScale * scallopRetract + spike;
        const sweepBack = -u * (0.2 + v * 0.52) * lenScale;
        x = bx + sweepBack;
        y = by - u * depth;
        z = (style === 'cosmic' ? Math.sin(v * Math.PI * 12) * 0.065 : Math.sin(v * Math.PI * 6) * 0.024) * u;
      } else if (kind === 'ventral') {
        // Iconic Betta long twin pointed pelvic/ventral sword ribbons
        const ribbonLen =
          style === 'plakat' ? 0.62 : style === 'giant' ? 0.78 : style === 'cosmic' ? 1.18 : 0.96;
        const width = 0.22 * (1 - Math.pow(u, 0.85) * 0.88);
        x = (v - 0.5) * width - u * 0.46;
        y = -u * ribbonLen;
        z = Math.sin(u * Math.PI) * 0.03;
      } else {
        // Sculpted fan-shaped pectoral swimming fin (attached behind gill plate)
        const pecLen = style === 'giant' ? 0.76 : style === 'plakat' ? 0.6 : 0.68;
        const angle = (v - 0.5) * 1.48;
        const r = u * pecLen * (0.78 + 0.22 * Math.sin(v * Math.PI));
        x = -Math.cos(angle) * r;
        y = Math.sin(angle) * r - u * 0.08;
        // Delicate concave cup contour like a real translucent swimming wing
        z = Math.sin(v * Math.PI) * 0.055 * u;
      }

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segR + 1;
  for (let i = 0; i < segA; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  disposables.push(geo);

  return { geo, basePositions: new Float32Array(positions) };
}

/**
 * Extends MeshPhysicalMaterial with a custom GLSL shader for photorealistic
 * Betta fish scales: view-dependent Fresnel iridescence, per-scale metallic glint
 * sparkles (dazzling on Galaxy/Cosmic/Avatar/Copper/Dragon), and animated
 * underwater caustic light ribbons drifting across the body flanks.
 */
function applyBodyScaleShader(
  mat: THREE.MeshPhysicalMaterial,
  species: BettaSpecies,
  scaleMask: THREE.Texture,
): void {
  const isGalaxy =
    species.pattern === 'galaxy' || species.pattern === 'cosmic' || species.pattern === 'avatar';
  const isMetallic =
    species.pattern === 'copper' || species.pattern === 'dragon' || species.pattern === 'samurai';
  const iridColor = new THREE.Color(species.iridescenceColor);
  const accentColor = new THREE.Color(species.accentColor);
  const shimmerAmt = isGalaxy ? 1.15 : isMetallic ? 0.92 : species.rarity === 'MYTHICAL' ? 1.0 : 0.48;

  mat.customProgramCacheKey = () => `betta_body_shader_v3_${species.pattern}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uIridColor = { value: iridColor };
    shader.uniforms.uAccentColor = { value: accentColor };
    shader.uniforms.uScaleMask = { value: scaleMask };
    shader.uniforms.uShimmer = { value: shimmerAmt };
    shader.uniforms.uIsGalaxy = { value: isGalaxy ? 1.0 : 0.0 };
    mat.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vScaleUv;
        varying vec3 vBettaWorldPos;
        varying vec3 vBettaWorldNorm;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vScaleUv = uv;
        vec4 bwp = modelMatrix * vec4(transformed, 1.0);
        vBettaWorldPos = bwp.xyz;
        vBettaWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uIridColor;
        uniform vec3 uAccentColor;
        uniform sampler2D uScaleMask;
        uniform float uShimmer;
        uniform float uIsGalaxy;
        varying vec2 vScaleUv;
        varying vec3 vBettaWorldPos;
        varying vec3 vBettaWorldNorm;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 sMask = texture2D(uScaleMask, vScaleUv).rgb;
        vec3 viewDirW = normalize(cameraPosition - vBettaWorldPos);
        vec3 nW = normalize(vBettaWorldNorm);
        float ndotv = clamp(abs(dot(nW, viewDirW)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.5);

        // View-dependent thin-film iridescence shifting across overlapping scales
        vec3 iridShift = mix(uIridColor, uAccentColor, smoothstep(0.15, 0.85, fresnel));
        totalEmissiveRadiance += iridShift * fresnel * (0.28 + sMask.r * 0.62) * uShimmer;

        // Per-scale metallic sparkle glint (vivid star-scale flicker on Galaxy/Koi Galaxy/Cosmic)
        float glintWave = sin(uTime * 3.4 + sMask.b * 34.0 + vScaleUv.x * 26.0 + vScaleUv.y * 14.0);
        float sparkle = pow(clamp(glintWave * 0.5 + 0.5, 0.0, 1.0), 10.0) * sMask.r;
        float galaxyBoost = mix(0.28, 1.15, uIsGalaxy);
        totalEmissiveRadiance += mix(uIridColor, vec3(1.0, 0.98, 0.9), 0.55) * sparkle * galaxyBoost * uShimmer;

        // Soft animated underwater caustic light ripples along upper flanks
        float topMask = smoothstep(0.32, 0.92, vScaleUv.y);
        float c1 = sin(vBettaWorldPos.x * 5.2 + uTime * 1.9 + sin(vBettaWorldPos.z * 3.7 - uTime * 1.2));
        float c2 = cos(vBettaWorldPos.x * 3.1 - uTime * 1.4 + vBettaWorldPos.y * 4.5);
        float caustic = pow(clamp(0.5 + 0.5 * (c1 * c2), 0.0, 1.0), 5.0) * topMask;
        totalEmissiveRadiance += vec3(0.45, 0.88, 1.0) * caustic * 0.24;`,
      );
  };
}

/**
 * Extends MeshPhysicalMaterial with a custom GLSL shader for silky translucent
 * Betta fins featuring backlit subsurface scattering glow, crisp bony fin-ray
 * highlights, grazing-angle pearlescent rim sheen, and optional galaxy flecks.
 */
function applyFinTranslucencyShader(
  mat: THREE.MeshPhysicalMaterial,
  species: BettaSpecies,
  isPectoral: boolean,
): void {
  const isGalaxy =
    species.pattern === 'galaxy' || species.pattern === 'cosmic' || species.pattern === 'avatar';
  const isCrowntail = species.finStyle === 'crowntail';
  const rayCount = isCrowntail ? 11.0 : species.finStyle === 'plakat' ? 22.0 : 30.0;
  const subColor = new THREE.Color(species.secondaryColor).lerp(new THREE.Color(species.iridescenceColor), 0.45);
  const edgeColor = new THREE.Color(species.iridescenceColor);
  const translucency = isPectoral ? 0.65 : isCrowntail ? 0.58 : species.finStyle === 'plakat' ? 0.38 : 0.62;

  mat.customProgramCacheKey = () =>
    `betta_fin_shader_v3_${isCrowntail ? 'ct' : 'silk'}_${isPectoral ? 'pec' : 'main'}_${isGalaxy ? 'gx' : 'std'}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uSubColor = { value: subColor };
    shader.uniforms.uEdgeColor = { value: edgeColor };
    shader.uniforms.uRayCount = { value: rayCount };
    shader.uniforms.uTranslucency = { value: translucency };
    shader.uniforms.uSparkle = { value: isGalaxy ? 0.8 : 0.2 };
    mat.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vFinUv;
        varying vec3 vFinWorldPos;
        varying vec3 vFinWorldNorm;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vFinUv = uv;
        vec4 fwp = modelMatrix * vec4(transformed, 1.0);
        vFinWorldPos = fwp.xyz;
        vFinWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uSubColor;
        uniform vec3 uEdgeColor;
        uniform float uRayCount;
        uniform float uTranslucency;
        uniform float uSparkle;
        varying vec2 vFinUv;
        varying vec3 vFinWorldPos;
        varying vec3 vFinWorldNorm;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 fViewDir = normalize(cameraPosition - vFinWorldPos);
        vec3 fNorm = normalize(vFinWorldNorm);
        // Backlit subsurface scattering glow from overhead/rear water light
        vec3 sunDir = normalize(vec3(0.25, 0.92, -0.35));
        float backLight = pow(clamp(dot(-fViewDir, sunDir) * 0.5 + 0.5, 0.0, 1.0), 2.2);
        float tipThin = smoothstep(0.18, 0.96, vFinUv.x);
        float sss = backLight * tipThin * uTranslucency;
        totalEmissiveRadiance += uSubColor * sss * 0.62;

        // Grazing-angle pearlescent silk edge sheen
        float finFresnel = pow(1.0 - abs(dot(fNorm, fViewDir)), 2.2);
        totalEmissiveRadiance += uEdgeColor * finFresnel * (0.25 + 0.35 * tipThin);

        // Subtle luminous bony ray highlight along radial fin rays
        float rayRib = pow(clamp(0.5 + 0.5 * cos(vFinUv.y * uRayCount * 6.28318), 0.0, 1.0), 6.0);
        totalEmissiveRadiance += uEdgeColor * rayRib * (0.14 + 0.16 * (1.0 - tipThin));

        // Starlight micro-glint across cosmic / galaxy / avatar fins
        float fNoise = sin(vFinUv.x * 48.0 + uTime * 2.2) * cos(vFinUv.y * 62.0 - uTime * 1.7);
        float fSpark = pow(clamp(fNoise, 0.0, 1.0), 12.0);
        totalEmissiveRadiance += mix(uEdgeColor, vec3(1.0), 0.5) * fSpark * uSparkle * tipThin;`,
      );
  };
}

/**
 * Traveling carangiform/subcarangiform S-wave displacement function.
 * Head stays composed & steady while the wave smoothly amplifies to the caudal peduncle!
 */
function evalSpineWaveZ(x: number, minX: number, maxX: number, phase: number, amp: number): number {
  const s = THREE.MathUtils.clamp((maxX - x) / Math.max(0.01, maxX - minX), 0, 1);
  // Subtle head counter-yaw, strong graceful whip along posterior body
  const env = Math.max(0, s - 0.14);
  const strength = env * env * 0.31 + (s < 0.14 ? 0.012 * (1 - s / 0.14) : 0);
  return Math.sin(phase - s * 3.05) * strength * amp;
}

/**
 * Assembles a photorealistic composite 3D Betta Fish model facing +X.
 * Includes: anatomical sculpted torso, upturned articulated jaw/mouth,
 * detailed multi-layer eyes with radial iris & clear cornea dome, flaring operculum
 * gill plates + dark branchiostegal beard membrane, seamless wave-locked caudal tail,
 * dorsal fin, anal fin, sculpted pectoral wings, waving ventral/pelvic ribbons,
 * custom PBR scale & translucency shaders, optional aura ring, crown, and Bubble Shield.
 */
export function createBettaModel(
  species: BettaSpecies,
  maxAnisotropy: number,
  options?: {
    evolution?: number;
    skin?: SkinId;
    isBoss?: boolean;
  },
): BettaRig {
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const evolution = options?.evolution ?? 0;
  const skin = options?.skin ?? 'none';
  const isBoss = options?.isBoss ?? false;
  const profile = getAnatomyProfile(species.finStyle);

  const bodyTex = createBettaBodyTexture(species, maxAnisotropy);
  const finTex = createBettaFinTexture(species, maxAnisotropy);
  const scaleBumpTex = createBettaScaleBumpTexture(maxAnisotropy);
  const scaleMaskTex = createBettaScaleMaskTexture(species, maxAnisotropy);
  const finAlphaTex = createBettaFinAlphaTexture(species, maxAnisotropy);
  const eyeTex = createBettaEyeTexture(species);
  disposables.push(bodyTex, finTex, scaleBumpTex, scaleMaskTex, finAlphaTex, eyeTex);

  const isMetallic =
    species.pattern === 'copper' || species.pattern === 'samurai' || species.pattern === 'dragon';
  const isGalaxy =
    species.pattern === 'galaxy' || species.pattern === 'cosmic' || species.pattern === 'avatar';

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: bodyTex,
    bumpMap: scaleBumpTex,
    bumpScale: species.pattern === 'dragon' ? 0.068 : 0.052,
    roughness: isMetallic ? 0.18 : isGalaxy ? 0.22 : 0.28,
    metalness: species.pattern === 'copper' || species.pattern === 'samurai' ? 0.76 : isGalaxy ? 0.56 : species.pattern === 'dragon' ? 0.45 : 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    iridescence: 1.0,
    iridescenceIOR: 1.48,
    iridescenceThicknessRange: [180, 480],
    emissive: new THREE.Color(species.primaryColor),
    emissiveIntensity: species.rarity === 'MYTHICAL' ? 0.24 : 0.1,
  });
  applyBodyScaleShader(bodyMat, species, scaleMaskTex);

  const finMat = new THREE.MeshPhysicalMaterial({
    map: finTex,
    alphaMap: finAlphaTex,
    transparent: true,
    opacity: species.finStyle === 'plakat' || species.finStyle === 'giant' ? 0.94 : species.finStyle === 'crowntail' ? 0.96 : 0.88,
    alphaTest: species.finStyle === 'crowntail' ? 0.08 : 0.02,
    roughness: 0.28,
    metalness: isGalaxy ? 0.34 : 0.16,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
    iridescence: 0.88,
    iridescenceIOR: 1.38,
    emissive: new THREE.Color(species.secondaryColor),
    emissiveIntensity: species.rarity === 'MYTHICAL' || isBoss ? 0.26 : 0.12,
  });
  applyFinTranslucencyShader(finMat, species, false);

  const pecMat = finMat.clone();
  pecMat.opacity = 0.62;
  applyFinTranslucencyShader(pecMat, species, true);

  disposables.push(bodyMat, finMat, pecMat);

  // 1. Anatomical Sculpted Betta Torso
  const torsoData = buildBettaTorsoGeometry(profile, disposables);
  const torsoMesh = new THREE.Mesh(torsoData.geo, bodyMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyGroup.add(torsoMesh);

  // 2. Articulated Upturned Lower Jaw (Supraterminal Betta mouth)
  const jawGeo = new THREE.SphereGeometry(0.115 * profile.widthScale, 12, 10);
  jawGeo.scale(1.18, 0.55, 0.88);
  jawGeo.translate(0.06, -0.015, 0);
  const jawMat = new THREE.MeshPhysicalMaterial({
    color: species.finStyle === 'koi' ? '#dc2626' : species.primaryColor,
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 0.85,
  });
  const jawMesh = new THREE.Mesh(jawGeo, jawMat);
  jawMesh.position.set(profile.snoutX - 0.12, -0.01 * profile.depthScale, 0);
  jawMesh.rotation.z = 0.34; // Characteristic upturned pout
  bodyGroup.add(jawMesh);
  disposables.push(jawGeo, jawMat);

  // 3. Detailed Multi-Layer Realistic Eyes (socket + striated iris + glossy cornea dome + catchlight)
  const socketGeo = new THREE.TorusGeometry(0.088, 0.02, 8, 18);
  const socketMat = new THREE.MeshStandardMaterial({
    color: '#05080f',
    roughness: 0.55,
    metalness: 0.1,
  });
  const eyeBallGeo = new THREE.SphereGeometry(0.082, 16, 14);
  const eyeBallMat = new THREE.MeshStandardMaterial({
    map: eyeTex,
    roughness: 0.18,
    metalness: 0.25,
    emissive: new THREE.Color(species.accentColor),
    emissiveIntensity: species.rarity === 'MYTHICAL' || isBoss ? 0.32 : 0.06,
  });
  const corneaGeo = new THREE.SphereGeometry(0.089, 14, 12);
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.22,
    roughness: 0.02,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });
  const glintGeo = new THREE.SphereGeometry(0.019, 8, 8);
  const glintSmallGeo = new THREE.SphereGeometry(0.01, 6, 6);
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  disposables.push(socketGeo, socketMat, eyeBallGeo, eyeBallMat, corneaGeo, corneaMat, glintGeo, glintSmallGeo, glintMat);

  const eyeX = profile.snoutX * 0.67;
  const eyeY = 0.082 * profile.depthScale;
  const eyeZ = profile.halfWidthAt(eyeX) * 0.86;

  const makeEye = (side: number): THREE.Group => {
    const grp = new THREE.Group();
    grp.position.set(eyeX, eyeY, side * eyeZ);
    const socket = new THREE.Mesh(socketGeo, socketMat);
    socket.rotation.y = side > 0 ? 0.24 : Math.PI - 0.24;
    socket.position.z = -side * 0.012;

    const eyeball = new THREE.Mesh(eyeBallGeo, eyeBallMat);
    // SphereGeometry UV center (0.5, 0.5) sits at +X; rotate so iris faces outward (+/-Z) and slightly forward (+X)
    eyeball.rotation.y = side > 0 ? -Math.PI * 0.5 + 0.16 : Math.PI * 0.5 - 0.16;

    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(0.038, 0.036, side * 0.072);
    const glint2 = new THREE.Mesh(glintSmallGeo, glintMat);
    glint2.position.set(-0.024, -0.026, side * 0.074);

    grp.add(socket, eyeball, cornea, glint, glint2);
    return grp;
  };
  const eyeLeft = makeEye(1);
  const eyeRight = makeEye(-1);
  bodyGroup.add(eyeLeft, eyeRight);

  // 4. Sculpted Operculum Gill Covers + Flaring Branchiostegal Beard Membrane
  const gillX = profile.snoutX * 0.44;
  const gillZ = profile.halfWidthAt(gillX) * 0.92;
  const gillGeo = new THREE.SphereGeometry(0.185 * profile.depthScale, 12, 10, 0, Math.PI, 0, Math.PI);
  gillGeo.scale(1.08, 1.32, 0.3);
  const gillMat = new THREE.MeshPhysicalMaterial({
    color: species.finStyle === 'koi' ? '#dc2626' : species.primaryColor,
    roughness: 0.26,
    metalness: isMetallic ? 0.55 : 0.22,
    clearcoat: 0.9,
    iridescence: 0.65,
    emissive: new THREE.Color(species.accentColor),
    emissiveIntensity: 0.06,
  });

  const beardGeo = new THREE.CircleGeometry(0.16 * profile.depthScale, 12, -Math.PI * 0.78, Math.PI * 0.95);
  const beardMat = new THREE.MeshStandardMaterial({
    color: '#07090f',
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  disposables.push(gillGeo, gillMat, beardGeo, beardMat);

  const gillLeft = new THREE.Mesh(gillGeo, gillMat);
  gillLeft.position.set(gillX, -0.025 * profile.depthScale, gillZ);
  gillLeft.rotation.y = 0.18;
  const gillRight = new THREE.Mesh(gillGeo, gillMat);
  gillRight.position.set(gillX, -0.025 * profile.depthScale, -gillZ);
  gillRight.rotation.y = Math.PI - 0.18;

  const beardLeft = new THREE.Mesh(beardGeo, beardMat);
  beardLeft.position.set(gillX + 0.04, -0.17 * profile.depthScale, gillZ * 0.72);
  beardLeft.rotation.set(0.28, 0.15, -0.25);
  const beardRight = new THREE.Mesh(beardGeo, beardMat);
  beardRight.position.set(gillX + 0.04, -0.17 * profile.depthScale, -gillZ * 0.72);
  beardRight.rotation.set(-0.28, -0.15, -0.25);

  bodyGroup.add(gillLeft, gillRight, beardLeft, beardRight);

  // 5. Flowing Variety-Specific Caudal Tail (anchored flush inside peduncle)
  const tailAnchorX = profile.tailX + 0.11;
  const tailAnchorY = 0.01;
  const tailData = buildFanFinGeometry(species.finStyle, 'caudal', profile, disposables);
  const tailMesh = new THREE.Mesh(tailData.geo, finMat);
  tailMesh.position.set(tailAnchorX, tailAnchorY, 0);
  tailMesh.renderOrder = 2;
  bodyGroup.add(tailMesh);

  // 6. Sweeping Dorsal Fin (Sirip Punggung — locked directly along dorsal spine)
  const dorsalData = buildFanFinGeometry(species.finStyle, 'dorsal', profile, disposables);
  const dorsalMesh = new THREE.Mesh(dorsalData.geo, finMat);
  dorsalMesh.renderOrder = 2;
  bodyGroup.add(dorsalMesh);

  // 7. Broad Keel Anal Fin (Sirip Dubur — locked directly along ventral belly)
  const analData = buildFanFinGeometry(species.finStyle, 'anal', profile, disposables);
  const analMesh = new THREE.Mesh(analData.geo, finMat);
  analMesh.renderOrder = 2;
  bodyGroup.add(analMesh);

  // 8. Sculpted Subdivided Pectoral Fins (Sirip Dada)
  const pecX = profile.snoutX * 0.34;
  const pecBaseZ = profile.halfWidthAt(pecX) * 0.94;
  const pecDataL = buildFanFinGeometry(species.finStyle, 'pectoral', profile, disposables);
  const pecDataR = buildFanFinGeometry(species.finStyle, 'pectoral', profile, disposables);
  const pectoralLeft = new THREE.Mesh(pecDataL.geo, pecMat);
  pectoralLeft.position.set(pecX, -0.075 * profile.depthScale, pecBaseZ);
  pectoralLeft.rotation.y = 0.56;
  pectoralLeft.renderOrder = 3;

  const pectoralRight = new THREE.Mesh(pecDataR.geo, pecMat);
  pectoralRight.position.set(pecX, -0.075 * profile.depthScale, -pecBaseZ);
  pectoralRight.rotation.y = -0.56;
  pectoralRight.renderOrder = 3;
  bodyGroup.add(pectoralLeft, pectoralRight);

  // 9. Twin Flowing Ventral / Pelvic Fins (Sirip Perut)
  const ventX = profile.snoutX * 0.25;
  const ventY = profile.ventralYAt(ventX) + 0.04;
  const ventDataL = buildFanFinGeometry(species.finStyle, 'ventral', profile, disposables);
  const ventDataR = buildFanFinGeometry(species.finStyle, 'ventral', profile, disposables);
  const ventralLeft = new THREE.Mesh(ventDataL.geo, finMat);
  ventralLeft.position.set(ventX, ventY, 0.078 * profile.widthScale);
  ventralLeft.rotation.x = 0.16;
  ventralLeft.renderOrder = 2;

  const ventralRight = new THREE.Mesh(ventDataR.geo, finMat);
  ventralRight.position.set(ventX, ventY, -0.078 * profile.widthScale);
  ventralRight.rotation.x = -0.16;
  ventralRight.renderOrder = 2;
  bodyGroup.add(ventralLeft, ventralRight);

  // 10. Optional Aura Ring (skins, evolution, mythical, bosses)
  let auraRing: THREE.Mesh | null = null;
  const skinColor =
    skin === 'golden_fins'
      ? '#fbbf24'
      : skin === 'sakura_mist'
        ? '#f472b6'
        : skin === 'void_halo'
          ? '#a78bfa'
          : skin === 'azure_aura'
            ? '#22d3ee'
            : isBoss
              ? species.accentColor
              : evolution >= 1 || species.rarity === 'MYTHICAL'
                ? species.iridescenceColor
                : null;

  if (skinColor) {
    const auraGeo = new THREE.TorusGeometry(1.58 * profile.lenScale, 0.03, 10, 56);
    const auraMat = new THREE.MeshBasicMaterial({
      color: skinColor,
      transparent: true,
      opacity: isBoss ? 0.62 : 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    auraRing = new THREE.Mesh(auraGeo, auraMat);
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.set(-0.2, -0.1, 0);
    root.add(auraRing);
    disposables.push(auraGeo, auraMat);
  }

  // 11. Sovereign / Boss Crown Crest
  let crownGroup: THREE.Group | null = null;
  if (evolution >= 2 || isBoss) {
    crownGroup = new THREE.Group();
    crownGroup.position.set(profile.snoutX * 0.4, profile.dorsalYAt(profile.snoutX * 0.4) + 0.19, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: isBoss ? species.accentColor : '#fbbf24',
      metalness: 0.92,
      roughness: 0.16,
      emissive: new THREE.Color(isBoss ? species.accentColor : '#d97706'),
      emissiveIntensity: 0.45,
    });
    const baseGeo = new THREE.TorusGeometry(0.155, 0.024, 8, 20);
    const base = new THREE.Mesh(baseGeo, crownMat);
    base.rotation.x = Math.PI / 2;
    crownGroup.add(base);
    const spikeGeo = new THREE.ConeGeometry(0.038, 0.175, 6);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, crownMat);
      sp.position.set(Math.cos(a) * 0.145, 0.088, Math.sin(a) * 0.145);
      crownGroup.add(sp);
    }
    bodyGroup.add(crownGroup);
    disposables.push(crownMat, baseGeo, spikeGeo);
  }

  // 12. Bubble Shield Dome
  const shieldGeo = new THREE.SphereGeometry(1.86 * profile.lenScale, 24, 18);
  const shieldMat = new THREE.MeshPhysicalMaterial({
    color: '#a5f3fc',
    transparent: true,
    opacity: 0.34,
    roughness: 0.06,
    metalness: 0.1,
    iridescence: 1.0,
    emissive: new THREE.Color('#22d3ee'),
    emissiveIntensity: 0.45,
    depthWrite: false,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.visible = false;
  shieldMesh.renderOrder = 5;
  shieldMesh.position.set(-0.25, 0, 0);
  root.add(shieldMesh);
  disposables.push(shieldGeo, shieldMat);

  const evoScale = 1 + evolution * 0.07;
  const bossScale = isBoss ? 1.28 : 1.0;
  root.scale.setScalar(species.scale * evoScale * bossScale);

  return {
    root,
    bodyGroup,
    torsoMesh,
    torsoBasePositions: torsoData.basePositions,
    torsoBaseNormals: torsoData.baseNormals,
    torsoMinX: profile.tailX,
    torsoMaxX: profile.snoutX,
    tailAnchorX,
    tailAnchorY,
    tailMesh,
    tailBasePositions: tailData.basePositions,
    dorsalMesh,
    dorsalBasePositions: dorsalData.basePositions,
    analMesh,
    analBasePositions: analData.basePositions,
    pectoralLeft,
    pectoralRight,
    pectoralLeftBase: pecDataL.basePositions,
    pectoralRightBase: pecDataR.basePositions,
    pectoralBaseZ: pecBaseZ,
    ventralLeft,
    ventralRight,
    ventralLeftBase: ventDataL.basePositions,
    ventralRightBase: ventDataR.basePositions,
    jawMesh,
    gillLeft,
    gillRight,
    beardLeft,
    beardRight,
    eyeLeft,
    eyeRight,
    auraRing,
    crownGroup,
    shieldMesh,
    bodyMat,
    finMat,
    pecMat,
    animState: 'swim',
    animTimer: 0,
    animDuration: 0,
    swimPhase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    curSpeedMult: 1.0,
    curWaveAmp: 1.0,
    curPecMult: 1.0,
    curFlare: 0.14,
    curJawOpen: 0.0,
    disposables,
    species,
  };
}

export function triggerBettaAnim(rig: BettaRig, state: BettaAnimState, duration: number): void {
  rig.animState = state;
  rig.animTimer = 0;
  rig.animDuration = duration;
}

/**
 * Updates natural full-body swimming kinematics:
 * 1. Smoothly damped locomotion parameters (zero abrupt snaps between states).
 * 2. Carangiform traveling S-wave across the anatomical torso vertices + dynamic normals.
 * 3. Tail root mathematically locked to the exact displaced peduncle position & slope.
 * 4. Dorsal & anal fin roots locked seamlessly to the torso spine wave, billowing outward.
 * 5. Sculpted pectoral figure-8 sculling & trailing ribbon waves on twin ventral fins.
 * 6. Natural operculum breathing, combat gill flare + dark beard reveal, jaw motion,
 *    subtle eye micro-tracking, and shader uniform time updates.
 */
export function updateBettaAnimation(rig: BettaRig, dt: number, elapsed: number): void {
  rig.animTimer += dt;

  const loopingStates: BettaAnimState[] = [
    'idle',
    'swim',
    'forward',
    'backward',
    'up',
    'down',
    'fast',
    'ko',
    'defeat',
    'victory',
    'defend',
  ];
  if (!loopingStates.includes(rig.animState) && rig.animTimer >= rig.animDuration) {
    rig.animState = 'idle';
    rig.animTimer = 0;
  }

  let targetSpeed = 1.0;
  let targetAmp = 1.0;
  let targetPec = 1.0;
  let targetFlare = 0.14;
  let targetJaw = 0.0;
  let bodyPitch = 0;
  let bodyRoll = 0;
  let bodyYawOff = 0;
  let bodyYOff = Math.sin(elapsed * 2.0 + rig.swimPhase * 0.2) * 0.11;

  switch (rig.animState) {
    case 'idle':
    case 'swim':
      targetSpeed = 1.0;
      targetAmp = 0.92;
      targetPec = 1.0;
      targetFlare = 0.14 + 0.08 * Math.sin(elapsed * 1.45 + rig.swimPhase * 0.1);
      targetJaw = Math.max(0, Math.sin(elapsed * 2.6 + rig.swimPhase * 0.1)) * 0.08;
      break;
    case 'forward':
      targetSpeed = 1.95;
      targetAmp = 1.32;
      targetPec = 1.25;
      bodyPitch = -0.05;
      targetFlare = 0.34;
      break;
    case 'backward':
      targetSpeed = 0.9;
      targetAmp = 0.7;
      targetPec = 2.25; // rapid reverse braking scull
      bodyPitch = 0.08;
      targetFlare = 0.26;
      break;
    case 'up':
      targetSpeed = 1.65;
      targetAmp = 1.2;
      bodyPitch = 0.26;
      targetFlare = 0.3;
      break;
    case 'down':
      targetSpeed = 1.55;
      targetAmp = 1.16;
      bodyPitch = -0.26;
      targetFlare = 0.3;
      break;
    case 'fast':
      targetSpeed = 3.25;
      targetAmp = 1.72;
      targetPec = 0.45; // streamlined tucked pectorals
      bodyPitch = -0.08;
      targetFlare = 0.65;
      break;
    case 'attack': {
      const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
      targetSpeed = 3.8;
      targetAmp = 1.95;
      targetFlare = 1.0;
      targetJaw = Math.sin(p * Math.PI) * 0.36;
      bodyYawOff = Math.sin(p * Math.PI * 2) * 0.4;
      bodyRoll = Math.sin(p * Math.PI) * 0.26;
      break;
    }
    case 'dash': {
      targetSpeed = 4.55;
      targetAmp = 2.15;
      targetPec = 0.35;
      targetFlare = 1.0;
      targetJaw = 0.22;
      bodyPitch = -0.14;
      bodyRoll = Math.sin(rig.animTimer * 18) * 0.14;
      break;
    }
    case 'fin_storm': {
      const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
      targetSpeed = 5.1;
      targetAmp = 2.45;
      targetFlare = 1.0;
      bodyYawOff = p * Math.PI * 2;
      bodyRoll = Math.sin(p * Math.PI * 4) * 0.32;
      break;
    }
    case 'skill': {
      const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
      targetSpeed = 3.0;
      targetAmp = 1.85;
      targetFlare = 1.0;
      targetJaw = Math.sin(p * Math.PI) * 0.28;
      bodyPitch = Math.sin(p * Math.PI) * 0.24;
      bodyYOff += Math.sin(p * Math.PI) * 0.22;
      break;
    }
    case 'defend': {
      targetSpeed = 0.72;
      targetAmp = 0.68;
      targetPec = 1.55;
      targetFlare = 0.96; // intimidate flare behind Water Shield
      bodyYawOff = Math.sin(elapsed * 4.6) * 0.08;
      break;
    }
    case 'dodge': {
      const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
      targetSpeed = 3.85;
      targetAmp = 1.58;
      bodyRoll = Math.sin(p * Math.PI) * 1.08;
      break;
    }
    case 'hit': {
      const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
      targetSpeed = 2.5;
      targetAmp = 1.48;
      targetJaw = 0.25;
      bodyPitch = -Math.sin(p * Math.PI) * 0.34;
      bodyRoll = Math.sin(p * Math.PI * 3) * 0.28;
      break;
    }
    case 'ultimate': {
      const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
      targetSpeed = 5.2;
      targetAmp = 2.5;
      targetFlare = 1.0;
      targetJaw = 0.32;
      bodyYawOff = p * Math.PI * 4;
      bodyYOff += Math.sin(p * Math.PI) * 0.62;
      break;
    }
    case 'ko':
    case 'defeat': {
      targetSpeed = 0.2;
      targetAmp = 0.2;
      targetPec = 0.18;
      targetFlare = 0.04;
      targetJaw = 0.14;
      bodyRoll = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, Math.PI * 0.48, 3.0, dt);
      bodyYOff = -0.36;
      break;
    }
    case 'victory': {
      targetSpeed = 1.85;
      targetAmp = 1.38;
      targetFlare = 0.98;
      bodyYOff = Math.sin(elapsed * 3.6) * 0.24;
      bodyPitch = Math.sin(elapsed * 2.4) * 0.15;
      break;
    }
  }

  // Smooth exponential damping for organic inertia across state changes
  rig.curSpeedMult = THREE.MathUtils.damp(rig.curSpeedMult, targetSpeed, 7.5, dt);
  rig.curWaveAmp = THREE.MathUtils.damp(rig.curWaveAmp, targetAmp, 7.0, dt);
  rig.curPecMult = THREE.MathUtils.damp(rig.curPecMult, targetPec, 8.0, dt);
  rig.curFlare = THREE.MathUtils.damp(rig.curFlare, targetFlare, 7.5, dt);
  rig.curJawOpen = THREE.MathUtils.damp(rig.curJawOpen, targetJaw, 11.0, dt);

  rig.swimPhase += dt * 4.55 * rig.curSpeedMult;
  const phase = rig.swimPhase;
  const amp = rig.curWaveAmp;
  const isDowned = rig.animState === 'ko' || rig.animState === 'defeat';

  // Gentle whole-body yaw recoil countering tail thrust
  const headCounterYaw = isDowned ? 0 : Math.sin(phase) * 0.048 * Math.min(1.4, amp);
  rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, bodyYOff, 7.5, dt);
  rig.bodyGroup.rotation.y = headCounterYaw + bodyYawOff;
  rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, bodyPitch, 7.5, dt);
  rig.bodyGroup.rotation.x = isDowned
    ? bodyRoll
    : THREE.MathUtils.damp(rig.bodyGroup.rotation.x, bodyRoll, 8.5, dt);

  // 1. Traveling Carangiform S-Wave across Anatomical Torso + Fast Analytical Normal Tilt
  const torsoPos = rig.torsoMesh.geometry.attributes.position as THREE.BufferAttribute;
  const torsoNorm = rig.torsoMesh.geometry.attributes.normal as THREE.BufferAttribute;
  const tBase = rig.torsoBasePositions;
  const nBase = rig.torsoBaseNormals;
  const tArr = torsoPos.array as Float32Array;
  const nArr = torsoNorm.array as Float32Array;
  const minX = rig.torsoMinX;
  const maxX = rig.torsoMaxX;
  const eps = 0.08;

  for (let i = 0; i < tArr.length; i += 3) {
    const bx = tBase[i];
    const wz = evalSpineWaveZ(bx, minX, maxX, phase, amp);
    const wzBack = evalSpineWaveZ(bx - eps, minX, maxX, phase, amp);
    const slope = (wz - wzBack) / eps; // dz/dx
    tArr[i + 2] = tBase[i + 2] + wz;
    // Rotate normal gently around Y axis to keep scale specular highlights rippling!
    const nx = nBase[i];
    const nz = nBase[i + 2];
    nArr[i] = nx - nz * slope * 0.65;
    nArr[i + 2] = nz + nx * slope * 0.65;
  }
  torsoPos.needsUpdate = true;
  torsoNorm.needsUpdate = true;

  // 2. Lock Caudal Tail Root Seamlessly to Torso Peduncle Displacement & Tangent!
  const pedZ = evalSpineWaveZ(rig.tailAnchorX, minX, maxX, phase, amp);
  const pedZPrev = evalSpineWaveZ(rig.tailAnchorX - 0.1, minX, maxX, phase, amp);
  const pedYaw = Math.atan2(pedZ - pedZPrev, 0.1) * 0.72;
  rig.tailMesh.position.z = pedZ;
  rig.tailMesh.rotation.y = pedYaw;

  const tailPos = rig.tailMesh.geometry.attributes.position as THREE.BufferAttribute;
  const tailUv = rig.tailMesh.geometry.attributes.uv as THREE.BufferAttribute;
  const tailBase = rig.tailBasePositions;
  const tlArr = tailPos.array as Float32Array;
  const tlUvArr = tailUv.array as Float32Array;
  for (let i = 0, uIdx = 0; i < tlArr.length; i += 3, uIdx += 2) {
    const by = tailBase[i + 1];
    const dist = tlUvArr[uIdx]; // 0 at peduncle root -> 1 at outer margin
    // Flowing phase-delayed silk wave propagating outward from peduncle
    const wave =
      Math.sin(phase - 2.95 - dist * 2.85 + by * 0.32) *
      (0.04 + dist * 0.44) *
      amp *
      Math.pow(dist, 0.95);
    tlArr[i + 2] = tailBase[i + 2] + wave;
  }
  tailPos.needsUpdate = true;

  // 3. Dorsal Fin — Root strictly locked to Torso Spine Z wave, billowing silk tip!
  const dPos = rig.dorsalMesh.geometry.attributes.position as THREE.BufferAttribute;
  const dUv = rig.dorsalMesh.geometry.attributes.uv as THREE.BufferAttribute;
  const dBase = rig.dorsalBasePositions;
  const dArr = dPos.array as Float32Array;
  const dUvArr = dUv.array as Float32Array;
  for (let i = 0, uIdx = 0; i < dArr.length; i += 3, uIdx += 2) {
    const bx = dBase[i];
    const rootZ = evalSpineWaveZ(bx, minX, maxX, phase, amp);
    const heightRatio = dUvArr[uIdx]; // exact 0.0 at spine seam -> 1.0 at dorsal edge
    const billow =
      Math.sin(phase - 1.6 + bx * 2.2 - heightRatio * 2.15) * 0.24 * Math.pow(heightRatio, 1.1) * amp;
    dArr[i + 2] = dBase[i + 2] + rootZ + billow;
  }
  dPos.needsUpdate = true;

  // 4. Anal Fin — Root strictly locked to Torso Belly Z wave, flowing trailing curtain!
  const aPos = rig.analMesh.geometry.attributes.position as THREE.BufferAttribute;
  const aUv = rig.analMesh.geometry.attributes.uv as THREE.BufferAttribute;
  const aBase = rig.analBasePositions;
  const aArr = aPos.array as Float32Array;
  const aUvArr = aUv.array as Float32Array;
  for (let i = 0, uIdx = 0; i < aArr.length; i += 3, uIdx += 2) {
    const bx = aBase[i];
    const rootZ = evalSpineWaveZ(bx, minX, maxX, phase, amp);
    const depthRatio = aUvArr[uIdx]; // exact 0.0 at belly seam -> 1.0 at anal margin
    const billow =
      Math.sin(phase - 1.7 + bx * 2.15 - depthRatio * 2.1) * 0.26 * Math.pow(depthRatio, 1.1) * amp;
    aArr[i + 2] = aBase[i + 2] + rootZ + billow;
  }
  aPos.needsUpdate = true;

  // 5. Pectoral Fins — Authentic 3D Figure-8 Sculling + subtle wing tip ripple!
  const pecFreq = phase * 1.45 * rig.curPecMult;
  const pecYaw = Math.sin(pecFreq + 0.5) * 0.48;
  const pecPitch = Math.cos(pecFreq + 0.5) * 0.22;
  const tuck = rig.animState === 'fast' || rig.animState === 'dash' ? -0.34 : 0;
  rig.pectoralLeft.rotation.set(pecPitch, 0.56 + pecYaw + tuck, pecPitch * 0.35);
  rig.pectoralRight.rotation.set(-pecPitch, -0.56 - pecYaw - tuck, pecPitch * 0.35);

  const pLPos = rig.pectoralLeft.geometry.attributes.position as THREE.BufferAttribute;
  const pRPos = rig.pectoralRight.geometry.attributes.position as THREE.BufferAttribute;
  const pLUv = rig.pectoralLeft.geometry.attributes.uv as THREE.BufferAttribute;
  const pLArr = pLPos.array as Float32Array;
  const pRArr = pRPos.array as Float32Array;
  const pUvArr = pLUv.array as Float32Array;
  for (let i = 0, uIdx = 0; i < pLArr.length; i += 3, uIdx += 2) {
    const dist = pUvArr[uIdx];
    const flex = Math.sin(pecFreq * 1.2 - dist * 2.4) * 0.07 * dist;
    pLArr[i + 2] = rig.pectoralLeftBase[i + 2] + flex;
    pRArr[i + 2] = rig.pectoralRightBase[i + 2] - flex;
  }
  pLPos.needsUpdate = true;
  pRPos.needsUpdate = true;

  // 6. Twin Ventral / Pelvic Sword Ribbons — Independent graceful alternating wave!
  rig.ventralLeft.rotation.z = Math.sin(phase * 0.72 + 1.0) * 0.2 - 0.12;
  rig.ventralRight.rotation.z = Math.cos(phase * 0.76 + 0.3) * 0.2 - 0.12;

  const vLPos = rig.ventralLeft.geometry.attributes.position as THREE.BufferAttribute;
  const vRPos = rig.ventralRight.geometry.attributes.position as THREE.BufferAttribute;
  const vLUv = rig.ventralLeft.geometry.attributes.uv as THREE.BufferAttribute;
  const vLArr = vLPos.array as Float32Array;
  const vRArr = vRPos.array as Float32Array;
  const vUvArr = vLUv.array as Float32Array;
  for (let i = 0, uIdx = 0; i < vLArr.length; i += 3, uIdx += 2) {
    const uRatio = vUvArr[uIdx];
    vLArr[i + 2] = rig.ventralLeftBase[i + 2] + Math.sin(phase * 0.9 - uRatio * 2.8) * 0.15 * uRatio * Math.min(1.6, amp);
    vRArr[i + 2] = rig.ventralRightBase[i + 2] + Math.sin(phase * 0.9 + 1.1 - uRatio * 2.8) * 0.15 * uRatio * Math.min(1.6, amp);
  }
  vLPos.needsUpdate = true;
  vRPos.needsUpdate = true;

  // 7. Breathing Operculum Gills + Combat Beard Membrane Reveal + Articulated Jaw
  const breath = isDowned ? 0 : Math.sin(elapsed * 2.6 + rig.swimPhase * 0.1) * 0.045;
  const gillAngle = 0.15 + rig.curFlare * 0.68 + breath;
  rig.gillLeft.rotation.y = gillAngle;
  rig.gillRight.rotation.y = Math.PI - gillAngle;

  // Unfold dark beard membrane beneath throat proportionally to gill flare
  const beardScale = 0.35 + rig.curFlare * 0.95;
  rig.beardLeft.scale.setScalar(beardScale);
  rig.beardRight.scale.setScalar(beardScale);
  rig.beardLeft.rotation.x = 0.18 + rig.curFlare * 0.45;
  rig.beardRight.rotation.x = -0.18 - rig.curFlare * 0.45;

  rig.jawMesh.rotation.z = 0.34 - rig.curJawOpen;

  // 8. Subtle natural eye micro-tracking
  const eyeTrack = Math.sin(elapsed * 1.1 + rig.swimPhase * 0.05) * 0.08;
  rig.eyeLeft.rotation.y = eyeTrack;
  rig.eyeRight.rotation.y = eyeTrack;

  // 9. Update custom PBR shader uniforms (iridescence shimmer, caustics, fin SSS!)
  const bodyShader = rig.bodyMat.userData.shader;
  if (bodyShader?.uniforms?.uTime) {
    bodyShader.uniforms.uTime.value = elapsed;
  }
  const finShader = rig.finMat.userData.shader;
  if (finShader?.uniforms?.uTime) {
    finShader.uniforms.uTime.value = elapsed;
  }
  const pecShader = rig.pecMat.userData.shader;
  if (pecShader?.uniforms?.uTime) {
    pecShader.uniforms.uTime.value = elapsed;
  }

  // 10. Aura Ring Rotation
  if (rig.auraRing) {
    rig.auraRing.rotation.z = elapsed * 0.72;
    const s = 1 + Math.sin(elapsed * 2.5) * 0.045;
    rig.auraRing.scale.set(s, s, 1);
  }

  // 11. Hit Flash Decay (preserving base PBR glow)
  if (rig.hitFlash > 0) {
    rig.hitFlash = Math.max(0, rig.hitFlash - dt * 5.2);
    rig.bodyMat.emissive.setHex(0xffffff);
    rig.bodyMat.emissiveIntensity = rig.hitFlash * 1.15;
  } else {
    rig.bodyMat.emissive.set(rig.species.primaryColor);
    rig.bodyMat.emissiveIntensity = rig.species.rarity === 'MYTHICAL' ? 0.24 : 0.1;
  }

  // 12. Shield Dome Shimmer
  if (rig.shieldMesh.visible) {
    rig.shieldMesh.rotation.y = elapsed * 0.9;
    const pulse = 1 + Math.sin(elapsed * 6) * 0.03;
    rig.shieldMesh.scale.setScalar(pulse);
  }
}

export function disposeBettaRig(rig: BettaRig): void {
  rig.disposables.forEach((d) => d.dispose());
}
