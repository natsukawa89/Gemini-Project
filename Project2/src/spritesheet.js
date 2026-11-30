export const DIRS_8 = [
  "south",
  "south-west",
  "west",
  "north-west",
  "north",
  "north-east",
  "east",
  "south-east",
];

export const DIR_LABELS_ZH = {
  south: "南 (正)",
  "south-west": "西南",
  west: "西 (左)",
  "north-west": "西北",
  north: "北 (背)",
  "north-east": "东北",
  east: "东 (右)",
  "south-east": "东南",
};

export const REQUIRED_ACTIONS = [
  "idle",
  "walking",
  "running",
  "star_cast",
  "idle_emote",
  "hurt",
  "death",
];

export const ANIM_LABELS_ZH = {
  idle: "待机呼吸 (Idle)",
  walking: "行走 (Walking)",
  running: "奔跑 (Running)",
  star_cast: "爆发大招 (Cast)",
  idle_emote: "趣味待机 (Emote)",
  hurt: "受击动作 (Hurt)",
  death: "死亡消散 (Death)",
  rotations: "8向静帧 (Rotations)",
};

const ADJACENT_FALLBACKS = {
  "south-east": ["south", "east"],
  "south-west": ["south", "west"],
  "north-east": ["north", "east"],
  "north-west": ["north", "west"],
  south: [],
  north: [],
  east: [],
  west: [],
};

const MIRROR_PAIRS = [
  ["south-west", "south-east"],
  ["west", "east"],
  ["north-west", "north-east"],
  ["south-east", "south-west"],
  ["east", "west"],
  ["north-east", "north-west"],
];

// Draw a razor-sharp pixel-art 4-point celestial star
function drawPixelStar(ctx, cx, cy, radius, palette) {
  const r = Math.round(radius);
  if (r <= 0) return;
  const px = Math.round(cx);
  const py = Math.round(cy);

  ctx.fillStyle = palette.outer;
  for (let i = -r; i <= r; i++) {
    ctx.fillRect(px + i, py, 1, 1);
    ctx.fillRect(px, py + i, 1, 1);
  }
  const diag = Math.max(1, Math.floor(r * 0.48));
  for (let dy = -diag; dy <= diag; dy++) {
    for (let dx = -diag; dx <= diag; dx++) {
      if (Math.abs(dx) + Math.abs(dy) <= diag + 1) {
        ctx.fillRect(px + dx, py + dy, 1, 1);
      }
    }
  }

  const mr = Math.max(1, r - 2);
  ctx.fillStyle = palette.mid;
  for (let i = -mr; i <= mr; i++) {
    ctx.fillRect(px + i, py, 1, 1);
    ctx.fillRect(px, py + i, 1, 1);
  }
  const mdiag = Math.max(0, diag - 1);
  for (let dy = -mdiag; dy <= mdiag; dy++) {
    for (let dx = -mdiag; dx <= mdiag; dx++) {
      if (Math.abs(dx) + Math.abs(dy) <= mdiag) {
        ctx.fillRect(px + dx, py + dy, 1, 1);
      }
    }
  }

  ctx.fillStyle = palette.core;
  ctx.fillRect(px, py, 1, 1);
  if (r >= 4) {
    ctx.fillRect(px - 1, py, 1, 1);
    ctx.fillRect(px + 1, py, 1, 1);
    ctx.fillRect(px, py - 1, 1, 1);
    ctx.fillRect(px, py + 1, 1, 1);
  }
}

// Draw a crisp pixel ocean bubble (for 大肥鱼)
function drawPixelBubble(ctx, cx, cy, r, pal) {
  const px = Math.round(cx);
  const py = Math.round(cy);
  const rad = Math.max(1, Math.round(r));
  ctx.fillStyle = pal.outer;
  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      const d = dx * dx + dy * dy;
      if (d <= rad * rad && d >= (rad - 1.2) * (rad - 1.2)) {
        ctx.fillRect(px + dx, py + dy, 1, 1);
      }
    }
  }
  ctx.fillStyle = pal.core;
  ctx.fillRect(px - Math.max(0, rad - 1), py - Math.max(0, rad - 1), 1, 1);
}

// Draw a crisp 8-ray Claude sunburst emblem (for Claude酱)
function drawPixelSunburst(ctx, cx, cy, radius, palette) {
  drawPixelStar(ctx, cx, cy, radius, palette);
  const r = Math.max(1, Math.round(radius * 0.65));
  const px = Math.round(cx);
  const py = Math.round(cy);
  ctx.fillStyle = palette.outer;
  for (let i = 1; i <= r; i++) {
    ctx.fillRect(px + i, py + i, 1, 1);
    ctx.fillRect(px - i, py + i, 1, 1);
    ctx.fillRect(px + i, py - i, 1, 1);
    ctx.fillRect(px - i, py - i, 1, 1);
  }
  ctx.fillStyle = palette.core;
  ctx.fillRect(px, py, 1, 1);
}

function drawTinySparkle(ctx, x, y, size, color) {
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(px, py, 1, 1);
  if (size >= 2) {
    ctx.fillRect(px - 1, py, 1, 1);
    ctx.fillRect(px + 1, py, 1, 1);
    ctx.fillRect(px, py - 1, 1, 1);
    ctx.fillRect(px, py + 1, 1, 1);
  }
}

const CAST_PALETTES = {
  starlight: {
    main: { outer: "#f59e0b", mid: "#fde047", core: "#fffbeb" },
    sec: { outer: "#a855f7", mid: "#f0abfc", core: "#ffffff" },
    sparks: ["#fde047", "#f0abfc", "#c4b5fd", "#fde68a", "#ffffff"],
  },
  ocean: {
    main: { outer: "#0284c7", mid: "#38bdf8", core: "#e0f2fe" },
    sec: { outer: "#1d4ed8", mid: "#7dd3fc", core: "#ffffff" },
    sparks: ["#38bdf8", "#7dd3fc", "#bae6fd", "#60a5fa", "#e0f2fe"],
  },
  sunburst: {
    main: { outer: "#ea580c", mid: "#fb923c", core: "#fff7ed" },
    sec: { outer: "#d97706", mid: "#fde047", core: "#fffbeb" },
    sparks: ["#fb923c", "#fde047", "#fdba74", "#f97316", "#fff7ed"],
  },
};

/**
 * Step 1: Horizontally mirror any missing left/right directions (e.g. SW/W/NW from SE/E/NE)
 * cleanly on the 1:1 pixel grid so 5-dir PixelLab animations become full 8-direction sheets!
 */
function augmentMirroredDirections(img, meta, animations) {
  const { cell_size, sheet_size } = meta.spritesheet;
  const cw = cell_size.width;
  const ch = cell_size.height;
  const baseRows = Math.round(img.height / ch);

  const additions = [];
  for (const [animName, dirMap] of Object.entries(animations)) {
    if (animName === "star_cast") continue;
    for (const [targetDir, srcDir] of MIRROR_PAIRS) {
      if (!dirMap[targetDir] && dirMap[srcDir]) {
        additions.push({ animName, targetDir, srcInfo: dirMap[srcDir] });
      }
    }
  }

  if (additions.length === 0) {
    return { image: img, sheetHeight: img.height, totalRows: baseRows };
  }

  const newTotalRows = baseRows + additions.length;
  const canvas = document.createElement("canvas");
  canvas.width = sheet_size.width;
  canvas.height = newTotalRows * ch;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);

  additions.forEach((add, idx) => {
    const newRow = baseRows + idx;
    const { srcInfo, animName, targetDir } = add;
    for (let f = 0; f < srcInfo.frameCount; f++) {
      const sx = f * cw;
      const sy = srcInfo.row * ch;
      const dx = f * cw;
      const dy = newRow * ch;
      ctx.save();
      ctx.translate(dx + cw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);
      ctx.restore();
    }
    animations[animName][targetDir] = {
      row: newRow,
      frameCount: srcInfo.frameCount,
      groupId: `mirrored-${srcInfo.groupId || animName}`,
    };
  });

  return { image: canvas, sheetHeight: canvas.height, totalRows: newTotalRows };
}

/**
 * Step 2: Synthesize any missing star_cast directions (all 8 dirs for new heroes, 4 diagonals for 极其猫)
 * directly on the 1:1 pixel grid using each character's native 8-dir idle frames + themed pixel magic!
 */
function augmentMissingCast(img, meta, animations, rotations, castTheme = "starlight") {
  const { cell_size, sheet_size } = meta.spritesheet;
  const cw = cell_size.width;
  const ch = cell_size.height;
  const existingCast = animations.star_cast || {};
  const missingDirs = DIRS_8.filter((d) => !existingCast[d]);

  if (missingDirs.length === 0) {
    return { image: img, sheetHeight: img.height, totalRows: Math.round(img.height / ch) };
  }

  const baseRows = Math.round(img.height / ch);
  const newTotalRows = baseRows + missingDirs.length;
  const canvas = document.createElement("canvas");
  canvas.width = sheet_size.width;
  canvas.height = newTotalRows * ch;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);

  const pal = CAST_PALETTES[castTheme] || CAST_PALETTES.starlight;
  const cxMid = Math.round(cw * 0.5);
  const cyMid = Math.round(ch * 0.5);
  const sx = cw / 84;
  const sy = ch / 84;

  const CAST_LAYOUT = {
    south: { frontStar: { x: 25, y: 45 }, backStar: { x: 59, y: 45 }, behindBody: false },
    north: { frontStar: { x: 24, y: 41 }, backStar: { x: 60, y: 41 }, behindBody: true },
    east: { frontStar: { x: 58, y: 44 }, backStar: { x: 30, y: 42 }, behindBody: false },
    west: { frontStar: { x: 26, y: 44 }, backStar: { x: 54, y: 42 }, behindBody: false },
    "south-east": { frontStar: { x: 56, y: 47 }, backStar: { x: 29, y: 45 }, behindBody: false },
    "south-west": { frontStar: { x: 28, y: 47 }, backStar: { x: 55, y: 45 }, behindBody: false },
    "north-east": { frontStar: { x: 56, y: 41 }, backStar: { x: 28, y: 40 }, behindBody: true },
    "north-west": { frontStar: { x: 28, y: 41 }, backStar: { x: 56, y: 40 }, behindBody: true },
  };

  if (!animations.star_cast) animations.star_cast = {};

  missingDirs.forEach((dir, idx) => {
    const newRow = baseRows + idx;
    const idleRowInfo = animations.idle?.[dir];
    const rotInfo = rotations[dir];
    const layout = CAST_LAYOUT[dir];
    const frameCount = Math.min(8, meta.spritesheet.columns || 8);

    for (let f = 0; f < frameCount; f++) {
      const dx = f * cw;
      const dy = newRow * ch;
      const phase = f / Math.max(1, frameCount - 1);
      const swell = Math.sin(phase * Math.PI);
      const liftY = -Math.round(swell * 2);

      const mainR = f === 0 ? 0 : Math.round(2 + swell * 6.2);
      const secR = f <= 1 ? 0 : Math.round(1.5 + Math.sin(Math.min(1, (f - 0.5) / 7) * Math.PI) * 5.0);

      const fx = dx + Math.round(layout.frontStar.x * sx);
      const fy = dy + Math.round(layout.frontStar.y * sy) + liftY - Math.round(swell * 2);
      const bx = dx + Math.round(layout.backStar.x * sx);
      const by = dy + Math.round(layout.backStar.y * sy) + liftY - Math.round(swell * 2);

      const drawEmblem = (x, y, rad, p) => {
        if (rad <= 0) return;
        if (castTheme === "sunburst") {
          drawPixelSunburst(ctx, x, y, rad, p);
        } else if (castTheme === "ocean") {
          drawPixelStar(ctx, x, y, rad, p);
          if (rad >= 4) drawPixelBubble(ctx, x + (f % 2 === 0 ? 4 : -4), y - 5 - f, 2, p);
        } else {
          drawPixelStar(ctx, x, y, rad, p);
        }
      };

      const drawStars = () => {
        drawEmblem(fx, fy, mainR, pal.main);
        drawEmblem(bx, by, secR, pal.sec);
        if (f >= 1) {
          const sparks = [
            { ox: -13, oy: -10 },
            { ox: 14, oy: -9 },
            { ox: -16, oy: 4 },
            { ox: 16, oy: 5 },
            { ox: 0, oy: -18 },
            { ox: -7, oy: -15 },
            { ox: 8, oy: -14 },
          ];
          sparks.forEach((sp, si) => {
            const spread = 0.55 + phase * 0.75;
            if ((f + si) % 3 === 0) return;
            const px = dx + cxMid + sp.ox * sx * spread;
            const py = dy + cyMid + sp.oy * sy * spread - phase * 4;
            const col = pal.sparks[si % pal.sparks.length];
            if (castTheme === "ocean" && si % 3 === 0) {
              drawPixelBubble(ctx, px, py, 1.5, pal.main);
            } else {
              drawTinySparkle(ctx, px, py, f >= 2 && f <= 5 && si % 2 === 0 ? 2 : 1, col);
            }
          });
        }
      };

      const drawBody = () => {
        if (idleRowInfo) {
          const srcCol = f % idleRowInfo.frameCount;
          ctx.drawImage(img, srcCol * cw, idleRowInfo.row * ch, cw, ch, dx, dy + liftY, cw, ch);
        } else if (rotInfo) {
          ctx.drawImage(img, rotInfo.col * cw, rotInfo.row * ch, cw, ch, dx, dy + liftY, cw, ch);
        }
      };

      if (layout.behindBody) {
        drawStars();
        drawBody();
        if (f >= 2 && f <= 6) {
          drawEmblem(fx, fy, Math.max(2, mainR - 1), pal.main);
          drawEmblem(bx, by, Math.max(2, secR - 1), pal.sec);
        }
      } else {
        drawBody();
        drawStars();
      }
    }

    animations.star_cast[dir] = {
      row: newRow,
      frameCount,
      groupId: `synthesized-${castTheme}-cast`,
    };
  });

  return { image: canvas, sheetHeight: canvas.height, totalRows: newTotalRows };
}

export async function loadSpriteSheet(
  baseUrlOrOpts = "./assets/character/spritesheet",
  jsonFileArg = "starlight_catgirl.json",
  castThemeArg = "starlight"
) {
  const opts =
    typeof baseUrlOrOpts === "object"
      ? baseUrlOrOpts
      : { baseUrl: baseUrlOrOpts, jsonFile: jsonFileArg, castTheme: castThemeArg };

  const baseUrl = opts.baseUrl || "./assets/character/spritesheet";
  const jsonFile = opts.jsonFile || "starlight_catgirl.json";
  const castTheme = opts.castTheme || "starlight";

  const resolveAsset = (u) => (typeof window !== "undefined" && window.__resolveAsset ? window.__resolveAsset(u) : u);
  const useBust = !(typeof window !== "undefined" && window.__resolveAsset);
  const bust = useBust ? `?t=${Date.now()}` : "";
  const jsonUrl = `${baseUrl}/${jsonFile}`;
  const res = await fetch(useBust ? `${jsonUrl}${bust}` : jsonUrl, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load spritesheet JSON (${jsonUrl}: ${res.status})`);
  const meta = await res.json();

  const imgPath = `${baseUrl}/${meta.spritesheet.path}`;
  const rawImg = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = useBust ? `${imgPath}${bust}` : resolveAsset(imgPath);
  });

  const { cell_size, sheet_size, columns, rows } = meta.spritesheet;
  const rotations = {};
  const animations = {};

  for (const r of rows) {
    if (r.type === "rotations") {
      r.directions.forEach((dir, col) => {
        rotations[dir] = { row: r.row, col, frameCount: 1 };
      });
    } else if (r.type === "animation") {
      if (!animations[r.animation]) animations[r.animation] = {};
      animations[r.animation][r.direction] = {
        row: r.row,
        frameCount: r.frame_count,
        groupId: r.animation_group_id,
      };
    }
  }

  // 1. Mirror any missing left/right directions (5-dir -> full 8-dir!)
  const mirrored = augmentMirroredDirections(rawImg, meta, animations);

  // 2. Ensure all 8 directions of themed cast exist cleanly
  const augmented = augmentMissingCast(mirrored.image, meta, animations, rotations, castTheme);

  // 3. If hero has walking but no separate running, seamlessly alias running -> walking (played faster in-game!)
  if (!animations.running && animations.walking) {
    animations.running = animations.walking;
  }

  function resolveAnim(animName, dir) {
    if (animName === "rotations") {
      const rot = rotations[dir] || rotations.south;
      return { row: rot.row, startCol: rot.col, frameCount: 1, resolvedDir: dir };
    }
    const animMap = animations[animName];
    if (animMap) {
      if (animMap[dir]) {
        return { row: animMap[dir].row, startCol: 0, frameCount: animMap[dir].frameCount, resolvedDir: dir };
      }
      const hasAll4Cardinals = Boolean(animMap.south && animMap.north && animMap.east && animMap.west);
      if (hasAll4Cardinals) {
        const adj = ADJACENT_FALLBACKS[dir] || [];
        for (const candidate of adj) {
          if (animMap[candidate]) {
            return {
              row: animMap[candidate].row,
              startCol: 0,
              frameCount: animMap[candidate].frameCount,
              resolvedDir: candidate,
            };
          }
        }
      }
    }
    if (animName !== "idle" && animations.idle?.[dir]) {
      return {
        row: animations.idle[dir].row,
        startCol: 0,
        frameCount: animations.idle[dir].frameCount,
        resolvedDir: dir,
        fallbackAnim: "idle",
      };
    }
    const rot = rotations[dir] || rotations.south;
    return { row: rot.row, startCol: rot.col, frameCount: 1, resolvedDir: dir, fallbackAnim: "rotations" };
  }

  function getCellRect(row, col) {
    return {
      sx: col * cell_size.width,
      sy: row * cell_size.height,
      sw: cell_size.width,
      sh: cell_size.height,
    };
  }

  function verifyCompleteness() {
    const missing = [];
    let present = 0;
    for (const anim of REQUIRED_ACTIONS) {
      for (const dir of DIRS_8) {
        if (animations[anim]?.[dir]?.frameCount > 0) {
          present++;
        } else {
          missing.push(`${anim}/${dir}`);
        }
      }
    }
    return {
      complete: missing.length === 0,
      present,
      total: REQUIRED_ACTIONS.length * DIRS_8.length,
      missing,
    };
  }

  const footY = meta.spritesheet.foot_y ?? Math.round(cell_size.height * 0.833);
  const footOffsetRatio = (footY + 1) / cell_size.height - 0.5;
  const nativeBodyHeight = meta.spritesheet.native_body_height || 58;

  return {
    meta,
    image: augmented.image,
    cellWidth: cell_size.width,
    cellHeight: cell_size.height,
    footY,
    footOffsetRatio,
    nativeBodyHeight,
    sheetWidth: sheet_size.width,
    sheetHeight: augmented.sheetHeight,
    columns,
    totalRows: augmented.totalRows,
    rotations,
    animations,
    resolveAnim,
    getCellRect,
    verifyCompleteness,
  };
}
