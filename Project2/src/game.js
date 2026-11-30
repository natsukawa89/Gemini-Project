import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildStarlightArena } from "./arena.js";
import { bakePixelEnemies } from "./pixelBaker.js";
import { createPixelVfxLibrary } from "./pixelVfx.js";
import { createInitialStats, rollUpgradeChoices } from "./upgrades.js";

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

const ENEMY_TYPES = {
  minion: {
    name: "骷髅喽啰",
    modelKey: "skelMinion",
    pixelSize: 64,
    worldHeight: 1.95,
    bakePadding: 0.72,
    hp: 36,
    speed: 2.75,
    damage: 10,
    radius: 0.55,
    xp: 12,
    knockbackRes: 0.1,
    walkClip: "Running_A",
    altWalkClip: "Walking_D_Skeletons",
    attackClip: "1H_Melee_Attack_Chop",
    deathClip: "Death_C_Skeletons",
  },
  rogue: {
    name: "暗影盗贼",
    modelKey: "skelRogue",
    pixelSize: 64,
    worldHeight: 1.95,
    bakePadding: 0.72,
    hp: 30,
    speed: 3.65,
    damage: 12,
    radius: 0.52,
    xp: 16,
    knockbackRes: 0.05,
    walkClip: "Running_B",
    altWalkClip: "Running_A",
    attackClip: "Dualwield_Melee_Attack_Chop",
    deathClip: "Death_A",
  },
  warrior: {
    name: "重装骷髅",
    modelKey: "skelWarrior",
    pixelSize: 64,
    worldHeight: 2.32,
    bakePadding: 0.75,
    hp: 105,
    speed: 2.05,
    damage: 18,
    radius: 0.72,
    xp: 28,
    knockbackRes: 0.55,
    walkClip: "Walking_A",
    altWalkClip: "Walking_D_Skeletons",
    attackClip: "2H_Melee_Attack_Chop",
    deathClip: "Death_B",
  },
  mage: {
    name: "骸骨法师",
    modelKey: "skelMage",
    pixelSize: 64,
    worldHeight: 2.15,
    bakePadding: 0.75,
    hp: 62,
    speed: 2.15,
    damage: 14,
    radius: 0.62,
    xp: 26,
    ranged: true,
    attackRange: 9.2,
    fireInterval: 2.8,
    knockbackRes: 0.25,
    walkClip: "Walking_B",
    altWalkClip: "Walking_A",
    attackClip: "Spellcast_Shoot",
    deathClip: "Death_A",
  },
  mimic: {
    name: "贪婪宝箱怪",
    modelKey: "mimicChest",
    pixelSize: 64,
    worldHeight: 1.85,
    bakePadding: 0.76,
    hp: 185,
    speed: 3.1,
    damage: 20,
    radius: 0.78,
    xp: 55,
    elite: true,
    dropsChest: true,
    knockbackRes: 0.45,
    hopAnim: true,
    tint: "#ffd8a8",
  },
  miniboss_lich: {
    name: "骸骨大魔导 · 瑟拉",
    modelKey: "skelMage",
    pixelSize: 80,
    worldHeight: 2.95,
    bakePadding: 0.76,
    hp: 760,
    speed: 2.3,
    damage: 24,
    radius: 1.0,
    xp: 160,
    boss: true,
    ranged: true,
    bossPattern: "lich",
    attackRange: 10.5,
    fireInterval: 2.2,
    dropsChest: true,
    knockbackRes: 0.85,
    walkClip: "Walking_A",
    attackClip: "Spellcast_Summon",
    deathClip: "Death_A",
    tint: "#e9d5ff",
    emissive: "#7c3aed",
    emissiveIntensity: 0.35,
  },
  boss_dragon: {
    name: "星骸巨龙 · 阿斯特拉",
    modelKey: "crystalDragon",
    pixelSize: 112,
    worldHeight: 4.35,
    bakePadding: 0.68,
    hp: 1900,
    speed: 2.9,
    damage: 30,
    radius: 1.55,
    xp: 420,
    boss: true,
    bossPattern: "dragon",
    dropsChest: true,
    knockbackRes: 0.94,
    hoverAnim: true,
    tint: "#bfdbfe",
    emissive: "#8b5cf6",
    emissiveIntensity: 0.45,
    pixelTint: [1.18, 1.2, 1.35],
  },
};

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
  footOffsetRatio = 0.44,
  shadowWidth = 1.05,
  shadowLengthScale = 0.86,
  footPivotShift = 0.36,
  moonAzimuth,
  contactShadowTex,
}) {
  let texture = initTexture;
  let cols = initCols;
  let rows = initRows;

  const root = new THREE.Group();
  const displayGeo = new THREE.PlaneGeometry(worldHeight, worldHeight);

  const displayMat = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: texture,
    emissiveIntensity: 0.22,
  });

  const displayMesh = new THREE.Mesh(displayGeo, displayMat);
  displayMesh.position.y = worldHeight * footOffsetRatio;
  displayMesh.castShadow = false;
  displayMesh.receiveShadow = false;
  root.add(displayMesh);

  // Real-Time Ground-Projected Pixel Silhouette Shadow (100% visible in all 360°!)
  // PlaneGeometry shifted so bottom (boots) sits at local z = 0 and head/cat-ears stretch along -Z
  // Then rotated by moonAzimuth so local -Z points EXACTLY away from directional moonlight!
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
      uOpacity: { value: 0.78 },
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
        // Linear-space deep twilight shadow (matches real 3D pillar shadow darkness after OutputPass sRGB!)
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

  // Crisp pixel-dithered contact oval anchored directly beneath the boots
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowWidth, shadowWidth * 0.62),
    contactMat
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.034;
  contactShadow.renderOrder = 2;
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

    // Ground silhouette stays pinned along world moonlight direction regardless of Q/E camera orbit!
    silhouetteShadow.rotation.y = moonAzimuth;
    const hoverShrink = Math.max(0.6, 1 - extraY * 0.34);
    silhouetteShadow.scale.set(hoverShrink * scaleRatio, 1, hoverShrink * scaleRatio);
    // Offset slightly along shadow ray when hovering/jumping
    silhouetteShadow.position.set(
      -Math.sin(moonAzimuth) * extraY * 0.65,
      0.038,
      -Math.cos(moonAzimuth) * extraY * 0.65
    );
    contactShadow.scale.set(hoverShrink, hoverShrink, 1);
  }

  function setShadowOpacity(op) {
    silMat.uniforms.uOpacity.value = op * 0.78;
    contactMat.opacity = op * 0.82;
  }

  function swapTexture(newTex, newCols, newRows, newScaleRatio = 1) {
    texture = newTex;
    cols = newCols;
    rows = newRows;
    scaleRatio = newScaleRatio;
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
  renderer.toneMappingExposure = 0.94;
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

  // Gentle high-threshold selective bloom (keeps drops, chests & pixel art razor-sharp with zero blowout!)
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(getTargetPixelRatio());
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(container.clientWidth, container.clientHeight),
    0.14,
    0.2,
    1.18
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Build HD-2D Stylized Dungeon Ruins Arena
  const arena = buildStarlightArena(scene, assets);
  const moonAzimuth = arena.moonAzimuth;

  function applyShadowQuality() {
    if (!arena.moonKey) return;
    const targetSize = qualityMode === "eco" ? 512 : isMobile ? 1024 : 2048;
    if (arena.moonKey.shadow.mapSize.x !== targetSize || arena.moonKey.shadow.mapSize.y !== targetSize) {
      arena.moonKey.shadow.mapSize.set(targetSize, targetSize);
      if (arena.moonKey.shadow.map) {
        arena.moonKey.shadow.map.dispose();
        arena.moonKey.shadow.map = null;
      }
      renderer.shadowMap.needsUpdate = true;
    }
  }

  function applyQualityMode(nextMode) {
    qualityMode = nextMode === "eco" ? "eco" : "high";
    const pr = getTargetPixelRatio();
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    bloomPass.enabled = qualityMode === "high";
    applyShadowQuality();
    resize();
    return qualityMode;
  }

  function renderScene() {
    if (qualityMode === "eco") {
      renderer.render(scene, camera);
    } else {
      composer.render();
    }
  }

  // Shared pixel billboard geometries & materials (balanced LDR so pixel colors never wash out!)
  const contactShadowTex = makePixelContactShadowTex();
  const unitQuad = new THREE.PlaneGeometry(1, 1);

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
  const playerStandee = createHD2DStandee({
    texture: spriteTex,
    cols: sheet.columns,
    rows: sheet.totalRows,
    worldHeight: charScale,
    footOffsetRatio: 0.42,
    shadowWidth: 1.12,
    shadowLengthScale: 1.08,
    footPivotShift: 0.41,
    moonAzimuth,
    contactShadowTex,
  });
  scene.add(playerStandee.root);

  const playerAuraLight = new THREE.PointLight(activeHero.auraHex || "#c4b5fd", 0.72, 6.8, 1.6);
  scene.add(playerAuraLight);

  let activeScaleRatio = (sheet.cellHeight || 84) / 84;

  function setCharacter(heroId) {
    const nextHero = roster?.find((h) => h.id === heroId);
    const nextSheet = sheetsById?.[heroId];
    if (!nextHero || !nextSheet) return;
    activeHero = nextHero;
    sheet = nextSheet;
    activeScaleRatio = (sheet.cellHeight || 84) / 84;
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const ai = afterimages[i];
      entitiesGroup.remove(ai.mesh);
      ai.mesh.geometry.dispose();
      ai.mat.dispose();
      ai.tex.dispose();
      afterimages.splice(i, 1);
    }
    const oldTex = spriteTex;
    spriteTex = makeSheetTexture(sheet);
    playerStandee.swapTexture(spriteTex, sheet.columns, sheet.totalRows, activeScaleRatio);
    if (oldTex) oldTex.dispose();
    playerAuraLight.color.set(activeHero.auraHex || "#c4b5fd");
    player.frame = 0;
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
  let xpToNext = 55;
  let shakeTime = 0;
  let shakeMag = 0;
  let hitstop = 0;

  let spawnTimer = 0.5;
  let mimicTimer = 38;
  let lichSpawned = false;
  let dragonSpawned = false;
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
    hurtInvuln: 0,
    hurtFlash: 0,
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
  const pixelWaves = [];      // 8-frame pixel-art magic circle waves (replaces ugly flat donut!)
  const pixelExplosions = []; // 6-frame pixel-art anime explosions
  const meteors = [];
  const lightningBolts = [];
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

  // Crisp 8-Frame Pixel-Art Magic Circle Wave (replaces ugly smooth yellow donut!)
  function spawnPixelWave(x, z, diameter, palette = "gold", dur = 0.52) {
    const paletteMap = {
      gold: vfx.novaGold,
      violet: vfx.novaViolet,
      ocean: vfx.novaOcean,
      sunburst: vfx.novaSunburst,
      crimson: vfx.novaCrimson,
    };
    const src = paletteMap[palette] || vfx.novaGold;
    const tex = src.texture.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1 / src.frames, 1);
    tex.offset.set(0, 0);

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color("#f8f4ff"),
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(diameter, diameter), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, 0.065, z);
    entitiesGroup.add(mesh);
    pixelWaves.push({ mesh, mat, tex, frames: src.frames, life: 0, dur });
  }

  // Crisp 6-Frame Pixel-Art Anime Explosion Billboard!
  function spawnPixelExplosion(x, y, z, size = 2.6, hostile = false) {
    const src = hostile ? vfx.explosionBoss : vfx.explosionPlayer;
    const tex = src.texture.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1 / src.frames, 1);
    tex.offset.set(0, 0);

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color("#f5f0ff"),
      transparent: true,
      alphaTest: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    mesh.position.set(x, y, z);
    entitiesGroup.add(mesh);
    pixelExplosions.push({ mesh, mat, tex, frames: src.frames, life: 0, dur: 0.42 });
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
    for (let i = 0; i < stats.orbitCount; i++) {
      const mesh = new THREE.Mesh(unitQuad, bladeMat);
      mesh.scale.setScalar(0.82);
      orbitGroup.add(mesh);
      orbitMeshes.push(mesh);
    }
  }

  function spawnEnemy(typeKey, forcedPos = null) {
    const cfg = ENEMY_TYPES[typeKey];
    const baked = bakedEnemies[typeKey];
    if (!cfg || !baked) return null;
    if (!cfg.boss && enemies.filter((e) => !e.dead).length >= 52) return null;

    let sx, sz;
    if (forcedPos) {
      sx = forcedPos.x;
      sz = forcedPos.z;
    } else {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.min(arena.arenaRadius - 1.4, 11.5 + Math.random() * 6.5);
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

    const standee = createHD2DStandee({
      texture: tex,
      cols: baked.cols,
      rows: baked.rows,
      worldHeight: cfg.worldHeight,
      footOffsetRatio: cfg.hoverAnim ? 0.56 : 0.44,
      shadowWidth: cfg.radius * 2.15,
      shadowLengthScale: cfg.hoverAnim ? 0.86 : 1.04,
      footPivotShift: 0.43,
      moonAzimuth,
      contactShadowTex,
    });
    standee.root.position.set(sx, 0, sz);
    entitiesGroup.add(standee.root);

    const waveHpScale = 1 + (wave - 1) * 0.24 + (endlessMode ? runTime * 0.004 : 0);
    const maxHp = Math.round(cfg.hp * waveHpScale);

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
      slowTime: 0,
      slowFactor: 1,
      spawnPop: 0.35,
      animMode: "walk",
      animTimer: Math.random() * 1.5,
      attackAnimTime: 0,
      attackCd: 1.2 + Math.random() * 1.0,
      specialCd: 4.5,
      orbitHitCd: 0,
      dead: false,
      deathTimer: 0,
      phase: Math.random() * Math.PI * 2,
    };

    spawnPixelWave(sx, sz, cfg.boss ? 6.2 : 2.3, cfg.boss ? "crimson" : "violet", 0.44);

    if (cfg.boss) {
      activeBoss = enemy;
      audio.playBossRoar();
      addShake(0.45, 0.45);
      callbacks.onBanner?.(`BOSS 降临 · ${cfg.name}`, "boss");
    } else if (cfg.elite) {
      callbacks.onBanner?.(`精英出现 · ${cfg.name}（击败必掉黄金宝箱！）`, "elite");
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

  function damageEnemy(enemy, rawDmg, knockX = 0, knockZ = 0, style = "normal") {
    if (enemy.dead) return;
    const isCrit = Math.random() < stats.critChance;
    const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? stats.critMult : 1)));
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.11;

    const res = 1 - (enemy.cfg.knockbackRes || 0);
    enemy.vx += knockX * res;
    enemy.vz += knockZ * res;

    audio.playHit(isCrit);
    spawnDamageNumber(
      enemy.x,
      enemy.cfg.worldHeight * 0.88,
      enemy.z,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? "crit" : style
    );
    spawnParticles(enemy.x, enemy.cfg.worldHeight * 0.48, enemy.z, isCrit ? 7 : 3, isCrit ? 0 : 1, isCrit ? 1.15 : 0.85);

    if (enemy.hp <= 0) {
      killEnemy(enemy);
    }
  }

  function killEnemy(enemy) {
    enemy.dead = true;
    enemy.deathTimer = 0.62;
    enemy.animMode = "death";
    enemy.animTimer = 0;
    kills++;
    audio.playKill();
    spawnParticles(enemy.x, enemy.cfg.worldHeight * 0.45, enemy.z, enemy.cfg.boss ? 28 : 8, 5, enemy.cfg.boss ? 1.6 : 1.0);
    spawnParticles(enemy.x, enemy.cfg.worldHeight * 0.55, enemy.z, enemy.cfg.boss ? 18 : 5, 1, 1.1);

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
            callbacks.onVictory?.(getSummary());
          }
        }, 900);
      } else {
        callbacks.onBanner?.(`击败 ${enemy.cfg.name}！拾取黄金宝箱领取强化！`, "victory");
      }
    } else {
      spawnXpGem(enemy.x, enemy.z, enemy.cfg.xp);
      if (enemy.cfg.dropsChest) {
        spawnGoldChest(enemy.x, enemy.z);
      }
    }
  }

  function damagePlayer(amount) {
    if (player.hurtInvuln > 0 || player.dashTime > 0 || mode !== "playing") return;
    player.hp = Math.max(0, player.hp - amount);
    player.hurtInvuln = 0.65;
    player.hurtFlash = 0.25;
    audio.playHurt();
    addShake(0.32, 0.22);
    spawnDamageNumber(player.x, 1.8, player.z, `-${amount}`, "hurt");

    if (player.hp <= 0) {
      clearInputs();
      mode = "gameover";
      callbacks.onGameOver?.(getSummary());
    }
  }

  function gainXp(amount) {
    xp += amount;
    if (xp >= xpToNext && mode === "playing") {
      xp -= xpToNext;
      level++;
      xpToNext = Math.round(55 * Math.pow(1.26, level - 1));
      audio.playLevelUp();
      spawnPixelWave(player.x, player.z, 6.2, "gold", 0.55);
      openUpgradeDraft();
    }
  }

  function openUpgradeDraft(title = `升级至 Lv.${level} · 选择星辰祝福`) {
    const choices = rollUpgradeChoices(stats, player, 3);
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

  function triggerDash() {
    if (player.dashCd > 0 || player.dashTime > 0 || mode !== "playing") return;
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

    player.dashTime = 0.22;
    player.dashCd = stats.dashCooldown;
    player.dashVx = vx * stats.moveSpeed * 2.75;
    player.dashVz = vz * stats.moveSpeed * 2.75;
    player.afterimageTimer = 0;
    audio.playDash();
    spawnParticles(player.x, 0.5, player.z, 7, 5, 0.9);
    spawnParticles(player.x, 0.7, player.z, 5, 2, 1.1);

    if (stats.dashMineDamage > 0) {
      const m = new THREE.Mesh(unitQuad, boltMatViolet);
      m.scale.setScalar(0.85);
      m.position.set(player.x, 0.5, player.z);
      entitiesGroup.add(m);
      mines.push({ mesh: m, x: player.x, z: player.z, fuse: 0.65, damage: stats.dashMineDamage });
    }
  }

  function triggerNova() {
    if (player.novaCd > 0 || mode !== "playing") return;
    player.novaCd = stats.novaCooldown;
    player.casting = true;
    player.castTime = 0;
    player.anim = "star_cast";
    player.frame = 0;

    audio.playNova();
    addShake(0.32, 0.22);
    // Crisp 8-frame pixel-art themed magic circle wave!
    spawnPixelWave(player.x, player.z, stats.novaRadius * 2.05, activeHero.novaPalette || "gold", 0.54);
    spawnPixelWave(player.x, player.z, stats.novaRadius * 1.45, activeHero.novaSecondary || "violet", 0.42);
    spawnParticles(player.x, 0.95, player.z, 18, null, 1.35);

    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - player.x;
      const dz = e.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d <= stats.novaRadius + e.radius) {
        const inv = d > 0.01 ? 1 / d : 1;
        damageEnemy(e, stats.novaDamage, dx * inv * 8.5, dz * inv * 8.5, "magic");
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
    const living = enemies.filter((e) => !e.dead);
    if (living.length === 0) return;

    const sorted = living
      .map((e) => ({ e, d: Math.hypot(e.x - player.x, e.z - player.z) }))
      .filter((x) => x.d <= 15.5)
      .sort((a, b) => a.d - b.d);
    if (sorted.length === 0) return;

    audio.playShoot();
    for (let i = 0; i < stats.boltCount; i++) {
      const target = sorted[i % sorted.length].e;
      const baseAngle = Math.atan2(target.x - player.x, target.z - player.z);
      const spread = stats.boltCount > 1 ? ((i - (stats.boltCount - 1) / 2) * 0.14) : 0;
      const a = baseAngle + (i >= sorted.length ? spread : 0);
      spawnPlayerBolt(player.x, player.z, Math.sin(a), Math.cos(a), stats.boltDamage, stats.boltPierce, i % 2 === 0);
    }
  }

  function triggerMeteors() {
    const living = enemies.filter((e) => !e.dead);
    if (living.length === 0) return;

    for (let i = 0; i < stats.meteorCount; i++) {
      const t = living[Math.floor(Math.random() * living.length)];
      const tx = t.x + (Math.random() - 0.5) * 1.4;
      const tz = t.z + (Math.random() - 0.5) * 1.4;

      const telegraph = new THREE.Mesh(
        new THREE.PlaneGeometry(stats.meteorRadius * 2, stats.meteorRadius * 2),
        new THREE.MeshBasicMaterial({
          map: vfx.sealPlayer,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      telegraph.rotation.x = -Math.PI / 2;
      telegraph.position.set(tx, 0.06, tz);
      entitiesGroup.add(telegraph);

      const comet = new THREE.Mesh(unitQuad, boltMatGold);
      comet.scale.setScalar(1.35);
      comet.position.set(tx, 14, tz);
      entitiesGroup.add(comet);

      meteors.push({
        telegraph,
        comet,
        tx,
        tz,
        delay: 0.52,
        elapsed: 0,
        radius: stats.meteorRadius,
        damage: stats.meteorDamage,
        hostile: false,
      });
    }
  }

  function triggerBossMeteorStrike(tx, tz) {
    const rad = 2.35;
    const telegraph = new THREE.Mesh(
      new THREE.PlaneGeometry(rad * 2, rad * 2),
      new THREE.MeshBasicMaterial({
        map: vfx.sealBoss,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    telegraph.rotation.x = -Math.PI / 2;
    telegraph.position.set(tx, 0.06, tz);
    entitiesGroup.add(telegraph);

    const comet = new THREE.Mesh(unitQuad, enemyOrbMat);
    comet.scale.setScalar(1.45);
    comet.position.set(tx, 14, tz);
    entitiesGroup.add(comet);

    meteors.push({
      telegraph,
      comet,
      tx,
      tz,
      delay: 1.05,
      elapsed: 0,
      radius: rad,
      damage: 24,
      hostile: true,
    });
  }

  function triggerChainLightning() {
    const living = enemies.filter((e) => !e.dead);
    if (living.length === 0) return;

    let currentPos = new THREE.Vector3(player.x, 1.0, player.z);
    const hitSet = new Set();
    const pts = [currentPos.clone()];

    for (let b = 0; b < stats.chainBounces; b++) {
      let best = null;
      let bestD = 9.5;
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
      // Stepped pixel-jagged lightning segments
      const p1 = currentPos.clone().lerp(nextPos, 0.33);
      const p2 = currentPos.clone().lerp(nextPos, 0.66);
      p1.x += (Math.random() - 0.5) * 0.7; p1.y += 0.35;
      p2.z += (Math.random() - 0.5) * 0.7; p2.y += 0.15;
      pts.push(p1, p2, nextPos);

      damageEnemy(best, stats.chainDamage, 0, 0, "magic");
      spawnParticles(best.x, best.cfg.worldHeight * 0.55, best.z, 4, 1, 0.9);
      best.stunTime = Math.max(best.stunTime, 0.22);
      currentPos = nextPos;
    }

    if (pts.length > 1) {
      audio.playLightning();
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({
          color: new THREE.Color(1.12, 0.85, 1.25),
          transparent: true,
          opacity: 0.95,
        })
      );
      entitiesGroup.add(line);
      lightningBolts.push({ line, life: 0, dur: 0.24 });
    }
  }

  function spawnEnemyOrb(x, y, z, dx, dz, speed = 6.8, damage = 14) {
    const mesh = new THREE.Mesh(unitQuad, enemyOrbMat);
    mesh.scale.setScalar(0.75);
    mesh.position.set(x, y, z);
    entitiesGroup.add(mesh);
    enemyProjectiles.push({ mesh, x, z, vx: dx * speed, vz: dz * speed, damage, life: 3.4 });
  }

  function spawnAfterimage() {
    const tex = spriteTex.clone();
    tex.needsUpdate = true;
    tex.offset.copy(spriteTex.offset);
    tex.repeat.copy(spriteTex.repeat);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: activeHero.themeColor || "#c084fc",
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(charScale * activeScaleRatio, charScale * activeScaleRatio),
      mat
    );
    m.position.set(player.x, playerStandee.displayMesh.position.y, player.z);
    m.rotation.copy(playerStandee.displayMesh.rotation);
    entitiesGroup.add(m);
    afterimages.push({ mesh: m, mat, tex, life: 0, dur: 0.26 });
  }

  function updateWaveDirector(dt) {
    const newWave =
      runTime < 35 ? 1 : runTime < 75 ? 2 : runTime < 120 ? 3 : runTime < 165 ? 4 : 5 + Math.floor((runTime - 165) / 55);
    if (newWave !== wave) {
      wave = newWave;
      callbacks.onBanner?.(`第 ${wave} 波来袭！`, "wave");
    }

    if (wave >= 3 && !lichSpawned) {
      lichSpawned = true;
      spawnEnemy("miniboss_lich", { x: 0, z: -13.5 });
    }

    if (wave >= 5 && !dragonSpawned) {
      dragonSpawned = true;
      spawnEnemy("boss_dragon", { x: 0, z: -14.2 });
    }

    mimicTimer -= dt;
    if (mimicTimer <= 0 && wave >= 2) {
      mimicTimer = 42;
      spawnEnemy("mimic");
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      const interval = Math.max(0.55, 1.85 - wave * 0.22);
      spawnTimer = interval;

      const batchSize = wave >= 4 ? 3 : wave >= 2 ? 2 : 1;
      for (let i = 0; i < batchSize; i++) {
        const r = Math.random();
        let type = "minion";
        if (wave === 1) {
          type = r < 0.72 ? "minion" : "rogue";
        } else if (wave === 2) {
          type = r < 0.45 ? "minion" : r < 0.76 ? "rogue" : "warrior";
        } else if (wave === 3) {
          type = r < 0.34 ? "minion" : r < 0.58 ? "rogue" : r < 0.8 ? "warrior" : "mage";
        } else {
          type = r < 0.26 ? "minion" : r < 0.5 ? "rogue" : r < 0.74 ? "warrior" : "mage";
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
    }
    for (const w of pixelWaves) {
      w.mesh.geometry.dispose();
      w.mat.dispose();
      w.tex.dispose();
    }
    for (const ex of pixelExplosions) {
      ex.mesh.geometry.dispose();
      ex.mat.dispose();
      ex.tex.dispose();
    }
    for (const m of meteors) {
      m.telegraph.geometry.dispose();
      m.telegraph.material.dispose();
    }
    for (const lb of lightningBolts) {
      lb.line.geometry.dispose();
      lb.line.material.dispose();
    }
    for (const ai of afterimages) {
      ai.mesh.geometry.dispose();
      ai.mat.dispose();
      ai.tex.dispose();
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
    xpToNext = 55;
    endlessMode = false;
    spawnTimer = 0.6;
    mimicTimer = 38;
    lichSpawned = false;
    dragonSpawned = false;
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
      hurtInvuln: 0,
      hurtFlash: 0,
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
    });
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
      casting: false,
      hurtFlash: 0,
      dashTime: 0,
    });
    mode = "title";
  }

  function enterEndless() {
    endlessMode = true;
    dragonSpawned = false;
    mode = "playing";
    callbacks.onBanner?.("无尽星域模式已开启！", "elite");
  }

  function getSummary() {
    const mins = Math.floor(runTime / 60);
    const secs = Math.floor(runTime % 60);
    return {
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
    bloomPass.setSize(w, h);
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
    const rawDt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now;
    const t = now * 0.001;

    if (mode === "title") {
      arena.updateArena(rawDt, t);
      camYaw = Math.sin(t * 0.22) * 0.45;
      player.dir = angleToDir8(player.facingAngle - camYaw);
      player.frameTimer += rawDt;
      if (player.frameTimer >= 1 / 7) {
        player.frameTimer = 0;
        player.frame++;
      }
      applyPlayerUV("idle", player.dir, player.frame);
      playerStandee.root.position.set(0, 0, 0);
      playerStandee.faceCamera(camYaw, 0);
      playerAuraLight.position.set(0, 3.1, 0);
      camera.position.set(Math.sin(camYaw) * 10.5, 6.2, Math.cos(camYaw) * 10.5);
      camera.lookAt(0, 0.9, -1.2);
      renderScene();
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
    runTime += dt;
    arena.updateArena(dt, t);
    updateWaveDirector(dt);

    if (keys.has("KeyQ")) targetCamYaw -= 1.95 * dt;
    if (keys.has("KeyE")) targetCamYaw += 1.95 * dt;
    camYaw += (targetCamYaw - camYaw) * Math.min(1, dt * 10);

    player.hurtInvuln = Math.max(0, player.hurtInvuln - dt);
    player.hurtFlash = Math.max(0, player.hurtFlash - dt);
    player.dashCd = Math.max(0, player.dashCd - dt);
    player.novaCd = Math.max(0, player.novaCd - dt);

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
    }

    player.dir = angleToDir8(player.facingAngle - camYaw);
    if (player.casting) {
      player.castTime += dt;
      const f = Math.floor(player.castTime * 11);
      if (f >= 8) {
        player.casting = false;
        player.anim = moving ? "running" : "idle";
        player.frame = 0;
      } else {
        player.frame = f;
      }
    } else {
      const nextAnim = player.dashTime > 0 ? "running" : moving ? (stats.moveSpeed > 5.9 ? "running" : "walking") : "idle";
      if (player.anim !== nextAnim) {
        player.anim = nextAnim;
        player.frame = 0;
        player.frameTimer = 0;
      }
      const fps = nextAnim === "running" ? 13 : nextAnim === "walking" ? 11 : 7;
      player.frameTimer += dt;
      if (player.frameTimer >= 1 / fps) {
        player.frameTimer -= 1 / fps;
        player.frame++;
      }
    }

    applyPlayerUV(player.anim, player.dir, player.frame);
    const castHover = player.casting ? Math.sin(Math.min(1, player.castTime / 0.72) * Math.PI) * 0.16 : 0;
    const walkBob = moving && !player.casting ? Math.abs(Math.sin(t * 13)) * 0.045 : 0;
    playerStandee.root.position.set(player.x, 0, player.z);
    playerStandee.faceCamera(camYaw, castHover + walkBob);
    playerAuraLight.position.set(player.x, 3.1, player.z);

    if (player.hurtFlash > 0) {
      playerStandee.displayMat.color.set("#ff8fa3");
      playerStandee.displayMat.emissiveIntensity = 0.65;
    } else if (player.dashTime > 0) {
      playerStandee.displayMat.color.set(activeHero.dashTint || "#e9d5ff");
      playerStandee.displayMat.emissiveIntensity = 0.45;
    } else {
      playerStandee.displayMat.color.set("#ffffff");
      playerStandee.displayMat.emissiveIntensity = 0.22;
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

    // Orbiting Pixel Star Blades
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
          if (Math.hypot(e.x - wx, e.z - wz) < e.radius + 0.5) {
            e.orbitHitCd = 0.32;
            const dx = e.x - player.x;
            const dz = e.z - player.z;
            const d = Math.hypot(dx, dz) || 1;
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
            e.slowFactor = 1 - stats.auraSlow;
            damageEnemy(e, Math.round(stats.auraDps * 0.42), 0, 0, "magic");
          }
        }
      }
    } else {
      frostRing.material.opacity = 0;
    }

    // Star Mines
    for (let i = mines.length - 1; i >= 0; i--) {
      const m = mines[i];
      m.fuse -= dt;
      m.mesh.quaternion.copy(camera.quaternion);
      m.mesh.scale.setScalar(0.85 + Math.sin(t * 25) * 0.18);
      if (m.fuse <= 0) {
        spawnPixelWave(m.x, m.z, 5.4, "violet", 0.42);
        spawnPixelExplosion(m.x, 0.9, m.z, 2.4, false);
        spawnParticles(m.x, 0.6, m.z, 10, 1, 1.1);
        for (const e of enemies) {
          if (!e.dead && Math.hypot(e.x - m.x, e.z - m.z) <= 2.8 + e.radius) {
            damageEnemy(e, m.damage, 0, 0, "magic");
          }
        }
        entitiesGroup.remove(m.mesh);
        mines.splice(i, 1);
      }
    }

    // Player Pixel Starlight Bolts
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
            damageEnemy(e, p.damage, (p.vx / len) * 3.0, (p.vz / len) * 3.0, "normal");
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
      m.telegraph.rotation.z = t * 1.8;
      m.telegraph.scale.setScalar(0.45 + prog * 0.55);

      if (m.elapsed >= m.delay) {
        audio.playMeteor();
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
        m.telegraph.geometry.dispose();
        m.telegraph.material.dispose();
        meteors.splice(i, 1);
      }
    }

    // Update HD-2D Pixel Enemies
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

      e.orbitHitCd = Math.max(0, e.orbitHitCd - dt);
      e.stunTime = Math.max(0, e.stunTime - dt);
      if (e.slowTime > 0) {
        e.slowTime -= dt;
        if (e.slowTime <= 0) e.slowFactor = 1;
      }

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash > 0) {
          e.standee.displayMat.emissive.set("#f3d8ff");
          e.standee.displayMat.emissiveMap = null;
          e.standee.displayMat.emissiveIntensity = 0.55;
        } else {
          e.standee.displayMat.emissive.set("#ffffff");
          e.standee.displayMat.emissiveMap = e.tex;
          e.standee.displayMat.emissiveIntensity = 0.2;
        }
      } else if (e.slowTime > 0) {
        e.standee.displayMat.color.set("#bae6fd");
      } else {
        e.standee.displayMat.color.set("#ffffff");
      }

      e.vx *= Math.pow(0.015, dt);
      e.vz *= Math.pow(0.015, dt);

      const dx = player.x - e.x;
      const dz = player.z - e.z;
      const distToPlayer = Math.hypot(dx, dz) || 0.001;

      if (e.spawnPop > 0) {
        e.spawnPop = Math.max(0, e.spawnPop - dt);
        const popScale = 1 - (e.spawnPop / 0.35) * 0.5;
        e.standee.root.scale.set(popScale, popScale, popScale);
      } else {
        e.standee.root.scale.set(1, 1, 1);
      }

      if (e.stunTime <= 0) {
        const dirX = dx / distToPlayer;
        const dirZ = dz / distToPlayer;
        e.facingAngle = Math.atan2(dx, dz);

        const stopDist = e.cfg.ranged ? e.cfg.attackRange : e.radius + 0.45;
        let moveX = 0;
        let moveZ = 0;
        if (distToPlayer > stopDist) {
          const spd = e.cfg.speed * e.slowFactor;
          moveX = dirX * spd;
          moveZ = dirZ * spd;
        }

        let sepX = 0;
        let sepZ = 0;
        for (let j = 0; j < enemies.length; j++) {
          if (i === j || enemies[j].dead) continue;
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
            e.attackCd = 2.4;
            e.attackAnimTime = 0.45;
            const baseA = Math.atan2(dx, dz);
            for (let k = -2; k <= 2; k++) {
              const a = baseA + k * 0.22;
              spawnEnemyOrb(e.x, 1.6, e.z, Math.sin(a), Math.cos(a), 7.6, 18);
            }
          }
          if (e.specialCd <= 0) {
            e.specialCd = 5.2;
            e.attackAnimTime = 0.6;
            audio.playBossRoar();
            for (let k = 0; k < 3; k++) {
              triggerBossMeteorStrike(
                player.x + (Math.random() - 0.5) * 5.2,
                player.z + (Math.random() - 0.5) * 5.2
              );
            }
            spawnEnemy("minion", { x: e.x + 2.2, z: e.z });
            spawnEnemy("rogue", { x: e.x - 2.2, z: e.z });
          }
        } else if (e.cfg.bossPattern === "lich") {
          e.specialCd -= dt;
          if (e.attackCd <= 0 && distToPlayer <= 13) {
            e.attackCd = 2.3;
            e.attackAnimTime = 0.5;
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2 + t;
              spawnEnemyOrb(e.x, 1.35, e.z, Math.sin(a), Math.cos(a), 6.2, 16);
            }
          }
          if (e.specialCd <= 0) {
            e.specialCd = 6.5;
            spawnEnemy("minion", { x: e.x + 1.8, z: e.z + 1.2 });
            spawnEnemy("minion", { x: e.x - 1.8, z: e.z + 1.2 });
          }
        } else if (e.cfg.ranged && e.attackCd <= 0 && distToPlayer <= e.cfg.attackRange + 2.0) {
          e.attackCd = e.cfg.fireInterval;
          e.attackAnimTime = 0.45;
          spawnEnemyOrb(e.x, 1.15, e.z, dirX, dirZ, 6.4, e.cfg.damage);
        }

        if (distToPlayer <= e.radius + 0.52) {
          damagePlayer(e.cfg.damage);
          e.attackAnimTime = 0.4;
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
        gainXp(g.value);
      }
    }

    // Golden Relic Chests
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
        spawnPixelWave(c.x, c.z, 5.2, "gold", 0.55);
        spawnParticles(c.x, 0.8, c.z, 16, 0, 1.3);
        const healAmt = Math.round(stats.maxHp * 0.3);
        player.hp = Math.min(stats.maxHp, player.hp + healAmt);
        spawnDamageNumber(player.x, 2.0, player.z, `+${healAmt} HP`, "heal");
        openUpgradeDraft("开启黄金遗物宝箱 · 选择珍稀强化！");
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
        w.mesh.geometry.dispose();
        w.mat.dispose();
        w.tex.dispose();
        pixelWaves.splice(i, 1);
        continue;
      }
      const frame = Math.min(w.frames - 1, Math.floor(prog * w.frames));
      w.tex.offset.set(frame / w.frames, 0);
      w.mesh.rotation.z += dt * 0.5;
    }

    // Update 6-Frame Pixel-Art Explosions
    for (let i = pixelExplosions.length - 1; i >= 0; i--) {
      const ex = pixelExplosions[i];
      ex.life += dt;
      const prog = ex.life / ex.dur;
      if (prog >= 1) {
        entitiesGroup.remove(ex.mesh);
        ex.mesh.geometry.dispose();
        ex.mat.dispose();
        ex.tex.dispose();
        pixelExplosions.splice(i, 1);
        continue;
      }
      const frame = Math.min(ex.frames - 1, Math.floor(prog * ex.frames));
      ex.tex.offset.set(frame / ex.frames, 0);
      ex.mesh.quaternion.copy(camera.quaternion);
    }

    // Update Chain Lightning
    for (let i = lightningBolts.length - 1; i >= 0; i--) {
      const lb = lightningBolts[i];
      lb.life += dt;
      if (lb.life >= lb.dur) {
        entitiesGroup.remove(lb.line);
        lb.line.geometry.dispose();
        lb.line.material.dispose();
        lightningBolts.splice(i, 1);
        continue;
      }
      lb.line.material.opacity = 1 - lb.life / lb.dur;
    }

    // Update Dash Afterimages
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const ai = afterimages[i];
      ai.life += dt;
      if (ai.life >= ai.dur) {
        entitiesGroup.remove(ai.mesh);
        ai.mesh.geometry.dispose();
        ai.mat.dispose();
        ai.tex.dispose();
        afterimages.splice(i, 1);
        continue;
      }
      ai.mat.opacity = (1 - ai.life / ai.dur) * 0.52;
    }

    renderScene();

    hudAccum += dt;
    if (hudAccum >= 0.065) {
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
        timeStr: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
        dashCd: player.dashCd,
        dashMax: stats.dashCooldown,
        novaCd: player.novaCd,
        novaMax: stats.novaCooldown,
        boss: activeBoss && !activeBoss.dead
          ? { name: activeBoss.cfg.name, hp: activeBoss.hp, maxHp: activeBoss.maxHp }
          : null,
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
