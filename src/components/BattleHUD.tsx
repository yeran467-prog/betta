import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  ChevronRight,
  Coins,
  Crosshair,
  Gem,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ELEMENT_COLORS, SKILLS } from '../game/data';
import { BattleSnapshot } from '../game/types';

interface BattleHUDProps {
  snapshot: BattleSnapshot;
  onMoveInput: (x: number, y: number) => void;
  onAction: (action: 'attack' | 'skill1' | 'skill2' | 'defend' | 'dodge' | 'ultimate') => void;
  onToggleLock: () => void;
  onZoom: (deltaDist: number) => void;
  onTogglePause: () => void;
  onToggleAuto: () => void;
  onExit: () => void;
  onRematch: () => void;
}

export function BattleHUD({
  snapshot,
  onMoveInput,
  onAction,
  onToggleLock,
  onZoom,
  onTogglePause,
  onToggleAuto,
  onExit,
  onRematch,
}: BattleHUDProps) {
  const {
    player,
    enemy,
    timer,
    autoBattle,
    phase,
    floatingDamages,
    bannerText,
    bannerColor,
    combo,
    distance,
    inRange,
    targetLocked,
    enemyMarker,
    aiDifficulty,
  } = snapshot;

  const pHpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const pStamPct = Math.max(0, Math.min(100, (player.stamina / Math.max(1, player.maxStamina)) * 100));
  const eHpPct =
    snapshot.mode === 'training'
      ? Math.max(0, 100 - ((snapshot.trainingHits ?? 0) / (snapshot.trainingTarget ?? 12)) * 100)
      : Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
  const ultReady = player.ultimateGauge >= 100;

  // Animated lagging damage trail bars
  const [pTrail, setPTrail] = useState(pHpPct);
  const [eTrail, setETrail] = useState(eHpPct);
  useEffect(() => {
    const t = window.setTimeout(() => setPTrail(pHpPct), 260);
    return () => window.clearTimeout(t);
  }, [pHpPct]);
  useEffect(() => {
    const t = window.setTimeout(() => setETrail(eHpPct), 260);
    return () => window.clearTimeout(t);
  }, [eHpPct]);

  // Virtual Joystick state (bottom-left thumb control)
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);
  const joyRadius = 42;

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, joyRadius);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clamped;
    const oy = Math.sin(angle) * clamped;
    setKnobOffset({ x: ox, y: oy });
    // World Y is UP, screen Y is DOWN
    onMoveInput(ox / joyRadius, -oy / joyRadius);
  };

  const resetJoystick = () => {
    joyActiveRef.current = false;
    setKnobOffset({ x: 0, y: 0 });
    onMoveInput(0, 0);
  };

  const s1 = SKILLS[player.equippedSkills[0]];
  const s2 = SKILLS[player.equippedSkills[1]];
  const atkSkill = SKILLS.fin_strike;
  const s1Cd = player.cooldowns[s1.id] ?? 0;
  const s2Cd = player.cooldowns[s2.id] ?? 0;
  const atkCd = player.cooldowns.fin_strike ?? 0;
  const s1CdPct = s1.cooldown > 0 ? Math.min(100, (s1Cd / s1.cooldown) * 100) : 0;
  const s2CdPct = s2.cooldown > 0 ? Math.min(100, (s2Cd / s2.cooldown) * 100) : 0;
  const atkCdPct = atkSkill.cooldown > 0 ? Math.min(100, (atkCd / atkSkill.cooldown) * 100) : 0;
  const s1LowStm = player.stamina < s1.staminaCost;
  const s2LowStm = player.stamina < s2.staminaCost;
  const atkLowStm = player.stamina < atkSkill.staminaCost;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4 safe-pad">
      {/* Free Fire-style Central TPS Aim Crosshair */}
      {phase === 'fighting' && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <div className="relative h-9 w-9">
            <div
              className={`absolute left-1/2 top-0 h-2.5 w-[2px] -translate-x-1/2 rounded-full ${
                inRange ? 'bg-emerald-300' : targetLocked ? 'bg-cyan-300/85' : 'bg-white/65'
              }`}
            />
            <div
              className={`absolute bottom-0 left-1/2 h-2.5 w-[2px] -translate-x-1/2 rounded-full ${
                inRange ? 'bg-emerald-300' : targetLocked ? 'bg-cyan-300/85' : 'bg-white/65'
              }`}
            />
            <div
              className={`absolute left-0 top-1/2 h-[2px] w-2.5 -translate-y-1/2 rounded-full ${
                inRange ? 'bg-emerald-300' : targetLocked ? 'bg-cyan-300/85' : 'bg-white/65'
              }`}
            />
            <div
              className={`absolute right-0 top-1/2 h-[2px] w-2.5 -translate-y-1/2 rounded-full ${
                inRange ? 'bg-emerald-300' : targetLocked ? 'bg-cyan-300/85' : 'bg-white/65'
              }`}
            />
            <div
              className={`absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                inRange ? 'bg-rose-400' : 'bg-white/90'
              }`}
            />
          </div>
        </div>
      )}

      {/* Projected 3D Enemy Target Lock Diamond / Off-screen Indicator */}
      {phase === 'fighting' && enemyMarker && (targetLocked || !enemyMarker.onScreen) && (
        <div
          style={{ left: enemyMarker.x, top: enemyMarker.y }}
          className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
        >
          <div
            className={`h-7 w-7 rotate-45 rounded-[3px] border-2 ${
              !enemyMarker.onScreen
                ? 'border-amber-300/90 bg-amber-400/15'
                : inRange
                  ? 'border-rose-400 bg-rose-500/10'
                  : 'border-cyan-300/85 bg-cyan-400/5'
            }`}
          />
          <span className="mt-1.5 font-mono text-[10px] font-bold tabular-nums text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            {distance}m
          </span>
        </div>
      )}

      {/* Floating Projected Damage Numbers */}
      {floatingDamages.map((d) => (
        <div
          key={d.id}
          style={{ left: d.x, top: d.y, color: d.color }}
          className={`dmg-float pointer-events-none fixed z-30 font-mono font-bold tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
            d.isCrit ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
          }`}
        >
          {d.text}
        </div>
      ))}

      {/* Center Skill / Phase Banner */}
      {bannerText && (
        <div
          style={{ color: bannerColor }}
          className="ult-banner pointer-events-none fixed left-1/2 top-[30%] z-30 font-display text-2xl font-bold tracking-[0.2em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] sm:text-4xl whitespace-nowrap"
        >
          {bannerText}
        </div>
      )}

      {/* TOP BAR: Player HP/Stamina · Timer · Enemy HP (compact portrait-safe layout) */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-4">
        {/* Player Status Cluster */}
        <div className="min-w-0 flex-1 max-w-[330px] rounded-xl border border-cyan-400/35 bg-[#061326]/88 p-1.5 sm:p-3">
          <div className="flex items-baseline justify-between gap-1">
            <span className="truncate text-[11px] font-bold text-cyan-100 sm:text-sm">
              {player.name}
            </span>
            <span className="shrink-0 font-mono text-[9px] tabular-nums text-cyan-300 sm:text-[11px]">
              Lv.{player.level}
            </span>
          </div>
          {/* Animated HP Bar with Lagging Damage Trail */}
          <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-full border border-cyan-400/20 bg-slate-900/95 sm:h-3">
            <div
              className="absolute inset-y-0 left-0 bg-amber-300/80 transition-all duration-300"
              style={{ width: `${pTrail}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-100"
              style={{ width: `${pHpPct}%` }}
            />
          </div>
          <div className="mt-0.5 flex items-center justify-between font-mono text-[9px] tabular-nums text-cyan-100/85 sm:text-[10px]">
            <span className="truncate">{player.hp}/{player.maxHp}</span>
            <span className={player.shielded ? 'text-cyan-300 font-semibold' : inRange ? 'text-emerald-300' : 'text-slate-300'}>
              {player.shielded ? 'SHIELD' : inRange ? 'HIT!' : `${distance}m`}
            </span>
          </div>
          {/* Stamina Bar */}
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/90">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-100"
              style={{ width: `${pStamPct}%` }}
            />
          </div>
        </div>

        {/* Center Timer + Controls */}
        <div className="flex shrink-0 flex-col items-center gap-1">
          <div className="rounded-xl border border-amber-400/40 bg-[#061326]/92 px-2.5 py-0.5 text-center font-mono text-sm font-bold tabular-nums text-amber-300 sm:px-5 sm:py-1 sm:text-2xl">
            {snapshot.mode === 'training'
              ? `${snapshot.trainingHits ?? 0}/${snapshot.trainingTarget ?? 12}`
              : timer}
          </div>
          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleAuto}
              className={`flex min-h-[26px] items-center gap-0.5 rounded-lg border px-1.5 text-[9px] font-semibold transition-colors whitespace-nowrap sm:min-h-[28px] sm:gap-1 sm:px-2 sm:text-[11px] ${
                autoBattle
                  ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                  : 'border-cyan-400/35 bg-[#061326]/88 text-cyan-200 hover:border-cyan-300'
              }`}
            >
              <Bot className="h-3 w-3" />
              {autoBattle ? 'AUTO' : 'MAN'}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-label="Jeda"
              className="flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-cyan-400/35 bg-[#061326]/88 text-cyan-200 hover:border-cyan-300 sm:h-[28px] sm:w-[28px]"
            >
              <Pause className="h-3 w-3" />
            </button>
          </div>
          {combo >= 2 && (
            <div className="font-mono text-[10px] font-bold tabular-nums text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-[11px]">
              {combo}x COMBO
            </div>
          )}
        </div>

        {/* Enemy Status Cluster */}
        <div className="min-w-0 flex-1 max-w-[330px] rounded-xl border border-rose-400/35 bg-[#061326]/88 p-1.5 text-right sm:p-3">
          <div className="flex items-baseline justify-between gap-1">
            <span className="shrink-0 font-mono text-[9px] tabular-nums text-rose-200 sm:text-[11px]">
              Lv.{enemy.level}
            </span>
            <span className="truncate text-[11px] font-bold text-rose-100 sm:text-sm">
              {enemy.isBoss ? `BOSS ${enemy.name}` : enemy.name}
            </span>
          </div>
          {/* Animated Enemy HP Bar with Lagging Trail */}
          <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-full border border-rose-400/20 bg-slate-900/95 sm:h-3">
            <div
              className="absolute inset-y-0 right-0 bg-amber-300/75 transition-all duration-300"
              style={{ width: `${eTrail}%` }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-gradient-to-l from-rose-600 to-orange-400 transition-all duration-100"
              style={{ width: `${eHpPct}%` }}
            />
          </div>
          <div className="mt-0.5 flex items-center justify-between font-mono text-[9px] tabular-nums text-rose-100/80 sm:text-[10px]">
            <span className="truncate text-amber-200/90">
              {snapshot.mode === 'training' ? 'LATIHAN' : aiDifficulty}
            </span>
            <span className="truncate">
              {snapshot.mode === 'training' ? 'ORB' : `${enemy.hp}/${enemy.maxHp}`}
            </span>
          </div>
          <div className="mt-1 flex justify-end">
            <span
              className="rounded px-1.5 py-0.2 text-[8px] font-bold uppercase"
              style={{ color: ELEMENT_COLORS[enemy.element], backgroundColor: 'rgba(2,8,18,0.65)' }}
            >
              {enemy.element}
            </span>
          </div>
        </div>
      </div>

      {/* Floating Right-Edge TPS Camera Controls for Portrait Ergonomics */}
      <div className="pointer-events-auto fixed right-2 top-[38%] z-20 flex -translate-y-1/2 flex-col items-end gap-1.5 sm:hidden">
        <button
          type="button"
          onClick={onToggleLock}
          aria-label="Kunci Target"
          className={`flex h-9 items-center gap-1 rounded-xl border px-2.5 text-[10px] font-bold tracking-wide active:scale-95 whitespace-nowrap ${
            targetLocked
              ? 'border-amber-300 bg-amber-500/25 text-amber-200'
              : 'border-cyan-400/35 bg-[#061326]/88 text-cyan-200'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          {targetLocked ? 'LOCK' : 'FREE'}
        </button>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onZoom(-0.9)}
            aria-label="Zoom In"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/35 bg-[#061326]/88 text-cyan-200 active:scale-95"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onZoom(0.9)}
            aria-label="Zoom Out"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/35 bg-[#061326]/88 text-cyan-200 active:scale-95"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* BOTTOM CONTROLS: Virtual Joystick (LEFT) + Ability Pad (RIGHT) — portrait-ergonomic */}
      <div className="flex items-end justify-between gap-2 pb-1 sm:gap-4">
        {/* Virtual Touchscreen Joystick */}
        <div className="pointer-events-auto flex shrink-0 flex-col items-center gap-1 select-none touch-none">
          <div
            ref={joyBaseRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              joyActiveRef.current = true;
              updateJoystick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!joyActiveRef.current) return;
              updateJoystick(e.clientX, e.clientY);
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            className="relative flex h-[96px] w-[96px] items-center justify-center rounded-full border-2 border-cyan-400/45 bg-[#051427]/80 shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:h-[120px] sm:w-[120px]"
          >
            {/* Crosshair guides */}
            <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-cyan-400/20" />
            <div className="pointer-events-none absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-cyan-400/20" />
            {/* Movable Thumb Knob */}
            <div
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
              className="pointer-events-none h-11 w-11 rounded-full border border-cyan-200/80 bg-gradient-to-br from-cyan-400/75 to-sky-700/85 shadow-[0_4px_14px_rgba(34,211,238,0.45)] sm:h-12 sm:w-12"
            />
          </div>
          <span className="hidden text-[10px] font-medium text-cyan-200/65 sm:block">
            WASD · Geser layar
          </span>
        </div>

        {/* Right-Side Combat Ability Cluster + Desktop TPS Controls Strip */}
        <div className="pointer-events-auto flex min-w-0 flex-1 max-w-[390px] flex-col items-end gap-1.5">
          {/* Desktop/Wide TPS Target Lock + Zoom Controls Strip */}
          <div className="hidden w-full items-center justify-end gap-1.5 px-0.5 sm:flex">
            <button
              type="button"
              onClick={() => onZoom(-0.9)}
              aria-label="Zoom In"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/35 bg-[#061326]/88 text-cyan-200 active:scale-95 hover:border-cyan-300"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onZoom(0.9)}
              aria-label="Zoom Out"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/35 bg-[#061326]/88 text-cyan-200 active:scale-95 hover:border-cyan-300"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleLock}
              aria-label="Kunci Target"
              className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[10px] font-bold tracking-wide transition-colors active:scale-95 whitespace-nowrap ${
                targetLocked
                  ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                  : 'border-cyan-400/35 bg-[#061326]/88 text-cyan-200 hover:border-cyan-300'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              {targetLocked ? 'LOCK ON' : 'FREE CAM'}
            </button>
          </div>

          {/* Ultimate Gauge Strip */}
          <div className="flex w-full items-center gap-2 px-0.5">
            <span className="shrink-0 font-mono text-[10px] font-bold tracking-wider text-amber-300">
              RAGNAROK
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full border border-amber-400/35 bg-[#061326]/90">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-amber-400 to-yellow-200 transition-all duration-150"
                style={{ width: `${player.ultimateGauge}%` }}
              />
            </div>
            <span className="w-8 text-right font-mono text-[10px] tabular-nums text-amber-200">
              {player.ultimateGauge}%
            </span>
          </div>

          <div className="grid w-full grid-cols-3 gap-1.5 rounded-2xl border border-cyan-400/30 bg-[#051224]/88 p-1.5 sm:gap-2 sm:p-2">
            <button
              type="button"
              disabled={phase !== 'fighting' || s1Cd > 0}
              onClick={() => onAction('skill1')}
              className={`relative flex min-h-[48px] sm:min-h-[52px] flex-col items-center justify-center overflow-hidden rounded-xl border border-sky-400/55 bg-sky-500/20 px-1.5 text-sky-50 transition-transform active:scale-95 disabled:opacity-75 ${
                s1LowStm && s1Cd <= 0 ? 'opacity-60' : ''
              }`}
            >
              {s1Cd > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#020a16]/78 transition-all duration-75"
                  style={{ height: `${s1CdPct}%` }}
                />
              )}
              <Zap className="relative z-10 h-4 w-4" style={{ color: s1.accentColor }} />
              <span className="relative z-10 mt-0.5 max-w-full truncate text-[10px] font-bold">{s1.name}</span>
              {s1Cd > 0 ? (
                <span className="relative z-10 font-mono text-[10px] font-bold tabular-nums text-amber-300">
                  {s1Cd.toFixed(1)}s
                </span>
              ) : s1LowStm ? (
                <span className="relative z-10 font-mono text-[9px] text-amber-300/90">STM {s1.staminaCost}</span>
              ) : null}
            </button>

            <button
              type="button"
              disabled={phase !== 'fighting' || s2Cd > 0}
              onClick={() => onAction('skill2')}
              className={`relative flex min-h-[48px] sm:min-h-[52px] flex-col items-center justify-center overflow-hidden rounded-xl border border-teal-400/55 bg-teal-500/20 px-1.5 text-teal-50 transition-transform active:scale-95 disabled:opacity-75 ${
                s2LowStm && s2Cd <= 0 ? 'opacity-60' : ''
              }`}
            >
              {s2Cd > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#020a16]/78 transition-all duration-75"
                  style={{ height: `${s2CdPct}%` }}
                />
              )}
              <Shield className="relative z-10 h-4 w-4" style={{ color: s2.accentColor }} />
              <span className="relative z-10 mt-0.5 max-w-full truncate text-[10px] font-bold">{s2.name}</span>
              {s2Cd > 0 ? (
                <span className="relative z-10 font-mono text-[10px] font-bold tabular-nums text-amber-300">
                  {s2Cd.toFixed(1)}s
                </span>
              ) : s2LowStm ? (
                <span className="relative z-10 font-mono text-[9px] text-amber-300/90">STM {s2.staminaCost}</span>
              ) : null}
            </button>

            <button
              type="button"
              disabled={phase !== 'fighting' || !ultReady}
              onClick={() => onAction('ultimate')}
              className={`flex min-h-[48px] sm:min-h-[52px] flex-col items-center justify-center rounded-xl border px-1.5 transition-transform active:scale-95 ${
                ultReady
                  ? 'border-amber-300 bg-gradient-to-br from-amber-500 to-yellow-300 text-[#051120] shadow-[0_0_20px_rgba(251,191,36,0.45)]'
                  : 'border-amber-400/25 bg-[#0a1b33]/80 text-amber-200/45'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span className="mt-0.5 text-[10px] font-bold">ULTIMATE</span>
            </button>

            <button
              type="button"
              disabled={phase !== 'fighting'}
              onClick={() => onAction('defend')}
              className={`flex min-h-[48px] sm:min-h-[52px] flex-col items-center justify-center rounded-xl border border-indigo-300/45 bg-indigo-500/20 px-1.5 text-indigo-100 transition-transform active:scale-95 disabled:opacity-45 ${
                player.stamina < 9 ? 'opacity-60' : ''
              }`}
            >
              <Shield className="h-4 w-4 text-indigo-200" />
              <span className="mt-0.5 text-[10px] font-bold">DEFEND</span>
            </button>

            <button
              type="button"
              disabled={phase !== 'fighting'}
              onClick={() => onAction('dodge')}
              className={`flex min-h-[48px] sm:min-h-[52px] flex-col items-center justify-center rounded-xl border border-slate-300/40 bg-slate-500/20 px-1.5 text-slate-100 transition-transform active:scale-95 disabled:opacity-45 ${
                player.stamina < 13 ? 'opacity-60' : ''
              }`}
            >
              <Wind className="h-4 w-4 text-sky-200" />
              <span className="mt-0.5 text-[10px] font-bold">DODGE</span>
            </button>

            <button
              type="button"
              disabled={phase !== 'fighting' || atkCd > 0}
              onClick={() => onAction('attack')}
              className={`relative flex min-h-[48px] sm:min-h-[52px] flex-col items-center justify-center overflow-hidden rounded-xl border px-1.5 transition-transform active:scale-95 disabled:opacity-75 ${
                inRange
                  ? 'border-cyan-200 bg-cyan-500/40 text-white shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                  : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
              } ${atkLowStm && atkCd <= 0 ? 'opacity-60' : ''}`}
            >
              {atkCd > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#020a16]/78 transition-all duration-75"
                  style={{ height: `${atkCdPct}%` }}
                />
              )}
              <Swords className="relative z-10 h-4 w-4 text-cyan-100" />
              <span className="relative z-10 mt-0.5 text-[11px] font-bold">ATTACK</span>
              {atkCd > 0 && (
                <span className="relative z-10 font-mono text-[9px] font-bold tabular-nums text-amber-300">
                  {atkCd.toFixed(1)}s
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#020812]/72 p-4">
          <div className="w-full max-w-xs rounded-2xl border border-cyan-400/40 bg-[#06162b] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold tracking-wider text-cyan-200">
              PAUSED
            </h2>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 font-bold text-[#04101f] hover:bg-amber-400"
              >
                <Play className="h-4 w-4" /> LANJUTKAN
              </button>
              <button
                type="button"
                onClick={onRematch}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 font-semibold text-cyan-100 hover:bg-cyan-500/25"
              >
                <RotateCcw className="h-4 w-4" /> ULANGI
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                KEMBALI KE MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Result Modal */}
      {(phase === 'victory' || phase === 'defeat') && snapshot.result && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#020812]/76 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/45 bg-[#06162b] p-6 text-center shadow-2xl">
            <h2
              className={`font-display text-3xl font-bold tracking-widest ${
                snapshot.result.won ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {snapshot.result.won ? 'VICTORY' : 'DEFEAT'}
            </h2>
            <p className="mt-1 text-xs text-cyan-200/75">
              {snapshot.mode === 'training'
                ? 'Sesi latihan selesai!'
                : snapshot.result.won
                  ? `${player.name} mengalahkan ${enemy.name}`
                  : `${enemy.name} terlalu kuat kali ini`}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 border-y border-cyan-400/20 py-4 font-mono tabular-nums">
              <div>
                <div className="flex items-center justify-center gap-1 text-amber-300 text-base font-bold">
                  <Coins className="h-4 w-4" /> +{snapshot.result.coinsEarned}
                </div>
                <div className="text-[10px] text-cyan-200/60">COINS</div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 text-cyan-300 text-base font-bold">
                  <Gem className="h-4 w-4" /> +{snapshot.result.gemsEarned}
                </div>
                <div className="text-[10px] text-cyan-200/60">GEMS</div>
              </div>
              <div>
                <div className="text-emerald-300 text-base font-bold">
                  +{snapshot.result.expEarned}
                </div>
                <div className="text-[10px] text-cyan-200/60">EXP</div>
              </div>
            </div>

            {snapshot.result.leveledUp && (
              <div className="mt-3 rounded-lg bg-amber-500/15 py-2 text-xs font-semibold text-amber-200">
                LEVEL UP! Sekarang Level {snapshot.result.newLevel} (+1 Skill Point)
              </div>
            )}
            {snapshot.result.trainingStat && snapshot.result.trainingGain && (
              <div className="mt-3 rounded-lg bg-cyan-500/15 py-2 text-xs font-semibold text-cyan-200">
                Statistik {snapshot.result.trainingStat.toUpperCase()} +{snapshot.result.trainingGain}
              </div>
            )}
            {snapshot.result.leagueAdvanced && (
              <div className="mt-3 rounded-lg bg-emerald-500/15 py-2 text-xs font-semibold text-emerald-200">
                PROMOSI! Naik peringkat Liga Turnamen
              </div>
            )}

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={onRematch}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25"
              >
                <RotateCcw className="h-4 w-4" /> LAWAN LAGI
              </button>
              <button
                type="button"
                onClick={onExit}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-amber-500 text-sm font-bold text-[#051120] hover:bg-amber-400"
              >
                MENU <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
