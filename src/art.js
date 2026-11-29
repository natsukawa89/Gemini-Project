// art.js — Procedural cut-paper illustrations for the Gemini 4 Neon 1080×1080 stop-motion pop-up book.
// Every texture is a pure seeded function so renders are 100% deterministic.
import { canvas, paperFill, cutPath, label, FONT, stampDistress } from "./paper.js";
import { stream } from "./handmade.js";

export const C = {
  ink: "#1f1b17",
  cream: "#f4ede0",
  sticker: "#fbf6ec",
  gray: "#b4b2ac",
  grayMid: "#9c9a95",
  grayDark: "#7a7873",
  navy: "#1c2b47",
  navyDeep: "#121d33",
  gold: "#e2be68",
  // 4 signature feature pull-tab colors
  ctx: "#2a827d",   // 1M Context (Teal)
  think: "#df9b35", // Thinking Levels (Amber)
  modal: "#d8472e", // Multimodal (Vermilion)
  code: "#3258b2",  // Agentic Code (Cobalt)
  // Neon paper accents
  neonCyan: "#58f0ff",
  neonPink: "#ff4fb0",
  neonViolet: "#8d78ff",
  yellow: "#f2c230",
  red: "#c9412f",
};

export const K = [C.ctx, C.think, C.modal, C.code];
export const K_LABEL = ["1M 上下文", "多维思考", "全模态", "极速编码"];
export const TIERS = ["LOW", "MED", "HIGH", "XHIGH"];
export const MODAL_NAMES = ["代码", "文档", "视听", "智能体"];

// ------------------------------------------------------------------ drawing helpers
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function poly(g, pts) {
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

function star4(g, cx, cy, R, rInner) {
  g.moveTo(cx, cy - R);
  g.quadraticCurveTo(cx + rInner * 0.45, cy - rInner * 0.45, cx + R, cy);
  g.quadraticCurveTo(cx + rInner * 0.45, cy + rInner * 0.45, cx, cy + R);
  g.quadraticCurveTo(cx - rInner * 0.45, cy + rInner * 0.45, cx - R, cy);
  g.quadraticCurveTo(cx - rInner * 0.45, cy - rInner * 0.45, cx, cy - R);
  g.closePath();
}

function shadowed(g, fn, { blur = 10, dx = 4, dy = 5, a = 0.32 } = {}) {
  g.save();
  g.shadowColor = `rgba(18,10,5,${a})`;
  g.shadowBlur = blur;
  g.shadowOffsetX = dx;
  g.shadowOffsetY = dy;
  fn();
  g.restore();
}

function cutFill(g, build, color, seed = 1, { shadow = true } = {}) {
  g.beginPath();
  build(g);
  if (shadow) shadowed(g, () => { g.fillStyle = color; g.fill(); });
  else { g.fillStyle = color; g.fill(); }
  g.save();
  g.beginPath();
  build(g);
  g.clip();
  const r = stream(seed);
  for (let i = 0; i < 240; i++) {
    g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.075)" : "rgba(0,0,0,0.055)";
    g.lineWidth = 0.8 + r();
    const x = r() * g.canvas.width, y = r() * g.canvas.height, a = r() * Math.PI, l = 6 + r() * 14;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  g.restore();
}

function stickerMargin(g, builders, margin) {
  g.save();
  g.lineJoin = "round";
  g.lineCap = "round";
  g.strokeStyle = C.sticker;
  g.fillStyle = C.sticker;
  g.lineWidth = margin * 2;
  shadowed(g, () => {
    for (const b of builders) {
      g.beginPath();
      b(g);
      g.stroke();
      g.fill();
    }
  }, { blur: 6, dx: 0, dy: 2, a: 0.25 });
  g.restore();
}

// ------------------------------------------------------------------ table (walnut workbench)
export function drawTable(size = 2048) {
  const c = canvas(size, size), g = c.getContext("2d"), r = stream(4242);
  g.fillStyle = "#5c4433";
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 340; i++) {
    const y0 = r() * size, k = 1 + Math.floor(r() * 3), amp = 3 + r() * 16, ph = r() * 6.283;
    const k2 = k * 3 + 1, amp2 = amp * 0.3;
    const dark = r() < 0.6;
    g.strokeStyle = dark ? `rgba(38,24,14,${0.06 + r() * 0.16})` : `rgba(150,112,78,${0.05 + r() * 0.12})`;
    g.lineWidth = 1 + r() * (dark ? 5 : 3);
    for (const off of [-size, 0, size]) {
      g.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const y = y0 + off + Math.sin((x / size) * 6.283 * k + ph) * amp + Math.sin((x / size) * 6.283 * k2 + ph * 1.7) * amp2;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(20,12,6,${r() * 0.12})`;
    g.fillRect(r() * size, r() * size, 1 + r() * 2, 1);
  }
  return c;
}

// ------------------------------------------------------------------ cloth cover + inner paper
export function drawCover(w = 2048, h = 1200, withTitle = true) {
  const c = canvas(w, h), g = c.getContext("2d"), r = stream(77);
  g.fillStyle = C.navy;
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) {
    g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`;
    g.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 3) {
    g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.04})`;
    g.fillRect(x, 0, 1, h);
  }
  if (withTitle) {
    g.strokeStyle = C.gold;
    g.lineWidth = 6;
    g.strokeRect(86, 86, w - 172, h - 172);
    g.lineWidth = 2.5;
    g.strokeRect(112, 112, w - 224, h - 224);

    // Embossed 4-point Gemini star emblem above title
    g.save();
    g.beginPath();
    star4(g, w / 2, 330, 118, 44);
    g.fillStyle = C.gold;
    g.fill();
    g.beginPath();
    star4(g, w / 2, 330, 56, 20);
    g.fillStyle = C.neonCyan;
    g.globalAlpha = 0.85;
    g.fill();
    g.restore();

    label(g, "GEMINI 4 NEON", w / 2, 590, { font: FONT.type(150), color: C.gold, spacing: 10 });
    label(g, "立体觉醒 · 前沿多模态模型", w / 2, 745, { font: FONT.serif(900, 70), color: "#f3e3b8", spacing: 8 });

    // Four colored inlaid dots matching the 4 pull-tabs
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(w / 2 + (i - 1.5) * 84, 895, 16, 0, 6.283);
      g.fillStyle = K[i];
      g.fill();
      g.strokeStyle = C.gold;
      g.lineWidth = 3;
      g.stroke();
    }
    stampDistress(g, 0, 0, w, h, 9, 0.11);
  }
  return c;
}

export function drawPaperSheet(w, h, color, seed) {
  const c = canvas(w, h), g = c.getContext("2d");
  paperFill(g, w, h, color, { seed, fibres: 1.2 });
  return c;
}

// ------------------------------------------------------------------ flat grey "average" printouts
export function drawFlatGreyPage(w = 768, h = 540, seed = 61) {
  const c = canvas(w, h), g = c.getContext("2d");
  cutPath(g, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], { seed, wobble: 1.1 });
  g.save();
  g.clip();
  paperFill(g, w, h, "#bebcb6", { seed: seed + 1, fibres: 0.85, mottle: 0.04 });
  const px = 56, py = 48, pw = w - 112, ph = 240;
  g.fillStyle = "#aaa8a2";
  g.fillRect(px, py, pw, ph);
  g.fillStyle = "#9b9993";
  for (let i = 0; i < 4; i++) {
    g.fillRect(px + 28, py + 32 + i * 48, pw * (0.82 - (i % 2) * 0.24), 22);
  }
  // flat generic label
  label(g, "FLAT OUTPUT", w / 2, py + ph + 72, { font: FONT.type(58), color: "#76746f", spacing: 8 });
  g.fillStyle = "#a3a19b";
  for (let i = 0; i < 2; i++) g.fillRect(px, py + ph + 122 + i * 38, pw * (0.88 - i * 0.28), 16);
  g.restore();
  return c;
}

// ------------------------------------------------------------------ icons for the 4 tabs
const ICONS = [
  (g, s) => { // 0: 1M Context (layered pages / infinity stack)
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      poly(g, [[-s * 0.9, k * s * 0.42], [0, k * s * 0.42 - s * 0.34], [s * 0.9, k * s * 0.42], [0, k * s * 0.42 + s * 0.34]]);
      g.stroke();
    }
  },
  (g, s) => { // 1: Thinking dial / gear
    g.beginPath();
    g.arc(0, 0, s * 0.78, Math.PI * 0.78, Math.PI * 2.22);
    g.stroke();
    g.beginPath();
    g.moveTo(0, s * 0.12);
    g.lineTo(s * 0.56, -s * 0.46);
    g.stroke();
    g.beginPath();
    g.arc(0, s * 0.12, s * 0.18, 0, 6.283);
    g.fill();
  },
  (g, s) => { // 2: Multimodal prism / sparkle
    g.beginPath();
    star4(g, 0, 0, s * 0.95, s * 0.34);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, s * 0.22, 0, 6.283);
    g.fill();
  },
  (g, s) => { // 3: Code brackets + bolt
    g.beginPath();
    g.moveTo(-s * 0.42, -s * 0.65); g.lineTo(-s * 0.92, 0); g.lineTo(-s * 0.42, s * 0.65);
    g.moveTo(s * 0.42, -s * 0.65); g.lineTo(s * 0.92, 0); g.lineTo(s * 0.42, s * 0.65);
    g.moveTo(s * 0.16, -s * 0.78); g.lineTo(-s * 0.16, s * 0.78);
    g.stroke();
  },
];

export function drawIcon(g, k, x, y, s, color) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = Math.max(4, s * 0.14);
  g.lineCap = "round";
  g.lineJoin = "round";
  ICONS[k](g, s);
  g.restore();
}

export function drawTab(k, w = 128, h = 512) {
  const c = canvas(w, h), g = c.getContext("2d");
  paperFill(g, w, h, K[k], { seed: 140 + k, fibres: 1, mottle: 0.06 });
  g.fillStyle = "rgba(255,255,255,0.22)";
  g.fillRect(0, 0, 12, h);
  return c;
}

export function drawTag(k, w = 780, h = 300) {
  const c = canvas(w, h), g = c.getContext("2d");
  cutPath(g, [[10, 10], [w - 10, 10], [w - 10, h - 10], [10, h - 10]], { seed: 150 + k, wobble: 1.4 });
  g.save();
  g.clip();
  paperFill(g, w, h, "#f6f0e4", { seed: 160 + k });
  g.fillStyle = K[k];
  g.fillRect(0, 0, w, 28);
  g.restore();
  drawIcon(g, k, 114, h / 2 + 14, 58, K[k]);
  label(g, K_LABEL[k], w / 2 + 68, h / 2 + 16, { font: FONT.serif(900, k === 0 ? 104 : 118), color: K[k] });
  return c;
}

export function drawCheck(w = 256) {
  const c = canvas(w, w), g = c.getContext("2d");
  const b = (g) => poly(g, [[34, 128], [78, 90], [112, 138], [196, 34], [236, 76], [112, 214]]);
  stickerMargin(g, [b], 14);
  cutFill(g, b, C.red, 93, { shadow: false });
  return c;
}

// ------------------------------------------------------------------ Backdrop scroll (starry observatory + neon skyline)
export function drawBackdropScroll(w = 2048, h = 1120) {
  const c = canvas(w, h), g = c.getContext("2d"), r = stream(201);
  const sky = g.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, "#121f3d");
  sky.addColorStop(0.45, "#23496b");
  sky.addColorStop(0.82, "#467d8a");
  sky.addColorStop(1, "#efc392");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  paperFill(g, w, h, "rgba(0,0,0,0)", { seed: 202, fibres: 0.85, mottle: 0.05 });

  // Paper stars & subtle constellation grid
  const moonY = 445;
  g.strokeStyle = "rgba(180,235,255,0.16)";
  g.lineWidth = 2.5;
  for (let rad of [210, 340, 480]) {
    g.beginPath();
    g.arc(w / 2, moonY, rad, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
  }
  for (let i = 0; i < 88; i++) {
    const x = r() * w, y = r() * 480, s = 2.5 + r() * 5;
    g.fillStyle = r() < 0.25 ? "rgba(88,240,255,0.75)" : `rgba(250,240,215,${0.4 + r() * 0.55})`;
    g.fillRect(x, y, s, s);
  }

  // Soft cut-paper halo behind central Gemini Neon emblem
  cutFill(g, (g) => g.arc(w / 2, moonY, 174, 0, 6.283), "#20395c", 203);
  cutFill(g, (g) => g.arc(w / 2, moonY, 130, 0, 6.283), "#f6ead0", 204);
  // 4-point glowing star cut-out in the moon disc
  g.save();
  g.shadowColor = C.neonCyan;
  g.shadowBlur = 24;
  cutFill(g, (g) => star4(g, w / 2, moonY, 92, 30), "#3a6ce8", 205, { shadow: false });
  cutFill(g, (g) => star4(g, w / 2, moonY, 50, 17), C.neonCyan, 206, { shadow: false });
  g.restore();

  // Far cut-paper mountains
  cutFill(g, (g) => poly(g, [
    [0, 740], [0, 560], [220, 470], [420, 550], [660, 445], [880, 560],
    [1140, 540], [1360, 455], [1600, 535], [1840, 460], [2048, 540], [2048, 740]
  ]), "#476f7d", 207);

  // Near ridge
  cutFill(g, (g) => poly(g, [
    [0, 780], [0, 640], [280, 600], [560, 660], [920, 620], [1220, 665], [1580, 605], [2048, 650], [2048, 780]
  ]), "#2a495c", 208);

  // Left: craft observatory dome & studio town
  cutFill(g, (g) => { g.rect(120, 610, 220, 170); g.arc(230, 610, 108, Math.PI, 0); }, "#efe3cc", 210);
  cutFill(g, (g) => poly(g, [[230, 502], [295, 446], [322, 470], [254, 524]]), "#3258b2", 211);
  g.fillStyle = "#ffd36b";
  for (let wx = 152; wx <= 290; wx += 44) g.fillRect(wx, 650, 22, 34);

  // Right: neon-tipped craft beacon tower
  const tx = 1790;
  cutFill(g, (g) => poly(g, [[tx - 68, 760], [tx + 68, 760], [tx + 40, 360], [tx - 40, 360]]), "#efe5d2", 220);
  g.save();
  g.beginPath();
  poly(g, [[tx - 68, 760], [tx + 68, 760], [tx + 40, 360], [tx - 40, 360]]);
  g.clip();
  g.fillStyle = C.code;
  for (let y = 410; y < 740; y += 92) g.fillRect(tx - 80, y, 160, 34);
  g.restore();
  cutFill(g, (g) => g.rect(tx - 48, 304, 96, 56), "#58f0ff", 221);
  cutFill(g, (g) => poly(g, [[tx - 58, 304], [tx, 240], [tx + 58, 304]]), "#1c2b47", 222);

  // Base deep sea/horizon strip
  cutFill(g, (g) => g.rect(0, 740, w, h - 740), "#19344c", 225, { shadow: false });
  g.strokeStyle = "rgba(120,220,235,0.34)";
  g.lineWidth = 5;
  for (let i = 0; i < 24; i++) {
    const y = 780 + r() * 290, x = r() * w, l = 70 + r() * 170;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + l / 2, y - 9, x + l, y);
    g.stroke();
  }
  return c;
}

// ------------------------------------------------------------------ 1M Context layered standees
export function drawHorizonLayer(w = 2048, h = 290) {
  const c = canvas(w, h), g = c.getContext("2d");
  const top = (g) => {
    g.moveTo(0, h);
    g.lineTo(0, 110);
    for (let x = 0; x < w; x += 256) {
      g.bezierCurveTo(x + 48, 30, x + 150, 22, x + 186, 78);
      g.bezierCurveTo(x + 206, 108, x + 230, 118, x + 256, 110);
    }
    g.lineTo(w, h);
    g.closePath();
  };
  cutFill(g, top, C.ctx, 240);
  g.save();
  g.beginPath();
  top(g);
  g.clip();
  g.strokeStyle = "#8ce0d8";
  g.lineWidth = 14;
  g.lineCap = "round";
  g.beginPath();
  for (let x = 0; x < w; x += 256) {
    g.moveTo(x + 26, 94);
    g.bezierCurveTo(x + 64, 44, x + 144, 38, x + 174, 78);
  }
  g.stroke();
  g.fillStyle = "#1d5b59";
  g.fillRect(0, 186, w, h);
  g.restore();
  return c;
}

export function drawDocStacksLayer(w = 2048, h = 220) {
  const c = canvas(w, h), g = c.getContext("2d"), r = stream(250);
  const top = (g) => {
    g.moveTo(0, h);
    g.lineTo(0, 92);
    g.bezierCurveTo(320, 30, 620, 115, 960, 62);
    g.bezierCurveTo(1320, 22, 1620, 108, 2048, 46);
    g.lineTo(w, h);
    g.closePath();
  };
  cutFill(g, top, "#e2c28b", 251);
  // miniature paper sheet silhouettes tucked along the ridge
  const cardCols = ["#f6f0e4", "#2a827d", "#3258b2", "#df9b35", "#d8472e"];
  for (let i = 0; i < 16; i++) {
    const x = 80 + i * 124 + (r() - 0.5) * 28;
    const cw = 52 + r() * 26, ch = 64 + r() * 34;
    const col = cardCols[i % cardCols.length];
    g.save();
    g.translate(x, 108);
    g.rotate((r() - 0.5) * 0.25);
    g.fillStyle = C.sticker;
    g.fillRect(-cw / 2 - 4, -ch - 4, cw + 8, ch + 8);
    g.fillStyle = col;
    g.fillRect(-cw / 2, -ch, cw, ch);
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.fillRect(-cw / 2 + 8, -ch + 14, cw - 16, 6);
    g.fillRect(-cw / 2 + 8, -ch + 28, (cw - 16) * 0.7, 6);
    g.restore();
  }
  return c;
}

export function drawArch1M(w = 1024, h = 440) {
  const c = canvas(w, h), g = c.getContext("2d");
  const arch = (g) => {
    rr(g, 110, 56, w - 220, h - 76, 170);
  };
  const wings = [
    (g) => rr(g, 32, 160, 130, 220, 18),
    (g) => rr(g, w - 162, 160, 130, 220, 18),
  ];
  stickerMargin(g, [arch, ...wings], 16);
  cutFill(g, wings[0], C.think, 260, { shadow: false });
  cutFill(g, wings[1], C.code, 261, { shadow: false });
  cutFill(g, arch, "#f6f0e4", 262, { shadow: false });
  g.strokeStyle = C.ctx;
  g.lineWidth = 10;
  g.beginPath();
  rr(g, 134, 80, w - 268, h - 124, 150);
  g.stroke();
  label(g, "1M TOKENS", w / 2, 188, { font: FONT.type(122), color: C.ctx, spacing: 6 });
  label(g, "统一上下文窗口", w / 2, 304, { font: FONT.serif(900, 62), color: C.ink, spacing: 8 });
  return c;
}

// ------------------------------------------------------------------ Accordion panels: Thinking Levels → Multimodal Slats
export function drawPanelFrame(i, w = 1024, h = 920) {
  const c = canvas(w, h), g = c.getContext("2d");
  paperFill(g, w, h, "#f4ede0", { seed: 400 + i, fibres: 1 });
  // Film sprocket cutouts top & bottom
  g.fillStyle = "#2a2622";
  g.save();
  g.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 11; k++) {
    g.beginPath(); rr(g, 34 + k * 88, 16, 42, 30, 7); g.fill();
    g.beginPath(); rr(g, 34 + k * 88, h - 46, 42, 30, 7); g.fill();
  }
  g.restore();
  label(g, `0${i + 1}`, 62, 118, { font: FONT.type(86), color: "#5d554b", align: "left" });
  label(g, TIERS[i], w - 58, 120, { font: FONT.type(114), color: K[i], align: "right" });
  g.strokeStyle = "#2a2622";
  g.lineWidth = 6;
  g.strokeRect(56, 182, 912, 560);
  return c;
}

// Front of Venetian slats: ink-and-paper thinking depth blueprint (LOW → XHIGH)
export function drawThinkingSketch(i, W = 912, H = 560) {
  const c = canvas(W, H), g = c.getContext("2d");
  paperFill(g, W, H, "#f3ebd9", { seed: 310 + i, fibres: 0.9 });
  // faint blueprint grid
  g.strokeStyle = "rgba(45,60,80,0.12)";
  g.lineWidth = 2;
  for (let x = 40; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 40; y < H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

  // Thinking depth bar meter on bottom
  const bars = i + 1;
  for (let b = 0; b < 4; b++) {
    g.fillStyle = b < bars ? K[i] : "rgba(40,35,30,0.12)";
    g.beginPath();
    rr(g, 110 + b * 180, H - 96, 150, 44, 12);
    g.fill();
  }

  // Reasoning graph complexity scales with i (0=LOW .. 3=XHIGH)
  const nodes = [
    [[W * 0.25, H * 0.42], [W * 0.75, H * 0.42]],
    [[W * 0.2, H * 0.46], [W * 0.5, H * 0.26], [W * 0.5, H * 0.62], [W * 0.8, H * 0.44]],
    [[W * 0.16, H * 0.46], [W * 0.38, H * 0.24], [W * 0.38, H * 0.64], [W * 0.62, H * 0.24], [W * 0.62, H * 0.64], [W * 0.84, H * 0.44]],
    [[W * 0.14, H * 0.44], [W * 0.34, H * 0.20], [W * 0.34, H * 0.44], [W * 0.34, H * 0.68], [W * 0.58, H * 0.24], [W * 0.58, H * 0.64], [W * 0.84, H * 0.44]],
  ][i];

  g.strokeStyle = "#2b2723";
  g.lineWidth = 6;
  g.lineCap = "round";
  for (let a = 0; a < nodes.length; a++) {
    for (let b = a + 1; b < nodes.length; b++) {
      const dx = nodes[b][0] - nodes[a][0], dy = nodes[b][1] - nodes[a][1];
      if (dx > 20 && Math.hypot(dx, dy) < 340) {
        g.beginPath();
        g.moveTo(nodes[a][0], nodes[a][1]);
        g.lineTo(nodes[b][0], nodes[b][1]);
        g.stroke();
      }
    }
  }
  for (let k = 0; k < nodes.length; k++) {
    const [nx, ny] = nodes[k];
    g.beginPath();
    g.arc(nx, ny, k === nodes.length - 1 ? 36 : 24, 0, 6.283);
    g.fillStyle = k === nodes.length - 1 ? K[i] : "#fbf6ec";
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = "#2b2723";
    g.stroke();
  }
  return c;
}

// Back of Venetian slats: 4 rich visual styles representing Native Multimodal capabilities
export function drawModalLook(i, W = 912, H = 560) {
  const c = canvas(W, H), g = c.getContext("2d");
  if (i === 0) {
    // Panel 1: CODE — dark blueprint terminal + crisp syntax paper blocks
    g.fillStyle = "#16243d";
    g.fillRect(0, 0, W, H);
    paperFill(g, W, H, "rgba(0,0,0,0)", { seed: 451, fibres: 0.6, mottle: 0.04 });
    g.fillStyle = "#213659";
    g.beginPath(); rr(g, 48, 44, W - 96, H - 88, 22); g.fill();
    g.fillStyle = "#d8472e"; g.beginPath(); g.arc(100, 92, 14, 0, 6.283); g.fill();
    g.fillStyle = "#f2c230"; g.beginPath(); g.arc(144, 92, 14, 0, 6.283); g.fill();
    g.fillStyle = "#2a827d"; g.beginPath(); g.arc(188, 92, 14, 0, 6.283); g.fill();
    const lines = [
      [100, 165, 220, "#58f0ff"], [340, 165, 300, "#f2c230"],
      [140, 228, 420, "#fbf6ec"], [140, 290, 260, "#ff7cc8"], [420, 290, 240, "#58f0ff"],
      [140, 352, 510, "#8ce0d8"], [100, 414, 190, "#f2c230"],
    ];
    for (const [x, y, lw, col] of lines) {
      g.fillStyle = col;
      g.beginPath(); rr(g, x, y, lw, 28, 10); g.fill();
    }
    label(g, "CODE", W - 126, H - 98, { font: FONT.type(74), color: "#58f0ff", align: "right" });
  } else if (i === 1) {
    // Panel 2: PDF / DOCS — bold pop-art halftone editorial chart sheet
    g.fillStyle = "#52bce0";
    g.fillRect(0, 0, W, H);
    for (let y = 10; y < H; y += 20) {
      for (let x = (y / 20) % 2 ? 10 : 0; x < W; x += 20) {
        g.fillStyle = "#2f92be";
        g.beginPath(); g.arc(x, y, 5, 0, 6.283); g.fill();
      }
    }
    cutFill(g, (g) => rr(g, 84, 58, 420, 444, 18), "#fbf6ec", 452);
    g.strokeStyle = "#181818"; g.lineWidth = 7;
    g.beginPath(); rr(g, 84, 58, 420, 444, 18); g.stroke();
    // Bar chart inside PDF
    const bCols = [C.ctx, C.think, C.modal, C.code];
    for (let k = 0; k < 4; k++) {
      const bh = 90 + k * 42;
      g.fillStyle = bCols[k];
      g.fillRect(130 + k * 84, 440 - bh, 56, bh);
      g.strokeRect(130 + k * 84, 440 - bh, 56, bh);
    }
    // Floating red stamp badge
    cutFill(g, (g) => rr(g, 540, 120, 300, 180, 20), C.modal, 453);
    label(g, "PDF", 690, 214, { font: FONT.type(106), color: "#fbf6ec" });
    cutFill(g, (g) => rr(g, 540, 336, 300, 130, 18), C.yellow, 454);
    label(g, "DATA", 690, 404, { font: FONT.type(72), color: "#1a1815" });
  } else if (i === 2) {
    // Panel 3: AUDIO / VIDEO — warm sunset silhouette cinema + acoustic waveform
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#f2b866");
    bg.addColorStop(0.62, "#d85d3c");
    bg.addColorStop(1, "#2a1b28");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    cutFill(g, (g) => g.arc(W * 0.5, H * 0.44, 134, 0, 6.283), "#fbf2db", 455);
    cutFill(g, (g) => poly(g, [[W * 0.46, H * 0.34], [W * 0.58, H * 0.44], [W * 0.46, H * 0.54]]), "#d8472e", 456);
    // Waveform bars below
    g.fillStyle = "#1b141a";
    for (let k = 0; k < 18; k++) {
      const bh = 30 + Math.abs(Math.sin(k * 0.72)) * 96;
      g.beginPath(); rr(g, 76 + k * 43, H - 140 - bh / 2, 24, bh, 12); g.fill();
    }
    label(g, "A/V", W - 96, 86, { font: FONT.type(76), color: "#2a1b28", align: "right" });
  } else {
    // Panel 4: AGENT / NEON — luminous glowing Neon Prism network (homage to popup-book-constraints' Neon look!)
    const s = g.createLinearGradient(0, 0, 0, H);
    s.addColorStop(0, "#120d2e");
    s.addColorStop(0.55, "#26124d");
    s.addColorStop(1, "#09071c");
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    const glowPath = (col, lw, fn) => {
      g.save();
      g.beginPath(); fn(g);
      g.shadowColor = col; g.shadowBlur = 24;
      g.strokeStyle = col; g.lineWidth = lw;
      g.stroke();
      g.shadowBlur = 6; g.strokeStyle = "#ffffff"; g.lineWidth = lw * 0.4; g.globalAlpha = 0.65;
      g.stroke();
      g.restore();
    };
    glowPath("#58f0ff", 6, (g) => {
      g.arc(W / 2, H / 2, 185, 0, 6.283);
    });
    glowPath("#ff4fb0", 6, (g) => {
      g.ellipse(W / 2, H / 2, 290, 105, 0.32, 0, 6.283);
    });
    glowPath("#ffe14d", 8, (g) => {
      star4(g, W / 2, H / 2, 128, 42);
    });
    for (const [nx, ny, col] of [[180, 145, "#58f0ff"], [732, 145, "#ff4fb0"], [180, 415, "#ffe14d"], [732, 415, "#58f0ff"]]) {
      glowPath(col, 6, (g) => g.arc(nx, ny, 30, 0, 6.283));
    }
    label(g, "NEON", W / 2, H - 64, { font: FONT.type(76), color: "#58f0ff", spacing: 14 });
  }
  return c;
}

export function drawModalLabel(i, w = 440, h = 136) {
  const c = canvas(w, h), g = c.getContext("2d");
  cutPath(g, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], { seed: 430 + i, wobble: 1.1 });
  g.save();
  g.clip();
  paperFill(g, w, h, K[i], { seed: 440 + i, fibres: 0.85 });
  g.restore();
  label(g, MODAL_NAMES[i], w / 2, h / 2 + 4, { font: FONT.serif(900, 82), color: "#fbf6ec", spacing: 10 });
  return c;
}

// ------------------------------------------------------------------ 4 miniature cut-paper standee props
export function drawModalProp(i, w = 560, h = 480) {
  const c = canvas(w, h), g = c.getContext("2d");
  const parts = [];
  const P = (color, build, seed) => parts.push({ color, build, seed });

  if (i === 0) { // Retro Code Terminal
    P("#e4ddcc", (g) => { rr(g, 110, 64, 340, 270, 24); g.rect(220, 334, 120, 42); rr(g, 88, 376, 384, 64, 12); }, 501);
    P("#17273b", (g) => rr(g, 148, 100, 264, 196, 20), 502);
    P("#58f0ff", (g) => { g.rect(180, 138, 130, 18); g.rect(180, 180, 180, 18); g.rect(180, 222, 98, 18); }, 503);
    P("#f2c230", (g) => g.rect(294, 222, 66, 18), 504);
  } else if (i === 1) { // Document & Chart Stack
    P("#f5efe2", (g) => rr(g, 140, 72, 280, 356, 16), 511);
    P(C.ctx, (g) => g.rect(180, 240, 44, 136), 512);
    P(C.think, (g) => g.rect(252, 184, 44, 192), 513);
    P(C.modal, (g) => g.rect(324, 136, 44, 240), 514);
    P("#2b2723", (g) => g.rect(168, 374, 220, 12), 515);
  } else if (i === 2) { // Cinema Clapperboard
    P("#26242a", (g) => { rr(g, 114, 174, 332, 250, 18); }, 521);
    P("#e8e0cf", (g) => { g.save(); g.translate(114, 174); g.rotate(-0.22); rr(g, 0, -56, 332, 54, 10); g.restore(); }, 522);
    P(C.modal, (g) => { g.save(); g.translate(114, 174); g.rotate(-0.22); for (let k = 0; k < 4; k++) poly(g, [[40 + k * 76, -56], [76 + k * 76, -56], [56 + k * 76, -2], [20 + k * 76, -2]]); g.restore(); }, 523);
    P("#ffd36b", (g) => poly(g, [[246, 256], [332, 304], [246, 352]]), 524);
  } else { // Autonomous Agent Beacon Compass
    P("#2a2622", (g) => g.rect(274, 236, 12, 200), 531);
    P("#1c2b47", (g) => g.arc(280, 186, 124, 0, 6.283), 532);
    P("#fbf6ec", (g) => g.arc(280, 186, 94, 0, 6.283), 533);
    P(C.neonCyan, (g) => star4(g, 280, 186, 76, 26), 534);
    P(C.code, (g) => star4(g, 280, 186, 38, 12), 535);
  }

  stickerMargin(g, parts.map((p) => p.build), 16);
  for (const p of parts) cutFill(g, p.build, p.color, p.seed, { shadow: false });
  return c;
}

// ------------------------------------------------------------------ Thinking Gauge Dial (standee)
export function drawThinkingDial(w = 512, h = 380) {
  const c = canvas(w, h), g = c.getContext("2d");
  const body = (g) => {
    g.arc(w / 2, h - 56, 208, Math.PI, 0);
    g.lineTo(w / 2 + 208, h - 22);
    g.lineTo(w / 2 - 208, h - 22);
    g.closePath();
  };
  stickerMargin(g, [body], 14);
  cutFill(g, body, "#f6f0e4", 601, { shadow: false });

  // 4 colored arc segments
  const segCols = [C.ctx, C.think, C.modal, C.code];
  for (let i = 0; i < 4; i++) {
    const a0 = Math.PI + (i * Math.PI) / 4 + 0.04;
    const a1 = Math.PI + ((i + 1) * Math.PI) / 4 - 0.04;
    g.beginPath();
    g.arc(w / 2, h - 56, 162, a0, a1);
    g.strokeStyle = segCols[i];
    g.lineWidth = 34;
    g.lineCap = "butt";
    g.stroke();
  }
  label(g, "THINKING", w / 2, h - 102, { font: FONT.type(42), color: "#2b2723", spacing: 3 });
  return c;
}

// ------------------------------------------------------------------ Centerpiece Hero: Cut-Paper Gemini 4 Neon Prism Star
export function drawNeonPrism(w = 720, h = 920) {
  const c = canvas(w, h), g = c.getContext("2d");
  const cx = w / 2, cy = 360;
  const parts = [];
  const P = (color, build, seed) => parts.push({ color, build, seed });

  // Pedestal base
  P("#1c2b47", (g) => poly(g, [[cx - 120, h - 32], [cx + 120, h - 32], [cx + 76, 620], [cx - 76, 620]]), 701);
  P("#e2be68", (g) => rr(g, cx - 96, 608, 192, 28, 8), 702);
  // Outer star aura rings
  P("#233b6e", (g) => star4(g, cx, cy, 296, 108), 703);
  P("#3d70f0", (g) => star4(g, cx, cy, 232, 82), 704);
  P(C.neonCyan, (g) => star4(g, cx, cy, 164, 56), 705);
  P("#ffffff", (g) => star4(g, cx, cy, 86, 28), 706);

  stickerMargin(g, [parts[0].build, parts[2].build], 20);
  for (const p of parts) cutFill(g, p.build, p.color, p.seed, { shadow: false });

  // Glowing inner highlight ring
  g.save();
  g.strokeStyle = "rgba(88,240,255,0.65)";
  g.lineWidth = 6;
  g.beginPath();
  g.arc(cx, cy, 200, 0, 6.283);
  g.stroke();
  label(g, "4", cx, 756, { font: FONT.type(126), color: C.gold });
  g.restore();
  return c;
}

// ------------------------------------------------------------------ Hero Paper Crest Plaque (Beat 6)
export function drawHeroCrest(w = 1280, h = 360) {
  const c = canvas(w, h), g = c.getContext("2d");
  const card = (g) => rr(g, 34, 34, w - 68, h - 68, 28);
  stickerMargin(g, [card], 18);
  cutFill(g, card, "#162440", 750, { shadow: false });

  g.strokeStyle = C.gold;
  g.lineWidth = 6;
  g.beginPath(); rr(g, 56, 56, w - 112, h - 112, 20); g.stroke();

  // Left & right miniature 4-point neon sparkles
  for (const sx of [138, w - 138]) {
    g.beginPath(); star4(g, sx, h / 2, 46, 15);
    g.fillStyle = C.neonCyan; g.fill();
  }

  label(g, "GEMINI 4 NEON", w / 2, h / 2 - 26, { font: FONT.type(114), color: "#f9eed3", spacing: 10 });
  label(g, "Google DeepMind · 1M Context · Multimodal", w / 2, h / 2 + 74, { font: FONT.type(38), color: C.neonCyan, spacing: 4 });
  return c;
}

// ------------------------------------------------------------------ Sweeping prism beam, waveform & hopping flag
export function drawBeam(w = 1024, h = 280) {
  const c = canvas(w, h), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, "rgba(120,242,255,0.88)");
  gr.addColorStop(0.45, "rgba(255,224,140,0.42)");
  gr.addColorStop(1, "rgba(120,242,255,0)");
  g.fillStyle = gr;
  g.beginPath();
  poly(g, [[0, h / 2 - 12], [w, 0], [w, h], [0, h / 2 + 12]]);
  g.fill();
  return c;
}

export function drawWaveform(w = 1024, h = 320) {
  const c = canvas(w, h), g = c.getContext("2d"), r = stream(710);
  const bars = [];
  for (let k = 0; k < 20; k++) {
    const a = 0.28 + 0.72 * Math.abs(Math.sin(k * 0.92)) * (0.6 + r() * 0.4);
    bars.push([36 + k * 48, a]);
  }
  const build = (g) => {
    for (const [x, a] of bars) rr(g, x, h / 2 - (a * h) / 2 + 14, 28, a * h - 28, 14);
  };
  stickerMargin(g, [build], 10);
  cutFill(g, build, C.neonCyan, 711, { shadow: false });
  return c;
}

export function drawFlag(w = 256, h = 256) {
  const c = canvas(w, h), g = c.getContext("2d");
  const b = (g) => poly(g, [[20, 30], [230, 90], [20, 150]]);
  stickerMargin(g, [b], 10);
  cutFill(g, b, C.modal, 720, { shadow: false });
  return c;
}
