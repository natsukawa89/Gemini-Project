// 100% Real Freesound CC0 Audio Engine (curated & ffmpeg-mastered via vibe-motion/sound skill)
const AUDIO_MANIFEST = {
  bgmTitle: "./assets/audio/vibe/bgm_title.mp3",
  bgmCombat: "./assets/audio/vibe/bgm_combat.mp3",
  shoot: "./assets/audio/vibe/sfx_shoot.mp3",
  shootAlt: "./assets/audio/vibe/sfx_shoot_alt.mp3",
  nova: "./assets/audio/vibe/sfx_nova.mp3",
  hit: "./assets/audio/vibe/sfx_hit.mp3",
  crit: "./assets/audio/vibe/sfx_crit.mp3",
  kill: "./assets/audio/vibe/sfx_kill.mp3",
  hurt: "./assets/audio/vibe/sfx_hurt.mp3",
  dash: "./assets/audio/vibe/sfx_dash.mp3",
  gem: "./assets/audio/vibe/sfx_gem.mp3",
  levelup: "./assets/audio/vibe/sfx_levelup.mp3",
  lightning: "./assets/audio/vibe/sfx_lightning.mp3",
  meteor: "./assets/audio/vibe/sfx_meteor.mp3",
  boss: "./assets/audio/vibe/sfx_boss.mp3",
  chest: "./assets/audio/vibe/sfx_chest.mp3",
  ui: "./assets/audio/vibe/sfx_ui.mp3",
};

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let sfxBus = null;
  let bgmBus = null;
  let activeBgmNode = null;
  let activeBgmKey = null;
  const buffers = {};
  let muted = false;
  let loadPromise = null;
  const lastPlayed = {};
  let gemCombo = 0;
  let lastGemAt = 0;
  let shootToggle = 0;

  async function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();

      // Master bus with soft limiter/compressor so dense combat never clips!
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.12;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.85;

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.85;

      bgmBus = ctx.createGain();
      bgmBus.gain.value = 0.34;

      sfxBus.connect(comp);
      bgmBus.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(ctx.destination);
    }

    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    if (!loadPromise) {
      loadPromise = Promise.all(
        Object.entries(AUDIO_MANIFEST).map(async ([key, url]) => {
          try {
            const res = await fetch(url);
            if (!res.ok) return;
            const arr = await res.arrayBuffer();
            buffers[key] = await ctx.decodeAudioData(arr);
          } catch (err) {
            console.warn(`Audio decode failed [${key}]:`, err);
          }
        })
      );
    }
    await loadPromise;
  }

  function playSfx(key, { volume = 0.55, rate = 1.0, jitter = 0.06, cooldown = 0.05 } = {}) {
    if (muted || !ctx || ctx.state !== "running" || !buffers[key]) return;
    const now = ctx.currentTime;
    if (lastPlayed[key] && now - lastPlayed[key] < cooldown) return;
    lastPlayed[key] = now;

    const src = ctx.createBufferSource();
    src.buffer = buffers[key];
    src.playbackRate.value = Math.max(0.5, rate + (Math.random() - 0.5) * 2 * jitter);

    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, now);
    src.connect(g);
    g.connect(sfxBus);
    src.start(now);
  }

  function startBgm(trackKey = "bgmCombat") {
    if (!ctx || ctx.state !== "running" || !buffers[trackKey]) return;
    if (activeBgmKey === trackKey && activeBgmNode) return;
    stopBgm();

    const src = ctx.createBufferSource();
    src.buffer = buffers[trackKey];
    src.loop = true;

    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(1.0, now + 1.1);

    src.connect(g);
    g.connect(bgmBus);
    src.start(now);
    activeBgmNode = { src, g };
    activeBgmKey = trackKey;
  }

  function stopBgm() {
    if (!activeBgmNode) return;
    try {
      activeBgmNode.src.stop();
    } catch {}
    activeBgmNode = null;
    activeBgmKey = null;
  }

  return {
    init,
    startBgm,
    stopBgm,
    toggleMute() {
      muted = !muted;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.04);
      }
      return muted;
    },
    isMuted: () => muted,

    playShoot() {
      shootToggle ^= 1;
      playSfx(shootToggle ? "shoot" : "shootAlt", {
        volume: 0.24,
        rate: 1.12,
        jitter: 0.09,
        cooldown: 0.09,
      });
    },
    playNova() {
      playSfx("nova", { volume: 0.72, rate: 1.05, jitter: 0.04, cooldown: 0.25 });
      playSfx("crit", { volume: 0.42, rate: 1.15, jitter: 0.05, cooldown: 0.2 });
    },
    playHit(isCrit = false) {
      playSfx("hit", {
        volume: isCrit ? 0.36 : 0.22,
        rate: isCrit ? 1.2 : 0.96,
        jitter: 0.1,
        cooldown: 0.055,
      });
      if (isCrit) {
        playSfx("crit", { volume: 0.34, rate: 1.25, jitter: 0.08, cooldown: 0.09 });
      }
    },
    playKill() {
      playSfx("kill", { volume: 0.32, rate: 1.02, jitter: 0.12, cooldown: 0.065 });
    },
    playGem() {
      const now = performance.now();
      gemCombo = now - lastGemAt < 500 ? Math.min(9, gemCombo + 1) : 0;
      lastGemAt = now;
      playSfx("gem", {
        volume: 0.28,
        rate: 1.0 + gemCombo * 0.055,
        jitter: 0.02,
        cooldown: 0.05,
      });
    },
    playDash() {
      playSfx("dash", { volume: 0.5, rate: 1.1, jitter: 0.08, cooldown: 0.12 });
    },
    playHurt() {
      playSfx("hurt", { volume: 0.65, rate: 0.95, jitter: 0.06, cooldown: 0.15 });
    },
    playLevelUp() {
      playSfx("levelup", { volume: 0.68, rate: 1.02, jitter: 0.02, cooldown: 0.3 });
    },
    playChest() {
      playSfx("chest", { volume: 0.72, rate: 1.0, jitter: 0.02, cooldown: 0.3 });
    },
    playBossRoar() {
      playSfx("boss", { volume: 0.78, rate: 0.92, jitter: 0.04, cooldown: 0.5 });
    },
    playUI() {
      playSfx("ui", { volume: 0.45, rate: 1.05, jitter: 0.04, cooldown: 0.05 });
    },
    playLightning() {
      playSfx("lightning", { volume: 0.38, rate: 1.15, jitter: 0.1, cooldown: 0.12 });
    },
    playMeteor() {
      playSfx("meteor", { volume: 0.62, rate: 0.95, jitter: 0.08, cooldown: 0.15 });
    },
  };
}
