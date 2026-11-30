// Studio-Foley & Action-Coupled Audio Engine for 《极其晴朗的一天》 (v5)
// - Auto-trims PCM leading silence on EVERY SFX buffer for 0ms action-to-audio sync!
// - Real CC0 Freesound studio foley: sword/claw swishes, crunchy bites, stone & grass footsteps,
//   Zoom H2n landing thuds, Tascam metallic clangs, water splashes, fantasy chimes & magic sparkles!
// - Distinct directional audio for all 9 Cat-Claw moves, Star-Lance throw, 3-bite eating,
//   terrain-matched footsteps, prop hits, boss telegraphs & situational zone/boss BGM!

export function resolveAssetUrl(relPath) {
  const norm = relPath.startsWith("./") ? relPath : `./${relPath}`;
  if (typeof window !== "undefined" && window.__PACKED_ASSETS__ && window.__PACKED_ASSETS__[norm]) {
    return window.__PACKED_ASSETS__[norm];
  }
  return norm;
}

const BGM_MOODS = {
  cliffs: { track: "bgm_title", rate: 1.08, filterFreq: 9800, vol: 0.25 },
  church: { track: "bgm_title", rate: 0.92, filterFreq: 4200, vol: 0.24 },
  town: { track: "bgm_title", rate: 1.05, filterFreq: 8500, vol: 0.26 },
  underwater: { track: "bgm_title", rate: 0.84, filterFreq: 2100, vol: 0.25 },
  abbey: { track: "bgm_title", rate: 0.92, filterFreq: 4200, vol: 0.24 },
  garden_cellar: { track: "bgm_title", rate: 0.96, filterFreq: 5200, vol: 0.24 },
  harbor: { track: "bgm_title", rate: 1.06, filterFreq: 8500, vol: 0.26 },
  sea_cave: { track: "bgm_title", rate: 0.84, filterFreq: 2100, vol: 0.25 },
  sanctuary: { track: "bgm_title", rate: 0.88, filterFreq: 3200, vol: 0.26 },
  boss_miniboss: { track: "bgm_combat", rate: 1.0, filterFreq: 9000, vol: 0.28 },
  boss_ocean: { track: "bgm_combat", rate: 0.92, filterFreq: 3600, vol: 0.30 },
  boss_dario: { track: "bgm_combat", rate: 1.12, filterFreq: 11000, vol: 0.31 },
  boss_leviathan: { track: "bgm_combat", rate: 1.03, filterFreq: 7200, vol: 0.32 },
};

// Max clean duration caps & silence-trim thresholds per SFX clip (0ms trigger latency!)
const SFX_TRIM_SPEC = {
  sfx_claw_swish: { maxSec: 0.25, thresh: 0.02 },
  sfx_bite: { maxSec: 0.24, thresh: 0.015 },
  sfx_step_stone: { maxSec: 0.18, thresh: 0.012 },
  sfx_step_grass: { maxSec: 0.20, thresh: 0.018 },
  sfx_land: { maxSec: 0.20, thresh: 0.015 },
  sfx_metal_clang: { maxSec: 0.42, thresh: 0.018 },
  sfx_water_splash: { maxSec: 0.30, thresh: 0.015 },
  sfx_fantasy_ui: { maxSec: 0.42, thresh: 0.012 },
  sfx_magic_chime: { maxSec: 0.95, thresh: 0.01 },
  sfx_hit: { maxSec: 0.25, thresh: 0.015 },
  sfx_crit: { maxSec: 0.32, thresh: 0.015 },
  sfx_dash: { maxSec: 0.24, thresh: 0.015 },
  sfx_shoot: { maxSec: 0.28, thresh: 0.015 },
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.buffers = new Map();
    this.bgmSource = null;
    this.bgmFilter = null;
    this.bgmGain = null;
    this.currentMood = null;
    this.loadingPromise = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;
      this.masterGain.connect(this.ctx.destination);

      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = "lowpass";
      this.bgmFilter.frequency.value = 6000;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.25;

      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loadingPromise) {
      this.loadingPromise = this._preloadAll();
    }
  }

  _trimBuffer(buf, maxSec, thresh = 0.015) {
    const sr = buf.sampleRate;
    const ch0 = buf.getChannelData(0);
    let start = 0;
    for (let i = 0; i < ch0.length; i++) {
      if (Math.abs(ch0[i]) >= thresh) {
        start = Math.max(0, i - Math.floor(sr * 0.002));
        break;
      }
    }
    const maxLen = Math.floor(sr * maxSec);
    const len = Math.max(64, Math.min(ch0.length - start, maxLen));
    const out = this.ctx.createBuffer(buf.numberOfChannels, len, sr);
    const fadeLen = Math.min(Math.floor(sr * 0.025), Math.floor(len * 0.25));
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const src = buf.getChannelData(c);
      const dst = out.getChannelData(c);
      for (let i = 0; i < len; i++) {
        let v = src[start + i];
        if (i >= len - fadeLen) {
          v *= (len - i) / fadeLen;
        }
        dst[i] = v;
      }
    }
    return out;
  }

  async _preloadAll() {
    const files = [
      "bgm_title", "bgm_combat",
      "sfx_shoot", "sfx_shoot_alt", "sfx_hit", "sfx_crit",
      "sfx_dash", "sfx_kill", "sfx_nova", "sfx_lightning",
      "sfx_meteor", "sfx_hurt", "sfx_gem", "sfx_chest",
      "sfx_levelup", "sfx_boss", "sfx_ui",
      // Brand-new studio CC0 Freesound foley clips!
      "sfx_claw_swish", "sfx_bite", "sfx_step_stone", "sfx_step_grass",
      "sfx_land", "sfx_metal_clang", "sfx_water_splash",
      "sfx_fantasy_ui", "sfx_magic_chime",
    ];
    await Promise.all(
      files.map(async (name) => {
        try {
          const res = await fetch(resolveAssetUrl(`./assets/audio/${name}.mp3`));
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          if (this.ctx) {
            let decoded = await this.ctx.decodeAudioData(arr);
            const spec = SFX_TRIM_SPEC[name];
            if (spec) decoded = this._trimBuffer(decoded, spec.maxSec, spec.thresh);
            this.buffers.set(name, decoded);
          }
        } catch {}
      })
    );
    if (this.currentMood && !this.bgmSource) {
      const want = this.currentMood;
      this.currentMood = null;
      this.playMood(want);
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.78, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  playMood(moodKey) {
    const cfg = BGM_MOODS[moodKey] || BGM_MOODS.cliffs;
    if (this.currentMood === moodKey && this.bgmSource) return;
    const prevTrack = this.currentMood ? (BGM_MOODS[this.currentMood] || {}).track : null;
    this.currentMood = moodKey;
    if (!this.ctx || !this.buffers.has(cfg.track)) return;

    const now = this.ctx.currentTime;
    this.bgmFilter.frequency.setTargetAtTime(cfg.filterFreq, now, 0.25);
    this.bgmGain.gain.setTargetAtTime(cfg.vol, now, 0.25);

    if (this.bgmSource && prevTrack === cfg.track) {
      this.bgmSource.playbackRate.setTargetAtTime(cfg.rate, now, 0.35);
      return;
    }
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch {}
      this.bgmSource = null;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.get(cfg.track);
    src.loop = true;
    src.playbackRate.value = cfg.rate;
    src.connect(this.bgmFilter);
    src.start(0);
    this.bgmSource = src;
  }

  playClip(name, volume = 0.52, rate = 1.0, delaySec = 0) {
    if (this.muted || !this.ctx || !this.buffers.has(name)) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.get(name);
    src.playbackRate.value = Math.max(0.4, Math.min(2.6, rate * (0.95 + Math.random() * 0.1)));
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.masterGain);
    src.start(this.ctx.currentTime + delaySec);
    return true;
  }

  _playSubThump(freqStart = 88, freqEnd = 36, dur = 0.11, vol = 0.28, delaySec = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  _playPitchSweep(f0, f1, dur = 0.11, type = "triangle", vol = 0.13, delaySec = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  // ===========================================================================
  // 1. Movement & Terrain-Matched Foley (Footsteps, Landing, Skid, Wall-Jump!)
  // ===========================================================================
  playFootstep(theme = "cliffs") {
    if (this.muted || !this.ctx) return;
    if (theme === "cliffs") {
      this.playClip("sfx_step_grass", 0.24, 1.05);
    } else if (theme === "underwater") {
      this.playClip("sfx_step_stone", 0.14, 0.85);
      this.playClip("sfx_water_splash", 0.13, 1.55);
    } else if (theme === "town") {
      this.playClip("sfx_step_stone", 0.20, 0.88);
    } else {
      this.playClip("sfx_step_stone", 0.21, 1.08);
    }
  }

  playLand(theme = "cliffs", fallSpeed = 240) {
    if (this.muted || !this.ctx) return;
    const heavy = Math.min(1, Math.max(0.35, fallSpeed / 420));
    this.playClip("sfx_land", 0.22 + heavy * 0.26, 1.15 - heavy * 0.22);
    if (theme === "cliffs") this.playClip("sfx_step_grass", 0.20 * heavy, 0.9);
    else if (theme === "underwater") this.playClip("sfx_water_splash", 0.22 * heavy, 1.25);
    if (heavy > 0.72) this._playSubThump(78, 34, 0.09, 0.18 * heavy);
  }

  playSkid(theme = "cliffs") {
    if (this.muted || !this.ctx) return;
    if (theme === "cliffs") this.playClip("sfx_step_grass", 0.22, 1.35);
    else this.playClip("sfx_step_stone", 0.18, 1.45);
  }

  playJump(isDouble = false) {
    if (this.muted || !this.ctx) return;
    if (isDouble) {
      this.playClip("sfx_claw_swish", 0.22, 1.85);
      this._playPitchSweep(420, 920, 0.12, "triangle", 0.15);
    } else {
      this.playClip("sfx_step_stone", 0.18, 1.25);
      this._playPitchSweep(230, 540, 0.10, "sine", 0.15);
    }
  }

  playWallJump() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_land", 0.26, 1.45);
    this._playPitchSweep(310, 780, 0.11, "triangle", 0.16);
  }

  // ===========================================================================
  // 2. Action-Coupled Cat-Claw & Star-Lance Audio (Distinct per Direction!)
  // ===========================================================================
  playClawAttack(kind = "side_1") {
    if (this.muted || !this.ctx) return;
    if (kind === "side_1") {
      this.playClip("sfx_claw_swish", 0.44, 1.28);
      this._playPitchSweep(780, 320, 0.08, "triangle", 0.10);
    } else if (kind === "side_2") {
      this.playClip("sfx_claw_swish", 0.46, 1.52);
      this._playPitchSweep(960, 420, 0.08, "triangle", 0.11);
    } else if (kind === "x_finisher") {
      // Twin-Claw Cross Rend (0ms + 48ms staggered double swish + star flash!)
      this.playClip("sfx_claw_swish", 0.48, 1.18, 0);
      this.playClip("sfx_claw_swish", 0.50, 1.58, 0.048);
      this.playClip("sfx_crit", 0.36, 1.25, 0.03);
      this._playPitchSweep(520, 1280, 0.11, "sawtooth", 0.09, 0.02);
    } else if (kind === "uppercut") {
      // Bottom-to-Top Rising Uppercut Claw: unmistakably RISING whoosh!
      this.playClip("sfx_claw_swish", 0.50, 1.15);
      this._playPitchSweep(240, 1340, 0.14, "sawtooth", 0.12);
      this._playSubThump(110, 62, 0.08, 0.16);
    } else if (kind === "diag_up") {
      this.playClip("sfx_claw_swish", 0.44, 1.48);
      this._playPitchSweep(420, 1180, 0.11, "triangle", 0.11);
    } else if (kind === "diag_down") {
      // Diagonal Down-Left / Down-Right Slash: sharp DESCENDING cut!
      this.playClip("sfx_claw_swish", 0.48, 1.26);
      this._playPitchSweep(1420, 340, 0.11, "sawtooth", 0.11);
    } else if (kind === "down") {
      this.playClip("sfx_claw_swish", 0.46, 1.42);
      this._playPitchSweep(1260, 460, 0.09, "triangle", 0.12);
    } else if (kind === "dash_claw") {
      this.playClip("sfx_dash", 0.42, 1.35);
      this.playClip("sfx_claw_swish", 0.48, 1.44, 0.02);
      this.playClip("sfx_claw_swish", 0.44, 1.72, 0.07);
    } else if (kind === "cyclone") {
      this.playClip("sfx_nova", 0.42, 1.38);
      this.playClip("sfx_claw_swish", 0.46, 1.25, 0);
      this.playClip("sfx_claw_swish", 0.46, 1.50, 0.105);
      this.playClip("sfx_claw_swish", 0.48, 1.78, 0.21);
    }
  }

  // Backward-compatible wrappers
  playSlash(dir = "side", comboStep = 0) {
    if (dir === "up") this.playClawAttack(comboStep >= 2 ? "uppercut" : "diag_up");
    else if (dir === "down") this.playClawAttack(comboStep >= 1 ? "diag_down" : "down");
    else this.playClawAttack(comboStep === 1 ? "side_2" : "side_1");
  }
  playComboFinisher() { this.playClawAttack("x_finisher"); }
  playDashSlash() { this.playClawAttack("dash_claw"); }
  playCyclone() { this.playClawAttack("cyclone"); }

  // Distinct Ranged Star-Lance Javelin Throw!
  playLanceThrow() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_claw_swish", 0.44, 1.72);
    this.playClip("sfx_shoot", 0.42, 1.38, 0.015);
    this._playPitchSweep(1480, 740, 0.14, "sine", 0.12);
  }

  // Hollow Knight Pogo Bounce: Studio Tascam metal ring + crystal ping!
  playPogo() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_metal_clang", 0.34, 1.75);
    this._playPitchSweep(1240, 1860, 0.09, "sine", 0.18);
    this.playClip("sfx_crit", 0.24, 1.48);
  }

  playDiveStart() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_dash", 0.44, 0.82);
    this._playPitchSweep(960, 175, 0.22, "sawtooth", 0.18);
  }

  playDiveImpact() {
    this.playClip("sfx_meteor", 0.62, 0.92);
    this.playClip("sfx_land", 0.56, 0.72);
    this._playSubThump(92, 30, 0.22, 0.36);
  }

  // ===========================================================================
  // 3. Per-Material Combat Impact & Prop Interaction Foley!
  // ===========================================================================
  playHitMaterial(material = "flesh", heavy = false) {
    if (this.muted || !this.ctx) return;
    if (material === "metal") {
      this.playClip("sfx_metal_clang", heavy ? 0.52 : 0.40, heavy ? 0.96 : 1.24);
      this.playClip("sfx_crit", 0.28, 1.32);
    } else if (material === "shell") {
      this.playClip("sfx_hit", 0.52, heavy ? 0.80 : 0.96);
      this.playClip("sfx_bite", 0.26, 0.72); // crisp chitin crack layer!
    } else if (material === "water") {
      this.playClip("sfx_water_splash", heavy ? 0.52 : 0.42, heavy ? 0.92 : 1.18);
      this.playClip(heavy ? "sfx_crit" : "sfx_hit", 0.36, 1.12);
    } else {
      this.playClip(heavy ? "sfx_crit" : "sfx_hit", heavy ? 0.54 : 0.44, heavy ? 1.0 : 1.12);
    }
    if (heavy) {
      this._playSubThump(86, 34, 0.12, 0.28);
    }
  }

  playGuardClang() {
    this.playClip("sfx_metal_clang", 0.52, 1.12);
    this._playPitchSweep(1680, 1020, 0.12, "triangle", 0.16);
  }

  playPropHit(material = "metal") {
    if (material === "metal") this.playClip("sfx_metal_clang", 0.26, 1.48);
    else this.playClip("sfx_step_stone", 0.30, 1.32);
  }

  // ===========================================================================
  // 4. Studio Crunchy 3-Stage Eating SFX + World Interaction Chimes!
  // ===========================================================================
  playSnackLift() {
    this.playClip("sfx_fantasy_ui", 0.32, 1.25);
  }

  playBite(stage = 0) {
    if (this.muted || !this.ctx) return;
    // Real studio Crunch recording (fs:348112) pitched crisply per bite!
    const rates = [1.0, 1.12, 1.26];
    this.playClip("sfx_bite", 0.62, rates[stage % 3]);
    // Cute ascending anime snack chime!
    const notes = [523, 659, 784];
    this._playPitchSweep(notes[stage % 3], notes[stage % 3] * 1.18, 0.08, "triangle", 0.12, 0.03);
    if (stage === 2) {
      this.playClip("sfx_magic_chime", 0.34, 1.32, 0.06);
    }
  }

  playButterflyChime() {
    this.playClip("sfx_magic_chime", 0.28, 1.45);
  }

  playChargeReady() {
    this.playClip("sfx_fantasy_ui", 0.40, 1.55);
    this._playPitchSweep(880, 1320, 0.12, "sine", 0.14);
  }

  playTelegraph() {
    this._playPitchSweep(640, 1280, 0.14, "triangle", 0.18);
    this.playClip("sfx_gem", 0.26, 1.45);
  }

  playDash() { if (!this.playClip("sfx_dash", 0.44, 1.15)) this.playClawAttack("side_1"); }
  playHit(heavy = false) { this.playHitMaterial("flesh", heavy); }
  playHurt() { this.playClip("sfx_hurt", 0.58, 0.96); this._playSubThump(75, 28, 0.16, 0.32); }
  playKill() { this.playClip("sfx_kill", 0.48, 1.05); this._playSubThump(96, 36, 0.14, 0.24); }
  playSpell() { this.playClip("sfx_nova", 0.46, 1.15); }
  playClaudeAssist() { this.playClip("sfx_shoot", 0.48, 1.22); this.playClip("sfx_fantasy_ui", 0.26, 1.45); }
  playDafeiyuAssist() { this.playClip("sfx_water_splash", 0.56, 0.78); this.playClip("sfx_magic_chime", 0.34, 0.92); }
  playTriCombo() {
    this.playClip("sfx_levelup", 0.52, 1.0);
    this.playClip("sfx_magic_chime", 0.46, 1.1);
    this.playClip("sfx_meteor", 0.44, 1.12);
    this._playSubThump(105, 32, 0.24, 0.34);
  }
  playHeal() { this.playClip("sfx_levelup", 0.40, 1.12); this.playClip("sfx_magic_chime", 0.34, 1.2); }
  playBench() { this.playClip("sfx_chest", 0.38, 1.06); this.playClip("sfx_magic_chime", 0.36, 1.05); }
  playBossRoar() { this.playClip("sfx_boss", 0.62, 0.92); this._playSubThump(72, 26, 0.28, 0.34); }
  playPillarWarn() { this.playTelegraph(); }
  playPillarBlast() { this.playClip("sfx_lightning", 0.50, 0.88); this._playSubThump(84, 30, 0.18, 0.30); }
  playChoiceHover() { this.playClip("sfx_fantasy_ui", 0.16, 1.65); }

  playWaterSwim() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_water_splash", 0.20, 1.52);
    this._playPitchSweep(280, 560, 0.09, "sine", 0.10);
  }

  playClamOpen() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_water_splash", 0.30, 1.25);
    this.playClip("sfx_magic_chime", 0.42, 1.32, 0.04);
  }

  playConchSonar() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_magic_chime", 0.50, 0.85);
    this.playClip("sfx_nova", 0.44, 0.92, 0.06);
    this._playPitchSweep(260, 620, 0.34, "sine", 0.18);
    this._playSubThump(110, 40, 0.24, 0.30, 0.08);
  }

  playElectricSpark() {
    if (this.muted || !this.ctx) return;
    this.playClip("sfx_lightning", 0.22, 1.55);
  }

  playRoastPop() {
    if (this.muted || !this.ctx) return;
    this._playPitchSweep(210, 1020, 0.14, "sawtooth", 0.22);
    this.playClip("sfx_meteor", 0.42, 1.25);
  }

  playUi() {
    if (!this.playClip("sfx_fantasy_ui", 0.28, 1.18)) {
      this.playClip("sfx_ui", 0.30, 1.0);
    }
  }

  playVoiceBlip(speakerId) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const profiles = {
      jiqimao: { type: "triangle", base: 650, mod: 115 },
      claude: { type: "sine", base: 525, mod: 55 },
      claude_unknown: { type: "sine", base: 525, mod: 55 },
      dafeiyu: { type: "sine", base: 430, mod: 95 },
      dafeiyu_unknown: { type: "sine", base: 430, mod: 95 },
      dario: { type: "sawtooth", base: 180, mod: 25 },
      dario_exploded: { type: "sawtooth", base: 290, mod: 80 },
      system: { type: "square", base: 360, mod: 20 },
    };
    const p = profiles[speakerId] || profiles.system;
    const osc = this.ctx.createOscillator();
    osc.type = p.type;
    osc.frequency.setValueAtTime(p.base + (Math.random() - 0.5) * p.mod, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(speakerId.startsWith("dario") ? 0.055 : 0.072, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.048);
  }
}

export const sound = new SoundEngine();
