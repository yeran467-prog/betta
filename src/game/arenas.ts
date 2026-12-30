import * as THREE from 'three';
import { createArenaFloorTexture, createGlowSpriteTexture } from './textures';
import { ArenaDef, GraphicsQuality } from './types';

export interface BuiltArena {
  group: THREE.Group;
  bubbles: THREE.InstancedMesh;
  bubbleMeta: Array<{ x: number; y: number; z: number; speed: number; scale: number; phase: number }>;
  plants: Array<{ mesh: THREE.Mesh; phase: number; baseZRot: number }>;
  plankton: THREE.Points;
  godRays: THREE.Group;
  causticLights: THREE.PointLight[];
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>;
}

const _dummy = new THREE.Object3D();

/**
 * Builds one of the 5 fantasy underwater arenas extending far beyond the playable ring
 * with natural perimeter formations (coral reefs, glowing crystals, temple columns,
 * deep-sea flora, or abyssal basalt thrones).
 */
export function buildUnderwaterArena(
  arena: ArenaDef,
  maxAnisotropy: number,
  quality: GraphicsQuality,
): BuiltArena {
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];

  // 1. Vast Underwater Floor Terrain
  const floorGeo = new THREE.CircleGeometry(46, 48);
  floorGeo.rotateX(-Math.PI / 2);
  const floorTex = createArenaFloorTexture(arena, maxAnisotropy);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.88,
    metalness: arena.id === 'ancient_temple' || arena.id === 'abyssal_kingdom' ? 0.25 : 0.05,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -2.4;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  disposables.push(floorGeo, floorTex, floorMat);

  // Subtle carved colosseum ring inset (slightly offset on Y to prevent z-fighting)
  const ringGeo = new THREE.TorusGeometry(8.6, 0.22, 10, 64);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: arena.accentColor,
    roughness: 0.35,
    metalness: 0.72,
    emissive: new THREE.Color(arena.accentColor),
    emissiveIntensity: 0.28,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = -2.35;
  group.add(ringMesh);
  disposables.push(ringGeo, ringMat);

  // 2. Dome Skybox Gradient Backdrop
  const skyGeo = new THREE.SphereGeometry(52, 24, 16);
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 32;
  skyCanvas.height = 256;
  const sctx = skyCanvas.getContext('2d')!;
  const sg = sctx.createLinearGradient(0, 0, 0, 256);
  sg.addColorStop(0, arena.skyTop);
  sg.addColorStop(0.55, arena.fogColor);
  sg.addColorStop(1, arena.skyBottom);
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 32, 256);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);
  disposables.push(skyGeo, skyTex, skyMat);

  // 3. Natural Perimeter Formations (16–24 scenic pillars/reefs/crystals around ring)
  const rockMat = new THREE.MeshStandardMaterial({
    color: arena.floorSecondary,
    roughness: 0.9,
    metalness: 0.1,
  });
  disposables.push(rockMat);

  const rockGeo = new THREE.DodecahedronGeometry(1.5, 0);
  disposables.push(rockGeo);
  const rockCount = quality === 'low' ? 12 : 20;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + (i % 2) * 0.12;
    const dist = 10.5 + (i % 3) * 3.8;
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const sx = 0.8 + ((i * 37) % 100) / 70;
    const sy = 0.7 + ((i * 53) % 100) / 55;
    rock.scale.set(sx, sy, sx * 0.9);
    rock.position.set(Math.cos(a) * dist, -2.2 + sy * 0.4, Math.sin(a) * dist);
    rock.rotation.set(i * 0.4, a, i * 0.2);
    rock.receiveShadow = true;
    group.add(rock);
  }

  // Arena-Specific Landmarks
  const causticLights: THREE.PointLight[] = [];

  if (arena.id === 'coral_arena') {
    const coralColors = ['#fb7185', '#f472b6', '#fb923c', '#38bdf8', '#c084fc'];
    const branchGeo = new THREE.CylinderGeometry(0.18, 0.36, 2.8, 7);
    disposables.push(branchGeo);
    const coralMats = coralColors.map((c) => {
      const m = new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.65,
        metalness: 0.08,
        emissive: new THREE.Color(c),
        emissiveIntensity: 0.12,
      });
      disposables.push(m);
      return m;
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = 10.2 + (i % 3) * 1.9;
      const cluster = new THREE.Group();
      cluster.position.set(Math.cos(a) * dist, -2.3, Math.sin(a) * dist);
      for (let b = 0; b < 3; b++) {
        const limb = new THREE.Mesh(branchGeo, coralMats[(i + b) % coralMats.length]);
        limb.position.set((b - 1) * 0.42, 0.9 + b * 0.22, (b % 2) * 0.28);
        limb.rotation.set((b - 1) * 0.25, b * 1.1, (b - 1) * 0.28);
        limb.scale.setScalar(0.75 + ((i + b) % 4) * 0.2);
        cluster.add(limb);
      }
      group.add(cluster);
    }
  } else if (arena.id === 'crystal_cave') {
    const crystalGeo = new THREE.ConeGeometry(0.7, 4.4, 6);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      roughness: 0.12,
      metalness: 0.15,
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
    });
    const purpleMat = crystalMat.clone();
    purpleMat.color.set('#a78bfa');
    purpleMat.emissive.set('#6d28d9');
    disposables.push(crystalGeo, crystalMat, purpleMat);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = 10.8 + (i % 2) * 2.8;
      const sp = new THREE.Mesh(crystalGeo, i % 3 === 0 ? purpleMat : crystalMat);
      sp.position.set(Math.cos(a) * dist, -0.5, Math.sin(a) * dist);
      sp.rotation.set((i % 2 === 0 ? 1 : -1) * 0.18, a, Math.sin(i) * 0.2);
      sp.scale.set(0.8 + (i % 3) * 0.35, 0.9 + (i % 4) * 0.45, 0.8 + (i % 3) * 0.35);
      group.add(sp);
    }
  } else if (arena.id === 'deep_ocean') {
    const stalkGeo = new THREE.CylinderGeometry(0.08, 0.16, 6.2, 6);
    const bulbGeo = new THREE.SphereGeometry(0.32, 10, 10);
    const stalkMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.8 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#2dd4bf' });
    disposables.push(stalkGeo, bulbGeo, stalkMat, bulbMat);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const dist = 10.4 + (i % 3) * 2.5;
      const kelp = new THREE.Group();
      kelp.position.set(Math.cos(a) * dist, -2.3, Math.sin(a) * dist);
      const st = new THREE.Mesh(stalkGeo, stalkMat);
      st.position.y = 3.0;
      st.rotation.z = Math.sin(i) * 0.15;
      const bl = new THREE.Mesh(bulbGeo, bulbMat);
      bl.position.set(Math.sin(i) * -0.45, 6.1, 0);
      kelp.add(st, bl);
      group.add(kelp);
    }
  } else if (arena.id === 'ancient_temple') {
    const colGeo = new THREE.CylinderGeometry(0.65, 0.78, 7.6, 12);
    const capGeo = new THREE.BoxGeometry(1.9, 0.55, 1.9);
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#335c67', roughness: 0.65, metalness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      roughness: 0.24,
      metalness: 0.9,
      emissive: new THREE.Color('#b45309'),
      emissiveIntensity: 0.28,
    });
    disposables.push(colGeo, capGeo, stoneMat, goldMat);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const dist = 11.4;
      const pillar = new THREE.Group();
      pillar.position.set(Math.cos(a) * dist, -2.3, Math.sin(a) * dist);
      const col = new THREE.Mesh(colGeo, stoneMat);
      col.position.y = 3.8;
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.y = 7.7;
      const base = new THREE.Mesh(capGeo, goldMat);
      base.position.y = 0.28;
      pillar.add(base, col, cap);
      group.add(pillar);
    }
  } else {
    // Abyssal Kingdom — basalt spires + glowing golden energy runes
    const spireGeo = new THREE.CylinderGeometry(0.25, 1.15, 9.5, 6);
    const runeGeo = new THREE.TorusGeometry(0.78, 0.08, 8, 24);
    const basaltMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.55, metalness: 0.4 });
    const runeMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
    disposables.push(spireGeo, runeGeo, basaltMat, runeMat);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 11.8 + (i % 2) * 2.2;
      const sp = new THREE.Mesh(spireGeo, basaltMat);
      sp.position.set(Math.cos(a) * dist, 2.1, Math.sin(a) * dist);
      const rn = new THREE.Mesh(runeGeo, runeMat);
      rn.position.set(Math.cos(a) * dist, 1.2 + (i % 3) * 1.4, Math.sin(a) * dist);
      rn.rotation.x = Math.PI / 2;
      group.add(sp, rn);
    }
  }

  // Two subtle colored underwater caustic point lights
  const lightA = new THREE.PointLight(arena.accentColor, 2.8, 28, 1.6);
  lightA.position.set(-7, 4, -5);
  const lightB = new THREE.PointLight(arena.rimLightColor, 2.4, 28, 1.6);
  lightB.position.set(7, 3.5, 5);
  group.add(lightA, lightB);
  causticLights.push(lightA, lightB);

  // 4. Underwater God-Ray Light Shafts
  const godRays = new THREE.Group();
  const rayGeo = new THREE.ConeGeometry(2.8, 22, 16, 1, true);
  const rayMat = new THREE.MeshBasicMaterial({
    color: arena.skyTop,
    transparent: true,
    opacity: 0.055,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(rayGeo, rayMat);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const rad = 5.5 + (i % 2) * 3.8;
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set(Math.cos(a) * rad, 9.5, Math.sin(a) * rad);
    ray.rotation.z = -0.18 + Math.sin(a) * 0.14;
    ray.rotation.x = Math.cos(a) * 0.12;
    godRays.add(ray);
  }
  group.add(godRays);

  // 4b. Swaying Aquatic Plants (360-degree radial perimeter depth for TPS camera!)
  const plants: BuiltArena['plants'] = [];
  const plantGeo = new THREE.PlaneGeometry(0.46, 3.8, 1, 5);
  plantGeo.translate(0, 1.9, 0);
  const plantColor =
    arena.id === 'abyssal_kingdom'
      ? '#4338ca'
      : arena.id === 'crystal_cave'
        ? '#0284c7'
        : '#10b981';
  const plantMat = new THREE.MeshStandardMaterial({
    color: plantColor,
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(plantColor),
    emissiveIntensity: arena.id === 'deep_ocean' ? 0.35 : 0.08,
  });
  disposables.push(plantGeo, plantMat);
  const plantCount = quality === 'low' ? 14 : 24;
  for (let i = 0; i < plantCount; i++) {
    const angle = (i / plantCount) * Math.PI * 2 + ((i % 3) - 1) * 0.08;
    const rad = 9.4 + (i % 3) * 1.4;
    const blade = new THREE.Mesh(plantGeo, plantMat);
    const scaleY = 0.7 + ((i * 29) % 100) / 100 * 0.9;
    blade.position.set(Math.cos(angle) * rad, -2.35, Math.sin(angle) * rad);
    blade.scale.set(0.85 + (i % 2) * 0.35, scaleY, 1);
    const baseZ = ((i % 3) - 1) * 0.12;
    blade.rotation.set(0, -angle + Math.PI * 0.5, baseZ);
    group.add(blade);
    plants.push({ mesh: blade, phase: i * 0.75, baseZRot: baseZ });
  }

  // 5. Rising Bubble InstancedMesh
  const bubbleCount = quality === 'low' ? 35 : quality === 'medium' ? 65 : 100;
  const bubbleGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.1,
    iridescence: 1.0,
    depthWrite: false,
  });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  bubbles.frustumCulled = false;
  const bubbleMeta: BuiltArena['bubbleMeta'] = [];
  for (let i = 0; i < bubbleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = 2.5 + Math.random() * 14;
    const m = {
      x: Math.cos(angle) * rad,
      y: -2.2 + Math.random() * 12,
      z: Math.sin(angle) * rad,
      speed: 0.55 + Math.random() * 1.15,
      scale: 0.45 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2,
    };
    bubbleMeta.push(m);
    _dummy.position.set(m.x, m.y, m.z);
    _dummy.scale.setScalar(m.scale);
    _dummy.updateMatrix();
    bubbles.setMatrixAt(i, _dummy.matrix);
  }
  bubbles.instanceMatrix.needsUpdate = true;
  group.add(bubbles);
  disposables.push(bubbleGeo, bubbleMat);

  // 6. Drifting Bioluminescent Plankton Particles
  const planktonCount = quality === 'low' ? 70 : quality === 'medium' ? 140 : 220;
  const pPos = new Float32Array(planktonCount * 3);
  for (let i = 0; i < planktonCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 32;
    pPos[i * 3 + 1] = -2 + Math.random() * 14;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const spriteTex = createGlowSpriteTexture();
  const pMat = new THREE.PointsMaterial({
    size: 0.24,
    map: spriteTex,
    color: arena.accentColor,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const plankton = new THREE.Points(pGeo, pMat);
  group.add(plankton);
  disposables.push(pGeo, spriteTex, pMat);

  return { group, bubbles, bubbleMeta, plants, plankton, godRays, causticLights, disposables };
}

export function updateUnderwaterArena(
  built: BuiltArena,
  dt: number,
  elapsed: number,
  particlesEnabled: boolean,
): void {
  built.bubbles.visible = particlesEnabled;
  built.plankton.visible = particlesEnabled;

  // Sway aquatic flora gently in underwater current
  for (let i = 0; i < built.plants.length; i++) {
    const pl = built.plants[i];
    pl.mesh.rotation.z = pl.baseZRot + Math.sin(elapsed * 1.15 + pl.phase) * 0.14;
  }

  if (particlesEnabled) {
    for (let i = 0; i < built.bubbleMeta.length; i++) {
      const b = built.bubbleMeta[i];
      b.y += b.speed * dt;
      if (b.y > 10.5) {
        b.y = -2.2;
      }
      _dummy.position.set(
        b.x + Math.sin(elapsed * 1.4 + b.phase) * 0.28,
        b.y,
        b.z + Math.cos(elapsed * 1.2 + b.phase) * 0.28,
      );
      _dummy.scale.setScalar(b.scale);
      _dummy.updateMatrix();
      built.bubbles.setMatrixAt(i, _dummy.matrix);
    }
    built.bubbles.instanceMatrix.needsUpdate = true;

    built.plankton.rotation.y = elapsed * 0.03;
    built.plankton.position.y = Math.sin(elapsed * 0.5) * 0.35;
  }

  built.godRays.rotation.y = Math.sin(elapsed * 0.14) * 0.12;
  if (built.causticLights.length >= 2) {
    built.causticLights[0].position.x = -7 + Math.sin(elapsed * 0.7) * 2.5;
    built.causticLights[1].position.z = 5 + Math.cos(elapsed * 0.6) * 2.5;
  }
}

export function disposeUnderwaterArena(built: BuiltArena): void {
  built.disposables.forEach((d) => d.dispose());
}
