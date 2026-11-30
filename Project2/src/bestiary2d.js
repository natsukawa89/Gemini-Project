import { ENEMY_ORDER, ENEMY_TYPES } from "./enemies.js";

const DIR4 = [
  { idx: 0, key: "south", label: "南 (正)" },
  { idx: 1, key: "east", label: "东 (右)" },
  { idx: 2, key: "north", label: "北 (背)" },
  { idx: 3, key: "west", label: "西 (左)" },
];

const ANIM_TABS = [
  { id: "walk", label: "移动 / 待机 (Walk)", defaultFps: 9 },
  { id: "attack", label: "攻击动作 (Attack)", defaultFps: 9 },
  { id: "death", label: "倒下动画 (Death)", defaultFps: 8 },
];

export function createBestiary2D(root, bakedEnemies, getKillCounts = () => ({})) {
  let activeId = ENEMY_ORDER[0];
  let activeAnim = "walk";
  let activeDirIdx = 0;
  let fps = 9;
  let playing = true;
  let bgMode = "twilight";
  let currentFrame = 0;
  let lastTick = performance.now();
  let active = false;
  let rafId = 0;

  const listEl = root.querySelector("#best-list");
  const animsEl = root.querySelector("#best-anims");
  const compassEl = root.querySelector("#best-compass");
  const canvas = root.querySelector("#best-canvas");
  const ctx = canvas.getContext("2d");
  const stripEl = root.querySelector("#best-strip");
  const infoEl = root.querySelector("#best-info");
  const playBtn = root.querySelector("#best-play");
  const prevBtn = root.querySelector("#best-prev");
  const nextBtn = root.querySelector("#best-next");
  const fpsInput = root.querySelector("#best-fps");
  const fpsVal = root.querySelector("#best-fps-val");
  const bgSelect = root.querySelector("#best-bg");

  const nameEl = root.querySelector("#best-name");
  const tierEl = root.querySelector("#best-tier");
  const debutEl = root.querySelector("#best-debut");
  const killsEl = root.querySelector("#best-kills");
  const statsEl = root.querySelector("#best-stats");
  const loreEl = root.querySelector("#best-lore");
  const mechEl = root.querySelector("#best-mech");
  const tipEl = root.querySelector("#best-tip");

  function getActiveBaked() {
    return bakedEnemies?.[activeId] || null;
  }

  function getRowAndFrames() {
    const b = getActiveBaked();
    if (!b) return { row: 0, frameCount: 1, cellSize: 64 };
    if (activeAnim === "death") {
      return { row: 8, frameCount: Math.max(1, b.deathFrames || 5), cellSize: b.cellSize || 64 };
    }
    if (activeAnim === "attack") {
      return { row: 4 + activeDirIdx, frameCount: Math.max(1, b.attackFrames || 4), cellSize: b.cellSize || 64 };
    }
    return { row: activeDirIdx, frameCount: Math.max(1, b.walkFrames || 6), cellSize: b.cellSize || 64 };
  }

  function drawBg(targetCtx, w, h) {
    if (bgMode === "twilight") {
      targetCtx.fillStyle = "#1a1530";
      targetCtx.fillRect(0, 0, w, h);
    } else if (bgMode === "light") {
      targetCtx.fillStyle = "#ece9f7";
      targetCtx.fillRect(0, 0, w, h);
    } else {
      const sz = 16;
      for (let y = 0; y < h; y += sz) {
        for (let x = 0; x < w; x += sz) {
          targetCtx.fillStyle = (Math.floor(x / sz) + Math.floor(y / sz)) % 2 === 0 ? "#2a2742" : "#211e36";
          targetCtx.fillRect(x, y, sz, sz);
        }
      }
    }
  }

  function renderMonsterList() {
    const counts = getKillCounts() || {};
    listEl.innerHTML = "";
    for (const id of ENEMY_ORDER) {
      const spec = ENEMY_TYPES[id];
      const b = bakedEnemies?.[id];
      const killNum = counts[id] || 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `best-item tier-${spec.tier} ${id === activeId ? "active" : ""}`;
      btn.dataset.enemyId = id;

      const thumb = document.createElement("canvas");
      thumb.width = 48;
      thumb.height = 48;
      thumb.className = "best-thumb";
      if (b?.canvas) {
        const tctx = thumb.getContext("2d");
        tctx.imageSmoothingEnabled = false;
        const cs = b.cellSize || 64;
        tctx.drawImage(b.canvas, 0, 0, cs, cs, 0, 0, 48, 48);
      }

      const meta = document.createElement("div");
      meta.className = "best-item-meta";
      meta.innerHTML = `
        <div class="best-item-top">
          <span class="best-item-name">${spec.name}</span>
          <span class="best-tier-tag tier-${spec.tier}">${spec.tierLabel}</span>
        </div>
        <div class="best-item-sub">
          <span>${spec.debutWave}</span>
          <span class="best-item-kills">击杀 ×${killNum}</span>
        </div>
      `;

      btn.appendChild(thumb);
      btn.appendChild(meta);
      btn.onclick = () => {
        activeId = id;
        currentFrame = 0;
        renderMonsterList();
        renderDossier();
        renderAnimButtons();
        renderCompass();
        renderStrip();
        drawMain();
      };
      listEl.appendChild(btn);
    }
  }

  function renderDossier() {
    const spec = ENEMY_TYPES[activeId];
    const counts = getKillCounts() || {};
    const killNum = counts[activeId] || 0;
    nameEl.textContent = spec.name;
    tierEl.textContent = spec.tierLabel;
    tierEl.className = `best-tier-tag tier-${spec.tier}`;
    debutEl.textContent = spec.debutWave;
    killsEl.textContent = `历史击杀：${killNum}`;
    loreEl.textContent = spec.lore;
    mechEl.textContent = spec.mechanics;
    tipEl.textContent = spec.tip;

    const statItems = [
      { label: "生命值", val: spec.hp, pct: Math.min(100, Math.round((Math.log10(spec.hp + 10) / Math.log10(2000)) * 100)), cls: "hp" },
      { label: "攻击力", val: spec.damage, pct: Math.min(100, Math.round((spec.damage / 32) * 100)), cls: "atk" },
      { label: "移速", val: spec.speed.toFixed(2), pct: Math.min(100, Math.round((spec.speed / 4.0) * 100)), cls: "spd" },
      { label: "击杀经验", val: `+${spec.xp} XP`, pct: Math.min(100, Math.round((Math.log10(spec.xp + 5) / Math.log10(450)) * 100)), cls: "xp" },
    ];
    statsEl.innerHTML = statItems
      .map(
        (s) => `
          <div class="best-stat">
            <div class="best-stat-hd"><span>${s.label}</span><strong>${s.val}</strong></div>
            <div class="best-stat-track"><div class="best-stat-fill ${s.cls}" style="width:${s.pct}%"></div></div>
          </div>
        `
      )
      .join("");
  }

  function renderAnimButtons() {
    animsEl.innerHTML = "";
    for (const tab of ANIM_TABS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pill ${tab.id === activeAnim ? "active" : ""}`;
      btn.textContent = tab.label;
      btn.onclick = () => {
        activeAnim = tab.id;
        currentFrame = 0;
        fps = tab.defaultFps;
        fpsInput.value = String(fps);
        fpsVal.textContent = `${fps} fps`;
        renderAnimButtons();
        renderCompass();
        renderStrip();
        drawMain();
      };
      animsEl.appendChild(btn);
    }
  }

  function renderCompass() {
    compassEl.innerHTML = "";
    const isDeath = activeAnim === "death";
    for (const d of DIR4) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isSelected = isDeath ? d.idx === 0 : d.idx === activeDirIdx;
      btn.className = `compass-btn ${isSelected ? "active" : ""} ${isDeath && d.idx !== 0 ? "fallback" : ""}`;
      btn.textContent = d.label.split(" ")[0];
      btn.disabled = isDeath && d.idx !== 0;
      btn.onclick = () => {
        activeDirIdx = d.idx;
        currentFrame = 0;
        renderCompass();
        renderStrip();
        drawMain();
      };
      compassEl.appendChild(btn);
    }
  }

  function renderStrip() {
    const b = getActiveBaked();
    const { row, frameCount, cellSize } = getRowAndFrames();
    stripEl.innerHTML = "";
    if (!b?.canvas) return;
    for (let i = 0; i < frameCount; i++) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = `strip-item ${i === currentFrame % frameCount ? "active" : ""}`;
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const cctx = c.getContext("2d");
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(b.canvas, i * cellSize, row * cellSize, cellSize, cellSize, 0, 0, 64, 64);
      const lbl = document.createElement("span");
      lbl.textContent = `#${i + 1}`;
      item.appendChild(c);
      item.appendChild(lbl);
      item.onclick = () => {
        playing = false;
        playBtn.textContent = "▶ 播放";
        currentFrame = i;
        drawMain();
        highlightStrip();
      };
      stripEl.appendChild(item);
    }
  }

  function highlightStrip() {
    const { frameCount } = getRowAndFrames();
    const idx = currentFrame % frameCount;
    [...stripEl.children].forEach((el, i) => el.classList.toggle("active", i === idx));
  }

  function drawMain() {
    const spec = ENEMY_TYPES[activeId];
    const b = getActiveBaked();
    const { row, frameCount, cellSize } = getRowAndFrames();
    const f = currentFrame % frameCount;
    const W = 256;
    const H = 256;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    drawBg(ctx, W, H);
    ctx.imageSmoothingEnabled = false;
    if (b?.canvas) {
      const pad = 12;
      ctx.drawImage(b.canvas, f * cellSize, row * cellSize, cellSize, cellSize, pad, pad, W - pad * 2, H - pad * 2);
    }
    const dirLabel = activeAnim === "death" ? "南 (正)" : DIR4[activeDirIdx].label;
    const animLabel = ANIM_TABS.find((t) => t.id === activeAnim)?.label || activeAnim;
    infoEl.textContent = `${spec.name} · ${animLabel} · ${dirLabel} · 第 ${f + 1}/${frameCount} 帧 · 单格 ${cellSize}×${cellSize}px`;
    highlightStrip();
  }

  fpsInput.oninput = () => {
    fps = Number(fpsInput.value);
    fpsVal.textContent = `${fps} fps`;
  };
  playBtn.onclick = () => {
    playing = !playing;
    playBtn.textContent = playing ? "暂停" : "▶ 播放";
  };
  prevBtn.onclick = () => {
    playing = false;
    playBtn.textContent = "▶ 播放";
    const { frameCount } = getRowAndFrames();
    currentFrame = (currentFrame - 1 + frameCount) % frameCount;
    drawMain();
  };
  nextBtn.onclick = () => {
    playing = false;
    playBtn.textContent = "▶ 播放";
    const { frameCount } = getRowAndFrames();
    currentFrame = (currentFrame + 1) % frameCount;
    drawMain();
  };
  bgSelect.onchange = () => {
    bgMode = bgSelect.value;
    drawMain();
  };

  function tick(now) {
    if (!active) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    if (!playing) return;
    const interval = 1000 / Math.max(1, fps);
    if (now - lastTick >= interval) {
      lastTick = now;
      currentFrame++;
      drawMain();
    }
  }

  function refresh() {
    renderMonsterList();
    renderDossier();
    renderAnimButtons();
    renderCompass();
    renderStrip();
    drawMain();
  }

  function setActive(flag) {
    const next = Boolean(flag);
    if (next === active) {
      if (next) refresh();
      return;
    }
    active = next;
    if (active) {
      refresh();
      lastTick = performance.now();
      if (!rafId) rafId = requestAnimationFrame(tick);
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  fpsInput.value = String(fps);
  fpsVal.textContent = `${fps} fps`;
  refresh();

  return {
    setActive,
    refresh,
    selectMonster(id) {
      if (!ENEMY_TYPES[id]) return;
      activeId = id;
      currentFrame = 0;
      refresh();
    },
    destroy() {
      setActive(false);
    },
  };
}
