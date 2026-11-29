import * as THREE from "../assets/vendor/three/three.module.js";

function angleToDir8(relAngle) {
  // relAngle = facingAngle - camYaw
  // 0 = south (towards camera), +PI/2 = east (right), PI/-PI = north (away), -PI/2 = west (left)
  let a = relAngle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  const sector = Math.round(a / (Math.PI / 4));
  const map = {
    0: "south",
    1: "south-east",
    2: "east",
    3: "north-east",
    4: "north",
    "-4": "north",
    "-3": "north-west",
    "-2": "west",
    "-1": "south-west",
  };
  return map[sector] || "south";
}

function makeFloorTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#1c1a30";
  ctx.fillRect(0, 0, 256, 256);

  const tile = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const alt = (x + y) % 2 === 0;
      ctx.fillStyle = alt ? "#24213d" : "#1f1d36";
      ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);

      ctx.fillStyle = "rgba(180, 165, 255, 0.06)";
      ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, 3);
      ctx.fillRect(x * tile + 2, y * tile + 2, 3, tile - 4);

      if ((x * 7 + y * 13) % 3 === 0) {
        ctx.fillStyle = "rgba(255, 232, 163, 0.12)";
        ctx.fillRect(x * tile + 28, y * tile + 28, 4, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStarRingTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(182, 148, 255, 0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 220, 140, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 224, 150, 0.5)" : "rgba(160, 150, 255, 0.35)";
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 28, 128 + Math.sin(a) * 28);
    ctx.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, "rgba(8, 6, 20, 0.65)");
  g.addColorStop(0.6, "rgba(8, 6, 20, 0.3)");
  g.addColorStop(1, "rgba(8, 6, 20, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createHD2DStage(container, sheet, onStateChange) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#131126");
  scene.fog = new THREE.FogExp2("#15122a", 0.042);

  const camera = new THREE.PerspectiveCamera(
    36,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    100
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  // Lighting
  const hemi = new THREE.HemisphereLight("#b8c0ff", "#2a1f45", 0.95);
  scene.add(hemi);

  const dirLight = new THREE.DirectionalLight("#ffe8c8", 1.35);
  dirLight.position.set(6, 12, 7);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 35;
  const d = 11;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight("#9b7eff", 0.65);
  rimLight.position.set(-7, 6, -6);
  scene.add(rimLight);

  // Courtyard floor
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(9.6, 10.2, 0.7, 32),
    new THREE.MeshStandardMaterial({
      map: makeFloorTexture(),
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  floor.position.y = -0.35;
  floor.receiveShadow = true;
  scene.add(floor);

  const ringMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: makeStarRingTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.015;
  scene.add(ringMesh);

  // Pillars & floating crystals
  const pillars = [];
  const crystals = [];
  const pillarMat = new THREE.MeshStandardMaterial({ color: "#322d54", roughness: 0.72, metalness: 0.15 });
  const crystalMatGold = new THREE.MeshStandardMaterial({
    color: "#ffd97d", emissive: "#ffb84d", emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.3,
  });
  const crystalMatViolet = new THREE.MeshStandardMaterial({
    color: "#c59bff", emissive: "#8b5cf6", emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.3,
  });

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + Math.PI / 8;
    const radius = 7.2;
    const px = Math.cos(angle) * radius;
    const pz = Math.sin(angle) * radius;

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.35, 1.05), pillarMat);
    base.position.set(px, 0.175, pz);
    base.castShadow = true;
    base.receiveShadow = true;
    scene.add(base);

    const h = i % 2 === 0 ? 1.85 : 1.15;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, h, 0.68), pillarMat);
    col.position.set(px, 0.35 + h / 2, pz);
    col.castShadow = true;
    col.receiveShadow = true;
    scene.add(col);
    pillars.push({ x: px, z: pz, r: 0.75 });

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      i % 2 === 0 ? crystalMatGold : crystalMatViolet
    );
    crystal.position.set(px, 0.75 + h, pz);
    crystal.scale.set(0.85, 1.35, 0.85);
    scene.add(crystal);
    crystals.push({ mesh: crystal, baseY: 0.75 + h, phase: i * 0.9 });

    if (i % 2 === 0) {
      const lamp = new THREE.PointLight("#ffd690", 2.4, 7.5, 1.6);
      lamp.position.set(px, 0.8 + h, pz);
      scene.add(lamp);
    }
  }

  // Ambient stardust
  const starCount = 140;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 1.5 + Math.random() * 11;
    const a = Math.random() * Math.PI * 2;
    starPos[i * 3] = Math.cos(a) * r;
    starPos[i * 3 + 1] = 0.4 + Math.random() * 5.2;
    starPos[i * 3 + 2] = Math.sin(a) * r;
    const c = i % 3 === 0 ? new THREE.Color("#ffe599") : i % 3 === 1 ? new THREE.Color("#c4a7ff") : new THREE.Color("#8ec5ff");
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 0.11,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(starField);

  // Character sprite plane
  let currentSheet = sheet;
  let spriteTex = new THREE.Texture(sheet.image);
  spriteTex.magFilter = THREE.NearestFilter;
  spriteTex.minFilter = THREE.NearestFilter;
  spriteTex.generateMipmaps = false;
  spriteTex.colorSpace = THREE.SRGBColorSpace;
  spriteTex.repeat.set(1 / sheet.columns, 1 / sheet.totalRows);
  spriteTex.needsUpdate = true;

  const spriteMat = new THREE.MeshStandardMaterial({
    map: spriteTex,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.85,
    metalness: 0.0,
    side: THREE.DoubleSide,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: spriteTex,
    emissiveIntensity: 0.28,
  });

  const charScale = 2.05;
  const charPlane = new THREE.Mesh(new THREE.PlaneGeometry(charScale, charScale), spriteMat);
  charPlane.position.set(0, charScale * 0.44, 0);
  charPlane.castShadow = true;
  scene.add(charPlane);

  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.72),
    new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  scene.add(shadowDisc);

  // Spell aura ring under feet when casting
  const castRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.78, 32),
    new THREE.MeshBasicMaterial({
      color: "#fde68a",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  castRing.rotation.x = -Math.PI / 2;
  castRing.position.y = 0.04;
  scene.add(castRing);

  const castLight = new THREE.PointLight("#d8b4ff", 0.35, 5.5, 1.8);
  castLight.position.set(0, 1.2, 0.3);
  scene.add(castLight);

  const burstParticles = [];
  const burstGeo = new THREE.OctahedronGeometry(0.085, 0);
  const burstMats = [
    new THREE.MeshBasicMaterial({ color: "#ffe28a" }),
    new THREE.MeshBasicMaterial({ color: "#d8a8ff" }),
    new THREE.MeshBasicMaterial({ color: "#8cd3ff" }),
  ];

  function spawnMagicBurst(cx, cz) {
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(burstGeo, burstMats[i % burstMats.length]);
      const a = (i / 24) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 1.2 + Math.random() * 1.8;
      m.position.set(cx, 0.9 + Math.random() * 0.35, cz);
      scene.add(m);
      burstParticles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 1.4 + Math.random() * 2.0,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.4,
      });
    }
  }

  const waypoint = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.32, 24),
    new THREE.MeshBasicMaterial({
      color: "#ffd97d",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  waypoint.rotation.x = -Math.PI / 2;
  waypoint.position.y = 0.03;
  scene.add(waypoint);

  const state = {
    x: 0,
    z: 0,
    facingAngle: 0, // 0 = world +Z (south), +PI/2 = +X (east), PI = -Z (north), -PI/2 = -X (west)
    camYaw: 0,      // camera orbit yaw around character; Q/E or right-drag rotates!
    targetCamYaw: 0,
    dir: "south",
    anim: "idle",
    frame: 0,
    frameTimer: 0,
    casting: false,
    castTime: 0,
    target: null,
    camZoom: 9.2,
  };

  const keys = new Set();
  function onKeyDown(e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      if (document.activeElement?.tagName !== "INPUT") e.preventDefault();
    }
    keys.add(e.code);
    if ((e.code === "Space" || e.code === "KeyJ") && !state.casting) {
      triggerCast();
    }
    if (e.code === "KeyR") {
      state.targetCamYaw = 0;
    }
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  function triggerCast() {
    if (!currentSheet.animations.star_cast && !currentSheet.animations.attack) {
      spawnMagicBurst(state.x, state.z);
      castLight.intensity = 3.5;
      return;
    }
    state.casting = true;
    state.castTime = 0;
    state.anim = currentSheet.animations.star_cast ? "star_cast" : "attack";
    state.frame = 0;
    state.frameTimer = 0;
    state.target = null;
    spawnMagicBurst(state.x, state.z);
    castLight.intensity = 4.4;
  }

  // Left-click to walk; Right-drag to orbit camera smoothly
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let orbiting = false;
  let lastPointerX = 0;

  renderer.domElement.addEventListener("contextmenu", (e) => e.preventDefault());
  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.button === 2 || e.button === 1) {
      orbiting = true;
      lastPointerX = e.clientX;
      return;
    }
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      const dist = Math.hypot(hit.x, hit.z);
      if (dist <= 8.5) {
        state.target = { x: hit.x, z: hit.z };
        waypoint.position.set(hit.x, 0.03, hit.z);
        waypoint.material.opacity = 0.85;
      }
    }
  });
  window.addEventListener("pointermove", (e) => {
    if (!orbiting) return;
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    state.targetCamYaw -= dx * 0.008;
  });
  window.addEventListener("pointerup", () => {
    orbiting = false;
  });

  renderer.domElement.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      state.camZoom = Math.max(5.5, Math.min(14.5, state.camZoom + e.deltaY * 0.005));
    },
    { passive: false }
  );

  function applySpriteUV(animName, dir, frameIdx) {
    const resolved = currentSheet.resolveAnim(animName, dir);
    const f = frameIdx % Math.max(1, resolved.frameCount);
    const col = resolved.startCol + f;
    const rowFromTop = resolved.row;
    const u = col / currentSheet.columns;
    const v = 1 - (rowFromTop + 1) / currentSheet.totalRows;
    spriteTex.offset.set(u, v);
  }

  function updateSheet(newSheet) {
    currentSheet = newSheet;
    spriteTex.dispose();
    spriteTex = new THREE.Texture(newSheet.image);
    spriteTex.magFilter = THREE.NearestFilter;
    spriteTex.minFilter = THREE.NearestFilter;
    spriteTex.generateMipmaps = false;
    spriteTex.colorSpace = THREE.SRGBColorSpace;
    spriteTex.repeat.set(1 / newSheet.columns, 1 / newSheet.totalRows);
    spriteTex.needsUpdate = true;
    spriteMat.map = spriteTex;
    spriteMat.emissiveMap = spriteTex;
    spriteMat.needsUpdate = true;
  }

  function resize() {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  let rafId = 0;
  let lastT = performance.now();
  let lastNotify = "";

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now * 0.001;

    ringMesh.rotation.z = t * 0.12;
    starField.rotation.y = t * 0.03;
    for (const c of crystals) {
      c.mesh.position.y = c.baseY + Math.sin(t * 2.1 + c.phase) * 0.14;
      c.mesh.rotation.y = t * 0.8 + c.phase;
    }

    // Q / E smoothly rotate 3D camera around the character (true HD-2D 8-direction turning!)
    const turnSpeed = 1.9;
    if (keys.has("KeyQ")) state.targetCamYaw -= turnSpeed * dt;
    if (keys.has("KeyE")) state.targetCamYaw += turnSpeed * dt;
    state.camYaw += (state.targetCamYaw - state.camYaw) * Math.min(1, dt * 10);

    // Camera-relative movement axes in XZ plane
    const fwdX = -Math.sin(state.camYaw);
    const fwdZ = -Math.cos(state.camYaw);
    const rightX = Math.cos(state.camYaw);
    const rightZ = -Math.sin(state.camYaw);

    let inForward = 0;
    let inRight = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp") || keys.has("Numpad8")) inForward += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown") || keys.has("Numpad2")) inForward -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight") || keys.has("Numpad6")) inRight += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft") || keys.has("Numpad4")) inRight -= 1;
    if (keys.has("Numpad7")) { inForward += 1; inRight -= 1; }
    if (keys.has("Numpad9")) { inForward += 1; inRight += 1; }
    if (keys.has("Numpad1")) { inForward -= 1; inRight -= 1; }
    if (keys.has("Numpad3")) { inForward -= 1; inRight += 1; }

    let wx = 0;
    let wz = 0;
    if (inForward !== 0 || inRight !== 0) {
      state.target = null;
      wx = fwdX * inForward + rightX * inRight;
      wz = fwdZ * inForward + rightZ * inRight;
    } else if (state.target) {
      const dx = state.target.x - state.x;
      const dz = state.target.z - state.z;
      const dTarget = Math.hypot(dx, dz);
      if (dTarget < 0.12) {
        state.target = null;
        waypoint.material.opacity = 0;
      } else {
        wx = dx / dTarget;
        wz = dz / dTarget;
      }
    }

    const moving = wx !== 0 || wz !== 0;
    const running = moving && (keys.has("ShiftLeft") || keys.has("ShiftRight"));

    if (state.casting) {
      state.castTime += dt;
      const resolved = currentSheet.resolveAnim(state.anim, state.dir);
      const castFps = 9;
      const nextFrame = Math.floor(state.castTime * castFps);
      if (nextFrame >= resolved.frameCount) {
        state.casting = false;
        state.anim = "idle";
        state.frame = 0;
      } else {
        state.frame = nextFrame;
      }
    } else if (moving) {
      const len = Math.hypot(wx, wz);
      wx /= len;
      wz /= len;
      state.facingAngle = Math.atan2(wx, wz);

      const wantsRun = running && Boolean(currentSheet.animations.running);
      const nextAnim = wantsRun ? "running" : currentSheet.animations.walking ? "walking" : "rotations";
      if (state.anim !== nextAnim) {
        state.anim = nextAnim;
        state.frame = 0;
        state.frameTimer = 0;
      }
      const speed = wantsRun ? 4.35 : 2.55;
      let nx = state.x + wx * speed * dt;
      let nz = state.z + wz * speed * dt;

      const rPlaza = Math.hypot(nx, nz);
      if (rPlaza > 8.4) {
        nx = (nx / rPlaza) * 8.4;
        nz = (nz / rPlaza) * 8.4;
      }
      for (const p of pillars) {
        const dx = nx - p.x;
        const dz = nz - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist < p.r + 0.32 && dist > 0.001) {
          nx = p.x + (dx / dist) * (p.r + 0.32);
          nz = p.z + (dz / dist) * (p.r + 0.32);
        }
      }
      state.x = nx;
      state.z = nz;
    } else {
      const idleAnim = currentSheet.animations.idle ? "idle" : "rotations";
      if (state.anim !== idleAnim) {
        state.anim = idleAnim;
        state.frame = 0;
        state.frameTimer = 0;
      }
    }

    // Compute sprite direction relative to current 3D camera orbit yaw!
    state.dir = angleToDir8(state.facingAngle - state.camYaw);

    if (!state.casting) {
      const fps = state.anim === "running" ? 12 : state.anim === "walking" ? 10 : 7;
      state.frameTimer += dt;
      if (state.frameTimer >= 1 / fps) {
        state.frameTimer -= 1 / fps;
        state.frame++;
      }
    }

    applySpriteUV(state.anim, state.dir, state.frame);

    const castProgress = state.casting ? Math.min(1, state.castTime / 0.88) : 0;
    const castHover = state.casting ? Math.sin(castProgress * Math.PI) * 0.14 : 0;
    const bounce = moving && !state.casting ? Math.abs(Math.sin(t * (running ? 14 : 10))) * 0.05 : castHover;
    charPlane.position.set(state.x, charScale * 0.44 + bounce, state.z);
    shadowDisc.position.set(state.x, 0.02, state.z);
    const shadowScale = 1 - bounce * 1.4;
    shadowDisc.scale.set(shadowScale, shadowScale, 1);

    // Spell aura ring under feet
    castRing.position.set(state.x, 0.04, state.z);
    if (state.casting) {
      castRing.material.opacity = Math.sin(castProgress * Math.PI) * 0.85;
      castRing.scale.setScalar(0.75 + castProgress * 0.9);
      castRing.rotation.z = t * 4;
    } else {
      castRing.material.opacity = 0;
    }

    // Orbit camera around character
    const camDist = state.camZoom * 0.88;
    const camHeight = state.camZoom * 0.62;
    const desiredCamX = state.x + Math.sin(state.camYaw) * camDist;
    const desiredCamZ = state.z + Math.cos(state.camYaw) * camDist;
    camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 8);
    camera.position.y += (camHeight - camera.position.y) * Math.min(1, dt * 8);
    camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 8);
    camera.lookAt(state.x, 0.78, state.z);

    charPlane.quaternion.copy(camera.quaternion);

    castLight.position.set(state.x, 1.15, state.z);
    castLight.intensity += (0.35 - castLight.intensity) * Math.min(1, dt * 4.5);

    if (waypoint.material.opacity > 0) {
      waypoint.scale.setScalar(1 + Math.sin(t * 8) * 0.08);
      if (!state.target) waypoint.material.opacity = Math.max(0, waypoint.material.opacity - dt * 2.5);
    }

    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const p = burstParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        scene.remove(p.mesh);
        burstParticles.splice(i, 1);
        continue;
      }
      p.vy -= 3.2 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 5 * dt;
      p.mesh.rotation.y += 4 * dt;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }

    const yawDeg = Math.round((((state.camYaw * 180) / Math.PI) % 360 + 360) % 360) % 360;
    const notifyKey = `${state.anim}|${state.dir}|${Math.round(yawDeg / 5)}`;
    if (notifyKey !== lastNotify && onStateChange) {
      lastNotify = notifyKey;
      onStateChange({ anim: state.anim, dir: state.dir, yawDeg });
    }

    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(loop);

  return {
    triggerCast,
    updateSheet,
    resetCamera() {
      state.targetCamYaw = 0;
    },
    destroy() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      renderer.dispose();
    },
  };
}
