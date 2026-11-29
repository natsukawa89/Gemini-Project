// scene.js — The 1080×1080 Gemini 4 Neon stop-motion pop-up book stage in Three.js.
// Pure function of held-frame time (TIME cadence from handmade.js), driven by timeline.js.
import * as THREE from "three";
import { makeClock, createPost, srnd, rnd } from "./handmade.js";
import { toTexture, FONT, setMaxAniso } from "./paper.js";
import * as A from "./art.js";
import { T, SHOTS, WIDTH, HEIGHT } from "./timeline.js";

const W = WIDTH, H = HEIGHT, HP = Math.PI / 2, DEG = Math.PI / 180;

// ---------------------------------------------------------------- renderer + handmade variables
const cnv = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({
  canvas: cnv,
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
setMaxAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

function readVars() {
  let v = {};
  try {
    v = (window.__hyperframes && window.__hyperframes.getVariables && window.__hyperframes.getVariables()) || {};
  } catch (_) {
    v = {};
  }
  const num = (x, d) => (x === undefined || x === null || x === "" || Number.isNaN(Number(x)) ? d : Number(x));
  return {
    fps: num(v.fps, 60),
    jitter: num(v.jitter, 0),
    boil: num(v.boil, 0),
    matter: num(v.matter, 0.25),
    flicker: num(v.flicker, 0),
  };
}
const VARS = readVars();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120c08);
scene.fog = new THREE.Fog(0x120c08, 22, 46);
const camera = new THREE.PerspectiveCamera(34, W / H, 0.5, 90);
const post = createPost(renderer, W, H);

// ---------------------------------------------------------------- math & keyframe tracks
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, u) => a + (b - a) * u;
const E = {
  lin: (u) => u,
  out: (u) => 1 - Math.pow(1 - u, 3),
  in: (u) => u * u * u,
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  sine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
  back: (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2),
};

function tr(keys) {
  const isArr = Array.isArray(keys[0][1]);
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
        const u = t1 > t0 ? (e || E.inOut)((t - t0) / (t1 - t0)) : 1;
        return isArr ? v0.map((a, k) => a + (v1[k] - a) * u) : v0 + (v1 - v0) * u;
      }
    }
    return keys[keys.length - 1][1];
  };
}
const within = (t, a, b) => t >= a && t < b;

// ---------------------------------------------------------------- materials & mesh helpers
function tex(c, o) { return toTexture(c, o); }
function paperMat(map, { alpha = false, side = THREE.DoubleSide, rough = 0.92, color = 0xffffff, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshStandardMaterial({
    map,
    color,
    roughness: rough,
    metalness: 0,
    side,
    alphaTest: alpha ? 0.45 : 0,
    emissive,
    emissiveIntensity,
  });
}
function geoPlane(w, h, anchor = "center") {
  const g = new THREE.PlaneGeometry(w, h);
  if (anchor === "bottom") g.translate(0, h / 2, 0);
  else if (anchor === "top") g.translate(0, -h / 2, 0);
  else if (anchor === "leftBottom") g.translate(w / 2, h / 2, 0);
  else if (anchor === "left") g.translate(w / 2, 0, 0);
  return g;
}
function flatGeo(w, h) { return new THREE.PlaneGeometry(w, h).rotateX(-HP); }
function mk(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}
const group = (parent) => { const g = new THREE.Group(); (parent || scene).add(g); return g; };

function jit(o, id, fr, amt, rotAmt) {
  const j = VARS.jitter;
  if (j <= 0 || amt <= 0) return;
  o.position.x += srnd(id, fr, 1) * amt * j;
  o.position.z += srnd(id, fr, 2) * amt * j;
  o.position.y += srnd(id, fr, 3) * amt * 0.3 * j;
  const ra = (rotAmt == null ? amt * 0.9 : rotAmt) * j;
  o.rotation.y += srnd(id, fr, 4) * ra;
  o.rotation.z += srnd(id, fr, 5) * ra * 0.6;
}

// ---------------------------------------------------------------- set dimensions (tuned for 1080×1080)
const BW = 5.6, BD = 3.2, FLOOR_Y = 0.062, PIV_Y = 0.085;
const L = 1.16, PH = (L * 920) / 1024;
const PIC_W = (L * 912) / 1024, PIC_H = (PH * 560) / 920;
const PIC_X = (L * (56 + 456)) / 1024, PIC_Y = PH - (PH * (182 + 280)) / 920;
const ACC_X0 = -2.27, ACC_Z0 = 1.56, ALPHA_OPEN = 12 * DEG, ALPHA_SHUT = 88 * DEG;
const TAB_X = [-1.86, -0.62, 0.62, 1.86], TAB_LEN = 0.94, FAN = 0.14, TAB_Z = 2.66, PULL = 0.26, TAG_TILT = -0.46;

function chain(alpha) {
  const pts = [[ACC_X0, 0]], yaws = [];
  for (let i = 0; i < 4; i++) {
    const s = i % 2 === 0 ? 1 : -1, [x, z] = pts[i];
    pts.push([x + L * Math.cos(alpha), z + s * L * Math.sin(alpha)]);
    yaws.push(-s * alpha);
  }
  return { pts, yaws };
}
const OPEN_CHAIN = chain(ALPHA_OPEN);
const PANEL_CX = [0, 1, 2, 3].map((i) => (OPEN_CHAIN.pts[i][0] + OPEN_CHAIN.pts[i + 1][0]) / 2);

// ---------------------------------------------------------------- world objects
const O = {};

async function build() {
  await Promise.all([
    document.fonts.load(FONT.serif(900, 64)),
    document.fonts.load(FONT.serif(500, 64)),
    document.fonts.load(FONT.hand(64)),
    document.fonts.load(FONT.type(64)),
  ]).catch(() => null);

  // ----- lights: warm practical key spot, cool studio rim, warm bounce, soft hemisphere + neon accent light
  const key = new THREE.SpotLight(0xffe1bb, 3.2, 0, 0.68, 0.85, 0);
  key.position.set(-6.5, 13.0, 10.5);
  key.target.position.set(0.0, 0.4, 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 38;
  key.shadow.bias = -0.00018;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0xd9e4ff, 0.56);
  rim.position.set(5, 8, -9);
  const bounce = new THREE.DirectionalLight(0xffd4a8, 0.45);
  bounce.position.set(8, 4, 7);
  const fill = new THREE.HemisphereLight(0xffeedd, 0x2c2019, 0.66);
  scene.add(rim, bounce, fill);

  const neonLight = new THREE.PointLight(0x58f0ff, 0, 7.5, 1.8);
  neonLight.position.set(0, 1.45, 1.42);
  scene.add(neonLight);
  O.key = key;
  O.keyBase = key.intensity;
  O.neonLight = neonLight;

  // ----- walnut desk
  const tableTex = tex(A.drawTable(2048), { repeat: [7, 7] });
  const table = mk(
    new THREE.PlaneGeometry(54, 54).rotateX(-HP),
    new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.78, metalness: 0 }),
    { cast: false }
  );
  scene.add(table);

  // ----- the pop-up book
  const navyTex = tex(A.drawCover(1024, 512, false), { repeat: [3, 2] });
  const navy = new THREE.MeshStandardMaterial({ map: navyTex, roughness: 0.84 });
  const creamTex = tex(A.drawPaperSheet(2048, 1024, "#f4ede0", 801));
  const book = group();
  O.book = book;

  const bottomBoard = mk(new THREE.BoxGeometry(BW + 0.22, 0.05, BD + 0.18), navy);
  bottomBoard.position.set(0, 0.025, BD / 2 + 0.02);
  const floorPage = mk(flatGeo(BW, BD), paperMat(creamTex));
  floorPage.position.set(0, FLOOR_Y, BD / 2);
  const spine = mk(new THREE.BoxGeometry(BW + 0.22, 0.12, 0.09), navy);
  spine.position.set(0, 0.06, -0.035);
  const block = mk(
    new THREE.BoxGeometry(BW - 0.1, 0.026, BD - 0.06),
    new THREE.MeshStandardMaterial({ color: 0xefe6d6, roughness: 0.95 })
  );
  block.position.set(0, 0.068, BD / 2);
  book.add(bottomBoard, floorPage, spine, block);
  O.block = block;

  // Hinged top cover + inner backdrop frame
  const cover = group(book);
  cover.position.set(0, PIV_Y, 0);
  const bf = group(cover);
  bf.rotation.x = HP;
  const backPage = mk(geoPlane(BW, BD, "bottom"), paperMat(creamTex));
  backPage.position.z = 0.003;
  const topBoard = mk(new THREE.BoxGeometry(BW + 0.22, BD + 0.18, 0.05).translate(0, BD / 2 + 0.02, 0), navy);
  topBoard.position.z = -0.03;
  const titleTex = tex(A.drawCover(2048, 1200, true));
  const title = mk(
    new THREE.PlaneGeometry(BW + 0.02, BD + 0.04).rotateX(Math.PI),
    new THREE.MeshStandardMaterial({
      map: titleTex,
      roughness: 0.58,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    { cast: false }
  );
  title.position.set(0, BD / 2 + 0.02, -0.059);
  bf.add(backPage, topBoard, title);
  O.cover = cover;
  O.bf = bf;

  // Unrolling starry backdrop scroll + spinning paper roller + sweeping prism beam
  const backdropTex = tex(A.drawBackdropScroll());
  const scrollMesh = mk(geoPlane(BW + 0.03, BD + 0.02, "top"), paperMat(backdropTex), { cast: false });
  scrollMesh.position.set(0, BD + 0.01, 0.008);
  const roller = mk(
    new THREE.CylinderGeometry(0.075, 0.075, BW + 0.12, 24).rotateZ(HP),
    paperMat(tex(A.drawPaperSheet(512, 256, "#efe6d4", 802)))
  );
  const beam = new THREE.Mesh(
    geoPlane(2.7, 0.62, "left"),
    new THREE.MeshBasicMaterial({
      map: tex(A.drawBeam()),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  beam.position.set(0, BD * (1 - 445 / 1120), 0.025);
  bf.add(scrollMesh, roller, beam);
  O.scroll = scrollMesh;
  O.backdropTex = backdropTex;
  O.roller = roller;
  O.beam = beam;

  // Hero crest plaque (Beat 6) — cleanly centered in the upper starry sky above the moon halo
  const crestPivot = group(bf);
  crestPivot.position.set(0, 2.74, 0.07);
  const crestMesh = mk(geoPlane(3.36, 0.88, "center"), paperMat(tex(A.drawHeroCrest()), { alpha: true }));
  crestPivot.add(crestMesh);
  O.crest = crestPivot;

  // ----- stage pop-up layers
  const standee = (w, h, map, parent = book) => {
    const pivot = group(parent);
    const m = mk(geoPlane(w, h, "bottom"), paperMat(map, { alpha: true }));
    pivot.add(m);
    return pivot;
  };

  O.horizon = standee(BW, (BW * 290) / 2048, tex(A.drawHorizonLayer()));
  O.horizon.position.set(0, FLOOR_Y, 0.30);

  O.stacks = standee(BW, (BW * 220) / 2048, tex(A.drawDocStacksLayer()));
  O.stacks.position.set(0, FLOOR_Y, 0.60);

  O.arch1M = standee(2.72, 1.17, tex(A.drawArch1M()));
  O.arch1M.position.set(0, FLOOR_Y, 0.82);

  O.prism = standee(1.52, 1.94, tex(A.drawNeonPrism()));
  O.prism.position.set(0, FLOOR_Y, 1.08);

  // Accordion of 4 hinged Thinking-Level / Multimodal panels
  const acc = group(book);
  acc.position.set(0, FLOOR_Y, ACC_Z0);
  O.acc = acc;
  O.panels = [];
  for (let i = 0; i < 4; i++) {
    const hinge = group(acc);
    const body = group(hinge);
    const frame = mk(geoPlane(L, PH, "leftBottom"), paperMat(tex(A.drawPanelFrame(i)), { alpha: true }));
    body.add(frame);

    const frontTex = tex(A.drawThinkingSketch(i));
    const backTex = tex(A.drawModalLook(i));
    const slats = [];
    const SW = PIC_W / 6;
    for (let k = 0; k < 6; k++) {
      const s = group(body);
      s.position.set(PIC_X - PIC_W / 2 + SW * (k + 0.5), PIC_Y, 0.01);
      const mkFace = (map, back) => {
        const g = new THREE.PlaneGeometry(SW, PIC_H);
        const uv = g.attributes.uv;
        for (let q = 0; q < uv.count; q++) uv.setX(q, (k + uv.getX(q)) / 6);
        if (back) g.rotateY(Math.PI);
        return mk(g, new THREE.MeshStandardMaterial({ map, roughness: 0.88, side: THREE.FrontSide }), { cast: false });
      };
      s.add(mkFace(frontTex, false), mkFace(backTex, true));
      slats.push(s);
    }

    const modalLabel = mk(geoPlane(0.56, 0.174, "bottom"), paperMat(tex(A.drawModalLabel(i)), { alpha: true }));
    modalLabel.position.set(PIC_X, PH - 0.01, 0.016);
    body.add(modalLabel);

    O.panels.push({ hinge, body, frame, slats, modalLabel });
  }

  // Thinking gauge dial + red needle on left flank
  const dialPivot = group(book);
  dialPivot.position.set(-2.34, FLOOR_Y, 2.26);
  dialPivot.rotation.y = 0.24;
  const dialCard = mk(geoPlane(0.92, 0.68, "bottom"), paperMat(tex(A.drawThinkingDial()), { alpha: true }));
  const dialNeedle = group(dialPivot);
  dialNeedle.position.set(0, 0.10, 0.018);
  const needleMesh = mk(
    new THREE.BoxGeometry(0.036, 0.34, 0.012).translate(0, 0.14, 0),
    new THREE.MeshStandardMaterial({ color: 0xd8472e, roughness: 0.7 }),
    { cast: false }
  );
  const needlePin = mk(
    new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16).rotateX(HP),
    new THREE.MeshStandardMaterial({ color: 0xe2be68, roughness: 0.4, metalness: 0.5 }),
    { cast: false }
  );
  dialNeedle.add(needleMesh, needlePin);
  dialPivot.add(dialCard);
  O.dial = dialPivot;
  O.dialNeedle = dialNeedle;

  // 4 miniature multimodal standee props in front of accordion panels
  O.props = [0, 1, 2, 3].map((i) => {
    const p = standee(0.76, 0.65, tex(A.drawModalProp(i)));
    p.position.set(PANEL_CX[i], FLOOR_Y, 2.34 + (i % 2 ? -0.05 : 0.04));
    return p;
  });

  // Right flank: pulse waveform badge on a thin paper wire stalk (cleanly clear of Prop #4)
  O.wave = standee(0.84, 0.27, tex(A.drawWaveform()));
  const waveStalk = mk(
    new THREE.CylinderGeometry(0.013, 0.013, 0.38, 8).translate(0, -0.18, 0),
    new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.7 })
  );
  O.wave.add(waveStalk);
  O.wave.position.set(2.38, FLOOR_Y + 0.38, 2.20);
  O.wave.rotation.y = -0.22;

  // Agentic edit-rhythm hopping flag
  const flag = group(book);
  const stick = mk(
    new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.6 })
  );
  stick.position.y = 0.22;
  const pennant = mk(geoPlane(0.34, 0.34, "leftBottom"), paperMat(tex(A.drawFlag()), { alpha: true }));
  pennant.position.set(0.016, 0.14, 0);
  flag.add(stick, pennant);
  O.flag = flag;

  // ----- 4 pull-tabs + fanned paper tags + red checkmarks
  const checkTex = tex(A.drawCheck());
  O.tabs = A.K.map((_, i) => {
    const pivot = group(book);
    const slide = group(pivot);
    const strip = mk(
      new THREE.PlaneGeometry(0.34, TAB_LEN).rotateX(-HP).translate(0, 0, TAB_LEN / 2),
      paperMat(tex(A.drawTab(i)))
    );
    slide.add(strip);
    const tagPivot = group(slide);
    tagPivot.position.z = TAB_LEN - 0.02;
    const tag = mk(geoPlane(1.08, 0.42, "bottom"), paperMat(tex(A.drawTag(i)), { alpha: true }));
    tagPivot.add(tag);
    const check = mk(geoPlane(0.26, 0.26), paperMat(checkTex, { alpha: true }), { cast: false });
    check.position.set(0.44, 0.39, 0.014);
    tagPivot.add(check);
    return { pivot, slide, tagPivot, check };
  });

  // ----- flat grey printout sheets: surround the desk + start piled over the closed book, flung off at T.burst!
  const greyMat1 = paperMat(tex(A.drawFlatGreyPage(768, 540, 61)));
  const greyMat2 = paperMat(tex(A.drawFlatGreyPage(768, 540, 67)));
  const greyGeo = flatGeo(1.48, 1.04);

  // 10 sheets initially resting around the perimeter of the closed book (leaving GEMINI 4 NEON readable!)
  O.bookSheets = [];
  const onBookSpots = [
    [-2.25, 0.52], [2.22, 0.56], [-1.92, 2.66], [1.96, 2.62], [-2.52, 2.15],
    [2.50, 2.18], [-0.92, 2.80], [0.98, 2.76], [-1.25, 0.42], [1.26, 0.44],
  ];
  onBookSpots.forEach(([x, z], i) => {
    const m = mk(greyGeo, i % 2 ? greyMat1 : greyMat2);
    scene.add(m);
    const side = x < 0 ? -1 : 1;
    const outX = side * (3.65 + rnd(i, 19) * 1.95);
    const outZ = z + srnd(i, 23) * 1.35;
    O.bookSheets.push({
      m,
      x,
      z,
      yRest: 0.156 + i * 0.0045,
      yaw: srnd(i, 17) * 0.55,
      out: [outX, outZ],
      delay: (i % 5) * 0.025,
    });
  });

  // 12 permanent flat grey sheets scattered around the walnut workbench outside the book
  const tableSpots = [
    [-4.3, 0.6, 0.35], [-4.8, 2.2, -0.4], [-3.8, 3.6, 0.6], [-4.9, -0.9, -0.2],
    [4.4, 0.5, -0.32], [4.9, 2.1, 0.45], [3.9, 3.5, -0.52], [4.7, -0.8, 0.28],
    [-2.6, 4.35, 0.18], [2.7, 4.4, -0.22], [-1.1, 4.6, 0.4], [1.2, 4.65, -0.35],
  ];
  tableSpots.forEach(([x, z, yaw], i) => {
    const m = mk(greyGeo, i % 2 ? greyMat2 : greyMat1);
    m.position.set(x, 0.008 + i * 0.0035, z);
    m.rotation.set(0, yaw, 0);
    scene.add(m);
  });

  renderer.compile(scene, camera);
}

// ================================================================= tracks
const TR = {};
function buildTracks() {
  const bu = T.burst;
  TR.cover = tr([
    [0, 0],
    [bu, 0],
    [bu + 0.34, 1.09, E.out],
    [bu + 0.54, 0.98],
    [bu + 0.70, 1.0],
  ]);

  TR.scroll = tr([[T.scroll[0], 0], [T.scroll[1], 1, E.out]]);
  const popUp = (up, dur = 0.28) => tr([[up, 0], [up + dur, 1, E.back]]);

  TR.horizon = popUp(T.horizon, 0.28);
  TR.stacks = popUp(T.stacks, 0.28);
  TR.arch1M = tr([
    [T.arch1M, 0],
    [T.arch1M + 0.32, 1, E.back],
    [T.accRise - 0.14, 1],
    [T.accRise + 0.06, 0, E.in],
  ]);
  TR.prism = popUp(T.prismRise, 0.36);
  TR.crest = tr([[T.crestRise, 0], [T.crestRise + 0.36, 1, E.back]]);

  TR.accRise = tr([[T.accRise, 0], [T.accRise + 0.22, 1, E.out]]);
  TR.alpha = tr([[T.accOpen[0], ALPHA_SHUT], [T.accOpen[1], ALPHA_OPEN, E.inOut]]);

  TR.dial = popUp(T.dialRise, 0.26);
  TR.dialAngle = tr([
    [T.dialStepStart, 1.22],
    [T.dialStepStart + 0.16, 0.42, E.back],
    [T.dialStepStart + T.dialStepGap, 0.42],
    [T.dialStepStart + T.dialStepGap + 0.16, -0.42, E.back],
    [T.dialStepStart + T.dialStepGap * 2, -0.42],
    [T.dialStepStart + T.dialStepGap * 2 + 0.16, -1.22, E.back],
  ]);

  TR.slat = [0, 1, 2, 3].map((i) =>
    [0, 1, 2, 3, 4, 5].map((k) => {
      const t0 = T.slats + i * T.slatStep + k * T.slatLag;
      return tr([[t0, 0], [t0 + T.slatDur, Math.PI, E.inOut]]);
    })
  );
  TR.modalLabel = [0, 1, 2, 3].map((i) => {
    const t0 = T.slats + i * T.slatStep + 0.26;
    return tr([[t0, 0], [t0 + 0.20, 1, E.back]]);
  });
  TR.props = [0, 1, 2, 3].map((i) => popUp(T.propsStart + i * T.propStep, 0.26));
  TR.wave = popUp(T.waveRise, 0.26);

  TR.tabs = [0, 1, 2, 3].map((i) => {
    const o = T.tabsOut + i * T.tabStep;
    const p = T.pull[i];
    return {
      slide: tr([
        [0, -1.04],
        [o, -1.04],
        [o + 0.26, 0, E.out],
        [p, 0],
        [p + 0.22, PULL, E.out],
      ]),
      yaw: tr([
        [T.fan + i * 0.04, 0],
        [T.fan + i * 0.04 + 0.34, (i - 1.5) * FAN, E.back],
      ]),
      y: tr([
        [0, 0.095],
        [bu, 0.095],
        [bu + 0.16, 0.056],
      ]),
      tilt: tr([
        [0, -HP],
        [T.tagsUp + i * T.tagStep, -HP],
        [T.tagsUp + i * T.tagStep + 0.26, TAG_TILT, E.back],
      ]),
      check: tr([
        [T.checks + i * T.checkStep, 0],
        [T.checks + i * T.checkStep + 0.18, 1, E.back],
      ]),
    };
  });

  TR.spot = tr([[T.spot[0], 0], [T.spot[1], 1]]);

  // Edit-rhythm playhead hits (Beat 3 dial ticks + Beat 5 agent playhead pass)
  const dialHits = [0, 1, 2, 3].map((k) => T.dialStepStart + k * T.dialStepGap);
  const playHits = [];
  let pt = T.play;
  for (const d of T.dwell) { playHits.push(pt); pt += d; }
  TR.dialHits = dialHits;
  TR.playHits = playHits;
  TR.playEnd = pt;
}

function rise(pivot, v) {
  pivot.rotation.x = -HP * (1 - v);
  pivot.visible = v > 0.004;
}

function hitEnvelope(t) {
  let e = 0;
  for (const h of TR.playHits) if (t >= h) e = Math.max(e, Math.exp(-(t - h) / 0.18));
  return e;
}

// ================================================================= pose the world smoothly at continuous time t
const _v = new THREE.Vector3();
function update(t) {
  const a = TR.cover(t);
  let aT = a;
  if (within(t, T.tremble[0], T.tremble[1])) {
    const r = (t - T.tremble[0]) / (T.tremble[1] - T.tremble[0]);
    aT += (0.5 + 0.5 * Math.sin(t * 48)) * 0.048 * r * r;
  }
  O.cover.position.set(0, PIV_Y, 0);
  O.cover.rotation.set(-aT * HP, 0, 0);
  O.block.visible = a < 0.45;
  const open = a > 0.55;

  // Backdrop scroll + spinning roller + sweeping prism light beam
  const h = TR.scroll(t);
  O.scroll.visible = h > 0.002;
  O.scroll.scale.y = Math.max(0.002, h);
  O.backdropTex.repeat.set(1, Math.max(0.002, h));
  O.backdropTex.offset.set(0, 1 - Math.max(0.002, h));
  O.roller.visible = h > 0.002 && h < 0.995;
  O.roller.position.set(0, BD * (1 - h) + 0.02, 0.085);
  O.roller.rotation.x = (BD * h) / 0.075;

  O.beam.visible = t >= T.beam && a > 0.7;
  if (O.beam.visible) {
    const dt = t - T.beam;
    O.beam.rotation.z = Math.sin(dt * 1.65) * 0.45;
    O.beam.scale.x = 0.94 + 0.14 * Math.cos(dt * 2.6);
  }

  // Hero crest (Beat 6)
  const cr = TR.crest(t) * (open ? 1 : 0);
  O.crest.visible = cr > 0.01;
  O.crest.scale.setScalar(Math.max(0.001, cr));
  O.crest.position.set(0, 2.74, 0.07);
  O.crest.rotation.set(0, 0, 0);

  // 1M Context layers + Neon Prism tower
  rise(O.horizon, TR.horizon(t) * (open ? 1 : 0));
  rise(O.stacks, TR.stacks(t) * (open ? 1 : 0));

  const a1m = TR.arch1M(t) * (open ? 1 : 0);
  rise(O.arch1M, clamp(a1m, 0, 1));
  O.arch1M.scale.setScalar(1);
  O.arch1M.position.set(0, FLOOR_Y, 0.82);

  const pr = TR.prism(t) * (open ? 1 : 0);
  rise(O.prism, pr);
  O.prism.position.set(0, FLOOR_Y, 1.08);
  O.neonLight.intensity = pr * (1.85 + 0.25 * Math.sin(t * 4.2));

  // Accordion panels (Thinking Levels → Venetian-blind Multimodal flips)
  const accR = TR.accRise(t) * (open ? 1 : 0);
  O.acc.visible = t >= T.accRise && accR > 0.004;
  O.acc.rotation.x = -HP * (1 - accR);
  const ch = chain(TR.alpha(t));
  const env = hitEnvelope(t);

  O.panels.forEach((p, i) => {
    p.hinge.position.set(ch.pts[i][0], 0, ch.pts[i][1]);
    p.hinge.rotation.set(0, ch.yaws[i], 0);

    // Punch forward on Beat 3 dial hit AND Beat 5 playhead hit
    let punch = 0;
    const dh = TR.dialHits[i];
    if (t >= dh && t < dh + 0.35) punch = Math.max(punch, Math.exp(-(t - dh) / 0.11));
    const ph = TR.playHits[i];
    if (t >= ph && t < ph + 0.38) punch = Math.max(punch, Math.exp(-(t - ph) / 0.12));
    p.body.position.z = 0.075 * punch;
    p.body.scale.setScalar(1 + 0.05 * punch);

    p.slats.forEach((s, k) => {
      s.rotation.y = TR.slat[i][k](t);
    });
    const ml = TR.modalLabel[i](t);
    p.modalLabel.visible = ml > 0.01;
    p.modalLabel.scale.setScalar(Math.max(0.001, ml));
  });

  // Thinking gauge dial + needle
  const dv = TR.dial(t) * (open ? 1 : 0);
  O.dial.position.set(-2.34, FLOOR_Y, 2.26);
  O.dial.rotation.set(-HP * (1 - dv), 0.24, 0);
  O.dial.visible = dv > 0.004;
  O.dialNeedle.rotation.z = TR.dialAngle(t) + Math.sin(t * 9) * 0.012;

  // 4 miniature multimodal props
  O.props.forEach((p, i) => {
    p.position.set(PANEL_CX[i], FLOOR_Y, 2.34 + (i % 2 ? -0.05 : 0.04));
    rise(p, TR.props[i](t) * (open ? 1 : 0));
  });

  // Right flank waveform badge
  const wv = TR.wave(t) * (open ? 1 : 0);
  O.wave.position.set(2.38, FLOOR_Y + 0.38, 2.20);
  O.wave.rotation.set(-HP * (1 - (wv > 0.01 ? 1 : 0)), -0.22, 0);
  O.wave.visible = wv > 0.01;
  O.wave.scale.set(1, Math.max(0.001, wv * (0.72 + 0.36 * env + 0.05 * Math.sin(t * 10))), 1);

  // Agentic hopping flag (Beat 5)
  O.flag.visible = t >= T.play - 0.12 && t < TR.playEnd + 0.25 && open;
  if (O.flag.visible) {
    let j = 0, since = 1;
    TR.playHits.forEach((ht, k) => { if (t >= ht) { j = k; since = t - ht; } });
    const from = Math.max(0, j - 1);
    const u = clamp(since / 0.14, 0, 1);
    const xa = PANEL_CX[from], xb = PANEL_CX[j];
    O.flag.position.set(
      lerp(xa, xb, E.out(u)) - 0.04,
      FLOOR_Y + PH + 0.22 + 0.22 * Math.sin(Math.PI * u),
      ACC_Z0 + 0.30
    );
    O.flag.rotation.set(0, 0, 0);
  }

  // 4 pull-tabs + tags + checkmarks
  O.tabs.forEach((tb, i) => {
    const Ti = TR.tabs[i];
    const s = Ti.slide(t);
    tb.pivot.visible = s > -1.0;
    tb.pivot.position.set(TAB_X[i], Ti.y(t), TAB_Z);
    tb.pivot.rotation.set(0, Ti.yaw(t), 0);
    tb.slide.position.set(0, 0, s);
    tb.slide.rotation.set(0, 0, 0);
    const tilt = Ti.tilt(t);
    tb.tagPivot.visible = tilt > -HP + 0.02;
    tb.tagPivot.rotation.x = tilt;
    const c = Ti.check(t);
    tb.check.visible = c > 0.01;
    tb.check.scale.setScalar(Math.max(0.001, c));
  });

  // Flat grey sheets on top of book: ride cleanly on trembling cover, then fly off smoothly at T.burst!
  O.bookSheets.forEach((f, i) => {
    let x = f.x, y = f.yRest, z = f.z, rx = 0, rz = 0, yaw = f.yaw;
    if (within(t, T.tremble[0], T.burst)) {
      const r = clamp((t - T.tremble[0]) / (T.burst - T.tremble[0]), 0, 1);
      const liftAngle = Math.max(0, aT * HP);
      y += Math.sin(liftAngle) * f.z + (0.5 + 0.5 * Math.sin(t * 48 + i * 0.9)) * 0.012 * r;
      rx += -liftAngle + Math.sin(t * 40 + i) * 0.012 * r;
    } else if (t >= T.burst) {
      const u = clamp((t - T.burst - f.delay) / 0.48, 0, 1);
      x = lerp(f.x, f.out[0], E.out(u));
      z = lerp(f.z, f.out[1], E.out(u));
      y = lerp(f.yRest, 0.006 + i * 0.0022, u) + 1.05 * Math.sin(Math.PI * u);
      rx = Math.sin(Math.PI * u) * srnd(i, 57) * 2.4;
      rz = Math.sin(Math.PI * u) * srnd(i, 59) * 1.5;
      yaw = f.yaw + u * srnd(i, 61) * 2.1;
    }
    f.m.position.set(x, y, z);
    f.m.rotation.set(rx, yaw, rz);
  });

  // ----- smooth fluid camera + shallow macro DoF
  let k = 1;
  while (k < SHOTS.length - 1 && t >= SHOTS[k].t) k++;
  const s0 = SHOTS[k - 1], s1 = SHOTS[k];
  const u = E.sine(clamp((t - s0.t) / Math.max(1e-6, s1.t - s0.t), 0, 1));
  const tgt = s0.tgt.map((v, i) => lerp(v, s1.tgt[i], u));
  const dist = lerp(s0.dist, s1.dist, u);
  const el = lerp(s0.elev, s1.elev, u) * DEG;
  const az = lerp(s0.azim, s1.azim, u) * DEG;

  camera.position.set(
    tgt[0] + dist * Math.cos(el) * Math.sin(az),
    tgt[1] + dist * Math.sin(el),
    tgt[2] + dist * Math.cos(el) * Math.cos(az)
  );
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
  camera.updateMatrixWorld();

  const U = post.uniforms;
  const macroFactor = clamp((dist - 4.6) / 6.4, 0, 1);
  U.focusDist.value = dist;
  U.focusRange.value = lerp(2.6, 5.4, macroFactor);
  U.maxBlur.value = lerp(4.0, 2.8, macroFactor);
  U.seed.value = 0;
  U.boil.value = 0;
  U.grain.value = 0.008 * VARS.matter;
  U.flicker.value = 1.0;
  O.key.intensity = O.keyBase;
  U.exposure.value = 1.03;
  U.vignette.value = 0.56;
  U.warmth.value = 0.30;

  const spot = TR.spot(t);
  if (spot > 0) {
    _v.set(0, 1.35, 1.45).project(camera);
    U.spot.value.set((_v.x + 1) / 2, (_v.y + 1) / 2, spot);
  } else {
    U.spot.value.set(0.5, 0.54, 0);
  }
}

// ================================================================= continuous seek → render
let ready = false;
function renderAt(time) {
  if (!ready) return;
  update(Math.max(0, time));
  post.render(scene, camera);
}

window.__hf = window.__hf || {};
window.__hf.renderAt = renderAt;
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady["popup-book"] = build().then(() => {
  buildTracks();
  ready = true;
  renderAt(window.__hfThreeTime || 0);
});
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
