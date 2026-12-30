import { BETTA_BY_ID } from './data';
import { BettaStats, GameSave, OwnedBetta, SkillId } from './types';

const SAVE_KEY = 'betta_fight_arena_save_v1';

export function expRequiredForLevel(level: number): number {
  return Math.round(90 + level * level * 14 + level * 42);
}

export function createStarterOwnedBetta(speciesId: string, level = 1): OwnedBetta {
  const sp = BETTA_BY_ID[speciesId];
  const sig: SkillId = sp?.signatureSkill ?? 'aqua_dash';
  const secondary: SkillId = sig === 'bubble_shield' ? 'water_blast' : 'bubble_shield';
  return {
    speciesId,
    level,
    exp: 0,
    evolution: 0,
    skillPoints: level > 1 ? level - 1 : 0,
    skillTree: { power: 0, vitality: 0, agility: 0, arcana: 0 },
    trainingBonus: { attack: 0, defense: 0, speed: 0, stamina: 0 },
    equippedSkills: [sig, secondary],
    skin: 'none',
  };
}

export function createDefaultSave(): GameSave {
  return {
    version: 1,
    hasStarted: false,
    playerLevel: 1,
    coins: 550,
    gems: 25,
    activeBettaId: 'blue_veiltail',
    ownedBettas: {
      blue_veiltail: createStarterOwnedBetta('blue_veiltail', 1),
    },
    unlockedArenas: ['coral_arena'],
    selectedArena: 'coral_arena',
    unlockedSkins: ['none'],
    unlockedEffects: ['aqua_splash'],
    equippedEffect: 'aqua_splash',
    inventory: {
      pellets: 3,
      royalFood: 1,
      hpPotion: 1,
      staminaElixir: 1,
      upgradeStone: 2,
    },
    leagueIndex: 0,
    leagueWins: 0,
    claimedQuests: [],
    counters: {
      wins: 0,
      losses: 0,
      bossWins: 0,
      bossDefeatedIds: [],
      levelUps: 0,
      trainings: 0,
      unlocks: 1,
      tournamentWins: 0,
      skillsUsed: 0,
    },
    settings: {
      muted: false,
      masterVolume: 0.7,
      musicVolume: 0.45,
      sfxVolume: 0.8,
      graphicsQuality: 'high',
      fpsCap: 60,
      particlesEnabled: true,
    },
  };
}

export function loadSave(): GameSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<GameSave>;
    const def = createDefaultSave();
    const ownedBettas: Record<string, OwnedBetta> = { ...def.ownedBettas };
    if (parsed.ownedBettas && typeof parsed.ownedBettas === 'object') {
      for (const [id, entry] of Object.entries(parsed.ownedBettas)) {
        if (!entry || typeof entry !== 'object') continue;
        const starter = createStarterOwnedBetta(entry.speciesId || id, Math.max(1, entry.level || 1));
        ownedBettas[id] = {
          ...starter,
          ...entry,
          skillTree: { ...starter.skillTree, ...(entry.skillTree ?? {}) },
          trainingBonus: { ...starter.trainingBonus, ...(entry.trainingBonus ?? {}) },
          equippedSkills:
            Array.isArray(entry.equippedSkills) && entry.equippedSkills.length === 2
              ? [entry.equippedSkills[0], entry.equippedSkills[1]]
              : starter.equippedSkills,
        };
      }
    }
    const activeBettaId =
      parsed.activeBettaId && ownedBettas[parsed.activeBettaId]
        ? parsed.activeBettaId
        : Object.keys(ownedBettas)[0] || 'blue_veiltail';
    return {
      ...def,
      ...parsed,
      activeBettaId,
      ownedBettas,
      unlockedArenas:
        Array.isArray(parsed.unlockedArenas) && parsed.unlockedArenas.length > 0
          ? parsed.unlockedArenas
          : def.unlockedArenas,
      unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : def.unlockedSkins,
      unlockedEffects: Array.isArray(parsed.unlockedEffects)
        ? parsed.unlockedEffects
        : def.unlockedEffects,
      claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests : def.claimedQuests,
      inventory: {
        ...def.inventory,
        ...(parsed.inventory ?? {}),
      },
      counters: {
        ...def.counters,
        ...(parsed.counters ?? {}),
        bossDefeatedIds: Array.isArray(parsed.counters?.bossDefeatedIds)
          ? parsed.counters.bossDefeatedIds
          : [],
      },
      settings: {
        ...def.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: GameSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSave(): GameSave {
  const def = createDefaultSave();
  persistSave(def);
  return def;
}

export function computeBettaStats(owned: OwnedBetta): BettaStats {
  const sp = BETTA_BY_ID[owned.speciesId];
  if (!sp) {
    return { hp: 250, attack: 30, defense: 18, speed: 28, stamina: 100, critRate: 0.1, critDamage: 1.65 };
  }
  const lvlBonus = owned.level - 1;
  const evoMult = 1 + owned.evolution * 0.22;
  const tree = owned.skillTree;
  const train = owned.trainingBonus;

  const hp = Math.round(
    (sp.baseStats.hp + lvlBonus * (18 + sp.baseStats.hp * 0.03) + tree.vitality * 38) * evoMult,
  );
  const attack = Math.round(
    (sp.baseStats.attack + lvlBonus * 3.1 + train.attack + tree.power * 5) * evoMult,
  );
  const defense = Math.round(
    (sp.baseStats.defense + lvlBonus * 1.9 + train.defense + tree.vitality * 3) * evoMult,
  );
  const speed = Math.round(
    (sp.baseStats.speed + lvlBonus * 0.9 + train.speed + tree.agility * 3.2) * evoMult,
  );
  const stamina = Math.round(
    sp.baseStats.stamina + lvlBonus * 2.5 + train.stamina + tree.arcana * 12,
  );
  const critRate = Math.min(
    0.65,
    sp.baseStats.critRate + tree.agility * 0.025 + owned.evolution * 0.04,
  );
  const critDamage = Number(
    Math.min(3.2, sp.baseStats.critDamage + tree.power * 0.06 + owned.evolution * 0.12).toFixed(2),
  );

  return { hp, attack, defense, speed, stamina, critRate, critDamage };
}

export function computeEnemyStats(
  speciesId: string,
  level: number,
  hpMult = 1,
  atkMult = 1,
  defMult = 1,
): BettaStats {
  const temp = createStarterOwnedBetta(speciesId, level);
  const base = computeBettaStats(temp);
  return {
    hp: Math.round(base.hp * hpMult),
    attack: Math.round(base.attack * atkMult),
    defense: Math.round(base.defense * defMult),
    speed: base.speed,
    stamina: base.stamina,
    critRate: base.critRate,
    critDamage: base.critDamage,
  };
}

export function grantExpToBetta(
  owned: OwnedBetta,
  amount: number,
): { updated: OwnedBetta; levelsGained: number } {
  let level = owned.level;
  let exp = owned.exp + amount;
  let skillPoints = owned.skillPoints;
  let levelsGained = 0;

  while (level < 100) {
    const needed = expRequiredForLevel(level);
    if (exp >= needed) {
      exp -= needed;
      level += 1;
      skillPoints += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }
  if (level >= 100) {
    level = 100;
    exp = 0;
  }

  return {
    updated: {
      ...owned,
      level,
      exp,
      skillPoints,
    },
    levelsGained,
  };
}
