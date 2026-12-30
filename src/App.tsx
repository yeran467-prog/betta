import { useCallback, useEffect, useRef, useState } from 'react';
import { ArenaSelectModal } from './components/ArenaSelectModal';
import { BattleHUD } from './components/BattleHUD';
import { CollectionModal } from './components/CollectionModal';
import { MyBettaModal } from './components/MyBettaModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TitleMenu } from './components/TitleMenu';
import { TournamentModal } from './components/TournamentModal';
import { audioEngine } from './game/audio';
import { BETTA_BY_ID, BETTA_SPECIES, LEAGUES } from './game/data';
import { BettaArenaEngine } from './game/engine';
import {
  createStarterOwnedBetta,
  grantExpToBetta,
  loadSave,
  persistSave,
  resetSave,
} from './game/storage';
import {
  AiDifficulty,
  ArenaId,
  BattleConfig,
  BattleSnapshot,
  GameSave,
  GameSettings,
  HitEffectId,
  QuestDef,
  ScreenMode,
  ShopItem,
  SkillId,
  SkillTreeLevels,
  SkinId,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<GameSave>(() => loadSave());
  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [battleSnapshot, setBattleSnapshot] = useState<BattleSnapshot | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [arenaInitialTab, setArenaInitialTab] = useState<'quick' | 'boss' | 'training'>('quick');
  const [previewSpeciesId, setPreviewSpeciesId] = useState<string | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BettaArenaEngine | null>(null);
  const saveRef = useRef<GameSave>(save);
  const lastBattleRef = useRef<BattleConfig | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  saveRef.current = save;

  const updateSave = useCallback((updater: (prev: GameSave) => GameSave) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSave(next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Initialize isolated Three.js engine once
  useEffect(() => {
    if (!mountRef.current) return;
    audioEngine.updateSettings(saveRef.current.settings);

    let engine: BettaArenaEngine;
    try {
      engine = new BettaArenaEngine(
        mountRef.current,
        saveRef.current.selectedArena,
        saveRef.current.settings,
        (snap) => setBattleSnapshot(snap),
        (cfg, won, skillsUsed) => {
        const cur = saveRef.current;
        const active = cur.ownedBettas[cur.activeBettaId];
        const coinsEarned = won ? cfg.rewardCoins : Math.round(cfg.rewardCoins * 0.2);
        const gemsEarned = won ? cfg.rewardGems : 0;
        const expEarned = won ? cfg.rewardExp : Math.round(cfg.rewardExp * 0.35);

        const { updated: afterExp, levelsGained } = grantExpToBetta(active, expEarned);
        let trainingGain = 0;
        const nextTraining = { ...afterExp.trainingBonus };
        if (won && cfg.mode === 'training' && cfg.trainingStat) {
          trainingGain = cfg.trainingStat === 'stamina' ? 5 : 2;
          nextTraining[cfg.trainingStat] += trainingGain;
        }

        let nextLeagueIndex = cur.leagueIndex;
        let nextLeagueWins = cur.leagueWins;
        let leagueAdvanced = false;
        let bonusLeagueCoins = 0;
        let bonusLeagueGems = 0;

        if (won && cfg.mode === 'tournament' && cfg.leagueIndex === cur.leagueIndex) {
          const lg = LEAGUES[cur.leagueIndex];
          if (lg) {
            nextLeagueWins += 1;
            if (nextLeagueWins >= lg.winsRequired) {
              leagueAdvanced = true;
              bonusLeagueCoins = lg.rewardCoins;
              bonusLeagueGems = lg.rewardGems;
              if (cur.leagueIndex < LEAGUES.length - 1) {
                nextLeagueIndex += 1;
                nextLeagueWins = 0;
              } else {
                nextLeagueWins = lg.winsRequired;
              }
            }
          }
        }

        const defeatedIds = new Set(cur.counters.bossDefeatedIds);
        if (won && cfg.bossId) defeatedIds.add(cfg.bossId);

        updateSave((prev) => ({
          ...prev,
          hasStarted: true,
          coins: prev.coins + coinsEarned + bonusLeagueCoins,
          gems: prev.gems + gemsEarned + bonusLeagueGems,
          playerLevel: Math.max(prev.playerLevel, afterExp.level),
          leagueIndex: nextLeagueIndex,
          leagueWins: nextLeagueWins,
          ownedBettas: {
            ...prev.ownedBettas,
            [prev.activeBettaId]: {
              ...afterExp,
              trainingBonus: nextTraining,
            },
          },
          counters: {
            ...prev.counters,
            wins: prev.counters.wins + (won && cfg.mode !== 'training' ? 1 : 0),
            losses: prev.counters.losses + (!won && cfg.mode !== 'training' ? 1 : 0),
            bossWins: prev.counters.bossWins + (won && cfg.bossId ? 1 : 0),
            bossDefeatedIds: Array.from(defeatedIds),
            levelUps: prev.counters.levelUps + levelsGained,
            trainings: prev.counters.trainings + (won && cfg.mode === 'training' ? 1 : 0),
            tournamentWins: prev.counters.tournamentWins + (won && cfg.mode === 'tournament' ? 1 : 0),
            skillsUsed: prev.counters.skillsUsed + skillsUsed,
          },
        }));

        return {
          coinsEarned: coinsEarned + bonusLeagueCoins,
          gemsEarned: gemsEarned + bonusLeagueGems,
          expEarned,
          leveledUp: levelsGained > 0,
          newLevel: afterExp.level,
          trainingGain,
          leagueAdvanced,
        };
      },
    );

    } catch (err) {
      console.error('Gagal memuat engine 3D:', err);
      setEngineError(
        err instanceof Error ? err.message : 'Gagal memuat grafis 3D WebGL di perangkat ini.',
      );
      return;
    }

    engineRef.current = engine;
    try {
      const active = saveRef.current.ownedBettas[saveRef.current.activeBettaId];
      engine.enterMenuMode(active, saveRef.current.selectedArena);
    } catch (err) {
      console.error('Gagal menampilkan menu 3D:', err);
    }

    return () => {
      audioEngine.stopMusic();
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateSave]);

  // Sync audio & graphics settings to engine
  useEffect(() => {
    audioEngine.updateSettings(save.settings);
    engineRef.current?.applySettings(save.settings, save.equippedEffect);
  }, [save.settings, save.equippedEffect]);

  const enterMenu = useCallback(() => {
    setScreen('menu');
    setBattleSnapshot(null);
    const cur = saveRef.current;
    const active = cur.ownedBettas[cur.activeBettaId];
    engineRef.current?.enterMenuMode(active, cur.selectedArena);
    audioEngine.startMusic('menu', 220, 620);
  }, []);

  const launchBattle = useCallback(
    (cfg: BattleConfig) => {
      audioEngine.unlock();
      audioEngine.playClick();
      lastBattleRef.current = cfg;
      setScreen('battle');
      const cur = saveRef.current;
      const active = cur.ownedBettas[cur.activeBettaId];
      engineRef.current?.startBattle(active, cfg);
    },
    [],
  );

  const handleNavigate = (mode: ScreenMode) => {
    audioEngine.playClick();
    if (mode === 'training') {
      setArenaInitialTab('training');
      setScreen('arena_select');
      return;
    }
    if (mode === 'arena_select') {
      setArenaInitialTab('quick');
      setScreen('arena_select');
      return;
    }
    if (mode === 'my_betta') {
      const active = save.ownedBettas[save.activeBettaId];
      engineRef.current?.enterShowcaseMode(active.speciesId, active.evolution, active.skin);
    }
    setScreen(mode);
  };

  const handleNewGame = () => {
    audioEngine.playClick();
    audioEngine.startMusic('menu', 220, 620);
    if (!save.hasStarted) {
      updateSave((p) => ({ ...p, hasStarted: true }));
    }
    setArenaInitialTab('quick');
    setScreen('arena_select');
  };

  const handleContinue = () => {
    audioEngine.playClick();
    audioEngine.startMusic('menu', 220, 620);
    const active = save.ownedBettas[save.activeBettaId];
    const pool = BETTA_SPECIES.filter((s) => s.id !== active.speciesId);
    const tierIdx = Math.min(pool.length - 1, Math.floor((active.level - 1) / 3) + (save.counters.wins % 3));
    const opp = pool[tierIdx] ?? BETTA_BY_ID.red_veiltail;
    const diff: AiDifficulty =
      active.level >= 32
        ? 'Legendary'
        : active.level >= 20
          ? 'Expert'
          : active.level >= 10
            ? 'Hard'
            : active.level >= 4
              ? 'Normal'
              : 'Easy';
    launchBattle({
      mode: 'quick',
      arenaId: save.selectedArena,
      enemySpeciesId: opp.id,
      enemyName: opp.name,
      enemyLevel: Math.max(1, active.level),
      aiDifficulty: diff,
      rewardCoins: 120 + active.level * 22,
      rewardGems: 4,
      rewardExp: 85 + active.level * 18,
    });
  };

  const handleFeed = (kind: 'pellets' | 'royalFood') => {
    if (save.inventory[kind] <= 0) return;
    audioEngine.playBubble();
    const expGain = kind === 'pellets' ? 120 : 420;
    updateSave((prev) => {
      const active = prev.ownedBettas[prev.activeBettaId];
      const { updated, levelsGained } = grantExpToBetta(active, expGain);
      if (levelsGained > 0) showToast(`Level Up! Sekarang Lv.${updated.level}`);
      else showToast(`+${expGain} EXP`);
      return {
        ...prev,
        playerLevel: Math.max(prev.playerLevel, updated.level),
        inventory: { ...prev.inventory, [kind]: prev.inventory[kind] - 1 },
        ownedBettas: { ...prev.ownedBettas, [prev.activeBettaId]: updated },
        counters: { ...prev.counters, levelUps: prev.counters.levelUps + levelsGained },
      };
    });
  };

  const handleUsePotion = (kind: 'hpPotion' | 'staminaElixir') => {
    if (save.inventory[kind] <= 0) return;
    audioEngine.playSkill('shield');
    updateSave((prev) => {
      const active = prev.ownedBettas[prev.activeBettaId];
      const bonus = { ...active.trainingBonus };
      if (kind === 'hpPotion') {
        bonus.defense += 2;
        showToast('Vitality Potion dipakai (+2 DEF permanen)');
      } else {
        bonus.stamina += 4;
        bonus.speed += 1;
        showToast('Stamina Elixir dipakai (+4 STM & +1 SPD)');
      }
      return {
        ...prev,
        inventory: { ...prev.inventory, [kind]: prev.inventory[kind] - 1 },
        ownedBettas: {
          ...prev.ownedBettas,
          [prev.activeBettaId]: {
            ...active,
            trainingBonus: bonus,
          },
        },
      };
    });
  };

  const handleUpgradeTree = (branch: keyof SkillTreeLevels) => {
    const active = save.ownedBettas[save.activeBettaId];
    if (active.skillPoints <= 0) return;
    audioEngine.playClick();
    updateSave((prev) => {
      const cur = prev.ownedBettas[prev.activeBettaId];
      return {
        ...prev,
        ownedBettas: {
          ...prev.ownedBettas,
          [prev.activeBettaId]: {
            ...cur,
            skillPoints: cur.skillPoints - 1,
            skillTree: { ...cur.skillTree, [branch]: cur.skillTree[branch] + 1 },
          },
        },
      };
    });
  };

  const handleEvolve = () => {
    const active = save.ownedBettas[save.activeBettaId];
    const stonesNeed = active.evolution === 0 ? 2 : 4;
    if (active.evolution >= 2 || save.inventory.upgradeStone < stonesNeed) return;
    audioEngine.playVictory();
    const nextEvo = active.evolution + 1;
    updateSave((prev) => {
      const cur = prev.ownedBettas[prev.activeBettaId];
      return {
        ...prev,
        inventory: { ...prev.inventory, upgradeStone: prev.inventory.upgradeStone - stonesNeed },
        ownedBettas: {
          ...prev.ownedBettas,
          [prev.activeBettaId]: { ...cur, evolution: nextEvo },
        },
      };
    });
    engineRef.current?.enterShowcaseMode(active.speciesId, nextEvo, active.skin);
    showToast('Evolusi berhasil!');
  };

  const handleEquipSkill = (slot: 0 | 1, skillId: SkillId) => {
    audioEngine.playClick();
    updateSave((prev) => {
      const cur = prev.ownedBettas[prev.activeBettaId];
      const nextSkills: [SkillId, SkillId] = [...cur.equippedSkills] as [SkillId, SkillId];
      nextSkills[slot] = skillId;
      return {
        ...prev,
        ownedBettas: {
          ...prev.ownedBettas,
          [prev.activeBettaId]: { ...cur, equippedSkills: nextSkills },
        },
      };
    });
  };

  const handleEquipSkin = (skin: SkinId) => {
    audioEngine.playClick();
    const active = save.ownedBettas[save.activeBettaId];
    updateSave((prev) => ({
      ...prev,
      ownedBettas: {
        ...prev.ownedBettas,
        [prev.activeBettaId]: { ...prev.ownedBettas[prev.activeBettaId], skin },
      },
    }));
    engineRef.current?.enterShowcaseMode(active.speciesId, active.evolution, skin);
  };

  const handleBuyItem = (item: ShopItem) => {
    audioEngine.playClick();
    updateSave((prev) => {
      if (item.costGems > 0 && prev.gems < item.costGems) return prev;
      if (item.costCoins > 0 && prev.coins < item.costCoins) return prev;

      const next: GameSave = {
        ...prev,
        coins: prev.coins - item.costCoins,
        gems: prev.gems - item.costGems,
        inventory: { ...prev.inventory },
      };

      if (item.id === 'item_pellets') next.inventory.pellets += item.value ?? 1;
      else if (item.id === 'item_royal_food') next.inventory.royalFood += item.value ?? 1;
      else if (item.id === 'item_hp_potion') next.inventory.hpPotion += item.value ?? 1;
      else if (item.id === 'item_stamina_elixir') next.inventory.staminaElixir += item.value ?? 1;
      else if (item.id === 'item_upgrade_stone' || item.id === 'item_upgrade_bundle') {
        next.inventory.upgradeStone += item.value ?? 1;
      } else if (item.category === 'skin' && item.targetId) {
        const s = item.targetId as SkinId;
        if (!next.unlockedSkins.includes(s)) next.unlockedSkins = [...next.unlockedSkins, s];
      } else if (item.category === 'effect' && item.targetId) {
        const fx = item.targetId as HitEffectId;
        if (!next.unlockedEffects.includes(fx)) next.unlockedEffects = [...next.unlockedEffects, fx];
        next.equippedEffect = fx;
      } else if (item.category === 'arena' && item.targetId) {
        const ar = item.targetId as ArenaId;
        if (!next.unlockedArenas.includes(ar)) next.unlockedArenas = [...next.unlockedArenas, ar];
        next.selectedArena = ar;
      }

      showToast(`${item.name} dibeli!`);
      return next;
    });
  };

  const handleBuyBetta = (speciesId: string, useGems: boolean) => {
    const sp = BETTA_BY_ID[speciesId];
    if (!sp || save.ownedBettas[speciesId]) return;
    if (useGems && save.gems < sp.unlockCostGems) return;
    if (!useGems && save.coins < sp.unlockCostCoins) return;
    audioEngine.playVictory();
    updateSave((prev) => ({
      ...prev,
      coins: useGems ? prev.coins : prev.coins - sp.unlockCostCoins,
      gems: useGems ? prev.gems - sp.unlockCostGems : prev.gems,
      activeBettaId: speciesId,
      ownedBettas: {
        ...prev.ownedBettas,
        [speciesId]: createStarterOwnedBetta(speciesId, 1),
      },
      counters: {
        ...prev.counters,
        unlocks: Object.keys(prev.ownedBettas).length + 1,
      },
    }));
    showToast(`${sp.name} berhasil dibuka!`);
  };

  const handleClaimQuest = (quest: QuestDef) => {
    if (save.claimedQuests.includes(quest.id)) return;
    audioEngine.playVictory();
    updateSave((prev) => {
      const active = prev.ownedBettas[prev.activeBettaId];
      const { updated, levelsGained } = grantExpToBetta(active, quest.rewardExp);
      return {
        ...prev,
        playerLevel: Math.max(prev.playerLevel, updated.level),
        coins: prev.coins + quest.rewardCoins,
        gems: prev.gems + quest.rewardGems,
        claimedQuests: [...prev.claimedQuests, quest.id],
        ownedBettas: { ...prev.ownedBettas, [prev.activeBettaId]: updated },
        counters: { ...prev.counters, levelUps: prev.counters.levelUps + levelsGained },
      };
    });
    showToast(`Hadiah ${quest.title} diklaim!`);
  };

  const handleUpdateSettings = (next: GameSettings) => {
    updateSave((prev) => ({ ...prev, settings: next }));
  };

  const handleResetSave = () => {
    const fresh = resetSave();
    lastBattleRef.current = null;
    setSave(fresh);
    const active = fresh.ownedBettas[fresh.activeBettaId];
    engineRef.current?.enterMenuMode(active, fresh.selectedArena);
    showToast('Progres direset.');
  };

  const handleSelectActiveBetta = (speciesId: string) => {
    const target = save.ownedBettas[speciesId];
    if (!target) return;
    audioEngine.playClick();
    updateSave((prev) => ({ ...prev, activeBettaId: speciesId }));
    engineRef.current?.enterShowcaseMode(target.speciesId, target.evolution, target.skin);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040d1a]">
      {/* Dedicated Isolated Full-Viewport WebGL Canvas Container */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full touch-none" />

      {/* Subtle Edge Scrim for Menu Legibility */}
      {screen === 'menu' && (
        <div
          className="pointer-events-none fixed inset-0 z-[1]"
          style={{
            background:
              'linear-gradient(90deg, rgba(4,13,26,0.72) 0%, rgba(4,13,26,0.28) 46%, rgba(4,13,26,0.08) 100%)',
          }}
        />
      )}

      {/* Main Menu */}
      {screen === 'menu' && (
        <TitleMenu
          save={save}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onNavigate={handleNavigate}
          onToggleMute={() =>
            handleUpdateSettings({ ...save.settings, muted: !save.settings.muted })
          }
        />
      )}

      {/* Active 3D Battle HUD */}
      {screen === 'battle' && battleSnapshot && (
        <BattleHUD
          snapshot={battleSnapshot}
          onMoveInput={(x, y) => engineRef.current?.setMoveInput(x, y)}
          onAction={(act) => engineRef.current?.triggerPlayerAction(act)}
          onToggleLock={() => engineRef.current?.toggleTargetLock()}
          onZoom={(delta) => engineRef.current?.adjustCameraZoom(delta)}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleAuto={() => engineRef.current?.toggleAutoBattle()}
          onExit={enterMenu}
          onRematch={() => {
            if (lastBattleRef.current) launchBattle(lastBattleRef.current);
          }}
        />
      )}

      {/* My Betta 3D Showcase & RPG Panel */}
      {screen === 'my_betta' && (
        <MyBettaModal
          save={save}
          onClose={enterMenu}
          onSelectBetta={handleSelectActiveBetta}
          onFeed={handleFeed}
          onUsePotion={handleUsePotion}
          onUpgradeSkillTree={handleUpgradeTree}
          onEvolve={handleEvolve}
          onEquipSkill={handleEquipSkill}
          onEquipSkin={handleEquipSkin}
        />
      )}

      {/* Battle Arena, Bosses & Training */}
      {screen === 'arena_select' && (
        <ArenaSelectModal
          save={save}
          initialTab={arenaInitialTab}
          onClose={enterMenu}
          onSelectArena={(id) => {
            updateSave((p) => ({ ...p, selectedArena: id }));
            engineRef.current?.loadArena(id);
          }}
          onStartBattle={launchBattle}
        />
      )}

      {/* Tournament */}
      {screen === 'tournament' && (
        <TournamentModal
          save={save}
          onClose={enterMenu}
          onStartLeagueMatch={launchBattle}
        />
      )}

      {/* Shop */}
      {screen === 'shop' && (
        <ShopModal
          save={save}
          onClose={enterMenu}
          onBuyItem={handleBuyItem}
          onBuyBetta={handleBuyBetta}
          onEquipEffect={(fx) => {
            audioEngine.playClick();
            updateSave((p) => ({ ...p, equippedEffect: fx }));
            showToast('Efek serangan dipasang!');
          }}
        />
      )}

      {/* Collection & Quests */}
      {screen === 'collection' && !previewSpeciesId && (
        <CollectionModal
          save={save}
          onClose={enterMenu}
          onPreviewSpecies={(speciesId) => {
            const owned = save.ownedBettas[speciesId];
            engineRef.current?.enterShowcaseMode(
              speciesId,
              owned?.evolution ?? 0,
              owned?.skin ?? 'none',
            );
            setPreviewSpeciesId(speciesId);
          }}
          onBuyBetta={handleBuyBetta}
          onSelectActive={(id) => {
            handleSelectActiveBetta(id);
            showToast(`${BETTA_BY_ID[id]?.name} diaktifkan!`);
          }}
          onClaimQuest={handleClaimQuest}
        />
      )}

      {/* 3D Model Preview Bar when inspecting any species from Collection */}
      {screen === 'collection' && previewSpeciesId && (() => {
        const pSp = BETTA_BY_ID[previewSpeciesId];
        const isOwned = Boolean(save.ownedBettas[previewSpeciesId]);
        if (!pSp) return null;
        return (
          <div className="pointer-events-auto fixed bottom-5 left-1/2 z-40 flex w-[92vw] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-cyan-400/40 bg-[#061529]/92 px-4 py-3 shadow-2xl">
            <div>
              <div className="font-display text-base font-bold text-white">{pSp.name}</div>
              <div className="text-[11px] text-cyan-200/80">
                {pSp.rarity} · {pSp.element} · Seret untuk putar 3D
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!isOwned && (
                <button
                  type="button"
                  disabled={save.coins < pSp.unlockCostCoins}
                  onClick={() => handleBuyBetta(pSp.id, false)}
                  className="min-h-[38px] rounded-lg bg-amber-500 px-3 text-xs font-bold text-[#051120] disabled:opacity-40 whitespace-nowrap"
                >
                  BELI
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPreviewSpeciesId(null);
                  const active = save.ownedBettas[save.activeBettaId];
                  engineRef.current?.enterMenuMode(active, save.selectedArena);
                }}
                className="min-h-[38px] rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-100 whitespace-nowrap"
              >
                KEMBALI
              </button>
            </div>
          </div>
        );
      })()}

      {/* Settings */}
      {screen === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onUpdate={handleUpdateSettings}
          onResetSave={handleResetSave}
          onClose={enterMenu}
        />
      )}

      {/* WebGL / Startup Recovery Fallback */}
      {engineError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040d1a]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-rose-400/40 bg-[#07182e] p-6 shadow-2xl">
            <h2 className="font-display text-xl font-bold text-rose-300">
              WebGL Tidak Dapat Dimuat
            </h2>
            <p className="mt-2 text-xs text-cyan-100/80">{engineError}</p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  resetSave();
                  window.location.reload();
                }}
                className="min-h-[42px] flex-1 rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-xs font-semibold text-cyan-100"
              >
                Reset Save
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[42px] flex-1 rounded-xl bg-amber-500 text-xs font-bold text-[#051120]"
              >
                Muat Ulang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transient Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-xl border border-amber-300/60 bg-[#061529]/95 px-4 py-2 text-xs font-semibold text-amber-200 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
