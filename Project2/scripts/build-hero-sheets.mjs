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
    nativeBodyH: 58,
    nativeFootY: 70,
    theme: "starlight",
    pal: {
      ink: "#1c112b",
      skin: "#fce2d0",
      skinMid: "#f0c2a2",
      blush: "#f472b6",
      tongue: "#fb7185",
      sleeveDark: "#2b2449",
      sleeveMid: "#473b78",
      cuff: "#f8f4ff",
      vfxOuter: "#a855f7",
      vfxMid: "#e879f9",
      vfxGoldOuter: "#f59e0b",
      vfxGoldMid: "#fde047",
      vfxCore: "#fffbeb",
      flashRgb: [232, 121, 249],
    },
    face: {
      south: { lEye: [50, 52, 4, 5], rEye: [59, 52, 4, 5], mouth: [55, 57], lCheek: [49, 56], rCheek: [62, 56], shoulderY: 64, chestY: 67, lArmX: 46, rArmX: 66 },
      "south-east": { lEye: [56, 53, 3, 5], rEye: [63, 53, 3, 5], mouth: [60, 58], lCheek: [55, 57], rCheek: [65, 57], shoulderY: 65, chestY: 68, lArmX: 50, rArmX: 67 },
      east: { eye: [61, 51, 3, 5], mouth: [63, 56], cheek: [60, 55], shoulderY: 64, chestY: 67, armX: 59 },
      waistY: 74,
      headTopY: 36,
    },
    qaOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/qa_16f_jiqimao.png",
  },
  {
    id: "dafeiyu",
    name: "大肥鱼",
    srcPng: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/Cute_anime_whale_maid_gi-Idle.png"),
    srcJson: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/Cute_anime_whale_maid_gi-Idle.json"),
    outPng: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/dafeiyu.png"),
    outJson: path.join(PROJECT_ROOT, "assets/characters/dafeiyu/spritesheet/dafeiyu.json"),
    outPathName: "dafeiyu.png",
    nativeBodyH: 61,
    nativeFootY: 73,
    theme: "ocean",
    pal: {
      ink: "#0f1529",
      skin: "#ffe6d4",
      skinMid: "#f2c5a7",
      blush: "#fb7185",
      sleeveDark: "#1c2648",
      sleeveMid: "#304478",
      cuff: "#f4f8ff",
      stocking: "#eef4ff",
      stockingShade: "#c4d4ec",
      shoeDark: "#162040",
      shoeMid: "#2c4276",
      skirtDark: "#182448",
      skirtMid: "#2c4680",
      skirtTrim: "#f4f8ff",
      tailDark: "#1a2444",
      tailMid: "#364d7e",
      tailHi: "#5b7bb0",
      vfxOuter: "#0284c7",
      vfxMid: "#38bdf8",
      vfxHi: "#bae6fd",
      vfxCore: "#ffffff",
      flashRgb: [125, 211, 252],
    },
    face: {
      south: { lEye: [51, 45, 4, 4], rEye: [58, 45, 4, 4], mouth: [55, 50], lCheek: [50, 49], rCheek: [61, 49], shoulderY: 59, chestY: 63, lArmX: 45, rArmX: 67 },
      "south-east": { lEye: [54, 46, 3, 4], rEye: [60, 46, 3, 4], mouth: [58, 51], lCheek: [53, 50], rCheek: [62, 50], shoulderY: 60, chestY: 64, lArmX: 49, rArmX: 66 },
      east: { eye: [61, 46, 3, 4], mouth: [63, 51], cheek: [60, 50], shoulderY: 59, chestY: 63, armX: 60 },
      waistY: 72,
      headTopY: 32,
    },
    qaOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/qa_16f_dafeiyu.png",
  },
  {
    id: "claude",
    name: "Claude酱",
    srcPng: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/Elegant_anime_Victorian-Idle.png"),
    srcJson: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/Elegant_anime_Victorian-Idle.json"),
    outPng: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/claude.png"),
    outJson: path.join(PROJECT_ROOT, "assets/characters/claude/spritesheet/claude.json"),
    outPathName: "claude.png",
    nativeBodyH: 53,
    nativeFootY: 63,
    theme: "sunburst",
    pal: {
      ink: "#1e100a",
      skin: "#fce5d2",
      skinMid: "#e9bc9f",
      blush: "#f59e8b",
      sleeveDark: "#c4a786",
      sleeveMid: "#efe0c6",
      cuff: "#fff7ea",
      stocking: "#faf0de",
      stockingShade: "#d9c2a4",
      shoeDark: "#3a2216",
      shoeMid: "#6b422a",
      skirtDark: "#241612",
      skirtMid: "#e8d5b8",
      skirtTrim: "#f59e0b",
      bookCover: "#5c3323",
      bookSpine: "#3d2015",
      bookPage: "#fffbeb",
      vfxOuter: "#ea580c",
      vfxMid: "#fb923c",
      vfxGold: "#fde047",
      vfxCore: "#fffbeb",
      flashRgb: [253, 224, 71],
    },
    face: {
      south: { lEye: [51, 52, 4, 3], rEye: [58, 52, 4, 3], mouth: [55, 57], lCheek: [50, 56], rCheek: [61, 56], shoulderY: 63, chestY: 67, lArmX: 46, rArmX: 66 },
      "south-east": { lEye: [56, 53, 3, 3], rEye: [62, 53, 3, 3], mouth: [60, 57], lCheek: [55, 56], rCheek: [64, 56], shoulderY: 64, chestY: 68, lArmX: 50, rArmX: 66 },
      east: { eye: [60, 52, 3, 3], mouth: [62, 56], cheek: [59, 55], shoulderY: 63, chestY: 67, armX: 59 },
      waistY: 74,
      headTopY: 40,
    },
    qaOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/qa_16f_claude.png",
  },
];

function fileToDataUrl(absPath) {
  return `data:image/png;base64,${fs.readFileSync(absPath).toString("base64")}`;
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
    console.log(`\n=== Building ULTRA-FLUID 16-FRAME NATIVE PIXELLAB sheet for [${cfg.id}] (${cfg.name}) ===`);
    const origMeta = JSON.parse(fs.readFileSync(cfg.srcJson, "utf8"));
    const payload = {
      cfg: {
        id: cfg.id,
        name: cfg.name,
        outPathName: cfg.outPathName,
        nativeBodyH: cfg.nativeBodyH,
        nativeFootY: cfg.nativeFootY,
        theme: cfg.theme,
        pal: cfg.pal,
        face: cfg.face,
      },
      origMeta,
      srcPngUrl: fileToDataUrl(cfg.srcPng),
      DIRS_8,
      REQUIRED_ACTIONS,
    };

    const result = await page.evaluate(async (input) => {
      const { cfg, origMeta, srcPngUrl, DIRS_8, REQUIRED_ACTIONS } = input;
      const CELL = 112;
      const TARGET_FOOT_Y = 92;
      const COLS = 16; // 16-frame ultra-fluid pixel animations! (1792 x 6384 — well within WebGL 8192 limit!)
      const P = cfg.pal;
      const F = cfg.face;

      function loadImg(url) {
        return new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = rej;
          im.src = url;
        });
      }

      const srcImg = await loadImg(srcPngUrl);

      function makeCanvas(w = CELL, h = CELL) {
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

      function shiftInt(src, dx, dy) {
        const { c, ctx } = makeCanvas(CELL, CELL);
        ctx.drawImage(src, Math.round(dx), Math.round(dy));
        return c;
      }

      function measureBBox(canvas, alphaMin = 40) {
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
        return count === 0 ? null : { minX, maxX, minY, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
      }

      // === 1. EXTRACT 100% NATIVE PIXELLAB FRAMES (1:1 CRISP!) ===
      const srcCw = origMeta.spritesheet.cell_size.width;
      const srcCh = origMeta.spritesheet.cell_size.height;
      const padX = Math.round((CELL - srcCw) / 2);
      const padY = TARGET_FOOT_Y - cfg.nativeFootY;

      function getNativeCell(row, col) {
        const { c, ctx } = makeCanvas(CELL, CELL);
        ctx.drawImage(srcImg, col * srcCw, row * srcCh, srcCw, srcCh, padX, padY, srcCw, srcCh);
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
          for (let f = 0; f < r.frame_count; f++) frames.push(getNativeCell(r.row, f));
          nativeAnims[r.animation][r.direction] = frames;
        }
      }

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

      // === COHERENT BLOCK-MOTION CRISP PIXEL IN-BETWEEN GENERATOR (ZERO SPECKLING, SOLID LIMBS/TAILS!) ===
      // Computes coherent motion vectors per 6x6 region (boots/tail/hair move as solid units, never scattered dots!)
      // and uses gap-free inverse sampling from native PixelLab pixels!
      function makeCrispPixelInbetween(frameA, frameB) {
        const aData = frameA.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, CELL, CELL).data;
        const bData = frameB.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, CELL, CELL).data;
        const { c: out, ctx: outCtx } = makeCanvas(CELL, CELL);
        const outImg = outCtx.createImageData(CELL, CELL);
        const od = outImg.data;

        const BLK = 6;
        const gxN = Math.ceil(CELL / BLK);
        const gyN = Math.ceil(CELL / BLK);
        const vxGrid = new Float32Array(gxN * gyN);
        const vyGrid = new Float32Array(gxN * gyN);

        // Step 1: Coherent 6x6 block matching (A -> B) over [-5..5] search range so fast running boots & tails stay SOLID!
        for (let gy = 0; gy < gyN; gy++) {
          const y0 = gy * BLK;
          const y1 = Math.min(CELL, y0 + BLK);
          for (let gx = 0; gx < gxN; gx++) {
            const x0 = gx * BLK;
            const x1 = Math.min(CELL, x0 + BLK);
            let opCount = 0;
            let diffCount = 0;
            for (let y = y0; y < y1; y++) {
              for (let x = x0; x < x1; x++) {
                const i = (y * CELL + x) * 4;
                const aOn = aData[i + 3] >= 128;
                const bOn = bData[i + 3] >= 128;
                if (aOn) opCount++;
                if (aOn !== bOn || (aOn && (Math.abs(aData[i] - bData[i]) + Math.abs(aData[i + 1] - bData[i + 1]) + Math.abs(aData[i + 2] - bData[i + 2]) > 48))) {
                  diffCount++;
                }
              }
            }
            // Static block (e.g. face/torso) -> zero motion (100% locked crisp!)
            if (opCount < 3 || diffCount <= 2) continue;

            let bestDx = 0, bestDy = 0, bestCost = Infinity;
            for (let dy = -5; dy <= 5; dy++) {
              for (let dx = -5; dx <= 5; dx++) {
                let cost = (dx * dx + dy * dy) * 35; // gentle smoothness preference for small motion
                for (let y = y0; y < y1; y++) {
                  const by = y + dy;
                  for (let x = x0; x < x1; x++) {
                    const bx = x + dx;
                    const ai = (y * CELL + x) * 4;
                    const aOn = aData[ai + 3] >= 128;
                    if (bx < 0 || bx >= CELL || by < 0 || by >= CELL) {
                      if (aOn) cost += 600;
                      continue;
                    }
                    const bi = (by * CELL + bx) * 4;
                    const bOn = bData[bi + 3] >= 128;
                    if (aOn !== bOn) {
                      cost += 520;
                    } else if (aOn) {
                      cost += Math.abs(aData[ai] - bData[bi]) + Math.abs(aData[ai + 1] - bData[bi + 1]) + Math.abs(aData[ai + 2] - bData[bi + 2]);
                    }
                  }
                }
                if (cost < bestCost) {
                  bestCost = cost;
                  bestDx = dx;
                  bestDy = dy;
                }
              }
            }
            vxGrid[gy * gxN + gx] = bestDx;
            vyGrid[gy * gxN + gx] = bestDy;
          }
        }

        // Step 2: Light 3x3 spatial median/average smoothing of motion field so adjacent limb blocks stay seamless!
        const svx = new Float32Array(vxGrid.length);
        const svy = new Float32Array(vyGrid.length);
        for (let gy = 0; gy < gyN; gy++) {
          for (let gx = 0; gx < gxN; gx++) {
            let sx = 0, sy = 0, w = 0;
            for (let ky = -1; ky <= 1; ky++) {
              const ny = gy + ky;
              if (ny < 0 || ny >= gyN) continue;
              for (let kx = -1; kx <= 1; kx++) {
                const nx = gx + kx;
                if (nx < 0 || nx >= gxN) continue;
                const wt = kx === 0 && ky === 0 ? 4 : 1;
                sx += vxGrid[ny * gxN + nx] * wt;
                sy += vyGrid[ny * gxN + nx] * wt;
                w += wt;
              }
            }
            svx[gy * gxN + gx] = sx / w;
            svy[gy * gxN + gx] = sy / w;
          }
        }

        // Step 3: Gap-free bidirectional inverse warp at t = 0.5 (100% solid pixels, ZERO speckles!)
        for (let y = 0; y < CELL; y++) {
          const gy = Math.min(gyN - 1, Math.floor(y / BLK));
          for (let x = 0; x < CELL; x++) {
            const gx = Math.min(gxN - 1, Math.floor(x / BLK));
            const vx = svx[gy * gxN + gx];
            const vy = svy[gy * gxN + gx];

            // Sample A warped forward by +0.5*v (inverse: x - 0.5*v) and B warped backward by -0.5*v (inverse: x + 0.5*v)
            const ax = Math.round(x - vx * 0.5);
            const ay = Math.round(y - vy * 0.5);
            const bx = Math.round(x + vx * 0.5);
            const by = Math.round(y + vy * 0.5);

            const aValid = ax >= 0 && ax < CELL && ay >= 0 && ay < CELL;
            const bValid = bx >= 0 && bx < CELL && by >= 0 && by < CELL;
            const ai = aValid ? (ay * CELL + ax) * 4 : -1;
            const bi = bValid ? (by * CELL + bx) * 4 : -1;
            const aOn = aValid && aData[ai + 3] >= 128;
            const bOn = bValid && bData[bi + 3] >= 128;

            const oi = (y * CELL + x) * 4;
            if (aOn) {
              od[oi] = aData[ai];
              od[oi + 1] = aData[ai + 1];
              od[oi + 2] = aData[ai + 2];
              od[oi + 3] = 255;
            } else if (bOn && (Math.abs(vx) + Math.abs(vy) >= 1.5)) {
              // Newly uncovered moving limb/star contour from B
              od[oi] = bData[bi];
              od[oi + 1] = bData[bi + 1];
              od[oi + 2] = bData[bi + 2];
              od[oi + 3] = 255;
            }
          }
        }

        outCtx.putImageData(outImg, 0, 0);
        return out;
      }

      // Expand any 8-frame native PixelLab sequence to 16 silky crisp frames!
      function doubleSequenceCrisp(frames, loop = true) {
        const out = [];
        for (let i = 0; i < frames.length; i++) {
          out.push(cloneCanvas(frames[i]));
          const nextIdx = loop ? (i + 1) % frames.length : Math.min(frames.length - 1, i + 1);
          out.push(makeCrispPixelInbetween(frames[i], frames[nextIdx]));
        }
        return out;
      }

      // Build complete 8-dir base 8f idle & walking (100% crisp PixelLab!), then double to 16f!
      const baseIdle8 = {};
      const baseWalk8 = {};
      if (cfg.id === "jiqimao") {
        for (const dir of DIRS_8) {
          baseIdle8[dir] = nativeAnims.idle[dir];
          baseWalk8[dir] = nativeAnims.walking[dir];
        }
      } else if (cfg.id === "dafeiyu") {
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          baseIdle8[dir] = nativeAnims.idle[dir];
          baseWalk8[dir] = nativeAnims.walking[dir];
        }
        baseIdle8.west = nativeAnims.idle.east.map((f) => flipH(f));
        baseIdle8["north-west"] = nativeAnims.idle["north-east"].map((f) => flipH(f));
        baseIdle8["south-west"] = nativeAnims.idle["south-east"].map((f) => flipH(f));
        baseWalk8.west = nativeAnims.walking.east.map((f) => flipH(f));
        baseWalk8["north-west"] = nativeAnims.walking["north-east"].map((f) => flipH(f));
        baseWalk8["south-west"] = nativeAnims.walking["south-east"].map((f) => flipH(f));
      } else {
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          baseIdle8[dir] = nativeAnims.idle[dir];
          baseWalk8[dir] = nativeAnims.walking[dir];
        }
        baseIdle8.west = nativeAnims.idle.east.map((f) => graftClaudeHead(flipH(f), "west"));
        baseIdle8["north-west"] = nativeAnims.idle["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        baseIdle8["south-west"] = nativeAnims.idle["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));
        baseWalk8.west = nativeAnims.walking.east.map((f) => graftClaudeHead(flipH(f), "west"));
        baseWalk8["north-west"] = nativeAnims.walking["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        baseWalk8["south-west"] = nativeAnims.walking["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));
      }

      const baseIdle16 = {};
      const baseWalk16 = {};
      for (const dir of DIRS_8) {
        baseIdle16[dir] = doubleSequenceCrisp(baseIdle8[dir], true);
        baseWalk16[dir] = doubleSequenceCrisp(baseWalk8[dir], true);
      }

      // === 2. CRISP 1PX PIXEL-ART DRAWING PRIMITIVES ===
      function px(ctx, x, y, col, w = 1, h = 1) {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
      }

      function applyFaceExpression(canvas, dir, expr, dyOffset = 0) {
        if (dir === "north" || dir === "north-east" || dir === "north-west") return;
        const ctx = canvas.getContext("2d");
        const isWest = dir === "west" || dir === "south-west";
        const baseDir = dir === "south-west" ? "south-east" : dir === "west" ? "east" : dir;
        const lm = F[baseDir];
        if (!lm) return;

        const mx = (x, w = 1) => (isWest ? CELL - x - w : x);

        function paintEye(ex, ey, ew, eh, side) {
          const rx = mx(ex, ew);
          const ry = ey + dyOffset;
          px(ctx, rx, ry, P.skin, ew, eh);
          if (expr === "happy") {
            px(ctx, rx, ry + eh - 2, P.ink, 1, 1);
            px(ctx, rx + 1, ry + eh - 3, P.ink, Math.max(1, ew - 2), 1);
            px(ctx, rx + ew - 1, ry + eh - 2, P.ink, 1, 1);
          } else if (expr === "half") {
            // Half-closed gentle blink transition frame!
            px(ctx, rx, ry + Math.floor(eh * 0.5), P.ink, ew, 1);
            px(ctx, rx + 1, ry + Math.floor(eh * 0.5) + 1, P.skinMid, Math.max(1, ew - 2), 1);
          } else if (expr === "calm") {
            px(ctx, rx, ry + eh - 2, P.ink, ew, 1);
            px(ctx, rx + 1, ry + eh - 1, P.skinMid, Math.max(1, ew - 2), 1);
          } else if (expr === "sleep") {
            px(ctx, rx, ry + eh - 2, P.ink, ew, 1);
          } else if (expr === "wince") {
            const pointRight = side === "left";
            if (pointRight) {
              px(ctx, rx, ry + 1, P.ink, 1, 1);
              px(ctx, rx + 1, ry + 2, P.ink, Math.max(1, ew - 2), 1);
              px(ctx, rx, ry + 3, P.ink, 1, 1);
            } else {
              px(ctx, rx + ew - 1, ry + 1, P.ink, 1, 1);
              px(ctx, rx + 1, ry + 2, P.ink, Math.max(1, ew - 2), 1);
              px(ctx, rx + ew - 1, ry + 3, P.ink, 1, 1);
            }
          }
        }

        if (baseDir === "east") {
          paintEye(lm.eye[0], lm.eye[1], lm.eye[2], lm.eye[3], isWest ? "left" : "right");
          if (expr === "happy") px(ctx, mx(lm.cheek[0]), lm.cheek[1] + dyOffset, P.blush, 2, 1);
          if (expr === "wince") px(ctx, mx(lm.mouth[0]), lm.mouth[1] + dyOffset, P.ink, 1, 2);
        } else {
          paintEye(lm.lEye[0], lm.lEye[1], lm.lEye[2], lm.lEye[3], isWest ? "right" : "left");
          paintEye(lm.rEye[0], lm.rEye[1], lm.rEye[2], lm.rEye[3], isWest ? "left" : "right");
          if (expr === "happy") {
            px(ctx, mx(lm.lCheek[0], 2), lm.lCheek[1] + dyOffset, P.blush, 2, 1);
            px(ctx, mx(lm.rCheek[0], 2), lm.rCheek[1] + dyOffset, P.blush, 2, 1);
            px(ctx, mx(lm.mouth[0], 2), lm.mouth[1] + dyOffset, P.blush, 2, 1);
          } else if (expr === "wince") {
            px(ctx, mx(lm.mouth[0], 2), lm.mouth[1] + dyOffset, P.ink, 2, 1);
            px(ctx, mx(lm.mouth[0], 2), lm.mouth[1] + 1 + dyOffset, P.blush, 2, 1);
          }
        }
      }

      function drawRaisedArm(ctx, sx, sy, ex, ey, elbowX = null, elbowY = null) {
        const cx0 = elbowX !== null ? elbowX : Math.round((sx + ex) * 0.5 + (ex < sx ? -2 : 2));
        const cy0 = elbowY !== null ? elbowY : Math.round(Math.max(sy, ey) + 2);
        const steps = Math.max(Math.abs(ex - sx) + Math.abs(ey - sy), 8);
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const omt = 1 - t;
          const x = Math.round(omt * omt * sx + 2 * omt * t * cx0 + t * t * ex);
          const y = Math.round(omt * omt * sy + 2 * omt * t * cy0 + t * t * ey);
          pts.push([x, y, t]);
        }
        for (const [x, y] of pts) {
          px(ctx, x - 2, y - 1, P.ink, 5, 3);
          px(ctx, x - 1, y - 2, P.ink, 3, 5);
        }
        for (const [x, y, t] of pts) {
          const col = t > 0.78 ? P.cuff : t > 0.42 ? P.sleeveMid : P.sleeveDark;
          px(ctx, x - 1, y - 1, col, 2, 2);
        }
        px(ctx, ex - 2, ey - 2, P.ink, 4, 4);
        px(ctx, ex - 1, ey - 1, P.skin, 2, 2);
        px(ctx, ex, ey, P.skinMid, 1, 1);
      }

      function drawPixelStar(ctx, cx, cy, r, outer, mid, core, withOutline = false) {
        const px0 = Math.round(cx), py0 = Math.round(cy), ri = Math.round(r);
        if (ri <= 0) return;
        if (withOutline && ri >= 3) {
          ctx.fillStyle = P.ink;
          for (let i = -ri - 1; i <= ri + 1; i++) {
            ctx.fillRect(px0 + i, py0 - 1, 1, 3);
            ctx.fillRect(px0 - 1, py0 + i, 3, 1);
          }
        }
        ctx.fillStyle = outer;
        for (let i = -ri; i <= ri; i++) {
          ctx.fillRect(px0 + i, py0, 1, 1);
          ctx.fillRect(px0, py0 + i, 1, 1);
        }
        const diag = Math.max(1, Math.floor(ri * 0.45));
        for (let dy = -diag; dy <= diag; dy++) {
          for (let dx = -diag; dx <= diag; dx++) {
            if (Math.abs(dx) + Math.abs(dy) <= diag + 1) ctx.fillRect(px0 + dx, py0 + dy, 1, 1);
          }
        }
        const mr = Math.max(1, ri - 2);
        ctx.fillStyle = mid;
        for (let i = -mr; i <= mr; i++) {
          ctx.fillRect(px0 + i, py0, 1, 1);
          ctx.fillRect(px0, py0 + i, 1, 1);
        }
        ctx.fillStyle = core;
        ctx.fillRect(px0, py0, 1, 1);
        if (ri >= 4) {
          ctx.fillRect(px0 - 1, py0, 1, 1);
          ctx.fillRect(px0 + 1, py0, 1, 1);
          ctx.fillRect(px0, py0 - 1, 1, 1);
          ctx.fillRect(px0, py0 + 1, 1, 1);
        }
      }

      function drawPixelEllipseRing(ctx, cx, cy, rx, ry, outer, mid, core, tilt = 0, inkBorder = false) {
        const steps = 64;
        const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
        const pts = [];
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const lx = Math.cos(a) * rx;
          const ly = Math.sin(a) * ry;
          pts.push([Math.round(cx + lx * cosT - ly * sinT), Math.round(cy + lx * sinT + ly * cosT)]);
        }
        if (inkBorder) {
          ctx.fillStyle = P.ink;
          for (const [x, y] of pts) {
            ctx.fillRect(x - 2, y - 1, 5, 3);
            ctx.fillRect(x - 1, y - 2, 3, 5);
          }
        }
        ctx.fillStyle = outer;
        for (const [x, y] of pts) {
          ctx.fillRect(x - 1, y, 3, 1);
          ctx.fillRect(x, y - 1, 1, 3);
        }
        ctx.fillStyle = mid;
        for (const [x, y] of pts) ctx.fillRect(x, y, 2, 1);
        ctx.fillStyle = core;
        for (const [x, y] of pts) ctx.fillRect(x, y, 1, 1);
      }

      function drawPixelBubble(ctx, cx, cy, r, outer, hi) {
        const ri = Math.max(1, Math.round(r));
        const px0 = Math.round(cx), py0 = Math.round(cy);
        ctx.fillStyle = outer;
        for (let dy = -ri; dy <= ri; dy++) {
          for (let dx = -ri; dx <= ri; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 <= ri * ri && d2 >= (ri - 1.25) * (ri - 1.25)) ctx.fillRect(px0 + dx, py0 + dy, 1, 1);
          }
        }
        ctx.fillStyle = hi;
        ctx.fillRect(px0 - Math.max(0, ri - 1), py0 - Math.max(0, ri - 1), 1, 1);
      }

      function drawPixelSunHalo(ctx, cx, cy, r, spikeLen, rotOffset = 0) {
        const spikes = 12;
        for (let i = 0; i < spikes; i++) {
          const a = (i / spikes) * Math.PI * 2 + rotOffset;
          const len = i % 2 === 0 ? spikeLen : Math.max(3, Math.round(spikeLen * 0.58));
          for (let s = 1; s <= len + 1; s++) {
            const x = Math.round(cx + Math.cos(a) * (r + s));
            const y = Math.round(cy + Math.sin(a) * (r + s));
            px(ctx, x - 1, y, P.ink, 3, 1);
            px(ctx, x, y - 1, P.ink, 1, 3);
          }
        }
        drawPixelEllipseRing(ctx, cx, cy, r, r, P.vfxOuter, P.vfxGold, P.vfxCore, 0, true);
        for (let i = 0; i < spikes; i++) {
          const a = (i / spikes) * Math.PI * 2 + rotOffset;
          const len = i % 2 === 0 ? spikeLen : Math.max(3, Math.round(spikeLen * 0.58));
          for (let s = 1; s <= len; s++) {
            const x = Math.round(cx + Math.cos(a) * (r + s));
            const y = Math.round(cy + Math.sin(a) * (r + s));
            const col = s <= 2 ? P.vfxCore : s <= len - 1 ? P.vfxGold : P.vfxOuter;
            px(ctx, x, y, col, 1, 1);
            if (s <= 2 && i % 2 === 0) {
              px(ctx, x + Math.round(-Math.sin(a)), y + Math.round(Math.cos(a)), P.vfxGold, 1, 1);
            }
          }
        }
      }

      function tintFlashCrisp(canvas, flashRgb, amount) {
        const out = cloneCanvas(canvas);
        const ctx = out.getContext("2d", { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, CELL, CELL);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const eff = lum < 45 ? amount * 0.15 : amount;
          d[i] = Math.round(d[i] + (flashRgb[0] - d[i]) * eff);
          d[i + 1] = Math.round(d[i + 1] + (flashRgb[1] - d[i + 1]) * eff);
          d[i + 2] = Math.round(d[i + 2] + (flashRgb[2] - d[i + 2]) * eff);
        }
        ctx.putImageData(img, 0, 0);
        return out;
      }

      // === 3. TRUE ATHLETIC 16-FRAME 8-DIRECTIONAL RUNNING (REAL LEG STRIDE, PUMPING ARMS, BILLOWING SKIRT!) ===
      function drawPixelLimbSeg(ctx, x0, y0, x1, y1, colMain, colShade, thick = 2) {
        const steps = Math.max(Math.abs(x1 - x0) + Math.abs(y1 - y0), 4);
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          pts.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), t]);
        }
        // Crisp 1px dark outline
        for (const [x, y] of pts) {
          px(ctx, x - thick, y - thick + 1, P.ink, thick * 2 + 1, thick * 2 - 1);
          px(ctx, x - thick + 1, y - thick, P.ink, thick * 2 - 1, thick * 2 + 1);
        }
        // Solid inner fill
        for (const [x, y, t] of pts) {
          px(ctx, x - thick + 1, y - thick + 1, t > 0.55 ? colShade : colMain, thick * 2 - 1, thick * 2 - 1);
        }
      }

      function drawRunningLeg(ctx, hipX, hipY, kneeX, kneeY, footX, footY, shoeDirX = 0, isBack = false) {
        const stCol = isBack ? (P.stockingShade || P.cuff) : (P.stocking || P.cuff);
        const stShd = P.stockingShade || P.sleeveMid;
        const shDark = P.shoeDark || P.sleeveDark;
        const shMid = isBack ? shDark : (P.shoeMid || P.sleeveMid);
        // Thigh & shin in crisp pixel stockings
        drawPixelLimbSeg(ctx, hipX, hipY, kneeX, kneeY, stCol, stShd, 2);
        drawPixelLimbSeg(ctx, kneeX, kneeY, footX, footY, stCol, stShd, 2);
        // Crisp Mary Jane shoe / ankle boot at foot tip
        const toeOff = shoeDirX !== 0 ? shoeDirX : 0;
        const bx = Math.round(footX) - 2 + toeOff;
        const by = Math.round(footY) - 1;
        px(ctx, bx - 1, by - 1, P.ink, 7, 5);
        px(ctx, bx, by, shDark, 5, 3);
        px(ctx, bx + (shoeDirX < 0 ? 1 : 1), by, shMid, 3, 2);
        // Crisp white stocking cuff / ankle strap accent
        px(ctx, Math.round(footX) - 1, by - 1, stCol, 2, 1);
      }

      function drawBentRunArm(ctx, sx, sy, elbowX, elbowY, handX, handY, isBack = false) {
        const slMain = isBack ? P.sleeveDark : P.sleeveMid;
        const slDark = P.sleeveDark;
        const steps1 = Math.max(Math.abs(elbowX - sx) + Math.abs(elbowY - sy), 4);
        const steps2 = Math.max(Math.abs(handX - elbowX) + Math.abs(handY - elbowY), 4);
        const pts = [];
        for (let i = 0; i <= steps1; i++) {
          const t = i / steps1;
          pts.push([Math.round(sx + (elbowX - sx) * t), Math.round(sy + (elbowY - sy) * t), t * 0.5]);
        }
        for (let i = 1; i <= steps2; i++) {
          const t = i / steps2;
          pts.push([Math.round(elbowX + (handX - elbowX) * t), Math.round(elbowY + (handY - elbowY) * t), 0.5 + t * 0.5]);
        }
        for (const [x, y] of pts) {
          px(ctx, x - 2, y - 1, P.ink, 5, 3);
          px(ctx, x - 1, y - 2, P.ink, 3, 5);
        }
        for (const [x, y, t] of pts) {
          const col = t > 0.78 ? P.cuff : t > 0.35 ? slMain : slDark;
          px(ctx, x - 1, y - 1, col, 2, 2);
        }
        // Dainty fist/hand
        px(ctx, handX - 2, handY - 2, P.ink, 4, 4);
        px(ctx, handX - 1, handY - 1, isBack ? P.skinMid : P.skin, 2, 2);
      }

      function buildNativePixelRun16(walk16Frames, dir) {
        const isEast = dir.includes("east");
        const isWest = dir.includes("west");
        const isSouth = dir.includes("south");
        const isNorth = dir.includes("north");
        const isSide = (isEast || isWest) && !isSouth && !isNorth;
        const isDiag = (isEast || isWest) && (isSouth || isNorth);
        const leanSign = isEast ? 1 : isWest ? -1 : 0;
        const maxLean = isSide ? 4.8 : isDiag ? 3.5 : 0;
        const bodyH = cfg.nativeBodyH;
        const headTop = F.headTopY;
        const waistY = F.waistY;
        const shoulderBaseY = F.south.shoulderY;
        const skirtCutY = TARGET_FOOT_Y - 6; // Cleanly cut static narrow walk boots so real running legs shine!

        return walk16Frames.map((base, fIdx) => {
          const sData = base.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, CELL, CELL).data;
          const { c: out, ctx: outCtx } = makeCanvas(CELL, CELL);

          const phase = (fIdx / 16) * Math.PI * 2;
          const strideSin = Math.sin(phase); // +1 at f=4 (left stride peak), -1 at f=12 (right stride peak)
          const airArc = Math.abs(strideSin); // 0 at contact (f=0,8), 1 at airborne flight (f=4,12)
          // Real athletic run bounce: +1px contact squash -> -3px airborne flight peak!
          const by = Math.round(1.0 - airArc * 3.8);
          const frontBackSway = leanSign === 0 ? Math.round(strideSin * 1.4) : 0;

          // Compute exact articulated running leg & pumping arm coordinates for this direction + phase!
          const hipY = waistY + 6 + by;
          const shY = shoulderBaseY + by + 1;
          const shLean = Math.round(leanSign * (isSide ? 3.2 : isDiag ? 2.4 : 0));

          const backLegs = [];
          const frontLegs = [];
          const backArms = [];
          const frontArms = [];

          if (isSide || isDiag) {
            const xScale = isSide ? 1.0 : 0.78;
            const yDepth = isDiag ? (isSouth ? 1.5 : -1.5) : 0;
            // Two alternating legs: leg 0 swings with +strideSin, leg 1 swings with -strideSin
            const legSpecs = [strideSin, -strideSin].map((sw, idx) => {
              const fwd = Math.max(0, sw);
              const bwd = Math.max(0, -sw);
              const hipX = 56 + leanSign * (idx === 0 ? 1 : -1);
              const kneeX = Math.round(hipX + leanSign * (sw * 6.5 * xScale + 1.5));
              const kneeY = Math.round(hipY + 5 - fwd * 2.5 - bwd * 1.2);
              const footX = Math.round(hipX + leanSign * (sw * 10.5 * xScale - bwd * 2.5 * xScale));
              const footY = Math.round(TARGET_FOOT_Y - 1 + by * 0.45 - bwd * 7.2 - fwd * 1.6 + (idx === 0 ? yDepth : -yDepth));
              return { hipX, hipY, kneeX, kneeY, footX, footY, sw, isBack: idx === 1 };
            });
            // Depth order: draw rearward/far leg first behind dress, frontward leg closer
            backLegs.push(legSpecs[1]);
            frontLegs.push(legSpecs[0]);

            // Pumping bent arms opposite the legs (front arm swings with -strideSin, back arm with +strideSin)
            const fArmSw = -strideSin;
            const bArmSw = strideSin;
            const nearSx = 56 + shLean - leanSign * 1;
            const nearElX = Math.round(nearSx + leanSign * (fArmSw * 4.5 * xScale - 2.5));
            const nearElY = Math.round(shY + 7 - Math.abs(fArmSw) * 1.5);
            const nearHx = Math.round(nearElX + leanSign * (5.2 * xScale + fArmSw * 3.5 * xScale));
            const nearHy = Math.round(nearElY - 2.5 - Math.max(0, fArmSw) * 3.5);
            if (!isNorth) {
              frontArms.push([nearSx, shY, nearElX, nearElY, nearHx, nearHy, false]);
            } else {
              // On north-east / north-west, far arm pokes cleanly in front of torso silhouette
              frontArms.push([nearSx + leanSign * 4, shY, nearElX + leanSign * 4, nearElY, nearHx + leanSign * 4, nearHy, false]);
            }
            const farSx = 56 + shLean + leanSign * 5;
            const farElX = Math.round(farSx + leanSign * (bArmSw * 4.0 * xScale));
            const farElY = Math.round(shY + 6);
            const farHx = Math.round(farElX + leanSign * (4.5 * xScale + bArmSw * 3.0 * xScale));
            const farHy = Math.round(farElY - 2 - Math.max(0, bArmSw) * 3.0);
            backArms.push([farSx, shY, farElX, farElY, farHx, farHy, true]);
          } else {
            // Front (south) & Back (north): unmistakable alternating high-knee sprint + pumping elbows!
            const leftLift = Math.max(0, strideSin);   // f=1..7: left knee lifts high!
            const rightLift = Math.max(0, -strideSin); // f=9..15: right knee lifts high!
            const lHipX = 51 + frontBackSway;
            const rHipX = 61 + frontBackSway;
            const lFootY = Math.round(TARGET_FOOT_Y - 1 + (leftLift > 0.15 ? by * 0.4 - leftLift * 7.2 : 0));
            const rFootY = Math.round(TARGET_FOOT_Y - 1 + (rightLift > 0.15 ? by * 0.4 - rightLift * 7.2 : 0));
            const lKneeY = Math.round((hipY + lFootY) * 0.5 - leftLift * 1.5);
            const rKneeY = Math.round((hipY + rFootY) * 0.5 - rightLift * 1.5);
            // Lifted leg tucks behind when facing north, drives forward when facing south
            const lSpec = { hipX: lHipX, hipY, kneeX: lHipX - Math.round(leftLift * 1.2), kneeY: lKneeY, footX: lHipX - Math.round(leftLift * 1.5), footY: lFootY, isBack: isNorth && leftLift > 0.2 };
            const rSpec = { hipX: rHipX, hipY, kneeX: rHipX + Math.round(rightLift * 1.2), kneeY: rKneeY, footX: rHipX + Math.round(rightLift * 1.5), footY: rFootY, isBack: isNorth && rightLift > 0.2 };
            if (leftLift > rightLift) {
              backLegs.push(rSpec);
              frontLegs.push(lSpec);
            } else {
              backLegs.push(lSpec);
              frontLegs.push(rSpec);
            }
            // Pumping arms swinging opposite the knees!
            const lArmLift = rightLift;
            const rArmLift = leftLift;
            const lSx = 45 + frontBackSway;
            const rSx = 67 + frontBackSway;
            frontArms.push([
              lSx, shY,
              Math.round(lSx - 4 - lArmLift * 1.5), Math.round(shY + 6 - lArmLift * 3.5),
              Math.round(lSx - 2 + (isSouth ? lArmLift * 2 : -lArmLift * 1)), Math.round(shY + 7 - lArmLift * 6.5),
              false,
            ]);
            frontArms.push([
              rSx, shY,
              Math.round(rSx + 4 + rArmLift * 1.5), Math.round(shY + 6 - rArmLift * 3.5),
              Math.round(rSx + 2 + (isSouth ? -rArmLift * 2 : rArmLift * 1)), Math.round(shY + 7 - rArmLift * 6.5),
              false,
            ]);
          }

          // 1. Draw back-layer limbs (behind dress & torso!)
          for (const arm of backArms) drawBentRunArm(outCtx, ...arm);
          for (const leg of backLegs) drawRunningLeg(outCtx, leg.hipX, leg.hipY, leg.kneeX, leg.kneeY, leg.footX, leg.footY, leanSign, leg.isBack);

          // 2. Build inverse-mapped native PixelLab body (dynamic forward lean + billowing skirt hem + streaming hair/tail!)
          const { c: bodyLayer, ctx: bodyCtx } = makeCanvas(CELL, CELL);
          const outImg = bodyCtx.createImageData(CELL, CELL);
          const od = outImg.data;

          for (let dy = 0; dy < CELL; dy++) {
            const sy0 = dy - by;
            if (sy0 < 0 || sy0 >= CELL) continue;
            const hNorm = Math.max(0, Math.min(1, (TARGET_FOOT_Y - sy0) / bodyH));
            const leanDx = leanSign !== 0
              ? leanSign * Math.pow(hNorm, 1.1) * (maxLean + airArc * 0.9)
              : frontBackSway * (0.4 + 0.6 * hNorm);

            for (let dx = 0; dx < CELL; dx++) {
              let sx = dx - leanDx;
              let sy = sy0;

              if (leanSign !== 0) {
                // Stream long hair, whale tail & ribbons dramatically backward in the wind!
                const behind = leanSign > 0 ? Math.max(0, 55 - sx) : Math.max(0, sx - 57);
                if (behind > 0 && sy >= headTop + 10 && sy <= skirtCutY) {
                  const stretch = Math.min(6.2, behind * 0.28) + airArc * Math.min(1.6, behind * 0.1);
                  sx += leanSign * stretch;
                  sy -= Math.sin(phase * 2 + behind * 0.3) * Math.min(1.6, behind * 0.13);
                }
                // Billow & slightly lift skirt hem backward so running stockings & boots pop cleanly!
                if (sy >= waistY && sy <= skirtCutY) {
                  const tSk = (sy - waistY) / Math.max(1, skirtCutY - waistY);
                  sx += leanSign * tSk * (2.6 + airArc * 2.2);
                  sy += tSk * (2.2 + airArc * 1.4); // inverse +sy lifts the hem upward on screen!
                }
              } else {
                // Front/Back view: lively billowing hair/skirt flare + alternating hip swing
                const sideDist = Math.abs(sx - 56);
                if (sy >= headTop + 14 && sy <= skirtCutY && sideDist > 8) {
                  const flare = (1.2 + airArc * 2.0) * Math.min(1, (sideDist - 8) / 8);
                  sx += sx < 56 ? flare : -flare;
                }
                if (sy >= waistY && sy <= skirtCutY) {
                  const tSk = (sy - waistY) / Math.max(1, skirtCutY - waistY);
                  sx -= strideSin * tSk * 2.2;
                  sy += tSk * (1.8 + airArc * 1.4); // lift skirt hem slightly to reveal running knees!
                }
              }

              const ix = Math.round(sx);
              const iy = Math.round(sy);
              // Mask out static narrow walking boots below skirtCutY (replaced by real articulated running legs!)
              if (ix >= 0 && ix < CELL && iy >= 0 && iy < skirtCutY) {
                const si = (iy * CELL + ix) * 4;
                if (sData[si + 3] >= 128) {
                  const di = (dy * CELL + dx) * 4;
                  od[di] = sData[si];
                  od[di + 1] = sData[si + 1];
                  od[di + 2] = sData[si + 2];
                  od[di + 3] = 255;
                }
              }
            }
          }
          bodyCtx.putImageData(outImg, 0, 0);

          // 3. Draw front-driving leg right beneath skirt edge, then composite crisp native body on top (so skirt overlaps thighs naturally!), then front pumping arm!
          for (const leg of frontLegs) {
            drawRunningLeg(outCtx, leg.hipX, leg.hipY, leg.kneeX, leg.kneeY, leg.footX, leg.footY, leanSign, false);
          }
          outCtx.drawImage(bodyLayer, 0, 0);
          for (const arm of frontArms) drawBentRunArm(outCtx, ...arm);

          // 4. Crisp 3-frame ground dust puff + subtle anime speed streak on push-off beats (f=0..2 and f=8..10)
          const subBeat = fIdx % 8;
          const dustCol = cfg.theme === "ocean" ? "#bae6fd" : cfg.theme === "sunburst" ? "#fde68a" : "#e9d5ff";
          if (subBeat <= 2) {
            const dxBase = leanSign !== 0 ? 56 - leanSign * (13 + subBeat * 3) : (fIdx < 8 ? 46 : 65);
            const dyBase = TARGET_FOOT_Y - 2 - subBeat;
            if (subBeat === 0) {
              px(outCtx, dxBase - 1, dyBase - 1, P.ink, 5, 3);
              px(outCtx, dxBase, dyBase, dustCol, 3, 1);
              px(outCtx, dxBase, dyBase - 1, "#ffffff", 2, 1);
            } else if (subBeat === 1) {
              px(outCtx, dxBase, dyBase, dustCol, 2, 1);
              px(outCtx, dxBase - leanSign * 2, dyBase - 1, "#ffffff", 1, 1);
            } else {
              px(outCtx, dxBase - leanSign, dyBase - 1, dustCol, 1, 1);
            }
          }
          // Subtle crisp anime wind line trailing behind during airborne peak (f=3..5, 11..13)
          if (leanSign !== 0 && airArc > 0.72) {
            const wx = 56 - leanSign * (22 + Math.round(airArc * 4));
            const wy = waistY - 4 + (fIdx < 8 ? 0 : 4);
            px(outCtx, wx, wy, dustCol, 5, 1);
            px(outCtx, wx + leanSign * 2, wy + 5, "#ffffff", 3, 1);
          }

          return out;
        });
      }

      // === 4. ULTRA-FLUID 16-FRAME 8-DIRECTIONAL star_cast ===
      function buildNativeCast16(dir) {
        if (cfg.id === "jiqimao") {
          if (dir === "east" || dir === "north" || dir === "west") {
            return doubleSequenceCrisp(nativeAnims.star_cast[dir], false);
          }
          if (dir === "south") {
            const doubled = doubleSequenceCrisp(nativeAnims.star_cast.south, false);
            return doubled.map((fr, f) => {
              const p = f / 15;
              const swell = Math.sin(p * Math.PI);
              const ly = -Math.round(swell * 2.3);
              const c = shiftInt(fr, 0, ly);
              const ctx = c.getContext("2d");
              if (f >= 3 && f <= 12) {
                const r = Math.round(3 + swell * 4.5);
                drawPixelStar(ctx, 35, 58 + ly, r, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore);
                drawPixelStar(ctx, 77, 58 + ly, r, P.vfxOuter, P.vfxMid, P.vfxCore);
                if (swell > 0.72) {
                  drawPixelStar(ctx, 56, 31 + ly, Math.round(2 + swell * 2.5), P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore);
                }
              }
              return c;
            });
          }
        }

        const isNorth = dir.includes("north");
        const isSouth = dir.includes("south");
        const isEast = dir.includes("east");
        const isWest = dir.includes("west");
        const dirX = isEast ? 1 : isWest ? -1 : 0;
        const baseFrames = baseIdle16[dir];

        return Array.from({ length: 16 }, (_, f) => {
          const p = f / 15;
          const swell = Math.sin(p * Math.PI);
          // Smooth 16-step anticipation crouch -> graceful levitation -> soft landing!
          const ly = f === 0 ? 1 : f === 1 ? 0 : -Math.round(swell * 3.0);
          const base = shiftInt(baseFrames[f % baseFrames.length], 0, ly);
          const { c, ctx } = makeCanvas(CELL, CELL);
          const cx = 56;
          const headCy = F.headTopY + 14 + ly;
          const chestCy = TARGET_FOOT_Y - Math.round(cfg.nativeBodyH * 0.45) + ly;
          const shoulderY = (F.south?.shoulderY || 63) + ly;

          // Smooth continuous 16-step arm-raising arc!
          const raised = f >= 1 && f <= 14;
          const liftAmt = Math.round(swell * 10);
          let hand1, hand2;
          if (dir === "south" || dir === "north") {
            hand1 = [40 + Math.round((1 - swell) * 4), shoulderY - liftAmt + 3];
            hand2 = [72 - Math.round((1 - swell) * 4), shoulderY - liftAmt + 3];
          } else if (dir === "east" || dir === "west") {
            hand1 = [cx + dirX * Math.round(9 + swell * 7), shoulderY - Math.round(liftAmt * 0.65) + 4];
            hand2 = [cx + dirX * Math.round(7 + swell * 5), shoulderY - Math.round(liftAmt * 0.25) + 6];
          } else {
            hand1 = [cx + dirX * Math.round(10 + swell * 6), shoulderY - liftAmt + 4];
            hand2 = [cx - dirX * Math.round(8 + swell * 4), shoulderY - Math.round(liftAmt * 0.7) + 5];
          }

          const drawBackVfx = () => {
            if (cfg.theme === "sunburst" && f >= 3 && f <= 13) {
              if (!isEast && !isWest) {
                const rad = Math.round(7 + swell * 7.5);
                const spk = Math.round(3 + swell * 6.5);
                drawPixelSunHalo(ctx, cx, headCy - 1, rad, spk, p * 1.1);
              } else if (isSouth || isNorth) {
                const rad = Math.round(7 + swell * 6.5);
                const spk = Math.round(3 + swell * 5.5);
                drawPixelSunHalo(ctx, cx - dirX * 2, headCy - 1, rad, spk, p * 1.1);
              }
            }
            if (cfg.theme === "ocean" && isNorth && f >= 3 && f <= 13) {
              const rad = Math.round(9 + swell * 13);
              drawPixelEllipseRing(ctx, cx + dirX * 4, headCy - 4, rad, Math.round(rad * 0.42), P.vfxOuter, P.vfxMid, P.vfxCore, dirX * 0.2);
            }
            if (cfg.theme === "starlight" && isNorth && f >= 3 && f <= 12) {
              const r = Math.round(3 + swell * 5.5);
              drawPixelStar(ctx, cx + dirX * 16 - 16, headCy + 2, r, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore, true);
              drawPixelStar(ctx, cx + dirX * 16 + 16, headCy + 2, r, P.vfxOuter, P.vfxMid, P.vfxCore, true);
            }
          };

          const drawFrontVfx = () => {
            if (cfg.theme === "starlight") {
              if (f >= 2 && f <= 13) {
                const rMain = Math.round(3 + swell * 6.5);
                const rSub = Math.max(2, rMain - 2);
                if (!isNorth) {
                  drawPixelStar(ctx, hand1[0] + dirX * 2, hand1[1], rMain, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore, true);
                  drawPixelStar(ctx, hand2[0] - dirX * 1, hand2[1], rSub, P.vfxOuter, P.vfxMid, P.vfxCore, true);
                } else {
                  drawPixelStar(ctx, cx + dirX * 17, headCy + 4, rMain, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore, true);
                  drawPixelStar(ctx, cx - dirX * 15, headCy + 6, rSub, P.vfxOuter, P.vfxMid, P.vfxCore, true);
                }
                if (swell > 0.55) {
                  const spR = swell > 0.85 ? 3 : 2;
                  for (const [sx, sy] of [
                    [cx + dirX * 22, headCy - 8],
                    [cx - dirX * 16, headCy - 10],
                    [cx + dirX * 18, chestCy + 12],
                    [cx, headCy - 14],
                  ]) {
                    drawPixelStar(ctx, sx, sy, spR, P.vfxMid, P.vfxGoldMid, P.vfxCore);
                  }
                }
              }
            } else if (cfg.theme === "ocean") {
              if (f >= 2 && f <= 13) {
                if (!isNorth) {
                  if (f >= 3 && f <= 12) {
                    const hr = Math.round(7 + swell * 7.5);
                    drawPixelEllipseRing(ctx, cx + dirX * 2, F.headTopY - 4 + ly, hr, Math.max(3, Math.round(hr * 0.3)), P.vfxOuter, P.vfxMid, P.vfxCore, 0, true);
                  }
                  if (dir === "east" || dir === "west") {
                    const rY = Math.round(5 + swell * 11.5);
                    const rX = Math.max(3, Math.round(rY * 0.42));
                    const rxPos = cx + dirX * Math.round(14 + p * 12);
                    drawPixelEllipseRing(ctx, rxPos, chestCy - 2, rX, rY, P.vfxOuter, P.vfxMid, P.vfxCore, 0, true);
                    if (swell > 0.55) {
                      drawPixelEllipseRing(ctx, rxPos + dirX * 6, chestCy - 2, Math.max(2, rX - 2), Math.round(rY * 0.65), P.vfxMid, P.vfxHi, P.vfxCore);
                    }
                  } else {
                    const rBig = Math.round(4 + swell * 9.5);
                    const rSmall = Math.max(3, rBig - 3);
                    const tilt = (dirX !== 0 ? dirX * 0.32 : 0.25) + Math.sin(p * Math.PI * 2) * 0.08;
                    drawPixelEllipseRing(ctx, hand1[0] + dirX * 5, hand1[1] - 1, Math.round(rBig * 0.65), rBig, P.vfxOuter, P.vfxMid, P.vfxCore, tilt, true);
                    drawPixelEllipseRing(ctx, hand2[0] - dirX * 4, hand2[1] + 2, Math.round(rSmall * 0.65), rSmall, P.vfxOuter, P.vfxMid, P.vfxCore, -tilt, true);
                  }
                } else {
                  const rN = Math.round(4 + swell * 7.5);
                  drawPixelEllipseRing(ctx, cx + dirX * 14 + 14, chestCy - 4, Math.round(rN * 0.6), rN, P.vfxOuter, P.vfxMid, P.vfxCore, 0.25, true);
                  drawPixelEllipseRing(ctx, cx + dirX * 14 - 14, chestCy - 4, Math.round(rN * 0.6), rN, P.vfxOuter, P.vfxMid, P.vfxCore, -0.25, true);
                }
                for (let b = 0; b < 4; b++) {
                  const ba = (b / 4) * Math.PI * 2 + p * 3.2;
                  drawPixelBubble(ctx, cx + Math.cos(ba) * (16 + p * 12), chestCy - 4 + Math.sin(ba) * 14 - p * 10, b % 2 === 0 ? 2 : 1, P.vfxMid, P.vfxCore);
                }
              }
            } else if (cfg.theme === "sunburst") {
              if (f >= 2 && f <= 13) {
                if (dir === "east" || dir === "west") {
                  const rY = Math.round(5 + swell * 10.5);
                  const rX = Math.max(3, Math.round(rY * 0.45));
                  const rxPos = cx + dirX * Math.round(16 + swell * 6);
                  drawPixelEllipseRing(ctx, rxPos, chestCy - 2, rX, rY, P.vfxOuter, P.vfxGold, P.vfxCore, 0, true);
                  if (swell > 0.55) {
                    drawPixelStar(ctx, rxPos + dirX * 3, chestCy - 2, Math.round(4 + swell * 4.5), P.vfxOuter, P.vfxGold, P.vfxCore);
                  }
                } else {
                  const rOrb = Math.round(2.5 + swell * 4.5);
                  if (!isNorth) {
                    drawPixelStar(ctx, hand1[0] + dirX * 2, hand1[1], rOrb, P.vfxOuter, P.vfxGold, P.vfxCore, true);
                    drawPixelStar(ctx, hand2[0] - dirX * 1, hand2[1], Math.max(2, rOrb - 1), P.vfxOuter, P.vfxGold, P.vfxCore, true);
                  } else {
                    drawPixelStar(ctx, cx - 18, chestCy - 6, rOrb, P.vfxOuter, P.vfxGold, P.vfxCore, true);
                    drawPixelStar(ctx, cx + 18, chestCy - 6, rOrb, P.vfxOuter, P.vfxGold, P.vfxCore, true);
                  }
                }
                if (swell > 0.55) {
                  const spSide = dirX !== 0 ? dirX : 1;
                  drawPixelStar(ctx, cx + spSide * 22, headCy - 10, swell > 0.85 ? 3 : 2, P.vfxOuter, P.vfxGold, P.vfxCore);
                  drawPixelStar(ctx, cx - spSide * 21, headCy - 6, 2, P.vfxMid, P.vfxGold, P.vfxCore);
                }
              }
            }
          };

          drawBackVfx();
          ctx.drawImage(base, 0, 0);

          if (raised) {
            if (dir === "south") {
              drawRaisedArm(ctx, F.south.lArmX, shoulderY, hand1[0], hand1[1]);
              drawRaisedArm(ctx, F.south.rArmX, shoulderY, hand2[0], hand2[1]);
            } else if (dir === "north") {
              drawRaisedArm(ctx, 46, shoulderY, hand1[0], hand1[1]);
              drawRaisedArm(ctx, 66, shoulderY, hand2[0], hand2[1]);
            } else if (dir === "east" || dir === "west") {
              const armStart = dir === "east" ? F.east.armX : CELL - F.east.armX;
              drawRaisedArm(ctx, armStart, shoulderY, hand1[0], hand1[1]);
            } else {
              drawRaisedArm(ctx, cx + dirX * 6, shoulderY, hand1[0], hand1[1]);
              drawRaisedArm(ctx, cx - dirX * 7, shoulderY, hand2[0], hand2[1]);
            }
          }
          if (f === 3 || f === 4) applyFaceExpression(c, dir, "calm", ly);

          drawFrontVfx();
          return c;
        });
      }

      // === 5. ULTRA-FLUID 16-FRAME 8-DIRECTIONAL idle_emote (SILKY ARM ARCS, BLINKS, BOOK FLIP, BUBBLES!) ===
      function buildNativeEmote16(dir) {
        const isNorth = dir.includes("north");
        const isEast = dir.includes("east");
        const isWest = dir.includes("west");
        const dirX = isEast ? 1 : isWest ? -1 : 0;
        const baseFrames = baseIdle16[dir];
        const shoulderY = F.south.shoulderY;

        return Array.from({ length: 16 }, (_, f) => {
          const c = cloneCanvas(baseFrames[f === 0 || f === 15 ? 0 : f]);
          const ctx = c.getContext("2d");

          if (cfg.id === "jiqimao") {
            // 16f silky paw-raise -> lick paw -> happy ear-rub -> lower paw!
            if (f >= 1 && f <= 3) {
              if (!isNorth) {
                const t = f / 3;
                const sx = isWest ? 51 : isEast ? 61 : F.south.rArmX;
                const ex = Math.round(sx + ((isWest ? 52 : isEast ? 62 : 58) - sx) * t);
                const ey = Math.round(68 + (59 - 68) * t);
                drawRaisedArm(ctx, sx, shoulderY, ex, ey);
              }
            } else if (f >= 4 && f <= 7) {
              if (!isNorth) {
                const sx = isWest ? 51 : isEast ? 61 : F.south.rArmX;
                const ex = isWest ? 52 : isEast ? 62 : 58;
                const bob = f === 5 || f === 6 ? -1 : 0;
                drawRaisedArm(ctx, sx, shoulderY, ex, 59 + bob);
                const lm = dir === "south" ? F.south : dir === "east" || dir === "west" ? F.east : F["south-east"];
                const mx = isWest ? CELL - lm.mouth[0] - 2 : lm.mouth[0];
                px(ctx, mx, lm.mouth[1], P.tongue, 2, f === 5 || f === 6 ? 2 : 1);
                px(ctx, mx, lm.mouth[1], "#fda4af", 1, 1);
              } else {
                drawPixelStar(ctx, 68, 41 - (f - 4), f === 5 || f === 6 ? 3 : 2, P.vfxOuter, P.vfxMid, P.vfxCore);
              }
            } else if (f >= 8 && f <= 12) {
              applyFaceExpression(c, dir, f === 8 || f === 12 ? "half" : "happy", 0);
              if (!isNorth) {
                const sx = isWest ? 50 : isEast ? 62 : F.south.lArmX;
                const ex = isWest ? 48 : isEast ? 64 : 46;
                const elx = isWest ? 45 : isEast ? 67 : 41;
                const rub = f === 10 ? -2 : f === 9 || f === 11 ? -1 : 0;
                drawRaisedArm(ctx, sx, shoulderY, ex, 52 + rub, elx, 59);
              }
              if (f >= 9 && f <= 11) {
                drawPixelStar(ctx, isWest ? 39 : 73, 41 - (f - 9), f === 10 ? 3 : 2, P.vfxOuter, P.vfxGoldMid, P.vfxCore);
              }
            } else if (f === 13 || f === 14) {
              if (!isNorth) {
                const t = (15 - f) / 3;
                const sx = isWest ? 50 : isEast ? 62 : F.south.lArmX;
                const ex = Math.round(sx + ((isWest ? 48 : isEast ? 64 : 46) - sx) * t);
                const ey = Math.round(68 + (52 - 68) * t);
                drawRaisedArm(ctx, sx, shoulderY, ex, ey);
              }
            }
          } else if (cfg.id === "dafeiyu") {
            // 16f Graceful Royal-Maid Curtsy Bow: gently lifting both skirt sides with hands & dipping politely!
            const curtsyCurve = [0, 0.22, 0.50, 0.78, 0.95, 1.0, 1.0, 1.0, 1.0, 1.0, 0.92, 0.74, 0.50, 0.26, 0.10, 0];
            const k = curtsyCurve[f];
            const dip = Math.round(k * 2.4); // gentle polite curtsy dip while keeping shoes anchored at footY=92!
            const isSideDir = (isEast || isWest) && !dir.includes("south") && !isNorth;
            const flareMax = isSideDir ? 0.20 : (isEast || isWest) ? 0.24 : 0.29;

            if (k > 0.01) {
              const srcBase = baseFrames[0];
              const sData = srcBase.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, CELL, CELL).data;
              const outImg = ctx.createImageData(CELL, CELL);
              const od = outImg.data;
              const waistTop = 70;
              const hemBot = 86;

              for (let dy = 0; dy < CELL; dy++) {
                for (let dx = 0; dx < CELL; dx++) {
                  let sx = dx;
                  let sy = dy;

                  if (dy < waistTop + dip) {
                    // Upper body & head dip politely downward (zero horizontal face drift so eyes stay 100% crisp!)
                    sy = dy - dip;
                  } else if (dy <= hemBot + Math.round(dip * 0.4)) {
                    // Bell skirt widens gracefully outward & lifts gently upward where both hands pinch the sides!
                    const tSk = Math.max(0, Math.min(1, (dy - (waistTop + dip)) / Math.max(1, hemBot - waistTop)));
                    const scaleX = 1.0 + k * flareMax * (0.22 + 0.78 * tSk);
                    const relX = dx - 56;
                    sx = 56 + relX / scaleX;
                    const outerFrac = Math.max(0, Math.min(1, (Math.abs(relX) - 6) / 11));
                    // Lift outer skirt corners smoothly upward (+sy in inverse map lifts pixel up on canvas!)
                    sy = dy - dip * (1 - tSk * 0.65) + k * 2.4 * outerFrac * tSk;
                  } else {
                    // Dainty curtsy shoes stay grounded at footY=92 with a gentle tucked curtsy ankle step!
                    const isRightFoot = dx >= 56;
                    if (isRightFoot && !isSideDir) {
                      sx = dx + k * 1.5;
                      sy = dy + k * 0.8;
                    } else if (isSideDir) {
                      sx = dx - dirX * k * 1.1;
                    }
                  }

                  const ix = Math.round(sx);
                  const iy = Math.round(sy);
                  if (ix >= 0 && ix < CELL && iy >= 0 && iy < CELL) {
                    const si = (iy * CELL + ix) * 4;
                    if (sData[si + 3] >= 128) {
                      const di = (dy * CELL + dx) * 4;
                      od[di] = sData[si];
                      od[di + 1] = sData[si + 1];
                      od[di + 2] = sData[si + 2];
                      od[di + 3] = 255;
                    }
                  }
                }
              }
              ctx.putImageData(outImg, 0, 0);

              // Dainty proportional maid forearm & white lace cuff gently pinching the lifted skirt hem!
              const drawCurtsyHand = (elX, elY, handX, handY) => {
                const steps = Math.max(Math.abs(handX - elX) + Math.abs(handY - elY), 6);
                const pts = [];
                for (let i = 0; i <= steps; i++) {
                  const t = i / steps;
                  const x = Math.round(elX + (handX - elX) * t);
                  const y = Math.round(elY + (handY - elY) * t);
                  pts.push([x, y, t]);
                }
                for (const [x, y] of pts) {
                  px(ctx, x - 2, y - 1, P.ink, 5, 3);
                  px(ctx, x - 1, y - 2, P.ink, 3, 5);
                }
                for (const [x, y, t] of pts) {
                  const col = t > 0.55 ? P.cuff : t > 0.25 ? P.sleeveMid : P.sleeveDark;
                  px(ctx, x - 1, y - 1, col, 2, 2);
                }
                // Dainty pinched hand gently holding the lifted skirt ruffle!
                px(ctx, handX - 2, handY - 2, P.ink, 4, 4);
                px(ctx, handX - 1, handY - 1, P.skin, 2, 2);
                // Crisp lifted navy & white-lace skirt pinch fold tucked right beneath fingertips!
                const outward = handX < 56 ? -1 : 1;
                px(ctx, handX + outward - 1, handY + 1, P.ink, 4, 3);
                px(ctx, handX + outward, handY + 1, P.skirtMid, 2, 1);
                px(ctx, handX + outward, handY + 2, P.skirtTrim, 2, 1);
              };

              const elY = 69 + dip;
              if (dir === "south" || dir === "north") {
                const spread = Math.round(k * 3.8);
                const liftY = Math.round(77 - k * 1.8 + dip * 0.45);
                const lHx = 42 - spread;
                const rHx = 70 + spread;
                drawCurtsyHand(44 - Math.round(spread * 0.3), elY, lHx, liftY);
                drawCurtsyHand(68 + Math.round(spread * 0.3), elY, rHx, liftY);
                if (f >= 4 && f <= 11) {
                  const spBeat = f === 7 || f === 8 ? 2 : 1;
                  drawPixelStar(ctx, lHx - 3, liftY - 3 - ((f - 4) % 3), spBeat, P.vfxMid, P.vfxHi, P.vfxCore);
                  drawPixelStar(ctx, rHx + 3, liftY - 3 - ((f - 4 + 1) % 3), spBeat, P.vfxMid, P.vfxHi, P.vfxCore);
                }
              } else if (isSideDir) {
                const spread = Math.round(k * 3.2);
                const liftY = Math.round(77 - k * 1.8 + dip * 0.45);
                const nearElX = 56 + dirX * 2;
                const nearHx = 56 + dirX * (7 + spread);
                drawCurtsyHand(nearElX, elY, nearHx, liftY);
                if (f >= 4 && f <= 11) {
                  drawPixelStar(ctx, nearHx + dirX * 4, liftY - 3 - ((f - 4) % 3), f === 7 || f === 8 ? 2 : 1, P.vfxMid, P.vfxHi, P.vfxCore);
                }
              } else {
                // 3/4 diagonal views (SE/SW/NE/NW): dainty front & back hands pinching both skirt sides!
                const spread = Math.round(k * 3.4);
                const liftY = Math.round(77 - k * 1.8 + dip * 0.45);
                const frontHx = 56 + dirX * (10 + spread);
                const backHx = 56 - dirX * (9 + Math.round(spread * 0.8));
                drawCurtsyHand(56 + dirX * 8, elY, frontHx, liftY);
                drawCurtsyHand(56 - dirX * 8, elY, backHx, liftY);
                if (f >= 4 && f <= 11) {
                  const spBeat = f === 7 || f === 8 ? 2 : 1;
                  drawPixelStar(ctx, frontHx + dirX * 3, liftY - 3 - ((f - 4) % 3), spBeat, P.vfxMid, P.vfxHi, P.vfxCore);
                  drawPixelStar(ctx, backHx - dirX * 3, liftY - 2 - ((f - 4 + 1) % 3), 1, P.vfxMid, P.vfxHi, P.vfxCore);
                }
              }
            }

            // Gentle polite curtsy smile expression!
            if (f === 3 || f === 12) {
              applyFaceExpression(c, dir, "half", dip);
            } else if (f >= 4 && f <= 11) {
              applyFaceExpression(c, dir, "happy", dip);
            }
          } else if (cfg.id === "claude") {
            // 16f silky lift book -> calm read -> smooth 4-step page turn -> lower book!
            if (f >= 1 && f <= 14) {
              const liftProg = f <= 3 ? f / 3 : f >= 12 ? (15 - f) / 3 : 1;
              if (!isNorth) {
                const bx = Math.round(56 + dirX * 9 - 6);
                const by = Math.round(69 - liftProg * 5);
                px(ctx, bx - 1, by - 1, P.ink, 15, 11);
                px(ctx, bx, by + 1, P.bookCover, 13, 8);
                px(ctx, bx + 6, by + 1, P.bookSpine, 1, 8);
                px(ctx, bx + 1, by, P.bookPage, 5, 2);
                px(ctx, bx + 7, by, P.bookPage, 5, 2);
                px(ctx, bx + 6, by + 1, P.sleeveDark, 1, 1);
                // Iconic Claude Orange Sunburst Emblem
                px(ctx, bx + 5, by + 3, P.vfxOuter, 3, 5);
                px(ctx, bx + 4, by + 4, P.vfxOuter, 5, 3);
                px(ctx, bx + 5, by + 4, P.vfxGold, 3, 3);
                px(ctx, bx + 6, by + 5, P.vfxCore, 1, 1);
                // Hands holding book
                px(ctx, bx - 2, by + 4, P.ink, 3, 4);
                px(ctx, bx - 1, by + 5, P.skin, 2, 2);
                px(ctx, bx + 12, by + 4, P.ink, 3, 4);
                px(ctx, bx + 12, by + 5, P.skin, 2, 2);

                // Smooth 4-step curved page turn across f=8..11!
                if (f >= 8 && f <= 11) {
                  const pt = (f - 8) / 3;
                  const pxFlip = Math.round(bx + 10 - pt * 7);
                  const pyFlip = by - (f === 9 || f === 10 ? 2 : 1);
                  px(ctx, pxFlip - 1, pyFlip - 1, P.ink, 3, 3);
                  px(ctx, pxFlip, pyFlip, P.bookPage, 1, 2);
                }
              }
              if (f === 3 || f === 12) applyFaceExpression(c, dir, "half", 0);
              else if (f >= 4 && f <= 11) {
                applyFaceExpression(c, dir, "calm", 0);
                if (f >= 6 && f <= 10) {
                  drawPixelStar(ctx, 56 + dirX * 14 + (dirX === 0 ? 13 : 4), 50 - (f - 6), f === 8 ? 3 : 2, P.vfxOuter, P.vfxGold, P.vfxCore);
                }
              }
            }
          }

          return c;
        });
      }

      // === 6. ULTRA-RESPONSIVE 8-FRAME hurt ===
      function buildNativeHurt8(dir) {
        const base = baseIdle8[dir][0];
        const pushX = dir.includes("east") ? -3 : dir.includes("west") ? 3 : 0;
        const pushY = dir.includes("north") ? 1 : -1;
        const recoilCurve = [0.4, 0.85, 1.0, 0.9, 0.65, 0.4, 0.15, 0];
        const flashCurve = [0.25, 0.55, 0.62, 0.45, 0.30, 0.18, 0.08, 0];

        return recoilCurve.map((rk, f) => {
          const dx = Math.round(pushX * rk);
          const dy = Math.round(pushY * rk);
          const col = f === 1 || f === 2 ? [255, 255, 255] : P.flashRgb;
          const c = flashCurve[f] > 0 ? tintFlashCrisp(shiftInt(base, dx, dy), col, flashCurve[f]) : shiftInt(base, dx, dy);
          if (f >= 1 && f <= 5) applyFaceExpression(c, dir, "wince", dy);
          if (f >= 1 && f <= 5) {
            const sx = 56 - pushX * 3 + (pushX === 0 ? 12 : 0);
            const sy = TARGET_FOOT_Y - Math.round(cfg.nativeBodyH * 0.54);
            const r = f === 2 ? 6 : f === 1 || f === 3 ? 5 : 3;
            drawPixelStar(c.getContext("2d"), sx, sy, r, P.vfxOuter, P.vfxMid, "#ffffff", f <= 3);
          }
          return c;
        });
      }

      // === 7. CINEMATIC 16-FRAME death (GRADUAL KNEEL -> COLLAPSE -> SILKY 9-STEP UPWARD PIXEL DISSOLVE!) ===
      function buildNativeDeath16(dir) {
        const base = baseIdle8[dir][0];
        const pushX = dir.includes("east") ? -2 : dir.includes("west") ? 2 : 0;
        const waistY = F.waistY;

        function makeCrouchFrame(dropPx, expr, flashAmt = 0) {
          const { c, ctx } = makeCanvas(CELL, CELL);
          const comp = Math.round(dropPx * 0.72);
          ctx.drawImage(base, 0, waistY, CELL, TARGET_FOOT_Y - waistY + 1, 0, waistY + comp, CELL, Math.max(3, TARGET_FOOT_Y - waistY - comp + 1));
          ctx.drawImage(base, 0, 0, CELL, waistY + 2, 0, dropPx, CELL, waistY + 2);
          applyFaceExpression(c, dir, expr, dropPx);
          return flashAmt > 0 ? tintFlashCrisp(c, P.flashRgb, flashAmt) : c;
        }

        const frames = [
          // f0..f1: hit recoil stagger
          tintFlashCrisp(shiftInt(base, pushX, -1), P.flashRgb, 0.42),
          tintFlashCrisp(shiftInt(base, Math.round(pushX * 0.5), 0), P.flashRgb, 0.25),
          // f2..f6: smooth gradual kneeling & collapse!
          makeCrouchFrame(4, "wince", 0.12),
          makeCrouchFrame(8, "half", 0),
          makeCrouchFrame(11, "sleep", 0),
          makeCrouchFrame(15, "sleep", 0),
          makeCrouchFrame(18, "sleep", 0),
        ];
        applyFaceExpression(frames[0], dir, "wince", -1);
        applyFaceExpression(frames[1], dir, "wince", 0);

        const collapsed = frames[6];

        // f7..f15: silky 9-frame upward pixel dissolve!
        for (let step = 0; step < 9; step++) {
          const p = (step + 1) / 9; // 0.11 .. 1.0
          const keepRatio = Math.max(0, 1.0 - p * 1.15);
          const risePx = Math.round(p * 30);
          const out = cloneCanvas(collapsed);
          const ctx = out.getContext("2d", { willReadFrequently: true });
          const img = ctx.getImageData(0, 0, CELL, CELL);
          const d = img.data;
          const lifted = [];
          for (let y = 0; y < CELL; y++) {
            for (let x = 0; x < CELL; x++) {
              const i = (y * CELL + x) * 4;
              if (d[i + 3] < 128) continue;
              const h = ((x * 73 + y * 151) % 97) / 97;
              const topBias = Math.max(0, (TARGET_FOOT_Y - y) / 48) * 0.35;
              if (h + topBias > keepRatio) {
                d[i + 3] = 0;
                if ((x * 31 + y * 17) % 17 === 0) lifted.push([x, y]);
              } else {
                const tint = Math.min(0.75, p * 0.85);
                d[i] = Math.round(d[i] + (P.flashRgb[0] - d[i]) * tint);
                d[i + 1] = Math.round(d[i + 1] + (P.flashRgb[1] - d[i + 1]) * tint);
                d[i + 2] = Math.round(d[i + 2] + (P.flashRgb[2] - d[i + 2]) * tint);
              }
            }
          }
          ctx.putImageData(img, 0, 0);
          const countTarget = Math.round(Math.sin(p * Math.PI) * 24) + 6;
          const stride = Math.max(1, Math.floor(lifted.length / Math.max(1, countTarget)));
          for (let k = 0; k < lifted.length; k += stride) {
            const [lx, ly] = lifted[k];
            const ry = Math.max(10, ly - risePx - (k % 9));
            const rx = lx + Math.round(Math.sin(p * 6 + k) * 2);
            if (cfg.theme === "ocean") {
              drawPixelBubble(ctx, rx, ry, k % 2 === 0 && p < 0.8 ? 2 : 1, P.vfxMid, P.vfxCore);
            } else if (cfg.theme === "sunburst") {
              if (k % 3 === 0 && p < 0.85) drawPixelStar(ctx, rx, ry, 2, P.vfxOuter, P.vfxGold, P.vfxCore);
              else px(ctx, rx, ry, k % 2 === 0 ? P.vfxGold : P.vfxMid, p < 0.75 ? 2 : 1, p < 0.75 ? 2 : 1);
            } else {
              if (k % 3 === 0 && p < 0.85) drawPixelStar(ctx, rx, ry, 2, P.vfxOuter, P.vfxGoldMid, P.vfxCore);
              else px(ctx, rx, ry, k % 2 === 0 ? P.vfxMid : P.vfxGoldMid, p < 0.75 ? 2 : 1, p < 0.75 ? 2 : 1);
            }
          }
          frames.push(out);
        }

        return frames;
      }

      // === ASSEMBLE ALL 7 ACTIONS × 8 DIRECTIONS (16-FRAME ULTRA-FLUID!) ===
      const finalAnims = {};
      for (const a of REQUIRED_ACTIONS) finalAnims[a] = {};

      for (const dir of DIRS_8) {
        finalAnims.idle[dir] = baseIdle16[dir];
        finalAnims.walking[dir] = baseWalk16[dir];
        if (cfg.id === "jiqimao") {
          const run8 = dir === "south"
            ? nativeAnims.running.south.map((fr, idx) => {
                const box = measureBBox(fr, 40);
                if (!box) return fr;
                const wantFoot = TARGET_FOOT_Y - (idx % 2 === 1 ? 1 : 0);
                return shiftInt(fr, 0, wantFoot - box.maxY);
              })
            : nativeAnims.running[dir];
          finalAnims.running[dir] = doubleSequenceCrisp(run8, true);
        } else {
          finalAnims.running[dir] = buildNativePixelRun16(baseWalk16[dir], dir);
        }
        finalAnims.star_cast[dir] = buildNativeCast16(dir);
        finalAnims.idle_emote[dir] = buildNativeEmote16(dir);
        finalAnims.hurt[dir] = buildNativeHurt8(dir);
        finalAnims.death[dir] = buildNativeDeath16(dir);
      }

      // === PACK INTO 16-COLUMN × 57-ROW UNIFIED 112×112 SPRITESHEET ===
      const totalRows = 1 + REQUIRED_ACTIONS.length * DIRS_8.length;
      const sheetW = COLS * CELL; // 1792px
      const sheetH = totalRows * CELL; // 6384px
      const { c: outSheet, ctx: outCtx } = makeCanvas(sheetW, sheetH);

      const rowsMeta = [
        { row: 0, type: "rotations", frame_count: 8, directions: [...DIRS_8] },
      ];
      DIRS_8.forEach((dir, col) => {
        if (nativeRotations[dir]) outCtx.drawImage(nativeRotations[dir], col * CELL, 0);
      });

      let curRow = 1;
      let verifiedCount = 0;
      for (const animName of REQUIRED_ACTIONS) {
        for (const dir of DIRS_8) {
          const frames = finalAnims[animName]?.[dir];
          if (!frames || frames.length === 0) throw new Error(`Missing ${cfg.id}/${animName}/${dir}`);
          const fc = Math.min(COLS, frames.length);
          for (let f = 0; f < fc; f++) outCtx.drawImage(frames[f], f * CELL, curRow * CELL);
          rowsMeta.push({
            row: curRow,
            type: "animation",
            frame_count: fc,
            animation: animName,
            animation_group_id: `native-16f-v6-${cfg.id}-${animName}`,
            direction: dir,
          });
          curRow++;
          verifiedCount++;
        }
      }

      // Quick 16-frame strip QA image (run/south, run/east, run/SE, emote/S, emote/SE)
      const qaRows = [
        { lbl: "run/south (16f)", frames: finalAnims.running.south },
        { lbl: "run/east (16f)", frames: finalAnims.running.east },
        { lbl: "run/SE (16f)", frames: finalAnims.running["south-east"] },
        { lbl: "emote/S (16f)", frames: finalAnims.idle_emote.south },
        { lbl: "emote/SE (16f)", frames: finalAnims.idle_emote["south-east"] },
      ];
      const qaCell = 76;
      const { c: qaC, ctx: qaCtx } = makeCanvas(130 + 16 * qaCell, 28 + qaRows.length * qaCell);
      qaCtx.fillStyle = "#161326"; qaCtx.fillRect(0, 0, qaC.width, qaC.height);
      qaCtx.fillStyle = "#fde047"; qaCtx.font = "bold 15px monospace";
      qaCtx.fillText(`${cfg.name} — 16-FRAME ULTRA-FLUID PIXEL STRIP QA`, 10, 20);
      qaRows.forEach((qr, idx) => {
        const y0 = 28 + idx * qaCell;
        qaCtx.strokeStyle = "rgba(180,160,255,0.2)"; qaCtx.strokeRect(0, y0, qaC.width, qaCell);
        qaCtx.fillStyle = "#e9d5ff"; qaCtx.font = "12px monospace"; qaCtx.fillText(qr.lbl, 8, y0 + 42);
        qr.frames.forEach((fr, fi) => {
          qaCtx.drawImage(fr, 18, 22, 76, 76, 130 + fi * qaCell, y0, qaCell, qaCell);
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
        native_consistent_16f: true,
        verified_sequences: verifiedCount,
      };

      return {
        pngBase64: outSheet.toDataURL("image/png").split(",")[1],
        qaBase64: qaC.toDataURL("image/png").split(",")[1],
        meta: outMeta,
        verifiedCount,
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
      }
    }
    fs.writeFileSync(cfg.outJson, JSON.stringify(result.meta, null, 2));
    fs.writeFileSync(cfg.qaOut, Buffer.from(result.qaBase64, "base64"));

    const kb = (fs.statSync(cfg.outPng).size / 1024).toFixed(1);
    console.log(`  WROTE ${path.relative(PROJECT_ROOT, cfg.outPng)} (${result.sheetW}x${result.sheetH}, ${kb} KB) | ${result.verifiedCount}/56 verified!`);
    summary.push({ id: cfg.id, sequences: result.verifiedCount, kb });
  }

  await browser.close();
  const totalSeq = summary.reduce((s, x) => s + x.sequences, 0);
  console.log(`\n=== ALL 3 HEROES COMPLETE: ${totalSeq}/168 16-FRAME directional sequences verified ===`);
  if (totalSeq !== 168) throw new Error(`Expected 168 sequences, got ${totalSeq}`);
}

main().catch((err) => {
  console.error("BUILD HERO SHEETS FAILED:", err);
  process.exit(1);
});
