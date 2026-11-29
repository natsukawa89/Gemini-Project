import * as THREE from "three";

// 3-step anime cel-shading gradient map (NearestFilter for razor-sharp toon bands)
function makeToonGradient() {
  const data = new Uint8Array([
    105, 105, 105, 255, // shadow band
    188, 188, 188, 255, // midtone band
    255, 255, 255, 255, // bright highlight band
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Post-process a raw RGBA pixel buffer (width x height, flipped Y from WebGL)
 * into crisp hand-crafted HD-2D pixel art:
 * - Hard alpha cutoff (zero blurry edge halo)
 * - Cool twilight-violet shadow harmony + saturation punch (matches Starlight Catgirl!)
 * - Crisp 1px selective dark purple-navy outline (#201334)
 */
function stylizePixelCell(srcPixels, w, h, paletteTint = null) {
  const out = new Uint8ClampedArray(w * h * 4);
  const opaque = new Uint8Array(w * h);

  // Pass 1: Flip Y from WebGL, hard-threshold alpha, quantize & harmonize palette
  for (let y = 0; y < h; y++) {
    const sy = h - 1 - y;
    for (let x = 0; x < w; x++) {
      const si = (sy * w + x) * 4;
      const di = (y * w + x) * 4;
      const a = srcPixels[si + 3];
      if (a < 135) {
        out[di + 3] = 0;
        continue;
      }
      opaque[y * w + x] = 1;

      let r = srcPixels[si];
      let g = srcPixels[si + 1];
      let b = srcPixels[si + 2];

      // Subtle anime twilight color harmony: lift shadows slightly purple-blue, crisp highlights
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      if (lum < 0.42) {
        r = Math.min(255, r * 0.92 + 16);
        g = Math.min(255, g * 0.88 + 10);
        b = Math.min(255, b * 1.08 + 26);
      } else {
        // Gentle saturation boost for bright pixel readability
        const avg = (r + g + b) / 3;
        r = Math.min(255, Math.max(0, avg + (r - avg) * 1.18 + 6));
        g = Math.min(255, Math.max(0, avg + (g - avg) * 1.15 + 4));
        b = Math.min(255, Math.max(0, avg + (b - avg) * 1.18 + 8));
      }

      if (paletteTint) {
        r = Math.min(255, r * paletteTint[0]);
        g = Math.min(255, g * paletteTint[1]);
        b = Math.min(255, b * paletteTint[2]);
      }

      // Crisp 16-bit/32-bit JRPG color quantization (step = 18)
      const q = 18;
      out[di] = Math.min(255, Math.round(r / q) * q);
      out[di + 1] = Math.min(255, Math.round(g / q) * q);
      out[di + 2] = Math.min(255, Math.round(b / q) * q);
      out[di + 3] = 255;
    }
  }

  // Pass 2: 1px crisp dark-purple outline (#221436, matching PixelLab Catgirl outline!)
  const final = new Uint8ClampedArray(out);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (opaque[idx]) continue;
      const hasN =
        (x > 0 && opaque[idx - 1]) ||
        (x < w - 1 && opaque[idx + 1]) ||
        (y > 0 && opaque[idx - w]) ||
        (y < h - 1 && opaque[idx + w]);
      if (hasN) {
        const di = idx * 4;
        // Slightly lighter outline on very top edge for selective pixel-art feel
        const topOnly = y < h - 1 && opaque[idx + w] && !(y > 0 && opaque[idx - w]);
        final[di] = topOnly ? 52 : 34;
        final[di + 1] = topOnly ? 32 : 20;
        final[di + 2] = topOnly ? 78 : 54;
        final[di + 3] = 255;
      }
    }
  }
  return final;
}

const BAKE_DIRS = [
  { name: "south", yaw: 0 },
  { name: "east", yaw: Math.PI / 2 },
  { name: "north", yaw: Math.PI },
  { name: "west", yaw: -Math.PI / 2 },
];

/**
 * Bake 3D animated enemy models into crisp HD-2D pixel-art sprite sheets
 * with matching pixel density, anime cel-shading, and 1px dark-violet outlines.
 */
export function bakePixelEnemies(mainRenderer, assets, enemySpecs) {
  const toonGrad = makeToonGradient();
  const bakeScene = new THREE.Scene();

  // Bright anime cel-lighting with cool lavender rim (matches Starlight Catgirl brightness!)
  const amb = new THREE.AmbientLight("#ebe4ff", 1.05);
  bakeScene.add(amb);
  const key = new THREE.DirectionalLight("#fff8eb", 1.75);
  key.position.set(2.8, 5.2, 4.0);
  bakeScene.add(key);
  const rim = new THREE.DirectionalLight("#c4b5fd", 0.85);
  rim.position.set(-3.2, 2.5, -3.0);
  bakeScene.add(rim);

  const prevTarget = mainRenderer.getRenderTarget();
  const prevClearCol = new THREE.Color();
  mainRenderer.getClearColor(prevClearCol);
  const prevClearAlpha = mainRenderer.getClearAlpha();
  const prevTone = mainRenderer.toneMapping;
  const prevShadow = mainRenderer.shadowMap.enabled;

  mainRenderer.shadowMap.enabled = false;
  mainRenderer.toneMapping = THREE.NoToneMapping;

  const baked = {};

  for (const [typeKey, spec] of Object.entries(enemySpecs)) {
    const cellSize = spec.pixelSize || 64;
    const walkFrames = 6;
    const attackFrames = 4;
    const deathFrames = 5;
    const cols = Math.max(walkFrames, attackFrames, deathFrames);
    // Rows: 4 walk dirs (0..3) + 4 attack dirs (4..7) + 1 death row (8) = 9 rows
    const totalRows = 9;

    const canvas = document.createElement("canvas");
    canvas.width = cols * cellSize;
    canvas.height = totalRows * cellSize;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cloned = assets.cloneAnimated(spec.modelKey, 1.0, {
      tint: spec.tint,
      emissive: spec.emissive,
      emissiveIntensity: spec.emissiveIntensity ? spec.emissiveIntensity * 0.7 : 0,
    });
    if (!cloned) continue;

    // Convert materials to crisp anime ToonMaterial so shading forms bold pixel clusters
    cloned.root.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const old = obj.material;
      const toon = new THREE.MeshToonMaterial({
        color: old.color ? old.color.clone() : new THREE.Color("#ffffff"),
        map: old.map || null,
        gradientMap: toonGrad,
        emissive: old.emissive ? old.emissive.clone() : new THREE.Color(0x000000),
        emissiveIntensity: old.emissiveIntensity || 0,
      });
      obj.material = toon;
    });

    const holder = new THREE.Group();
    holder.add(cloned.root);
    bakeScene.add(holder);

    // Measure exact bounding box at normalized height=1 so model fits snugly with room for 1px outline
    const box = new THREE.Box3().setFromObject(cloned.root);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    const maxSpan = Math.max(sz.x, sz.y, sz.z, 1.0);
    const halfView = maxSpan * (spec.bakePadding || 0.72);

    const cam = new THREE.OrthographicCamera(-halfView, halfView, halfView, -halfView, 0.1, 30);
    // Low top-down HD-2D angle (~22 deg pitch) matching our Starlight Catgirl!
    const dist = 10;
    const pitch = 0.36;
    cam.position.set(0, ctr.y + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    cam.lookAt(0, ctr.y, 0);

    const rt = new THREE.WebGLRenderTarget(cellSize, cellSize, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      samples: 0,
    });
    const pixelBuf = new Uint8Array(cellSize * cellSize * 4);
    const imgData = ctx.createImageData(cellSize, cellSize);

    function samplePose(clipName, normT, fallbackAnim, yaw, row, col) {
      holder.rotation.set(0, yaw, 0);
      holder.position.set(0, 0, 0);
      holder.scale.set(1, 1, 1);

      if (cloned.mixer && clipName && cloned.clips[clipName]) {
        cloned.mixer.stopAllAction();
        const clip = cloned.clips[clipName];
        const act = cloned.mixer.clipAction(clip);
        act.reset();
        act.play();
        cloned.mixer.setTime(normT * Math.max(0.01, clip.duration * 0.96));
        cloned.root.updateMatrixWorld(true);
      } else if (fallbackAnim === "hop") {
        // Lively squash-and-stretch hop for Mimic Chest
        const s = Math.sin(normT * Math.PI);
        holder.position.y = s * 0.24;
        holder.scale.set(1 + (1 - s) * 0.12, 0.88 + s * 0.22, 1 + (1 - s) * 0.12);
        holder.rotation.z = Math.sin(normT * Math.PI * 2) * 0.08;
      } else if (fallbackAnim === "hover") {
        // Majestic swoop & banking for Astral Crystal Dragon
        const s = Math.sin(normT * Math.PI * 2);
        holder.position.y = s * 0.12;
        holder.rotation.x = Math.sin(normT * Math.PI * 2) * 0.07;
        holder.rotation.z = Math.cos(normT * Math.PI * 2) * 0.06;
      } else if (fallbackAnim === "attack_lunge") {
        const s = Math.sin(normT * Math.PI);
        holder.position.y = s * 0.14;
        holder.scale.setScalar(1 + s * 0.16);
      } else if (fallbackAnim === "death_collapse") {
        holder.scale.set(1 + normT * 0.25, Math.max(0.08, 1 - normT * 0.9), 1 + normT * 0.25);
        holder.rotation.z = normT * 0.7;
      }

      mainRenderer.setRenderTarget(rt);
      mainRenderer.setClearColor(0x000000, 0);
      mainRenderer.clear(true, true, true);
      mainRenderer.render(bakeScene, cam);
      mainRenderer.readRenderTargetPixels(rt, 0, 0, cellSize, cellSize, pixelBuf);

      const styled = stylizePixelCell(pixelBuf, cellSize, cellSize, spec.pixelTint || null);
      imgData.data.set(styled);
      ctx.putImageData(imgData, col * cellSize, row * cellSize);
    }

    // Bake Walk (rows 0..3)
    const walkClip = spec.walkClip || spec.altWalkClip || null;
    const walkFallback = spec.hopAnim ? "hop" : spec.hoverAnim ? "hover" : "hop";
    BAKE_DIRS.forEach((d, dirIdx) => {
      for (let f = 0; f < walkFrames; f++) {
        samplePose(walkClip, f / walkFrames, walkFallback, d.yaw, dirIdx, f);
      }
    });

    // Bake Attack (rows 4..7)
    const atkClip = spec.attackClip || walkClip;
    BAKE_DIRS.forEach((d, dirIdx) => {
      for (let f = 0; f < attackFrames; f++) {
        samplePose(atkClip, f / attackFrames, "attack_lunge", d.yaw, 4 + dirIdx, f);
      }
    });

    // Bake Death (row 8, facing south)
    const deathClip = spec.deathClip || null;
    for (let f = 0; f < deathFrames; f++) {
      samplePose(deathClip, f / (deathFrames - 1), "death_collapse", 0, 8, f);
    }

    bakeScene.remove(holder);
    rt.dispose();

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    baked[typeKey] = {
      texture,
      canvas,
      cols,
      rows: totalRows,
      cellSize,
      walkFrames,
      attackFrames,
      deathFrames,
    };
  }

  // Restore main renderer state
  mainRenderer.setRenderTarget(prevTarget);
  mainRenderer.setClearColor(prevClearCol, prevClearAlpha);
  mainRenderer.toneMapping = prevTone;
  mainRenderer.shadowMap.enabled = prevShadow;
  toonGrad.dispose();

  return baked;
}
