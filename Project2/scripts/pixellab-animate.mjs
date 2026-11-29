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
  throw new Error("PIXELLAB_API_TOKEN not found");
}

const TOKEN = loadToken();
const BASE = "https://api.pixellab.ai/v2";

async function api(endpoint, options = {}) {
  for (let attempt = 1; attempt <= 5; attempt++) {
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
      if (attempt < 5) {
        console.log(`[net-retry ${attempt}/5] ${endpoint}: ${netErr.message}`);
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
      if ((res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) && attempt < 5) {
        console.log(`[http-${res.status} retry ${attempt}/5] ${endpoint}...`);
        await new Promise((r) => setTimeout(r, 4000 * attempt));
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

async function submitWithRetry(body, label) {
  for (let attempt = 1; attempt <= 60; attempt++) {
    try {
      return await api("/animate-character", {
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

export async function syncCharacterAssets(characterId) {
  const outDir = path.join(PROJECT_ROOT, "assets/character");
  const details = await api(`/characters/${characterId}`);
  fs.writeFileSync(path.join(outDir, "character.json"), JSON.stringify(details, null, 2));

  // Download spritesheet ZIP and unpack cleanly into assets/character/spritesheet/
  const sheetRes = await fetch(`${BASE}/characters/${characterId}/spritesheet`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (sheetRes.ok) {
    const zipPath = path.join(outDir, "spritesheet_export.zip");
    fs.writeFileSync(zipPath, Buffer.from(await sheetRes.arrayBuffer()));
    const unpackDir = path.join(outDir, "spritesheet");
    fs.mkdirSync(unpackDir, { recursive: true });
    execFileSync("unzip", ["-o", "-q", zipPath, "-d", unpackDir]);
    // Normalize names to starlight_catgirl.png and starlight_catgirl.json for stable app loading
    const files = fs.readdirSync(unpackDir);
    const rawPng = files.find((f) => f.endsWith(".png") && f !== "starlight_catgirl.png");
    const rawJson = files.find((f) => f.endsWith(".json") && f !== "starlight_catgirl.json");
    if (rawPng) fs.copyFileSync(path.join(unpackDir, rawPng), path.join(unpackDir, "starlight_catgirl.png"));
    if (rawJson) {
      const meta = JSON.parse(fs.readFileSync(path.join(unpackDir, rawJson), "utf8"));
      meta.spritesheet.path = "starlight_catgirl.png";
      fs.writeFileSync(path.join(unpackDir, "starlight_catgirl.json"), JSON.stringify(meta, null, 2));
    }
  }

  // Also download full character ZIP (individual frames + metadata + keypoints)
  const zipRes = await fetch(`${BASE}/characters/${characterId}/zip`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (zipRes.ok) {
    const fullZipPath = path.join(outDir, "character_export.zip");
    fs.writeFileSync(fullZipPath, Buffer.from(await zipRes.arrayBuffer()));
    const unpackedFramesDir = path.join(outDir, "unpacked");
    fs.mkdirSync(unpackedFramesDir, { recursive: true });
    execFileSync("unzip", ["-o", "-q", fullZipPath, "-d", unpackedFramesDir]);
  }
  return details;
}

async function main() {
  const configPath = process.argv[2];
  if (!configPath) {
    console.error("Usage: node pixellab-animate.mjs <batch-json-file>");
    process.exit(1);
  }
  const specs = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const charMeta = JSON.parse(
    fs.readFileSync(path.join(PROJECT_ROOT, "assets/character/character.json"), "utf8")
  );
  const characterId = charMeta.id;
  console.log("Character ID:", characterId);

  for (const spec of specs) {
    const name = spec.animation_name || spec.template_action || spec.action_description;
    let groupId = spec.animation_group_id || null;

    const current = await api(`/characters/${characterId}`);
    const existingAnim = (current.animations || []).find(
      (a) =>
        (groupId && (a.animation_group_id === groupId || a.id === groupId)) ||
        a.display_name === name ||
        a.name === name
    );
    if (existingAnim && !groupId) {
      groupId = existingAnim.animation_group_id || existingAnim.id;
    }
    const existingDirs = getExistingDirs(existingAnim);

    const targetDirs = spec.directions || ["south"];
    for (const dir of targetDirs) {
      if (existingDirs.has(dir)) {
        console.log(`SKIP ${name}/${dir} (already in group ${groupId})`);
        continue;
      }
      const { directions: _d, animation_group_id: _g, ...rest } = spec;
      const body = {
        character_id: characterId,
        async_mode: true,
        ...rest,
        directions: [dir],
        ...(groupId ? { animation_group_id: groupId } : {}),
      };
      console.log(`Submitting ${name}/${dir}${groupId ? ` (group ${groupId})` : ""}...`);
      const res = await submitWithRetry(body, `${name}/${dir}`);
      if (!groupId && res.animation_group_id) {
        groupId = res.animation_group_id;
      }
      const jobId = res.background_job_ids?.[0];
      console.log(`  -> group=${groupId} job=${jobId}`);
      if (jobId) {
        await pollJob(jobId, `${name}/${dir}`);
      }
      existingDirs.add(dir);
      await syncCharacterAssets(characterId);
    }

    const bal = await api("/balance");
    console.log(`Synced after "${name}". Remaining generations:`, bal.subscription?.generations);
  }

  const finalDetails = await syncCharacterAssets(characterId);
  const summary = (finalDetails.animations || []).map((a) => ({
    name: a.display_name || a.name,
    group: a.animation_group_id,
    dirs: Array.isArray(a.directions) ? a.directions.map((d) => d.direction) : [],
  }));
  console.log("Batch complete! Animations:", JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
