import { useState } from 'react';
import { Dumbbell, Lock, Skull, Swords, X } from 'lucide-react';
import { ARENAS, BETTA_BY_ID, BETTA_SPECIES, BOSSES, ELEMENT_COLORS, RARITY_COLORS } from '../game/data';
import { AiDifficulty, ArenaId, BattleConfig, GameSave, TrainingStat } from '../game/types';

const AI_DIFFICULTIES: AiDifficulty[] = ['Easy', 'Normal', 'Hard', 'Expert', 'Legendary'];

interface ArenaSelectModalProps {
  save: GameSave;
  initialTab?: 'quick' | 'boss' | 'training';
  onClose: () => void;
  onStartBattle: (config: BattleConfig) => void;
  onSelectArena: (arenaId: ArenaId) => void;
}

export function ArenaSelectModal({
  save,
  initialTab = 'quick',
  onClose,
  onStartBattle,
  onSelectArena,
}: ArenaSelectModalProps) {
  const [tab, setTab] = useState<'quick' | 'boss' | 'training'>(initialTab);
  const [arenaId, setArenaId] = useState<ArenaId>(save.selectedArena);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('Normal');
  const activeBetta = save.ownedBettas[save.activeBettaId];

  const opponents = [
    BETTA_SPECIES[0],
    BETTA_SPECIES[1],
    BETTA_SPECIES[2],
    BETTA_SPECIES[3],
    BETTA_SPECIES[4],
    BETTA_SPECIES[6],
    BETTA_SPECIES[9],
    BETTA_SPECIES[12],
  ];

  const trainings: Array<{ stat: TrainingStat; title: string; desc: string; gain: string; exp: number; coins: number }> = [
    { stat: 'attack', title: 'Attack Training', desc: 'Latih ketajaman serangan sirip untuk menaikkan ATK permanen.', gain: '+2 ATK', exp: 95, coins: 65 },
    { stat: 'defense', title: 'Defense Training', desc: 'Perkuat ketahanan sisik dan tangkisan untuk menaikkan DEF.', gain: '+2 DEF', exp: 95, coins: 65 },
    { stat: 'speed', title: 'Speed Training', desc: 'Latih kelincahan renang dan refleks untuk menaikkan SPD.', gain: '+2 SPD', exp: 95, coins: 65 },
    { stat: 'stamina', title: 'Stamina Training', desc: 'Tingkatkan napas dan energi pertarungan untuk Stamina maks.', gain: '+5 STM', exp: 95, coins: 65 },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#020812]/74 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#061529] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-400/20 px-5 py-4">
          <h2 className="font-display text-xl font-bold tracking-wider text-white sm:text-2xl">
            {tab === 'boss' ? 'BOSS BATTLE' : tab === 'training' ? 'TRAINING GROUNDS' : 'BATTLE ARENA'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-white/5 text-cyan-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="grid grid-cols-3 border-b border-cyan-400/20 bg-[#040e1c] p-1 text-xs font-semibold sm:text-sm">
          <button
            type="button"
            onClick={() => setTab('quick')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg ${
              tab === 'quick' ? 'bg-cyan-500/25 text-amber-300' : 'text-cyan-200/70'
            }`}
          >
            <Swords className="h-4 w-4" /> Quick Battle
          </button>
          <button
            type="button"
            onClick={() => setTab('boss')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg ${
              tab === 'boss' ? 'bg-rose-500/25 text-amber-300' : 'text-cyan-200/70'
            }`}
          >
            <Skull className="h-4 w-4" /> Boss (5)
          </button>
          <button
            type="button"
            onClick={() => setTab('training')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg ${
              tab === 'training' ? 'bg-emerald-500/25 text-amber-300' : 'text-cyan-200/70'
            }`}
          >
            <Dumbbell className="h-4 w-4" /> Training
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {tab === 'quick' && (
            <>
              <div>
                <div className="mb-2 text-xs font-semibold text-cyan-200">Pilih Arena 3D</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {ARENAS.map((a) => {
                    const unlocked = save.unlockedArenas.includes(a.id);
                    const selected = arenaId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          setArenaId(a.id);
                          onSelectArena(a.id);
                        }}
                        className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border p-2.5 text-left text-xs transition-colors ${
                          selected
                            ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                            : unlocked
                              ? 'border-white/15 bg-white/5 text-cyan-100 hover:border-cyan-400/50'
                              : 'border-white/10 bg-black/20 text-slate-400 opacity-55'
                        }`}
                      >
                        <span className="flex items-center gap-1 font-bold leading-tight">
                          {!unlocked && <Lock className="h-3 w-3 shrink-0" />}
                          {a.name}
                        </span>
                        <span className="text-[10px] text-cyan-200/60">
                          {unlocked ? 'Terbuka' : 'Beli di Shop'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold text-cyan-200">Tingkat Kesulitan AI</div>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {AI_DIFFICULTIES.map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setAiDifficulty(diff)}
                      className={`min-h-[38px] rounded-lg border px-1 text-[11px] font-bold transition-colors truncate ${
                        aiDifficulty === diff
                          ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                          : 'border-white/10 bg-white/5 text-cyan-200/70 hover:border-cyan-400/40'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold text-cyan-200">Pilih Lawan</div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {opponents.map((opp, idx) => {
                    const oppLevel = Math.max(1, activeBetta.level + (idx - 1) * 2);
                    const coins = 110 + oppLevel * 24 + idx * 35;
                    const exp = 75 + oppLevel * 18;
                    return (
                      <div
                        key={opp.id}
                        className="flex items-center justify-between rounded-xl border border-cyan-400/20 bg-[#081b35] p-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-white">{opp.name}</div>
                          <div className="text-[11px] text-cyan-200/70">
                            <span style={{ color: RARITY_COLORS[opp.rarity] }}>{opp.rarity}</span> ·{' '}
                            <span style={{ color: ELEMENT_COLORS[opp.element] }}>{opp.element}</span> · Lv.{oppLevel}
                          </div>
                          <div className="mt-1 font-mono text-[10px] tabular-nums text-amber-200/85">
                            Hadiah: {coins} Coins · {exp} EXP
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onStartBattle({
                              mode: 'quick',
                              arenaId,
                              enemySpeciesId: opp.id,
                              enemyName: opp.name,
                              enemyLevel: oppLevel,
                              aiDifficulty,
                              rewardCoins: coins,
                              rewardGems: idx >= 4 ? 8 : 3,
                              rewardExp: exp,
                            })
                          }
                          className="min-h-[42px] rounded-xl bg-amber-500 px-4 text-xs font-bold text-[#051120] hover:bg-amber-400 whitespace-nowrap"
                        >
                          FIGHT
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'boss' && (
            <div className="grid grid-cols-1 gap-3">
              {BOSSES.map((boss) => {
                const defeated = save.counters.bossDefeatedIds.includes(boss.id);
                const sp = BETTA_BY_ID[boss.speciesId];
                return (
                  <div
                    key={boss.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-rose-400/30 bg-[#0b1830] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-white">{boss.name}</span>
                        <span className="text-xs text-amber-300">· {boss.difficulty}</span>
                        {defeated && <span className="text-xs text-emerald-300">· Dikalahkan</span>}
                      </div>
                      <div className="mt-0.5 text-xs text-cyan-200/80">
                        {boss.title} · Lv.{boss.level} · <span style={{ color: ELEMENT_COLORS[sp.element] }}>{sp.element}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300/80">{boss.description}</p>
                      <div className="mt-1.5 font-mono text-[11px] tabular-nums text-amber-200">
                        Hadiah: {boss.rewardCoins} Coins · {boss.rewardGems} Gems · {boss.rewardExp} EXP
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onStartBattle({
                          mode: 'boss',
                          arenaId: boss.arenaId,
                          enemySpeciesId: boss.speciesId,
                          enemyName: boss.name,
                          enemyLevel: boss.level,
                          aiDifficulty:
                            boss.difficulty === 'Mythic'
                              ? 'Legendary'
                              : boss.difficulty === 'Extreme'
                                ? 'Expert'
                                : boss.difficulty === 'Expert'
                                  ? 'Hard'
                                  : boss.difficulty === 'Hard'
                                    ? 'Normal'
                                    : 'Easy',
                          enemyHpMult: boss.hpMultiplier,
                          enemyAtkMult: boss.attackMultiplier,
                          enemyDefMult: boss.defenseMultiplier,
                          bossId: boss.id,
                          rewardCoins: boss.rewardCoins,
                          rewardGems: boss.rewardGems,
                          rewardExp: boss.rewardExp,
                        })
                      }
                      className="min-h-[44px] shrink-0 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-5 text-xs font-bold text-white hover:brightness-110"
                    >
                      TANTANG BOSS
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'training' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {trainings.map((tr) => (
                <div
                  key={tr.stat}
                  className="flex flex-col justify-between rounded-xl border border-emerald-400/30 bg-[#071d31] p-4"
                >
                  <div>
                    <div className="text-base font-bold text-white">{tr.title}</div>
                    <p className="mt-1 text-xs text-cyan-100/75">{tr.desc}</p>
                    <div className="mt-2 font-mono text-[11px] tabular-nums text-emerald-300">
                      Bonus: {tr.gain} · +{tr.exp} EXP · +{tr.coins} Coins
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onStartBattle({
                        mode: 'training',
                        arenaId: save.selectedArena,
                        enemySpeciesId: 'blue_veiltail',
                        enemyName: 'Aqua Training Orb',
                        enemyLevel: activeBetta.level,
                        trainingStat: tr.stat,
                        rewardCoins: tr.coins,
                        rewardGems: 2,
                        rewardExp: tr.exp,
                      })
                    }
                    className="mt-3 min-h-[44px] rounded-xl bg-emerald-500 text-xs font-bold text-[#04101f] hover:bg-emerald-400"
                  >
                    MULAI LATIHAN
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
