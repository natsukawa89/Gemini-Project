import * as THREE from "three";

const OUTLINE = "#1b1030";

function makePixelCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function toPixelTex(canvas, { srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Bresenham pixel circle (zero anti-aliasing!)
function drawPixelCircle(ctx, cx, cy, r, color, thickness = 1, dashEvery = 0) {
  ctx.fillStyle = color;
  const r2Outer = (r + thickness * 0.5) * (r + thickness * 0.5);
  const r2Inner = Math.max(0, r - thickness * 0.5) * Math.max(0, r - thickness * 0.5);
  const ri = Math.ceil(r + thickness);
  for (let dy = -ri; dy <= ri; dy++) {
    for (let dx = -ri; dx <= ri; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2Outer && d2 >= r2Inner) {
        if (dashEvery > 0 && ((Math.abs(dx) + Math.abs(dy)) % dashEvery === 0)) continue;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

// Bresenham pixel line
function drawPixelLine(ctx, x0, y0, x1, y1, color) {
  ctx.fillStyle = color;
  let ix0 = Math.round(x0), iy0 = Math.round(y0);
  const ix1 = Math.round(x1), iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0), sx = ix0 < ix1 ? 1 : -1;
  const dy = -Math.abs(iy1 - iy0), sy = iy0 < iy1 ? 1 : -1;
  let err = dx + dy;
  while (true) {
    ctx.fillRect(ix0, iy0, 1, 1);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; ix0 += sx; }
    if (e2 <= dx) { err += dx; iy0 += sy; }
  }
}

// Crisp pixel-art 4-point star with optional 1px dark outline
function drawStar4(ctx, cx, cy, r, outerCol, midCol, coreCol, withOutline = true) {
  const px = Math.round(cx), py = Math.round(cy);
  const ri = Math.round(r);
  if (ri <= 0) return;
  const pts = [];
  for (let dy = -ri; dy <= ri; dy++) {
    for (let dx = -ri; dx <= ri; dx++) {
      const ax = Math.abs(dx), ay = Math.abs(dy);
      // Classic concave 4-point star silhouette
      const inStar = (ax === 0 || ay === 0) ? (ax + ay <= ri) : (ax * ay <= Math.max(1, Math.floor(ri * 0.42)) && ax + ay <= Math.ceil(ri * 0.85));
      if (inStar) pts.push([dx, dy, ax + ay]);
    }
  }
  if (withOutline) {
    ctx.fillStyle = OUTLINE;
    for (const [dx, dy] of pts) {
      ctx.fillRect(px + dx - 1, py + dy, 1, 1);
      ctx.fillRect(px + dx + 1, py + dy, 1, 1);
      ctx.fillRect(px + dx, py + dy - 1, 1, 1);
      ctx.fillRect(px + dx, py + dy + 1, 1, 1);
    }
  }
  for (const [dx, dy, dist] of pts) {
    ctx.fillStyle = dist <= Math.max(1, ri * 0.25) ? coreCol : dist <= ri * 0.6 ? midCol : outerCol;
    ctx.fillRect(px + dx, py + dy, 1, 1);
  }
}

function addOutlineToCanvas(ctx, w, h, outlineHex = OUTLINE) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] > 128) solid[i] = 1;
  }
  const r = parseInt(outlineHex.slice(1, 3), 16);
  const g = parseInt(outlineHex.slice(3, 5), 16);
  const b = parseInt(outlineHex.slice(5, 7), 16);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (solid[idx]) continue;
      if (
        (x > 0 && solid[idx - 1]) ||
        (x < w - 1 && solid[idx + 1]) ||
        (y > 0 && solid[idx - w]) ||
        (y < h - 1 && solid[idx + w])
      ) {
        d[idx * 4] = r;
        d[idx * 4 + 1] = g;
        d[idx * 4 + 2] = b;
        d[idx * 4 + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Hand-pixeled 8-frame Starlight Nova Magic Circle Shockwave (96x96 per frame)!
 * Replaces flat smooth RingGeometry with crisp pixel runes, jagged starburst flares, & twinkling pixel stars!
 */
function buildPixelNovaSheet(primaryOuter, primaryMid, accentMid) {
  const frames = 8;
  const S = 96;
  const { c, ctx } = makePixelCanvas(S * frames, S);
  const half = S / 2;

  for (let f = 0; f < frames; f++) {
    const ox = f * S + half;
    const oy = half;
    const prog = (f + 0.5) / frames;
    const r = Math.round(10 + prog * 34);
    const dither = f >= 5 ? (f === 7 ? 2 : 3) : 0;

    // Inner rune ring + outer crisp pixel wave
    drawPixelCircle(ctx, ox, oy, r, primaryOuter, f < 3 ? 2 : 1, dither);
    if (r > 14 && f < 6) {
      drawPixelCircle(ctx, ox, oy, Math.max(6, r - 5), primaryMid, 1, f >= 4 ? 2 : 0);
    }
    if (f <= 3) {
      // Inscribed pixel octagon/star rune
      const pts = 8;
      for (let i = 0; i < pts; i++) {
        const a1 = (i / pts) * Math.PI * 2 + f * 0.15;
        const a2 = (((i + 3) % pts) / pts) * Math.PI * 2 + f * 0.15;
        drawPixelLine(
          ctx,
          ox + Math.cos(a1) * (r - 2),
          oy + Math.sin(a1) * (r - 2),
          ox + Math.cos(a2) * (r - 2),
          oy + Math.sin(a2) * (r - 2),
          accentMid
        );
      }
    }

    // 8 pixel starbursts dancing around the perimeter!
    const starCount = 8;
    const starR = f < 5 ? (f % 2 === 0 ? 5 : 4) : (7 - f) + 1;
    for (let i = 0; i < starCount; i++) {
      const a = (i / starCount) * Math.PI * 2 + f * 0.22;
      const sx = ox + Math.cos(a) * r;
      const sy = oy + Math.sin(a) * r;
      drawStar4(
        ctx,
        sx,
        sy,
        i % 2 === 0 ? starR : Math.max(2, starR - 1),
        i % 2 === 0 ? primaryOuter : accentMid,
        i % 2 === 0 ? primaryMid : "#f0abfc",
        "#fffbeb",
        false
      );
    }

    // Crisp pixel dust speckles along wave trail
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + f * 0.45;
      const dr = r - 3 - ((i * 3 + f * 2) % 7);
      if (dr < 4) continue;
      ctx.fillStyle = i % 3 === 0 ? "#fffbeb" : i % 2 === 0 ? primaryMid : accentMid;
      ctx.fillRect(Math.round(ox + Math.cos(a) * dr), Math.round(oy + Math.sin(a) * dr), 1, 1);
    }
  }
  return { texture: toPixelTex(c), frames };
}

/**
 * 6-frame hand-pixeled anime magic explosion (48x48 per frame) for Meteors & Mines!
 */
function buildPixelExplosionSheet(isHostile = false) {
  const frames = 6;
  const S = 48;
  const { c, ctx } = makePixelCanvas(S * frames, S);
  const half = S / 2;
  const cOuter = isHostile ? "#e11d48" : "#a855f7";
  const cMid = isHostile ? "#fb7185" : "#fde047";
  const cCore = "#fffbeb";

  for (let f = 0; f < frames; f++) {
    const ox = f * S + half;
    const oy = half;
    if (f === 0) {
      drawStar4(ctx, ox, oy, 11, cOuter, cMid, cCore, true);
    } else if (f <= 2) {
      const r = 10 + f * 4;
      drawStar4(ctx, ox, oy, r, cOuter, cMid, cCore, true);
      // Corner burst sparks
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.35;
        drawStar4(ctx, ox + Math.cos(a) * (r - 2), oy + Math.sin(a) * (r - 2), 4, cOuter, cMid, cCore, false);
      }
    } else {
      // Dissipating pixel ring + puffs
      const r = 12 + (f - 2) * 4;
      drawPixelCircle(ctx, ox, oy, r, cOuter, 2, 2);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + f * 0.4;
        const px = Math.round(ox + Math.cos(a) * r);
        const py = Math.round(oy + Math.sin(a) * r);
        const pr = Math.max(1, 5 - (f - 2));
        ctx.fillStyle = i % 2 === 0 ? cMid : cOuter;
        ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      }
    }
  }
  return { texture: toPixelTex(c), frames };
}

function buildPixelBolt(outer, mid, core) {
  const { c, ctx } = makePixelCanvas(20, 20);
  drawStar4(ctx, 10, 10, 7, outer, mid, core, true);
  return toPixelTex(c);
}

function buildPixelBlade() {
  const { c, ctx } = makePixelCanvas(24, 24);
  // 4-bladed curved celestial shuriken star
  drawStar4(ctx, 12, 12, 9, "#7c3aed", "#c4b5fd", "#fffbeb", true);
  drawStar4(ctx, 12, 12, 5, "#f59e0b", "#fde047", "#ffffff", false);
  return toPixelTex(c);
}

function buildPixelFrostBlade() {
  const { c, ctx } = makePixelCanvas(24, 24);
  drawStar4(ctx, 12, 12, 9, "#0284c7", "#7dd3fc", "#ffffff", true);
  drawStar4(ctx, 12, 12, 5, "#38bdf8", "#e0f2fe", "#ffffff", false);
  return toPixelTex(c);
}

/**
 * 4-Frame Crisp Stepped Pixel-Art Lightning Arc Sheet (64x16 per frame, NearestFilter, ZERO AA!)
 * Used for Batch 2 Pixelated Astral Chain & Batch 3 Thunderstorm evolution!
 */
function buildPixelLightningSheet(outerCol = "#9333ea", midCol = "#e879f9", coreCol = "#ffffff") {
  const frames = 4;
  const W = 64;
  const H = 16;
  const { c, ctx } = makePixelCanvas(W * frames, H);
  // Deterministic jagged pixel-art bolt keyframes
  const patterns = [
    [[0, 8], [10, 5], [18, 11], [28, 4], [38, 10], [49, 5], [57, 9], [63, 8]],
    [[0, 8], [9, 11], [19, 4], [30, 12], [41, 5], [51, 10], [58, 6], [63, 8]],
    [[0, 8], [12, 4], [22, 9], [33, 5], [43, 12], [53, 6], [60, 10], [63, 8]],
    [[0, 8], [8, 10], [17, 6], [27, 11], [36, 3], [47, 10], [56, 5], [63, 8]],
  ];

  for (let f = 0; f < frames; f++) {
    const ox = f * W;
    const pts = patterns[f];
    const drawThickStepped = (col, offsets) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        for (const [dx, dy] of offsets) {
          drawPixelLine(ctx, ox + x0 + dx, y0 + dy, ox + x1 + dx, y1 + dy, col);
        }
      }
    };
    // Outer purple/violet glow thickness
    drawThickStepped(outerCol, [[0, -2], [0, 2], [-1, 0], [1, 0], [0, -1], [0, 1]]);
    // Bright neon mid layer
    drawThickStepped(midCol, [[0, -1], [0, 1], [0, 0]]);
    // Crisp 1px white electric core
    drawThickStepped(coreCol, [[0, 0]]);

    // Short pixel side-fork sparks
    const forkIdx = (f % 3) + 2;
    const [fx, fy] = pts[forkIdx];
    const dirY = fy > 8 ? -3 : 3;
    drawPixelLine(ctx, ox + fx, fy, ox + fx + 5, Math.max(1, Math.min(H - 2, fy + dirY)), midCol);
    ctx.fillStyle = coreCol;
    ctx.fillRect(ox + fx + 3, Math.max(1, Math.min(H - 2, fy + Math.sign(dirY) * 2)), 1, 1);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(ox + pts[1][0], Math.max(1, pts[1][1] - 3), 1, 1);
    ctx.fillRect(ox + pts[5][0], Math.min(H - 2, pts[5][1] + 3), 1, 1);
  }
  return { texture: toPixelTex(c), frames };
}

/**
 * 4-Frame Crisp Pixel-Art Piercing Solar Beam (Claude's full-charge sunburst beam!)
 */
function buildPixelSunBeamSheet() {
  const frames = 4;
  const W = 96;
  const H = 24;
  const { c, ctx } = makePixelCanvas(W * frames, H);
  for (let f = 0; f < frames; f++) {
    const ox = f * W;
    const thick = f === 0 ? 4 : f === 1 ? 8 : f === 2 ? 7 : 4;
    const midY = H / 2;
    ctx.fillStyle = "#ea580c";
    ctx.fillRect(ox + 2, midY - thick - 2, W - 4, (thick + 2) * 2);
    ctx.fillStyle = "#fb923c";
    ctx.fillRect(ox + 1, midY - thick, W - 2, thick * 2);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(ox, midY - Math.max(2, thick - 2), W, Math.max(4, (thick - 2) * 2));
    ctx.fillStyle = "#fffbeb";
    ctx.fillRect(ox, midY - Math.max(1, thick - 4), W, Math.max(2, (thick - 4) * 2));
    // Pixel sunburst chevron flares along beam
    for (let x = 8 + f * 6; x < W - 8; x += 18) {
      drawStar4(ctx, ox + x, midY + (x % 36 === 8 ? -thick : thick), 3, "#f97316", "#fde047", "#ffffff", false);
    }
  }
  return { texture: toPixelTex(c), frames };
}

/**
 * Crisp Pixel-Art Red Danger Dash Corridor (Shadow Rogue & Boss attack telegraph!)
 */
function buildPixelTelegraphLine() {
  const W = 64;
  const H = 16;
  const { c, ctx } = makePixelCanvas(W, H);
  ctx.fillStyle = "rgba(225, 29, 72, 0.36)";
  ctx.fillRect(0, 3, W, 10);
  // Crisp dashed borders
  for (let x = 0; x < W; x += 4) {
    ctx.fillStyle = "#fb7185";
    ctx.fillRect(x, 2, 2, 2);
    ctx.fillRect(x, 12, 2, 2);
  }
  // Forward chevron arrows
  for (let x = 8; x < W - 8; x += 16) {
    drawPixelLine(ctx, x, 5, x + 4, 8, "#ffe4e6");
    drawPixelLine(ctx, x, 11, x + 4, 8, "#ffe4e6");
  }
  return toPixelTex(c);
}

/**
 * Crisp 16x16 Pixel Shield Badge (Skeleton Warrior blocking state)
 */
function buildPixelShieldBadge() {
  const { c, ctx } = makePixelCanvas(16, 16);
  const rows = [
    [3, 10], [2, 12], [2, 12], [2, 12], [2, 12],
    [3, 10], [3, 10], [4, 8], [5, 6], [6, 4], [7, 2],
  ];
  rows.forEach(([x0, w], i) => {
    const y = 2 + i;
    for (let x = x0; x < x0 + w; x++) {
      const isEdge = x === x0 || x === x0 + w - 1 || i === 0;
      ctx.fillStyle = isEdge ? "#38bdf8" : x < 8 ? "#e0f2fe" : "#7dd3fc";
      ctx.fillRect(x, y, 1, 1);
    }
  });
  addOutlineToCanvas(ctx, 16, 16);
  return toPixelTex(c);
}

/**
 * Crisp Pixel Exclamation Mark (Mimic ambush / Elite telegraph)
 */
function buildPixelAlertBadge() {
  const { c, ctx } = makePixelCanvas(16, 16);
  ctx.fillStyle = "#fb7185";
  ctx.fillRect(6, 2, 4, 8);
  ctx.fillStyle = "#fffbeb";
  ctx.fillRect(7, 3, 2, 6);
  ctx.fillStyle = "#fb7185";
  ctx.fillRect(6, 12, 4, 3);
  ctx.fillStyle = "#fffbeb";
  ctx.fillRect(7, 13, 2, 1);
  addOutlineToCanvas(ctx, 16, 16);
  return toPixelTex(c);
}

function buildPixelEnemyOrb() {
  const { c, ctx } = makePixelCanvas(20, 20);
  // Menacing pixel cursed fire orb with dark outline & bright core
  const drawDisc = (rad, col) => {
    ctx.fillStyle = col;
    for (let y = -rad; y <= rad; y++) {
      for (let x = -rad; x <= rad; x++) {
        if (x * x + y * y <= rad * rad) ctx.fillRect(10 + x, 10 + y, 1, 1);
      }
    }
  };
  drawDisc(7, "#be123c");
  drawDisc(5, "#f43f5e");
  drawDisc(3, "#f0abfc");
  drawDisc(1, "#ffffff");
  // Little pixel flame wisps
  ctx.fillStyle = "#f43f5e";
  ctx.fillRect(3, 5, 2, 2);
  ctx.fillRect(15, 4, 2, 2);
  ctx.fillRect(4, 14, 2, 2);
  addOutlineToCanvas(ctx, 20, 20);
  return toPixelTex(c);
}

function buildPixelGem(darkCol, midCol, lightCol) {
  const { c, ctx } = makePixelCanvas(16, 16);
  // Faceted pixel mana crystal diamond
  const rows = [
    [7, 2], [6, 4], [5, 6], [4, 8], [4, 8],
    [4, 8], [5, 6], [5, 6], [6, 4], [7, 2],
  ];
  rows.forEach(([x0, w], idx) => {
    const y = 3 + idx;
    for (let x = x0; x < x0 + w; x++) {
      ctx.fillStyle = x < 8 ? (idx < 4 ? lightCol : midCol) : (idx < 5 ? midCol : darkCol);
      ctx.fillRect(x, y, 1, 1);
    }
  });
  // Subtle 2px faceted pixel glint (never clips/overexposes!)
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(6, 5, 1, 1);
  ctx.fillRect(7, 4, 1, 1);
  addOutlineToCanvas(ctx, 16, 16);
  return toPixelTex(c);
}

function buildPixelParticle(kind) {
  const { c, ctx } = makePixelCanvas(12, 12);
  if (kind === "starGold") {
    drawStar4(ctx, 6, 6, 4, "#f59e0b", "#fde047", "#fffbeb", true);
  } else if (kind === "starViolet") {
    drawStar4(ctx, 6, 6, 4, "#7c3aed", "#e879f9", "#ffffff", true);
  } else if (kind === "starCyan") {
    drawStar4(ctx, 6, 6, 3, "#0284c7", "#7dd3fc", "#ffffff", true);
  } else if (kind === "starCrimson") {
    drawStar4(ctx, 6, 6, 4, "#be123c", "#fb7185", "#fff1f2", true);
  } else if (kind === "cross") {
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(5, 3, 2, 6);
    ctx.fillRect(3, 5, 6, 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(5, 5, 2, 2);
  } else if (kind === "sparkElectric") {
    drawStar4(ctx, 6, 6, 4, "#7c3aed", "#f0abfc", "#ffffff", false);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(2, 2, 1, 1);
    ctx.fillRect(9, 3, 1, 1);
    ctx.fillRect(3, 9, 1, 1);
    ctx.fillRect(9, 9, 1, 1);
  } else if (kind === "bubble") {
    drawPixelCircle(ctx, 6, 6, 3, "#38bdf8", 1, 0);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(4, 4, 2, 2);
  } else if (kind === "frostCube") {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(3, 3, 6, 6);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(4, 4, 3, 3);
    addOutlineToCanvas(ctx, 12, 12, "#0c4a6e");
  } else {
    // Pixel smoke puff
    ctx.fillStyle = "#c4b5fd";
    ctx.fillRect(4, 3, 4, 6);
    ctx.fillRect(3, 4, 6, 4);
    ctx.fillStyle = "#ede9fe";
    ctx.fillRect(4, 4, 2, 2);
    addOutlineToCanvas(ctx, 12, 12, "#2e1f4d");
  }
  return toPixelTex(c);
}

/**
 * Crisp 128x128 Pixel-Art Frost Star Aura Ring (replaces smooth RingGeometry!)
 */
function buildPixelFrostAura() {
  const S = 128;
  const { c, ctx } = makePixelCanvas(S, S);
  const h = S / 2;
  drawPixelCircle(ctx, h, h, 56, "#38bdf8", 2, 2);
  drawPixelCircle(ctx, h, h, 50, "#bae6fd", 1, 0);
  drawPixelCircle(ctx, h, h, 42, "#a78bfa", 1, 3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    drawStar4(ctx, h + Math.cos(a) * 53, h + Math.sin(a) * 53, 5, "#0284c7", "#7dd3fc", "#ffffff", false);
  }
  return toPixelTex(c);
}

/**
 * Crisp 64x64 Pixel-Art Meteor Target Seal
 */
function buildPixelTargetSeal(hostile = false) {
  const S = 64;
  const { c, ctx } = makePixelCanvas(S, S);
  const h = S / 2;
  const c1 = hostile ? "#f43f5e" : "#f59e0b";
  const c2 = hostile ? "#fda4af" : "#fde047";
  drawPixelCircle(ctx, h, h, 28, c1, 2, 2);
  drawPixelCircle(ctx, h, h, 21, c2, 1, 0);
  drawPixelLine(ctx, h - 10, h, h + 10, h, c2);
  drawPixelLine(ctx, h, h - 10, h, h + 10, c2);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    drawStar4(ctx, h + Math.cos(a) * 26, h + Math.sin(a) * 26, 4, c1, c2, "#ffffff", false);
  }
  return toPixelTex(c);
}

/**
 * Crisp 128x128 Hero Personal Initial Ground Aura Ring (unique color & rune per hero!)
 */
function buildPixelHeroAura(outerCol, midCol, innerCol, starOuter, starMid) {
  const S = 128;
  const { c, ctx } = makePixelCanvas(S, S);
  const h = S / 2;
  drawPixelCircle(ctx, h, h, 54, outerCol, 2, 0);
  drawPixelCircle(ctx, h, h, 49, midCol, 1, 2);
  drawPixelCircle(ctx, h, h, 38, innerCol, 1, 3);
  // Subtle inscribed diamond rune
  for (let i = 0; i < 4; i++) {
    const a1 = (i / 4) * Math.PI * 2;
    const a2 = (((i + 1) % 4) / 4) * Math.PI * 2;
    drawPixelLine(ctx, h + Math.cos(a1) * 47, h + Math.sin(a1) * 47, h + Math.cos(a2) * 47, h + Math.sin(a2) * 47, innerCol);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    drawStar4(ctx, h + Math.cos(a) * 52, h + Math.sin(a) * 52, 5, starOuter, starMid, "#ffffff", false);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? starMid : midCol;
    ctx.fillRect(Math.round(h + Math.cos(a) * 43), Math.round(h + Math.sin(a) * 43), 2, 2);
  }
  return toPixelTex(c);
}

/**
 * Crisp 256x256 Pixel-Art Sanctuary Floor Astrolabe (themed per hero!)
 */
export function buildPixelAstrolabeTexture(theme = "jiqimao") {
  const palettes = {
    jiqimao: {
      outer: "#8b6eff",
      outerDash: "#c4b5fd",
      mid: "#f59e0b",
      inner: "#e879f9",
      starLine: "#fcd34d",
      s1a: "#f59e0b", s1b: "#fde047",
      s2a: "#8b5cf6", s2b: "#e879f9",
    },
    dafeiyu: {
      outer: "#0284c7",
      outerDash: "#7dd3fc",
      mid: "#38bdf8",
      inner: "#bae6fd",
      starLine: "#7dd3fc",
      s1a: "#0284c7", s1b: "#38bdf8",
      s2a: "#0ea5e9", s2b: "#bae6fd",
    },
    claude: {
      outer: "#ea580c",
      outerDash: "#fdba74",
      mid: "#f59e0b",
      inner: "#fde047",
      starLine: "#fb923c",
      s1a: "#ea580c", s1b: "#fb923c",
      s2a: "#d97706", s2b: "#fde047",
    },
  };
  const pal = palettes[theme] || palettes.jiqimao;
  const S = 256;
  const { c, ctx } = makePixelCanvas(S, S);
  const h = S / 2;
  drawPixelCircle(ctx, h, h, 118, pal.outer, 2, 0);
  drawPixelCircle(ctx, h, h, 112, pal.outerDash, 1, 2);
  drawPixelCircle(ctx, h, h, 96, pal.mid, 2, 0);
  drawPixelCircle(ctx, h, h, 60, pal.inner, 1, 2);

  // 8-point pixel celestial star
  for (let i = 0; i < 16; i++) {
    const a1 = (i / 16) * Math.PI * 2;
    const a2 = (((i + 1) % 16) / 16) * Math.PI * 2;
    const r1 = i % 2 === 0 ? 94 : 42;
    const r2 = (i + 1) % 2 === 0 ? 94 : 42;
    drawPixelLine(
      ctx,
      h + Math.cos(a1) * r1,
      h + Math.sin(a1) * r1,
      h + Math.cos(a2) * r2,
      h + Math.sin(a2) * r2,
      pal.starLine
    );
  }

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    drawStar4(
      ctx,
      h + Math.cos(a) * 105,
      h + Math.sin(a) * 105,
      5,
      i % 2 === 0 ? pal.s1a : pal.s2a,
      i % 2 === 0 ? pal.s1b : pal.s2b,
      "#fffbeb",
      false
    );
  }
  return toPixelTex(c);
}

export function createPixelVfxLibrary() {
  return {
    boltGold: buildPixelBolt("#f59e0b", "#fde047", "#fffbeb"),
    boltViolet: buildPixelBolt("#7c3aed", "#e879f9", "#ffffff"),
    boltOceanA: buildPixelBolt("#0284c7", "#38bdf8", "#e0f2fe"),
    boltOceanB: buildPixelBolt("#1d4ed8", "#7dd3fc", "#ffffff"),
    boltSunA: buildPixelBolt("#ea580c", "#fb923c", "#fff7ed"),
    boltSunB: buildPixelBolt("#d97706", "#fde047", "#fffbeb"),
    blade: buildPixelBlade(),
    bladeFrost: buildPixelFrostBlade(),
    enemyOrb: buildPixelEnemyOrb(),
    gemSmall: buildPixelGem("#075985", "#0284c7", "#7dd3fc"),
    gemMedium: buildPixelGem("#6b21a8", "#9333ea", "#d8b4fe"),
    gemLarge: buildPixelGem("#92400e", "#d97706", "#fcd34d"),
    particles: [
      buildPixelParticle("starGold"),      // 0
      buildPixelParticle("starViolet"),    // 1
      buildPixelParticle("starCyan"),      // 2
      buildPixelParticle("starCrimson"),   // 3
      buildPixelParticle("cross"),         // 4
      buildPixelParticle("puff"),          // 5
      buildPixelParticle("sparkElectric"), // 6
      buildPixelParticle("bubble"),        // 7
      buildPixelParticle("frostCube"),     // 8
    ],
    lightningArc: buildPixelLightningSheet("#7c3aed", "#e879f9", "#ffffff"),
    lightningStorm: buildPixelLightningSheet("#0284c7", "#fde047", "#ffffff"),
    sunBeam: buildPixelSunBeamSheet(),
    telegraphLine: buildPixelTelegraphLine(),
    shieldBadge: buildPixelShieldBadge(),
    alertBadge: buildPixelAlertBadge(),
    novaGold: buildPixelNovaSheet("#f59e0b", "#fde047", "#c084fc"),
    novaViolet: buildPixelNovaSheet("#7c3aed", "#c084fc", "#fde047"),
    novaOcean: buildPixelNovaSheet("#0284c7", "#38bdf8", "#bae6fd"),
    novaSunburst: buildPixelNovaSheet("#ea580c", "#fb923c", "#fde047"),
    novaCrimson: buildPixelNovaSheet("#e11d48", "#fb7185", "#fde047"),
    explosionPlayer: buildPixelExplosionSheet(false),
    explosionBoss: buildPixelExplosionSheet(true),
    heroAuraJiqimao: buildPixelHeroAura("#9333ea", "#e879f9", "#fde047", "#f59e0b", "#fde047"),
    heroAuraDafeiyu: buildPixelHeroAura("#0284c7", "#38bdf8", "#bae6fd", "#0ea5e9", "#e0f2fe"),
    heroAuraClaude: buildPixelHeroAura("#ea580c", "#fb923c", "#fde047", "#f59e0b", "#fffbeb"),
    frostAura: buildPixelFrostAura(),
    sealPlayer: buildPixelTargetSeal(false),
    sealBoss: buildPixelTargetSeal(true),
  };
}
