import * as THREE from "three";
import { loadSpriteSheet } from "./spritesheet.js";
import { loadAllAssets } from "./assets.js";
import { createAudioEngine } from "./audio.js";
import { createHapticsEngine } from "./haptics.js";
import { createRoguelikeGame } from "./game.js";
import { createInspector2D } from "./inspector2d.js";
import { createBestiary2D } from "./bestiary2d.js";
import { getPixelIconUrl } from "./pixelIcons.js";
import { CHARACTER_ROSTER, getHeroById, getHeroSkillName, getHeroShortSkillName } from "./roster.js";

function resolveAssetUrl(url) {
  return typeof window !== "undefined" && window.__resolveAsset ? window.__resolveAsset(url) : url;
}

function detectTouchOrMobile() {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)")?.matches;
  const ua = navigator.userAgent || "";
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const ipadDesktopUa = /Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  return Boolean(coarse || mobileUa || ipadDesktopUa);
}

let isTouchMode = detectTouchOrMobile();
document.body.classList.toggle("touch-mode", isTouchMode);

// Prevent accidental iOS Safari pinch-zoom gesture on the game viewport
window.addEventListener(
  "gesturestart",
  (e) => {
    e.preventDefault();
  },
  { passive: false }
);

// Wire crisp 16x16 pixel icons across the entire HUD (zero OS emojis!)
document.getElementById("ico-heart").src = getPixelIconUrl("starlight_heal");
document.getElementById("ico-skull").src = getPixelIconUrl("skull");
document.getElementById("ico-sound").src = getPixelIconUrl("sound_on");
document.getElementById("ico-compass").src = getPixelIconUrl("compass");
document.getElementById("ico-book").src = getPixelIconUrl("sprite_book");
document.getElementById("ico-hud-bestiary").src = getPixelIconUrl("skull");
document.getElementById("ico-swap").src = getPixelIconUrl("hero_swap");
document.getElementById("ico-title-book").src = getPixelIconUrl("sprite_book");
document.getElementById("ico-title-bestiary").src = getPixelIconUrl("skull");
document.getElementById("ico-dash").src = getPixelIconUrl("phantom_step");
document.getElementById("ico-nova").src = getPixelIconUrl("nova_mastery");
document.getElementById("ico-touch-dash").src = getPixelIconUrl("phantom_step");
document.getElementById("ico-touch-nova").src = getPixelIconUrl("nova_mastery");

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
const overlayPause = document.getElementById("overlay-pause");
const overlayLevelUp = document.getElementById("overlay-levelup");
const overlayEnd = document.getElementById("overlay-end");
const hud = document.getElementById("hud");
const bannerEl = document.getElementById("banner");
const inspectorModal = document.getElementById("inspector-modal");
const inspHeroesEl = document.getElementById("insp-heroes");
const inspTitleEl = document.getElementById("insp-title");
const inspConceptImg = document.getElementById("insp-concept-img");
const tabCodexHeroes = document.getElementById("tab-codex-heroes");
const tabCodexMonsters = document.getElementById("tab-codex-monsters");
const codexHeroesPanel = document.getElementById("codex-heroes-panel");
const codexMonstersPanel = document.getElementById("codex-monsters-panel");

const BESTIARY_STORAGE_KEY = "starlight_sanctuary_bestiary_v1";
let bestiaryKills = {};
try {
  bestiaryKills = JSON.parse(localStorage.getItem(BESTIARY_STORAGE_KEY) || "{}") || {};
} catch {
  bestiaryKills = {};
}
function recordBestiaryKill(enemyTypeKey) {
  if (!enemyTypeKey) return;
  bestiaryKills[enemyTypeKey] = (bestiaryKills[enemyTypeKey] || 0) + 1;
  try {
    localStorage.setItem(BESTIARY_STORAGE_KEY, JSON.stringify(bestiaryKills));
  } catch {}
}
let bestiary = null;
let codexMode = "heroes";

const btnQuality = document.getElementById("btn-quality");
const icoQuality = document.getElementById("ico-quality");
const txtQuality = document.getElementById("txt-quality");
const txtQualityExt = document.getElementById("txt-quality-ext");
const btnTitleQuality = document.getElementById("btn-title-quality");
const icoTitleQuality = document.getElementById("ico-title-quality");
const txtTitleQuality = document.getElementById("txt-title-quality");
const btnTitleHaptics = document.getElementById("btn-title-haptics");
const icoTitleHaptics = document.getElementById("ico-title-haptics");
const txtTitleHaptics = document.getElementById("txt-title-haptics");
const btnTouchHaptics = document.getElementById("btn-touch-haptics");
const icoTouchHaptics = document.getElementById("ico-touch-haptics");
const txtTouchHaptics = document.getElementById("txt-touch-haptics");
const btnPauseHaptics = document.getElementById("btn-pause-haptics");
const icoPauseHaptics = document.getElementById("ico-pause-haptics");
const txtPauseHaptics = document.getElementById("txt-pause-haptics");

const joyZone = document.getElementById("joy-zone");
const joyBase = document.getElementById("joy-base");
const joyKnob = document.getElementById("joy-knob");
const btnTouchDash = document.getElementById("btn-touch-dash");
const btnTouchNova = document.getElementById("btn-touch-nova");
const cdTouchDash = document.getElementById("cd-touch-dash");
const cdTouchNova = document.getElementById("cd-touch-nova");
const txtTouchDash = document.getElementById("txt-touch-dash");
const txtTouchNova = document.getElementById("txt-touch-nova");
const slotDashName = document.getElementById("slot-dash-name");
const slotNovaName = document.getElementById("slot-nova-name");
const hintDashName = document.getElementById("hint-dash-name");
const hintNovaName = document.getElementById("hint-nova-name");
const heroMechBar = document.getElementById("hero-mech-bar");
const heroMechLabel = document.getElementById("hero-mech-label");
const heroMechTrack = document.getElementById("hero-mech-track");
const heroMechFill = document.getElementById("hero-mech-fill");
const heroMechPill = document.getElementById("hero-mech-pill");
const endRecordBar = document.getElementById("end-record-bar");

const RECORDS_STORAGE_KEY = "starlight_hero_records_v1";

function loadHeroRecords() {
  try {
    return JSON.parse(window.localStorage?.getItem(RECORDS_STORAGE_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function updateHeroRecord(heroId, runTimeSec, kills) {
  const all = loadHeroRecords();
  const prev = all[heroId] || { bestTimeSec: 0, bestKills: 0 };
  const isNewTime = runTimeSec > prev.bestTimeSec;
  const isNewKills = kills > prev.bestKills;
  const next = {
    bestTimeSec: Math.max(prev.bestTimeSec, runTimeSec),
    bestKills: Math.max(prev.bestKills, kills),
  };
  all[heroId] = next;
  try {
    window.localStorage?.setItem(RECORDS_STORAGE_KEY, JSON.stringify(all));
  } catch {}
  return { ...next, isNewTime, isNewKills };
}

function fmtSec(totalSec) {
  const m = Math.floor((totalSec || 0) / 60);
  const s = Math.floor((totalSec || 0) % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

let game = null;
let inspector = null;
let selectedHeroId = CHARACTER_ROSTER[0].id;
let inspHeroId = selectedHeroId;
const sheetsById = {};
const heroPreviewCanvases = [];
const audio = createAudioEngine();
const haptics = createHapticsEngine();
// Bind dedicated native iOS <input type="checkbox" switch> controls to touch skill labels for 0ms Taptic Engine feedback!
haptics.registerDirectSwitch("ios-haptic-dash");
haptics.registerDirectSwitch("ios-haptic-nova");
haptics.registerDirectSwitch("ios-haptic-toggle");

function syncHapticsUI(on) {
  const iconUrl = getPixelIconUrl(on ? "haptic_on" : "haptic_off");
  const label = on ? "震动开" : "震动关";
  if (icoTitleHaptics) icoTitleHaptics.src = iconUrl;
  if (txtTitleHaptics) txtTitleHaptics.textContent = label;
  if (btnTitleHaptics) btnTitleHaptics.classList.toggle("is-off", !on);

  if (icoTouchHaptics) icoTouchHaptics.src = iconUrl;
  if (txtTouchHaptics) txtTouchHaptics.textContent = on ? "震动" : "静音";
  if (btnTouchHaptics) btnTouchHaptics.classList.toggle("is-off", !on);

  if (icoPauseHaptics) icoPauseHaptics.src = iconUrl;
  if (txtPauseHaptics) txtPauseHaptics.textContent = label;
  if (btnPauseHaptics) btnPauseHaptics.classList.toggle("is-off", !on);
}
syncHapticsUI(haptics.isEnabled());

function toggleHaptics(e) {
  e?.stopPropagation?.();
  audio.unlock?.();
  audio.playUI();
  const next = haptics.toggle();
  syncHapticsUI(next);
  if (next) {
    // Immediate double-pulse test confirmation so iPhone players feel Taptic Engine right away!
    haptics.play("dash", { force: true, skipFirstOnIOS: true });
    showBanner(haptics.isIOS ? "已开启 iPhone Taptic 触感震动反馈" : "已开启手机震动反馈", "wave");
  } else {
    showBanner("已关闭震动反馈", "wave");
  }
}
btnTitleHaptics?.addEventListener("click", toggleHaptics);
btnTouchHaptics?.addEventListener("click", toggleHaptics);
btnPauseHaptics?.addEventListener("click", toggleHaptics);
let currentChoices = [];
let currentPickHandler = null;
let bannerTimer = null;

// Quality mode preference (high / eco)
let qualityMode = "high";
try {
  const savedQ = window.localStorage?.getItem("starlight_quality_mode");
  if (savedQ === "eco" || savedQ === "high") qualityMode = savedQ;
} catch {}

function syncQualityUI(mode) {
  const isEco = mode === "eco";
  const iconUrl = getPixelIconUrl(isEco ? "quality_eco" : "quality_high");
  icoQuality.src = iconUrl;
  txtQuality.textContent = isEco ? "省电" : "高";
  txtQualityExt.textContent = isEco ? "" : "画质";
  btnQuality.classList.toggle("is-eco", isEco);
  icoTitleQuality.src = iconUrl;
  txtTitleQuality.textContent = isEco ? "省电" : "高画质";
  btnTitleQuality.classList.toggle("is-eco", isEco);
}
syncQualityUI(qualityMode);

function toggleQualityMode() {
  audio.unlock?.();
  audio.playUI();
  haptics.play("ui");
  qualityMode = qualityMode === "high" ? "eco" : "high";
  try {
    window.localStorage?.setItem("starlight_quality_mode", qualityMode);
  } catch {}
  syncQualityUI(qualityMode);
  game?.setQualityMode(qualityMode);
  showBanner(qualityMode === "eco" ? "已切换至省电模式（关闭泛光与高分辨率阴影）" : "已切换至高画质模式", "wave");
}
btnQuality.onclick = toggleQualityMode;
btnTitleQuality.onclick = toggleQualityMode;

// Dynamically enter touch-mode on hybrid devices if a real touch occurs
window.addEventListener(
  "pointerdown",
  (e) => {
    if (e.pointerType === "touch" && !isTouchMode) {
      isTouchMode = true;
      document.body.classList.add("touch-mode");
    }
  },
  { capture: true, passive: true }
);

// Prevent long-press context menus on HUD / touch controls
hud.addEventListener("contextmenu", (e) => e.preventDefault());

// Virtual Joystick (Bottom-Left, independent pointerId for true multi-touch + 8-dir tactile compass notches!)
let joyPointerId = null;
let lastJoySector = -1;
let joySprintLatched = false;

function resetJoystick() {
  joyPointerId = null;
  lastJoySector = -1;
  joySprintLatched = false;
  joyZone.classList.remove("active");
  joyKnob.style.transform = "translate3d(0px, 0px, 0px)";
  game?.setVirtualMove(0, 0);
}

function updateJoystickFromPoint(clientX, clientY) {
  const rect = joyBase.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxR = Math.max(24, rect.width * 0.36);

  const rawDx = clientX - cx;
  const rawDy = clientY - cy;
  const dist = Math.hypot(rawDx, rawDy);
  const ratio = dist / maxR;
  const clamped = Math.min(dist, maxR);
  const angle = Math.atan2(rawDy, rawDx);
  const kx = dist > 0.001 ? Math.cos(angle) * clamped : 0;
  const ky = dist > 0.001 ? Math.sin(angle) * clamped : 0;

  joyKnob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0px)`;

  if (ratio < 0.14) {
    lastJoySector = -1;
    joySprintLatched = false;
    game?.setVirtualMove(0, 0);
  } else {
    // 8-direction tactile compass detent (subtle Nintendo-Switch-style notch when changing direction!)
    const sector = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
    if (lastJoySector !== -1 && sector !== lastJoySector && ratio >= 0.35) {
      haptics.play("joyNotch");
    }
    lastJoySector = sector;
    if (!joySprintLatched && ratio >= 0.88) {
      joySprintLatched = true;
      haptics.play("joySprint");
    } else if (joySprintLatched && ratio < 0.65) {
      joySprintLatched = false;
    }
    // Camera-relative right (+X) and forward (+Y = screen up = -rawDy)
    game?.setVirtualMove(rawDx / dist, -rawDy / dist);
  }
}

joyZone.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  audio.unlock?.();
  if (joyPointerId !== null) return;
  joyPointerId = e.pointerId;
  joyZone.classList.add("active");
  haptics.play("joyEngage");
  try {
    joyZone.setPointerCapture(e.pointerId);
  } catch {}
  updateJoystickFromPoint(e.clientX, e.clientY);
});

joyZone.addEventListener("pointermove", (e) => {
  if (joyPointerId === null || e.pointerId !== joyPointerId) return;
  e.preventDefault();
  e.stopPropagation();
  updateJoystickFromPoint(e.clientX, e.clientY);
});

function onJoystickRelease(e) {
  if (joyPointerId === null || e.pointerId !== joyPointerId) return;
  e.preventDefault();
  e.stopPropagation();
  resetJoystick();
}
joyZone.addEventListener("pointerup", onJoystickRelease);
joyZone.addEventListener("pointercancel", onJoystickRelease);
joyZone.addEventListener("lostpointercapture", onJoystickRelease);

// Multi-Touch Action Buttons (Right Thumb — 0ms trigger + native iOS <label switch> Taptic Engine tap!)
function bindTouchActionButton(btnEl, actionFn) {
  btnEl.addEventListener("pointerdown", (e) => {
    // On iOS Safari, preserve native <label for="switch"> tap (CSS touch-action: manipulation prevents zoom!)
    if (!haptics.isIOS) e.preventDefault();
    e.stopPropagation();
    audio.unlock?.();
    btnEl.classList.add("pressed");
    actionFn({ fromDirectTouch: haptics.isIOS });
  });
  // Suppress synthetic duplicate click bubbling into viewport
  btnEl.addEventListener("click", (e) => e.stopPropagation());
  const clearPressed = () => btnEl.classList.remove("pressed");
  btnEl.addEventListener("pointerup", clearPressed);
  btnEl.addEventListener("pointercancel", clearPressed);
  btnEl.addEventListener("pointerleave", clearPressed);
}

bindTouchActionButton(btnTouchDash, (opts) => game?.triggerDash(opts));
bindTouchActionButton(btnTouchNova, (opts) => game?.triggerNova(opts));

function showBanner(text, kind = "wave") {
  bannerEl.textContent = text;
  bannerEl.className = `show ${kind}`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    bannerEl.className = "";
  }, 2800);
}

let lastSkillSig = "";
let lastFpsText = "";
const hudSkillsEl = document.getElementById("hud-skills");
const hudFpsEl = document.getElementById("hud-fps");

function renderSkillIcons(stats, hero = getHeroById(selectedHeroId)) {
  const sig = `${hero.id}:${stats.boltLevel}:${stats.orbitLevel}:${stats.evoFrostOrbit ? 1 : 0}:${stats.meteorLevel}:${stats.chainLevel}:${stats.evoThunderstorm ? 1 : 0}:${stats.auraLevel}:${stats.novaLevel}:${stats.stepLevel}:${stats.evoMeteorStep ? 1 : 0}:${stats.critLevel}`;
  if (sig === lastSkillSig) return;
  lastSkillSig = sig;
  const list = [
    ["star_bolts", getHeroShortSkillName(hero, "star_bolts", "星弹"), stats.boltLevel, false],
    stats.orbitLevel > 0 ? [stats.evoFrostOrbit ? "evo_frost_orbit" : "orbit_blades", stats.evoFrostOrbit ? "霜环" : "星刃", stats.orbitLevel, stats.evoFrostOrbit] : null,
    stats.meteorLevel > 0 ? ["celestial_meteor", "星陨", stats.meteorLevel, false] : null,
    stats.chainLevel > 0 ? [stats.evoThunderstorm ? "evo_thunderstorm" : "astral_chain", stats.evoThunderstorm ? "雷暴" : "紫电", stats.chainLevel, stats.evoThunderstorm] : null,
    stats.auraLevel > 0 ? ["frost_aura", "寒星", stats.auraLevel, false] : null,
    stats.novaLevel > 1 ? ["nova_mastery", getHeroShortSkillName(hero, "nova_mastery", "新星"), stats.novaLevel, false] : null,
    stats.stepLevel > 0 ? [stats.evoMeteorStep ? "evo_meteor_step" : "phantom_step", stats.evoMeteorStep ? "流星步" : getHeroShortSkillName(hero, "phantom_step", "疾风"), stats.stepLevel, stats.evoMeteorStep] : null,
    stats.critLevel > 0 ? ["crit_magnet", getHeroShortSkillName(hero, "crit_magnet", "星瞳"), stats.critLevel, false] : null,
  ].filter(Boolean);
  hudSkillsEl.innerHTML = list
    .map(
      ([id, name, lv, isEvo]) =>
        `<div class="skill-chip${isEvo ? " is-evo" : ""}"><img src="${getPixelIconUrl(id)}" class="px-img" width="16" height="16" alt="" /> ${name} <span class="lv">${isEvo ? "EVO" : `LV${lv}`}</span></div>`
    )
    .join("");
}

function updateHud(d) {
  const hero = d.hero || getHeroById(selectedHeroId);
  const hpPct = Math.max(0, Math.min(100, (d.hp / d.maxHp) * 100));
  document.getElementById("hud-hp-fill").style.width = `${hpPct}%`;
  document.getElementById("hud-hp-text").textContent = `${Math.ceil(d.hp)}/${d.maxHp}`;

  // Batch 3 Hero Exclusive Mechanic HUD indicator
  const mech = d.heroMechanic || {};
  if (hero.id === "claude") {
    heroMechBar.hidden = false;
    heroMechLabel.hidden = false;
    heroMechLabel.textContent = "日光";
    heroMechTrack.hidden = false;
    heroMechFill.style.width = `${Math.min(100, Math.round(mech.sunCharge || 0))}%`;
    heroMechPill.hidden = true;
  } else if (hero.id === "jiqimao" && mech.guaranteedCritShots > 0) {
    heroMechBar.hidden = false;
    heroMechLabel.hidden = true;
    heroMechTrack.hidden = true;
    heroMechPill.hidden = false;
    heroMechPill.textContent = `极限必暴 ×${mech.guaranteedCritShots}`;
  } else if (hero.id === "dafeiyu" && mech.vortexActive) {
    heroMechBar.hidden = false;
    heroMechLabel.hidden = true;
    heroMechTrack.hidden = true;
    heroMechPill.hidden = false;
    heroMechPill.textContent = "鲸歌聚流中";
  } else {
    heroMechBar.hidden = true;
  }

  const xpPct = Math.max(0, Math.min(100, (d.xp / d.xpToNext) * 100));
  document.getElementById("hud-xp-fill").style.width = `${xpPct}%`;
  document.getElementById("hud-xp-text").textContent = `${d.xp}/${d.xpToNext} XP`;
  document.getElementById("hud-lv").textContent = `LV.${d.level}`;

  document.getElementById("hud-wave").textContent = `第 ${d.wave} 波`;
  document.getElementById("hud-time").textContent = d.timeStr;
  document.getElementById("hud-kills").textContent = d.kills;
  if (hudFpsEl && typeof d.fps === "number") {
    const fpsVal = Math.max(1, Math.min(120, Math.round(d.fps)));
    const nextFpsText = `${fpsVal} FPS`;
    if (nextFpsText !== lastFpsText) {
      lastFpsText = nextFpsText;
      hudFpsEl.textContent = nextFpsText;
      hudFpsEl.style.color = fpsVal >= 55 ? "#4ade80" : fpsVal >= 42 ? "#fde047" : "#fb7185";
    }
  }

  const dashRatio = d.dashCd > 0 ? d.dashCd / d.dashMax : 0;
  document.getElementById("cd-dash").style.transform = `scaleY(${dashRatio})`;
  document.getElementById("slot-dash").classList.toggle("ready", dashRatio === 0);
  document.getElementById("txt-dash").textContent =
    dashRatio > 0 ? `冷却 ${d.dashCd.toFixed(1)}s` : isTouchMode ? "就绪" : "[Shift] 就绪";
  cdTouchDash.style.transform = `scaleY(${dashRatio})`;
  btnTouchDash.classList.toggle("ready", dashRatio === 0);
  txtTouchDash.textContent = dashRatio > 0 ? `${d.dashCd.toFixed(1)}s` : "就绪";

  const novaRatio = d.novaCd > 0 ? d.novaCd / d.novaMax : 0;
  document.getElementById("cd-nova").style.transform = `scaleY(${novaRatio})`;
  document.getElementById("slot-nova").classList.toggle("ready", novaRatio === 0);
  document.getElementById("txt-nova").textContent =
    novaRatio > 0 ? `冷却 ${d.novaCd.toFixed(1)}s` : isTouchMode ? "就绪" : "[Space] 就绪";
  cdTouchNova.style.transform = `scaleY(${novaRatio})`;
  btnTouchNova.classList.toggle("ready", novaRatio === 0);
  txtTouchNova.textContent = novaRatio > 0 ? `${d.novaCd.toFixed(1)}s` : "就绪";

  const bossBar = document.getElementById("boss-bar");
  if (d.boss) {
    bossBar.hidden = false;
    document.getElementById("boss-name").textContent = `BOSS · ${d.boss.name}`;
    document.getElementById("boss-hp-text").textContent = `${Math.max(0, Math.ceil(d.boss.hp))}/${d.boss.maxHp}`;
    document.getElementById("boss-hp-fill").style.width = `${Math.max(0, (d.boss.hp / d.boss.maxHp) * 100)}%`;
  } else {
    bossBar.hidden = true;
  }

  renderSkillIcons(d.stats, hero);
}

function openLevelUp(choices, title, onPick) {
  resetJoystick();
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
  haptics.play("ui");
  const choice = currentChoices[idx];
  const fn = currentPickHandler;
  overlayLevelUp.hidden = true;
  currentChoices = [];
  currentPickHandler = null;
  fn(choice);
}

function openEndModal(summary, victory) {
  resetJoystick();
  overlayPause.hidden = true;
  const hero = getHeroById(summary.heroId || selectedHeroId);
  const dashName = getHeroSkillName(hero, "dash", "闪避");
  const novaName = getHeroSkillName(hero, "nova", "爆发");
  document.getElementById("end-badge").textContent = victory ? "VICTORY" : "GAME OVER";
  document.getElementById("end-title").textContent = victory ? "击败星骸巨龙！" : "星光暂歇 · 再战一局";
  document.getElementById("end-sub").textContent = victory
    ? `「${hero.name}」成功击溃了地牢深处的星骸巨龙！可继续挑战无尽星域，或开启新构筑。`
    : isTouchMode
      ? `骷髅军团势头凶猛——调整升级构筑并善用「${dashName}」与「${novaName}」！`
      : `骷髅军团势头凶猛——调整升级构筑并善用 Shift「${dashName}」与 Space「${novaName}」！`;
  document.getElementById("sum-time").textContent = summary.timeStr;
  document.getElementById("sum-wave").textContent = summary.wave;
  document.getElementById("sum-lv").textContent = `LV.${summary.level}`;
  document.getElementById("sum-kills").textContent = summary.kills;

  // Save & render per-hero best survival time & kills (localStorage)
  const rec = updateHeroRecord(hero.id, summary.runTimeSec || 0, summary.kills || 0);
  const newBadge = rec.isNewTime || rec.isNewKills ? `<span class="record-new">NEW RECORD!</span>` : "";
  endRecordBar.innerHTML = `${newBadge}<span>「${hero.name}」最佳纪录：存活 ${fmtSec(rec.bestTimeSec)} · 最高击杀 ${rec.bestKills}</span>`;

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
  if (playClick) {
    audio.unlock?.();
    audio.playUI();
    haptics.play("ui");
  }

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

  // Sync hero-specific skill names everywhere (zero leftover names from previous hero!)
  const dashName = getHeroSkillName(hero, "dash", "闪避");
  const novaName = getHeroSkillName(hero, "nova", "爆发");
  slotDashName.textContent = dashName;
  slotNovaName.textContent = novaName;
  hintDashName.textContent = dashName;
  hintNovaName.textContent = novaName;

  if (game) game.setCharacter(heroId);
  syncInspectorHero(heroId);
  rosterSelectedSince = performance.now();
  drawRosterPreviewFrame(rosterSelectedSince);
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

// Managed 60 FPS Roster Preview Loop (redraws only when a hero's 16-frame sprite advances!)
let rosterPreviewRaf = 0;
let rosterSelectedSince = performance.now();

function drawRosterPreviewFrame(now = performance.now(), force = false) {
  const globalSec = now * 0.001;
  const selSec = Math.max(0, (now - rosterSelectedSince) * 0.001);
  for (const item of heroPreviewCanvases) {
    const s = sheetsById[item.heroId];
    if (!s) continue;
    // Ultra-fluid 16-frame idle breathing (~10.7 fps); on the selected hero card, perform ONE calm
    // 16-frame idle_emote (~2.0s at 8 fps) after 4.5s, then rest 6.5s in calm idle!
    const isSel = item.heroId === selectedHeroId;
    const hasEmote = Boolean(s.animations.idle_emote);
    const idleInfo = s.resolveAnim("idle", "south");
    const idleFps = Math.max(5.5, idleInfo.frameCount / 1.5);
    let animName = "idle";
    let f = Math.floor(globalSec * idleFps);
    if (isSel && hasEmote) {
      const emoteInfo = s.resolveAnim("idle_emote", "south");
      const emoteDur = 2.0;
      const emoteFps = Math.max(1, emoteInfo.frameCount) / emoteDur;
      const firstWait = 4.5;
      const restDur = 6.5;
      if (selSec >= firstWait) {
        const sinceFirst = (selSec - firstWait) % (emoteDur + restDur);
        if (sinceFirst < emoteDur) {
          animName = "idle_emote";
          f = Math.min(emoteInfo.frameCount - 1, Math.floor(sinceFirst * emoteFps));
        }
      }
    }
    const resolved = s.resolveAnim(animName, "south");
    const frameIdx = animName === "idle_emote" ? f : f % Math.max(1, resolved.frameCount);
    const frameKey = `${animName}:${resolved.row}:${resolved.startCol + frameIdx}`;
    if (!force && item.lastFrameKey === frameKey) continue;
    item.lastFrameKey = frameKey;

    const rect = s.getCellRect(resolved.row, resolved.startCol + frameIdx);
    const ctx = item.ctx;
    ctx.clearRect(0, 0, 108, 108);
    ctx.imageSmoothingEnabled = false;
    // Keep consistent pixels-per-unit across all 3 heroes (preserving their natural height differences!)
    // and ground footY cleanly near the bottom of the 108x108 card stage!
    const pxScale = 1.48;
    const drawW = Math.round((s.cellWidth || 112) * pxScale);
    const drawH = Math.round((s.cellHeight || 112) * pxScale);
    const footY = s.footY ?? Math.round((s.cellHeight || 112) * 0.83);
    const ox = Math.round((108 - drawW) / 2);
    const oy = Math.round(98 - footY * pxScale);
    ctx.drawImage(s.image, rect.sx, rect.sy, rect.sw, rect.sh, ox, oy, drawW, drawH);
  }
}

function animateRosterPreviews(now) {
  if (overlayTitle.hidden || !inspectorModal.hidden || document.hidden) {
    rosterPreviewRaf = 0;
    return;
  }
  rosterPreviewRaf = requestAnimationFrame(animateRosterPreviews);
  drawRosterPreviewFrame(now);
}

function startRosterPreviewLoop() {
  if (overlayTitle.hidden || !inspectorModal.hidden || document.hidden) return;
  const now = performance.now();
  drawRosterPreviewFrame(now, true);
  if (!rosterPreviewRaf) {
    rosterPreviewRaf = requestAnimationFrame(animateRosterPreviews);
  }
}

function stopRosterPreviewLoop() {
  if (rosterPreviewRaf) {
    cancelAnimationFrame(rosterPreviewRaf);
    rosterPreviewRaf = 0;
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resetJoystick();
    stopRosterPreviewLoop();
    inspector?.setActive(false);
    bestiary?.setActive(false);
  } else {
    if (!inspectorModal.hidden) {
      if (codexMode === "monsters") {
        bestiary?.setActive(true);
      } else {
        inspector?.setActive(true);
      }
    } else if (!overlayTitle.hidden) {
      startRosterPreviewLoop();
    }
  }
});

function buildRosterUI() {
  stopRosterPreviewLoop();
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

  startRosterPreviewLoop();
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
    isMobile: isTouchMode,
    initialQuality: qualityMode,
    assets,
    audio,
    haptics,
    callbacks: {
      onHudUpdate: updateHud,
      onBanner: showBanner,
      onLevelUp: openLevelUp,
      pickCard,
      onEnemyKill: recordBestiaryKill,
      onVictory: (s) => openEndModal(s, true),
      onGameOver: (s) => openEndModal(s, false),
      onToggleMute: () => syncMuteBtn(audio.toggleMute()),
      onAutoPause: () => {
        resetJoystick();
        if (inspectorModal.hidden) {
          overlayPause.hidden = false;
        }
      },
    },
  });

  bestiary = createBestiary2D(inspectorModal, game.getBakedEnemies?.() || window.__BAKED_ENEMIES || {}, () => bestiaryKills);

  buildRosterUI();
  applySelectedHero(selectedHeroId, false);

  loadBox.hidden = true;
  rosterSection.hidden = false;
  titleCta.hidden = false;

  btnStart.onclick = () => {
    audio.unlock?.();
    haptics.play("dash");
    stopRosterPreviewLoop();
    resetJoystick();
    overlayTitle.hidden = true;
    overlayPause.hidden = true;
    hud.hidden = false;
    game.startNewRun(selectedHeroId);
  };
  document.getElementById("btn-restart").onclick = () => {
    audio.unlock?.();
    haptics.play("dash");
    resetJoystick();
    overlayEnd.hidden = true;
    overlayPause.hidden = true;
    hud.hidden = false;
    game.startNewRun(selectedHeroId);
  };
  const openRoster = () => {
    resetJoystick();
    overlayEnd.hidden = true;
    overlayLevelUp.hidden = true;
    overlayPause.hidden = true;
    hud.hidden = true;
    overlayTitle.hidden = false;
    game.returnToTitle();
    startRosterPreviewLoop();
  };
  document.getElementById("btn-switch-hero").onclick = openRoster;
  document.getElementById("btn-hud-roster").onclick = openRoster;
  document.getElementById("btn-pause-roster").onclick = openRoster;
  document.getElementById("btn-resume").onclick = () => {
    audio.unlock?.();
    overlayPause.hidden = true;
    game.setPaused(false);
  };
  document.getElementById("btn-endless").onclick = () => {
    audio.unlock?.();
    overlayEnd.hidden = true;
    game.enterEndless();
  };
  document.getElementById("slot-dash").onclick = () => game.triggerDash();
  document.getElementById("slot-nova").onclick = () => game.triggerNova();
  document.getElementById("btn-cam-reset").onclick = () => game.resetCamera();
  document.getElementById("btn-mute").onclick = () => {
    audio.unlock?.();
    syncMuteBtn(audio.toggleMute());
  };

  function setCodexTab(modeName) {
    codexMode = modeName === "monsters" ? "monsters" : "heroes";
    const isMonsters = codexMode === "monsters";
    tabCodexHeroes.classList.toggle("active", !isMonsters);
    tabCodexMonsters.classList.toggle("active", isMonsters);
    codexHeroesPanel.hidden = isMonsters;
    codexMonstersPanel.hidden = !isMonsters;
    if (isMonsters) {
      inspTitleEl.textContent = "星光圣殿 · 怪物图鉴";
      inspector?.setActive(false);
      bestiary?.setActive(!inspectorModal.hidden);
    } else {
      syncInspectorHero(inspHeroId || selectedHeroId);
      bestiary?.setActive(false);
      inspector?.setActive(!inspectorModal.hidden);
    }
  }
  tabCodexHeroes.onclick = () => {
    audio.playUI?.();
    setCodexTab("heroes");
  };
  tabCodexMonsters.onclick = () => {
    audio.playUI?.();
    setCodexTab("monsters");
  };

  const openCodex = (initialTab = "heroes") => {
    resetJoystick();
    stopRosterPreviewLoop();
    game.setPaused(true);
    game.setSuspended(true);
    syncInspectorHero(selectedHeroId);
    inspectorModal.hidden = false;
    setCodexTab(initialTab);
  };
  const closeInsp = () => {
    inspector?.setActive(false);
    bestiary?.setActive(false);
    inspectorModal.hidden = true;
    game.setSuspended(false);
    if (overlayPause.hidden) {
      game.setPaused(false);
    }
    if (!overlayTitle.hidden) {
      startRosterPreviewLoop();
    }
  };
  document.getElementById("btn-open-insp").onclick = () => openCodex("heroes");
  document.getElementById("btn-title-insp").onclick = () => openCodex("heroes");
  document.getElementById("btn-open-bestiary").onclick = () => openCodex("monsters");
  document.getElementById("btn-title-bestiary").onclick = () => openCodex("monsters");
  document.getElementById("btn-close-insp").onclick = closeInsp;
}

boot().catch((err) => {
  loadLabel.textContent = `加载出错：${err.message}`;
  console.error(err);
});
