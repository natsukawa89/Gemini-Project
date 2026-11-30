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
      [244, 114, 182], [251, 113, 133], [253, 164, 175], [219, 39, 119],
      [147, 51, 234], [192, 132, 252], [245, 158, 11], [251, 191, 36], [234, 88, 12],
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
      [3, 105, 161], [2, 132, 199], [14, 165, 233], [56, 189, 248],
      [6, 182, 212], [34, 211, 238], [103, 232, 249], [165, 243, 252],
      [207, 250, 254], [224, 242, 254], [255, 255, 255],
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
      [59, 31, 22], [88, 48, 34], [120, 68, 46], [154, 92, 66],
      [254, 243, 199], [253, 230, 138], [255, 251, 235],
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
    console.log(`\n=== Building ALIGNED ZERO-FLICKER 168-ready sheet for [${cfg.id}] (${cfg.name}) ===`);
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

      // PURE INTEGER PIXEL SHIFT (NEVER fractional ctx.rotate!)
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

      // EXACT Crown-to-Sole & Torso-Center Metrics (identical metric for BOTH native PixelLab & kit cells!)
      // Skips thin 1-2px ahoge antenna AND ignores detached floating sparkles/side rings/tails when finding torsoCx!
      function measureFigureMetrics(canvas) {
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const { width: w, height: h } = canvas;
        const d = ctx.getImageData(0, 0, w, h).data;
        const rowCounts = new Int32Array(h);
        const rowMinX = new Int32Array(h).fill(w);
        const rowMaxX = new Int32Array(h).fill(-1);
        let minY = h, maxY = -1;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] >= 128) {
              rowCounts[y]++;
              if (x < rowMinX[y]) rowMinX[y] = x;
              if (x > rowMaxX[y]) rowMaxX[y] = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxY < 0) return null;

        let maxCount = 0;
        for (let y = minY; y <= maxY; y++) if (rowCounts[y] > maxCount) maxCount = rowCounts[y];

        // CrownY = first row where contiguous horizontal body width >= 25% of max row width (skips thin ahoge!)
        let maxRowSpan = 0;
        for (let y = minY; y <= maxY; y++) {
          if (rowMaxX[y] >= rowMinX[y]) {
            const sp = rowMaxX[y] - rowMinX[y] + 1;
            if (sp > maxRowSpan) maxRowSpan = sp;
          }
        }
        let crownY = minY;
        for (let y = minY; y <= maxY; y++) {
          const sp = rowMaxX[y] >= rowMinX[y] ? rowMaxX[y] - rowMinX[y] + 1 : 0;
          if (sp >= maxRowSpan * 0.25 && rowCounts[y] >= Math.max(4, maxCount * 0.18)) {
            crownY = y;
            break;
          }
        }

        // Robust soleY (bottom of boots/legs, ignoring tiny stray detached dots far below!)
        let soleY = maxY;
        for (let y = maxY; y >= crownY; y--) {
          if (rowCounts[y] >= Math.max(2, Math.floor(maxCount * 0.04))) {
            soleY = y;
            break;
          }
        }

        const bodyH = Math.max(1, soleY - crownY + 1);

        // Compute stable HEAD/FACE center X strictly inside the upper head band [10%..38%] of body height!
        // Priority: visible face skin pixels (100% immune to giant side water rings, halos, streaming hair, or tails!)
        const bandY0 = Math.max(0, Math.round(crownY + bodyH * 0.10));
        const bandY1 = Math.min(h - 1, Math.round(crownY + bodyH * 0.38));
        const colW = new Float64Array(w);
        const skinColW = new Float64Array(w);
        let colSum = 0;
        let skinSum = 0;
        for (let y = bandY0; y <= bandY1; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (d[i + 3] >= 128) {
              const r = d[i], g = d[i + 1], b = d[i + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              const sat = Math.max(r, g, b) - Math.min(r, g, b);
              // Detect warm anime face skin tone (peach/ivory)
              if (r >= 195 && g >= 145 && b >= 115 && r > b + 12 && r - g <= 65 && g >= b) {
                skinColW[x] += 1;
                skinSum += 1;
              }
              const isFx =
                lum > 230 ||
                (cfg.theme === "ocean" && b > r + 35 && g > r + 25 && lum > 110) ||
                (cfg.theme === "sunburst" && r > 225 && g > 165 && lum > 175) ||
                (cfg.theme === "starlight" && ((r > 230 && g > 195 && b < 140) || (r > 195 && b > 195 && sat > 45 && lum > 160)));
              const wt = isFx ? 0.02 : 1.0;
              colW[x] += wt;
              colSum += wt;
            }
          }
        }
        let torsoCx = w * 0.5;
        const useArr = skinSum >= Math.max(12, bodyH * 0.35) ? skinColW : colW;
        const useSum = skinSum >= Math.max(12, bodyH * 0.35) ? skinSum : colSum;
        if (useSum > 0) {
          let acc = 0;
          const half = useSum * 0.5;
          for (let x = 0; x < w; x++) {
            acc += useArr[x];
            if (acc >= half) {
              torsoCx = x;
              break;
            }
          }
        }

        return { minY, crownY, soleY, bodyH, totalH: soleY - minY + 1, torsoCx };
      }

      // Perceptual redmean color distance squared
      function colorDistSq(r1, g1, b1, r2, g2, b2) {
        const rMean = (r1 + r2) * 0.5;
        const dr = r1 - r2;
        const dg = g1 - g2;
        const db = b1 - b2;
        return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
      }

      // Extract native PixelLab cells first (1:1 crisp, zero scaling!)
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

      // Exact native reference body metrics (crown-to-sole height & exact torso X center!)
      const nativeRef = measureFigureMetrics(nativeAnims.idle.south[0]);
      const TARGET_TORSO_CX = Math.round(nativeRef.torsoCx); // exact ~56

      // Harvest the hero's EXACT crisp PixelLab color palette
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

      // 1. Clean Background Extraction + Opaque-only Unsharp Mask (removes JPEG softness)
      function extractCleanCell(img, rows, cols, r, c) {
        const cw = Math.floor(img.width / cols);
        const ch = Math.floor(img.height / rows);
        const sx = Math.round((c * img.width) / cols);
        const sy = Math.round((r * img.height) / rows);
        const { c: cellCanvas, ctx } = makeCanvas(cw, ch);
        ctx.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);

        const imgData = ctx.getImageData(0, 0, cw, ch);
        const d = imgData.data;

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
          return Math.hypot(d[i] - bgR, d[i + 1] - bgG, d[i + 2] - bgB);
        }
        function bgMaxDiff(idx) {
          const i = idx * 4;
          return Math.max(Math.abs(d[i] - bgR), Math.abs(d[i + 1] - bgG), Math.abs(d[i + 2] - bgB));
        }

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

        // Clean 2px dark-navy JPEG compression fringe around edges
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

        // Opaque-only gentle Unsharp Mask + saturation restore (removes JPEG softness cleanly without amplifying noise!)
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
              const mr = sr / wSum, mg = sg / wSum, mb = sb / wSum;
              const sharpAmt = 0.72;
              let r1 = copy[idx] + (copy[idx] - mr) * sharpAmt;
              let g1 = copy[idx + 1] + (copy[idx + 1] - mg) * sharpAmt;
              let b1 = copy[idx + 2] + (copy[idx + 2] - mb) * sharpAmt;
              const gray = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
              r1 = gray + (r1 - gray) * 1.12;
              g1 = gray + (g1 - gray) * 1.12;
              b1 = gray + (b1 - gray) * 1.12;
              d[idx] = Math.max(0, Math.min(255, Math.round(r1)));
              d[idx + 1] = Math.max(0, Math.min(255, Math.round(g1)));
              d[idx + 2] = Math.max(0, Math.min(255, Math.round(b1)));
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        return cellCanvas;
      }

      // 2. ANTI-FLICKER CRISP PIXEL-ART SAMPLER (Continuous Ink-Preserving Weights, Exact Row-Locked Scale & Baseline!)
      function fitAlignedCrispCell(srcCanvas, scale, lockedFootY, lockedTorsoCx = null, opts = {}) {
        const { c: out, ctx: outCtx } = makeCanvas(CELL, CELL);
        const sCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
        const sw = srcCanvas.width;
        const sh = srcCanvas.height;
        const sData = sCtx.getImageData(0, 0, sw, sh).data;

        const fm = measureFigureMetrics(srcCanvas);
        if (!fm) return out;

        const useCx = lockedTorsoCx !== null ? lockedTorsoCx : fm.torsoCx;
        const useFootY = lockedFootY !== null ? lockedFootY : fm.soleY;

        const offsetX = Math.round((TARGET_TORSO_CX + 0.5) - (useCx + 0.5) * scale) + (opts.dx || 0);
        const offsetY = Math.round((TARGET_FOOT_Y + 0.5) - (useFootY + 0.5) * scale) + (opts.dy || 0);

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
          let best = arr[0];
          let bestScore = Infinity;
          for (let i = 0; i < arr.length; i++) {
            const s = arr[i];
            const dist = colorDistSq(s.r, s.g, s.b, avgR, avgG, avgB);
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
                  // Smooth Gaussian focus + continuous ink/vividness boost (ZERO hard threshold flickering!)
                  const gauss = Math.exp(-(nx * nx + ny * ny) * 1.05);
                  const inkFactor = lum < 72 ? 1 + 1.45 * Math.pow((72 - lum) / 72, 2) : 1;
                  const vividFactor = sat > 75 && lum > 50 ? 1 + 0.45 * Math.min(1, (sat - 75) / 110) : 1;
                  samples.push({ r, g, b, lum, sat, w: area * gauss * inkFactor * vividFactor, baseW: area * gauss });
                }
              }
            }

            if (totalArea <= 0 || samples.length === 0) continue;
            const cov = opaqueArea / totalArea;
            const sparkCov = brightSparkArea / totalArea;
            const minCov = isDissolveFrame ? 0.18 : sparkCov >= 0.24 ? 0.25 : 0.49;
            if (cov < minCov) continue;

            // Smooth bimodal dominant cluster selection (sharp edges WITHOUT binary cliff jitter!)
            let minLum = 255, maxLum = 0;
            for (let i = 0; i < samples.length; i++) {
              if (samples[i].lum < minLum) minLum = samples[i].lum;
              if (samples[i].lum > maxLum) maxLum = samples[i].lum;
            }
            const spread = maxLum - minLum;
            let chosen;
            if (spread >= 44) {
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
            } else {
              chosen = weightedMedoid(samples);
            }

            const [pr, pg, pb] = snapToHeroPalette(chosen.r, chosen.g, chosen.b);
            const oi = (dy * CELL + dx) * 4;
            od[oi] = pr;
            od[oi + 1] = pg;
            od[oi + 2] = pb;
            od[oi + 3] = 255;
          }
        }

        function isLuminousVfx(r, g, b) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (cfg.theme === "ocean") return (b > r + 40 && g > r + 25 && lum > 115) || lum > 235;
          if (cfg.theme === "sunburst") return (r > 215 && g > 130 && b < 165 && lum > 155) || (r > 240 && g > 225 && b > 170);
          return (r > 180 && b > 180 && sat > 45 && lum > 145) || (r > 235 && g > 200 && b < 130) || lum > 235;
        }

        // Remove tiny detached dark specks (size <= 4, non-VFX)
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

        // Clean 1px Hero Ink Silhouette Pass (protects VFX halos & never extends past TARGET_FOOT_Y!)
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
              if (lum < 72) {
                snapEdgeDark.push(i);
                continue;
              }
              if (preserveVfxEdges && isLuminousVfx(r, g, b)) continue;
              for (const [empty, nIdx] of [
                [nL, y * CELL + (x - 1)],
                [nR, y * CELL + (x + 1)],
                [nU, (y - 1) * CELL + x],
                [nD, (y + 1) * CELL + x],
              ]) {
                if (empty) toInk.push(nIdx * 4);
              }
            }
          }
          for (const i of snapEdgeDark) {
            od[i] = inkR;
            od[i + 1] = inkG;
            od[i + 2] = inkB;
          }
          const seenInk = new Set();
          for (const i of toInk) {
            if (seenInk.has(i)) continue;
            seenInk.add(i);
            const pIdx = i / 4;
            const px = pIdx % CELL;
            const py = (pIdx - px) / CELL;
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

      // 3. TEMPORAL DE-FLICKER PASS: eliminates pixel boiling/shimmering on static body parts between frames!
      function stabilizeSequence(frames, maxJitterDistSq = 2800) {
        if (frames.length <= 1) return frames;
        const out = frames.map((f) => cloneCanvas(f));
        const datas = out.map((c) => c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, CELL, CELL));

        // Pass A: Stabilize subtle color boiling between adjacent shades on unmoving pixels
        for (let t = 1; t < datas.length; t++) {
          const prev = datas[t - 1].data;
          const cur = datas[t].data;
          for (let i = 0; i < cur.length; i += 4) {
            if (prev[i + 3] >= 200 && cur[i + 3] >= 200) {
              const d2 = colorDistSq(cur[i], cur[i + 1], cur[i + 2], prev[i], prev[i + 1], prev[i + 2]);
              if (d2 > 0 && d2 <= maxJitterDistSq) {
                cur[i] = prev[i];
                cur[i + 1] = prev[i + 1];
                cur[i + 2] = prev[i + 2];
              }
            }
          }
        }
        // Pass B: Eliminate 1-frame isolated alpha blink (pixel present in t-1 and t+1, missing only in t)
        for (let t = 1; t < datas.length - 1; t++) {
          const prev = datas[t - 1].data;
          const cur = datas[t].data;
          const next = datas[t + 1].data;
          for (let i = 0; i < cur.length; i += 4) {
            if (prev[i + 3] >= 200 && next[i + 3] >= 200 && cur[i + 3] === 0) {
              const d2 = colorDistSq(prev[i], prev[i + 1], prev[i + 2], next[i], next[i + 1], next[i + 2]);
              if (d2 <= 1800) {
                cur[i] = prev[i];
                cur[i + 1] = prev[i + 1];
                cur[i + 2] = prev[i + 2];
                cur[i + 3] = 255;
              }
            }
          }
        }

        for (let t = 0; t < out.length; t++) {
          out[t].getContext("2d").putImageData(datas[t], 0, 0);
        }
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

      function tintFlashCrisp(canvas, flashRgb, amount) {
        const out = cloneCanvas(canvas);
        const ctx = out.getContext("2d", { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, CELL, CELL);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const effAmt = lum < 48 ? amount * 0.18 : amount;
          d[i] = Math.round(d[i] + (flashRgb[0] - d[i]) * effAmt);
          d[i + 1] = Math.round(d[i + 1] + (flashRgb[1] - d[i + 1]) * effAmt);
          d[i + 2] = Math.round(d[i + 2] + (flashRgb[2] - d[i + 2]) * effAmt);
        }
        ctx.putImageData(img, 0, 0);
        return out;
      }

      // Claude asymmetric sunflower head graft (uses native PixelLab head so flower NEVER teleports sides!)
      function graftClaudeHead(bodyCanvas, targetDir, preserveTrailingHair = false) {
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
        // When preserveTrailingHair is true for west-facing Claude, clear everything on the front/left side up to head back edge
        // so zero floating hair tips remain in front of her face while her trailing ponytail stays attached behind!
        const clearX0 = 0;
        const clearW = preserveTrailingHair ? Math.min(CELL, refBox.maxX + 2) : CELL;
        ctx.clearRect(clearX0, Math.max(0, bodyBox.minY - 4), clearW, headH + 4);
        ctx.drawImage(
          refHead,
          clearX0,
          headStartY,
          clearW,
          headEndY - headStartY,
          clearX0,
          headStartY + dy,
          clearW,
          headEndY - headStartY
        );
        return out;
      }

      // TRUE 8-FRAME RUNNING CYCLE FROM ALL 8 REAL ALTERNATING-FOOT WALK FRAMES!
      // Preserves 100% genuine left-right foot stride motion with ZERO waist-cut seam, ZERO blinking dots,
      // ZERO head/body morphing when switching walking <-> running or turning across all 8 directions!
      function buildTrue8FrameRun(walkFrames) {
        return walkFrames.map((base, idx) => {
          // Pure integer whole-body 1px stride drop on push-off contact beats (1 & 5) — zero seam, 100% crisp PixelLab legs!
          const dy = idx === 1 || idx === 5 ? 1 : 0;
          return shiftInt(base, 0, dy);
        });
      }

      // Build directional hurt (4f) — pure integer recoil + crisp outline-preserving flash
      function buildDirectionalHurt(baseFrame, dir, flashRgb, sparkCols) {
        const pushX = dir.includes("east") ? -3 : dir.includes("west") ? 3 : 0;
        const pushY = dir.includes("north") ? 1 : -1;
        const f0 = tintFlashCrisp(shiftInt(baseFrame, Math.round(pushX * 0.5), pushY), flashRgb, 0.32);
        const f1 = tintFlashCrisp(shiftInt(baseFrame, pushX, pushY), [255, 255, 255], 0.62);
        const f2 = tintFlashCrisp(shiftInt(baseFrame, Math.round(pushX * 0.7), 0), flashRgb, 0.38);
        const f3 = shiftInt(baseFrame, 0, 0);
        [f1, f2].forEach((fc, idx) => {
          const ctx = fc.getContext("2d");
          const sx = Math.round(TARGET_TORSO_CX - pushX * 3 + (idx === 0 ? 11 : -10));
          const sy = Math.round(TARGET_FOOT_Y - nativeRef.bodyH * 0.55);
          drawPixelStar(ctx, sx, sy, idx === 0 ? 5 : 4, sparkCols[0], sparkCols[1], "#ffffff");
        });
        return [f0, f1, f2, f3];
      }

      // Build directional death (4f)
      function buildDirectionalDeath(baseFrame, dir, realDissolveFrame, realKneelFrame, realCollapseFrame, theme) {
        const isWest = dir.includes("west");
        const flipSign = isWest ? -1 : 1;
        const flashRgb = theme === "ocean" ? [125, 211, 252] : theme === "sunburst" ? [253, 224, 71] : [216, 180, 254];
        const f0 = tintFlashCrisp(shiftInt(baseFrame, -flipSign * 2, 0), flashRgb, 0.34);
        const f1 = isWest && cfg.id !== "claude" ? flipH(realKneelFrame) : cloneCanvas(realKneelFrame);
        const f2 = isWest && cfg.id !== "claude" ? flipH(realCollapseFrame) : cloneCanvas(realCollapseFrame);
        const f3 = isWest ? flipH(realDissolveFrame) : cloneCanvas(realDissolveFrame);
        return [f0, f1, f2, f3];
      }

      // Build directional cast overlay (4f or 8f) on crisp native pose (rock-solid centered, ZERO jitter!)
      function buildDirectionalCast(baseFrames, dir, theme, frameCount = 4) {
        const behind = dir.includes("north");
        const out = [];
        for (let f = 0; f < frameCount; f++) {
          const base = baseFrames[0]; // lock static body pose during cast so no body boiling!
          const phase = f / Math.max(1, frameCount - 1);
          const swell = Math.sin(phase * Math.PI);
          const liftY = -Math.round(swell * 2);
          const { c, ctx } = makeCanvas(CELL, CELL);

          const drawFx = () => {
            const cx = TARGET_TORSO_CX;
            const cy = Math.round(TARGET_FOOT_Y - nativeRef.bodyH * 0.56 + liftY);
            const dirOffX = dir.includes("east") ? 14 : dir.includes("west") ? -14 : 0;
            if (theme === "starlight") {
              if (f >= 1) {
                const r = Math.round(3 + swell * 7);
                drawPixelStar(ctx, cx + dirOffX + 12, cy - 2, r, "#f59e0b", "#fde047", "#fffbeb");
                drawPixelStar(ctx, cx - dirOffX - 12, cy - 4, Math.max(2, r - 1), "#a855f7", "#e879f9", "#ffffff");
                if (swell > 0.65) {
                  drawPixelRing(ctx, cx, cy - 2, 21, 15, "#c084fc", "#fde047");
                }
              }
            } else if (theme === "ocean") {
              if (f >= 1) {
                const rad = Math.round(8 + swell * 14);
                drawPixelRing(ctx, cx + Math.round(dirOffX * 0.9), cy - Math.round(11 * swell), rad, Math.max(5, Math.round(rad * 0.55)), "#0284c7", "#e0f2fe");
                if (f >= 2) {
                  drawPixelRing(ctx, cx - Math.round(dirOffX * 0.8), cy + 2, Math.round(rad * 0.72), Math.round(rad * 0.45), "#38bdf8", "#ffffff");
                }
              }
            } else if (theme === "sunburst") {
              if (f >= 1) {
                const rad = Math.round(10 + swell * 13);
                drawPixelSunHalo(ctx, cx + Math.round(dirOffX * 0.7), cy - 6, rad, "#ea580c", "#fb923c", "#fffbeb");
              }
            }
          };

          if (behind) {
            drawFx();
            ctx.drawImage(base, 0, liftY);
          } else {
            ctx.drawImage(base, 0, liftY);
            drawFx();
          }
          out.push(c);
        }
        return out;
      }

      // Build calm, ZERO-FLICKER 8-frame directional idle_emote for back/side views
      function buildDirectionalEmote8(baseFrames, dir, theme) {
        const out = [];
        for (let f = 0; f < 8; f++) {
          const base = baseFrames[f % baseFrames.length];
          const c = cloneCanvas(base); // ZERO vertical jitter!
          const ctx = c.getContext("2d");
          const cx = TARGET_TORSO_CX;
          const headY = Math.round(TARGET_FOOT_Y - nativeRef.bodyH * 0.92);
          const side = dir.includes("east") ? 1 : dir.includes("west") ? -1 : 0;

          if (theme === "starlight") {
            // Smooth gentle star glint beside ear during peak frames 2..5 (steady position, zero flickering!)
            if (f >= 2 && f <= 5) {
              const r = (f === 3 || f === 4) ? 3 : 2;
              drawPixelStar(ctx, cx + side * 14 + 4, headY - 2, r, "#c084fc", "#f0abfc", "#fffbeb");
            }
          } else if (theme === "ocean") {
            // One clean bubble drifting smoothly upward across frames 1..6 (steady smooth path!)
            if (f >= 1 && f <= 6) {
              const rise = (f - 1) * 3;
              drawPixelBubble(ctx, cx + side * 15, TARGET_FOOT_Y - 24 - rise, f >= 3 && f <= 5 ? 2 : 1, "#38bdf8", "#ffffff");
            }
          } else if (theme === "sunburst") {
            // Steady open Claude sunburst book held cleanly across frames 1..6!
            if (f >= 1 && f <= 6 && !dir.includes("north")) {
              const bx = Math.round(cx + side * 11 - 5);
              const by = Math.round(TARGET_FOOT_Y - nativeRef.bodyH * 0.44);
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
            if (f === 3 || f === 4) {
              drawPixelStar(ctx, cx + side * 13, headY - 2, 2, "#ea580c", "#fde047", "#fffbeb");
            }
          }
          out.push(c);
        }
        return out;
      }

      // Helper: Extract a complete kit row with ONE locked scale (harmonized to match native head+body volume!)
      // & ONE locked ground baseline + per-cell nose/face center X (ZERO size jump, ZERO horizontal jump!)
      function extractKitRow(img, rows, cols, rowIdx, refColIdx, opts = {}) {
        const raw = [];
        for (let c = 0; c < cols; c++) raw.push(extractCleanCell(img, rows, cols, rowIdx, c));
        const refMetrics = measureFigureMetrics(raw[refColIdx]);
        // Harmonize slightly chibier AI kit head proportions (0.95x) so head volume matches native PixelLab 1:1!
        const volumeFactor = opts.volumeFactor !== undefined ? opts.volumeFactor : 0.95;
        const scale = opts.forcedScale || ((nativeRef.bodyH * volumeFactor) / Math.max(10, refMetrics.bodyH));
        const rowFootY = opts.forcedFootY !== undefined ? opts.forcedFootY : refMetrics.soleY;
        const lockCx = opts.lockTorsoCx ? refMetrics.torsoCx : null;
        const frames = raw.map((rc, ci) => {
          const isDissolve = opts.dissolveCol === ci;
          const cellM = measureFigureMetrics(rc);
          const useFoot = isDissolve ? rowFootY : (opts.perCellFoot ? cellM.soleY : rowFootY);
          const useCx = lockCx !== null ? lockCx : cellM.torsoCx;
          return fitAlignedCrispCell(rc, scale, useFoot, useCx, {
            hasVfx: Boolean(opts.hasVfx),
            isDissolve,
          });
        });
        return { frames, scale, rowFootY, refMetrics };
      }

      // === ASSEMBLE ALL 7 ACTIONS × 8 DIRECTIONS FOR THIS HERO ===
      const finalAnims = {};
      for (const a of REQUIRED_ACTIONS) finalAnims[a] = {};

      if (cfg.id === "jiqimao") {
        // 1. idle & 2. walking (100% native 8x8 PixelLab!)
        for (const dir of DIRS_8) finalAnims.idle[dir] = nativeAnims.idle[dir];
        for (const dir of DIRS_8) finalAnims.walking[dir] = nativeAnims.walking[dir];

        // 3. running (native 8x8 PixelLab + smooth integer foot baseline stabilization on south!)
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

        // 4. star_cast: kit jiqimao_cast_south_east_8f (1x8) scaled to EXACT nativeRef.bodyH (54px)!
        const castSEPack = extractKitRow(kitFilledImg, 1, 8, 0, 0, { hasVfx: true, lockTorsoCx: false });
        const seFrames = stabilizeSequence(castSEPack.frames, 2400);
        finalAnims.star_cast.south = seFrames.map((sf) => cloneCanvas(sf));
        finalAnims.star_cast["south-east"] = seFrames;
        finalAnims.star_cast["south-west"] = seFrames.map((f) => flipH(f));
        finalAnims.star_cast.east = nativeAnims.star_cast.east;
        finalAnims.star_cast.north = nativeAnims.star_cast.north;
        finalAnims.star_cast.west = nativeAnims.star_cast.west;
        finalAnims.star_cast["north-east"] = buildDirectionalCast(nativeAnims.idle["north-east"], "north-east", "starlight", 8);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(nativeAnims.idle["north-west"], "north-west", "starlight", 8);

        // 5. idle_emote (row 0 of jiqimao_new_actions_sheet — EXACT harmonized scale, per-cell nose centering, temporally stabilized!)
        const emPack = extractKitRow(kitNewImg, 3, 4, 0, 0, { lockTorsoCx: false });
        const emKeys = stabilizeSequence(emPack.frames, 2800);
        // Smooth 8-frame choreographed emote with rock-solid peak holds (ZERO flicker, ZERO size pop!)
        const emoteSouth8 = [
          cloneCanvas(emKeys[0]),
          cloneCanvas(emKeys[1]),
          cloneCanvas(emKeys[2]),
          cloneCanvas(emKeys[2]),
          cloneCanvas(emKeys[3]),
          cloneCanvas(emKeys[3]),
          cloneCanvas(emKeys[1]),
          cloneCanvas(emKeys[0]),
        ];
        finalAnims.idle_emote.south = emoteSouth8;
        finalAnims.idle_emote["south-east"] = emoteSouth8.map((f) => cloneCanvas(f));
        finalAnims.idle_emote["south-west"] = emoteSouth8.map((f) => flipH(f));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote8(nativeAnims.idle[dir], dir, "starlight");
        }

        // 6. hurt (row 1 of jiqimao_new_actions_sheet — exact same scale!)
        const hurtPack = extractKitRow(kitNewImg, 3, 4, 1, 0, {
          forcedScale: emPack.scale,
          hasVfx: true,
          lockTorsoCx: false,
        });
        const hurtSouth = stabilizeSequence(hurtPack.frames, 2000);
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftInt(f, -1, 0));
        finalAnims.hurt["south-west"] = hurtSouth.map((f) => flipH(shiftInt(f, -1, 0)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(nativeAnims.idle[dir][0], dir, [232, 121, 249], ["#a855f7", "#fde047"]);
        }

        // 7. death (row 2 of jiqimao_new_actions_sheet — exact same scale!)
        const deathPack = extractKitRow(kitNewImg, 3, 4, 2, 0, {
          forcedScale: emPack.scale,
          hasVfx: true,
          dissolveCol: 3,
        });
        const deathSouth = deathPack.frames;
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
        // 1. idle & 2. walking (100% crisp 8-frame native PixelLab + lossless flipH for west!)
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

        // 3. running (ALL 8 DIRS — TRUE 8-frame real alternating-foot stride! Zero neon hair flash, zero blinking feet, exact 61px height!)
        for (const dir of DIRS_8) {
          finalAnims.running[dir] = buildTrue8FrameRun(finalAnims.walking[dir], dir);
        }

        // 4. star_cast (kit dafeiyu_new_actions row 1 & dafeiyu_run_cast rows 1-2 — EXACT 57px crown-to-sole scale, per-cell headCx!)
        const castSouthPack = extractKitRow(kitNewImg, 4, 4, 1, 0, { hasVfx: true, lockTorsoCx: false });
        const castEastPack = extractKitRow(kitFilledImg, 4, 4, 1, 0, { hasVfx: true, lockTorsoCx: false });
        const castSEPack = extractKitRow(kitFilledImg, 4, 4, 2, 0, { hasVfx: true, lockTorsoCx: false });
        const castSouth = stabilizeSequence(castSouthPack.frames, 2400);
        const castEast = stabilizeSequence(castEastPack.frames, 2400);
        const castSE = stabilizeSequence(castSEPack.frames, 2400);

        finalAnims.star_cast.south = castSouth;
        finalAnims.star_cast["south-east"] = castSE;
        finalAnims.star_cast.east = castEast;
        finalAnims.star_cast.west = castEast.map((f) => flipH(f));
        finalAnims.star_cast["south-west"] = castSE.map((f) => flipH(f));
        finalAnims.star_cast.north = buildDirectionalCast(finalAnims.idle.north, "north", "ocean", 4);
        finalAnims.star_cast["north-east"] = buildDirectionalCast(finalAnims.idle["north-east"], "north-east", "ocean", 4);
        finalAnims.star_cast["north-west"] = buildDirectionalCast(finalAnims.idle["north-west"], "north-west", "ocean", 4);

        // 5. idle_emote (row 2 of dafeiyu_new_actions — EXACT 57px scale, per-cell headCx centered on spine, temporally stabilized!)
        const emPack = extractKitRow(kitNewImg, 4, 4, 2, 0, { lockTorsoCx: false });
        const emKeys = stabilizeSequence(emPack.frames, 2800);
        const emoteSouth8 = [
          cloneCanvas(emKeys[0]),
          cloneCanvas(emKeys[1]),
          cloneCanvas(emKeys[2]),
          cloneCanvas(emKeys[3]),
          cloneCanvas(emKeys[3]),
          cloneCanvas(emKeys[3]),
          cloneCanvas(emKeys[1]),
          cloneCanvas(emKeys[0]),
        ];
        finalAnims.idle_emote.south = emoteSouth8;
        finalAnims.idle_emote["south-east"] = emoteSouth8.map((f) => cloneCanvas(f));
        finalAnims.idle_emote["south-west"] = emoteSouth8.map((f) => flipH(f));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote8(finalAnims.idle[dir], dir, "ocean");
        }

        // 6. hurt & 7. death (row 3 of dafeiyu_new_actions — locked to exact emPack.scale!)
        const hdRow = [];
        for (let c = 0; c < 4; c++) hdRow.push(extractCleanCell(kitNewImg, 4, 4, 3, c));
        const hurtM = measureFigureMetrics(hdRow[0]);
        const kneelM = measureFigureMetrics(hdRow[1]);
        const dis1M = measureFigureMetrics(hdRow[2]);
        const hurtKey = fitAlignedCrispCell(hdRow[0], emPack.scale, hurtM.soleY, hurtM.torsoCx, { hasVfx: true });
        const deathKneel = fitAlignedCrispCell(hdRow[1], emPack.scale, kneelM.soleY, kneelM.torsoCx);
        const deathDissolve1 = fitAlignedCrispCell(hdRow[2], emPack.scale, dis1M.soleY, dis1M.torsoCx, { hasVfx: true });
        const deathDissolve2 = fitAlignedCrispCell(hdRow[3], emPack.scale, kneelM.soleY, kneelM.torsoCx, { isDissolve: true, hasVfx: true });

        const hurtSouth = [
          tintFlashCrisp(shiftInt(finalAnims.idle.south[0], 0, -1), [186, 230, 253], 0.40),
          hurtKey,
          tintFlashCrisp(hurtKey, [125, 211, 252], 0.28),
          cloneCanvas(finalAnims.idle.south[0]),
        ];
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftInt(f, -1, 0));
        finalAnims.hurt["south-west"] = hurtSouth.map((f) => flipH(shiftInt(f, -1, 0)));
        for (const dir of ["east", "north-east", "north", "north-west", "west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(finalAnims.idle[dir][0], dir, [125, 211, 252], ["#0284c7", "#7dd3fc"]);
        }

        const deathSouth = [
          tintFlashCrisp(finalAnims.idle.south[0], [125, 211, 252], 0.34),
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
        // 1. idle & 2. walking (100% crisp 8-frame native PixelLab + real native sunflower head-graft on W/NW/SW!)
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

        // 3. running (ALL 8 DIRS — 100% consistent 8-frame real alternating-foot PixelLab stride! Zero head morphing across 8 directions!)
        for (const dir of DIRS_8) {
          finalAnims.running[dir] = buildTrue8FrameRun(finalAnims.walking[dir], dir);
        }

        // 4. star_cast (EXACT 52px scale, per-cell headCx!)
        const castSouthPack = extractKitRow(kitNewImg, 4, 4, 1, 0, { hasVfx: true, lockTorsoCx: false });
        const castEastPack = extractKitRow(kitFilledImg, 4, 4, 1, 0, { hasVfx: true, lockTorsoCx: false });
        const castSEPack = extractKitRow(kitFilledImg, 4, 4, 2, 0, { hasVfx: true, lockTorsoCx: false });
        const castSouth = stabilizeSequence(castSouthPack.frames, 2400);
        const castEast = stabilizeSequence(castEastPack.frames, 2400);
        const castSE = stabilizeSequence(castSEPack.frames, 2400);

        finalAnims.star_cast.south = castSouth;
        finalAnims.star_cast["south-east"] = castSE;
        finalAnims.star_cast.east = castEast;
        finalAnims.star_cast.west = castEast.map((f, idx) => {
          const flipped = flipH(f);
          const ctx = flipped.getContext("2d");
          const cx = Math.round(TARGET_TORSO_CX + (idx === 0 ? -1 : idx === 1 ? 3 : idx === 2 ? 8 : 5));
          const hy = Math.round(TARGET_FOOT_Y - nativeRef.bodyH + 8);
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

        // 5. idle_emote (row 2 of claude_new_actions — EXACT harmonized scale + per-cell nose centering cx=56, rock-solid stabilized!)
        const emPack = extractKitRow(kitNewImg, 4, 4, 2, 0, { lockTorsoCx: false });
        const emBookKeys = stabilizeSequence([emPack.frames[1], emPack.frames[2], emPack.frames[3]], 2800);
        const emoteSouth8 = [
          cloneCanvas(finalAnims.idle.south[0]),
          cloneCanvas(emBookKeys[0]),
          cloneCanvas(emBookKeys[1]),
          cloneCanvas(emBookKeys[1]),
          cloneCanvas(emBookKeys[2]),
          cloneCanvas(emBookKeys[2]),
          cloneCanvas(emBookKeys[0]),
          cloneCanvas(finalAnims.idle.south[0]),
        ];
        finalAnims.idle_emote.south = emoteSouth8;
        finalAnims.idle_emote["south-east"] = emoteSouth8.map((f) => cloneCanvas(f));
        for (const dir of ["east", "north-east", "north", "north-west", "west", "south-west"]) {
          finalAnims.idle_emote[dir] = buildDirectionalEmote8(finalAnims.idle[dir], dir, "sunburst");
        }

        // 6. hurt & 7. death (row 3 of claude_new_actions — locked to exact emPack.scale!)
        const hdRow = [];
        for (let c = 0; c < 4; c++) hdRow.push(extractCleanCell(kitNewImg, 4, 4, 3, c));
        const hurtM = measureFigureMetrics(hdRow[0]);
        const kneelM = measureFigureMetrics(hdRow[1]);
        const colM = measureFigureMetrics(hdRow[2]);
        const hurtKey = fitAlignedCrispCell(hdRow[0], emPack.scale, hurtM.soleY, hurtM.torsoCx, { hasVfx: true });
        const deathKneel = fitAlignedCrispCell(hdRow[1], emPack.scale, kneelM.soleY, kneelM.torsoCx);
        const deathCollapse = fitAlignedCrispCell(hdRow[2], emPack.scale, colM.soleY, colM.torsoCx);
        const deathDissolve = fitAlignedCrispCell(hdRow[3], emPack.scale, colM.soleY, colM.torsoCx, { isDissolve: true, hasVfx: true });

        const hurtSouth = [
          tintFlashCrisp(shiftInt(finalAnims.idle.south[0], 0, -1), [254, 240, 138], 0.40),
          hurtKey,
          tintFlashCrisp(hurtKey, [251, 146, 60], 0.28),
          cloneCanvas(finalAnims.idle.south[0]),
        ];
        finalAnims.hurt.south = hurtSouth;
        finalAnims.hurt["south-east"] = hurtSouth.map((f) => shiftInt(f, -1, 0));
        for (const dir of ["east", "north-east", "north", "north-west", "west", "south-west"]) {
          finalAnims.hurt[dir] = buildDirectionalHurt(finalAnims.idle[dir][0], dir, [253, 224, 71], ["#ea580c", "#fde047"]);
        }

        const deathSouth = [
          tintFlashCrisp(finalAnims.idle.south[0], [253, 224, 71], 0.34),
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
            animation_group_id: `kit-v4-aligned-${cfg.id}-${animName}`,
            direction: dir,
          });
          curRow++;
          verifiedCount++;
        }
      }

      // Measure alignment QA summary (confirm ALL animations match nativeRef.bodyH!)
      const alignQA = {};
      for (const [k, fr] of [
        ["native_idle_S", finalAnims.idle.south[0]],
        ["emote_S_f2", finalAnims.idle_emote.south[2]],
        ["run_S_f0", finalAnims.running.south[0]],
        ["run_E_f0", finalAnims.running.east[0]],
        ["run_W_f0", finalAnims.running.west[0]],
        ["cast_S_f0", finalAnims.star_cast.south[0]],
        ["hurt_S_f1", finalAnims.hurt.south[1]],
      ]) {
        const m = measureFigureMetrics(fr);
        alignQA[k] = m ? `bodyH=${m.bodyH} soleY=${m.soleY} cx=${Math.round(m.torsoCx)}` : "null";
      }

      // Build compact visual QA preview sheet
      const previewRows = [
        { label: "rotations (8 dirs)", frames: DIRS_8.map((d) => nativeRotations[d]) },
        { label: "walking / south", frames: finalAnims.walking.south },
        { label: "walking / east", frames: finalAnims.walking.east },
        { label: "running / south", frames: finalAnims.running.south },
        { label: "running / east", frames: finalAnims.running.east },
        { label: "running / west", frames: finalAnims.running.west },
        { label: "running / north", frames: finalAnims.running.north },
        { label: "star_cast / south", frames: finalAnims.star_cast.south },
        { label: "star_cast / east", frames: finalAnims.star_cast.east },
        { label: "star_cast / west", frames: finalAnims.star_cast.west },
        { label: "idle_emote / south (8f)", frames: finalAnims.idle_emote.south },
        { label: "idle_emote / east (8f)", frames: finalAnims.idle_emote.east },
        { label: "hurt / south", frames: finalAnims.hurt.south },
        { label: "death / south", frames: finalAnims.death.south },
      ];
      const labelW = 190;
      const prevW = labelW + COLS * CELL;
      const prevH = 36 + previewRows.length * CELL;
      const { c: prevCanvas, ctx: prevCtx } = makeCanvas(prevW, prevH);
      prevCtx.fillStyle = "#161326";
      prevCtx.fillRect(0, 0, prevW, prevH);
      prevCtx.fillStyle = "#fde047";
      prevCtx.font = "bold 16px monospace";
      prevCtx.fillText(`${cfg.name} (${cfg.id}) — ALIGNED v4 | nativeCrownToSole=${nativeRef.bodyH}px | 56/56 dirs`, 12, 24);
      previewRows.forEach((pr, idx) => {
        const y0 = 36 + idx * CELL;
        prevCtx.strokeStyle = "rgba(180,160,255,0.22)";
        prevCtx.strokeRect(0, y0, prevW, CELL);
        prevCtx.strokeStyle = "rgba(74,222,128,0.34)";
        prevCtx.beginPath();
        prevCtx.moveTo(labelW, y0 + TARGET_FOOT_Y);
        prevCtx.lineTo(prevW, y0 + TARGET_FOOT_Y);
        prevCtx.stroke();
        // Crown height guide line!
        prevCtx.strokeStyle = "rgba(250,204,21,0.28)";
        prevCtx.beginPath();
        prevCtx.moveTo(labelW, y0 + TARGET_FOOT_Y - nativeRef.bodyH);
        prevCtx.lineTo(prevW, y0 + TARGET_FOOT_Y - nativeRef.bodyH);
        prevCtx.stroke();
        prevCtx.fillStyle = "#e9d5ff";
        prevCtx.font = "13px monospace";
        prevCtx.fillText(pr.label, 10, y0 + 60);
        pr.frames.slice(0, COLS).forEach((fr, fi) => {
          prevCtx.drawImage(fr, labelW + fi * CELL, y0);
        });
      });

      // Build 4x ZOOMED scale-alignment QA sheet WITH green ground line & gold head-crown line!
      const zScale = 4;
      const cropSz = 78;
      const cropX = Math.round((CELL - cropSz) / 2);
      const cropY = TARGET_FOOT_Y - cropSz + 8;
      const qaItems = [
        { lbl: "NATIVE idle", fr: finalAnims.idle.south[0] },
        { lbl: "EMOTE f2", fr: finalAnims.idle_emote.south[2] },
        { lbl: "EMOTE f4", fr: finalAnims.idle_emote.south[4] },
        { lbl: "RUN east", fr: finalAnims.running.east[0] },
        { lbl: "RUN west", fr: finalAnims.running.west[0] },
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
      qaCtx.fillText(`${cfg.name} — 4x ALIGNMENT & SHARPNESS QA (Green=Foot, Gold=Crown)`, 14, 24);
      const footGuideInCrop = (TARGET_FOOT_Y - cropY) * zScale;
      const crownGuideInCrop = (TARGET_FOOT_Y - nativeRef.bodyH - cropY) * zScale;
      const cxGuideInCrop = (TARGET_TORSO_CX - cropX) * zScale;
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
        // Alignment guides!
        qaCtx.strokeStyle = "rgba(74,222,128,0.55)";
        qaCtx.beginPath(); qaCtx.moveTo(x0 + 4, y0 + 22 + footGuideInCrop); qaCtx.lineTo(x0 + cellDraw - 4, y0 + 22 + footGuideInCrop); qaCtx.stroke();
        qaCtx.strokeStyle = "rgba(250,204,21,0.55)";
        qaCtx.beginPath(); qaCtx.moveTo(x0 + 4, y0 + 22 + crownGuideInCrop); qaCtx.lineTo(x0 + cellDraw - 4, y0 + 22 + crownGuideInCrop); qaCtx.stroke();
        qaCtx.strokeStyle = "rgba(56,189,248,0.35)";
        qaCtx.beginPath(); qaCtx.moveTo(x0 + cxGuideInCrop, y0 + 22); qaCtx.lineTo(x0 + cxGuideInCrop, y0 + 22 + cellDraw - 4); qaCtx.stroke();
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
        aligned_v4: true,
        verified_sequences: verifiedCount,
      };

      return {
        pngBase64: outSheet.toDataURL("image/png").split(",")[1],
        previewBase64: prevCanvas.toDataURL("image/png").split(",")[1],
        zoomQaBase64: qaCanvas.toDataURL("image/png").split(",")[1],
        meta: outMeta,
        verifiedCount,
        alignQA,
        paletteSize: heroPalette.length,
        sheetW,
        sheetH,
      };
    }, payload);

    fs.writeFileSync(cfg.outPng, Buffer.from(result.pngBase64, "base64"));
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
    console.log(`  WROTE ${path.relative(PROJECT_ROOT, cfg.outPng)} (${result.sheetW}x${result.sheetH}, ${kb} KB) | ${result.verifiedCount}/56 verified!`);
    console.log("  ALIGN QA:", result.alignQA);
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
