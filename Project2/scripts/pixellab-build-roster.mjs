import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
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
  for (let attempt = 1; attempt <= 6; attempt++) {
    let res;
    try {
      res = await fetch(`${BASE}${endpoint}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...(options.headers || {}),
        },
      });
    } catch (netErr) {
      if (attempt < 6) {
        console.log(`[net-retry ${attempt}/6] ${endpoint}: ${netErr.message}`);
        await new Promise((r) => setTimeout(r, 4000 * attempt));
        continue;
      }
      throw netErr;
    }
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    if (!res.ok) {
      if ([500, 502, 503, 504].includes(res.status) && attempt < 6) {
        console.log(`[http-${res.status} retry ${attempt}/6] ${endpoint}...`);
        await new Promise((r) => setTimeout(r, 5000 * attempt));
        continue;
      }
      const err = new Error(`HTTP ${res.status} on ${endpoint}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }
}

async function pollJob(jobId, label) {
  const start = Date.now();
  while (true) {
    const job = await api(`/background-jobs/${jobId}`);
    const elapsed = Math.round((Date.now() - start) / 1000);
    const status = job.status || job.state;
    if (status === "completed") {
      console.log(`[${elapsed}s] DONE ${label} usage=${JSON.stringify(job.usage || job.last_response?.usage)}`);
      return job;
    }
    if (status === "failed" || status === "error" || status === "cancelled") {
      throw new Error(`FAILED ${label} (${jobId}): ${JSON.stringify(job)}`);
    }
    if (elapsed % 30 < 6) {
      console.log(`[${elapsed}s] ${label}: ${status}`);
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

async function postWithSlotRetry(endpoint, body, label) {
  for (let attempt = 1; attempt <= 80; attempt++) {
    try {
      return await api(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });
    } catch (err) {
      if (err.status === 429) {
        if (attempt % 4 === 1) {
          console.log(`[wait] ${label}: concurrent slot busy, waiting 10s...`);
        }
        await new Promise((r) => setTimeout(r, 10000));
        continue;
      }
      throw err;
    }
  }
  throw new Error(`Timed out waiting for slot for ${label}`);
}

function getExistingDirs(animObj) {
  const dirs = new Set();
  if (!animObj) return dirs;
  if (Array.isArray(animObj.directions)) {
    for (const d of animObj.directions) {
      if (typeof d === "string") dirs.add(d);
      else if (d?.direction) dirs.add(d.direction);
    }
  } else if (animObj.directions && typeof animObj.directions === "object") {
    for (const k of Object.keys(animObj.directions)) dirs.add(k);
  }
  return dirs;
}

async function syncCharacter(slug, characterId) {
  const outDir = path.join(PROJECT_ROOT, "assets/characters", slug);
  fs.mkdirSync(outDir, { recursive: true });
  const details = await api(`/characters/${characterId}`);
  fs.writeFileSync(path.join(outDir, "character.json"), JSON.stringify(details, null, 2));

  // Download all 8 rotation PNGs
  const rotDir = path.join(outDir, "rotations");
  fs.mkdirSync(rotDir, { recursive: true });
  for (const [dir, url] of Object.entries(details.rotation_urls || {})) {
    if (!url) continue;
    const r = await fetch(url);
    if (r.ok) {
      fs.writeFileSync(path.join(rotDir, `${dir}.png`), Buffer.from(await r.arrayBuffer()));
    }
  }

  // Download spritesheet ZIP
  const sheetRes = await fetch(`${BASE}/characters/${characterId}/spritesheet`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (sheetRes.ok) {
    const zipPath = path.join(outDir, "spritesheet_export.zip");
    fs.writeFileSync(zipPath, Buffer.from(await sheetRes.arrayBuffer()));
    const unpackDir = path.join(outDir, "spritesheet");
    fs.mkdirSync(unpackDir, { recursive: true });
    execFileSync("unzip", ["-o", "-q", zipPath, "-d", unpackDir]);
    const files = fs.readdirSync(unpackDir);
    const rawPng = files.find((f) => f.endsWith(".png") && f !== `${slug}.png`);
    const rawJson = files.find((f) => f.endsWith(".json") && f !== `${slug}.json`);
    if (rawPng) fs.copyFileSync(path.join(unpackDir, rawPng), path.join(unpackDir, `${slug}.png`));
    if (rawJson) {
      const meta = JSON.parse(fs.readFileSync(path.join(unpackDir, rawJson), "utf8"));
      meta.spritesheet.path = `${slug}.png`;
      fs.writeFileSync(path.join(unpackDir, `${slug}.json`), JSON.stringify(meta, null, 2));
    }
  }

  // Download full character ZIP
  const zipRes = await fetch(`${BASE}/characters/${characterId}/zip`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (zipRes.ok) {
    const fullZipPath = path.join(outDir, "character_export.zip");
    fs.writeFileSync(fullZipPath, Buffer.from(await zipRes.arrayBuffer()));
    const unpackedDir = path.join(outDir, "unpacked");
    fs.mkdirSync(unpackedDir, { recursive: true });
    execFileSync("unzip", ["-o", "-q", fullZipPath, "-d", unpackedDir]);
  }
  return details;
}

const UNIQUE_5_DIRS = ["south", "south-east", "east", "north-east", "north"];

const ROSTER_SPECS = [
  {
    slug: "dafeiyu",
    conceptFile: "references/dafeiyu_concept.png",
    description:
      "Cute anime whale maid girl with long voluminous wavy royal-blue to sky-blue gradient hair, single curved ahoge on top, ruffled white lace maid headdress, dark-navy whale fin ears on sides of head with small sky-blue bows, cheerful smiling face with bright blue eyes, wearing dark-navy and white Victorian maid dress with cold-shoulder puffed sleeves, white ruffled lace bib with navy bow at collar, white frilly maid apron embroidered with a tiny dark-blue whale at bottom, gold-embroidered trim and small ribbons along long dark-navy and blue-striped skirt with white ruffled petticoat, large white back waist bow, cute curving dark-navy whale fluke tail emerging from behind her skirt, white stockings, and navy Mary Jane shoes.",
    style_description:
      "Exquisite modern Japanese HD-2D JRPG pixel art sprite (chibi 2.8-head proportion matching a 64x64 anime RPG heroine so face, bright blue eyes, whale fin ears, maid headdress, wavy blue gradient hair, white apron and whale tail read clearly), rich luminous anime cel-shading, crisp selective dark navy-indigo colored outlines, clean readable silhouette, vibrant royal blue, sky blue, midnight navy, crisp white and gold trim palette, zero noise.",
  },
  {
    slug: "claude",
    conceptFile: "references/claude_concept.png",
    description:
      "Elegant anime Victorian sunburst maiden with long flowing vivid terracotta-orange to warm-amber hair, orange sunburst daisy hair ornament with black ribbon and cream tassels on the left side of head, composed serene expression with golden-amber eyes, wearing cream-ivory Victorian capelet dress with orange sunburst floral emblems on both shoulders, ruffled high collar with orange sunburst flower brooch and black neck ribbon, puffed ivory sleeves with crisscrossed laced forearm cuffs, dark charcoal-black high corset waist with delicate gold chain and hanging terracotta-orange and black ribbon sashes, long pleated cream-ivory skirt with orange floral hem filigree layered over a black underskirt with orange sunburst motifs and white ruffled petticoat, black bow with long black-and-orange tails at the back waist, and lace-up ivory ankle boots.",
    style_description:
      "Exquisite modern Japanese HD-2D JRPG pixel art sprite (chibi 2.8-head proportion matching a 64x64 anime RPG heroine so face, golden-amber eyes, flowing terracotta-orange hair, orange sunburst hair ornament, cream capelet, black corset waist and ornate ivory-black-orange skirt read clearly), rich luminous anime cel-shading, crisp selective dark charcoal-brown colored outlines, clean readable silhouette, vibrant terracotta orange, warm cream ivory, charcoal black and antique gold palette, zero noise.",
  },
];

async function ensureCreated(spec) {
  const outDir = path.join(PROJECT_ROOT, "assets/characters", spec.slug);
  fs.mkdirSync(outDir, { recursive: true });
  const metaFile = path.join(outDir, "character.json");
  if (fs.existsSync(metaFile)) {
    const existing = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    if (existing.id) {
      console.log(`[skip-create] ${spec.slug} already created: ${existing.id}`);
      return existing.id;
    }
  }

  const conceptB64 = fs.readFileSync(path.join(PROJECT_ROOT, spec.conceptFile)).toString("base64");
  const payload = {
    description: spec.description,
    style_description: spec.style_description,
    image_size: { width: 64, height: 64 },
    method: "create_from_concept",
    view: "low top-down",
    template_id: "mannequin",
    concept_image: { type: "base64", base64: conceptB64, format: "png" },
    no_background: true,
  };

  console.log(`\n=== Creating 8-dir character [${spec.slug}] via create-character-pro ===`);
  const submitted = await postWithSlotRetry("/create-character-pro", payload, `create:${spec.slug}`);
  fs.writeFileSync(path.join(outDir, "create_submit.json"), JSON.stringify(submitted, null, 2));

  const jobId = submitted.background_job_id || submitted.job_id;
  const charId = submitted.character_id;
  if (jobId) {
    const completed = await pollJob(jobId, `create:${spec.slug}`);
    fs.writeFileSync(path.join(outDir, "create_job.json"), JSON.stringify(completed, null, 2));
  }
  const finalId = charId;
  await syncCharacter(spec.slug, finalId);
  const bal = await api("/balance");
  console.log(`[created ${spec.slug}] id=${finalId} | remaining=${bal.subscription?.generations}`);
  return finalId;
}

async function ensureAnimated(slug, characterId) {
  const animSpecs = [
    { animation_name: "idle", mode: "pixminimax", template_action: "idle breathing", directions: UNIQUE_5_DIRS },
    { animation_name: "walking", mode: "pixminimax", template_action: "walking", directions: UNIQUE_5_DIRS },
  ];

  for (const spec of animSpecs) {
    const name = spec.animation_name;
    const current = await api(`/characters/${characterId}`);
    const existingAnim = (current.animations || []).find(
      (a) => a.display_name === name || a.name === name
    );
    let groupId = existingAnim ? existingAnim.animation_group_id || existingAnim.id : null;
    const existingDirs = getExistingDirs(existingAnim);

    for (const dir of spec.directions) {
      if (existingDirs.has(dir)) {
        console.log(`[skip-anim] ${slug}/${name}/${dir}`);
        continue;
      }
      const { directions: _d, ...rest } = spec;
      const body = {
        character_id: characterId,
        async_mode: true,
        ...rest,
        directions: [dir],
        ...(groupId ? { animation_group_id: groupId } : {}),
      };
      console.log(`Submitting ${slug} ${name}/${dir}${groupId ? ` (group ${groupId})` : ""}...`);
      const res = await postWithSlotRetry("/animate-character", body, `${slug}:${name}:${dir}`);
      if (!groupId && res.animation_group_id) groupId = res.animation_group_id;
      const jobId = res.background_job_ids?.[0];
      if (jobId) {
        await pollJob(jobId, `${slug}:${name}:${dir}`);
      }
      existingDirs.add(dir);
      await syncCharacter(slug, characterId);
    }
    const bal = await api("/balance");
    console.log(`[synced ${slug}/${name}] remaining=${bal.subscription?.generations}`);
  }
}

async function main() {
  const startBal = await api("/balance");
  console.log("Starting PixelLab balance:", JSON.stringify(startBal.subscription));

  // Phase 1: Create both 8-dir base characters first (10 + 10 = 20 gens)
  const ids = {};
  for (const spec of ROSTER_SPECS) {
    ids[spec.slug] = await ensureCreated(spec);
  }

  // Phase 2: Animate both characters (5 idle + 5 walking each = 10 + 10 = 20 gens)
  for (const spec of ROSTER_SPECS) {
    await ensureAnimated(spec.slug, ids[spec.slug]);
  }

  const endBal = await api("/balance");
  console.log("\n=== ALL ROSTER PIXELLAB JOBS COMPLETE ===");
  console.log("Final balance:", JSON.stringify(endBal.subscription));
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
