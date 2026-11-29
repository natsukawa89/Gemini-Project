#!/usr/bin/env node
// render.mjs — Deterministic 1080×1080 MP4 renderer using system Google Chrome (via puppeteer-core) + ffmpeg-static.
// Serves the project locally over HTTP, seeks frame-by-frame at 30 fps, pipes PNG frames straight to FFmpeg,
// and muxes assets/audio/mix.wav into renders/gemini-4-neon-1080x1080.mp4.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import ffmpegPath from "ffmpeg-static";
import { DURATION, WIDTH, HEIGHT } from "../src/timeline.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FPS = 60;
const TOTAL_FRAMES = Math.round(DURATION * FPS);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT_DIR = path.join(ROOT, "renders");
const OUT_MP4 = path.join(OUT_DIR, "gemini-4-neon-1080x1080.mp4");
const PREVIEW_DIR = path.join(OUT_DIR, "keyframes");
const AUDIO_WAV = path.join(ROOT, "assets", "audio", "mix.wav");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".wav": "audio/wav",
  ".png": "image/png",
  ".json": "application/json",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      if (cleanUrl === "/favicon.ico") { res.writeHead(204); res.end(); return; }
      const rel = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
      const fp = path.join(ROOT, rel);
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404); res.end("Not found"); return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/index.html` });
    });
  });
}

const KEY_SECONDS = [0.6, 3.6, 5.1, 6.2, 7.4, 8.6, 10.4, 13.0];
const KEY_FRAMES = new Set(KEY_SECONDS.map((s) => Math.round(s * FPS)));

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  if (!fs.existsSync(AUDIO_WAV)) {
    throw new Error("Missing assets/audio/mix.wav — run `npm run sound` first.");
  }

  const { server, url } = await startServer();
  console.log(`Serving composition at ${url}`);

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      `--window-size=${WIDTH},${HEIGHT}`,
    ],
    defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
  });

  const page = await browser.newPage();
  page.setDefaultTimeout(120000);
  page.on("pageerror", (err) => console.error("[PAGE ERROR]", err));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error("[CONSOLE ERROR]", msg.text());
  });

  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForFunction(() => Boolean(window.__hf && window.__hf.buildReady && window.__hf.buildReady["popup-book"]), { timeout: 120000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await window.__hf.buildReady["popup-book"];
  });
  console.log(`WebGL stage & fonts ready. Capturing ${TOTAL_FRAMES} frames (${DURATION}s @ ${FPS} fps)...`);

  const ff = spawn(ffmpegPath, [
    "-y",
    "-f", "image2pipe",
    "-vcodec", "mjpeg",
    "-framerate", String(FPS),
    "-i", "pipe:0",
    "-i", AUDIO_WAV,
    "-c:v", "libx264",
    "-preset", "slow",
    "-crf", "18",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    "-shortest",
    "-movflags", "+faststart",
    OUT_MP4,
  ], { stdio: ["pipe", "inherit", "pipe"] });

  let ffStderr = "";
  ff.stderr.on("data", (d) => { ffStderr += d.toString(); });

  const tStart = Date.now();
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    await page.evaluate((time) => {
      window.__seekTo(time);
      return new Promise((r) => requestAnimationFrame(() => r()));
    }, t);

    const buf = await page.screenshot({ type: "jpeg", quality: 98 });
    if (KEY_FRAMES.has(f)) {
      const secStr = t.toFixed(1).replace(".", "p");
      fs.writeFileSync(path.join(PREVIEW_DIR, `frame_${secStr}s.jpg`), buf);
    }

    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once("drain", r));
    }
    if ((f + 1) % 120 === 0 || f === TOTAL_FRAMES - 1) {
      const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
      console.log(`  rendered ${f + 1}/${TOTAL_FRAMES} frames (${elapsed}s)`);
    }
  }

  ff.stdin.end();
  const code = await new Promise((resolve) => ff.on("close", resolve));
  await browser.close();
  server.close();

  if (code !== 0) {
    console.error(ffStderr);
    throw new Error(`ffmpeg exited with code ${code}`);
  }
  const mb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
  console.log(`Done! Wrote ${path.relative(ROOT, OUT_MP4)} (${mb} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
