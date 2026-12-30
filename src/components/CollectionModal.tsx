import { useState } from 'react';
import { Award, Check, Coins, Eye, Gem, X } from 'lucide-react';
import {
  BETTA_SPECIES,
  ELEMENT_COLORS,
  QUESTS,
  RARITY_COLORS,
} from '../game/data';
import { GameSave, QuestDef, Rarity } from '../game/types';

interface CollectionModalProps {
  save: GameSave;
  onClose: () => void;
  onPreviewSpecies: (speciesId: string) => void;
  onBuyBetta: (speciesId: string, useGems: boolean) => void;
  onSelectActive: (speciesId: string) => void;
  onClaimQuest: (quest: QuestDef) => void;
}

export function CollectionModal({
  save,
  onClose,
  onPreviewSpecies,
  onBuyBetta,
  onSelectActive,
  onClaimQuest,
}: CollectionModalProps) {
  const [tab, setTab] = useState<'fish' | 'quests'>('fish');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | Rarity>('ALL');

  const filtered = BETTA_SPECIES.filter(
    (s) => rarityFilter === 'ALL' || s.rarity === rarityFilter,
  );

  const getProgress = (q: QuestDef): number => {
    const c = save.counters;
    if (q.metric === 'wins') return c.wins;
    if (q.metric === 'boss_wins') return c.bossWins;
    if (q.metric === 'level_ups') return c.levelUps;
    if (q.metric === 'trainings') return c.trainings;
    if (q.metric === 'unlocks') return Object.keys(save.ownedBettas).length;
    if (q.metric === 'tournament_wins') return c.tournamentWins;
    return c.skillsUsed;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#020812]/74 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#061529] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-400/20 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wider text-white sm:text-2xl">
              {tab === 'fish' ? 'COLLECTION' : 'QUEST & ACHIEVEMENT'}
            </h2>
            <div className="text-xs text-cyan-200/70">
              Terbuka: {Object.keys(save.ownedBettas).length}/{BETTA_SPECIES.length} Spesies Cupang
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-white/5 text-cyan-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Tabs */}
        <div className="grid grid-cols-2 border-b border-cyan-400/20 bg-[#040e1c] p-1 text-xs font-semibold sm:text-sm">
          <button
            type="button"
            onClick={() => setTab('fish')}
            className={`min-h-[40px] rounded-lg ${
              tab === 'fish' ? 'bg-cyan-500/25 text-amber-300' : 'text-cyan-200/70'
            }`}
          >
            Daftar 15 Ikan Cupang
          </button>
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg ${
              tab === 'quests' ? 'bg-amber-500/25 text-amber-300' : 'text-cyan-200/70'
            }`}
          >
            <Award className="h-4 w-4" /> Quest & Achievement
          </button>
        </div>

        {tab === 'fish' ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Rarity Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5 text-xs">
              {(['ALL', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHICAL'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRarityFilter(r)}
                  className={`min-h-[32px] shrink-0 rounded-lg px-3 font-semibold transition-colors ${
                    rarityFilter === r
                      ? 'bg-cyan-500/25 text-white border border-cyan-300/60'
                      : 'bg-white/5 text-cyan-200/70 border border-transparent hover:bg-white/10'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((sp) => {
                const owned = save.ownedBettas[sp.id];
                const isActive = save.activeBettaId === sp.id;
                return (
                  <div
                    key={sp.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                      isActive
                        ? 'border-amber-300 bg-amber-500/12'
                        : owned
                          ? 'border-cyan-400/35 bg-[#081d38]'
                          : 'border-white/10 bg-[#051120]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">{sp.name}</span>
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/30 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${sp.primaryColor}, ${sp.secondaryColor})`,
                          }}
                        />
                      </div>
                      <div className="mt-0.5 text-[11px]">
                        <span style={{ color: RARITY_COLORS[sp.rarity] }} className="font-semibold">
                          {sp.rarity}
                        </span>
                        <span className="text-white/25"> · </span>
                        <span style={{ color: ELEMENT_COLORS[sp.element] }}>{sp.element}</span>
                        {owned && (
                          <>
                            <span className="text-white/25"> · </span>
                            <span className="font-mono text-cyan-200">Lv.{owned.level}</span>
                          </>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-1 font-mono text-[10px] tabular-nums text-cyan-100/80">
                        <span>HP {sp.baseStats.hp}</span>
                        <span>ATK {sp.baseStats.attack}</span>
                        <span>SPD {sp.baseStats.speed}</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPreviewSpecies(sp.id)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/12 text-cyan-200 hover:bg-cyan-500/25"
                        aria-label={`Lihat ${sp.name} 3D`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => onSelectActive(sp.id)}
                          className={`min-h-[36px] flex-1 rounded-lg text-xs font-bold ${
                            isActive
                              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                              : 'bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
                          }`}
                        >
                          {isActive ? 'AKTIF' : 'GUNAKAN'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={save.coins < sp.unlockCostCoins}
                          onClick={() => onBuyBetta(sp.id, false)}
                          className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500 font-mono text-xs font-bold tabular-nums text-[#051120] disabled:opacity-40"
                        >
                          <Coins className="h-3.5 w-3.5" /> {sp.unlockCostCoins.toLocaleString()}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
            {QUESTS.map((q) => {
              const prog = Math.min(q.target, getProgress(q));
              const claimed = save.claimedQuests.includes(q.id);
              const ready = prog >= q.target && !claimed;
              return (
                <div
                  key={q.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-cyan-400/20 bg-[#081b35] p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{q.title}</span>
                      <span className="text-[11px] text-cyan-300 capitalize">· {q.period}</span>
                    </div>
                    <p className="text-xs text-cyan-100/75">{q.description}</p>
                    <div className="mt-1.5 flex items-center gap-3 font-mono text-[11px] tabular-nums">
                      <span className="text-cyan-200">{prog}/{q.target}</span>
                      <span className="flex items-center gap-1 text-amber-300">
                        <Coins className="h-3 w-3" /> {q.rewardCoins}
                      </span>
                      <span className="flex items-center gap-1 text-cyan-300">
                        <Gem className="h-3 w-3" /> {q.rewardGems}
                      </span>
                      <span className="text-emerald-300">+{q.rewardExp} EXP</span>
                    </div>
                  </div>

                  {claimed ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                      <Check className="h-4 w-4" /> Diklaim
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onClaimQuest(q)}
                      className="min-h-[40px] shrink-0 rounded-xl bg-amber-500 px-4 text-xs font-bold text-[#051120] disabled:opacity-35 hover:bg-amber-400"
                    >
                      {ready ? 'KLAIM HADIAH' : 'BELUM SELESAI'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
