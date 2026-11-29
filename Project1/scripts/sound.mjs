#!/usr/bin/env node
// sound.mjs — Real-foley + sampled glockenspiel/music-box audio engine for the 14.0s Gemini 4 Neon pop-up book.
// Powered by curated CC0 Freesound recordings (assets/audio/sfx/*.mp3) decoded via ffmpeg-static,
// locked to src/timeline.js with stereo staging, round-robin variation, and broadcast-grade mastering.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import { T, DURATION } from "../src/timeline.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SFX_DIR = path.join(ROOT, "assets", "audio", "sfx");
const SR = 48000;
const N = Math.ceil(DURATION * SR);
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- deterministic PRNG & math
let seed = 0x4e656f6e; // "Neon"
const rand = () => {
  seed ^= seed << 13; seed >>>= 0;
  seed ^= seed >>> 17;
  seed ^= seed << 5; seed >>>= 0;
  return seed / 4294967296;
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const db = (d) => Math.pow(10, d / 20);
const todb = (v) => (20 * Math.log10(Math.max(1e-9, v))).toFixed(1);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------- biquad EQ / filter
class BQ {
  constructor(type = "lp", f = 1000, q = 0.707, gainDb = 0) {
    this.z1 = 0; this.z2 = 0;
    this.set(type, f, q, gainDb);
  }
  set(type, f, q = 0.707, gainDb = 0) {
    f = clamp(f, 20, SR * 0.46);
    q = Math.max(0.1, q);
    const w = (TAU * f) / SR;
    const c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    const A = Math.pow(10, gainDb / 40);
    let b0, b1, b2, a0, a1, a2;
    if (type === "lp") {
      b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0;
      a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
    } else if (type === "hp") {
      b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0;
      a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
    } else if (type === "peak") {
      b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A;
      a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A;
    } else if (type === "hs") {
      const sq = 2 * Math.sqrt(A) * al;
      b0 = A * ((A + 1) + (A - 1) * c + sq);
      b1 = -2 * A * ((A - 1) + (A + 1) * c);
      b2 = A * ((A + 1) + (A - 1) * c - sq);
      a0 = (A + 1) - (A - 1) * c + sq;
      a1 = 2 * ((A - 1) - (A + 1) * c);
      a2 = (A + 1) - (A - 1) * c - sq;
    } else {
      b0 = al; b1 = 0; b2 = -al;
      a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  p(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

function filterStereo(st, type, f, q = 0.707, gainDb = 0) {
  const fL = new BQ(type, f, q, gainDb);
  const fR = new BQ(type, f, q, gainDb);
  for (let i = 0; i < st.L.length; i++) {
    st.L[i] = fL.p(st.L[i]);
    st.R[i] = fR.p(st.R[i]);
  }
  return st;
}

// ---------------------------------------------------------------- stereo sample loader & slicer
const clipCache = new Map();

function loadClip(filename) {
  if (clipCache.has(filename)) return clipCache.get(filename);
  const full = path.join(SFX_DIR, filename);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing SFX sample: ${full}`);
  }
  const raw = execFileSync(
    ffmpegPath,
    ["-v", "error", "-i", full, "-f", "f32le", "-ac", "2", "-ar", String(SR), "pipe:1"],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  const interleaved = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  const len = interleaved.length >> 1;
  const L = new Float32Array(len);
  const R = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    L[i] = interleaved[i * 2];
    R[i] = interleaved[i * 2 + 1];
  }
  const clip = { L, R, len };
  clipCache.set(filename, clip);
  return clip;
}

function peakStereo(buf) {
  let m = 0;
  for (let i = 0; i < buf.L.length; i++) {
    const a = Math.abs(buf.L[i]), b = Math.abs(buf.R[i]);
    if (a > m) m = a;
    if (b > m) m = b;
  }
  return m;
}

// Catmull-Rom cubic interpolation for clean pitch-shifting / resampling
function sampleAt(arr, pos) {
  const i = Math.floor(pos);
  const t = pos - i;
  const x0 = arr[clamp(i - 1, 0, arr.length - 1)];
  const x1 = arr[clamp(i, 0, arr.length - 1)];
  const x2 = arr[clamp(i + 1, 0, arr.length - 1)];
  const x3 = arr[clamp(i + 2, 0, arr.length - 1)];
  const a0 = -0.5 * x0 + 1.5 * x1 - 1.5 * x2 + 0.5 * x3;
  const a1 = x0 - 2.5 * x1 + 2.0 * x2 - 0.5 * x3;
  const a2 = -0.5 * x0 + 0.5 * x2;
  const a3 = x1;
  return ((a0 * t + a1) * t + a2) * t + a3;
}

/**
 * Slice a stereo audio clip with cubic resampling, fades, optional EQ, and peak normalization.
 * `norm = 1` normalizes the slice peak to 1.0 so `gain` directly sets target peak amplitude.
 */
function slice(
  filename,
  startSec,
  endSec,
  { rate = 1, fadeIn = 0.005, fadeOut = 0.03, hp = 70, lp = 0, norm = 1, shape = null } = {}
) {
  const clip = loadClip(filename);
  const s0 = clamp(startSec * SR, 0, clip.len - 2);
  const s1 = clamp((endSec ?? clip.len / SR) * SR, s0 + 1, clip.len - 1);
  const outLen = Math.max(1, Math.floor((s1 - s0) / rate));
  const L = new Float32Array(outLen);
  const R = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const p = s0 + i * rate;
    L[i] = sampleAt(clip.L, p);
    R[i] = sampleAt(clip.R, p);
  }
  const buf = { L, R };
  if (hp > 0) filterStereo(buf, "hp", hp, 0.707);
  if (lp > 0) filterStereo(buf, "lp", lp, 0.707);

  const nIn = Math.min(outLen, Math.max(1, Math.round(fadeIn * SR)));
  const nOut = Math.min(outLen, Math.max(1, Math.round(fadeOut * SR)));
  for (let i = 0; i < nIn; i++) {
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / nIn);
    L[i] *= g; R[i] *= g;
  }
  for (let i = 0; i < nOut; i++) {
    const k = outLen - 1 - i;
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / nOut);
    L[k] *= g; R[k] *= g;
  }
  if (shape) {
    for (let i = 0; i < outLen; i++) {
      const g = shape(i / outLen);
      L[i] *= g; R[i] *= g;
    }
  }
  if (norm > 0) {
    const pk = peakStereo(buf);
    if (pk > 1e-6) {
      const sc = norm / pk;
      for (let i = 0; i < outLen; i++) { L[i] *= sc; R[i] *= sc; }
    }
  }
  return buf;
}

// ---------------------------------------------------------------- stem mixer with stereo pan/width
const stem = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
const foley = stem();
const music = stem();
const fx = stem(); // Chimes & atmospheric risers (slightly wetter space than dry tabletop foley)

// Place a stereo buffer onto a stem with constant-power pan (preserving stereo width when width > 0)
function placeStereo(st, t0, buf, { pan = 0, gain = 1, width = 0.7 } = {}) {
  const p = clamp(pan, -1, 1);
  const a = ((p + 1) * Math.PI) / 4;
  const gl = Math.cos(a) * Math.SQRT2 * gain;
  const gr = Math.sin(a) * Math.SQRT2 * gain;
  const s0 = Math.round(t0 * SR);
  const len = buf.L.length;
  for (let i = 0; i < len; i++) {
    const k = s0 + i;
    if (k < 0 || k >= N) continue;
    const mid = 0.5 * (buf.L[i] + buf.R[i]);
    const side = 0.5 * (buf.L[i] - buf.R[i]) * width;
    st.L[k] += (mid + side) * gl;
    st.R[k] += (mid - side) * gr;
  }
}

const F = (t, buf, pan = 0, gain = 1, width = 0.65) => placeStereo(foley, t, buf, { pan, gain, width });
const X = (t, buf, pan = 0, gain = 1, width = 1.0) => placeStereo(fx, t, buf, { pan, gain, width });

// Warm subtle low-end body enhancer for the big book burst (paired with real Book Drop recording)
function warmSubThump({ dur = 0.36, f0 = 96, f1 = 46, amp = 0.35 }) {
  const len = Math.floor(dur * SR);
  const L = new Float32Array(len);
  const R = new Float32Array(len);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const u = i / len;
    ph += (TAU * f0 * Math.pow(f1 / f0, Math.min(1, u * 2.2))) / SR;
    const v = Math.tanh(Math.sin(ph) * 1.4) * Math.exp(-u * 6.5) * (1 - Math.exp(-i / 60)) * amp;
    L[i] = v; R[i] = v;
  }
  return { L, R };
}

// ---------------------------------------------------------------- Curated CC0 Freesound Library
const SFX = {
  pageFlip:      "fs_429724_book_page-wav.mp3",           // CC0, 0.04–0.42s crisp single page flip
  pageShuffle:   "fs_172304_BookPageShuffle.mp3",         // CC0, 0.22–2.98s stiff-papered book thumb shuffle
  paperSlide:    "fs_464302_PaperSlide-wav.mp3",          // CC0, 0.14–1.44s smooth desk paper slide
  envSlide:      "fs_444431_Sliding-Envelope-wav.mp3",    // CC0, 0.34–0.78s crisp cardstock envelope slide
  pageRustle:    "fs_211246_PageRustle.mp3",              // CC0, 0.44–0.96s folded stiff printed paper
  paperFold:     "fs_68224_paper_double-wav.mp3",         // CC0, 0.24–0.95s crisp paper fold
  paperUnfold:   "fs_360646_Paper-drawn-with-rustle.mp3", // CC0, multi-segment envelope unfold
  cardFlip:      "fs_84322_flipCard-wav.mp3",             // CC0, 0.34–0.70s crisp card flip (pk@0.50s)
  bookSlam:      "fs_319809_Book-slamming-shut-1.mp3",    // CC0, 0.00–0.22s hardcover book impact transient
  bookDrop:      "fs_484906_Book-Drop-10.mp3",            // CC0, 0.26–0.68s heavy book drop on wooden desk
  ratchet:       "fs_376195_toy-ratchet-wav.mp3",         // CC0, MKH416 discrete mechanical ratchet clicks
  switchClick:   "fs_278205_Switch-Flip-1.mp3",           // CC0, 0.00–0.08s tactile mechanical latch click
  woodKnock:     "fs_369710_Wood-Knock.mp3",              // CC0, 0.00–0.12s warm wooden desk/block knock
  stamp:         "fs_470710_traditional-stamp-wav.mp3",   // CC0, 0.48–0.76s authentic rubber stamp hit
  windUp:        "fs_171233_clock-music-box-spring-mechanism-wind-up.mp3", // CC0, real music-box wind-up
  gleamChime:    "fs_351408_GLEAM-GLOW-SFX-CHIME-wav.mp3",// CC0, 1.40–3.50s left-to-right chime shimmer
  whooshLight:   "fs_701104_Whoosh-stereo-light-transition.mp3", // CC0, 0.24–0.88s airy stereo transition
  glockG6:       "fs_11088_g1-wav.mp3",                   // CC0, real glockenspiel G6 (MIDI 91.0, 1566 Hz)
  glockF7:       "fs_348923_Glockenspiel_45_f4_03.mp3",   // CC0, real glockenspiel F7 (MIDI 101.0, 2794 Hz)
};

// Discrete Sennheiser MKH416 ratchet click windows measured from fs_376195_toy-ratchet-wav.mp3
const RATCHET_CLICKS = [
  [0.428, 0.468], [0.568, 0.608], [0.678, 0.718], [0.802, 0.842],
  [0.946, 0.986], [1.096, 1.136], [1.246, 1.286], [1.428, 1.468],
  [1.592, 1.632], [1.716, 1.756], [1.826, 1.866], [2.012, 2.052],
];

// Reusable foley helpers (real recordings, natural round-robin pitch variations)
function pullTabFoley(t, pan, idx) {
  const r = 0.96 + idx * 0.04;
  // Stiff cardstock tab sliding smoothly out of its paper slot + tactile latch click at end
  F(t - 0.03, slice(SFX.envSlide, 0.34, 0.68, { rate: r, fadeIn: 0.012, fadeOut: 0.04, hp: 160 }), pan, 0.62);
  F(t + 0.18, slice(SFX.switchClick, 0.00, 0.075, { rate: 1.08 + idx * 0.05, fadeIn: 0.002, fadeOut: 0.02, hp: 350 }), pan, 0.34);
}

function paperPopup(t, pan, { pitch = 1.0, gain = 0.48 } = {}) {
  // Authentic folded cardstock crease + card snap
  F(t - 0.02, slice(SFX.paperFold, 0.25, 0.56, { rate: pitch * 1.12, fadeIn: 0.008, fadeOut: 0.05, hp: 140 }), pan, gain * 0.85);
  F(t + 0.02, slice(SFX.cardFlip, 0.43, 0.64, { rate: pitch * 1.05, fadeIn: 0.004, fadeOut: 0.04, hp: 220 }), pan, gain * 0.72);
}

// ================================================================= FOLEY & FX SCORE
// ----------------------------------------------------------------- BEAT 1 (0.00–2.20s)
// Flat grey sheets resting on warm wood desk; 4 pull-tabs emerge, tags flip up, book winds up & trembles
F(0.06, slice(SFX.pageRustle, 0.44, 0.96, { rate: 0.95, fadeIn: 0.04, fadeOut: 0.10, hp: 160 }), -0.18, 0.42);

for (let i = 0; i < 4; i++) {
  const pan = (i - 1.5) * 0.34;
  F(T.tabsOut + i * T.tabStep - 0.02, slice(SFX.envSlide, 0.35, 0.64, { rate: 0.95 + i * 0.055, fadeIn: 0.01, fadeOut: 0.04, hp: 180 }), pan, 0.46);
  F(T.tagsUp + i * T.tagStep + 0.01, slice(SFX.cardFlip, 0.44, 0.64, { rate: 0.96 + i * 0.06, fadeIn: 0.004, fadeOut: 0.03, hp: 240 }), pan, 0.48);
}

// Book trembles with tension: authentic music-box spring wind-up + crescendo stiff-page rustle!
const trembleDur = T.tremble[1] - T.tremble[0]; // 0.68s
F(
  T.tremble[0],
  slice(SFX.windUp, 0.14, 0.14 + trembleDur + 0.04, {
    rate: 1.02,
    fadeIn: 0.05,
    fadeOut: 0.03,
    hp: 260,
    shape: (u) => 0.45 + 0.55 * Math.pow(u, 1.3),
  }),
  0,
  0.54
);
F(
  T.tremble[0] + 0.06,
  slice(SFX.pageShuffle, 0.32, 0.32 + trembleDur, {
    rate: 1.15,
    fadeIn: 0.08,
    fadeOut: 0.04,
    hp: 200,
    shape: (u) => Math.pow(u, 1.4),
  }),
  0,
  0.42
);

// ----------------------------------------------------------------- BEAT 2 (2.20–4.30s)
// Hardcover pop-up book BURSTS OPEN! Grey sheets scatter, scroll unrolls, 1M Context Arch rises
F(T.burst - 0.015, slice(SFX.bookDrop, 0.265, 0.68, { rate: 0.92, fadeIn: 0.003, fadeOut: 0.08, hp: 45, lp: 4500 }), 0, 0.68);
F(T.burst - 0.005, slice(SFX.bookSlam, 0.00, 0.22, { rate: 0.96, fadeIn: 0.002, fadeOut: 0.05, hp: 80 }), 0, 0.44);
F(T.burst, warmSubThump({ dur: 0.38, f0: 92, f1: 44, amp: 0.30 }), 0, 1.0, 0);
X(T.burst - 0.14, slice(SFX.whooshLight, 0.24, 0.86, { rate: 1.08, fadeIn: 0.04, fadeOut: 0.14, hp: 140, lp: 7500 }), 0, 0.36, 1.0);

// Cascade of grey paper sheets flying outward into stereo field
F(T.burst + 0.02, slice(SFX.pageShuffle, 1.25, 2.08, { rate: 1.12, fadeIn: 0.01, fadeOut: 0.12, hp: 220 }), 0, 0.52, 0.9);
const scatterOffsets = [0.03, 0.09, 0.16, 0.23, 0.31];
scatterOffsets.forEach((dt, i) => {
  const pan = (i % 2 === 0 ? -1 : 1) * (0.45 + (i % 3) * 0.16);
  F(T.burst + dt, slice(SFX.pageFlip, 0.08, 0.40, { rate: 0.95 + i * 0.07, fadeIn: 0.008, fadeOut: 0.05, hp: 220 }), pan, 0.34);
});

// Pull-tab #1 & Document Scroll unroll
pullTabFoley(T.pull[0], -0.45, 0);
const scrollDur = T.scroll[1] - T.scroll[0]; // 0.92s
F(
  T.scroll[0],
  slice(SFX.paperSlide, 0.18, 0.18 + scrollDur + 0.05, {
    rate: 1.02,
    fadeIn: 0.04,
    fadeOut: 0.12,
    hp: 180,
    shape: (u) => Math.sin(Math.min(1, u) * Math.PI * 0.85) * 0.75 + 0.25,
  }),
  0,
  0.48
);
F(T.scroll[0] + 0.10, slice(SFX.paperUnfold, 0.88, 1.68, { rate: 1.06, fadeIn: 0.03, fadeOut: 0.08, hp: 240 }), 0.12, 0.28);

// 1M Context architectural layers pop up sequentially
paperPopup(T.horizon + 0.04, -0.22, { pitch: 0.88, gain: 0.48 });
paperPopup(T.stacks + 0.04, 0.22, { pitch: 0.98, gain: 0.48 });
paperPopup(T.arch1M + 0.05, 0.0, { pitch: 1.08, gain: 0.58 });

// ----------------------------------------------------------------- BEAT 3 (4.30–6.60s)
// Thinking Levels: pull-tab #2, 4-tier accordion unfolds, mechanical dial steps LOW→MED→HIGH→XHIGH
pullTabFoley(T.pull[1], -0.18, 1);
paperPopup(T.accRise + 0.03, -0.35, { pitch: 0.90, gain: 0.54 });

// Three crisp accordion fold creases sweeping left-to-right
[0, 1, 2].forEach((k) => {
  const tFold = T.accOpen[0] + 0.05 + k * 0.20;
  const pan = -0.35 + k * 0.35;
  F(tFold, slice(SFX.paperFold, 0.25, 0.50, { rate: 1.0 + k * 0.08, fadeIn: 0.006, fadeOut: 0.04, hp: 180 }), pan, 0.54);
  F(tFold + 0.04, slice(SFX.pageFlip, 0.14, 0.38, { rate: 1.12 + k * 0.07, fadeIn: 0.006, fadeOut: 0.04, hp: 280 }), pan, 0.34);
});

// Thinking dial pops up
paperPopup(T.dialRise + 0.04, -0.48, { pitch: 1.14, gain: 0.46 });

// 4 mechanical ratchet clicks stepping LOW → MED → HIGH → XHIGH (Sennheiser MKH 416 recordings!)
for (let i = 0; i < 4; i++) {
  const td = T.dialStepStart + i * T.dialStepGap;
  const [rs, re] = RATCHET_CLICKS[i * 2];
  const pan = -0.44 + i * 0.28;
  const pitch = 0.92 + i * 0.10;
  F(td - 0.004, slice(SFX.ratchet, rs, re, { rate: pitch, fadeIn: 0.002, fadeOut: 0.008, hp: 320 }), pan, 0.68);
  // Subtle wooden body resonance beneath each notch
  F(td, slice(SFX.woodKnock, 0.00, 0.065, { rate: 1.35 + i * 0.12, fadeIn: 0.002, fadeOut: 0.02, hp: 220, lp: 2800 }), pan, 0.28);
  // Final XHIGH detent latch!
  if (i === 3) {
    F(td + 0.01, slice(SFX.switchClick, 0.00, 0.07, { rate: 1.25, fadeIn: 0.002, fadeOut: 0.015, hp: 450 }), pan, 0.42);
  }
}

// ----------------------------------------------------------------- BEAT 4 (6.60–9.20s)
// Native Multimodal: pull-tab #3, 4×6 Venetian-blind slats flip like a paper split-flap board + 4 props pop up
pullTabFoley(T.pull[2], 0.18, 2);

for (let i = 0; i < 4; i++) {
  const pan = -0.48 + i * 0.32;
  for (let k = 0; k < 6; k++) {
    const ts = T.slats + i * T.slatStep + k * T.slatLag + 0.04;
    const [rs, re] = RATCHET_CLICKS[(i * 6 + k) % RATCHET_CLICKS.length];
    // Tactile paper split-flap combo: crisp card flip transient + micro mechanical ratchet click
    F(ts - 0.008, slice(SFX.cardFlip, 0.455, 0.565, { rate: 1.15 + k * 0.055 + i * 0.03, fadeIn: 0.003, fadeOut: 0.02, hp: 360 }), pan, 0.36);
    F(ts, slice(SFX.ratchet, rs, re, { rate: 1.18 + k * 0.05, fadeIn: 0.001, fadeOut: 0.008, hp: 500 }), pan, 0.28);
  }
  const tp = T.propsStart + i * T.propStep + 0.04;
  paperPopup(tp, pan, { pitch: 1.02 + i * 0.06, gain: 0.50 });
  // Prop #3 is the striped film clapperboard — add a crisp wooden clap accent!
  if (i === 2) {
    F(tp + 0.02, slice(SFX.woodKnock, 0.00, 0.075, { rate: 1.65, fadeIn: 0.002, fadeOut: 0.02, hp: 350 }), pan, 0.52);
  }
}

// ----------------------------------------------------------------- BEAT 5 (9.20–11.40s)
// Agentic Speed & Steerability: pull-tab #4, Neon Prism rises, chime beam sweeps, flag hops, 4 stamps land
pullTabFoley(T.pull[3], 0.45, 3);

// Hero Neon Prism Star pops up with presence
paperPopup(T.prismRise + 0.03, 0, { pitch: 1.12, gain: 0.58 });
F(T.prismRise + 0.02, slice(SFX.bookDrop, 0.27, 0.54, { rate: 1.15, fadeIn: 0.004, fadeOut: 0.06, hp: 60, lp: 1800 }), 0, 0.42);

// Sweeping neon beam — authentic left-to-right shimmering chime tree!
X(T.beam - 0.18, slice(SFX.gleamChime, 1.45, 3.15, { rate: 1.06, fadeIn: 0.08, fadeOut: 0.28, hp: 400 }), 0, 0.44, 1.0);

// Audio waveform prop rises on right
paperPopup(T.waveRise + 0.04, 0.50, { pitch: 1.18, gain: 0.40 });

// Red agent flag hops across 4 positions (warm crisp wooden taps ascending slightly in pitch)
let pt = T.play;
T.dwell.forEach((d, k) => {
  const pan = -0.42 + k * 0.28;
  F(pt - 0.004, slice(SFX.woodKnock, 0.00, 0.09, { rate: 1.12 + k * 0.09, fadeIn: 0.002, fadeOut: 0.025, hp: 180 }), pan, 0.56);
  pt += d;
});

// 4 red verification checkmarks stamp onto the 4 pull-tabs (authentic rubber stamp recordings!)
for (let i = 0; i < 4; i++) {
  const pan = (i - 1.5) * 0.34;
  const tc = T.checks + i * T.checkStep;
  F(tc - 0.018, slice(SFX.stamp, 0.482, 0.74, { rate: 1.00 + i * 0.045, fadeIn: 0.003, fadeOut: 0.04, hp: 110 }), pan, 0.58);
}

// ----------------------------------------------------------------- BEAT 6 (11.40–14.00s)
// Grand Pull-Back Hero Lockup: gentle airy camera pull-back + crest unfolds + warm crystalline chime bloom
X(11.40, slice(SFX.whooshLight, 0.26, 0.90, { rate: 0.92, fadeIn: 0.06, fadeOut: 0.18, hp: 150, lp: 5800 }), 0, 0.28, 1.0);
paperPopup(T.crestRise + 0.02, 0, { pitch: 0.98, gain: 0.56 });
F(T.crestRise + 0.01, slice(SFX.pageFlip, 0.06, 0.42, { rate: 0.92, fadeIn: 0.01, fadeOut: 0.06, hp: 180 }), 0, 0.40);
X(T.crestRise - 0.06, slice(SFX.gleamChime, 1.62, 3.55, { rate: 0.98, fadeIn: 0.12, fadeOut: 0.42, hp: 350 }), 0, 0.40, 1.0);

// ================================================================= SAMPLED GLOCKENSPIEL + WARM MUSIC-BOX SCORE
// Hybrid real-sampled instrument:
//   - Real CC0 Glockenspiel F7 (MIDI 101) for airy upper sparkles (MIDI >= 79)
//   - Real CC0 Glockenspiel G6 (MIDI 91) for crisp mid-high melody & arpeggios (MIDI 60..78)
//   - Warm wooden-box resonant tine underneath for rich low-mid harmony & bass (MIDI < 64)
const glockG6Raw = slice(SFX.glockG6, 0.0, 3.2, { rate: 1, fadeIn: 0.001, fadeOut: 0.25, hp: 220, norm: 1 });
const glockF7Raw = slice(SFX.glockF7, 0.0, 2.8, { rate: 1, fadeIn: 0.001, fadeOut: 0.25, hp: 300, norm: 1 });

function playSampledBell(src, rootMidi, midi, { amp = 0.2, decay = 1.6 }) {
  const rate = Math.pow(2, (midi - rootMidi) / 12);
  const maxDur = Math.min(3.0, decay * 2.2);
  const outLen = Math.min(Math.floor(maxDur * SR), Math.floor((src.L.length - 4) / rate));
  const L = new Float32Array(outLen);
  const R = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const p = i * rate;
    const env = Math.exp(-i / (decay * SR)) * Math.min(1, i / 18);
    L[i] = sampleAt(src.L, p) * env * amp;
    R[i] = sampleAt(src.R, p) * env * amp;
  }
  return { L, R };
}

function warmBassPluck(midi, { amp = 0.2, decay = 1.8 }) {
  const f = hz(midi);
  const len = Math.floor(Math.min(3.2, decay * 2.2) * SR);
  const L = new Float32Array(len);
  const R = new Float32Array(len);
  const partials = [
    [1.0, 1.0, decay],
    [2.0, 0.32, decay * 0.45],
    [3.0, 0.08, decay * 0.24],
    [4.0, 0.03, decay * 0.14],
  ];
  for (const [r, a, d] of partials) {
    const w = (TAU * f * r) / SR;
    let ph = rand() * TAU;
    for (let i = 0; i < len; i++) {
      ph += w;
      const v = Math.sin(ph) * a * Math.exp(-i / (d * SR));
      L[i] += v; R[i] += v;
    }
  }
  for (let i = 0; i < len; i++) {
    const g = amp * Math.min(1, i / 65);
    L[i] *= g; R[i] *= g;
  }
  return { L, R };
}

function note(t, midi, { amp = 0.16, decay = 1.4, bright = 1.0 } = {}) {
  // Subtle humanization (±2.5ms timing, ±5% velocity) for handmade warmth
  const jt = t + (rand() - 0.5) * 0.005;
  const vel = amp * (0.95 + rand() * 0.10);
  const pan = clamp((midi - 72) / 28, -0.58, 0.58);

  if (midi < 56) {
    // Deep warm wood-box bass note + faint octave bell overtone
    placeStereo(music, jt, warmBassPluck(midi, { amp: vel * 1.15, decay }), { pan: pan * 0.5, gain: 1, width: 0.4 });
    placeStereo(music, jt, playSampledBell(glockG6Raw, 91, midi + 24, { amp: vel * 0.16 * bright, decay: decay * 0.65 }), { pan, gain: 1, width: 0.7 });
  } else if (midi >= 80) {
    // Upper crystalline sparkle register -> real F7 glockenspiel recording
    placeStereo(music, jt, playSampledBell(glockF7Raw, 101, midi, { amp: vel * 0.92 * bright, decay }), { pan, gain: 1, width: 0.85 });
  } else {
    // Mid melodic core -> real G6 glockenspiel recording + touch of warm wooden body
    placeStereo(music, jt, playSampledBell(glockG6Raw, 91, midi, { amp: vel * 0.88, decay }), { pan, gain: 1, width: 0.8 });
    placeStereo(music, jt, warmBassPluck(midi, { amp: vel * 0.24, decay: decay * 0.7 }), { pan: pan * 0.6, gain: 1, width: 0.4 });
  }
}

// Beat 1: 4 expectant rising notes as the 4 pull-tabs fan out
[65, 69, 72, 76].forEach((m, i) => note(T.tagsUp + i * T.tagStep + 0.05, m, { amp: 0.14, decay: 1.35 }));

// Beat 2 burst: luminous F-major opening chord + sparkling upward run
[41, 53, 60, 65, 69, 72, 77].forEach((m, i) =>
  note(T.burst + 0.02 + i * 0.024, m, { amp: m < 55 ? 0.18 : 0.14, decay: 2.3, bright: m < 55 ? 0.5 : 1.0 })
);
[77, 79, 81, 84, 86, 89].forEach((m, i) =>
  note(T.burst + 0.18 + i * 0.052, m, { amp: 0.08, decay: 1.0, bright: 1.15 })
);

// Beats 2–5: Layered ostinato gaining voices with each pulled tab (F → Dm → Bb → C)
const STEP = 0.26;
const CHORDS = [
  { from: 2.50, arp: [65, 69, 72, 69], bass: 41, top: [77, 81] }, // F
  { from: 4.42, arp: [62, 65, 69, 65], bass: 38, top: [74, 77] }, // Dm
  { from: 6.70, arp: [58, 62, 65, 62], bass: 34, top: [74, 77] }, // Bb
  { from: 9.28, arp: [60, 64, 67, 64], bass: 36, top: [76, 79] }, // C
];
const chordAt = (t) => { let c = CHORDS[0]; for (const k of CHORDS) if (t >= k.from) c = k; return c; };

let idx = 0;
for (let t = 2.65; t < 11.45; t += STEP, idx++) {
  const c = chordAt(t);
  note(t, c.arp[idx % 4], { amp: 0.115, decay: 1.1 });
  if (t >= T.pull[1] && idx % 4 === 0) {
    note(t, c.bass + (idx % 8 === 0 ? 12 : 0), { amp: 0.145, decay: 1.7, bright: 0.45 });
  }
  if (t >= T.pull[2] && idx % 2 === 1) {
    note(t, c.top[(idx >> 1) % 2], { amp: 0.082, decay: 0.95, bright: 1.1 });
  }
}

// Beat 5: Playhead sparkle notes synchronized with hopping flag
pt = T.play;
T.dwell.forEach((d, k) => {
  note(pt, [84, 81, 86, 89][k % 4], { amp: 0.10, decay: 0.9, bright: 1.25 });
  pt += d;
});

// Beat 6: Hero resolution F-major chord + crystalline arpeggio + gentle closing cadence
[41, 53, 60, 65, 69, 72, 77, 81].forEach((m, i) =>
  note(T.crestRise + 0.02 + i * 0.024, m, { amp: m < 55 ? 0.18 : 0.14, decay: 2.6, bright: m < 55 ? 0.5 : 1.05 })
);
[77, 79, 81, 84, 86, 89, 93].forEach((m, i) =>
  note(T.crestRise + 0.18 + i * 0.055, m, { amp: 0.075, decay: 1.05, bright: 1.2 })
);
note(12.82, 81, { amp: 0.125, decay: 1.35 });
note(13.10, 79, { amp: 0.115, decay: 1.35 });
note(13.38, 77, { amp: 0.145, decay: 2.2 });
note(13.38, 65, { amp: 0.11, decay: 2.2 });

// ================================================================= ROOM REVERB, EQ & MASTERING
function reverb(st, { wet = 0.25, size = 1, damp = 0.35, fb = 0.83 }) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((l) => Math.round(l * size));
  const aps = [556, 441, 341, 225].map((l) => Math.round(l * size));
  for (const [ch, off] of [["L", 0], ["R", 23]]) {
    const x = st[ch], y = new Float32Array(N);
    const cb = combs.map((l) => ({ b: new Float32Array(l + off), i: 0, f: 0 }));
    const ap = aps.map((l) => ({ b: new Float32Array(l + off), i: 0 }));
    for (let n = 0; n < N; n++) {
      let acc = 0;
      for (const c of cb) {
        const o = c.b[c.i];
        c.f = o * (1 - damp) + c.f * damp;
        c.b[c.i] = x[n] * 0.015 + c.f * fb;
        c.i = (c.i + 1) % c.b.length;
        acc += o;
      }
      for (const a of ap) {
        const bo = a.b[a.i];
        const o = -acc + bo;
        a.b[a.i] = acc + bo * 0.5;
        a.i = (a.i + 1) % a.b.length;
        acc = o;
      }
      y[n] = acc;
    }
    for (let n = 0; n < N; n++) x[n] += y[n] * wet * 8;
  }
}

// Sculpt tonal balance per bus so foley and music never clash
filterStereo(foley, "hp", 55, 0.707);
filterStereo(foley, "hs", 4200, 0.707, 1.8);  // Gentle crisp paper air
filterStereo(music, "hp", 60, 0.707);
filterStereo(music, "peak", 260, 1.0, -1.5);  // Clean low-mid mud
filterStereo(music, "hs", 6500, 0.707, -1.2); // Silky warm bells, never harsh

// Cohesive acoustic space: intimate tabletop room for foley, lush warm chamber for music & chimes
reverb(foley, { wet: 0.06, size: 0.52, damp: 0.50, fb: 0.68 });
reverb(fx, { wet: 0.24, size: 1.08, damp: 0.32, fb: 0.82 });
reverb(music, { wet: 0.26, size: 1.12, damp: 0.34, fb: 0.83 });

const peakOf = (st) => {
  let m = 0;
  for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(st.L[i]), Math.abs(st.R[i]));
  return m;
};
const rmsOf = (st) => {
  let s = 0;
  for (let i = 0; i < N; i++) s += st.L[i] * st.L[i] + st.R[i] * st.R[i];
  return Math.sqrt(s / (2 * N));
};
const scale = (st, g) => {
  for (let i = 0; i < N; i++) { st.L[i] *= g; st.R[i] *= g; }
};

function softLimit(st, ceilingDb, kneeRatio = 0.68) {
  const ceiling = db(ceilingDb);
  const knee = ceiling * kneeRatio;
  for (let i = 0; i < N; i++) {
    const pk = Math.max(Math.abs(st.L[i]), Math.abs(st.R[i]));
    if (pk > knee) {
      const over = pk - knee;
      const span = ceiling - knee;
      const limited = knee + span * Math.tanh(over / span);
      const g = limited / pk;
      st.L[i] *= g;
      st.R[i] *= g;
    }
  }
}

// Tame single peak spikes on foley (e.g. burst thump) so tactile paper details stay crisp & forward
scale(foley, db(-0.5) / Math.max(1e-6, peakOf(foley)));
softLimit(foley, -3.2, 0.50);
scale(fx, db(-10.0) / Math.max(1e-6, peakOf(fx)));
for (let i = 0; i < N; i++) {
  foley.L[i] += fx.L[i];
  foley.R[i] += fx.R[i];
}
softLimit(foley, -2.5, 0.65);

// Keep warm glockenspiel/music-box sitting gracefully behind tactile foley, zero clipping on solo stem
scale(music, db(-19.5) / Math.max(1e-6, rmsOf(music)));
softLimit(music, -4.5, 0.60);

// Subtle dynamic ducking: let sharp foley transients (burst, ratchets, flaps, stamps) breathe through the score
const duckEnv = new Float32Array(N);
let envState = 0;
const atkCoef = Math.exp(-1 / (0.006 * SR));
const relCoef = Math.exp(-1 / (0.13 * SR));
for (let i = 0; i < N; i++) {
  const level = Math.max(Math.abs(foley.L[i]), Math.abs(foley.R[i]));
  envState = level > envState ? atkCoef * envState + (1 - atkCoef) * level : relCoef * envState + (1 - relCoef) * level;
  duckEnv[i] = clamp(1 - Math.max(0, envState - 0.10) * 0.55, 0.72, 1.0);
}

// Gentle 0.45s cosine fade out at end
const fadeStart = Math.round((DURATION - 0.45) * SR);
for (const st of [foley, music]) {
  for (let i = fadeStart; i < N; i++) {
    const g = 0.5 + 0.5 * Math.cos((Math.PI * (i / SR - (DURATION - 0.45))) / 0.45);
    st.L[i] *= g; st.R[i] *= g;
  }
}

// Combine stems with subtle dynamic ducking on music, then master to broadcast/social promo target (~-14.2 LUFS, -1.0 dBTP)
const mix = stem();
for (let i = 0; i < N; i++) {
  mix.L[i] = foley.L[i] + music.L[i] * duckEnv[i];
  mix.R[i] = foley.R[i] + music.R[i] * duckEnv[i];
}

scale(mix, db(0.2));
softLimit(mix, -1.6, 0.78);

function writeWav(file, st) {
  const bytes = 44 + N * 4;
  const b = Buffer.alloc(bytes);
  b.write("RIFF", 0); b.writeUInt32LE(bytes - 8, 4); b.write("WAVE", 8); b.write("fmt ", 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(N * 4, 40);
  let o = 44;
  for (let i = 0; i < N; i++) {
    const d1 = (rand() - rand()) / 32768, d2 = (rand() - rand()) / 32768;
    b.writeInt16LE(Math.round(clamp(st.L[i] + d1, -1, 1) * 32767), o);
    b.writeInt16LE(Math.round(clamp(st.R[i] + d2, -1, 1) * 32767), o + 2);
    o += 4;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, b);
}

const out = path.join(ROOT, "assets", "audio");
writeWav(path.join(out, "foley.wav"), foley);
writeWav(path.join(out, "musicbox.wav"), music);
writeWav(path.join(out, "mix.wav"), mix);
console.log(
  `foley peak ${todb(peakOf(foley))} dBFS (rms ${todb(rmsOf(foley))}) · ` +
  `music peak ${todb(peakOf(music))} dBFS (rms ${todb(rmsOf(music))}) · ` +
  `mix peak ${todb(peakOf(mix))} dBFS (rms ${todb(rmsOf(mix))})`
);
console.log(`wrote assets/audio/{foley,musicbox,mix}.wav (${DURATION}s, ${SR} Hz)`);
