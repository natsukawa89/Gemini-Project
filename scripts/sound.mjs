#!/usr/bin/env node
// sound.mjs — Deterministic handmade paper foley + warm music-box score for the 14.0s Gemini 4 Neon pop-up book.
// Synthesised purely in Node from src/timeline.js with zero external audio dependencies.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { T, DURATION } from "../src/timeline.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SR = 48000, N = Math.ceil(DURATION * SR), TAU = Math.PI * 2;

// ---------------------------------------------------------------- deterministic PRNG & biquad filter
let seed = 0x4e656f6e; // "Neon"
const rand = () => {
  seed ^= seed << 13; seed >>>= 0;
  seed ^= seed >>> 17;
  seed ^= seed << 5; seed >>>= 0;
  return seed / 4294967296;
};
const nz = () => rand() * 2 - 1;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, u) => a + (b - a) * u;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

class BQ {
  constructor(type = "bp", f = 1000, q = 1) { this.z1 = this.z2 = 0; this.set(type, f, q); }
  set(type, f, q) {
    f = clamp(f, 20, SR * 0.45); q = Math.max(0.1, q);
    const w = (TAU * f) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    let b0, b1, b2;
    if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = (-2 * c) / a0; this.a2 = (1 - al) / a0;
  }
  p(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

const stem = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
const foley = stem(), music = stem();
const panLR = (p) => { const a = ((clamp(p, -1, 1) + 1) * Math.PI) / 4; return [Math.cos(a), Math.sin(a)]; };
function place(st, t0, buf, pan = 0, gain = 1) {
  const [gl, gr] = panLR(pan), s0 = Math.round(t0 * SR);
  for (let i = 0; i < buf.length; i++) {
    const k = s0 + i;
    if (k < 0 || k >= N) continue;
    st.L[k] += buf[i] * gl * gain;
    st.R[k] += buf[i] * gr * gain;
  }
}

// ---------------------------------------------------------------- foley generators
function paper({ dur = 0.28, f0 = 1600, f1 = 3000, q = 1.2, attack = 0.015, decay = 0.55, grit = 0.5, amp = 0.5 }) {
  const n = Math.max(1, Math.floor(dur * SR)), out = new Float32Array(n), bq = new BQ("bp", f0, q);
  let g = 1;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if ((i & 31) === 0) { bq.set("bp", f0 * Math.pow(f1 / f0, u), q); g = 1 - grit + grit * rand() * 1.6; }
    const env = Math.min(1, i / (attack * SR + 1)) * Math.pow(1 - u, decay * 3);
    out[i] = bq.p(nz()) * env * g * amp * 3.1;
  }
  return out;
}

function thump({ dur = 0.34, f0 = 105, f1 = 46, amp = 0.55, drive = 1.8, noise = 0.25 }) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), lp = new BQ("lp", 900, 0.7);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    ph += (TAU * f0 * Math.pow(f1 / f0, Math.min(1, u * 2.5))) / SR;
    const body = Math.tanh(Math.sin(ph) * drive) * Math.exp(-u * 6) * (1 - Math.exp(-i / 50));
    out[i] = (body + lp.p(nz()) * noise * Math.exp(-i / (0.012 * SR))) * amp;
  }
  return out;
}

function knock({ f = 240, amp = 0.45, decay = 0.06 }) {
  const n = Math.floor(0.22 * SR), out = new Float32Array(n);
  for (const [r, a] of [[1, 1], [2.3, 0.5], [3.9, 0.25]]) {
    let ph = rand() * TAU; const w = (TAU * f * r) / SR;
    for (let i = 0; i < n; i++) { ph += w; out[i] += Math.sin(ph) * a * Math.exp(-i / ((decay * SR) / r)); }
  }
  for (let i = 0; i < 180; i++) out[i] += nz() * 0.55 * Math.exp(-i / 38);
  for (let i = 0; i < n; i++) out[i] *= amp;
  return out;
}

function click({ f = 2600, amp = 0.3, decay = 0.01 }) {
  const n = Math.floor(0.055 * SR), out = new Float32Array(n), bq = new BQ("bp", f, 4);
  for (let i = 0; i < n; i++) {
    out[i] = (bq.p(nz()) * 3 + Math.sin((TAU * f * 0.5 * i) / SR) * 0.3) * Math.exp(-i / (decay * SR)) * amp;
  }
  return out;
}

function pop({ amp = 0.48, pitch = 1 }) {
  const a = paper({ dur: 0.085, f0: 900 * pitch, f1: 4200 * pitch, q: 1.4, attack: 0.004, decay: 0.3, grit: 0.3, amp: amp * 0.8 });
  const b = knock({ f: 340 * pitch, amp: amp * 0.55, decay: 0.03 });
  const out = new Float32Array(Math.max(a.length, b.length + 2200));
  a.forEach((v, i) => (out[i] += v));
  b.forEach((v, i) => (out[i + 2200] += v));
  return out;
}

function crackle({ dur = 0.8, density = 120, amp = 0.16 }) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), hp = new BQ("hp", 1800, 0.7);
  for (let i = 0; i < n; i++) {
    const hit = rand() < density / SR ? 0.3 + rand() : 0;
    out[i] = hp.p(hit * (rand() < 0.5 ? -1 : 1)) * amp;
  }
  return out;
}

function riser({ dur = 0.65, amp = 0.25 }) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), bq = new BQ("bp", 320, 1.3);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if ((i & 31) === 0) bq.set("bp", lerp(320, 3800, u * u), 1.3);
    out[i] = bq.p(nz()) * Math.pow(u, 1.65) * amp * 3;
  }
  return out;
}

// ---------------------------------------------------------------- music box tine
function tine(midi, { amp = 0.2, decay = 1.4, bright = 1, detune = 0 }) {
  const f = hz(midi) * Math.pow(2, detune / 1200);
  const dur = Math.min(3.8, decay * 2.5), n = Math.floor(dur * SR), out = new Float32Array(n);
  const parts = [
    [1, 1, decay],
    [2.0, 0.24 * bright, decay * 0.45],
    [3.0, 0.07 * bright, decay * 0.28],
    [5.9, 0.08 * bright, decay * 0.1],
    [9.2, 0.03 * bright, decay * 0.05],
  ];
  for (const [r, a, d] of parts) {
    const fr = f * r;
    if (fr > 16000) continue;
    const w = (TAU * fr) / SR;
    let ph = rand() * TAU;
    for (let i = 0; i < n; i++) { ph += w; out[i] += Math.sin(ph) * a * Math.exp(-i / (d * SR)); }
  }
  for (let i = 0; i < 80; i++) out[i] += nz() * 0.16 * Math.exp(-i / 16);
  for (let i = 0; i < n; i++) out[i] *= amp * Math.min(1, i / 40);
  return out;
}

const note = (t, midi, o = {}) => place(music, t, tine(midi, o), clamp((midi - 72) / 28, -0.55, 0.55), 1);
const F = (t, buf, pan = 0, gain = 1) => place(foley, t, buf, pan, gain);

// ================================================================= FOLEY SCORE
// Beat 1: flat paper ambience, 4 pull-tabs emerge & fan, book trembles before burst
F(0.08, paper({ dur: 0.35, f0: 900, f1: 1400, amp: 0.14, grit: 0.6 }), -0.2);
for (let i = 0; i < 4; i++) {
  const pan = (i - 1.5) * 0.32;
  F(T.tabsOut + i * T.tabStep, paper({ dur: 0.22, f0: 1500, f1: 2800, q: 2.0, amp: 0.26, grit: 0.95 }), pan);
  F(T.tagsUp + i * T.tagStep + 0.08, pop({ amp: 0.25, pitch: 0.92 + i * 0.08 }), pan);
}
F(T.tremble[0], crackle({ dur: T.tremble[1] - T.tremble[0], density: 155, amp: 0.15 }), 0);
F(T.tremble[0], riser({ dur: T.tremble[1] - T.tremble[0], amp: 0.22 }), 0);

// Beat 2: book bursts open! Grey sheets fly off, scroll unrolls, 1M layers rise
F(T.burst, thump({ dur: 0.45, f0: 90, f1: 42, amp: 0.65 }), 0);
F(T.burst, paper({ dur: 0.62, f0: 420, f1: 2600, q: 0.65, amp: 0.42, grit: 0.4, decay: 0.3 }), 0);
for (let i = 0; i < 10; i++) {
  F(T.burst + 0.03 + i * 0.035, paper({ dur: 0.28, f0: 950 + (i % 4) * 380, f1: 2500, q: 0.9, amp: 0.13, grit: 0.85 }), ((i % 2) ? 0.55 : -0.55));
}
F(T.pull[0], paper({ dur: 0.22, f0: 1500, f1: 2700, q: 2.2, amp: 0.34, grit: 1 }), -0.45);
F(T.pull[0] + 0.2, click({ f: 2200, amp: 0.24 }), -0.45);
F(T.scroll[0], paper({ dur: T.scroll[1] - T.scroll[0], f0: 900, f1: 1700, q: 0.9, amp: 0.22, grit: 0.6, decay: 0.2 }), 0);
F(T.scroll[0], crackle({ dur: T.scroll[1] - T.scroll[0], density: 65, amp: 0.10 }), 0);
F(T.horizon + 0.08, pop({ amp: 0.30, pitch: 0.84 }), -0.15);
F(T.stacks + 0.08, pop({ amp: 0.28, pitch: 0.96 }), 0.15);
F(T.arch1M + 0.10, pop({ amp: 0.36, pitch: 1.12 }), 0);

// Beat 3: Thinking levels pull-tab, accordion unfolds, dial ticks across 4 notches
F(T.pull[1], paper({ dur: 0.22, f0: 1500, f1: 2700, q: 2.2, amp: 0.34, grit: 1 }), -0.18);
F(T.pull[1] + 0.2, click({ f: 2300, amp: 0.22 }), -0.18);
F(T.accRise + 0.06, pop({ amp: 0.32, pitch: 0.86 }), -0.35);
[0, 1, 2].forEach((k) => F(T.accOpen[0] + 0.08 + k * 0.20, paper({ dur: 0.13, f0: 1000 + k * 320, f1: 2100 + k * 380, q: 1.4, amp: 0.30, decay: 0.35 }), -0.3 + k * 0.3));
F(T.dialRise + 0.08, pop({ amp: 0.28, pitch: 1.18 }), -0.5);
for (let i = 0; i < 4; i++) {
  const td = T.dialStepStart + i * T.dialStepGap;
  F(td, knock({ f: 520 + i * 95, amp: 0.26, decay: 0.03 }), -0.42 + i * 0.28);
}

// Beat 4: Multimodal pull-tab, 24 cascading Venetian-blind slat clicks + 4 prop pops
F(T.pull[2], paper({ dur: 0.22, f0: 1500, f1: 2700, q: 2.2, amp: 0.34, grit: 1 }), 0.18);
F(T.pull[2] + 0.2, click({ f: 2400, amp: 0.22 }), 0.18);
for (let i = 0; i < 4; i++) {
  const pan = -0.45 + i * 0.3;
  for (let k = 0; k < 6; k++) {
    F(T.slats + i * T.slatStep + k * T.slatLag + 0.08, click({ f: 2500 + k * 140, amp: 0.14, decay: 0.008 }), pan);
  }
  F(T.propsStart + i * T.propStep + 0.08, pop({ amp: 0.26, pitch: 1.05 + i * 0.08 }), pan);
}

// Beat 5: Agentic pull-tab, Neon Prism tower pops, hopping flag hits, checkmarks stamp
F(T.pull[3], paper({ dur: 0.22, f0: 1500, f1: 2700, q: 2.2, amp: 0.34, grit: 1 }), 0.45);
F(T.pull[3] + 0.2, click({ f: 2500, amp: 0.24 }), 0.45);
F(T.prismRise + 0.08, pop({ amp: 0.40, pitch: 1.2 }), 0);
F(T.prismRise + 0.10, thump({ dur: 0.26, f0: 120, f1: 58, amp: 0.28 }), 0);
F(T.waveRise + 0.08, pop({ amp: 0.24, pitch: 1.15 }), 0.5);

let pt = T.play;
T.dwell.forEach((d, k) => {
  F(pt, knock({ f: 640 + k * 55, amp: 0.26, decay: 0.032 }), -0.42 + k * 0.28);
  pt += d;
});
for (let i = 0; i < 4; i++) {
  F(T.checks + i * T.checkStep, knock({ f: 760 + i * 95, amp: 0.18, decay: 0.022 }), (i - 1.5) * 0.32);
}

// Beat 6: Hero crest rise
F(T.crestRise + 0.06, pop({ amp: 0.34, pitch: 1.05 }), 0);

// ================================================================= MUSIC-BOX SCORE
// Beat 1: 4 expectant rising tines as the 4 pull-tabs fan out
[65, 69, 72, 76].forEach((m, i) => note(T.tagsUp + i * T.tagStep + 0.06, m, { amp: 0.13, decay: 1.3 }));

// Beat 2 burst: luminous F-major opening chord + sparkle run
[41, 53, 60, 65, 69, 72, 77].forEach((m, i) =>
  note(T.burst + 0.02 + i * 0.024, m, { amp: m < 55 ? 0.16 : 0.13, decay: 2.4, bright: m < 55 ? 0.5 : 1.0 })
);
[77, 79, 81, 84, 86, 89].forEach((m, i) =>
  note(T.burst + 0.18 + i * 0.055, m, { amp: 0.065, decay: 0.9, bright: 1.2 })
);

// Beats 2–5: Layered music-box ostinato gaining voices with each pulled tab!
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
  note(t, c.arp[idx % 4], { amp: 0.10, decay: 1.05 });
  if (t >= T.pull[1] && idx % 4 === 0) {
    note(t, c.bass + (idx % 8 === 0 ? 12 : 0), { amp: 0.12, decay: 1.65, bright: 0.45 });
  }
  if (t >= T.pull[2] && idx % 2 === 1) {
    note(t, c.top[(idx >> 1) % 2], { amp: 0.068, decay: 0.9, bright: 1.15 });
  }
}

// Beat 5 playhead sparkle hits
pt = T.play;
T.dwell.forEach((d, k) => {
  note(pt, [84, 81, 86, 89][k % 4], { amp: 0.085, decay: 0.85, bright: 1.35 });
  pt += d;
});

// Beat 6: Hero resolution chord + shimmering arpeggio + gentle closing 3-note cadence
[41, 53, 60, 65, 69, 72, 77, 81].forEach((m, i) =>
  note(T.crestRise + 0.02 + i * 0.024, m, { amp: m < 55 ? 0.16 : 0.13, decay: 2.6, bright: m < 55 ? 0.5 : 1.05 })
);
[77, 79, 81, 84, 86, 89, 93].forEach((m, i) =>
  note(T.crestRise + 0.18 + i * 0.055, m, { amp: 0.06, decay: 0.95, bright: 1.25 })
);
note(12.82, 81, { amp: 0.11, decay: 1.3 });
note(13.10, 79, { amp: 0.10, decay: 1.3 });
note(13.38, 77, { amp: 0.13, decay: 2.2 });
note(13.38, 65, { amp: 0.09, decay: 2.2 });

// ================================================================= ROOM REVERB & MASTERING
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

reverb(music, { wet: 0.30, size: 1.12, damp: 0.30, fb: 0.84 });
reverb(foley, { wet: 0.08, size: 0.55, damp: 0.45, fb: 0.70 });

const peakOf = (st) => { let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(st.L[i]), Math.abs(st.R[i])); return m; };
const rmsOf = (st) => { let s = 0; for (let i = 0; i < N; i++) s += st.L[i] * st.L[i] + st.R[i] * st.R[i]; return Math.sqrt(s / (2 * N)); };
const scale = (st, g) => { for (let i = 0; i < N; i++) { st.L[i] *= g; st.R[i] *= g; } };
const db = (d) => Math.pow(10, d / 20);
const todb = (v) => (20 * Math.log10(Math.max(1e-9, v))).toFixed(1);

// Balanced promo mix (no voice-over, so music box sits warmly alongside tactile paper foley!)
scale(foley, db(-4.5) / peakOf(foley));
scale(music, db(-18.5) / rmsOf(music));

// Gentle 0.45s cosine fade out at end
for (const st of [foley, music]) {
  for (let i = Math.round((DURATION - 0.45) * SR); i < N; i++) {
    const g = 0.5 + 0.5 * Math.cos((Math.PI * (i / SR - (DURATION - 0.45))) / 0.45);
    st.L[i] *= g; st.R[i] *= g;
  }
}

const mix = stem();
for (let i = 0; i < N; i++) {
  mix.L[i] = foley.L[i] + music.L[i];
  mix.R[i] = foley.R[i] + music.R[i];
}
const mp = peakOf(mix);
if (mp > db(-1.0)) scale(mix, db(-1.0) / mp);

function writeWav(file, st) {
  const bytes = 44 + N * 4, b = Buffer.alloc(bytes);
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
console.log(`foley peak ${todb(peakOf(foley))} dBFS · music rms ${todb(rmsOf(music))} dBFS · mix peak ${todb(peakOf(mix))} dBFS`);
console.log(`wrote assets/audio/{foley,musicbox,mix}.wav (${DURATION}s, ${SR} Hz)`);
