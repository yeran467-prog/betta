import {
  BookOpen,
  Coins,
  Dumbbell,
  Fish,
  Gem,
  Settings,
  ShoppingBag,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BETTA_BY_ID, LEAGUES } from '../game/data';
import { GameSave, ScreenMode } from '../game/types';

interface TitleMenuProps {
  save: GameSave;
  onNewGame: () => void;
  onContinue: () => void;
  onNavigate: (mode: ScreenMode) => void;
  onToggleMute: () => void;
}

export function TitleMenu({
  save,
  onNewGame,
  onContinue,
  onNavigate,
  onToggleMute,
}: TitleMenuProps) {
  const activeBetta = save.ownedBettas[save.activeBettaId];
  const species = BETTA_BY_ID[activeBetta?.speciesId ?? 'blue_veiltail'];
  const league = LEAGUES[Math.min(save.leagueIndex, LEAGUES.length - 1)];

  const navButtons: Array<{ id: ScreenMode; label: string; icon: typeof Swords }> = [
    { id: 'my_betta', label: 'MY BETTA', icon: Fish },
    { id: 'arena_select', label: 'BATTLE ARENA', icon: Swords },
    { id: 'training', label: 'TRAINING', icon: Dumbbell },
    { id: 'tournament', label: 'TOURNAMENT', icon: Trophy },
    { id: 'shop', label: 'SHOP', icon: ShoppingBag },
    { id: 'collection', label: 'COLLECTION', icon: BookOpen },
    { id: 'settings', label: 'SETTINGS', icon: Settings },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3.5 sm:p-6 safe-pad">
      {/* Top Perimeter Readout — wraps cleanly on 360px portrait */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex min-w-0 items-center gap-x-2 rounded-xl border border-cyan-400/25 bg-[#061121]/88 px-3 py-1.5 text-[11px] sm:gap-x-3 sm:px-4 sm:py-2 sm:text-sm">
          <span className="truncate font-semibold text-cyan-300">{species?.name}</span>
          <span className="text-cyan-400/40" aria-hidden="true">·</span>
          <span className="shrink-0 font-mono tabular-nums text-[#e6f3ff]">
            Lv.{activeBetta?.level ?? 1}
          </span>
          <span className="hidden text-cyan-400/40 sm:inline" aria-hidden="true">·</span>
          <span className="hidden text-amber-300 sm:inline">{league?.name}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-[#061121]/88 px-2.5 py-1.5 font-mono text-[11px] tabular-nums sm:gap-3 sm:px-3.5 sm:py-2 sm:text-sm">
            <span className="flex items-center gap-1 text-amber-300">
              <Coins className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              {save.coins.toLocaleString()}
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="flex items-center gap-1 text-cyan-300">
              <Gem className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              {save.gems.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={save.settings.muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#061121]/88 text-cyan-200 transition-colors hover:border-cyan-300 hover:text-white sm:h-10 sm:w-10"
          >
            {save.settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Upper-Middle Title Lockup (keeps center viewport open for swimming 3D Betta in portrait 9:16) */}
      <div className="flex flex-1 flex-col items-center justify-between py-4 sm:items-start sm:justify-center sm:gap-5 sm:max-w-md">
        <div className="pointer-events-none select-none text-center sm:text-left">
          <div className="mb-1 inline-block rounded-full border border-amber-400/30 bg-[#061121]/75 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-amber-300 sm:hidden">
            {league?.name}
          </div>
          <svg
            viewBox="0 0 380 86"
            className="mx-auto h-auto w-[270px] sm:mx-0 sm:w-[370px] drop-shadow-[0_4px_18px_rgba(34,211,238,0.35)]"
            aria-label="BETTA FIGHT ARENA"
          >
            <defs>
              <linearGradient id="bfaTitleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="48%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
            <path
              d="M2 58 L28 58 L38 48 L48 58 L378 58"
              stroke="rgba(251,191,36,0.55)"
              strokeWidth="1.5"
              fill="none"
            />
            <text
              x="0"
              y="40"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="700"
              fontSize="40"
              letterSpacing="3"
              fill="url(#bfaTitleGrad)"
            >
              BETTA FIGHT
            </text>
            <text
              x="4"
              y="78"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="700"
              fontSize="24"
              letterSpacing="11"
              fill="#fbbf24"
            >
              ARENA 3D
            </text>
          </svg>
          <p className="mt-1 text-[11px] text-cyan-100/80 sm:text-sm max-w-sm">
            RPG pertarungan ikan cupang 3D · Kamera TPS Free Fire · 15 spesies · 5 arena
          </p>
        </div>

        {/* Thumb-friendly Primary Play Buttons */}
        <div className="pointer-events-auto flex w-full max-w-xs items-center justify-center gap-2.5 sm:w-auto sm:justify-start sm:gap-3">
          {save.hasStarted ? (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[48px] flex-1 rounded-xl border border-amber-300/80 bg-gradient-to-r from-amber-500 to-amber-400 px-5 py-2.5 font-display text-sm font-bold tracking-wider text-[#051120] shadow-[0_6px_22px_rgba(245,158,11,0.38)] transition-transform active:scale-95 hover:brightness-110 whitespace-nowrap sm:flex-none sm:px-6"
              >
                CONTINUE
              </button>
              <button
                type="button"
                onClick={onNewGame}
                className="min-h-[48px] flex-1 rounded-xl border border-cyan-400/50 bg-[#061529]/90 px-4 py-2.5 font-display text-sm font-semibold tracking-wider text-cyan-100 transition-colors hover:border-cyan-300 hover:bg-[#0c2444]/95 whitespace-nowrap sm:flex-none sm:px-5"
              >
                NEW GAME
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onNewGame}
                className="min-h-[48px] flex-1 rounded-xl border border-amber-300/80 bg-gradient-to-r from-amber-500 to-amber-400 px-5 py-2.5 font-display text-sm font-bold tracking-wider text-[#051120] shadow-[0_6px_22px_rgba(245,158,11,0.38)] transition-transform active:scale-95 hover:brightness-110 whitespace-nowrap sm:flex-none sm:px-7"
              >
                NEW GAME
              </button>
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[48px] flex-1 rounded-xl border border-cyan-400/45 bg-[#061529]/90 px-4 py-2.5 font-display text-sm font-semibold tracking-wider text-cyan-100 transition-colors hover:border-cyan-300 hover:bg-[#0c2444]/95 whitespace-nowrap sm:flex-none sm:px-5"
              >
                CONTINUE
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bottom Dock Menu — 4-col thumb grid on portrait mobile, sleek horizontal bar on wide screens */}
      <div className="pointer-events-auto flex flex-col gap-1.5">
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-cyan-400/30 bg-[#051224]/92 p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.45)] sm:flex sm:items-center sm:justify-center sm:gap-1.5">
          {navButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onNavigate(btn.id)}
                className="flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[9px] font-semibold tracking-wide text-cyan-100/90 transition-colors hover:bg-cyan-400/15 hover:text-amber-300 active:scale-95 sm:min-h-[44px] sm:flex-row sm:gap-2 sm:px-3.5 sm:text-xs sm:whitespace-nowrap"
              >
                <Icon className="h-4 w-4 shrink-0 text-cyan-300" />
                <span className="truncate max-w-full">{btn.label}</span>
              </button>
            );
          })}
        </div>
        <div className="text-center text-[10px] text-cyan-200/55 sm:text-[11px]">
          <span className="sm:hidden">Joystick Berenang · Geser Layar Kamera TPS · Ketuk Skill</span>
          <span className="hidden sm:inline">
            Joystick / WASD Berenang · Geser Layar Putar Kamera · Space Serang · 1/2 Skill · E Defend · Q Dodge · U Ultimate
          </span>
        </div>
      </div>
    </div>
  );
}
