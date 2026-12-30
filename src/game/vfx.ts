import * as THREE from 'three';

interface SparkItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface RingItem {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  expandSpeed: number;
}

interface ProjectileItem {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  life: number;
  maxLife: number;
  onArrive?: () => void;
}

/**
 * Pooled 3D VFX system for hit sparks, expanding shockwave rings,
 * Water Blast energy orbs, Tidal Wave sweeps, and Ocean Burst vortices.
 */
export class BattleVfxManager {
  public group = new THREE.Group();
  private sparks: SparkItem[] = [];
  private rings: RingItem[] = [];
  private projectiles: ProjectileItem[] = [];
  private vortexGroup: THREE.Group;
  private vortexLife = 0;
  private sparkGeo: THREE.BufferGeometry;
  private ringGeo: THREE.BufferGeometry;
  private orbGeo: THREE.BufferGeometry;
  private vortexRingGeo: THREE.BufferGeometry;

  constructor() {
    this.sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.ringGeo = new THREE.TorusGeometry(0.85, 0.09, 8, 32);
    this.orbGeo = new THREE.SphereGeometry(0.46, 14, 12);
    this.vortexRingGeo = new THREE.TorusGeometry(2.6, 0.16, 10, 48);

    // Build Ocean Burst cinematic vortex
    this.vortexGroup = new THREE.Group();
    this.vortexGroup.visible = false;
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#22d3ee' : '#fbbf24',
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.vortexRingGeo, mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = (i - 1.5) * 0.9;
      ring.scale.setScalar(0.65 + i * 0.25);
      this.vortexGroup.add(ring);
    }
    this.group.add(this.vortexGroup);
  }

  public spawnBurst(pos: THREE.Vector3, colorHex: string, count = 14): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(pos);
      const speed = 2.6 + Math.random() * 5.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * speed,
        Math.sin(phi) * speed,
        Math.sin(theta) * Math.cos(phi) * speed,
      );
      this.group.add(mesh);
      this.sparks.push({ mesh, vel, life: 0, maxLife: 0.35 + Math.random() * 0.32 });
    }
  }

  public spawnShockwave(
    pos: THREE.Vector3,
    colorHex: string,
    expandSpeed = 9,
    horizontal = false,
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.copy(pos);
    if (horizontal) mesh.rotation.x = Math.PI / 2;
    else mesh.rotation.y = Math.PI / 2;
    mesh.scale.setScalar(0.4);
    this.group.add(mesh);
    this.rings.push({ mesh, life: 0, maxLife: 0.52, expandSpeed });
  }

  public spawnWaterBlast(
    from: THREE.Vector3,
    to: THREE.Vector3,
    colorHex: string,
    onArrive?: () => void,
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.orbGeo, mat);
    mesh.position.copy(from);
    this.group.add(mesh);
    this.projectiles.push({
      mesh,
      start: from.clone(),
      end: to.clone(),
      life: 0,
      maxLife: 0.32,
      onArrive,
    });
  }

  public triggerOceanBurst(center: THREE.Vector3): void {
    this.vortexGroup.position.copy(center);
    this.vortexGroup.visible = true;
    this.vortexLife = 1.25;
    this.spawnShockwave(center, '#fbbf24', 15, true);
    this.spawnShockwave(center, '#22d3ee', 12, false);
    this.spawnBurst(center, '#38bdf8', 26);
    this.spawnBurst(center, '#fbbf24', 18);
  }

  public update(dt: number): void {
    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.group.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.sparks.splice(i, 1);
        continue;
      }
      s.mesh.position.addScaledVector(s.vel, dt);
      s.vel.multiplyScalar(0.92);
      const t = 1 - s.life / s.maxLife;
      s.mesh.scale.setScalar(t);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }

    // Update rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.group.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.life / r.maxLife;
      r.mesh.scale.setScalar(0.4 + p * r.expandSpeed * 0.45);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life += dt;
      const p = Math.min(1, pr.life / pr.maxLife);
      pr.mesh.position.lerpVectors(pr.start, pr.end, p);
      pr.mesh.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.35);
      if (p >= 1) {
        const cb = pr.onArrive;
        this.group.remove(pr.mesh);
        (pr.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
        if (cb) cb();
      }
    }

    // Update Ocean Burst Vortex
    if (this.vortexLife > 0) {
      this.vortexLife -= dt;
      this.vortexGroup.rotation.y += dt * 7.5;
      const scale = 1 + (1.25 - this.vortexLife) * 0.65;
      this.vortexGroup.scale.set(scale, 1, scale);
      if (this.vortexLife <= 0) {
        this.vortexGroup.visible = false;
      }
    }
  }

  public dispose(): void {
    this.sparks.forEach((s) => (s.mesh.material as THREE.Material).dispose());
    this.rings.forEach((r) => (r.mesh.material as THREE.Material).dispose());
    this.projectiles.forEach((p) => (p.mesh.material as THREE.Material).dispose());
    this.vortexGroup.children.forEach((c) => {
      if ((c as THREE.Mesh).material) ((c as THREE.Mesh).material as THREE.Material).dispose();
    });
    this.sparkGeo.dispose();
    this.ringGeo.dispose();
    this.orbGeo.dispose();
    this.vortexRingGeo.dispose();
  }
}
