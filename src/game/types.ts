export type Rarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHICAL';

export type ElementType = 'Water' | 'Fire' | 'Ice' | 'Lightning' | 'Dark';

export type FinStyle =
  | 'veiltail'
  | 'plakat'
  | 'halfmoon'
  | 'crowntail'
  | 'giant'
  | 'dragon'
  | 'koi'
  | 'cosmic';

export type PatternStyle =
  | 'solid'
  | 'copper'
  | 'marble'
  | 'nemo'
  | 'samurai'
  | 'dragon'
  | 'orchid'
  | 'galaxy'
  | 'avatar'
  | 'cosmic';

export type SkillId =
  | 'fin_strike'
  | 'aqua_dash'
  | 'bubble_shield'
  | 'water_blast'
  | 'tidal_wave'
  | 'ocean_burst';

export type ArenaId =
  | 'coral_arena'
  | 'crystal_cave'
  | 'deep_ocean'
  | 'ancient_temple'
  | 'abyssal_kingdom';

export type LeagueId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'master'
  | 'champion';

export type TrainingStat = 'attack' | 'defense' | 'speed' | 'stamina';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type AiDifficulty = 'Easy' | 'Normal' | 'Hard' | 'Expert' | 'Legendary';

export type ScreenMode =
  | 'menu'
  | 'battle'
  | 'training'
  | 'my_betta'
  | 'arena_select'
  | 'tournament'
  | 'shop'
  | 'collection'
  | 'settings';

export type BattleMode = 'quick' | 'boss' | 'tournament' | 'training';

export type SkinId = 'none' | 'azure_aura' | 'golden_fins' | 'sakura_mist' | 'void_halo';

export type HitEffectId = 'aqua_splash' | 'ember_burst' | 'frost_shard' | 'thunder_arc';

export interface BettaStats {
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  stamina: number;
  critRate: number;
  critDamage: number;
}

export interface BettaSpecies {
  id: string;
  name: string;
  rarity: Rarity;
  element: ElementType;
  finStyle: FinStyle;
  pattern: PatternStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  iridescenceColor: string;
  eyeColor: string;
  scale: number;
  baseStats: BettaStats;
  signatureSkill: SkillId;
  unlockCostCoins: number;
  unlockCostGems: number;
  description: string;
}

export interface SkillTreeLevels {
  power: number;
  vitality: number;
  agility: number;
  arcana: number;
}

export interface OwnedBetta {
  speciesId: string;
  level: number;
  exp: number;
  evolution: number; // 0 = Juvenile, 1 = Prime, 2 = Sovereign
  skillPoints: number;
  skillTree: SkillTreeLevels;
  trainingBonus: {
    attack: number;
    defense: number;
    speed: number;
    stamina: number;
  };
  equippedSkills: [SkillId, SkillId]; // Skill 1 & Skill 2
  skin: SkinId;
}

export interface SkillDef {
  id: SkillId;
  name: string;
  type: 'basic' | 'skill' | 'ultimate';
  element: ElementType | 'neutral';
  staminaCost: number;
  cooldown: number;
  powerMultiplier: number;
  range: number;
  description: string;
  accentColor: string;
}

export interface ArenaDef {
  id: ArenaId;
  name: string;
  subtitle: string;
  unlockCostCoins: number;
  fogColor: string;
  fogDensity: number;
  skyTop: string;
  skyBottom: string;
  keyLightColor: string;
  keyLightIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimLightColor: string;
  rimLightIntensity: number;
  floorPrimary: string;
  floorSecondary: string;
  accentColor: string;
  musicRootHz: number;
  musicTempo: number;
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  speciesId: string;
  arenaId: ArenaId;
  level: number;
  hpMultiplier: number;
  attackMultiplier: number;
  defenseMultiplier: number;
  difficulty: 'Normal' | 'Hard' | 'Expert' | 'Extreme' | 'Mythic';
  rewardCoins: number;
  rewardGems: number;
  rewardExp: number;
  specialColor: string;
  description: string;
}

export interface LeagueDef {
  id: LeagueId;
  name: string;
  tierIndex: number;
  arenaId: ArenaId;
  opponentSpeciesIds: string[];
  opponentLevel: number;
  winsRequired: number;
  rewardCoins: number;
  rewardGems: number;
  rewardExp: number;
  accentColor: string;
}

export interface ShopItem {
  id: string;
  name: string;
  category: 'food' | 'potion' | 'upgrade' | 'skin' | 'effect' | 'arena' | 'betta';
  description: string;
  costCoins: number;
  costGems: number;
  value?: number;
  targetId?: string;
  accentColor: string;
}

export interface QuestDef {
  id: string;
  period: 'daily' | 'weekly' | 'achievement';
  title: string;
  description: string;
  metric:
    | 'wins'
    | 'boss_wins'
    | 'level_ups'
    | 'trainings'
    | 'unlocks'
    | 'tournament_wins'
    | 'skills_used';
  target: number;
  rewardCoins: number;
  rewardGems: number;
  rewardExp: number;
}

export interface ProgressCounters {
  wins: number;
  losses: number;
  bossWins: number;
  bossDefeatedIds: string[];
  levelUps: number;
  trainings: number;
  unlocks: number;
  tournamentWins: number;
  skillsUsed: number;
}

export interface GameSettings {
  muted: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;
  fpsCap: 30 | 60;
  particlesEnabled: boolean;
}

export interface Inventory {
  pellets: number; // +EXP food
  royalFood: number; // ++EXP food
  hpPotion: number; // instant heal / upgrade boost
  staminaElixir: number; // training stamina bonus
  upgradeStone: number; // boosts base stats / evolution
}

export interface GameSave {
  version: number;
  hasStarted: boolean;
  playerLevel: number;
  coins: number;
  gems: number;
  activeBettaId: string;
  ownedBettas: Record<string, OwnedBetta>;
  unlockedArenas: ArenaId[];
  selectedArena: ArenaId;
  unlockedSkins: SkinId[];
  unlockedEffects: HitEffectId[];
  equippedEffect: HitEffectId;
  inventory: Inventory;
  leagueIndex: number;
  leagueWins: number;
  claimedQuests: string[];
  counters: ProgressCounters;
  settings: GameSettings;
}

export interface FloatingDamage {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  isCrit: boolean;
}

export interface BattleConfig {
  mode: BattleMode;
  arenaId: ArenaId;
  enemySpeciesId: string;
  enemyName: string;
  enemyLevel: number;
  aiDifficulty?: AiDifficulty;
  enemyHpMult?: number;
  enemyAtkMult?: number;
  enemyDefMult?: number;
  bossId?: string;
  leagueIndex?: number;
  trainingStat?: TrainingStat;
  rewardCoins: number;
  rewardGems: number;
  rewardExp: number;
}

export interface BattleSnapshot {
  phase: 'countdown' | 'fighting' | 'victory' | 'defeat' | 'paused';
  mode: BattleMode;
  arenaId: ArenaId;
  aiDifficulty: AiDifficulty;
  timer: number;
  autoBattle: boolean;
  distance: number;
  inRange: boolean;
  targetLocked: boolean;
  cameraZoom: number;
  enemyMarker?: { x: number; y: number; inFront: boolean; onScreen: boolean };
  player: {
    speciesId: string;
    name: string;
    element: ElementType;
    level: number;
    hp: number;
    maxHp: number;
    stamina: number;
    maxStamina: number;
    ultimateGauge: number;
    shielded: boolean;
    cooldowns: Record<SkillId, number>;
    equippedSkills: [SkillId, SkillId];
  };
  enemy: {
    speciesId: string;
    name: string;
    element: ElementType;
    level: number;
    hp: number;
    maxHp: number;
    stamina: number;
    maxStamina: number;
    shielded: boolean;
    isBoss: boolean;
    aiState: string;
  };
  elementAdvantage: 'strong' | 'weak' | 'neutral';
  floatingDamages: FloatingDamage[];
  bannerText: string | null;
  bannerColor: string;
  combo: number;
  trainingHits?: number;
  trainingTarget?: number;
  result?: {
    won: boolean;
    coinsEarned: number;
    gemsEarned: number;
    expEarned: number;
    leveledUp: boolean;
    newLevel: number;
    trainingStat?: TrainingStat;
    trainingGain?: number;
    leagueAdvanced?: boolean;
  };
}
