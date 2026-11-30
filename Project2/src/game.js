import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildStarlightArena } from "./arena.js";
import { bakePixelEnemies } from "./pixelBaker.js";
import { createPixelVfxLibrary } from "./pixelVfx.js";
import { createInitialStats, rollUpgradeChoices } from "./upgrades.js";
import { ENEMY_TYPES } from "./enemies.js";

function angleToDir8(relAngle) {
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

function angleToDir4Idx(relAngle) {
  let a = relAngle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;
}

// Crisp pixel-art dithered elliptical contact shadow texture
function makePixelContactShadowTex() {
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 16;
  const ctx = c.getContext("2d");
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 24; x++) {
      const nx = (x - 11.5) / 10.5;
      const ny = (y - 7.5) / 6.5;
      const d = nx * nx + ny * ny;
      if (d < 0.64) {
        ctx.fillStyle = "rgba(6, 3, 18, 0.86)";
        ctx.fillRect(x, y, 1, 1);
      } else if (d < 0.98 && (x + y) % 2 === 0) {
        ctx.fillStyle = "rgba(6, 3, 18, 0.56)";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Create a Dave-the-Diver / Octopath HD-2D Pixel Standee with:
 * 1. Crisp NearestFilter MeshLambertMaterial display sprite
 * 2. GUARANTEED-VISIBLE Real-Time Ground-Projected Pixel Silhouette Shadow (ShaderMaterial)
 *    anchored right at the boots and projected strictly away from the moonlight (moonAzimuth)
 *    across all 360° Q/E camera orbits!
 * 3. Pixel-dithered contact shadow directly underneath the boots!
 */
function createHD2DStandee({
  texture: initTexture,
  cols: initCols,
  rows: initRows,
  worldHeight,
  footOffsetRatio: initFootOffsetRatio = 0.44,
  shadowWidth = 1.05,
  shadowLengthScale = 0.86,
  footPivotShift = 0.36,
  contactShadowOpacity = 0.16,
  moonAzimuth,
  contactShadowTex,
}) {
  let texture = initTexture;
  let cols = initCols;
  let rows = initRows;
  let footOffsetRatio = initFootOffsetRatio;

  const root = new THREE.Group();
  const displayGeo = new THREE.PlaneGeometry(worldHeight, worldHeight);

  const displayMat = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: texture,
    emissiveIntensity: 0.25,
  });

  const displayMesh = new THREE.Mesh(displayGeo, displayMat);
  displayMesh.position.y = worldHeight * footOffsetRatio;
  displayMesh.castShadow = false;
  displayMesh.receiveShadow = false;
  root.add(displayMesh);

  // Real-Time Ground-Projected Pixel Silhouette Shadow (100% visible in all 360°!)
  const silGeo = new THREE.PlaneGeometry(worldHeight * 0.96, worldHeight * shadowLengthScale);
  silGeo.translate(0, worldHeight * shadowLengthScale * footPivotShift, 0);
  silGeo.rotateX(-Math.PI / 2);

  const silMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uMap: { value: texture },
      uOffset: { value: new THREE.Vector2(0, 0) },
      uRepeat: { value: new THREE.Vector2(1 / cols, 1 / rows) },
      uOpacity: { value: 0.72 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec2 uOffset;
      uniform vec2 uRepeat;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv * uRepeat + uOffset;
        float a = texture2D(uMap, uv).a;
        if (a < 0.35) discard;
        float fade = mix(1.0, 0.78, vUv.y);
        gl_FragColor = vec4(0.002, 0.001, 0.006, uOpacity * fade);
      }
    `,
  });

  const silhouetteShadow = new THREE.Mesh(silGeo, silMat);
  silhouetteShadow.position.y = 0.038;
  silhouetteShadow.rotation.y = moonAzimuth;
  silhouetteShadow.renderOrder = 3;
  root.add(silhouetteShadow);

  // Layered contact shadow: ultra-faint on grounded units (never dark blobs), vivid on floating Boss!
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: contactShadowOpacity,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowWidth, shadowWidth * 0.62),
    contactMat
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.034;
  contactShadow.renderOrder = 2;
  contactShadow.visible = contactShadowOpacity > 0.02;
  root.add(contactShadow);

  function setFrame(rowFromTop, col) {
    const u = col / cols;
    const v = 1 - (rowFromTop + 1) / rows;
    texture.offset.set(u, v);
    silMat.uniforms.uOffset.value.set(u, v);
  }

  let scaleRatio = 1;

  function faceCamera(camYaw, extraY = 0) {
    displayMesh.rotation.order = "YXZ";
    displayMesh.rotation.y = camYaw;
    displayMesh.rotation.x = -0.18;
    displayMesh.scale.setScalar(scaleRatio);
    displayMesh.position.y = worldHeight * footOffsetRatio * scaleRatio + extraY;

    silhouetteShadow.rotation.y = moonAzimuth;
    const hoverShrink = Math.max(0.6, 1 - extraY * 0.34);
    silhouetteShadow.scale.set(hoverShrink * scaleRatio, 1, hoverShrink * scaleRatio);
    silhouetteShadow.position.set(
      -Math.sin(moonAzimuth) * extraY * 0.65,
      0.038,
      -Math.cos(moonAzimuth) * extraY * 0.65
    );
    contactShadow.scale.set(hoverShrink, hoverShrink, 1);
  }

  function setShadowOpacity(op) {
    silMat.uniforms.uOpacity.value = op * 0.72;
    contactMat.opacity = op * contactShadowOpacity;
  }

  function swapTexture(newTex, newCols, newRows, newScaleRatio = 1, newFootOffsetRatio = null) {
    texture = newTex;
    cols = newCols;
    rows = newRows;
    scaleRatio = newScaleRatio;
    if (typeof newFootOffsetRatio === "number") footOffsetRatio = newFootOffsetRatio;
    displayMat.map = newTex;
    displayMat.emissiveMap = newTex;
    displayMat.needsUpdate = true;
    silMat.uniforms.uMap.value = newTex;
    silMat.uniforms.uRepeat.value.set(1 / cols, 1 / rows);
  }

  function dispose() {
    displayGeo.dispose();
    displayMat.dispose();
    silGeo.dispose();
    silMat.dispose();
    contactShadow.geometry.dispose();
    contactMat.dispose();
  }

  return {
    root,
    displayMesh,
    displayMat,
    silhouetteShadow,
    contactShadow,
    setFrame,
    faceCamera,
    setShadowOpacity,
    swapTexture,
    dispose,
  };
}

export function createRoguelikeGame({
  container,
  dmgLayer,
  sheet: fallbackSheet,
  sheetsById = null,
  roster = null,
  initialCharId = "jiqimao",
  isMobile = false,
  initialQuality = "high",
  assets,
  audio,
  haptics = null,
  callbacks,
}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    38,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    120
  );

  let qualityMode = initialQuality === "eco" ? "eco" : "high";
  function getTargetPixelRatio() {
    const dpr = window.devicePixelRatio || 1;
    if (qualityMode === "eco") return Math.min(dpr, 1.0);
    return Math.min(dpr, isMobile ? 1.5 : 2);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: "high-performance" });
  renderer.setPixelRatio(getTargetPixelRatio());
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  // Use pre-baked pixel enemies in standalone mode, or bake from 3D CC0 models at startup!
  const bakedEnemies =
    typeof window !== "undefined" && window.__PREBAKED_ENEMIES
      ? window.__PREBAKED_ENEMIES
      : bakePixelEnemies(renderer, assets, ENEMY_TYPES);
  window.__BAKED_ENEMIES = bakedEnemies;

  // 100% Pixel-Art VFX Sprite Library (zero smooth rings/octahedrons!)
  const vfx = createPixelVfxLibrary();

  // Gentle high-threshold selective bloom at HALF resolution (4x fewer GPU bloom fragments for rock-solid 60 FPS!)
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(getTargetPixelRatio());
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(container.clientWidth * 0.5)), Math.max(1, Math.floor(container.clientHeight * 0.5))),
    0.12,
    0.2,
    1.24
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Build HD-2D Stylized Dungeon Ruins Arena
  const arena = buildStarlightArena(scene, assets);
  const moonAzimuth = arena.moonAzimuth;
  // All 3D shadow casters are static ruins (2D standees use custom zero-cost silhouette/contact quads!),
  // so bake the 3D shadow map ONCE instead of re-rendering 2048x2048 shadows 60 times every second!
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  let adaptiveEcoBloom = false;
  let smoothedFps = 60;
  let lowFpsAccum = 0;

  function applyShadowQuality() {
    if (!arena.moonKey) return;
    const targetSize = qualityMode === "eco" ? 512 : isMobile ? 1024 : 2048;
    if (arena.moonKey.shadow.mapSize.x !== targetSize || arena.moonKey.shadow.mapSize.y !== targetSize) {
      arena.moonKey.shadow.mapSize.set(targetSize, targetSize);
      if (arena.moonKey.shadow.map) {
        arena.moonKey.shadow.map.dispose();
        arena.moonKey.shadow.map = null;
      }
    }
    renderer.shadowMap.needsUpdate = true;
  }

  function applyQualityMode(nextMode) {
    qualityMode = nextMode === "eco" ? "eco" : "high";
    adaptiveEcoBloom = false;
    lowFpsAccum = 0;
    const pr = getTargetPixelRatio();
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    bloomPass.enabled = qualityMode === "high";
    applyShadowQuality();
    resize();
    return qualityMode;
  }

  function renderScene() {
    if (qualityMode === "eco" || adaptiveEcoBloom) {
      renderer.render(scene, camera);
    } else {
      composer.render();
    }
  }

  // Shared pixel billboard geometries & materials (balanced LDR so pixel colors never wash out!)
  const contactShadowTex = makePixelContactShadowTex();
  const unitQuad = new THREE.PlaneGeometry(1, 1);

  // Zero-GPU-Upload UV-Slice ShaderMaterial (eliminates ALL runtime texture.clone() stutters on Shift Dash & VFX!)
  const SLICE_VERT = `
    varying vec2 vUv;
    uniform vec2 uOffset;
    uniform vec2 uRepeat;
    void main() {
      vUv = uv * uRepeat + uOffset;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const SLICE_FRAG = `
    uniform sampler2D uMap;
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uAlphaTest;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(uMap, vUv);
      if (tex.a < uAlphaTest) discard;
      gl_FragColor = vec4(tex.rgb * uColor, tex.a * uOpacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  function makeSpriteSliceMaterial(
    map,
    {
      offsetX = 0,
      offsetY = 0,
      repeatX = 1,
      repeatY = 1,
      color = "#ffffff",
      opacity = 1,
      alphaTest = 0.01,
      blending = THREE.NormalBlending,
    } = {}
  ) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: map },
        uOffset: { value: new THREE.Vector2(offsetX, offsetY) },
        uRepeat: { value: new THREE.Vector2(repeatX, repeatY) },
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uAlphaTest: { value: alphaTest },
      },
      vertexShader: SLICE_VERT,
      fragmentShader: SLICE_FRAG,
      transparent: true,
      depthWrite: false,
      blending,
      side: THREE.DoubleSide,
    });
  }

  const boltMatGold = new THREE.MeshBasicMaterial({
    map: vfx.boltGold,
    color: new THREE.Color(1.06, 1.02, 0.94),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const boltMatViolet = new THREE.MeshBasicMaterial({
    map: vfx.boltViolet,
    color: new THREE.Color(1.05, 0.96, 1.1),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const boltMatOceanA = new THREE.MeshBasicMaterial({
    map: vfx.boltOceanA,
    color: new THREE.Color(0.96, 1.04, 1.08),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const boltMatOceanB = new THREE.MeshBasicMaterial({
    map: vfx.boltOceanB,
    color: new THREE.Color(0.96, 1.02, 1.08),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const boltMatSunA = new THREE.MeshBasicMaterial({
    map: vfx.boltSunA,
    color: new THREE.Color(1.08, 1.0, 0.94),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const boltMatSunB = new THREE.MeshBasicMaterial({
    map: vfx.boltSunB,
    color: new THREE.Color(1.06, 1.02, 0.94),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const boltMatsByStyle = {
    starlight: [boltMatGold, boltMatViolet],
    ocean: [boltMatOceanA, boltMatOceanB],
    sunburst: [boltMatSunA, boltMatSunB],
  };
  const bladeMat = new THREE.MeshBasicMaterial({
    map: vfx.blade,
    color: new THREE.Color(1.04, 1.0, 1.08),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bladeFrostMat = new THREE.MeshBasicMaterial({
    map: vfx.bladeFrost,
    color: new THREE.Color(0.95, 1.08, 1.15),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shieldBadgeMat = new THREE.MeshBasicMaterial({
    map: vfx.shieldBadge,
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const alertBadgeMat = new THREE.MeshBasicMaterial({
    map: vfx.alertBadge,
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const enemyOrbMat = new THREE.MeshBasicMaterial({
    map: vfx.enemyOrb,
    color: new THREE.Color(1.08, 0.95, 1.0),
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const gemMats = {
    small: new THREE.MeshBasicMaterial({
      map: vfx.gemSmall,
      color: new THREE.Color("#cfdbe8"),
      transparent: true,
      alphaTest: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    medium: new THREE.MeshBasicMaterial({
      map: vfx.gemMedium,
      color: new THREE.Color("#d9c8ea"),
      transparent: true,
      alphaTest: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    large: new THREE.MeshBasicMaterial({
      map: vfx.gemLarge,
      color: new THREE.Color("#e0cf9c"),
      transparent: true,
      alphaTest: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
  const gemShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const particleMats = vfx.particles.map(
    (tex) =>
      new THREE.MeshBasicMaterial({
        map: tex,
        color: new THREE.Color("#f0ece8"),
        transparent: true,
        alphaTest: 0.15,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
  );

  // Active Hero & Multi-Character Texture Management
  let activeHero =
    roster?.find((h) => h.id === initialCharId) ||
    roster?.[0] || {
      id: "jiqimao",
      name: "极其猫",
      themeColor: "#c084fc",
      auraHex: "#c4b5fd",
      dashTint: "#e9d5ff",
      novaPalette: "gold",
      novaSecondary: "violet",
      boltStyle: "starlight",
    };
  let sheet = (sheetsById && sheetsById[activeHero.id]) || fallbackSheet;

  function makeSheetTexture(s) {
    const tex = new THREE.Texture(s.image);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.repeat.set(1 / s.columns, 1 / s.totalRows);
    tex.needsUpdate = true;
    return tex;
  }

  let spriteTex = makeSheetTexture(sheet);

  const charScale = 2.08;
  let activeScaleRatio = (sheet.cellHeight || 84) / 84;
  const initFootOffset = typeof sheet.footOffsetRatio === "number" ? sheet.footOffsetRatio : 0.345;
  const playerStandee = createHD2DStandee({
    texture: spriteTex,
    cols: sheet.columns,
    rows: sheet.totalRows,
    worldHeight: charScale,
    footOffsetRatio: initFootOffset,
    shadowWidth: 1.0,
    shadowLengthScale: 0.94,
    footPivotShift: 0.34,
    contactShadowOpacity: 0.14,
    moonAzimuth,
    contactShadowTex,
  });
  playerStandee.swapTexture(spriteTex, sheet.columns, sheet.totalRows, activeScaleRatio, initFootOffset);
  scene.add(playerStandee.root);

  const playerAuraLight = new THREE.PointLight(activeHero.auraHex || "#c4b5fd", 1.55, 9.5, 1.45);
  scene.add(playerAuraLight);

  // Hero-Specific Personal Initial Ground Aura Ring (distinct color per hero from frame 1!)
  const heroAuraTexById = {
    jiqimao: vfx.heroAuraJiqimao,
    dafeiyu: vfx.heroAuraDafeiyu,
    claude: vfx.heroAuraClaude,
  };
  const heroAuraRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.MeshBasicMaterial({
      map: heroAuraTexById[activeHero.id] || vfx.heroAuraJiqimao,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  heroAuraRing.rotation.x = -Math.PI / 2;
  heroAuraRing.position.y = 0.038;
  scene.add(heroAuraRing);
  arena.setHeroTheme?.(activeHero.id);

  function setCharacter(heroId) {
    const nextHero = roster?.find((h) => h.id === heroId);
    const nextSheet = sheetsById?.[heroId];
    if (!nextHero || !nextSheet) return;
    activeHero = nextHero;
    sheet = nextSheet;
    activeScaleRatio = (sheet.cellHeight || 84) / 84;
    const footOff = typeof sheet.footOffsetRatio === "number" ? sheet.footOffsetRatio : 0.345;
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const ai = afterimages[i];
      entitiesGroup.remove(ai.mesh);
      ai.mat.dispose();
      afterimages.splice(i, 1);
    }
    const oldTex = spriteTex;
    spriteTex = makeSheetTexture(sheet);
    playerStandee.swapTexture(spriteTex, sheet.columns, sheet.totalRows, activeScaleRatio, footOff);
    if (oldTex) oldTex.dispose();
    playerAuraLight.color.set(activeHero.auraHex || "#c4b5fd");
    heroAuraRing.material.map = heroAuraTexById[activeHero.id] || vfx.heroAuraJiqimao;
    heroAuraRing.material.needsUpdate = true;
    arena.setHeroTheme?.(activeHero.id);
    player.frame = 0;
    resetPlayerIdleEmote(4.0);
    applyPlayerUV(player.casting ? "star_cast" : player.anim, player.dir, 0);
  }

  // Crisp Pixel-Art Frost Star Aura (128x128 NearestFilter pixel rune!)
  const frostRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({
      map: vfx.frostAura,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  frostRing.rotation.x = -Math.PI / 2;
  frostRing.position.y = 0.045;
  scene.add(frostRing);

  const orbitGroup = new THREE.Group();
  scene.add(orbitGroup);
  const orbitMeshes = [];

  const entitiesGroup = new THREE.Group();
  scene.add(entitiesGroup);

  let mode = "title";
  let endlessMode = false;
  let stats = createInitialStats();
  let runTime = 0;
  let wave = 1;
  let kills = 0;
  let level = 1;
  let xp = 0;
  let xpToNext = 38;
  let shakeTime = 0;
  let shakeMag = 0;
  let hitstop = 0;
  let hitstopCd = 0;

  let spawnTimer = 0.5;
  let mimicTimer = 52;
  let lichSpawned = false;
  let surgeTriggered = false;
  let breatherTriggered = false;
  let dragonSpawned = false;
  let endlessBossTimer = 65;
  let endlessBossCount = 0;
  let activeBoss = null;

  const player = {
    x: 0,
    z: 0,
    hp: 100,
    facingAngle: 0,
    dir: "south",
    anim: "idle",
    frame: 0,
    frameTimer: 0,
    stridePhase: 0,
    idleTimer: 0,
    emotePlaying: false,
    emoteElapsed: 0,
    nextEmoteAt: 4.0,
    moveRunTimer: 0,
    hurtInvuln: 0,
    hurtFlash: 0,
    hurtAnimTime: 0,
    deathTimer: 0,
    deathDuration: 1.05,
    deathBurstTimer: 0,
    dashCd: 0,
    dashTime: 0,
    dashVx: 0,
    dashVz: 0,
    afterimageTimer: 0,
    novaCd: 0,
    casting: false,
    castTime: 0,
    boltTimer: 0.4,
    meteorTimer: 2.2,
    chainTimer: 1.8,
    auraTimer: 0.3,
    orbitAngle: 0,
    // Batch 3 Hero Exclusive Mechanics & Evolutions
    guaranteedCritShots: 0,
    perfectDodgeFlash: 0,
    sunCharge: 0,
    thunderstormCd: 0,
    dafeiyuVortexTime: 0,
    dafeiyuVortexPendingBlast: false,
  };

  let camYaw = 0;
  let targetCamYaw = 0;
  let camZoom = 12.2;

  const enemies = [];
  const projectiles = [];
  const enemyProjectiles = [];
  const xpGems = [];
  const chests = [];
  const particles = [];
  const pixelWaves = [];      // 8-frame pixel-art magic circle waves
  const pixelExplosions = []; // 6-frame pixel-art anime explosions
  const meteors = [];
  const lightningBolts = [];  // Pixel-art segmented electric arc strips!
  const sunBeams = [];        // Claude piercing golden pixel beams!
  const telegraphLines = [];  // Enemy dash & boss attack warning corridors!
  const afterimages = [];
  const mines = [];

  let victoryTimer = null;
  const keys = new Set();
  const virtualMove = { x: 0, y: 0 };
  let mouseOrbiting = false;
  let lastMouseOrbitX = 0;
  let touchOrbitId = null;
  let touchOrbitStartX = 0;
  let touchOrbitStartY = 0;
  let touchOrbitLastX = 0;
  let touchOrbitActive = false;

  function getMoveInput() {
    let inF =
      (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
      (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
    let inR =
      (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);

    if (inF === 0 && inR === 0 && (virtualMove.x !== 0 || virtualMove.y !== 0)) {
      inR = virtualMove.x;
      inF = virtualMove.y;
    }
    return { inF, inR };
  }

  function clearInputs() {
    keys.clear();
    virtualMove.x = 0;
    virtualMove.y = 0;
    mouseOrbiting = false;
    touchOrbitId = null;
    touchOrbitActive = false;
  }

  function onKeyDown(e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      if (document.activeElement?.tagName !== "INPUT") e.preventDefault();
    }
    keys.add(e.code);

    if (mode === "levelup") {
      if (e.code === "Digit1") callbacks.pickCard?.(0);
      if (e.code === "Digit2") callbacks.pickCard?.(1);
      if (e.code === "Digit3") callbacks.pickCard?.(2);
      return;
    }

    if (mode !== "playing") return;

    if (e.code === "Space" || e.code === "KeyJ") triggerNova();
    if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyK") triggerDash();
    if (e.code === "KeyR") targetCamYaw = 0;
    if (e.code === "KeyM") callbacks.onToggleMute?.();
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onWindowBlur() {
    keys.clear();
    mouseOrbiting = false;
    touchOrbitId = null;
    touchOrbitActive = false;
  }

  function onCanvasContextMenu(e) {
    e.preventDefault();
  }
  function onCanvasPointerDown(e) {
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      // Touch devices: NEVER trigger Star Nova on screen tap.
      // Only allow 3D camera orbit when dragging in the upper-half blank area with anti-accidental deadzone.
      if (touchOrbitId !== null) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const relY = e.clientY - rect.top;
      if (relY <= rect.height * 0.54) {
        touchOrbitId = e.pointerId;
        touchOrbitStartX = e.clientX;
        touchOrbitStartY = e.clientY;
        touchOrbitLastX = e.clientX;
        touchOrbitActive = false;
      }
      return;
    }

    // Desktop mouse controls preserved
    if (e.button === 2 || e.button === 1) {
      mouseOrbiting = true;
      lastMouseOrbitX = e.clientX;
      return;
    }
    if (e.button === 0 && mode === "playing") {
      triggerNova();
    }
  }
  function onWindowPointerMove(e) {
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      if (touchOrbitId === null || e.pointerId !== touchOrbitId) return;
      if (!touchOrbitActive) {
        const totalDx = e.clientX - touchOrbitStartX;
        const totalDy = e.clientY - touchOrbitStartY;
        if (Math.abs(totalDx) >= 10 && Math.abs(totalDx) >= Math.abs(totalDy) * 0.7) {
          touchOrbitActive = true;
          touchOrbitLastX = e.clientX;
        }
        return;
      }
      const dx = e.clientX - touchOrbitLastX;
      touchOrbitLastX = e.clientX;
      targetCamYaw -= dx * 0.0075;
      return;
    }

    if (!mouseOrbiting) return;
    const dx = e.clientX - lastMouseOrbitX;
    lastMouseOrbitX = e.clientX;
    targetCamYaw -= dx * 0.008;
  }
  function onWindowPointerUp(e) {
    if (e.pointerId === touchOrbitId) {
      touchOrbitId = null;
      touchOrbitActive = false;
    }
    if (e.pointerType === "mouse" || e.pointerType === "") {
      mouseOrbiting = false;
    }
  }
  function onCanvasWheel(e) {
    e.preventDefault();
    camZoom = Math.max(7.8, Math.min(18.5, camZoom + e.deltaY * 0.006));
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  renderer.domElement.addEventListener("contextmenu", onCanvasContextMenu);
  renderer.domElement.addEventListener("pointerdown", onCanvasPointerDown);
  window.addEventListener("pointermove", onWindowPointerMove);
  window.addEventListener("pointerup", onWindowPointerUp);
  window.addEventListener("pointercancel", onWindowPointerUp);
  renderer.domElement.addEventListener("wheel", onCanvasWheel, { passive: false });

  function addShake(mag, dur = 0.16) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  const tempVec = new THREE.Vector3();
  function spawnDamageNumber(wx, wy, wz, text, kind = "normal") {
    if (!dmgLayer) return;
    tempVec.set(wx, wy, wz).project(camera);
    if (tempVec.z > 1) return;
    const sx = (tempVec.x * 0.5 + 0.5) * container.clientWidth;
    const sy = (-tempVec.y * 0.5 + 0.5) * container.clientHeight;
    const el = document.createElement("div");
    el.className = `dmg-num dmg-${kind}`;
    el.textContent = text;
    el.style.left = `${sx + (Math.random() - 0.5) * 20}px`;
    el.style.top = `${sy}px`;
    dmgLayer.appendChild(el);
    setTimeout(() => el.remove(), 760);
  }

  // Crisp 100% Pixel-Art Billboard Particles!
  function spawnParticles(x, y, z, count = 10, kindIdx = null, speedMult = 1.0) {
    for (let i = 0; i < count; i++) {
      if (particles.length > 180) break;
      const pick = kindIdx !== null ? kindIdx : i % 5;
      const mat = particleMats[pick];
      const m = new THREE.Mesh(unitQuad, mat);
      const baseScale = (pick === 5 ? 0.42 : 0.34) + Math.random() * 0.14;
      m.scale.setScalar(baseScale);
      const a = Math.random() * Math.PI * 2;
      const spd = (1.3 + Math.random() * 2.4) * speedMult;
      m.position.set(x, y, z);
      entitiesGroup.add(m);
      particles.push({
        mesh: m,
        baseScale,
        vx: Math.cos(a) * spd,
        vy: (1.5 + Math.random() * 2.4) * speedMult,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.3,
      });
    }
  }

  // Directional impact sparks flying cleanly along hit knockback vector for crisp hit feel!
  function spawnHitSparks(x, y, z, dirX, dirZ, count = 5, kindIdx = 0, speedMult = 1.15) {
    const baseA = Math.atan2(dirZ, dirX);
    for (let i = 0; i < count; i++) {
      if (particles.length > 180) break;
      const mat = particleMats[kindIdx];
      const m = new THREE.Mesh(unitQuad, mat);
      const baseScale = 0.3 + Math.random() * 0.16;
      m.scale.setScalar(baseScale);
      const spread = (Math.random() - 0.5) * 1.15;
      const a = baseA + spread;
      const spd = (2.8 + Math.random() * 3.4) * speedMult;
      m.position.set(x, y, z);
      entitiesGroup.add(m);
      particles.push({
        mesh: m,
        baseScale,
        vx: Math.cos(a) * spd,
        vy: (1.2 + Math.random() * 2.2) * speedMult,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.24 + Math.random() * 0.18,
      });
    }
  }

  // Crisp 8-Frame Pixel-Art Magic Circle Wave (zero texture.clone() GPU upload!)
  function spawnPixelWave(x, z, diameter, palette = "gold", dur = 0.52) {
    const paletteMap = {
      gold: vfx.novaGold,
      violet: vfx.novaViolet,
      ocean: vfx.novaOcean,
      sunburst: vfx.novaSunburst,
      crimson: vfx.novaCrimson,
    };
    const src = paletteMap[palette] || vfx.novaGold;
    const mat = makeSpriteSliceMaterial(src.texture, {
      repeatX: 1 / src.frames,
      repeatY: 1,
      color: "#f8f4ff",
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(unitQuad, mat);
    mesh.scale.set(diameter, diameter, 1);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, 0.065, z);
    entitiesGroup.add(mesh);
    pixelWaves.push({ mesh, mat, frames: src.frames, life: 0, dur });
  }

  // Crisp 6-Frame Pixel-Art Anime Explosion Billboard (zero texture.clone()!)
  function spawnPixelExplosion(x, y, z, size = 2.6, hostile = false) {
    const src = hostile ? vfx.explosionBoss : vfx.explosionPlayer;
    const mat = makeSpriteSliceMaterial(src.texture, {
      repeatX: 1 / src.frames,
      repeatY: 1,
      color: "#f5f0ff",
      opacity: 1.0,
      alphaTest: 0.15,
    });
    const mesh = new THREE.Mesh(unitQuad, mat);
    mesh.scale.set(size, size, 1);
    mesh.position.set(x, y, z);
    entitiesGroup.add(mesh);
    pixelExplosions.push({ mesh, mat, frames: src.frames, life: 0, dur: 0.42 });
  }

  function resolveArenaCollisions(x, z, radius) {
    let nx = x;
    let nz = z;
    const maxR = arena.arenaRadius - radius;
    const dist = Math.hypot(nx, nz);
    if (dist > maxR && dist > 0.001) {
      nx = (nx / dist) * maxR;
      nz = (nz / dist) * maxR;
    }
    for (const c of arena.colliders) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const d = Math.hypot(dx, dz);
      const minDist = c.r + radius;
      if (d < minDist && d > 0.0001) {
        nx = c.x + (dx / d) * minDist;
        nz = c.z + (dz / d) * minDist;
      }
    }
    return { x: nx, z: nz };
  }

  function rebuildOrbitBlades() {
    while (orbitMeshes.length > 0) {
      orbitGroup.remove(orbitMeshes.pop());
    }
    const mat = stats.evoFrostOrbit ? bladeFrostMat : bladeMat;
    for (let i = 0; i < stats.orbitCount; i++) {
      const mesh = new THREE.Mesh(unitQuad, mat);
      mesh.scale.setScalar(stats.evoFrostOrbit ? 0.94 : 0.82);
      orbitGroup.add(mesh);
      orbitMeshes.push(mesh);
    }
  }

  function spawnTelegraphLine(x, z, angle, length, width = 1.05, dur = 0.55) {
    const mat = new THREE.MeshBasicMaterial({
      map: vfx.telegraphLine,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(unitQuad, mat);
    mesh.scale.set(length, width, 1);
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.atan2(-dirZ, dirX);
    mesh.position.set(x + dirX * (length * 0.5), 0.055, z + dirZ * (length * 0.5));
    entitiesGroup.add(mesh);
    telegraphLines.push({ mesh, mat, life: 0, dur });
  }

  function revealMimic(enemy) {
    if (!enemy || !enemy.disguised) return;
    enemy.disguised = false;
    if (enemy.disguiseMesh) {
      entitiesGroup.remove(enemy.disguiseMesh);
      disposeChestMesh(enemy.disguiseMesh);
      enemy.disguiseMesh = null;
    }
    enemy.standee.root.visible = true;
    enemy.spawnPop = 0.3;
    audio.playBossRoar();
    haptics?.play("bossSpawn");
    addShake(0.24, 0.2);
    spawnPixelWave(enemy.x, enemy.z, 3.2, "crimson", 0.44);
    spawnParticles(enemy.x, 0.85, enemy.z, 12, 3, 1.2);
    spawnDamageNumber(enemy.x, 1.9, enemy.z, "宝箱怪现形!", "hurt");
    callbacks.onBanner?.(`陷阱触发！${enemy.cfg.name}现形了（击败必掉黄金宝箱！）`, "elite");
  }

  function spawnEnemy(typeKey, forcedPos = null) {
    const cfg = ENEMY_TYPES[typeKey];
    const baked = bakedEnemies[typeKey];
    if (!cfg || !baked) return null;
    const maxTrash = activeBoss ? 28 : 48;
    if (!cfg.boss && enemies.filter((e) => !e.dead).length >= maxTrash) return null;

    let sx, sz;
    if (forcedPos) {
      sx = forcedPos.x;
      sz = forcedPos.z;
    } else {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.min(arena.arenaRadius - 1.4, typeKey === "mimic" ? 8.5 + Math.random() * 5.0 : 11.5 + Math.random() * 6.0);
      sx = Math.max(-(arena.arenaRadius - 1.4), Math.min(arena.arenaRadius - 1.4, player.x + Math.cos(a) * dist));
      sz = Math.max(-(arena.arenaRadius - 1.4), Math.min(arena.arenaRadius - 1.4, player.z + Math.sin(a) * dist));
      const clamped = resolveArenaCollisions(sx, sz, cfg.radius);
      sx = clamped.x;
      sz = clamped.z;
    }

    const tex = new THREE.CanvasTexture(baked.canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.repeat.set(1 / baked.cols, 1 / baked.rows);
    tex.needsUpdate = true;

    // Grounded enemies get ultra-faint contact shadow (0.14); floating Boss Dragon retains vivid 0.85 shadow as landing reference!
    const standee = createHD2DStandee({
      texture: tex,
      cols: baked.cols,
      rows: baked.rows,
      worldHeight: cfg.worldHeight,
      footOffsetRatio: cfg.hoverAnim ? 0.56 : 0.44,
      shadowWidth: cfg.radius * 2.15,
      shadowLengthScale: cfg.hoverAnim ? 0.86 : 1.04,
      footPivotShift: 0.43,
      contactShadowOpacity: cfg.hoverAnim ? 0.85 : 0.14,
      moonAzimuth,
      contactShadowTex,
    });
    standee.root.position.set(sx, 0, sz);
    entitiesGroup.add(standee.root);

    // Smooth 5-minute HP scaling curve
    const waveHpScale = 1 + (wave - 1) * 0.2 + (endlessMode ? (runTime - 270) * 0.005 : 0);
    const maxHp = Math.round(cfg.hp * Math.max(0.9, waveHpScale));

    // Mimic starts disguised as a slightly suspicious treasure chest!
    let disguised = false;
    let disguiseMesh = null;
    if (typeKey === "mimic") {
      disguised = true;
      standee.root.visible = false;
      disguiseMesh = assets.cloneProp("chestGold", 1.05, {
        tint: "#d0ab90",
        emissive: "#6b1122",
        emissiveIntensity: 0.1,
      });
      disguiseMesh.position.set(sx, 0.02, sz);
      entitiesGroup.add(disguiseMesh);
    }

    // Warrior floating pixel shield badge
    let shieldBadge = null;
    if (typeKey === "warrior") {
      shieldBadge = new THREE.Mesh(unitQuad, shieldBadgeMat);
      shieldBadge.scale.setScalar(0.68);
      shieldBadge.visible = false;
      entitiesGroup.add(shieldBadge);
    }

    const enemy = {
      id: Math.random().toString(36).slice(2),
      typeKey,
      cfg,
      baked,
      tex,
      standee,
      x: sx,
      z: sz,
      vx: 0,
      vz: 0,
      facingAngle: 0,
      hp: maxHp,
      maxHp,
      radius: cfg.radius,
      hitFlash: 0,
      stunTime: 0,
      frozen: false,
      slowTime: 0,
      slowFactor: 1,
      spawnPop: disguised ? 0 : 0.35,
      animMode: "walk",
      animTimer: Math.random() * 1.5,
      attackAnimTime: 0,
      attackCd: 1.2 + Math.random() * 0.9,
      specialCd: typeKey === "rogue" ? 2.4 + Math.random() * 1.6 : typeKey === "warrior" ? 2.2 + Math.random() * 1.5 : 4.5,
      orbitHitCd: 0,
      // Batch 3 Enemy Differentiation & Telegraphs
      disguised,
      disguiseMesh,
      disguiseSparkTimer: 0.7,
      shieldBadge,
      shieldTimer: 0,
      dashTelegraph: 0,
      dashTime: 0,
      dashVx: 0,
      dashVz: 0,
      meleeWindup: 0,
      bossTelegraph: 0,
      bossPendingAttack: null,
      dead: false,
      deathTimer: 0,
      phase: Math.random() * Math.PI * 2,
    };

    if (!disguised) {
      spawnPixelWave(sx, sz, cfg.boss ? 6.2 : 2.3, cfg.boss ? "crimson" : "violet", 0.44);
    } else {
      spawnPixelWave(sx, sz, 2.4, "gold", 0.45);
    }

    if (cfg.boss) {
      activeBoss = enemy;
      audio.playBossRoar();
      haptics?.play("bossSpawn");
      addShake(0.45, 0.45);
      callbacks.onBanner?.(`BOSS 降临 · ${cfg.name}`, "boss");
    }

    enemies.push(enemy);
    return enemy;
  }

  function spawnXpGem(x, z, value) {
    const tier = value >= 45 ? "large" : value >= 22 ? "medium" : "small";
    const mesh = new THREE.Mesh(unitQuad, gemMats[tier]);
    const scale = tier === "large" ? 0.68 : tier === "medium" ? 0.56 : 0.46;
    mesh.scale.setScalar(scale);
    mesh.position.set(x, 0.36, z);
    entitiesGroup.add(mesh);

    const shadow = new THREE.Mesh(unitQuad, gemShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(scale * 0.95, scale * 0.6, 1);
    shadow.position.set(x, 0.032, z);
    entitiesGroup.add(shadow);

    xpGems.push({ mesh, shadow, x, z, value, magnetized: false, phase: Math.random() * 6.28 });
  }

  function spawnGoldChest(x, z) {
    // Balanced natural antique-gold chest (NO flat radioactive emissive washout!)
    const mesh = assets.cloneProp("chestGold", 1.05, {
      tint: "#c9b38f",
      emissive: "#78350f",
      emissiveIntensity: 0.04,
    });
    mesh.position.set(x, 0.02, z);
    entitiesGroup.add(mesh);
    spawnPixelWave(x, z, 3.0, "gold", 0.55);
    chests.push({ mesh, x, z, phase: Math.random() * 6.28, sparkTimer: 0 });
  }

  function damageEnemy(enemy, rawDmg, knockX = 0, knockZ = 0, style = "normal", opts = {}) {
    if (enemy.dead) return;
    if (enemy.disguised) revealMimic(enemy);

    let isCrit = false;
    if (player.guaranteedCritShots > 0 && !opts.fromThunderstorm) {
      isCrit = true;
      player.guaranteedCritShots--;
    } else {
      isCrit = Math.random() < stats.critChance;
    }

    const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? stats.critMult : 1)));
    enemy.hp -= finalDmg;
    enemy.hitFlash = isCrit ? 0.14 : 0.1;
    enemy.hitCritFlash = isCrit;
    enemy.hitSquash = Math.max(enemy.hitSquash || 0, isCrit ? 1.0 : 0.72);

    const res = 1 - (enemy.cfg.knockbackRes || 0);
    const knockBoost = isCrit ? 1.28 : 1.08;
    enemy.vx += knockX * res * knockBoost;
    enemy.vz += knockZ * res * knockBoost;

    audio.playHit(isCrit);
    haptics?.play(isCrit ? "crit" : "hit");
    spawnDamageNumber(
      enemy.x,
      enemy.cfg.worldHeight * 0.88,
      enemy.z,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? "crit" : style
    );
    const sparkKind = isCrit ? 0 : activeHero.id === "dafeiyu" ? 2 : activeHero.id === "claude" ? 0 : 1;
    const kLen = Math.hypot(knockX, knockZ);
    if (kLen > 0.2) {
      spawnHitSparks(enemy.x, enemy.cfg.worldHeight * 0.5, enemy.z, knockX / kLen, knockZ / kLen, isCrit ? 7 : 4, sparkKind, isCrit ? 1.35 : 1.05);
    } else {
      spawnParticles(enemy.x, enemy.cfg.worldHeight * 0.48, enemy.z, isCrit ? 7 : 3, sparkKind, isCrit ? 1.2 : 0.9);
    }
    if (isCrit) {
      spawnPixelWave(enemy.x, enemy.z, enemy.cfg.boss ? 2.5 : 1.55, activeHero.novaPalette || "gold", 0.2);
      addShake(0.11, 0.08);
      if (hitstopCd <= 0) {
        hitstop = Math.max(hitstop, 0.022);
        hitstopCd = 0.22;
      }
    }

    // Claude exclusive mechanic: consecutive hits charge Solar Gauge -> auto piercing Sun Beam aimed at enemy!
    if (activeHero.id === "claude" && !opts.fromSunBeam && mode === "playing") {
      const chargeGain = style === "normal" ? 8 : 5;
      player.sunCharge = Math.min(100, player.sunCharge + chargeGain);
      if (player.sunCharge >= 100 && fireClaudeSunBeam()) {
        player.sunCharge = 0;
      }
    }

    // Evolution: Thunderstorm (crit procs extra pixel lightning chain!)
    if (isCrit && stats.evoThunderstorm && !opts.fromThunderstorm && player.thunderstormCd <= 0) {
      player.thunderstormCd = 0.22;
      spawnPixelLightningChain(
        enemy.x,
        enemy.cfg.worldHeight * 0.52,
        enemy.z,
        3,
        Math.round(stats.chainDamage * 0.78 + 16),
        { storm: true, excludeId: enemy.id }
      );
    }

    if (enemy.hp <= 0) {
      killEnemy(enemy);
    }
  }

  function killEnemy(enemy) {
    enemy.dead = true;
    enemy.deathTimer = 0.62;
    enemy.animMode = "death";
    enemy.animTimer = 0;
    if (enemy.disguiseMesh) {
      entitiesGroup.remove(enemy.disguiseMesh);
      disposeChestMesh(enemy.disguiseMesh);
      enemy.disguiseMesh = null;
      enemy.disguised = false;
      enemy.standee.root.visible = true;
    }
    if (enemy.shieldBadge) {
      entitiesGroup.remove(enemy.shieldBadge);
      enemy.shieldBadge = null;
    }
    kills++;
    callbacks.onEnemyKill?.(enemy.typeKey);
    audio.playKill();
    haptics?.play(enemy.cfg.boss ? "bossKill" : enemy.cfg.elite ? "eliteKill" : "kill");
    addShake(enemy.cfg.elite ? 0.22 : 0.09, enemy.cfg.elite ? 0.14 : 0.07);
    if (enemy.cfg.elite && hitstopCd <= 0) {
      hitstop = Math.max(hitstop, 0.032);
      hitstopCd = 0.25;
    }
    spawnParticles(enemy.x, enemy.cfg.worldHeight * 0.45, enemy.z, enemy.cfg.boss ? 28 : 9, 5, enemy.cfg.boss ? 1.6 : 1.08);
    spawnParticles(enemy.x, enemy.cfg.worldHeight * 0.55, enemy.z, enemy.cfg.boss ? 18 : 6, activeHero.id === "dafeiyu" ? 2 : activeHero.id === "claude" ? 0 : 1, 1.15);

    if (enemy.cfg.boss) {
      spawnPixelExplosion(enemy.x, enemy.cfg.worldHeight * 0.45, enemy.z, 4.8, false);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        spawnXpGem(enemy.x + Math.cos(a) * 1.4, enemy.z + Math.sin(a) * 1.4, Math.round(enemy.cfg.xp / 6));
      }
      spawnGoldChest(enemy.x, enemy.z);
      addShake(0.6, 0.5);
      hitstop = 0.08;
      if (activeBoss === enemy) activeBoss = null;

      if (enemy.typeKey === "boss_dragon" && !endlessMode) {
        clearTimeout(victoryTimer);
        victoryTimer = setTimeout(() => {
          victoryTimer = null;
          if (mode === "playing") {
            clearInputs();
            mode = "victory";
            audio.playLevelUp();
            haptics?.play("victory");
            callbacks.onVictory?.(getSummary());
          }
        }, 900);
      } else {
        if (endlessMode) endlessBossTimer = 65;
        callbacks.onBanner?.(`击败 ${enemy.cfg.name}！拾取黄金宝箱领取强化！`, "victory");
      }
    } else {
      spawnXpGem(enemy.x, enemy.z, enemy.cfg.xp);
      if (enemy.cfg.dropsChest) {
        spawnGoldChest(enemy.x, enemy.z);
      }
    }
  }

  function resetPlayerIdleEmote(firstDelay = 4.0) {
    player.idleTimer = 0;
    player.emotePlaying = false;
    player.emoteElapsed = 0;
    player.nextEmoteAt = firstDelay;
  }

  function damagePlayer(amount) {
    if (player.hurtInvuln > 0 || player.dashTime > 0 || mode !== "playing") return;
    player.hp = Math.max(0, player.hp - amount);
    player.hurtInvuln = 0.65;
    player.hurtFlash = 0.28;
    resetPlayerIdleEmote(4.0);
    audio.playHurt();
    haptics?.play(player.hp <= 0 ? "death" : "hurt");
    addShake(0.32, 0.22);
    spawnDamageNumber(player.x, 1.8, player.z, `-${amount}`, "hurt");

    if (player.hp <= 0) {
      // Batch 4: Full death animation + themed particle dissolve before Game Over modal!
      clearInputs();
      player.casting = false;
      player.dashTime = 0;
      player.hurtAnimTime = 0;
      player.anim = "death";
      player.frame = 0;
      player.frameTimer = 0;
      player.deathDuration = 1.05;
      player.deathTimer = player.deathDuration;
      player.deathBurstTimer = 0.12;
      mode = "dying";
      spawnPixelWave(player.x, player.z, 3.6, activeHero.novaPalette || "violet", 0.55);
      const pIdx = activeHero.id === "dafeiyu" ? 7 : activeHero.id === "claude" ? 0 : 1;
      spawnParticles(player.x, 0.85, player.z, 16, pIdx, 1.05);
      return;
    }

    // Non-blocking hurt reaction animation (0.30s)
    player.hurtAnimTime = 0.3;
    if (!player.casting) {
      player.anim = "hurt";
      player.frame = 0;
      player.frameTimer = 0;
    }
  }

  function gainXp(amount) {
    xp += amount;
    if (xp >= xpToNext && mode === "playing") {
      xp -= xpToNext;
      level++;
      xpToNext = Math.round(38 * Math.pow(1.22, level - 1));
      audio.playLevelUp();
      haptics?.play("levelup");
      spawnPixelWave(player.x, player.z, 6.2, "gold", 0.55);
      openUpgradeDraft(`升级至 Lv.${level} · 选择强化祝福`, false);
    }
  }

  function openUpgradeDraft(title = `升级至 Lv.${level} · 选择强化祝福`, isChest = false) {
    const choices = rollUpgradeChoices(stats, player, 3, { hero: activeHero, isChest });
    if (choices.length === 0) {
      player.hp = Math.min(stats.maxHp, player.hp + 30);
      return;
    }
    clearInputs();
    mode = "levelup";
    callbacks.onLevelUp?.(choices, title, (choice) => {
      audio.playUI();
      choice.apply(stats, player);
      rebuildOrbitBlades();
      lastT = performance.now();
      mode = "playing";
    });
  }

  function spawnMeteorAt(tx, tz, delay = 0.52) {
    const clamped = resolveArenaCollisions(tx, tz, 0.5);
    const mx = clamped.x;
    const mz = clamped.z;
    const telegraph = new THREE.Mesh(
      unitQuad,
      new THREE.MeshBasicMaterial({
        map: vfx.sealPlayer,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    telegraph.scale.set(stats.meteorRadius * 2, stats.meteorRadius * 2, 1);
    telegraph.rotation.x = -Math.PI / 2;
    telegraph.position.set(mx, 0.06, mz);
    entitiesGroup.add(telegraph);

    const comet = new THREE.Mesh(unitQuad, boltMatGold);
    comet.scale.setScalar(1.35);
    comet.position.set(mx, 14, mz);
    entitiesGroup.add(comet);

    meteors.push({
      telegraph,
      comet,
      tx: mx,
      tz: mz,
      delay,
      elapsed: 0,
      radius: Math.max(2.3, stats.meteorRadius),
      damage: Math.max(68, stats.meteorDamage),
      hostile: false,
    });
  }

  function triggerDash(opts = {}) {
    if (player.dashCd > 0 || player.dashTime > 0 || mode !== "playing") return;
    resetPlayerIdleEmote(4.0);
    const fwdX = -Math.sin(camYaw);
    const fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw);
    const rightZ = -Math.sin(camYaw);
    const { inF, inR } = getMoveInput();
    let vx = fwdX * inF + rightX * inR;
    let vz = fwdZ * inF + rightZ * inR;
    const len = Math.hypot(vx, vz);
    if (len > 0.01) {
      vx /= len;
      vz /= len;
      player.facingAngle = Math.atan2(vx, vz);
    } else {
      vx = Math.sin(player.facingAngle);
      vz = Math.cos(player.facingAngle);
    }

    // Jiqimao Exclusive Mechanic: Perfect Dodge near enemy or enemy orb -> Guaranteed Critical next attacks!
    let triggeredPerfectDodge = false;
    if (activeHero.id === "jiqimao") {
      const nearEnemy = enemies.some(
        (e) => !e.dead && !e.disguised && Math.hypot(e.x - player.x, e.z - player.z) <= e.radius + 3.0
      );
      const nearOrb = enemyProjectiles.some((p) => Math.hypot(p.x - player.x, p.z - player.z) <= 2.8);
      if (nearEnemy || nearOrb) {
        triggeredPerfectDodge = true;
        player.guaranteedCritShots = Math.max(player.guaranteedCritShots, stats.boltCount + 1);
        player.perfectDodgeFlash = 0.55;
        hitstop = 0.028;
        hitstopCd = 0.25;
        audio.playSparkle();
        haptics?.play("perfectDodge", { skipFirstOnIOS: Boolean(opts?.fromDirectTouch) });
        spawnPixelWave(player.x, player.z, 4.4, "gold", 0.42);
        spawnParticles(player.x, 0.9, player.z, 14, 0, 1.3);
        spawnDamageNumber(player.x, 2.2, player.z, "极限闪避·必暴!", "crit");
      }
    }

    player.dashTime = 0.22;
    player.dashCd = stats.dashCooldown;
    player.dashVx = vx * stats.moveSpeed * 2.75;
    player.dashVz = vz * stats.moveSpeed * 2.75;
    player.afterimageTimer = 0;
    audio.playDash();
    if (!triggeredPerfectDodge) {
      haptics?.play("dash", { skipFirstOnIOS: Boolean(opts?.fromDirectTouch) });
    }
    spawnParticles(player.x, 0.5, player.z, 7, 5, 0.9);
    spawnParticles(player.x, 0.7, player.z, 5, activeHero.id === "claude" ? 0 : 2, 1.1);

    // Hero-themed Dash Mine (Batch 2: follows active hero theme color instead of always violet!)
    if (stats.dashMineDamage > 0) {
      const pair = boltMatsByStyle[activeHero.boltStyle] || boltMatsByStyle.starlight;
      const m = new THREE.Mesh(unitQuad, pair[0]);
      m.scale.setScalar(0.88);
      m.position.set(player.x, 0.5, player.z);
      entitiesGroup.add(m);
      mines.push({
        mesh: m,
        x: player.x,
        z: player.z,
        fuse: 0.65,
        damage: stats.dashMineDamage,
        palette: activeHero.minePalette || activeHero.novaPalette || "violet",
        particleIdx: activeHero.id === "dafeiyu" ? 2 : activeHero.id === "claude" ? 0 : 1,
      });
    }

    // Evolution: Meteor Step (summon 2 meteors at dash landing destination!)
    if (stats.evoMeteorStep) {
      const landX = player.x + player.dashVx * 0.22;
      const landZ = player.z + player.dashVz * 0.22;
      spawnMeteorAt(landX + (Math.random() - 0.5) * 1.6, landZ + (Math.random() - 0.5) * 1.6, 0.42);
      spawnMeteorAt(landX + (Math.random() - 0.5) * 2.4, landZ + (Math.random() - 0.5) * 2.4, 0.56);
    }
  }

  function executeNovaBlast(knockMult = 8.5, opts = {}) {
    audio.playNova();
    haptics?.play("nova", { skipFirstOnIOS: Boolean(opts?.fromDirectTouch) });
    addShake(0.32, 0.22);
    spawnPixelWave(player.x, player.z, stats.novaRadius * 2.05, activeHero.novaPalette || "gold", 0.54);
    spawnPixelWave(player.x, player.z, stats.novaRadius * 1.45, activeHero.novaSecondary || "violet", 0.42);
    spawnParticles(player.x, 0.95, player.z, 18, activeHero.id === "dafeiyu" ? 7 : null, 1.35);

    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - player.x;
      const dz = e.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d <= stats.novaRadius + e.radius) {
        const inv = d > 0.01 ? 1 / d : 1;
        damageEnemy(e, stats.novaDamage, dx * inv * knockMult, dz * inv * knockMult, "magic");
      }
    }

    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      const p = enemyProjectiles[i];
      if (Math.hypot(p.x - player.x, p.z - player.z) <= stats.novaRadius + 1.0) {
        entitiesGroup.remove(p.mesh);
        enemyProjectiles.splice(i, 1);
      }
    }

    for (let i = 0; i < stats.novaShards; i++) {
      const a = (i / stats.novaShards) * Math.PI * 2 + player.facingAngle;
      spawnPlayerBolt(player.x, player.z, Math.sin(a), Math.cos(a), Math.round(stats.boltDamage * 0.9), 2, i % 2 === 0);
    }
  }

  function triggerNova(opts = {}) {
    if (player.novaCd > 0 || mode !== "playing") return;
    resetPlayerIdleEmote(4.0);
    player.novaCd = stats.novaCooldown;
    player.casting = true;
    player.castTime = 0;
    player.anim = "star_cast";
    player.frame = 0;

    // Dafeiyu Exclusive Mechanic: Stage 1 Vortex Pull (0.26s) -> Stage 2 Ocean Knockback Blast!
    if (activeHero.id === "dafeiyu") {
      player.dafeiyuVortexTime = 0.26;
      player.dafeiyuVortexPendingBlast = true;
      audio.playDash();
      haptics?.play("vortex", { skipFirstOnIOS: Boolean(opts?.fromDirectTouch) });
      spawnPixelWave(player.x, player.z, (stats.novaRadius + 1.8) * 1.8, "ocean", 0.34);
      spawnParticles(player.x, 0.75, player.z, 12, 7, 0.9);
      spawnDamageNumber(player.x, 2.0, player.z, "鲸歌聚流!", "magic");
      return;
    }

    executeNovaBlast(8.5, opts);
  }

  function fireClaudeSunBeam() {
    const living = enemies.filter((e) => !e.dead && !e.disguised);
    if (living.length === 0) return false;

    // Aim straight from Claude's side toward the nearest active monster!
    let best = living[0];
    let bestD = Infinity;
    for (const e of living) {
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    const angle = Math.atan2(best.x - player.x, best.z - player.z);
    player.facingAngle = angle;

    const startOff = 0.65;
    const beamLen = 17.5;
    const beamHalfW = 1.45;
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const beamDmg = Math.round(stats.boltDamage * 3.4 + 46);
    const muzzleX = player.x + dirX * startOff;
    const muzzleZ = player.z + dirZ * startOff;

    audio.playSunBeam();
    haptics?.play("sunbeam");
    addShake(0.36, 0.24);
    spawnDamageNumber(player.x, 2.25, player.z, "破晓贯光!", "crit");
    spawnPixelWave(muzzleX, muzzleZ, 2.6, "sunburst", 0.32);
    spawnParticles(muzzleX, 0.78, muzzleZ, 10, 0, 1.15);

    // Animated 4-frame crisp pixel solar beam strip starting right beside Claude -> straight through monster!
    const src = vfx.sunBeam;
    const mat = makeSpriteSliceMaterial(src.texture, {
      repeatX: 1 / src.frames,
      repeatY: 1,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(unitQuad, mat);
    mesh.scale.set(beamLen, 2.35, 1);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.atan2(-dirZ, dirX);
    mesh.position.set(muzzleX + dirX * (beamLen * 0.5), 0.76, muzzleZ + dirZ * (beamLen * 0.5));
    entitiesGroup.add(mesh);
    sunBeams.push({ mesh, mat, frames: src.frames, life: 0, dur: 0.34 });

    // Pierce ALL enemies along the corridor from Claude's side outward (bypasses Warrior shield!)
    for (const e of enemies) {
      if (e.dead || e.disguised) continue;
      const rx = e.x - player.x;
      const rz = e.z - player.z;
      const proj = rx * dirX + rz * dirZ;
      if (proj < 0 || proj > startOff + beamLen + e.radius) continue;
      const perp = Math.abs(rx * -dirZ + rz * dirX);
      if (perp <= beamHalfW + e.radius) {
        damageEnemy(e, beamDmg, dirX * 5.2, dirZ * 5.2, "crit", { fromSunBeam: true });
        spawnParticles(e.x, e.cfg.worldHeight * 0.55, e.z, 6, 0, 1.25);
      }
    }
    return true;
  }

  function spawnPlayerBolt(x, z, dx, dz, damage, pierce = 1, gold = true) {
    const pair = boltMatsByStyle[activeHero.boltStyle] || boltMatsByStyle.starlight;
    const mesh = new THREE.Mesh(unitQuad, gold ? pair[0] : pair[1]);
    mesh.scale.setScalar(0.68);
    mesh.position.set(x, 0.95, z);
    entitiesGroup.add(mesh);
    projectiles.push({
      mesh,
      x,
      z,
      vx: dx * 15.5,
      vz: dz * 15.5,
      damage,
      pierce,
      hitIds: new Set(),
      life: 1.5,
      trailTimer: 0.04,
      gold,
    });
  }

  function fireAutoBolts() {
    const living = enemies.filter((e) => !e.dead && !e.disguised);
    if (living.length === 0) return;

    const sorted = living
      .map((e) => ({ e, d: Math.hypot(e.x - player.x, e.z - player.z) }))
      .filter((x) => x.d <= 15.5)
      .sort((a, b) => a.d - b.d);
    if (sorted.length === 0) return;

    audio.playShoot(activeHero.boltStyle);
    for (let i = 0; i < stats.boltCount; i++) {
      const target = sorted[i % sorted.length].e;
      const baseAngle = Math.atan2(target.x - player.x, target.z - player.z);
      const spread = stats.boltCount > 1 ? ((i - (stats.boltCount - 1) / 2) * 0.14) : 0;
      const a = baseAngle + (i >= sorted.length ? spread : 0);
      spawnPlayerBolt(player.x, player.z, Math.sin(a), Math.cos(a), stats.boltDamage, stats.boltPierce, i % 2 === 0);
    }
  }

  function triggerMeteors() {
    const living = enemies.filter((e) => !e.dead && !e.disguised);
    if (living.length === 0) return;

    for (let i = 0; i < stats.meteorCount; i++) {
      const t = living[Math.floor(Math.random() * living.length)];
      spawnMeteorAt(t.x + (Math.random() - 0.5) * 1.4, t.z + (Math.random() - 0.5) * 1.4, 0.52);
    }
  }

  function triggerBossMeteorStrike(tx, tz) {
    const rad = 2.5;
    const telegraph = new THREE.Mesh(
      unitQuad,
      new THREE.MeshBasicMaterial({
        map: vfx.sealBoss,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    telegraph.scale.set(rad * 2, rad * 2, 1);
    telegraph.rotation.x = -Math.PI / 2;
    telegraph.position.set(tx, 0.06, tz);
    entitiesGroup.add(telegraph);

    const comet = new THREE.Mesh(unitQuad, enemyOrbMat);
    comet.scale.setScalar(1.55);
    comet.position.set(tx, 14, tz);
    entitiesGroup.add(comet);

    meteors.push({
      telegraph,
      comet,
      tx,
      tz,
      delay: 1.15,
      elapsed: 0,
      radius: rad,
      damage: 24,
      hostile: true,
    });
  }

  // Batch 2 & 3: Crisp Pixel-Art Segmented Chain Lightning (ZERO smooth vector lines!)
  function spawnPixelLightningChain(startX, startY, startZ, bounces, damage, { storm = false, excludeId = null } = {}) {
    const living = enemies.filter((e) => !e.dead && !e.disguised);
    if (living.length === 0) return;

    let currentPos = new THREE.Vector3(startX, startY, startZ);
    const hitSet = new Set();
    if (excludeId) hitSet.add(excludeId);
    const segments = [];

    for (let b = 0; b < bounces; b++) {
      let best = null;
      let bestD = 9.8;
      for (const e of living) {
        if (hitSet.has(e.id)) continue;
        const d = Math.hypot(e.x - currentPos.x, e.z - currentPos.z);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      if (!best) break;
      hitSet.add(best.id);
      const nextPos = new THREE.Vector3(best.x, best.cfg.worldHeight * 0.5, best.z);
      segments.push([currentPos.clone(), nextPos.clone()]);

      damageEnemy(best, damage, 0, 0, "magic", { fromThunderstorm: storm });
      // Pixel electric hit sparks!
      spawnParticles(best.x, best.cfg.worldHeight * 0.55, best.z, storm ? 7 : 5, 6, 1.05);
      best.stunTime = Math.max(best.stunTime, storm ? 0.16 : 0.24);
      currentPos = nextPos;
    }

    if (segments.length > 0) {
      audio.playLightning();
      const src = storm ? vfx.lightningStorm : vfx.lightningArc;
      const strips = [];
      for (const [pA, pB] of segments) {
        const diff = pB.clone().sub(pA);
        const dist = Math.max(0.4, diff.length());
        const mid = pA.clone().add(pB).multiplyScalar(0.5);
        const mat = makeSpriteSliceMaterial(src.texture, {
          repeatX: 1 / src.frames,
          repeatY: 1,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(unitQuad, mat);
        mesh.scale.set(dist, storm ? 0.92 : 0.78, 1);
        mesh.position.copy(mid);
        // Align horizontal plane strip between pA and pB + slightly tilted toward camera for crisp visibility
        const yaw = Math.atan2(diff.x, diff.z);
        mesh.rotation.order = "YXZ";
        mesh.rotation.y = yaw + Math.PI / 2;
        mesh.rotation.x = -0.52;
        entitiesGroup.add(mesh);
        strips.push({ mesh, mat });
      }
      lightningBolts.push({
        strips,
        frames: src.frames,
        frameOffset: Math.floor(Math.random() * src.frames),
        life: 0,
        dur: 0.26,
      });
    }
  }

  function triggerChainLightning() {
    spawnPixelLightningChain(player.x, 1.05, player.z, stats.chainBounces, stats.chainDamage, { storm: false });
  }

  function spawnEnemyOrb(x, y, z, dx, dz, speed = 6.8, damage = 14) {
    const mesh = new THREE.Mesh(unitQuad, enemyOrbMat);
    mesh.scale.setScalar(0.75);
    mesh.position.set(x, y, z);
    entitiesGroup.add(mesh);
    enemyProjectiles.push({ mesh, x, z, vx: dx * speed, vz: dz * speed, damage, life: 3.4 });
  }

  function spawnAfterimage() {
    // Share ALREADY-UPLOADED GPU spriteTex with UV uniform slice -> 0 MB upload, 0ms Shift stutter!
    const mat = makeSpriteSliceMaterial(spriteTex, {
      offsetX: spriteTex.offset.x,
      offsetY: spriteTex.offset.y,
      repeatX: spriteTex.repeat.x,
      repeatY: spriteTex.repeat.y,
      color: activeHero.dashTint || activeHero.themeColor || "#c084fc",
      opacity: 0.56,
      alphaTest: 0.15,
    });
    const m = new THREE.Mesh(unitQuad, mat);
    m.scale.set(charScale * activeScaleRatio, charScale * activeScaleRatio, 1);
    m.position.set(player.x, playerStandee.displayMesh.position.y, player.z);
    m.rotation.copy(playerStandee.displayMesh.rotation);
    entitiesGroup.add(m);
    afterimages.push({ mesh: m, mat, life: 0, dur: 0.26 });
  }

  // Batch 3 (~5-min Run Pacing) + Batch 2 (Fixed Periodic Endless Boss Respawn)
  function updateWaveDirector(dt) {
    let newWave = 1;
    if (runTime < 45) newWave = 1;
    else if (runTime < 90) newWave = 2;
    else if (runTime < 135) newWave = 3;
    else if (runTime < 180) newWave = 4;
    else if (runTime < 225) newWave = 5;
    else if (runTime < 270) newWave = 6;
    else newWave = 7 + Math.floor((runTime - 270) / 55);

    if (newWave !== wave) {
      wave = newWave;
      callbacks.onBanner?.(`第 ${wave} 波来袭！`, "wave");
    }

    // 1.5–3 min: Mini-Boss Lich at 95s, brief Monster Surge at 135s, Breather Window at 156s
    if (runTime >= 95 && !lichSpawned) {
      lichSpawned = true;
      spawnEnemy("miniboss_lich", { x: 0, z: -13.5 });
    }
    if (runTime >= 135 && !surgeTriggered) {
      surgeTriggered = true;
      callbacks.onBanner?.("暗影怪潮来袭！保持走位！", "boss");
      for (let k = 0; k < 6; k++) {
        spawnEnemy(k % 2 === 0 ? "rogue" : "minion");
      }
    }
    if (runTime >= 156 && !breatherTriggered) {
      breatherTriggered = true;
      callbacks.onBanner?.("怪潮退散 · 短暂喘息整备期！", "wave");
    }

    // 4.5–5 min: Final Boss Starlight Dragon at 270s (prune excess distant trash first!)
    if (runTime >= 270 && !dragonSpawned) {
      dragonSpawned = true;
      const livingTrash = enemies.filter((e) => !e.dead && !e.cfg.boss && !e.disguised);
      if (livingTrash.length > 12) {
        livingTrash
          .sort((a, b) => Math.hypot(b.x - player.x, b.z - player.z) - Math.hypot(a.x - player.x, a.z - player.z))
          .slice(0, livingTrash.length - 10)
          .forEach((e) => {
            e.hp = 0;
            killEnemy(e);
          });
      }
      spawnEnemy("boss_dragon", { x: 0, z: -14.2 });
    }

    // Batch 2 Fix: Periodic Boss spawning in Endless Mode (every 65s when no boss active, NEVER instant respawn!)
    if (endlessMode && !activeBoss) {
      endlessBossTimer -= dt;
      if (endlessBossTimer <= 0) {
        endlessBossTimer = 65;
        const nextBossKey = endlessBossCount % 2 === 0 ? "miniboss_lich" : "boss_dragon";
        endlessBossCount++;
        spawnEnemy(nextBossKey, { x: 0, z: -14.0 });
      }
    }

    mimicTimer -= dt;
    if (mimicTimer <= 0 && runTime >= 52) {
      mimicTimer = 54;
      spawnEnemy("mimic");
    }

    const inSurge = runTime >= 135 && runTime < 155;
    const inBreather = runTime >= 156 && runTime < 174;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      let interval = Math.max(0.62, 1.75 - wave * 0.16);
      if (inSurge) interval *= 0.62;
      if (inBreather) interval *= 1.85;
      if (activeBoss) interval *= 1.35;
      spawnTimer = interval;

      const batchSize = inBreather ? 1 : inSurge ? 3 : wave >= 5 ? 3 : wave >= 2 ? 2 : 1;
      for (let i = 0; i < batchSize; i++) {
        const r = Math.random();
        let type = "minion";
        if (wave === 1) {
          type = r < 0.74 ? "minion" : "rogue";
        } else if (wave === 2) {
          type = r < 0.45 ? "minion" : r < 0.78 ? "rogue" : "warrior";
        } else if (wave === 3 || wave === 4) {
          type = r < 0.34 ? "minion" : r < 0.6 ? "rogue" : r < 0.82 ? "warrior" : "mage";
        } else {
          type = r < 0.24 ? "minion" : r < 0.5 ? "rogue" : r < 0.74 ? "warrior" : "mage";
        }
        spawnEnemy(type);
      }
    }
  }

  function applyPlayerUV(animName, dir, frameIdx) {
    const resolved = sheet.resolveAnim(animName, dir);
    const f = frameIdx % Math.max(1, resolved.frameCount);
    playerStandee.setFrame(resolved.row, resolved.startCol + f);
  }

  function disposeChestMesh(mesh) {
    if (!mesh) return;
    mesh.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
  }

  function clearEntities() {
    clearTimeout(victoryTimer);
    victoryTimer = null;
    for (const e of enemies) {
      e.standee.dispose();
      e.tex.dispose();
      if (e.disguiseMesh) disposeChestMesh(e.disguiseMesh);
    }
    for (const w of pixelWaves) {
      w.mat.dispose();
    }
    for (const ex of pixelExplosions) {
      ex.mat.dispose();
    }
    for (const m of meteors) {
      m.telegraph.material.dispose();
    }
    for (const lb of lightningBolts) {
      for (const s of lb.strips) {
        s.mat.dispose();
      }
    }
    for (const sb of sunBeams) {
      sb.mat.dispose();
    }
    for (const tl of telegraphLines) {
      tl.mat.dispose();
    }
    for (const ai of afterimages) {
      ai.mat.dispose();
    }
    for (const c of chests) {
      disposeChestMesh(c.mesh);
    }
    while (entitiesGroup.children.length > 0) {
      entitiesGroup.remove(entitiesGroup.children[0]);
    }
    if (dmgLayer) dmgLayer.innerHTML = "";
    enemies.length = 0;
    projectiles.length = 0;
    enemyProjectiles.length = 0;
    xpGems.length = 0;
    chests.length = 0;
    particles.length = 0;
    pixelWaves.length = 0;
    pixelExplosions.length = 0;
    meteors.length = 0;
    lightningBolts.length = 0;
    sunBeams.length = 0;
    telegraphLines.length = 0;
    afterimages.length = 0;
    mines.length = 0;
    activeBoss = null;
  }

  function startNewRun(heroId = null) {
    audio.unlock?.();
    if (heroId) setCharacter(heroId);
    clearInputs();
    clearEntities();
    stats = createInitialStats();
    activeHero.applyInitialBonus?.(stats);
    runTime = 0;
    wave = 1;
    kills = 0;
    level = 1;
    xp = 0;
    xpToNext = 38;
    endlessMode = false;
    spawnTimer = 0.55;
    mimicTimer = 52;
    lichSpawned = false;
    surgeTriggered = false;
    breatherTriggered = false;
    dragonSpawned = false;
    endlessBossTimer = 65;
    endlessBossCount = 0;
    shakeTime = 0;
    shakeMag = 0;

    Object.assign(player, {
      x: 0,
      z: 2.5,
      hp: stats.maxHp,
      facingAngle: 0,
      dir: "south",
      anim: "idle",
      frame: 0,
      frameTimer: 0,
      stridePhase: 0,
      idleTimer: 0,
      emotePlaying: false,
      emoteElapsed: 0,
      nextEmoteAt: 4.0,
      moveRunTimer: 0,
      hurtInvuln: 0,
      hurtFlash: 0,
      hurtAnimTime: 0,
      deathTimer: 0,
      dashCd: 0,
      dashTime: 0,
      novaCd: 0,
      casting: false,
      castTime: 0,
      boltTimer: 0.35,
      meteorTimer: 2.2,
      chainTimer: 1.6,
      auraTimer: 0.3,
      orbitAngle: 0,
      guaranteedCritShots: 0,
      perfectDodgeFlash: 0,
      sunCharge: 0,
      thunderstormCd: 0,
      dafeiyuVortexTime: 0,
      dafeiyuVortexPendingBlast: false,
    });
    playerStandee.displayMat.opacity = 1;
    playerStandee.setShadowOpacity(1);
    camYaw = 0;
    targetCamYaw = 0;
    rebuildOrbitBlades();

    mode = "playing";
    audio.init().then(() => audio.startBgm("bgmCombat"));
    callbacks.onBanner?.(`第 1 波 · 「${activeHero.name}」守护星光圣殿！`, "wave");

    spawnEnemy("minion", { x: -6.8, z: -5.5 });
    spawnEnemy("minion", { x: 6.8, z: -5.5 });
    spawnEnemy("rogue", { x: 0, z: -8.5 });
  }

  function returnToTitle() {
    clearInputs();
    clearEntities();
    frostRing.material.opacity = 0;
    Object.assign(player, {
      x: 0,
      z: 0,
      facingAngle: 0,
      dir: "south",
      anim: "idle",
      frame: 0,
      idleTimer: 0,
      emotePlaying: false,
      emoteElapsed: 0,
      nextEmoteAt: 6.0,
      casting: false,
      hurtFlash: 0,
      hurtAnimTime: 0,
      deathTimer: 0,
      dashTime: 0,
      guaranteedCritShots: 0,
      sunCharge: 0,
      dafeiyuVortexTime: 0,
      dafeiyuVortexPendingBlast: false,
    });
    playerStandee.displayMat.opacity = 1;
    playerStandee.setShadowOpacity(1);
    mode = "title";
  }

  function enterEndless() {
    endlessMode = true;
    dragonSpawned = true;
    endlessBossTimer = 65;
    mode = "playing";
    callbacks.onBanner?.("无尽星域模式已开启！首领将周期性降临！", "elite");
  }

  function getSummary() {
    const mins = Math.floor(runTime / 60);
    const secs = Math.floor(runTime % 60);
    return {
      heroId: activeHero.id,
      heroName: activeHero.name,
      runTimeSec: Math.floor(runTime),
      timeStr: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
      wave,
      level,
      kills,
      stats: { ...stats },
    };
  }

  function resize() {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  applyQualityMode(qualityMode);

  let rafId = 0;
  let lastT = performance.now();
  let hudAccum = 0;
  let externalSuspended = false;
  let hiddenSuspended = false;

  function syncLoopSuspension() {
    const shouldSuspend = externalSuspended || hiddenSuspended;
    if (shouldSuspend) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      clearInputs();
      if (mode === "playing") {
        mode = "paused";
        callbacks.onAutoPause?.();
      }
      hiddenSuspended = true;
      syncLoopSuspension();
    } else {
      hiddenSuspended = false;
      syncLoopSuspension();
    }
  }
  document.addEventListener("visibilitychange", onVisibilityChange);

  function tick(now) {
    if (externalSuspended || hiddenSuspended) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    const frameMs = Math.max(1, now - lastT);
    const rawDt = Math.max(0, Math.min(0.05, frameMs / 1000));
    lastT = now;
    const t = now * 0.001;

    // Track real frame rate & auto-stabilize toward locked 60 FPS on heavier devices!
    if (frameMs < 250) {
      const instFps = Math.min(120, 1000 / frameMs);
      smoothedFps = smoothedFps * 0.9 + instFps * 0.1;
      if (mode === "playing" && qualityMode === "high" && !adaptiveEcoBloom) {
        if (smoothedFps < 50) {
          lowFpsAccum += rawDt;
          if (lowFpsAccum >= 1.6) {
            adaptiveEcoBloom = true;
            const cappedPr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5);
            renderer.setPixelRatio(cappedPr);
            composer.setPixelRatio(cappedPr);
            resize();
          }
        } else {
          lowFpsAccum = Math.max(0, lowFpsAccum - rawDt * 0.5);
        }
      }
    }

    if (mode === "title") {
      arena.updateArena(rawDt, t);
      camYaw = Math.sin(t * 0.22) * 0.45;
      player.dir = angleToDir8(player.facingAngle - camYaw);
      player.idleTimer += rawDt;
      // Showcase adorable 16-frame idle_emote ONCE calmly (~2.0s) every ~8s!
      const hasEmote = Boolean(sheet.animations.idle_emote);
      const emoteInfo = hasEmote ? sheet.resolveAnim("idle_emote", player.dir) : null;
      const emoteDur = 2.0;
      const emoteFps = emoteInfo ? Math.max(1, emoteInfo.frameCount) / emoteDur : 8;
      const idleRestDur = 6.0;
      const cycleDur = idleRestDur + (hasEmote ? emoteDur : 0);
      const phaseT = hasEmote && cycleDur > 0 ? player.idleTimer % cycleDur : 0;
      const showEmote = hasEmote && phaseT >= idleRestDur;
      const titleAnim = showEmote ? "idle_emote" : "idle";
      if (player.anim !== titleAnim) {
        player.anim = titleAnim;
        player.frame = 0;
        player.frameTimer = 0;
      }
      if (showEmote && emoteInfo) {
        const localT = phaseT - idleRestDur;
        player.frame = Math.min(emoteInfo.frameCount - 1, Math.floor(localT * emoteFps));
      } else {
        const idleInfo = sheet.resolveAnim("idle", player.dir);
        const titleFps = Math.max(5.5, idleInfo.frameCount / 1.5);
        player.frameTimer += rawDt;
        if (player.frameTimer >= 1 / titleFps) {
          player.frameTimer -= 1 / titleFps;
          player.frame++;
        }
      }
      applyPlayerUV(titleAnim, player.dir, player.frame);
      playerStandee.root.position.set(0, 0, 0);
      playerStandee.faceCamera(camYaw, 0);
      playerAuraLight.position.set(0, 3.1, 0);
      heroAuraRing.position.set(0, 0.038, 0);
      heroAuraRing.rotation.z = t * 0.55;
      heroAuraRing.material.opacity = 0.68 + Math.sin(t * 3.2) * 0.1;
      camera.position.set(Math.sin(camYaw) * 10.5, 6.2, Math.cos(camYaw) * 10.5);
      camera.lookAt(0, 0.9, -1.2);
      renderScene();
      return;
    }

    // Batch 4: Complete Death Animation (0.8-1.2s) + themed particle dissolve before Game Over modal!
    if (mode === "dying") {
      const dt = rawDt;
      arena.updateArena(dt, t);
      player.deathTimer -= dt;
      const prog = Math.min(1, 1 - player.deathTimer / Math.max(0.1, player.deathDuration));
      const resolved = sheet.resolveAnim("death", player.dir);
      const frameIdx = Math.min(resolved.frameCount - 1, Math.floor(prog * resolved.frameCount));
      playerStandee.setFrame(resolved.row, resolved.startCol + frameIdx);
      playerStandee.displayMat.color.set("#ffffff");
      playerStandee.displayMat.emissiveIntensity = 0.3 + Math.sin(prog * Math.PI) * 0.35;
      playerStandee.setShadowOpacity(Math.max(0, 1 - prog * 1.15));
      playerStandee.root.position.set(player.x, 0, player.z);
      playerStandee.faceCamera(camYaw, 0);

      player.deathBurstTimer -= dt;
      if (player.deathBurstTimer <= 0 && prog > 0.35) {
        player.deathBurstTimer = 0.14;
        const pIdx = activeHero.id === "dafeiyu" ? 7 : activeHero.id === "claude" ? 0 : 1;
        spawnParticles(player.x + (Math.random() - 0.5) * 0.8, 0.45, player.z + (Math.random() - 0.5) * 0.8, 5, pIdx, 0.9);
      }

      // Keep particles & waves animating smoothly during death dissolve!
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          entitiesGroup.remove(p.mesh);
          particles.splice(i, 1);
          continue;
        }
        p.vy -= 2.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        p.mesh.quaternion.copy(camera.quaternion);
        p.mesh.scale.setScalar(p.baseScale * Math.max(0.15, 1 - p.life / p.maxLife));
      }
      for (let i = pixelWaves.length - 1; i >= 0; i--) {
        const w = pixelWaves[i];
        w.life += dt;
        const wp = w.life / w.dur;
        if (wp >= 1) {
          entitiesGroup.remove(w.mesh);
          w.mat.dispose();
          pixelWaves.splice(i, 1);
          continue;
        }
        w.mat.uniforms.uOffset.value.set(Math.min(w.frames - 1, Math.floor(wp * w.frames)) / w.frames, 0);
      }

      renderScene();
      if (player.deathTimer <= 0) {
        mode = "gameover";
        callbacks.onGameOver?.(getSummary());
      }
      return;
    }

    if (mode !== "playing") {
      renderScene();
      return;
    }

    if (hitstop > 0) {
      hitstop -= rawDt;
      renderScene();
      return;
    }

    const dt = rawDt;
    if (hitstopCd > 0) hitstopCd = Math.max(0, hitstopCd - dt);
    runTime += dt;
    arena.updateArena(dt, t);
    updateWaveDirector(dt);

    if (keys.has("KeyQ")) targetCamYaw -= 1.95 * dt;
    if (keys.has("KeyE")) targetCamYaw += 1.95 * dt;
    camYaw += (targetCamYaw - camYaw) * Math.min(1, dt * 10);

    player.hurtInvuln = Math.max(0, player.hurtInvuln - dt);
    player.hurtFlash = Math.max(0, player.hurtFlash - dt);
    player.hurtAnimTime = Math.max(0, player.hurtAnimTime - dt);
    player.dashCd = Math.max(0, player.dashCd - dt);
    player.novaCd = Math.max(0, player.novaCd - dt);
    player.perfectDodgeFlash = Math.max(0, player.perfectDodgeFlash - dt);
    player.thunderstormCd = Math.max(0, player.thunderstormCd - dt);

    // Dafeiyu Exclusive Mechanic: Stage 1 Vortex Pull -> Stage 2 Knockback Blast!
    if (player.dafeiyuVortexTime > 0) {
      player.dafeiyuVortexTime -= dt;
      const pullRad = stats.novaRadius + 2.4;
      for (const e of enemies) {
        if (e.dead || e.cfg.boss || e.disguised) continue;
        const dx = player.x - e.x;
        const dz = player.z - e.z;
        const d = Math.hypot(dx, dz);
        if (d > 1.55 && d <= pullRad) {
          const pull = 12.5 * dt;
          const next = resolveArenaCollisions(e.x + (dx / d) * pull, e.z + (dz / d) * pull, e.radius);
          e.x = next.x;
          e.z = next.z;
        }
      }
      if (player.dafeiyuVortexTime <= 0 && player.dafeiyuVortexPendingBlast) {
        player.dafeiyuVortexPendingBlast = false;
        executeNovaBlast(10.0);
      }
    }

    const fwdX = -Math.sin(camYaw);
    const fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw);
    const rightZ = -Math.sin(camYaw);

    const { inF, inR } = getMoveInput();
    let mx = fwdX * inF + rightX * inR;
    let mz = fwdZ * inF + rightZ * inR;
    const moving = mx !== 0 || mz !== 0;

    if (player.dashTime > 0) {
      player.dashTime -= dt;
      resetPlayerIdleEmote(4.0);
      const moved = resolveArenaCollisions(
        player.x + player.dashVx * dt,
        player.z + player.dashVz * dt,
        0.55
      );
      player.x = moved.x;
      player.z = moved.z;
      player.afterimageTimer -= dt;
      if (player.afterimageTimer <= 0) {
        player.afterimageTimer = 0.048;
        spawnAfterimage();
      }
    } else if (moving) {
      resetPlayerIdleEmote(4.0);
      player.moveRunTimer += dt;
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      player.facingAngle = Math.atan2(mx, mz);
      const speedMult = player.casting ? 0.55 : 1.0;
      const moved = resolveArenaCollisions(
        player.x + mx * stats.moveSpeed * speedMult * dt,
        player.z + mz * stats.moveSpeed * speedMult * dt,
        0.55
      );
      player.x = moved.x;
      player.z = moved.z;
    } else {
      player.moveRunTimer = 0;
      if (!player.casting && player.hurtAnimTime <= 0) {
        player.idleTimer += dt;
      }
    }

    if (activeHero.id === "claude" && player.sunCharge >= 100 && fireClaudeSunBeam()) {
      player.sunCharge = 0;
    }

    // Batch 4: Complete 7-Action × 8-Direction Player Animation State Machine!
    player.dir = angleToDir8(player.facingAngle - camYaw);
    if (player.casting) {
      player.castTime += dt;
      const resolvedCast = sheet.resolveAnim("star_cast", player.dir);
      const castDur = 0.62;
      const f = Math.floor((player.castTime / castDur) * resolvedCast.frameCount);
      if (f >= resolvedCast.frameCount) {
        player.casting = false;
        player.anim = moving ? "walking" : "idle";
        player.frame = 0;
      } else {
        player.anim = "star_cast";
        player.frame = f;
      }
    } else if (player.hurtAnimTime > 0 && sheet.animations.hurt) {
      // Non-blocking hurt reaction animation (0.30s)
      const resolvedHurt = sheet.resolveAnim("hurt", player.dir);
      const hurtProg = Math.min(0.99, 1 - player.hurtAnimTime / 0.3);
      player.anim = "hurt";
      player.frame = Math.floor(hurtProg * resolvedHurt.frameCount);
    } else {
      let nextAnim = "idle";
      if (player.dashTime > 0) {
        nextAnim = "running";
      } else if (moving) {
        // Smooth phase-locked transition from calm walking into crisp 16-frame athletic running!
        const sprintActive = stats.moveSpeed >= 5.6 || player.moveRunTimer >= 0.36;
        nextAnim = sprintActive ? "running" : "walking";
      } else if (sheet.animations.idle_emote) {
        // Natural non-repetitive 16-frame emote cadence: wait 4s -> play ONE smooth emote (~2.0s) -> rest 7.5s in calm idle!
        const emoteInfo = sheet.resolveAnim("idle_emote", player.dir);
        const emoteDur = 2.0;
        const emoteFps = Math.max(1, emoteInfo.frameCount) / emoteDur;
        if (!player.emotePlaying && player.idleTimer >= player.nextEmoteAt) {
          player.emotePlaying = true;
          player.emoteElapsed = 0;
        }
        if (player.emotePlaying) {
          player.emoteElapsed += dt;
          if (player.emoteElapsed >= emoteDur) {
            player.emotePlaying = false;
            player.emoteElapsed = 0;
            player.nextEmoteAt = player.idleTimer + 7.5;
            nextAnim = "idle";
          } else {
            nextAnim = "idle_emote";
            player.anim = "idle_emote";
            player.frame = Math.min(emoteInfo.frameCount - 1, Math.floor(player.emoteElapsed * emoteFps));
          }
        }
      }

      if (nextAnim === "walking" || nextAnim === "running") {
        // Phase-locked 16-frame stride cycle (21-26+ sprite fps inside 60 FPS engine!):
        const wasMovingAnim = player.anim === "walking" || player.anim === "running";
        if (!wasMovingAnim) {
          player.stridePhase = 0;
        }
        player.anim = nextAnim;
        const resolvedMove = sheet.resolveAnim(nextAnim, player.dir);
        const speedScale = Math.max(0.85, stats.moveSpeed / 5.2);
        const cyclesPerSec =
          player.dashTime > 0 ? 2.15 : nextAnim === "running" ? 1.65 * speedScale : 1.32 * speedScale;
        player.stridePhase = (player.stridePhase + dt * cyclesPerSec) % 1;
        player.frame = Math.min(resolvedMove.frameCount - 1, Math.floor(player.stridePhase * resolvedMove.frameCount));
      } else if (nextAnim !== "idle_emote") {
        if (player.anim !== nextAnim) {
          player.anim = nextAnim;
          player.frame = 0;
          player.frameTimer = 0;
        }
        const idleInfo = sheet.resolveAnim("idle", player.dir);
        const fps = Math.max(5.5, idleInfo.frameCount / 1.5);
        player.frameTimer += dt;
        if (player.frameTimer >= 1 / fps) {
          player.frameTimer -= 1 / fps;
          player.frame++;
        }
      }
    }

    applyPlayerUV(player.anim, player.dir, player.frame);
    const castHover = player.casting ? Math.sin(Math.min(1, player.castTime / 0.62) * Math.PI) * 0.12 : 0;
    playerStandee.root.position.set(player.x, 0, player.z);
    playerStandee.faceCamera(camYaw, castHover);
    playerAuraLight.position.set(player.x, 3.1, player.z);
    heroAuraRing.position.set(player.x, 0.038, player.z);
    heroAuraRing.rotation.z = t * (player.dashTime > 0 ? 3.2 : 0.72);
    const auraPulse = 1 + Math.sin(t * 3.8) * 0.04 + (player.casting ? 0.16 : 0);
    heroAuraRing.scale.setScalar(auraPulse);
    heroAuraRing.material.opacity = (player.casting ? 0.92 : 0.68) + Math.sin(t * 3.8) * 0.08;

    if (player.hurtFlash > 0) {
      const hurtTint = activeHero.id === "dafeiyu" ? "#bae6fd" : activeHero.id === "claude" ? "#fef08a" : "#f5d0fe";
      playerStandee.displayMat.color.set(hurtTint);
      playerStandee.displayMat.emissiveIntensity = 0.72;
    } else if (player.perfectDodgeFlash > 0) {
      playerStandee.displayMat.color.set("#fde047");
      playerStandee.displayMat.emissiveIntensity = 0.6;
    } else if (player.dashTime > 0) {
      playerStandee.displayMat.color.set(activeHero.dashTint || "#e9d5ff");
      playerStandee.displayMat.emissiveIntensity = 0.45;
    } else {
      playerStandee.displayMat.color.set("#ffffff");
      playerStandee.displayMat.emissiveIntensity = 0.25;
    }

    // Orbit Camera follow + shake (compute camera before billboard alignment!)
    const camDist = camZoom * 0.86;
    const camH = camZoom * 0.68;
    let shakeX = 0, shakeY = 0;
    if (shakeTime > 0) {
      shakeTime -= dt;
      shakeX = (Math.random() - 0.5) * shakeMag;
      shakeY = (Math.random() - 0.5) * shakeMag;
      if (shakeTime <= 0) shakeMag = 0;
    }
    const wantX = player.x + Math.sin(camYaw) * camDist;
    const wantZ = player.z + Math.cos(camYaw) * camDist;
    camera.position.x += (wantX - camera.position.x) * Math.min(1, dt * 8) + shakeX;
    camera.position.y += (camH - camera.position.y) * Math.min(1, dt * 8) + shakeY;
    camera.position.z += (wantZ - camera.position.z) * Math.min(1, dt * 8);
    camera.lookAt(player.x, 0.85, player.z);

    // Auto-weapons
    player.boltTimer -= dt;
    if (player.boltTimer <= 0) {
      player.boltTimer = stats.boltInterval;
      fireAutoBolts();
    }
    if (stats.meteorLevel > 0) {
      player.meteorTimer -= dt;
      if (player.meteorTimer <= 0) {
        player.meteorTimer = stats.meteorInterval;
        triggerMeteors();
      }
    }
    if (stats.chainLevel > 0) {
      player.chainTimer -= dt;
      if (player.chainTimer <= 0) {
        player.chainTimer = stats.chainInterval;
        triggerChainLightning();
      }
    }

    // Orbiting Pixel Star Blades (+ Batch 3 Frost Orbit Evolution!)
    orbitGroup.position.set(player.x, 0.95, player.z);
    if (stats.orbitCount > 0) {
      player.orbitAngle += stats.orbitSpeed * dt;
      orbitMeshes.forEach((m, idx) => {
        const a = player.orbitAngle + (idx / stats.orbitCount) * Math.PI * 2;
        const bx = Math.cos(a) * stats.orbitRadius;
        const bz = Math.sin(a) * stats.orbitRadius;
        m.position.set(bx, Math.sin(t * 5 + idx) * 0.12, bz);
        m.quaternion.copy(camera.quaternion);
        m.rotateZ(t * 6);
        const wx = player.x + bx;
        const wz = player.z + bz;
        for (const e of enemies) {
          if (e.dead || e.orbitHitCd > 0) continue;
          if (Math.hypot(e.x - wx, e.z - wz) < e.radius + 0.52) {
            e.orbitHitCd = 0.32;
            const dx = e.x - player.x;
            const dz = e.z - player.z;
            const d = Math.hypot(dx, dz) || 1;
            if (stats.evoFrostOrbit) {
              e.slowTime = Math.max(e.slowTime, 1.6);
              e.slowFactor = Math.min(e.slowFactor, 0.48);
              if (!e.cfg.boss && Math.random() < 0.35) {
                e.stunTime = Math.max(e.stunTime, 1.1);
                e.frozen = true;
                spawnParticles(e.x, e.cfg.worldHeight * 0.5, e.z, 6, 8, 0.9);
                spawnDamageNumber(e.x, e.cfg.worldHeight * 1.05, e.z, "冻结!", "magic");
              }
            }
            damageEnemy(e, stats.orbitDamage, (dx / d) * 3.5, (dz / d) * 3.5, "magic");
          }
        }
      });
    }

    // Pixel Frost Star Aura
    if (stats.auraLevel > 0) {
      frostRing.position.set(player.x, 0.045, player.z);
      frostRing.scale.setScalar(stats.auraRadius);
      frostRing.rotation.z = -t * 0.85;
      frostRing.material.opacity = 0.62 + Math.sin(t * 4) * 0.1;
      player.auraTimer -= dt;
      if (player.auraTimer <= 0) {
        player.auraTimer = 0.42;
        for (const e of enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - player.x, e.z - player.z) <= stats.auraRadius + e.radius) {
            e.slowTime = 0.65;
            e.slowFactor = Math.min(e.slowFactor, 1 - stats.auraSlow);
            damageEnemy(e, Math.round(stats.auraDps * 0.42), 0, 0, "magic");
          }
        }
      }
    } else {
      frostRing.material.opacity = 0;
    }

    // Hero-Themed Dash Mines
    for (let i = mines.length - 1; i >= 0; i--) {
      const m = mines[i];
      m.fuse -= dt;
      m.mesh.quaternion.copy(camera.quaternion);
      m.mesh.scale.setScalar(0.85 + Math.sin(t * 25) * 0.18);
      if (m.fuse <= 0) {
        spawnPixelWave(m.x, m.z, 5.4, m.palette || "violet", 0.42);
        spawnPixelExplosion(m.x, 0.9, m.z, 2.4, false);
        spawnParticles(m.x, 0.6, m.z, 10, m.particleIdx ?? 1, 1.1);
        for (const e of enemies) {
          if (!e.dead && Math.hypot(e.x - m.x, e.z - m.z) <= 2.8 + e.radius) {
            damageEnemy(e, m.damage, 0, 0, "magic");
          }
        }
        entitiesGroup.remove(m.mesh);
        mines.splice(i, 1);
      }
    }

    // Player Pixel Bolts (+ Warrior Frontal Shield Block!)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, 0.95, p.z);
      p.mesh.quaternion.copy(camera.quaternion);
      p.mesh.rotateZ(t * 7);

      p.trailTimer -= dt;
      if (p.trailTimer <= 0 && particles.length < 150) {
        p.trailTimer = 0.065;
        spawnParticles(p.x, 0.92, p.z, 1, 4, 0.2);
      }

      let remove = p.life <= 0 || Math.hypot(p.x, p.z) > arena.arenaRadius + 1.2;
      if (!remove) {
        for (const e of enemies) {
          if (e.dead || p.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.z - p.z) <= e.radius + 0.38) {
            p.hitIds.add(e.id);
            const len = Math.hypot(p.vx, p.vz) || 1;
            const pDirX = p.vx / len;
            const pDirZ = p.vz / len;

            // Skeleton Warrior Frontal Shield Block against normal projectiles!
            if (e.typeKey === "warrior" && e.shieldTimer > 0) {
              const eFaceX = Math.sin(e.facingAngle);
              const eFaceZ = Math.cos(e.facingAngle);
              const frontDot = pDirX * eFaceX + pDirZ * eFaceZ;
              if (frontDot < -0.15) {
                audio.playShieldClang();
                haptics?.play("shield");
                e.hitSquash = Math.max(e.hitSquash || 0, 0.48);
                spawnHitSparks(p.x, 1.0, p.z, -pDirX, -pDirZ, 6, 2, 1.15);
                spawnDamageNumber(e.x, e.cfg.worldHeight * 0.95, e.z, "格挡!", "normal");
                remove = true;
                break;
              }
            }

            damageEnemy(e, p.damage, pDirX * 3.0, pDirZ * 3.0, "normal");
            p.pierce--;
            if (p.pierce <= 0) {
              remove = true;
              break;
            }
          }
        }
      }
      if (remove) {
        entitiesGroup.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // Enemy Pixel Dark Orbs
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      const p = enemyProjectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, 0.9, p.z);
      p.mesh.quaternion.copy(camera.quaternion);
      p.mesh.scale.setScalar(0.75 + Math.sin(t * 16 + i) * 0.09);

      let remove = p.life <= 0 || Math.hypot(p.x, p.z) > arena.arenaRadius + 1.5;
      if (!remove && Math.hypot(player.x - p.x, player.z - p.z) <= 0.62) {
        damagePlayer(p.damage);
        spawnParticles(p.x, 0.9, p.z, 7, 3, 0.9);
        remove = true;
      }
      if (remove) {
        entitiesGroup.remove(p.mesh);
        enemyProjectiles.splice(i, 1);
      }
    }

    // Pixel Meteors
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.elapsed += dt;
      const prog = Math.min(1, m.elapsed / m.delay);
      m.comet.position.y = 14 * (1 - prog * prog);
      m.comet.quaternion.copy(camera.quaternion);
      m.comet.rotateZ(t * 8);
      m.telegraph.rotation.z = t * (m.hostile ? 2.8 : 1.8);
      m.telegraph.scale.setScalar(0.45 + prog * 0.55);

      if (m.elapsed >= m.delay) {
        audio.playMeteor();
        haptics?.play("meteor");
        addShake(m.hostile ? 0.35 : 0.25, 0.2);
        spawnPixelWave(m.tx, m.tz, m.radius * 2.1, m.hostile ? "crimson" : "gold", 0.45);
        spawnPixelExplosion(m.tx, 1.15, m.tz, m.radius * 1.35, m.hostile);
        spawnParticles(m.tx, 0.55, m.tz, 14, m.hostile ? 3 : 0, 1.25);

        if (m.hostile) {
          if (Math.hypot(player.x - m.tx, player.z - m.tz) <= m.radius) {
            damagePlayer(m.damage);
          }
        } else {
          for (const e of enemies) {
            if (!e.dead && Math.hypot(e.x - m.tx, e.z - m.tz) <= m.radius + e.radius) {
              const dx = e.x - m.tx;
              const dz = e.z - m.tz;
              const d = Math.hypot(dx, dz) || 1;
              damageEnemy(e, m.damage, (dx / d) * 4.5, (dz / d) * 4.5, "magic");
            }
          }
        }
        entitiesGroup.remove(m.telegraph);
        entitiesGroup.remove(m.comet);
        m.telegraph.material.dispose();
        meteors.splice(i, 1);
      }
    }

    // Update HD-2D Pixel Enemies (Batch 3 Differentiation & Attack Telegraphs!)
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];

      if (e.dead) {
        e.deathTimer -= dt;
        e.animTimer += dt;
        const f = Math.min(e.baked.deathFrames - 1, Math.floor((e.animTimer / 0.55) * e.baked.deathFrames));
        e.standee.setFrame(8, f);
        const fade = Math.max(0, e.deathTimer / 0.45);
        e.standee.displayMat.opacity = fade;
        e.standee.setShadowOpacity(fade);
        e.standee.faceCamera(camYaw, 0);
        if (e.deathTimer <= 0) {
          entitiesGroup.remove(e.standee.root);
          e.standee.dispose();
          e.tex.dispose();
          enemies.splice(i, 1);
        }
        continue;
      }

      // Disguised Mimic behavior: trembles slightly + red spark tell until player nears!
      if (e.disguised) {
        const dPlayer = Math.hypot(player.x - e.x, player.z - e.z);
        if (e.disguiseMesh) {
          const shiver = Math.sin(t * 24 + e.phase) > 0.72 ? Math.sin(t * 50) * 0.08 : 0;
          e.disguiseMesh.rotation.y = Math.sin(t * 1.4 + e.phase) * 0.12 + shiver;
          e.disguiseMesh.position.set(e.x, 0.02 + Math.abs(shiver) * 0.4, e.z);
        }
        e.disguiseSparkTimer -= dt;
        if (e.disguiseSparkTimer <= 0) {
          e.disguiseSparkTimer = 0.85;
          spawnParticles(e.x, 0.75, e.z, 1, 3, 0.35);
        }
        if (dPlayer <= 4.3) {
          revealMimic(e);
        }
        continue;
      }

      e.orbitHitCd = Math.max(0, e.orbitHitCd - dt);
      if (e.stunTime > 0) {
        e.stunTime = Math.max(0, e.stunTime - dt);
        if (e.stunTime <= 0) e.frozen = false;
      }
      if (e.slowTime > 0) {
        e.slowTime -= dt;
        if (e.slowTime <= 0) e.slowFactor = 1;
      }

      const isTelegraphing = e.dashTelegraph > 0 || e.meleeWindup > 0 || e.bossTelegraph > 0;
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash > 0) {
          e.standee.displayMat.emissive.set(e.hitCritFlash ? "#fff4b8" : "#f5e2ff");
          e.standee.displayMat.emissiveMap = null;
          e.standee.displayMat.emissiveIntensity = e.hitCritFlash ? 0.92 : 0.65;
        } else {
          e.hitCritFlash = false;
          e.standee.displayMat.emissive.set("#ffffff");
          e.standee.displayMat.emissiveMap = e.tex;
          e.standee.displayMat.emissiveIntensity = 0.25;
        }
      } else if (isTelegraphing) {
        const blink = Math.sin(t * 36) > 0;
        e.standee.displayMat.color.set(blink ? "#ff7a90" : "#ffd6dc");
        e.standee.displayMat.emissive.set("#ff2e55");
        e.standee.displayMat.emissiveMap = e.tex;
        e.standee.displayMat.emissiveIntensity = blink ? 0.7 : 0.35;
      } else if (e.frozen) {
        e.standee.displayMat.color.set("#7dd3fc");
        e.standee.displayMat.emissive.set("#38bdf8");
        e.standee.displayMat.emissiveMap = e.tex;
        e.standee.displayMat.emissiveIntensity = 0.42;
      } else if (e.slowTime > 0) {
        e.standee.displayMat.color.set("#bae6fd");
        e.standee.displayMat.emissive.set("#ffffff");
        e.standee.displayMat.emissiveMap = e.tex;
        e.standee.displayMat.emissiveIntensity = 0.25;
      } else {
        e.standee.displayMat.color.set("#ffffff");
        e.standee.displayMat.emissive.set("#ffffff");
        e.standee.displayMat.emissiveMap = e.tex;
        e.standee.displayMat.emissiveIntensity = 0.25;
      }

      e.vx *= Math.pow(0.015, dt);
      e.vz *= Math.pow(0.015, dt);

      const dx = player.x - e.x;
      const dz = player.z - e.z;
      const distToPlayer = Math.hypot(dx, dz) || 0.001;

      if (e.hitSquash > 0) {
        e.hitSquash = Math.max(0, e.hitSquash - dt * 8.5);
      }
      if (e.spawnPop > 0) {
        e.spawnPop = Math.max(0, e.spawnPop - dt);
        const popScale = 1 - (e.spawnPop / 0.35) * 0.5;
        e.standee.root.scale.set(popScale, popScale, popScale);
      } else if (e.hitSquash > 0) {
        // Tactile squash-and-stretch hit punch!
        const sq = e.hitSquash;
        e.standee.root.scale.set(1 + sq * 0.22, 1 - sq * 0.14, 1 + sq * 0.12);
      } else {
        e.standee.root.scale.set(1, 1, 1);
      }

      // Warrior periodic frontal shield
      if (e.typeKey === "warrior") {
        if (e.shieldTimer > 0) {
          e.shieldTimer -= dt;
        } else {
          e.specialCd -= dt;
          if (e.specialCd <= 0 && distToPlayer < 11) {
            e.shieldTimer = 2.4;
            e.specialCd = 4.2;
          }
        }
        if (e.shieldBadge) {
          e.shieldBadge.visible = e.shieldTimer > 0;
          if (e.shieldBadge.visible) {
            e.shieldBadge.position.set(e.x, e.cfg.worldHeight + 0.35 + Math.sin(t * 7) * 0.06, e.z);
            e.shieldBadge.quaternion.copy(camera.quaternion);
          }
        }
      }

      if (e.stunTime <= 0) {
        const dirX = dx / distToPlayer;
        const dirZ = dz / distToPlayer;

        // Shadow Rogue: Stop + Red Telegraph -> Linear High-Speed Dash!
        if (e.typeKey === "rogue" && e.dashTelegraph > 0) {
          e.dashTelegraph -= dt;
          if (e.dashTelegraph <= 0) {
            e.dashTime = 0.34;
            e.attackAnimTime = 0.36;
          }
        } else if (e.typeKey === "rogue" && e.dashTime > 0) {
          e.dashTime -= dt;
          const nextPos = resolveArenaCollisions(e.x + e.dashVx * dt, e.z + e.dashVz * dt, e.radius);
          e.x = nextPos.x;
          e.z = nextPos.z;
          if (Math.hypot(player.x - e.x, player.z - e.z) <= e.radius + 0.58) {
            damagePlayer(e.cfg.damage);
          }
        } else if (e.bossTelegraph > 0) {
          // Boss telegraph windup before launching orbs/meteors
          e.facingAngle = Math.atan2(dx, dz);
          e.bossTelegraph -= dt;
          if (e.bossTelegraph <= 0 && e.bossPendingAttack) {
            const fn = e.bossPendingAttack;
            e.bossPendingAttack = null;
            fn();
          }
        } else {
          e.facingAngle = Math.atan2(dx, dz);

          // Trigger Rogue Dash Telegraph at medium range
          if (e.typeKey === "rogue") {
            e.specialCd -= dt;
            if (e.specialCd <= 0 && distToPlayer >= 2.8 && distToPlayer <= 7.8) {
              e.specialCd = 4.6;
              e.dashTelegraph = 0.55;
              const dashAngle = Math.atan2(dx, dz);
              e.facingAngle = dashAngle;
              const dashSpeed = e.cfg.speed * 3.1;
              e.dashVx = Math.sin(dashAngle) * dashSpeed;
              e.dashVz = Math.cos(dashAngle) * dashSpeed;
              spawnTelegraphLine(e.x, e.z, dashAngle, dashSpeed * 0.34 + 0.6, 0.95, 0.55);
            }
          }

          if (e.dashTelegraph <= 0) {
            const stopDist = e.cfg.ranged ? e.cfg.attackRange : e.radius + 0.48;
            let moveX = 0;
            let moveZ = 0;
            if (distToPlayer > stopDist && e.meleeWindup <= 0) {
              const shieldSlow = e.shieldTimer > 0 ? 0.58 : 1.0;
              const spd = e.cfg.speed * e.slowFactor * shieldSlow;
              moveX = dirX * spd;
              moveZ = dirZ * spd;
            }

            let sepX = 0;
            let sepZ = 0;
            for (let j = 0; j < enemies.length; j++) {
              if (i === j || enemies[j].dead || enemies[j].disguised) continue;
              const o = enemies[j];
              const sdx = e.x - o.x;
              const sdz = e.z - o.z;
              const sd = Math.hypot(sdx, sdz);
              const minD = e.radius + o.radius;
              if (sd < minD && sd > 0.001) {
                const push = ((minD - sd) / minD) * 3.2;
                sepX += (sdx / sd) * push;
                sepZ += (sdz / sd) * push;
              }
            }

            const nextPos = resolveArenaCollisions(
              e.x + (moveX + sepX + e.vx) * dt,
              e.z + (moveZ + sepZ + e.vz) * dt,
              e.radius
            );
            e.x = nextPos.x;
            e.z = nextPos.z;

            e.attackCd -= dt;
            if (e.cfg.bossPattern === "dragon") {
              e.specialCd -= dt;
              if (e.attackCd <= 0) {
                e.attackCd = 2.9;
                e.bossTelegraph = 0.65;
                const lockedAngle = Math.atan2(dx, dz);
                spawnPixelWave(e.x, e.z, 4.8, "crimson", 0.65);
                for (const k of [-2, 0, 2]) {
                  spawnTelegraphLine(e.x, e.z, lockedAngle + k * 0.22, 8.5, 0.72, 0.62);
                }
                e.bossPendingAttack = () => {
                  e.attackAnimTime = 0.45;
                  for (let k = -2; k <= 2; k++) {
                    const a = lockedAngle + k * 0.22;
                    spawnEnemyOrb(e.x, 1.6, e.z, Math.sin(a), Math.cos(a), 7.4, 18);
                  }
                };
              } else if (e.specialCd <= 0) {
                e.specialCd = 5.8;
                e.bossTelegraph = 0.55;
                audio.playBossRoar();
                spawnPixelWave(e.x, e.z, 6.2, "crimson", 0.55);
                e.bossPendingAttack = () => {
                  e.attackAnimTime = 0.6;
                  for (let k = 0; k < 3; k++) {
                    triggerBossMeteorStrike(
                      player.x + (Math.random() - 0.5) * 5.2,
                      player.z + (Math.random() - 0.5) * 5.2
                    );
                  }
                  spawnEnemy("minion", { x: e.x + 2.2, z: e.z });
                  spawnEnemy("rogue", { x: e.x - 2.2, z: e.z });
                };
              }
            } else if (e.cfg.bossPattern === "lich") {
              e.specialCd -= dt;
              if (e.attackCd <= 0 && distToPlayer <= 13.5) {
                e.attackCd = 2.8;
                e.bossTelegraph = 0.65;
                spawnPixelWave(e.x, e.z, 4.6, "crimson", 0.65);
                const snapT = t;
                e.bossPendingAttack = () => {
                  e.attackAnimTime = 0.5;
                  for (let k = 0; k < 8; k++) {
                    const a = (k / 8) * Math.PI * 2 + snapT;
                    spawnEnemyOrb(e.x, 1.35, e.z, Math.sin(a), Math.cos(a), 6.0, 16);
                  }
                };
              } else if (e.specialCd <= 0) {
                e.specialCd = 6.8;
                spawnPixelWave(e.x, e.z, 4.0, "violet", 0.5);
                spawnEnemy("minion", { x: e.x + 1.8, z: e.z + 1.2 });
                spawnEnemy("minion", { x: e.x - 1.8, z: e.z + 1.2 });
              }
            } else if (e.cfg.ranged && e.attackCd <= 0 && distToPlayer <= e.cfg.attackRange + 2.0) {
              e.attackCd = e.cfg.fireInterval;
              e.attackAnimTime = 0.45;
              spawnEnemyOrb(e.x, 1.15, e.z, dirX, dirZ, 6.4, e.cfg.damage);
            }

            // Melee windup telegraph & delayed hit check (fair dodging!)
            if (e.meleeWindup > 0) {
              e.meleeWindup -= dt;
              if (e.meleeWindup <= 0) {
                e.attackAnimTime = 0.32;
                if (distToPlayer <= e.radius + 0.92) {
                  damagePlayer(e.cfg.damage);
                }
                e.attackCd = Math.max(e.attackCd, 0.85);
              }
            } else if (distToPlayer <= e.radius + 0.68 && e.attackCd <= 0.45) {
              e.meleeWindup = 0.34;
              e.attackAnimTime = 0.36;
            }
          }
        }
      }

      const dirIdx = angleToDir4Idx(e.facingAngle - camYaw);
      e.animTimer += dt;
      if (e.attackAnimTime > 0) {
        e.attackAnimTime -= dt;
        const f = Math.floor((e.animTimer * 10) % e.baked.attackFrames);
        e.standee.setFrame(4 + dirIdx, f);
      } else {
        const walkFps = e.cfg.speed > 3.2 ? 10 : 8;
        const f = Math.floor((e.animTimer * walkFps) % e.baked.walkFrames);
        e.standee.setFrame(dirIdx, f);
      }

      const hoverY = e.cfg.hoverAnim ? Math.sin(t * 3.0 + e.phase) * 0.22 : 0;
      e.standee.root.position.set(e.x, 0, e.z);
      e.standee.faceCamera(camYaw, hoverY);
    }

    // Pixel XP Mana Shards
    for (let i = xpGems.length - 1; i >= 0; i--) {
      const g = xpGems[i];
      const dx = player.x - g.x;
      const dz = player.z - g.z;
      const d = Math.hypot(dx, dz);
      if (d < stats.magnetRadius) g.magnetized = true;
      if (g.magnetized && d > 0.01) {
        g.x += (dx / d) * 12.5 * dt;
        g.z += (dz / d) * 12.5 * dt;
      }
      g.mesh.position.set(g.x, 0.36 + Math.sin(t * 4.5 + g.phase) * 0.08, g.z);
      g.mesh.quaternion.copy(camera.quaternion);
      if (g.shadow) g.shadow.position.set(g.x, 0.032, g.z);

      if (d < 0.72) {
        entitiesGroup.remove(g.mesh);
        if (g.shadow) entitiesGroup.remove(g.shadow);
        xpGems.splice(i, 1);
        audio.playGem();
        haptics?.play("gem");
        gainXp(g.value);
      }
    }

    // Golden Relic Chests (Batch 2: high-rarity weighted pool!)
    for (let i = chests.length - 1; i >= 0; i--) {
      const c = chests[i];
      c.mesh.rotation.y = Math.sin(t * 1.6 + c.phase) * 0.18;
      c.sparkTimer -= dt;
      if (c.sparkTimer <= 0) {
        c.sparkTimer = 0.48;
        spawnParticles(c.x, 0.85, c.z, 1, 0, 0.45);
      }
      if (Math.hypot(player.x - c.x, player.z - c.z) < 1.25) {
        entitiesGroup.remove(c.mesh);
        disposeChestMesh(c.mesh);
        chests.splice(i, 1);
        audio.playChest();
        haptics?.play("chest");
        spawnPixelWave(c.x, c.z, 5.2, "gold", 0.55);
        spawnParticles(c.x, 0.8, c.z, 16, 0, 1.3);
        const healAmt = Math.round(stats.maxHp * 0.3);
        player.hp = Math.min(stats.maxHp, player.hp + healAmt);
        spawnDamageNumber(player.x, 2.0, player.z, `+${healAmt} HP`, "heal");
        openUpgradeDraft("开启黄金遗物宝箱 · 选择珍稀强化！", true);
      }
    }

    // Update Pixel-Art Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        entitiesGroup.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vy -= 5.2 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.quaternion.copy(camera.quaternion);
      const s = p.baseScale * Math.max(0.15, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }

    // Update 8-Frame Pixel-Art Magic Waves
    for (let i = pixelWaves.length - 1; i >= 0; i--) {
      const w = pixelWaves[i];
      w.life += dt;
      const prog = w.life / w.dur;
      if (prog >= 1) {
        entitiesGroup.remove(w.mesh);
        w.mat.dispose();
        pixelWaves.splice(i, 1);
        continue;
      }
      const frame = Math.min(w.frames - 1, Math.floor(prog * w.frames));
      w.mat.uniforms.uOffset.value.set(frame / w.frames, 0);
      w.mesh.rotation.z += dt * 0.5;
    }

    // Update 6-Frame Pixel-Art Explosions
    for (let i = pixelExplosions.length - 1; i >= 0; i--) {
      const ex = pixelExplosions[i];
      ex.life += dt;
      const prog = ex.life / ex.dur;
      if (prog >= 1) {
        entitiesGroup.remove(ex.mesh);
        ex.mat.dispose();
        pixelExplosions.splice(i, 1);
        continue;
      }
      const frame = Math.min(ex.frames - 1, Math.floor(prog * ex.frames));
      ex.mat.uniforms.uOffset.value.set(frame / ex.frames, 0);
      ex.mesh.quaternion.copy(camera.quaternion);
    }

    // Update Pixel-Art Chain Lightning Strips (discrete 4-frame stepped electric flicker!)
    for (let i = lightningBolts.length - 1; i >= 0; i--) {
      const lb = lightningBolts[i];
      lb.life += dt;
      const prog = lb.life / lb.dur;
      if (prog >= 1) {
        for (const s of lb.strips) {
          entitiesGroup.remove(s.mesh);
          s.mat.dispose();
        }
        lightningBolts.splice(i, 1);
        continue;
      }
      const discreteFrame = (lb.frameOffset + Math.floor(prog * lb.frames * 2)) % lb.frames;
      for (const s of lb.strips) {
        s.mat.uniforms.uOffset.value.set(discreteFrame / lb.frames, 0);
        s.mat.uniforms.uOpacity.value = prog > 0.72 ? (1 - prog) / 0.28 : 0.98;
      }
    }

    // Update Claude Piercing Solar Beams
    for (let i = sunBeams.length - 1; i >= 0; i--) {
      const sb = sunBeams[i];
      sb.life += dt;
      const prog = sb.life / sb.dur;
      if (prog >= 1) {
        entitiesGroup.remove(sb.mesh);
        sb.mat.dispose();
        sunBeams.splice(i, 1);
        continue;
      }
      const frame = Math.min(sb.frames - 1, Math.floor(prog * sb.frames));
      sb.mat.uniforms.uOffset.value.set(frame / sb.frames, 0);
      sb.mat.uniforms.uOpacity.value = prog > 0.65 ? (1 - prog) / 0.35 : 0.98;
    }

    // Update Enemy/Boss Danger Telegraph Corridors
    for (let i = telegraphLines.length - 1; i >= 0; i--) {
      const tl = telegraphLines[i];
      tl.life += dt;
      if (tl.life >= tl.dur) {
        entitiesGroup.remove(tl.mesh);
        tl.mat.dispose();
        telegraphLines.splice(i, 1);
        continue;
      }
      tl.mat.opacity = 0.55 + Math.abs(Math.sin(t * 28)) * 0.4;
    }

    // Update Dash Afterimages (zero texture clone / zero GPU upload!)
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const ai = afterimages[i];
      ai.life += dt;
      if (ai.life >= ai.dur) {
        entitiesGroup.remove(ai.mesh);
        ai.mat.dispose();
        afterimages.splice(i, 1);
        continue;
      }
      ai.mat.uniforms.uOpacity.value = (1 - ai.life / ai.dur) * 0.56;
    }

    renderScene();

    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      const mins = Math.floor(runTime / 60);
      const secs = Math.floor(runTime % 60);
      callbacks.onHudUpdate?.({
        hp: player.hp,
        maxHp: stats.maxHp,
        xp,
        xpToNext,
        level,
        wave,
        kills,
        fps: Math.round(smoothedFps),
        timeStr: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
        dashCd: player.dashCd,
        dashMax: stats.dashCooldown,
        novaCd: player.novaCd,
        novaMax: stats.novaCooldown,
        boss: activeBoss && !activeBoss.dead
          ? { name: activeBoss.cfg.name, hp: activeBoss.hp, maxHp: activeBoss.maxHp }
          : null,
        hero: activeHero,
        heroMechanic: {
          sunCharge: player.sunCharge,
          guaranteedCritShots: player.guaranteedCritShots,
          vortexActive: player.dafeiyuVortexTime > 0,
        },
        stats,
      });
    }
  }
  rafId = requestAnimationFrame(tick);

  return {
    startNewRun,
    setCharacter,
    returnToTitle,
    enterEndless,
    triggerNova,
    triggerDash,
    setVirtualMove(rx, fy) {
      virtualMove.x = rx;
      virtualMove.y = fy;
    },
    clearInputs,
    setQualityMode: applyQualityMode,
    getQualityMode: () => qualityMode,
    resetCamera() {
      targetCamYaw = 0;
    },
    setPaused(p) {
      if (p && mode === "playing") {
        clearInputs();
        mode = "paused";
      } else if (!p && mode === "paused") {
        lastT = performance.now();
        mode = "playing";
      }
    },
    setSuspended(flag) {
      externalSuspended = Boolean(flag);
      syncLoopSuspension();
    },
    getMode: () => mode,
    getHero: () => activeHero,
    getBakedEnemies: () => bakedEnemies,
    destroy() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clearTimeout(victoryTimer);
      victoryTimer = null;
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.domElement.removeEventListener("contextmenu", onCanvasContextMenu);
      renderer.domElement.removeEventListener("pointerdown", onCanvasPointerDown);
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
      renderer.domElement.removeEventListener("wheel", onCanvasWheel);

      clearEntities();
      playerStandee.dispose();
      if (spriteTex) spriteTex.dispose();
      contactShadowTex.dispose();
      unitQuad.dispose();
      heroAuraRing.geometry.dispose();
      heroAuraRing.material.dispose();
      frostRing.geometry.dispose();
      frostRing.material.dispose();
      for (const mat of [
        boltMatGold,
        boltMatViolet,
        boltMatOceanA,
        boltMatOceanB,
        boltMatSunA,
        boltMatSunB,
        bladeMat,
        bladeFrostMat,
        shieldBadgeMat,
        alertBadgeMat,
        enemyOrbMat,
        gemShadowMat,
        ...Object.values(gemMats),
        ...particleMats,
      ]) {
        mat.dispose();
      }
      for (const val of Object.values(vfx)) {
        if (!val) continue;
        if (Array.isArray(val)) {
          val.forEach((t) => t?.dispose?.());
        } else if (val.texture?.dispose) {
          val.texture.dispose();
        } else if (val.dispose) {
          val.dispose();
        }
      }
      arena.disposeArena?.();
      bloomPass.dispose?.();
      composer.dispose?.();
      renderer.dispose();
    },
  };
}
