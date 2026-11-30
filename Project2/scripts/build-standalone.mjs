import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(PROJECT_ROOT, "..");
const FFMPEG_PROJECT1 = path.join(REPO_ROOT, "Project1/node_modules/ffmpeg-static/ffmpeg");
const TMP_DIR = path.join(PROJECT_ROOT, ".tmp-standalone");

function resolveFfmpegPath() {
  if (fs.existsSync(FFMPEG_PROJECT1)) {
    try {
      fs.accessSync(FFMPEG_PROJECT1, fs.constants.X_OK);
      console.log(`    [ffmpeg] OK: using ${path.relative(REPO_ROOT, FFMPEG_PROJECT1)}`);
      return FFMPEG_PROJECT1;
    } catch (err) {
      console.warn(`    [ffmpeg] WARN: found ${path.relative(REPO_ROOT, FFMPEG_PROJECT1)} but not executable (${err.message})`);
    }
  } else {
    console.warn(`    [ffmpeg] WARN: missing ${path.relative(REPO_ROOT, FFMPEG_PROJECT1)}`);
  }

  try {
    const sysPath = execFileSync("which", ["ffmpeg"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (sysPath) {
      console.log(`    [ffmpeg] FALLBACK: using system ffmpeg at ${sysPath}`);
      return sysPath;
    }
  } catch {}

  console.warn(
    "    [ffmpeg] WARNING: No ffmpeg binary available! Images will NOT be compressed (standalone HTML size will increase significantly)."
  );
  return null;
}

let resolvedFfmpeg = null;
const imageOptStats = { optimized: 0, fallback: 0, origBytes: 0, outBytes: 0 };

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
  ".glb": "model/gltf-binary",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

function optimizeImageToJpg(srcAbs, maxDim, quality = 4) {
  const origBytes = fs.readFileSync(srcAbs);
  imageOptStats.origBytes += origBytes.length;

  if (!resolvedFfmpeg) {
    imageOptStats.fallback++;
    imageOptStats.outBytes += origBytes.length;
    console.warn(
      `    [ffmpeg] Uncompressed fallback: ${path.relative(PROJECT_ROOT, srcAbs)} (${(origBytes.length / 1024).toFixed(1)} KB)`
    );
    return { bytes: origBytes, mime: MIME_BY_EXT[path.extname(srcAbs).toLowerCase()] || "application/octet-stream" };
  }

  fs.mkdirSync(TMP_DIR, { recursive: true });
  const outPath = path.join(TMP_DIR, `${path.basename(srcAbs)}_${maxDim}.jpg`);
  execFileSync(resolvedFfmpeg, [
    "-y",
    "-i",
    srcAbs,
    "-vf",
    `scale='min(${maxDim},iw)':'min(${maxDim},ih)':force_original_aspect_ratio=decrease`,
    "-q:v",
    String(quality),
    "-loglevel",
    "error",
    outPath,
  ]);
  const outBytes = fs.readFileSync(outPath);
  imageOptStats.optimized++;
  imageOptStats.outBytes += outBytes.length;
  return { bytes: outBytes, mime: "image/jpeg" };
}

function collectRuntimeAssets() {
  const entries = [];
  const addFile = (relPath, customBytes = null, customMime = null) => {
    const norm = relPath.startsWith("./") ? relPath : `./${relPath}`;
    const abs = path.join(PROJECT_ROOT, norm.slice(2));
    if (!customBytes && !fs.existsSync(abs)) {
      throw new Error(`Missing required asset: ${abs}`);
    }
    const bytes = customBytes || fs.readFileSync(abs);
    const ext = path.extname(norm).toLowerCase();
    const mime = customMime || MIME_BY_EXT[ext] || "application/octet-stream";
    entries.push({ path: norm, mime, bytes });
  };

  // 1. Pixel Fonts (keep exact Zpix + PressStart2P + Silkscreen!)
  addFile("./assets/fonts/zpix.ttf");
  addFile("./assets/fonts/PressStart2P.woff2");
  addFile("./assets/fonts/Silkscreen.woff2");

  // 2. All 3 Heroes (spritesheets + JSONs + avatars + optimized concept sheets)
  addFile("./assets/character/spritesheet/starlight_catgirl.json");
  addFile("./assets/character/spritesheet/starlight_catgirl.png");
  addFile("./assets/character/rotations/south.png");

  addFile("./assets/characters/dafeiyu/spritesheet/dafeiyu.json");
  addFile("./assets/characters/dafeiyu/spritesheet/dafeiyu.png");
  addFile("./assets/characters/dafeiyu/rotations/south.png");

  addFile("./assets/characters/claude/spritesheet/claude.json");
  addFile("./assets/characters/claude/spritesheet/claude.png");
  addFile("./assets/characters/claude/rotations/south.png");

  for (const refFile of [
    "./references/concept_1024.png",
    "./references/dafeiyu_concept.png",
    "./references/claude_concept.png",
  ]) {
    const opt = optimizeImageToJpg(path.join(PROJECT_ROOT, refFile.slice(2)), 820, 4);
    addFile(refFile, opt.bytes, opt.mime);
  }

  // 3. All 7 Pre-Baked Pixel Enemy & Boss Spritesheets (435 KB instead of 20.5 MB of GLBs!)
  const bakedDir = path.join(PROJECT_ROOT, "assets/baked_enemies");
  addFile("./assets/baked_enemies/manifest.json");
  const bakedManifest = JSON.parse(fs.readFileSync(path.join(bakedDir, "manifest.json"), "utf8"));
  for (const info of Object.values(bakedManifest)) {
    addFile(`./assets/baked_enemies/${info.file}`);
  }

  // 4. Used 3D Dungeon & Fantasy Prop GLBs
  const usedGlbs = [
    "./assets/models/dungeon/pillar_decorated.gltf.glb",
    "./assets/models/dungeon/wall_arched.gltf.glb",
    "./assets/models/dungeon/wall_cracked.gltf.glb",
    "./assets/models/dungeon/wall_broken.gltf.glb",
    "./assets/models/dungeon/wall_archedwindow_gated.gltf.glb",
    "./assets/models/dungeon/wall_doorway.glb",
    "./assets/models/dungeon/torch_lit.gltf.glb",
    "./assets/models/dungeon/candle_triple.gltf.glb",
    "./assets/models/dungeon/banner_triple_blue.gltf.glb",
    "./assets/models/dungeon/banner_patternA_yellow.gltf.glb",
    "./assets/models/dungeon/chest_gold.glb",
    "./assets/models/dungeon/rubble_large.gltf.glb",
    "./assets/models/dungeon/crates_stacked.gltf.glb",
    "./assets/models/dungeon/barrel_large_decorated.gltf.glb",
    "./assets/models/props/energy-crystal.glb",
    "./assets/models/props/fairy-lantern.glb",
    "./assets/models/props/glowing-mushroom-log.glb",
  ];
  for (const g of usedGlbs) addFile(g);

  // 5. Cobblestone PBR Textures (crisp 512px JPEG)
  for (const tex of [
    "./assets/textures/cobblestone_diff.jpg",
    "./assets/textures/cobblestone_nor.jpg",
    "./assets/textures/cobblestone_rough.jpg",
  ]) {
    const opt = optimizeImageToJpg(path.join(PROJECT_ROOT, tex.slice(2)), 512, 4);
    addFile(tex, opt.bytes, opt.mime);
  }

  // 6. All 17 Curated CC0 Audio Tracks (vibe-motion/sound)
  const vibeDir = path.join(PROJECT_ROOT, "assets/audio/vibe");
  for (const f of fs.readdirSync(vibeDir).sort()) {
    if (f.endsWith(".mp3")) addFile(`./assets/audio/vibe/${f}`);
  }

  return entries;
}

function packGzippedArchive(entries) {
  let offset = 0;
  const manifest = entries.map((e) => {
    const rec = { path: e.path, mime: e.mime, offset, size: e.bytes.length };
    offset += e.bytes.length;
    return rec;
  });
  const headerBuf = Buffer.from(JSON.stringify(manifest), "utf8");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(headerBuf.length, 0);
  const rawArchive = Buffer.concat([lenBuf, headerBuf, ...entries.map((e) => e.bytes)]);
  const gzArchive = zlib.gzipSync(rawArchive, { level: 9 });
  return { rawBytes: rawArchive.length, gzBytes: gzArchive.length, base64: gzArchive.toString("base64") };
}

async function bundleAppJs() {
  const threeRoot = path.join(PROJECT_ROOT, "node_modules/three");
  const threeResolver = {
    name: "three-importmap-resolver",
    setup(build) {
      build.onResolve({ filter: /^three$/ }, () => ({
        path: path.join(threeRoot, "build/three.module.js"),
      }));
      build.onResolve({ filter: /^three\/addons\// }, (args) => ({
        path: path.join(threeRoot, "examples/jsm", args.path.slice("three/addons/".length)),
      }));
    },
  };

  const result = await esbuild.build({
    entryPoints: [path.join(PROJECT_ROOT, "src/app.js")],
    bundle: true,
    minify: true,
    format: "iife",
    target: ["es2020"],
    write: false,
    plugins: [threeResolver],
  });
  return result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
}

function buildInlineBootstrapper() {
  return `(function(){
  const rawFetch = window.fetch ? window.fetch.bind(window) : null;
  const assetMap = new Map();
  function normPath(u) {
    if (typeof u !== "string") return "";
    let s = u.split("?")[0].split("#")[0];
    if (s.startsWith("./")) return s;
    if (s.startsWith("assets/") || s.startsWith("references/")) return "./" + s;
    const m = s.match(/((?:assets|references)\\/.+)$/);
    return m ? "./" + m[1] : s;
  }
  window.__hasAsset = function(u) { return assetMap.has(normPath(u)); };
  window.__resolveAsset = function(u) {
    const key = normPath(u);
    const entry = assetMap.get(key);
    if (!entry) return u;
    if (!entry.blobUrl) {
      entry.blobUrl = URL.createObjectURL(new Blob([entry.bytes], { type: entry.mime }));
    }
    return entry.blobUrl;
  };
  window.fetch = function(input, init) {
    const url = typeof input === "string" ? input : (input && input.url ? input.url : "");
    const key = normPath(url);
    const entry = assetMap.get(key);
    if (entry) {
      return Promise.resolve(new Response(entry.bytes.slice(0), {
        status: 200,
        headers: { "Content-Type": entry.mime }
      }));
    }
    if (rawFetch) return rawFetch(input, init);
    return Promise.reject(new Error("Offline asset not found: " + url));
  };
  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  window.__ASSETS_READY = (async function() {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("当前浏览器版本过旧（不支持 DecompressionStream，iOS 需升级至 16.4+ 或使用新版 Safari/Chrome）");
    }
    const el = document.getElementById("embedded-assets-gz");
    const gzBytes = b64ToBytes(el.textContent.trim());
    el.textContent = "";
    const ds = new DecompressionStream("gzip");
    const decompressed = new Uint8Array(await new Response(new Blob([gzBytes]).stream().pipeThrough(ds)).arrayBuffer());
    const view = new DataView(decompressed.buffer, decompressed.byteOffset, decompressed.byteLength);
    const headerLen = view.getUint32(0, true);
    const manifest = JSON.parse(new TextDecoder().decode(decompressed.subarray(4, 4 + headerLen)));
    const dataBase = 4 + headerLen;
    for (const item of manifest) {
      const slice = decompressed.subarray(dataBase + item.offset, dataBase + item.offset + item.size);
      assetMap.set(item.path, { mime: item.mime, bytes: slice, blobUrl: null });
    }
    const fontDefs = [
      ["Zpix", "./assets/fonts/zpix.ttf"],
      ["PixelNum", "./assets/fonts/PressStart2P.woff2"],
      ["Silkscreen", "./assets/fonts/Silkscreen.woff2"],
    ];
    await Promise.all(fontDefs.map(async ([family, path]) => {
      const entry = assetMap.get(path);
      if (!entry) return;
      try {
        const ff = new FontFace(family, entry.bytes.slice(0));
        await ff.load();
        document.fonts.add(ff);
      } catch (e) { console.warn("FontFace load warn:", family, e); }
    }));
  })();
})();`;
}

function verifyHeroSheetsCompleteness() {
  const dirs8 = ["south", "south-east", "east", "north-east", "north", "north-west", "west", "south-west"];
  const actions7 = ["idle", "walking", "running", "star_cast", "idle_emote", "hurt", "death"];
  const heroes = [
    { name: "极其猫", json: "./assets/character/spritesheet/starlight_catgirl.json" },
    { name: "大肥鱼", json: "./assets/characters/dafeiyu/spritesheet/dafeiyu.json" },
    { name: "Claude酱", json: "./assets/characters/claude/spritesheet/claude.json" },
  ];
  let totalPresent = 0;
  const totalExpected = heroes.length * actions7.length * dirs8.length;
  console.log("    [sprites] Verifying 3 heroes x 7 actions x 8 directions (168 sequences)...");
  for (const h of heroes) {
    const meta = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, h.json.slice(2)), "utf8"));
    const byAnim = {};
    for (const r of meta.spritesheet.rows || []) {
      if (r.type === "animation") {
        if (!byAnim[r.animation]) byAnim[r.animation] = new Set();
        byAnim[r.animation].add(r.direction);
      }
    }
    const missing = [];
    let count = 0;
    for (const a of actions7) {
      for (const d of dirs8) {
        if (byAnim[a]?.has(d)) count++;
        else missing.push(`${a}/${d}`);
      }
    }
    totalPresent += count;
    console.log(`      - ${h.name}: ${count}/56 (${missing.length === 0 ? "COMPLETE" : `MISSING: ${missing.join(", ")}`})`);
    if (missing.length > 0) {
      throw new Error(`Hero spritesheet incomplete for ${h.name}: missing ${missing.join(", ")}`);
    }
  }
  console.log(`    [sprites] VERIFIED ${totalPresent}/${totalExpected} directional sequences OK!`);
}

async function main() {
  console.log("1/4 Collecting & optimizing runtime assets...");
  verifyHeroSheetsCompleteness();
  resolvedFfmpeg = resolveFfmpegPath();
  const entries = collectRuntimeAssets();
  if (imageOptStats.optimized > 0) {
    const savedPct = Math.round((1 - imageOptStats.outBytes / Math.max(1, imageOptStats.origBytes)) * 100);
    console.log(
      `    [ffmpeg] Compressed ${imageOptStats.optimized} images: ${(imageOptStats.origBytes / 1024).toFixed(1)} KB -> ${(imageOptStats.outBytes / 1024).toFixed(1)} KB (-${savedPct}%)`
    );
  } else if (imageOptStats.fallback > 0) {
    console.warn(
      `    [ffmpeg] Skipped compression for ${imageOptStats.fallback} images (${(imageOptStats.origBytes / 1024).toFixed(1)} KB uncompressed)`
    );
  }
  const archive = packGzippedArchive(entries);
  console.log(
    `    Packed ${entries.length} files | raw ${(archive.rawBytes / 1024 / 1024).toFixed(2)} MB -> gzip ${(archive.gzBytes / 1024 / 1024).toFixed(2)} MB`
  );

  console.log("2/4 Bundling & minifying Three.js + game engine via esbuild...");
  const jsBundle = await bundleAppJs();
  console.log(`    JS bundle size: ${(jsBundle.length / 1024).toFixed(1)} KB`);

  console.log("3/4 Assembling standalone one-click HTML...");
  let html = fs.readFileSync(path.join(PROJECT_ROOT, "index.html"), "utf8");

  // Strip dev importmap
  html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/i, "");

  // Strip external @font-face rules (loaded cleanly offline via FontFace API from embedded bundle!)
  html = html.replace(/@font-face\s*\{[\s\S]*?\}\s*/g, "");

  // Strip initial relative img src attributes (hydrated from embedded blob URLs on boot -> zero file:// 404s!)
  html = html.replace(
    'id="hud-avatar" src="./assets/character/rotations/south.png"',
    'id="hud-avatar" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"'
  );
  html = html.replace(
    'id="insp-concept-img" src="./references/concept_1024.png"',
    'id="insp-concept-img" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"'
  );

  const bootstrapper = buildInlineBootstrapper();
  const injection = [
    `<script type="text/plain" id="embedded-assets-gz">${archive.base64}</script>`,
    `<script>${bootstrapper}</script>`,
    `<script>${jsBundle}</script>`,
  ].join("\n");

  html = html.replace('<script type="module" src="./src/app.js"></script>', () => injection);

  const outPath = path.join(PROJECT_ROOT, "starlight-sanctuary.html");
  fs.writeFileSync(outPath, html, "utf8");
  fs.rmSync(TMP_DIR, { recursive: true, force: true });

  const finalMb = (fs.statSync(outPath).size / 1024 / 1024).toFixed(2);
  console.log(`4/4 SUCCESS! Wrote standalone one-click HTML:`);
  console.log(`    ${outPath} (${finalMb} MB)`);
}

main().catch((err) => {
  console.error("BUILD FAILED:", err);
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  process.exit(1);
});
