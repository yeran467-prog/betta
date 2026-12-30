import { useState } from 'react';
import { ArrowUp, Check, Crown, Sparkles, X } from 'lucide-react';
import {
  BETTA_BY_ID,
  ELEMENT_COLORS,
  ELEMENT_STRONG_AGAINST,
  ELEMENT_WEAK_AGAINST,
  EQUIPABLE_SKILLS,
  EVOLUTION_NAMES,
  RARITY_COLORS,
  SKILLS,
} from '../game/data';
import { computeBettaStats, expRequiredForLevel } from '../game/storage';
import { GameSave, SkillId, SkillTreeLevels, SkinId } from '../game/types';

interface MyBettaModalProps {
  save: GameSave;
  onClose: () => void;
  onSelectBetta: (id: string) => void;
  onFeed: (kind: 'pellets' | 'royalFood') => void;
  onUsePotion: (kind: 'hpPotion' | 'staminaElixir') => void;
  onUpgradeSkillTree: (branch: keyof SkillTreeLevels) => void;
  onEvolve: () => void;
  onEquipSkill: (slot: 0 | 1, skillId: SkillId) => void;
  onEquipSkin: (skin: SkinId) => void;
}

const SKIN_LABELS: Record<SkinId, string> = {
  none: 'Standar',
  azure_aura: 'Aura Samudra',
  golden_fins: 'Aura Emas',
  sakura_mist: 'Aura Sakura',
  void_halo: 'Aura Cosmic',
};

export function MyBettaModal({
  save,
  onClose,
  onSelectBetta,
  onFeed,
  onUsePotion,
  onUpgradeSkillTree,
  onEvolve,
  onEquipSkill,
  onEquipSkin,
}: MyBettaModalProps) {
  const [tab, setTab] = useState<'stats' | 'skills' | 'tree' | 'roster'>('stats');
  const owned = save.ownedBettas[save.activeBettaId];
  const sp = BETTA_BY_ID[owned.speciesId];
  const stats = computeBettaStats(owned);
  const expNeed = expRequiredForLevel(owned.level);
  const expPct = owned.level >= 100 ? 100 : Math.min(100, (owned.exp / expNeed) * 100);
  const evoStonesNeed = owned.evolution === 0 ? 2 : 4;
  const evoLevelNeed = owned.evolution === 0 ? 10 : 25;
  const canEvolve =
    owned.evolution < 2 &&
    owned.level >= evoLevelNeed &&
    save.inventory.upgradeStone >= evoStonesNeed;

  const branches: Array<{ key: keyof SkillTreeLevels; label: string; desc: string }> = [
    { key: 'power', label: 'Power', desc: '+5 ATK per tingkat' },
    { key: 'vitality', label: 'Vitality', desc: '+38 HP & +3 DEF per tingkat' },
    { key: 'agility', label: 'Agility', desc: '+3 SPD & +2.5% Crit per tingkat' },
    { key: 'arcana', label: 'Arcana', desc: '+12 Stamina maks per tingkat' },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end p-3 sm:items-end sm:justify-center sm:p-6">
      {/* Left 3D showcase area stays open so player sees & spins their Betta live */}
      <button
        type="button"
        onClick={onClose}
        className="pointer-events-auto fixed right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-[#061326]/90 text-cyan-100 hover:border-cyan-300"
        aria-label="Tutup"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="pointer-events-auto flex max-h-[58vh] w-full flex-col overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#051224]/92 shadow-2xl sm:max-h-[88vh] sm:w-[430px]">
        {/* Header */}
        <div className="border-b border-cyan-400/20 px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-white">{sp.name}</h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                <span style={{ color: RARITY_COLORS[sp.rarity] }} className="font-semibold">
                  {sp.rarity}
                </span>
                <span className="text-white/25">·</span>
                <span style={{ color: ELEMENT_COLORS[sp.element] }}>{sp.element}</span>
                <span className="text-white/25">·</span>
                <span className="text-amber-300">{EVOLUTION_NAMES[owned.evolution]}</span>
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-lg font-bold text-cyan-300">Lv.{owned.level}</div>
              <div className="text-[10px] text-amber-200">{owned.skillPoints} SP</div>
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-amber-300"
              style={{ width: `${expPct}%` }}
            />
          </div>
          <div className="mt-0.5 flex justify-between font-mono text-[10px] tabular-nums text-cyan-200/70">
            <span>EXP {owned.exp}/{owned.level >= 100 ? 'MAX' : expNeed}</span>
            <span>Seret layar untuk putar 3D</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 border-b border-cyan-400/20 bg-[#040e1c] p-1 text-xs font-semibold">
          {(
            [
              ['stats', 'Stats'],
              ['skills', 'Skills'],
              ['tree', 'Tree'],
              ['roster', 'Betta'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[36px] rounded-lg transition-colors ${
                tab === id
                  ? 'bg-cyan-500/25 text-amber-300'
                  : 'text-cyan-200/70 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'stats' && (
            <>
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                {[
                  ['HP', stats.hp, 'text-emerald-300'],
                  ['ATK', stats.attack, 'text-rose-300'],
                  ['DEF', stats.defense, 'text-sky-300'],
                  ['SPD', stats.speed, 'text-amber-300'],
                  ['STM', stats.stamina, 'text-cyan-300'],
                  ['CRIT', `${Math.round(stats.critRate * 100)}%`, 'text-yellow-200'],
                  ['CRIT DMG', `${Math.round(stats.critDamage * 100)}%`, 'text-orange-300'],
                ].map(([label, val, cls]) => (
                  <div
                    key={label as string}
                    className={`rounded-xl border border-white/10 bg-white/5 p-2.5 text-center ${
                      label === 'CRIT DMG' ? 'col-span-3 flex items-center justify-between px-4' : ''
                    }`}
                  >
                    <div className="text-[10px] text-cyan-200/60">{label}</div>
                    <div className={`text-base font-bold ${cls}`}>{val}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-cyan-400/20 bg-[#071a33] p-3 text-xs">
                <div className="font-semibold text-cyan-200">Elemen: {sp.element}</div>
                <div className="mt-1 flex justify-between text-[11px] text-cyan-100/75">
                  <span>Kuat vs: <strong className="text-emerald-300">{ELEMENT_STRONG_AGAINST[sp.element]}</strong> (+25%)</span>
                  <span>Lemah vs: <strong className="text-rose-300">{ELEMENT_WEAK_AGAINST[sp.element]}</strong> (-20%)</span>
                </div>
              </div>

              {/* Care & Items */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-cyan-200">Makanan & Potion</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={save.inventory.pellets <= 0}
                    onClick={() => onFeed('pellets')}
                    className="min-h-[44px] rounded-xl border border-cyan-400/35 bg-cyan-500/12 px-3 text-left text-xs disabled:opacity-40 hover:bg-cyan-500/22"
                  >
                    <div className="font-semibold text-cyan-100">Pelet (+120 EXP)</div>
                    <div className="font-mono text-[10px] tabular-nums text-cyan-300">Stok: {save.inventory.pellets}</div>
                  </button>
                  <button
                    type="button"
                    disabled={save.inventory.royalFood <= 0}
                    onClick={() => onFeed('royalFood')}
                    className="min-h-[44px] rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 text-left text-xs disabled:opacity-40 hover:bg-rose-500/22"
                  >
                    <div className="font-semibold text-rose-100">Bloodworm (+420)</div>
                    <div className="font-mono text-[10px] tabular-nums text-rose-300">Stok: {save.inventory.royalFood}</div>
                  </button>
                  <button
                    type="button"
                    disabled={save.inventory.hpPotion <= 0}
                    onClick={() => onUsePotion('hpPotion')}
                    className="min-h-[44px] rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 text-left text-xs disabled:opacity-40 hover:bg-emerald-500/22"
                  >
                    <div className="font-semibold text-emerald-100">Vitality Potion (+2 DEF)</div>
                    <div className="font-mono text-[10px] tabular-nums text-emerald-300">Stok: {save.inventory.hpPotion}</div>
                  </button>
                  <button
                    type="button"
                    disabled={save.inventory.staminaElixir <= 0}
                    onClick={() => onUsePotion('staminaElixir')}
                    className="min-h-[44px] rounded-xl border border-amber-400/35 bg-amber-500/12 px-3 text-left text-xs disabled:opacity-40 hover:bg-amber-500/22"
                  >
                    <div className="font-semibold text-amber-100">Stamina Elixir (+4 STM)</div>
                    <div className="font-mono text-[10px] tabular-nums text-amber-300">Stok: {save.inventory.staminaElixir}</div>
                  </button>
                </div>
              </div>

              {/* Evolution */}
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Crown className="h-4 w-4" />
                    EVOLUSI · {EVOLUTION_NAMES[owned.evolution]}
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-amber-100">
                    Batu: {save.inventory.upgradeStone}
                  </span>
                </div>
                {owned.evolution < 2 ? (
                  <button
                    type="button"
                    disabled={!canEvolve}
                    onClick={onEvolve}
                    className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 text-xs font-bold text-[#051120] disabled:opacity-40 hover:bg-amber-400"
                  >
                    <Sparkles className="h-4 w-4" />
                    EVOLUSI KE {EVOLUTION_NAMES[owned.evolution + 1].toUpperCase()} (Lv.{evoLevelNeed} · {evoStonesNeed} Batu)
                  </button>
                ) : (
                  <div className="mt-2 text-xs text-amber-200/80">Sudah mencapai bentuk Sovereign tertinggi.</div>
                )}
              </div>
            </>
          )}

          {tab === 'skills' && (
            <div className="space-y-4">
              {([0, 1] as const).map((slot) => (
                <div key={slot} className="space-y-2">
                  <div className="text-xs font-semibold text-cyan-200">
                    Slot Skill {slot + 1}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {EQUIPABLE_SKILLS.map((skId) => {
                      const sk = SKILLS[skId];
                      const active = owned.equippedSkills[slot] === skId;
                      return (
                        <button
                          key={skId}
                          type="button"
                          onClick={() => onEquipSkill(slot, skId)}
                          className={`min-h-[54px] rounded-xl border p-2.5 text-left text-xs transition-colors ${
                            active
                              ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                              : 'border-white/10 bg-white/5 text-cyan-100 hover:border-cyan-400/40'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>{sk.name}</span>
                            {active && <Check className="h-3.5 w-3.5 text-amber-300" />}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-cyan-200/70">
                            CD {sk.cooldown}s · STM {sk.staminaCost}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Aura Skins */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <div className="text-xs font-semibold text-cyan-200">Aura & Skin</div>
                <div className="flex flex-wrap gap-2">
                  {save.unlockedSkins.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => onEquipSkin(sk)}
                      className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold ${
                        owned.skin === sk
                          ? 'border-amber-300 bg-amber-500/20 text-amber-200'
                          : 'border-white/15 bg-white/5 text-cyan-100 hover:border-cyan-300/40'
                      }`}
                    >
                      {SKIN_LABELS[sk]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'tree' && (
            <div className="space-y-2.5">
              <div className="text-xs text-cyan-200/80">
                Skill Points tersedia: <strong className="font-mono text-amber-300">{owned.skillPoints}</strong>
              </div>
              {branches.map((b) => (
                <div
                  key={b.key}
                  className="flex items-center justify-between rounded-xl border border-cyan-400/25 bg-[#071a33] p-3"
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      {b.label} <span className="font-mono text-xs text-cyan-300">Lv.{owned.skillTree[b.key]}</span>
                    </div>
                    <div className="text-[11px] text-cyan-100/70">{b.desc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={owned.skillPoints <= 0}
                    onClick={() => onUpgradeSkillTree(b.key)}
                    className="flex min-h-[40px] items-center gap-1 rounded-lg bg-amber-500 px-3 text-xs font-bold text-[#051120] disabled:opacity-35 hover:bg-amber-400"
                  >
                    <ArrowUp className="h-3.5 w-3.5" /> +1
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'roster' && (
            <div className="space-y-2">
              {Object.values(save.ownedBettas).map((b) => {
                const rsp = BETTA_BY_ID[b.speciesId];
                const isActive = b.speciesId === save.activeBettaId;
                return (
                  <button
                    key={b.speciesId}
                    type="button"
                    onClick={() => onSelectBetta(b.speciesId)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                      isActive
                        ? 'border-amber-300 bg-amber-500/18'
                        : 'border-white/10 bg-white/5 hover:border-cyan-400/40'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{rsp.name}</div>
                      <div className="text-[11px] text-cyan-200/70">
                        <span style={{ color: RARITY_COLORS[rsp.rarity] }}>{rsp.rarity}</span> · {rsp.element} · Lv.{b.level}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-amber-300">
                      {isActive ? 'AKTIF' : 'PILIH'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
