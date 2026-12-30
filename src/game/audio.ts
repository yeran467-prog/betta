import { GameSettings } from './types';

/**
 * Procedural Web Audio synthesizer for fantasy underwater ambience,
 * dynamic arena music loops, combat impacts, skills, bubbles, and fanfares.
 */
class UnderwaterAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: GameSettings = {
    muted: false,
    masterVolume: 0.7,
    musicVolume: 0.45,
    sfxVolume: 0.8,
    graphicsQuality: 'high',
    fpsCap: 60,
    particlesEnabled: true,
  };
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicRootHz = 220;
  private musicTempo = 580;
  private currentTrack: 'none' | 'menu' | 'arena' = 'none';
  private unlocked = false;

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.masterGain || !this.musicGain || !this.sfxGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const muteFactor = this.settings.muted ? 0 : 1;
    this.masterGain.gain.setTargetAtTime(this.settings.masterVolume * muteFactor, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.35, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.65, now, 0.04);
  }

  public startMusic(track: 'menu' | 'arena', rootHz = 220, tempoMs = 560): void {
    if (this.currentTrack === track && this.musicRootHz === rootHz) return;
    this.stopMusic();
    this.currentTrack = track;
    this.musicRootHz = rootHz;
    this.musicTempo = tempoMs;
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.settings.muted) {
        return;
      }
      this.playMusicBeat();
    }, this.musicTempo);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentTrack = 'none';
  }

  private playMusicBeat(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    // Aquatic pentatonic / minor intervals
    const menuScale = [1, 1.189, 1.335, 1.498, 1.782, 2, 1.498, 1.335];
    const arenaScale = [1, 1.189, 1.498, 1.335, 1.782, 1.498, 1.122, 1];
    const scale = this.currentTrack === 'menu' ? menuScale : arenaScale;
    const ratio = scale[this.musicStep % scale.length];

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = this.currentTrack === 'menu' ? 'sine' : 'triangle';
    const freq = this.musicRootHz * ratio * (this.musicStep % 16 >= 8 ? 1.0 : 0.999);
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(this.currentTrack === 'menu' ? 0.14 : 0.11, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + this.musicTempo / 1000 * 1.4);

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + this.musicTempo / 1000 * 1.5);

    // Subtle deep sub-bass pulse every 4 beats
    if (this.musicStep % 4 === 0) {
      const sub = this.ctx.createOscillator();
      const subEnv = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(this.musicRootHz * 0.5, now);
      subEnv.gain.setValueAtTime(0.0001, now);
      subEnv.gain.exponentialRampToValueAtTime(this.currentTrack === 'arena' ? 0.22 : 0.12, now + 0.1);
      subEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      sub.connect(subEnv);
      subEnv.connect(this.musicGain);
      sub.start(now);
      sub.stop(now + 1.2);
    }

    this.musicStep += 1;
  }

  public playBubble(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    const startF = 340 + Math.random() * 220;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 2.1, now + 0.12);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playClick(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.12, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playAttack(isCrit = false): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;

    // Water swoosh
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = isCrit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 480 : 300, now);
    osc.frequency.exponentialRampToValueAtTime(isCrit ? 90 : 120, now + (isCrit ? 0.22 : 0.14));
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(isCrit ? 0.32 : 0.22, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (isCrit ? 0.24 : 0.16));
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);

    if (isCrit) {
      const ping = this.ctx.createOscillator();
      const pingEnv = this.ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1046, now);
      ping.frequency.exponentialRampToValueAtTime(520, now + 0.2);
      pingEnv.gain.setValueAtTime(0.24, now);
      pingEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      ping.connect(pingEnv);
      pingEnv.connect(this.sfxGain);
      ping.start(now);
      ping.stop(now + 0.24);
    }
  }

  public playSkill(type: 'dash' | 'shield' | 'blast' | 'wave' | 'ultimate'): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;

    if (type === 'shield') {
      [440, 660, 880].forEach((f, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + idx * 0.045 + 0.24);
        env.gain.setValueAtTime(0.001, now + idx * 0.045);
        env.gain.linearRampToValueAtTime(0.16, now + idx * 0.045 + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.3);
        osc.connect(env);
        env.connect(this.sfxGain);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.32);
      });
      return;
    }

    if (type === 'ultimate') {
      const chord = [130.81, 196.0, 261.63, 392.0, 523.25];
      chord.forEach((f, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = idx < 2 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f * 0.85, now);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.95);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.15, now + 0.12);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
        osc.connect(env);
        env.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 1.2);
      });
      return;
    }

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type === 'wave' ? 'sawtooth' : 'triangle';
    if (type === 'dash') {
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.22);
    } else if (type === 'blast') {
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.3);
    } else {
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.2);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.55);
    }
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (type === 'wave' ? 0.58 : 0.32));
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  public playVictory(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(n, t);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.22, t + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playDefeat(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.16;
      osc.frequency.setValueAtTime(n, t);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.2, t + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }
}

export const audioEngine = new UnderwaterAudioEngine();
