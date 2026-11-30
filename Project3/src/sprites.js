// High-Craft Pixel-Art Sprite Library (v6):
// 1. Loads 8-dir hero spritesheets (极其猫, Claude酱, 大肥鱼) with auto foot-baseline calibration
// 2. Loads 25 genuine CC0 Ansimuz environment tilesets & parallax backgrounds
// 3. Loads 18 genuine multi-frame Castlevania/Ansimuz + 32-bit Boss pixel-art spritesheets
//    (Soul-ghost & immortal jellyfish permanently removed!)
// 4. Exposes `this.portraitsImg` loaded Image objects for live 60fps animated dialogue portraits!

import { resolveAssetUrl } from "./audio.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function loadImage(relPath) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error(`Failed to load ${relPath}: ${e}`));
    img.src = resolveAssetUrl(relPath);
  });
}

function measureFootY(img, cellW, cellH, row) {
  const { c, ctx } = makeCanvas(cellW, cellH);
  ctx.drawImage(img, 0, row * cellH, cellW, cellH, 0, 0, cellW, cellH);
  const data = ctx.getImageData(0, 0, cellW, cellH).data;
  let maxY = cellH - 1;
  let minY = cellH;
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      if (data[(y * cellW + x) * 4 + 3] > 24) {
        if (y < minY) minY = y;
        maxY = y;
      }
    }
  }
  return { footY: maxY + 1, headY: minY };
}

// Ornate Gothic Starlight Iron Bench (hand-pixelled filigree prop)
function buildBenchSprite() {
  const { c, ctx } = makeCanvas(56, 32);
  px(ctx, 5, 8, 46, 3, "#090b14");
  px(ctx, 6, 9, 44, 2, "#64748b");
  px(ctx, 10, 11, 3, 10, "#475569");
  px(ctx, 18, 11, 2, 10, "#334155");
  px(ctx, 26, 5, 4, 16, "#64748b");
  px(ctx, 36, 11, 2, 10, "#334155");
  px(ctx, 43, 11, 3, 10, "#475569");
  // Golden 4-point star emblem on gothic backrest
  px(ctx, 27, 3, 2, 8, "#fde047");
  px(ctx, 24, 6, 8, 2, "#fde047");
  px(ctx, 27, 6, 2, 2, "#ffffff");
  // Velvet seat cushion & wrought-iron base
  px(ctx, 4, 19, 48, 5, "#090b14");
  px(ctx, 6, 20, 44, 3, "#581c87");
  px(ctx, 8, 20, 40, 1, "#a855f7");
  px(ctx, 8, 24, 4, 8, "#334155");
  px(ctx, 44, 24, 4, 8, "#334155");
  px(ctx, 6, 30, 8, 2, "#0f172a");
  px(ctx, 42, 30, 8, 2, "#0f172a");
  return c;
}

export class SpriteLibrary {
  constructor() {
    this.heroes = {};
    this.portraits = {};
    this.portraitsImg = {};
    this.custom = {};
    this.env = {};
    this.mon = {};
    this.ready = false;
  }

  async loadAll() {
    const heroDefs = [
      { id: "jiqimao", png: "./assets/sprites/jiqimao.png", json: "./assets/sprites/jiqimao.json", portrait: "./assets/portraits/jiqimao.png" },
      { id: "claude", png: "./assets/sprites/claude.png", json: "./assets/sprites/claude.json", portrait: "./assets/portraits/claude.png" },
      { id: "dafeiyu", png: "./assets/sprites/dafeiyu.png", json: "./assets/sprites/dafeiyu.json", portrait: "./assets/portraits/dafeiyu.png" },
    ];

    const envDefs = {
      cliffs_sky: "./assets/env/cliffs/sky.png",
      cliffs_clouds: "./assets/env/cliffs/clouds.png",
      cliffs_sea: "./assets/env/cliffs/sea.png",
      cliffs_far: "./assets/env/cliffs/far-grounds.png",
      cliffs_tiles: "./assets/env/cliffs/tileset.png",
      church_bg: "./assets/env/church/backgrounds.png",
      church_col: "./assets/env/church/column.png",
      church_tiles: "./assets/env/church/tileset.png",
      town_bg: "./assets/env/town/background.png",
      town_mid: "./assets/env/town/middleground.png",
      town_ground: "./assets/env/town/ground.png",
      town_ground_b: "./assets/env/town/ground-b.png",
      town_ground_wall: "./assets/env/town/ground-wall.png",
      town_wood_legs: "./assets/env/town/ground-wood-legs.png",
      town_house_a: "./assets/env/town/house-a.png",
      town_house_b: "./assets/env/town/house-b.png",
      town_house_c: "./assets/env/town/house-c.png",
      town_lamp: "./assets/env/town/street-lamp.png",
      town_wagon: "./assets/env/town/wagon.png",
      town_well: "./assets/env/town/well.png",
      town_sign: "./assets/env/town/sign.png",
      sea_bg: "./assets/env/underwater/background.png",
      sea_mid: "./assets/env/underwater/midground.png",
      sea_props: "./assets/env/underwater/props.png",
      sea_tiles: "./assets/env/underwater/tiles.png",
    };

    const monDefs = {
      // Father Dario (15-frame Castlevania robes + 32-bit golden noodle head / exploded ramen afro!)
      dario_idle: "./assets/monsters/dario_idle.png",
      dario_cast: "./assets/monsters/dario_cast.png",
      dario_exploded: "./assets/monsters/dario_exploded.png",
      // 3 Grand Ocean Bosses (32-bit pixel masterpieces!)
      reef_crab: "./assets/monsters/reef_crab.png",
      angler_king: "./assets/monsters/angler_king.png",
      leviathan: "./assets/monsters/leviathan.png",
      leviathan_soothed: "./assets/monsters/leviathan_soothed.png",
      // 5 Cohesive Ocean & Coastal Monsters (Soul-ghost wraith & immortal star_jelly removed!)
      hermit_crab: "./assets/monsters/hermit_crab.png",
      volt_dart: "./assets/monsters/volt_dart.png",
      puffer_fish: "./assets/monsters/puffer_fish.png",
      puffer_mine: "./assets/monsters/puffer_mine.png",
      abyss_manta: "./assets/monsters/abyss_manta.png",
      coral_brute: "./assets/monsters/coral_brute.png",
      // FX & 3-Stage Bite Gourmet Pixel Foods!
      fx_death: "./assets/monsters/fx_death.png",
      fx_fireball: "./assets/monsters/fx_fireball.png",
      food_mantou: "./assets/monsters/food_mantou.png",
      food_tart: "./assets/monsters/food_tart.png",
      food_taiyaki: "./assets/monsters/food_taiyaki.png",
    };

    await Promise.all([
      ...heroDefs.map(async (def) => {
        const [img, metaRes] = await Promise.all([
          loadImage(def.png),
          fetch(resolveAssetUrl(def.json)),
        ]);
        const meta = await metaRes.json();
        const cellW = meta.spritesheet.cell_size.width;
        const cellH = meta.spritesheet.cell_size.height;
        const rowMap = {};
        for (const r of meta.spritesheet.rows) {
          if (r.type === "animation") {
            const key = `${r.animation}:${r.direction}`;
            rowMap[key] = { row: r.row, count: r.frame_count };
          }
        }
        const idleEast = rowMap["idle:east"] || { row: 0, count: 1 };
        const metrics = measureFootY(img, cellW, cellH, idleEast.row);
        this.heroes[def.id] = { img, cellW, cellH, rowMap, footY: metrics.footY, headY: metrics.headY };
        this.portraits[def.id] = resolveAssetUrl(def.portrait);
      }),
      ...Object.entries(envDefs).map(async ([key, relPath]) => {
        this.env[key] = await loadImage(relPath);
      }),
      ...Object.entries(monDefs).map(async ([key, relPath]) => {
        this.mon[key] = await loadImage(relPath);
      }),
    ]);

    // High-craft 32-bit Portrait Image objects for 60fps Animated Dialogue Box Canvas!
    this.portraits.dario = resolveAssetUrl("./assets/portraits/dario.png");
    this.portraits.dario_exploded = resolveAssetUrl("./assets/portraits/dario_exploded.png");
    const portraitLoads = [
      ["jiqimao", "./assets/portraits/jiqimao.png"],
      ["claude", "./assets/portraits/claude.png"],
      ["dafeiyu", "./assets/portraits/dafeiyu.png"],
      ["dario", "./assets/portraits/dario.png"],
      ["dario_exploded", "./assets/portraits/dario_exploded.png"],
    ];
    await Promise.all(
      portraitLoads.map(async ([k, p]) => {
        this.portraitsImg[k] = await loadImage(p);
      })
    );
    this.custom.bench = buildBenchSprite();

    this.ready = true;
  }

  // Draw a crisp frame from a horizontal strip anchored at bottom-center (x, footY)
  drawStrip(ctx, img, frameCount, frameIdx, x, footY, opts = {}) {
    if (!img) return;
    const fw = Math.floor(img.width / frameCount);
    const fh = img.height;
    const f = ((Math.floor(frameIdx) % frameCount) + frameCount) % frameCount;
    const sx = f * fw;
    const scX = (opts.scaleX || 1) * (opts.flipX ? -1 : 1);
    const scY = opts.scaleY || 1;
    const anchorY = opts.anchorY ?? fh;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(footY));
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (opts.rotate) ctx.rotate(opts.rotate);
    ctx.scale(scX, scY);
    if (opts.flashWhite) ctx.filter = "brightness(2.8) contrast(0.6)";
    ctx.drawImage(img, sx, 0, fw, fh, Math.round(-fw / 2), Math.round(-anchorY), fw, fh);
    ctx.restore();
  }

  // Draw hero at crisp 1:1 native pixel scale anchored at bottom-center (x, footGroundY)
  drawHero(ctx, id, anim, facing, frameIdx, x, footGroundY, opts = {}) {
    const h = this.heroes[id];
    if (!h) return;
    const dir = facing >= 0 ? "east" : "west";
    let entry = h.rowMap[`${anim}:${dir}`];
    let flipX = false;
    if (!entry) {
      entry = h.rowMap[`${anim}:east`] || h.rowMap[`walking:${dir}`] || h.rowMap[`walking:east`] || h.rowMap[`idle:east`];
      if (facing < 0 && (!h.rowMap[`${anim}:west`] || entry === h.rowMap[`${anim}:east`] || entry === h.rowMap[`walking:east`] || entry === h.rowMap[`idle:east`])) {
        flipX = true;
      }
    }
    const f = ((Math.floor(frameIdx) % entry.count) + entry.count) % entry.count;
    const sx = f * h.cellW;
    const sy = entry.row * h.cellH;
    const scaleX = (opts.squashX || 1) * (flipX ? -1 : 1);
    const scaleY = opts.squashY || 1;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(footGroundY));
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (opts.tilt) ctx.rotate(opts.tilt);
    ctx.scale(scaleX, scaleY);
    if (opts.flashWhite) ctx.filter = "brightness(2.8) contrast(0.6)";
    ctx.drawImage(h.img, sx, sy, h.cellW, h.cellH, Math.round(-h.cellW / 2), Math.round(-h.footY), h.cellW, h.cellH);
    ctx.restore();
  }
}
