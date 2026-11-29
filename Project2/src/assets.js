import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const MODEL_MANIFEST = {
  // KayKit Dungeon Remastered (CC0)
  pillarDecorated: "./assets/models/dungeon/pillar_decorated.gltf.glb",
  pillar: "./assets/models/dungeon/pillar.gltf.glb",
  wallArched: "./assets/models/dungeon/wall_arched.gltf.glb",
  wallCracked: "./assets/models/dungeon/wall_cracked.gltf.glb",
  wallBroken: "./assets/models/dungeon/wall_broken.gltf.glb",
  wallWindow: "./assets/models/dungeon/wall_archedwindow_gated.gltf.glb",
  wallDoorway: "./assets/models/dungeon/wall_doorway.glb",
  torchLit: "./assets/models/dungeon/torch_lit.gltf.glb",
  candleTriple: "./assets/models/dungeon/candle_triple.gltf.glb",
  bannerBlue: "./assets/models/dungeon/banner_patternA_blue.gltf.glb",
  bannerTripleBlue: "./assets/models/dungeon/banner_triple_blue.gltf.glb",
  bannerYellow: "./assets/models/dungeon/banner_patternA_yellow.gltf.glb",
  chestGold: "./assets/models/dungeon/chest_gold.glb",
  rubbleLarge: "./assets/models/dungeon/rubble_large.gltf.glb",
  cratesStacked: "./assets/models/dungeon/crates_stacked.gltf.glb",
  barrelDecorated: "./assets/models/dungeon/barrel_large_decorated.gltf.glb",

  // Grab3D Fantasy Props (CC0)
  energyCrystal: "./assets/models/props/energy-crystal.glb",
  fairyLantern: "./assets/models/props/fairy-lantern.glb",
  mushroomLog: "./assets/models/props/glowing-mushroom-log.glb",

  // Enemies & Boss (KayKit Animated Skeletons CC0 + Grab3D CC0)
  skelMinion: "./assets/models/enemies/Skeleton_Minion.glb",
  skelRogue: "./assets/models/enemies/Skeleton_Rogue.glb",
  skelWarrior: "./assets/models/enemies/Skeleton_Warrior.glb",
  skelMage: "./assets/models/enemies/Skeleton_Mage.glb",
  mimicChest: "./assets/models/enemies/mimic-chest.glb",
  crystalDragon: "./assets/models/enemies/low-poly-dragon.glb",
};

const TEXTURE_MANIFEST = {
  cobbleDiff: { url: "./assets/textures/cobblestone_diff.jpg", srgb: true },
  cobbleNor: { url: "./assets/textures/cobblestone_nor.jpg", srgb: false },
  cobbleRough: { url: "./assets/textures/cobblestone_rough.jpg", srgb: false },
};

function prepShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.roughness !== undefined && m.roughness < 0.6) m.roughness = 0.72;
          if (m.metalness !== undefined && m.metalness > 0.35) m.metalness = 0.35;
          // Prevent built-in GLTF emissive materials (crystals, lanterns, chests) from clipping/overexposing
          if (m.emissiveIntensity !== undefined && m.emissiveIntensity > 0.18) {
            m.emissiveIntensity = 0.16;
          }
        }
      }
    }
  });
}

const ENEMY_MODEL_KEYS = new Set([
  "skelMinion",
  "skelRogue",
  "skelWarrior",
  "skelMage",
  "mimicChest",
  "crystalDragon",
]);

function resolveAsset(url) {
  return typeof window !== "undefined" && window.__resolveAsset ? window.__resolveAsset(url) : url;
}

export async function loadAllAssets(onProgress, opts = {}) {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const skipEnemies = Boolean(opts.skipEnemyModels || (typeof window !== "undefined" && window.__PREBAKED_ENEMIES));
  const modelKeys = Object.keys(MODEL_MANIFEST).filter((k) => {
    if (skipEnemies && ENEMY_MODEL_KEYS.has(k)) return false;
    if (typeof window !== "undefined" && window.__hasAsset && !window.__hasAsset(MODEL_MANIFEST[k])) return false;
    return true;
  });
  const texKeys = Object.keys(TEXTURE_MANIFEST);
  const total = modelKeys.length + texKeys.length;
  let loaded = 0;

  const bump = (label) => {
    loaded++;
    if (onProgress) onProgress(loaded / total, label);
  };

  const models = {};
  const textures = {};

  await Promise.all([
    ...modelKeys.map(async (key) => {
      try {
        const gltf = await gltfLoader.loadAsync(resolveAsset(MODEL_MANIFEST[key]));
        prepShadows(gltf.scene);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const clips = {};
        for (const clip of gltf.animations || []) {
          clips[clip.name] = clip;
        }
        models[key] = {
          scene: gltf.scene,
          animations: gltf.animations || [],
          clips,
          size,
          minY: box.min.y,
          center,
        };
      } catch (err) {
        console.warn(`Model load failed [${key}]:`, err);
        models[key] = null;
      } finally {
        bump(key);
      }
    }),
    ...texKeys.map(async (key) => {
      try {
        const cfg = TEXTURE_MANIFEST[key];
        const tex = await texLoader.loadAsync(resolveAsset(cfg.url));
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        if (cfg.srgb) tex.colorSpace = THREE.SRGBColorSpace;
        textures[key] = tex;
      } catch (err) {
        console.warn(`Texture load failed [${key}]:`, err);
        textures[key] = null;
      } finally {
        bump(key);
      }
    }),
  ]);

  /**
   * Clone a static prop normalized to targetHeight and grounded at y = 0.
   */
  function cloneProp(key, targetHeight = null, opts = {}) {
    const entry = models[key];
    if (!entry) return new THREE.Group();
    const wrapper = new THREE.Group();
    const cloned = entry.scene.clone(true);
    const h = Math.max(0.001, entry.size.y);
    const scale = targetHeight ? targetHeight / h : (opts.scale ?? 1);
    cloned.scale.setScalar(scale);
    cloned.position.set(
      -entry.center.x * scale,
      -entry.minY * scale,
      -entry.center.z * scale
    );

    if (opts.emissive || opts.tint) {
      cloned.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        obj.material = obj.material.clone();
        if (opts.tint) obj.material.color.multiply(new THREE.Color(opts.tint));
        if (opts.emissive) {
          obj.material.emissive = new THREE.Color(opts.emissive);
          obj.material.emissiveIntensity = opts.emissiveIntensity ?? 0.6;
        }
      });
    }
    wrapper.add(cloned);
    return wrapper;
  }

  /**
   * Clone a skinned/animated enemy model (via SkeletonUtils.clone) normalized to targetHeight & grounded at y = 0.
   * Returns { root, model, mixer, clips, materials }.
   */
  function cloneAnimated(key, targetHeight = 1.75, opts = {}) {
    const entry = models[key];
    if (!entry) return null;
    const root = new THREE.Group();
    const cloned = SkeletonUtils.clone(entry.scene);
    const h = Math.max(0.001, entry.size.y);
    const scale = targetHeight / h;
    cloned.scale.setScalar(scale);
    cloned.position.set(
      -entry.center.x * scale,
      -entry.minY * scale,
      -entry.center.z * scale
    );

    const materials = [];
    cloned.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const m = obj.material.clone();
        if (opts.tint) m.color.multiply(new THREE.Color(opts.tint));
        if (opts.emissive) {
          m.emissive = new THREE.Color(opts.emissive);
          m.emissiveIntensity = opts.emissiveIntensity ?? 0.25;
        }
        m.userData.baseEmissive = m.emissive ? m.emissive.clone() : new THREE.Color(0x000000);
        m.userData.baseEmissiveIntensity = m.emissiveIntensity ?? 0;
        obj.material = m;
        materials.push(m);
      }
    });

    root.add(cloned);
    const mixer = entry.animations.length > 0 ? new THREE.AnimationMixer(cloned) : null;
    return {
      root,
      model: cloned,
      mixer,
      clips: entry.clips,
      materials,
    };
  }

  return { models, textures, cloneProp, cloneAnimated };
}
