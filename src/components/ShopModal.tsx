import { useState } from 'react';
import { Check, Coins, Gem, ShoppingBag, X } from 'lucide-react';
import { BETTA_SPECIES, RARITY_COLORS, SHOP_ITEMS } from '../game/data';
import { GameSave, HitEffectId, ShopItem, SkinId } from '../game/types';

interface ShopModalProps {
  save: GameSave;
  onClose: () => void;
  onBuyItem: (item: ShopItem) => void;
  onBuyBetta: (speciesId: string, useGems: boolean) => void;
  onEquipEffect: (fx: HitEffectId) => void;
}

export function ShopModal({
  save,
  onClose,
  onBuyItem,
  onBuyBetta,
  onEquipEffect,
}: ShopModalProps) {
  const [cat, setCat] = useState<'items' | 'betta' | 'skins' | 'arenas'>('items');

  const items = SHOP_ITEMS.filter((it) => {
    if (cat === 'items') return it.category === 'food' || it.category === 'potion' || it.category === 'upgrade';
    if (cat === 'skins') return it.category === 'skin' || it.category === 'effect';
    if (cat === 'arenas') return it.category === 'arena';
    return false;
  });

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#020812]/74 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#061529] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-cyan-400/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-xl font-bold tracking-wider text-white sm:text-2xl">
              SHOP
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums sm:text-sm">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-4 w-4" /> {save.coins.toLocaleString()}
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <Gem className="h-4 w-4" /> {save.gems.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-white/5 text-cyan-100 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 border-b border-cyan-400/20 bg-[#040e1c] p-1 text-xs font-semibold">
          {(
            [
              ['items', 'Item & Food'],
              ['betta', 'Ikan Cupang'],
              ['skins', 'Aura & Efek'],
              ['arenas', 'Arena'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCat(id)}
              className={`min-h-[38px] rounded-lg ${
                cat === id ? 'bg-cyan-500/25 text-amber-300' : 'text-cyan-200/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {cat === 'betta' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {BETTA_SPECIES.filter((s) => s.unlockCostCoins > 0).map((sp) => {
                const owned = Boolean(save.ownedBettas[sp.id]);
                return (
                  <div
                    key={sp.id}
                    className="flex flex-col justify-between rounded-xl border border-cyan-400/20 bg-[#081b35] p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">{sp.name}</span>
                        <span
                          style={{ color: RARITY_COLORS[sp.rarity] }}
                          className="text-[11px] font-semibold"
                        >
                          {sp.rarity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-cyan-100/70">{sp.description}</p>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      {owned ? (
                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-300">
                          <Check className="h-4 w-4" /> Sudah Dimiliki
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={save.coins < sp.unlockCostCoins}
                            onClick={() => onBuyBetta(sp.id, false)}
                            className="flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500 px-3 font-mono text-xs font-bold tabular-nums text-[#051120] disabled:opacity-40"
                          >
                            <Coins className="h-3.5 w-3.5" /> {sp.unlockCostCoins.toLocaleString()}
                          </button>
                          {sp.unlockCostGems > 0 && (
                            <button
                              type="button"
                              disabled={save.gems < sp.unlockCostGems}
                              onClick={() => onBuyBetta(sp.id, true)}
                              className="flex min-h-[38px] items-center justify-center gap-1 rounded-lg bg-cyan-500 px-3 font-mono text-xs font-bold tabular-nums text-[#04101f] disabled:opacity-40"
                            >
                              <Gem className="h-3.5 w-3.5" /> {sp.unlockCostGems}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {items.map((item) => {
                const isOwnedSkin =
                  item.category === 'skin' && save.unlockedSkins.includes(item.targetId as SkinId);
                const isOwnedFx =
                  item.category === 'effect' && save.unlockedEffects.includes(item.targetId as HitEffectId);
                const isOwnedArena =
                  item.category === 'arena' && save.unlockedArenas.includes(item.targetId as never);
                const ownedPermanent = isOwnedSkin || isOwnedFx || isOwnedArena;
                const canAfford =
                  item.costGems > 0
                    ? save.gems >= item.costGems
                    : save.coins >= item.costCoins;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-cyan-400/20 bg-[#081b35] p-3.5"
                  >
                    <div>
                      <div className="text-sm font-bold" style={{ color: item.accentColor }}>
                        {item.name}
                      </div>
                      <p className="mt-1 text-xs text-cyan-100/75">{item.description}</p>
                    </div>
                    <div className="mt-3">
                      {isOwnedFx ? (
                        <button
                          type="button"
                          onClick={() => onEquipEffect(item.targetId as HitEffectId)}
                          className={`min-h-[38px] w-full rounded-lg text-xs font-bold ${
                            save.equippedEffect === item.targetId
                              ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                              : 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/35'
                          }`}
                        >
                          {save.equippedEffect === item.targetId ? 'TERPASANG' : 'PASANG EFEK'}
                        </button>
                      ) : ownedPermanent ? (
                        <div className="flex min-h-[38px] items-center gap-1 text-xs font-semibold text-emerald-300">
                          <Check className="h-4 w-4" /> Sudah Terbuka
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyItem(item)}
                          className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg font-mono text-xs font-bold tabular-nums disabled:opacity-40 ${
                            item.costGems > 0
                              ? 'bg-cyan-500 text-[#04101f] hover:bg-cyan-400'
                              : 'bg-amber-500 text-[#051120] hover:bg-amber-400'
                          }`}
                        >
                          {item.costGems > 0 ? (
                            <>
                              <Gem className="h-3.5 w-3.5" /> BELI · {item.costGems}
                            </>
                          ) : (
                            <>
                              <Coins className="h-3.5 w-3.5" /> BELI · {item.costCoins.toLocaleString()}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
