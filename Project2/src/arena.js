import * as THREE from "three";
import { buildPixelAstrolabeTexture } from "./pixelVfx.js";

export const ARENA_RADIUS = 19.2;

export function buildStarlightArena(scene, assets) {
  const colliders = [];
  const animatedProps = [];
  const torchLights = [];

  // 1. Sky & atmospheric twilight fog (moderately brightened for phone readability!)
  scene.background = new THREE.Color("#17132c");
  scene.fog = new THREE.FogExp2("#1a1533", 0.017);

  // 2. Dave the Diver / Octopath HD-2D warm-vs-cool cinematic dungeon lighting (60 FPS optimized!)
  const ambient = new THREE.AmbientLight("#655b99", 0.56);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight("#dcd8ff", "#3d2d63", 1.08);
  scene.add(hemi);

  const moonKey = new THREE.DirectionalLight("#f4eeff", 1.72);
  moonKey.position.set(19, 19, 9);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.camera.near = 2;
  moonKey.shadow.camera.far = 65;
  const sd = 24;
  moonKey.shadow.camera.left = -sd;
  moonKey.shadow.camera.right = sd;
  moonKey.shadow.camera.top = sd;
  moonKey.shadow.camera.bottom = -sd;
  moonKey.shadow.bias = -0.0004;
  moonKey.shadow.normalBias = 0.02;
  scene.add(moonKey);

  // Moonlight azimuth angle in XZ plane (used to orient alpha-silhouette shadow proxies!)
  const moonAzimuth = Math.atan2(moonKey.position.x, moonKey.position.z);

  const warmFill = new THREE.DirectionalLight("#ffdaab", 0.76);
  warmFill.position.set(-16, 12, -14);
  scene.add(warmFill);

  // 3. Stylized HD-2D Cobblestone Floor (softened painterly PBR so 2D pixel sprites blend seamlessly!)
  const floorMatOpts = {
    color: new THREE.Color("#a59cd8"), // brighter twilight plum-indigo harmony
    roughness: 0.92,
    metalness: 0.02,
  };
  if (assets.textures.cobbleDiff) {
    const diff = assets.textures.cobbleDiff;
    diff.repeat.set(9, 9);
    floorMatOpts.map = diff;
  }
  if (assets.textures.cobbleNor) {
    const nor = assets.textures.cobbleNor;
    nor.repeat.set(9, 9);
    floorMatOpts.normalMap = nor;
    floorMatOpts.normalScale = new THREE.Vector2(0.45, 0.45);
  }
  if (assets.textures.cobbleRough) {
    const rough = assets.textures.cobbleRough;
    rough.repeat.set(9, 9);
    floorMatOpts.roughnessMap = rough;
  }

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(ARENA_RADIUS + 3.2, ARENA_RADIUS + 4.2, 1.4, 48),
    new THREE.MeshStandardMaterial(floorMatOpts)
  );
  floor.position.y = -0.7;
  floor.receiveShadow = true;
  scene.add(floor);

  // Dark outer void moat
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(ARENA_RADIUS + 3.0, 58, 48),
    new THREE.MeshBasicMaterial({ color: "#0a0816", side: THREE.DoubleSide })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = -0.65;
  scene.add(outerRing);

  const astrolabeByHero = {
    jiqimao: buildPixelAstrolabeTexture("jiqimao"),
    dafeiyu: buildPixelAstrolabeTexture("dafeiyu"),
    claude: buildPixelAstrolabeTexture("claude"),
  };
  const borderColorByHero = {
    jiqimao: "#8b6eff",
    dafeiyu: "#38bdf8",
    claude: "#fb923c",
  };
  // 4. Central Crisp Pixel-Art Rotating Astrolabe Circle (colors adapt to active hero!)
  const astrolabe = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 10.5),
    new THREE.MeshBasicMaterial({
      map: astrolabeByHero.jiqimao,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  astrolabe.rotation.x = -Math.PI / 2;
  astrolabe.position.y = 0.025;
  scene.add(astrolabe);

  // Subtle glowing arena boundary runes
  const borderRing = new THREE.Mesh(
    new THREE.RingGeometry(ARENA_RADIUS - 0.15, ARENA_RADIUS + 0.08, 64),
    new THREE.MeshBasicMaterial({
      color: "#8b6eff",
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  borderRing.rotation.x = -Math.PI / 2;
  borderRing.position.y = 0.03;
  scene.add(borderRing);

  function setHeroTheme(heroId) {
    const tex = astrolabeByHero[heroId] || astrolabeByHero.jiqimao;
    if (astrolabe.material.map !== tex) {
      astrolabe.material.map = tex;
      astrolabe.material.needsUpdate = true;
    }
    borderRing.material.color.set(borderColorByHero[heroId] || borderColorByHero.jiqimao);
  }

  // 5. Outer Perimeter Gothic Ruins (KayKit Dungeon Remastered GLBs!)
  const wallSides = 16;
  const wallRingR = ARENA_RADIUS + 1.45;
  const wallCycle = ["wallArched", "wallWindow", "wallCracked", "wallBroken"];

  for (let i = 0; i < wallSides; i++) {
    const a = (i / wallSides) * Math.PI * 2;
    const x = Math.sin(a) * wallRingR;
    const z = -Math.cos(a) * wallRingR;

    // North side (i === 0) gets the Grand Dungeon Archway Gate!
    const key = i === 0 ? "wallDoorway" : wallCycle[i % wallCycle.length];
    const wall = assets.cloneProp(key, i === 0 ? 5.2 : 4.2, { tint: "#b8b4dc" });
    wall.position.set(x, 0, z);
    wall.rotation.y = -a;
    scene.add(wall);

    // Every corner gets an ornate stone pillar + banner + glowing torch/crystal
    if (i % 2 === 0) {
      const pa = a + Math.PI / wallSides;
      const px = Math.sin(pa) * (wallRingR - 0.45);
      const pz = -Math.cos(pa) * (wallRingR - 0.45);
      const pillar = assets.cloneProp("pillarDecorated", 4.8, { tint: "#c5c0e8" });
      pillar.position.set(px, 0, pz);
      pillar.rotation.y = -pa;
      scene.add(pillar);

      // Banner facing inward
      const bannerKey = i % 4 === 0 ? "bannerTripleBlue" : "bannerYellow";
      const banner = assets.cloneProp(bannerKey, 2.3);
      banner.position.set(
        px - Math.sin(pa) * 0.72,
        1.75,
        pz + Math.cos(pa) * 0.72
      );
      banner.rotation.y = -pa;
      scene.add(banner);

      // Alternating glowing astral crystal & flickering dungeon torch (controlled exposure, rich shading!)
      const inwardX = px - Math.sin(pa) * 1.1;
      const inwardZ = pz + Math.cos(pa) * 1.1;
      if (i % 4 === 0) {
        const crystal = assets.cloneProp("energyCrystal", 2.5, {
          tint: "#a992f0",
          emissive: "#5b21b6",
          emissiveIntensity: 0.24,
        });
        crystal.position.set(inwardX, 0, inwardZ);
        crystal.rotation.y = pa * 2;
        scene.add(crystal);
      } else {
        const torch = assets.cloneProp("torchLit", 1.7, {
          tint: "#c8bedd",
          emissive: "#b45309",
          emissiveIntensity: 0.18,
        });
        torch.position.set(px - Math.sin(pa) * 0.78, 2.1, pz + Math.cos(pa) * 0.78);
        torch.rotation.y = -pa;
        scene.add(torch);
      }
    }
  }

  // Grand North Gate twin astral crystal spires (warm antique amber, zero neon blowout!)
  for (const side of [-1, 1]) {
    const spire = assets.cloneProp("energyCrystal", 3.4, {
      tint: "#cfa255",
      emissive: "#78350f",
      emissiveIntensity: 0.12,
    });
    spire.position.set(side * 3.1, 0, -(ARENA_RADIUS + 0.15));
    spire.rotation.y = side * 0.4;
    scene.add(spire);
  }

  // 6. Four Inner Tactical Cover Sanctuaries (with real collision radii for kiting!)
  const sanctuarySpots = [
    { x: -9.4, z: -8.6, prop: "cratesStacked" },
    { x: 9.4, z: -8.6, prop: "barrelDecorated" },
    { x: -9.4, z: 8.6, prop: "rubbleLarge" },
    { x: 9.4, z: 8.6, prop: "cratesStacked" },
  ];

  sanctuarySpots.forEach((spot, idx) => {
    const pillar = assets.cloneProp("pillarDecorated", 4.4, { tint: "#ccc6ee" });
    pillar.position.set(spot.x, 0, spot.z);
    pillar.rotation.y = (idx * Math.PI) / 2;
    scene.add(pillar);
    colliders.push({ x: spot.x, z: spot.z, r: 1.05 });

    // Adjacent tactical dungeon prop
    const ox = spot.x > 0 ? -1.45 : 1.45;
    const oz = spot.z > 0 ? -0.9 : 0.9;
    const clutter = assets.cloneProp(spot.prop, 1.25, { tint: "#c9c4df" });
    clutter.position.set(spot.x + ox, 0, spot.z + oz);
    clutter.rotation.y = idx * 1.1;
    scene.add(clutter);
    colliders.push({ x: spot.x + ox, z: spot.z + oz, r: 0.78 });

    // Enchanted Grab3D Glowing Mushroom Log near outer side (natural mossy tones, subtle glow!)
    const mx = spot.x + (spot.x > 0 ? 1.4 : -1.4);
    const mz = spot.z + (spot.z > 0 ? 1.1 : -1.1);
    const mush = assets.cloneProp("mushroomLog", 0.95, {
      tint: "#98adc9",
      emissive: "#1e3a8a",
      emissiveIntensity: 0.08,
    });
    mush.position.set(mx, 0, mz);
    mush.rotation.y = idx * 1.4;
    scene.add(mush);

    // Triple warm candles at pillar base (warm wax shading, NO white overexposure!)
    const candles = assets.cloneProp("candleTriple", 0.55, {
      tint: "#bfa992",
      emissive: "#7c2d12",
      emissiveIntensity: 0.08,
    });
    candles.position.set(spot.x + (spot.x > 0 ? -0.9 : 0.9), 0, spot.z + (spot.z > 0 ? -1.1 : 1.1));
    scene.add(candles);

    // Floating Grab3D Fairy Lantern orbiting softly above the pillar!
    const lantern = assets.cloneProp("fairyLantern", 1.05, {
      tint: "#bfa988",
      emissive: "#92400e",
      emissiveIntensity: 0.14,
    });
    // Keep bobbing lanterns out of static shadow map so 3D shadow map only needs to bake once!
    lantern.traverse((o) => {
      if (o.isMesh) o.castShadow = false;
    });
    const ly = 3.15;
    const lx = spot.x + (spot.x > 0 ? -1.15 : 1.15);
    const lz = spot.z + (spot.z > 0 ? -1.15 : 1.15);
    lantern.position.set(lx, ly, lz);
    scene.add(lantern);
    animatedProps.push({ mesh: lantern, baseY: ly, phase: idx * 1.5 });

    const light = new THREE.PointLight("#ffd68a", 2.45, 16.5, 1.5);
    light.position.set(lx, ly, lz);
    scene.add(light);
    torchLights.push({ light, base: 2.45, phase: idx * 2.1 });
  });

  // 7. Ambient crisp pixel-cross starry fireflies across the dungeon
  const sparkCanvas = document.createElement("canvas");
  sparkCanvas.width = 8;
  sparkCanvas.height = 8;
  const sctx = sparkCanvas.getContext("2d");
  sctx.fillStyle = "#ffffff";
  sctx.fillRect(3, 1, 2, 6);
  sctx.fillRect(1, 3, 6, 2);
  const sparkTex = new THREE.CanvasTexture(sparkCanvas);
  sparkTex.magFilter = THREE.NearestFilter;
  sparkTex.minFilter = THREE.NearestFilter;

  const starCount = 130;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 2.5 + Math.random() * (ARENA_RADIUS + 2);
    const a = Math.random() * Math.PI * 2;
    starPos[i * 3] = Math.cos(a) * r;
    starPos[i * 3 + 1] = 0.55 + Math.random() * 5.8;
    starPos[i * 3 + 2] = Math.sin(a) * r;
    const col =
      i % 3 === 0
        ? new THREE.Color("#fde68a")
        : i % 3 === 1
          ? new THREE.Color("#c4b5fd")
          : new THREE.Color("#93c5fd");
    starCol[i * 3] = col.r;
    starCol[i * 3 + 1] = col.g;
    starCol[i * 3 + 2] = col.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 0.28,
      map: sparkTex,
      alphaTest: 0.3,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(starField);

  function updateArena(dt, t) {
    astrolabe.rotation.z = t * 0.1;
    starField.rotation.y = t * 0.022;
    for (const p of animatedProps) {
      p.mesh.position.y = p.baseY + Math.sin(t * 2.0 + p.phase) * 0.16;
      p.mesh.rotation.y = t * 0.5 + p.phase;
    }
    for (const tl of torchLights) {
      tl.light.intensity =
        tl.base * (0.9 + Math.sin(t * 7.5 + tl.phase) * 0.06 + Math.sin(t * 13.3 + tl.phase) * 0.04);
    }
  }

  function disposeArena() {
    floor.geometry.dispose();
    floor.material.dispose();
    outerRing.geometry.dispose();
    outerRing.material.dispose();
    astrolabe.geometry.dispose();
    astrolabe.material.dispose();
    Object.values(astrolabeByHero).forEach((tx) => tx.dispose());
    borderRing.geometry.dispose();
    borderRing.material.dispose();
    starGeo.dispose();
    starField.material.dispose();
    sparkTex.dispose();
    if (moonKey.shadow.map) {
      moonKey.shadow.map.dispose();
      moonKey.shadow.map = null;
    }
  }

  return { colliders, updateArena, setHeroTheme, disposeArena, arenaRadius: ARENA_RADIUS, moonAzimuth, moonKey };
}
