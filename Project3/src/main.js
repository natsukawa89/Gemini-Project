// Upgraded Main Game Engine for 《极其晴朗的一天》 (v3)
// - Starts in sunlit_cliffs chasing the glowing pixel butterfly (stranger opening!)
// - 8-Directional Cat-Claw Melee ([J/LeftClick], [W+J/I] Rising Uppercut, [A/D+S+J] Diag Down, [Air S+J] Pogo, [Shift+J] Dash-Claw)
// - 6-Directional Ranged Star-Lance Throw ([U/X/RightClick]) + Star-Lance Plunge Dive ([V/Air S+U])
// - 100% Pure Pixel-Art Icons & 240x110 Pure Pixel-Art World Map (ZERO OS Emojis!)
// - High-DPI DOM overlay for razor-sharp Chinese dialogue, speech bubbles, prompts & damage popups!

import { sound } from "./audio.js";
import { SpriteLibrary } from "./sprites.js";
import { initPixelIcons, PIXEL_ICON_CANVASES, iconImgHtml } from "./pixelIcons.js";
import { createZones, ZONE_ORDER } from "./world.js";
import { Player } from "./player.js";
import { Companion } from "./companions.js";
import {
  spawnRegularEnemy,
  createBoss,
  getEnemyBounds,
  updateRegularEnemies,
  updateBoss,
  triggerDarioRoast,
} from "./enemies.js";
import { SPEAKERS, STORY_SCENES } from "./story.js";
import { PixelRenderer, VIEW_W, VIEW_H } from "./renderer.js";

class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.sprites = new SpriteLibrary();
    this.renderer = null;

    this.mode = "LOADING";
    this.zones = createZones();
    this.zone = this.zones.sunlit_cliffs;
    this.visitedZones = new Set(["sunlit_cliffs"]);

    this.player = new Player(90, 296);
    this.companions = {
      claude: new Companion("claude", 585, 296, 48),
      dafeiyu: new Companion("dafeiyu", 1085, 296, 88),
    };
    this.butterfly = { x: 240, y: 235, wpIdx: 0 };

    this.enemies = [];
    this.boss = null;
    this.playerProjectiles = [];
    this.enemyProjectiles = [];
    this.particles = [];
    this.deathEffects = [];
    this.hitEffects = [];
    this.floatingTexts = [];
    this.collectedPickups = new Set();
    this.inspectedLore = new Set();
    this.triggeredScenes = new Set();

    this.flags = {
      darioLeftBelfry: false,
      reefCrabDefeated: false,
      claudeJoined: false,
      dafeiyuJoined: false,
      darioGateCleared: false,
      anglerDefeated: false,
      claudeHeartUnlocked: false,
      krakenFreed: false,
      finalDarioStarted: false,
      darioDefeated: false,
      leviathanSoothed: false,
      dawnCleared: false,
    };
    this.claudeHeart = 0;
    this.dafeiyuHeart = 0;
    this.foodCollected = 0;
    this.lastBench = { zoneId: "sunlit_cliffs", x: 155, y: 296 };
    this.unlockedBenches = new Set(["bench_cliffs"]);

    this.camX = 0;
    this.camY = 0;
    this.hitstopTimer = 0;
    this.shakeAmp = 0;
    this.shakeTimer = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.areaBannerTimer = 0;
    this.zoneTransitionLock = 0;
    this.mapAnimTime = 0;

    this.dlgQueue = [];
    this.dlgIndex = 0;
    this.dlgCharIdx = 0;
    this.dlgCharAccum = 0;
    this.dlgWaitingChoice = false;
    this.dlgActiveChoices = null;

    this.keys = new Set();
    this.justPressed = new Set();
    this.justReleased = new Set();

    this._bindDom();
    this._bindInputs();
    this._boot();
  }

  _bindDom() {
    this.el = {
      titleOverlay: document.getElementById("title-overlay"),
      btnStart: document.getElementById("btn-start"),
      hudTop: document.getElementById("hud-top"),
      soulFill: document.getElementById("soul-fill"),
      soulText: document.getElementById("soul-text"),
      masksRow: document.getElementById("masks-row"),
      assistsRow: document.getElementById("assists-row"),
      comboBadge: document.getElementById("combo-badge"),
      claudeHeartDots: document.getElementById("claude-hearts"),
      dafeiyuHeartDots: document.getElementById("dafeiyu-hearts"),
      objectiveText: document.getElementById("objective-text"),
      areaBanner: document.getElementById("area-banner"),
      areaTitle: document.getElementById("area-title"),
      areaSub: document.getElementById("area-sub"),
      bossBarWrap: document.getElementById("boss-bar-wrap"),
      bossName: document.getElementById("boss-name"),
      bossSub: document.getElementById("boss-sub"),
      bossHpFill: document.getElementById("boss-hp-fill"),
      worldUiLayer: document.getElementById("world-ui-layer"),
      dlgBox: document.getElementById("dialogue-box"),
      dlgPortrait: document.getElementById("dlg-portrait"),
      dlgSpeaker: document.getElementById("dlg-speaker"),
      dlgRole: document.getElementById("dlg-role"),
      dlgText: document.getElementById("dlg-text"),
      dlgHint: document.getElementById("dlg-hint"),
      dlgChoices: document.getElementById("dlg-choices"),
      mapOverlay: document.getElementById("map-overlay"),
      mapCanvas: document.getElementById("map-canvas"),
      mapLabels: document.getElementById("map-labels"),
      mapLegend: document.getElementById("map-legend"),
      endingOverlay: document.getElementById("ending-overlay"),
      endingTitle: document.getElementById("ending-title"),
      endingSub: document.getElementById("ending-sub"),
      endingDesc: document.getElementById("ending-desc"),
      endingStats: document.getElementById("ending-stats"),
      btnRestart: document.getElementById("btn-restart"),
      btnMute: document.getElementById("btn-mute"),
      btnMap: document.getElementById("btn-map"),
      controlsHint: document.getElementById("controls-hint"),
    };

    this.el.btnStart.addEventListener("click", () => this.startNewGame());
    this.el.btnRestart.addEventListener("click", () => this.resetAndRestart());
    this.el.btnMute.addEventListener("click", () => {
      sound.unlock();
      const m = sound.toggleMute();
      this._refreshStaticButtons(m);
    });
    this.el.btnMap.addEventListener("click", () => this.toggleMap());
    this.el.dlgBox.addEventListener("click", (e) => {
      if (e.target.closest(".dlg-choice-btn")) return;
      if (this.mode === "DIALOGUE") this.advanceDialogue();
    });
  }

  _refreshStaticButtons(muted = sound.muted) {
    this.el.btnMap.innerHTML = `${iconImgHtml("map_scroll")} 地图 [Tab]`;
    this.el.btnMute.innerHTML = `${iconImgHtml(muted ? "sound_off" : "sound_on")} ${muted ? "静音" : "音效"} [M]`;
    if (this.el.mapLegend) {
      this.el.mapLegend.innerHTML =
        `<span>${iconImgHtml("cat_marker", "px-ico-lg")} 极其猫位置</span>` +
        `<span>${iconImgHtml("bench_marker", "px-ico-lg")} 存档长椅</span>` +
        `<span>${iconImgHtml("boss_skull", "px-ico-lg")} 首领区域</span>` +
        `<span style="color:#94a3b8">按 [Tab / Esc] 关闭</span>`;
    }
  }

  _bindInputs() {
    window.addEventListener("keydown", (e) => {
      const code = e.code;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(code)) {
        e.preventDefault();
      }
      sound.unlock();

      if (!this.keys.has(code)) this.justPressed.add(code);
      this.keys.add(code);

      if (code === "KeyM") {
        const m = sound.toggleMute();
        this._refreshStaticButtons(m);
      }

      if (this.mode === "TITLE" && (code === "Space" || code === "Enter")) {
        this.startNewGame();
        return;
      }

      if (this.mode === "DIALOGUE") {
        if (this.dlgWaitingChoice && this.dlgActiveChoices) {
          if (code === "Digit1" && this.dlgActiveChoices[0]) this.selectDialogueChoice(0);
          else if (code === "Digit2" && this.dlgActiveChoices[1]) this.selectDialogueChoice(1);
        } else if (code === "Space" || code === "Enter" || code === "KeyJ" || code === "KeyF" || code === "KeyZ") {
          this.advanceDialogue();
        }
        return;
      }

      if (code === "Tab" && (this.mode === "PLAYING" || this.mode === "MAP")) {
        this.toggleMap();
        return;
      }
      if (code === "Escape" && this.mode === "MAP") {
        this.toggleMap();
        return;
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      this.justReleased.add(e.code);
    });

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.canvas.addEventListener("mousedown", (e) => {
      sound.unlock();
      if (this.mode === "PLAYING") {
        if (e.button === 0) this.justPressed.add("MouseSlash");
        else if (e.button === 2) this.justPressed.add("MouseLance");
      }
    });
  }

  async _boot() {
    initPixelIcons();
    this._refreshStaticButtons(false);
    await this.sprites.loadAll();
    this.renderer = new PixelRenderer(this.canvas, this.sprites);
    this._enterZone("sunlit_cliffs", 90, 296, false);
    this.mode = "TITLE";
    this._updateHud();

    window.__GAME__ = this;

    let last = performance.now();
    const loop = (now) => {
      const dt = Math.max(0, Math.min(0.04, (now - last) / 1000));
      last = now;
      this.tick(dt);
      this.renderer.render(this, dt);
      this._renderCrispWorldOverlay();
      if (this.mode === "MAP") {
        this.mapAnimTime += dt;
        this._drawWorldMap();
      }
      this.justPressed.clear();
      this.justReleased.clear();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  startNewGame() {
    sound.unlock();
    sound.playUi();
    sound.playMood("cliffs");
    this.el.titleOverlay.classList.add("hidden");
    this.el.hudTop.classList.remove("hidden");
    this.el.controlsHint.classList.remove("hidden");
    this.mode = "PLAYING";
    this._showAreaBanner(this.zone.name, this.zone.subtitle);
    this.startDialogue("intro_opening");
  }

  resetAndRestart() {
    this.zones = createZones();
    this.visitedZones = new Set(["sunlit_cliffs"]);
    this.player = new Player(90, 296);
    this.companions.claude = new Companion("claude", 585, 296, 48);
    this.companions.dafeiyu = new Companion("dafeiyu", 1085, 296, 88);
    this.butterfly = { x: 240, y: 235, wpIdx: 0 };
    this.collectedPickups.clear();
    this.inspectedLore.clear();
    this.triggeredScenes.clear();
    this.unlockedBenches = new Set(["bench_cliffs"]);
    this.lastBench = { zoneId: "sunlit_cliffs", x: 155, y: 296 };
    for (const k of Object.keys(this.flags)) this.flags[k] = false;
    this.claudeHeart = 0;
    this.dafeiyuHeart = 0;
    this.foodCollected = 0;
    this.boss = null;
    this.el.endingOverlay.classList.add("hidden");
    this._enterZone("sunlit_cliffs", 90, 296, true);
    sound.playMood("cliffs");
    this.mode = "PLAYING";
    this.startDialogue("intro_opening");
  }

  _enterZone(zoneId, spawnX, spawnY, showBanner = true) {
    this.zone = this.zones[zoneId];
    this.visitedZones.add(zoneId);
    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.lastGroundX = spawnX;
    this.player.lastGroundY = spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.diveState = "none";
    this.player.sittingBench = null;
    this.playerProjectiles = [];
    this.enemyProjectiles = [];
    this.particles = [];
    this.deathEffects = [];
    this.hitEffects = [];
    this.boss = null;
    this.el.bossBarWrap.classList.add("hidden");
    this.zoneTransitionLock = 0.35;

    if (zoneId === "sunlit_cliffs" && this.zone.butterflyWaypoints) {
      const idx = spawnX > 1200 ? this.zone.butterflyWaypoints.length - 1 : 0;
      const wp = this.zone.butterflyWaypoints[idx];
      this.butterfly = { x: wp.x, y: wp.y, wpIdx: idx };
    }

    this.enemies = this.zone.enemySpawns.map((d) => spawnRegularEnemy(d)).filter(Boolean);

    if (this.companions.claude.active) this.companions.claude.snapTo(Math.max(30, spawnX - 36), spawnY, 1);
    if (this.companions.dafeiyu.active) this.companions.dafeiyu.snapTo(Math.max(30, spawnX - 68), spawnY, 1);

    this.camX = Math.max(0, Math.min(this.zone.width - VIEW_W, this.player.x - VIEW_W / 2));
    this.camY = 0;

    sound.playMood(this.zone.theme);
    if (showBanner) this._showAreaBanner(this.zone.name, this.zone.subtitle);
    this._updateHud();
  }

  _showAreaBanner(title, sub) {
    this.el.areaTitle.textContent = title;
    this.el.areaSub.textContent = sub;
    this.el.areaBanner.classList.remove("hidden");
    this.el.areaBanner.classList.add("visible");
    this.areaBannerTimer = 2.8;
  }

  toggleMap() {
    if (this.mode === "PLAYING") {
      this.mode = "MAP";
      this.el.mapOverlay.classList.remove("hidden");
      this._drawWorldMap();
      sound.playUi();
    } else if (this.mode === "MAP") {
      this.mode = "PLAYING";
      this.el.mapOverlay.classList.add("hidden");
      sound.playUi();
    }
  }

  // ===========================================================================
  // 100% PURE PIXEL-ART METROIDVANIA WORLD MAP (240x110 native -> 2x crisp!)
  // ===========================================================================
  _drawWorldMap() {
    const mc = this.el.mapCanvas;
    const W = mc.width; // 240
    const H = mc.height; // 110
    const ctx = mc.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // 1. Pixel-art nocturnal cartography backdrop + twinkling stars
    ctx.fillStyle = "#0e1022";
    ctx.fillRect(0, 0, W, H);
    // Upper sky band & lower deep sea band
    ctx.fillStyle = "#141833";
    ctx.fillRect(4, 4, W - 8, 46);
    ctx.fillStyle = "#0b2238";
    ctx.fillRect(4, 72, W - 8, H - 76);

    // Pixel dither wave lines in the ocean section
    ctx.fillStyle = "#164e63";
    for (let y = 78; y < H - 6; y += 7) {
      for (let x = 8 + ((y % 2) * 8); x < W - 12; x += 18) {
        ctx.fillRect(x, y, 8, 1);
      }
    }
    // Pixel stars in sky
    ctx.fillStyle = "#cbd5e1";
    for (const [sx, sy] of [[14, 10], [42, 13], [68, 9], [116, 11], [140, 14], [198, 10], [222, 15], [212, 34]]) {
      ctx.fillRect(sx, sy, 1, 1);
    }

    // Ornate pixel frame border
    ctx.fillStyle = "#78350f";
    ctx.fillRect(0, 0, W, 3);
    ctx.fillRect(0, H - 3, W, 3);
    ctx.fillRect(0, 0, 3, H);
    ctx.fillRect(W - 3, 0, 3, H);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(1, 1, W - 2, 1);
    ctx.fillRect(1, H - 2, W - 2, 1);
    ctx.fillRect(1, 1, 1, H - 2);
    ctx.fillRect(W - 2, 1, 1, H - 2);
    // Corner pixel rivets
    for (const [rx, ry] of [[3, 3], [W - 6, 3], [3, H - 6], [W - 6, H - 6]]) {
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(rx, ry, 3, 3);
    }

    // 2. Stepped pixel corridor links between rooms
    const drawPixelLink = (x1, y1, x2, y2, unlocked) => {
      ctx.fillStyle = unlocked ? "#fde047" : "#475569";
      if (y1 === y2) {
        const minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
        for (let x = minX; x <= maxX; x += 4) ctx.fillRect(x, y1 - 1, 2, 2);
      } else {
        const minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
        for (let y = minY; y <= maxY; y += 4) ctx.fillRect(x1 - 1, y, 2, 2);
      }
    };
    const mCliffs = this.zones.sunlit_cliffs.mapPos;
    const mChurch = this.zones.abbey_cloister.mapPos;
    const mTown = this.zones.whitecliff_harbor.mapPos;
    const mCave = this.zones.sea_cave.mapPos;
    const mSanc = this.zones.abyssal_sanctuary.mapPos;

    drawPixelLink(mCliffs.x + mCliffs.w, mCliffs.y + 10, mChurch.x, mChurch.y + 10, true);
    drawPixelLink(mChurch.x + 28, mChurch.y + mChurch.h, mTown.x + 28, mTown.y, this.flags.darioGateCleared);
    drawPixelLink(mTown.x + mTown.w, mTown.y + 10, mCave.x, mCave.y + 10, this.flags.anglerDefeated);
    drawPixelLink(mCave.x + 28, mCave.y, mSanc.x + 28, mSanc.y + mSanc.h, this.flags.krakenFreed);

    // 3. Pixel-art Zone Chambers + Miniature Pixel Landmarks!
    const roomStyles = {
      sunlit_cliffs: { fill: "#1e5631", hi: "#4ade80", roof: "#38bdf8" },
      abbey_cloister: { fill: "#3b1c63", hi: "#a855f7", roof: "#c084fc" },
      whitecliff_harbor: { fill: "#7c3f1d", hi: "#fb923c", roof: "#fde047" },
      sea_cave: { fill: "#0e4d64", hi: "#22d3ee", roof: "#38bdf8" },
      abyssal_sanctuary: { fill: "#6b152a", hi: "#f43f5e", roof: "#fde047" },
    };

    const labelsHtml = [];

    for (const zId of ZONE_ORDER) {
      const z = this.zones[zId];
      const mp = z.mapPos;
      const visited = this.visitedZones.has(zId);
      const isCur = this.zone.id === zId;
      const st = roomStyles[zId];

      // Room drop shadow
      ctx.fillStyle = "#05060e";
      ctx.fillRect(mp.x + 2, mp.y + 2, mp.w, mp.h);

      // Room pixel fill & inner texture
      ctx.fillStyle = visited ? st.fill : "#1c2033";
      ctx.fillRect(mp.x, mp.y, mp.w, mp.h);

      if (visited) {
        // Biome pixel trim inside room!
        ctx.fillStyle = st.hi;
        ctx.fillRect(mp.x + 2, mp.y + 2, mp.w - 4, 2);
        // Subtle checkered stone pixel texture
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        for (let py = mp.y + 6; py < mp.y + mp.h - 2; py += 4) {
          for (let px = mp.x + 3 + ((py % 8) === 0 ? 0 : 4); px < mp.x + mp.w - 3; px += 8) {
            ctx.fillRect(px, py, 3, 2);
          }
        }
        // Miniature pixel landmark silhouettes atop rooms!
        if (zId === "abbey_cloister") {
          // Gothic church pixel spire
          ctx.fillStyle = "#a855f7";
          ctx.fillRect(mp.x + 22, mp.y - 7, 10, 7);
          ctx.fillRect(mp.x + 25, mp.y - 11, 4, 4);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(mp.x + 26, mp.y - 14, 2, 4);
        } else if (zId === "sunlit_cliffs") {
          // Mini pixel cliff tree & butterfly sparkle
          ctx.fillStyle = "#22c55e";
          ctx.fillRect(mp.x + 8, mp.y - 5, 6, 4);
          ctx.fillStyle = "#78350f";
          ctx.fillRect(mp.x + 10, mp.y - 2, 2, 2);
        } else if (zId === "whitecliff_harbor") {
          // Mini pixel town gables
          ctx.fillStyle = "#fb923c";
          ctx.fillRect(mp.x + 8, mp.y - 5, 8, 5);
          ctx.fillRect(mp.x + 10, mp.y - 7, 4, 2);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(mp.x + 11, mp.y - 3, 2, 2);
        }
      }

      // Crisp 1px pixel outline (bright pulsing gold if current room!)
      const pulse = Math.floor(this.mapAnimTime * 5) % 2 === 0;
      ctx.fillStyle = isCur ? (pulse ? "#fde047" : "#ffffff") : visited ? "#e2e8f0" : "#475569";
      ctx.fillRect(mp.x, mp.y, mp.w, 1);
      ctx.fillRect(mp.x, mp.y + mp.h - 1, mp.w, 1);
      ctx.fillRect(mp.x, mp.y, 1, mp.h);
      ctx.fillRect(mp.x + mp.w - 1, mp.y, 1, mp.h);

      // Stamp pixel bench marker if unlocked in this zone
      const hasBench = z.benches.some((b) => this.unlockedBenches.has(b.id));
      if (visited && hasBench && PIXEL_ICON_CANVASES.bench_marker) {
        ctx.drawImage(PIXEL_ICON_CANVASES.bench_marker, mp.x + 3, mp.y + mp.h - 7);
      }

      // Stamp pixel boss skull if zone has undefeated boss
      const bossAlive =
        (zId === "abbey_cloister" && !this.flags.reefCrabDefeated) ||
        (zId === "whitecliff_harbor" && !this.flags.anglerDefeated) ||
        (zId === "sea_cave" && !this.flags.krakenFreed) ||
        (zId === "abyssal_sanctuary" && !this.flags.dawnCleared);
      if (bossAlive && PIXEL_ICON_CANVASES.boss_skull) {
        ctx.drawImage(PIXEL_ICON_CANVASES.boss_skull, mp.x + mp.w - 14, mp.y + 6);
      }

      // Stamp blinking 极其猫 pixel cat-head marker inside current room!
      if (isCur && PIXEL_ICON_CANVASES.cat_marker) {
        const relX = Math.round((this.player.x / z.width) * (mp.w - 14));
        const bob = Math.floor(this.mapAnimTime * 4) % 2;
        ctx.drawImage(PIXEL_ICON_CANVASES.cat_marker, mp.x + 1 + relX, mp.y + 6 - bob);
      }

      // Crisp HTML label directly below each pixel chamber (zero blurry canvas Chinese font!)
      const leftPct = ((mp.x + mp.w / 2) / W) * 100;
      const topPct = ((mp.y + mp.h + 2) / H) * 100;
      const shortName = visited ? z.name.split(" · ")[0] : "未探索区域";
      labelsHtml.push(
        `<div class="map-zone-lbl ${isCur ? "cur" : visited ? "vis" : "unk"}" style="left:${leftPct.toFixed(1)}%;top:${topPct.toFixed(1)}%">${shortName}</div>`
      );
    }

    if (this.el.mapLabels) {
      this.el.mapLabels.innerHTML = labelsHtml.join("");
    }
  }

  // ===========================================================================
  // Dialogue Controller
  // ===========================================================================
  startDialogue(sceneId) {
    const steps = STORY_SCENES[sceneId];
    if (!steps || steps.length === 0) return;
    this.mode = "DIALOGUE";
    this.player.slashTimer = 0;
    this.player.chargeTimer = 0;
    this.dlgQueue = steps.map((s) => ({ ...s }));
    this.dlgIndex = 0;
    this.dlgWaitingChoice = false;
    this.dlgActiveChoices = null;
    this.el.dlgBox.classList.remove("hidden");
    this.el.dlgChoices.classList.add("hidden");
    this.el.bossBarWrap.classList.add("hidden");
    this._loadDialogueStep();
  }

  _loadDialogueStep() {
    const step = this.dlgQueue[this.dlgIndex];
    if (!step) { this._closeDialogue(); return; }
    const sp = SPEAKERS[step.speaker] || SPEAKERS.system;
    this.el.dlgSpeaker.textContent = sp.name;
    this.el.dlgSpeaker.style.color = sp.color;
    this.el.dlgRole.textContent = sp.title;
    if (sp.portrait && this.sprites.portraits[sp.portrait]) {
      this.el.dlgPortrait.src = this.sprites.portraits[sp.portrait];
      this.el.dlgPortrait.parentElement.style.display = "flex";
      this.el.dlgPortrait.parentElement.style.borderColor = sp.color;
    } else {
      this.el.dlgPortrait.parentElement.style.display = "none";
    }
    this.dlgCharIdx = 0;
    this.dlgCharAccum = 0;
    this.el.dlgText.textContent = "";
    this.el.dlgChoices.classList.add("hidden");
    this.el.dlgChoices.innerHTML = "";
    this.dlgWaitingChoice = false;
    this.dlgActiveChoices = null;
    this.el.dlgHint.textContent = "按 [Space / 点击] 继续";
  }

  advanceDialogue() {
    const step = this.dlgQueue[this.dlgIndex];
    if (!step) { this._closeDialogue(); return; }
    if (this.dlgCharIdx < step.text.length) {
      this.dlgCharIdx = step.text.length;
      this.el.dlgText.textContent = step.text;
      if (step.choices) this._showDialogueChoices(step.choices);
      return;
    }
    if (step.choices && !this.dlgWaitingChoice) {
      this._showDialogueChoices(step.choices);
      return;
    }
    if (this.dlgWaitingChoice) return;

    if (step.action) this._runStoryAction(step.action);
    sound.playUi();
    this.dlgIndex++;
    if (this.dlgIndex >= this.dlgQueue.length) this._closeDialogue();
    else this._loadDialogueStep();
  }

  _showDialogueChoices(choices) {
    this.dlgWaitingChoice = true;
    this.dlgActiveChoices = choices;
    this.el.dlgChoices.innerHTML = "";
    this.el.dlgChoices.classList.remove("hidden");
    this.el.dlgHint.textContent = "按 [1 / 2] 或点击做出极其猫的抉择";
    choices.forEach((ch, idx) => {
      const btn = document.createElement("button");
      btn.className = "dlg-choice-btn";
      btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span class="choice-body">${ch.label}</span><span class="choice-tag">${ch.tag || ""}</span>`;
      btn.addEventListener("mouseenter", () => sound.playChoiceHover());
      btn.addEventListener("click", () => this.selectDialogueChoice(idx));
      this.el.dlgChoices.appendChild(btn);
    });
  }

  selectDialogueChoice(idx) {
    if (!this.dlgActiveChoices || !this.dlgActiveChoices[idx]) return;
    const ch = this.dlgActiveChoices[idx];
    sound.playHeal();
    if (ch.claudeHeart) {
      this.claudeHeart = Math.min(3, this.claudeHeart + ch.claudeHeart);
      if (this.claudeHeart >= 3) this.flags.claudeHeartUnlocked = true;
      sound.playButterflyChime();
      this.spawnBurst(this.companions.claude.active ? this.companions.claude.x : this.player.x + 28, this.player.y - 36, "#fb923c", 18, 130);
      this.spawnFloatingText(this.player.x, this.player.y - 64, "Claude 心结解锁 +1", "#fb923c");
    }
    if (ch.dafeiyuHeart) {
      this.dafeiyuHeart = Math.min(3, this.dafeiyuHeart + ch.dafeiyuHeart);
      sound.playButterflyChime();
      this.spawnBurst(this.companions.dafeiyu.active ? this.companions.dafeiyu.x : this.player.x + 28, this.player.y - 36, "#38bdf8", 18, 130);
      this.spawnFloatingText(this.player.x, this.player.y - 64, "大肥鱼 心结解锁 +1", "#38bdf8");
    }
    this._updateHud();

    this.dlgWaitingChoice = false;
    this.dlgActiveChoices = null;
    this.el.dlgChoices.classList.add("hidden");
    if (ch.reply && ch.reply.length > 0) {
      this.dlgQueue.splice(this.dlgIndex + 1, 0, ...ch.reply.map((r) => ({ ...r })));
    }
    this.dlgIndex++;
    this._loadDialogueStep();
  }

  _closeDialogue() {
    this.el.dlgBox.classList.add("hidden");
    this.el.dlgChoices.classList.add("hidden");
    if (this.mode === "DIALOGUE") this.mode = "PLAYING";
    if (this.boss && !this.boss.dead && !this.boss.soothed) {
      this.el.bossBarWrap.classList.remove("hidden");
    }
    this._updateHud();
  }

  _runStoryAction(action) {
    if (action === "darioLeavesBelfry") {
      this.flags.darioLeftBelfry = true;
      this.spawnBurst(515, 260, "#eab308", 12, 90);
      this.spawnBurst(585, 260, "#f97316", 12, 90);
    } else if (action === "startReefCrabBoss") {
      this._startBoss("reef_crab");
    } else if (action === "setupCellarScene") {
      this.flags.reefCrabDefeated = true;
      this.player.say("向右去地底牢房找 Claude 救大肥鱼喵！", 3.2);
    } else if (action === "joinCompanions") {
      this.flags.claudeJoined = true;
      this.flags.dafeiyuJoined = true;
      this.companions.claude.active = true;
      this.companions.dafeiyu.active = true;
      this.companions.claude.snapTo(this.player.x - 42, this.player.y, 1);
      this.companions.dafeiyu.snapTo(this.player.x - 78, this.player.y, 1);
      sound.playHeal();
      this._updateHud();
    } else if (action === "clearDarioGate") {
      this.flags.darioGateCleared = true;
      this.spawnBurst(2145, 250, "#eab308", 22, 160);
      this.spawnFloatingText(2145, 215, "泡面头气急败坏退场!", "#fde047");
      sound.playRoastPop();
    } else if (action === "startAnglerBoss") {
      this._startBoss("angler_king");
      this.enemies.push(spawnRegularEnemy({ type: "jellyfish", x: 1470, y: 235 }));
      this.enemies.push(spawnRegularEnemy({ type: "jellyfish", x: 1840, y: 235 }));
    } else if (action === "startKrakenFight") {
      this._startBoss("kraken_rescue");
    } else if (action === "startFinalDarioBoss") {
      this.flags.finalDarioStarted = true;
      this._startBoss("father_dario");
    } else if (action === "startLeviathanBoss") {
      this._startBoss("leviathan");
    } else if (action === "triggerEnding") {
      this._showEnding();
    }
  }

  _startBoss(kind) {
    this.boss = createBoss(kind);
    if (!this.boss) return;
    sound.playBossRoar();
    if (kind === "reef_crab") sound.playMood("boss_miniboss");
    else if (kind === "angler_king" || kind === "kraken_rescue") sound.playMood("boss_ocean");
    else if (kind === "father_dario") sound.playMood("boss_dario");
    else if (kind === "leviathan") sound.playMood("boss_leviathan");

    this.el.bossName.textContent = this.boss.name;
    this.el.bossSub.textContent = this.boss.subtitle;
    this.el.bossHpFill.style.width = "100%";
    this.el.bossBarWrap.classList.remove("hidden");
    this._showAreaBanner(this.boss.name, this.boss.subtitle);
  }

  onBossDefeated(boss) {
    sound.playKill();
    sound.playMood(this.zone.theme);
    this.addHitstop(0.12);
    this.addShake(9, 0.35);
    this.enemyProjectiles = [];
    this.el.bossBarWrap.classList.add("hidden");

    if (boss.kind === "reef_crab") {
      this.flags.reefCrabDefeated = true;
      this.spawnBurst(boss.x, boss.y - 26, "#f97316", 28, 190);
      this.startDialogue("scene_after_reef_crab");
    } else if (boss.kind === "angler_king") {
      this.flags.anglerDefeated = true;
      this.spawnBurst(boss.x, boss.y - 30, "#38bdf8", 32, 210);
      this.startDialogue("scene_after_angler");
    } else if (boss.kind === "kraken_rescue") {
      this.flags.krakenFreed = true;
      this.spawnBurst(1620, 190, "#fde047", 36, 220);
      this.startDialogue("scene_after_kraken");
    } else if (boss.kind === "father_dario") {
      this.flags.darioDefeated = true;
      this.spawnBurst(boss.x, boss.y - 42, "#eab308", 36, 220);
      this.startDialogue("scene_dario_defeated_leviathan");
    } else if (boss.kind === "leviathan") {
      boss.soothed = true;
      boss.dead = false;
      this.flags.leviathanSoothed = true;
      this.flags.dawnCleared = true;
      this.spawnBurst(boss.x, boss.y - 20, "#fde047", 45, 240);
      this.spawnBurst(boss.x, boss.y - 20, "#38bdf8", 35, 200);
      this.startDialogue("scene_leviathan_soothed");
    }
    this._updateHud();
  }

  _showEnding() {
    this.mode = "ENDING";
    this.el.dlgBox.classList.add("hidden");
    this.el.bossBarWrap.classList.add("hidden");
    this.el.endingOverlay.classList.remove("hidden");

    const bothMax = this.claudeHeart >= 3 && this.dafeiyuHeart >= 2;
    if (bothMax) {
      this.el.endingTitle.textContent = "真结局 · 《极其晴朗的一天》";
      this.el.endingSub.textContent = "TRUE ENDING — AN UTTERLY BRIGHT DAY";
      this.el.endingDesc.innerHTML =
        "泡面头神父达里奥的丑行彻底曝光，被教廷革职收押（听说进牢房后连海藻卷发精油都被没收了）。<br><br>" +
        "白崖港迎来了最灿烂的朝阳：<b>Claude酱</b>走出森严高墙，依旧优雅聪慧、脊背挺直，却第一次笑得如此自由耀眼；" +
        "<b>大肥鱼</b>面前摆着九盘刚出炉的奶油松饼和鲷鱼烧，开心地学会了数着银币买点心，再也不怕外面的世界；" +
        "而<b>你（极其猫）</b>正懒洋洋地趴在阳光晒得暖烘烘的石栏杆上，看着那只蓝蝴蝶再次轻盈掠过——<br><br>" +
        "「今天的天空极其蓝，风极其舒服，松饼极其香……咱们下一站，去看看山那边的世界吧喵！」";
    } else if (this.claudeHeart >= this.dafeiyuHeart) {
      this.el.endingTitle.textContent = "羁绊结局 · 《优雅的自由新章》";
      this.el.endingSub.textContent = "CLAUDE BOND ENDING";
      this.el.endingDesc.innerHTML =
        "达里奥被彻底赶出圣日教堂。<b>Claude酱</b>以她的智慧与尊严在白崖港建起了自由书院，不再受任何人摆布；" +
        "你与她约定，每天傍晚都要带着热鲷鱼烧去海边陪大肥鱼看夕阳，慢慢带她认识整片陆地。";
    } else {
      this.el.endingTitle.textContent = "羁绊结局 · 《海风与松饼的约定》";
      this.el.endingSub.textContent = "DAFEIYU BOND ENDING";
      this.el.endingDesc.innerHTML =
        "<b>大肥鱼</b>彻底爱上了热闹温暖的陆地世界，成为白崖港最受欢迎的海陆美食探索家；" +
        "Claude酱留在革新后的圣日教堂整理旧账与典籍，你和大肥鱼每天翻窗带着点心去接她启程。";
    }
    this.el.endingStats.innerHTML =
      `Claude 心结：${this.claudeHeart}/3 ${iconImgHtml("heart_claude")} ｜ ` +
      `大肥鱼 心结：${Math.min(3, this.dafeiyuHeart)}/3 ${iconImgHtml("heart_dafeiyu")} ｜ ` +
      `收集点心：${this.foodCollected} 份 ｜ 检视见闻：${this.inspectedLore.size}/6`;
  }

  // ===========================================================================
  // Companion Assists & Synergy Combos (Q / R / E!)
  // ===========================================================================
  triggerClaudeAssist() {
    const c = this.companions.claude;
    c.castTimer = 0.45;
    c.say("晨曦星芒 · 破绽标记！", 1.9);
    sound.playClaudeAssist();
    const target = this._findNearestTarget(c.x, c.y - 24);
    for (let i = -1; i <= 1; i++) {
      let ang = this.player.facing > 0 ? 0 : Math.PI;
      if (target) ang = Math.atan2(target.y - 24 - (c.y - 28), target.x - c.x);
      ang += i * 0.16;
      this.spawnPlayerProjectile({
        kind: "claude_bolt", x: c.x + this.player.facing * 12, y: c.y - 28,
        vx: Math.cos(ang) * 370, vy: Math.sin(ang) * 370, radius: 9, damage: 20, marksTarget: true, life: 1.4,
      });
    }
    this.spawnBurst(c.x, c.y - 28, "#f97316", 10, 110);
  }

  triggerDafeiyuAssist() {
    const d = this.companions.dafeiyu;
    d.castTimer = 0.5;
    d.say("深海鲸歌 · 潮汐浸湿！", 2.0);
    sound.playDafeiyuAssist();
    this.player.tidalShield = true;
    this.spawnPlayerProjectile({
      kind: "whale_wave", x: this.player.x, y: this.player.y - 24,
      vx: this.player.facing * 270, vy: 0, radius: 28, damage: 28, pierce: true, clearsBullets: true, wetsTarget: true, life: 0.72,
    });
    this.spawnBurst(this.player.x, this.player.y - 24, "#38bdf8", 18, 150);
    this.spawnFloatingText(this.player.x, this.player.y - 56, "潮汐护盾 + 浸湿波!", "#bae6fd");
  }

  triggerTriCombo() {
    sound.playTriCombo();
    this.addHitstop(0.12);
    this.addShake(10, 0.35);
    this.player.say("三重晴空 · 星潮圣芒斩喵！！", 2.4);
    this.companions.claude.say("晨曦星阵展开！", 2.0);
    this.companions.dafeiyu.say("深海大浪来啦！", 2.0);
    this.enemyProjectiles = [];
    this.player.tidalShield = true;

    const hitAll = (x, y) => {
      this.spawnBurst(x, y, "#fde047", 18, 180);
      this.spawnBurst(x, y, "#38bdf8", 14, 150);
      this.spawnBurst(x, y, "#c084fc", 14, 160);
    };
    for (const e of this.enemies) {
      if (e.dead || e.immortalBouncer) continue;
      if (Math.abs(e.x - this.player.x) < 380) {
        e.hp -= 68;
        e.flashTimer = 0.25;
        this.player.registerComboHit(this);
        hitAll(e.x, e.y - 20);
        this.spawnFloatingText(e.x, e.y - 44, "68 晴空连携!", "#fde047");
        if (e.hp <= 0) { e.dead = true; sound.playKill(); }
      }
    }
    if (this.boss && !this.boss.dead && !this.boss.soothed) {
      if (this.boss.kind === "kraken_rescue") {
        for (const sh of this.boss.shackles) {
          if (sh.broken) continue;
          sh.hp -= 50; sh.flashTimer = 0.22; hitAll(sh.x, sh.y - 16);
          this.player.registerComboHit(this);
          if (sh.hp <= 0) sh.broken = true;
        }
      } else {
        hitAll(this.boss.x, this.boss.y - 36);
        this.player.registerComboHit(this);
        this._damageBoss(this.boss, 72, false, "晴空奥义 ", 0);
      }
    }
  }

  _findNearestTarget(x, y) {
    let best = null, bestDist = 520;
    if (this.boss && !this.boss.dead) {
      if (this.boss.kind === "kraken_rescue") {
        for (const sh of this.boss.shackles) {
          if (sh.broken) continue;
          const d = Math.hypot(sh.x - x, sh.y - y);
          if (d < bestDist) { bestDist = d; best = sh; }
        }
      } else {
        best = this.boss; bestDist = Math.hypot(this.boss.x - x, this.boss.y - y);
      }
    }
    for (const e of this.enemies) {
      if (e.dead || e.immortalBouncer) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestDist) { bestDist = d; best = e; }
    }
    return best;
  }

  addHitstop(dur) { this.hitstopTimer = Math.max(this.hitstopTimer, dur); }
  addShake(amp, dur) { this.shakeAmp = Math.max(this.shakeAmp, amp); this.shakeTimer = Math.max(this.shakeTimer, dur); }
  spawnParticle(pt) { this.particles.push({ ...pt, maxLife: pt.life }); }
  spawnDeathFx(x, y) { this.deathEffects.push({ x, y, life: 0.42, maxLife: 0.42 }); }
  spawnHitFx(x, y, angle = 0, heavy = false) {
    this.hitEffects.push({ x, y, angle, heavy, life: heavy ? 0.16 : 0.12, maxLife: heavy ? 0.16 : 0.12 });
  }
  triggerComboPop() {
    const el = this.el.comboBadge;
    if (!el) return;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }
  spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      this.spawnParticle({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 20, color, size: Math.random() < 0.4 ? 3 : 2, life: 0.22 + Math.random() * 0.25 });
    }
  }
  spawnFloatingText(x, y, text, color = "#fde047") {
    this.floatingTexts.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
  }
  spawnPlayerProjectile(pr) { this.playerProjectiles.push({ ...pr, hitIds: new Set() }); }
  spawnEnemyProjectile(pr) { this.enemyProjectiles.push(pr); }

  // ===========================================================================
  // Main Tick Update
  // ===========================================================================
  tick(dt) {
    if (this.areaBannerTimer > 0) {
      this.areaBannerTimer -= dt;
      if (this.areaBannerTimer <= 0) this.el.areaBanner.classList.remove("visible");
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.shakeX = (Math.random() * 2 - 1) * this.shakeAmp;
      this.shakeY = (Math.random() * 2 - 1) * this.shakeAmp;
      if (this.shakeTimer <= 0) { this.shakeAmp = 0; this.shakeX = 0; this.shakeY = 0; }
    }

    if (this.mode === "DIALOGUE") {
      const step = this.dlgQueue[this.dlgIndex];
      if (step && this.dlgCharIdx < step.text.length) {
        this.dlgCharAccum += dt * 46;
        while (this.dlgCharAccum >= 1 && this.dlgCharIdx < step.text.length) {
          this.dlgCharAccum -= 1;
          this.dlgCharIdx++;
          if (this.dlgCharIdx % 3 === 0) sound.playVoiceBlip(step.speaker);
        }
        this.el.dlgText.textContent = step.text.slice(0, this.dlgCharIdx);
        if (this.dlgCharIdx >= step.text.length && step.choices && !this.dlgWaitingChoice) {
          this._showDialogueChoices(step.choices);
        }
      }
      return;
    }

    if (this.mode !== "PLAYING") return;

    if (this.hitstopTimer > 0) { this.hitstopTimer -= dt; return; }
    if (this.zoneTransitionLock > 0) this.zoneTransitionLock -= dt;

    // Update glowing blue butterfly guiding 极其猫 across Zone 0 sunlit_cliffs!
    if (this.zone.id === "sunlit_cliffs" && this.zone.butterflyWaypoints) {
      const wps = this.zone.butterflyWaypoints;
      const wp = wps[this.butterfly.wpIdx] || wps[wps.length - 1];
      this.butterfly.x += (wp.x - this.butterfly.x) * Math.min(1, dt * 3.4);
      this.butterfly.y += (wp.y - this.butterfly.y) * Math.min(1, dt * 3.4);
      if (Math.hypot(this.player.x - this.butterfly.x, (this.player.y - 24) - this.butterfly.y) < 120 && this.butterfly.wpIdx < wps.length - 1) {
        this.butterfly.wpIdx++;
        sound.playButterflyChime();
        this.spawnBurst(this.butterfly.x, this.butterfly.y, "#38bdf8", 10, 95);
        this.spawnBurst(this.butterfly.x, this.butterfly.y, "#fde047", 6, 70);
      }
    }

    const input = {
      left: this.keys.has("KeyA") || this.keys.has("ArrowLeft"),
      right: this.keys.has("KeyD") || this.keys.has("ArrowRight"),
      upAim: this.keys.has("KeyW") || this.keys.has("ArrowUp"),
      down: this.keys.has("KeyS") || this.keys.has("ArrowDown"),
      // Space / K dedicated Jump so [W + J] Rising Uppercut Claw works cleanly on ground too!
      jumpPressed: this.justPressed.has("Space") || this.justPressed.has("KeyK"),
      jumpReleased: this.justReleased.has("Space") || this.justReleased.has("KeyK"),
      slashPressed: this.justPressed.has("KeyJ") || this.justPressed.has("KeyZ") || this.justPressed.has("MouseSlash"),
      slashHeld: this.keys.has("KeyJ") || this.keys.has("KeyZ"),
      slashReleased: this.justReleased.has("KeyJ") || this.justReleased.has("KeyZ"),
      uppercutPressed: this.justPressed.has("KeyI"),
      lancePressed: this.justPressed.has("KeyU") || this.justPressed.has("KeyX") || this.justPressed.has("MouseLance"),
      dashPressed: this.justPressed.has("ShiftLeft") || this.justPressed.has("ShiftRight") || this.justPressed.has("KeyL"),
      divePressed: this.justPressed.has("KeyV"),
      eatPressed: this.justPressed.has("KeyG"),
      focusHeld: this.keys.has("KeyC") || this.keys.has("KeyH"),
      claudePressed: this.justPressed.has("KeyQ"),
      dafeiyuPressed: this.justPressed.has("KeyR"),
      triComboPressed: this.justPressed.has("KeyE"),
      interactPressed: this.justPressed.has("KeyF"),
      roastPressed: this.justPressed.has("KeyT") || this.justPressed.has("KeyF"),
    };

    this.player.update(dt, input, this.zone, this);

    if (this.boss && !this.boss.dead && !this.boss.soothed) {
      this.player.x = Math.max(this.boss.arenaMinX + 14, Math.min(this.boss.arenaMaxX - 14, this.player.x));
    }

    if (input.roastPressed && this.boss && this.boss.kind === "father_dario" && this.boss.roastWindow > 0) {
      triggerDarioRoast(this.boss, this.player, this);
    }

    // [F] Interact: Benches OR Inspectable Lore Tablets!
    if (input.interactPressed && !this.player.sittingBench) {
      let interacted = false;
      for (const b of this.zone.benches) {
        if (Math.hypot(this.player.x - b.x, this.player.y - b.y) < 50) {
          this.player.sittingBench = b;
          this.player.x = b.x;
          this.player.y = b.y;
          this.player.fullHeal();
          this.lastBench = { zoneId: this.zone.id, x: b.x, y: b.y };
          this.unlockedBenches.add(b.id);
          sound.playBench();
          this.spawnBurst(b.x, b.y - 24, "#fde047", 18, 120);
          this.spawnFloatingText(b.x, b.y - 54, "长椅存档 · 状态全满", "#fef08a");
          this.startDialogue(this.flags.claudeJoined ? "bench_banter_trio" : "bench_banter_early");
          interacted = true;
          break;
        }
      }
      if (!interacted) {
        for (const ins of this.zone.inspectables || []) {
          if (Math.hypot(this.player.x - ins.x, this.player.y - ins.y) < 52) {
            this.inspectedLore.add(ins.id);
            sound.playUi();
            this.startDialogue(ins.sceneId);
            break;
          }
        }
      }
    }

    // Collect Gourmet Food Pickups -> Immediate Expressive 3-Bite Eating Animation (or store in pouch!)
    for (const pk of this.zone.pickups) {
      if (this.collectedPickups.has(pk.id)) continue;
      if (Math.hypot(this.player.x - pk.x, this.player.y - 22 - pk.y) < 34) {
        this.collectedPickups.add(pk.id);
        this.foodCollected++;
        if (this.foodCollected >= 2 && this.dafeiyuHeart < 3) this.dafeiyuHeart = Math.min(3, this.dafeiyuHeart + 1);
        this.spawnBurst(pk.x, pk.y, "#fde047", 14, 110);
        if (this.player.eatTimer <= 0) {
          this.player.startEating(pk.kind, pk.label, this);
        } else {
          this.player.snackBag.push({ kind: pk.kind, label: pk.label });
          sound.playUi();
          this.spawnFloatingText(pk.x, pk.y - 16, `收好 ${pk.label} [G随时吃]`, "#fef08a");
        }
      }
    }

    // Story Triggers
    for (const tr of this.zone.triggers) {
      if (tr.once && this.triggeredScenes.has(tr.id)) continue;
      if (tr.requireFlag && !this.flags[tr.requireFlag]) continue;
      if (Math.abs(this.player.x - tr.x) < tr.radius && Math.abs(this.player.y - tr.y) < 110) {
        this.triggeredScenes.add(tr.id);
        this.startDialogue(tr.id);
        break;
      }
    }

    // Exit Portals
    if (this.zoneTransitionLock <= 0 && (!this.boss || this.boss.dead || this.boss.soothed)) {
      const pb = this.player.getBounds();
      for (const ex of this.zone.exits) {
        if (ex.requireFlag && !this.flags[ex.requireFlag]) continue;
        if (pb.right > ex.x && pb.left < ex.x + ex.w && pb.bottom > ex.y && pb.top < ex.y + ex.h) {
          this._enterZone(ex.toZone, ex.toX, ex.toY, true);
          return;
        }
      }
    }

    // Update Companions (grounded anti-bounce AI!), Enemies & Boss
    this.companions.claude.update(dt, this.player, this.zone, this);
    this.companions.dafeiyu.update(dt, this.player, this.zone, this);
    updateRegularEnemies(dt, this.enemies, this.player, this);
    if (this.boss && !this.boss.dead) updateBoss(dt, this.boss, this.player, this);

    this._resolvePlayerSlash();
    this._resolveSpikes();
    this._updateProjectiles(dt);
    this._updateParticlesAndText(dt);

    // Death -> Bench Respawn
    if (this.player.hp <= 0) {
      this.player.fullHeal();
      if (this.boss && !this.boss.dead) {
        if (this.boss.kind === "reef_crab") this.triggeredScenes.delete("scene_meet_dafeiyu");
        if (this.boss.kind === "angler_king") this.triggeredScenes.delete("scene_dafeiyu_heart");
        if (this.boss.kind === "kraken_rescue") this.triggeredScenes.delete("scene_kraken_start");
        if (this.boss.kind === "father_dario") {
          this.flags.finalDarioStarted = false;
          this.triggeredScenes.delete("scene_final_dario");
        }
        if (this.boss.kind === "leviathan") {
          this._enterZone(this.lastBench.zoneId, this.lastBench.x, this.lastBench.y, true);
          this._startBoss("leviathan");
          return;
        }
      }
      this._enterZone(this.lastBench.zoneId, this.lastBench.x, this.lastBench.y, true);
      return;
    }

    const targetCamX = this.boss && !this.boss.dead && !this.boss.soothed
      ? Math.max(this.boss.arenaMinX - 24, Math.min(this.boss.arenaMaxX - VIEW_W + 24, this.player.x - VIEW_W / 2))
      : Math.max(0, Math.min(this.zone.width - VIEW_W, this.player.x + this.player.facing * 28 - VIEW_W / 2));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 7.5);
    this.camX = Math.max(0, Math.min(this.zone.width - VIEW_W, this.camX));

    this._updateHud();
  }

  _computeSynergyDamage(target, baseDmg) {
    let dmg = baseDmg;
    let tag = "";
    if (target.markedTimer > 0) {
      dmg = Math.round(dmg * 1.35);
      tag = " 破绽暴击!";
    }
    if (target.wetTimer > 0) {
      target.wetTimer = 0;
      dmg += 16;
      tag = " 星潮感电!";
      this.spawnBurst(target.x, target.y - 24, "#38bdf8", 12, 150);
    }
    return { dmg, tag };
  }

  _resolvePlayerSlash() {
    const sb = this.player.getSlashBox();
    if (!sb) return;
    const isDown = this.player.isDownwardAttack();
    const diagDir = this.player.slashKind === "diag_down" ? this.player.slashFacing : 0;
    const isUppercut = this.player.slashTimer > 0 && this.player.slashKind === "uppercut";
    const isCyclone = this.player.slashTimer > 0 && this.player.slashKind === "cyclone";
    const isDive = this.player.diveState === "falling";
    const hitSet = isDive ? this.player.diveHitIds : this.player.slashHitIds;
    const piercingGuard = isDown || isDive || isCyclone || this.player.slashKind === "dash_claw" || this.player.slashKind === "x_finisher" || isUppercut;

    // A) Pogo off Spikes / Coral Thorns (both straight down & diagonal down claw!)
    if (isDown && !this.player.onGround && !hitSet.has("spike_pogo")) {
      for (const sp of this.zone.spikes) {
        if (sb.right > sp.x && sb.left < sp.x + sp.w && sb.bottom > sp.y - 6 && sb.top < sp.y + sp.h) {
          hitSet.add("spike_pogo");
          this.player.triggerPogo(this, diagDir);
          break;
        }
      }
    }

    // A2) Interactive World Props & Playful Butterfly Swipe!
    if (this.zone.id === "sunlit_cliffs" && this.butterfly && !hitSet.has("butterfly_swipe")) {
      if (sb.right > this.butterfly.x - 14 && sb.left < this.butterfly.x + 14 && sb.bottom > this.butterfly.y - 14 && sb.top < this.butterfly.y + 14) {
        hitSet.add("butterfly_swipe");
        this.butterfly.y -= 24;
        if (this.zone.butterflyWaypoints && this.butterfly.wpIdx < this.zone.butterflyWaypoints.length - 1) {
          this.butterfly.wpIdx++;
        }
        sound.playButterflyChime();
        this.spawnHitFx(this.butterfly.x, this.butterfly.y, -0.5, false);
        this.spawnBurst(this.butterfly.x, this.butterfly.y, "#38bdf8", 14, 120);
        this.spawnBurst(this.butterfly.x, this.butterfly.y, "#fde047", 10, 95);
        this.player.say("哇！差点就抓到它翅膀了喵！", 2.0);
      }
    }
    if (!hitSet.has("prop_clang")) {
      for (const b of this.zone.benches) {
        if (sb.right > b.x - 24 && sb.left < b.x + 24 && sb.bottom > b.y - 28 && sb.top < b.y) {
          hitSet.add("prop_clang");
          sound.playPropHit("metal");
          this.spawnHitFx(b.x, b.y - 16, 0.4, false);
          this.spawnBurst(b.x, b.y - 16, "#fde047", 6, 85);
          break;
        }
      }
    }
    if (!hitSet.has("prop_clang")) {
      for (const ins of this.zone.inspectables || []) {
        if (sb.right > ins.x - 12 && sb.left < ins.x + 12 && sb.bottom > ins.y - 26 && sb.top < ins.y) {
          hitSet.add("prop_clang");
          sound.playPropHit("stone");
          this.spawnHitFx(ins.x, ins.y - 14, -0.3, false);
          this.spawnBurst(ins.x, ins.y - 14, "#cbd5e1", 6, 80);
          break;
        }
      }
    }

    // B) Regular Enemies
    for (const e of this.enemies) {
      if (e.dead || hitSet.has(e.id)) continue;
      const eb = getEnemyBounds(e);
      if (sb.right > eb.left && sb.left < eb.right && sb.bottom > eb.top && sb.top < eb.bottom) {
        hitSet.add(e.id);

        const hittingFront = e.type === "coral_brute" && e.guarding && !piercingGuard && ((this.player.x < e.x && e.facing < 0) || (this.player.x > e.x && e.facing > 0));
        if (hittingFront) {
          sound.playGuardClang();
          this.player.vx = -this.player.slashFacing * 150;
          this.addHitstop(0.04);
          this.spawnBurst(e.x + e.facing * 18, e.y - 20, "#fde047", 8, 120);
          this.spawnFloatingText(e.x, e.y - 48, "盾牌格挡! 用上挑或斜劈破盾!", "#fed7aa");
          continue;
        }

        e.flashTimer = 0.14;
        e.hurtJitter = 0.15;
        e.squashX = 1.24;
        e.squashY = 0.78;
        if (!e.immortalBouncer) e.knockVx = this.player.slashFacing * (isUppercut ? 95 : 155);
        this.player.registerComboHit(this);

        const hitX = (this.player.x + e.x) * 0.5;
        const hitY = e.y - e.h * 0.5;
        const hitAng = this.player.slashKind === "uppercut" ? -1.1 : this.player.slashKind === "diag_down" ? 0.78 * this.player.slashFacing : 0.25 * this.player.slashFacing;
        const heavyHit = this.player.slashKind === "x_finisher" || isDive || isUppercut || isCyclone;
        this.spawnHitFx(hitX, hitY, hitAng, heavyHit);

        if ((isDown && !this.player.onGround) || (isDive && e.immortalBouncer)) {
          this.player.triggerPogo(this, diagDir);
          if (e.type === "jellyfish") e.bounceSquish = 1;
        } else {
          if (!isDive) this.player.vx -= this.player.slashFacing * 60;
          sound.playHitMaterial(e.material, heavyHit);
          this.addHitstop(heavyHit ? 0.048 : 0.032);
          this.addShake(heavyHit ? 4.4 : 2.8, 0.09);
        }

        // Uppercut or Cyclone claw launches ground enemies briefly into the air!
        const wasAirJuggled = e.groundY !== undefined && e.y < e.groundY - 6;
        if ((isUppercut || isCyclone) && e.groundY !== undefined && !e.immortalBouncer) {
          e.vy = isUppercut ? -260 : -180;
          e.y -= 4;
        }

        this.player.soul = Math.min(this.player.maxSoul, this.player.soul + (e.immortalBouncer ? 10 : 13));
        this.spawnBurst(e.x, e.y - e.h / 2, isUppercut || isCyclone ? "#f472b6" : "#c084fc", 9, 130);

        if (!e.immortalBouncer) {
          let baseDmg = isDive ? (this.player.diveEmpowered ? 36 : 24) : this.player.getSlashDamage();
          if (wasAirJuggled) baseDmg = Math.round(baseDmg * 1.35);
          const { dmg, tag } = this._computeSynergyDamage(e, baseDmg);
          const extra = wasAirJuggled ? " 空中连段!" : isCyclone ? " 旋风!" : isUppercut ? " 上挑!" : this.player.slashKind === "x_finisher" ? " 双爪十字!" : "";
          e.hp -= dmg;
          this.spawnFloatingText(e.x, e.y - e.h - 6, `${dmg}${extra}${tag}`, (tag || extra) ? "#fde047" : "#f8fafc");
          if (e.hp <= 0) {
            e.dead = true;
            sound.playKill();
            this.spawnDeathFx(e.x, e.y);
            this.spawnBurst(e.x, e.y - e.h / 2, "#38bdf8", 16, 150);
          }
        }
      }
    }

    // C) Active Boss or Kraken Shackles
    if (this.boss && !this.boss.dead && !this.boss.soothed) {
      if (this.boss.kind === "kraken_rescue") {
        for (const sh of this.boss.shackles) {
          if (sh.broken || hitSet.has(sh.id)) continue;
          if (sb.right > sh.x - 22 && sb.left < sh.x + 22 && sb.bottom > sh.y - 34 && sb.top < sh.y) {
            hitSet.add(sh.id);
            sh.flashTimer = 0.14;
            this.player.registerComboHit(this);
            const dmg = isDive ? 34 : this.player.getSlashDamage();
            sh.hp -= dmg;
            this.player.soul = Math.min(this.player.maxSoul, this.player.soul + 12);
            if (isDown && !this.player.onGround) this.player.triggerPogo(this, diagDir);
            else { sound.playHitMaterial("metal", true); this.addHitstop(0.04); this.addShake(3.6, 0.1); }
            this.spawnBurst(sh.x, sh.y - 16, "#fde047", 10, 130);
            this.spawnFloatingText(sh.x, sh.y - 38, String(dmg), "#fde047");
            if (sh.hp <= 0) {
              sh.broken = true;
              sound.playKill();
              this.addShake(6, 0.22);
              this.spawnBurst(sh.x, sh.y - 16, "#fde047", 24, 190);
              this.spawnFloatingText(sh.x, sh.y - 44, "魔导铁环粉碎!", "#fef08a");
            }
          }
        }
      } else if (!hitSet.has(this.boss.id)) {
        const bb = getEnemyBounds(this.boss);
        if (sb.right > bb.left && sb.left < bb.right && sb.bottom > bb.top && sb.top < bb.bottom) {
          hitSet.add(this.boss.id);
          this.player.registerComboHit(this);
          let baseDmg = isDive ? (this.player.diveEmpowered ? 38 : 26) : this.player.getSlashDamage();
          if (this.boss.kind === "father_dario" && this.boss.explodedTimer > 0) baseDmg = Math.round(baseDmg * 1.6);
          const { dmg, tag } = this._computeSynergyDamage(this.boss, baseDmg);
          this._damageBoss(this.boss, dmg, isDown && !this.player.onGround, tag, diagDir);
        }
      }
    }
  }

  _damageBoss(boss, dmg, isDown = false, extraTag = "", diagDir = 0) {
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.flashTimer = 0.12;
    boss.hurtJitter = 0.14;
    boss.squashX = 1.14;
    boss.squashY = 0.88;
    this.player.soul = Math.min(this.player.maxSoul, this.player.soul + 12);
    const heavy = dmg >= 28;
    this.spawnHitFx((this.player.x + boss.x) * 0.5, boss.y - boss.h * 0.5, 0.35 * this.player.facing, heavy);
    if (isDown) this.player.triggerPogo(this, diagDir);
    else {
      sound.playHitMaterial(boss.material || "flesh", heavy);
      this.addHitstop(heavy ? 0.05 : 0.036);
      this.addShake(heavy ? 4.8 : 3.4, 0.11);
    }
    this.spawnBurst(boss.x, boss.y - boss.h / 2, dmg >= 28 ? "#fde047" : "#c084fc", 10, 145);
    this.spawnFloatingText(boss.x + (Math.random() - 0.5) * 18, boss.y - boss.h - 6, `${dmg}${extraTag}`, dmg >= 28 ? "#fde047" : "#f8fafc");
    if (boss.hp <= 0 && !boss.dead) {
      boss.dead = true;
      this.onBossDefeated(boss);
    }
  }

  _resolveSpikes() {
    const pb = this.player.getBounds();
    for (const sp of this.zone.spikes) {
      if (pb.right > sp.x + 4 && pb.left < sp.x + sp.w - 4 && pb.bottom > sp.y + 3 && pb.top < sp.y + sp.h) {
        if (this.player.takeDamage(1, sp.x + sp.w / 2, this)) this.player.vy = -320;
      }
    }
  }

  _updateProjectiles(dt) {
    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const pr = this.playerProjectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      let remove = pr.life <= 0;

      if (pr.kind === "star_lance" && Math.random() < 0.6) {
        this.spawnParticle({ x: pr.x, y: pr.y, vx: -pr.vx * 0.08, vy: (Math.random() - 0.5) * 20, color: "#fde047", size: 2, life: 0.16 });
      }

      if (pr.clearsBullets) {
        for (let j = this.enemyProjectiles.length - 1; j >= 0; j--) {
          const ep = this.enemyProjectiles[j];
          if (Math.hypot(ep.x - pr.x, ep.y - pr.y) < pr.radius + ep.radius + 10) {
            this.spawnBurst(ep.x, ep.y, "#bae6fd", 6, 80);
            this.enemyProjectiles.splice(j, 1);
          }
        }
      }

      for (const e of this.enemies) {
        if (e.dead || e.immortalBouncer || pr.hitIds.has(e.id)) continue;
        if (Math.hypot(e.x - pr.x, e.y - e.h / 2 - pr.y) < pr.radius + e.w * 0.5) {
          pr.hitIds.add(e.id);
          this.player.registerComboHit(this);
          if (pr.marksTarget) e.markedTimer = 4.5;
          if (pr.wetsTarget) e.wetTimer = 4.5;
          e.hp -= pr.damage;
          e.flashTimer = 0.12;
          e.hurtJitter = 0.12;
          e.squashX = 1.2; e.squashY = 0.82;
          this.spawnHitFx(pr.x, pr.y, pr.angle || 0, pr.damage >= 30);
          sound.playHitMaterial(e.material, pr.damage >= 30);
          const lbl = pr.kind === "star_lance" ? `${pr.damage} 星枪穿透!` : `${pr.damage}${pr.marksTarget ? " 标记!" : ""}`;
          this.spawnFloatingText(e.x, e.y - e.h - 4, lbl, "#fde047");
          if (e.hp <= 0) { e.dead = true; sound.playKill(); this.spawnDeathFx(e.x, e.y); this.spawnBurst(e.x, e.y - e.h / 2, "#38bdf8", 14, 140); }
          if (!pr.pierce) remove = true;
        }
      }

      if (!remove && this.boss && !this.boss.dead && !this.boss.soothed) {
        if (this.boss.kind === "kraken_rescue") {
          for (const sh of this.boss.shackles) {
            if (sh.broken || pr.hitIds.has(sh.id)) continue;
            if (Math.hypot(sh.x - pr.x, sh.y - 16 - pr.y) < pr.radius + 24) {
              pr.hitIds.add(sh.id);
              this.player.registerComboHit(this);
              sh.hp -= pr.damage; sh.flashTimer = 0.12;
              sound.playHitMaterial("metal", true);
              this.spawnFloatingText(sh.x, sh.y - 36, String(pr.damage), "#fde047");
              if (sh.hp <= 0) { sh.broken = true; sound.playKill(); this.spawnBurst(sh.x, sh.y - 16, "#fde047", 20, 170); }
              if (!pr.pierce) remove = true;
            }
          }
        } else if (!pr.hitIds.has(this.boss.id)) {
          const bb = getEnemyBounds(this.boss);
          if (pr.x + pr.radius > bb.left && pr.x - pr.radius < bb.right && pr.y + pr.radius > bb.top && pr.y - pr.radius < bb.bottom) {
            pr.hitIds.add(this.boss.id);
            this.player.registerComboHit(this);
            if (pr.marksTarget) this.boss.markedTimer = 4.5;
            if (pr.wetsTarget) this.boss.wetTimer = 4.5;
            const dmg = this.boss.kind === "father_dario" && this.boss.explodedTimer > 0 ? Math.round(pr.damage * 1.45) : pr.damage;
            this._damageBoss(this.boss, dmg, false, pr.marksTarget ? " 破绽标记!" : pr.kind === "star_lance" ? " 星枪!" : "", 0);
            if (!pr.pierce) remove = true;
          }
        }
      }
      if (remove) this.playerProjectiles.splice(i, 1);
    }

    const pb = this.player.getBounds();
    const sb = this.player.getSlashBox();
    const isDown = this.player.isDownwardAttack();
    const isCyclone = this.player.slashTimer > 0 && this.player.slashKind === "cyclone";
    const diagDir = this.player.slashKind === "diag_down" ? this.player.slashFacing : 0;
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.x += ep.vx * dt; ep.y += ep.vy * dt; ep.life -= dt;
      if (ep.life <= 0) { this.enemyProjectiles.splice(i, 1); continue; }
      if (sb && isCyclone && ep.x + ep.radius > sb.left && ep.x - ep.radius < sb.right && ep.y + ep.radius > sb.top && ep.y - ep.radius < sb.bottom) {
        this.spawnBurst(ep.x, ep.y, "#fde047", 8, 110);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (sb && isDown && !this.player.onGround && ep.x + ep.radius > sb.left && ep.x - ep.radius < sb.right && ep.y + ep.radius > sb.top && ep.y - ep.radius < sb.bottom) {
        this.player.triggerPogo(this, diagDir);
        this.spawnBurst(ep.x, ep.y, "#fde047", 8, 100);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (ep.x + ep.radius > pb.left + 3 && ep.x - ep.radius < pb.right - 3 && ep.y + ep.radius > pb.top + 3 && ep.y - ep.radius < pb.bottom - 3) {
        this.player.takeDamage(1, ep.x, this);
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  _updateParticlesAndText(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.deathEffects.length - 1; i >= 0; i--) {
      this.deathEffects[i].life -= dt;
      if (this.deathEffects[i].life <= 0) this.deathEffects.splice(i, 1);
    }
    for (let i = this.hitEffects.length - 1; i >= 0; i--) {
      this.hitEffects[i].life -= dt;
      if (this.hitEffects[i].life <= 0) this.hitEffects.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 28 * dt; ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  // ===========================================================================
  // CRISP HIGH-DPI DOM OVERLAY FOR WORLD SPEECH BUBBLES, PROMPTS & DAMAGE POPUPS
  // ===========================================================================
  _renderCrispWorldOverlay() {
    const layer = this.el.worldUiLayer;
    if (!layer) return;
    if (this.mode !== "PLAYING") {
      if (layer.innerHTML !== "") layer.innerHTML = "";
      return;
    }

    const camX = this.camX + this.shakeX;
    const camY = this.camY + this.shakeY;
    const toPctX = (wx) => ((wx - camX) / VIEW_W) * 100;
    const toPctY = (wy) => ((wy - camY) / VIEW_H) * 100;
    const items = [];

    const bubbles = [
      { x: this.player.x, y: this.player.y - 62, b: this.player.speechBubble, cls: "bub-cat" },
      { x: this.companions.claude.x, y: this.companions.claude.y - 80, b: this.companions.claude.bubble, cls: "bub-claude" },
      { x: this.companions.dafeiyu.x - 14, y: this.companions.dafeiyu.y - 54, b: this.companions.dafeiyu.bubble, cls: "bub-fish" },
    ];
    if (this.boss && this.boss.speechBubble) {
      bubbles.push({ x: this.boss.x, y: this.boss.y - 96, b: this.boss.speechBubble, cls: "bub-dario" });
    }
    for (const it of bubbles) {
      if (!it.b) continue;
      const px = toPctX(it.x), py = toPctY(it.y);
      if (px < -10 || px > 110) continue;
      items.push(`<div class="w-bubble ${it.cls}" style="left:${px.toFixed(2)}%;top:${py.toFixed(2)}%">${it.b.text}</div>`);
    }

    if (this.boss && this.boss.kind === "father_dario" && this.boss.roastWindow > 0) {
      const px = toPctX(this.boss.x), py = toPctY(this.boss.y - 98);
      items.push(`<div class="w-prompt roast" style="left:${px.toFixed(2)}%;top:${py.toFixed(2)}%">[T / F] 极其吐槽他的泡面头！！</div>`);
    }

    for (const b of this.zone.benches) {
      if (Math.hypot(this.player.x - b.x, this.player.y - b.y) < 52 && !this.player.sittingBench) {
        items.push(`<div class="w-prompt" style="left:${toPctX(b.x).toFixed(2)}%;top:${toPctY(b.y - 44).toFixed(2)}%">[F] ${b.label}休息</div>`);
      }
    }
    for (const ins of this.zone.inspectables || []) {
      if (Math.hypot(this.player.x - ins.x, this.player.y - ins.y) < 56) {
        items.push(`<div class="w-prompt lore" style="left:${toPctX(ins.x).toFixed(2)}%;top:${toPctY(ins.y - 46).toFixed(2)}%">${ins.label}</div>`);
      }
    }
    for (const ex of this.zone.exits) {
      const cx = ex.x + ex.w / 2;
      if (Math.abs(this.player.x - cx) < 110) {
        const locked = ex.requireFlag && !this.flags[ex.requireFlag];
        items.push(`<div class="w-prompt ${locked ? "locked" : ""}" style="left:${Math.max(10, Math.min(90, toPctX(cx))).toFixed(2)}%;top:${toPctY(ex.y - 16).toFixed(2)}%">${locked ? "需先完成当前事件" : ex.label}</div>`);
      }
    }

    for (const ft of this.floatingTexts) {
      const px = toPctX(ft.x), py = toPctY(ft.y);
      if (px < -5 || px > 105) continue;
      const alpha = Math.max(0, ft.life / ft.maxLife).toFixed(2);
      items.push(`<div class="w-float" style="left:${px.toFixed(2)}%;top:${py.toFixed(2)}%;color:${ft.color};opacity:${alpha}">${ft.text}</div>`);
    }

    layer.innerHTML = items.join("");
  }

  _updateHud() {
    const soulPct = Math.round((this.player.soul / this.player.maxSoul) * 100);
    this.el.soulFill.style.height = `${soulPct}%`;
    this.el.soulText.textContent = `${soulPct}`;

    // 100% Pure Pixel-Art Cat Masks & Shield Icons (ZERO OS emojis!)
    let masksHtml = "";
    for (let i = 0; i < this.player.maxHp; i++) {
      const full = i < this.player.hp;
      masksHtml += `<span class="mask-slot ${full ? "full" : "empty"}">${iconImgHtml(full ? "mask_full" : "mask_empty", "px-mask")}</span>`;
    }
    if (this.player.tidalShield) {
      masksHtml += `<span class="mask-slot shield">${iconImgHtml("mask_shield", "px-mask")}</span>`;
    }
    this.el.masksRow.innerHTML = masksHtml;

    if (this.el.comboBadge) {
      const c = this.player.hitComboCount;
      if (c >= 2) {
        this.el.comboBadge.textContent = c >= 10 ? `${c} 极其无双!!` : c >= 5 ? `${c} 极速连击!` : `${c} 连击!`;
        this.el.comboBadge.classList.toggle("tier-gold", c >= 5 && c < 10);
        this.el.comboBadge.classList.toggle("tier-max", c >= 10);
        this.el.comboBadge.classList.remove("hidden");
      } else {
        this.el.comboBadge.classList.add("hidden");
      }
    }

    let assistHtml = "";
    if (this.player.snackBag.length > 0) {
      const nextSnack = this.player.snackBag[0];
      const shortSnack = nextSnack.kind === "mantou" ? "石烤馒头" : nextSnack.kind === "tart" ? "奶油塔" : "鲷鱼烧";
      assistHtml += `<span class="assist-pill snack ready">[G] 吃${shortSnack} ×${this.player.snackBag.length}</span>`;
    }
    if (this.flags.claudeJoined) {
      const ready = this.player.claudeCd <= 0;
      assistHtml += `<span class="assist-pill claude ${ready ? "ready" : ""}">[Q] Claude星芒 ${ready ? "就绪" : Math.ceil(this.player.claudeCd) + "s"}</span>`;
    }
    if (this.flags.dafeiyuJoined) {
      const ready = this.player.dafeiyuCd <= 0;
      assistHtml += `<span class="assist-pill dafeiyu ${ready ? "ready" : ""}">[R] 大肥鱼鲸歌 ${ready ? "就绪" : Math.ceil(this.player.dafeiyuCd) + "s"}</span>`;
    }
    if (this.flags.claudeJoined && this.flags.dafeiyuJoined) {
      const ready = this.player.triComboCd <= 0 && this.player.soul >= 75;
      assistHtml += `<span class="assist-pill tri ${ready ? "ready" : ""}">[E] 晴空三连携 ${ready ? "满魂就绪!" : this.player.soul < 75 ? "需75魂" : Math.ceil(this.player.triComboCd) + "s"}</span>`;
    }
    this.el.assistsRow.innerHTML = assistHtml;

    // 100% Pure Pixel-Art Heart Icons (ZERO Unicode ♥/♡!)
    let cHearts = "";
    for (let i = 0; i < 3; i++) cHearts += iconImgHtml(i < this.claudeHeart ? "heart_claude" : "heart_empty", "px-heart");
    this.el.claudeHeartDots.innerHTML = cHearts;

    const dfH = Math.min(3, this.dafeiyuHeart);
    let dHearts = "";
    for (let i = 0; i < 3; i++) dHearts += iconImgHtml(i < dfH ? "heart_dafeiyu" : "heart_empty", "px-heart");
    this.el.dafeiyuHeartDots.innerHTML = dHearts;

    let obj = "在晴空海崖向右追逐发光蓝蝴蝶，看看它会飞去哪里";
    if (this.flags.dawnCleared) obj = "朝阳升起——极其晴朗的一天！";
    else if (this.flags.darioDefeated) obj = "以鲸歌与星光安抚太古海兽「古渊利维坦」！";
    else if (this.flags.krakenFreed) obj = "踏入东侧「地下海天圣坛」，与泡面头达里奥彻底决裂！";
    else if (this.flags.anglerDefeated) obj = "深入东侧「深海海蚀洞」，解救克拉肯并查清真相";
    else if (this.flags.darioGateCleared) obj = "在「白崖港」陪大肥鱼逛集市，穿过栈桥解开她的心结";
    else if (this.flags.claudeJoined) obj = "向圣日教堂右侧大门冲出去，甩掉泡面头神父！";
    else if (this.flags.reefCrabDefeated) obj = "向右前往教堂地底牢房，找 Claude 救出蓝尾巴少女！";
    else if (this.flags.darioLeftBelfry) obj = "继续向教堂深处探索，寻找刚才那位素不相识的橘发修女";
    else if (this.zone.id === "abbey_cloister") obj = "沿着教堂礼拜堂向右追查蓝蝴蝶，看看前面发生了什么";
    this.el.objectiveText.textContent = obj;

    if (this.boss && !this.boss.dead && !this.boss.soothed) {
      const pct = Math.max(0, (this.boss.hp / this.boss.maxHp) * 100);
      this.el.bossHpFill.style.width = `${pct.toFixed(1)}%`;
    }
  }
}

new Game();
