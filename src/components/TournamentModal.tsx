import { Trophy, X } from 'lucide-react';
import { ARENA_BY_ID, BETTA_BY_ID, LEAGUES } from '../game/data';
import { BattleConfig, GameSave } from '../game/types';

interface TournamentModalProps {
  save: GameSave;
  onClose: () => void;
  onStartLeagueMatch: (config: BattleConfig) => void;
}

export function TournamentModal({ save, onClose, onStartLeagueMatch }: TournamentModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#020812]/74 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-400/35 bg-[#061529] shadow-2xl">
        <div className="flex items-center justify-between border-b border-amber-400/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-xl font-bold tracking-wider text-white sm:text-2xl">
              TOURNAMENT
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-white/5 text-cyan-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {LEAGUES.map((lg) => {
            const unlocked = lg.tierIndex <= save.leagueIndex;
            const current = lg.tierIndex === save.leagueIndex;
            const cleared = lg.tierIndex < save.leagueIndex;
            const arena = ARENA_BY_ID[lg.arenaId];
            const progress = current ? Math.min(lg.winsRequired, save.leagueWins) : cleared ? lg.winsRequired : 0;

            const startMatch = () => {
              const oppId =
                lg.opponentSpeciesIds[progress % lg.opponentSpeciesIds.length] ??
                lg.opponentSpeciesIds[0];
              const oppSp = BETTA_BY_ID[oppId];
              const aiDifficulties = ['Easy', 'Normal', 'Normal', 'Hard', 'Hard', 'Expert', 'Legendary'] as const;
              onStartLeagueMatch({
                mode: 'tournament',
                arenaId: lg.arenaId,
                enemySpeciesId: oppId,
                enemyName: `${oppSp.name}`,
                enemyLevel: lg.opponentLevel + progress,
                aiDifficulty: aiDifficulties[Math.min(6, lg.tierIndex)],
                leagueIndex: lg.tierIndex,
                rewardCoins: Math.round(lg.rewardCoins * 0.45),
                rewardGems: Math.max(4, Math.round(lg.rewardGems * 0.35)),
                rewardExp: Math.round(lg.rewardExp * 0.55),
              });
            };

            return (
              <div
                key={lg.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                  current
                    ? 'border-amber-300/70 bg-amber-500/12'
                    : cleared
                      ? 'border-emerald-400/35 bg-emerald-500/10'
                      : 'border-white/10 bg-[#07182e]/80 opacity-65'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      style={{ color: lg.accentColor }}
                      className="font-display text-base font-bold"
                    >
                      {lg.name}
                    </span>
                    <span className="text-xs text-cyan-200/70">
                      · {arena?.name} · Lv.{lg.opponentLevel}+
                    </span>
                    {cleared && <span className="text-xs font-semibold text-emerald-300">· Juara</span>}
                  </div>
                  <div className="mt-1 font-mono text-xs tabular-nums text-cyan-100/80">
                    Menang: {progress}/{lg.winsRequired} · Bonus promosi: {lg.rewardCoins} Coins · {lg.rewardGems} Gems
                  </div>
                  <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${(progress / lg.winsRequired) * 100}%`,
                        backgroundColor: lg.accentColor,
                      }}
                    />
                  </div>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={startMatch}
                    className={`min-h-[44px] shrink-0 rounded-xl px-5 text-xs font-bold whitespace-nowrap ${
                      current
                        ? 'bg-amber-500 text-[#051120] hover:bg-amber-400'
                        : 'border border-cyan-400/40 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
                    }`}
                  >
                    {current ? 'BERTANDING' : 'MAIN LAGI'}
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-slate-400 shrink-0">TERKUNCI</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
