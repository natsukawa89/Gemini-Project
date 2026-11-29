import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(PROJECT_ROOT, "..");

function loadToken() {
  if (process.env.PIXELLAB_API_TOKEN) return process.env.PIXELLAB_API_TOKEN;
  const envPath = path.join(REPO_ROOT, ".env");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*PIXELLAB_API_TOKEN\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^['"]|['"]$/g, "");
    }
  }
  throw new Error("PIXELLAB_API_TOKEN not found in env or .env");
}

const TOKEN = loadToken();
const BASE = "https://api.pixellab.ai/v2";

async function api(endpoint, options = {}) {
  const res = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${endpoint}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
  }
  return data;
}

async function pollJob(jobId, label = "job") {
  const start = Date.now();
  while (true) {
    const job = await api(`/background-jobs/${jobId}`);
    const elapsed = Math.round((Date.now() - start) / 1000);
    const status = job.status || job.state;
    console.log(`[${elapsed}s] ${label} (${jobId}): status=${status}`);
    if (status === "completed") return job;
    if (status === "failed" || status === "error" || status === "cancelled") {
      throw new Error(`${label} failed: ${JSON.stringify(job)}`);
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

async function main() {
  const conceptPath = path.join(PROJECT_ROOT, "references/concept_1024.png");
  const conceptB64 = fs.readFileSync(conceptPath).toString("base64");

  const payload = {
    description:
      "Cute anime starry galaxy catgirl with long voluminous wavy periwinkle-blue to lavender-pink gradient hair, twin side hair buns, ahoge, fluffy blue-violet cat ears, iridescent 4-point crystal star hair clip on side, heterochromia eyes (one ruby pink eye, one golden yellow eye), wearing midnight-navy and violet fantasy celestial idol-mage outfit with white chest cutout, glowing star waist gem, long detached flaring navy kimono sleeves with white ruffled cuffs, navy pleated mini skirt with white petticoat ruffles, flowing starry coat tails with dangling crystal stars, purple back bow, fluffy blue-to-pink cat tail, slouchy white leg warmers with star ornaments, and chunky holographic purple platform boots.",
    style_description:
      "Exquisite modern Japanese HD-2D JRPG pixel art sprite (chibi 2.8-head proportion so face, heterochromia eyes, cat ears, wavy gradient hair and star outfit read clearly), rich luminous anime cel-shading, crisp selective dark purple-navy colored outlines, clean readable silhouette, vibrant periwinkle blue, violet, lavender pink, navy and gold palette, zero noise.",
    image_size: { width: 64, height: 64 },
    method: "create_from_concept",
    view: "low top-down",
    template_id: "mannequin",
    concept_image: {
      type: "base64",
      base64: conceptB64,
      format: "png",
    },
    no_background: true,
  };

  console.log("Submitting create-character-pro (64x64, 8 directions, create_from_concept)...");
  const submitted = await api("/create-character-pro", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  console.log("Submitted response:", JSON.stringify(submitted, null, 2));

  const outDir = path.join(PROJECT_ROOT, "assets/character");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "create_submit.json"), JSON.stringify(submitted, null, 2));

  const jobId = submitted.background_job_id || submitted.job_id;
  const charId = submitted.character_id;
  if (jobId) {
    const completed = await pollJob(jobId, "create-character-pro");
    fs.writeFileSync(path.join(outDir, "create_job.json"), JSON.stringify(completed, null, 2));
    console.log("Completed job summary:", JSON.stringify({
      status: completed.status,
      character_id: charId || completed.last_response?.character_id,
      usage: completed.usage || completed.last_response?.usage,
    }, null, 2));
  }

  const finalCharId = charId;
  if (finalCharId) {
    const charDetails = await api(`/characters/${finalCharId}`);
    fs.writeFileSync(path.join(outDir, "character.json"), JSON.stringify(charDetails, null, 2));
    console.log("Character saved:", finalCharId, "directions:", Object.keys(charDetails.rotation_urls || {}));

    // Download rotation PNGs
    const rotDir = path.join(outDir, "rotations");
    fs.mkdirSync(rotDir, { recursive: true });
    for (const [dir, url] of Object.entries(charDetails.rotation_urls || {})) {
      if (!url) continue;
      const r = await fetch(url);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(path.join(rotDir, `${dir}.png`), buf);
    }
    console.log("Downloaded all rotation PNGs to", rotDir);
  }

  const bal = await api("/balance");
  console.log("Remaining balance:", JSON.stringify(bal));
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
