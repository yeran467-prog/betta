import { useState } from 'react';
import { Download, RotateCcw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings, GraphicsQuality } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdate, onResetSave, onClose }: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const set = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onUpdate({ ...settings, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#020812]/74 p-4">
      <div className="w-full max-w-md rounded-2xl border border-cyan-400/35 bg-[#061529] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-cyan-400/20 px-5 py-4 shrink-0">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-cyan-300" />
            <h2 className="font-display text-xl font-bold tracking-wider text-white">SETTINGS</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-white/5 text-cyan-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-sm overflow-y-auto">
          {/* Audio */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-cyan-200">Audio</span>
              <button
                type="button"
                onClick={() => set('muted', !settings.muted)}
                className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                  settings.muted
                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                    : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-100'
                }`}
              >
                {settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {settings.muted ? 'MUTED' : 'ON'}
              </button>
            </div>

            {(
              [
                ['masterVolume', 'Master Volume'],
                ['musicVolume', 'Musik Latar'],
                ['sfxVolume', 'Efek Suara'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block space-y-1">
                <div className="flex justify-between text-xs text-cyan-100/80">
                  <span>{label}</span>
                  <span className="font-mono tabular-nums">{Math.round(settings[key] * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings[key]}
                  onChange={(e) => set(key, parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>
            ))}
          </div>

          {/* Graphics & Optimization */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="font-semibold text-cyan-200">Grafis & Optimasi Android</div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => set('graphicsQuality', q)}
                  className={`min-h-[40px] rounded-lg border text-xs font-bold uppercase ${
                    settings.graphicsQuality === q
                      ? 'border-amber-300 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 bg-white/5 text-cyan-100'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-cyan-100/80">Target FPS</span>
              <div className="flex gap-1.5">
                {([30, 60] as const).map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => set('fpsCap', fps)}
                    className={`min-h-[34px] rounded-lg border px-3 font-mono text-xs font-bold ${
                      settings.fpsCap === fps
                        ? 'border-amber-300 bg-amber-500/20 text-amber-200'
                        : 'border-white/15 bg-white/5 text-cyan-100'
                    }`}
                  >
                    {fps} FPS
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-cyan-100/80">Partikel & Gelembung Air</span>
              <button
                type="button"
                onClick={() => set('particlesEnabled', !settings.particlesEnabled)}
                className={`min-h-[34px] rounded-lg border px-3 text-xs font-bold ${
                  settings.particlesEnabled
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {settings.particlesEnabled ? 'AKTIF' : 'HEMAT'}
              </button>
            </div>
          </div>

          {/* Offline Android Package Download */}
          <div className="border-t border-white/10 pt-4">
            <a
              href="/downloads/BETTA-FIGHT-ARENA-Android.zip"
              download="BETTA-FIGHT-ARENA-Android.zip"
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/18 text-xs font-bold text-amber-200 hover:bg-amber-500/28 transition-colors"
            >
              <Download className="h-4 w-4" /> UNDUH SOURCE CODE ANDROID (.ZIP)
            </a>
          </div>

          {/* Save Reset */}
          <div className="border-t border-white/10 pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 text-xs font-semibold text-rose-200 hover:bg-rose-500/22"
              >
                <RotateCcw className="h-4 w-4" /> RESET PROGRES
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                  }}
                  className="min-h-[42px] flex-1 rounded-xl bg-rose-600 text-xs font-bold text-white"
                >
                  YA, HAPUS SAVE
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/20 bg-white/5 text-xs text-cyan-100"
                >
                  BATAL
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
