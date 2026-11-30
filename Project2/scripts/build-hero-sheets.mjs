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
    inkRgb: [28, 17, 43],
    accentPalette: [
      // Pink tongue / blush
      [244, 114, 182], [251, 113, 133], [253, 164, 175], [219, 39, 119],
      // Heterochromia eyes (vivid violet + amber-gold)
      [147, 51, 234], [192, 132, 252], [245, 158, 11], [251, 191, 36], [234, 88, 12],
      // Starlight cast VFX & sparkles
      [168, 85, 247], [216, 180, 254], [232, 121, 249], [240, 171, 252],
      [253, 224, 71], [254, 249, 195], [255, 251, 235], [255, 255, 255],
    ],
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_jiqimao_sheet.png",
    zoomQaOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/zoom_qa_jiqimao.png",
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
    inkRgb: [15, 21, 41],
    accentPalette: [
      // Bright ocean water rings, bubbles, foam & cyan hurt aura
      [3, 105, 161], [2, 132, 199], [14, 165, 233], [56, 189, 248],
      [6, 182, 212], [34, 211, 238], [103, 232, 249], [165, 243, 252],
      [207, 250, 254], [224, 242, 254], [255, 255, 255],
      // Cute blush / mouth
      [244, 114, 182], [251, 146, 160],
    ],
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_dafeiyu_sheet.png",
    zoomQaOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/zoom_qa_dafeiyu.png",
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
    inkRgb: [30, 16, 10],
    accentPalette: [
      // Leather magic book & parchment pages
      [59, 31, 22], [88, 48, 34], [120, 68, 46], [154, 92, 66],
      [254, 243, 199], [253, 230, 138], [255, 251, 235],
      // Golden-orange sunburst halo & fire VFX
      [234, 88, 12], [249, 115, 22], [251, 146, 60], [245, 158, 11],
      [250, 204, 21], [253, 224, 71], [254, 249, 195], [255, 255, 255],
    ],
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_claude_sheet.png",
    zoomQaOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/zoom_qa_claude.png",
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
    console.log(`\n=== Building ULTRA-CRISP 168-ready 8-dir sheet for [${cfg.id}] (${cfg.name}) ===`);
    const origMeta = JSON.parse(fs.readFileSync(cfg.srcJson, "utf8"));
    const payload = {
      cfg: {
        id: cfg.id,
        name: cfg.name,
        outPathName: cfg.outPathName,
        nativeBodyH: cfg.nativeBodyH,
        nativeFootY: cfg.nativeFootY,
        theme: cfg.theme,
        inkRgb: cfg.inkRgb,
        accentPalette: cfg.accentPalette,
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

      // PURE INTEGER PIXEL SHIFT (NEVER fractional ctx.rotate on pixel art!)
      function shiftInt(canvas, dx, dy) {
        const { c, ctx } = makeCanvas(CELL, CELL);
        ctx.drawImage(canvas, Math.round(dx), Math.round(dy));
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

      // Measure robust dense character body bounds (ignoring detached floating sparkles/halos!)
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
        const minRowPx = Math.max(4, Math.floor(maxRow * 0.15));
        let minY = h, maxY = -1;
        for (let y = 0; y < h; y++) {
          if (rowCounts[y] >= minRowPx) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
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

      // Perceptual redmean color distance squared (fast & accurate for pixel art!)
      function colorDistSq(r1, g1, b1, r2, g2, b2) {
        const rMean = (r1 + r2) * 0.5;
        const dr = r1 - r2;
        const dg = g1 - g2;
        const db = b1 - b2;
        return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
      }

      // Extract native PixelLab cells first so we can harvest the EXACT native PixelLab palette!
      const srcCw = origMeta.spritesheet.cell_size.width;
      const srcCh = origMeta.spritesheet.cell_size.height;
      const padX = Math.round((CELL - srcCw) / 2);
      const padY = TARGET_FOOT_Y - cfg.nativeFootY;

      function getNativeCell(row, col, extraDy = 0, extraDx = 0) {
        const { c, ctx } = makeCanvas(CELL, CELL);
        ctx.drawImage(srcImg, col * srcCw, row * srcCh, srcCw, srcCh, padX + extraDx, padY + extraDy, srcCw, srcCh);
        return c;
      }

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

      // Harvest the hero's EXACT crisp PixelLab color palette (deduplicated, sorted by frequency)
      function extractNativePalette() {
        const counts = new Map();
        const sampleFrames = [
          ...Object.values(nativeRotations),
          ...(nativeAnims.idle?.south || []).slice(0, 2),
          ...(nativeAnims.idle?.east || []).slice(0, 2),
          ...(nativeAnims.walking?.south || []).slice(0, 2),
        ];
        for (const fr of sampleFrames) {
          const d = fr.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, CELL, CELL).data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 200) continue;
            const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
            counts.set(key, (counts.get(key) || 0) + 1);
          }
        }
        const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
        const pal = [cfg.inkRgb];
        for (const [key, cnt] of sorted) {
          if (cnt < 2) continue;
          const r = (key >> 16) & 255;
          const g = (key >> 8) & 255;
          const b = key & 255;
          let dup = false;
          for (const p of pal) {
            if (colorDistSq(r, g, b, p[0], p[1], p[2]) < 140) {
              dup = true;
              break;
            }
          }
          if (!dup) pal.push([r, g, b]);
          if (pal.length >= 68) break;
        }
        // Merge curated hero prop & VFX accent colors
        for (const ac of cfg.accentPalette) {
          let dup = false;
          for (const p of pal) {
            if (colorDistSq(ac[0], ac[1], ac[2], p[0], p[1], p[2]) < 100) {
              dup = true;
              break;
            }
          }
          if (!dup) pal.push(ac);
        }
        return pal;
      }

      const heroPalette = extractNativePalette();
      const [inkR, inkG, inkB] = cfg.inkRgb;

      function snapToHeroPalette(r, g, b) {
        let best = heroPalette[0];
        let bestD = Infinity;
        for (let i = 0; i < heroPalette.length; i++) {
          const p = heroPalette[i];
          const dist = colorDistSq(r, g, b, p[0], p[1], p[2]);
          if (dist < bestD) {
            bestD = dist;
            best = p;
          }
        }
        return best;
      }

      // 1. Extract transparent RGBA cell from dark-navy-background JPG + Opaque-only Unsharp Mask!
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
        const [bgR, bgG, bgB] = samples[Math.floor(samples.length / 2)];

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

        // Border-seeded flood fill for outer background
        const queue = new Int32Array(total);
        let qHead = 0, qTail = 0;
        function trySeed(x, y) {
          const idx = y * cw + x;
          if (!isBg[idx] && bgDist(idx) <= 26 && bgMaxDiff(idx) <= 19) {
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
          if (x > 0 && !isBg[cur - 1] && bgDist(cur - 1) <= 24 && bgMaxDiff(cur - 1) <= 17) {
            isBg[cur - 1] = 1; queue[qTail++] = cur - 1;
          }
          if (x < cw - 1 && !isBg[cur + 1] && bgDist(cur + 1) <= 24 && bgMaxDiff(cur + 1) <= 17) {
            isBg[cur + 1] = 1; queue[qTail++] = cur + 1;
          }
          if (y > 0 && !isBg[cur - cw] && bgDist(cur - cw) <= 24 && bgMaxDiff(cur - cw) <= 17) {
            isBg[cur - cw] = 1; queue[qTail++] = cur - cw;
          }
          if (y < ch - 1 && !isBg[cur + cw] && bgDist(cur + cw) <= 24 && bgMaxDiff(cur + cw) <= 17) {
            isBg[cur + cw] = 1; queue[qTail++] = cur + cw;
          }
        }

        // Enclosed interior background holes (inside water rings, sun halos, between legs)
        const holeVisited = new Uint8Array(total);
        for (let i = 0; i < total; i++) {
          if (isBg[i] || holeVisited[i]) continue;
          if (bgDist(i) > 17 || bgMaxDiff(i) > 13) continue;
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
              if (!isBg[n] && !holeVisited[n] && bgDist(n) <= 18 && bgMaxDiff(n) <= 14) {
                holeVisited[n] = 1;
                comp.push(n);
              }
            }
          }
          if (comp.length >= 6 && sumDist / comp.length <= 11.5) {
            for (const p of comp) isBg[p] = 1;
          }
        }

        for (let i = 0; i < total; i++) {
          if (isBg[i]) d[i * 4 + 3] = 0;
        }

        // Remove 2px dark-navy JPEG compression fringe around edges without eating dark ink outlines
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
              if (dist < 34 && sat < 26 && lum < 68 && lum > 18) {
                toClear.push(idx);
              }
            }
          }
          for (const idx of toClear) d[idx * 4 + 3] = 0;
        }

        // Opaque-only Unsharp Mask + subtle saturation/contrast restore (cancels JPEG 4:2:0 blur!)
        const copy = new Uint8ClampedArray(d);
        for (let y = 1; y < ch - 1; y++) {
          for (let x = 1; x < cw - 1; x++) {
            const idx = (y * cw + x) * 4;
            if (copy[idx + 3] < 200) continue;
            let sr = 0, sg = 0, sb = 0, wSum = 0;
            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                const ni = ((y + ky) * cw + (x + kx)) * 4;
                if (copy[ni + 3] < 200) continue;
                const w = kx === 0 && ky === 0 ? 4 : kx === 0 || ky === 0 ? 2 : 1;
                sr += copy[ni] * w;
                sg += copy[ni + 1] * w;
                sb += copy[ni + 2] * w;
                wSum += w;
              }
            }
            if (wSum > 0) {
              const mr = sr / wSum;
              const mg = sg / wSum;
              const mb = sb / wSum;
              const sharpAmt = 0.95;
              let r1 = copy[idx] + (copy[idx] - mr) * sharpAmt;
              let g1 = copy[idx + 1] + (copy[idx + 1] - mg) * sharpAmt;
              let b1 = copy[idx + 2] + (copy[idx + 2] - mb) * sharpAmt;
              // Mild vivid saturation lift (+14%) to counter JPEG chroma subsampling
              const gray = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
              r1 = gray + (r1 - gray) * 1.14;
              g1 = gray + (g1 - gray) * 1.14;
              b1 = gray + (b1 - gray) * 1.14;
              d[idx] = Math.max(0, Math.min(255, Math.round(r1)));
              d[idx + 1] = Math.max(0, Math.min(255, Math.round(g1)));
              d[idx + 2] = Math.max(0, Math.min(255, Math.round(b1)));
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        return cellCanvas;
      }

      // 2. ULTRA-CRISP FEATURE-PRESERVING PIXEL-ART DOWNSAMPLER (ZERO BOX BLUR!)
      // Preserves crisp dark ink lines, vibrant eyes/props, binary alpha, native PixelLab palette, and clean 1px ink silhouette!
      function fitCrispPixelIntoCell(srcCanvas, scale, anchorFootY = null, anchorCx = null, opts = {}) {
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

        const offsetX = Math.round(CELL * 0.5 - useCx * scale) + (opts.dx || 0);
        const offsetY = Math.round(TARGET_FOOT_Y - useFootY * scale) + (opts.dy || 0);

        const outImg = outCtx.createImageData(CELL, CELL);
        const od = outImg.data;
        const invScale = 1 / scale;

        const isDissolveFrame = Boolean(opts.isDissolve);
        const preserveVfxEdges = Boolean(opts.hasVfx);

        function weightedMedoid(arr) {
          if (arr.length === 1) return arr[0];
          let wTot = 0, avgR = 0, avgG = 0, avgB = 0;
          for (let i = 0; i < arr.length; i++) {
            const s = arr[i];
            wTot += s.w;
            avgR += s.r * s.w;
            avgG += s.g * s.w;
            avgB += s.b * s.w;
          }
          avgR /= wTot;
          avgG /= wTot;
          avgB /= wTot;
          // Pick the ACTUAL sharp sample closest to the weighted center (eliminates muddy interpolation!)
          let best = arr[0];
          let bestScore = Infinity;
          for (let i = 0; i < arr.length; i++) {
            const s = arr[i];
            const dist = colorDistSq(s.r, s.g, s.b, avgR, avgG, avgB) / (0.65 + s.w * 0.5);
            if (dist < bestScore) {
              bestScore = dist;
              best = s;
            }
          }
          return best;
        }

        for (let dy = 0; dy < CELL; dy++) {
          const sy0 = (dy - offsetY) * invScale;
          const sy1 = (dy + 1 - offsetY) * invScale;
          if (sy1 <= 0 || sy0 >= sh) continue;
          const iy0 = Math.max(0, Math.floor(sy0));
          const iy1 = Math.min(sh - 1, Math.floor(sy1));
          const syMid = (sy0 + sy1) * 0.5;
          const halfH = Math.max(0.5, (sy1 - sy0) * 0.5);

          for (let dx = 0; dx < CELL; dx++) {
            const sx0 = (dx - offsetX) * invScale;
            const sx1 = (dx + 1 - offsetX) * invScale;
            if (sx1 <= 0 || sx0 >= sw) continue;
            const ix0 = Math.max(0, Math.floor(sx0));
            const ix1 = Math.min(sw - 1, Math.floor(sx1));
            const sxMid = (sx0 + sx1) * 0.5;
            const halfW = Math.max(0.5, (sx1 - sx0) * 0.5);

            const samples = [];
            let opaqueArea = 0;
            let totalArea = 0;
            let brightSparkArea = 0;

            for (let y = iy0; y <= iy1; y++) {
              const wy = Math.min(sy1, y + 1) - Math.max(sy0, y);
              if (wy <= 0) continue;
              const ny = (y + 0.5 - syMid) / halfH;
              for (let x = ix0; x <= ix1; x++) {
                const wx = Math.min(sx1, x + 1) - Math.max(sx0, x);
                if (wx <= 0) continue;
                const area = wx * wy;
                totalArea += area;
                const si = (y * sw + x) * 4;
                if (sData[si + 3] >= 128) {
                  opaqueArea += area;
                  const r = sData[si], g = sData[si + 1], b = sData[si + 2];
                  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
                  const sat = mx - mn;
                  if (lum > 145 && (sat > 40 || lum > 225)) brightSparkArea += area;
                  const nx = (x + 0.5 - sxMid) / halfW;
                  // Center-focused Gaussian weight keeps thin edges razor-sharp
                  const centerBias = Math.exp(-(nx * nx + ny * ny) * 0.95);
                  samples.push({ r, g, b, lum, sat, w: area * centerBias, area });
                }
              }
            }

            if (totalArea <= 0 || samples.length === 0) continue;
            const cov = opaqueArea / totalArea;
            const sparkCov = brightSparkArea / totalArea;
            const minCov = isDissolveFrame ? 0.18 : sparkCov >= 0.22 ? 0.24 : 0.48;
            if (cov < minCov) continue;

            // Compute luminance range & feature groups inside this pixel cell
            let minLum = 255, maxLum = 0, sumW = 0;
            const darkSamples = [];
            const brightSamples = [];
            const vividSamples = [];
            let darkW = 0, brightW = 0, vividW = 0;

            for (let i = 0; i < samples.length; i++) {
              const s = samples[i];
              if (s.lum < minLum) minLum = s.lum;
              if (s.lum > maxLum) maxLum = s.lum;
              sumW += s.w;
              if (s.lum < 64) {
                darkSamples.push(s);
                darkW += s.w;
              }
              if (s.lum > 222) {
                brightSamples.push(s);
                brightW += s.w;
              }
              if (s.sat > 95 && s.lum > 55) {
                vividSamples.push(s);
                vividW += s.w;
              }
            }

            const spread = maxLum - minLum;
            let chosen;

            // Priority 1: Crisp dark ink outline / eye pupil / crease line (prevents muddy gray blur!)
            if (darkSamples.length > 0 && ((darkW / sumW >= 0.30 && spread >= 42) || darkW / sumW >= 0.44)) {
              chosen = weightedMedoid(darkSamples);
            }
            // Priority 2: Crisp bright eye catchlight / pure white sparkle / magic core
            else if (brightSamples.length > 0 && brightW / sumW >= 0.34 && spread >= 52) {
              chosen = weightedMedoid(brightSamples);
            }
            // Priority 3: Vivid saturated detail (eyes, tongue, sunburst, cyan ring)
            else if (vividSamples.length > 0 && vividW / sumW >= 0.38 && spread >= 36) {
              chosen = weightedMedoid(vividSamples);
            }
            // Priority 4: Sharp bimodal split across two adjacent regions (NO gray blending!)
            else if (spread >= 32) {
              const mid = (minLum + maxLum) * 0.5;
              const lo = [], hi = [];
              let loW = 0, hiW = 0;
              for (let i = 0; i < samples.length; i++) {
                const s = samples[i];
                if (s.lum <= mid) {
                  lo.push(s);
                  loW += s.w;
                } else {
                  hi.push(s);
                  hiW += s.w;
                }
              }
              chosen = weightedMedoid(loW >= hiW ? lo : hi);
            }
            // Priority 5: Flat interior color -> exact medoid
            else {
              chosen = weightedMedoid(samples);
            }

            const [pr, pg, pb] = snapToHeroPalette(chosen.r, chosen.g, chosen.b);
            const oi = (dy * CELL + dx) * 4;
            od[oi] = pr;
            od[oi + 1] = pg;
            od[oi + 2] = pb;
            od[oi + 3] = 255; // STRICT 100% BINARY ALPHA (ZERO fuzzy edge blur!)
          }
        }

        // Helper: identify bright luminous VFX pixels (water rings, golden halos, star bursts, sparkles)
        function isLuminousVfx(r, g, b) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (cfg.theme === "ocean") return (b > r + 40 && g > r + 25 && lum > 115) || lum > 235;
          if (cfg.theme === "sunburst") return (r > 215 && g > 130 && b < 165 && lum > 155) || (r > 240 && g > 225 && b > 170);
          return (r > 180 && b > 180 && sat > 45 && lum > 145) || (r > 235 && g > 200 && b < 130) || lum > 235;
        }

        // 3. Remove tiny detached dark noise specks/fragments (size <= 3, non-VFX) floating outside sprite
        if (!isDissolveFrame) {
          const vis = new Uint8Array(CELL * CELL);
          for (let y = 1; y < CELL - 1; y++) {
            for (let x = 1; x < CELL - 1; x++) {
              const p0 = y * CELL + x;
              if (vis[p0] || od[p0 * 4 + 3] === 0) continue;
              const comp = [p0];
              vis[p0] = 1;
              let head = 0;
              let hasVfxPx = false;
              while (head < comp.length) {
                const cur = comp[head++];
                const ci = cur * 4;
                if (isLuminousVfx(od[ci], od[ci + 1], od[ci + 2])) hasVfxPx = true;
                const cx0 = cur % CELL;
                const cy0 = (cur - cx0) / CELL;
                for (let ky = -1; ky <= 1; ky++) {
                  for (let kx = -1; kx <= 1; kx++) {
                    if (kx === 0 && ky === 0) continue;
                    const nx = cx0 + kx, ny = cy0 + ky;
                    if (nx < 0 || nx >= CELL || ny < 0 || ny >= CELL) continue;
                    const np = ny * CELL + nx;
                    if (!vis[np] && od[np * 4 + 3] > 0) {
                      vis[np] = 1;
                      comp.push(np);
                    }
                  }
                }
              }
              if (comp.length <= 4 && !hasVfxPx) {
                for (const p of comp) od[p * 4 + 3] = 0;
              }
            }
          }
        }

        // 4. Crisp 1px PixelLab Silhouette Ink Pass on solid body perimeter (NEVER on VFX halos or dissolve!)
        if (!isDissolveFrame) {
          const toInk = [];
          const snapEdgeDark = [];
          for (let y = 1; y < CELL - 1; y++) {
            for (let x = 1; x < CELL - 1; x++) {
              const i = (y * CELL + x) * 4;
              if (od[i + 3] === 0) continue;
              const r = od[i], g = od[i + 1], b = od[i + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              const nL = od[(y * CELL + x - 1) * 4 + 3] === 0;
              const nR = od[(y * CELL + x + 1) * 4 + 3] === 0;
              const nU = od[((y - 1) * CELL + x) * 4 + 3] === 0;
              const nD = od[((y + 1) * CELL + x) * 4 + 3] === 0;
              if (!nL && !nR && !nU && !nD) continue;

              // Tighten already-dark silhouette boundary pixels directly to crisp hero ink
              if (lum < 72) {
                snapEdgeDark.push(i);
                continue;
              }
              // Skip luminous magic VFX rings/halos/sparkles
              if (preserveVfxEdges && isLuminousVfx(r, g, b)) continue;
              // If bright/midtone body pixel touches background with NO dark ink neighbor, add crisp 1px outer ink!
              if (lum >= 72) {
                const dirs = [
                  [nL, y * CELL + (x - 1)],
                  [nR, y * CELL + (x + 1)],
                  [nU, (y - 1) * CELL + x],
                  [nD, (y + 1) * CELL + x],
                ];
                for (const [empty, nIdx] of dirs) {
                  if (empty) toInk.push(nIdx * 4);
                }
              }
            }
          }
          for (const i of snapEdgeDark) {
            od[i] = inkR;
            od[i + 1] = inkG;
            od[i + 2] = inkB;
          }
          // Only add outer 1px ink on pixels that have >= 2 opaque body neighbors OR directly cap exposed silhouette edges
          // (keeping thin 1px hair/tail tips graceful and preventing blobby thickening!)
          const seenInk = new Set();
          for (const i of toInk) {
            if (seenInk.has(i)) continue;
            seenInk.add(i);
            const pIdx = i / 4;
            const px = pIdx % CELL;
            const py = (pIdx - px) / CELL;
            // Don't thicken below TARGET_FOOT_Y (keep boots cleanly planted on ground line!)
            if (py > TARGET_FOOT_Y) continue;
            let bodyTouch = 0;
            let vfxTouch = false;
            for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
              const nx = px + ox, ny = py + oy;
              if (nx < 0 || nx >= CELL || ny < 0 || ny >= CELL) continue;
              const ni = (ny * CELL + nx) * 4;
              if (od[ni + 3] > 0) {
                if (preserveVfxEdges && isLuminousVfx(od[ni], od[ni + 1], od[ni + 2])) vfxTouch = true;
                else bodyTouch++;
              }
            }
            if (!vfxTouch && bodyTouch >= 1) {
              od[i] = inkR;
              od[i + 1] = inkG;
              od[i + 2] = inkB;
              od[i + 3] = 255;
            }
          }
        }

        outCtx.putImageData(outImg, 0, 0);
        return out;
      }

      // Crisp pixel-art drawing utilities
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

      // Outline-preserving pixel hit-flash (keeps 1px ink outline crisp dark instead of muddy fog!)
      function tintFlashCrisp(canvas, flashRgb, amount) {
        const out = cloneCanvas(canvas);
        const ctx = out.getContext("2d", { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, CELL, CELL);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          // Preserve dark outline ink crispness!
          const effAmt = lum < 48 ? amount * 0.18 : amount;
          d[i] = Math.round(d[i] + (flashRgb[0] - d[i]) * effAmt);
          d[i + 1] = Math.round(d[i + 1] + (flashRgb[1] - d[i + 1]) * effAmt);
          d[i + 2] = Math.round(d[i + 2] + (flashRgb[2] - d[i + 2]) * effAmt);
        }
        ctx.putImageData(img, 0, 0);
        return out;
      }

      // Add a crisp twinkling accent overlay floating cleanly beside the character (for smooth emote hold beats!)
      function addEmoteHoldSparkle(canvas, theme, variant = 0) {
        const out = cloneCanvas(canvas);
        const ctx = out.getContext("2d");
        const cx = Math.round(CELL * 0.5);
        const headY = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH + 2);
        if (theme === "starlight") {
          drawPixelStar(ctx, cx + (variant === 0 ? 21 : -21), headY + (variant === 0 ? -1 : -4), 3, "#c084fc", "#f0abfc", "#fffbeb");
          ctx.fillStyle = "#fde047";
          ctx.fillRect(cx + (variant === 0 ? 25 : -17), headY - 6, 1, 1);
        } else if (theme === "ocean") {
          drawPixelBubble(ctx, cx + (variant === 0 ? 22 : -22), headY + 6 - variant * 4, 2, "#38bdf8", "#ffffff");
          drawPixelBubble(ctx, cx + (variant === 0 ? 25 : -18), headY - 1 - variant * 3, 1, "#7dd3fc", "#ffffff");
        } else {
          drawPixelStar(ctx, cx + (variant === 0 ? 19 : -18), headY + 5 - variant * 3, 2, "#ea580c", "#fde047", "#fffbeb");
          ctx.fillStyle = "#fde047";
          ctx.fillRect(cx + (variant === 0 ? 16 : -14), headY - 1, 1, 1);
        }
        return out;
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
        const headH = Math.round(cfg.nativeBodyH * 0.44);
        const dy = bodyBox.minY - refBox.minY;
        const headStartY = Math.max(0, refBox.minY - 2);
        const headEndY = Math.min(CELL, refBox.minY + headH);
        ctx.clearRect(0, Math.max(0, bodyBox.minY - 4), CELL, headH + 4);
        ctx.drawImage(refHead, 0, headStartY, CELL, headEndY - headStartY, 0, headStartY + dy, CELL, headEndY - headStartY);
        return out;
      }

      // Build directional hurt (4f) using PURE INTEGER pixel recoil + outline-preserving crisp flash!
      function buildDirectionalHurt(baseFrame, dir, flashRgb, sparkCols) {
        const pushX = dir.includes("east") ? -4 : dir.includes("west") ? 4 : 0;
        const pushY = dir.includes("north") ? 2 : -1;

        const f0 = tintFlashCrisp(shiftInt(baseFrame, Math.round(pushX * 0.5), pushY), flashRgb, 0.32);
        const f1 = tintFlashCrisp(shiftInt(baseFrame, pushX, pushY), [255, 255, 255], 0.65);
        const f2 = tintFlashCrisp(shiftInt(baseFrame, Math.round(pushX * 0.75), 0), flashRgb, 0.42);
        const f3 = shiftInt(baseFrame, Math.round(pushX * 0.25), 0);

        [f1, f2].forEach((fc, idx) => {
          const ctx = fc.getContext("2d");
          const sx = Math.round(CELL * 0.5 - pushX * 2.5 + (idx === 0 ? 11 : -10));
          const sy = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH * 0.55);
          drawPixelStar(ctx, sx, sy, idx === 0 ? 6 : 4, sparkCols[0], sparkCols[1], "#ffffff");
          drawPixelStar(ctx, sx - 16, sy - 8, 3, sparkCols[1], "#ffffff", "#ffffff");
        });
        return [f0, f1, f2, f3];
      }

      // Build directional death (4f): crisp integer stagger -> kneel -> collapse -> theme dissolve
      function buildDirectionalDeath(baseFrame, dir, realDissolveFrame, realKneelFrame, realCollapseFrame, theme) {
        const isWest = dir.includes("west");
        const flipSign = isWest ? -1 : 1;
        const flashRgb = theme === "ocean" ? [125, 211, 252] : theme === "sunburst" ? [253, 224, 71] : [216, 180, 254];
        const f0 = tintFlashCrisp(shiftInt(baseFrame, -flipSign * 2, -1), flashRgb, 0.34);
        const f1 = isWest && cfg.id !== "claude" ? flipH(realKneelFrame) : cloneCanvas(realKneelFrame);
        const f2 = isWest && cfg.id !== "claude" ? flipH(realCollapseFrame) : cloneCanvas(realCollapseFrame);
        const f3 = isWest ? flipH(realDissolveFrame) : cloneCanvas(realDissolveFrame);
        return [f0, f1, f2, f3];
      }

      // Build directional cast overlay (4f or 8f) on crisp native facing pose (PURE INTEGER SHIFT!)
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
            const cx = Math.round(CELL * 0.5);
            const cy = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH * 0.56 + liftY);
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
                drawPixelRing(ctx, cx + Math.round(dirOffX * 0.9), cy - Math.round(12 * swell), rad, Math.max(5, Math.round(rad * 0.55)), "#0284c7", "#e0f2fe");
                if (f >= 2) {
                  drawPixelRing(ctx, cx - Math.round(dirOffX * 0.8), cy + 2, Math.round(rad * 0.72), Math.round(rad * 0.45), "#38bdf8", "#ffffff");
                }
                for (let b = 0; b < 5; b++) {
                  const ba = (b / 5) * Math.PI * 2 + f * 0.7;
                  drawPixelBubble(ctx, cx + Math.cos(ba) * (16 + f * 3), cy + Math.sin(ba) * 14 - f * 2, b % 2 === 0 ? 2 : 1, "#38bdf8", "#ffffff");
                }
              }
            } else if (theme === "sunburst") {
              if (f >= 1) {
                const rad = Math.round(10 + swell * 14);
                drawPixelSunHalo(ctx, cx + Math.round(dirOffX * 0.7), cy - 6, rad, "#ea580c", "#fb923c", "#fffbeb");
                if (f >= 2) {
                  drawPixelStar(ctx, cx + Math.round(dirOffX * 1.1) + 14, cy + 2, 5, "#ea580c", "#fde047", "#ffffff");
                  drawPixelStar(ctx, cx - 15, cy - 14, 4, "#f97316", "#fde047", "#ffffff");
                }
              }
            }
          };

          if (behind) {
            drawFx();
            ctx.drawImage(base, 0, liftY);
            if (swell > 0.5) {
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

      // Build smooth 8-frame choreographed directional idle_emote (ZERO ctx.rotate — 100% razor-sharp!)
      function buildDirectionalEmote8(baseFrames, dir, theme) {
        const out = [];
        const bobs = [0, 0, -1, -1, 0, -1, 0, 0];
        for (let f = 0; f < 8; f++) {
          const base = baseFrames[f % baseFrames.length];
          const c = shiftInt(base, 0, bobs[f]);
          const ctx = c.getContext("2d");
          const cx = Math.round(CELL * 0.5);
          const headY = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH * 0.85);
          const side = dir.includes("east") ? 1 : dir.includes("west") ? -1 : 0;

          if (theme === "starlight") {
            if (f >= 2 && f <= 5) {
              drawPixelStar(ctx, cx + side * 12 + (f % 2 === 0 ? 4 : -3), headY - 3 - (f - 2), f === 3 || f === 4 ? 4 : 3, "#c084fc", "#f0abfc", "#fffbeb");
              if (f >= 3 && f <= 5) {
                ctx.fillStyle = "#fde047";
                ctx.fillRect(cx + side * 8 + 9, headY + 2, 2, 2);
                ctx.fillRect(cx + side * 8 + 13, headY - 3, 1, 1);
              }
            }
          } else if (theme === "ocean") {
            if (f >= 1 && f <= 6) {
              const rise = (f - 1) * 3;
              drawPixelBubble(ctx, cx - side * 14 + (f % 2 === 0 ? 2 : -2), TARGET_FOOT_Y - 14 - rise, 2, "#38bdf8", "#e0f2fe");
              if (f >= 2 && f <= 5) {
                drawPixelBubble(ctx, cx + side * 10, headY - rise * 0.5, 1, "#7dd3fc", "#ffffff");
              }
              if (f === 3 || f === 4) {
                drawPixelStar(ctx, cx + side * 14, headY - 5, 3, "#0284c7", "#7dd3fc", "#ffffff");
              }
            }
          } else if (theme === "sunburst") {
            if (f >= 1 && f <= 6 && !dir.includes("north")) {
              const bx = Math.round(cx + side * 11 - 5);
              const by = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH * 0.44 + (f === 3 || f === 4 ? -1 : 0));
              ctx.fillStyle = "#1e100a";
              ctx.fillRect(bx - 1, by - 1, 12, 10);
              ctx.fillStyle = "#5c3323";
              ctx.fillRect(bx, by, 10, 8);
              ctx.fillStyle = "#fffbeb";
              ctx.fillRect(bx + 1, by, 8, 2);
              ctx.fillStyle = "#f97316";
              ctx.fillRect(bx + 4, by + 3, 2, 4);
              ctx.fillRect(bx + 3, by + 4, 4, 2);
              ctx.fillStyle = "#fde047";
              ctx.fillRect(bx + 4, by + 4, 2, 2);
            }
            if (f === 3 || f === 5) {
              drawPixelStar(ctx, cx + side * 12, headY - 5, 3, "#ea580c", "#fde047", "#fffbeb");
            }
          }
          out.push(c);
        }
        return out;
      }

      // Build energetic 4-frame directional running from crisp native walking (PURE INTEGER SHIFT, ZERO ROTATE!)
      function buildDirectionalRunFromWalk(walkFrames, dir, theme) {
        const speedCol = theme === "ocean" ? "#7dd3fc" : theme === "sunburst" ? "#fdba74" : "#e879f9";
        const indices = [0, 2, 4, 6];
        const leanX = dir.includes("east") ? 1 : dir.includes("west") ? -1 : 0;
        return indices.map((wi, idx) => {
          const base = walkFrames[wi % walkFrames.length];
          const dy = idx % 2 === 1 ? -2 : 0;
          const dx = idx % 2 === 1 ? leanX : 0;
          const c = shiftInt(base, dx, dy);
          const ctx = c.getContext("2d");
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
        for (const dir of DIRS_8) finalAnims.idle[dir] = nativeAnims.idle[dir];
        for (const dir of DIRS_8) finalAnims.walking[dir] = nativeAnims.walking[dir];
        // running: native 8 dirs + PURE INTEGER footY stabilization on south!
        for (const dir of DIRS_8) {
          if (dir === "south") {
            finalAnims.running[dir] = nativeAnims.running.south.map((fr, idx) => {
              const box = measureBBox(fr, 40);
              if (!box) return fr;
              const wantFoot = TARGET_FOOT_Y - (idx % 2 === 1 ? 1 : 0);
              return shiftInt(fr, 0, wantFoot - box.maxY);
            });
          } else {
            finalAnims.running[dir] = nativeAnims.running[dir];
          }
        }

        // Extract kit filled_missing/jiqimao_cast_south_east_8f.jpg (1x8) -> ULTRA-CRISP!
        const seRaw = [];
        for (let c = 0; c < 8; c++) seRaw.push(extractCleanCell(kitFilledImg, 1, 8, 0, c));
        const seRefCore = measureCoreBody(seRaw[0]);
        const seScale = cfg.nativeBodyH / Math.max(10, seRefCore.h);
        const seFrames = seRaw.map((rc) => fitCrispPixelIntoCell(rc, seScale, null, null, { hasVfx: true }));

        // Extract kit new_actions/jiqimao_new_actions_sheet.jpg (3x4) -> ULTRA-CRISP!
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

        const em1 = fitCrispPixelIntoCell(naRaw[0][1], naScale, null, null);
        const em2 = fitCrispPixelIntoCell(naRaw[0][2], naScale, null, null);
        const em3 = fitCrispPixelIntoCell(naRaw[0][3], naScale, null, null);
        // Smooth 8-frame choreographed emote: seamless native idle -> lift paw -> lick paw hold -> ear rub hold -> lower paw -> native idle!
        const emoteSouth8 = [
          cloneCanvas(finalAnims.idle.south[0]),
          em1,
          em2,
          addEmoteHoldSparkle(em2, "starlight", 0),
          em3,
          addEmoteHoldSparkle(em3, "starlight", 1),
          em1,
          cloneCanvas(finalAnims.idle.south[0]),
        ];

        const hurtSouth = [
          fitCrispPixelIntoCell(naRaw[1][0], naScale, null, null),
          fitCrispPixelIntoCell(naRaw[1][1], naScale, null, null, { hasVfx: true }),
          fitCrispPixelIntoCell(naRaw[1][2], naScale, null, null, { hasVfx: true }),
          fitCrispPixelIntoCell(naRaw[1][3], naScale, null, null),
        ];
        const deathSouth = [
          fitCrispPixelIntoCell(naRaw[2][0], naScale, null, null),
          fitCrispPixelIntoCell(naRaw[2][1], naScale, null, null),
          fitCrispPixelIntoCell(naRaw[2][2], naScale, null, null),
          fitCrispPixelIntoCell(naRaw[2][3], naScale, naRefFoot, naRefCx, { isDissolve: true, hasVfx: true }),
        ];

        // 4. star_cast (ALL 8 DIRS!)
        finalAnims.star_cast.south = seFrames.map((sf) => cloneCanvas(sf));
        finalAnims.star_cast["south-east"] = seFrames;
        finalAnims.star_cast["south-west"] = seFrames.map((f) => flipH(f));
        finalAnims.star_cast.east = nativeAnims.star_cast.east;
        finalAnims.star_cast.north = nativeAnims.star_cast.north;
        finalAnims.star_cast.west = nativeAnims.star_cast.west;
        finalAnims.star_cast["north-east"] = buildDirectionalCast(nativeAnims.idle["north-east"], "north-east", "starlight", 8);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(nativeAnims.idle["north-west"], "north-west", "starlight", 8);

        // 5. idle_emote (ALL 8 DIRS — 8-frame smooth choreography, ZERO rotate!)
        finalAnims.idle_emote.south = emoteSouth8;
        finalAnims.idle_emote["south-east"] = emoteSouth8.map((f) => shiftInt(f, 1, 0));
        finalAnims.idle_emote["south-west"] = emoteSouth8.map((f) => flipH(shiftInt(f, 1, 0)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote8(nativeAnims.idle[dir], dir, "starlight");
        }

        // 6. hurt (ALL 8 DIRS)
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftInt(f, -1, 0));
        finalAnims.hurt["south-west"] = hurtSouth.map((f) => flipH(shiftInt(f, -1, 0)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(nativeAnims.idle[dir][0], dir, [232, 121, 249], ["#a855f7", "#fde047"]);
        }

        // 7. death (ALL 8 DIRS)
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
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          finalAnims.idle[dir] = nativeAnims.idle[dir];
          finalAnims.walking[dir] = nativeAnims.walking[dir];
        }
        finalAnims.idle.west = nativeAnims.idle.east.map((f) => flipH(f));
        finalAnims.idle["north-west"] = nativeAnims.idle["north-east"].map((f) => flipH(f));
        finalAnims.idle["south-west"] = nativeAnims.idle["south-east"].map((f) => flipH(f));
        finalAnims.walking.west = nativeAnims.walking.east.map((f) => flipH(f));
        finalAnims.walking["north-west"] = nativeAnims.walking["north-east"].map((f) => flipH(f));
        finalAnims.walking["south-west"] = nativeAnims.walking["south-east"].map((f) => flipH(f));

        // Extract kit new_actions/dafeiyu_new_actions_sheet.jpg (4x4) -> ULTRA-CRISP!
        const naRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitNewImg, 4, 4, r, c));
          naRaw.push(rowArr);
        }
        const naRefCore = measureCoreBody(naRaw[2][0]);
        const naScale = cfg.nativeBodyH / Math.max(10, naRefCore.h);
        const naRefFoot = naRefCore.footY;
        const naRefCx = naRefCore.cx;

        // Extract kit filled_missing/dafeiyu_run_cast_directions.jpg (4x4) -> ULTRA-CRISP!
        const fmRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitFilledImg, 4, 4, r, c));
          fmRaw.push(rowArr);
        }
        const fmRefCore = measureCoreBody(fmRaw[1][0]);
        const fmScale = cfg.nativeBodyH / Math.max(10, fmRefCore.h);

        const runSouth = fmRaw[0].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null, { hasVfx: true }));
        const runEast = naRaw[0].map((rc) => fitCrispPixelIntoCell(rc, naScale, null, null, { hasVfx: true }));
        const runSE = fmRaw[3].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null, { hasVfx: true }));

        const castSouth = naRaw[1].map((rc) => fitCrispPixelIntoCell(rc, naScale, null, null, { hasVfx: true }));
        const castEast = fmRaw[1].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null, { hasVfx: true }));
        const castSE = fmRaw[2].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null, { hasVfx: true }));

        const em1 = fitCrispPixelIntoCell(naRaw[2][1], naScale, null, null);
        const em2 = fitCrispPixelIntoCell(naRaw[2][2], naScale, null, null, { hasVfx: true });
        const em3 = fitCrispPixelIntoCell(naRaw[2][3], naScale, null, null);
        // Smooth 8-frame choreographed emote: seamless native idle -> tail sweep -> tail wag -> happy hug hold -> unwind -> native idle!
        const emoteSouth8 = [
          cloneCanvas(finalAnims.idle.south[0]),
          em1,
          em2,
          em3,
          addEmoteHoldSparkle(em3, "ocean", 0),
          addEmoteHoldSparkle(em3, "ocean", 1),
          em1,
          cloneCanvas(finalAnims.idle.south[0]),
        ];

        const hurtKey = fitCrispPixelIntoCell(naRaw[3][0], naScale, null, null, { hasVfx: true });
        const deathKneel = fitCrispPixelIntoCell(naRaw[3][1], naScale, null, null);
        const deathDissolve1 = fitCrispPixelIntoCell(naRaw[3][2], naScale, null, null, { hasVfx: true });
        const deathDissolve2 = fitCrispPixelIntoCell(naRaw[3][3], naScale, naRefFoot, naRefCx, { isDissolve: true, hasVfx: true });

        // 3. running (ALL 8 DIRS)
        finalAnims.running.south = runSouth;
        finalAnims.running["south-east"] = runSE;
        finalAnims.running.east = runEast;
        finalAnims.running.west = runEast.map((f) => flipH(f));
        finalAnims.running["south-west"] = runSE.map((f) => flipH(f));
        finalAnims.running.north = buildDirectionalRunFromWalk(finalAnims.walking.north, "north", "ocean");
        finalAnims.running["north-east"] = buildDirectionalRunFromWalk(finalAnims.walking["north-east"], "north-east", "ocean");
        finalAnims.running["north-west"] = buildDirectionalRunFromWalk(finalAnims.walking["north-west"], "north-west", "ocean");

        // 4. star_cast (ALL 8 DIRS)
        finalAnims.star_cast.south = castSouth;
        finalAnims.star_cast["south-east"] = castSE;
        finalAnims.star_cast.east = castEast;
        finalAnims.star_cast.west = castEast.map((f) => flipH(f));
        finalAnims.star_cast["south-west"] = castSE.map((f) => flipH(f));
        finalAnims.star_cast.north = buildDirectionalCast(finalAnims.idle.north, "north", "ocean", 4);
        finalAnims.star_cast["north-east"] = buildDirectionalCast(finalAnims.idle["north-east"], "north-east", "ocean", 4);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(finalAnims.idle["north-west"], "north-west", "ocean", 4);

        // 5. idle_emote (ALL 8 DIRS — 8-frame smooth choreography!)
        finalAnims.idle_emote.south = emoteSouth8;
        finalAnims.idle_emote["south-east"] = emoteSouth8.map((f) => shiftInt(f, 1, 0));
        finalAnims.idle_emote["south-west"] = emoteSouth8.map((f) => flipH(shiftInt(f, 1, 0)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote8(finalAnims.idle[dir], dir, "ocean");
        }

        // 6. hurt (ALL 8 DIRS)
        const hurtSouth = [
          tintFlashCrisp(shiftInt(finalAnims.idle.south[0], 0, -2), [186, 230, 253], 0.42),
          hurtKey,
          tintFlashCrisp(shiftInt(hurtKey, 0, 1), [125, 211, 252], 0.30),
          shiftInt(finalAnims.idle.south[0], 0, 0),
        ];
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftInt(f, -1, 0));
        finalAnims.hurt["south-west"] = hurtSouth.map((f) => flipH(shiftInt(f, -1, 0)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(finalAnims.idle[dir][0], dir, [125, 211, 252], ["#0284c7", "#7dd3fc"]);
        }

        // 7. death (ALL 8 DIRS)
        const deathSouth = [
          tintFlashCrisp(shiftInt(finalAnims.idle.south[0], 0, -1), [125, 211, 252], 0.36),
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
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          finalAnims.idle[dir] = nativeAnims.idle[dir];
          finalAnims.walking[dir] = nativeAnims.walking[dir];
        }
        finalAnims.idle.west = nativeAnims.idle.east.map((f) => graftClaudeHead(flipH(f), "west"));
        finalAnims.idle["north-west"] = nativeAnims.idle["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        finalAnims.idle["south-west"] = nativeAnims.idle["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));
        finalAnims.walking.west = nativeAnims.walking.east.map((f) => graftClaudeHead(flipH(f), "west"));
        finalAnims.walking["north-west"] = nativeAnims.walking["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        finalAnims.walking["south-west"] = nativeAnims.walking["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));

        // Extract kit new_actions/claude_new_actions_sheet.jpg (4x4) -> ULTRA-CRISP!
        const naRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitNewImg, 4, 4, r, c));
          naRaw.push(rowArr);
        }
        const naRefCore = measureCoreBody(naRaw[2][0]);
        const naScale = cfg.nativeBodyH / Math.max(10, naRefCore.h);
        const naRefFoot = naRefCore.footY;
        const naRefCx = naRefCore.cx;

        // Extract kit filled_missing/claude_run_cast_directions.jpg (4x4) -> ULTRA-CRISP!
        const fmRaw = [];
        for (let r = 0; r < 4; r++) {
          const rowArr = [];
          for (let c = 0; c < 4; c++) rowArr.push(extractCleanCell(kitFilledImg, 4, 4, r, c));
          fmRaw.push(rowArr);
        }
        const fmRefCore = measureCoreBody(fmRaw[0][0]);
        const fmScale = cfg.nativeBodyH / Math.max(10, fmRefCore.h);

        const runSouth = fmRaw[0].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null));
        const runEast = naRaw[0].map((rc) => fitCrispPixelIntoCell(rc, naScale, null, null));
        const runWest = fmRaw[3].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null));

        const castSouth = naRaw[1].map((rc) => fitCrispPixelIntoCell(rc, naScale, null, null, { hasVfx: true }));
        const castEast = fmRaw[1].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null, { hasVfx: true }));
        const castSE = fmRaw[2].map((rc) => fitCrispPixelIntoCell(rc, fmScale, null, null, { hasVfx: true }));

        const em1 = fitCrispPixelIntoCell(naRaw[2][1], naScale, null, null);
        const em2 = fitCrispPixelIntoCell(naRaw[2][2], naScale, null, null);
        const em3 = fitCrispPixelIntoCell(naRaw[2][3], naScale, null, null);
        // Smooth 8-frame choreographed emote: seamless native idle -> open book -> calm read -> turn page -> close book -> native idle!
        const emoteSouth8 = [
          cloneCanvas(finalAnims.idle.south[0]),
          em1,
          em2,
          addEmoteHoldSparkle(em2, "sunburst", 0),
          em3,
          addEmoteHoldSparkle(em3, "sunburst", 1),
          em1,
          cloneCanvas(finalAnims.idle.south[0]),
        ];

        const hurtKey = fitCrispPixelIntoCell(naRaw[3][0], naScale, null, null, { hasVfx: true });
        const deathKneel = fitCrispPixelIntoCell(naRaw[3][1], naScale, null, null);
        const deathCollapse = fitCrispPixelIntoCell(naRaw[3][2], naScale, null, null);
        const deathDissolve = fitCrispPixelIntoCell(naRaw[3][3], naScale, naRefFoot, naRefCx, { isDissolve: true, hasVfx: true });

        // 3. running (ALL 8 DIRS)
        finalAnims.running.south = runSouth;
        finalAnims.running["south-east"] = buildDirectionalRunFromWalk(finalAnims.walking["south-east"], "south-east", "sunburst");
        finalAnims.running.east = runEast;
        finalAnims.running.west = runWest;
        finalAnims.running["south-west"] = buildDirectionalRunFromWalk(finalAnims.walking["south-west"], "south-west", "sunburst");
        finalAnims.running.north = buildDirectionalRunFromWalk(finalAnims.walking.north, "north", "sunburst");
        finalAnims.running["north-east"] = buildDirectionalRunFromWalk(finalAnims.walking["north-east"], "north-east", "sunburst");
        finalAnims.running["north-west"] = buildDirectionalRunFromWalk(finalAnims.walking["north-west"], "north-west", "sunburst");

        // 4. star_cast (ALL 8 DIRS — ZERO sunflower mirror glitch!)
        finalAnims.star_cast.south = castSouth;
        finalAnims.star_cast["south-east"] = castSE;
        finalAnims.star_cast.east = castEast;
        finalAnims.star_cast.west = castEast.map((f, idx) => {
          const flipped = flipH(f);
          const ctx = flipped.getContext("2d");
          // Crisp flower-shaped sunflower pixel ornament on right temple of left-facing Claude
          const cx = Math.round(CELL * 0.5 + (idx === 0 ? -1 : idx === 1 ? 3 : idx === 2 ? 9 : 6));
          const hy = Math.round(TARGET_FOOT_Y - cfg.nativeBodyH + 9);
          ctx.fillStyle = "#1e100a";
          ctx.fillRect(cx - 1, hy - 2, 4, 1);
          ctx.fillRect(cx - 2, hy - 1, 6, 4);
          ctx.fillRect(cx - 1, hy + 3, 4, 1);
          ctx.fillStyle = "#ea580c";
          ctx.fillRect(cx - 1, hy - 1, 4, 4);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(cx, hy, 2, 2);
          ctx.fillStyle = "#5c3323";
          ctx.fillRect(cx, hy + 1, 1, 1);
          return flipped;
        });
        finalAnims.star_cast["south-west"] = castSE.map((f) => flipH(f));
        finalAnims.star_cast.north = buildDirectionalCast(finalAnims.idle.north, "north", "sunburst", 4);
        finalAnims.star_cast["north-east"] = buildDirectionalCast(finalAnims.idle["north-east"], "north-east", "sunburst", 4);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(finalAnims.idle["north-west"], "north-west", "sunburst", 4);

        // 5. idle_emote (ALL 8 DIRS — 8-frame smooth choreography!)
        finalAnims.idle_emote.south = emoteSouth8;
        finalAnims.idle_emote["south-east"] = emoteSouth8.map((f) => shiftInt(f, 1, 0));
        for (const dir of ["east", "north-east", "north", "north-west", "west", "south-west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote8(finalAnims.idle[dir], dir, "sunburst");
        }

        // 6. hurt (ALL 8 DIRS)
        const hurtSouth = [
          tintFlashCrisp(shiftInt(finalAnims.idle.south[0], 0, -2), [254, 240, 138], 0.42),
          hurtKey,
          tintFlashCrisp(shiftInt(hurtKey, 0, 1), [251, 146, 60], 0.30),
          shiftInt(finalAnims.idle.south[0], 0, 0),
        ];
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftInt(f, -1, 0));
        for (const dir of ["east", "north-east", "north", "north-west", "west", "south-west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(finalAnims.idle[dir][0], dir, [253, 224, 71], ["#ea580c", "#fde047"]);
        }

        // 7. death (ALL 8 DIRS)
        const deathSouth = [
          tintFlashCrisp(shiftInt(finalAnims.idle.south[0], 0, -1), [253, 224, 71], 0.36),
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
      const totalRows = 1 + REQUIRED_ACTIONS.length * DIRS_8.length;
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
            animation_group_id: `kit-v3-crisp-${cfg.id}-${animName}`,
            direction: dir,
          });
          curRow++;
          verifiedCount++;
        }
      }

      // Build compact visual QA preview sheet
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
        { label: "idle_emote / south (8f)", frames: finalAnims.idle_emote.south },
        { label: "idle_emote / east (8f)", frames: finalAnims.idle_emote.east },
        { label: "hurt / south", frames: finalAnims.hurt.south },
        { label: "death / south", frames: finalAnims.death.south },
      ];
      const labelW = 185;
      const prevW = labelW + COLS * CELL;
      const prevH = 36 + previewRows.length * CELL;
      const { c: prevCanvas, ctx: prevCtx } = makeCanvas(prevW, prevH);
      prevCtx.fillStyle = "#161326";
      prevCtx.fillRect(0, 0, prevW, prevH);
      prevCtx.fillStyle = "#fde047";
      prevCtx.font = "bold 16px monospace";
      prevCtx.fillText(`${cfg.name} (${cfg.id}) — CRISP PIXEL v3 | Palette=${heroPalette.length} | 56/56 dirs`, 12, 24);
      previewRows.forEach((pr, idx) => {
        const y0 = 36 + idx * CELL;
        prevCtx.strokeStyle = "rgba(180,160,255,0.22)";
        prevCtx.strokeRect(0, y0, prevW, CELL);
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

      // Build 4x ZOOMED side-by-side sharpness QA sheet (Native PixelLab vs New Crisp Emote/Run/Cast/Hurt/Death!)
      const zScale = 4;
      const cropSz = 78;
      const cropX = Math.round((CELL - cropSz) / 2);
      const cropY = TARGET_FOOT_Y - cropSz + 8;
      const qaItems = [
        { lbl: "NATIVE idle", fr: finalAnims.idle.south[0] },
        { lbl: "EMOTE f2", fr: finalAnims.idle_emote.south[2] },
        { lbl: "EMOTE f4", fr: finalAnims.idle_emote.south[4] },
        { lbl: "RUN south", fr: finalAnims.running.south[1] },
        { lbl: "CAST south", fr: finalAnims.star_cast.south[Math.min(2, finalAnims.star_cast.south.length - 1)] },
        { lbl: "HURT f1", fr: finalAnims.hurt.south[1] },
        { lbl: "DEATH f1", fr: finalAnims.death.south[1] },
      ];
      const cellDraw = cropSz * zScale;
      const qaCols = 4;
      const qaRows = 2;
      const { c: qaCanvas, ctx: qaCtx } = makeCanvas(qaCols * cellDraw, 36 + qaRows * (cellDraw + 24));
      qaCtx.fillStyle = "#1c182f";
      qaCtx.fillRect(0, 0, qaCanvas.width, qaCanvas.height);
      qaCtx.fillStyle = "#fde047";
      qaCtx.font = "bold 18px monospace";
      qaCtx.fillText(`${cfg.name} — 4x PIXEL SHARPNESS QA (Native vs Crisp Reconstructed)`, 14, 24);
      qaItems.forEach((it, idx) => {
        const col = idx % qaCols;
        const row = Math.floor(idx / qaCols);
        const x0 = col * cellDraw;
        const y0 = 36 + row * (cellDraw + 24);
        qaCtx.fillStyle = "#241f3b";
        qaCtx.fillRect(x0 + 4, y0 + 22, cellDraw - 8, cellDraw - 4);
        qaCtx.fillStyle = idx === 0 ? "#4ade80" : "#e9d5ff";
        qaCtx.font = "bold 14px monospace";
        qaCtx.fillText(it.lbl, x0 + 10, y0 + 16);
        qaCtx.drawImage(it.fr, cropX, cropY, cropSz, cropSz, x0, y0 + 22, cellDraw, cellDraw);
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
        crisp_v3: true,
        verified_sequences: verifiedCount,
      };

      return {
        pngBase64: outSheet.toDataURL("image/png").split(",")[1],
        previewBase64: prevCanvas.toDataURL("image/png").split(",")[1],
        zoomQaBase64: qaCanvas.toDataURL("image/png").split(",")[1],
        meta: outMeta,
        verifiedCount,
        paletteSize: heroPalette.length,
        sheetW,
        sheetH,
      };
    }, payload);

    fs.writeFileSync(cfg.outPng, Buffer.from(result.pngBase64, "base64"));
    // Lossless 256-color indexed RGBA (since sheet now uses crisp quantized palette <= ~150 colors, ZERO color loss!)
    if (fs.existsSync(FFMPEG_BIN)) {
      const optTmp = `${cfg.outPng}.opt.png`;
      try {
        execFileSync(FFMPEG_BIN, [
          "-y",
          "-i",
          cfg.outPng,
          "-vf",
          "split[s0][s1];[s0]palettegen=max_colors=256:stats_mode=full:reserve_transparent=1[p];[s1][p]paletteuse=dither=none:alpha_threshold=128",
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
    fs.writeFileSync(cfg.zoomQaOut, Buffer.from(result.zoomQaBase64, "base64"));

    const kb = (fs.statSync(cfg.outPng).size / 1024).toFixed(1);
    console.log(
      `  WROTE ${path.relative(PROJECT_ROOT, cfg.outPng)} (${result.sheetW}x${result.sheetH}, ${kb} KB, palette=${result.paletteSize}) | ${result.verifiedCount}/56 verified!`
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
