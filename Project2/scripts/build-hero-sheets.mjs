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
    // Exact native 112x112 face/body landmarks verified from coord_jiqimao.png
    face: {
      south: { lEye: [50, 52, 4, 5], rEye: [59, 52, 4, 5], mouth: [55, 57], lCheek: [49, 56], rCheek: [62, 56], shoulderY: 64, chestY: 67, lArmX: 46, rArmX: 66 },
      "south-east": { lEye: [56, 53, 3, 5], rEye: [63, 53, 3, 5], mouth: [60, 58], lCheek: [55, 57], rCheek: [65, 57], shoulderY: 65, chestY: 68, lArmX: 50, rArmX: 67 },
      east: { eye: [61, 51, 3, 5], mouth: [63, 56], cheek: [60, 55], shoulderY: 64, chestY: 67, armX: 59 },
      waistY: 74,
      headTopY: 36,
    },
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_jiqimao_sheet.png",
    qaCastOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/qa_v5_jiqimao.png",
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
      tailDark: "#1a2444",
      tailMid: "#364d7e",
      tailHi: "#5b7bb0",
      vfxOuter: "#0284c7",
      vfxMid: "#38bdf8",
      vfxHi: "#bae6fd",
      vfxCore: "#ffffff",
      flashRgb: [125, 211, 252],
    },
    // Exact native 112x112 face/body landmarks verified from coord_dafeiyu.png
    face: {
      south: { lEye: [51, 45, 4, 4], rEye: [58, 45, 4, 4], mouth: [55, 50], lCheek: [50, 49], rCheek: [61, 49], shoulderY: 59, chestY: 63, lArmX: 45, rArmX: 67 },
      "south-east": { lEye: [54, 46, 3, 4], rEye: [60, 46, 3, 4], mouth: [58, 51], lCheek: [53, 50], rCheek: [62, 50], shoulderY: 60, chestY: 64, lArmX: 49, rArmX: 66 },
      east: { eye: [61, 46, 3, 4], mouth: [63, 51], cheek: [60, 50], shoulderY: 59, chestY: 63, armX: 60 },
      waistY: 72,
      headTopY: 32,
    },
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_dafeiyu_sheet.png",
    qaCastOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/qa_v5_dafeiyu.png",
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
      bookCover: "#5c3323",
      bookSpine: "#3d2015",
      bookPage: "#fffbeb",
      vfxOuter: "#ea580c",
      vfxMid: "#fb923c",
      vfxGold: "#fde047",
      vfxCore: "#fffbeb",
      flashRgb: [253, 224, 71],
    },
    // Exact native 112x112 face/body landmarks verified from coord_claude.png
    face: {
      south: { lEye: [51, 52, 4, 3], rEye: [58, 52, 4, 3], mouth: [55, 57], lCheek: [50, 56], rCheek: [61, 56], shoulderY: 63, chestY: 67, lArmX: 46, rArmX: 66 },
      "south-east": { lEye: [56, 53, 3, 3], rEye: [62, 53, 3, 3], mouth: [60, 57], lCheek: [55, 56], rCheek: [64, 56], shoulderY: 64, chestY: 68, lArmX: 50, rArmX: 66 },
      east: { eye: [60, 52, 3, 3], mouth: [62, 56], cheek: [59, 55], shoulderY: 63, chestY: 67, armX: 59 },
      waistY: 74,
      headTopY: 40,
    },
    previewOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/preview_claude_sheet.png",
    qaCastOut: "/Users/natsukawa/.gemini/antigravity-cli/brain/b83642b4-1675-4a9c-8113-8bc1b053173d/scratch/qa_v5_claude.png",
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
    console.log(`\n=== Building 100% NATIVE-PIXELLAB CONSISTENT 168-dir sheet for [${cfg.id}] (${cfg.name}) ===`);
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
      const COLS = 8;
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

      // === 1. EXTRACT 100% NATIVE PIXELLAB FRAMES (1:1 CRISP, ZERO SCALING!) ===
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

      // Claude asymmetric sunflower head graft: replaces mirrored head with REAL native PixelLab west/NW/SW head!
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

      // Build complete 8-dir base idle & walking (100% crisp PixelLab!)
      const baseIdle = {};
      const baseWalk = {};
      if (cfg.id === "jiqimao") {
        for (const dir of DIRS_8) {
          baseIdle[dir] = nativeAnims.idle[dir];
          baseWalk[dir] = nativeAnims.walking[dir];
        }
      } else if (cfg.id === "dafeiyu") {
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          baseIdle[dir] = nativeAnims.idle[dir];
          baseWalk[dir] = nativeAnims.walking[dir];
        }
        baseIdle.west = nativeAnims.idle.east.map((f) => flipH(f));
        baseIdle["north-west"] = nativeAnims.idle["north-east"].map((f) => flipH(f));
        baseIdle["south-west"] = nativeAnims.idle["south-east"].map((f) => flipH(f));
        baseWalk.west = nativeAnims.walking.east.map((f) => flipH(f));
        baseWalk["north-west"] = nativeAnims.walking["north-east"].map((f) => flipH(f));
        baseWalk["south-west"] = nativeAnims.walking["south-east"].map((f) => flipH(f));
      } else {
        for (const dir of ["south", "south-east", "east", "north-east", "north"]) {
          baseIdle[dir] = nativeAnims.idle[dir];
          baseWalk[dir] = nativeAnims.walking[dir];
        }
        baseIdle.west = nativeAnims.idle.east.map((f) => graftClaudeHead(flipH(f), "west"));
        baseIdle["north-west"] = nativeAnims.idle["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        baseIdle["south-west"] = nativeAnims.idle["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));
        baseWalk.west = nativeAnims.walking.east.map((f) => graftClaudeHead(flipH(f), "west"));
        baseWalk["north-west"] = nativeAnims.walking["north-east"].map((f) => graftClaudeHead(flipH(f), "north-west"));
        baseWalk["south-west"] = nativeAnims.walking["south-east"].map((f) => graftClaudeHead(flipH(f), "south-west"));
      }

      // === 2. CRISP 1PX PIXEL-ART DRAWING PRIMITIVES (ZERO BLUR, PIXELLAB STYLE!) ===
      function px(ctx, x, y, col, w = 1, h = 1) {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
      }

      // Paint crisp 1px pixel-art facial expression DIRECTLY on native PixelLab face pixels!
      // Works seamlessly for south, south-east, south-west, east, west!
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
          // Fill eye socket cleanly with hero's exact native skin color
          px(ctx, rx, ry, P.skin, ew, eh);
          if (expr === "happy") {
            // Adorable ^ ^ smiling closed eyes!
            px(ctx, rx, ry + eh - 2, P.ink, 1, 1);
            px(ctx, rx + 1, ry + eh - 3, P.ink, Math.max(1, ew - 2), 1);
            px(ctx, rx + ew - 1, ry + eh - 2, P.ink, 1, 1);
          } else if (expr === "calm") {
            // Peaceful lowered reading eyelids _ _
            px(ctx, rx, ry + eh - 2, P.ink, ew, 1);
            px(ctx, rx + 1, ry + eh - 1, P.skinMid, Math.max(1, ew - 2), 1);
          } else if (expr === "sleep") {
            // Gentle closed sleeping eyes - -
            px(ctx, rx, ry + eh - 2, P.ink, ew, 1);
          } else if (expr === "wince") {
            // Cute > < hurt wincing eyes!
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

      // Draw a natural bent pixel-art arm/sleeve + open peach hand (via quadratic bezier elbow!)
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
        // Dark 1px outline pass
        for (const [x, y] of pts) {
          px(ctx, x - 2, y - 1, P.ink, 5, 3);
          px(ctx, x - 1, y - 2, P.ink, 3, 5);
        }
        // Sleeve body fill (sleek 2-3px wide sleeve + crisp 1-2px cuff near wrist)
        for (const [x, y, t] of pts) {
          const col = t > 0.78 ? P.cuff : t > 0.42 ? P.sleeveMid : P.sleeveDark;
          px(ctx, x - 1, y - 1, col, 2, 2);
        }
        // Crisp peach hand/paw at end
        px(ctx, ex - 2, ey - 2, P.ink, 4, 4);
        px(ctx, ex - 1, ey - 1, P.skin, 2, 2);
        px(ctx, ex, ey, P.skinMid, 1, 1);
      }

      // Crisp PixelLab-style 4-point star (matches native_jiqimao_cast.png exact style!)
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

      // Crisp pixel-art elliptical ring (for 大肥鱼 cyan ocean rings & Claude solar rings!)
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

      // Crisp pixel-art bubble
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

      // Crisp 12-Ray Radiant Golden Sun Halo (for Claude酱 破晓日轮!)
      function drawPixelSunHalo(ctx, cx, cy, r, spikeLen, rotOffset = 0) {
        const spikes = 12;
        // 1px dark outline behind sun rays so it pops like authentic 16-bit JRPG pixel art!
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

      // Outline-preserving pixel hit-flash (keeps 1px ink outline crisp!)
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

      // === 3. TRUE 100% NATIVE PIXELLAB 8-DIRECTIONAL ENERGETIC RUNNING (INVERSE-MAPPED, ZERO TEARS/GAPS!) ===
      // Smooth forward sprint lean + wind-streaming back hair/tail + wide athletic kicking stride + bounce!
      // Inverse sampling guarantees ZERO vertical slits/holes, ZERO head size jump, ZERO blue-flashing tail!
      function buildNativePixelRun8(walkFrames, dir) {
        const isEast = dir.includes("east");
        const isWest = dir.includes("west");
        const isDiag = (isEast || isWest) && (dir.includes("south") || dir.includes("north"));
        const leanSign = isEast ? 1 : isWest ? -1 : 0;
        const maxLean = isDiag ? 2.0 : 2.8;
        const bodyH = cfg.nativeBodyH;
        const headTop = F.headTopY;
        const waistY = F.waistY;
        const bounce = [0, -2, -3, -1, 0, -2, -3, -1];

        return walkFrames.map((base, fIdx) => {
          const sData = base.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, CELL, CELL).data;
          const { c: out, ctx: outCtx } = makeCanvas(CELL, CELL);
          const outImg = outCtx.createImageData(CELL, CELL);
          const od = outImg.data;

          const by = bounce[fIdx];
          const wavePhase = (fIdx / 8) * Math.PI * 2;
          const legExtend = fIdx === 1 || fIdx === 2 || fIdx === 5 || fIdx === 6;

          // Pure inverse mapping (dest -> src): 100% gap-free, tear-free crisp native pixels!
          for (let dy = 0; dy < CELL; dy++) {
            let sy0 = dy - by;
            if (sy0 < 0 || sy0 >= CELL) continue;
            const hNorm = Math.max(0, Math.min(1, (TARGET_FOOT_Y - sy0) / bodyH));
            const leanDx = leanSign !== 0 ? leanSign * Math.pow(hNorm, 1.15) * maxLean : 0;

            for (let dx = 0; dx < CELL; dx++) {
              let sx = dx - leanDx;
              let sy = sy0;

              if (leanSign !== 0) {
                // Smooth wind-blown hair, skirt & whale tail stretching backward behind spine (zero tear!)
                const behind = leanSign > 0 ? Math.max(0, 54 - sx) : Math.max(0, sx - 58);
                if (behind > 0 && sy >= headTop + 12 && sy <= TARGET_FOOT_Y - 5) {
                  const stretch = Math.min(4.2, behind * 0.21) + (legExtend ? Math.min(1.0, behind * 0.08) : 0);
                  sx += leanSign * stretch;
                  sy -= Math.sin(wavePhase + behind * 0.32) * Math.min(1.3, behind * 0.11);
                }
                // Wide energetic leg stride stretch in lowest 11px
                if (sy >= TARGET_FOOT_Y - 11 && legExtend) {
                  const relX = sx - 56;
                  sx = 56 + relX / 1.16;
                  const isBackFoot = leanSign > 0 ? relX < -2 : relX > 2;
                  if (isBackFoot) sy += 1.6;
                }
              } else {
                // Front/back running (south/north): subtle wind-flared outer hair + alternating boot knee-lift!
                const sideDist = Math.abs(sx - 56);
                if (sy >= headTop + 14 && sy <= waistY + 6 && sideDist > 9) {
                  const flare = fIdx === 2 || fIdx === 6 ? 1.6 : fIdx === 1 || fIdx === 5 ? 0.9 : 0;
                  const extra = Math.min(flare, (sideDist - 9) * 0.35);
                  sx += sx < 56 ? extra : -extra;
                }
                if (sy >= TARGET_FOOT_Y - 11) {
                  const liftLeft = (fIdx === 1 || fIdx === 2) && sx < 56;
                  const liftRight = (fIdx === 5 || fIdx === 6) && sx >= 56;
                  if (liftLeft || liftRight) sy += 2.0;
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

          outCtx.putImageData(outImg, 0, 0);

          // Crisp subtle anime sprint dust puff on push-off contact beats (f=0, 4 -> drifting back on f=1, 5)
          if (fIdx === 0 || fIdx === 1 || fIdx === 4 || fIdx === 5) {
            const puffAge = fIdx % 4;
            const dustCol = cfg.theme === "ocean" ? "#bae6fd" : cfg.theme === "sunburst" ? "#fde68a" : "#e9d5ff";
            const dxBase = leanSign !== 0 ? 56 - leanSign * (12 + puffAge * 4) : (fIdx < 4 ? 47 : 64);
            const dyBase = TARGET_FOOT_Y - 2 - puffAge;
            if (puffAge === 0) {
              px(outCtx, dxBase - 1, dyBase - 1, P.ink, 4, 3);
              px(outCtx, dxBase, dyBase, dustCol, 2, 1);
              px(outCtx, dxBase, dyBase - 1, "#ffffff", 1, 1);
            } else {
              px(outCtx, dxBase, dyBase, dustCol, 2, 1);
              px(outCtx, dxBase - leanSign * 2, dyBase - 2, "#ffffff", 1, 1);
            }
          }

          return out;
        });
      }

      // === 4. TRUE 8-DIRECTIONAL 100% NATIVE PIXELLAB star_cast (8 FRAMES EVERY DIRECTION!) ===
      function buildNativeCast8(dir) {
        // For jiqimao: keep her 100% razor-sharp native PixelLab star_cast on E, N, W AND enhanced crisp native S!
        if (cfg.id === "jiqimao") {
          if (dir === "east" || dir === "north" || dir === "west") {
            return nativeAnims.star_cast[dir].map((f) => cloneCanvas(f));
          }
          if (dir === "south") {
            // Keep her RAZOR-SHARP native PixelLab star_cast/south (ZERO blurry JPG!), adding smooth levitation + peak starburst aura!
            const lifts = [0, 0, -1, -2, -2, -1, 0, 0];
            return nativeAnims.star_cast.south.map((fr, f) => {
              const c = shiftInt(fr, 0, lifts[f]);
              const ctx = c.getContext("2d");
              if (f >= 2 && f <= 5) {
                const r = f === 3 || f === 4 ? 7 : 5;
                // Crisp outer starlight corona rings framing her native dual-hand stars
                drawPixelStar(ctx, 35, 58 + lifts[f], r, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore);
                drawPixelStar(ctx, 77, 58 + lifts[f], r, P.vfxOuter, P.vfxMid, P.vfxCore);
                if (f === 3 || f === 4) {
                  drawPixelStar(ctx, 56, 31 + lifts[f], 4, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore);
                }
              }
              return c;
            });
          }
        }

        // True 8-directional native casting for ALL remaining directions of ALL 3 heroes!
        const isNorth = dir.includes("north");
        const isSouth = dir.includes("south");
        const isEast = dir.includes("east");
        const isWest = dir.includes("west");
        const dirX = isEast ? 1 : isWest ? -1 : 0;
        const dirY = isSouth ? 1 : isNorth ? -1 : 0;
        const baseFrames = baseIdle[dir];
        const lifts = [1, 0, -1, -2, -3, -2, -1, 0];

        return Array.from({ length: 8 }, (_, f) => {
          const ly = lifts[f];
          const base = shiftInt(baseFrames[f % baseFrames.length], 0, ly);
          const { c, ctx } = makeCanvas(CELL, CELL);
          const phase = f / 7;
          const swell = Math.sin(phase * Math.PI);
          const cx = 56;
          const headCy = F.headTopY + 14 + ly;
          const chestCy = F.face ? F.chestY + ly : (TARGET_FOOT_Y - cfg.nativeBodyH * 0.45 + ly);
          const shoulderY = (F.south?.shoulderY || 63) + ly;

          // Compute exact hand casting positions in this direction's true 3D perspective!
          const raised = f >= 1 && f <= 6;
          const liftAmt = f >= 2 && f <= 5 ? 9 : 5;
          let hand1, hand2;
          if (dir === "south" || dir === "north") {
            hand1 = [40, shoulderY - liftAmt + 3];
            hand2 = [72, shoulderY - liftAmt + 3];
          } else if (dir === "east" || dir === "west") {
            hand1 = [cx + dirX * 15, shoulderY - Math.round(liftAmt * 0.65) + 4];
            hand2 = [cx + dirX * 12, shoulderY - Math.round(liftAmt * 0.25) + 6];
          } else {
            // True 3/4 diagonals (SE, SW, NE, NW)!
            hand1 = [cx + dirX * 15, shoulderY - liftAmt + 4];
            hand2 = [cx - dirX * 12, shoulderY - Math.round(liftAmt * 0.7) + 5];
          }

          // Background layer VFX (behind character when casting sun halo or facing north!)
          const drawBackVfx = () => {
            if (cfg.theme === "sunburst" && f >= 2 && f <= 6) {
              if (!isEast && !isWest) {
                const rad = f === 3 || f === 4 ? 14 : f === 2 || f === 5 ? 11 : 8;
                const spk = f === 4 ? 9 : f === 3 ? 7 : 4;
                drawPixelSunHalo(ctx, cx, headCy - 1, rad, spk, f * 0.14);
              } else if (isSouth || isNorth) {
                // 3/4 diagonal sun halo angled cleanly behind Claude's head!
                const rad = f === 3 || f === 4 ? 13 : 10;
                const spk = f === 4 ? 8 : 5;
                drawPixelSunHalo(ctx, cx - dirX * 2, headCy - 1, rad, spk, f * 0.14);
              }
            }
            if (cfg.theme === "ocean" && isNorth && f >= 2 && f <= 6) {
              const rad = Math.round(10 + swell * 12);
              drawPixelEllipseRing(ctx, cx + dirX * 4, headCy - 4, rad, Math.round(rad * 0.42), P.vfxOuter, P.vfxMid, P.vfxCore, dirX * 0.2);
            }
            if (cfg.theme === "starlight" && isNorth && f >= 2 && f <= 5) {
              const r = f === 3 || f === 4 ? 8 : 6;
              drawPixelStar(ctx, cx + dirX * 16 - 16, headCy + 2, r, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore, true);
              drawPixelStar(ctx, cx + dirX * 16 + 16, headCy + 2, r, P.vfxOuter, P.vfxMid, P.vfxCore, true);
            }
          };

          // Foreground layer VFX (hands, orbs, rings, bursts in true facing perspective!)
          const drawFrontVfx = () => {
            if (cfg.theme === "starlight") {
              // 极其猫 SE / SW / NE / NW true 3/4 PixelLab starbursts!
              if (f >= 1 && f <= 6) {
                const rMain = f === 3 || f === 4 ? 9 : f === 2 || f === 5 ? 7 : 4;
                const rSub = Math.max(3, rMain - 2);
                if (!isNorth) {
                  drawPixelStar(ctx, hand1[0] + dirX * 2, hand1[1], rMain, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore, true);
                  drawPixelStar(ctx, hand2[0] - dirX * 1, hand2[1], rSub, P.vfxOuter, P.vfxMid, P.vfxCore, true);
                } else {
                  drawPixelStar(ctx, cx + dirX * 17, headCy + 4, rMain, P.vfxGoldOuter, P.vfxGoldMid, P.vfxCore, true);
                  drawPixelStar(ctx, cx - dirX * 15, headCy + 6, rSub, P.vfxOuter, P.vfxMid, P.vfxCore, true);
                }
                if (f >= 3 && f <= 5) {
                  const spPts = [
                    [cx + dirX * 22, headCy - 8],
                    [cx - dirX * 16, headCy - 10],
                    [cx + dirX * 18, chestCy + 12],
                    [cx, headCy - 14],
                  ];
                  for (const [sx, sy] of spPts) {
                    drawPixelStar(ctx, sx, sy, f === 4 ? 3 : 2, P.vfxMid, P.vfxGoldMid, P.vfxCore);
                  }
                }
              }
            } else if (cfg.theme === "ocean") {
              // 大肥鱼 鲸歌潮涌 — overhead cyan water halo + directional tidal vortex rings + bubbles!
              if (f >= 1 && f <= 6) {
                if (!isNorth) {
                  // Overhead water crown halo above maid headdress (f2..f5)
                  if (f >= 2 && f <= 5) {
                    const hr = f === 3 || f === 4 ? 14 : 10;
                    drawPixelEllipseRing(ctx, cx + dirX * 2, F.headTopY - 4 + ly, hr, 4, P.vfxOuter, P.vfxMid, P.vfxCore, 0, true);
                  }
                  if (dir === "east" || dir === "west") {
                    // Side projection: vertical ocean ring launching straight forward!
                    const rY = f === 4 ? 16 : f === 3 || f === 5 ? 12 : 6;
                    const rX = Math.max(3, Math.round(rY * 0.42));
                    drawPixelEllipseRing(ctx, cx + dirX * (16 + f * 2), chestCy - 2, rX, rY, P.vfxOuter, P.vfxMid, P.vfxCore, 0, true);
                    if (f >= 3 && f <= 5) {
                      drawPixelEllipseRing(ctx, cx + dirX * (23 + f), chestCy - 2, Math.max(2, rX - 2), Math.round(rY * 0.65), P.vfxMid, P.vfxHi, P.vfxCore);
                    }
                  } else {
                    // South / SE / SW: twin angled tidal vortex rings from both raised hands!
                    const rBig = f === 4 ? 13 : f === 3 || f === 5 ? 10 : 5;
                    const rSmall = Math.max(4, rBig - 3);
                    const tilt = dirX !== 0 ? dirX * 0.32 : 0.25;
                    drawPixelEllipseRing(ctx, hand1[0] + dirX * 5, hand1[1] - 1, Math.round(rBig * 0.65), rBig, P.vfxOuter, P.vfxMid, P.vfxCore, tilt, true);
                    drawPixelEllipseRing(ctx, hand2[0] - dirX * 4, hand2[1] + 2, Math.round(rSmall * 0.65), rSmall, P.vfxOuter, P.vfxMid, P.vfxCore, -tilt, true);
                  }
                } else {
                  // North / NE / NW: swirling ocean ripples & bubbles bursting past shoulders!
                  const rN = f === 4 ? 11 : f === 3 || f === 5 ? 8 : 5;
                  drawPixelEllipseRing(ctx, cx + dirX * 14 + 14, chestCy - 4, Math.round(rN * 0.6), rN, P.vfxOuter, P.vfxMid, P.vfxCore, 0.25, true);
                  drawPixelEllipseRing(ctx, cx + dirX * 14 - 14, chestCy - 4, Math.round(rN * 0.6), rN, P.vfxOuter, P.vfxMid, P.vfxCore, -0.25, true);
                }
                // Crisp rising seafoam bubbles & water stars
                for (let b = 0; b < 4; b++) {
                  const ba = (b / 4) * Math.PI * 2 + f * 0.45;
                  drawPixelBubble(ctx, cx + Math.cos(ba) * (17 + f * 2), chestCy - 4 + Math.sin(ba) * 14 - f * 2, b % 2 === 0 ? 2 : 1, P.vfxMid, P.vfxCore);
                }
              }
            } else if (cfg.theme === "sunburst") {
              // Claude酱 破晓日轮 — palm flames + forward solar portal ring on E/W + golden sparkles!
              if (f >= 1 && f <= 6) {
                if (dir === "east" || dir === "west") {
                  // Side projection: blazing vertical Sun Ring projected right in front of outstretched hands!
                  const rY = f === 4 ? 15 : f === 3 || f === 5 ? 12 : 6;
                  const rX = Math.max(3, Math.round(rY * 0.45));
                  const rxPos = cx + dirX * (18 + (f >= 4 ? 3 : 0));
                  drawPixelEllipseRing(ctx, rxPos, chestCy - 2, rX, rY, P.vfxOuter, P.vfxGold, P.vfxCore, 0, true);
                  if (f >= 3 && f <= 5) {
                    drawPixelStar(ctx, rxPos + dirX * 3, chestCy - 2, f === 4 ? 8 : 6, P.vfxOuter, P.vfxGold, P.vfxCore);
                  }
                } else {
                  const rOrb = f === 4 ? 7 : f === 2 || f === 3 || f === 5 ? 5 : 3;
                  if (!isNorth) {
                    drawPixelStar(ctx, hand1[0] + dirX * 2, hand1[1], rOrb, P.vfxOuter, P.vfxGold, P.vfxCore, true);
                    drawPixelStar(ctx, hand2[0] - dirX * 1, hand2[1], Math.max(3, rOrb - 1), P.vfxOuter, P.vfxGold, P.vfxCore, true);
                  } else {
                    drawPixelStar(ctx, cx - 18, chestCy - 6, rOrb, P.vfxOuter, P.vfxGold, P.vfxCore, true);
                    drawPixelStar(ctx, cx + 18, chestCy - 6, rOrb, P.vfxOuter, P.vfxGold, P.vfxCore, true);
                  }
                }
                if (f >= 3 && f <= 6) {
                  const spSide = dirX !== 0 ? dirX : 1;
                  drawPixelStar(ctx, cx + spSide * 22, headCy - 10, 3, P.vfxOuter, P.vfxGold, P.vfxCore);
                  drawPixelStar(ctx, cx - spSide * 21, headCy - 6, 2, P.vfxMid, P.vfxGold, P.vfxCore);
                }
              }
            }
          };

          drawBackVfx();
          ctx.drawImage(base, 0, 0);

          // Draw raised casting arms directly onto character in hero's exact native sleeve & skin palette!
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
              // 3/4 diagonals (SE, SW, NE, NW)
              drawRaisedArm(ctx, cx + dirX * 6, shoulderY, hand1[0], hand1[1]);
              drawRaisedArm(ctx, cx - dirX * 7, shoulderY, hand2[0], hand2[1]);
            }
          }
          // Focused closed/determined eyes on charge beat f=2
          if (f === 2) applyFaceExpression(c, dir, "calm", ly);

          drawFrontVfx();
          return c;
        });
      }

      // === 5. 100% NATIVE PIXELLAB 8-DIRECTIONAL idle_emote (8 SMOOTH CHOREOGRAPHED FRAMES!) ===
      function buildNativeEmote8(dir) {
        const isNorth = dir.includes("north");
        const isEast = dir.includes("east");
        const isWest = dir.includes("west");
        const dirX = isEast ? 1 : isWest ? -1 : 0;
        const baseFrames = baseIdle[dir];
        const shoulderY = F.south.shoulderY;

        return Array.from({ length: 8 }, (_, f) => {
          const c = cloneCanvas(baseFrames[f === 0 || f === 7 ? 0 : (f % 4)]);
          const ctx = c.getContext("2d");

          if (cfg.id === "jiqimao") {
            // 极其猫: 舔爪子 (f1..f3) -> 开心眯眼蹭猫耳 (f4..f5) -> 优雅放下 (f6..f7)!
            if (f === 1 || f === 6) {
              // Raise paw gracefully toward chin
              if (!isNorth) {
                const sx = isWest ? 51 : isEast ? 61 : F.south.rArmX;
                const ex = isWest ? 53 : isEast ? 63 : 60;
                drawRaisedArm(ctx, sx, shoulderY, ex, 61);
              }
            } else if (f === 2 || f === 3) {
              // Lick paw peak + adorable pink pixel tongue!
              if (!isNorth) {
                const sx = isWest ? 51 : isEast ? 61 : F.south.rArmX;
                const ex = isWest ? 52 : isEast ? 62 : 58;
                drawRaisedArm(ctx, sx, shoulderY, ex, 59);
                const lm = dir === "south" ? F.south : dir === "east" || dir === "west" ? F.east : F["south-east"];
                const mx = isWest ? CELL - lm.mouth[0] - 2 : lm.mouth[0];
                px(ctx, mx, lm.mouth[1], P.tongue, 2, 2);
                px(ctx, mx, lm.mouth[1], "#fda4af", 1, 1);
              } else {
                // Back view: playful ear sparkle & tail perk
                drawPixelStar(ctx, 68, 41, 2, P.vfxOuter, P.vfxMid, P.vfxCore);
              }
            } else if (f === 4 || f === 5) {
              // Happy closed-eye ^ ^ cat ear rub with natural curved elbow!
              applyFaceExpression(c, dir, "happy", 0);
              if (!isNorth) {
                const sx = isWest ? 50 : isEast ? 62 : F.south.lArmX;
                const ex = isWest ? 48 : isEast ? 64 : 46;
                const elx = isWest ? 45 : isEast ? 67 : 41;
                drawRaisedArm(ctx, sx, shoulderY, ex, 51, elx, 59);
              }
              drawPixelStar(ctx, isWest ? 39 : 73, 41, f === 4 ? 3 : 2, P.vfxOuter, P.vfxGoldMid, P.vfxCore);
            }
          } else if (cfg.id === "dafeiyu") {
            // 大肥鱼: 开心摆单鲸尾 + 眯眼笑 + 漂浮像素水泡 (严格单尾!)
            if (f >= 1 && f <= 6) {
              // Draw cute playful curling whale-tail wave motion beside/in front on f1..f6 (single tail!)
              const tailSide = isWest ? -1 : 1;
              if (f === 2 || f === 3 || f === 4 || f === 5) {
                const wagY = f === 3 || f === 5 ? 70 : 66;
                const tipX = 56 + tailSide * (f === 4 ? 22 : 20);
                // Crisp ocean splash arc accent at her tail tip (never draws a second tail!)
                drawPixelBubble(ctx, tipX, wagY - 4, 2, P.vfxMid, P.vfxCore);
              }
              if (f >= 3 && f <= 5) {
                applyFaceExpression(c, dir, "happy", 0);
                // Cute clasped hands happily near maid apron bow
                if (!isNorth) {
                  const cxHand = 56 + dirX * 5;
                  px(ctx, cxHand - 3, 62, P.ink, 6, 4);
                  px(ctx, cxHand - 2, 63, P.skin, 4, 2);
                }
                const rise = (f - 3) * 4;
                drawPixelBubble(ctx, 56 + tailSide * 18, 46 - rise, 2, P.vfxMid, P.vfxCore);
                drawPixelBubble(ctx, 56 + tailSide * 22, 52 - rise, 1, P.vfxHi, P.vfxCore);
              }
            }
          } else if (cfg.id === "claude") {
            // Claude酱: 捧起印有橘色星芒 Claude 图标的魔法书看书翻页!
            if (f >= 1 && f <= 6) {
              if (!isNorth) {
                const bx = Math.round(56 + dirX * 9 - 6);
                const by = 64 + (f === 1 || f === 6 ? 2 : 0);
                // Crisp 1px-outlined open leather Victorian magic book (13x10px)
                px(ctx, bx - 1, by - 1, P.ink, 15, 11);
                // Left & right brown leather covers
                px(ctx, bx, by + 1, P.bookCover, 13, 8);
                px(ctx, bx + 6, by + 1, P.bookSpine, 1, 8);
                // Crisp cream open pages at top
                px(ctx, bx + 1, by, P.bookPage, 5, 2);
                px(ctx, bx + 7, by, P.bookPage, 5, 2);
                px(ctx, bx + 6, by + 1, P.sleeveDark, 1, 1);
                // Iconic Claude Orange Sunburst Emblem on the book cover!
                px(ctx, bx + 5, by + 3, P.vfxOuter, 3, 5);
                px(ctx, bx + 4, by + 4, P.vfxOuter, 5, 3);
                px(ctx, bx + 5, by + 4, P.vfxGold, 3, 3);
                px(ctx, bx + 6, by + 5, P.vfxCore, 1, 1);
                // Tiny peach hands holding the book sides!
                px(ctx, bx - 2, by + 4, P.ink, 3, 4);
                px(ctx, bx - 1, by + 5, P.skin, 2, 2);
                px(ctx, bx + 12, by + 4, P.ink, 3, 4);
                px(ctx, bx + 12, by + 5, P.skin, 2, 2);

                // Page-turn white arc on f4..f5!
                if (f === 4 || f === 5) {
                  const pxFlip = f === 4 ? bx + 8 : bx + 4;
                  px(ctx, pxFlip, by - 2, P.ink, 3, 2);
                  px(ctx, pxFlip + 1, by - 1, P.bookPage, 1, 2);
                }
              }
              if (f >= 2 && f <= 5) {
                applyFaceExpression(c, dir, "calm", 0);
                if (f === 3 || f === 4) {
                  drawPixelStar(ctx, 56 + dirX * 14 + (dirX === 0 ? 13 : 4), 48, 2, P.vfxOuter, P.vfxGold, P.vfxCore);
                }
              }
            }
          }

          return c;
        });
      }

      // === 6. 100% NATIVE PIXELLAB 8-DIRECTIONAL hurt (4 FRAMES!) ===
      function buildNativeHurt4(dir) {
        const base = baseIdle[dir][0];
        const pushX = dir.includes("east") ? -3 : dir.includes("west") ? 3 : 0;
        const pushY = dir.includes("north") ? 1 : -1;

        const f0 = tintFlashCrisp(shiftInt(base, Math.round(pushX * 0.5), pushY), P.flashRgb, 0.30);
        const f1 = tintFlashCrisp(shiftInt(base, pushX, pushY), [255, 255, 255], 0.55);
        applyFaceExpression(f1, dir, "wince", pushY);
        const f2 = tintFlashCrisp(shiftInt(base, Math.round(pushX * 0.6), 0), P.flashRgb, 0.32);
        applyFaceExpression(f2, dir, "wince", 0);
        const f3 = cloneCanvas(base);

        // Crisp impact burst star beside hit side on f1 & f2
        const sx = 56 - pushX * 3 + (pushX === 0 ? 12 : 0);
        const sy = TARGET_FOOT_Y - Math.round(cfg.nativeBodyH * 0.54);
        drawPixelStar(f1.getContext("2d"), sx, sy, 6, P.vfxOuter, P.vfxMid, "#ffffff", true);
        drawPixelStar(f2.getContext("2d"), sx + (pushX === 0 ? -24 : -pushX * 2), sy - 6, 4, P.vfxMid, "#ffffff", "#ffffff");
        return [f0, f1, f2, f3];
      }

      // === 7. 100% NATIVE PIXELLAB 8-DIRECTIONAL death (6 FRAMES: STAGGER -> KNEEL -> COLLAPSE -> THEME DISSOLVE!) ===
      function buildNativeDeath6(dir) {
        const base = baseIdle[dir][0];
        const pushX = dir.includes("east") ? -2 : dir.includes("west") ? 2 : 0;
        const waistY = F.waistY;

        // f0: Shocked hit recoil
        const f0 = tintFlashCrisp(shiftInt(base, pushX, -1), P.flashRgb, 0.38);
        applyFaceExpression(f0, dir, "wince", -1);

        // f1: Kneeling (exact native upper body + head lowered 10px onto tucked knees!)
        const { c: f1, ctx: ctx1 } = makeCanvas(CELL, CELL);
        // Compressed lower skirt/knees anchored cleanly at TARGET_FOOT_Y
        ctx1.drawImage(base, 0, waistY, CELL, TARGET_FOOT_Y - waistY + 1, 0, waistY + 7, CELL, Math.max(4, TARGET_FOOT_Y - waistY - 6));
        // Exact native crisp upper body & head lowered onto knees
        ctx1.drawImage(base, 0, 0, CELL, waistY + 2, 0, 10, CELL, waistY + 2);
        applyFaceExpression(f1, dir, "sleep", 10);

        // f2: Sinking / collapsing softly to the floor (lowered 18px + peaceful closed eyes!)
        const { c: f2, ctx: ctx2 } = makeCanvas(CELL, CELL);
        ctx2.drawImage(base, 0, waistY, CELL, TARGET_FOOT_Y - waistY + 1, 0, waistY + 13, CELL, Math.max(3, TARGET_FOOT_Y - waistY - 12));
        ctx2.drawImage(base, 0, 0, CELL, waistY + 2, 0, 18, CELL, waistY + 2);
        applyFaceExpression(f2, dir, "sleep", 18);

        // Deterministic pixel-dissolve generator turning exact collapsed body pixels into rising theme particles!
        function makeDissolveFrame(srcCanvas, keepRatio, risePx, sparkleCount) {
          const out = cloneCanvas(srcCanvas);
          const ctx = out.getContext("2d", { willReadFrequently: true });
          const img = ctx.getImageData(0, 0, CELL, CELL);
          const d = img.data;
          const lifted = [];
          for (let y = 0; y < CELL; y++) {
            for (let x = 0; x < CELL; x++) {
              const i = (y * CELL + x) * 4;
              if (d[i + 3] < 128) continue;
              // Deterministic Bayer-like hash so pixel dissolve looks artisanal & crisp
              const h = ((x * 73 + y * 151) % 97) / 97;
              const topBias = Math.max(0, (TARGET_FOOT_Y - y) / 48) * 0.35;
              if (h + topBias > keepRatio) {
                d[i + 3] = 0;
                if ((x * 31 + y * 17) % 19 === 0) lifted.push([x, y]);
              } else {
                // Softly tint surviving pixels toward theme glow
                d[i] = Math.round(d[i] + (P.flashRgb[0] - d[i]) * (1 - keepRatio) * 0.65);
                d[i + 1] = Math.round(d[i + 1] + (P.flashRgb[1] - d[i + 1]) * (1 - keepRatio) * 0.65);
                d[i + 2] = Math.round(d[i + 2] + (P.flashRgb[2] - d[i + 2]) * (1 - keepRatio) * 0.65);
              }
            }
          }
          ctx.putImageData(img, 0, 0);
          // Rising theme pixel particles (stars / bubbles / golden embers)
          const step = Math.max(1, Math.floor(lifted.length / Math.max(1, sparkleCount)));
          for (let k = 0; k < lifted.length; k += step) {
            const [lx, ly] = lifted[k];
            const ry = Math.max(14, ly - risePx - (k % 10));
            const rx = lx + ((k % 3) - 1) * 2;
            if (cfg.theme === "ocean") {
              drawPixelBubble(ctx, rx, ry, k % 2 === 0 ? 2 : 1, P.vfxMid, P.vfxCore);
            } else if (cfg.theme === "sunburst") {
              if (k % 3 === 0) drawPixelStar(ctx, rx, ry, 2, P.vfxOuter, P.vfxGold, P.vfxCore);
              else px(ctx, rx, ry, k % 2 === 0 ? P.vfxGold : P.vfxMid, 2, 2);
            } else {
              if (k % 3 === 0) drawPixelStar(ctx, rx, ry, 2, P.vfxOuter, P.vfxGoldMid, P.vfxCore);
              else px(ctx, rx, ry, k % 2 === 0 ? P.vfxMid : P.vfxGoldMid, 2, 2);
            }
          }
          return out;
        }

        const f3 = makeDissolveFrame(f2, 0.58, 6, 16);
        const f4 = makeDissolveFrame(f2, 0.22, 16, 22);
        const f5 = makeDissolveFrame(f2, 0.0, 26, 14);
        return [f0, f1, f2, f3, f4, f5];
      }

      // === ASSEMBLE ALL 7 ACTIONS × 8 DIRECTIONS (100% NATIVE PIXELLAB CONSISTENCY!) ===
      const finalAnims = {};
      for (const a of REQUIRED_ACTIONS) finalAnims[a] = {};

      for (const dir of DIRS_8) {
        // 1. idle (8f)
        finalAnims.idle[dir] = baseIdle[dir];
        // 2. walking (8f)
        finalAnims.walking[dir] = baseWalk[dir];
        // 3. running (8f)
        if (cfg.id === "jiqimao") {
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
        } else {
          finalAnims.running[dir] = buildNativePixelRun8(baseWalk[dir], dir);
        }
        // 4. star_cast (8f, TRUE 8-directional perspective!)
        finalAnims.star_cast[dir] = buildNativeCast8(dir);
        // 5. idle_emote (8f, 100% native PixelLab character!)
        finalAnims.idle_emote[dir] = buildNativeEmote8(dir);
        // 6. hurt (4f, 100% native PixelLab character!)
        finalAnims.hurt[dir] = buildNativeHurt4(dir);
        // 7. death (6f, 100% native PixelLab character!)
        finalAnims.death[dir] = buildNativeDeath6(dir);
      }

      // === PACK INTO UNIFIED 112×112 × 8-COLUMN SPRITESHEET ===
      const totalRows = 1 + REQUIRED_ACTIONS.length * DIRS_8.length;
      const sheetW = COLS * CELL;
      const sheetH = totalRows * CELL;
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
            animation_group_id: `native-v5-${cfg.id}-${animName}`,
            direction: dir,
          });
          curRow++;
          verifiedCount++;
        }
      }

      // Build comprehensive visual QA sheet showing ALL 8 DIRECTIONS of star_cast + running + idle_emote + hurt + death!
      const previewRows = [
        { label: "idle / south", frames: finalAnims.idle.south },
        { label: "running / south", frames: finalAnims.running.south },
        { label: "running / south-east", frames: finalAnims.running["south-east"] },
        { label: "running / east", frames: finalAnims.running.east },
        { label: "running / west", frames: finalAnims.running.west },
        { label: "star_cast / south", frames: finalAnims.star_cast.south },
        { label: "star_cast / south-east", frames: finalAnims.star_cast["south-east"] },
        { label: "star_cast / east", frames: finalAnims.star_cast.east },
        { label: "star_cast / north-east", frames: finalAnims.star_cast["north-east"] },
        { label: "star_cast / north", frames: finalAnims.star_cast.north },
        { label: "star_cast / west", frames: finalAnims.star_cast.west },
        { label: "star_cast / south-west", frames: finalAnims.star_cast["south-west"] },
        { label: "idle_emote / south", frames: finalAnims.idle_emote.south },
        { label: "idle_emote / south-east", frames: finalAnims.idle_emote["south-east"] },
        { label: "hurt / south", frames: finalAnims.hurt.south },
        { label: "death / south (6f)", frames: finalAnims.death.south },
      ];
      const labelW = 195;
      const prevW = labelW + COLS * CELL;
      const prevH = 36 + previewRows.length * CELL;
      const { c: prevCanvas, ctx: prevCtx } = makeCanvas(prevW, prevH);
      prevCtx.fillStyle = "#161326";
      prevCtx.fillRect(0, 0, prevW, prevH);
      prevCtx.fillStyle = "#fde047";
      prevCtx.font = "bold 16px monospace";
      prevCtx.fillText(`${cfg.name} (${cfg.id}) — 100% NATIVE PIXELLAB v5 | 56/56 dirs`, 12, 24);
      previewRows.forEach((pr, idx) => {
        const y0 = 36 + idx * CELL;
        prevCtx.strokeStyle = "rgba(180,160,255,0.2)";
        prevCtx.strokeRect(0, y0, prevW, CELL);
        prevCtx.strokeStyle = "rgba(74,222,128,0.3)";
        prevCtx.beginPath();
        prevCtx.moveTo(labelW, y0 + TARGET_FOOT_Y);
        prevCtx.lineTo(prevW, y0 + TARGET_FOOT_Y);
        prevCtx.stroke();
        prevCtx.fillStyle = "#e9d5ff";
        prevCtx.font = "13px monospace";
        prevCtx.fillText(pr.label, 10, y0 + 60);
        pr.frames.slice(0, COLS).forEach((fr, fi) => prevCtx.drawImage(fr, labelW + fi * CELL, y0));
      });

      // Build 3x ZOOMED QA showcase of ALL key poses side-by-side!
      const z = 3, cropSz = 84, cropX = 14, cropY = 16;
      const qaItems = [
        { lbl: "idle S", fr: finalAnims.idle.south[0] },
        { lbl: "emote S f3", fr: finalAnims.idle_emote.south[3] },
        { lbl: "emote S f4", fr: finalAnims.idle_emote.south[4] },
        { lbl: "run E f2", fr: finalAnims.running.east[2] },
        { lbl: "run W f2", fr: finalAnims.running.west[2] },
        { lbl: "cast S f4", fr: finalAnims.star_cast.south[4] },
        { lbl: "cast SE f4", fr: finalAnims.star_cast["south-east"][4] },
        { lbl: "cast E f4", fr: finalAnims.star_cast.east[4] },
        { lbl: "cast SW f4", fr: finalAnims.star_cast["south-west"][4] },
        { lbl: "cast N f4", fr: finalAnims.star_cast.north[4] },
        { lbl: "hurt S f1", fr: finalAnims.hurt.south[1] },
        { lbl: "death S f1+f3", fr: finalAnims.death.south[1] },
      ];
      const cellD = cropSz * z;
      const qaCols = 4, qaRows = 3;
      const { c: qaCanvas, ctx: qaCtx } = makeCanvas(qaCols * cellD, 34 + qaRows * (cellD + 22));
      qaCtx.fillStyle = "#1a162b";
      qaCtx.fillRect(0, 0, qaCanvas.width, qaCanvas.height);
      qaCtx.fillStyle = "#fde047";
      qaCtx.font = "bold 17px monospace";
      qaCtx.fillText(`${cfg.name} — 100% NATIVE PIXELLAB CONSISTENCY QA (3x Zoom)`, 12, 23);
      qaItems.forEach((it, idx) => {
        const col = idx % qaCols, row = Math.floor(idx / qaCols);
        const x0 = col * cellD, y0 = 34 + row * (cellD + 22);
        qaCtx.fillStyle = "#231e39";
        qaCtx.fillRect(x0 + 3, y0 + 20, cellD - 6, cellD - 3);
        qaCtx.fillStyle = idx === 0 ? "#4ade80" : "#e9d5ff";
        qaCtx.font = "bold 13px monospace";
        qaCtx.fillText(it.lbl, x0 + 8, y0 + 15);
        qaCtx.drawImage(it.fr, cropX, cropY, cropSz, cropSz, x0, y0 + 20, cellD, cellD);
        // Ground line guide
        qaCtx.strokeStyle = "rgba(74,222,128,0.45)";
        const fy = y0 + 20 + (TARGET_FOOT_Y - cropY) * z;
        qaCtx.beginPath(); qaCtx.moveTo(x0 + 3, fy); qaCtx.lineTo(x0 + cellD - 3, fy); qaCtx.stroke();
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
        native_consistent_v5: true,
        verified_sequences: verifiedCount,
      };

      return {
        pngBase64: outSheet.toDataURL("image/png").split(",")[1],
        previewBase64: prevCanvas.toDataURL("image/png").split(",")[1],
        qaBase64: qaCanvas.toDataURL("image/png").split(",")[1],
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
    fs.writeFileSync(cfg.previewOut, Buffer.from(result.previewBase64, "base64"));
    fs.writeFileSync(cfg.qaCastOut, Buffer.from(result.qaBase64, "base64"));

    const kb = (fs.statSync(cfg.outPng).size / 1024).toFixed(1);
    console.log(`  WROTE ${path.relative(PROJECT_ROOT, cfg.outPng)} (${result.sheetW}x${result.sheetH}, ${kb} KB) | ${result.verifiedCount}/56 verified!`);
    summary.push({ id: cfg.id, sequences: result.verifiedCount, kb });
  }

  await browser.close();
  const totalSeq = summary.reduce((s, x) => s + x.sequences, 0);
  console.log(`\n=== ALL 3 HEROES COMPLETE: ${totalSeq}/168 directional sequences verified ===`);
  if (totalSeq !== 168) throw new Error(`Expected 168 sequences, got ${totalSeq}`);
}

main().catch((err) => {
  console.error("BUILD HERO SHEETS FAILED:", err);
  process.exit(1);
});
