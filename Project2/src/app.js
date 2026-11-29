import * as THREE from "three";
import { loadSpriteSheet } from "./spritesheet.js";
import { loadAllAssets } from "./assets.js";
import { createAudioEngine } from "./audio.js";
import { createRoguelikeGame } from "./game.js";
import { createInspector2D } from "./inspector2d.js";
import { getPixelIconUrl } from "./pixelIcons.js";
import { CHARACTER_ROSTER, getHeroById } from "./roster.js";

function resolveAssetUrl(url) {
  return typeof window !== "undefined" && window.__resolveAsset ? window.__resolveAsset(url) : url;
}

// Wire crisp 16x16 pixel icons across the entire HUD (zero OS emojis!)
document.getElementById("ico-heart").src = getPixelIconUrl("starlight_heal");
document.getElementById("ico-skull").src = getPixelIconUrl("skull");
document.getElementById("ico-sound").src = getPixelIconUrl("sound_on");
document.getElementById("ico-compass").src = getPixelIconUrl("compass");
document.getElementById("ico-book").src = getPixelIconUrl("sprite_book");
document.getElementById("ico-title-book").src = getPixelIconUrl("sprite_book");
document.getElementById("ico-dash").src = getPixelIconUrl("phantom_step");
document.getElementById("ico-nova").src = getPixelIconUrl("nova_mastery");

const loadFill = document.getElementById("load-fill");
const loadLabel = document.getElementById("load-label");
const loadBox = document.getElementById("load-box");
const rosterSection = document.getElementById("roster-section");
const rosterGrid = document.getElementById("roster-grid");
const traitNameEl = document.getElementById("trait-name");
const traitDescEl = document.getElementById("trait-desc");
const btnStart = document.getElementById("btn-start");
const hudAvatar = document.getElementById("hud-avatar");
const hudCharName = document.getElementById("hud-char-name");
const titleCta = document.getElementById("title-cta");
const overlayTitle = document.getElementById("overlay-title");
const overlayLevelUp = document.getElementById("overlay-levelup");
const overlayEnd = document.getElementById("overlay-end");
const hud = document.getElementById("hud");
const bannerEl = document.getElementById("banner");
const inspectorModal = document.getElementById("inspector-modal");
const inspHeroesEl = document.getElementById("insp-heroes");
const inspTitleEl = document.getElementById("insp-title");
const inspConceptImg = document.getElementById("insp-concept-img");

let game = null;
let inspector = null;
let selectedHeroId = CHARACTER_ROSTER[0].id;
let inspHeroId = selectedHeroId;
const sheetsById = {};
const heroPreviewCanvases = [];
const audio = createAudioEngine();
let currentChoices = [];
let currentPickHandler = null;
let bannerTimer = null;

function showBanner(text, kind = "wave") {
  bannerEl.textContent = text;
  bannerEl.className = `show ${kind}`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    bannerEl.className = "";
  }, 2800);
}

function renderSkillIcons(stats) {
  const el = document.getElementById("hud-skills");
  const list = [
    ["star_bolts", "星弹", stats.boltLevel],
    stats.orbitLevel > 0 ? ["orbit_blades", "星刃", stats.orbitLevel] : null,
    stats.meteorLevel > 0 ? ["celestial_meteor", "星陨", stats.meteorLevel] : null,
    stats.chainLevel > 0 ? ["astral_chain", "紫电", stats.chainLevel] : null,
    stats.auraLevel > 0 ? ["frost_aura", "寒星", stats.auraLevel] : null,
    stats.novaLevel > 1 ? ["nova_mastery", "新星", stats.novaLevel] : null,
    stats.stepLevel > 0 ? ["phantom_step", "疾风", stats.stepLevel] : null,
    stats.critLevel > 0 ? ["crit_magnet", "星瞳", stats.critLevel] : null,
  ].filter(Boolean);
  el.innerHTML = list
    .map(
      ([id, name, lv]) =>
        `<div class="skill-chip"><img src="${getPixelIconUrl(id)}" class="px-img" width="16" height="16" alt="" /> ${name} <span class="lv">LV${lv}</span></div>`
    )
    .join("");
}

function updateHud(d) {
  const hpPct = Math.max(0, Math.min(100, (d.hp / d.maxHp) * 100));
  document.getElementById("hud-hp-fill").style.width = `${hpPct}%`;
  document.getElementById("hud-hp-text").textContent = `${Math.ceil(d.hp)}/${d.maxHp}`;

  const xpPct = Math.max(0, Math.min(100, (d.xp / d.xpToNext) * 100));
  document.getElementById("hud-xp-fill").style.width = `${xpPct}%`;
  document.getElementById("hud-xp-text").textContent = `${d.xp}/${d.xpToNext} XP`;
  document.getElementById("hud-lv").textContent = `LV.${d.level}`;

  document.getElementById("hud-wave").textContent = `第 ${d.wave} 波`;
  document.getElementById("hud-time").textContent = d.timeStr;
  document.getElementById("hud-kills").textContent = d.kills;

  const dashRatio = d.dashCd > 0 ? d.dashCd / d.dashMax : 0;
  document.getElementById("cd-dash").style.transform = `scaleY(${dashRatio})`;
  document.getElementById("slot-dash").classList.toggle("ready", dashRatio === 0);
  document.getElementById("txt-dash").textContent = dashRatio > 0 ? `冷却 ${d.dashCd.toFixed(1)}s` : "[Shift] 就绪";

  const novaRatio = d.novaCd > 0 ? d.novaCd / d.novaMax : 0;
  document.getElementById("cd-nova").style.transform = `scaleY(${novaRatio})`;
  document.getElementById("slot-nova").classList.toggle("ready", novaRatio === 0);
  document.getElementById("txt-nova").textContent = novaRatio > 0 ? `冷却 ${d.novaCd.toFixed(1)}s` : "[Space] 就绪";

  const bossBar = document.getElementById("boss-bar");
  if (d.boss) {
    bossBar.hidden = false;
    document.getElementById("boss-name").textContent = `BOSS · ${d.boss.name}`;
    document.getElementById("boss-hp-text").textContent = `${Math.max(0, Math.ceil(d.boss.hp))}/${d.boss.maxHp}`;
    document.getElementById("boss-hp-fill").style.width = `${Math.max(0, (d.boss.hp / d.boss.maxHp) * 100)}%`;
  } else {
    bossBar.hidden = true;
  }

  renderSkillIcons(d.stats);
}

function openLevelUp(choices, title, onPick) {
  currentChoices = choices;
  currentPickHandler = onPick;
  document.getElementById("draft-title").textContent = title;
  const grid = document.getElementById("cards-grid");
  grid.innerHTML = "";
  choices.forEach((c, idx) => {
    const card = document.createElement("button");
    card.className = `upgrade-card rarity-${c.rarity}`;
    card.innerHTML = `
      <div class="card-top">
        <div class="card-icon"><img src="${getPixelIconUrl(c.id)}" class="px-img" alt="" /></div>
        <span class="card-lv">LV.${c.nextLevel}</span>
      </div>
      <div class="card-tag">[${c.tag}]</div>
      <div class="card-name">${c.name}</div>
      <div class="card-desc">${c.description}</div>
      <div class="card-key">按键 [${idx + 1}] 选择</div>
    `;
    card.onclick = () => pickCard(idx);
    grid.appendChild(card);
  });
  overlayLevelUp.hidden = false;
}

function pickCard(idx) {
  if (overlayLevelUp.hidden || !currentChoices[idx] || !currentPickHandler) return;
  const choice = currentChoices[idx];
  const fn = currentPickHandler;
  overlayLevelUp.hidden = true;
  currentChoices = [];
  currentPickHandler = null;
  fn(choice);
}

function openEndModal(summary, victory) {
  document.getElementById("end-badge").textContent = victory ? "VICTORY" : "GAME OVER";
  document.getElementById("end-title").textContent = victory ? "击败星骸巨龙！" : "星光暂歇 · 再战一局";
  document.getElementById("end-sub").textContent = victory
    ? "你用星辰魔法击溃了地牢深处的星骸巨龙！可继续挑战无尽星域，或开启新构筑。"
    : "骷髅军团势头凶猛——调整升级构筑并善用 Shift 闪避与 Space 星辰爆发！";
  document.getElementById("sum-time").textContent = summary.timeStr;
  document.getElementById("sum-wave").textContent = summary.wave;
  document.getElementById("sum-lv").textContent = `LV.${summary.level}`;
  document.getElementById("sum-kills").textContent = summary.kills;
  document.getElementById("btn-endless").hidden = !victory;
  overlayEnd.hidden = false;
}

function syncMuteBtn(muted) {
  document.getElementById("ico-sound").src = getPixelIconUrl(muted ? "sound_off" : "sound_on");
  document.getElementById("txt-mute").textContent = muted ? "静音" : "音效";
}

function makePipsHtml(count, color) {
  let html = "";
  for (let i = 0; i < 5; i++) {
    html += `<span class="stat-pip${i < count ? " on" : ""}"${i < count && color ? ` style="background:${color}"` : ""}></span>`;
  }
  return html;
}

function applySelectedHero(heroId, playClick = false) {
  if (!sheetsById[heroId]) return;
  selectedHeroId = heroId;
  const hero = getHeroById(heroId);
  if (playClick) audio.playUI();

  rosterGrid.querySelectorAll(".hero-card").forEach((el) => {
    el.classList.toggle("selected", el.dataset.heroId === heroId);
  });

  traitNameEl.textContent = `被动 · ${hero.passiveName}`;
  traitNameEl.style.color = hero.accentColor || "var(--gold)";
  traitDescEl.textContent = hero.passiveDesc;
  btnStart.textContent = `以「${hero.name}」出击`;
  hudAvatar.src = resolveAssetUrl(hero.avatarUrl);
  hudAvatar.alt = hero.name;
  hudCharName.textContent = hero.name;

  if (game) game.setCharacter(heroId);
  syncInspectorHero(heroId);
}

function syncInspectorHero(heroId) {
  if (!sheetsById[heroId]) return;
  inspHeroId = heroId;
  const hero = getHeroById(heroId);
  inspTitleEl.textContent = `${hero.name} · 8 向像素精灵图鉴`;
  inspConceptImg.src = resolveAssetUrl(hero.conceptUrl);
  inspHeroesEl.querySelectorAll("button").forEach((b) => {
    b.classList.toggle("active", b.dataset.heroId === heroId);
  });
  if (inspector) inspector.updateSheet(sheetsById[heroId]);
}

function buildRosterUI() {
  rosterGrid.innerHTML = "";
  heroPreviewCanvases.length = 0;
  inspHeroesEl.innerHTML = "";

  for (const hero of CHARACTER_ROSTER) {
    if (!sheetsById[hero.id]) continue;

    const card = document.createElement("button");
    card.type = "button";
    card.className = `hero-card${hero.id === selectedHeroId ? " selected" : ""}`;
    card.dataset.heroId = hero.id;
    card.innerHTML = `
      <div class="hero-stage"><canvas width="108" height="108"></canvas></div>
      <span class="hero-role" style="background:${hero.themeColor}">${hero.roleTag}</span>
      <div class="hero-name">${hero.name}</div>
      <div class="hero-title">${hero.title}</div>
      <div class="hero-stats">
        <div class="stat-row"><span>生命</span><span class="stat-pips">${makePipsHtml(hero.statBars.hp, "#f43f5e")}</span></div>
        <div class="stat-row"><span>火力</span><span class="stat-pips">${makePipsHtml(hero.statBars.atk, hero.themeColor)}</span></div>
        <div class="stat-row"><span>机动</span><span class="stat-pips">${makePipsHtml(hero.statBars.spd, "#38bdf8")}</span></div>
      </div>
    `;
    card.onclick = () => applySelectedHero(hero.id, true);
    rosterGrid.appendChild(card);

    const canvas = card.querySelector("canvas");
    heroPreviewCanvases.push({ heroId: hero.id, canvas, ctx: canvas.getContext("2d") });

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = `pill${hero.id === inspHeroId ? " active" : ""}`;
    pill.dataset.heroId = hero.id;
    pill.innerHTML = `${hero.name} <span class="badge">${hero.roleTag}</span>`;
    pill.onclick = () => syncInspectorHero(hero.id);
    inspHeroesEl.appendChild(pill);
  }

  let previewFrame = 0;
  let lastPreviewTick = performance.now();
  function animateRosterPreviews(now) {
    requestAnimationFrame(animateRosterPreviews);
    if (overlayTitle.hidden) return;
    if (now - lastPreviewTick < 145) return;
    lastPreviewTick = now;
    previewFrame++;
    for (const item of heroPreviewCanvases) {
      const s = sheetsById[item.heroId];
      if (!s) continue;
      const resolved = s.resolveAnim("idle", "south");
      const f = previewFrame % Math.max(1, resolved.frameCount);
      const rect = s.getCellRect(resolved.row, resolved.startCol + f);
      const ctx = item.ctx;
      ctx.clearRect(0, 0, 108, 108);
      ctx.imageSmoothingEnabled = false;
      const drawSz = Math.round(120 * ((s.cellWidth || 84) / 84));
      const ox = Math.round((108 - drawSz) / 2);
      const oy = Math.round((108 - drawSz) / 2) + 2;
      ctx.drawImage(s.image, rect.sx, rect.sy, rect.sw, rect.sh, ox, oy, drawSz, drawSz);
    }
  }
  requestAnimationFrame(animateRosterPreviews);
}

async function loadPrebakedEnemiesIfPresent() {
  const manifestUrl = "./assets/baked_enemies/manifest.json";
  if (!(typeof window !== "undefined" && window.__hasAsset && window.__hasAsset(manifestUrl))) {
    return null;
  }
  const res = await fetch(manifestUrl);
  if (!res.ok) return null;
  const manifest = await res.json();
  const baked = {};
  await Promise.all(
    Object.entries(manifest).map(async ([typeKey, info]) => {
      const imgUrl = resolveAssetUrl(`./assets/baked_enemies/${info.file}`);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);

      const texture = new THREE.CanvasTexture(canvas);
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      baked[typeKey] = {
        texture,
        canvas,
        cols: info.cols,
        rows: info.rows,
        cellSize: info.cellSize,
        walkFrames: info.walkFrames,
        attackFrames: info.attackFrames,
        deathFrames: info.deathFrames,
      };
    })
  );
  return baked;
}

async function boot() {
  if (typeof window !== "undefined" && window.__ASSETS_READY) {
    loadLabel.textContent = "正在解压离线像素与 3D 资产包...";
    loadFill.style.width = "12%";
    await window.__ASSETS_READY;
  }

  const prebaked = await loadPrebakedEnemiesIfPresent();
  if (prebaked) {
    window.__PREBAKED_ENEMIES = prebaked;
  }

  const [assets] = await Promise.all([
    loadAllAssets(
      (p, label) => {
        loadFill.style.width = `${Math.round(15 + p * 85)}%`;
        loadLabel.textContent = `加载角色精灵与 3D 资产 (${Math.round(15 + p * 85)}%) · ${label}`;
      },
      { skipEnemyModels: Boolean(prebaked) }
    ),
    ...CHARACTER_ROSTER.map(async (hero) => {
      try {
        sheetsById[hero.id] = await loadSpriteSheet({
          baseUrl: hero.sheetBaseUrl,
          jsonFile: hero.sheetJsonFile,
          castTheme: hero.castTheme,
        });
      } catch (err) {
        console.warn(`Hero spritesheet load skipped [${hero.id}]:`, err);
      }
    }),
  ]);

  const primarySheet = sheetsById[selectedHeroId] || Object.values(sheetsById)[0];
  if (!primarySheet) throw new Error("No hero spritesheet could be loaded");

  inspector = createInspector2D(inspectorModal, primarySheet);

  game = createRoguelikeGame({
    container: document.getElementById("viewport"),
    dmgLayer: document.getElementById("dmg-layer"),
    sheet: primarySheet,
    sheetsById,
    roster: CHARACTER_ROSTER,
    initialCharId: selectedHeroId,
    assets,
    audio,
    callbacks: {
      onHudUpdate: updateHud,
      onBanner: showBanner,
      onLevelUp: openLevelUp,
      pickCard,
      onVictory: (s) => openEndModal(s, true),
      onGameOver: (s) => openEndModal(s, false),
      onToggleMute: () => syncMuteBtn(audio.toggleMute()),
    },
  });

  buildRosterUI();
  applySelectedHero(selectedHeroId, false);

  loadBox.hidden = true;
  rosterSection.hidden = false;
  titleCta.hidden = false;

  btnStart.onclick = () => {
    overlayTitle.hidden = true;
    hud.hidden = false;
    game.startNewRun(selectedHeroId);
  };
  document.getElementById("btn-restart").onclick = () => {
    overlayEnd.hidden = true;
    hud.hidden = false;
    game.startNewRun(selectedHeroId);
  };
  const openRoster = () => {
    overlayEnd.hidden = true;
    overlayLevelUp.hidden = true;
    hud.hidden = true;
    overlayTitle.hidden = false;
    game.returnToTitle();
  };
  document.getElementById("btn-switch-hero").onclick = openRoster;
  document.getElementById("btn-hud-roster").onclick = openRoster;
  document.getElementById("btn-endless").onclick = () => {
    overlayEnd.hidden = true;
    game.enterEndless();
  };
  document.getElementById("slot-dash").onclick = () => game.triggerDash();
  document.getElementById("slot-nova").onclick = () => game.triggerNova();
  document.getElementById("btn-cam-reset").onclick = () => game.resetCamera();
  document.getElementById("btn-mute").onclick = () => syncMuteBtn(audio.toggleMute());

  const openInsp = () => {
    game.setPaused(true);
    syncInspectorHero(selectedHeroId);
    inspectorModal.hidden = false;
  };
  const closeInsp = () => {
    inspectorModal.hidden = true;
    game.setPaused(false);
  };
  document.getElementById("btn-open-insp").onclick = openInsp;
  document.getElementById("btn-title-insp").onclick = openInsp;
  document.getElementById("btn-close-insp").onclick = closeInsp;
}

boot().catch((err) => {
  loadLabel.textContent = `加载出错：${err.message}`;
  console.error(err);
});
