import { DIRS_8, DIR_LABELS_ZH, ANIM_LABELS_ZH, REQUIRED_ACTIONS } from "./spritesheet.js";

export function createInspector2D(root, initialSheet) {
  const DEFAULT_FPS_BY_ANIM = {
    idle: 10,
    walking: 20,
    running: 24,
    star_cast: 22,
    idle_emote: 8,
    hurt: 20,
    death: 15,
    rotations: 6,
  };

  let sheet = initialSheet;
  let activeAnim = "idle";
  let activeDir = "south";
  let fps = DEFAULT_FPS_BY_ANIM.idle;
  let zoom = 3;
  let playing = true;
  let bgMode = "twilight";
  let currentFrame = 0;
  let lastTick = performance.now();
  let showFullSheet = false;

  const animButtonsEl = root.querySelector("#insp-anims");
  const compassEl = root.querySelector("#insp-compass");
  const mainCanvas = root.querySelector("#insp-canvas");
  const mainCtx = mainCanvas.getContext("2d");
  const stripEl = root.querySelector("#insp-strip");
  const infoEl = root.querySelector("#insp-info");
  const fpsInput = root.querySelector("#insp-fps");
  const fpsVal = root.querySelector("#insp-fps-val");
  const zoomInput = root.querySelector("#insp-zoom");
  const zoomVal = root.querySelector("#insp-zoom-val");
  const playBtn = root.querySelector("#insp-play");
  const prevBtn = root.querySelector("#insp-prev");
  const nextBtn = root.querySelector("#insp-next");
  const bgSelect = root.querySelector("#insp-bg");
  const sheetToggle = root.querySelector("#insp-toggle-sheet");
  const fullSheetWrap = root.querySelector("#insp-fullsheet-wrap");
  const fullSheetCanvas = root.querySelector("#insp-fullsheet");

  function renderAnimButtons() {
    const knownOrder = [...REQUIRED_ACTIONS, "rotations"];
    const extra = Object.keys(sheet.animations).filter((k) => !knownOrder.includes(k));
    const names = [...knownOrder.filter((k) => k === "rotations" || sheet.animations[k]), ...extra];
    if (!names.includes(activeAnim)) activeAnim = names[0];
    animButtonsEl.innerHTML = "";
    for (const name of names) {
      const dirCount = name === "rotations" ? Object.keys(sheet.rotations).length : Object.keys(sheet.animations[name] || {}).length;
      const btn = document.createElement("button");
      btn.className = `pill ${name === activeAnim ? "active" : ""}`;
      btn.innerHTML = `${ANIM_LABELS_ZH[name] || name} <span class="badge">${dirCount}向</span>`;
      btn.onclick = () => {
        activeAnim = name;
        currentFrame = 0;
        const recFps = DEFAULT_FPS_BY_ANIM[name] || 8;
        fps = recFps;
        fpsInput.value = String(recFps);
        fpsVal.textContent = `${recFps} fps`;
        renderAnimButtons();
        renderCompass();
        renderStrip();
        drawMain();
      };
      animButtonsEl.appendChild(btn);
    }
  }

  function renderCompass() {
    // 3x3 compass layout
    const layout = [
      "north-west", "north", "north-east",
      "west", null, "east",
      "south-west", "south", "south-east",
    ];
    compassEl.innerHTML = "";
    const availableDirs =
      activeAnim === "rotations"
        ? new Set(Object.keys(sheet.rotations))
        : new Set(Object.keys(sheet.animations[activeAnim] || {}));

    for (const dir of layout) {
      if (!dir) {
        const mid = document.createElement("div");
        mid.className = "compass-center";
        mid.textContent = "✦";
        compassEl.appendChild(mid);
        continue;
      }
      const btn = document.createElement("button");
      const hasExact = availableDirs.has(dir);
      btn.className = `compass-btn ${dir === activeDir ? "active" : ""} ${hasExact ? "" : "fallback"}`;
      btn.textContent = DIR_LABELS_ZH[dir].split(" ")[0];
      btn.title = `${DIR_LABELS_ZH[dir]}${hasExact ? "" : " (未生成该斜向，自动回退主向)"}`;
      btn.onclick = () => {
        activeDir = dir;
        currentFrame = 0;
        renderCompass();
        renderStrip();
        drawMain();
      };
      compassEl.appendChild(btn);
    }
  }

  function drawBg(ctx, w, h) {
    if (bgMode === "twilight") {
      ctx.fillStyle = "#1f1c34";
      ctx.fillRect(0, 0, w, h);
    } else if (bgMode === "light") {
      ctx.fillStyle = "#ece9f7";
      ctx.fillRect(0, 0, w, h);
    } else {
      const sz = 16;
      for (let y = 0; y < h; y += sz) {
        for (let x = 0; x < w; x += sz) {
          ctx.fillStyle = (Math.floor(x / sz) + Math.floor(y / sz)) % 2 === 0 ? "#2a2742" : "#211e36";
          ctx.fillRect(x, y, sz, sz);
        }
      }
    }
  }

  function renderStrip() {
    const resolved = sheet.resolveAnim(activeAnim, activeDir);
    stripEl.innerHTML = "";
    for (let i = 0; i < resolved.frameCount; i++) {
      const item = document.createElement("button");
      item.className = `strip-item ${i === currentFrame % resolved.frameCount ? "active" : ""}`;
      const c = document.createElement("canvas");
      c.width = sheet.cellWidth * 2;
      c.height = sheet.cellHeight * 2;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      const rect = sheet.getCellRect(resolved.row, resolved.startCol + i);
      ctx.drawImage(sheet.image, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, c.width, c.height);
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
    const resolved = sheet.resolveAnim(activeAnim, activeDir);
    const activeIdx = currentFrame % resolved.frameCount;
    [...stripEl.children].forEach((el, idx) => {
      el.classList.toggle("active", idx === activeIdx);
    });
  }

  function drawMain() {
    const resolved = sheet.resolveAnim(activeAnim, activeDir);
    const f = currentFrame % Math.max(1, resolved.frameCount);
    const w = sheet.cellWidth * zoom;
    const h = sheet.cellHeight * zoom;
    if (mainCanvas.width !== w || mainCanvas.height !== h) {
      mainCanvas.width = w;
      mainCanvas.height = h;
    }
    drawBg(mainCtx, w, h);
    mainCtx.imageSmoothingEnabled = false;
    const rect = sheet.getCellRect(resolved.row, resolved.startCol + f);
    mainCtx.drawImage(sheet.image, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, w, h);

    const exactNote = resolved.fallbackAnim
      ? ` (该朝向生成中，暂以 ${resolved.fallbackAnim} 同朝向显示)`
      : resolved.resolvedDir === activeDir
        ? ""
        : ` (回退至 ${DIR_LABELS_ZH[resolved.resolvedDir]})`;
    const check = sheet.verifyCompleteness ? sheet.verifyCompleteness() : null;
    const badgeStr = check ? ` · 校验 ${check.present}/${check.total}` : "";
    infoEl.textContent = `${ANIM_LABELS_ZH[activeAnim] || activeAnim} · ${DIR_LABELS_ZH[activeDir]}${exactNote} · 第 ${f + 1}/${resolved.frameCount} 帧 · 单格 ${sheet.cellWidth}×${sheet.cellHeight}px${badgeStr}`;
    highlightStrip();
  }

  function drawFullSheet() {
    const scale = sheet.cellWidth >= 100 ? 1 : 2;
    fullSheetCanvas.width = sheet.sheetWidth * scale;
    fullSheetCanvas.height = sheet.sheetHeight * scale;
    const ctx = fullSheetCanvas.getContext("2d");
    drawBg(ctx, fullSheetCanvas.width, fullSheetCanvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet.image, 0, 0, fullSheetCanvas.width, fullSheetCanvas.height);

    // Subtle cell grid
    ctx.strokeStyle = "rgba(180, 160, 255, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= sheet.columns; x++) {
      ctx.beginPath();
      ctx.moveTo(x * sheet.cellWidth * scale, 0);
      ctx.lineTo(x * sheet.cellWidth * scale, fullSheetCanvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= sheet.totalRows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * sheet.cellHeight * scale);
      ctx.lineTo(fullSheetCanvas.width, y * sheet.cellHeight * scale);
      ctx.stroke();
    }
  }

  fpsInput.oninput = () => {
    fps = Number(fpsInput.value);
    fpsVal.textContent = `${fps} fps`;
  };
  zoomInput.oninput = () => {
    zoom = Number(zoomInput.value);
    zoomVal.textContent = `${zoom}×`;
    drawMain();
  };
  playBtn.onclick = () => {
    playing = !playing;
    playBtn.textContent = playing ? "⏸ 暂停" : "▶ 播放";
  };
  prevBtn.onclick = () => {
    playing = false;
    playBtn.textContent = "▶ 播放";
    const resolved = sheet.resolveAnim(activeAnim, activeDir);
    currentFrame = (currentFrame - 1 + resolved.frameCount) % resolved.frameCount;
    drawMain();
  };
  nextBtn.onclick = () => {
    playing = false;
    playBtn.textContent = "▶ 播放";
    const resolved = sheet.resolveAnim(activeAnim, activeDir);
    currentFrame = (currentFrame + 1) % resolved.frameCount;
    drawMain();
  };
  bgSelect.onchange = () => {
    bgMode = bgSelect.value;
    drawMain();
    if (showFullSheet) drawFullSheet();
  };
  sheetToggle.onclick = () => {
    showFullSheet = !showFullSheet;
    fullSheetWrap.hidden = !showFullSheet;
    sheetToggle.textContent = showFullSheet ? "隐藏完整精灵表" : "展开完整精灵表";
    if (showFullSheet) drawFullSheet();
  };

  fpsInput.value = String(fps);
  fpsVal.textContent = `${fps} fps`;
  zoomInput.value = String(zoom);
  zoomVal.textContent = `${zoom}×`;

  renderAnimButtons();
  renderCompass();
  renderStrip();
  drawMain();

  let rafId = 0;
  let active = false;

  function tick(now) {
    if (!active) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    if (!playing) return;
    if (now - lastTick >= 1000 / fps) {
      lastTick = now;
      currentFrame++;
      drawMain();
    }
  }

  function setActive(nextActive) {
    const flag = Boolean(nextActive);
    if (flag === active) return;
    active = flag;
    if (active) {
      lastTick = performance.now();
      drawMain();
      if (!rafId) rafId = requestAnimationFrame(tick);
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  return {
    setActive,
    updateSheet(newSheet) {
      sheet = newSheet;
      renderAnimButtons();
      renderCompass();
      renderStrip();
      drawMain();
      if (showFullSheet) drawFullSheet();
    },
    destroy() {
      setActive(false);
    },
  };
}
