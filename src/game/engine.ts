import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildUnderwaterArena,
  BuiltArena,
  disposeUnderwaterArena,
  updateUnderwaterArena,
} from './arenas';
import { audioEngine } from './audio';
import {
  BettaRig,
  createBettaModel,
  disposeBettaRig,
  triggerBettaAnim,
  updateBettaAnimation,
} from './bettaModel';
import {
  ARENA_BY_ID,
  BETTA_BY_ID,
  getElementMultiplier,
  SKILLS,
} from './data';
import { computeBettaStats, computeEnemyStats } from './storage';
import { createContactShadowTexture } from './textures';
import {
  AiDifficulty,
  ArenaId,
  BattleConfig,
  BattleSnapshot,
  BettaStats,
  FloatingDamage,
  GameSettings,
  HitEffectId,
  OwnedBetta,
  SkinId,
  SkillId,
} from './types';
import { BattleVfxManager } from './vfx';

interface FighterState {
  rig: BettaRig | null;
  shadow: THREE.Mesh | null;
  speciesId: string;
  name: string;
  level: number;
  stats: BettaStats;
  hp: number;
  stamina: number;
  ultimate: number;
  shieldTimer: number;
  defendTimer: number;
  dodgeTimer: number;
  invulnTimer: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  targetPos: THREE.Vector3 | null;
  cooldowns: Record<SkillId, number>;
  equippedSkills: [SkillId, SkillId];
  actionLock: number;
  isBoss: boolean;
  aiState: string;
  yaw: number;
  pitch: number;
}

const _projVec = new THREE.Vector3();
const _hitPos = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camFwdXZ = new THREE.Vector3();
const _camRightXZ = new THREE.Vector3();
const _shoulderPivot = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();

const ARENA_RADIUS = 7.6;
const ARENA_MIN_Y = -1.05;
const ARENA_MAX_Y = 3.6;

function wrapAngle(a: number): number {
  if (!Number.isFinite(a)) return 0;
  return ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = wrapAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function yawFromXZ(dx: number, dz: number): number {
  return Math.atan2(-dz, dx);
}

function clampToArena(pos: THREE.Vector3, radius = ARENA_RADIUS): void {
  const rSq = pos.x * pos.x + pos.z * pos.z;
  if (rSq > radius * radius) {
    const s = radius / Math.sqrt(rSq);
    pos.x *= s;
    pos.z *= s;
  }
  pos.y = THREE.MathUtils.clamp(pos.y, ARENA_MIN_Y, ARENA_MAX_Y);
}

const AI_TUNING: Record<
  AiDifficulty,
  { thinkMin: number; thinkSpan: number; dodgeChance: number; defendChance: number; aggro: number; speedMult: number }
> = {
  Easy: { thinkMin: 0.95, thinkSpan: 0.65, dodgeChance: 0.08, defendChance: 0.1, aggro: 0.45, speedMult: 0.78 },
  Normal: { thinkMin: 0.68, thinkSpan: 0.45, dodgeChance: 0.18, defendChance: 0.2, aggro: 0.65, speedMult: 0.92 },
  Hard: { thinkMin: 0.48, thinkSpan: 0.34, dodgeChance: 0.3, defendChance: 0.3, aggro: 0.8, speedMult: 1.05 },
  Expert: { thinkMin: 0.34, thinkSpan: 0.26, dodgeChance: 0.42, defendChance: 0.4, aggro: 0.92, speedMult: 1.15 },
  Legendary: { thinkMin: 0.24, thinkSpan: 0.18, dodgeChance: 0.54, defendChance: 0.48, aggro: 1.0, speedMult: 1.25 },
};

function isRendererSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCompatibleWebGLRenderer(): THREE.WebGLRenderer {
  const attempts: Array<{ label: string; make: () => THREE.WebGLRenderer }> = [
    {
      label: 'WebGL Standard',
      make: () =>
        new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        }),
    },
    {
      label: 'WebGL Hemat (tanpa antialias)',
      make: () =>
        new THREE.WebGLRenderer({
          antialias: false,
          alpha: false,
          precision: 'mediump',
          powerPreference: 'low-power',
          failIfMajorPerformanceCaveat: false,
        }),
    },
    {
      label: 'WebGL1 Fallback',
      make: () => {
        const canvas = document.createElement('canvas');
        const ctx =
          canvas.getContext('webgl', { antialias: false, alpha: false, depth: true }) ||
          (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
        if (!ctx) throw new Error('Konteks WebGL1/WebGL2 tidak dapat dibuat oleh browser ini.');
        return new THREE.WebGLRenderer({ canvas, context: ctx, antialias: false });
      },
    },
  ];

  const errors: string[] = [];
  for (const attempt of attempts) {
    try {
      return attempt.make();
    } catch (err) {
      errors.push(`${attempt.label}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  throw new Error(
    `Gagal menginisialisasi WebGL di browser ini. Detail: ${errors.join(' | ')}`,
  );
}

function emptyCooldowns(): Record<SkillId, number> {
  return {
    fin_strike: 0,
    aqua_dash: 0,
    bubble_shield: 0,
    water_blast: 0,
    tidal_wave: 0,
    ocean_burst: 0,
  };
}

function hitEffectColor(fx: HitEffectId, fallback: string): string {
  if (fx === 'ember_burst') return '#f97316';
  if (fx === 'frost_shard') return '#a5f3fc';
  if (fx === 'thunder_arc') return '#facc15';
  return fallback;
}

// Camera collision cylinder keeps TPS camera safely inside the rock/coral/temple ring (r >= 10.2)
const CAM_BOUND_RADIUS = 9.05;
const CAM_MIN_Y = -1.85;
const CAM_MAX_Y = 7.4;
const TPS_DIST_MIN = 3.4;
const TPS_DIST_MAX = 10.6;
const TPS_DIST_DEFAULT = 6.2;
const TPS_PITCH_MIN = -0.36;
const TPS_PITCH_MAX = 0.62;
const TPS_SHOULDER_RIGHT = 1.02;
const TPS_SHOULDER_UP = 0.72;

export class BettaArenaEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private shadowTex: THREE.CanvasTexture;
  private shadowGeo: THREE.PlaneGeometry;
  private builtArena: BuiltArena | null = null;
  private currentArenaId: ArenaId | null = null;
  private vfx: BattleVfxManager;

  private engineMode: 'menu' | 'showcase' | 'battle' = 'menu';
  private menuAmbientRigs: BettaRig[] = [];
  private showcaseRig: BettaRig | null = null;
  private showcaseSpeciesId = '';
  private showcaseSkin: SkinId = 'none';
  private showcaseEvolution = 0;

  private trainingOrb: THREE.Mesh | null = null;
  private player: FighterState;
  private enemy: FighterState;

  private battleConfig: BattleConfig | null = null;
  private aiDifficulty: AiDifficulty = 'Normal';
  private battlePhase: BattleSnapshot['phase'] = 'fighting';
  private battleTimer = 99;
  private countdownTimer = 0;
  private autoBattle = false;
  private combo = 0;
  private comboTimer = 0;
  private trainingHits = 0;
  private trainingTarget = 12;
  private aiThinkTimer = 0.55;
  private aiGoalVec = new THREE.Vector2(0, 0);
  private hitstopTimer = 0;
  private cameraShake = 0;
  private bannerText: string | null = null;
  private bannerColor = '#fbbf24';
  private bannerTimer = 0;
  private floatingDamages: FloatingDamage[] = [];
  private dmgSeq = 1;
  private dmgExpiries = new Map<number, number>();
  private cinematicTimer = 0;

  // Player real-time joystick & keyboard movement inputs
  private joystickVec = { x: 0, y: 0 };
  private heldKeys = new Set<string>();

  // Third-Person Shooter (Free Fire-style) over-the-shoulder camera state
  private tpsYaw = Math.PI / 2;
  private tpsPitch = 0.16;
  private tpsDist = TPS_DIST_DEFAULT;
  private targetLocked = true;
  private lastLookDragTime = -10;
  private showcaseYaw = 0.45;
  private userZoomOffset = 0;
  private isDragging = false;
  private lookPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;
  private lockedDragAccum = 0;
  private camLookTarget = new THREE.Vector3(0, 0.7, 0);

  private settings: GameSettings;
  private equippedEffect: HitEffectId = 'aqua_splash';

  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private lastFramePush = 0;
  private snapshotAccum = 0;
  private disposed = false;
  private pendingTimers = new Set<number>();

  private onSnapshot: (snap: BattleSnapshot) => void;
  private onBattleEnd: (cfg: BattleConfig, won: boolean, skillsUsed: number) => {
    coinsEarned: number;
    gemsEarned: number;
    expEarned: number;
    leveledUp: boolean;
    newLevel: number;
    trainingGain?: number;
    leagueAdvanced?: boolean;
  };
  private skillsUsedThisBattle = 0;
  private finalResult: BattleSnapshot['result'] | undefined;

  constructor(
    container: HTMLElement,
    initialArena: ArenaId,
    initialSettings: GameSettings,
    onSnapshot: (snap: BattleSnapshot) => void,
    onBattleEnd: BettaArenaEngine['onBattleEnd'],
  ) {
    this.container = container;
    this.settings = initialSettings;
    this.onSnapshot = onSnapshot;
    this.onBattleEnd = onBattleEnd;
    this.renderer = createCompatibleWebGLRenderer();
    this.isSoftwareGl = isRendererSoftwareGl(this.renderer);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth || window.innerWidth || 360);
    const h = Math.max(1, container.clientHeight || window.innerHeight || 640);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);
    try {
      this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy() || 1;
    } catch {
      this.maxAnisotropy = 1;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 140);
    this.camera.position.set(0, 1.35, 11.8);

    // Guard PMREMGenerator against mobile GPUs without float render-target extensions
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch (envErr) {
      console.warn('[BettaArena] RoomEnvironment skipped on this GPU:', envErr);
    }

    // Prevent browser context-loss crashes on mobile Android WebViews
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    // Balanced 3-point warm/cool studio underwater lighting
    this.hemiLight = new THREE.HemisphereLight('#38bdf8', '#0f3d56', 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff5d9', 2.4);
    this.keyLight.position.set(5, 11, 9);
    this.keyLight.castShadow = !this.isSoftwareGl && initialSettings.graphicsQuality !== 'low';
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 36;
    this.keyLight.shadow.camera.left = -11;
    this.keyLight.shadow.camera.right = 11;
    this.keyLight.shadow.camera.top = 10;
    this.keyLight.shadow.camera.bottom = -10;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#22d3ee', 1.6);
    this.rimLight.position.set(-7, 6, -8);
    this.scene.add(this.rimLight);

    this.shadowTex = createContactShadowTexture();
    this.shadowGeo = new THREE.PlaneGeometry(3.2, 1.8);
    this.shadowGeo.rotateX(-Math.PI / 2);

    this.vfx = new BattleVfxManager();
    this.scene.add(this.vfx.group);

    this.player = this.makeEmptyFighter(0, 4.2, Math.PI / 2, false);
    this.enemy = this.makeEmptyFighter(0, -4.2, -Math.PI / 2, false);

    this.loadArena(initialArena);
    this.setupListeners();
    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch (cmpErr) {
        console.warn('[BettaArena] Pre-compile skipped:', cmpErr);
      }
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private makeEmptyFighter(startX: number, startZ: number, yaw: number, isBoss: boolean): FighterState {
    return {
      rig: null,
      shadow: null,
      speciesId: 'blue_veiltail',
      name: '',
      level: 1,
      stats: { hp: 260, attack: 32, defense: 18, speed: 30, stamina: 100, critRate: 0.1, critDamage: 1.65 },
      hp: 260,
      stamina: 100,
      ultimate: 0,
      shieldTimer: 0,
      defendTimer: 0,
      dodgeTimer: 0,
      invulnTimer: 0,
      pos: new THREE.Vector3(startX, 0.65, startZ),
      vel: new THREE.Vector3(0, 0, 0),
      targetPos: null,
      cooldowns: emptyCooldowns(),
      equippedSkills: ['aqua_dash', 'bubble_shield'],
      actionLock: 0,
      isBoss,
      aiState: 'Approach',
      yaw,
      pitch: 0,
    };
  }

  private createShadowMesh(): THREE.Mesh {
    const mat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    const mesh = new THREE.Mesh(this.shadowGeo, mat);
    mesh.position.y = -2.3;
    this.scene.add(mesh);
    return mesh;
  }

  public setMoveInput(x: number, y: number): void {
    this.joystickVec.x = THREE.MathUtils.clamp(x, -1, 1);
    this.joystickVec.y = THREE.MathUtils.clamp(y, -1, 1);
  }

  public rotateCamera(dx: number, dy: number): void {
    if (this.engineMode !== 'battle') return;
    const yawSens = 0.0056;
    const pitchSens = 0.0044;
    this.tpsYaw = wrapAngle(this.tpsYaw - dx * yawSens);
    this.tpsPitch = THREE.MathUtils.clamp(this.tpsPitch + dy * pitchSens, TPS_PITCH_MIN, TPS_PITCH_MAX);
    this.lastLookDragTime = this.elapsed;

    // Allow intentional camera drag to release target lock smoothly (like Free Fire)
    if (this.targetLocked) {
      this.lockedDragAccum += Math.hypot(dx, dy);
      if (this.lockedDragAccum > 18) {
        this.targetLocked = false;
        this.lockedDragAccum = 0;
        this.emitSnapshot();
      }
    }
  }

  public adjustCameraZoom(deltaDist: number): void {
    if (this.engineMode === 'showcase') {
      this.userZoomOffset = THREE.MathUtils.clamp(this.userZoomOffset + deltaDist, -2.2, 3.0);
      return;
    }
    this.tpsDist = THREE.MathUtils.clamp(this.tpsDist + deltaDist, TPS_DIST_MIN, TPS_DIST_MAX);
    this.emitSnapshot();
  }

  public toggleTargetLock(): void {
    this.targetLocked = !this.targetLocked;
    this.lockedDragAccum = 0;
    if (this.targetLocked) {
      const dx = this.enemy.pos.x - this.player.pos.x;
      const dz = this.enemy.pos.z - this.player.pos.z;
      this.tpsYaw = yawFromXZ(dx, dz);
      this.spawnFloatingText(this.enemy.pos, 'LOCKED', '#22d3ee', false);
    }
    audioEngine.playClick();
    this.emitSnapshot();
  }

  public applySettings(settings: GameSettings, effect: HitEffectId): void {
    const qualityChanged = settings.graphicsQuality !== this.settings.graphicsQuality;
    this.settings = settings;
    this.equippedEffect = effect;
    if (!this.isSoftwareGl) {
      const pr =
        settings.graphicsQuality === 'low'
          ? 1
          : settings.graphicsQuality === 'medium'
            ? Math.min(window.devicePixelRatio || 1, 1.5)
            : Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.setPixelRatio(pr);
      this.keyLight.castShadow = settings.graphicsQuality !== 'low';
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (qualityChanged && this.currentArenaId) {
      this.loadArena(this.currentArenaId, true);
    }
  }

  public loadArena(arenaId: ArenaId, force = false): void {
    if (this.currentArenaId === arenaId && !force) return;
    if (this.builtArena) {
      this.scene.remove(this.builtArena.group);
      disposeUnderwaterArena(this.builtArena);
      this.builtArena = null;
    }
    const def = ARENA_BY_ID[arenaId] ?? ARENA_BY_ID.coral_arena;
    this.currentArenaId = def.id;
    this.scene.background = new THREE.Color(def.fogColor);
    this.scene.fog = new THREE.FogExp2(def.fogColor, def.fogDensity);

    this.hemiLight.color.set(def.hemiSkyColor);
    this.hemiLight.groundColor.set(def.hemiGroundColor);
    this.hemiLight.intensity = def.hemiIntensity;
    this.keyLight.color.set(def.keyLightColor);
    this.keyLight.intensity = def.keyLightIntensity;
    this.rimLight.color.set(def.rimLightColor);
    this.rimLight.intensity = def.rimLightIntensity;

    this.builtArena = buildUnderwaterArena(def, this.maxAnisotropy, this.settings.graphicsQuality);
    this.scene.add(this.builtArena.group);
  }

  public enterMenuMode(activeBetta: OwnedBetta, arenaId: ArenaId): void {
    this.clearBattleEntities();
    this.clearShowcase();
    this.clearMenuAmbient();
    this.engineMode = 'menu';
    this.loadArena(arenaId);
    this.joystickVec.x = 0;
    this.joystickVec.y = 0;

    const sp = BETTA_BY_ID[activeBetta?.speciesId ?? 'blue_veiltail'] ?? BETTA_BY_ID.blue_veiltail;
    const heroRig = createBettaModel(sp, this.maxAnisotropy, {
      evolution: activeBetta?.evolution ?? 0,
      skin: activeBetta?.skin ?? 'none',
    });
    heroRig.root.position.set(1.5, 0.35, 0.4);
    heroRig.root.rotation.y = Math.PI + 0.3;
    this.scene.add(heroRig.root);
    this.menuAmbientRigs.push(heroRig);

    const bgIds = ['red_veiltail', 'cosmic_betta', 'blue_halfmoon'].filter((id) => id !== sp.id);
    bgIds.slice(0, 2).forEach((id, i) => {
      const rSp = BETTA_BY_ID[id];
      const rig = createBettaModel(rSp, this.maxAnisotropy);
      rig.root.position.set(i === 0 ? -5.8 : 5.2, i === 0 ? 1.8 : -0.6, i === 0 ? -5.5 : -6.2);
      rig.root.scale.multiplyScalar(0.75);
      this.scene.add(rig.root);
      this.menuAmbientRigs.push(rig);
    });
  }

  public enterShowcaseMode(speciesId: string, evolution = 0, skin: SkinId = 'none'): void {
    this.clearBattleEntities();
    this.clearMenuAmbient();
    this.engineMode = 'showcase';
    if (
      this.showcaseRig &&
      this.showcaseSpeciesId === speciesId &&
      this.showcaseSkin === skin &&
      this.showcaseEvolution === evolution
    ) {
      return;
    }
    this.clearShowcase();
    const sp = BETTA_BY_ID[speciesId] ?? BETTA_BY_ID.blue_veiltail;
    this.showcaseSpeciesId = sp.id;
    this.showcaseSkin = skin;
    this.showcaseEvolution = evolution;
    this.showcaseRig = createBettaModel(sp, this.maxAnisotropy, { evolution, skin });
    this.showcaseRig.root.position.set(0, 0.35, 0);
    this.scene.add(this.showcaseRig.root);
    this.showcaseYaw = 0.4;
  }

  public startBattle(playerBetta: OwnedBetta, config: BattleConfig): void {
    this.clearMenuAmbient();
    this.clearShowcase();
    this.clearBattleEntities();
    this.engineMode = 'battle';
    this.battleConfig = config;
    this.aiDifficulty = config.aiDifficulty ?? (config.bossId ? 'Hard' : 'Normal');
    this.finalResult = undefined;
    this.floatingDamages = [];
    this.dmgExpiries.clear();
    this.skillsUsedThisBattle = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.trainingHits = 0;
    this.trainingTarget = 12;
    this.battleTimer = 99;
    this.autoBattle = false;
    this.cinematicTimer = 0;
    this.tpsYaw = Math.PI / 2;
    this.tpsPitch = 0.16;
    this.tpsDist = TPS_DIST_DEFAULT;
    this.targetLocked = true;
    this.lastLookDragTime = -10;
    this.lockedDragAccum = 0;
    this.userZoomOffset = 0;
    this.joystickVec.x = 0;
    this.joystickVec.y = 0;

    this.loadArena(config.arenaId);
    const arenaDef = ARENA_BY_ID[config.arenaId] ?? ARENA_BY_ID.coral_arena;
    audioEngine.startMusic('arena', arenaDef.musicRootHz, arenaDef.musicTempo);

    // Player starts facing -Z (downrange toward enemy) for Free Fire over-the-shoulder start
    const pSp = BETTA_BY_ID[playerBetta.speciesId] ?? BETTA_BY_ID.blue_veiltail;
    const pStats = computeBettaStats(playerBetta);
    const pRig = createBettaModel(pSp, this.maxAnisotropy, {
      evolution: playerBetta.evolution,
      skin: playerBetta.skin,
    });
    const pShadow = this.createShadowMesh();
    this.scene.add(pRig.root);

    this.player = {
      rig: pRig,
      shadow: pShadow,
      speciesId: pSp.id,
      name: pSp.name,
      level: playerBetta.level,
      stats: pStats,
      hp: pStats.hp,
      stamina: pStats.stamina,
      ultimate: 30,
      shieldTimer: 0,
      defendTimer: 0,
      dodgeTimer: 0,
      invulnTimer: 0,
      pos: new THREE.Vector3(0, 0.72, 4.2),
      vel: new THREE.Vector3(0, 0, 0),
      targetPos: null,
      cooldowns: emptyCooldowns(),
      equippedSkills: [...playerBetta.equippedSkills] as [SkillId, SkillId],
      actionLock: 0,
      isBoss: false,
      aiState: 'Manual',
      yaw: Math.PI / 2,
      pitch: 0,
    };
    pRig.root.position.copy(this.player.pos);
    pRig.root.rotation.set(0, this.player.yaw, 0);

    // Snap camera immediately behind player's right shoulder on battle start
    this.camera.fov = 56;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(1.02, 2.45, 10.1);
    this.camLookTarget.set(0, 0.75, -3.8);
    this.camera.lookAt(this.camLookTarget);

    // Enemy starts across the arena at -Z facing back toward player (+Z)
    const eSp = BETTA_BY_ID[config.enemySpeciesId] ?? BETTA_BY_ID.red_veiltail;
    const eStats = computeEnemyStats(
      eSp.id,
      config.enemyLevel,
      config.enemyHpMult ?? 1,
      config.enemyAtkMult ?? 1,
      config.enemyDefMult ?? 1,
    );

    const eShadow = this.createShadowMesh();
    if (config.mode === 'training') {
      const orbGeo = new THREE.IcosahedronGeometry(1.12, 2);
      const orbMat = new THREE.MeshPhysicalMaterial({
        color: '#22d3ee',
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.7,
        roughness: 0.14,
        metalness: 0.3,
        clearcoat: 1,
        transparent: true,
        opacity: 0.9,
      });
      this.trainingOrb = new THREE.Mesh(orbGeo, orbMat);
      this.trainingOrb.position.set(0, 0.75, -3.8);
      this.scene.add(this.trainingOrb);
      this.enemy = {
        ...this.makeEmptyFighter(0, -3.8, -Math.PI / 2, false),
        shadow: eShadow,
        speciesId: eSp.id,
        name: config.enemyName,
        level: config.enemyLevel,
        stats: { ...eStats, hp: 9999 },
        hp: 9999,
        aiState: 'Target',
      };
    } else {
      const eRig = createBettaModel(eSp, this.maxAnisotropy, {
        isBoss: Boolean(config.bossId),
        evolution: config.enemyLevel >= 30 ? 2 : config.enemyLevel >= 12 ? 1 : 0,
      });
      eRig.root.rotation.y = -Math.PI / 2;
      this.scene.add(eRig.root);
      this.enemy = {
        rig: eRig,
        shadow: eShadow,
        speciesId: eSp.id,
        name: config.enemyName,
        level: config.enemyLevel,
        stats: eStats,
        hp: eStats.hp,
        stamina: eStats.stamina,
        ultimate: 0,
        shieldTimer: 0,
        defendTimer: 0,
        dodgeTimer: 0,
        invulnTimer: 0,
        pos: new THREE.Vector3(0, 0.72, -4.2),
        vel: new THREE.Vector3(0, 0, 0),
        targetPos: null,
        cooldowns: emptyCooldowns(),
        equippedSkills: [eSp.signatureSkill, 'bubble_shield'],
        actionLock: 0,
        isBoss: Boolean(config.bossId),
        aiState: 'Approach',
        yaw: -Math.PI / 2,
        pitch: 0,
      };
      eRig.root.position.copy(this.enemy.pos);
    }

    this.battlePhase = 'countdown';
    this.countdownTimer = 0.95;
    this.showBanner(
      config.bossId
        ? `BOSS: ${config.enemyName}`
        : config.mode === 'training'
          ? 'TRAINING START'
          : 'FIGHT!',
      config.bossId ? '#f43f5e' : '#22d3ee',
      0.95,
    );
    this.emitSnapshot();
  }

  public togglePause(): void {
    if (this.engineMode !== 'battle') return;
    if (this.battlePhase === 'fighting') this.battlePhase = 'paused';
    else if (this.battlePhase === 'paused') this.battlePhase = 'fighting';
    this.emitSnapshot();
  }

  public toggleAutoBattle(): void {
    this.autoBattle = !this.autoBattle;
    this.emitSnapshot();
  }

  public triggerPlayerAction(
    action: 'attack' | 'skill1' | 'skill2' | 'defend' | 'dodge' | 'ultimate',
  ): void {
    if (this.engineMode !== 'battle' || this.battlePhase !== 'fighting') return;
    audioEngine.unlock();

    if (action === 'attack') this.executeSkill(this.player, this.enemy, 'fin_strike', true);
    else if (action === 'skill1') this.executeSkill(this.player, this.enemy, this.player.equippedSkills[0], true);
    else if (action === 'skill2') this.executeSkill(this.player, this.enemy, this.player.equippedSkills[1], true);
    else if (action === 'ultimate') this.executeUltimate(this.player, this.enemy, true);
    else if (action === 'defend') this.executeDefend(this.player, true);
    else if (action === 'dodge') this.executeDodge(this.player, true);
  }

  private distBetween(a: FighterState, b: FighterState): number {
    return a.pos.distanceTo(b.pos);
  }

  private executeDefend(actor: FighterState, isPlayer: boolean): void {
    if (actor.actionLock > 0 || actor.stamina < 9) return;
    actor.stamina -= 9;
    actor.defendTimer = 1.65;
    actor.actionLock = 0.42;
    actor.targetPos = null;
    if (actor.rig) {
      triggerBettaAnim(actor.rig, 'defend', 1.65);
      actor.rig.shieldMesh.visible = true;
    }
    if (isPlayer) audioEngine.playBubble();
    this.spawnFloatingText(actor.pos, 'DEFEND', '#67e8f9', false);
  }

  private executeDodge(actor: FighterState, isPlayer: boolean): void {
    if (actor.actionLock > 0 || actor.stamina < 13) return;
    actor.stamina -= 13;
    actor.dodgeTimer = 0.45;
    actor.invulnTimer = 0.5;
    actor.actionLock = 0.38;

    const tgt = new THREE.Vector3().copy(actor.pos);
    if (isPlayer) {
      _camFwdXZ.set(Math.cos(this.tpsYaw), 0, -Math.sin(this.tpsYaw));
      _camRightXZ.set(Math.sin(this.tpsYaw), 0, Math.cos(this.tpsYaw));
      const move = this.getPlayerMoveInput();
      if (Math.hypot(move.x, move.y) > 0.2) {
        tgt.addScaledVector(_camRightXZ, move.x * 2.8);
        tgt.addScaledVector(_camFwdXZ, move.y * 2.8);
      } else {
        // Quick evasive side-roll + backstep relative to TPS camera
        tgt.addScaledVector(_camRightXZ, (Math.random() > 0.5 ? 1 : -1) * 2.2);
        tgt.addScaledVector(_camFwdXZ, -1.6);
      }
      tgt.y += (Math.random() > 0.5 ? 0.55 : -0.45);
    } else {
      // Enemy AI dodges laterally/away from player in 3D
      _tmpDir.subVectors(actor.pos, this.player.pos);
      _tmpDir.y = 0;
      if (_tmpDir.lengthSq() < 0.001) _tmpDir.set(1, 0, 0);
      _tmpDir.normalize();
      const perpX = -_tmpDir.z * (Math.random() > 0.5 ? 1 : -1);
      const perpZ = _tmpDir.x * (Math.random() > 0.5 ? 1 : -1);
      tgt.x += _tmpDir.x * 1.4 + perpX * 2.3;
      tgt.z += _tmpDir.z * 1.4 + perpZ * 2.3;
      tgt.y += (Math.random() > 0.5 ? 0.6 : -0.5);
    }
    clampToArena(tgt, ARENA_RADIUS);
    actor.targetPos = tgt;
    if (actor.rig) triggerBettaAnim(actor.rig, 'dodge', 0.46);
    this.vfx.spawnBurst(actor.pos, '#e0f2fe', 8);
    if (isPlayer) audioEngine.playBubble();
    this.spawnFloatingText(actor.pos, 'DODGE', '#bae6fd', false);
  }

  private scheduleBattleTimer(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.pendingTimers.delete(id);
      if (this.disposed || this.battlePhase !== 'fighting') return;
      fn();
    }, ms);
    this.pendingTimers.add(id);
  }

  private clearPendingTimers(): void {
    this.pendingTimers.forEach((id) => window.clearTimeout(id));
    this.pendingTimers.clear();
  }

  private executeSkill(
    attacker: FighterState,
    defender: FighterState,
    skillId: SkillId,
    isPlayer: boolean,
  ): void {
    const skill = SKILLS[skillId];
    if (!skill) return;
    if (attacker.actionLock > 0 || attacker.cooldowns[skillId] > 0) return;
    if (attacker.stamina < skill.staminaCost) {
      if (isPlayer) this.spawnFloatingText(attacker.pos, 'LOW STAMINA', '#fbbf24', false);
      return;
    }

    attacker.stamina -= skill.staminaCost;
    attacker.cooldowns[skillId] = skill.cooldown;
    if (isPlayer && skillId !== 'fin_strike') this.skillsUsedThisBattle += 1;

    const dist = this.distBetween(attacker, defender);
    _tmpDir.subVectors(defender.pos, attacker.pos);
    if (_tmpDir.lengthSq() < 0.0001) {
      _tmpDir.set(Math.cos(attacker.yaw), 0, -Math.sin(attacker.yaw));
    } else {
      _tmpDir.normalize();
    }
    // Snap attacker facing toward target on attack/skill launch
    attacker.yaw = yawFromXZ(_tmpDir.x, _tmpDir.z);

    if (skillId === 'bubble_shield') {
      attacker.shieldTimer = 4.2;
      attacker.actionLock = 0.42;
      if (attacker.rig) {
        triggerBettaAnim(attacker.rig, 'skill', 0.55);
        attacker.rig.shieldMesh.visible = true;
      }
      this.vfx.spawnShockwave(attacker.pos, '#a5f3fc', 6.5, true);
      audioEngine.playSkill('shield');
      this.spawnFloatingText(attacker.pos, 'WATER SHIELD', '#a5f3fc', false);
      return;
    }

    if (skillId === 'fin_strike') {
      attacker.actionLock = 0.36;
      const stepDist = Math.min(2.4, Math.max(0.7, dist - 1.55));
      const tgt = attacker.pos.clone().addScaledVector(_tmpDir, stepDist);
      clampToArena(tgt, ARENA_RADIUS);
      attacker.targetPos = tgt;
      if (attacker.rig) triggerBettaAnim(attacker.rig, 'attack', 0.4);
      this.scheduleBattleTimer(() => {
        // True 3D Euclidean hit detection!
        if (this.distBetween(attacker, defender) <= skill.range) {
          this.applyDamage(attacker, defender, skill.powerMultiplier, isPlayer, false, skill.accentColor);
        } else {
          this.spawnFloatingText(attacker.pos, 'OUT OF RANGE', '#94a3b8', false);
          audioEngine.playBubble();
        }
      }, 150);
      return;
    }

    if (skillId === 'aqua_dash') {
      attacker.actionLock = 0.56;
      const stepDist = Math.min(6.4, Math.max(3.0, dist - 1.35));
      const tgt = attacker.pos.clone().addScaledVector(_tmpDir, stepDist);
      tgt.y = defender.pos.y;
      clampToArena(tgt, ARENA_RADIUS);
      attacker.targetPos = tgt;
      if (attacker.rig) triggerBettaAnim(attacker.rig, 'dash', 0.54);
      audioEngine.playSkill('dash');
      this.vfx.spawnBurst(attacker.pos, '#22d3ee', 14);
      this.scheduleBattleTimer(() => {
        if (this.distBetween(attacker, defender) <= 3.6) {
          this.applyDamage(attacker, defender, skill.powerMultiplier, isPlayer, false, '#22d3ee');
        } else {
          this.spawnFloatingText(attacker.pos, 'MISS', '#94a3b8', false);
        }
      }, 210);
      return;
    }

    if (skillId === 'water_blast') {
      attacker.actionLock = 0.48;
      if (attacker.rig) triggerBettaAnim(attacker.rig, 'skill', 0.5);
      audioEngine.playSkill('blast');
      this.vfx.spawnWaterBlast(attacker.pos, defender.pos, '#38bdf8', () => {
        if (this.disposed || this.battlePhase !== 'fighting') return;
        if (this.distBetween(attacker, defender) <= skill.range + 1.4) {
          this.applyDamage(attacker, defender, skill.powerMultiplier, isPlayer, false, '#38bdf8');
        }
      });
      return;
    }

    if (skillId === 'tidal_wave') {
      // FIN STORM: Rapid 3-hit swirling fin barrage!
      attacker.actionLock = 0.85;
      const stepDist = Math.min(4.4, Math.max(1.1, dist - 1.5));
      const tgt = attacker.pos.clone().addScaledVector(_tmpDir, stepDist);
      tgt.y = defender.pos.y;
      clampToArena(tgt, ARENA_RADIUS);
      attacker.targetPos = tgt;
      if (attacker.rig) triggerBettaAnim(attacker.rig, 'fin_storm', 0.82);
      audioEngine.playSkill('wave');
      this.showBanner('FIN STORM', '#facc15', 0.85);
      this.vfx.spawnShockwave(attacker.pos, '#22d3ee', 11, true);

      [140, 320, 500].forEach((delay, idx) => {
        this.scheduleBattleTimer(() => {
          if (this.distBetween(attacker, defender) <= skill.range) {
            this.vfx.spawnShockwave(defender.pos, idx === 2 ? '#fbbf24' : '#22d3ee', 7 + idx * 2, false);
            this.applyDamage(
              attacker,
              defender,
              skill.powerMultiplier * (idx === 2 ? 0.44 : 0.3),
              isPlayer,
              false,
              idx === 2 ? '#fbbf24' : '#facc15',
            );
          } else if (idx === 0) {
            this.spawnFloatingText(attacker.pos, 'OUT OF RANGE', '#94a3b8', false);
          }
        }, delay);
      });
    }
  }

  private executeUltimate(
    attacker: FighterState,
    defender: FighterState,
    isPlayer: boolean,
  ): void {
    if (attacker.ultimate < 100 || attacker.actionLock > 0) return;
    attacker.ultimate = 0;
    attacker.actionLock = 1.25;
    attacker.invulnTimer = 1.25;
    if (isPlayer) this.skillsUsedThisBattle += 1;

    this.cinematicTimer = 1.35;
    if (attacker.rig) triggerBettaAnim(attacker.rig, 'ultimate', 1.2);
    audioEngine.playSkill('ultimate');
    this.showBanner('OCEAN RAGNAROK', '#fbbf24', 1.4);
    this.vfx.triggerOceanBurst(defender.pos);

    this.scheduleBattleTimer(() => {
      this.applyDamage(attacker, defender, 3.65, isPlayer, true, '#fbbf24');
    }, 520);
  }

  private applyDamage(
    attacker: FighterState,
    defender: FighterState,
    mult: number,
    attackerIsPlayer: boolean,
    isUltimate: boolean,
    fxColor: string,
  ): void {
    if (defender.invulnTimer > 0 && !isUltimate) {
      this.spawnFloatingText(defender.pos, 'DODGED', '#a5f3fc', false);
      return;
    }

    const aSp = BETTA_BY_ID[attacker.speciesId] ?? BETTA_BY_ID.blue_veiltail;
    const dSp = BETTA_BY_ID[defender.speciesId] ?? BETTA_BY_ID.red_veiltail;
    const elInfo = getElementMultiplier(aSp.element, dSp.element);

    const rawBase = Math.max(8, attacker.stats.attack * mult - defender.stats.defense * 0.42);
    const variance = 0.92 + Math.random() * 0.16;
    const isCrit = isUltimate || Math.random() < attacker.stats.critRate;
    let dmg = rawBase * variance * elInfo.multiplier * (isCrit ? attacker.stats.critDamage : 1.0);

    if (defender.shieldTimer > 0) dmg *= 0.4;
    else if (defender.defendTimer > 0) dmg *= 0.52;

    const finalDmg = Math.max(5, Math.round(dmg));
    defender.hp = Math.max(0, defender.hp - finalDmg);
    attacker.ultimate = Math.min(100, attacker.ultimate + (isUltimate ? 0 : 13));
    defender.ultimate = Math.min(100, defender.ultimate + 8);

    if (attackerIsPlayer) {
      this.combo += 1;
      this.comboTimer = 2.6;
      if (this.battleConfig?.mode === 'training') {
        this.trainingHits += 1;
      }
    }

    const burstColor = attackerIsPlayer ? hitEffectColor(this.equippedEffect, fxColor) : fxColor;
    _hitPos.copy(defender.pos).lerp(attacker.pos, 0.2);
    this.vfx.spawnBurst(_hitPos, burstColor, isCrit ? 22 : 12);
    if (isCrit) this.vfx.spawnShockwave(_hitPos, '#fbbf24', 8.5, false);
    audioEngine.playAttack(isCrit);

    if (defender.rig) {
      defender.rig.hitFlash = 1.0;
      if (defender.hp <= 0) triggerBettaAnim(defender.rig, 'defeat', 99);
      else triggerBettaAnim(defender.rig, 'hit', 0.34);
    }
    if (this.trainingOrb && attackerIsPlayer) {
      this.trainingOrb.scale.setScalar(1.24);
    }

    // 3D knockback away from attacker
    _tmpDir.subVectors(defender.pos, attacker.pos);
    _tmpDir.y = 0;
    if (_tmpDir.lengthSq() < 0.001) _tmpDir.set(Math.cos(attacker.yaw), 0, -Math.sin(attacker.yaw));
    _tmpDir.normalize();
    defender.pos.addScaledVector(_tmpDir, isUltimate ? 1.85 : 1.05);
    clampToArena(defender.pos, ARENA_RADIUS);
    this.hitstopTimer = isUltimate ? 0.075 : isCrit ? 0.042 : 0.02;
    this.cameraShake = isUltimate ? 0.58 : isCrit ? 0.28 : 0.12;

    const label = isCrit ? `${finalDmg}! CRIT` : `${finalDmg}`;
    this.spawnFloatingText(
      defender.pos,
      elInfo.label === 'strong' ? `${label} ▲` : label,
      isCrit ? '#fbbf24' : attackerIsPlayer ? '#ffffff' : '#fb7185',
      isCrit,
    );

    if (this.battleConfig?.mode === 'training' && this.trainingHits >= this.trainingTarget) {
      this.finishBattle(true);
    } else if (defender.hp <= 0 && this.battleConfig?.mode !== 'training') {
      this.finishBattle(attackerIsPlayer);
    }
  }

  private finishBattle(won: boolean): void {
    if (this.battlePhase === 'victory' || this.battlePhase === 'defeat') return;
    this.clearPendingTimers();
    this.battlePhase = won ? 'victory' : 'defeat';
    this.autoBattle = false;

    if (won) {
      audioEngine.playVictory();
      if (this.player.rig) triggerBettaAnim(this.player.rig, 'victory', 99);
      if (this.enemy.rig) triggerBettaAnim(this.enemy.rig, 'defeat', 99);
      this.showBanner(
        this.battleConfig?.mode === 'training' ? 'TRAINING COMPLETE' : 'VICTORY',
        '#fbbf24',
        2.5,
      );
    } else {
      audioEngine.playDefeat();
      if (this.player.rig) triggerBettaAnim(this.player.rig, 'defeat', 99);
      if (this.enemy.rig) triggerBettaAnim(this.enemy.rig, 'victory', 99);
      this.showBanner('DEFEAT', '#fb7185', 2.5);
    }

    if (this.battleConfig) {
      const reward = this.onBattleEnd(this.battleConfig, won, this.skillsUsedThisBattle);
      this.finalResult = {
        won,
        ...reward,
        trainingStat: this.battleConfig.trainingStat,
      };
    }
    this.emitSnapshot();
  }

  private showBanner(text: string, color: string, duration: number): void {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerTimer = duration;
  }

  private spawnFloatingText(
    worldPos: THREE.Vector3,
    text: string,
    color: string,
    isCrit: boolean,
  ): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    _projVec.copy(worldPos);
    _projVec.y += 1.25;
    _projVec.project(this.camera);
    // Skip floating numbers behind camera clip plane
    if (_projVec.z > 1) return;
    const x = ((_projVec.x + 1) / 2) * w + (Math.random() - 0.5) * 28;
    const y = ((-_projVec.y + 1) / 2) * h + (Math.random() - 0.5) * 18;
    const id = this.dmgSeq++;
    this.floatingDamages.push({ id, x, y, text, color, isCrit });
    this.dmgExpiries.set(id, 0.85);
    if (this.floatingDamages.length > 12) {
      const removed = this.floatingDamages.shift();
      if (removed) this.dmgExpiries.delete(removed.id);
    }
  }

  private getPlayerMoveInput(): { x: number; y: number } {
    let kx = this.joystickVec.x;
    let ky = this.joystickVec.y;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) kx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) kx += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) ky += 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) ky -= 1;
    const len = Math.hypot(kx, ky);
    if (len > 1) return { x: kx / len, y: ky / len };
    return { x: kx, y: ky };
  }

  private updateFighter(
    f: FighterState,
    dt: number,
    elapsed: number,
    moveInput: { x: number; y: number } | null,
    opponent: FighterState,
    isPlayer: boolean,
  ): void {
    if (this.battlePhase === 'fighting') {
      f.stamina = Math.min(f.stats.stamina, f.stamina + (14 + f.stats.speed * 0.16) * dt);
    }
    f.actionLock = Math.max(0, f.actionLock - dt);
    f.shieldTimer = Math.max(0, f.shieldTimer - dt);
    f.defendTimer = Math.max(0, f.defendTimer - dt);
    f.dodgeTimer = Math.max(0, f.dodgeTimer - dt);
    f.invulnTimer = Math.max(0, f.invulnTimer - dt);

    (Object.keys(f.cooldowns) as SkillId[]).forEach((k) => {
      if (f.cooldowns[k] > 0) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt);
    });

    const baseSpeed = 4.9 + f.stats.speed * 0.058;
    let targetYaw = f.yaw;
    let targetPitch = 0;

    if (f.targetPos && (f.actionLock > 0 || f.dodgeTimer > 0)) {
      f.pos.x = THREE.MathUtils.damp(f.pos.x, f.targetPos.x, 12, dt);
      f.pos.y = THREE.MathUtils.damp(f.pos.y, f.targetPos.y, 12, dt);
      f.pos.z = THREE.MathUtils.damp(f.pos.z, f.targetPos.z, 12, dt);
      clampToArena(f.pos, ARENA_RADIUS);
      const dxO = opponent.pos.x - f.pos.x;
      const dzO = opponent.pos.z - f.pos.z;
      if (dxO * dxO + dzO * dzO > 0.001) targetYaw = yawFromXZ(dxO, dzO);
    } else if (f.actionLock <= 0 && moveInput && this.battlePhase === 'fighting') {
      f.targetPos = null;
      let moveX = 0;
      let moveY = 0;
      let moveZ = 0;

      if (isPlayer && !this.autoBattle) {
        // Free Fire TPS camera-relative swimming: W/Up moves forward along camera aim, D/Right strafes right!
        _camFwdXZ.set(Math.cos(this.tpsYaw), 0, -Math.sin(this.tpsYaw));
        _camRightXZ.set(Math.sin(this.tpsYaw), 0, Math.cos(this.tpsYaw));
        moveX = _camFwdXZ.x * moveInput.y + _camRightXZ.x * moveInput.x;
        moveZ = _camFwdXZ.z * moveInput.y + _camRightXZ.z * moveInput.x;
        // Underwater altitude control: pitch guides diving when unlocked, or gently matches locked enemy height
        if (this.targetLocked && Math.abs(moveInput.y) > 0.1) {
          moveY = THREE.MathUtils.clamp((opponent.pos.y - f.pos.y) * 0.85, -0.8, 0.8);
        } else {
          moveY = THREE.MathUtils.clamp(-Math.sin(this.tpsPitch) * moveInput.y * 1.1, -0.85, 0.85);
        }
      } else {
        // AI returns world XZ vector in (x, y) — y maps to world Z!
        moveX = moveInput.x;
        moveZ = moveInput.y;
        moveY = THREE.MathUtils.clamp((opponent.pos.y - f.pos.y) * 0.65, -0.75, 0.75);
      }

      const lenXZ = Math.hypot(moveX, moveZ);
      if (lenXZ > 1) {
        moveX /= lenXZ;
        moveZ /= lenXZ;
      }

      f.vel.x = THREE.MathUtils.damp(f.vel.x, moveX * baseSpeed, 9, dt);
      f.vel.y = THREE.MathUtils.damp(f.vel.y, moveY * baseSpeed * 0.7, 7, dt);
      f.vel.z = THREE.MathUtils.damp(f.vel.z, moveZ * baseSpeed, 9, dt);
      f.pos.addScaledVector(f.vel, dt);
      clampToArena(f.pos, ARENA_RADIUS);

      // Facing rule:
      // - Target-locked (or AI): always face opponent for tight combat strafing
      // - Unlocked free swim: turn smoothly into movement direction like Free Fire sprint
      const dxO = opponent.pos.x - f.pos.x;
      const dzO = opponent.pos.z - f.pos.z;
      const horizSpeed = Math.hypot(moveX, moveZ);
      if ((isPlayer && !this.autoBattle && !this.targetLocked) && horizSpeed > 0.15) {
        targetYaw = yawFromXZ(moveX, moveZ);
      } else if (dxO * dxO + dzO * dzO > 0.001) {
        targetYaw = yawFromXZ(dxO, dzO);
      }
      targetPitch = THREE.MathUtils.clamp(f.vel.y * 0.06, -0.34, 0.34);

      // Map 3D velocity to natural swimming animations
      if (f.rig && f.rig.shieldMesh.visible === false) {
        const mag = Math.hypot(moveX, moveZ);
        if (mag < 0.14 && Math.abs(moveY) < 0.14) {
          if (f.rig.animState !== 'idle') f.rig.animState = 'idle';
        } else if (Math.abs(moveY) > mag * 1.15) {
          f.rig.animState = moveY > 0 ? 'up' : 'down';
        } else {
          const forwardDot = moveX * Math.cos(f.yaw) + moveZ * (-Math.sin(f.yaw));
          if (mag > 0.88 && forwardDot > 0.3) f.rig.animState = 'fast';
          else f.rig.animState = forwardDot >= -0.15 ? 'forward' : 'backward';
        }
      }
    } else if (this.battlePhase === 'fighting' && f.actionLock <= 0) {
      f.vel.multiplyScalar(0.88);
      f.pos.y = THREE.MathUtils.damp(
        f.pos.y,
        THREE.MathUtils.clamp(f.pos.y + Math.sin(elapsed * 1.5) * 0.014, ARENA_MIN_Y + 0.35, ARENA_MAX_Y - 0.3),
        4,
        dt,
      );
      const dxO = opponent.pos.x - f.pos.x;
      const dzO = opponent.pos.z - f.pos.z;
      if ((this.targetLocked || !isPlayer) && dxO * dxO + dzO * dzO > 0.001) {
        targetYaw = yawFromXZ(dxO, dzO);
      }
    }

    if (this.battlePhase === 'fighting') {
      f.yaw = dampAngle(f.yaw, targetYaw, 10.5, dt);
      f.pitch = THREE.MathUtils.damp(f.pitch, targetPitch, 8, dt);
    }

    if (f.rig) {
      f.rig.root.position.copy(f.pos);
      f.rig.root.rotation.y = f.yaw;
      f.rig.root.rotation.z = f.pitch;
      f.rig.shieldMesh.visible = f.shieldTimer > 0 || f.defendTimer > 0;
      updateBettaAnimation(f.rig, dt, elapsed);
    }
    if (f.shadow) {
      f.shadow.position.set(f.pos.x, -2.3, f.pos.z);
    }
  }

  private runSmartAi(
    actor: FighterState,
    target: FighterState,
    isPlayerSide: boolean,
    dt: number,
  ): { x: number; y: number } {
    const tuning = AI_TUNING[isPlayerSide ? 'Hard' : this.aiDifficulty];
    const dist = this.distBetween(actor, target);
    const dx = target.pos.x - actor.pos.x;
    const dz = target.pos.z - actor.pos.z;
    const lenXZ = Math.hypot(dx, dz) || 1;
    const toTargetX = dx / lenXZ;
    const toTargetZ = dz / lenXZ;
    const perpX = -toTargetZ;
    const perpZ = toTargetX;

    if (!isPlayerSide) this.aiThinkTimer -= dt;
    if (actor.actionLock > 0) return { x: 0, y: 0 };

    if (!isPlayerSide && this.aiThinkTimer <= 0) {
      this.aiThinkTimer = tuning.thinkMin + Math.random() * tuning.thinkSpan;
      const roll = Math.random();
      const hpRatio = actor.hp / actor.stats.hp;
      const [s1, s2] = actor.equippedSkills;

      if (actor.ultimate >= 100 && roll < 0.85) {
        actor.aiState = 'Ultimate';
        this.executeUltimate(actor, target, isPlayerSide);
        return { x: 0, y: 0 };
      }

      // Reactive dodge when target is mid-attack close by
      if (target.actionLock > 0.12 && dist < 4.5 && actor.stamina >= 14 && roll < tuning.dodgeChance) {
        actor.aiState = 'Dodge';
        this.executeDodge(actor, isPlayerSide);
        return { x: 0, y: 0 };
      }

      // Defensive Water Shield when HP is getting low
      if (
        hpRatio < 0.5 &&
        actor.shieldTimer <= 0 &&
        actor.cooldowns.bubble_shield <= 0 &&
        actor.equippedSkills.includes('bubble_shield') &&
        roll < 0.55
      ) {
        actor.aiState = 'Shield';
        this.executeSkill(actor, target, 'bubble_shield', isPlayerSide);
        return { x: 0, y: 0 };
      }

      // Defend against incoming attack
      if (target.actionLock > 0.15 && dist < 5.0 && actor.stamina >= 10 && roll < tuning.defendChance) {
        actor.aiState = 'Defend';
        this.executeDefend(actor, isPlayerSide);
        return { x: 0, y: 0 };
      }

      // Skill usage based on 3D distance
      if (dist <= 9.5 && dist >= 3.2 && actor.cooldowns[s1] <= 0 && actor.stamina >= SKILLS[s1].staminaCost && roll < tuning.aggro) {
        actor.aiState = 'Skill';
        this.executeSkill(actor, target, s1, isPlayerSide);
        return { x: 0, y: 0 };
      }
      if (dist <= 6.8 && actor.cooldowns[s2] <= 0 && actor.stamina >= SKILLS[s2].staminaCost && roll < tuning.aggro) {
        actor.aiState = 'Skill';
        this.executeSkill(actor, target, s2, isPlayerSide);
        return { x: 0, y: 0 };
      }

      // Melee strike when inside range
      if (dist <= 3.3 && actor.cooldowns.fin_strike <= 0 && actor.stamina >= 7 && roll < tuning.aggro) {
        actor.aiState = 'Attack';
        this.executeSkill(actor, target, 'fin_strike', isPlayerSide);
        return { x: 0, y: 0 };
      }

      // 3D circling / flanking / retreat AI vectors (stored in x=worldX, y=worldZ)
      const strafeDir = Math.random() > 0.5 ? 1 : -1;
      if (actor.stamina < 24 || (hpRatio < 0.3 && roll < 0.5)) {
        actor.aiState = 'Keep Distance';
        this.aiGoalVec.set(
          (-toTargetX * 0.85 + perpX * strafeDir * 0.4) * tuning.speedMult,
          (-toTargetZ * 0.85 + perpZ * strafeDir * 0.4) * tuning.speedMult,
        );
      } else if (dist > 3.2) {
        actor.aiState = 'Approach';
        this.aiGoalVec.set(
          (toTargetX * 0.9 + perpX * strafeDir * 0.35) * tuning.speedMult,
          (toTargetZ * 0.9 + perpZ * strafeDir * 0.35) * tuning.speedMult,
        );
      } else {
        actor.aiState = 'Strafe';
        this.aiGoalVec.set(perpX * strafeDir * 0.78, perpZ * strafeDir * 0.78);
      }
    }

    if (isPlayerSide) {
      if (actor.ultimate >= 100) {
        this.executeUltimate(actor, target, true);
        return { x: 0, y: 0 };
      }
      const [s1, s2] = actor.equippedSkills;
      if (actor.hp / actor.stats.hp < 0.5 && actor.cooldowns.bubble_shield <= 0 && actor.equippedSkills.includes('bubble_shield')) {
        this.executeSkill(actor, target, 'bubble_shield', true);
      } else if (dist <= 7.0 && actor.cooldowns[s1] <= 0 && actor.stamina >= SKILLS[s1].staminaCost) {
        this.executeSkill(actor, target, s1, true);
      } else if (dist <= 6.5 && actor.cooldowns[s2] <= 0 && actor.stamina >= SKILLS[s2].staminaCost) {
        this.executeSkill(actor, target, s2, true);
      } else if (dist <= 3.3 && actor.cooldowns.fin_strike <= 0) {
        this.executeSkill(actor, target, 'fin_strike', true);
      }
      return dist > 2.6
        ? { x: toTargetX * 0.92, y: toTargetZ * 0.92 }
        : { x: perpX * Math.sin(this.elapsed * 1.4) * 0.45, y: perpZ * Math.sin(this.elapsed * 1.4) * 0.45 };
    }

    return { x: this.aiGoalVec.x, y: this.aiGoalVec.y };
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    if (!this.isSoftwareGl && this.settings.fpsCap === 30 && now - this.lastFramePush < 31) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }
    this.lastFramePush = now;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.builtArena) {
      updateUnderwaterArena(this.builtArena, dt, this.elapsed, this.settings.particlesEnabled);
    }

    const aspect = this.camera.aspect || 1;
    const portraitFactor = THREE.MathUtils.clamp((1.05 - aspect) / 0.5, 0, 1);

    if (this.engineMode === 'menu') {
      const heroX = THREE.MathUtils.lerp(1.6, 0.0, portraitFactor);
      const heroY = THREE.MathUtils.lerp(0.25, 0.2, portraitFactor);
      this.menuAmbientRigs.forEach((rig, i) => {
        if (i === 0) {
          rig.root.position.x = heroX + Math.sin(this.elapsed * 0.45) * THREE.MathUtils.lerp(0.65, 0.4, portraitFactor);
          rig.root.position.y = heroY + Math.sin(this.elapsed * 0.8) * 0.3;
          rig.root.rotation.y = Math.PI + 0.32 + Math.sin(this.elapsed * 0.45) * 0.16;
        } else {
          const angle = this.elapsed * (0.22 + i * 0.06) + i * Math.PI;
          rig.root.position.x = Math.cos(angle) * THREE.MathUtils.lerp(6.2 + i, 4.2 + i * 0.6, portraitFactor);
          rig.root.position.z = -5.2 + Math.sin(angle) * 2.2;
          rig.root.position.y = (i === 1 ? 2.1 : -0.9) + Math.sin(this.elapsed * 1.1 + i) * 0.35;
          rig.root.rotation.y = -angle + Math.PI / 2;
        }
        updateBettaAnimation(rig, dt, this.elapsed);
      });
      const menuFov = THREE.MathUtils.lerp(44, 58, portraitFactor);
      if (Math.abs(this.camera.fov - menuFov) > 0.2) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, menuFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.set(
        Math.sin(this.elapsed * 0.15) * THREE.MathUtils.lerp(1.2, 0.7, portraitFactor),
        THREE.MathUtils.lerp(1.45, 1.1, portraitFactor) + Math.sin(this.elapsed * 0.22) * 0.25,
        THREE.MathUtils.lerp(9.4, 11.4, portraitFactor),
      );
      this.camera.lookAt(THREE.MathUtils.lerp(0.2, 0, portraitFactor), THREE.MathUtils.lerp(0.2, 0.05, portraitFactor), 0);
    } else if (this.engineMode === 'showcase') {
      const showcaseFov = THREE.MathUtils.lerp(44, 56, portraitFactor);
      if (Math.abs(this.camera.fov - showcaseFov) > 0.2) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, showcaseFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
      if (this.showcaseRig) {
        updateBettaAnimation(this.showcaseRig, dt, this.elapsed);
        if (!this.isDragging) {
          this.showcaseYaw += dt * 0.25;
        }
        this.showcaseRig.root.rotation.y = this.showcaseYaw;
      }
      this.camera.position.set(
        0,
        THREE.MathUtils.lerp(0.85, 0.45, portraitFactor),
        THREE.MathUtils.lerp(6.2, 7.6, portraitFactor) + this.userZoomOffset * 0.4,
      );
      this.camera.lookAt(0, THREE.MathUtils.lerp(0.25, -0.75, portraitFactor), 0);
    } else {
      // REAL-TIME 3D TPS BATTLE (FREE FIRE OVER-THE-SHOULDER — PORTRAIT & LANDSCAPE ADAPTIVE)
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        if (this.battlePhase === 'countdown') {
          this.countdownTimer -= dt;
          if (this.countdownTimer <= 0) this.battlePhase = 'fighting';
        } else if (this.battlePhase === 'fighting') {
          if (this.battleConfig?.mode !== 'training') {
            this.battleTimer = Math.max(0, this.battleTimer - dt);
            if (this.battleTimer <= 0) {
              this.finishBattle(this.player.hp / this.player.stats.hp >= this.enemy.hp / this.enemy.stats.hp);
            }
          }
          const pMove = this.autoBattle
            ? this.runSmartAi(this.player, this.enemy, true, dt)
            : this.getPlayerMoveInput();
          const eMove =
            this.battleConfig?.mode === 'training'
              ? { x: 0, y: 0 }
              : this.runSmartAi(this.enemy, this.player, false, dt);

          this.updateFighter(this.player, dt, this.elapsed, pMove, this.enemy, true);
          this.updateFighter(this.enemy, dt, this.elapsed, eMove, this.player, false);

          // 3D soft body separation collision so fish never pass inside each other
          _tmpDir.subVectors(this.enemy.pos, this.player.pos);
          const bodyDist = _tmpDir.length();
          const minSep = 1.5;
          if (bodyDist < minSep) {
            if (bodyDist > 0.001) _tmpDir.divideScalar(bodyDist);
            else _tmpDir.set(1, 0, 0);
            const push = (minSep - bodyDist) * 0.5;
            this.player.pos.addScaledVector(_tmpDir, -push);
            clampToArena(this.player.pos, ARENA_RADIUS);
            if (this.battleConfig?.mode !== 'training') {
              this.enemy.pos.addScaledVector(_tmpDir, push);
              clampToArena(this.enemy.pos, ARENA_RADIUS);
            }
            if (this.player.rig) this.player.rig.root.position.copy(this.player.pos);
            if (this.enemy.rig) this.enemy.rig.root.position.copy(this.enemy.pos);
          }
        } else if (this.battlePhase !== 'paused') {
          this.updateFighter(this.player, dt, this.elapsed, null, this.enemy, true);
          this.updateFighter(this.enemy, dt, this.elapsed, null, this.player, false);
        }

        if (this.battlePhase !== 'paused') {
          if (this.trainingOrb) {
            this.trainingOrb.position.set(
              this.enemy.pos.x,
              this.enemy.pos.y + Math.sin(this.elapsed * 2.2) * 0.28,
              this.enemy.pos.z,
            );
            this.trainingOrb.rotation.y += dt * 1.4;
            this.trainingOrb.scale.setScalar(THREE.MathUtils.damp(this.trainingOrb.scale.x, 1, 8, dt));
          }
          this.vfx.update(dt);
        }
      }

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 0;
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.bannerText = null;
      }

      let dmgChanged = false;
      for (let i = this.floatingDamages.length - 1; i >= 0; i--) {
        const d = this.floatingDamages[i];
        const left = (this.dmgExpiries.get(d.id) ?? 0) - dt;
        if (left <= 0) {
          this.floatingDamages.splice(i, 1);
          this.dmgExpiries.delete(d.id);
          dmgChanged = true;
        } else {
          this.dmgExpiries.set(d.id, left);
        }
      }

      // --- FREE FIRE OVER-THE-SHOULDER TPS CAMERA CONTROLLER ---
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.6);
      this.cinematicTimer = Math.max(0, this.cinematicTimer - dt);

      const dxE = this.enemy.pos.x - this.player.pos.x;
      const dyE = this.enemy.pos.y - this.player.pos.y;
      const dzE = this.enemy.pos.z - this.player.pos.z;
      const horizEnemyDist = Math.hypot(dxE, dzE);

      if ((this.targetLocked || this.autoBattle) && horizEnemyDist > 0.2) {
        const aimYaw = yawFromXZ(dxE, dzE);
        const aimPitch = THREE.MathUtils.clamp(
          THREE.MathUtils.lerp(0.14, 0.19, portraitFactor) - Math.atan2(dyE, horizEnemyDist) * 0.65,
          TPS_PITCH_MIN + 0.08,
          TPS_PITCH_MAX - 0.1,
        );
        this.tpsYaw = dampAngle(this.tpsYaw, aimYaw, 6.2, dt);
        this.tpsPitch = THREE.MathUtils.damp(this.tpsPitch, aimPitch, 4.5, dt);
      } else if (
        this.elapsed - this.lastLookDragTime > 0.9 &&
        this.player.vel.x * this.player.vel.x + this.player.vel.z * this.player.vel.z > 0.8 &&
        !this.isDragging
      ) {
        // Gently follow fish facing direction during free swimming when user isn't rotating camera
        this.tpsYaw = dampAngle(this.tpsYaw, this.player.yaw, 2.2, dt);
      }

      // Dynamic Vertical FOV: widened on Portrait (9:16) so both player & enemy stay in frame
      const pSpeed = Math.hypot(this.player.vel.x, this.player.vel.z);
      const baseFov = THREE.MathUtils.lerp(56, 70, portraitFactor);
      const targetFov =
        this.cinematicTimer > 0
          ? baseFov - 7
          : pSpeed > 6.2 || this.player.dodgeTimer > 0
            ? baseFov + 5
            : baseFov;
      if (Math.abs(this.camera.fov - targetFov) > 0.15) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
        this.camera.updateProjectionMatrix();
      }

      // Over-the-shoulder orthonormal basis
      const cosP = Math.cos(this.tpsPitch);
      const sinP = Math.sin(this.tpsPitch);
      _camFwdXZ.set(Math.cos(this.tpsYaw), 0, -Math.sin(this.tpsYaw));
      _camRightXZ.set(Math.sin(this.tpsYaw), 0, Math.cos(this.tpsYaw));
      _camFwd.set(_camFwdXZ.x * cosP, -sinP, _camFwdXZ.z * cosP).normalize();

      // Portrait-tightened shoulder offset & lifted vertical pivot so bottom thumb controls never hide the fish
      const shoulderRight = THREE.MathUtils.lerp(TPS_SHOULDER_RIGHT, 0.38, portraitFactor);
      const shoulderUp = THREE.MathUtils.lerp(TPS_SHOULDER_UP, 0.92, portraitFactor);
      const portraitDistBonus = THREE.MathUtils.lerp(0, 1.55, portraitFactor);
      const baseDist = this.tpsDist + portraitDistBonus;
      const effectiveDist =
        this.cinematicTimer > 0 ? Math.max(TPS_DIST_MIN, baseDist - 1.4) : baseDist;

      _shoulderPivot
        .copy(this.player.pos)
        .addScaledVector(_camRightXZ, shoulderRight)
        .addScaledVector(THREE.Object3D.DEFAULT_UP, shoulderUp);

      // Desired camera position behind & above the fish
      _desiredCamPos.copy(_shoulderPivot).addScaledVector(_camFwd, -effectiveDist);

      // Analytical arena collision avoidance (keeps camera inside rock/coral/temple ring & above sand!)
      const rayBackX = _desiredCamPos.x - _shoulderPivot.x;
      const rayBackY = _desiredCamPos.y - _shoulderPivot.y;
      const rayBackZ = _desiredCamPos.z - _shoulderPivot.z;
      let safeT = 1.0;

      // 1. Floor & ceiling collision
      if (rayBackY < -0.001 && _desiredCamPos.y < CAM_MIN_Y) {
        safeT = Math.min(safeT, (CAM_MIN_Y - _shoulderPivot.y) / rayBackY);
      } else if (rayBackY > 0.001 && _desiredCamPos.y > CAM_MAX_Y) {
        safeT = Math.min(safeT, (CAM_MAX_Y - _shoulderPivot.y) / rayBackY);
      }

      // 2. Circular perimeter cylinder collision (avoids coral/crystal/pillar walls at r >= 10.2)
      const a = rayBackX * rayBackX + rayBackZ * rayBackZ;
      if (a > 0.0001) {
        const b = 2 * (_shoulderPivot.x * rayBackX + _shoulderPivot.z * rayBackZ);
        const c =
          _shoulderPivot.x * _shoulderPivot.x +
          _shoulderPivot.z * _shoulderPivot.z -
          CAM_BOUND_RADIUS * CAM_BOUND_RADIUS;
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const tWall = (-b + Math.sqrt(disc)) / (2 * a);
          if (tWall >= 0 && tWall < safeT) safeT = tWall;
        }
      }

      safeT = THREE.MathUtils.clamp(safeT, 2.1 / Math.max(2.1, effectiveDist), 1.0);
      _desiredCamPos.set(
        _shoulderPivot.x + rayBackX * safeT,
        Math.max(CAM_MIN_Y, Math.min(CAM_MAX_Y, _shoulderPivot.y + rayBackY * safeT)),
        _shoulderPivot.z + rayBackZ * safeT,
      );

      // Subtle combat impact shake
      if (this.cameraShake > 0.001) {
        _desiredCamPos.x += (Math.random() - 0.5) * this.cameraShake;
        _desiredCamPos.y += (Math.random() - 0.5) * this.cameraShake * 0.7;
        _desiredCamPos.z += (Math.random() - 0.5) * this.cameraShake;
      }

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 10, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 10, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 10, dt);

      // Look downrange from the over-the-shoulder pivot (bias slightly onto locked enemy)
      _lookTarget.copy(_shoulderPivot).addScaledVector(_camFwd, 11.5);
      if (this.targetLocked || this.autoBattle) {
        _lookTarget.lerp(this.enemy.pos, THREE.MathUtils.lerp(0.58, 0.72, portraitFactor));
      }
      _lookTarget.y -= THREE.MathUtils.lerp(0, 0.32, portraitFactor);
      this.camLookTarget.x = THREE.MathUtils.damp(this.camLookTarget.x, _lookTarget.x, 12, dt);
      this.camLookTarget.y = THREE.MathUtils.damp(this.camLookTarget.y, _lookTarget.y, 12, dt);
      this.camLookTarget.z = THREE.MathUtils.damp(this.camLookTarget.z, _lookTarget.z, 12, dt);
      this.camera.lookAt(this.camLookTarget);

      this.snapshotAccum += dt;
      if (this.snapshotAccum >= 0.06 || dmgChanged) {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private emitSnapshot(): void {
    if (!this.battleConfig) return;
    const pSp = BETTA_BY_ID[this.player.speciesId] ?? BETTA_BY_ID.blue_veiltail;
    const eSp = BETTA_BY_ID[this.enemy.speciesId] ?? BETTA_BY_ID.red_veiltail;
    const el = getElementMultiplier(pSp.element, eSp.element);
    const dist = this.distBetween(this.player, this.enemy);

    // Project enemy world position for Free Fire-style target lock reticle
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    _projVec.copy(this.enemy.pos);
    _projVec.y += 0.2;
    _projVec.project(this.camera);
    const inFront = _projVec.z <= 1;
    let mx = ((_projVec.x + 1) / 2) * w;
    let my = ((-_projVec.y + 1) / 2) * h;
    if (!inFront) {
      mx = w - mx;
      my = h - Math.max(40, Math.min(h - 40, my));
    }
    const onScreen = inFront && mx >= 28 && mx <= w - 28 && my >= 28 && my <= h - 28;
    const clampedX = Math.max(30, Math.min(w - 30, mx));
    const clampedY = Math.max(68, Math.min(h - 68, my));
    const zoomRatio = 1 - (this.tpsDist - TPS_DIST_MIN) / (TPS_DIST_MAX - TPS_DIST_MIN);

    this.onSnapshot({
      phase: this.battlePhase,
      mode: this.battleConfig.mode,
      arenaId: this.battleConfig.arenaId,
      aiDifficulty: this.aiDifficulty,
      timer: Math.ceil(this.battleTimer),
      autoBattle: this.autoBattle,
      distance: Number(dist.toFixed(1)),
      inRange: dist <= SKILLS.fin_strike.range,
      targetLocked: this.targetLocked,
      cameraZoom: Number(THREE.MathUtils.clamp(zoomRatio, 0, 1).toFixed(2)),
      enemyMarker: { x: clampedX, y: clampedY, inFront, onScreen },
      player: {
        speciesId: this.player.speciesId,
        name: this.player.name,
        element: pSp.element,
        level: this.player.level,
        hp: Math.round(this.player.hp),
        maxHp: this.player.stats.hp,
        stamina: Math.round(this.player.stamina),
        maxStamina: this.player.stats.stamina,
        ultimateGauge: Math.round(this.player.ultimate),
        shielded: this.player.shieldTimer > 0 || this.player.defendTimer > 0,
        cooldowns: { ...this.player.cooldowns },
        equippedSkills: [...this.player.equippedSkills] as [SkillId, SkillId],
      },
      enemy: {
        speciesId: this.enemy.speciesId,
        name: this.enemy.name,
        element: eSp.element,
        level: this.enemy.level,
        hp: Math.round(this.enemy.hp),
        maxHp: this.enemy.stats.hp,
        stamina: Math.round(this.enemy.stamina),
        maxStamina: this.enemy.stats.stamina,
        shielded: this.enemy.shieldTimer > 0 || this.enemy.defendTimer > 0,
        isBoss: this.enemy.isBoss,
        aiState: this.enemy.aiState,
      },
      elementAdvantage: el.label,
      floatingDamages: [...this.floatingDamages],
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      combo: this.combo,
      trainingHits: this.battleConfig.mode === 'training' ? this.trainingHits : undefined,
      trainingTarget: this.battleConfig.mode === 'training' ? this.trainingTarget : undefined,
      result: this.finalResult,
    });
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.lookPointerId = null;
      return;
    }
    this.isDragging = true;
    this.lookPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.lockedDragAccum = 0;
    audioEngine.unlock();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    // Two-finger Android pinch-to-zoom
    if (this.activePointers.size >= 2 && this.engineMode === 'battle') {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (this.lastPinchDist !== null) {
        const delta = (this.lastPinchDist - dist) * 0.024;
        this.tpsDist = THREE.MathUtils.clamp(this.tpsDist + delta, TPS_DIST_MIN, TPS_DIST_MAX);
      }
      this.lastPinchDist = dist;
      return;
    }

    if (!this.isDragging || (this.lookPointerId !== null && e.pointerId !== this.lookPointerId)) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.engineMode === 'showcase') {
      this.showcaseYaw += dx * 0.01;
    } else if (this.engineMode === 'battle') {
      this.rotateCamera(dx, dy);
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = null;
    }
    if (this.lookPointerId === e.pointerId) {
      this.lookPointerId = null;
      this.isDragging = false;
      this.lockedDragAccum = 0;
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.engineMode === 'showcase') {
      this.userZoomOffset = THREE.MathUtils.clamp(this.userZoomOffset + e.deltaY * 0.004, -2.2, 3.0);
    } else if (this.engineMode === 'battle') {
      this.tpsDist = THREE.MathUtils.clamp(this.tpsDist + e.deltaY * 0.0045, TPS_DIST_MIN, TPS_DIST_MAX);
    }
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.heldKeys.add(e.code);
    if (this.engineMode !== 'battle') return;
    if (e.code === 'Escape') {
      this.togglePause();
      return;
    }
    if (e.code === 'KeyF' || e.code === 'Tab') {
      e.preventDefault();
      this.toggleTargetLock();
      return;
    }
    if (e.code === 'KeyJ' || e.code === 'Space') this.triggerPlayerAction('attack');
    else if (e.code === 'Digit1' || e.code === 'KeyK') this.triggerPlayerAction('skill1');
    else if (e.code === 'Digit2' || e.code === 'KeyL') this.triggerPlayerAction('skill2');
    else if (e.code === 'KeyE') this.triggerPlayerAction('defend');
    else if (e.code === 'ShiftLeft' || e.code === 'KeyQ') this.triggerPlayerAction('dodge');
    else if (e.code === 'KeyU' || e.code === 'KeyR') this.triggerPlayerAction('ultimate');
    else if (e.code === 'Equal' || e.code === 'NumpadAdd') this.adjustCameraZoom(-0.8);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.adjustCameraZoom(0.8);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.heldKeys.clear();
    this.activePointers.clear();
    this.lastPinchDist = null;
    this.isDragging = false;
    this.lookPointerId = null;
    this.joystickVec.x = 0;
    this.joystickVec.y = 0;
  };

  private setupListeners(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
  }

  private clearMenuAmbient(): void {
    this.menuAmbientRigs.forEach((r) => {
      this.scene.remove(r.root);
      disposeBettaRig(r);
    });
    this.menuAmbientRigs = [];
  }

  private clearShowcase(): void {
    if (this.showcaseRig) {
      this.scene.remove(this.showcaseRig.root);
      disposeBettaRig(this.showcaseRig);
      this.showcaseRig = null;
      this.showcaseSpeciesId = '';
    }
  }

  private clearBattleEntities(): void {
    this.clearPendingTimers();
    [this.player, this.enemy].forEach((f) => {
      if (f.rig) {
        this.scene.remove(f.rig.root);
        disposeBettaRig(f.rig);
        f.rig = null;
      }
      if (f.shadow) {
        this.scene.remove(f.shadow);
        (f.shadow.material as THREE.Material).dispose();
        f.shadow = null;
      }
    });
    if (this.trainingOrb) {
      this.scene.remove(this.trainingOrb);
      this.trainingOrb.geometry.dispose();
      (this.trainingOrb.material as THREE.Material).dispose();
      this.trainingOrb = null;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.clearPendingTimers();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);

    this.clearMenuAmbient();
    this.clearShowcase();
    this.clearBattleEntities();
    if (this.builtArena) {
      this.scene.remove(this.builtArena.group);
      disposeUnderwaterArena(this.builtArena);
    }
    this.vfx.dispose();
    this.shadowTex.dispose();
    this.shadowGeo.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
