// timeline.js — Single source of timing truth for the 14.0s 1080×1080 Gemini 4 Neon pop-up book promo.
// Imported by both the Three.js stage (browser) and the deterministic foley/music-box synth (Node).

export const DURATION = 14.0;
export const WIDTH = 1080;
export const HEIGHT = 1080;

// Burned-in torn-paper strip captions (6 crisp beats across 14.0s)
export const CUES = [
  { n: 1, start: 0.15, end: 2.08, text: "平庸的纸页，早已铺满桌面", rot: -0.58 },
  { n: 2, start: 2.25, end: 4.25, text: "百万级上下文，一眼读懂全局", rot: 0.36 },
  { n: 3, start: 4.42, end: 6.50, text: "多档思考深度，按需精准发力", rot: -0.44 },
  { n: 4, start: 6.72, end: 9.08, text: "代码、文档、视听，全模态一体", rot: 0.52 },
  { n: 5, start: 9.28, end: 11.35, text: "复杂工程与智能体，又快又稳", rot: -0.32 },
  { n: 6, start: 11.55, end: 13.85, text: "Gemini 4 Neon · 让灵感立起来", rot: 0.0 },
];

// Every Chinese/symbol character rendered onto 3D paper textures (used by scripts/fetch-fonts.mjs)
export const LABEL_TEXT =
  "百万上下文多维思考全模态极速编码代码文档视听智能体平庸输出普通回答统一窗立体觉醒" +
  "深度推理前沿模型官方精装第一二三四层档位·、：“”✓×≠—";

// ---------------------------------------------------------------------------------------------
// Picture & mechanical events (seconds)
export const T = {
  // Beat 1 (0.00–2.20): Closed book buried under flat grey sheets; 4 pull-tabs emerge & tremble
  tabsOut: 0.58,
  tabStep: 0.09,
  fan: 0.92,
  tagsUp: 1.02,
  tagStep: 0.09,
  tremble: [1.50, 2.18],

  // Beat 2 (2.20–4.30): Book bursts open, flinging grey sheets away; scroll unrolls; 1M Context rises
  burst: 2.20,
  pull: [2.42, 4.42, 6.70, 9.28], // 4 constraint/feature pull-tabs
  scroll: [2.46, 3.38],
  horizon: 2.72,
  stacks: 2.94,
  arch1M: 3.16,

  // Beat 3 (4.30–6.60): Adjustable Thinking Levels — accordion unfolds + dial needle steps LOW→XHIGH
  accRise: 4.50,
  accOpen: [4.62, 5.26],
  dialRise: 4.72,
  dialStepStart: 5.04,
  dialStepGap: 0.28,

  // Beat 4 (6.60–9.20): Native Multimodal — 6 vertical Venetian-blind slats flip per panel + props pop up
  slats: 6.92,
  slatStep: 0.40,
  slatLag: 0.036,
  slatDur: 0.20,
  propsStart: 7.16,
  propStep: 0.40,

  // Beat 5 (9.20–11.40): Agentic Speed & Steerability — Neon Prism rises, beam sweeps, playhead hops, checks stamp
  prismRise: 9.45,
  beam: 9.72,
  waveRise: 9.60,
  play: 9.82,
  dwell: [0.30, 0.24, 0.24, 0.34],
  checks: 10.30,
  checkStep: 0.14,

  // Beat 6 (11.40–14.00): Hero Lockup — crest rises + warm spotlight iris settles
  crestRise: 11.72,
  spot: [11.65, 12.75],
};

// Camera keys tuned for 1080×1080 (1:1 aspect ratio, vertical FOV 34°)
// After the book opens, each of Gemini 4 Neon's 4 core advantages gets its own tactile macro close-up,
// before pulling back into the full hero lockup.
export const SHOTS = [
  // Beat 1 (0.0–2.2s): Elevated establishing shot — closed book buried under flat grey printouts
  { t: 0.0,   tgt: [0.0, 0.25, 1.85],  dist: 12.2, elev: 35,   azim: -8 },
  { t: 1.75,  tgt: [0.0, 0.30, 1.90],  dist: 11.6, elev: 32,   azim: 4 },
  // Beat 2 (2.2–4.3s): Book bursts open → MACRO CLOSE-UP #1: 1M Context Arch & Document Horizon
  { t: 2.42,  tgt: [0.0, 1.10, 1.45],  dist: 10.4, elev: 21,   azim: 5 },
  { t: 3.12,  tgt: [0.0, 0.54, 0.84],  dist: 5.4,  elev: 13,   azim: -10 },
  { t: 4.18,  tgt: [0.0, 0.56, 0.84],  dist: 5.1,  elev: 12,   azim: 8 },
  // Beat 3 (4.3–6.6s): MACRO CLOSE-UP #2: Thinking Dial + 4-Tier Accordion (LOW → XHIGH dolly pan)
  { t: 4.78,  tgt: [-1.58, 0.44, 1.92], dist: 5.7, elev: 14,   azim: -14 },
  { t: 5.38,  tgt: [-1.38, 0.44, 1.88], dist: 5.6, elev: 14,   azim: -12 },
  { t: 6.45,  tgt: [1.18, 0.46, 1.72],  dist: 5.4, elev: 13.5, azim: 14 },
  // Beat 4 (6.6–9.2s): MACRO CLOSE-UP #3: Multimodal Venetian-Blind Slat Flips (CODE → PDF → A/V → NEON)
  { t: 6.92,  tgt: [-1.42, 0.46, 1.92], dist: 4.7, elev: 11.5, azim: -11 },
  { t: 7.80,  tgt: [0.00, 0.46, 1.92],  dist: 4.6, elev: 11,   azim: 0 },
  { t: 8.95,  tgt: [1.38, 0.46, 1.92],  dist: 4.7, elev: 11.5, azim: 12 },
  // Beat 5 (9.2–11.4s): MACRO CLOSE-UP #4: Neon Prism Star + Sweeping Beam + Hopping Agent Flag
  { t: 9.65,  tgt: [0.0, 0.96, 1.24],   dist: 6.2, elev: 11,   azim: -10 },
  { t: 11.18, tgt: [0.18, 0.98, 1.28],  dist: 6.0, elev: 10.5, azim: 9 },
  // Beat 6 (11.4–14.0s): Grand Pull-Back Hero Lockup — full pop-up book standing tall amidst grey pages
  { t: 12.50, tgt: [0.0, 1.36, 1.55],   dist: 11.7, elev: 20.5, azim: 0 },
  { t: 14.0,  tgt: [0.0, 1.38, 1.55],   dist: 11.5, elev: 20.0, azim: 0 },
];
