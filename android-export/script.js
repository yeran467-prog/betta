/* BETTA FIGHT ARENA — Complete Standalone Offline Script (Portrait 9:16 + Free Fire TPS + Chrome Android Hardened) */
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // global-three:three
  var require_three = __commonJS({
    "global-three:three"(exports, module) {
      module.exports = window.BFA_THREE;
    }
  });

  // global-three:RoomEnvironment
  var require_RoomEnvironment = __commonJS({
    "global-three:RoomEnvironment"(exports, module) {
      module.exports = { RoomEnvironment: window.BFA_RoomEnvironment };
    }
  });

  // src/game/audio.ts
  var UnderwaterAudioEngine = class {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.settings = {
        muted: false,
        masterVolume: 0.7,
        musicVolume: 0.45,
        sfxVolume: 0.8,
        graphicsQuality: "high",
        fpsCap: 60,
        particlesEnabled: true
      };
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicRootHz = 220;
      this.musicTempo = 580;
      this.currentTrack = "none";
      this.unlocked = false;
    }
    unlock() {
      if (this.unlocked && this.ctx) {
        if (this.ctx.state === "suspended") {
          void this.ctx.resume();
        }
        return;
      }
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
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
      }
    }
    updateSettings(settings) {
      this.settings = settings;
      this.applyVolumes();
    }
    applyVolumes() {
      if (!this.masterGain || !this.musicGain || !this.sfxGain || !this.ctx) return;
      const now = this.ctx.currentTime;
      const muteFactor = this.settings.muted ? 0 : 1;
      this.masterGain.gain.setTargetAtTime(this.settings.masterVolume * muteFactor, now, 0.04);
      this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.35, now, 0.06);
      this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.65, now, 0.04);
    }
    startMusic(track, rootHz = 220, tempoMs = 560) {
      if (this.currentTrack === track && this.musicRootHz === rootHz) return;
      this.stopMusic();
      this.currentTrack = track;
      this.musicRootHz = rootHz;
      this.musicTempo = tempoMs;
      this.musicStep = 0;
      this.musicTimer = window.setInterval(() => {
        if (!this.ctx || !this.musicGain || this.ctx.state !== "running" || this.settings.muted) {
          return;
        }
        this.playMusicBeat();
      }, this.musicTempo);
    }
    stopMusic() {
      if (this.musicTimer !== null) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.currentTrack = "none";
    }
    playMusicBeat() {
      if (!this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const menuScale = [1, 1.189, 1.335, 1.498, 1.782, 2, 1.498, 1.335];
      const arenaScale = [1, 1.189, 1.498, 1.335, 1.782, 1.498, 1.122, 1];
      const scale = this.currentTrack === "menu" ? menuScale : arenaScale;
      const ratio = scale[this.musicStep % scale.length];
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = this.currentTrack === "menu" ? "sine" : "triangle";
      const freq = this.musicRootHz * ratio * (this.musicStep % 16 >= 8 ? 1 : 0.999);
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(1e-4, now);
      env.gain.exponentialRampToValueAtTime(this.currentTrack === "menu" ? 0.14 : 0.11, now + 0.08);
      env.gain.exponentialRampToValueAtTime(1e-4, now + this.musicTempo / 1e3 * 1.4);
      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + this.musicTempo / 1e3 * 1.5);
      if (this.musicStep % 4 === 0) {
        const sub = this.ctx.createOscillator();
        const subEnv = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(this.musicRootHz * 0.5, now);
        subEnv.gain.setValueAtTime(1e-4, now);
        subEnv.gain.exponentialRampToValueAtTime(this.currentTrack === "arena" ? 0.22 : 0.12, now + 0.1);
        subEnv.gain.exponentialRampToValueAtTime(1e-4, now + 1.1);
        sub.connect(subEnv);
        subEnv.connect(this.musicGain);
        sub.start(now);
        sub.stop(now + 1.2);
      }
      this.musicStep += 1;
    }
    playBubble() {
      if (!this.ctx || !this.sfxGain || this.settings.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "sine";
      const startF = 340 + Math.random() * 220;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(startF * 2.1, now + 0.12);
      env.gain.setValueAtTime(1e-3, now);
      env.gain.linearRampToValueAtTime(0.14, now + 0.02);
      env.gain.exponentialRampToValueAtTime(1e-4, now + 0.13);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.14);
    }
    playClick() {
      this.unlock();
      if (!this.ctx || !this.sfxGain || this.settings.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      env.gain.setValueAtTime(1e-3, now);
      env.gain.linearRampToValueAtTime(0.12, now + 0.01);
      env.gain.exponentialRampToValueAtTime(1e-4, now + 0.07);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    playAttack(isCrit = false) {
      if (!this.ctx || !this.sfxGain || this.settings.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = isCrit ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(isCrit ? 480 : 300, now);
      osc.frequency.exponentialRampToValueAtTime(isCrit ? 90 : 120, now + (isCrit ? 0.22 : 0.14));
      env.gain.setValueAtTime(1e-3, now);
      env.gain.linearRampToValueAtTime(isCrit ? 0.32 : 0.22, now + 0.015);
      env.gain.exponentialRampToValueAtTime(1e-4, now + (isCrit ? 0.24 : 0.16));
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.26);
      if (isCrit) {
        const ping = this.ctx.createOscillator();
        const pingEnv = this.ctx.createGain();
        ping.type = "sine";
        ping.frequency.setValueAtTime(1046, now);
        ping.frequency.exponentialRampToValueAtTime(520, now + 0.2);
        pingEnv.gain.setValueAtTime(0.24, now);
        pingEnv.gain.exponentialRampToValueAtTime(1e-4, now + 0.22);
        ping.connect(pingEnv);
        pingEnv.connect(this.sfxGain);
        ping.start(now);
        ping.stop(now + 0.24);
      }
    }
    playSkill(type) {
      if (!this.ctx || !this.sfxGain || this.settings.muted) return;
      const now = this.ctx.currentTime;
      if (type === "shield") {
        [440, 660, 880].forEach((f, idx) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc2 = this.ctx.createOscillator();
          const env2 = this.ctx.createGain();
          osc2.type = "sine";
          osc2.frequency.setValueAtTime(f, now + idx * 0.045);
          osc2.frequency.exponentialRampToValueAtTime(f * 1.25, now + idx * 0.045 + 0.24);
          env2.gain.setValueAtTime(1e-3, now + idx * 0.045);
          env2.gain.linearRampToValueAtTime(0.16, now + idx * 0.045 + 0.03);
          env2.gain.exponentialRampToValueAtTime(1e-4, now + idx * 0.045 + 0.3);
          osc2.connect(env2);
          env2.connect(this.sfxGain);
          osc2.start(now + idx * 0.045);
          osc2.stop(now + idx * 0.045 + 0.32);
        });
        return;
      }
      if (type === "ultimate") {
        const chord = [130.81, 196, 261.63, 392, 523.25];
        chord.forEach((f, idx) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc2 = this.ctx.createOscillator();
          const env2 = this.ctx.createGain();
          osc2.type = idx < 2 ? "sawtooth" : "triangle";
          osc2.frequency.setValueAtTime(f * 0.85, now);
          osc2.frequency.exponentialRampToValueAtTime(f, now + 0.25);
          osc2.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.95);
          env2.gain.setValueAtTime(1e-3, now);
          env2.gain.linearRampToValueAtTime(0.15, now + 0.12);
          env2.gain.exponentialRampToValueAtTime(1e-4, now + 1.15);
          osc2.connect(env2);
          env2.connect(this.sfxGain);
          osc2.start(now);
          osc2.stop(now + 1.2);
        });
        return;
      }
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type === "wave" ? "sawtooth" : "triangle";
      if (type === "dash") {
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(740, now + 0.22);
      } else if (type === "blast") {
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.3);
      } else {
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.2);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.55);
      }
      env.gain.setValueAtTime(1e-3, now);
      env.gain.linearRampToValueAtTime(0.28, now + 0.04);
      env.gain.exponentialRampToValueAtTime(1e-4, now + (type === "wave" ? 0.58 : 0.32));
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.62);
    }
    playVictory() {
      if (!this.ctx || !this.sfxGain || this.settings.muted) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.11;
        osc.frequency.setValueAtTime(n, t);
        env.gain.setValueAtTime(1e-3, t);
        env.gain.linearRampToValueAtTime(0.22, t + 0.03);
        env.gain.exponentialRampToValueAtTime(1e-4, t + 0.55);
        osc.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    }
    playDefeat() {
      if (!this.ctx || !this.sfxGain || this.settings.muted) return;
      const now = this.ctx.currentTime;
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.16;
        osc.frequency.setValueAtTime(n, t);
        env.gain.setValueAtTime(1e-3, t);
        env.gain.linearRampToValueAtTime(0.2, t + 0.04);
        env.gain.exponentialRampToValueAtTime(1e-4, t + 0.45);
        osc.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    }
  };
  var audioEngine = new UnderwaterAudioEngine();

  // src/game/data.ts
  var ELEMENT_STRONG_AGAINST = {
    Water: "Fire",
    Fire: "Ice",
    Ice: "Lightning",
    Lightning: "Water",
    Dark: "Water"
  };
  var ELEMENT_WEAK_AGAINST = {
    Water: "Lightning",
    Fire: "Water",
    Ice: "Fire",
    Lightning: "Ice",
    Dark: "Fire"
  };
  function getElementMultiplier(attacker, defender) {
    if (attacker === defender) return { multiplier: 1, label: "neutral" };
    if (attacker === "Dark" && defender !== "Dark") {
      if (defender === "Water" || defender === "Ice") return { multiplier: 1.25, label: "strong" };
      return { multiplier: 0.9, label: "weak" };
    }
    if (defender === "Dark") {
      if (attacker === "Fire" || attacker === "Lightning") return { multiplier: 1.25, label: "strong" };
      return { multiplier: 0.9, label: "weak" };
    }
    if (ELEMENT_STRONG_AGAINST[attacker] === defender) return { multiplier: 1.25, label: "strong" };
    if (ELEMENT_WEAK_AGAINST[attacker] === defender) return { multiplier: 0.8, label: "weak" };
    return { multiplier: 1, label: "neutral" };
  }
  var SKILLS = {
    fin_strike: {
      id: "fin_strike",
      name: "FIN STRIKE",
      type: "basic",
      element: "neutral",
      staminaCost: 7,
      cooldown: 0.45,
      powerMultiplier: 1,
      range: 3.4,
      description: "Serangan dasar cepat dengan kibasan sirip tajam jarak dekat.",
      accentColor: "#38bdf8"
    },
    aqua_dash: {
      id: "aqua_dash",
      name: "AQUA DASH",
      type: "skill",
      element: "Water",
      staminaCost: 20,
      cooldown: 3.8,
      powerMultiplier: 1.7,
      range: 7.4,
      description: "Meluncur cepat menembus air ke arah musuh dan menghantam kuat.",
      accentColor: "#22d3ee"
    },
    bubble_shield: {
      id: "bubble_shield",
      name: "WATER SHIELD",
      type: "skill",
      element: "Ice",
      staminaCost: 22,
      cooldown: 7.5,
      powerMultiplier: 0,
      range: 0,
      description: "Menciptakan perisai gelembung pelindung (kurangi 60% damage, 4.2 dtk).",
      accentColor: "#a5f3fc"
    },
    water_blast: {
      id: "water_blast",
      name: "WATER BLAST",
      type: "skill",
      element: "Water",
      staminaCost: 24,
      cooldown: 4.5,
      powerMultiplier: 1.85,
      range: 10.2,
      description: "Menembakkan bola energi air bertekanan tinggi dari jarak jauh.",
      accentColor: "#06b6d4"
    },
    tidal_wave: {
      id: "tidal_wave",
      name: "FIN STORM",
      type: "skill",
      element: "Lightning",
      staminaCost: 30,
      cooldown: 6.2,
      powerMultiplier: 2.35,
      range: 6.6,
      description: "Serangan beruntun 3-hit dengan putaran sirip tajam berenergi tinggi.",
      accentColor: "#facc15"
    },
    ocean_burst: {
      id: "ocean_burst",
      name: "OCEAN RAGNAROK",
      type: "ultimate",
      element: "Water",
      staminaCost: 0,
      cooldown: 0,
      powerMultiplier: 3.65,
      range: 12,
      description: "Serangan energi air raksasa dengan pusaran dan animasi sinematik.",
      accentColor: "#fbbf24"
    }
  };
  var EQUIPABLE_SKILLS = [
    "aqua_dash",
    "bubble_shield",
    "water_blast",
    "tidal_wave"
  ];
  var BETTA_SPECIES = [
    // COMMON
    {
      id: "blue_veiltail",
      name: "Blue Veiltail",
      rarity: "COMMON",
      element: "Water",
      finStyle: "veiltail",
      pattern: "solid",
      primaryColor: "#1d4ed8",
      secondaryColor: "#38bdf8",
      accentColor: "#0ea5e9",
      iridescenceColor: "#67e8f9",
      eyeColor: "#0c4a6e",
      scale: 1,
      baseStats: { hp: 260, attack: 32, defense: 18, speed: 30, stamina: 100, critRate: 0.1, critDamage: 1.65 },
      signatureSkill: "aqua_dash",
      unlockCostCoins: 0,
      unlockCostGems: 0,
      description: "Cupang ekor tirai biru klasik yang lincah dan seimbang."
    },
    {
      id: "red_veiltail",
      name: "Red Veiltail",
      rarity: "COMMON",
      element: "Fire",
      finStyle: "veiltail",
      pattern: "solid",
      primaryColor: "#b91c1c",
      secondaryColor: "#ef4444",
      accentColor: "#f97316",
      iridescenceColor: "#fca5a5",
      eyeColor: "#7f1d1d",
      scale: 1,
      baseStats: { hp: 245, attack: 38, defense: 15, speed: 28, stamina: 95, critRate: 0.13, critDamage: 1.72 },
      signatureSkill: "water_blast",
      unlockCostCoins: 250,
      unlockCostGems: 0,
      description: "Petarung berdarah panas dengan warna merah menyala."
    },
    {
      id: "yellow_plakat",
      name: "Yellow Plakat",
      rarity: "COMMON",
      element: "Lightning",
      finStyle: "plakat",
      pattern: "solid",
      primaryColor: "#ca8a04",
      secondaryColor: "#facc15",
      accentColor: "#fef08a",
      iridescenceColor: "#fde047",
      eyeColor: "#713f12",
      scale: 0.96,
      baseStats: { hp: 250, attack: 34, defense: 19, speed: 36, stamina: 108, critRate: 0.12, critDamage: 1.68 },
      signatureSkill: "aqua_dash",
      unlockCostCoins: 300,
      unlockCostGems: 0,
      description: "Plakat ekor pendek berkecepatan kilat dari perairan tropis."
    },
    // RARE
    {
      id: "blue_halfmoon",
      name: "Blue Halfmoon",
      rarity: "RARE",
      element: "Ice",
      finStyle: "halfmoon",
      pattern: "marble",
      primaryColor: "#0284c7",
      secondaryColor: "#a5f3fc",
      accentColor: "#e0f2fe",
      iridescenceColor: "#38bdf8",
      eyeColor: "#075985",
      scale: 1.05,
      baseStats: { hp: 310, attack: 40, defense: 24, speed: 33, stamina: 112, critRate: 0.14, critDamage: 1.72 },
      signatureSkill: "bubble_shield",
      unlockCostCoins: 650,
      unlockCostGems: 0,
      description: "Ekor setengah lingkaran 180\xB0 berkilau bak kristal es."
    },
    {
      id: "red_plakat",
      name: "Red Plakat",
      rarity: "RARE",
      element: "Fire",
      finStyle: "plakat",
      pattern: "marble",
      primaryColor: "#991b1b",
      secondaryColor: "#fb923c",
      accentColor: "#fef3c7",
      iridescenceColor: "#f87171",
      eyeColor: "#450a0a",
      scale: 1.02,
      baseStats: { hp: 295, attack: 48, defense: 22, speed: 38, stamina: 115, critRate: 0.17, critDamage: 1.82 },
      signatureSkill: "aqua_dash",
      unlockCostCoins: 750,
      unlockCostGems: 0,
      description: "Brawler sejati dengan agresivitas tinggi dan serangan kritikal."
    },
    {
      id: "copper_betta",
      name: "Copper Betta",
      rarity: "RARE",
      element: "Lightning",
      finStyle: "halfmoon",
      pattern: "copper",
      primaryColor: "#92400e",
      secondaryColor: "#d97706",
      accentColor: "#fcd34d",
      iridescenceColor: "#38bdf8",
      eyeColor: "#451a03",
      scale: 1.04,
      baseStats: { hp: 325, attack: 43, defense: 28, speed: 32, stamina: 118, critRate: 0.15, critDamage: 1.75 },
      signatureSkill: "tidal_wave",
      unlockCostCoins: 850,
      unlockCostGems: 0,
      description: "Sisik metalik tembaga berlapis yang tahan benturan keras."
    },
    // EPIC
    {
      id: "crowntail",
      name: "Crowntail",
      rarity: "EPIC",
      element: "Dark",
      finStyle: "crowntail",
      pattern: "orchid",
      primaryColor: "#1e1b4b",
      secondaryColor: "#6366f1",
      accentColor: "#f43f5e",
      iridescenceColor: "#818cf8",
      eyeColor: "#4c1d95",
      scale: 1.08,
      baseStats: { hp: 365, attack: 55, defense: 27, speed: 39, stamina: 125, critRate: 0.2, critDamage: 1.88 },
      signatureSkill: "tidal_wave",
      unlockCostCoins: 1500,
      unlockCostGems: 35,
      description: "Sirip bergerigi tajam bak mahkota kaisar bayangan."
    },
    {
      id: "nemo_betta",
      name: "Nemo Betta",
      rarity: "EPIC",
      element: "Fire",
      finStyle: "plakat",
      pattern: "nemo",
      primaryColor: "#ea580c",
      secondaryColor: "#fef08a",
      accentColor: "#1e293b",
      iridescenceColor: "#fb923c",
      eyeColor: "#0f172a",
      scale: 1.05,
      baseStats: { hp: 380, attack: 52, defense: 30, speed: 42, stamina: 130, critRate: 0.19, critDamage: 1.84 },
      signatureSkill: "aqua_dash",
      unlockCostCoins: 1650,
      unlockCostGems: 40,
      description: "Corak kontras jingga-putih-hitam yang tak kenal mundur."
    },
    {
      id: "samurai_betta",
      name: "Samurai Betta",
      rarity: "EPIC",
      element: "Dark",
      finStyle: "plakat",
      pattern: "samurai",
      primaryColor: "#0f172a",
      secondaryColor: "#e2e8f0",
      accentColor: "#94a3b8",
      iridescenceColor: "#cbd5e1",
      eyeColor: "#1e293b",
      scale: 1.06,
      baseStats: { hp: 390, attack: 58, defense: 34, speed: 37, stamina: 128, critRate: 0.21, critDamage: 1.9 },
      signatureSkill: "water_blast",
      unlockCostCoins: 1800,
      unlockCostGems: 45,
      description: "Berzirah sisik perak-hitam menyerupai baju perang samurai."
    },
    // LEGENDARY
    {
      id: "giant_betta",
      name: "Giant Betta",
      rarity: "LEGENDARY",
      element: "Water",
      finStyle: "giant",
      pattern: "marble",
      primaryColor: "#0369a1",
      secondaryColor: "#22d3ee",
      accentColor: "#fbbf24",
      iridescenceColor: "#38bdf8",
      eyeColor: "#082f49",
      scale: 1.24,
      baseStats: { hp: 520, attack: 64, defense: 42, speed: 34, stamina: 145, critRate: 0.18, critDamage: 1.88 },
      signatureSkill: "tidal_wave",
      unlockCostCoins: 3200,
      unlockCostGems: 85,
      description: "Raksasa arena dengan tenaga dorong dan ketahanan luar biasa."
    },
    {
      id: "dragon_scale",
      name: "Dragon Scale",
      rarity: "LEGENDARY",
      element: "Fire",
      finStyle: "dragon",
      pattern: "dragon",
      primaryColor: "#7f1d1d",
      secondaryColor: "#f8fafc",
      accentColor: "#f59e0b",
      iridescenceColor: "#fde047",
      eyeColor: "#450a0a",
      scale: 1.12,
      baseStats: { hp: 470, attack: 72, defense: 40, speed: 40, stamina: 140, critRate: 0.23, critDamage: 1.98 },
      signatureSkill: "water_blast",
      unlockCostCoins: 3500,
      unlockCostGems: 95,
      description: "Sisik putih mutiara tebal seperti naga penjaga samudra kuno."
    },
    {
      id: "black_orchid",
      name: "Black Orchid",
      rarity: "LEGENDARY",
      element: "Dark",
      finStyle: "crowntail",
      pattern: "orchid",
      primaryColor: "#09090b",
      secondaryColor: "#06b6d4",
      accentColor: "#2dd4bf",
      iridescenceColor: "#22d3ee",
      eyeColor: "#020617",
      scale: 1.1,
      baseStats: { hp: 455, attack: 74, defense: 36, speed: 44, stamina: 142, critRate: 0.26, critDamage: 2.02 },
      signatureSkill: "aqua_dash",
      unlockCostCoins: 3800,
      unlockCostGems: 105,
      description: "Anggrek hitam misterius dengan kilau biru neon memukau."
    },
    // MYTHICAL
    {
      id: "koi_galaxy",
      name: "Koi Galaxy",
      rarity: "MYTHICAL",
      element: "Ice",
      finStyle: "koi",
      pattern: "galaxy",
      primaryColor: "#be123c",
      secondaryColor: "#f8fafc",
      accentColor: "#38bdf8",
      iridescenceColor: "#c084fc",
      eyeColor: "#0f172a",
      scale: 1.14,
      baseStats: { hp: 560, attack: 80, defense: 46, speed: 46, stamina: 158, critRate: 0.27, critDamage: 2.08 },
      signatureSkill: "tidal_wave",
      unlockCostCoins: 6500,
      unlockCostGems: 180,
      description: "Bertaburkan sisik galaksi biru berkilau di atas tubuh koi merah."
    },
    {
      id: "avatar_betta",
      name: "Avatar Betta",
      rarity: "MYTHICAL",
      element: "Lightning",
      finStyle: "halfmoon",
      pattern: "avatar",
      primaryColor: "#020617",
      secondaryColor: "#22d3ee",
      accentColor: "#fbbf24",
      iridescenceColor: "#34d399",
      eyeColor: "#06b6d4",
      scale: 1.16,
      baseStats: { hp: 585, attack: 84, defense: 48, speed: 48, stamina: 162, critRate: 0.29, critDamage: 2.15 },
      signatureSkill: "water_blast",
      unlockCostCoins: 7500,
      unlockCostGems: 210,
      description: "Manifestasi energi petir laut dengan bintik bintang zamrud-emas."
    },
    {
      id: "cosmic_betta",
      name: "Cosmic Betta",
      rarity: "MYTHICAL",
      element: "Dark",
      finStyle: "cosmic",
      pattern: "cosmic",
      primaryColor: "#1e1b4b",
      secondaryColor: "#38bdf8",
      accentColor: "#fbbf24",
      iridescenceColor: "#f472b6",
      eyeColor: "#fbbf24",
      scale: 1.2,
      baseStats: { hp: 640, attack: 92, defense: 52, speed: 50, stamina: 170, critRate: 0.32, critDamage: 2.25 },
      signatureSkill: "tidal_wave",
      unlockCostCoins: 9500,
      unlockCostGems: 260,
      description: "Entitas legendaris yang menyimpan kekuatan nebula di setiap siripnya."
    }
  ];
  var BETTA_BY_ID = Object.fromEntries(
    BETTA_SPECIES.map((s) => [s.id, s])
  );
  var ARENAS = [
    {
      id: "coral_arena",
      name: "Coral Reef",
      subtitle: "Terumbu karang alami diterangi cahaya matahari tropis",
      unlockCostCoins: 0,
      fogColor: "#093452",
      fogDensity: 0.02,
      skyTop: "#38bdf8",
      skyBottom: "#062138",
      keyLightColor: "#fff5d9",
      keyLightIntensity: 2.45,
      hemiSkyColor: "#38bdf8",
      hemiGroundColor: "#0f3d56",
      hemiIntensity: 1.2,
      rimLightColor: "#22d3ee",
      rimLightIntensity: 1.5,
      floorPrimary: "#24607d",
      floorSecondary: "#113a54",
      accentColor: "#fb7185",
      musicRootHz: 220,
      musicTempo: 540
    },
    {
      id: "crystal_cave",
      name: "Crystal Cave",
      subtitle: "Gua bawah laut penuh pilar kristal biru berpendar",
      unlockCostCoins: 450,
      fogColor: "#0a2244",
      fogDensity: 0.024,
      skyTop: "#2563eb",
      skyBottom: "#061229",
      keyLightColor: "#e0f2fe",
      keyLightIntensity: 2.15,
      hemiSkyColor: "#67e8f9",
      hemiGroundColor: "#1e1b4b",
      hemiIntensity: 1.05,
      rimLightColor: "#a78bfa",
      rimLightIntensity: 1.85,
      floorPrimary: "#1e3a5f",
      floorSecondary: "#0d1b36",
      accentColor: "#38bdf8",
      musicRootHz: 261.63,
      musicTempo: 600
    },
    {
      id: "deep_ocean",
      name: "Deep Ocean",
      subtitle: "Palung samudra biru tua berhiaskan flora bioluminescent",
      unlockCostCoins: 900,
      fogColor: "#05152b",
      fogDensity: 0.028,
      skyTop: "#0c4a6e",
      skyBottom: "#030a17",
      keyLightColor: "#bae6fd",
      keyLightIntensity: 1.9,
      hemiSkyColor: "#0284c7",
      hemiGroundColor: "#041224",
      hemiIntensity: 0.9,
      rimLightColor: "#2dd4bf",
      rimLightIntensity: 2.05,
      floorPrimary: "#0c2742",
      floorSecondary: "#051324",
      accentColor: "#2dd4bf",
      musicRootHz: 196,
      musicTempo: 680
    },
    {
      id: "ancient_temple",
      name: "Ancient Aquarium",
      subtitle: "Akuarium reruntuhan kuno berhiaskan pilar emas dan tanaman air",
      unlockCostCoins: 1600,
      fogColor: "#0b263b",
      fogDensity: 0.023,
      skyTop: "#0f766e",
      skyBottom: "#051824",
      keyLightColor: "#fde68a",
      keyLightIntensity: 2.5,
      hemiSkyColor: "#5eead4",
      hemiGroundColor: "#451a03",
      hemiIntensity: 1,
      rimLightColor: "#fbbf24",
      rimLightIntensity: 1.95,
      floorPrimary: "#244855",
      floorSecondary: "#142c38",
      accentColor: "#fbbf24",
      musicRootHz: 246.94,
      musicTempo: 580
    },
    {
      id: "abyssal_kingdom",
      name: "Abyss Arena",
      subtitle: "Arena palung dalam berbatu basalt dan cincin energi emas",
      unlockCostCoins: 2800,
      fogColor: "#090b24",
      fogDensity: 0.026,
      skyTop: "#312e81",
      skyBottom: "#03040d",
      keyLightColor: "#c4b5fd",
      keyLightIntensity: 2.1,
      hemiSkyColor: "#6366f1",
      hemiGroundColor: "#090b1a",
      hemiIntensity: 0.95,
      rimLightColor: "#f59e0b",
      rimLightIntensity: 2.25,
      floorPrimary: "#1b1d3d",
      floorSecondary: "#0c0e24",
      accentColor: "#f59e0b",
      musicRootHz: 164.81,
      musicTempo: 720
    }
  ];
  var ARENA_BY_ID = Object.fromEntries(
    ARENAS.map((a) => [a.id, a])
  );
  var BOSSES = [
    {
      id: "boss_king_red",
      name: "King Red Betta",
      title: "Penguasa Terumbu Karang",
      speciesId: "red_plakat",
      arenaId: "coral_arena",
      level: 6,
      hpMultiplier: 1.55,
      attackMultiplier: 1.12,
      defenseMultiplier: 1.05,
      difficulty: "Normal",
      rewardCoins: 420,
      rewardGems: 12,
      rewardExp: 180,
      specialColor: "#ef4444",
      description: "Raja merah agresif yang sering melepaskan Aqua Dash beruntun."
    },
    {
      id: "boss_shadow_crown",
      name: "Shadow Crowntail",
      title: "Bayangan Gua Kristal",
      speciesId: "crowntail",
      arenaId: "crystal_cave",
      level: 14,
      hpMultiplier: 1.75,
      attackMultiplier: 1.22,
      defenseMultiplier: 1.15,
      difficulty: "Hard",
      rewardCoins: 850,
      rewardGems: 22,
      rewardExp: 340,
      specialColor: "#818cf8",
      description: "Petarung gelap cepat yang menguasai Water Blast & Tidal Wave."
    },
    {
      id: "boss_ancient_dragon",
      name: "Ancient Dragon Betta",
      title: "Penjaga Kuil Kuno",
      speciesId: "dragon_scale",
      arenaId: "ancient_temple",
      level: 24,
      hpMultiplier: 2,
      attackMultiplier: 1.32,
      defenseMultiplier: 1.28,
      difficulty: "Expert",
      rewardCoins: 1450,
      rewardGems: 38,
      rewardExp: 600,
      specialColor: "#fbbf24",
      description: "Naga bersisik keras dengan Bubble Shield taktis."
    },
    {
      id: "boss_abyss_giant",
      name: "Abyss Giant",
      title: "Titan Palung Samudra",
      speciesId: "giant_betta",
      arenaId: "deep_ocean",
      level: 36,
      hpMultiplier: 2.35,
      attackMultiplier: 1.4,
      defenseMultiplier: 1.35,
      difficulty: "Extreme",
      rewardCoins: 2400,
      rewardGems: 60,
      rewardExp: 950,
      specialColor: "#2dd4bf",
      description: "Raksasa berdarah tebal yang menghantam dengan gelombang raksasa."
    },
    {
      id: "boss_cosmic_emperor",
      name: "Cosmic Emperor",
      title: "Kaisar Kerajaan Abyss",
      speciesId: "cosmic_betta",
      arenaId: "abyssal_kingdom",
      level: 50,
      hpMultiplier: 2.75,
      attackMultiplier: 1.52,
      defenseMultiplier: 1.45,
      difficulty: "Mythic",
      rewardCoins: 4500,
      rewardGems: 120,
      rewardExp: 1800,
      specialColor: "#f472b6",
      description: "Boss terakhir penguasa kosmik dengan seluruh kekuatan elemen."
    }
  ];
  var LEAGUES = [
    {
      id: "bronze",
      name: "Bronze League",
      tierIndex: 0,
      arenaId: "coral_arena",
      opponentSpeciesIds: ["blue_veiltail", "red_veiltail", "yellow_plakat"],
      opponentLevel: 2,
      winsRequired: 2,
      rewardCoins: 300,
      rewardGems: 8,
      rewardExp: 120,
      accentColor: "#cd7f32"
    },
    {
      id: "silver",
      name: "Silver League",
      tierIndex: 1,
      arenaId: "coral_arena",
      opponentSpeciesIds: ["yellow_plakat", "blue_halfmoon", "red_plakat"],
      opponentLevel: 6,
      winsRequired: 2,
      rewardCoins: 550,
      rewardGems: 14,
      rewardExp: 220,
      accentColor: "#cbd5e1"
    },
    {
      id: "gold",
      name: "Gold League",
      tierIndex: 2,
      arenaId: "crystal_cave",
      opponentSpeciesIds: ["blue_halfmoon", "copper_betta", "crowntail"],
      opponentLevel: 12,
      winsRequired: 3,
      rewardCoins: 950,
      rewardGems: 24,
      rewardExp: 380,
      accentColor: "#fbbf24"
    },
    {
      id: "platinum",
      name: "Platinum League",
      tierIndex: 3,
      arenaId: "deep_ocean",
      opponentSpeciesIds: ["crowntail", "nemo_betta", "samurai_betta"],
      opponentLevel: 20,
      winsRequired: 3,
      rewardCoins: 1500,
      rewardGems: 35,
      rewardExp: 600,
      accentColor: "#67e8f9"
    },
    {
      id: "diamond",
      name: "Diamond League",
      tierIndex: 4,
      arenaId: "ancient_temple",
      opponentSpeciesIds: ["samurai_betta", "giant_betta", "dragon_scale"],
      opponentLevel: 30,
      winsRequired: 3,
      rewardCoins: 2400,
      rewardGems: 55,
      rewardExp: 920,
      accentColor: "#38bdf8"
    },
    {
      id: "master",
      name: "Master League",
      tierIndex: 5,
      arenaId: "abyssal_kingdom",
      opponentSpeciesIds: ["dragon_scale", "black_orchid", "koi_galaxy"],
      opponentLevel: 42,
      winsRequired: 4,
      rewardCoins: 3600,
      rewardGems: 85,
      rewardExp: 1400,
      accentColor: "#c084fc"
    },
    {
      id: "champion",
      name: "Champion League",
      tierIndex: 6,
      arenaId: "abyssal_kingdom",
      opponentSpeciesIds: ["koi_galaxy", "avatar_betta", "cosmic_betta"],
      opponentLevel: 55,
      winsRequired: 4,
      rewardCoins: 6e3,
      rewardGems: 150,
      rewardExp: 2400,
      accentColor: "#f43f5e"
    }
  ];
  var SHOP_ITEMS = [
    {
      id: "item_pellets",
      name: "Pelet Cupang Premium",
      category: "food",
      description: "Memberikan +120 EXP instan untuk cupang aktif.",
      costCoins: 80,
      costGems: 0,
      value: 1,
      accentColor: "#38bdf8"
    },
    {
      id: "item_royal_food",
      name: "Royal Bloodworm",
      category: "food",
      description: "Makanan langka memberikan +420 EXP instan.",
      costCoins: 240,
      costGems: 0,
      value: 1,
      accentColor: "#fb7185"
    },
    {
      id: "item_hp_potion",
      name: "Ocean Vitality Potion",
      category: "potion",
      description: "Memperkuat sisik pelindung (+2 DEF permanen saat dipakai).",
      costCoins: 180,
      costGems: 0,
      value: 1,
      accentColor: "#34d399"
    },
    {
      id: "item_stamina_elixir",
      name: "Aqua Stamina Elixir",
      category: "potion",
      description: "Menambah +4 Stamina & +1 SPD permanen saat dipakai.",
      costCoins: 180,
      costGems: 0,
      value: 1,
      accentColor: "#22d3ee"
    },
    {
      id: "item_upgrade_stone",
      name: "Evolution Pearl Stone",
      category: "upgrade",
      description: "Batu evolusi mutiara untuk meningkatkan ATK/DEF & evolusi cupang.",
      costCoins: 420,
      costGems: 0,
      value: 1,
      accentColor: "#fbbf24"
    },
    {
      id: "item_upgrade_bundle",
      name: "Paket 5 Batu Evolusi",
      category: "upgrade",
      description: "Hemat Gems! Langsung dapat 5 Evolution Pearl Stones.",
      costCoins: 0,
      costGems: 40,
      value: 5,
      accentColor: "#f59e0b"
    },
    // Skins
    {
      id: "skin_azure_aura",
      name: "Aura Samudra Biru",
      category: "skin",
      description: "Cincin aura cyan bercahaya di sekeliling tubuh cupang.",
      costCoins: 600,
      costGems: 0,
      targetId: "azure_aura",
      accentColor: "#22d3ee"
    },
    {
      id: "skin_golden_fins",
      name: "Aura Mahkota Emas",
      category: "skin",
      description: "Aura kerajaan emas berkilauan bagi juara arena.",
      costCoins: 0,
      costGems: 35,
      targetId: "golden_fins",
      accentColor: "#fbbf24"
    },
    {
      id: "skin_sakura_mist",
      name: "Aura Kabut Sakura",
      category: "skin",
      description: "Aura kelopak merah muda bercahaya eksotis.",
      costCoins: 900,
      costGems: 0,
      targetId: "sakura_mist",
      accentColor: "#f472b6"
    },
    {
      id: "skin_void_halo",
      name: "Aura Void Cosmic",
      category: "skin",
      description: "Cincin energi ungu gelap khas penguasa abyss.",
      costCoins: 0,
      costGems: 55,
      targetId: "void_halo",
      accentColor: "#a78bfa"
    },
    // Visual Hit Effects
    {
      id: "fx_ember_burst",
      name: "Efek Serangan Ember Burst",
      category: "effect",
      description: "Percikan bara api emas setiap serangan mendarat.",
      costCoins: 500,
      costGems: 0,
      targetId: "ember_burst",
      accentColor: "#f97316"
    },
    {
      id: "fx_frost_shard",
      name: "Efek Serangan Frost Shard",
      category: "effect",
      description: "Kilatan pecahan kristal es tajam saat menyerang.",
      costCoins: 550,
      costGems: 0,
      targetId: "frost_shard",
      accentColor: "#a5f3fc"
    },
    {
      id: "fx_thunder_arc",
      name: "Efek Serangan Thunder Arc",
      category: "effect",
      description: "Kilatan petir kuning menyengat pada critical hit.",
      costCoins: 0,
      costGems: 30,
      targetId: "thunder_arc",
      accentColor: "#facc15"
    },
    // Arenas
    ...ARENAS.filter((a) => a.unlockCostCoins > 0).map((a) => ({
      id: `arena_${a.id}`,
      name: `Arena: ${a.name}`,
      category: "arena",
      description: a.subtitle,
      costCoins: a.unlockCostCoins,
      costGems: 0,
      targetId: a.id,
      accentColor: a.accentColor
    }))
  ];
  var QUESTS = [
    // Daily
    {
      id: "daily_win_3",
      period: "daily",
      title: "Juara Harian",
      description: "Menangkan 3 pertandingan di arena.",
      metric: "wins",
      target: 3,
      rewardCoins: 280,
      rewardGems: 10,
      rewardExp: 140
    },
    {
      id: "daily_train_2",
      period: "daily",
      title: "Disiplin Latihan",
      description: "Selesaikan 2 sesi Training.",
      metric: "trainings",
      target: 2,
      rewardCoins: 180,
      rewardGems: 6,
      rewardExp: 110
    },
    {
      id: "daily_skill_10",
      period: "daily",
      title: "Master Teknik",
      description: "Gunakan skill khusus sebanyak 10 kali.",
      metric: "skills_used",
      target: 10,
      rewardCoins: 200,
      rewardGems: 8,
      rewardExp: 120
    },
    // Weekly
    {
      id: "weekly_win_10",
      period: "weekly",
      title: "Penakluk Samudra",
      description: "Menangkan 10 pertandingan.",
      metric: "wins",
      target: 10,
      rewardCoins: 900,
      rewardGems: 30,
      rewardExp: 450
    },
    {
      id: "weekly_boss_2",
      period: "weekly",
      title: "Pemburu Boss",
      description: "Kalahkan 2 Boss Arena.",
      metric: "boss_wins",
      target: 2,
      rewardCoins: 850,
      rewardGems: 35,
      rewardExp: 500
    },
    {
      id: "weekly_level_5",
      period: "weekly",
      title: "Latihan Maksimal",
      description: "Naikkan level cupang sebanyak 5 kali.",
      metric: "level_ups",
      target: 5,
      rewardCoins: 650,
      rewardGems: 25,
      rewardExp: 320
    },
    // Achievements
    {
      id: "ach_unlock_3",
      period: "achievement",
      title: "Kolektor Pemula",
      description: "Buka 3 spesies cupang.",
      metric: "unlocks",
      target: 3,
      rewardCoins: 500,
      rewardGems: 25,
      rewardExp: 250
    },
    {
      id: "ach_unlock_8",
      period: "achievement",
      title: "Kurator Samudra",
      description: "Buka 8 spesies cupang.",
      metric: "unlocks",
      target: 8,
      rewardCoins: 1500,
      rewardGems: 65,
      rewardExp: 700
    },
    {
      id: "ach_tourney_3",
      period: "achievement",
      title: "Bintang Turnamen",
      description: "Menangkan 3 laga Tournament.",
      metric: "tournament_wins",
      target: 3,
      rewardCoins: 800,
      rewardGems: 30,
      rewardExp: 400
    },
    {
      id: "ach_boss_5",
      period: "achievement",
      title: "Legenda Abyss",
      description: "Kalahkan 5 Boss.",
      metric: "boss_wins",
      target: 5,
      rewardCoins: 2500,
      rewardGems: 100,
      rewardExp: 1200
    }
  ];
  var EVOLUTION_NAMES = ["Juvenile", "Prime", "Sovereign"];

  // src/game/engine.ts
  var THREE5 = __toESM(require_three(), 1);
  var import_RoomEnvironment = __toESM(require_RoomEnvironment(), 1);

  // src/game/arenas.ts
  var THREE2 = __toESM(require_three(), 1);

  // src/game/textures.ts
  var THREE = __toESM(require_three(), 1);
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = s * 16807 % 2147483647;
      return (s - 1) / 2147483646;
    };
  }
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }
  function createBettaBodyTexture(species, maxAnisotropy) {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const rand = seededRandom(hashString(species.id + "_body_v3"));
    const isKoi = species.finStyle === "koi" || species.id === "koi_galaxy";
    const isGalaxy = species.pattern === "galaxy";
    const isCosmic = species.pattern === "cosmic";
    const isAvatar = species.pattern === "avatar";
    const isDragon = species.pattern === "dragon";
    const isSamurai = species.pattern === "samurai";
    const isCopper = species.pattern === "copper";
    const isNemo = species.pattern === "nemo";
    const isMarble = species.pattern === "marble";
    const isOrchid = species.pattern === "orchid";
    if (isKoi) {
      const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
      baseGrad.addColorStop(0, "#fff7ed");
      baseGrad.addColorStop(0.5, "#f8fafc");
      baseGrad.addColorStop(1, "#e2e8f0");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, size, size);
    } else if (isDragon) {
      const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
      baseGrad.addColorStop(0, species.primaryColor);
      baseGrad.addColorStop(0.28, species.primaryColor);
      baseGrad.addColorStop(0.52, "#f1f5f9");
      baseGrad.addColorStop(0.84, "#cbd5e1");
      baseGrad.addColorStop(1, species.primaryColor);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, size, size);
    } else if (isGalaxy || isAvatar || isCosmic) {
      const baseGrad = ctx.createLinearGradient(0, 0, size, size);
      baseGrad.addColorStop(0, "#070914");
      baseGrad.addColorStop(0.45, species.primaryColor);
      baseGrad.addColorStop(1, "#090d1f");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, size, size);
    } else {
      const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
      baseGrad.addColorStop(0, species.primaryColor);
      baseGrad.addColorStop(0.52, species.secondaryColor);
      baseGrad.addColorStop(1, species.primaryColor);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, size, size);
    }
    if (isKoi) {
      const redPatches = [
        { x: 0.22, y: 0.28, rx: 0.16, ry: 0.19, a: -0.3 },
        { x: 0.56, y: 0.25, rx: 0.2, ry: 0.24, a: 0.25 },
        { x: 0.84, y: 0.45, rx: 0.15, ry: 0.22, a: -0.1 },
        { x: 0.42, y: 0.72, rx: 0.14, ry: 0.16, a: 0.4 },
        { x: 0.14, y: 0.58, rx: 0.09, ry: 0.11, a: 0.1 }
      ];
      for (const p of redPatches) {
        const gx = p.x * size;
        const gy = p.y * size;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(p.a);
        const rg = ctx.createRadialGradient(0, 0, p.rx * size * 0.2, 0, 0, p.rx * size);
        rg.addColorStop(0, "#ef4444");
        rg.addColorStop(0.75, "#dc2626");
        rg.addColorStop(1, "rgba(190, 18, 60, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx * size, p.ry * size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const blackPatches = [
        { x: 0.34, y: 0.42, rx: 0.11, ry: 0.13, a: 0.4 },
        { x: 0.68, y: 0.38, rx: 0.12, ry: 0.15, a: -0.35 },
        { x: 0.49, y: 0.62, rx: 0.09, ry: 0.1, a: 0.15 },
        { x: 0.79, y: 0.66, rx: 0.08, ry: 0.12, a: -0.2 },
        { x: 0.16, y: 0.32, rx: 0.06, ry: 0.07, a: 0.2 },
        { x: 0.9, y: 0.32, rx: 0.07, ry: 0.1, a: -0.1 }
      ];
      for (const p of blackPatches) {
        ctx.save();
        ctx.translate(p.x * size, p.y * size);
        ctx.rotate(p.a);
        ctx.fillStyle = "#090b12";
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx * size, p.ry * size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = "#f8fafc";
        ctx.globalAlpha = 0.68;
        ctx.beginPath();
        ctx.ellipse(
          (0.18 + rand() * 0.7) * size,
          (0.25 + rand() * 0.55) * size,
          14 + rand() * 24,
          10 + rand() * 18,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (isGalaxy) {
        for (let i = 0; i < 120; i++) {
          const sx = rand() * size;
          const sy = size * 0.1 + rand() * size * 0.8;
          const pick = i % 3;
          ctx.fillStyle = pick === 0 ? "#38bdf8" : pick === 1 ? "#22d3ee" : "#c084fc";
          ctx.globalAlpha = 0.45 + rand() * 0.48;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2 + rand() * 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else if (isNemo) {
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 3 === 0 ? "#0f172a" : i % 3 === 1 ? "#fffbeb" : species.primaryColor;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.ellipse(
          size * 0.15 + rand() * size * 0.78,
          size * 0.15 + rand() * size * 0.7,
          24 + rand() * 48,
          18 + rand() * 40,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (isSamurai) {
      ctx.fillStyle = "#070b14";
      ctx.fillRect(0, 0, size, size);
      const maskGrad = ctx.createLinearGradient(0, size * 0.12, size * 0.9, size * 0.65);
      maskGrad.addColorStop(0, "#f1f5f9");
      maskGrad.addColorStop(0.55, "#cbd5e1");
      maskGrad.addColorStop(1, "#64748b");
      ctx.fillStyle = maskGrad;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(size * 0.04, size * 0.12);
      ctx.quadraticCurveTo(size * 0.35, 0, size * 0.86, size * 0.24);
      ctx.quadraticCurveTo(size * 0.96, size * 0.45, size * 0.76, size * 0.56);
      ctx.quadraticCurveTo(size * 0.42, size * 0.52, size * 0.12, size * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (isMarble) {
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 3 === 0 ? species.accentColor : species.secondaryColor;
        ctx.globalAlpha = 0.36 + rand() * 0.32;
        ctx.beginPath();
        ctx.ellipse(
          rand() * size,
          size * 0.16 + rand() * size * 0.7,
          28 + rand() * 64,
          18 + rand() * 42,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (isOrchid) {
      ctx.fillStyle = species.primaryColor;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 18; i++) {
        const gx = size * 0.2 + rand() * size * 0.8;
        const gy = rand() * size;
        const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 44 + rand() * 52);
        rg.addColorStop(0, species.secondaryColor);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(0, 0, size, size);
      }
      ctx.globalAlpha = 1;
    } else if (isCopper) {
      const cg = ctx.createLinearGradient(0, 0, size, size * 0.8);
      cg.addColorStop(0, "#451a03");
      cg.addColorStop(0.28, "#b45309");
      cg.addColorStop(0.55, "#f59e0b");
      cg.addColorStop(0.82, "#0284c7");
      cg.addColorStop(1, "#78350f");
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, size, size);
    } else if (isGalaxy || isAvatar || isCosmic) {
      for (let i = 0; i < 16; i++) {
        const gx = rand() * size;
        const gy = rand() * size;
        const r = 44 + rand() * 88;
        const rg = ctx.createRadialGradient(gx, gy, 4, gx, gy, r);
        rg.addColorStop(0, i % 3 === 0 ? species.accentColor : i % 2 === 0 ? species.secondaryColor : species.iridescenceColor);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.globalAlpha = 0.58;
        ctx.fillRect(0, 0, size, size);
      }
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = i % 4 === 0 ? "#ffffff" : i % 3 === 0 ? species.accentColor : species.iridescenceColor;
        ctx.globalAlpha = 0.5 + rand() * 0.5;
        ctx.beginPath();
        ctx.arc(rand() * size, rand() * size, 1.2 + rand() * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const cols = 22;
    const rows = 15;
    const cw = size / cols;
    const ch = size / rows;
    const headLimitX = size * 0.24;
    for (let c = 0; c <= cols; c++) {
      for (let r = -1; r <= rows; r++) {
        const sx = c * cw;
        const sy = r * ch + (c % 2 === 0 ? ch * 0.5 : 0);
        const isHead = sx < headLimitX;
        const scaleRad = cw * 0.62;
        if (!isHead) {
          const sparkleChance = isGalaxy || isAvatar || isCosmic ? 0.55 : isCopper || isDragon ? 0.65 : 0.34;
          if (rand() < sparkleChance) {
            const sg = ctx.createRadialGradient(sx - 2, sy, 1, sx, sy, scaleRad);
            if (isKoi && isGalaxy) {
              sg.addColorStop(0, iModColor(r + c, ["#38bdf8", "#c084fc", "#22d3ee", "#fbbf24"]));
            } else {
              sg.addColorStop(0, species.iridescenceColor);
            }
            sg.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = sg;
            ctx.globalAlpha = isDragon ? 0.38 : isGalaxy || isCosmic ? 0.5 : isCopper ? 0.42 : 0.22;
            ctx.beginPath();
            ctx.arc(sx, sy, scaleRad, -Math.PI * 0.5, Math.PI * 0.5);
            ctx.closePath();
            ctx.fill();
          }
          ctx.globalAlpha = isDragon || isSamurai ? 0.58 : isKoi ? 0.32 : 0.28;
          ctx.strokeStyle = isDragon || isSamurai ? "rgba(15,23,42,0.75)" : isKoi ? "rgba(15,23,42,0.35)" : "rgba(255,255,255,0.45)";
          ctx.lineWidth = isDragon ? 2.1 : 1.35;
          ctx.beginPath();
          ctx.arc(sx, sy, scaleRad * 0.92, -0.44 * Math.PI, 0.44 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = isDragon ? 0.35 : 0.22;
          ctx.strokeStyle = "rgba(0,0,0,0.65)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sx + 1.8, sy, scaleRad * 0.94, -0.42 * Math.PI, 0.42 * Math.PI);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    const vShade = ctx.createLinearGradient(0, 0, 0, size);
    vShade.addColorStop(0, "rgba(0,0,0,0.34)");
    vShade.addColorStop(0.28, "rgba(255,255,255,0.05)");
    vShade.addColorStop(0.76, "rgba(255,255,255,0.06)");
    vShade.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = vShade;
    ctx.fillRect(0, 0, size, size);
    if (!isSamurai && !isDragon && !isKoi) {
      const hShade = ctx.createLinearGradient(0, 0, size * 0.28, 0);
      hShade.addColorStop(0, "rgba(5,10,22,0.35)");
      hShade.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = hShade;
      ctx.fillRect(0, 0, size * 0.3, size);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.42)";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(size * 0.14, size * 0.5, size * 0.15, -0.36 * Math.PI, 0.38 * Math.PI);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }
  function iModColor(idx, palette) {
    return palette[Math.abs(idx) % palette.length];
  }
  function createBettaScaleBumpTexture(maxAnisotropy) {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#3c3c3c";
    ctx.fillRect(0, 0, size, size);
    const cols = 22;
    const rows = 15;
    const cw = size / cols;
    const ch = size / rows;
    const headLimitX = size * 0.22;
    for (let c = 0; c <= cols; c++) {
      for (let r = -1; r <= rows; r++) {
        const sx = c * cw;
        const sy = r * ch + (c % 2 === 0 ? ch * 0.5 : 0);
        if (sx < headLimitX) continue;
        const rad = cw * 0.64;
        const g = ctx.createRadialGradient(sx - cw * 0.1, sy, 1, sx, sy, rad);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.68, "#b4b4b4");
        g.addColorStop(0.92, "#424242");
        g.addColorStop(1, "#181818");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, -Math.PI * 0.52, Math.PI * 0.52);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.strokeStyle = "#121212";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(size * 0.14, size * 0.5, size * 0.15, -0.36 * Math.PI, 0.38 * Math.PI);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }
  function createBettaScaleMaskTexture(species, maxAnisotropy) {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const rand = seededRandom(hashString(species.id + "_mask"));
    const isGalaxy = species.pattern === "galaxy" || species.pattern === "cosmic" || species.pattern === "avatar";
    const isMetallic = species.pattern === "copper" || species.pattern === "dragon" || species.pattern === "samurai";
    ctx.fillStyle = isMetallic ? "rgb(165, 65, 80)" : isGalaxy ? "rgb(120, 80, 128)" : "rgb(95, 90, 100)";
    ctx.fillRect(0, 0, size, size);
    const cols = 22;
    const rows = 15;
    const cw = size / cols;
    const ch = size / rows;
    for (let c = 0; c <= cols; c++) {
      for (let r = -1; r <= rows; r++) {
        const sx = c * cw;
        const sy = r * ch + (c % 2 === 0 ? ch * 0.5 : 0);
        if (sx < size * 0.2) continue;
        const iridVal = isGalaxy ? Math.floor(150 + rand() * 105) : isMetallic ? Math.floor(185 + rand() * 70) : Math.floor(70 + rand() * 145);
        const roughVal = Math.floor(35 + rand() * 85);
        const seedVal = Math.floor(rand() * 255);
        ctx.fillStyle = `rgb(${iridVal}, ${roughVal}, ${seedVal})`;
        ctx.beginPath();
        ctx.arc(sx, sy, cw * 0.56, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }
  function createBettaFinTexture(species, maxAnisotropy) {
    const w = 512;
    const h = 512;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const rand = seededRandom(hashString(species.id + "_fin_v3"));
    const isKoi = species.finStyle === "koi" || species.id === "koi_galaxy";
    const isGalaxy = species.pattern === "galaxy" || species.pattern === "cosmic" || species.pattern === "avatar";
    const isCrowntail = species.finStyle === "crowntail";
    const isDragon = species.pattern === "dragon";
    const isOrchid = species.pattern === "orchid";
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    if (isKoi) {
      grad.addColorStop(0, "#dc2626");
      grad.addColorStop(0.32, "#f8fafc");
      grad.addColorStop(0.68, "#fb7185");
      grad.addColorStop(0.88, "#e2e8f0");
      grad.addColorStop(1, "rgba(248, 250, 252, 0.85)");
    } else if (isDragon) {
      grad.addColorStop(0, "#f8fafc");
      grad.addColorStop(0.28, species.primaryColor);
      grad.addColorStop(0.75, species.accentColor);
      grad.addColorStop(1, species.iridescenceColor);
    } else {
      grad.addColorStop(0, species.primaryColor);
      grad.addColorStop(0.42, species.secondaryColor);
      grad.addColorStop(0.8, species.accentColor);
      grad.addColorStop(1, species.iridescenceColor);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    if (isKoi) {
      for (let i = 0; i < 12; i++) {
        const col = i % 3 === 0 ? "#dc2626" : i % 3 === 1 ? "#0a0c14" : "#ffffff";
        ctx.fillStyle = col;
        ctx.globalAlpha = col === "#ffffff" ? 0.78 : 0.86;
        ctx.beginPath();
        ctx.ellipse(
          w * 0.14 + rand() * w * 0.65,
          rand() * h,
          28 + rand() * 72,
          18 + rand() * 44,
          (rand() - 0.5) * 0.6,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (isGalaxy || species.pattern === "nemo") {
      for (let i = 0; i < 130; i++) {
        ctx.fillStyle = i % 4 === 0 ? "#ffffff" : i % 2 === 0 ? species.accentColor : species.iridescenceColor;
        ctx.globalAlpha = 0.3 + rand() * 0.55;
        ctx.beginPath();
        ctx.arc(rand() * w * 0.94, rand() * h, 1.8 + rand() * 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (isOrchid || species.pattern === "samurai") {
      const edge = ctx.createLinearGradient(w * 0.6, 0, w, 0);
      edge.addColorStop(0, "rgba(0,0,0,0)");
      edge.addColorStop(1, "rgba(2,6,23,0.62)");
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = species.iridescenceColor;
    ctx.lineWidth = 2;
    for (let i = 1; i <= 5; i++) {
      const rx = i / 5.5 * w;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      for (let y = 0; y <= h; y += 24) {
        ctx.lineTo(rx + Math.sin(y / h * Math.PI * 10) * 8, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const rayCount = isCrowntail ? 11 : species.finStyle === "plakat" ? 22 : species.finStyle === "halfmoon" || species.finStyle === "cosmic" ? 32 : 26;
    for (let i = 0; i < rayCount; i++) {
      const yBase = (i + 0.5) / rayCount * h;
      ctx.strokeStyle = "rgba(0,0,0,0.28)";
      ctx.lineWidth = isCrowntail ? 5.5 : 3.2;
      ctx.beginPath();
      ctx.moveTo(0, yBase + 3);
      ctx.lineTo(w, yBase + 3);
      ctx.stroke();
      ctx.strokeStyle = isCrowntail ? "rgba(255,255,255,0.85)" : isKoi ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.45)";
      ctx.lineWidth = isCrowntail ? 7.2 : species.finStyle === "halfmoon" ? 2.6 : 3.4;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.lineTo(w, yBase);
      ctx.stroke();
      if (!isCrowntail) {
        const spread = h / rayCount * 0.24;
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(w * 0.42, yBase);
        ctx.quadraticCurveTo(w * 0.68, yBase + spread * 0.5, w, yBase + spread);
        ctx.moveTo(w * 0.42, yBase);
        ctx.quadraticCurveTo(w * 0.68, yBase - spread * 0.5, w, yBase - spread);
        ctx.stroke();
      } else {
        ctx.strokeStyle = species.accentColor;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(w * 0.45, yBase);
        ctx.lineTo(w, yBase);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }
  function createBettaFinAlphaTexture(species, maxAnisotropy) {
    const w = 512;
    const h = 512;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const isCrowntail = species.finStyle === "crowntail";
    const isPlakat = species.finStyle === "plakat" || species.finStyle === "giant";
    const g = ctx.createLinearGradient(0, 0, w, 0);
    if (isPlakat) {
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.75, "#e8e8e8");
      g.addColorStop(0.95, "#b8b8b8");
      g.addColorStop(1, "#787878");
    } else if (isCrowntail) {
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.45, "#f0f0f0");
      g.addColorStop(0.66, "#bcbcbc");
      g.addColorStop(1, "#080808");
    } else {
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.55, "#dcdcdc");
      g.addColorStop(0.84, "#9a9a9a");
      g.addColorStop(1, "#4c4c4c");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rayCount = isCrowntail ? 11 : species.finStyle === "halfmoon" || species.finStyle === "cosmic" ? 32 : 24;
    for (let i = 0; i < rayCount; i++) {
      const yBase = (i + 0.5) / rayCount * h;
      if (isCrowntail) {
        const nextY = (i + 1.5) / rayCount * h;
        const midY = (yBase + nextY) * 0.5;
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.moveTo(w, yBase + 4);
        ctx.quadraticCurveTo(w * 0.42, midY, w, nextY - 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(0, yBase);
        ctx.lineTo(w, yBase);
        ctx.stroke();
      } else {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, yBase);
        ctx.lineTo(w * 0.99, yBase);
        ctx.stroke();
        const trough = ctx.createLinearGradient(w * 0.35, 0, w, 0);
        trough.addColorStop(0, "rgba(0,0,0,0)");
        trough.addColorStop(1, "rgba(0,0,0,0.32)");
        ctx.fillStyle = trough;
        ctx.fillRect(w * 0.35, yBase + h / (rayCount * 2.8), w * 0.65, h / (rayCount * 3.4));
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }
  function createBettaEyeTexture(species) {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, size, size);
    const irisGrad = ctx.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.44);
    irisGrad.addColorStop(0, "#02040a");
    irisGrad.addColorStop(0.55, species.eyeColor);
    irisGrad.addColorStop(0.82, species.accentColor);
    irisGrad.addColorStop(1, "#090d16");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * size * 0.24, cy + Math.sin(a) * size * 0.24);
      ctx.lineTo(cx + Math.cos(a) * size * 0.4, cy + Math.sin(a) * size * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = "#020308";
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  function createArenaFloorTexture(arena, maxAnisotropy) {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const rand = seededRandom(hashString(arena.id));
    const rad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
    rad.addColorStop(0, arena.floorPrimary);
    rad.addColorStop(0.75, arena.floorSecondary);
    rad.addColorStop(1, arena.fogColor);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 1 + rand() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = arena.accentColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.29, 0, Math.PI * 2);
    ctx.stroke();
    if (arena.id === "ancient_temple" || arena.id === "abyssal_kingdom") {
      ctx.globalAlpha = 0.22;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(size / 2 + Math.cos(a) * size * 0.08, size / 2 + Math.sin(a) * size * 0.08);
        ctx.lineTo(size / 2 + Math.cos(a) * size * 0.34, size / 2 + Math.sin(a) * size * 0.34);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.09;
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 24; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 18 + rand() * 32, 10 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }
  function createContactShadowTexture() {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(0, 8, 20, 0.55)");
    grad.addColorStop(0.55, "rgba(0, 8, 20, 0.22)");
    grad.addColorStop(1, "rgba(0, 8, 20, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function createGlowSpriteTexture() {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(200,245,255,0.65)");
    grad.addColorStop(1, "rgba(100,210,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // src/game/arenas.ts
  var _dummy = new THREE2.Object3D();
  function buildUnderwaterArena(arena, maxAnisotropy, quality) {
    const group = new THREE2.Group();
    const disposables = [];
    const floorGeo = new THREE2.CircleGeometry(46, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorTex = createArenaFloorTexture(arena, maxAnisotropy);
    const floorMat = new THREE2.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: arena.id === "ancient_temple" || arena.id === "abyssal_kingdom" ? 0.25 : 0.05
    });
    const floorMesh = new THREE2.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -2.4;
    floorMesh.receiveShadow = true;
    group.add(floorMesh);
    disposables.push(floorGeo, floorTex, floorMat);
    const ringGeo = new THREE2.TorusGeometry(8.6, 0.22, 10, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE2.MeshStandardMaterial({
      color: arena.accentColor,
      roughness: 0.35,
      metalness: 0.72,
      emissive: new THREE2.Color(arena.accentColor),
      emissiveIntensity: 0.28
    });
    const ringMesh = new THREE2.Mesh(ringGeo, ringMat);
    ringMesh.position.y = -2.35;
    group.add(ringMesh);
    disposables.push(ringGeo, ringMat);
    const skyGeo = new THREE2.SphereGeometry(52, 24, 16);
    const skyCanvas = document.createElement("canvas");
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext("2d");
    const sg = sctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, arena.skyTop);
    sg.addColorStop(0.55, arena.fogColor);
    sg.addColorStop(1, arena.skyBottom);
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 32, 256);
    const skyTex = new THREE2.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE2.SRGBColorSpace;
    const skyMat = new THREE2.MeshBasicMaterial({ map: skyTex, side: THREE2.BackSide, fog: false });
    const skyMesh = new THREE2.Mesh(skyGeo, skyMat);
    group.add(skyMesh);
    disposables.push(skyGeo, skyTex, skyMat);
    const rockMat = new THREE2.MeshStandardMaterial({
      color: arena.floorSecondary,
      roughness: 0.9,
      metalness: 0.1
    });
    disposables.push(rockMat);
    const rockGeo = new THREE2.DodecahedronGeometry(1.5, 0);
    disposables.push(rockGeo);
    const rockCount = quality === "low" ? 12 : 20;
    for (let i = 0; i < rockCount; i++) {
      const a = i / rockCount * Math.PI * 2 + i % 2 * 0.12;
      const dist = 10.5 + i % 3 * 3.8;
      const rock = new THREE2.Mesh(rockGeo, rockMat);
      const sx = 0.8 + i * 37 % 100 / 70;
      const sy = 0.7 + i * 53 % 100 / 55;
      rock.scale.set(sx, sy, sx * 0.9);
      rock.position.set(Math.cos(a) * dist, -2.2 + sy * 0.4, Math.sin(a) * dist);
      rock.rotation.set(i * 0.4, a, i * 0.2);
      rock.receiveShadow = true;
      group.add(rock);
    }
    const causticLights = [];
    if (arena.id === "coral_arena") {
      const coralColors = ["#fb7185", "#f472b6", "#fb923c", "#38bdf8", "#c084fc"];
      const branchGeo = new THREE2.CylinderGeometry(0.18, 0.36, 2.8, 7);
      disposables.push(branchGeo);
      const coralMats = coralColors.map((c) => {
        const m = new THREE2.MeshStandardMaterial({
          color: c,
          roughness: 0.65,
          metalness: 0.08,
          emissive: new THREE2.Color(c),
          emissiveIntensity: 0.12
        });
        disposables.push(m);
        return m;
      });
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        const dist = 10.2 + i % 3 * 1.9;
        const cluster = new THREE2.Group();
        cluster.position.set(Math.cos(a) * dist, -2.3, Math.sin(a) * dist);
        for (let b = 0; b < 3; b++) {
          const limb = new THREE2.Mesh(branchGeo, coralMats[(i + b) % coralMats.length]);
          limb.position.set((b - 1) * 0.42, 0.9 + b * 0.22, b % 2 * 0.28);
          limb.rotation.set((b - 1) * 0.25, b * 1.1, (b - 1) * 0.28);
          limb.scale.setScalar(0.75 + (i + b) % 4 * 0.2);
          cluster.add(limb);
        }
        group.add(cluster);
      }
    } else if (arena.id === "crystal_cave") {
      const crystalGeo = new THREE2.ConeGeometry(0.7, 4.4, 6);
      const crystalMat = new THREE2.MeshPhysicalMaterial({
        color: "#38bdf8",
        roughness: 0.12,
        metalness: 0.15,
        emissive: new THREE2.Color("#0284c7"),
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.88,
        clearcoat: 1
      });
      const purpleMat = crystalMat.clone();
      purpleMat.color.set("#a78bfa");
      purpleMat.emissive.set("#6d28d9");
      disposables.push(crystalGeo, crystalMat, purpleMat);
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * Math.PI * 2;
        const dist = 10.8 + i % 2 * 2.8;
        const sp = new THREE2.Mesh(crystalGeo, i % 3 === 0 ? purpleMat : crystalMat);
        sp.position.set(Math.cos(a) * dist, -0.5, Math.sin(a) * dist);
        sp.rotation.set((i % 2 === 0 ? 1 : -1) * 0.18, a, Math.sin(i) * 0.2);
        sp.scale.set(0.8 + i % 3 * 0.35, 0.9 + i % 4 * 0.45, 0.8 + i % 3 * 0.35);
        group.add(sp);
      }
    } else if (arena.id === "deep_ocean") {
      const stalkGeo = new THREE2.CylinderGeometry(0.08, 0.16, 6.2, 6);
      const bulbGeo = new THREE2.SphereGeometry(0.32, 10, 10);
      const stalkMat = new THREE2.MeshStandardMaterial({ color: "#0f766e", roughness: 0.8 });
      const bulbMat = new THREE2.MeshBasicMaterial({ color: "#2dd4bf" });
      disposables.push(stalkGeo, bulbGeo, stalkMat, bulbMat);
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * Math.PI * 2;
        const dist = 10.4 + i % 3 * 2.5;
        const kelp = new THREE2.Group();
        kelp.position.set(Math.cos(a) * dist, -2.3, Math.sin(a) * dist);
        const st = new THREE2.Mesh(stalkGeo, stalkMat);
        st.position.y = 3;
        st.rotation.z = Math.sin(i) * 0.15;
        const bl = new THREE2.Mesh(bulbGeo, bulbMat);
        bl.position.set(Math.sin(i) * -0.45, 6.1, 0);
        kelp.add(st, bl);
        group.add(kelp);
      }
    } else if (arena.id === "ancient_temple") {
      const colGeo = new THREE2.CylinderGeometry(0.65, 0.78, 7.6, 12);
      const capGeo = new THREE2.BoxGeometry(1.9, 0.55, 1.9);
      const stoneMat = new THREE2.MeshStandardMaterial({ color: "#335c67", roughness: 0.65, metalness: 0.25 });
      const goldMat = new THREE2.MeshStandardMaterial({
        color: "#fbbf24",
        roughness: 0.24,
        metalness: 0.9,
        emissive: new THREE2.Color("#b45309"),
        emissiveIntensity: 0.28
      });
      disposables.push(colGeo, capGeo, stoneMat, goldMat);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2;
        const dist = 11.4;
        const pillar = new THREE2.Group();
        pillar.position.set(Math.cos(a) * dist, -2.3, Math.sin(a) * dist);
        const col = new THREE2.Mesh(colGeo, stoneMat);
        col.position.y = 3.8;
        const cap = new THREE2.Mesh(capGeo, goldMat);
        cap.position.y = 7.7;
        const base = new THREE2.Mesh(capGeo, goldMat);
        base.position.y = 0.28;
        pillar.add(base, col, cap);
        group.add(pillar);
      }
    } else {
      const spireGeo = new THREE2.CylinderGeometry(0.25, 1.15, 9.5, 6);
      const runeGeo = new THREE2.TorusGeometry(0.78, 0.08, 8, 24);
      const basaltMat = new THREE2.MeshStandardMaterial({ color: "#1e1b4b", roughness: 0.55, metalness: 0.4 });
      const runeMat = new THREE2.MeshBasicMaterial({ color: "#f59e0b" });
      disposables.push(spireGeo, runeGeo, basaltMat, runeMat);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const dist = 11.8 + i % 2 * 2.2;
        const sp = new THREE2.Mesh(spireGeo, basaltMat);
        sp.position.set(Math.cos(a) * dist, 2.1, Math.sin(a) * dist);
        const rn = new THREE2.Mesh(runeGeo, runeMat);
        rn.position.set(Math.cos(a) * dist, 1.2 + i % 3 * 1.4, Math.sin(a) * dist);
        rn.rotation.x = Math.PI / 2;
        group.add(sp, rn);
      }
    }
    const lightA = new THREE2.PointLight(arena.accentColor, 2.8, 28, 1.6);
    lightA.position.set(-7, 4, -5);
    const lightB = new THREE2.PointLight(arena.rimLightColor, 2.4, 28, 1.6);
    lightB.position.set(7, 3.5, 5);
    group.add(lightA, lightB);
    causticLights.push(lightA, lightB);
    const godRays = new THREE2.Group();
    const rayGeo = new THREE2.ConeGeometry(2.8, 22, 16, 1, true);
    const rayMat = new THREE2.MeshBasicMaterial({
      color: arena.skyTop,
      transparent: true,
      opacity: 0.055,
      side: THREE2.DoubleSide,
      depthWrite: false,
      blending: THREE2.AdditiveBlending
    });
    disposables.push(rayGeo, rayMat);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.3;
      const rad = 5.5 + i % 2 * 3.8;
      const ray = new THREE2.Mesh(rayGeo, rayMat);
      ray.position.set(Math.cos(a) * rad, 9.5, Math.sin(a) * rad);
      ray.rotation.z = -0.18 + Math.sin(a) * 0.14;
      ray.rotation.x = Math.cos(a) * 0.12;
      godRays.add(ray);
    }
    group.add(godRays);
    const plants = [];
    const plantGeo = new THREE2.PlaneGeometry(0.46, 3.8, 1, 5);
    plantGeo.translate(0, 1.9, 0);
    const plantColor = arena.id === "abyssal_kingdom" ? "#4338ca" : arena.id === "crystal_cave" ? "#0284c7" : "#10b981";
    const plantMat = new THREE2.MeshStandardMaterial({
      color: plantColor,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE2.DoubleSide,
      emissive: new THREE2.Color(plantColor),
      emissiveIntensity: arena.id === "deep_ocean" ? 0.35 : 0.08
    });
    disposables.push(plantGeo, plantMat);
    const plantCount = quality === "low" ? 14 : 24;
    for (let i = 0; i < plantCount; i++) {
      const angle = i / plantCount * Math.PI * 2 + (i % 3 - 1) * 0.08;
      const rad = 9.4 + i % 3 * 1.4;
      const blade = new THREE2.Mesh(plantGeo, plantMat);
      const scaleY = 0.7 + i * 29 % 100 / 100 * 0.9;
      blade.position.set(Math.cos(angle) * rad, -2.35, Math.sin(angle) * rad);
      blade.scale.set(0.85 + i % 2 * 0.35, scaleY, 1);
      const baseZ = (i % 3 - 1) * 0.12;
      blade.rotation.set(0, -angle + Math.PI * 0.5, baseZ);
      group.add(blade);
      plants.push({ mesh: blade, phase: i * 0.75, baseZRot: baseZ });
    }
    const bubbleCount = quality === "low" ? 35 : quality === "medium" ? 65 : 100;
    const bubbleGeo = new THREE2.SphereGeometry(0.14, 10, 8);
    const bubbleMat = new THREE2.MeshPhysicalMaterial({
      color: "#e0f2fe",
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.1,
      iridescence: 1,
      depthWrite: false
    });
    const bubbles = new THREE2.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
    bubbles.frustumCulled = false;
    const bubbleMeta = [];
    for (let i = 0; i < bubbleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 2.5 + Math.random() * 14;
      const m = {
        x: Math.cos(angle) * rad,
        y: -2.2 + Math.random() * 12,
        z: Math.sin(angle) * rad,
        speed: 0.55 + Math.random() * 1.15,
        scale: 0.45 + Math.random() * 1.15,
        phase: Math.random() * Math.PI * 2
      };
      bubbleMeta.push(m);
      _dummy.position.set(m.x, m.y, m.z);
      _dummy.scale.setScalar(m.scale);
      _dummy.updateMatrix();
      bubbles.setMatrixAt(i, _dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    group.add(bubbles);
    disposables.push(bubbleGeo, bubbleMat);
    const planktonCount = quality === "low" ? 70 : quality === "medium" ? 140 : 220;
    const pPos = new Float32Array(planktonCount * 3);
    for (let i = 0; i < planktonCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 32;
      pPos[i * 3 + 1] = -2 + Math.random() * 14;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const pGeo = new THREE2.BufferGeometry();
    pGeo.setAttribute("position", new THREE2.BufferAttribute(pPos, 3));
    const spriteTex = createGlowSpriteTexture();
    const pMat = new THREE2.PointsMaterial({
      size: 0.24,
      map: spriteTex,
      color: arena.accentColor,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE2.AdditiveBlending
    });
    const plankton = new THREE2.Points(pGeo, pMat);
    group.add(plankton);
    disposables.push(pGeo, spriteTex, pMat);
    return { group, bubbles, bubbleMeta, plants, plankton, godRays, causticLights, disposables };
  }
  function updateUnderwaterArena(built, dt, elapsed, particlesEnabled) {
    built.bubbles.visible = particlesEnabled;
    built.plankton.visible = particlesEnabled;
    for (let i = 0; i < built.plants.length; i++) {
      const pl = built.plants[i];
      pl.mesh.rotation.z = pl.baseZRot + Math.sin(elapsed * 1.15 + pl.phase) * 0.14;
    }
    if (particlesEnabled) {
      for (let i = 0; i < built.bubbleMeta.length; i++) {
        const b = built.bubbleMeta[i];
        b.y += b.speed * dt;
        if (b.y > 10.5) {
          b.y = -2.2;
        }
        _dummy.position.set(
          b.x + Math.sin(elapsed * 1.4 + b.phase) * 0.28,
          b.y,
          b.z + Math.cos(elapsed * 1.2 + b.phase) * 0.28
        );
        _dummy.scale.setScalar(b.scale);
        _dummy.updateMatrix();
        built.bubbles.setMatrixAt(i, _dummy.matrix);
      }
      built.bubbles.instanceMatrix.needsUpdate = true;
      built.plankton.rotation.y = elapsed * 0.03;
      built.plankton.position.y = Math.sin(elapsed * 0.5) * 0.35;
    }
    built.godRays.rotation.y = Math.sin(elapsed * 0.14) * 0.12;
    if (built.causticLights.length >= 2) {
      built.causticLights[0].position.x = -7 + Math.sin(elapsed * 0.7) * 2.5;
      built.causticLights[1].position.z = 5 + Math.cos(elapsed * 0.6) * 2.5;
    }
  }
  function disposeUnderwaterArena(built) {
    built.disposables.forEach((d) => d.dispose());
  }

  // src/game/bettaModel.ts
  var THREE3 = __toESM(require_three(), 1);
  function getAnatomyProfile(style) {
    let lenScale = 1;
    let depthScale = 1;
    let widthScale = 1;
    let peduncleHeight = 0.16;
    switch (style) {
      case "plakat":
        lenScale = 0.94;
        depthScale = 1.15;
        widthScale = 1.22;
        peduncleHeight = 0.19;
        break;
      case "giant":
        lenScale = 1.08;
        depthScale = 1.26;
        widthScale = 1.32;
        peduncleHeight = 0.22;
        break;
      case "koi":
        lenScale = 0.98;
        depthScale = 1.14;
        widthScale = 1.18;
        peduncleHeight = 0.185;
        break;
      case "dragon":
        lenScale = 1.02;
        depthScale = 1.12;
        widthScale = 1.16;
        peduncleHeight = 0.185;
        break;
      case "crowntail":
        lenScale = 1.02;
        depthScale = 1;
        widthScale = 0.98;
        peduncleHeight = 0.155;
        break;
      case "veiltail":
        lenScale = 1.04;
        depthScale = 0.96;
        widthScale = 0.94;
        peduncleHeight = 0.145;
        break;
      case "cosmic":
        lenScale = 1.06;
        depthScale = 1.1;
        widthScale = 1.08;
        peduncleHeight = 0.17;
        break;
      case "halfmoon":
      default:
        lenScale = 1.02;
        depthScale = 1.06;
        widthScale = 1.04;
        peduncleHeight = 0.165;
        break;
    }
    const snoutX = 1.02 * lenScale;
    const tailX = -1 * lenScale;
    const totalLen = snoutX - tailX;
    const dorsalAtT = (t) => {
      if (t < 0.04) return (0.04 + t * 2.2) * depthScale;
      if (t < 0.24) {
        const k2 = (t - 0.04) / 0.2;
        return (0.128 + Math.sin(k2 * Math.PI * 0.5) * 0.215) * depthScale;
      }
      if (t < 0.55) {
        const k2 = (t - 0.24) / 0.31;
        return (0.343 + Math.sin(k2 * Math.PI * 0.85) * 0.068) * depthScale;
      }
      const k = (t - 0.55) / 0.45;
      return THREE3.MathUtils.lerp(0.373 * depthScale, peduncleHeight, Math.pow(k, 1.15));
    };
    const ventralAtT = (t) => {
      if (t < 0.04) return (0.01 - t * 1.8) * depthScale;
      if (t < 0.28) {
        const k2 = (t - 0.04) / 0.24;
        return (-0.062 - Math.sin(k2 * Math.PI * 0.5) * 0.31) * depthScale;
      }
      if (t < 0.52) {
        const k2 = (t - 0.28) / 0.24;
        return (-0.372 - Math.sin(k2 * Math.PI) * 0.032) * depthScale;
      }
      const k = (t - 0.52) / 0.48;
      return THREE3.MathUtils.lerp(-0.372 * depthScale, -peduncleHeight * 0.92, Math.pow(k, 1.12));
    };
    const halfWidthAtT = (t) => {
      if (t < 0.03) return 0.02 + t * 2.4;
      if (t < 0.28) {
        const k2 = (t - 0.03) / 0.25;
        return (0.092 + Math.sin(k2 * Math.PI * 0.5) * 0.145) * widthScale;
      }
      if (t < 0.48) {
        const k2 = (t - 0.28) / 0.2;
        return (0.237 + Math.sin(k2 * Math.PI) * 0.016) * widthScale;
      }
      const k = (t - 0.48) / 0.52;
      return THREE3.MathUtils.lerp(0.237 * widthScale, 0.042 * widthScale, Math.pow(k, 1.08));
    };
    const toT = (x) => THREE3.MathUtils.clamp((snoutX - x) / totalLen, 0, 1);
    return {
      lenScale,
      depthScale,
      widthScale,
      peduncleHeight,
      snoutX,
      tailX,
      dorsalYAt: (x) => dorsalAtT(toT(x)),
      ventralYAt: (x) => ventralAtT(toT(x)),
      halfWidthAt: (x) => halfWidthAtT(toT(x))
    };
  }
  function buildBettaTorsoGeometry(profile, disposables) {
    const segX = 28;
    const segRing = 24;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segX; i++) {
      const t = i / segX;
      const x = THREE3.MathUtils.lerp(profile.snoutX, profile.tailX, t);
      const yTop = profile.dorsalYAt(x);
      const yBot = profile.ventralYAt(x);
      const yMid = (yTop + yBot) * 0.5;
      const halfH = Math.max(0.015, (yTop - yBot) * 0.5);
      const halfW = profile.halfWidthAt(x);
      const capScale = i === 0 ? 0.12 : i === segX ? 0.86 : 1;
      for (let j = 0; j <= segRing; j++) {
        const theta = j / segRing * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const ridgeNarrow = cosT > 0 ? 1 - 0.24 * Math.pow(cosT, 2) : 1 - 0.08 * Math.pow(-cosT, 2);
        const vy = yMid + cosT * halfH * capScale;
        const vz = sinT * halfW * ridgeNarrow * capScale;
        const cheek = Math.exp(-Math.pow((t - 0.24) / 0.065, 2)) * Math.abs(sinT) * 0.018 * profile.widthScale;
        positions.push(x, vy, vz + Math.sign(sinT) * cheek);
        const vCoord = 0.5 + 0.5 * cosT;
        uvs.push(t, vCoord);
      }
    }
    const stride = segRing + 1;
    for (let i = 0; i < segX; i++) {
      for (let j = 0; j < segRing; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = (i + 1) * stride + j;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE3.BufferGeometry();
    geo.setAttribute("position", new THREE3.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE3.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    disposables.push(geo);
    const normals = geo.attributes.normal.array;
    return {
      geo,
      basePositions: new Float32Array(positions),
      baseNormals: new Float32Array(normals)
    };
  }
  function buildFanFinGeometry(style, kind, profile, disposables) {
    const segR = kind === "caudal" ? 20 : kind === "dorsal" || kind === "anal" ? 12 : kind === "ventral" ? 10 : 8;
    const segA = kind === "caudal" ? 32 : kind === "dorsal" ? 20 : kind === "anal" ? 22 : kind === "ventral" ? 6 : 10;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segA; i++) {
      const v = i / segA;
      for (let j = 0; j <= segR; j++) {
        const u = j / segR;
        let x = 0;
        let y = 0;
        let z = 0;
        if (kind === "caudal") {
          if (style === "halfmoon") {
            const angle = (v - 0.5) * Math.PI * 0.99;
            const radius = 1.88;
            const ruffle = Math.sin(v * Math.PI * 22) * 0.042 * u * u;
            const rayRidge = Math.sin(v * Math.PI * 30) * 0.022 * u;
            const r = u * radius * (0.97 + 0.03 * Math.cos(angle * 2));
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r + (v - 0.5) * 0.06 * (1 - u);
            z = ruffle + rayRidge;
          } else if (style === "crowntail") {
            const spread = 1.38;
            const angle = (v - 0.5) * 2 * spread;
            const rayCount = 11;
            const rayWave = Math.abs(Math.sin(v * Math.PI * rayCount));
            const spikeMask = Math.pow(rayWave, 2.8);
            const baseLen = 1.36;
            const spineExtra = 0.64 * spikeMask;
            const outerFactor = Math.max(0, (u - 0.54) / 0.46);
            const scalloped = 1 - (1 - spikeMask) * 0.28 * outerFactor;
            const r = u * (baseLen + spineExtra * outerFactor) * scalloped;
            const ribRelief = spikeMask * 0.042 * (0.25 + 0.75 * u);
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r;
            z = ribRelief + Math.sin(v * Math.PI * 8) * 0.02 * u;
          } else if (style === "plakat") {
            const angle = (v - 0.5) * Math.PI * 0.88;
            const radius = 0.94 * profile.lenScale;
            const r = u * radius * (0.92 + 0.08 * Math.cos(angle * 1.2));
            const rayRidge = Math.sin(v * Math.PI * 22) * 0.015 * u;
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r;
            z = rayRidge;
          } else if (style === "veiltail") {
            const angle = (v - 0.5) * 1.72;
            const maxLen = 2.18 * (0.86 + 0.22 * (1 - v));
            const droop = -0.92 * u * u * (0.65 + 0.35 * (1 - v));
            const r = u * maxLen * (0.88 + 0.12 * Math.cos(angle * 0.8));
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r + droop;
            z = Math.sin(v * Math.PI * 10) * 0.065 * u * u;
          } else if (style === "giant") {
            const angle = (v - 0.5) * Math.PI * 0.92;
            const radius = 1.48 * profile.lenScale;
            const r = u * radius * (0.94 + 0.06 * Math.cos(angle * 1.3));
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r;
            z = Math.sin(v * Math.PI * 18) * 0.028 * u;
          } else if (style === "dragon") {
            const angle = (v - 0.5) * Math.PI * 0.94;
            const scallop = Math.abs(Math.sin(v * Math.PI * 14)) * 0.09 * Math.max(0, (u - 0.72) / 0.28);
            const r = u * (1.62 + scallop);
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r;
            z = Math.sin(v * Math.PI * 16) * 0.032 * u;
          } else if (style === "koi") {
            const angle = (v - 0.5) * Math.PI * 0.94;
            const r = u * 1.44 * (0.94 + 0.06 * Math.cos(angle * 1.15));
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r;
            z = Math.sin(v * Math.PI * 14) * 0.03 * u;
          } else {
            const angle = (v - 0.5) * Math.PI * 1.04;
            const filament = Math.pow(Math.abs(Math.sin(v * Math.PI * 12)), 3.2) * 0.28 * Math.max(0, (u - 0.7) / 0.3);
            const r = u * (2.15 + filament);
            const pleat = Math.sin(v * Math.PI * 18) * 0.14 * Math.pow(u, 1.4);
            x = -Math.cos(angle) * r;
            y = Math.sin(angle) * r;
            z = pleat;
          }
        } else if (kind === "dorsal") {
          const xStart = 0.24 * profile.lenScale;
          const xEnd = -0.82 * profile.lenScale;
          const bx = THREE3.MathUtils.lerp(xStart, xEnd, v);
          const by = profile.dorsalYAt(bx) - 0.03;
          const lenScale = style === "plakat" ? 0.58 : style === "giant" ? 0.76 : style === "koi" ? 0.82 : style === "crowntail" ? 1.06 : style === "cosmic" ? 1.32 : style === "halfmoon" ? 1.16 : 1.04;
          const arch = Math.sin(v * Math.PI * 0.92 + 0.14);
          const spike = style === "crowntail" ? Math.pow(Math.abs(Math.sin(v * Math.PI * 9)), 2.6) * 0.34 * u : style === "cosmic" ? Math.sin(v * Math.PI * 14) * 0.08 * u : 0;
          const scallopRetract = style === "crowntail" ? 1 - (1 - Math.pow(Math.abs(Math.sin(v * Math.PI * 9)), 2.4)) * 0.2 * Math.max(0, (u - 0.58) / 0.42) : 1;
          const height = (0.62 + arch * 0.52) * lenScale * scallopRetract + spike;
          const sweepBack = -u * (0.28 + v * (style === "halfmoon" || style === "cosmic" ? 0.62 : 0.46)) * lenScale;
          x = bx + sweepBack;
          y = by + u * height;
          z = (style === "cosmic" ? Math.sin(v * Math.PI * 12) * 0.065 : Math.sin(v * Math.PI * 6) * 0.024) * u;
        } else if (kind === "anal") {
          const xStart = 0.18 * profile.lenScale;
          const xEnd = -0.84 * profile.lenScale;
          const bx = THREE3.MathUtils.lerp(xStart, xEnd, v);
          const by = profile.ventralYAt(bx) + 0.03;
          const lenScale = style === "plakat" ? 0.56 : style === "giant" ? 0.78 : style === "koi" ? 0.84 : style === "veiltail" ? 1.24 : style === "cosmic" ? 1.3 : style === "halfmoon" ? 1.14 : 1.02;
          const rearDrop = 0.58 + Math.pow(v, 0.75) * 0.62;
          const spike = style === "crowntail" ? Math.pow(Math.abs(Math.sin(v * Math.PI * 10)), 2.6) * 0.34 * u : 0;
          const scallopRetract = style === "crowntail" ? 1 - (1 - Math.pow(Math.abs(Math.sin(v * Math.PI * 10)), 2.4)) * 0.2 * Math.max(0, (u - 0.58) / 0.42) : 1;
          const depth = rearDrop * lenScale * scallopRetract + spike;
          const sweepBack = -u * (0.2 + v * 0.52) * lenScale;
          x = bx + sweepBack;
          y = by - u * depth;
          z = (style === "cosmic" ? Math.sin(v * Math.PI * 12) * 0.065 : Math.sin(v * Math.PI * 6) * 0.024) * u;
        } else if (kind === "ventral") {
          const ribbonLen = style === "plakat" ? 0.62 : style === "giant" ? 0.78 : style === "cosmic" ? 1.18 : 0.96;
          const width = 0.22 * (1 - Math.pow(u, 0.85) * 0.88);
          x = (v - 0.5) * width - u * 0.46;
          y = -u * ribbonLen;
          z = Math.sin(u * Math.PI) * 0.03;
        } else {
          const pecLen = style === "giant" ? 0.76 : style === "plakat" ? 0.6 : 0.68;
          const angle = (v - 0.5) * 1.48;
          const r = u * pecLen * (0.78 + 0.22 * Math.sin(v * Math.PI));
          x = -Math.cos(angle) * r;
          y = Math.sin(angle) * r - u * 0.08;
          z = Math.sin(v * Math.PI) * 0.055 * u;
        }
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
    const stride = segR + 1;
    for (let i = 0; i < segA; i++) {
      for (let j = 0; j < segR; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = (i + 1) * stride + j;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE3.BufferGeometry();
    geo.setAttribute("position", new THREE3.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE3.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    disposables.push(geo);
    return { geo, basePositions: new Float32Array(positions) };
  }
  function applyBodyScaleShader(mat, species, scaleMask) {
    const isGalaxy = species.pattern === "galaxy" || species.pattern === "cosmic" || species.pattern === "avatar";
    const isMetallic = species.pattern === "copper" || species.pattern === "dragon" || species.pattern === "samurai";
    const iridColor = new THREE3.Color(species.iridescenceColor);
    const accentColor = new THREE3.Color(species.accentColor);
    const shimmerAmt = isGalaxy ? 1.15 : isMetallic ? 0.92 : species.rarity === "MYTHICAL" ? 1 : 0.48;
    mat.customProgramCacheKey = () => `betta_body_shader_v3_${species.pattern}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uIridColor = { value: iridColor };
      shader.uniforms.uAccentColor = { value: accentColor };
      shader.uniforms.uScaleMask = { value: scaleMask };
      shader.uniforms.uShimmer = { value: shimmerAmt };
      shader.uniforms.uIsGalaxy = { value: isGalaxy ? 1 : 0 };
      mat.userData.shader = shader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>
        varying vec2 vScaleUv;
        varying vec3 vBettaWorldPos;
        varying vec3 vBettaWorldNorm;`
      ).replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vScaleUv = uv;
        vec4 bwp = modelMatrix * vec4(transformed, 1.0);
        vBettaWorldPos = bwp.xyz;
        vBettaWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        uniform vec3 uIridColor;
        uniform vec3 uAccentColor;
        uniform sampler2D uScaleMask;
        uniform float uShimmer;
        uniform float uIsGalaxy;
        varying vec2 vScaleUv;
        varying vec3 vBettaWorldPos;
        varying vec3 vBettaWorldNorm;`
      ).replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 sMask = texture2D(uScaleMask, vScaleUv).rgb;
        vec3 viewDirW = normalize(cameraPosition - vBettaWorldPos);
        vec3 nW = normalize(vBettaWorldNorm);
        float ndotv = clamp(abs(dot(nW, viewDirW)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.5);

        // View-dependent thin-film iridescence shifting across overlapping scales
        vec3 iridShift = mix(uIridColor, uAccentColor, smoothstep(0.15, 0.85, fresnel));
        totalEmissiveRadiance += iridShift * fresnel * (0.28 + sMask.r * 0.62) * uShimmer;

        // Per-scale metallic sparkle glint (vivid star-scale flicker on Galaxy/Koi Galaxy/Cosmic)
        float glintWave = sin(uTime * 3.4 + sMask.b * 34.0 + vScaleUv.x * 26.0 + vScaleUv.y * 14.0);
        float sparkle = pow(clamp(glintWave * 0.5 + 0.5, 0.0, 1.0), 10.0) * sMask.r;
        float galaxyBoost = mix(0.28, 1.15, uIsGalaxy);
        totalEmissiveRadiance += mix(uIridColor, vec3(1.0, 0.98, 0.9), 0.55) * sparkle * galaxyBoost * uShimmer;

        // Soft animated underwater caustic light ripples along upper flanks
        float topMask = smoothstep(0.32, 0.92, vScaleUv.y);
        float c1 = sin(vBettaWorldPos.x * 5.2 + uTime * 1.9 + sin(vBettaWorldPos.z * 3.7 - uTime * 1.2));
        float c2 = cos(vBettaWorldPos.x * 3.1 - uTime * 1.4 + vBettaWorldPos.y * 4.5);
        float caustic = pow(clamp(0.5 + 0.5 * (c1 * c2), 0.0, 1.0), 5.0) * topMask;
        totalEmissiveRadiance += vec3(0.45, 0.88, 1.0) * caustic * 0.24;`
      );
    };
  }
  function applyFinTranslucencyShader(mat, species, isPectoral) {
    const isGalaxy = species.pattern === "galaxy" || species.pattern === "cosmic" || species.pattern === "avatar";
    const isCrowntail = species.finStyle === "crowntail";
    const rayCount = isCrowntail ? 11 : species.finStyle === "plakat" ? 22 : 30;
    const subColor = new THREE3.Color(species.secondaryColor).lerp(new THREE3.Color(species.iridescenceColor), 0.45);
    const edgeColor = new THREE3.Color(species.iridescenceColor);
    const translucency = isPectoral ? 0.65 : isCrowntail ? 0.58 : species.finStyle === "plakat" ? 0.38 : 0.62;
    mat.customProgramCacheKey = () => `betta_fin_shader_v3_${isCrowntail ? "ct" : "silk"}_${isPectoral ? "pec" : "main"}_${isGalaxy ? "gx" : "std"}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uSubColor = { value: subColor };
      shader.uniforms.uEdgeColor = { value: edgeColor };
      shader.uniforms.uRayCount = { value: rayCount };
      shader.uniforms.uTranslucency = { value: translucency };
      shader.uniforms.uSparkle = { value: isGalaxy ? 0.8 : 0.2 };
      mat.userData.shader = shader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>
        varying vec2 vFinUv;
        varying vec3 vFinWorldPos;
        varying vec3 vFinWorldNorm;`
      ).replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vFinUv = uv;
        vec4 fwp = modelMatrix * vec4(transformed, 1.0);
        vFinWorldPos = fwp.xyz;
        vFinWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        uniform vec3 uSubColor;
        uniform vec3 uEdgeColor;
        uniform float uRayCount;
        uniform float uTranslucency;
        uniform float uSparkle;
        varying vec2 vFinUv;
        varying vec3 vFinWorldPos;
        varying vec3 vFinWorldNorm;`
      ).replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 fViewDir = normalize(cameraPosition - vFinWorldPos);
        vec3 fNorm = normalize(vFinWorldNorm);
        // Backlit subsurface scattering glow from overhead/rear water light
        vec3 sunDir = normalize(vec3(0.25, 0.92, -0.35));
        float backLight = pow(clamp(dot(-fViewDir, sunDir) * 0.5 + 0.5, 0.0, 1.0), 2.2);
        float tipThin = smoothstep(0.18, 0.96, vFinUv.x);
        float sss = backLight * tipThin * uTranslucency;
        totalEmissiveRadiance += uSubColor * sss * 0.62;

        // Grazing-angle pearlescent silk edge sheen
        float finFresnel = pow(1.0 - abs(dot(fNorm, fViewDir)), 2.2);
        totalEmissiveRadiance += uEdgeColor * finFresnel * (0.25 + 0.35 * tipThin);

        // Subtle luminous bony ray highlight along radial fin rays
        float rayRib = pow(clamp(0.5 + 0.5 * cos(vFinUv.y * uRayCount * 6.28318), 0.0, 1.0), 6.0);
        totalEmissiveRadiance += uEdgeColor * rayRib * (0.14 + 0.16 * (1.0 - tipThin));

        // Starlight micro-glint across cosmic / galaxy / avatar fins
        float fNoise = sin(vFinUv.x * 48.0 + uTime * 2.2) * cos(vFinUv.y * 62.0 - uTime * 1.7);
        float fSpark = pow(clamp(fNoise, 0.0, 1.0), 12.0);
        totalEmissiveRadiance += mix(uEdgeColor, vec3(1.0), 0.5) * fSpark * uSparkle * tipThin;`
      );
    };
  }
  function evalSpineWaveZ(x, minX, maxX, phase, amp) {
    const s = THREE3.MathUtils.clamp((maxX - x) / Math.max(0.01, maxX - minX), 0, 1);
    const env = Math.max(0, s - 0.14);
    const strength = env * env * 0.31 + (s < 0.14 ? 0.012 * (1 - s / 0.14) : 0);
    return Math.sin(phase - s * 3.05) * strength * amp;
  }
  function createBettaModel(species, maxAnisotropy, options) {
    var _a, _b, _c;
    const disposables = [];
    const root = new THREE3.Group();
    const bodyGroup = new THREE3.Group();
    root.add(bodyGroup);
    const evolution = (_a = options == null ? void 0 : options.evolution) != null ? _a : 0;
    const skin = (_b = options == null ? void 0 : options.skin) != null ? _b : "none";
    const isBoss = (_c = options == null ? void 0 : options.isBoss) != null ? _c : false;
    const profile = getAnatomyProfile(species.finStyle);
    const bodyTex = createBettaBodyTexture(species, maxAnisotropy);
    const finTex = createBettaFinTexture(species, maxAnisotropy);
    const scaleBumpTex = createBettaScaleBumpTexture(maxAnisotropy);
    const scaleMaskTex = createBettaScaleMaskTexture(species, maxAnisotropy);
    const finAlphaTex = createBettaFinAlphaTexture(species, maxAnisotropy);
    const eyeTex = createBettaEyeTexture(species);
    disposables.push(bodyTex, finTex, scaleBumpTex, scaleMaskTex, finAlphaTex, eyeTex);
    const isMetallic = species.pattern === "copper" || species.pattern === "samurai" || species.pattern === "dragon";
    const isGalaxy = species.pattern === "galaxy" || species.pattern === "cosmic" || species.pattern === "avatar";
    const bodyMat = new THREE3.MeshPhysicalMaterial({
      map: bodyTex,
      bumpMap: scaleBumpTex,
      bumpScale: species.pattern === "dragon" ? 0.068 : 0.052,
      roughness: isMetallic ? 0.18 : isGalaxy ? 0.22 : 0.28,
      metalness: species.pattern === "copper" || species.pattern === "samurai" ? 0.76 : isGalaxy ? 0.56 : species.pattern === "dragon" ? 0.45 : 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      iridescence: 1,
      iridescenceIOR: 1.48,
      iridescenceThicknessRange: [180, 480],
      emissive: new THREE3.Color(species.primaryColor),
      emissiveIntensity: species.rarity === "MYTHICAL" ? 0.24 : 0.1
    });
    applyBodyScaleShader(bodyMat, species, scaleMaskTex);
    const finMat = new THREE3.MeshPhysicalMaterial({
      map: finTex,
      alphaMap: finAlphaTex,
      transparent: true,
      opacity: species.finStyle === "plakat" || species.finStyle === "giant" ? 0.94 : species.finStyle === "crowntail" ? 0.96 : 0.88,
      alphaTest: species.finStyle === "crowntail" ? 0.08 : 0.02,
      roughness: 0.28,
      metalness: isGalaxy ? 0.34 : 0.16,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      side: THREE3.DoubleSide,
      depthWrite: false,
      iridescence: 0.88,
      iridescenceIOR: 1.38,
      emissive: new THREE3.Color(species.secondaryColor),
      emissiveIntensity: species.rarity === "MYTHICAL" || isBoss ? 0.26 : 0.12
    });
    applyFinTranslucencyShader(finMat, species, false);
    const pecMat = finMat.clone();
    pecMat.opacity = 0.62;
    applyFinTranslucencyShader(pecMat, species, true);
    disposables.push(bodyMat, finMat, pecMat);
    const torsoData = buildBettaTorsoGeometry(profile, disposables);
    const torsoMesh = new THREE3.Mesh(torsoData.geo, bodyMat);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    bodyGroup.add(torsoMesh);
    const jawGeo = new THREE3.SphereGeometry(0.115 * profile.widthScale, 12, 10);
    jawGeo.scale(1.18, 0.55, 0.88);
    jawGeo.translate(0.06, -0.015, 0);
    const jawMat = new THREE3.MeshPhysicalMaterial({
      color: species.finStyle === "koi" ? "#dc2626" : species.primaryColor,
      roughness: 0.24,
      metalness: 0.18,
      clearcoat: 0.85
    });
    const jawMesh = new THREE3.Mesh(jawGeo, jawMat);
    jawMesh.position.set(profile.snoutX - 0.12, -0.01 * profile.depthScale, 0);
    jawMesh.rotation.z = 0.34;
    bodyGroup.add(jawMesh);
    disposables.push(jawGeo, jawMat);
    const socketGeo = new THREE3.TorusGeometry(0.088, 0.02, 8, 18);
    const socketMat = new THREE3.MeshStandardMaterial({
      color: "#05080f",
      roughness: 0.55,
      metalness: 0.1
    });
    const eyeBallGeo = new THREE3.SphereGeometry(0.082, 16, 14);
    const eyeBallMat = new THREE3.MeshStandardMaterial({
      map: eyeTex,
      roughness: 0.18,
      metalness: 0.25,
      emissive: new THREE3.Color(species.accentColor),
      emissiveIntensity: species.rarity === "MYTHICAL" || isBoss ? 0.32 : 0.06
    });
    const corneaGeo = new THREE3.SphereGeometry(0.089, 14, 12);
    const corneaMat = new THREE3.MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.22,
      roughness: 0.02,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      depthWrite: false
    });
    const glintGeo = new THREE3.SphereGeometry(0.019, 8, 8);
    const glintSmallGeo = new THREE3.SphereGeometry(0.01, 6, 6);
    const glintMat = new THREE3.MeshBasicMaterial({ color: "#ffffff" });
    disposables.push(socketGeo, socketMat, eyeBallGeo, eyeBallMat, corneaGeo, corneaMat, glintGeo, glintSmallGeo, glintMat);
    const eyeX = profile.snoutX * 0.67;
    const eyeY = 0.082 * profile.depthScale;
    const eyeZ = profile.halfWidthAt(eyeX) * 0.86;
    const makeEye = (side) => {
      const grp = new THREE3.Group();
      grp.position.set(eyeX, eyeY, side * eyeZ);
      const socket = new THREE3.Mesh(socketGeo, socketMat);
      socket.rotation.y = side > 0 ? 0.24 : Math.PI - 0.24;
      socket.position.z = -side * 0.012;
      const eyeball = new THREE3.Mesh(eyeBallGeo, eyeBallMat);
      eyeball.rotation.y = side > 0 ? -Math.PI * 0.5 + 0.16 : Math.PI * 0.5 - 0.16;
      const cornea = new THREE3.Mesh(corneaGeo, corneaMat);
      const glint = new THREE3.Mesh(glintGeo, glintMat);
      glint.position.set(0.038, 0.036, side * 0.072);
      const glint2 = new THREE3.Mesh(glintSmallGeo, glintMat);
      glint2.position.set(-0.024, -0.026, side * 0.074);
      grp.add(socket, eyeball, cornea, glint, glint2);
      return grp;
    };
    const eyeLeft = makeEye(1);
    const eyeRight = makeEye(-1);
    bodyGroup.add(eyeLeft, eyeRight);
    const gillX = profile.snoutX * 0.44;
    const gillZ = profile.halfWidthAt(gillX) * 0.92;
    const gillGeo = new THREE3.SphereGeometry(0.185 * profile.depthScale, 12, 10, 0, Math.PI, 0, Math.PI);
    gillGeo.scale(1.08, 1.32, 0.3);
    const gillMat = new THREE3.MeshPhysicalMaterial({
      color: species.finStyle === "koi" ? "#dc2626" : species.primaryColor,
      roughness: 0.26,
      metalness: isMetallic ? 0.55 : 0.22,
      clearcoat: 0.9,
      iridescence: 0.65,
      emissive: new THREE3.Color(species.accentColor),
      emissiveIntensity: 0.06
    });
    const beardGeo = new THREE3.CircleGeometry(0.16 * profile.depthScale, 12, -Math.PI * 0.78, Math.PI * 0.95);
    const beardMat = new THREE3.MeshStandardMaterial({
      color: "#07090f",
      roughness: 0.65,
      metalness: 0.05,
      side: THREE3.DoubleSide
    });
    disposables.push(gillGeo, gillMat, beardGeo, beardMat);
    const gillLeft = new THREE3.Mesh(gillGeo, gillMat);
    gillLeft.position.set(gillX, -0.025 * profile.depthScale, gillZ);
    gillLeft.rotation.y = 0.18;
    const gillRight = new THREE3.Mesh(gillGeo, gillMat);
    gillRight.position.set(gillX, -0.025 * profile.depthScale, -gillZ);
    gillRight.rotation.y = Math.PI - 0.18;
    const beardLeft = new THREE3.Mesh(beardGeo, beardMat);
    beardLeft.position.set(gillX + 0.04, -0.17 * profile.depthScale, gillZ * 0.72);
    beardLeft.rotation.set(0.28, 0.15, -0.25);
    const beardRight = new THREE3.Mesh(beardGeo, beardMat);
    beardRight.position.set(gillX + 0.04, -0.17 * profile.depthScale, -gillZ * 0.72);
    beardRight.rotation.set(-0.28, -0.15, -0.25);
    bodyGroup.add(gillLeft, gillRight, beardLeft, beardRight);
    const tailAnchorX = profile.tailX + 0.11;
    const tailAnchorY = 0.01;
    const tailData = buildFanFinGeometry(species.finStyle, "caudal", profile, disposables);
    const tailMesh = new THREE3.Mesh(tailData.geo, finMat);
    tailMesh.position.set(tailAnchorX, tailAnchorY, 0);
    tailMesh.renderOrder = 2;
    bodyGroup.add(tailMesh);
    const dorsalData = buildFanFinGeometry(species.finStyle, "dorsal", profile, disposables);
    const dorsalMesh = new THREE3.Mesh(dorsalData.geo, finMat);
    dorsalMesh.renderOrder = 2;
    bodyGroup.add(dorsalMesh);
    const analData = buildFanFinGeometry(species.finStyle, "anal", profile, disposables);
    const analMesh = new THREE3.Mesh(analData.geo, finMat);
    analMesh.renderOrder = 2;
    bodyGroup.add(analMesh);
    const pecX = profile.snoutX * 0.34;
    const pecBaseZ = profile.halfWidthAt(pecX) * 0.94;
    const pecDataL = buildFanFinGeometry(species.finStyle, "pectoral", profile, disposables);
    const pecDataR = buildFanFinGeometry(species.finStyle, "pectoral", profile, disposables);
    const pectoralLeft = new THREE3.Mesh(pecDataL.geo, pecMat);
    pectoralLeft.position.set(pecX, -0.075 * profile.depthScale, pecBaseZ);
    pectoralLeft.rotation.y = 0.56;
    pectoralLeft.renderOrder = 3;
    const pectoralRight = new THREE3.Mesh(pecDataR.geo, pecMat);
    pectoralRight.position.set(pecX, -0.075 * profile.depthScale, -pecBaseZ);
    pectoralRight.rotation.y = -0.56;
    pectoralRight.renderOrder = 3;
    bodyGroup.add(pectoralLeft, pectoralRight);
    const ventX = profile.snoutX * 0.25;
    const ventY = profile.ventralYAt(ventX) + 0.04;
    const ventDataL = buildFanFinGeometry(species.finStyle, "ventral", profile, disposables);
    const ventDataR = buildFanFinGeometry(species.finStyle, "ventral", profile, disposables);
    const ventralLeft = new THREE3.Mesh(ventDataL.geo, finMat);
    ventralLeft.position.set(ventX, ventY, 0.078 * profile.widthScale);
    ventralLeft.rotation.x = 0.16;
    ventralLeft.renderOrder = 2;
    const ventralRight = new THREE3.Mesh(ventDataR.geo, finMat);
    ventralRight.position.set(ventX, ventY, -0.078 * profile.widthScale);
    ventralRight.rotation.x = -0.16;
    ventralRight.renderOrder = 2;
    bodyGroup.add(ventralLeft, ventralRight);
    let auraRing = null;
    const skinColor = skin === "golden_fins" ? "#fbbf24" : skin === "sakura_mist" ? "#f472b6" : skin === "void_halo" ? "#a78bfa" : skin === "azure_aura" ? "#22d3ee" : isBoss ? species.accentColor : evolution >= 1 || species.rarity === "MYTHICAL" ? species.iridescenceColor : null;
    if (skinColor) {
      const auraGeo = new THREE3.TorusGeometry(1.58 * profile.lenScale, 0.03, 10, 56);
      const auraMat = new THREE3.MeshBasicMaterial({
        color: skinColor,
        transparent: true,
        opacity: isBoss ? 0.62 : 0.44,
        blending: THREE3.AdditiveBlending,
        depthWrite: false
      });
      auraRing = new THREE3.Mesh(auraGeo, auraMat);
      auraRing.rotation.x = Math.PI / 2;
      auraRing.position.set(-0.2, -0.1, 0);
      root.add(auraRing);
      disposables.push(auraGeo, auraMat);
    }
    let crownGroup = null;
    if (evolution >= 2 || isBoss) {
      crownGroup = new THREE3.Group();
      crownGroup.position.set(profile.snoutX * 0.4, profile.dorsalYAt(profile.snoutX * 0.4) + 0.19, 0);
      const crownMat = new THREE3.MeshStandardMaterial({
        color: isBoss ? species.accentColor : "#fbbf24",
        metalness: 0.92,
        roughness: 0.16,
        emissive: new THREE3.Color(isBoss ? species.accentColor : "#d97706"),
        emissiveIntensity: 0.45
      });
      const baseGeo = new THREE3.TorusGeometry(0.155, 0.024, 8, 20);
      const base = new THREE3.Mesh(baseGeo, crownMat);
      base.rotation.x = Math.PI / 2;
      crownGroup.add(base);
      const spikeGeo = new THREE3.ConeGeometry(0.038, 0.175, 6);
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        const sp = new THREE3.Mesh(spikeGeo, crownMat);
        sp.position.set(Math.cos(a) * 0.145, 0.088, Math.sin(a) * 0.145);
        crownGroup.add(sp);
      }
      bodyGroup.add(crownGroup);
      disposables.push(crownMat, baseGeo, spikeGeo);
    }
    const shieldGeo = new THREE3.SphereGeometry(1.86 * profile.lenScale, 24, 18);
    const shieldMat = new THREE3.MeshPhysicalMaterial({
      color: "#a5f3fc",
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.1,
      iridescence: 1,
      emissive: new THREE3.Color("#22d3ee"),
      emissiveIntensity: 0.45,
      depthWrite: false
    });
    const shieldMesh = new THREE3.Mesh(shieldGeo, shieldMat);
    shieldMesh.visible = false;
    shieldMesh.renderOrder = 5;
    shieldMesh.position.set(-0.25, 0, 0);
    root.add(shieldMesh);
    disposables.push(shieldGeo, shieldMat);
    const evoScale = 1 + evolution * 0.07;
    const bossScale = isBoss ? 1.28 : 1;
    root.scale.setScalar(species.scale * evoScale * bossScale);
    return {
      root,
      bodyGroup,
      torsoMesh,
      torsoBasePositions: torsoData.basePositions,
      torsoBaseNormals: torsoData.baseNormals,
      torsoMinX: profile.tailX,
      torsoMaxX: profile.snoutX,
      tailAnchorX,
      tailAnchorY,
      tailMesh,
      tailBasePositions: tailData.basePositions,
      dorsalMesh,
      dorsalBasePositions: dorsalData.basePositions,
      analMesh,
      analBasePositions: analData.basePositions,
      pectoralLeft,
      pectoralRight,
      pectoralLeftBase: pecDataL.basePositions,
      pectoralRightBase: pecDataR.basePositions,
      pectoralBaseZ: pecBaseZ,
      ventralLeft,
      ventralRight,
      ventralLeftBase: ventDataL.basePositions,
      ventralRightBase: ventDataR.basePositions,
      jawMesh,
      gillLeft,
      gillRight,
      beardLeft,
      beardRight,
      eyeLeft,
      eyeRight,
      auraRing,
      crownGroup,
      shieldMesh,
      bodyMat,
      finMat,
      pecMat,
      animState: "swim",
      animTimer: 0,
      animDuration: 0,
      swimPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      curSpeedMult: 1,
      curWaveAmp: 1,
      curPecMult: 1,
      curFlare: 0.14,
      curJawOpen: 0,
      disposables,
      species
    };
  }
  function triggerBettaAnim(rig, state, duration) {
    rig.animState = state;
    rig.animTimer = 0;
    rig.animDuration = duration;
  }
  function updateBettaAnimation(rig, dt, elapsed) {
    var _a, _b, _c;
    rig.animTimer += dt;
    const loopingStates = [
      "idle",
      "swim",
      "forward",
      "backward",
      "up",
      "down",
      "fast",
      "ko",
      "defeat",
      "victory",
      "defend"
    ];
    if (!loopingStates.includes(rig.animState) && rig.animTimer >= rig.animDuration) {
      rig.animState = "idle";
      rig.animTimer = 0;
    }
    let targetSpeed = 1;
    let targetAmp = 1;
    let targetPec = 1;
    let targetFlare = 0.14;
    let targetJaw = 0;
    let bodyPitch = 0;
    let bodyRoll = 0;
    let bodyYawOff = 0;
    let bodyYOff = Math.sin(elapsed * 2 + rig.swimPhase * 0.2) * 0.11;
    switch (rig.animState) {
      case "idle":
      case "swim":
        targetSpeed = 1;
        targetAmp = 0.92;
        targetPec = 1;
        targetFlare = 0.14 + 0.08 * Math.sin(elapsed * 1.45 + rig.swimPhase * 0.1);
        targetJaw = Math.max(0, Math.sin(elapsed * 2.6 + rig.swimPhase * 0.1)) * 0.08;
        break;
      case "forward":
        targetSpeed = 1.95;
        targetAmp = 1.32;
        targetPec = 1.25;
        bodyPitch = -0.05;
        targetFlare = 0.34;
        break;
      case "backward":
        targetSpeed = 0.9;
        targetAmp = 0.7;
        targetPec = 2.25;
        bodyPitch = 0.08;
        targetFlare = 0.26;
        break;
      case "up":
        targetSpeed = 1.65;
        targetAmp = 1.2;
        bodyPitch = 0.26;
        targetFlare = 0.3;
        break;
      case "down":
        targetSpeed = 1.55;
        targetAmp = 1.16;
        bodyPitch = -0.26;
        targetFlare = 0.3;
        break;
      case "fast":
        targetSpeed = 3.25;
        targetAmp = 1.72;
        targetPec = 0.45;
        bodyPitch = -0.08;
        targetFlare = 0.65;
        break;
      case "attack": {
        const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
        targetSpeed = 3.8;
        targetAmp = 1.95;
        targetFlare = 1;
        targetJaw = Math.sin(p * Math.PI) * 0.36;
        bodyYawOff = Math.sin(p * Math.PI * 2) * 0.4;
        bodyRoll = Math.sin(p * Math.PI) * 0.26;
        break;
      }
      case "dash": {
        targetSpeed = 4.55;
        targetAmp = 2.15;
        targetPec = 0.35;
        targetFlare = 1;
        targetJaw = 0.22;
        bodyPitch = -0.14;
        bodyRoll = Math.sin(rig.animTimer * 18) * 0.14;
        break;
      }
      case "fin_storm": {
        const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
        targetSpeed = 5.1;
        targetAmp = 2.45;
        targetFlare = 1;
        bodyYawOff = p * Math.PI * 2;
        bodyRoll = Math.sin(p * Math.PI * 4) * 0.32;
        break;
      }
      case "skill": {
        const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
        targetSpeed = 3;
        targetAmp = 1.85;
        targetFlare = 1;
        targetJaw = Math.sin(p * Math.PI) * 0.28;
        bodyPitch = Math.sin(p * Math.PI) * 0.24;
        bodyYOff += Math.sin(p * Math.PI) * 0.22;
        break;
      }
      case "defend": {
        targetSpeed = 0.72;
        targetAmp = 0.68;
        targetPec = 1.55;
        targetFlare = 0.96;
        bodyYawOff = Math.sin(elapsed * 4.6) * 0.08;
        break;
      }
      case "dodge": {
        const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
        targetSpeed = 3.85;
        targetAmp = 1.58;
        bodyRoll = Math.sin(p * Math.PI) * 1.08;
        break;
      }
      case "hit": {
        const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
        targetSpeed = 2.5;
        targetAmp = 1.48;
        targetJaw = 0.25;
        bodyPitch = -Math.sin(p * Math.PI) * 0.34;
        bodyRoll = Math.sin(p * Math.PI * 3) * 0.28;
        break;
      }
      case "ultimate": {
        const p = Math.min(1, rig.animTimer / Math.max(0.01, rig.animDuration));
        targetSpeed = 5.2;
        targetAmp = 2.5;
        targetFlare = 1;
        targetJaw = 0.32;
        bodyYawOff = p * Math.PI * 4;
        bodyYOff += Math.sin(p * Math.PI) * 0.62;
        break;
      }
      case "ko":
      case "defeat": {
        targetSpeed = 0.2;
        targetAmp = 0.2;
        targetPec = 0.18;
        targetFlare = 0.04;
        targetJaw = 0.14;
        bodyRoll = THREE3.MathUtils.damp(rig.bodyGroup.rotation.x, Math.PI * 0.48, 3, dt);
        bodyYOff = -0.36;
        break;
      }
      case "victory": {
        targetSpeed = 1.85;
        targetAmp = 1.38;
        targetFlare = 0.98;
        bodyYOff = Math.sin(elapsed * 3.6) * 0.24;
        bodyPitch = Math.sin(elapsed * 2.4) * 0.15;
        break;
      }
    }
    rig.curSpeedMult = THREE3.MathUtils.damp(rig.curSpeedMult, targetSpeed, 7.5, dt);
    rig.curWaveAmp = THREE3.MathUtils.damp(rig.curWaveAmp, targetAmp, 7, dt);
    rig.curPecMult = THREE3.MathUtils.damp(rig.curPecMult, targetPec, 8, dt);
    rig.curFlare = THREE3.MathUtils.damp(rig.curFlare, targetFlare, 7.5, dt);
    rig.curJawOpen = THREE3.MathUtils.damp(rig.curJawOpen, targetJaw, 11, dt);
    rig.swimPhase += dt * 4.55 * rig.curSpeedMult;
    const phase = rig.swimPhase;
    const amp = rig.curWaveAmp;
    const isDowned = rig.animState === "ko" || rig.animState === "defeat";
    const headCounterYaw = isDowned ? 0 : Math.sin(phase) * 0.048 * Math.min(1.4, amp);
    rig.bodyGroup.position.y = THREE3.MathUtils.damp(rig.bodyGroup.position.y, bodyYOff, 7.5, dt);
    rig.bodyGroup.rotation.y = headCounterYaw + bodyYawOff;
    rig.bodyGroup.rotation.z = THREE3.MathUtils.damp(rig.bodyGroup.rotation.z, bodyPitch, 7.5, dt);
    rig.bodyGroup.rotation.x = isDowned ? bodyRoll : THREE3.MathUtils.damp(rig.bodyGroup.rotation.x, bodyRoll, 8.5, dt);
    const torsoPos = rig.torsoMesh.geometry.attributes.position;
    const torsoNorm = rig.torsoMesh.geometry.attributes.normal;
    const tBase = rig.torsoBasePositions;
    const nBase = rig.torsoBaseNormals;
    const tArr = torsoPos.array;
    const nArr = torsoNorm.array;
    const minX = rig.torsoMinX;
    const maxX = rig.torsoMaxX;
    const eps = 0.08;
    for (let i = 0; i < tArr.length; i += 3) {
      const bx = tBase[i];
      const wz = evalSpineWaveZ(bx, minX, maxX, phase, amp);
      const wzBack = evalSpineWaveZ(bx - eps, minX, maxX, phase, amp);
      const slope = (wz - wzBack) / eps;
      tArr[i + 2] = tBase[i + 2] + wz;
      const nx = nBase[i];
      const nz = nBase[i + 2];
      nArr[i] = nx - nz * slope * 0.65;
      nArr[i + 2] = nz + nx * slope * 0.65;
    }
    torsoPos.needsUpdate = true;
    torsoNorm.needsUpdate = true;
    const pedZ = evalSpineWaveZ(rig.tailAnchorX, minX, maxX, phase, amp);
    const pedZPrev = evalSpineWaveZ(rig.tailAnchorX - 0.1, minX, maxX, phase, amp);
    const pedYaw = Math.atan2(pedZ - pedZPrev, 0.1) * 0.72;
    rig.tailMesh.position.z = pedZ;
    rig.tailMesh.rotation.y = pedYaw;
    const tailPos = rig.tailMesh.geometry.attributes.position;
    const tailUv = rig.tailMesh.geometry.attributes.uv;
    const tailBase = rig.tailBasePositions;
    const tlArr = tailPos.array;
    const tlUvArr = tailUv.array;
    for (let i = 0, uIdx = 0; i < tlArr.length; i += 3, uIdx += 2) {
      const by = tailBase[i + 1];
      const dist = tlUvArr[uIdx];
      const wave = Math.sin(phase - 2.95 - dist * 2.85 + by * 0.32) * (0.04 + dist * 0.44) * amp * Math.pow(dist, 0.95);
      tlArr[i + 2] = tailBase[i + 2] + wave;
    }
    tailPos.needsUpdate = true;
    const dPos = rig.dorsalMesh.geometry.attributes.position;
    const dUv = rig.dorsalMesh.geometry.attributes.uv;
    const dBase = rig.dorsalBasePositions;
    const dArr = dPos.array;
    const dUvArr = dUv.array;
    for (let i = 0, uIdx = 0; i < dArr.length; i += 3, uIdx += 2) {
      const bx = dBase[i];
      const rootZ = evalSpineWaveZ(bx, minX, maxX, phase, amp);
      const heightRatio = dUvArr[uIdx];
      const billow = Math.sin(phase - 1.6 + bx * 2.2 - heightRatio * 2.15) * 0.24 * Math.pow(heightRatio, 1.1) * amp;
      dArr[i + 2] = dBase[i + 2] + rootZ + billow;
    }
    dPos.needsUpdate = true;
    const aPos = rig.analMesh.geometry.attributes.position;
    const aUv = rig.analMesh.geometry.attributes.uv;
    const aBase = rig.analBasePositions;
    const aArr = aPos.array;
    const aUvArr = aUv.array;
    for (let i = 0, uIdx = 0; i < aArr.length; i += 3, uIdx += 2) {
      const bx = aBase[i];
      const rootZ = evalSpineWaveZ(bx, minX, maxX, phase, amp);
      const depthRatio = aUvArr[uIdx];
      const billow = Math.sin(phase - 1.7 + bx * 2.15 - depthRatio * 2.1) * 0.26 * Math.pow(depthRatio, 1.1) * amp;
      aArr[i + 2] = aBase[i + 2] + rootZ + billow;
    }
    aPos.needsUpdate = true;
    const pecFreq = phase * 1.45 * rig.curPecMult;
    const pecYaw = Math.sin(pecFreq + 0.5) * 0.48;
    const pecPitch = Math.cos(pecFreq + 0.5) * 0.22;
    const tuck = rig.animState === "fast" || rig.animState === "dash" ? -0.34 : 0;
    rig.pectoralLeft.rotation.set(pecPitch, 0.56 + pecYaw + tuck, pecPitch * 0.35);
    rig.pectoralRight.rotation.set(-pecPitch, -0.56 - pecYaw - tuck, pecPitch * 0.35);
    const pLPos = rig.pectoralLeft.geometry.attributes.position;
    const pRPos = rig.pectoralRight.geometry.attributes.position;
    const pLUv = rig.pectoralLeft.geometry.attributes.uv;
    const pLArr = pLPos.array;
    const pRArr = pRPos.array;
    const pUvArr = pLUv.array;
    for (let i = 0, uIdx = 0; i < pLArr.length; i += 3, uIdx += 2) {
      const dist = pUvArr[uIdx];
      const flex = Math.sin(pecFreq * 1.2 - dist * 2.4) * 0.07 * dist;
      pLArr[i + 2] = rig.pectoralLeftBase[i + 2] + flex;
      pRArr[i + 2] = rig.pectoralRightBase[i + 2] - flex;
    }
    pLPos.needsUpdate = true;
    pRPos.needsUpdate = true;
    rig.ventralLeft.rotation.z = Math.sin(phase * 0.72 + 1) * 0.2 - 0.12;
    rig.ventralRight.rotation.z = Math.cos(phase * 0.76 + 0.3) * 0.2 - 0.12;
    const vLPos = rig.ventralLeft.geometry.attributes.position;
    const vRPos = rig.ventralRight.geometry.attributes.position;
    const vLUv = rig.ventralLeft.geometry.attributes.uv;
    const vLArr = vLPos.array;
    const vRArr = vRPos.array;
    const vUvArr = vLUv.array;
    for (let i = 0, uIdx = 0; i < vLArr.length; i += 3, uIdx += 2) {
      const uRatio = vUvArr[uIdx];
      vLArr[i + 2] = rig.ventralLeftBase[i + 2] + Math.sin(phase * 0.9 - uRatio * 2.8) * 0.15 * uRatio * Math.min(1.6, amp);
      vRArr[i + 2] = rig.ventralRightBase[i + 2] + Math.sin(phase * 0.9 + 1.1 - uRatio * 2.8) * 0.15 * uRatio * Math.min(1.6, amp);
    }
    vLPos.needsUpdate = true;
    vRPos.needsUpdate = true;
    const breath = isDowned ? 0 : Math.sin(elapsed * 2.6 + rig.swimPhase * 0.1) * 0.045;
    const gillAngle = 0.15 + rig.curFlare * 0.68 + breath;
    rig.gillLeft.rotation.y = gillAngle;
    rig.gillRight.rotation.y = Math.PI - gillAngle;
    const beardScale = 0.35 + rig.curFlare * 0.95;
    rig.beardLeft.scale.setScalar(beardScale);
    rig.beardRight.scale.setScalar(beardScale);
    rig.beardLeft.rotation.x = 0.18 + rig.curFlare * 0.45;
    rig.beardRight.rotation.x = -0.18 - rig.curFlare * 0.45;
    rig.jawMesh.rotation.z = 0.34 - rig.curJawOpen;
    const eyeTrack = Math.sin(elapsed * 1.1 + rig.swimPhase * 0.05) * 0.08;
    rig.eyeLeft.rotation.y = eyeTrack;
    rig.eyeRight.rotation.y = eyeTrack;
    const bodyShader = rig.bodyMat.userData.shader;
    if ((_a = bodyShader == null ? void 0 : bodyShader.uniforms) == null ? void 0 : _a.uTime) {
      bodyShader.uniforms.uTime.value = elapsed;
    }
    const finShader = rig.finMat.userData.shader;
    if ((_b = finShader == null ? void 0 : finShader.uniforms) == null ? void 0 : _b.uTime) {
      finShader.uniforms.uTime.value = elapsed;
    }
    const pecShader = rig.pecMat.userData.shader;
    if ((_c = pecShader == null ? void 0 : pecShader.uniforms) == null ? void 0 : _c.uTime) {
      pecShader.uniforms.uTime.value = elapsed;
    }
    if (rig.auraRing) {
      rig.auraRing.rotation.z = elapsed * 0.72;
      const s = 1 + Math.sin(elapsed * 2.5) * 0.045;
      rig.auraRing.scale.set(s, s, 1);
    }
    if (rig.hitFlash > 0) {
      rig.hitFlash = Math.max(0, rig.hitFlash - dt * 5.2);
      rig.bodyMat.emissive.setHex(16777215);
      rig.bodyMat.emissiveIntensity = rig.hitFlash * 1.15;
    } else {
      rig.bodyMat.emissive.set(rig.species.primaryColor);
      rig.bodyMat.emissiveIntensity = rig.species.rarity === "MYTHICAL" ? 0.24 : 0.1;
    }
    if (rig.shieldMesh.visible) {
      rig.shieldMesh.rotation.y = elapsed * 0.9;
      const pulse = 1 + Math.sin(elapsed * 6) * 0.03;
      rig.shieldMesh.scale.setScalar(pulse);
    }
  }
  function disposeBettaRig(rig) {
    rig.disposables.forEach((d) => d.dispose());
  }

  // src/game/storage.ts
  var SAVE_KEY = "betta_fight_arena_save_v1";
  function expRequiredForLevel(level) {
    return Math.round(90 + level * level * 14 + level * 42);
  }
  function createStarterOwnedBetta(speciesId, level = 1) {
    var _a;
    const sp = BETTA_BY_ID[speciesId];
    const sig = (_a = sp == null ? void 0 : sp.signatureSkill) != null ? _a : "aqua_dash";
    const secondary = sig === "bubble_shield" ? "water_blast" : "bubble_shield";
    return {
      speciesId,
      level,
      exp: 0,
      evolution: 0,
      skillPoints: level > 1 ? level - 1 : 0,
      skillTree: { power: 0, vitality: 0, agility: 0, arcana: 0 },
      trainingBonus: { attack: 0, defense: 0, speed: 0, stamina: 0 },
      equippedSkills: [sig, secondary],
      skin: "none"
    };
  }
  function createDefaultSave() {
    return {
      version: 1,
      hasStarted: false,
      playerLevel: 1,
      coins: 550,
      gems: 25,
      activeBettaId: "blue_veiltail",
      ownedBettas: {
        blue_veiltail: createStarterOwnedBetta("blue_veiltail", 1)
      },
      unlockedArenas: ["coral_arena"],
      selectedArena: "coral_arena",
      unlockedSkins: ["none"],
      unlockedEffects: ["aqua_splash"],
      equippedEffect: "aqua_splash",
      inventory: {
        pellets: 3,
        royalFood: 1,
        hpPotion: 1,
        staminaElixir: 1,
        upgradeStone: 2
      },
      leagueIndex: 0,
      leagueWins: 0,
      claimedQuests: [],
      counters: {
        wins: 0,
        losses: 0,
        bossWins: 0,
        bossDefeatedIds: [],
        levelUps: 0,
        trainings: 0,
        unlocks: 1,
        tournamentWins: 0,
        skillsUsed: 0
      },
      settings: {
        muted: false,
        masterVolume: 0.7,
        musicVolume: 0.45,
        sfxVolume: 0.8,
        graphicsQuality: "high",
        fpsCap: 60,
        particlesEnabled: true
      }
    };
  }
  function loadSave() {
    var _a, _b, _c, _d, _e, _f;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      const def = createDefaultSave();
      const ownedBettas = { ...def.ownedBettas };
      if (parsed.ownedBettas && typeof parsed.ownedBettas === "object") {
        for (const [id, entry] of Object.entries(parsed.ownedBettas)) {
          if (!entry || typeof entry !== "object") continue;
          const starter = createStarterOwnedBetta(entry.speciesId || id, Math.max(1, entry.level || 1));
          ownedBettas[id] = {
            ...starter,
            ...entry,
            skillTree: { ...starter.skillTree, ...(_a = entry.skillTree) != null ? _a : {} },
            trainingBonus: { ...starter.trainingBonus, ...(_b = entry.trainingBonus) != null ? _b : {} },
            equippedSkills: Array.isArray(entry.equippedSkills) && entry.equippedSkills.length === 2 ? [entry.equippedSkills[0], entry.equippedSkills[1]] : starter.equippedSkills
          };
        }
      }
      const activeBettaId = parsed.activeBettaId && ownedBettas[parsed.activeBettaId] ? parsed.activeBettaId : Object.keys(ownedBettas)[0] || "blue_veiltail";
      return {
        ...def,
        ...parsed,
        activeBettaId,
        ownedBettas,
        unlockedArenas: Array.isArray(parsed.unlockedArenas) && parsed.unlockedArenas.length > 0 ? parsed.unlockedArenas : def.unlockedArenas,
        unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : def.unlockedSkins,
        unlockedEffects: Array.isArray(parsed.unlockedEffects) ? parsed.unlockedEffects : def.unlockedEffects,
        claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests : def.claimedQuests,
        inventory: {
          ...def.inventory,
          ...(_c = parsed.inventory) != null ? _c : {}
        },
        counters: {
          ...def.counters,
          ...(_d = parsed.counters) != null ? _d : {},
          bossDefeatedIds: Array.isArray((_e = parsed.counters) == null ? void 0 : _e.bossDefeatedIds) ? parsed.counters.bossDefeatedIds : []
        },
        settings: {
          ...def.settings,
          ...(_f = parsed.settings) != null ? _f : {}
        }
      };
    } catch {
      return createDefaultSave();
    }
  }
  function persistSave(save) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
    }
  }
  function resetSave() {
    const def = createDefaultSave();
    persistSave(def);
    return def;
  }
  function computeBettaStats(owned) {
    const sp = BETTA_BY_ID[owned.speciesId];
    if (!sp) {
      return { hp: 250, attack: 30, defense: 18, speed: 28, stamina: 100, critRate: 0.1, critDamage: 1.65 };
    }
    const lvlBonus = owned.level - 1;
    const evoMult = 1 + owned.evolution * 0.22;
    const tree = owned.skillTree;
    const train = owned.trainingBonus;
    const hp = Math.round(
      (sp.baseStats.hp + lvlBonus * (18 + sp.baseStats.hp * 0.03) + tree.vitality * 38) * evoMult
    );
    const attack = Math.round(
      (sp.baseStats.attack + lvlBonus * 3.1 + train.attack + tree.power * 5) * evoMult
    );
    const defense = Math.round(
      (sp.baseStats.defense + lvlBonus * 1.9 + train.defense + tree.vitality * 3) * evoMult
    );
    const speed = Math.round(
      (sp.baseStats.speed + lvlBonus * 0.9 + train.speed + tree.agility * 3.2) * evoMult
    );
    const stamina = Math.round(
      sp.baseStats.stamina + lvlBonus * 2.5 + train.stamina + tree.arcana * 12
    );
    const critRate = Math.min(
      0.65,
      sp.baseStats.critRate + tree.agility * 0.025 + owned.evolution * 0.04
    );
    const critDamage = Number(
      Math.min(3.2, sp.baseStats.critDamage + tree.power * 0.06 + owned.evolution * 0.12).toFixed(2)
    );
    return { hp, attack, defense, speed, stamina, critRate, critDamage };
  }
  function computeEnemyStats(speciesId, level, hpMult = 1, atkMult = 1, defMult = 1) {
    const temp = createStarterOwnedBetta(speciesId, level);
    const base = computeBettaStats(temp);
    return {
      hp: Math.round(base.hp * hpMult),
      attack: Math.round(base.attack * atkMult),
      defense: Math.round(base.defense * defMult),
      speed: base.speed,
      stamina: base.stamina,
      critRate: base.critRate,
      critDamage: base.critDamage
    };
  }
  function grantExpToBetta(owned, amount) {
    let level = owned.level;
    let exp = owned.exp + amount;
    let skillPoints = owned.skillPoints;
    let levelsGained = 0;
    while (level < 100) {
      const needed = expRequiredForLevel(level);
      if (exp >= needed) {
        exp -= needed;
        level += 1;
        skillPoints += 1;
        levelsGained += 1;
      } else {
        break;
      }
    }
    if (level >= 100) {
      level = 100;
      exp = 0;
    }
    return {
      updated: {
        ...owned,
        level,
        exp,
        skillPoints
      },
      levelsGained
    };
  }

  // src/game/vfx.ts
  var THREE4 = __toESM(require_three(), 1);
  var BattleVfxManager = class {
    constructor() {
      this.group = new THREE4.Group();
      this.sparks = [];
      this.rings = [];
      this.projectiles = [];
      this.vortexLife = 0;
      this.sparkGeo = new THREE4.OctahedronGeometry(0.11, 0);
      this.ringGeo = new THREE4.TorusGeometry(0.85, 0.09, 8, 32);
      this.orbGeo = new THREE4.SphereGeometry(0.46, 14, 12);
      this.vortexRingGeo = new THREE4.TorusGeometry(2.6, 0.16, 10, 48);
      this.vortexGroup = new THREE4.Group();
      this.vortexGroup.visible = false;
      for (let i = 0; i < 4; i++) {
        const mat = new THREE4.MeshBasicMaterial({
          color: i % 2 === 0 ? "#22d3ee" : "#fbbf24",
          transparent: true,
          opacity: 0.72,
          blending: THREE4.AdditiveBlending,
          depthWrite: false
        });
        const ring = new THREE4.Mesh(this.vortexRingGeo, mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = (i - 1.5) * 0.9;
        ring.scale.setScalar(0.65 + i * 0.25);
        this.vortexGroup.add(ring);
      }
      this.group.add(this.vortexGroup);
    }
    spawnBurst(pos, colorHex, count = 14) {
      for (let i = 0; i < count; i++) {
        const mat = new THREE4.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.95,
          blending: THREE4.AdditiveBlending,
          depthWrite: false
        });
        const mesh = new THREE4.Mesh(this.sparkGeo, mat);
        mesh.position.copy(pos);
        const speed = 2.6 + Math.random() * 5.2;
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * Math.PI;
        const vel = new THREE4.Vector3(
          Math.cos(theta) * Math.cos(phi) * speed,
          Math.sin(phi) * speed,
          Math.sin(theta) * Math.cos(phi) * speed
        );
        this.group.add(mesh);
        this.sparks.push({ mesh, vel, life: 0, maxLife: 0.35 + Math.random() * 0.32 });
      }
    }
    spawnShockwave(pos, colorHex, expandSpeed = 9, horizontal = false) {
      const mat = new THREE4.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
        blending: THREE4.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE4.Mesh(this.ringGeo, mat);
      mesh.position.copy(pos);
      if (horizontal) mesh.rotation.x = Math.PI / 2;
      else mesh.rotation.y = Math.PI / 2;
      mesh.scale.setScalar(0.4);
      this.group.add(mesh);
      this.rings.push({ mesh, life: 0, maxLife: 0.52, expandSpeed });
    }
    spawnWaterBlast(from, to, colorHex, onArrive) {
      const mat = new THREE4.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        blending: THREE4.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE4.Mesh(this.orbGeo, mat);
      mesh.position.copy(from);
      this.group.add(mesh);
      this.projectiles.push({
        mesh,
        start: from.clone(),
        end: to.clone(),
        life: 0,
        maxLife: 0.32,
        onArrive
      });
    }
    triggerOceanBurst(center) {
      this.vortexGroup.position.copy(center);
      this.vortexGroup.visible = true;
      this.vortexLife = 1.25;
      this.spawnShockwave(center, "#fbbf24", 15, true);
      this.spawnShockwave(center, "#22d3ee", 12, false);
      this.spawnBurst(center, "#38bdf8", 26);
      this.spawnBurst(center, "#fbbf24", 18);
    }
    update(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.group.remove(s.mesh);
          s.mesh.material.dispose();
          this.sparks.splice(i, 1);
          continue;
        }
        s.mesh.position.addScaledVector(s.vel, dt);
        s.vel.multiplyScalar(0.92);
        const t = 1 - s.life / s.maxLife;
        s.mesh.scale.setScalar(t);
        s.mesh.material.opacity = t;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life += dt;
        if (r.life >= r.maxLife) {
          this.group.remove(r.mesh);
          r.mesh.material.dispose();
          this.rings.splice(i, 1);
          continue;
        }
        const p = r.life / r.maxLife;
        r.mesh.scale.setScalar(0.4 + p * r.expandSpeed * 0.45);
        r.mesh.material.opacity = (1 - p) * 0.85;
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life += dt;
        const p = Math.min(1, pr.life / pr.maxLife);
        pr.mesh.position.lerpVectors(pr.start, pr.end, p);
        pr.mesh.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.35);
        if (p >= 1) {
          const cb = pr.onArrive;
          this.group.remove(pr.mesh);
          pr.mesh.material.dispose();
          this.projectiles.splice(i, 1);
          if (cb) cb();
        }
      }
      if (this.vortexLife > 0) {
        this.vortexLife -= dt;
        this.vortexGroup.rotation.y += dt * 7.5;
        const scale = 1 + (1.25 - this.vortexLife) * 0.65;
        this.vortexGroup.scale.set(scale, 1, scale);
        if (this.vortexLife <= 0) {
          this.vortexGroup.visible = false;
        }
      }
    }
    dispose() {
      this.sparks.forEach((s) => s.mesh.material.dispose());
      this.rings.forEach((r) => r.mesh.material.dispose());
      this.projectiles.forEach((p) => p.mesh.material.dispose());
      this.vortexGroup.children.forEach((c) => {
        if (c.material) c.material.dispose();
      });
      this.sparkGeo.dispose();
      this.ringGeo.dispose();
      this.orbGeo.dispose();
      this.vortexRingGeo.dispose();
    }
  };

  // src/game/engine.ts
  var _projVec = new THREE5.Vector3();
  var _hitPos = new THREE5.Vector3();
  var _camFwd = new THREE5.Vector3();
  var _camFwdXZ = new THREE5.Vector3();
  var _camRightXZ = new THREE5.Vector3();
  var _shoulderPivot = new THREE5.Vector3();
  var _desiredCamPos = new THREE5.Vector3();
  var _lookTarget = new THREE5.Vector3();
  var _tmpDir = new THREE5.Vector3();
  var ARENA_RADIUS = 7.6;
  var ARENA_MIN_Y = -1.05;
  var ARENA_MAX_Y = 3.6;
  function wrapAngle(a) {
    if (!Number.isFinite(a)) return 0;
    return ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  }
  function dampAngle(current, target, lambda, dt) {
    const diff = wrapAngle(target - current);
    return current + diff * (1 - Math.exp(-lambda * dt));
  }
  function yawFromXZ(dx, dz) {
    return Math.atan2(-dz, dx);
  }
  function clampToArena(pos, radius = ARENA_RADIUS) {
    const rSq = pos.x * pos.x + pos.z * pos.z;
    if (rSq > radius * radius) {
      const s = radius / Math.sqrt(rSq);
      pos.x *= s;
      pos.z *= s;
    }
    pos.y = THREE5.MathUtils.clamp(pos.y, ARENA_MIN_Y, ARENA_MAX_Y);
  }
  var AI_TUNING = {
    Easy: { thinkMin: 0.95, thinkSpan: 0.65, dodgeChance: 0.08, defendChance: 0.1, aggro: 0.45, speedMult: 0.78 },
    Normal: { thinkMin: 0.68, thinkSpan: 0.45, dodgeChance: 0.18, defendChance: 0.2, aggro: 0.65, speedMult: 0.92 },
    Hard: { thinkMin: 0.48, thinkSpan: 0.34, dodgeChance: 0.3, defendChance: 0.3, aggro: 0.8, speedMult: 1.05 },
    Expert: { thinkMin: 0.34, thinkSpan: 0.26, dodgeChance: 0.42, defendChance: 0.4, aggro: 0.92, speedMult: 1.15 },
    Legendary: { thinkMin: 0.24, thinkSpan: 0.18, dodgeChance: 0.54, defendChance: 0.48, aggro: 1, speedMult: 1.25 }
  };
  function isRendererSoftwareGl(renderer) {
    try {
      const gl = renderer.getContext();
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || "");
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }
  function createCompatibleWebGLRenderer() {
    const attempts = [
      {
        label: "WebGL Standard",
        make: () => new THREE5.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: "default",
          failIfMajorPerformanceCaveat: false
        })
      },
      {
        label: "WebGL Hemat (tanpa antialias)",
        make: () => new THREE5.WebGLRenderer({
          antialias: false,
          alpha: false,
          precision: "mediump",
          powerPreference: "low-power",
          failIfMajorPerformanceCaveat: false
        })
      },
      {
        label: "WebGL1 Fallback",
        make: () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("webgl", { antialias: false, alpha: false, depth: true }) || canvas.getContext("experimental-webgl");
          if (!ctx) throw new Error("Konteks WebGL1/WebGL2 tidak dapat dibuat oleh browser ini.");
          return new THREE5.WebGLRenderer({ canvas, context: ctx, antialias: false });
        }
      }
    ];
    const errors = [];
    for (const attempt of attempts) {
      try {
        return attempt.make();
      } catch (err) {
        errors.push(`${attempt.label}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    throw new Error(
      `Gagal menginisialisasi WebGL di browser ini. Detail: ${errors.join(" | ")}`
    );
  }
  function emptyCooldowns() {
    return {
      fin_strike: 0,
      aqua_dash: 0,
      bubble_shield: 0,
      water_blast: 0,
      tidal_wave: 0,
      ocean_burst: 0
    };
  }
  function hitEffectColor(fx, fallback) {
    if (fx === "ember_burst") return "#f97316";
    if (fx === "frost_shard") return "#a5f3fc";
    if (fx === "thunder_arc") return "#facc15";
    return fallback;
  }
  var CAM_BOUND_RADIUS = 9.05;
  var CAM_MIN_Y = -1.85;
  var CAM_MAX_Y = 7.4;
  var TPS_DIST_MIN = 3.4;
  var TPS_DIST_MAX = 10.6;
  var TPS_DIST_DEFAULT = 6.2;
  var TPS_PITCH_MIN = -0.36;
  var TPS_PITCH_MAX = 0.62;
  var TPS_SHOULDER_RIGHT = 1.02;
  var TPS_SHOULDER_UP = 0.72;
  var BettaArenaEngine = class {
    constructor(container, initialArena, initialSettings, onSnapshot, onBattleEnd) {
      this.builtArena = null;
      this.currentArenaId = null;
      this.engineMode = "menu";
      this.menuAmbientRigs = [];
      this.showcaseRig = null;
      this.showcaseSpeciesId = "";
      this.showcaseSkin = "none";
      this.showcaseEvolution = 0;
      this.trainingOrb = null;
      this.battleConfig = null;
      this.aiDifficulty = "Normal";
      this.battlePhase = "fighting";
      this.battleTimer = 99;
      this.countdownTimer = 0;
      this.autoBattle = false;
      this.combo = 0;
      this.comboTimer = 0;
      this.trainingHits = 0;
      this.trainingTarget = 12;
      this.aiThinkTimer = 0.55;
      this.aiGoalVec = new THREE5.Vector2(0, 0);
      this.hitstopTimer = 0;
      this.cameraShake = 0;
      this.bannerText = null;
      this.bannerColor = "#fbbf24";
      this.bannerTimer = 0;
      this.floatingDamages = [];
      this.dmgSeq = 1;
      this.dmgExpiries = /* @__PURE__ */ new Map();
      this.cinematicTimer = 0;
      // Player real-time joystick & keyboard movement inputs
      this.joystickVec = { x: 0, y: 0 };
      this.heldKeys = /* @__PURE__ */ new Set();
      // Third-Person Shooter (Free Fire-style) over-the-shoulder camera state
      this.tpsYaw = Math.PI / 2;
      this.tpsPitch = 0.16;
      this.tpsDist = TPS_DIST_DEFAULT;
      this.targetLocked = true;
      this.lastLookDragTime = -10;
      this.showcaseYaw = 0.45;
      this.userZoomOffset = 0;
      this.isDragging = false;
      this.lookPointerId = null;
      this.lastPointerX = 0;
      this.lastPointerY = 0;
      this.activePointers = /* @__PURE__ */ new Map();
      this.lastPinchDist = null;
      this.lockedDragAccum = 0;
      this.camLookTarget = new THREE5.Vector3(0, 0.7, 0);
      this.equippedEffect = "aqua_splash";
      this.frameId = 0;
      this.lastTime = 0;
      this.elapsed = 0;
      this.lastFramePush = 0;
      this.snapshotAccum = 0;
      this.disposed = false;
      this.pendingTimers = /* @__PURE__ */ new Set();
      this.skillsUsedThisBattle = 0;
      this.tick = () => {
        var _a, _b, _c, _d;
        if (this.disposed) return;
        const now = performance.now();
        if (!this.isSoftwareGl && this.settings.fpsCap === 30 && now - this.lastFramePush < 31) {
          this.frameId = requestAnimationFrame(this.tick);
          return;
        }
        this.lastFramePush = now;
        const rawDt = (now - this.lastTime) / 1e3;
        this.lastTime = now;
        const dt = Math.min(rawDt, 0.05);
        this.elapsed += dt;
        if (this.builtArena) {
          updateUnderwaterArena(this.builtArena, dt, this.elapsed, this.settings.particlesEnabled);
        }
        const aspect = this.camera.aspect || 1;
        const portraitFactor = THREE5.MathUtils.clamp((1.05 - aspect) / 0.5, 0, 1);
        if (this.engineMode === "menu") {
          const heroX = THREE5.MathUtils.lerp(1.6, 0, portraitFactor);
          const heroY = THREE5.MathUtils.lerp(0.25, 0.2, portraitFactor);
          this.menuAmbientRigs.forEach((rig, i) => {
            if (i === 0) {
              rig.root.position.x = heroX + Math.sin(this.elapsed * 0.45) * THREE5.MathUtils.lerp(0.65, 0.4, portraitFactor);
              rig.root.position.y = heroY + Math.sin(this.elapsed * 0.8) * 0.3;
              rig.root.rotation.y = Math.PI + 0.32 + Math.sin(this.elapsed * 0.45) * 0.16;
            } else {
              const angle = this.elapsed * (0.22 + i * 0.06) + i * Math.PI;
              rig.root.position.x = Math.cos(angle) * THREE5.MathUtils.lerp(6.2 + i, 4.2 + i * 0.6, portraitFactor);
              rig.root.position.z = -5.2 + Math.sin(angle) * 2.2;
              rig.root.position.y = (i === 1 ? 2.1 : -0.9) + Math.sin(this.elapsed * 1.1 + i) * 0.35;
              rig.root.rotation.y = -angle + Math.PI / 2;
            }
            updateBettaAnimation(rig, dt, this.elapsed);
          });
          const menuFov = THREE5.MathUtils.lerp(44, 58, portraitFactor);
          if (Math.abs(this.camera.fov - menuFov) > 0.2) {
            this.camera.fov = THREE5.MathUtils.damp(this.camera.fov, menuFov, 6, dt);
            this.camera.updateProjectionMatrix();
          }
          this.camera.position.set(
            Math.sin(this.elapsed * 0.15) * THREE5.MathUtils.lerp(1.2, 0.7, portraitFactor),
            THREE5.MathUtils.lerp(1.45, 1.1, portraitFactor) + Math.sin(this.elapsed * 0.22) * 0.25,
            THREE5.MathUtils.lerp(9.4, 11.4, portraitFactor)
          );
          this.camera.lookAt(THREE5.MathUtils.lerp(0.2, 0, portraitFactor), THREE5.MathUtils.lerp(0.2, 0.05, portraitFactor), 0);
        } else if (this.engineMode === "showcase") {
          const showcaseFov = THREE5.MathUtils.lerp(44, 56, portraitFactor);
          if (Math.abs(this.camera.fov - showcaseFov) > 0.2) {
            this.camera.fov = THREE5.MathUtils.damp(this.camera.fov, showcaseFov, 6, dt);
            this.camera.updateProjectionMatrix();
          }
          if (this.showcaseRig) {
            updateBettaAnimation(this.showcaseRig, dt, this.elapsed);
            if (!this.isDragging) {
              this.showcaseYaw += dt * 0.25;
            }
            this.showcaseRig.root.rotation.y = this.showcaseYaw;
          }
          this.camera.position.set(
            0,
            THREE5.MathUtils.lerp(0.85, 0.45, portraitFactor),
            THREE5.MathUtils.lerp(6.2, 7.6, portraitFactor) + this.userZoomOffset * 0.4
          );
          this.camera.lookAt(0, THREE5.MathUtils.lerp(0.25, -0.75, portraitFactor), 0);
        } else {
          if (this.hitstopTimer > 0) {
            this.hitstopTimer -= dt;
          } else {
            if (this.battlePhase === "countdown") {
              this.countdownTimer -= dt;
              if (this.countdownTimer <= 0) this.battlePhase = "fighting";
            } else if (this.battlePhase === "fighting") {
              if (((_a = this.battleConfig) == null ? void 0 : _a.mode) !== "training") {
                this.battleTimer = Math.max(0, this.battleTimer - dt);
                if (this.battleTimer <= 0) {
                  this.finishBattle(this.player.hp / this.player.stats.hp >= this.enemy.hp / this.enemy.stats.hp);
                }
              }
              const pMove = this.autoBattle ? this.runSmartAi(this.player, this.enemy, true, dt) : this.getPlayerMoveInput();
              const eMove = ((_b = this.battleConfig) == null ? void 0 : _b.mode) === "training" ? { x: 0, y: 0 } : this.runSmartAi(this.enemy, this.player, false, dt);
              this.updateFighter(this.player, dt, this.elapsed, pMove, this.enemy, true);
              this.updateFighter(this.enemy, dt, this.elapsed, eMove, this.player, false);
              _tmpDir.subVectors(this.enemy.pos, this.player.pos);
              const bodyDist = _tmpDir.length();
              const minSep = 1.5;
              if (bodyDist < minSep) {
                if (bodyDist > 1e-3) _tmpDir.divideScalar(bodyDist);
                else _tmpDir.set(1, 0, 0);
                const push = (minSep - bodyDist) * 0.5;
                this.player.pos.addScaledVector(_tmpDir, -push);
                clampToArena(this.player.pos, ARENA_RADIUS);
                if (((_c = this.battleConfig) == null ? void 0 : _c.mode) !== "training") {
                  this.enemy.pos.addScaledVector(_tmpDir, push);
                  clampToArena(this.enemy.pos, ARENA_RADIUS);
                }
                if (this.player.rig) this.player.rig.root.position.copy(this.player.pos);
                if (this.enemy.rig) this.enemy.rig.root.position.copy(this.enemy.pos);
              }
            } else if (this.battlePhase !== "paused") {
              this.updateFighter(this.player, dt, this.elapsed, null, this.enemy, true);
              this.updateFighter(this.enemy, dt, this.elapsed, null, this.player, false);
            }
            if (this.battlePhase !== "paused") {
              if (this.trainingOrb) {
                this.trainingOrb.position.set(
                  this.enemy.pos.x,
                  this.enemy.pos.y + Math.sin(this.elapsed * 2.2) * 0.28,
                  this.enemy.pos.z
                );
                this.trainingOrb.rotation.y += dt * 1.4;
                this.trainingOrb.scale.setScalar(THREE5.MathUtils.damp(this.trainingOrb.scale.x, 1, 8, dt));
              }
              this.vfx.update(dt);
            }
          }
          if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) this.combo = 0;
          }
          if (this.bannerTimer > 0) {
            this.bannerTimer -= dt;
            if (this.bannerTimer <= 0) this.bannerText = null;
          }
          let dmgChanged = false;
          for (let i = this.floatingDamages.length - 1; i >= 0; i--) {
            const d = this.floatingDamages[i];
            const left = ((_d = this.dmgExpiries.get(d.id)) != null ? _d : 0) - dt;
            if (left <= 0) {
              this.floatingDamages.splice(i, 1);
              this.dmgExpiries.delete(d.id);
              dmgChanged = true;
            } else {
              this.dmgExpiries.set(d.id, left);
            }
          }
          this.cameraShake = Math.max(0, this.cameraShake - dt * 2.6);
          this.cinematicTimer = Math.max(0, this.cinematicTimer - dt);
          const dxE = this.enemy.pos.x - this.player.pos.x;
          const dyE = this.enemy.pos.y - this.player.pos.y;
          const dzE = this.enemy.pos.z - this.player.pos.z;
          const horizEnemyDist = Math.hypot(dxE, dzE);
          if ((this.targetLocked || this.autoBattle) && horizEnemyDist > 0.2) {
            const aimYaw = yawFromXZ(dxE, dzE);
            const aimPitch = THREE5.MathUtils.clamp(
              THREE5.MathUtils.lerp(0.14, 0.19, portraitFactor) - Math.atan2(dyE, horizEnemyDist) * 0.65,
              TPS_PITCH_MIN + 0.08,
              TPS_PITCH_MAX - 0.1
            );
            this.tpsYaw = dampAngle(this.tpsYaw, aimYaw, 6.2, dt);
            this.tpsPitch = THREE5.MathUtils.damp(this.tpsPitch, aimPitch, 4.5, dt);
          } else if (this.elapsed - this.lastLookDragTime > 0.9 && this.player.vel.x * this.player.vel.x + this.player.vel.z * this.player.vel.z > 0.8 && !this.isDragging) {
            this.tpsYaw = dampAngle(this.tpsYaw, this.player.yaw, 2.2, dt);
          }
          const pSpeed = Math.hypot(this.player.vel.x, this.player.vel.z);
          const baseFov = THREE5.MathUtils.lerp(56, 70, portraitFactor);
          const targetFov = this.cinematicTimer > 0 ? baseFov - 7 : pSpeed > 6.2 || this.player.dodgeTimer > 0 ? baseFov + 5 : baseFov;
          if (Math.abs(this.camera.fov - targetFov) > 0.15) {
            this.camera.fov = THREE5.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
            this.camera.updateProjectionMatrix();
          }
          const cosP = Math.cos(this.tpsPitch);
          const sinP = Math.sin(this.tpsPitch);
          _camFwdXZ.set(Math.cos(this.tpsYaw), 0, -Math.sin(this.tpsYaw));
          _camRightXZ.set(Math.sin(this.tpsYaw), 0, Math.cos(this.tpsYaw));
          _camFwd.set(_camFwdXZ.x * cosP, -sinP, _camFwdXZ.z * cosP).normalize();
          const shoulderRight = THREE5.MathUtils.lerp(TPS_SHOULDER_RIGHT, 0.38, portraitFactor);
          const shoulderUp = THREE5.MathUtils.lerp(TPS_SHOULDER_UP, 0.92, portraitFactor);
          const portraitDistBonus = THREE5.MathUtils.lerp(0, 1.55, portraitFactor);
          const baseDist = this.tpsDist + portraitDistBonus;
          const effectiveDist = this.cinematicTimer > 0 ? Math.max(TPS_DIST_MIN, baseDist - 1.4) : baseDist;
          _shoulderPivot.copy(this.player.pos).addScaledVector(_camRightXZ, shoulderRight).addScaledVector(THREE5.Object3D.DEFAULT_UP, shoulderUp);
          _desiredCamPos.copy(_shoulderPivot).addScaledVector(_camFwd, -effectiveDist);
          const rayBackX = _desiredCamPos.x - _shoulderPivot.x;
          const rayBackY = _desiredCamPos.y - _shoulderPivot.y;
          const rayBackZ = _desiredCamPos.z - _shoulderPivot.z;
          let safeT = 1;
          if (rayBackY < -1e-3 && _desiredCamPos.y < CAM_MIN_Y) {
            safeT = Math.min(safeT, (CAM_MIN_Y - _shoulderPivot.y) / rayBackY);
          } else if (rayBackY > 1e-3 && _desiredCamPos.y > CAM_MAX_Y) {
            safeT = Math.min(safeT, (CAM_MAX_Y - _shoulderPivot.y) / rayBackY);
          }
          const a = rayBackX * rayBackX + rayBackZ * rayBackZ;
          if (a > 1e-4) {
            const b = 2 * (_shoulderPivot.x * rayBackX + _shoulderPivot.z * rayBackZ);
            const c = _shoulderPivot.x * _shoulderPivot.x + _shoulderPivot.z * _shoulderPivot.z - CAM_BOUND_RADIUS * CAM_BOUND_RADIUS;
            const disc = b * b - 4 * a * c;
            if (disc >= 0) {
              const tWall = (-b + Math.sqrt(disc)) / (2 * a);
              if (tWall >= 0 && tWall < safeT) safeT = tWall;
            }
          }
          safeT = THREE5.MathUtils.clamp(safeT, 2.1 / Math.max(2.1, effectiveDist), 1);
          _desiredCamPos.set(
            _shoulderPivot.x + rayBackX * safeT,
            Math.max(CAM_MIN_Y, Math.min(CAM_MAX_Y, _shoulderPivot.y + rayBackY * safeT)),
            _shoulderPivot.z + rayBackZ * safeT
          );
          if (this.cameraShake > 1e-3) {
            _desiredCamPos.x += (Math.random() - 0.5) * this.cameraShake;
            _desiredCamPos.y += (Math.random() - 0.5) * this.cameraShake * 0.7;
            _desiredCamPos.z += (Math.random() - 0.5) * this.cameraShake;
          }
          this.camera.position.x = THREE5.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 10, dt);
          this.camera.position.y = THREE5.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 10, dt);
          this.camera.position.z = THREE5.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 10, dt);
          _lookTarget.copy(_shoulderPivot).addScaledVector(_camFwd, 11.5);
          if (this.targetLocked || this.autoBattle) {
            _lookTarget.lerp(this.enemy.pos, THREE5.MathUtils.lerp(0.58, 0.72, portraitFactor));
          }
          _lookTarget.y -= THREE5.MathUtils.lerp(0, 0.32, portraitFactor);
          this.camLookTarget.x = THREE5.MathUtils.damp(this.camLookTarget.x, _lookTarget.x, 12, dt);
          this.camLookTarget.y = THREE5.MathUtils.damp(this.camLookTarget.y, _lookTarget.y, 12, dt);
          this.camLookTarget.z = THREE5.MathUtils.damp(this.camLookTarget.z, _lookTarget.z, 12, dt);
          this.camera.lookAt(this.camLookTarget);
          this.snapshotAccum += dt;
          if (this.snapshotAccum >= 0.06 || dmgChanged) {
            this.snapshotAccum = 0;
            this.emitSnapshot();
          }
        }
        this.renderer.render(this.scene, this.camera);
        if (this.isSoftwareGl) {
          this.afterDraw(this.tick);
        } else {
          this.frameId = requestAnimationFrame(this.tick);
        }
      };
      this.onPointerDown = (e) => {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activePointers.size === 2) {
          const pts = Array.from(this.activePointers.values());
          this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          this.lookPointerId = null;
          return;
        }
        this.isDragging = true;
        this.lookPointerId = e.pointerId;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.lockedDragAccum = 0;
        audioEngine.unlock();
      };
      this.onPointerMove = (e) => {
        if (this.activePointers.has(e.pointerId)) {
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (this.activePointers.size >= 2 && this.engineMode === "battle") {
          const pts = Array.from(this.activePointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (this.lastPinchDist !== null) {
            const delta = (this.lastPinchDist - dist) * 0.024;
            this.tpsDist = THREE5.MathUtils.clamp(this.tpsDist + delta, TPS_DIST_MIN, TPS_DIST_MAX);
          }
          this.lastPinchDist = dist;
          return;
        }
        if (!this.isDragging || this.lookPointerId !== null && e.pointerId !== this.lookPointerId) return;
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        if (this.engineMode === "showcase") {
          this.showcaseYaw += dx * 0.01;
        } else if (this.engineMode === "battle") {
          this.rotateCamera(dx, dy);
        }
      };
      this.onPointerUp = (e) => {
        this.activePointers.delete(e.pointerId);
        if (this.activePointers.size < 2) {
          this.lastPinchDist = null;
        }
        if (this.lookPointerId === e.pointerId) {
          this.lookPointerId = null;
          this.isDragging = false;
          this.lockedDragAccum = 0;
        }
      };
      this.onWheel = (e) => {
        if (this.engineMode === "showcase") {
          this.userZoomOffset = THREE5.MathUtils.clamp(this.userZoomOffset + e.deltaY * 4e-3, -2.2, 3);
        } else if (this.engineMode === "battle") {
          this.tpsDist = THREE5.MathUtils.clamp(this.tpsDist + e.deltaY * 45e-4, TPS_DIST_MIN, TPS_DIST_MAX);
        }
      };
      this.onResize = () => {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      };
      this.onKeyDown = (e) => {
        this.heldKeys.add(e.code);
        if (this.engineMode !== "battle") return;
        if (e.code === "Escape") {
          this.togglePause();
          return;
        }
        if (e.code === "KeyF" || e.code === "Tab") {
          e.preventDefault();
          this.toggleTargetLock();
          return;
        }
        if (e.code === "KeyJ" || e.code === "Space") this.triggerPlayerAction("attack");
        else if (e.code === "Digit1" || e.code === "KeyK") this.triggerPlayerAction("skill1");
        else if (e.code === "Digit2" || e.code === "KeyL") this.triggerPlayerAction("skill2");
        else if (e.code === "KeyE") this.triggerPlayerAction("defend");
        else if (e.code === "ShiftLeft" || e.code === "KeyQ") this.triggerPlayerAction("dodge");
        else if (e.code === "KeyU" || e.code === "KeyR") this.triggerPlayerAction("ultimate");
        else if (e.code === "Equal" || e.code === "NumpadAdd") this.adjustCameraZoom(-0.8);
        else if (e.code === "Minus" || e.code === "NumpadSubtract") this.adjustCameraZoom(0.8);
      };
      this.onKeyUp = (e) => {
        this.heldKeys.delete(e.code);
      };
      this.onWindowBlur = () => {
        this.heldKeys.clear();
        this.activePointers.clear();
        this.lastPinchDist = null;
        this.isDragging = false;
        this.lookPointerId = null;
        this.joystickVec.x = 0;
        this.joystickVec.y = 0;
      };
      this.container = container;
      this.settings = initialSettings;
      this.onSnapshot = onSnapshot;
      this.onBattleEnd = onBattleEnd;
      this.renderer = createCompatibleWebGLRenderer();
      this.isSoftwareGl = isRendererSoftwareGl(this.renderer);
      this.renderer.outputColorSpace = THREE5.SRGBColorSpace;
      this.renderer.toneMapping = THREE5.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.14;
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE5.PCFSoftShadowMap;
      const w = Math.max(1, container.clientWidth || window.innerWidth || 360);
      const h = Math.max(1, container.clientHeight || window.innerHeight || 640);
      this.renderer.setSize(w, h);
      container.appendChild(this.renderer.domElement);
      try {
        this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy() || 1;
      } catch {
        this.maxAnisotropy = 1;
      }
      this.scene = new THREE5.Scene();
      this.camera = new THREE5.PerspectiveCamera(58, w / h, 0.1, 140);
      this.camera.position.set(0, 1.35, 11.8);
      try {
        const pmrem = new THREE5.PMREMGenerator(this.renderer);
        this.scene.environment = pmrem.fromScene(new import_RoomEnvironment.RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
      } catch (envErr) {
        console.warn("[BettaArena] RoomEnvironment skipped on this GPU:", envErr);
      }
      this.renderer.domElement.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.hemiLight = new THREE5.HemisphereLight("#38bdf8", "#0f3d56", 1.15);
      this.scene.add(this.hemiLight);
      this.keyLight = new THREE5.DirectionalLight("#fff5d9", 2.4);
      this.keyLight.position.set(5, 11, 9);
      this.keyLight.castShadow = !this.isSoftwareGl && initialSettings.graphicsQuality !== "low";
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 36;
      this.keyLight.shadow.camera.left = -11;
      this.keyLight.shadow.camera.right = 11;
      this.keyLight.shadow.camera.top = 10;
      this.keyLight.shadow.camera.bottom = -10;
      this.keyLight.shadow.bias = -5e-4;
      this.keyLight.shadow.normalBias = 0.02;
      this.scene.add(this.keyLight);
      this.rimLight = new THREE5.DirectionalLight("#22d3ee", 1.6);
      this.rimLight.position.set(-7, 6, -8);
      this.scene.add(this.rimLight);
      this.shadowTex = createContactShadowTexture();
      this.shadowGeo = new THREE5.PlaneGeometry(3.2, 1.8);
      this.shadowGeo.rotateX(-Math.PI / 2);
      this.vfx = new BattleVfxManager();
      this.scene.add(this.vfx.group);
      this.player = this.makeEmptyFighter(0, 4.2, Math.PI / 2, false);
      this.enemy = this.makeEmptyFighter(0, -4.2, -Math.PI / 2, false);
      this.loadArena(initialArena);
      this.setupListeners();
      if (!this.isSoftwareGl) {
        try {
          this.renderer.compile(this.scene, this.camera);
        } catch (cmpErr) {
          console.warn("[BettaArena] Pre-compile skipped:", cmpErr);
        }
      }
      this.lastTime = performance.now();
      this.tick();
    }
    makeEmptyFighter(startX, startZ, yaw, isBoss) {
      return {
        rig: null,
        shadow: null,
        speciesId: "blue_veiltail",
        name: "",
        level: 1,
        stats: { hp: 260, attack: 32, defense: 18, speed: 30, stamina: 100, critRate: 0.1, critDamage: 1.65 },
        hp: 260,
        stamina: 100,
        ultimate: 0,
        shieldTimer: 0,
        defendTimer: 0,
        dodgeTimer: 0,
        invulnTimer: 0,
        pos: new THREE5.Vector3(startX, 0.65, startZ),
        vel: new THREE5.Vector3(0, 0, 0),
        targetPos: null,
        cooldowns: emptyCooldowns(),
        equippedSkills: ["aqua_dash", "bubble_shield"],
        actionLock: 0,
        isBoss,
        aiState: "Approach",
        yaw,
        pitch: 0
      };
    }
    createShadowMesh() {
      const mat = new THREE5.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.52
      });
      const mesh = new THREE5.Mesh(this.shadowGeo, mat);
      mesh.position.y = -2.3;
      this.scene.add(mesh);
      return mesh;
    }
    setMoveInput(x, y) {
      this.joystickVec.x = THREE5.MathUtils.clamp(x, -1, 1);
      this.joystickVec.y = THREE5.MathUtils.clamp(y, -1, 1);
    }
    rotateCamera(dx, dy) {
      if (this.engineMode !== "battle") return;
      const yawSens = 56e-4;
      const pitchSens = 44e-4;
      this.tpsYaw = wrapAngle(this.tpsYaw - dx * yawSens);
      this.tpsPitch = THREE5.MathUtils.clamp(this.tpsPitch + dy * pitchSens, TPS_PITCH_MIN, TPS_PITCH_MAX);
      this.lastLookDragTime = this.elapsed;
      if (this.targetLocked) {
        this.lockedDragAccum += Math.hypot(dx, dy);
        if (this.lockedDragAccum > 18) {
          this.targetLocked = false;
          this.lockedDragAccum = 0;
          this.emitSnapshot();
        }
      }
    }
    adjustCameraZoom(deltaDist) {
      if (this.engineMode === "showcase") {
        this.userZoomOffset = THREE5.MathUtils.clamp(this.userZoomOffset + deltaDist, -2.2, 3);
        return;
      }
      this.tpsDist = THREE5.MathUtils.clamp(this.tpsDist + deltaDist, TPS_DIST_MIN, TPS_DIST_MAX);
      this.emitSnapshot();
    }
    toggleTargetLock() {
      this.targetLocked = !this.targetLocked;
      this.lockedDragAccum = 0;
      if (this.targetLocked) {
        const dx = this.enemy.pos.x - this.player.pos.x;
        const dz = this.enemy.pos.z - this.player.pos.z;
        this.tpsYaw = yawFromXZ(dx, dz);
        this.spawnFloatingText(this.enemy.pos, "LOCKED", "#22d3ee", false);
      }
      audioEngine.playClick();
      this.emitSnapshot();
    }
    applySettings(settings, effect) {
      const qualityChanged = settings.graphicsQuality !== this.settings.graphicsQuality;
      this.settings = settings;
      this.equippedEffect = effect;
      if (!this.isSoftwareGl) {
        const pr = settings.graphicsQuality === "low" ? 1 : settings.graphicsQuality === "medium" ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2);
        this.renderer.setPixelRatio(pr);
        this.keyLight.castShadow = settings.graphicsQuality !== "low";
        this.renderer.shadowMap.needsUpdate = true;
      }
      if (qualityChanged && this.currentArenaId) {
        this.loadArena(this.currentArenaId, true);
      }
    }
    loadArena(arenaId, force = false) {
      var _a;
      if (this.currentArenaId === arenaId && !force) return;
      if (this.builtArena) {
        this.scene.remove(this.builtArena.group);
        disposeUnderwaterArena(this.builtArena);
        this.builtArena = null;
      }
      const def = (_a = ARENA_BY_ID[arenaId]) != null ? _a : ARENA_BY_ID.coral_arena;
      this.currentArenaId = def.id;
      this.scene.background = new THREE5.Color(def.fogColor);
      this.scene.fog = new THREE5.FogExp2(def.fogColor, def.fogDensity);
      this.hemiLight.color.set(def.hemiSkyColor);
      this.hemiLight.groundColor.set(def.hemiGroundColor);
      this.hemiLight.intensity = def.hemiIntensity;
      this.keyLight.color.set(def.keyLightColor);
      this.keyLight.intensity = def.keyLightIntensity;
      this.rimLight.color.set(def.rimLightColor);
      this.rimLight.intensity = def.rimLightIntensity;
      this.builtArena = buildUnderwaterArena(def, this.maxAnisotropy, this.settings.graphicsQuality);
      this.scene.add(this.builtArena.group);
    }
    enterMenuMode(activeBetta, arenaId) {
      var _a, _b, _c, _d;
      this.clearBattleEntities();
      this.clearShowcase();
      this.clearMenuAmbient();
      this.engineMode = "menu";
      this.loadArena(arenaId);
      this.joystickVec.x = 0;
      this.joystickVec.y = 0;
      const sp = (_b = BETTA_BY_ID[(_a = activeBetta == null ? void 0 : activeBetta.speciesId) != null ? _a : "blue_veiltail"]) != null ? _b : BETTA_BY_ID.blue_veiltail;
      const heroRig = createBettaModel(sp, this.maxAnisotropy, {
        evolution: (_c = activeBetta == null ? void 0 : activeBetta.evolution) != null ? _c : 0,
        skin: (_d = activeBetta == null ? void 0 : activeBetta.skin) != null ? _d : "none"
      });
      heroRig.root.position.set(1.5, 0.35, 0.4);
      heroRig.root.rotation.y = Math.PI + 0.3;
      this.scene.add(heroRig.root);
      this.menuAmbientRigs.push(heroRig);
      const bgIds = ["red_veiltail", "cosmic_betta", "blue_halfmoon"].filter((id) => id !== sp.id);
      bgIds.slice(0, 2).forEach((id, i) => {
        const rSp = BETTA_BY_ID[id];
        const rig = createBettaModel(rSp, this.maxAnisotropy);
        rig.root.position.set(i === 0 ? -5.8 : 5.2, i === 0 ? 1.8 : -0.6, i === 0 ? -5.5 : -6.2);
        rig.root.scale.multiplyScalar(0.75);
        this.scene.add(rig.root);
        this.menuAmbientRigs.push(rig);
      });
    }
    enterShowcaseMode(speciesId, evolution = 0, skin = "none") {
      var _a;
      this.clearBattleEntities();
      this.clearMenuAmbient();
      this.engineMode = "showcase";
      if (this.showcaseRig && this.showcaseSpeciesId === speciesId && this.showcaseSkin === skin && this.showcaseEvolution === evolution) {
        return;
      }
      this.clearShowcase();
      const sp = (_a = BETTA_BY_ID[speciesId]) != null ? _a : BETTA_BY_ID.blue_veiltail;
      this.showcaseSpeciesId = sp.id;
      this.showcaseSkin = skin;
      this.showcaseEvolution = evolution;
      this.showcaseRig = createBettaModel(sp, this.maxAnisotropy, { evolution, skin });
      this.showcaseRig.root.position.set(0, 0.35, 0);
      this.scene.add(this.showcaseRig.root);
      this.showcaseYaw = 0.4;
    }
    startBattle(playerBetta, config) {
      var _a, _b, _c, _d, _e, _f, _g;
      this.clearMenuAmbient();
      this.clearShowcase();
      this.clearBattleEntities();
      this.engineMode = "battle";
      this.battleConfig = config;
      this.aiDifficulty = (_a = config.aiDifficulty) != null ? _a : config.bossId ? "Hard" : "Normal";
      this.finalResult = void 0;
      this.floatingDamages = [];
      this.dmgExpiries.clear();
      this.skillsUsedThisBattle = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.trainingHits = 0;
      this.trainingTarget = 12;
      this.battleTimer = 99;
      this.autoBattle = false;
      this.cinematicTimer = 0;
      this.tpsYaw = Math.PI / 2;
      this.tpsPitch = 0.16;
      this.tpsDist = TPS_DIST_DEFAULT;
      this.targetLocked = true;
      this.lastLookDragTime = -10;
      this.lockedDragAccum = 0;
      this.userZoomOffset = 0;
      this.joystickVec.x = 0;
      this.joystickVec.y = 0;
      this.loadArena(config.arenaId);
      const arenaDef = (_b = ARENA_BY_ID[config.arenaId]) != null ? _b : ARENA_BY_ID.coral_arena;
      audioEngine.startMusic("arena", arenaDef.musicRootHz, arenaDef.musicTempo);
      const pSp = (_c = BETTA_BY_ID[playerBetta.speciesId]) != null ? _c : BETTA_BY_ID.blue_veiltail;
      const pStats = computeBettaStats(playerBetta);
      const pRig = createBettaModel(pSp, this.maxAnisotropy, {
        evolution: playerBetta.evolution,
        skin: playerBetta.skin
      });
      const pShadow = this.createShadowMesh();
      this.scene.add(pRig.root);
      this.player = {
        rig: pRig,
        shadow: pShadow,
        speciesId: pSp.id,
        name: pSp.name,
        level: playerBetta.level,
        stats: pStats,
        hp: pStats.hp,
        stamina: pStats.stamina,
        ultimate: 30,
        shieldTimer: 0,
        defendTimer: 0,
        dodgeTimer: 0,
        invulnTimer: 0,
        pos: new THREE5.Vector3(0, 0.72, 4.2),
        vel: new THREE5.Vector3(0, 0, 0),
        targetPos: null,
        cooldowns: emptyCooldowns(),
        equippedSkills: [...playerBetta.equippedSkills],
        actionLock: 0,
        isBoss: false,
        aiState: "Manual",
        yaw: Math.PI / 2,
        pitch: 0
      };
      pRig.root.position.copy(this.player.pos);
      pRig.root.rotation.set(0, this.player.yaw, 0);
      this.camera.fov = 56;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(1.02, 2.45, 10.1);
      this.camLookTarget.set(0, 0.75, -3.8);
      this.camera.lookAt(this.camLookTarget);
      const eSp = (_d = BETTA_BY_ID[config.enemySpeciesId]) != null ? _d : BETTA_BY_ID.red_veiltail;
      const eStats = computeEnemyStats(
        eSp.id,
        config.enemyLevel,
        (_e = config.enemyHpMult) != null ? _e : 1,
        (_f = config.enemyAtkMult) != null ? _f : 1,
        (_g = config.enemyDefMult) != null ? _g : 1
      );
      const eShadow = this.createShadowMesh();
      if (config.mode === "training") {
        const orbGeo = new THREE5.IcosahedronGeometry(1.12, 2);
        const orbMat = new THREE5.MeshPhysicalMaterial({
          color: "#22d3ee",
          emissive: new THREE5.Color("#0284c7"),
          emissiveIntensity: 0.7,
          roughness: 0.14,
          metalness: 0.3,
          clearcoat: 1,
          transparent: true,
          opacity: 0.9
        });
        this.trainingOrb = new THREE5.Mesh(orbGeo, orbMat);
        this.trainingOrb.position.set(0, 0.75, -3.8);
        this.scene.add(this.trainingOrb);
        this.enemy = {
          ...this.makeEmptyFighter(0, -3.8, -Math.PI / 2, false),
          shadow: eShadow,
          speciesId: eSp.id,
          name: config.enemyName,
          level: config.enemyLevel,
          stats: { ...eStats, hp: 9999 },
          hp: 9999,
          aiState: "Target"
        };
      } else {
        const eRig = createBettaModel(eSp, this.maxAnisotropy, {
          isBoss: Boolean(config.bossId),
          evolution: config.enemyLevel >= 30 ? 2 : config.enemyLevel >= 12 ? 1 : 0
        });
        eRig.root.rotation.y = -Math.PI / 2;
        this.scene.add(eRig.root);
        this.enemy = {
          rig: eRig,
          shadow: eShadow,
          speciesId: eSp.id,
          name: config.enemyName,
          level: config.enemyLevel,
          stats: eStats,
          hp: eStats.hp,
          stamina: eStats.stamina,
          ultimate: 0,
          shieldTimer: 0,
          defendTimer: 0,
          dodgeTimer: 0,
          invulnTimer: 0,
          pos: new THREE5.Vector3(0, 0.72, -4.2),
          vel: new THREE5.Vector3(0, 0, 0),
          targetPos: null,
          cooldowns: emptyCooldowns(),
          equippedSkills: [eSp.signatureSkill, "bubble_shield"],
          actionLock: 0,
          isBoss: Boolean(config.bossId),
          aiState: "Approach",
          yaw: -Math.PI / 2,
          pitch: 0
        };
        eRig.root.position.copy(this.enemy.pos);
      }
      this.battlePhase = "countdown";
      this.countdownTimer = 0.95;
      this.showBanner(
        config.bossId ? `BOSS: ${config.enemyName}` : config.mode === "training" ? "TRAINING START" : "FIGHT!",
        config.bossId ? "#f43f5e" : "#22d3ee",
        0.95
      );
      this.emitSnapshot();
    }
    togglePause() {
      if (this.engineMode !== "battle") return;
      if (this.battlePhase === "fighting") this.battlePhase = "paused";
      else if (this.battlePhase === "paused") this.battlePhase = "fighting";
      this.emitSnapshot();
    }
    toggleAutoBattle() {
      this.autoBattle = !this.autoBattle;
      this.emitSnapshot();
    }
    triggerPlayerAction(action) {
      if (this.engineMode !== "battle" || this.battlePhase !== "fighting") return;
      audioEngine.unlock();
      if (action === "attack") this.executeSkill(this.player, this.enemy, "fin_strike", true);
      else if (action === "skill1") this.executeSkill(this.player, this.enemy, this.player.equippedSkills[0], true);
      else if (action === "skill2") this.executeSkill(this.player, this.enemy, this.player.equippedSkills[1], true);
      else if (action === "ultimate") this.executeUltimate(this.player, this.enemy, true);
      else if (action === "defend") this.executeDefend(this.player, true);
      else if (action === "dodge") this.executeDodge(this.player, true);
    }
    distBetween(a, b) {
      return a.pos.distanceTo(b.pos);
    }
    executeDefend(actor, isPlayer) {
      if (actor.actionLock > 0 || actor.stamina < 9) return;
      actor.stamina -= 9;
      actor.defendTimer = 1.65;
      actor.actionLock = 0.42;
      actor.targetPos = null;
      if (actor.rig) {
        triggerBettaAnim(actor.rig, "defend", 1.65);
        actor.rig.shieldMesh.visible = true;
      }
      if (isPlayer) audioEngine.playBubble();
      this.spawnFloatingText(actor.pos, "DEFEND", "#67e8f9", false);
    }
    executeDodge(actor, isPlayer) {
      if (actor.actionLock > 0 || actor.stamina < 13) return;
      actor.stamina -= 13;
      actor.dodgeTimer = 0.45;
      actor.invulnTimer = 0.5;
      actor.actionLock = 0.38;
      const tgt = new THREE5.Vector3().copy(actor.pos);
      if (isPlayer) {
        _camFwdXZ.set(Math.cos(this.tpsYaw), 0, -Math.sin(this.tpsYaw));
        _camRightXZ.set(Math.sin(this.tpsYaw), 0, Math.cos(this.tpsYaw));
        const move = this.getPlayerMoveInput();
        if (Math.hypot(move.x, move.y) > 0.2) {
          tgt.addScaledVector(_camRightXZ, move.x * 2.8);
          tgt.addScaledVector(_camFwdXZ, move.y * 2.8);
        } else {
          tgt.addScaledVector(_camRightXZ, (Math.random() > 0.5 ? 1 : -1) * 2.2);
          tgt.addScaledVector(_camFwdXZ, -1.6);
        }
        tgt.y += Math.random() > 0.5 ? 0.55 : -0.45;
      } else {
        _tmpDir.subVectors(actor.pos, this.player.pos);
        _tmpDir.y = 0;
        if (_tmpDir.lengthSq() < 1e-3) _tmpDir.set(1, 0, 0);
        _tmpDir.normalize();
        const perpX = -_tmpDir.z * (Math.random() > 0.5 ? 1 : -1);
        const perpZ = _tmpDir.x * (Math.random() > 0.5 ? 1 : -1);
        tgt.x += _tmpDir.x * 1.4 + perpX * 2.3;
        tgt.z += _tmpDir.z * 1.4 + perpZ * 2.3;
        tgt.y += Math.random() > 0.5 ? 0.6 : -0.5;
      }
      clampToArena(tgt, ARENA_RADIUS);
      actor.targetPos = tgt;
      if (actor.rig) triggerBettaAnim(actor.rig, "dodge", 0.46);
      this.vfx.spawnBurst(actor.pos, "#e0f2fe", 8);
      if (isPlayer) audioEngine.playBubble();
      this.spawnFloatingText(actor.pos, "DODGE", "#bae6fd", false);
    }
    scheduleBattleTimer(fn, ms) {
      const id = window.setTimeout(() => {
        this.pendingTimers.delete(id);
        if (this.disposed || this.battlePhase !== "fighting") return;
        fn();
      }, ms);
      this.pendingTimers.add(id);
    }
    clearPendingTimers() {
      this.pendingTimers.forEach((id) => window.clearTimeout(id));
      this.pendingTimers.clear();
    }
    executeSkill(attacker, defender, skillId, isPlayer) {
      const skill = SKILLS[skillId];
      if (!skill) return;
      if (attacker.actionLock > 0 || attacker.cooldowns[skillId] > 0) return;
      if (attacker.stamina < skill.staminaCost) {
        if (isPlayer) this.spawnFloatingText(attacker.pos, "LOW STAMINA", "#fbbf24", false);
        return;
      }
      attacker.stamina -= skill.staminaCost;
      attacker.cooldowns[skillId] = skill.cooldown;
      if (isPlayer && skillId !== "fin_strike") this.skillsUsedThisBattle += 1;
      const dist = this.distBetween(attacker, defender);
      _tmpDir.subVectors(defender.pos, attacker.pos);
      if (_tmpDir.lengthSq() < 1e-4) {
        _tmpDir.set(Math.cos(attacker.yaw), 0, -Math.sin(attacker.yaw));
      } else {
        _tmpDir.normalize();
      }
      attacker.yaw = yawFromXZ(_tmpDir.x, _tmpDir.z);
      if (skillId === "bubble_shield") {
        attacker.shieldTimer = 4.2;
        attacker.actionLock = 0.42;
        if (attacker.rig) {
          triggerBettaAnim(attacker.rig, "skill", 0.55);
          attacker.rig.shieldMesh.visible = true;
        }
        this.vfx.spawnShockwave(attacker.pos, "#a5f3fc", 6.5, true);
        audioEngine.playSkill("shield");
        this.spawnFloatingText(attacker.pos, "WATER SHIELD", "#a5f3fc", false);
        return;
      }
      if (skillId === "fin_strike") {
        attacker.actionLock = 0.36;
        const stepDist = Math.min(2.4, Math.max(0.7, dist - 1.55));
        const tgt = attacker.pos.clone().addScaledVector(_tmpDir, stepDist);
        clampToArena(tgt, ARENA_RADIUS);
        attacker.targetPos = tgt;
        if (attacker.rig) triggerBettaAnim(attacker.rig, "attack", 0.4);
        this.scheduleBattleTimer(() => {
          if (this.distBetween(attacker, defender) <= skill.range) {
            this.applyDamage(attacker, defender, skill.powerMultiplier, isPlayer, false, skill.accentColor);
          } else {
            this.spawnFloatingText(attacker.pos, "OUT OF RANGE", "#94a3b8", false);
            audioEngine.playBubble();
          }
        }, 150);
        return;
      }
      if (skillId === "aqua_dash") {
        attacker.actionLock = 0.56;
        const stepDist = Math.min(6.4, Math.max(3, dist - 1.35));
        const tgt = attacker.pos.clone().addScaledVector(_tmpDir, stepDist);
        tgt.y = defender.pos.y;
        clampToArena(tgt, ARENA_RADIUS);
        attacker.targetPos = tgt;
        if (attacker.rig) triggerBettaAnim(attacker.rig, "dash", 0.54);
        audioEngine.playSkill("dash");
        this.vfx.spawnBurst(attacker.pos, "#22d3ee", 14);
        this.scheduleBattleTimer(() => {
          if (this.distBetween(attacker, defender) <= 3.6) {
            this.applyDamage(attacker, defender, skill.powerMultiplier, isPlayer, false, "#22d3ee");
          } else {
            this.spawnFloatingText(attacker.pos, "MISS", "#94a3b8", false);
          }
        }, 210);
        return;
      }
      if (skillId === "water_blast") {
        attacker.actionLock = 0.48;
        if (attacker.rig) triggerBettaAnim(attacker.rig, "skill", 0.5);
        audioEngine.playSkill("blast");
        this.vfx.spawnWaterBlast(attacker.pos, defender.pos, "#38bdf8", () => {
          if (this.disposed || this.battlePhase !== "fighting") return;
          if (this.distBetween(attacker, defender) <= skill.range + 1.4) {
            this.applyDamage(attacker, defender, skill.powerMultiplier, isPlayer, false, "#38bdf8");
          }
        });
        return;
      }
      if (skillId === "tidal_wave") {
        attacker.actionLock = 0.85;
        const stepDist = Math.min(4.4, Math.max(1.1, dist - 1.5));
        const tgt = attacker.pos.clone().addScaledVector(_tmpDir, stepDist);
        tgt.y = defender.pos.y;
        clampToArena(tgt, ARENA_RADIUS);
        attacker.targetPos = tgt;
        if (attacker.rig) triggerBettaAnim(attacker.rig, "fin_storm", 0.82);
        audioEngine.playSkill("wave");
        this.showBanner("FIN STORM", "#facc15", 0.85);
        this.vfx.spawnShockwave(attacker.pos, "#22d3ee", 11, true);
        [140, 320, 500].forEach((delay, idx) => {
          this.scheduleBattleTimer(() => {
            if (this.distBetween(attacker, defender) <= skill.range) {
              this.vfx.spawnShockwave(defender.pos, idx === 2 ? "#fbbf24" : "#22d3ee", 7 + idx * 2, false);
              this.applyDamage(
                attacker,
                defender,
                skill.powerMultiplier * (idx === 2 ? 0.44 : 0.3),
                isPlayer,
                false,
                idx === 2 ? "#fbbf24" : "#facc15"
              );
            } else if (idx === 0) {
              this.spawnFloatingText(attacker.pos, "OUT OF RANGE", "#94a3b8", false);
            }
          }, delay);
        });
      }
    }
    executeUltimate(attacker, defender, isPlayer) {
      if (attacker.ultimate < 100 || attacker.actionLock > 0) return;
      attacker.ultimate = 0;
      attacker.actionLock = 1.25;
      attacker.invulnTimer = 1.25;
      if (isPlayer) this.skillsUsedThisBattle += 1;
      this.cinematicTimer = 1.35;
      if (attacker.rig) triggerBettaAnim(attacker.rig, "ultimate", 1.2);
      audioEngine.playSkill("ultimate");
      this.showBanner("OCEAN RAGNAROK", "#fbbf24", 1.4);
      this.vfx.triggerOceanBurst(defender.pos);
      this.scheduleBattleTimer(() => {
        this.applyDamage(attacker, defender, 3.65, isPlayer, true, "#fbbf24");
      }, 520);
    }
    applyDamage(attacker, defender, mult, attackerIsPlayer, isUltimate, fxColor) {
      var _a, _b, _c, _d, _e;
      if (defender.invulnTimer > 0 && !isUltimate) {
        this.spawnFloatingText(defender.pos, "DODGED", "#a5f3fc", false);
        return;
      }
      const aSp = (_a = BETTA_BY_ID[attacker.speciesId]) != null ? _a : BETTA_BY_ID.blue_veiltail;
      const dSp = (_b = BETTA_BY_ID[defender.speciesId]) != null ? _b : BETTA_BY_ID.red_veiltail;
      const elInfo = getElementMultiplier(aSp.element, dSp.element);
      const rawBase = Math.max(8, attacker.stats.attack * mult - defender.stats.defense * 0.42);
      const variance = 0.92 + Math.random() * 0.16;
      const isCrit = isUltimate || Math.random() < attacker.stats.critRate;
      let dmg = rawBase * variance * elInfo.multiplier * (isCrit ? attacker.stats.critDamage : 1);
      if (defender.shieldTimer > 0) dmg *= 0.4;
      else if (defender.defendTimer > 0) dmg *= 0.52;
      const finalDmg = Math.max(5, Math.round(dmg));
      defender.hp = Math.max(0, defender.hp - finalDmg);
      attacker.ultimate = Math.min(100, attacker.ultimate + (isUltimate ? 0 : 13));
      defender.ultimate = Math.min(100, defender.ultimate + 8);
      if (attackerIsPlayer) {
        this.combo += 1;
        this.comboTimer = 2.6;
        if (((_c = this.battleConfig) == null ? void 0 : _c.mode) === "training") {
          this.trainingHits += 1;
        }
      }
      const burstColor = attackerIsPlayer ? hitEffectColor(this.equippedEffect, fxColor) : fxColor;
      _hitPos.copy(defender.pos).lerp(attacker.pos, 0.2);
      this.vfx.spawnBurst(_hitPos, burstColor, isCrit ? 22 : 12);
      if (isCrit) this.vfx.spawnShockwave(_hitPos, "#fbbf24", 8.5, false);
      audioEngine.playAttack(isCrit);
      if (defender.rig) {
        defender.rig.hitFlash = 1;
        if (defender.hp <= 0) triggerBettaAnim(defender.rig, "defeat", 99);
        else triggerBettaAnim(defender.rig, "hit", 0.34);
      }
      if (this.trainingOrb && attackerIsPlayer) {
        this.trainingOrb.scale.setScalar(1.24);
      }
      _tmpDir.subVectors(defender.pos, attacker.pos);
      _tmpDir.y = 0;
      if (_tmpDir.lengthSq() < 1e-3) _tmpDir.set(Math.cos(attacker.yaw), 0, -Math.sin(attacker.yaw));
      _tmpDir.normalize();
      defender.pos.addScaledVector(_tmpDir, isUltimate ? 1.85 : 1.05);
      clampToArena(defender.pos, ARENA_RADIUS);
      this.hitstopTimer = isUltimate ? 0.075 : isCrit ? 0.042 : 0.02;
      this.cameraShake = isUltimate ? 0.58 : isCrit ? 0.28 : 0.12;
      const label = isCrit ? `${finalDmg}! CRIT` : `${finalDmg}`;
      this.spawnFloatingText(
        defender.pos,
        elInfo.label === "strong" ? `${label} \u25B2` : label,
        isCrit ? "#fbbf24" : attackerIsPlayer ? "#ffffff" : "#fb7185",
        isCrit
      );
      if (((_d = this.battleConfig) == null ? void 0 : _d.mode) === "training" && this.trainingHits >= this.trainingTarget) {
        this.finishBattle(true);
      } else if (defender.hp <= 0 && ((_e = this.battleConfig) == null ? void 0 : _e.mode) !== "training") {
        this.finishBattle(attackerIsPlayer);
      }
    }
    finishBattle(won) {
      var _a;
      if (this.battlePhase === "victory" || this.battlePhase === "defeat") return;
      this.clearPendingTimers();
      this.battlePhase = won ? "victory" : "defeat";
      this.autoBattle = false;
      if (won) {
        audioEngine.playVictory();
        if (this.player.rig) triggerBettaAnim(this.player.rig, "victory", 99);
        if (this.enemy.rig) triggerBettaAnim(this.enemy.rig, "defeat", 99);
        this.showBanner(
          ((_a = this.battleConfig) == null ? void 0 : _a.mode) === "training" ? "TRAINING COMPLETE" : "VICTORY",
          "#fbbf24",
          2.5
        );
      } else {
        audioEngine.playDefeat();
        if (this.player.rig) triggerBettaAnim(this.player.rig, "defeat", 99);
        if (this.enemy.rig) triggerBettaAnim(this.enemy.rig, "victory", 99);
        this.showBanner("DEFEAT", "#fb7185", 2.5);
      }
      if (this.battleConfig) {
        const reward = this.onBattleEnd(this.battleConfig, won, this.skillsUsedThisBattle);
        this.finalResult = {
          won,
          ...reward,
          trainingStat: this.battleConfig.trainingStat
        };
      }
      this.emitSnapshot();
    }
    showBanner(text, color, duration) {
      this.bannerText = text;
      this.bannerColor = color;
      this.bannerTimer = duration;
    }
    spawnFloatingText(worldPos, text, color, isCrit) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      _projVec.copy(worldPos);
      _projVec.y += 1.25;
      _projVec.project(this.camera);
      if (_projVec.z > 1) return;
      const x = (_projVec.x + 1) / 2 * w + (Math.random() - 0.5) * 28;
      const y = (-_projVec.y + 1) / 2 * h + (Math.random() - 0.5) * 18;
      const id = this.dmgSeq++;
      this.floatingDamages.push({ id, x, y, text, color, isCrit });
      this.dmgExpiries.set(id, 0.85);
      if (this.floatingDamages.length > 12) {
        const removed = this.floatingDamages.shift();
        if (removed) this.dmgExpiries.delete(removed.id);
      }
    }
    getPlayerMoveInput() {
      let kx = this.joystickVec.x;
      let ky = this.joystickVec.y;
      if (this.heldKeys.has("KeyA") || this.heldKeys.has("ArrowLeft")) kx -= 1;
      if (this.heldKeys.has("KeyD") || this.heldKeys.has("ArrowRight")) kx += 1;
      if (this.heldKeys.has("KeyW") || this.heldKeys.has("ArrowUp")) ky += 1;
      if (this.heldKeys.has("KeyS") || this.heldKeys.has("ArrowDown")) ky -= 1;
      const len = Math.hypot(kx, ky);
      if (len > 1) return { x: kx / len, y: ky / len };
      return { x: kx, y: ky };
    }
    updateFighter(f, dt, elapsed, moveInput, opponent, isPlayer) {
      if (this.battlePhase === "fighting") {
        f.stamina = Math.min(f.stats.stamina, f.stamina + (14 + f.stats.speed * 0.16) * dt);
      }
      f.actionLock = Math.max(0, f.actionLock - dt);
      f.shieldTimer = Math.max(0, f.shieldTimer - dt);
      f.defendTimer = Math.max(0, f.defendTimer - dt);
      f.dodgeTimer = Math.max(0, f.dodgeTimer - dt);
      f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      Object.keys(f.cooldowns).forEach((k) => {
        if (f.cooldowns[k] > 0) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt);
      });
      const baseSpeed = 4.9 + f.stats.speed * 0.058;
      let targetYaw = f.yaw;
      let targetPitch = 0;
      if (f.targetPos && (f.actionLock > 0 || f.dodgeTimer > 0)) {
        f.pos.x = THREE5.MathUtils.damp(f.pos.x, f.targetPos.x, 12, dt);
        f.pos.y = THREE5.MathUtils.damp(f.pos.y, f.targetPos.y, 12, dt);
        f.pos.z = THREE5.MathUtils.damp(f.pos.z, f.targetPos.z, 12, dt);
        clampToArena(f.pos, ARENA_RADIUS);
        const dxO = opponent.pos.x - f.pos.x;
        const dzO = opponent.pos.z - f.pos.z;
        if (dxO * dxO + dzO * dzO > 1e-3) targetYaw = yawFromXZ(dxO, dzO);
      } else if (f.actionLock <= 0 && moveInput && this.battlePhase === "fighting") {
        f.targetPos = null;
        let moveX = 0;
        let moveY = 0;
        let moveZ = 0;
        if (isPlayer && !this.autoBattle) {
          _camFwdXZ.set(Math.cos(this.tpsYaw), 0, -Math.sin(this.tpsYaw));
          _camRightXZ.set(Math.sin(this.tpsYaw), 0, Math.cos(this.tpsYaw));
          moveX = _camFwdXZ.x * moveInput.y + _camRightXZ.x * moveInput.x;
          moveZ = _camFwdXZ.z * moveInput.y + _camRightXZ.z * moveInput.x;
          if (this.targetLocked && Math.abs(moveInput.y) > 0.1) {
            moveY = THREE5.MathUtils.clamp((opponent.pos.y - f.pos.y) * 0.85, -0.8, 0.8);
          } else {
            moveY = THREE5.MathUtils.clamp(-Math.sin(this.tpsPitch) * moveInput.y * 1.1, -0.85, 0.85);
          }
        } else {
          moveX = moveInput.x;
          moveZ = moveInput.y;
          moveY = THREE5.MathUtils.clamp((opponent.pos.y - f.pos.y) * 0.65, -0.75, 0.75);
        }
        const lenXZ = Math.hypot(moveX, moveZ);
        if (lenXZ > 1) {
          moveX /= lenXZ;
          moveZ /= lenXZ;
        }
        f.vel.x = THREE5.MathUtils.damp(f.vel.x, moveX * baseSpeed, 9, dt);
        f.vel.y = THREE5.MathUtils.damp(f.vel.y, moveY * baseSpeed * 0.7, 7, dt);
        f.vel.z = THREE5.MathUtils.damp(f.vel.z, moveZ * baseSpeed, 9, dt);
        f.pos.addScaledVector(f.vel, dt);
        clampToArena(f.pos, ARENA_RADIUS);
        const dxO = opponent.pos.x - f.pos.x;
        const dzO = opponent.pos.z - f.pos.z;
        const horizSpeed = Math.hypot(moveX, moveZ);
        if (isPlayer && !this.autoBattle && !this.targetLocked && horizSpeed > 0.15) {
          targetYaw = yawFromXZ(moveX, moveZ);
        } else if (dxO * dxO + dzO * dzO > 1e-3) {
          targetYaw = yawFromXZ(dxO, dzO);
        }
        targetPitch = THREE5.MathUtils.clamp(f.vel.y * 0.06, -0.34, 0.34);
        if (f.rig && f.rig.shieldMesh.visible === false) {
          const mag = Math.hypot(moveX, moveZ);
          if (mag < 0.14 && Math.abs(moveY) < 0.14) {
            if (f.rig.animState !== "idle") f.rig.animState = "idle";
          } else if (Math.abs(moveY) > mag * 1.15) {
            f.rig.animState = moveY > 0 ? "up" : "down";
          } else {
            const forwardDot = moveX * Math.cos(f.yaw) + moveZ * -Math.sin(f.yaw);
            if (mag > 0.88 && forwardDot > 0.3) f.rig.animState = "fast";
            else f.rig.animState = forwardDot >= -0.15 ? "forward" : "backward";
          }
        }
      } else if (this.battlePhase === "fighting" && f.actionLock <= 0) {
        f.vel.multiplyScalar(0.88);
        f.pos.y = THREE5.MathUtils.damp(
          f.pos.y,
          THREE5.MathUtils.clamp(f.pos.y + Math.sin(elapsed * 1.5) * 0.014, ARENA_MIN_Y + 0.35, ARENA_MAX_Y - 0.3),
          4,
          dt
        );
        const dxO = opponent.pos.x - f.pos.x;
        const dzO = opponent.pos.z - f.pos.z;
        if ((this.targetLocked || !isPlayer) && dxO * dxO + dzO * dzO > 1e-3) {
          targetYaw = yawFromXZ(dxO, dzO);
        }
      }
      if (this.battlePhase === "fighting") {
        f.yaw = dampAngle(f.yaw, targetYaw, 10.5, dt);
        f.pitch = THREE5.MathUtils.damp(f.pitch, targetPitch, 8, dt);
      }
      if (f.rig) {
        f.rig.root.position.copy(f.pos);
        f.rig.root.rotation.y = f.yaw;
        f.rig.root.rotation.z = f.pitch;
        f.rig.shieldMesh.visible = f.shieldTimer > 0 || f.defendTimer > 0;
        updateBettaAnimation(f.rig, dt, elapsed);
      }
      if (f.shadow) {
        f.shadow.position.set(f.pos.x, -2.3, f.pos.z);
      }
    }
    runSmartAi(actor, target, isPlayerSide, dt) {
      const tuning = AI_TUNING[isPlayerSide ? "Hard" : this.aiDifficulty];
      const dist = this.distBetween(actor, target);
      const dx = target.pos.x - actor.pos.x;
      const dz = target.pos.z - actor.pos.z;
      const lenXZ = Math.hypot(dx, dz) || 1;
      const toTargetX = dx / lenXZ;
      const toTargetZ = dz / lenXZ;
      const perpX = -toTargetZ;
      const perpZ = toTargetX;
      if (!isPlayerSide) this.aiThinkTimer -= dt;
      if (actor.actionLock > 0) return { x: 0, y: 0 };
      if (!isPlayerSide && this.aiThinkTimer <= 0) {
        this.aiThinkTimer = tuning.thinkMin + Math.random() * tuning.thinkSpan;
        const roll = Math.random();
        const hpRatio = actor.hp / actor.stats.hp;
        const [s1, s2] = actor.equippedSkills;
        if (actor.ultimate >= 100 && roll < 0.85) {
          actor.aiState = "Ultimate";
          this.executeUltimate(actor, target, isPlayerSide);
          return { x: 0, y: 0 };
        }
        if (target.actionLock > 0.12 && dist < 4.5 && actor.stamina >= 14 && roll < tuning.dodgeChance) {
          actor.aiState = "Dodge";
          this.executeDodge(actor, isPlayerSide);
          return { x: 0, y: 0 };
        }
        if (hpRatio < 0.5 && actor.shieldTimer <= 0 && actor.cooldowns.bubble_shield <= 0 && actor.equippedSkills.includes("bubble_shield") && roll < 0.55) {
          actor.aiState = "Shield";
          this.executeSkill(actor, target, "bubble_shield", isPlayerSide);
          return { x: 0, y: 0 };
        }
        if (target.actionLock > 0.15 && dist < 5 && actor.stamina >= 10 && roll < tuning.defendChance) {
          actor.aiState = "Defend";
          this.executeDefend(actor, isPlayerSide);
          return { x: 0, y: 0 };
        }
        if (dist <= 9.5 && dist >= 3.2 && actor.cooldowns[s1] <= 0 && actor.stamina >= SKILLS[s1].staminaCost && roll < tuning.aggro) {
          actor.aiState = "Skill";
          this.executeSkill(actor, target, s1, isPlayerSide);
          return { x: 0, y: 0 };
        }
        if (dist <= 6.8 && actor.cooldowns[s2] <= 0 && actor.stamina >= SKILLS[s2].staminaCost && roll < tuning.aggro) {
          actor.aiState = "Skill";
          this.executeSkill(actor, target, s2, isPlayerSide);
          return { x: 0, y: 0 };
        }
        if (dist <= 3.3 && actor.cooldowns.fin_strike <= 0 && actor.stamina >= 7 && roll < tuning.aggro) {
          actor.aiState = "Attack";
          this.executeSkill(actor, target, "fin_strike", isPlayerSide);
          return { x: 0, y: 0 };
        }
        const strafeDir = Math.random() > 0.5 ? 1 : -1;
        if (actor.stamina < 24 || hpRatio < 0.3 && roll < 0.5) {
          actor.aiState = "Keep Distance";
          this.aiGoalVec.set(
            (-toTargetX * 0.85 + perpX * strafeDir * 0.4) * tuning.speedMult,
            (-toTargetZ * 0.85 + perpZ * strafeDir * 0.4) * tuning.speedMult
          );
        } else if (dist > 3.2) {
          actor.aiState = "Approach";
          this.aiGoalVec.set(
            (toTargetX * 0.9 + perpX * strafeDir * 0.35) * tuning.speedMult,
            (toTargetZ * 0.9 + perpZ * strafeDir * 0.35) * tuning.speedMult
          );
        } else {
          actor.aiState = "Strafe";
          this.aiGoalVec.set(perpX * strafeDir * 0.78, perpZ * strafeDir * 0.78);
        }
      }
      if (isPlayerSide) {
        if (actor.ultimate >= 100) {
          this.executeUltimate(actor, target, true);
          return { x: 0, y: 0 };
        }
        const [s1, s2] = actor.equippedSkills;
        if (actor.hp / actor.stats.hp < 0.5 && actor.cooldowns.bubble_shield <= 0 && actor.equippedSkills.includes("bubble_shield")) {
          this.executeSkill(actor, target, "bubble_shield", true);
        } else if (dist <= 7 && actor.cooldowns[s1] <= 0 && actor.stamina >= SKILLS[s1].staminaCost) {
          this.executeSkill(actor, target, s1, true);
        } else if (dist <= 6.5 && actor.cooldowns[s2] <= 0 && actor.stamina >= SKILLS[s2].staminaCost) {
          this.executeSkill(actor, target, s2, true);
        } else if (dist <= 3.3 && actor.cooldowns.fin_strike <= 0) {
          this.executeSkill(actor, target, "fin_strike", true);
        }
        return dist > 2.6 ? { x: toTargetX * 0.92, y: toTargetZ * 0.92 } : { x: perpX * Math.sin(this.elapsed * 1.4) * 0.45, y: perpZ * Math.sin(this.elapsed * 1.4) * 0.45 };
      }
      return { x: this.aiGoalVec.x, y: this.aiGoalVec.y };
    }
    afterDraw(cb) {
      const gl = this.renderer.getContext();
      if (typeof gl.fenceSync !== "function") {
        this.frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    }
    emitSnapshot() {
      var _a, _b;
      if (!this.battleConfig) return;
      const pSp = (_a = BETTA_BY_ID[this.player.speciesId]) != null ? _a : BETTA_BY_ID.blue_veiltail;
      const eSp = (_b = BETTA_BY_ID[this.enemy.speciesId]) != null ? _b : BETTA_BY_ID.red_veiltail;
      const el = getElementMultiplier(pSp.element, eSp.element);
      const dist = this.distBetween(this.player, this.enemy);
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      _projVec.copy(this.enemy.pos);
      _projVec.y += 0.2;
      _projVec.project(this.camera);
      const inFront = _projVec.z <= 1;
      let mx = (_projVec.x + 1) / 2 * w;
      let my = (-_projVec.y + 1) / 2 * h;
      if (!inFront) {
        mx = w - mx;
        my = h - Math.max(40, Math.min(h - 40, my));
      }
      const onScreen = inFront && mx >= 28 && mx <= w - 28 && my >= 28 && my <= h - 28;
      const clampedX = Math.max(30, Math.min(w - 30, mx));
      const clampedY = Math.max(68, Math.min(h - 68, my));
      const zoomRatio = 1 - (this.tpsDist - TPS_DIST_MIN) / (TPS_DIST_MAX - TPS_DIST_MIN);
      this.onSnapshot({
        phase: this.battlePhase,
        mode: this.battleConfig.mode,
        arenaId: this.battleConfig.arenaId,
        aiDifficulty: this.aiDifficulty,
        timer: Math.ceil(this.battleTimer),
        autoBattle: this.autoBattle,
        distance: Number(dist.toFixed(1)),
        inRange: dist <= SKILLS.fin_strike.range,
        targetLocked: this.targetLocked,
        cameraZoom: Number(THREE5.MathUtils.clamp(zoomRatio, 0, 1).toFixed(2)),
        enemyMarker: { x: clampedX, y: clampedY, inFront, onScreen },
        player: {
          speciesId: this.player.speciesId,
          name: this.player.name,
          element: pSp.element,
          level: this.player.level,
          hp: Math.round(this.player.hp),
          maxHp: this.player.stats.hp,
          stamina: Math.round(this.player.stamina),
          maxStamina: this.player.stats.stamina,
          ultimateGauge: Math.round(this.player.ultimate),
          shielded: this.player.shieldTimer > 0 || this.player.defendTimer > 0,
          cooldowns: { ...this.player.cooldowns },
          equippedSkills: [...this.player.equippedSkills]
        },
        enemy: {
          speciesId: this.enemy.speciesId,
          name: this.enemy.name,
          element: eSp.element,
          level: this.enemy.level,
          hp: Math.round(this.enemy.hp),
          maxHp: this.enemy.stats.hp,
          stamina: Math.round(this.enemy.stamina),
          maxStamina: this.enemy.stats.stamina,
          shielded: this.enemy.shieldTimer > 0 || this.enemy.defendTimer > 0,
          isBoss: this.enemy.isBoss,
          aiState: this.enemy.aiState
        },
        elementAdvantage: el.label,
        floatingDamages: [...this.floatingDamages],
        bannerText: this.bannerText,
        bannerColor: this.bannerColor,
        combo: this.combo,
        trainingHits: this.battleConfig.mode === "training" ? this.trainingHits : void 0,
        trainingTarget: this.battleConfig.mode === "training" ? this.trainingTarget : void 0,
        result: this.finalResult
      });
    }
    setupListeners() {
      const dom = this.renderer.domElement;
      dom.addEventListener("pointerdown", this.onPointerDown);
      dom.addEventListener("wheel", this.onWheel, { passive: true });
      window.addEventListener("pointermove", this.onPointerMove);
      window.addEventListener("pointerup", this.onPointerUp);
      window.addEventListener("pointercancel", this.onPointerUp);
      window.addEventListener("resize", this.onResize);
      window.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("keyup", this.onKeyUp);
      window.addEventListener("blur", this.onWindowBlur);
    }
    clearMenuAmbient() {
      this.menuAmbientRigs.forEach((r) => {
        this.scene.remove(r.root);
        disposeBettaRig(r);
      });
      this.menuAmbientRigs = [];
    }
    clearShowcase() {
      if (this.showcaseRig) {
        this.scene.remove(this.showcaseRig.root);
        disposeBettaRig(this.showcaseRig);
        this.showcaseRig = null;
        this.showcaseSpeciesId = "";
      }
    }
    clearBattleEntities() {
      this.clearPendingTimers();
      [this.player, this.enemy].forEach((f) => {
        if (f.rig) {
          this.scene.remove(f.rig.root);
          disposeBettaRig(f.rig);
          f.rig = null;
        }
        if (f.shadow) {
          this.scene.remove(f.shadow);
          f.shadow.material.dispose();
          f.shadow = null;
        }
      });
      if (this.trainingOrb) {
        this.scene.remove(this.trainingOrb);
        this.trainingOrb.geometry.dispose();
        this.trainingOrb.material.dispose();
        this.trainingOrb = null;
      }
    }
    dispose() {
      this.disposed = true;
      this.clearPendingTimers();
      cancelAnimationFrame(this.frameId);
      window.clearTimeout(this.frameId);
      const dom = this.renderer.domElement;
      dom.removeEventListener("pointerdown", this.onPointerDown);
      dom.removeEventListener("wheel", this.onWheel);
      window.removeEventListener("pointermove", this.onPointerMove);
      window.removeEventListener("pointerup", this.onPointerUp);
      window.removeEventListener("pointercancel", this.onPointerUp);
      window.removeEventListener("resize", this.onResize);
      window.removeEventListener("keydown", this.onKeyDown);
      window.removeEventListener("keyup", this.onKeyUp);
      window.removeEventListener("blur", this.onWindowBlur);
      this.clearMenuAmbient();
      this.clearShowcase();
      this.clearBattleEntities();
      if (this.builtArena) {
        this.scene.remove(this.builtArena.group);
        disposeUnderwaterArena(this.builtArena);
      }
      this.vfx.dispose();
      this.shadowTex.dispose();
      this.shadowGeo.dispose();
      this.renderer.dispose();
      if (dom.parentNode === this.container) {
        this.container.removeChild(dom);
      }
    }
  };

  // android-export/_build/standalone-entry.ts
  function $(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error("Element #" + id + " tidak ditemukan di index.html");
    return el;
  }
  function esc(value) {
    return String(value != null ? value : "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function showDiagnosticError(title, msg) {
    const screen = document.getElementById("error-screen");
    const titleEl = document.getElementById("error-title");
    const msgEl = document.getElementById("error-message");
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = msg;
    if (screen) screen.classList.remove("hidden");
  }
  function probeWebGLSupport() {
    var _a;
    if (typeof WebGLRenderingContext === "undefined") {
      return {
        ok: false,
        reason: "Browser ini tidak mendukung WebGL. Gunakan Google Chrome Android versi terbaru."
      };
    }
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) || c.getContext("webgl", { failIfMajorPerformanceCaveat: false }) || c.getContext("experimental-webgl");
      if (!gl) {
        return {
          ok: false,
          reason: "Konteks WebGL gagal dibuat. Pastikan Akselerasi Perangkat Keras (Hardware Acceleration) aktif di Chrome Android, atau tutup tab berat lainnya."
        };
      }
      try {
        (_a = gl.getExtension("WEBGL_lose_context")) == null ? void 0 : _a.loseContext();
      } catch {
      }
      return { ok: true, reason: "" };
    } catch (e) {
      return {
        ok: false,
        reason: "Pemeriksaan WebGL mengalami kendala: " + (e instanceof Error ? e.message : String(e))
      };
    }
  }
  function bootGame() {
    if (!window.BFA_THREE) {
      showDiagnosticError(
        "File Three.js Gagal Dimuat",
        "File ./assets/three.bundle.js tidak dapat dimuat (biasanya karena ZIP belum diekstrak penuh atau dibuka dari previewer Android content://). Ekstrak seluruh ZIP lalu buka index.html via Acode/TrebEdit/server lokal, atau gunakan file BETTA-FIGHT-ARENA-SingleFile.html."
      );
      return;
    }
    if ("serviceWorker" in navigator && /^https?:$/i.test(location.protocol)) {
      navigator.serviceWorker.register("./sw.js").catch(() => {
      });
    }
    let cssLoaded = false;
    try {
      for (let i = 0; i < document.styleSheets.length; i++) {
        const sheet = document.styleSheets[i];
        if (sheet.href && sheet.href.indexOf("style.css") !== -1) cssLoaded = true;
      }
    } catch {
      cssLoaded = true;
    }
    if (!cssLoaded && !document.getElementById("bfa-inline-styles")) {
      console.warn("[BettaArena] style.css belum terbaca; gunakan folder lengkap yang sudah diekstrak atau SingleFile.html");
    }
    let save = loadSave();
    let engine = null;
    let activeModal = null;
    let lastBattleConfig = null;
    let selectedDifficulty = "Normal";
    let toastTimer = 0;
    const canvasHost = $("game-canvas");
    const menuScreen = $("menu-screen");
    const battleHud = $("battle-hud");
    const appModal = $("app-modal");
    const modalTitle = $("modal-title");
    const modalBody = $("modal-body");
    const pauseOverlay = $("pause-overlay");
    const resultOverlay = $("result-overlay");
    const floatingLayer = $("floating-damages");
    const toastEl = $("toast");
    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.remove("hidden");
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toastEl.classList.add("hidden"), 2600);
    }
    function saveState() {
      persistSave(save);
      updateMenuHeader();
    }
    function getActiveBetta() {
      if (!save.ownedBettas[save.activeBettaId]) {
        save.activeBettaId = Object.keys(save.ownedBettas)[0] || "blue_veiltail";
        if (!save.ownedBettas[save.activeBettaId]) {
          save.ownedBettas.blue_veiltail = createStarterOwnedBetta("blue_veiltail", 1);
          save.activeBettaId = "blue_veiltail";
        }
      }
      return save.ownedBettas[save.activeBettaId];
    }
    function updateMenuHeader() {
      const active = getActiveBetta();
      const sp = BETTA_BY_ID[active.speciesId];
      const league = LEAGUES[Math.min(save.leagueIndex, LEAGUES.length - 1)];
      $("menu-betta-name").textContent = sp ? sp.name : "Blue Veiltail";
      $("menu-betta-level").textContent = "Lv." + active.level;
      $("menu-league").textContent = league ? league.name : "Bronze League";
      $("menu-coins").textContent = save.coins.toLocaleString();
      $("menu-gems").textContent = save.gems.toLocaleString();
      $("btn-menu-mute").textContent = save.settings.muted ? "\u{1F507}" : "\u{1F50A}";
      if (save.hasStarted) {
        $("btn-primary-play").textContent = "CONTINUE";
        $("btn-secondary-play").textContent = "NEW GAME";
      } else {
        $("btn-primary-play").textContent = "NEW GAME";
        $("btn-secondary-play").textContent = "CONTINUE";
      }
    }
    function applyBattleEnd(cfg, won, skillsUsed) {
      save.counters.skillsUsed += skillsUsed;
      const coinsEarned = won ? cfg.rewardCoins : Math.round(cfg.rewardCoins * 0.25);
      const gemsEarned = won ? cfg.rewardGems : 0;
      const expEarned = won ? cfg.rewardExp : Math.round(cfg.rewardExp * 0.35);
      let trainingGain = 0;
      let leagueAdvanced = false;
      if (won) {
        save.counters.wins += 1;
        if (cfg.mode === "boss" && cfg.bossId) {
          save.counters.bossWins += 1;
          if (!save.counters.bossDefeatedIds.includes(cfg.bossId)) {
            save.counters.bossDefeatedIds.push(cfg.bossId);
          }
        }
        if (cfg.mode === "tournament") {
          save.counters.tournamentWins += 1;
          save.leagueWins += 1;
          const league = LEAGUES[save.leagueIndex];
          if (league && save.leagueWins >= league.winsRequired && save.leagueIndex < LEAGUES.length - 1) {
            save.leagueIndex += 1;
            save.leagueWins = 0;
            leagueAdvanced = true;
          }
        }
        if (cfg.mode === "training" && cfg.trainingStat) {
          save.counters.trainings += 1;
          trainingGain = 3;
          getActiveBetta().trainingBonus[cfg.trainingStat] += trainingGain;
        }
      } else {
        save.counters.losses += 1;
      }
      save.coins += coinsEarned;
      save.gems += gemsEarned;
      const active = getActiveBetta();
      const res = grantExpToBetta(active, expEarned);
      save.ownedBettas[active.speciesId] = res.updated;
      if (res.levelsGained > 0) {
        save.counters.levelUps += res.levelsGained;
        save.playerLevel = Math.max(save.playerLevel, res.updated.level);
      }
      saveState();
      return {
        coinsEarned,
        gemsEarned,
        expEarned,
        leveledUp: res.levelsGained > 0,
        newLevel: res.updated.level,
        trainingGain: trainingGain || void 0,
        leagueAdvanced
      };
    }
    function updateCooldownButton(btnId, cd) {
      const btn = $(btnId);
      const ov = btn.querySelector(".cd-overlay");
      if (cd > 0.05) {
        ov.classList.remove("hidden");
        ov.textContent = cd.toFixed(1);
      } else {
        ov.classList.add("hidden");
        ov.textContent = "";
      }
    }
    let lastDmgIds = "";
    function renderSnapshot(snap) {
      var _a, _b, _c;
      if (battleHud.classList.contains("hidden")) return;
      $("hud-p-name").textContent = snap.player.name;
      $("hud-p-lvl").textContent = "Lv." + snap.player.level;
      $("hud-p-elem").textContent = snap.player.element;
      $("hud-p-hp-bar").style.width = Math.max(0, Math.min(100, snap.player.hp / Math.max(1, snap.player.maxHp) * 100)) + "%";
      $("hud-p-hp-text").textContent = Math.ceil(snap.player.hp) + " / " + snap.player.maxHp;
      $("hud-p-sta-bar").style.width = Math.max(0, Math.min(100, snap.player.stamina / Math.max(1, snap.player.maxStamina) * 100)) + "%";
      const ultPct = Math.max(0, Math.min(100, snap.player.ultimateGauge));
      $("hud-p-ult-bar").style.width = ultPct + "%";
      $("hud-p-ult-text").textContent = "ULT " + Math.floor(ultPct) + "%";
      $("btn-act-ult").classList.toggle("ready", ultPct >= 100);
      $("hud-e-name").textContent = snap.enemy.name;
      $("hud-e-lvl").textContent = "Lv." + snap.enemy.level;
      $("hud-e-elem").textContent = snap.enemy.element;
      $("hud-e-hp-bar").style.width = Math.max(0, Math.min(100, snap.enemy.hp / Math.max(1, snap.enemy.maxHp) * 100)) + "%";
      $("hud-e-hp-text").textContent = Math.ceil(snap.enemy.hp) + " / " + snap.enemy.maxHp;
      $("hud-e-sta-bar").style.width = Math.max(0, Math.min(100, snap.enemy.stamina / Math.max(1, snap.enemy.maxStamina) * 100)) + "%";
      $("hud-e-state").textContent = "AI: " + snap.enemy.aiState;
      $("hud-e-dist").textContent = snap.distance.toFixed(1) + "m";
      $("hud-timer").textContent = String(Math.max(0, Math.ceil(snap.timer)));
      const comboEl = $("hud-combo");
      if (snap.combo >= 2) {
        comboEl.textContent = "x" + snap.combo + " COMBO";
        comboEl.classList.remove("hidden");
      } else comboEl.classList.add("hidden");
      $("btn-hud-auto").classList.toggle("active", snap.autoBattle);
      const trBadge = $("training-badge");
      if (snap.mode === "training") {
        trBadge.classList.remove("hidden");
        $("training-hits").textContent = String((_a = snap.trainingHits) != null ? _a : 0);
        $("training-target").textContent = String((_b = snap.trainingTarget) != null ? _b : 12);
      } else trBadge.classList.add("hidden");
      $("tps-crosshair").classList.toggle("in-range", snap.inRange);
      const lockBtn = $("btn-lock-on");
      lockBtn.textContent = snap.targetLocked ? "LOCK ON" : "FREE CAM";
      lockBtn.classList.toggle("locked", snap.targetLocked);
      const marker = $("enemy-marker");
      if (snap.enemyMarker && snap.enemyMarker.inFront && snap.enemyMarker.onScreen) {
        marker.classList.remove("hidden");
        marker.classList.toggle("locked", snap.targetLocked);
        marker.style.left = snap.enemyMarker.x * 100 + "%";
        marker.style.top = snap.enemyMarker.y * 100 + "%";
        $("enemy-marker-dist").textContent = snap.distance.toFixed(1) + "m";
      } else marker.classList.add("hidden");
      const sk1 = SKILLS[snap.player.equippedSkills[0]];
      const sk2 = SKILLS[snap.player.equippedSkills[1]];
      $("lbl-skill1").textContent = sk1 ? sk1.name.split(" ")[0].toUpperCase() : "SKILL 1";
      $("lbl-skill2").textContent = sk2 ? sk2.name.split(" ")[0].toUpperCase() : "SKILL 2";
      updateCooldownButton("btn-act-attack", snap.player.cooldowns.fin_strike || 0);
      updateCooldownButton("btn-act-skill1", snap.player.cooldowns[snap.player.equippedSkills[0]] || 0);
      updateCooldownButton("btn-act-skill2", snap.player.cooldowns[snap.player.equippedSkills[1]] || 0);
      updateCooldownButton("btn-act-ult", snap.player.cooldowns.ocean_burst || 0);
      const banner = $("hud-banner");
      if (snap.bannerText) {
        banner.textContent = snap.bannerText;
        banner.style.color = snap.bannerColor;
        banner.classList.remove("hidden");
      } else banner.classList.add("hidden");
      const idSig = snap.floatingDamages.map((d) => d.id).join(",");
      if (idSig !== lastDmgIds) {
        lastDmgIds = idSig;
        floatingLayer.innerHTML = "";
        for (const d of snap.floatingDamages) {
          const span = document.createElement("span");
          span.className = "dmg-float" + (d.isCrit ? " crit" : "");
          span.style.left = d.x + "%";
          span.style.top = d.y + "%";
          span.style.color = d.color;
          span.textContent = d.text;
          floatingLayer.appendChild(span);
        }
      }
      pauseOverlay.classList.toggle("hidden", snap.phase !== "paused");
      if ((snap.phase === "victory" || snap.phase === "defeat") && snap.result) {
        resultOverlay.classList.remove("hidden");
        const title = $("res-title");
        title.textContent = snap.result.won ? "VICTORY!" : "DEFEAT";
        title.className = "modal-title " + (snap.result.won ? "text-gold" : "text-rose");
        $("res-sub").textContent = snap.player.name + " vs " + snap.enemy.name;
        $("res-coins").textContent = "+" + snap.result.coinsEarned;
        $("res-gems").textContent = "+" + snap.result.gemsEarned;
        $("res-exp").textContent = "+" + snap.result.expEarned;
        const extra = [];
        if (snap.result.leveledUp) extra.push("LEVEL UP ke Lv." + snap.result.newLevel + "!");
        if (snap.result.trainingGain) extra.push("Bonus +" + snap.result.trainingGain + " " + ((_c = snap.result.trainingStat) == null ? void 0 : _c.toUpperCase()));
        if (snap.result.leagueAdvanced) extra.push("NAIK LIGA!");
        const extraEl = $("res-extra");
        if (extra.length) {
          extraEl.textContent = extra.join(" \xB7 ");
          extraEl.classList.remove("hidden");
        } else extraEl.classList.add("hidden");
      } else resultOverlay.classList.add("hidden");
    }
    function enterMenu() {
      activeModal = null;
      appModal.classList.add("hidden");
      battleHud.classList.add("hidden");
      pauseOverlay.classList.add("hidden");
      resultOverlay.classList.add("hidden");
      menuScreen.classList.remove("hidden");
      updateMenuHeader();
      engine == null ? void 0 : engine.enterMenuMode(getActiveBetta(), save.selectedArena);
    }
    function startBattle(cfg) {
      lastBattleConfig = cfg;
      activeModal = null;
      appModal.classList.add("hidden");
      menuScreen.classList.add("hidden");
      pauseOverlay.classList.add("hidden");
      resultOverlay.classList.add("hidden");
      battleHud.classList.remove("hidden");
      audioEngine.unlock();
      engine == null ? void 0 : engine.startBattle(getActiveBetta(), cfg);
    }
    function startQuickBattle() {
      const active = getActiveBetta();
      const candidates = BETTA_SPECIES.filter((s) => s.id !== active.speciesId);
      const enemySp = candidates[Math.floor(Math.random() * candidates.length)] || BETTA_SPECIES[1];
      startBattle({
        mode: "quick",
        arenaId: save.selectedArena,
        enemySpeciesId: enemySp.id,
        enemyName: enemySp.name,
        enemyLevel: Math.max(1, active.level + (selectedDifficulty === "Easy" ? -1 : selectedDifficulty === "Hard" ? 1 : selectedDifficulty === "Expert" ? 2 : selectedDifficulty === "Legendary" ? 4 : 0)),
        aiDifficulty: selectedDifficulty,
        rewardCoins: 120 + active.level * 12,
        rewardGems: selectedDifficulty === "Legendary" ? 5 : 2,
        rewardExp: 90 + active.level * 15
      });
    }
    function closeModal() {
      activeModal = null;
      appModal.classList.add("hidden");
      if (!menuScreen.classList.contains("hidden")) {
        engine == null ? void 0 : engine.enterMenuMode(getActiveBetta(), save.selectedArena);
      }
    }
    function openModal(mode) {
      activeModal = mode;
      appModal.classList.remove("hidden");
      if (mode === "my_betta") renderMyBettaModal();
      else if (mode === "arena_select") renderArenaModal();
      else if (mode === "training") renderTrainingModal();
      else if (mode === "tournament") renderTournamentModal();
      else if (mode === "shop") renderShopModal();
      else if (mode === "collection") renderCollectionModal();
      else if (mode === "settings") renderSettingsModal();
    }
    function renderMyBettaModal() {
      var _a, _b, _c;
      modalTitle.textContent = "MY BETTA & UPGRADE";
      const active = getActiveBetta();
      const sp = BETTA_BY_ID[active.speciesId];
      const st = computeBettaStats(active);
      const needExp = expRequiredForLevel(active.level);
      engine == null ? void 0 : engine.enterShowcaseMode(active.speciesId, active.evolution, active.skin);
      const ownedCards = Object.values(save.ownedBettas).map((b) => {
        const bsp = BETTA_BY_ID[b.speciesId];
        if (!bsp) return "";
        const sel = b.speciesId === save.activeBettaId;
        return '<div class="item-card' + (sel ? " selected" : "") + '"><div class="row" style="justify-content:space-between"><span class="card-title">' + esc(bsp.name) + '</span><span class="badge">' + esc(bsp.rarity) + '</span></div><div class="card-sub mono">Lv.' + b.level + " \xB7 " + esc(bsp.element) + " \xB7 " + esc(EVOLUTION_NAMES[b.evolution] || "Juvenile") + '</div><button class="btn btn-sm ' + (sel ? "btn-gold" : "btn-outline") + '" data-select-betta="' + esc(b.speciesId) + '">' + (sel ? "AKTIF" : "PILIH") + "</button></div>";
      }).join("");
      const skillOpts = EQUIPABLE_SKILLS.map((id) => '<option value="' + id + '">' + esc(SKILLS[id].name) + "</option>").join("");
      modalBody.innerHTML = '<div class="item-card selected"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><div><div class="card-title">' + esc(sp.name) + ' \xB7 <span class="text-gold">Lv.' + active.level + '</span></div><div class="card-sub">' + esc(EVOLUTION_NAMES[active.evolution]) + " \xB7 EXP " + active.exp + "/" + needExp + ' \xB7 Skill Point: <b class="text-cyan">' + active.skillPoints + '</b></div></div><div class="row gap-sm" style="flex-wrap:wrap"><button class="btn btn-sm btn-primary" data-feed="pellet">Pelet (+120) [' + save.inventory.pellets + ']</button><button class="btn btn-sm btn-primary" data-feed="royal">Royal (+420) [' + save.inventory.royalFood + ']</button><button class="btn btn-sm btn-outline" data-feed="hp">Potion (+2 DEF) [' + save.inventory.hpPotion + ']</button><button class="btn btn-sm btn-outline" data-feed="sta">Elixir (+4 STA/+1 SPD) [' + save.inventory.staminaElixir + ']</button><button class="btn btn-sm btn-gold" data-evolve="1">Evolusi (' + save.inventory.upgradeStone + '/2 Batu)</button></div></div><div class="stat-grid mono"><div class="stat-box"><span>HP</span><b>' + st.hp + '</b></div><div class="stat-box"><span>ATK</span><b>' + st.attack + '</b></div><div class="stat-box"><span>DEF</span><b>' + st.defense + '</b></div><div class="stat-box"><span>SPD</span><b>' + st.speed + '</b></div><div class="stat-box"><span>STA</span><b>' + st.stamina + '</b></div><div class="stat-box"><span>CRIT</span><b>' + Math.round(st.critRate * 100) + '%</b></div></div><div class="row gap-sm" style="flex-wrap:wrap;margin-top:4px">' + ["power", "vitality", "agility", "arcana"].map((k) => '<button class="btn btn-sm btn-outline" data-tree="' + k + '"' + (active.skillPoints < 1 ? " disabled" : "") + ">+ " + k.toUpperCase() + " (" + active.skillTree[k] + ")</button>").join("") + '</div><div class="row gap-sm" style="flex-wrap:wrap;margin-top:6px"><label class="muted-text">Skill 1: <select id="sel-sk1" class="btn btn-sm btn-outline">' + skillOpts + '</select></label><label class="muted-text">Skill 2: <select id="sel-sk2" class="btn btn-sm btn-outline">' + skillOpts + '</select></label></div></div><div class="grid-cards">' + ownedCards + "</div>";
      modalBody.querySelector("#sel-sk1").value = active.equippedSkills[0];
      modalBody.querySelector("#sel-sk2").value = active.equippedSkills[1];
      (_a = modalBody.querySelector("#sel-sk1")) == null ? void 0 : _a.addEventListener("change", (e) => {
        active.equippedSkills[0] = e.target.value;
        saveState();
        showToast("Skill 1 diperbarui");
      });
      (_b = modalBody.querySelector("#sel-sk2")) == null ? void 0 : _b.addEventListener("change", (e) => {
        active.equippedSkills[1] = e.target.value;
        saveState();
        showToast("Skill 2 diperbarui");
      });
      modalBody.querySelectorAll("[data-select-betta]").forEach(
        (btn) => btn.addEventListener("click", () => {
          save.activeBettaId = btn.dataset.selectBetta || "blue_veiltail";
          saveState();
          renderMyBettaModal();
        })
      );
      modalBody.querySelectorAll("[data-feed]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const kind = btn.dataset.feed;
          if (kind === "pellet" || kind === "royal") {
            const key = kind === "royal" ? "royalFood" : "pellets";
            if (save.inventory[key] <= 0) return showToast("Stok habis! Beli di SHOP.");
            save.inventory[key] -= 1;
            const res = grantExpToBetta(active, kind === "royal" ? 420 : 120);
            save.ownedBettas[active.speciesId] = res.updated;
            if (res.levelsGained > 0) {
              save.counters.levelUps += res.levelsGained;
              save.playerLevel = Math.max(save.playerLevel, res.updated.level);
              showToast("Level UP ke Lv." + res.updated.level + "!");
            } else showToast("+" + (kind === "royal" ? 420 : 120) + " EXP diberikan");
          } else if (kind === "hp") {
            if (save.inventory.hpPotion <= 0) return showToast("Potion habis! Beli di SHOP.");
            save.inventory.hpPotion -= 1;
            active.trainingBonus.defense += 2;
            showToast("+2 DEF permanen ditambahkan!");
          } else if (kind === "sta") {
            if (save.inventory.staminaElixir <= 0) return showToast("Elixir habis! Beli di SHOP.");
            save.inventory.staminaElixir -= 1;
            active.trainingBonus.stamina += 4;
            active.trainingBonus.speed += 1;
            showToast("+4 Stamina & +1 SPD permanen!");
          }
          saveState();
          renderMyBettaModal();
        })
      );
      (_c = modalBody.querySelector('[data-evolve="1"]')) == null ? void 0 : _c.addEventListener("click", () => {
        if (active.evolution >= 2) return showToast("Sudah mencapai evolusi tertinggi!");
        if (save.inventory.upgradeStone < 2) return showToast("Butuh 2 Batu Upgrade!");
        save.inventory.upgradeStone -= 2;
        active.evolution += 1;
        saveState();
        showToast("Evolusi berhasil -> " + EVOLUTION_NAMES[active.evolution] + "!");
        renderMyBettaModal();
      });
      modalBody.querySelectorAll("[data-tree]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const key = btn.dataset.tree;
          if (active.skillPoints <= 0) return;
          active.skillPoints -= 1;
          active.skillTree[key] += 1;
          saveState();
          renderMyBettaModal();
        })
      );
    }
    function renderArenaModal() {
      var _a;
      modalTitle.textContent = "BATTLE ARENA & BOSSES";
      const diffs = ["Easy", "Normal", "Hard", "Expert", "Legendary"];
      modalBody.innerHTML = '<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="row gap-sm" style="flex-wrap:wrap"><span class="muted-text">Kesulitan AI:</span>' + diffs.map((d) => '<button class="btn btn-sm ' + (selectedDifficulty === d ? "btn-gold" : "btn-outline") + '" data-diff="' + d + '">' + d + "</button>").join("") + '</div><button class="btn btn-gold" id="btn-quick-fight">MULAI QUICK BATTLE</button></div><div class="card-title mt-md">Pilih Arena 3D</div><div class="grid-cards">' + ARENAS.map((a) => {
        const unlocked = save.unlockedArenas.includes(a.id);
        const sel = save.selectedArena === a.id;
        return '<div class="item-card' + (sel ? " selected" : "") + '"><div class="card-title">' + esc(a.name) + '</div><div class="card-sub">' + esc(a.subtitle) + "</div>" + (unlocked ? '<button class="btn btn-sm ' + (sel ? "btn-gold" : "btn-outline") + '" data-arena="' + a.id + '">' + (sel ? "DIPILIH" : "PILIH ARENA") + "</button>" : '<button class="btn btn-sm btn-primary" data-buy-arena="' + a.id + '">Buka (' + a.unlockCostCoins + " Koin)</button>") + "</div>";
      }).join("") + '</div><div class="card-title mt-md">Tantang Boss Legendaris</div><div class="grid-cards">' + BOSSES.map((b) => '<div class="item-card"><div class="row" style="justify-content:space-between"><span class="card-title">' + esc(b.name) + '</span><span class="badge">' + esc(b.difficulty) + '</span></div><div class="card-sub">' + esc(b.title) + " \xB7 Lv." + b.level + '</div><div class="card-sub mono text-gold">+' + b.rewardCoins + " Koin \xB7 +" + b.rewardGems + ' Gems</div><button class="btn btn-sm btn-rose" data-boss="' + esc(b.id) + '">LAWAN BOSS</button></div>').join("") + "</div>";
      modalBody.querySelectorAll("[data-diff]").forEach(
        (btn) => btn.addEventListener("click", () => {
          selectedDifficulty = btn.dataset.diff;
          renderArenaModal();
        })
      );
      (_a = modalBody.querySelector("#btn-quick-fight")) == null ? void 0 : _a.addEventListener("click", startQuickBattle);
      modalBody.querySelectorAll("[data-arena]").forEach(
        (btn) => btn.addEventListener("click", () => {
          save.selectedArena = btn.dataset.arena;
          saveState();
          engine == null ? void 0 : engine.loadArena(save.selectedArena);
          renderArenaModal();
        })
      );
      modalBody.querySelectorAll("[data-buy-arena]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const id = btn.dataset.buyArena;
          const a = ARENAS.find((x) => x.id === id);
          if (!a) return;
          if (save.coins < a.unlockCostCoins) return showToast("Koin tidak cukup!");
          save.coins -= a.unlockCostCoins;
          save.unlockedArenas.push(id);
          save.selectedArena = id;
          saveState();
          showToast(a.name + " dibuka!");
          renderArenaModal();
        })
      );
      modalBody.querySelectorAll("[data-boss]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const boss = BOSSES.find((b) => b.id === btn.dataset.boss);
          if (!boss) return;
          startBattle({
            mode: "boss",
            arenaId: boss.arenaId,
            enemySpeciesId: boss.speciesId,
            enemyName: boss.name,
            enemyLevel: boss.level,
            aiDifficulty: boss.difficulty === "Mythic" || boss.difficulty === "Extreme" ? "Legendary" : "Hard",
            enemyHpMult: boss.hpMultiplier,
            enemyAtkMult: boss.attackMultiplier,
            enemyDefMult: boss.defenseMultiplier,
            bossId: boss.id,
            rewardCoins: boss.rewardCoins,
            rewardGems: boss.rewardGems,
            rewardExp: boss.rewardExp
          });
        })
      );
    }
    function renderTrainingModal() {
      modalTitle.textContent = "TRAINING MODE";
      const items = [
        { stat: "attack", title: "Latihan Attack", desc: "Tingkatkan kekuatan gigitan & skill (+3 ATK permanen)." },
        { stat: "defense", title: "Latihan Defense", desc: "Perkuat sisik & pertahanan (+3 DEF permanen)." },
        { stat: "speed", title: "Latihan Speed", desc: "Percepat gerakan berenang (+3 SPD permanen)." },
        { stat: "stamina", title: "Latihan Stamina", desc: "Tingkatkan kapasitas energi (+3 STA permanen)." }
      ];
      modalBody.innerHTML = '<div class="grid-cards">' + items.map((i) => '<div class="item-card"><div class="card-title">' + i.title + '</div><div class="card-sub">' + i.desc + '</div><button class="btn btn-sm btn-primary" data-train="' + i.stat + '">MULAI LATIHAN</button></div>').join("") + "</div>";
      modalBody.querySelectorAll("[data-train]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const stat = btn.dataset.train;
          startBattle({
            mode: "training",
            arenaId: save.selectedArena,
            enemySpeciesId: "yellow_plakat",
            enemyName: "Sparring Drone",
            enemyLevel: Math.max(1, getActiveBetta().level),
            aiDifficulty: "Easy",
            trainingStat: stat,
            rewardCoins: 60,
            rewardGems: 1,
            rewardExp: 70
          });
        })
      );
    }
    function renderTournamentModal() {
      modalTitle.textContent = "TOURNAMENT LEAGUE";
      modalBody.innerHTML = '<div class="grid-cards">' + LEAGUES.map((l, idx) => {
        const current = idx === save.leagueIndex;
        const locked = idx > save.leagueIndex;
        return '<div class="item-card' + (current ? " selected" : "") + '"><div class="row" style="justify-content:space-between"><span class="card-title">' + esc(l.name) + '</span><span class="badge">Lv.' + l.opponentLevel + '</span></div><div class="card-sub">Syarat menang: ' + (current ? save.leagueWins : locked ? 0 : l.winsRequired) + "/" + l.winsRequired + '</div><div class="card-sub mono text-gold">+' + l.rewardCoins + " Koin \xB7 +" + l.rewardGems + ' Gems</div><button class="btn btn-sm ' + (current ? "btn-gold" : "btn-outline") + '" data-league="' + idx + '"' + (locked ? " disabled" : "") + ">" + (locked ? "TERKUNCI" : current ? "BERTANDING" : "ULANG LIGA") + "</button></div>";
      }).join("") + "</div>";
      modalBody.querySelectorAll("[data-league]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.league);
          const l = LEAGUES[idx];
          const enemyId = l.opponentSpeciesIds[Math.floor(Math.random() * l.opponentSpeciesIds.length)];
          const esp = BETTA_BY_ID[enemyId];
          startBattle({
            mode: "tournament",
            arenaId: l.arenaId,
            enemySpeciesId: enemyId,
            enemyName: esp ? esp.name : "Champion Betta",
            enemyLevel: l.opponentLevel,
            aiDifficulty: idx >= 5 ? "Legendary" : idx >= 3 ? "Expert" : idx >= 2 ? "Hard" : "Normal",
            leagueIndex: idx,
            rewardCoins: l.rewardCoins,
            rewardGems: l.rewardGems,
            rewardExp: l.rewardExp
          });
        })
      );
    }
    function renderShopModal() {
      modalTitle.textContent = "AQUA SHOP";
      modalBody.innerHTML = '<div class="row gap-sm mono"><span class="text-gold">Koin: ' + save.coins.toLocaleString() + '</span><span class="sep">\xB7</span><span class="text-cyan">Gems: ' + save.gems.toLocaleString() + '</span></div><div class="grid-cards">' + SHOP_ITEMS.map((item) => {
        const price = item.costGems > 0 ? item.costGems + " Gems" : item.costCoins + " Koin";
        return '<div class="item-card"><div class="card-title">' + esc(item.name) + '</div><div class="card-sub">' + esc(item.description) + '</div><button class="btn btn-sm btn-gold" data-buy="' + esc(item.id) + '">BELI (' + price + ")</button></div>";
      }).join("") + "</div>";
      modalBody.querySelectorAll("[data-buy]").forEach(
        (btn) => btn.addEventListener("click", () => {
          var _a, _b, _c, _d, _e;
          const item = SHOP_ITEMS.find((i) => i.id === btn.dataset.buy);
          if (!item) return;
          if (item.costGems > save.gems) return showToast("Gems tidak cukup!");
          if (item.costCoins > save.coins) return showToast("Koin tidak cukup!");
          save.coins -= item.costCoins;
          save.gems -= item.costGems;
          if (item.id === "item_pellets") save.inventory.pellets += (_a = item.value) != null ? _a : 1;
          else if (item.id === "item_royal_food") save.inventory.royalFood += (_b = item.value) != null ? _b : 1;
          else if (item.id === "item_hp_potion") save.inventory.hpPotion += (_c = item.value) != null ? _c : 1;
          else if (item.id === "item_stamina_elixir") save.inventory.staminaElixir += (_d = item.value) != null ? _d : 1;
          else if (item.id === "item_upgrade_stone" || item.id === "item_upgrade_bundle")
            save.inventory.upgradeStone += (_e = item.value) != null ? _e : 1;
          else if (item.category === "skin" && item.targetId) {
            const sid = item.targetId;
            if (!save.unlockedSkins.includes(sid)) save.unlockedSkins.push(sid);
            getActiveBetta().skin = sid;
          } else if (item.category === "effect" && item.targetId) {
            const fx = item.targetId;
            if (!save.unlockedEffects.includes(fx)) save.unlockedEffects.push(fx);
            save.equippedEffect = fx;
            engine == null ? void 0 : engine.applySettings(save.settings, save.equippedEffect);
          } else if (item.category === "arena" && item.targetId) {
            const aid = item.targetId;
            if (!save.unlockedArenas.includes(aid)) save.unlockedArenas.push(aid);
            save.selectedArena = aid;
          } else if (item.category === "betta" && item.targetId) {
            if (!save.ownedBettas[item.targetId]) {
              save.ownedBettas[item.targetId] = createStarterOwnedBetta(item.targetId, 1);
              save.counters.unlocks = Object.keys(save.ownedBettas).length;
            }
            save.activeBettaId = item.targetId;
          }
          saveState();
          showToast(item.name + " dibeli!");
          renderShopModal();
        })
      );
    }
    function renderCollectionModal() {
      modalTitle.textContent = "KOLEKSI 15 SPESIES & QUEST";
      modalBody.innerHTML = '<div class="grid-cards">' + BETTA_SPECIES.map((sp) => {
        const owned = Boolean(save.ownedBettas[sp.id]);
        const price = sp.unlockCostGems > 0 ? sp.unlockCostGems + " Gems" : sp.unlockCostCoins + " Koin";
        return '<div class="item-card' + (owned ? " selected" : "") + '"><div class="row" style="justify-content:space-between"><span class="card-title">' + esc(sp.name) + '</span><span class="badge">' + esc(sp.rarity) + '</span></div><div class="card-sub">' + esc(sp.element) + " \xB7 " + esc(sp.description) + "</div>" + (owned ? '<button class="btn btn-sm btn-outline" data-equip-sp="' + esc(sp.id) + '">PAKAI</button>' : '<button class="btn btn-sm btn-gold" data-unlock-sp="' + esc(sp.id) + '">BUKA (' + price + ")</button>") + "</div>";
      }).join("") + '</div><div class="card-title mt-md">Misi & Pencapaian</div><div class="grid-cards">' + QUESTS.map((q) => {
        const val = q.metric === "wins" ? save.counters.wins : q.metric === "boss_wins" ? save.counters.bossWins : q.metric === "level_ups" ? save.counters.levelUps : q.metric === "trainings" ? save.counters.trainings : q.metric === "unlocks" ? save.counters.unlocks : q.metric === "tournament_wins" ? save.counters.tournamentWins : save.counters.skillsUsed;
        const claimed = save.claimedQuests.includes(q.id);
        const ready = val >= q.target && !claimed;
        return '<div class="item-card"><div class="card-title">' + esc(q.title) + '</div><div class="card-sub">' + esc(q.description) + " (" + Math.min(val, q.target) + "/" + q.target + ')</div><button class="btn btn-sm ' + (ready ? "btn-gold" : "btn-outline") + '" data-claim="' + esc(q.id) + '"' + (ready ? "" : " disabled") + ">" + (claimed ? "DIKLAIM" : ready ? "KLAIM HADIAH" : "BELUM SELESAI") + "</button></div>";
      }).join("") + "</div>";
      modalBody.querySelectorAll("[data-equip-sp]").forEach(
        (btn) => btn.addEventListener("click", () => {
          save.activeBettaId = btn.dataset.equipSp || "blue_veiltail";
          saveState();
          showToast("Betta aktif diganti!");
          renderCollectionModal();
        })
      );
      modalBody.querySelectorAll("[data-unlock-sp]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const sp = BETTA_BY_ID[btn.dataset.unlockSp || ""];
          if (!sp) return;
          if (sp.unlockCostGems > save.gems) return showToast("Gems tidak cukup!");
          if (sp.unlockCostCoins > save.coins) return showToast("Koin tidak cukup!");
          save.coins -= sp.unlockCostCoins;
          save.gems -= sp.unlockCostGems;
          save.ownedBettas[sp.id] = createStarterOwnedBetta(sp.id, 1);
          save.counters.unlocks = Object.keys(save.ownedBettas).length;
          save.activeBettaId = sp.id;
          saveState();
          showToast(sp.name + " berhasil dibuka!");
          renderCollectionModal();
        })
      );
      modalBody.querySelectorAll("[data-claim]").forEach(
        (btn) => btn.addEventListener("click", () => {
          const q = QUESTS.find((x) => x.id === btn.dataset.claim);
          if (!q || save.claimedQuests.includes(q.id)) return;
          save.claimedQuests.push(q.id);
          save.coins += q.rewardCoins;
          save.gems += q.rewardGems;
          const active = getActiveBetta();
          const res = grantExpToBetta(active, q.rewardExp);
          save.ownedBettas[active.speciesId] = res.updated;
          if (res.levelsGained > 0) save.playerLevel = Math.max(save.playerLevel, res.updated.level);
          saveState();
          showToast("Hadiah " + q.title + " diklaim!");
          renderCollectionModal();
        })
      );
    }
    function renderSettingsModal() {
      var _a, _b, _c, _d, _e, _f;
      modalTitle.textContent = "SETTINGS & ANDROID";
      const s = save.settings;
      modalBody.innerHTML = '<div class="setting-row"><span>Audio</span><button class="btn btn-sm ' + (s.muted ? "btn-rose" : "btn-primary") + '" id="st-mute">' + (s.muted ? "MUTED" : "ON") + '</button></div><label class="muted-text">Master Volume (' + Math.round(s.masterVolume * 100) + '%)<input class="slider" type="range" min="0" max="1" step="0.05" value="' + s.masterVolume + '" id="st-master" /></label><label class="muted-text">Musik Latar (' + Math.round(s.musicVolume * 100) + '%)<input class="slider" type="range" min="0" max="1" step="0.05" value="' + s.musicVolume + '" id="st-music" /></label><label class="muted-text">Efek Suara (' + Math.round(s.sfxVolume * 100) + '%)<input class="slider" type="range" min="0" max="1" step="0.05" value="' + s.sfxVolume + '" id="st-sfx" /></label><div class="setting-row"><span>Grafis Android</span><div class="row gap-sm">' + ["low", "medium", "high"].map((q) => '<button class="btn btn-sm ' + (s.graphicsQuality === q ? "btn-gold" : "btn-outline") + '" data-gfx="' + q + '">' + q.toUpperCase() + "</button>").join("") + '</div></div><div class="setting-row"><span>Target FPS</span><div class="row gap-sm"><button class="btn btn-sm ' + (s.fpsCap === 30 ? "btn-gold" : "btn-outline") + '" data-fps="30">30 FPS</button><button class="btn btn-sm ' + (s.fpsCap === 60 ? "btn-gold" : "btn-outline") + '" data-fps="60">60 FPS</button></div></div><div class="setting-row"><span>Partikel Air</span><button class="btn btn-sm ' + (s.particlesEnabled ? "btn-primary" : "btn-outline") + '" id="st-part">' + (s.particlesEnabled ? "AKTIF" : "HEMAT") + '</button></div><button class="btn btn-rose mt-md" id="st-reset">RESET PROGRES SAVE</button>';
      const sync = () => {
        engine == null ? void 0 : engine.applySettings(save.settings, save.equippedEffect);
        audioEngine.applySettings(save.settings);
        saveState();
        renderSettingsModal();
      };
      (_a = modalBody.querySelector("#st-mute")) == null ? void 0 : _a.addEventListener("click", () => {
        save.settings.muted = !save.settings.muted;
        sync();
      });
      (_b = modalBody.querySelector("#st-master")) == null ? void 0 : _b.addEventListener("change", (e) => {
        save.settings.masterVolume = Number(e.target.value);
        sync();
      });
      (_c = modalBody.querySelector("#st-music")) == null ? void 0 : _c.addEventListener("change", (e) => {
        save.settings.musicVolume = Number(e.target.value);
        sync();
      });
      (_d = modalBody.querySelector("#st-sfx")) == null ? void 0 : _d.addEventListener("change", (e) => {
        save.settings.sfxVolume = Number(e.target.value);
        sync();
      });
      modalBody.querySelectorAll("[data-gfx]").forEach((btn) => btn.addEventListener("click", () => {
        save.settings.graphicsQuality = btn.dataset.gfx;
        sync();
      }));
      modalBody.querySelectorAll("[data-fps]").forEach((btn) => btn.addEventListener("click", () => {
        save.settings.fpsCap = Number(btn.dataset.fps);
        sync();
      }));
      (_e = modalBody.querySelector("#st-part")) == null ? void 0 : _e.addEventListener("click", () => {
        save.settings.particlesEnabled = !save.settings.particlesEnabled;
        sync();
      });
      (_f = modalBody.querySelector("#st-reset")) == null ? void 0 : _f.addEventListener("click", () => {
        save = resetSave();
        sync();
        showToast("Data save direset ke awal.");
      });
    }
    try {
      engine = new BettaArenaEngine(canvasHost, save.selectedArena, save.settings, renderSnapshot, applyBattleEnd);
      engine.applySettings(save.settings, save.equippedEffect);
      audioEngine.applySettings(save.settings);
      engine.enterMenuMode(getActiveBetta(), save.selectedArena);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      const glCheck = probeWebGLSupport();
      if (!glCheck.ok) {
        showDiagnosticError("WebGL Tidak Aktif di Browser", glCheck.reason);
      } else {
        showDiagnosticError(
          "Gagal Memulai Engine 3D",
          "WebGL terdeteksi, namun terjadi error saat memulai arena 3D: " + detail
        );
      }
    }
    updateMenuHeader();
    $("btn-error-reset").addEventListener("click", () => {
      try {
        resetSave();
      } catch {
      }
      location.reload();
    });
    $("btn-error-reload").addEventListener("click", () => location.reload());
    const onNewGame = () => {
      save = createDefaultSave();
      save.hasStarted = true;
      saveState();
      startQuickBattle();
    };
    const onContinue = () => {
      save.hasStarted = true;
      saveState();
      startQuickBattle();
    };
    $("btn-primary-play").addEventListener("click", () => save.hasStarted ? onContinue() : onNewGame());
    $("btn-secondary-play").addEventListener("click", () => save.hasStarted ? onNewGame() : onContinue());
    $("btn-menu-mute").addEventListener("click", () => {
      save.settings.muted = !save.settings.muted;
      engine == null ? void 0 : engine.applySettings(save.settings, save.equippedEffect);
      audioEngine.applySettings(save.settings);
      saveState();
    });
    document.querySelectorAll("[data-nav]").forEach(
      (btn) => btn.addEventListener("click", () => {
        const target = btn.dataset.nav;
        if (target) openModal(target);
      })
    );
    $("btn-modal-close").addEventListener("click", closeModal);
    $("btn-hud-auto").addEventListener("click", () => engine == null ? void 0 : engine.toggleAutoBattle());
    $("btn-hud-pause").addEventListener("click", () => engine == null ? void 0 : engine.togglePause());
    $("btn-pause-resume").addEventListener("click", () => engine == null ? void 0 : engine.togglePause());
    $("btn-pause-menu").addEventListener("click", enterMenu);
    $("btn-res-rematch").addEventListener("click", () => lastBattleConfig ? startBattle(lastBattleConfig) : startQuickBattle());
    $("btn-res-menu").addEventListener("click", enterMenu);
    $("btn-lock-on").addEventListener("click", () => engine == null ? void 0 : engine.toggleTargetLock());
    $("btn-zoom-in").addEventListener("click", () => engine == null ? void 0 : engine.adjustCameraZoom(-1));
    $("btn-zoom-out").addEventListener("click", () => engine == null ? void 0 : engine.adjustCameraZoom(1));
    const actionMap = [
      ["btn-act-attack", "attack"],
      ["btn-act-skill1", "skill1"],
      ["btn-act-skill2", "skill2"],
      ["btn-act-defend", "defend"],
      ["btn-act-dodge", "dodge"],
      ["btn-act-ult", "ultimate"]
    ];
    for (const [id, act] of actionMap) {
      $(id).addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        engine == null ? void 0 : engine.triggerPlayerAction(act);
      });
    }
    const joyZone = $("joystick-zone");
    const joyKnob = $("joystick-knob");
    let joyPointerId = null;
    let joyOrigin = { x: 0, y: 0 };
    const MAX_RADIUS = 42;
    const updateJoystick = (clientX, clientY) => {
      const dx = clientX - joyOrigin.x;
      const dy = clientY - joyOrigin.y;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, MAX_RADIUS);
      const angle = Math.atan2(dy, dx);
      const ox = Math.cos(angle) * clamped;
      const oy = Math.sin(angle) * clamped;
      joyKnob.style.transform = "translate(" + ox + "px, " + oy + "px)";
      engine == null ? void 0 : engine.setMoveInput(ox / MAX_RADIUS, -oy / MAX_RADIUS);
    };
    joyZone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = joyZone.getBoundingClientRect();
      joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      joyPointerId = e.pointerId;
      joyZone.setPointerCapture(e.pointerId);
      updateJoystick(e.clientX, e.clientY);
    });
    joyZone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== joyPointerId) return;
      e.preventDefault();
      updateJoystick(e.clientX, e.clientY);
    });
    const endJoystick = (e) => {
      if (e.pointerId !== joyPointerId) return;
      joyPointerId = null;
      joyKnob.style.transform = "translate(0, 0)";
      engine == null ? void 0 : engine.setMoveInput(0, 0);
    };
    joyZone.addEventListener("pointerup", endJoystick);
    joyZone.addEventListener("pointercancel", endJoystick);
    window.addEventListener("keydown", (e) => {
      if (activeModal && e.code === "Escape") closeModal();
    });
    window.__BFA_APP__ = { engine, getSave: () => save };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootGame);
  } else {
    bootGame();
  }
})();
