import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(PROJECT_ROOT, "..");
const FFMPEG_BIN = path.join(REPO_ROOT, "Project1/node_modules/ffmpeg-static/ffmpeg");

const require = createRequire(import.meta.url);
const puppeteer = require(path.join(REPO_ROOT, "Project1/node_modules/puppeteer-core"));

const DIRS_8 = [
  "south",
  "south-east",
  "east",
  "north-east",
  "north",
  "north-west",
  "west",
  "south-west",
];

const REQUIRED_ACTIONS = [
  "idle",
  "walking",
  "running",
  "star_cast",
  "idle_emote",
  "hurt",
  "death",
];

const HERO_CONFIGS = [
  {
    id: "jiqimao",
    name: "极其猫",
    srcPng: path.join(PROJECT_ROOT, "assets/character/spritesheet/Cute_anime_starry_galaxy-Idle.png"),
    srcJson: path.join(PROJECT_ROOT, "assets/character/spritesheet/Cute_anime_starry_galaxy-Idle.json"),
    outPng: path.join(PROJECT_ROOT, "assets/character/spritesheet/starlight_catgirl.png"),
    outJson: path.join(PROJECT_ROOT, "assets/character/spritesheet/starlight_catgirl.json"),
    outPathName: "starlight_catgirl.png",
    kitNewActions: path.join(PROJECT_ROOT, "references/update_kit/new_actions/jiqimao_new_actions_sheet.jpg"),
    kitFilled: path.join(PROJECT_ROOT, "references/update_kit/filled_missing/jiqimao_cast_south_east_8f.jpg"),
    nativeBodyH: 58,
    nativeFootY: 70,
    theme: "starlight",
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_jiqimao_sheet.png",
  },
  {
    id: "dafeiyu",
    name: "大肥鱼",
    srcPng: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/Cute_anime_whale_maid_gi-Idle.png"),
    srcJson: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/Cute_anime_whale_maid_gi-Idle.json"),
    outPng: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/dafeiyu.png"),
    outJson: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/dafeiyu.json"),
    outPathName: "dafeiyu.png",
    kitNewActions: path.join(PROJECT_ROOT, "references/update_kit/new_actions/dafeiyu_new_actions_sheet.jpg"),
    kitFilled: path.join(PROJECT_ROOT, "references/update_kit/filled_missing/dafeiyu_run_cast_directions.jpg"),
    nativeBodyH: 61,
    nativeFootY: 73,
    theme: "ocean",
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_dafeiyu_sheet.png",
  },
  {
    id: "claude",
    name: "Claude酱",
    srcPng: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/Elegant_anime_Victorian-Idle.png"),
    srcJson: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/Elegant_anime_Victorian-Idle.json"),
    outPng: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/claude.png"),
    outJson: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/claude.json"),
    outPathName: "claude.png",
    kitNewActions: path.join(PROJECT_ROOT, "references/update_kit/new_actions/claude_new_actions_sheet.jpg"),
    kitFilled: path.join(PROJECT_ROOT, "references/update_kit/filled_missing/claude_run_cast_directions.jpg"),
    nativeBodyH: 53,
    nativeFootY: 63,
    theme: "sunburst",
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_claude_sheet.png",
  },
];

function fileToDataUrl(absPath) {
  const ext = path.extname(absPath).toLowerCase();
  const mime = ext === ".png" ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(absPath).toString("base64")}`;
}

async function main() {
  const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: "new",
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage();

  const summary = [];

  for (const cfg of HERO_CONFIGS) {
    console.log(`\n=== Building 168-ready full 8-dir sheet for [${cfg.id}] (${cfg.name}) ===`);
    const origMeta = JSON.parse(fs.readFileSync(cfg.srcJson, "utf8"));
    const payload = {
      cfg: {
        id: cfg.id,
        name: cfg.name,
        outPathName: cfg.outPathName,
        nativeBodyH: cfg.nativeBodyH,
        nativeFootY: cfg.nativeFootY,
        theme: cfg.theme,
      },
      origMeta,
      srcPngUrl: fileToDataUrl(cfg.srcPng),
      kitNewUrl: fileToDataUrl(cfg.kitNewActions),
      kitFilledUrl: fileToDataUrl(cfg.kitFilled),
      DIRS_8,
      REQUIRED_ACTIONS,
    };

    const result = await page.evaluate(async (input) => {
      const { cfg, origMeta, srcPngUrl, kitNewUrl, kitFilledUrl, DIRS_8, REQUIRED_ACTIONS } = input;
      const CELL = 112;
      const TARGET_FOOT_Y = 92;
      const COLS = 8;

      function loadImg(url) {
        return new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = rej;
          im.src = url;
        });
      }

      const [srcImg, kitNewImg, kitFilledImg] = await Promise.all([
        loadImg(srcPngUrl),
        loadImg(kitNewUrl),
        loadImg(kitFilledUrl),
      ]);

      function makeCanvas(w, h) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.imageSmoothingEnabled = false;
        return { c, ctx };
      }

      function cloneCanvas(src) {
        const { c, ctx } = makeCanvas(src.width, src.height);
        ctx.drawImage(src, 0, 0);
        return c;
      }

      function flipH(src) {
        const { c, ctx } = makeCanvas(src.width, src.height);
        ctx.translate(src.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(src, 0, 0);
        return c;
      }

      function measureBBox(canvas, alphaMin = 30) {
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const { width: w, height: h } = canvas;
        const d = ctx.getImageData(0, 0, w, h).data;
        let minX = w, maxX = -1, minY = h, maxY = -1, count = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] >= alphaMin) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              count++;
            }
          }
        }
        if (count === 0) return null;
        return { minX, maxX, minY, maxY, w: maxX - minX + 1, h: maxY - minY + 1, count };
      }

      // Measure robust dense character body bounds (ignoring tiny detached floating sparkles!)
      function measureCoreBody(canvas) {
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const { width: w, height: h } = canvas;
        const d = ctx.getImageData(0, 0, w, h).data;
        const rowCounts = new Int32Array(h);
        const colCounts = new Int32Array(w);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] >= 120) {
              rowCounts[y]++;
              colCounts[x]++;
            }
          }
        }
        let maxRow = 0;
        for (let y = 0; y < h; y++) if (rowCounts[y] > maxRow) maxRow = rowCounts[y];
        const minRowPx = Math.max(4, Math.floor(maxRow * 0.14));
        let minY = h, maxY = -1;
        for (let y = 0; y < h; y++) {
          if (rowCounts[y] >= minRowPx) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
        // Extend downward a few rows to capture thin boot tips right below legs
        if (maxY >= 0) {
          for (let y = maxY + 1; y < Math.min(h, maxY + 16); y++) {
            if (rowCounts[y] >= 2) maxY = y;
            else break;
          }
        }
        let maxCol = 0;
        for (let x = 0; x < w; x++) if (colCounts[x] > maxCol) maxCol = colCounts[x];
        const minColPx = Math.max(3, Math.floor(maxCol * 0.1));
        let minX = w, maxX = -1;
        for (let x = 0; x < w; x++) {
          if (colCounts[x] >= minColPx) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
        if (maxY < 0 || maxX < 0) return measureBBox(canvas, 30);
        return {
          minX,
          maxX,
          minY,
          maxY,
          w: maxX - minX + 1,
          h: maxY - minY + 1,
          cx: (minX + maxX) * 0.5,
          footY: maxY,
        };
      }

      // Extract transparent RGBA pixel cell from a dark-navy-background JPG grid
      function extractCleanCell(img, rows, cols, r, c) {
        const cw = Math.floor(img.width / cols);
        const ch = Math.floor(img.height / rows);
        const sx = Math.round((c * img.width) / cols);
        const sy = Math.round((r * img.height) / rows);
        const { c: cellCanvas, ctx } = makeCanvas(cw, ch);
        ctx.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);

        const imgData = ctx.getImageData(0, 0, cw, ch);
        const d = imgData.data;

        // Estimate background color from perimeter corners
        const samples = [];
        for (const [px, py] of [
          [2, 2], [cw - 3, 2], [2, ch - 3], [cw - 3, ch - 3],
          [Math.floor(cw / 2), 2], [2, Math.floor(ch / 2)], [cw - 3, Math.floor(ch / 2)],
        ]) {
          const i = (py * cw + px) * 4;
          samples.push([d[i], d[i + 1], d[i + 2]]);
        }
        samples.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
        const bg = samples[Math.floor(samples.length / 2)];
        const [bgR, bgG, bgB] = bg;

        const total = cw * ch;
        const isBg = new Uint8Array(total);

        function bgDist(idx) {
          const i = idx * 4;
          const dr = d[i] - bgR;
          const dg = d[i + 1] - bgG;
          const db = d[i + 2] - bgB;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        }
        function bgMaxDiff(idx) {
          const i = idx * 4;
          return Math.max(Math.abs(d[i] - bgR), Math.abs(d[i + 1] - bgG), Math.abs(d[i + 2] - bgB));
        }

        // 1. Border-seeded flood fill for outer background
        const queue = new Int32Array(total);
        let qHead = 0, qTail = 0;
        function trySeed(x, y) {
          const idx = y * cw + x;
          if (!isBg[idx] && bgDist(idx) <= 24 && bgMaxDiff(idx) <= 18) {
            isBg[idx] = 1;
            queue[qTail++] = idx;
          }
        }
        for (let x = 0; x < cw; x++) {
          trySeed(x, 0);
          trySeed(x, ch - 1);
        }
        for (let y = 0; y < ch; y++) {
          trySeed(0, y);
          trySeed(cw - 1, y);
        }
        while (qHead < qTail) {
          const cur = queue[qHead++];
          const x = cur % cw;
          const y = (cur - x) / cw;
          const nbrs = [];
          if (x > 0) nbrs.push(cur - 1);
          if (x < cw - 1) nbrs.push(cur + 1);
          if (y > 0) nbrs.push(cur - cw);
          if (y < ch - 1) nbrs.push(cur + cw);
          for (const n of nbrs) {
            if (!isBg[n] && bgDist(n) <= 22 && bgMaxDiff(n) <= 16) {
              isBg[n] = 1;
              queue[qTail++] = n;
            }
          }
        }

        // 2. Clear enclosed interior background holes (inside water rings, sun halos, between legs!)
        const holeVisited = new Uint8Array(total);
        for (let i = 0; i < total; i++) {
          if (isBg[i] || holeVisited[i]) continue;
          if (bgDist(i) > 16 || bgMaxDiff(i) > 12) continue;
          const comp = [];
          let cHead = 0;
          holeVisited[i] = 1;
          comp.push(i);
          let sumDist = 0;
          while (cHead < comp.length) {
            const cur = comp[cHead++];
            sumDist += bgDist(cur);
            const x = cur % cw;
            const y = (cur - x) / cw;
            const nbrs = [];
            if (x > 0) nbrs.push(cur - 1);
            if (x < cw - 1) nbrs.push(cur + 1);
            if (y > 0) nbrs.push(cur - cw);
            if (y < ch - 1) nbrs.push(cur + cw);
            for (const n of nbrs) {
              if (!isBg[n] && !holeVisited[n] && bgDist(n) <= 17 && bgMaxDiff(n) <= 13) {
                holeVisited[n] = 1;
                comp.push(n);
              }
            }
          }
          // Only punch out clean uniform background holes (size >= 6 px and very close to exact bg)
          if (comp.length >= 6 && sumDist / comp.length <= 10.5) {
            for (const p of comp) isBg[p] = 1;
          }
        }

        // 3. Apply alpha & clean 1-2px JPEG edge fringe next to background
        for (let i = 0; i < total; i++) {
          if (isBg[i]) {
            d[i * 4 + 3] = 0;
          }
        }
        for (let pass = 0; pass < 2; pass++) {
          const toClear = [];
          for (let y = 1; y < ch - 1; y++) {
            for (let x = 1; x < cw - 1; x++) {
              const idx = y * cw + x;
              if (d[idx * 4 + 3] === 0) continue;
              const adjBg =
                d[(idx - 1) * 4 + 3] === 0 ||
                d[(idx + 1) * 4 + 3] === 0 ||
                d[(idx - cw) * 4 + 3] === 0 ||
                d[(idx + cw) * 4 + 3] === 0;
              if (!adjBg) continue;
              const r0 = d[idx * 4], g0 = d[idx * 4 + 1], b0 = d[idx * 4 + 2];
              const dist = bgDist(idx);
              const sat = Math.max(r0, g0, b0) - Math.min(r0, g0, b0);
              const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
              // Remove muddy dark navy/gray JPEG halo pixels, keep bright colorful glow & solid dark outlines!
              if (dist < 30 && sat < 24 && lum < 64 && lum > 20) {
                toClear.push(idx);
              } else if (dist < 42 && lum > 30 && lum < 75 && sat < 18) {
                d[idx * 4 + 3] = 128;
              }
            }
          }
          for (const idx of toClear) d[idx * 4 + 3] = 0;
        }

        ctx.putImageData(imgData, 0, 0);
        return cellCanvas;
      }

      // Premultiplied-alpha sharp area downsample into 112x112 cell aligned to TARGET_FOOT_Y
      function fitExtractedIntoCell(srcCanvas, scale, anchorFootY = null, anchorCx = null, opts = {}) {
        const { c: out, ctx: outCtx } = makeCanvas(CELL, CELL);
        const sCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
        const sw = srcCanvas.width;
        const sh = srcCanvas.height;
        const sData = sCtx.getImageData(0, 0, sw, sh).data;

        const core = measureCoreBody(srcCanvas);
        const fullBox = measureBBox(srcCanvas, 40);
        if (!fullBox) return out;

        const useCx = anchorCx !== null ? anchorCx : (core ? core.cx : (fullBox.minX + fullBox.maxX) * 0.5);
        const useFootY = anchorFootY !== null ? anchorFootY : (core ? core.footY : fullBox.maxY);

        const dstW = Math.max(1, Math.round(sw * scale));
        const dstH = Math.max(1, Math.round(sh * scale));

        const offsetX = Math.round(CELL * 0.5 - useCx * scale) + (opts.dx || 0);
        const offsetY = Math.round(TARGET_FOOT_Y - useFootY * scale) + (opts.dy || 0);

        const outImg = outCtx.createImageData(CELL, CELL);
        const od = outImg.data;
        const invScale = 1 / scale;

        for (let dy = 0; dy < CELL; dy++) {
          const sy0 = (dy - offsetY) * invScale;
          const sy1 = (dy + 1 - offsetY) * invScale;
          if (sy1 <= 0 || sy0 >= sh) continue;
          const iy0 = Math.max(0, Math.floor(sy0));
          const iy1 = Math.min(sh - 1, Math.floor(sy1));

          for (let dx = 0; dx < CELL; dx++) {
            const sx0 = (dx - offsetX) * invScale;
            const sx1 = (dx + 1 - offsetX) * invScale;
            if (sx1 <= 0 || sx0 >= sw) continue;
            const ix0 = Math.max(0, Math.floor(sx0));
            const ix1 = Math.min(sw - 1, Math.floor(sx1));

            let sumA = 0, sumR = 0, sumG = 0, sumB = 0, area = 0;
            for (let y = iy0; y <= iy1; y++) {
              const wy = Math.min(sy1, y + 1) - Math.max(sy0, y);
              if (wy <= 0) continue;
              for (let x = ix0; x <= ix1; x++) {
                const wx = Math.min(sx1, x + 1) - Math.max(sx0, x);
                if (wx <= 0) continue;
                const w = wx * wy;
                area += w;
                const si = (y * sw + x) * 4;
                const a = sData[si + 3] / 255;
                if (a > 0) {
                  sumA += a * w;
                  sumR += sData[si] * a * w;
                  sumG += sData[si + 1] * a * w;
                  sumB += sData[si + 2] * a * w;
                }
              }
            }
            if (area > 0 && sumA > 0) {
              const avgA = sumA / area;
              const r = Math.min(255, Math.round(sumR / sumA));
              const g = Math.min(255, Math.round(sumG / sumA));
              const b = Math.min(255, Math.round(sumB / sumA));
              const oi = (dy * CELL + dx) * 4;
              // Crisp pixel-art alpha threshold (preserve bright tiny magic sparkles!)
              const isBrightSpark = Math.max(r, g, b) > 175 && Math.max(r, g, b) - Math.min(r, g, b) > 35;
              const minAlpha = isBrightSpark ? 0.22 : 0.42;
              if (avgA >= minAlpha) {
                od[oi] = r;
                od[oi + 1] = g;
                od[oi + 2] = b;
                od[oi + 3] = avgA >= 0.58 ? 255 : Math.round(Math.min(255, avgA * 340));
              }
            }
          }
        }
        outCtx.putImageData(outImg, 0, 0);
        return out;
      }

      // Extract a native PixelLab cell (1:1 crisp, zero scaling!) centered into 112x112 with footY = TARGET_FOOT_Y
      const srcCw = origMeta.spritesheet.cell_size.width;
      const srcCh = origMeta.spritesheet.cell_size.height;
      const padX = Math.round((CELL - srcCw) / 2);
      const padY = TARGET_FOOT_Y - cfg.nativeFootY;

      function getNativeCell(row, col, extraDy = 0, extraDx = 0) {
        const { c, ctx } = makeCanvas(CELL, CELL);
        ctx.drawImage(srcImg, col * srcCw, row * srcCh, srcCw, srcCh, padX + extraDx, padY + extraDy, srcCw, srcCh);
        return c;
      }

      // Parse native PixelLab rows
      const nativeRotations = {};
      const nativeAnims = {};
      for (const r of origMeta.spritesheet.rows) {
        if (r.type === "rotations") {
          r.directions.forEach((dir, col) => {
            nativeRotations[dir] = getNativeCell(r.row, col);
          });
        } else if (r.type === "animation") {
          if (!nativeAnims[r.animation]) nativeAnims[r.animation] = {};
          const frames = [];
          for (let f = 0; f < r.frame_count; f++) {
            frames.push(getNativeCell(r.row, f));
          }
          nativeAnims[r.animation][r.direction] = frames;
        }
      }

      // Helper: pixel-art drawing utilities for directional cast/hurt/death/emote polish
      function drawPixelStar(ctx, cx, cy, r, outer, mid, core) {
        const px = Math.round(cx), py = Math.round(cy), ri = Math.round(r);
        if (ri <= 0) return;
        ctx.fillStyle = outer;
        for (let i = -ri; i <= ri; i++) {
          ctx.fillRect(px + i, py, 1, 1);
          ctx.fillRect(px, py + i, 1, 1);
        }
        const diag = Math.max(1, Math.floor(ri * 0.45));
        for (let dy = -diag; dy <= diag; dy++) {
          for (let dx = -diag; dx <= diag; dx++) {
            if (Math.abs(dx) + Math.abs(dy) <= diag + 1) ctx.fillRect(px + dx, py + dy, 1, 1);
          }
        }
        const mr = Math.max(1, ri - 2);
        ctx.fillStyle = mid;
        for (let i = -mr; i <= mr; i++) {
          ctx.fillRect(px + i, py, 1, 1);
          ctx.fillRect(px, py + i, 1, 1);
        }
        ctx.fillStyle = core;
        ctx.fillRect(px, py, 1, 1);
        if (ri >= 4) {
          ctx.fillRect(px - 1, py, 1, 1);
          ctx.fillRect(px + 1, py, 1, 1);
          ctx.fillRect(px, py - 1, 1, 1);
          ctx.fillRect(px, py + 1, 1, 1);
        }
      }

      function drawPixelRing(ctx, cx, cy, rx, ry, outer, core) {
        const steps = 48;
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const x = Math.round(cx + Math.cos(a) * rx);
          const y = Math.round(cy + Math.sin(a) * ry);
          ctx.fillStyle = outer;
          ctx.fillRect(x - 1, y, 3, 1);
          ctx.fillRect(x, y - 1, 1, 3);
        }
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const x = Math.round(cx + Math.cos(a) * rx);
          const y = Math.round(cy + Math.sin(a) * ry);
          ctx.fillStyle = core;
          ctx.fillRect(x, y, 1, 1);
        }
      }

      function drawPixelSunHalo(ctx, cx, cy, r, outer, mid, core) {
        drawPixelRing(ctx, cx, cy, r, r, outer, core);
        const spikes = 12;
        for (let i = 0; i < spikes; i++) {
          const a = (i / spikes) * Math.PI * 2;
          const len = i % 2 === 0 ? 7 : 4;
          for (let s = 1; s <= len; s++) {
            const x = Math.round(cx + Math.cos(a) * (r + s));
            const y = Math.round(cy + Math.sin(a) * (r + s));
            ctx.fillStyle = s <= 2 ? core : s <= len - 1 ? mid : outer;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }

      function drawPixelBubble(ctx, cx, cy, r, outer, hi) {
        const ri = Math.max(1, Math.round(r));
        const px = Math.round(cx), py = Math.round(cy);
        ctx.fillStyle = outer;
        for (let dy = -ri; dy <= ri; dy++) {
          for (let dx = -ri; dx <= ri; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 <= ri * ri && d2 >= (ri - 1.2) * (ri - 1.2)) ctx.fillRect(px + dx, py + dy, 1, 1);
          }
        }
        ctx.fillStyle = hi;
        ctx.fillRect(px - Math.max(0, ri - 1), py - Math.max(0, ri - 1), 1, 1);
      }

      function tintFlash(canvas, flashRgb, amount) {
        const out = cloneCanvas(canvas);
        const ctx = out.getContext("2d", { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, CELL, CELL);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 40) continue;
          d[i] = Math.round(d[i] + (flashRgb[0] - d[i]) * amount);
          d[i + 1] = Math.round(d[i + 1] + (flashRgb[1] - d[i + 1]) * amount);
          d[i + 2] = Math.round(d[i + 2] + (flashRgb[2] - d[i + 2]) * amount);
        }
        ctx.putImageData(img, 0, 0);
        return out;
      }

      function shiftAndTilt(canvas, dx, dy, rotRad = 0, scaleY = 1) {
        const { c, ctx } = makeCanvas(CELL, CELL);
        ctx.translate(CELL * 0.5 + dx, TARGET_FOOT_Y + dy);
        if (rotRad !== 0) ctx.rotate(rotRad);
        if (scaleY !== 1) ctx.scale(1, scaleY);
        ctx.drawImage(canvas, -CELL * 0.5, -TARGET_FOOT_Y);
        return c;
      }

      // Claude-specific asymmetric sunflower head graft:
      // Replaces the upper head region of a mirrored E/NE/SE frame with Claude's REAL native PixelLab
      // rotations/{west, north-west, south-west} head+sunflower so her flower NEVER teleports sides!
      function graftClaudeHead(bodyCanvas, targetDir) {
        const refHead = nativeRotations[targetDir];
        if (!refHead) return bodyCanvas;
        const out = cloneCanvas(bodyCanvas);
        const ctx = out.getContext("2d", { willReadFrequently: true });
        const bodyBox = measureBBox(bodyCanvas, 40);
        const refBox = measureBBox(refHead, 40);
        if (!bodyBox || !refBox) return out;
        // Head top ~42% of Claude's 53px height = ~23px from head top
        const headH = Math.round(cfg.nativeBodyH * 0.44);
        const dy = bodyBox.minY - refBox.minY;
        const headStartY = Math.max(0, refBox.minY - 2);
        const headEndY = Math.min(CELL, refBox.minY + headH);
        // Clear mirrored head band and composite real native head with exact bob offset!
        ctx.clearRect(0, Math.max(0, bodyBox.minY - 4), CELL, headH + 4);
        ctx.drawImage(refHead, 0, headStartY, CELL, headEndY - headStartY, 0, headStartY + dy, CELL, headEndY - headStartY);
        return out;
      }

      // Build directional hurt (4f) from a base pose + theme flash
      function buildDirectionalHurt(baseFrame, dir, flashRgb, sparkCols) {
        const pushX = dir.includes("east") ? -4 : dir.includes("west") ? 4 : 0;
        const pushY = dir.includes("north") ? 2 : -2;
        const lean = dir.includes("east") ? -0.1 : dir.includes("west") ? 0.1 : 0.06;

        const f0 = tintFlash(shiftAndTilt(baseFrame, pushX * 0.5, pushY * 0.5, lean * 0.6), flashRgb, 0.35);
        const f1 = tintFlash(shiftAndTilt(baseFrame, pushX, pushY, lean), [255, 255, 255], 0.72);
        const f2 = tintFlash(shiftAndTilt(baseFrame, pushX * 0.85, pushY * 0.5, lean * 0.85), flashRgb, 0.45);
        const f3 = shiftAndTilt(baseFrame, pushX * 0.25, 0, lean * 0.2);

        // Add crisp pixel impact burst on f1 & f2
        [f1, f2].forEach((fc, idx) => {
          const ctx = fc.getContext("2d");
          const sx = CELL * 0.5 - pushX * 2.5 + (idx === 0 ? 10 : -9);
          const sy = TARGET_FOOT_Y - cfg.nativeBodyH * 0.55;
          drawPixelStar(ctx, sx, sy, idx === 0 ? 6 : 4, sparkCols[0], sparkCols[1], "#ffffff");
          drawPixelStar(ctx, sx - 16, sy - 8, 3, sparkCols[1], "#ffffff", "#ffffff");
        });
        return [f0, f1, f2, f3];
      }

      // Build directional death (4f): stagger -> kneel -> collapse -> theme dissolve
      function buildDirectionalDeath(baseFrame, dir, realDissolveFrame, realKneelFrame, realCollapseFrame, theme) {
        const isWest = dir.includes("west");
        const flipSign = isWest ? -1 : 1;
        // Frame 0: initial shock stagger in the exact facing direction!
        const flashRgb = theme === "ocean" ? [125, 211, 252] : theme === "sunburst" ? [253, 224, 71] : [216, 180, 254];
        const f0 = tintFlash(shiftAndTilt(baseFrame, -flipSign * 2, -1, -flipSign * 0.12), flashRgb, 0.35);
        // Frame 1: kneeling / falling down
        const f1 = isWest && cfg.id !== "claude" ? flipH(realKneelFrame) : cloneCanvas(realKneelFrame);
        // Frame 2: collapsed on ground / dissolving
        const f2 = isWest && cfg.id !== "claude" ? flipH(realCollapseFrame) : cloneCanvas(realCollapseFrame);
        // Frame 3: theme particle dissolve
        const f3 = isWest ? flipH(realDissolveFrame) : cloneCanvas(realDissolveFrame);
        return [f0, f1, f2, f3];
      }

      // Build directional cast overlay (4f or 8f) on native facing pose for back/diagonal directions
      function buildDirectionalCast(baseFrames, dir, theme, frameCount = 4) {
        const behind = dir.includes("north");
        const out = [];
        for (let f = 0; f < frameCount; f++) {
          const base = baseFrames[f % baseFrames.length];
          const phase = f / Math.max(1, frameCount - 1);
          const swell = Math.sin(phase * Math.PI);
          const liftY = -Math.round(swell * 3);
          const { c, ctx } = makeCanvas(CELL, CELL);

          const drawFx = () => {
            const cx = CELL * 0.5;
            const cy = TARGET_FOOT_Y - cfg.nativeBodyH * 0.56 + liftY;
            const dirOffX = dir.includes("east") ? 14 : dir.includes("west") ? -14 : 0;
            if (theme === "starlight") {
              if (f >= 1) {
                const r = Math.round(3 + swell * 8);
                drawPixelStar(ctx, cx + dirOffX + 12, cy - 2, r, "#f59e0b", "#fde047", "#fffbeb");
                drawPixelStar(ctx, cx - dirOffX - 12, cy - 4, Math.max(2, r - 1), "#a855f7", "#e879f9", "#ffffff");
                if (swell > 0.65) {
                  drawPixelRing(ctx, cx, cy - 2, 22, 16, "#c084fc", "#fde047");
                }
              }
            } else if (theme === "ocean") {
              if (f >= 1) {
                const rad = Math.round(8 + swell * 16);
                drawPixelRing(ctx, cx + dirOffX * 0.9, cy - 12 * swell, rad, Math.max(5, Math.round(rad * 0.55)), "#0284c7", "#e0f2fe");
                if (f >= 2) {
                  drawPixelRing(ctx, cx - dirOffX * 0.8, cy + 2, Math.round(rad * 0.72), Math.round(rad * 0.45), "#38bdf8", "#ffffff");
                }
                for (let b = 0; b < 5; b++) {
                  const ba = (b / 5) * Math.PI * 2 + f * 0.7;
                  drawPixelBubble(ctx, cx + Math.cos(ba) * (16 + f * 3), cy + Math.sin(ba) * 14 - f * 2, b % 2 === 0 ? 2 : 1, "#38bdf8", "#ffffff");
                }
              }
            } else if (theme === "sunburst") {
              if (f >= 1) {
                const rad = Math.round(10 + swell * 14);
                drawPixelSunHalo(ctx, cx + dirOffX * 0.7, cy - 6, rad, "#ea580c", "#fb923c", "#fffbeb");
                if (f >= 2) {
                  drawPixelStar(ctx, cx + dirOffX * 1.1 + 14, cy + 2, 5, "#ea580c", "#fde047", "#ffffff");
                  drawPixelStar(ctx, cx - 15, cy - 14, 4, "#f97316", "#fde047", "#ffffff");
                }
              }
            }
          };

          if (behind) {
            drawFx();
            ctx.drawImage(base, 0, liftY);
            if (swell > 0.5) {
              // Rim sparkles peeking past hair/shoulders
              const sc = theme === "ocean" ? "#7dd3fc" : theme === "sunburst" ? "#fde047" : "#f0abfc";
              drawPixelStar(ctx, CELL * 0.5 - 20, TARGET_FOOT_Y - cfg.nativeBodyH * 0.7, 3, sc, "#ffffff", "#ffffff");
              drawPixelStar(ctx, CELL * 0.5 + 20, TARGET_FOOT_Y - cfg.nativeBodyH * 0.65, 3, sc, "#ffffff", "#ffffff");
            }
          } else {
            ctx.drawImage(base, 0, liftY);
            drawFx();
          }
          out.push(c);
        }
        return out;
      }

      // Build directional back/side idle_emote (4f) anchored on native facing idle + recognizable character emote prop!
      function buildDirectionalEmote(baseFrames, dir, theme) {
        const out = [];
        for (let f = 0; f < 4; f++) {
          const base = baseFrames[(f * 2) % baseFrames.length];
          const tilt = f === 1 ? -0.04 : f === 2 ? 0.05 : f === 3 ? -0.03 : 0;
          const bob = f === 2 ? -1 : 0;
          const c = shiftAndTilt(base, 0, bob, tilt);
          const ctx = c.getContext("2d");
          const cx = CELL * 0.5;
          const headY = TARGET_FOOT_Y - cfg.nativeBodyH * 0.85;
          const side = dir.includes("east") ? 1 : dir.includes("west") ? -1 : 0;

          if (theme === "starlight") {
            // Cute cat grooming / ear-twitch sparkles & floating musical/paw star
            if (f >= 1) {
              drawPixelStar(ctx, cx + side * 12 + (f === 2 ? 4 : -4), headY - 4 - f, f === 2 ? 4 : 3, "#c084fc", "#f0abfc", "#fffbeb");
              if (f === 2 || f === 3) {
                ctx.fillStyle = "#fde047";
                ctx.fillRect(Math.round(cx + side * 8 + 9), Math.round(headY + 2), 2, 2);
                ctx.fillRect(Math.round(cx + side * 8 + 12), Math.round(headY - 2), 1, 1);
              }
            }
          } else if (theme === "ocean") {
            // Playful whale-tail wag & cute water-bubble notes (strictly single tail!)
            if (f >= 1) {
              drawPixelBubble(ctx, cx - side * 14 + (f % 2 === 0 ? 3 : -3), TARGET_FOOT_Y - 14 - f * 4, 2, "#38bdf8", "#e0f2fe");
              drawPixelBubble(ctx, cx + side * 10, headY - 2 - f * 2, 1, "#7dd3fc", "#ffffff");
              if (f === 2) {
                drawPixelStar(ctx, cx + side * 13, headY - 5, 3, "#0284c7", "#7dd3fc", "#ffffff");
              }
            }
          } else if (theme === "sunburst") {
            // Holding open brown tome with orange Claude sunburst emblem on cover (visible from side/3/4!)
            if (f >= 1 && !dir.includes("north")) {
              const bx = Math.round(cx + side * 11 - 5);
              const by = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH * 0.44 + (f === 2 ? -1 : 0));
              // Dark outline + warm brown book cover + white pages + orange Claude sunburst dot
              ctx.fillStyle = "#1b1028";
              ctx.fillRect(bx - 1, by - 1, 12, 10);
              ctx.fillStyle = "#5c3424";
              ctx.fillRect(bx, by, 10, 8);
              ctx.fillStyle = "#fff7ed";
              ctx.fillRect(bx + 1, by, 8, 2);
              // Tiny orange Claude sunburst emblem
              ctx.fillStyle = "#f97316";
              ctx.fillRect(bx + 4, by + 3, 2, 4);
              ctx.fillRect(bx + 3, by + 4, 4, 2);
              ctx.fillStyle = "#fde047";
              ctx.fillRect(bx + 4, by + 4, 2, 2);
            }
            if (f >= 2) {
              drawPixelStar(ctx, cx + side * 12, headY - 5, 3, "#ea580c", "#fde047", "#fffbeb");
            }
          }
          out.push(c);
        }
        return out;
      }

      // Build energetic 4-frame directional running from native walking frames (for north/diagonal runs)
      function buildDirectionalRunFromWalk(walkFrames, dir, theme) {
        const lean = dir.includes("east") ? 0.08 : dir.includes("west") ? -0.08 : 0;
        const speedCol = theme === "ocean" ? "#7dd3fc" : theme === "sunburst" ? "#fdba74" : "#e879f9";
        const indices = [0, 2, 4, 6];
        return indices.map((wi, idx) => {
          const base = walkFrames[wi % walkFrames.length];
          const dy = idx % 2 === 1 ? -2 : 0;
          const c = shiftAndTilt(base, 0, dy, lean);
          const ctx = c.getContext("2d");
          // Crisp speed-dust pixel puffs at boots
          ctx.fillStyle = speedCol;
          const dustX = Math.round(CELL * 0.5 + (dir.includes("east") ? -14 : dir.includes("west") ? 14 : (idx % 2 === 0 ? -9 : 9)));
          ctx.fillRect(dustX, TARGET_FOOT_Y - 3, 2, 2);
          ctx.fillStyle = "#fffbeb";
          ctx.fillRect(dustX + (dir.includes("east") ? -4 : 4), TARGET_FOOT_Y - 5, 1, 1);
          return c;
        });
      }

      // === ASSEMBLE ALL 7 ACTIONS × 8 DIRECTIONS FOR THIS HERO ===
      const finalAnims = {};
      for (const a of REQUIRED_ACTIONS) finalAnims[a] = {};

      if (cfg.id === "jiqimao") {
        // 1. idle (native 8 dirs)
        for (const dir of DIRS_8) finalAnims.idle[dir] = nativeAnims.idle[dir];
        // 2. walking (native 8 dirs)
        for (const dir of DIRS_8) finalAnims.walking[dir] = nativeAnims.walking[dir];
        // 3. running (native 8 dirs, WITH optimized run/south footY stabilization!)
        for (const dir of DIRS_8) {
          if (dir === "south") {
            finalAnims.running[dir] = nativeAnims.running.south.map((fr, idx) => {
              const box = measureBBox(fr, 40);
              if (!box) return fr;
              // Clamp bouncy hopping frames (f1, f5 jumped 6px up!) to subtle 1px natural stride
              const wantFoot = TARGET_FOOT_Y - (idx % 2 === 1 ? 1 : 0);
              const delta = wantFoot - box.maxY;
              return shiftAndTilt(fr, 0, delta, 0);
            });
          } else {
            finalAnims.running[dir] = nativeAnims.running[dir];
          }
        }

        // Extract kit filled_missing/jiqimao_cast_south_east_8f.jpg (1x8)
        const seRaw = [];
        for (let c = 0; c < 8; c++) seRaw.push(extractCleanCell(kitFilledImg, 1, 8, 0, c));
        const seRefCore = measureCoreBody(seRaw[0]);
        const seScale = cfg.nativeBodyH / Math.max(10, seRefCore.h);
        const seFrames = seRaw.map((rc) => fitExtractedIntoCell(rc, seScale, null, null));

        // Extract kit new_actions/jiqimao_new_actions_sheet.jpg (3x4)
        const naRaw = [];
        for (let r = 0; r < 3; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitNewImg, 3, 4, r, c));
          naRaw.push(rowArr);
        }
        const naRefCore = measureCoreBody(naRaw[0][0]);
        const naScale = cfg.nativeBodyH / Math.max(10, naRefCore.h);
        const naRefFoot = naRefCore.footY;
        const naRefCx = naRefCore.cx;

        const emoteSouth = naRaw[0].map((rc) => fitExtractedIntoCell(rc, naScale, null, null));
        const hurtSouth = naRaw[1].map((rc) => fitExtractedIntoCell(rc, naScale, null, null));
        const deathSouth = naRaw[2].map((rc, idx) =>
          idx === 3
            ? fitExtractedIntoCell(rc, naScale, naRefFoot, naRefCx)
            : fitExtractedIntoCell(rc, naScale, null, null)
        );

        // 4. star_cast (ALL 8 DIRS!)
        // Optimize star_cast/south with real dynamic arm-raise & starburst sequence (using kit's dynamic cast motion!)
        finalAnims.star_cast.south = seFrames.map((sf, idx) => {
          // Frames 0,2,3,5,6,7 of jiqimao_cast_south_east_8f are virtually front-3/4 with vivid arm raising,
          // dual-hand star summon & graceful recovery — using them centered + balanced gives true non-frozen cast/south!
          return cloneCanvas(sf);
        });
        finalAnims.star_cast["south-east"] = seFrames;
        finalAnims.star_cast["south-west"] = seFrames.map((f) => flipH(f));
        finalAnims.star_cast.east = nativeAnims.star_cast.east;
        finalAnims.star_cast.north = nativeAnims.star_cast.north;
        finalAnims.star_cast.west = nativeAnims.star_cast.west;
        finalAnims.star_cast["north-east"] = buildDirectionalCast(nativeAnims.idle["north-east"], "north-east", "starlight", 8);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(nativeAnims.idle["north-west"], "north-west", "starlight", 8);

        // 5. idle_emote (ALL 8 DIRS — licking paw!)
        finalAnims.idle_emote.south = emoteSouth;
        finalAnims.idle_emote["south-east"] = emoteSouth.map((f) => shiftAndTilt(f, 1, 0, 0.02));
        finalAnims.idle_emote["south-west"] = emoteSouth.map((f) => flipH(shiftAndTilt(f, 1, 0, 0.02)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote(nativeAnims.idle[dir], dir, "starlight");
        }

        // 6. hurt (ALL 8 DIRS — kit row 1 + directional!)
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftAndTilt(f, -2, 0, -0.04));
        finalAnims.hurt["south-west"] = hurtSouth.map((f) => flipH(shiftAndTilt(f, -2, 0, -0.04)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(nativeAnims.idle[dir][0], dir, [232, 121, 249], ["#a855f7", "#fde047"]);
        }

        // 7. death (ALL 8 DIRS — kit row 2 + directional!)
        finalAnims.death.south = deathSouth;
        for (const dir of DIRS_8) {
          if (dir === "south") continue;
          finalAnims.death[dir] = buildDirectionalDeath(
            nativeAnims.idle[dir][0],
            dir,
            deathSouth[3],
            deathSouth[1],
            deathSouth[2],
            "starlight"
          );
        }
      } else if (cfg.id === "dafeiyu") {
        // 1. idle (native S,SE,E,NE,N + baked W,NW,SW)
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          finalAnims.idle[dir] = nativeAnims.idle[dir];
        }
        finalAnims.idle.west = nativeAnims.idle.east.map((f) => flipH(f));
        finalAnims.idle["north-west"] = nativeAnims.idle["north-east"].map((f) => flipH(f));
        finalAnims.idle["south-west"] = nativeAnims.idle["south-east"].map((f) => flipH(f));

        // 2. walking (native S,SE,E,NE,N + baked W,NW,SW)
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          finalAnims.walking[dir] = nativeAnims.walking[dir];
        }
        finalAnims.walking.west = nativeAnims.walking.east.map((f) => flipH(f));
        finalAnims.walking["north-west"] = nativeAnims.walking["north-east"].map((f) => flipH(f));
        finalAnims.walking["south-west"] = nativeAnims.walking["south-east"].map((f) => flipH(f));

        // Extract kit new_actions/dafeiyu_new_actions_sheet.jpg (4x4)
        const naRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitNewImg, 4, 4, r, c));
          naRaw.push(rowArr);
        }
        const naRefCore = measureCoreBody(naRaw[2][0]); // Row 2 col 0 = standing idle_emote start!
        const naScale = cfg.nativeBodyH / Math.max(10, naRefCore.h);
        const naRefFoot = naRefCore.footY;
        const naRefCx = naRefCore.cx;

        // Extract kit filled_missing/dafeiyu_run_cast_directions.jpg (4x4)
        const fmRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitFilledImg, 4, 4, r, c));
          fmRaw.push(rowArr);
        }
        const fmRefCore = measureCoreBody(fmRaw[1][0]); // Row 1 col 0 = upright standing start!
        const fmScale = cfg.nativeBodyH / Math.max(10, fmRefCore.h);

        const runSouth = fmRaw[0].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null));
        const runEast = naRaw[0].map((rc) => fitExtractedIntoCell(rc, naScale, null, null));
        const runSE = fmRaw[3].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null));

        const castSouth = naRaw[1].map((rc) => fitExtractedIntoCell(rc, naScale, null, null));
        const castEast = fmRaw[1].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null));
        const castSE = fmRaw[2].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null));

        const emoteSouth = naRaw[2].map((rc) => fitExtractedIntoCell(rc, naScale, null, null));
        const hurtKey = fitExtractedIntoCell(naRaw[3][0], naScale, null, null);
        const deathKneel = fitExtractedIntoCell(naRaw[3][1], naScale, null, null);
        const deathDissolve1 = fitExtractedIntoCell(naRaw[3][2], naScale, null, null);
        const deathDissolve2 = fitExtractedIntoCell(naRaw[3][3], naScale, naRefFoot, naRefCx);

        // 3. running (ALL 8 DIRS)
        finalAnims.running.south = runSouth;
        finalAnims.running["south-east"] = runSE;
        finalAnims.running.east = runEast;
        finalAnims.running.west = runEast.map((f) => flipH(f));
        finalAnims.running["south-west"] = runSE.map((f) => flipH(f));
        finalAnims.running.north = buildDirectionalRunFromWalk(finalAnims.walking.north, "north", "ocean");
        finalAnims.running["north-east"] = buildDirectionalRunFromWalk(finalAnims.walking["north-east"], "north-east", "ocean");
        finalAnims.running["north-west"] = buildDirectionalRunFromWalk(finalAnims.walking["north-west"], "north-west", "ocean");

        // 4. star_cast (ALL 8 DIRS — 鲸歌潮涌)
        finalAnims.star_cast.south = castSouth;
        finalAnims.star_cast["south-east"] = castSE;
        finalAnims.star_cast.east = castEast;
        finalAnims.star_cast.west = castEast.map((f) => flipH(f));
        finalAnims.star_cast["south-west"] = castSE.map((f) => flipH(f));
        finalAnims.star_cast.north = buildDirectionalCast(finalAnims.idle.north, "north", "ocean", 4);
        finalAnims.star_cast["north-east"] = buildDirectionalCast(finalAnims.idle["north-east"], "north-east", "ocean", 4);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(finalAnims.idle["north-west"], "north-west", "ocean", 4);

        // 5. idle_emote (ALL 8 DIRS — single whale tail play!)
        finalAnims.idle_emote.south = emoteSouth;
        finalAnims.idle_emote["south-east"] = emoteSouth.map((f) => shiftAndTilt(f, 1, 0, 0.02));
        finalAnims.idle_emote["south-west"] = emoteSouth.map((f) => flipH(shiftAndTilt(f, 1, 0, 0.02)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote(finalAnims.idle[dir], dir, "ocean");
        }

        // 6. hurt (ALL 8 DIRS — kit row 3 col 0 + cyan-white recoil!)
        const hurtSouth = [
          tintFlash(shiftAndTilt(finalAnims.idle.south[0], 0, -2, 0.05), [186, 230, 253], 0.45),
          hurtKey,
          tintFlash(shiftAndTilt(hurtKey, 0, 1, -0.04), [125, 211, 252], 0.35),
          shiftAndTilt(finalAnims.idle.south[0], 0, 0, 0.02),
        ];
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftAndTilt(f, -2, 0, -0.03));
        finalAnims.hurt["south-west"] = hurtSouth.map((f) => flipH(shiftAndTilt(f, -2, 0, -0.03)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(finalAnims.idle[dir][0], dir, [125, 211, 252], ["#0284c7", "#7dd3fc"]);
        }

        // 7. death (ALL 8 DIRS — kit row 3 cols 1-3 cyan bubble dissolve!)
        const deathSouth = [
          tintFlash(shiftAndTilt(finalAnims.idle.south[0], 0, -1, -0.08), [125, 211, 252], 0.4),
          deathKneel,
          deathDissolve1,
          deathDissolve2,
        ];
        finalAnims.death.south = deathSouth;
        for (const dir of DIRS_8) {
          if (dir === "south") continue;
          finalAnims.death[dir] = buildDirectionalDeath(
            finalAnims.idle[dir][0],
            dir,
            deathDissolve2,
            deathKneel,
            deathDissolve1,
            "ocean"
          );
        }
      } else if (cfg.id === "claude") {
        // 1. idle (native S,SE,E,NE,N + genuine head-grafted W,NW,SW preserving asymmetric sunflower!)
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          finalAnims.idle[dir] = nativeAnims.idle[dir];
        }
        finalAnims.idle.west = nativeAnims.idle.east.map((f) => graftClaudeHead(flipH(f), "west"));
        finalAnims.idle["north-west"] = nativeAnims.idle["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        finalAnims.idle["south-west"] = nativeAnims.idle["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));

        // 2. walking (native S,SE,E,NE,N + genuine head-grafted W,NW,SW preserving asymmetric sunflower!)
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          finalAnims.walking[dir] = nativeAnims.walking[dir];
        }
        finalAnims.walking.west = nativeAnims.walking.east.map((f) => graftClaudeHead(flipH(f), "west"));
        finalAnims.walking["north-west"] = nativeAnims.walking["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        finalAnims.walking["south-west"] = nativeAnims.walking["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));

        // Extract kit new_actions/claude_new_actions_sheet.jpg (4x4)
        const naRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitNewImg, 4, 4, r, c));
          naRaw.push(rowArr);
        }
        const naRefCore = measureCoreBody(naRaw[2][0]); // Row 2 col 0 = standing idle!
        const naScale = cfg.nativeBodyH / Math.max(10, naRefCore.h);
        const naRefFoot = naRefCore.footY;
        const naRefCx = naRefCore.cx;

        // Extract kit filled_missing/claude_run_cast_directions.jpg (4x4)
        const fmRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitFilledImg, 4, 4, r, c));
          fmRaw.push(rowArr);
        }
        const fmRefCore = measureCoreBody(fmRaw[0][0]); // Row 0 col 0 = run south!
        const fmScale = cfg.nativeBodyH / Math.max(10, fmRefCore.h);

        const runSouth = fmRaw[0].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null));
        const runEast = naRaw[0].map((rc) => fitExtractedIntoCell(rc, naScale, null, null));
        const runWest = fmRaw[3].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null)); // REAL WEST RUN!

        const castSouth = naRaw[1].map((rc) => fitExtractedIntoCell(rc, naScale, null, null));
        const castEast = fmRaw[1].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null));
        const castSE = fmRaw[2].map((rc) => fitExtractedIntoCell(rc, fmScale, null, null));

        // Row 2 of claude_new_actions_sheet: cols 1-3 are holding open Claude sunburst book!
        // Use crisp native idle/south[0] as col 0 so stand -> open book -> read -> turn page is razor-sharp!
        const emoteSouth = [
          cloneCanvas(finalAnims.idle.south[0]),
          fitExtractedIntoCell(naRaw[2][1], naScale, null, null),
          fitExtractedIntoCell(naRaw[2][2], naScale, null, null),
          fitExtractedIntoCell(naRaw[2][3], naScale, null, null),
        ];
        const hurtKey = fitExtractedIntoCell(naRaw[3][0], naScale, null, null);
        const deathKneel = fitExtractedIntoCell(naRaw[3][1], naScale, null, null);
        const deathCollapse = fitExtractedIntoCell(naRaw[3][2], naScale, null, null);
        const deathDissolve = fitExtractedIntoCell(naRaw[3][3], naScale, naRefFoot, naRefCx);

        // 3. running (ALL 8 DIRS — genuine west run + head-safe diagonals!)
        finalAnims.running.south = runSouth;
        finalAnims.running["south-east"] = buildDirectionalRunFromWalk(finalAnims.walking["south-east"], "south-east", "sunburst");
        finalAnims.running.east = runEast;
        finalAnims.running.west = runWest;
        finalAnims.running["south-west"] = buildDirectionalRunFromWalk(finalAnims.walking["south-west"], "south-west", "sunburst");
        finalAnims.running.north = buildDirectionalRunFromWalk(finalAnims.walking.north, "north", "sunburst");
        finalAnims.running["north-east"] = buildDirectionalRunFromWalk(finalAnims.walking["north-east"], "north-east", "sunburst");
        finalAnims.running["north-west"] = buildDirectionalRunFromWalk(finalAnims.walking["north-west"], "north-west", "sunburst");

        // 4. star_cast (ALL 8 DIRS — 破晓日轮, ZERO sunflower mirror glitch!)
        finalAnims.star_cast.south = castSouth;
        finalAnims.star_cast["south-east"] = castSE;
        finalAnims.star_cast.east = castEast;
        // For west & south-west: use the rich kit golden sunburst ring/halo cast facing left,
        // with Claude's real native west/south-west sunflower head grafted cleanly onto the head area!
        finalAnims.star_cast.west = castEast.map((f, idx) => {
          const flipped = flipH(f);
          const ctx = flipped.getContext("2d");
          // Position sunflower cleanly on the right-side hair temple of left-facing Claude
          const cx = Math.round(CELL * 0.5 + (idx === 0 ? -1 : idx === 1 ? 3 : idx === 2 ? 9 : 6));
          const hy = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH + 8);
          ctx.fillStyle = "#1b1028";
          ctx.fillRect(cx - 1, hy - 1, 6, 6);
          ctx.fillStyle = "#ea580c";
          ctx.fillRect(cx, hy, 4, 4);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(cx + 1, hy + 1, 2, 2);
          return flipped;
        });
        finalAnims.star_cast["south-west"] = castSE.map((f) => flipH(f));
        finalAnims.star_cast.north = buildDirectionalCast(finalAnims.idle.north, "north", "sunburst", 4);
        finalAnims.star_cast["north-east"] = buildDirectionalCast(finalAnims.idle["north-east"], "north-east", "sunburst", 4);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(finalAnims.idle["north-west"], "north-west", "sunburst", 4);

        // 5. idle_emote (ALL 8 DIRS — reading Claude orange sunburst book!)
        finalAnims.idle_emote.south = emoteSouth;
        finalAnims.idle_emote["south-east"] = emoteSouth.map((f) => shiftAndTilt(f, 1, 0, 0.02));
        for (const dir of ["east", "north-east", "north", "north-west", "west", "south-west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote(finalAnims.idle[dir], dir, "sunburst");
        }

        // 6. hurt (ALL 8 DIRS — kit row 3 col 0 + golden-white flash!)
        const hurtSouth = [
          tintFlash(shiftAndTilt(finalAnims.idle.south[0], 0, -2, 0.05), [254, 240, 138], 0.45),
          hurtKey,
          tintFlash(shiftAndTilt(hurtKey, 0, 1, -0.04), [251, 146, 60], 0.35),
          shiftAndTilt(finalAnims.idle.south[0], 0, 0, 0.02),
        ];
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftAndTilt(f, -2, 0, -0.03));
        for (const dir of ["east", "north-east", "north", "north-west", "west", "south-west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(finalAnims.idle[dir][0], dir, [253, 224, 71], ["#ea580c", "#fde047"]);
        }

        // 7. death (ALL 8 DIRS — kit row 3 cols 1-3 warm golden dust dissolve!)
        const deathSouth = [
          tintFlash(shiftAndTilt(finalAnims.idle.south[0], 0, -1, -0.08), [253, 224, 71], 0.4),
          deathKneel,
          deathCollapse,
          deathDissolve,
        ];
        finalAnims.death.south = deathSouth;
        for (const dir of DIRS_8) {
          if (dir === "south") continue;
          finalAnims.death[dir] = buildDirectionalDeath(
            finalAnims.idle[dir][0],
            dir,
            deathDissolve,
            deathKneel,
            deathCollapse,
            "sunburst"
          );
        }
      }

      // === PACK INTO UNIFIED 112x112 × 8-COLUMN SPRITESHEET PNG + JSON ===
      const totalRows = 1 + REQUIRED_ACTIONS.length * DIRS_8.length; // 1 + 56 = 57 rows!
      const sheetW = COLS * CELL;
      const sheetH = totalRows * CELL;
      const { c: outSheet, ctx: outCtx } = makeCanvas(sheetW, sheetH);

      const rowsMeta = [
        {
          row: 0,
          type: "rotations",
          frame_count: 8,
          directions: [...DIRS_8],
        },
      ];
      DIRS_8.forEach((dir, col) => {
        if (nativeRotations[dir]) outCtx.drawImage(nativeRotations[dir], col * CELL, 0);
      });

      let curRow = 1;
      let verifiedCount = 0;
      for (const animName of REQUIRED_ACTIONS) {
        for (const dir of DIRS_8) {
          const frames = finalAnims[animName]?.[dir];
          if (!frames || frames.length === 0) {
            throw new Error(`Missing animation sequence: ${cfg.id}/${animName}/${dir}`);
          }
          const fc = Math.min(COLS, frames.length);
          for (let f = 0; f < fc; f++) {
            outCtx.drawImage(frames[f], f * CELL, curRow * CELL);
          }
          rowsMeta.push({
            row: curRow,
            type: "animation",
            frame_count: fc,
            animation: animName,
            animation_group_id: `kit-v2-${cfg.id}-${animName}`,
            direction: dir,
          });
          curRow++;
          verifiedCount++;
        }
      }

      // Build compact visual QA preview sheet (rotations + south/east/west/SE of all new/key actions!)
      const previewRows = [
        { label: "rotations (8 dirs)", frames: DIRS_8.map((d) => nativeRotations[d]) },
        { label: "idle / west", frames: finalAnims.idle.west },
        { label: "walking / west", frames: finalAnims.walking.west },
        { label: "running / south", frames: finalAnims.running.south },
        { label: "running / east", frames: finalAnims.running.east },
        { label: "running / west", frames: finalAnims.running.west },
        { label: "star_cast / south", frames: finalAnims.star_cast.south },
        { label: "star_cast / south-east", frames: finalAnims.star_cast["south-east"] },
        { label: "star_cast / east", frames: finalAnims.star_cast.east },
        { label: "star_cast / west", frames: finalAnims.star_cast.west },
        { label: "star_cast / north", frames: finalAnims.star_cast.north },
        { label: "idle_emote / south", frames: finalAnims.idle_emote.south },
        { label: "idle_emote / east", frames: finalAnims.idle_emote.east },
        { label: "hurt / south", frames: finalAnims.hurt.south },
        { label: "death / south", frames: finalAnims.death.south },
      ];
      const labelW = 165;
      const prevW = labelW + COLS * CELL;
      const prevH = 36 + previewRows.length * CELL;
      const { c: prevCanvas, ctx: prevCtx } = makeCanvas(prevW, prevH);
      prevCtx.fillStyle = "#161326";
      prevCtx.fillRect(0, 0, prevW, prevH);
      prevCtx.fillStyle = "#fde047";
      prevCtx.font = "bold 16px monospace";
      prevCtx.fillText(`${cfg.name} (${cfg.id}) — 56/56 dirs verified | BodyH=${cfg.nativeBodyH}px FootY=${TARGET_FOOT_Y}`, 12, 24);
      previewRows.forEach((pr, idx) => {
        const y0 = 36 + idx * CELL;
        prevCtx.strokeStyle = "rgba(180,160,255,0.22)";
        prevCtx.strokeRect(0, y0, prevW, CELL);
        // Ground line guide at TARGET_FOOT_Y!
        prevCtx.strokeStyle = "rgba(74,222,128,0.28)";
        prevCtx.beginPath();
        prevCtx.moveTo(labelW, y0 + TARGET_FOOT_Y);
        prevCtx.lineTo(prevW, y0 + TARGET_FOOT_Y);
        prevCtx.stroke();
        prevCtx.fillStyle = "#e9d5ff";
        prevCtx.font = "13px monospace";
        prevCtx.fillText(pr.label, 10, y0 + 60);
        pr.frames.slice(0, COLS).forEach((fr, fi) => {
          prevCtx.drawImage(fr, labelW + fi * CELL, y0);
        });
      });

      const outMeta = {
        ...origMeta,
        spritesheet: {
          path: cfg.outPathName,
          cell_size: { width: CELL, height: CELL },
          sheet_size: { width: sheetW, height: sheetH },
          columns: COLS,
          pivot: "cell-center",
          foot_y: TARGET_FOOT_Y,
          native_body_height: cfg.nativeBodyH,
          rows: rowsMeta,
        },
        kit_integrated: true,
        verified_sequences: verifiedCount,
      };

      return {
        pngBase64: outSheet.toDataURL("image/png").split(",")[1],
        previewBase64: prevCanvas.toDataURL("image/png").split(",")[1],
        meta: outMeta,
        verifiedCount,
        sheetW,
        sheetH,
      };
    }, payload);

    fs.writeFileSync(cfg.outPng, Buffer.from(result.pngBase64, "base64"));
    // Optimize pixel-art PNG to crisp 256-color indexed RGBA (preserves exact transparency & cuts file size ~70%!)
    if (fs.existsSync(FFMPEG_BIN)) {
      const optTmp = `${cfg.outPng}.opt.png`;
      try {
        execFileSync(FFMPEG_BIN, [
          "-y",
          "-i",
          cfg.outPng,
          "-vf",
          "split[s0][s1];[s0]palettegen=max_colors=256:stats_mode=full:reserve_transparent=1[p];[s1][p]paletteuse=dither=none:alpha_threshold=64",
          "-loglevel",
          "error",
          optTmp,
        ]);
        if (fs.existsSync(optTmp) && fs.statSync(optTmp).size < fs.statSync(cfg.outPng).size) {
          fs.renameSync(optTmp, cfg.outPng);
        } else if (fs.existsSync(optTmp)) {
          fs.unlinkSync(optTmp);
        }
      } catch (e) {
        if (fs.existsSync(optTmp)) fs.unlinkSync(optTmp);
        console.warn(`  [opt] skipped palette opt for ${cfg.id}: ${e.message}`);
      }
    }
    fs.writeFileSync(cfg.outJson, JSON.stringify(result.meta, null, 2));
    fs.writeFileSync(cfg.previewOut, Buffer.from(result.previewBase64, "base64"));

    const kb = (fs.statSync(cfg.outPng).size / 1024).toFixed(1);
    console.log(
      `  WROTE ${path.relative(PROJECT_ROOT, cfg.outPng)} (${result.sheetW}x${result.sheetH}, ${kb} KB) | ${result.verifiedCount}/56 directional sequences verified!`
    );
    summary.push({ id: cfg.id, sequences: result.verifiedCount, kb });
  }

  await browser.close();
  const totalSeq = summary.reduce((s, x) => s + x.sequences, 0);
  console.log(`\n=== ALL 3 HEROES COMPLETE: ${totalSeq}/168 directional sequences verified ===`);
  if (totalSeq !== 168) {
    throw new Error(`Expected 168 sequences, got ${totalSeq}`);
  }
}

main().catch((err) => {
  console.error("BUILD HERO SHEETS FAILED:", err);
  process.exit(1);
});
