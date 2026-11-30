// Builds one-click zero-dependency standalone HTML: utterly-bright-day.html
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(PROJECT_ROOT, "..");

// Load esbuild from Project2/node_modules so Project3 needs zero extra installs
const esbuildPath = path.join(REPO_ROOT, "Project2/node_modules/esbuild/lib/main.js");
const esbuild = await import(pathToFileURL(esbuildPath).href);

const MIME = {
  ".png": "image/png",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

function toDataUri(absPath) {
  const ext = path.extname(absPath).toLowerCase();
  const mime = MIME[ext] || "application/octet-stream";
  const b64 = fs.readFileSync(absPath).toString("base64");
  return `data:${mime};base64,${b64}`;
}

async function main() {
  console.log("Bundling Project3 JavaScript modules...");
  const result = await esbuild.build({
    entryPoints: [path.join(PROJECT_ROOT, "src/main.js")],
    bundle: true,
    minify: true,
    format: "iife",
    write: false,
  });
  const jsBundle = result.outputFiles[0].text;

  // Collect all runtime assets (including subdirectories like assets/env/* and assets/monsters/*)
  const packed = {};
  const assetDirs = ["assets/sprites", "assets/portraits", "assets/audio", "assets/env", "assets/monsters"];
  function walkAssets(relDir) {
    const absDir = path.join(PROJECT_ROOT, relDir);
    if (!fs.existsSync(absDir)) return;
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      const childRel = `${relDir}/${entry.name}`;
      if (entry.isDirectory()) {
        walkAssets(childRel);
      } else if (entry.isFile() && !entry.name.startsWith(".")) {
        packed[`./${childRel}`] = toDataUri(path.join(PROJECT_ROOT, childRel));
      }
    }
  }
  for (const dir of assetDirs) {
    walkAssets(dir);
  }

  let html = fs.readFileSync(path.join(PROJECT_ROOT, "index.html"), "utf8");

  // Inline pixel fonts inside CSS
  for (const fontFile of ["zpix.ttf", "PressStart2P.woff2", "Silkscreen.woff2"]) {
    const rel = `./assets/fonts/${fontFile}`;
    const abs = path.join(PROJECT_ROOT, "assets/fonts", fontFile);
    if (fs.existsSync(abs)) {
      html = html.replaceAll(rel, toDataUri(abs));
    }
  }

  // Inline title screen portrait <img> tags
  for (const pFile of ["jiqimao.png", "claude.png", "dafeiyu.png"]) {
    const rel = `./assets/portraits/${pFile}`;
    html = html.replaceAll(rel, packed[rel]);
  }

  // Replace module script with packed assets + bundled IIFE
  const injection = `<script>window.__PACKED_ASSETS__=${JSON.stringify(packed)};</script>\n<script>${jsBundle}</script>`;
  html = html.replace('<script type="module" src="./src/main.js"></script>', injection);

  const outPath = path.join(PROJECT_ROOT, "utterly-bright-day.html");
  fs.writeFileSync(outPath, html, "utf8");
  const sizeMB = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`Built standalone game: ${outPath} (${sizeMB} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
