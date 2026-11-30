// Crisp 640×360 Pure Pixel-Art Renderer Powered by CC0 Ansimuz Tilesets & Backgrounds
// - Zone 0 (sunlit_cliffs): Magic Cliffs CC0 + Animated Glowing Pixel Butterfly
// - Zone 1 (abbey_cloister) & Zone 4 (abyssal_sanctuary): GothicVania Church CC0
// - Zone 2 (whitecliff_harbor): GothicVania Town CC0
// - Zone 3 (sea_cave): Underwater Diving CC0
// - Combat: Full 8-Directional Cat-Claw Scratches (side, uppercut, diag_up, diag_down, down, X-claw, dash-claw)
//           + Rotated Pixel Star-Lance Ranged Throw + Star-Lance Plunge Dive!
// - Zero blurry canvas Chinese text (all text rendered on high-DPI DOM overlay!)

import { PIXEL_ICON_CANVASES } from "./pixelIcons.js";

export const VIEW_W = 640;
export const VIEW_H = 360;

// Verified pixel-exact CC0 tileset slices
const SLICES = {
  // Magic Cliffs tileset.png (928x320)
  cliff_island_lg: { x: 41, y: 24, w: 98, h: 76 },
  cliff_island_sm: { x: 48, y: 121, w: 48, h: 39 },
  cliff_tree: { x: 191, y: 46, w: 123, h: 114 },
  cliff_edge: { x: 36, y: 177, w: 92, h: 111 },
  cliff_grass_a: { x: 192, y: 186, w: 48, h: 38 },
  cliff_grass_b: { x: 256, y: 180, w: 32, h: 44 },
  cliff_dirt_fill: { x: 60, y: 224, w: 48, h: 48 },
  cliff_bridge_l: { x: 583, y: 188, w: 41, h: 30 },
  cliff_bridge_m: { x: 640, y: 187, w: 32, h: 31 },
  cliff_bridge_r: { x: 688, y: 188, w: 41, h: 30 },
  cliff_arch: { x: 752, y: 192, w: 96, h: 112 },

  // GothicVania Church backgrounds.png (624x192)
  church_window: { x: 0, y: 0, w: 160, h: 192 },
  church_lantern_wall: { x: 176, y: 0, w: 128, h: 192 },
  church_altar: { x: 320, y: 0, w: 128, h: 192 },
  church_gargoyle: { x: 464, y: 0, w: 80, h: 192 },
  church_torch: { x: 560, y: 0, w: 64, h: 192 },

  // GothicVania Church tileset.png (336x224)
  church_floor_a: { x: 0, y: 168, w: 48, h: 40 },
  church_floor_b: { x: 64, y: 167, w: 48, h: 41 },
  church_floor_c: { x: 128, y: 167, w: 48, h: 41 },
  church_balustrade: { x: 192, y: 92, w: 80, h: 52 },
  church_brick_a: { x: 64, y: 112, w: 32, h: 32 },
  church_brick_b: { x: 16, y: 112, w: 32, h: 32 },

  // Underwater Diving tiles.png (480x656) & props.png (1024x496)
  sea_floor_wide: { x: 16, y: 108, w: 176, h: 68 },
  sea_floor_a: { x: 208, y: 120, w: 80, h: 56 },
  sea_floor_b: { x: 320, y: 117, w: 80, h: 59 },
  sea_ceil_a: { x: 16, y: 16, w: 80, h: 63 },
  sea_ceil_b: { x: 112, y: 16, w: 80, h: 64 },
  sea_ruin_arches: { x: 752, y: 70, w: 245, h: 186 },
  sea_statue: { x: 432, y: 41, w: 92, h: 231 },
  sea_statue_coral: { x: 596, y: 41, w: 120, h: 231 },
  sea_flora_a: { x: 434, y: 332, w: 46, h: 51 },
  sea_flora_b: { x: 514, y: 327, w: 48, h: 56 },
  sea_flora_c: { x: 614, y: 317, w: 52, h: 67 },
};

function drawSlice(ctx, img, sl, dx, dy, dw = sl.w, dh = sl.h) {
  if (!img) return;
  ctx.drawImage(img, sl.x, sl.y, sl.w, sl.h, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
}

function tileImageH(ctx, img, scrollX, y, drawH = null) {
  if (!img) return;
  const w = img.width;
  const h = drawH || img.height;
  const startX = -(((Math.round(scrollX) % w) + w) % w);
  for (let x = startX; x < VIEW_W; x += w) {
    ctx.drawImage(img, 0, 0, w, img.height, x, Math.round(y), w, h);
  }
}

export class PixelRenderer {
  constructor(canvas, sprites) {
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;
    this.sprites = sprites;
    this.time = 0;

    this.motes = Array.from({ length: 30 }, (_, i) => ({
      x: (i * 193) % VIEW_W,
      y: (i * 107) % VIEW_H,
      vy: -6 - (i % 5) * 3,
      vx: ((i % 3) - 1) * 4,
      phase: i * 1.1,
    }));
  }

  render(game, dt) {
    this.time += Math.max(0, dt);
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const zone = game.zone;
    const camX = Math.round(game.camX + game.shakeX);
    const camY = Math.round(game.camY + game.shakeY);

    this._drawBackground(ctx, zone, camX, game);

    ctx.save();
    ctx.translate(-camX, -camY);

    this._drawProps(ctx, zone, game);
    if (zone.theme === "town" || zone.theme === "underwater") {
      this._drawWaterForeground(ctx, zone, camX);
    }
    this._drawSolids(ctx, zone, game);
    this._drawSpikes(ctx, zone);
    this._drawOceanInteractives(ctx, zone, game);
    this._drawBenches(ctx, zone);
    this._drawInspectables(ctx, zone, game);
    this._drawPickups(ctx, zone, game);
    this._drawKeyItems(ctx, zone, game);
    this._drawExits(ctx, zone, game);
    this._drawStoryActors(ctx, game);

    if (game.boss && game.boss.kind === "kraken_rescue" && !game.boss.dead) {
      this._drawKraken(ctx, game.boss);
    }
    if (game.boss && game.boss.kind === "father_dario" && game.boss.pillars.length > 0) {
      this._drawDarioPillars(ctx, game.boss.pillars);
    }

    this._drawRegularEnemies(ctx, game.enemies);

    if (game.boss && !game.boss.dead) {
      this._drawBoss(ctx, game.boss);
    }

    this._drawCompanions(ctx, game);
    this._drawPlayer(ctx, game.player, game);
    this._drawButterfly(ctx, game);
    this._drawProjectiles(ctx, game.playerProjectiles, game.enemyProjectiles);
    this._drawSonarWaves(ctx, game.sonarWaves || []);
    this._drawHitFx(ctx, game.hitEffects || []);
    this._drawDeathFx(ctx, game.deathEffects || []);
    this._drawParticles(ctx, game.particles);

    ctx.restore();

    this._drawAmbientMotes(ctx, zone, game);
    this._drawVignette(ctx, zone, game);
  }

  // ===========================================================================
  // CC0 Parallax Pixel-Art Backgrounds
  // ===========================================================================
  _drawBackground(ctx, zone, camX, game) {
    const env = this.sprites.env;
    const isDawn = game.flags.dawnCleared;

    if (zone.theme === "cliffs") {
      // Magic Cliffs Environment (Bright Sunlit Sky, Drifting Clouds, Sparkling Sea, Far Cliffs)
      tileImageH(ctx, env.cliffs_sky, camX * 0.02, 0, 304);
      ctx.fillStyle = "#1d5b86";
      ctx.fillRect(0, 290, VIEW_W, 70);
      tileImageH(ctx, env.cliffs_clouds, camX * 0.08 + this.time * 4, 24);
      tileImageH(ctx, env.cliffs_sea, camX * 0.14, 264);
      tileImageH(ctx, env.cliffs_far, camX * 0.24, 184);
      return;
    }

    if (zone.theme === "church" || zone.theme === "sanctuary") {
      // GothicVania Church Nave + Parallax Carved Wall Frieze
      if (isDawn && zone.theme === "sanctuary") {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, "#312e81");
        g.addColorStop(0.45, "#c2410c");
        g.addColorStop(0.85, "#fb923c");
        g.addColorStop(1, "#fef08a");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      } else {
        ctx.fillStyle = zone.theme === "sanctuary" ? "#110a24" : "#150e28";
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        // Subtle gothic vaulted ceiling ribs
        ctx.fillStyle = zone.theme === "sanctuary" ? "#1d123b" : "#21163d";
        for (let i = -1; i < 8; i++) {
          const rx = Math.round(i * 112 - ((camX * 0.18) % 112));
          ctx.fillRect(rx, 22, 18, 92);
          ctx.fillRect(rx + 18, 22, 94, 14);
        }
      }

      // Repeat real GothicVania Church background wall sections at parallax 0.35
      if (env.church_bg) {
        const segs = [SLICES.church_lantern_wall, SLICES.church_gargoyle, SLICES.church_torch, SLICES.church_lantern_wall];
        const totalW = segs.reduce((a, s) => a + s.w, 0);
        const startX = -(((Math.round(camX * 0.35) % totalW) + totalW) % totalW);
        for (let bx = startX; bx < VIEW_W + totalW; ) {
          for (const sl of segs) {
            drawSlice(ctx, env.church_bg, sl, bx, 104);
            bx += sl.w;
          }
        }
        // Subtle atmospheric depth wash matching GothicVania church palette seamlessly
        ctx.fillStyle = isDawn && zone.theme === "sanctuary"
          ? "rgba(251, 146, 60, 0.22)"
          : zone.theme === "sanctuary"
          ? "rgba(18, 12, 34, 0.24)"
          : "rgba(18, 12, 34, 0.14)";
        ctx.fillRect(0, 104, VIEW_W, 200);
      }
      return;
    }

    if (zone.theme === "town") {
      // GothicVania Town Pack (Dusk Harbor Skyline + Town Middleground)
      ctx.fillStyle = "#161a30";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      tileImageH(ctx, env.town_bg, camX * 0.12, 0, 296);
      tileImageH(ctx, env.town_mid, camX * 0.30, 24, 276);
      // Harbor twilight water beneath pier gaps
      ctx.fillStyle = "#0b2038";
      ctx.fillRect(0, 296, VIEW_W, 64);
      return;
    }

    if (zone.theme === "underwater") {
      // Underwater Diving Pack (Deep Sea Sunbeams + Coral Midground)
      ctx.fillStyle = "#062a3d";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      tileImageH(ctx, env.sea_bg, camX * 0.08, 0, 360);
      if (env.sea_mid) {
        const mw = env.sea_mid.width;
        const startX = -(((Math.round(camX * 0.26) % mw) + mw) % mw);
        for (let x = startX; x < VIEW_W; x += mw) {
          ctx.drawImage(env.sea_mid, 0, 152, mw, 360, x, 0, mw, 360);
        }
      }
      ctx.fillStyle = "rgba(4, 20, 38, 0.28)";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      return;
    }
  }

  // ===========================================================================
  // CC0 Pixel-Art Environmental Props
  // ===========================================================================
  _drawProps(ctx, zone, game) {
    const env = this.sprites.env;
    const t = this.time;

    for (const p of zone.props) {
      if (p.kind === "cliff_tree") {
        drawSlice(ctx, env.cliffs_tiles, SLICES.cliff_tree, p.x - 62, p.y - 110);
      } else if (p.kind === "cliff_arch_rock") {
        drawSlice(ctx, env.cliffs_tiles, SLICES.cliff_arch, p.x - 48, p.y - 108);
      } else if (p.kind === "church_window") {
        drawSlice(ctx, env.church_bg, SLICES.church_window, p.x, p.y);
        // Subtle sunlit pixel shaft from gothic window
        const beamGrad = ctx.createLinearGradient(p.x + 20, p.y + 40, p.x + 150, 296);
        beamGrad.addColorStop(0, "rgba(254, 240, 138, 0.14)");
        beamGrad.addColorStop(1, "rgba(254, 240, 138, 0.0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(p.x + 36, p.y + 70);
        ctx.lineTo(p.x + 124, p.y + 70);
        ctx.lineTo(p.x + 178, 296);
        ctx.lineTo(p.x + 62, 296);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === "church_altar") {
        drawSlice(ctx, env.church_bg, SLICES.church_altar, p.x, p.y);
      } else if (p.kind === "church_torch") {
        drawSlice(ctx, env.church_bg, SLICES.church_torch, p.x, p.y);
      } else if (p.kind === "church_column" && env.church_col) {
        ctx.drawImage(env.church_col, Math.round(p.x), Math.round(p.y));
      } else if (p.kind === "church_balustrade") {
        drawSlice(ctx, env.church_tiles, SLICES.church_balustrade, p.x, p.y);
      } else if (p.kind === "cell_bars") {
        const opened = game.flags.dafeiyuJoined;
        ctx.fillStyle = "#0b0816";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        // Stone lintel frame
        ctx.fillStyle = "#3b2c52";
        ctx.fillRect(p.x - 4, p.y - 6, p.w + 8, 10);
        ctx.fillStyle = "#64748b";
        ctx.fillRect(p.x - 2, p.y - 4, p.w + 4, 2);
        if (!opened) {
          for (let bx = p.x + 12; bx < p.x + p.w - 6; bx += 16) {
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(bx - 1, p.y + 4, 6, p.h - 4);
            ctx.fillStyle = "#64748b";
            ctx.fillRect(bx, p.y + 4, 3, p.h - 4);
            ctx.fillStyle = "#cbd5e1";
            ctx.fillRect(bx, p.y + 4, 1, p.h - 4);
          }
          // Crossbar & golden padlock
          ctx.fillStyle = "#334155";
          ctx.fillRect(p.x, p.y + 66, p.w, 6);
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(p.x + p.w / 2 - 5, p.y + 62, 10, 12);
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(p.x + p.w / 2 - 3, p.y + 64, 6, 4);
        } else {
          ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
          ctx.fillRect(p.x + 6, p.y + 6, p.w - 12, p.h - 6);
        }
      } else if (p.kind === "town_house_a" && env.town_house_a) {
        ctx.drawImage(env.town_house_a, Math.round(p.x), Math.round(p.y - env.town_house_a.height));
      } else if (p.kind === "town_house_b" && env.town_house_b) {
        ctx.drawImage(env.town_house_b, Math.round(p.x), Math.round(p.y - env.town_house_b.height));
      } else if (p.kind === "town_house_c" && env.town_house_c) {
        ctx.drawImage(env.town_house_c, Math.round(p.x), Math.round(p.y - env.town_house_c.height));
      } else if (p.kind === "town_wagon" && env.town_wagon) {
        ctx.drawImage(env.town_wagon, Math.round(p.x), Math.round(p.y - env.town_wagon.height));
        // Gourmet pixel pastries (石烤甜馒头, 黄金点心, 草莓奶油塔) displayed on the bazaar wagon!
        const m = this.sprites.mon;
        if (m.food_mantou) ctx.drawImage(m.food_mantou, 0, 0, 16, 16, Math.round(p.x + 22), Math.round(p.y - 44), 16, 16);
        if (m.food_tart) ctx.drawImage(m.food_tart, 0, 0, 16, 16, Math.round(p.x + 40), Math.round(p.y - 44), 16, 16);
        if (m.food_taiyaki) ctx.drawImage(m.food_taiyaki, 0, 0, 16, 16, Math.round(p.x + 58), Math.round(p.y - 44), 16, 16);
      } else if (p.kind === "town_well" && env.town_well) {
        ctx.drawImage(env.town_well, Math.round(p.x), Math.round(p.y - env.town_well.height));
      } else if (p.kind === "town_sign" && env.town_sign) {
        ctx.drawImage(env.town_sign, Math.round(p.x), Math.round(p.y - env.town_sign.height));
      } else if (p.kind === "town_lamp" && env.town_lamp) {
        ctx.drawImage(env.town_lamp, Math.round(p.x - env.town_lamp.width / 2), Math.round(p.y - env.town_lamp.height));
        const flicker = 0.85 + 0.15 * Math.sin(t * 6 + p.x);
        ctx.fillStyle = `rgba(253, 224, 71, ${(0.16 * flicker).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y - env.town_lamp.height + 18, 28, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "sea_ruin_arches") {
        drawSlice(ctx, env.sea_props, SLICES.sea_ruin_arches, p.x, p.y - SLICES.sea_ruin_arches.h);
      } else if (p.kind === "sea_statue") {
        drawSlice(ctx, env.sea_props, SLICES.sea_statue, p.x, p.y - SLICES.sea_statue.h);
      } else if (p.kind === "sea_statue_coral") {
        drawSlice(ctx, env.sea_props, SLICES.sea_statue_coral, p.x, p.y - SLICES.sea_statue_coral.h);
      } else if (p.kind === "sea_flora") {
        drawSlice(ctx, env.sea_props, SLICES.sea_flora_a, p.x - 36, p.y - SLICES.sea_flora_a.h);
        drawSlice(ctx, env.sea_props, SLICES.sea_flora_b, p.x + 8, p.y - SLICES.sea_flora_b.h);
        drawSlice(ctx, env.sea_props, SLICES.sea_flora_c, p.x + 56, p.y - SLICES.sea_flora_c.h);
      } else if (p.kind === "wanted_poster") {
        // Detailed weathered pixel-art timber post + Dario's tattered wanted poster!
        ctx.fillStyle = "#0b1420";
        ctx.fillRect(p.x - 17, p.y - 66, 34, 66);
        ctx.fillStyle = "#3f2718";
        ctx.fillRect(p.x - 15, p.y - 64, 30, 64);
        ctx.fillStyle = "#5c3a21";
        ctx.fillRect(p.x - 14, p.y - 63, 12, 62);
        ctx.fillRect(p.x + 2, p.y - 63, 12, 62);
        // Roof eaves & seaweed moss accents
        ctx.fillStyle = "#26170e";
        ctx.fillRect(p.x - 19, p.y - 69, 38, 6);
        ctx.fillStyle = "#78492a";
        ctx.fillRect(p.x - 17, p.y - 68, 34, 3);
        ctx.fillStyle = "#166534";
        ctx.fillRect(p.x - 15, p.y - 12, 7, 12);
        ctx.fillRect(p.x + 9, p.y - 8, 6, 8);
        if (!game.flags.claudeHeartUnlocked) {
          // Tattered parchment wanted notice pinned with brass tacks
          ctx.fillStyle = "#78350f";
          ctx.fillRect(p.x - 11, p.y - 57, 22, 30);
          ctx.fillStyle = "#fef3c7";
          ctx.fillRect(p.x - 10, p.y - 56, 20, 28);
          ctx.fillStyle = "#fde68a";
          ctx.fillRect(p.x - 10, p.y - 34, 20, 6);
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(p.x - 8, p.y - 53, 16, 4);
          // Mini pixel silhouette of Claude on the poster + text lines
          ctx.fillStyle = "#92400e";
          ctx.fillRect(p.x - 4, p.y - 47, 8, 7);
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(p.x - 7, p.y - 37, 14, 2);
          ctx.fillRect(p.x - 5, p.y - 33, 10, 2);
          // Corner brass tacks
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(p.x - 9, p.y - 55, 2, 2);
          ctx.fillRect(p.x + 7, p.y - 55, 2, 2);
        }
      }
    }
  }

  // ===========================================================================
  // CC0 Pixel-Art Terrain & Platforms
  // ===========================================================================
  _drawSolids(ctx, zone, game) {
    const env = this.sprites.env;

    for (const s of zone.solids) {
      if (s.style === "invisible_wall") continue;
      if (s.gateFlag && game && game.flags[s.gateFlag]) continue;

      if (s.style === "coral_gate") {
        // Destructible Glowing Amethyst-Coral Reef Barrier (shattered by Coral Resonance Conch!)
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 5);
        ctx.fillStyle = "#140e24";
        ctx.fillRect(s.x - 2, s.y, s.w + 4, s.h);
        ctx.fillStyle = "#4c1d95";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        // Layered pixel coral rock strata & glowing violet crystal veins
        for (let y = s.y + 6; y < s.y + s.h - 8; y += 16) {
          ctx.fillStyle = (y / 16) % 2 === 0 ? "#6d28d9" : "#7e22ce";
          ctx.fillRect(s.x + 2, y, s.w - 4, 10);
          ctx.fillStyle = "#c084fc";
          ctx.fillRect(s.x + 4, y + 2, 4, 4);
          ctx.fillStyle = "#f472b6";
          ctx.fillRect(s.x + s.w - 9, y + 4, 5, 4);
        }
        // Central pulsing Golden Resonance Seal
        const midY = Math.round(s.y + s.h * 0.56);
        ctx.fillStyle = `rgba(253, 224, 71, ${(0.32 * pulse).toFixed(2)})`;
        ctx.fillRect(s.x - 4, midY - 16, s.w + 8, 32);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(s.x + 6, midY - 8, s.w - 12, 16);
        ctx.fillStyle = "#140e24";
        ctx.fillRect(s.x + 9, midY - 5, s.w - 18, 10);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(s.x + 11, midY - 3, s.w - 22, 6);
        continue;
      }

      if (s.style === "cliff_grass" && env.cliffs_tiles) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(s.x, s.y - 8, s.w, s.h + 12);
        ctx.clip();
        // Rich cliff earth fill beneath grass cap
        for (let y = s.y + 22; y < s.y + s.h + 16; y += SLICES.cliff_dirt_fill.h) {
          for (let x = s.x; x < s.x + s.w; x += SLICES.cliff_dirt_fill.w) {
            drawSlice(ctx, env.cliffs_tiles, SLICES.cliff_dirt_fill, x, y);
          }
        }
        // Lush Magic Cliffs grass-cap repeating top tiles
        let x = s.x;
        let idx = 0;
        while (x < s.x + s.w) {
          const sl = idx % 2 === 0 ? SLICES.cliff_grass_a : SLICES.cliff_grass_b;
          drawSlice(ctx, env.cliffs_tiles, sl, x, s.y - 4);
          x += sl.w;
          idx++;
        }
        ctx.restore();
        continue;
      }

      if (s.style === "cliff_bridge" && env.cliffs_tiles) {
        drawSlice(ctx, env.cliffs_tiles, SLICES.cliff_bridge_l, s.x, s.y - 8);
        let x = s.x + SLICES.cliff_bridge_l.w;
        const endM = s.x + s.w - SLICES.cliff_bridge_r.w;
        while (x < endM) {
          const stepW = Math.min(SLICES.cliff_bridge_m.w, endM - x);
          ctx.drawImage(
            env.cliffs_tiles,
            SLICES.cliff_bridge_m.x, SLICES.cliff_bridge_m.y, stepW, SLICES.cliff_bridge_m.h,
            Math.round(x), Math.round(s.y - 8), stepW, SLICES.cliff_bridge_m.h
          );
          x += stepW;
        }
        drawSlice(ctx, env.cliffs_tiles, SLICES.cliff_bridge_r, endM, s.y - 8);
        continue;
      }

      if (s.style === "cliff_island" && env.cliffs_tiles) {
        drawSlice(ctx, env.cliffs_tiles, SLICES.cliff_island_lg, s.x - 1, s.y - 6, s.w + 2, 74);
        continue;
      }

      if ((s.style === "church_stone" || s.style === "church_ledge" || s.style === "church_wall" || s.style === "church_ceiling") && env.church_tiles) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(s.x, s.y, s.w, s.h);
        ctx.clip();
        if (s.style === "church_stone") {
          const tops = [SLICES.church_floor_a, SLICES.church_floor_b, SLICES.church_floor_c];
          for (let x = s.x, i = 0; x < s.x + s.w; x += 48, i++) {
            drawSlice(ctx, env.church_tiles, tops[i % 3], x, s.y);
          }
          for (let y = s.y + 38; y < s.y + s.h; y += 32) {
            for (let x = s.x; x < s.x + s.w; x += 32) {
              drawSlice(ctx, env.church_tiles, SLICES.church_brick_a, x, y);
            }
          }
        } else if (s.style === "church_ledge") {
          const tops = [SLICES.church_floor_a, SLICES.church_floor_b, SLICES.church_floor_c];
          for (let x = s.x, i = 0; x < s.x + s.w; x += 48, i++) {
            drawSlice(ctx, env.church_tiles, tops[i % 3], x, s.y);
          }
          ctx.fillStyle = "#0b0716";
          ctx.fillRect(s.x, s.y + s.h - 2, s.w, 2);
        } else {
          for (let y = s.y; y < s.y + s.h; y += 32) {
            for (let x = s.x; x < s.x + s.w; x += 32) {
              const sl = ((Math.floor(x / 32) + Math.floor(y / 32)) % 2 === 0) ? SLICES.church_brick_a : SLICES.church_brick_b;
              drawSlice(ctx, env.church_tiles, sl, x, y);
            }
          }
        }
        ctx.restore();
        continue;
      }

      if ((s.style === "town_cobble" || s.style === "town_pier" || s.style === "town_wood") && env.town_ground) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(s.x, s.y, s.w, s.h);
        ctx.clip();
        if (s.style === "town_wood") {
          for (let x = s.x; x < s.x + s.w; x += 16) {
            ctx.drawImage(env.town_ground, 0, 0, 16, 12, Math.round(x), Math.round(s.y), 16, 12);
          }
          ctx.fillStyle = "#1a1118";
          ctx.fillRect(s.x, s.y + 12, s.w, 2);
          ctx.fillStyle = "#5c3a21";
          ctx.fillRect(s.x + 6, s.y + 10, 6, 4);
          ctx.fillRect(s.x + s.w - 12, s.y + 10, 6, 4);
        } else if (s.style === "town_pier") {
          for (let x = s.x; x < s.x + s.w; x += 16) {
            ctx.drawImage(env.town_ground_b || env.town_ground, 0, 0, 16, 20, Math.round(x), Math.round(s.y), 16, 20);
          }
          // Wooden pier support pilings extending down
          if (env.town_wood_legs) {
            for (let y = s.y + 18; y < s.y + s.h; y += 16) {
              for (let x = s.x; x < s.x + s.w; x += 32) {
                ctx.drawImage(env.town_wood_legs, Math.round(x), Math.round(y));
              }
            }
          }
        } else {
          // Town cobblestone street
          for (let x = s.x, i = 0; x < s.x + s.w; x += 16, i++) {
            const tile = i % 2 === 0 ? env.town_ground : (env.town_ground_b || env.town_ground);
            ctx.drawImage(tile, Math.round(x), Math.round(s.y));
          }
          if (env.town_ground_wall) {
            for (let y = s.y + 44; y < s.y + s.h; y += 32) {
              for (let x = s.x; x < s.x + s.w; x += 32) {
                ctx.drawImage(env.town_ground_wall, Math.round(x), Math.round(y));
              }
            }
          }
        }
        ctx.restore();
        continue;
      }

      if ((s.style === "sea_coral" || s.style === "sea_ceiling" || s.style === "sea_island") && env.sea_tiles) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(s.x, s.y, s.w, s.h);
        ctx.clip();
        if (s.style === "sea_ceiling") {
          for (let x = s.x, i = 0; x < s.x + s.w; x += 80, i++) {
            drawSlice(ctx, env.sea_tiles, i % 2 === 0 ? SLICES.sea_ceil_a : SLICES.sea_ceil_b, x, s.y - 36);
          }
        } else if (s.style === "sea_island") {
          for (let x = s.x; x < s.x + s.w; x += 80) {
            drawSlice(ctx, env.sea_tiles, SLICES.sea_floor_a, x, s.y - 4);
          }
          ctx.fillStyle = "#041624";
          ctx.fillRect(s.x, s.y + s.h - 2, s.w, 2);
        } else {
          ctx.fillStyle = "#072033";
          ctx.fillRect(s.x, s.y, s.w, s.h);
          for (let x = s.x, i = 0; x < s.x + s.w; x += 80, i++) {
            drawSlice(ctx, env.sea_tiles, i % 2 === 0 ? SLICES.sea_floor_a : SLICES.sea_floor_b, x, s.y - 4);
          }
          for (let y = s.y + 46; y < s.y + s.h; y += 36) {
            for (let x = s.x; x < s.x + s.w; x += 80) {
              ctx.drawImage(env.sea_tiles, 208, 146, 80, 30, Math.round(x), Math.round(y), 80, 36);
            }
          }
        }
        ctx.restore();
        continue;
      }

      // Fallback crisp stone
      ctx.fillStyle = "#1b1d2e";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(s.x, s.y, s.w, 3);
    }
  }

  _drawSpikes(ctx, zone) {
    for (const sp of zone.spikes) {
      const col = sp.kind === "coral_spikes" ? "#c084fc" : "#94a3b8";
      const tip = sp.kind === "coral_spikes" ? "#f5d0fe" : "#f8fafc";
      for (let x = sp.x; x < sp.x + sp.w - 6; x += 12) {
        ctx.fillStyle = "#090a14";
        ctx.beginPath();
        ctx.moveTo(x, sp.y + sp.h);
        ctx.lineTo(x + 6, sp.y - 2);
        ctx.lineTo(x + 12, sp.y + sp.h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x + 2, sp.y + sp.h);
        ctx.lineTo(x + 6, sp.y + 1);
        ctx.lineTo(x + 10, sp.y + sp.h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = tip;
        ctx.fillRect(x + 5, sp.y + 1, 2, 3);
      }
    }
  }

  // ===========================================================================
  // Special Ocean Interactive Gameplay Elements (Geysers, Pearl Clams, Conches, Bounce Bubbles!)
  // ===========================================================================
  _drawOceanInteractives(ctx, zone, game) {
    const t = this.time;

    // 1. Thermal Current Geysers (Rising translucent cyan bubble columns!)
    for (const g of zone.geysers || []) {
      const topY = g.y - g.h;
      // Soft shimmering current shaft
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fillRect(Math.round(g.x - g.w / 2), Math.round(topY), g.w, g.h);
      ctx.fillStyle = "rgba(186, 230, 253, 0.22)";
      ctx.fillRect(Math.round(g.x - g.w / 4), Math.round(topY + 12), Math.round(g.w / 2), g.h - 12);
      // Rising pixel chevron & bubble stream at 60fps
      for (let i = 0; i < 8; i++) {
        const prog = ((t * 1.45 + i / 8) % 1);
        const by = Math.round(g.y - prog * g.h);
        const bx = Math.round(g.x + Math.sin(t * 5 + i * 1.7) * (g.w * 0.28));
        ctx.fillStyle = i % 2 === 0 ? "#e0f2fe" : "#7dd3fc";
        ctx.fillRect(bx - 2, by - 2, 4, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(bx - 1, by - 1, 2, 2);
      }
      // Rising upward pixel current arrows
      for (let a = 0; a < 3; a++) {
        const prog = ((t * 1.1 + a / 3) % 1);
        const ay = Math.round(g.y - 16 - prog * (g.h - 24));
        ctx.fillStyle = "rgba(224, 242, 254, 0.65)";
        ctx.fillRect(Math.round(g.x - 6), ay + 2, 4, 2);
        ctx.fillRect(Math.round(g.x - 2), ay, 4, 2);
        ctx.fillRect(Math.round(g.x + 2), ay + 2, 4, 2);
      }
      // Seabed volcanic vent base
      ctx.fillStyle = "#140e24";
      ctx.fillRect(Math.round(g.x - 16), Math.round(g.y - 8), 32, 10);
      ctx.fillStyle = "#0e7490";
      ctx.fillRect(Math.round(g.x - 14), Math.round(g.y - 6), 28, 6);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(Math.round(g.x - 10), Math.round(g.y - 6), 20, 2);
    }

    // 2. Giant Glowing Pearl Clams (Slash or [F] to pop open for snacks / Star-Soul!)
    for (const cl of zone.clams || []) {
      const ico = cl.opened ? PIXEL_ICON_CANVASES.clam_open : PIXEL_ICON_CANVASES.clam_closed;
      if (!cl.opened) {
        const pulse = 0.20 + 0.12 * Math.sin(t * 4.5 + cl.x);
        ctx.fillStyle = `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(Math.round(cl.x), Math.round(cl.y - 10), 20, 0, Math.PI * 2);
        ctx.fill();
      }
      if (ico) {
        ctx.drawImage(ico, Math.round(cl.x - ico.width), Math.round(cl.y - ico.height * 2 + 2), ico.width * 2, ico.height * 2);
      }
      if (!cl.opened) {
        // Twinkling pearl glint inviting interaction
        const gy = Math.round(cl.y - 24 + Math.sin(t * 5 + cl.x) * 2);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(Math.round(cl.x - 3), gy, 7, 1);
        ctx.fillRect(Math.round(cl.x), gy - 3, 1, 7);
      }
    }

    // 3. Coral Resonance Conch Pedestal (Blow to shatter the Coral Reef Barrier!)
    for (const cn of zone.conches || []) {
      // Carved coral plinth
      ctx.fillStyle = "#140e24";
      ctx.fillRect(Math.round(cn.x - 14), Math.round(cn.y - 14), 28, 14);
      ctx.fillStyle = "#4c1d95";
      ctx.fillRect(Math.round(cn.x - 12), Math.round(cn.y - 12), 24, 12);
      ctx.fillStyle = "#a855f7";
      ctx.fillRect(Math.round(cn.x - 10), Math.round(cn.y - 12), 20, 3);
      const bob = Math.round(Math.sin(t * 4.5) * 2.5);
      const glow = cn.activated ? "rgba(56, 189, 248, 0.28)" : "rgba(253, 224, 71, 0.34)";
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(Math.round(cn.x), Math.round(cn.y - 24 + bob), 18, 0, Math.PI * 2);
      ctx.fill();
      const cIco = PIXEL_ICON_CANVASES.conch_abyss;
      if (cIco) {
        ctx.drawImage(cIco, Math.round(cn.x - 12), Math.round(cn.y - 36 + bob), 24, 24);
      }
    }

    // 4. Elastic Ocean Bounce Bubbles (Replaces immortal jellyfish — pure & cohesive!)
    for (const bb of zone.bubbles || []) {
      const floatY = bb.y + Math.sin(t * 3.0 + bb.x * 0.05) * 6;
      const sq = bb.bounce || 0;
      const rx = bb.r * (1 + sq * 0.34);
      const ry = bb.r * (1 - sq * 0.26);
      ctx.save();
      ctx.translate(Math.round(bb.x), Math.round(floatY));
      ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Crisp pixel specular crescent highlight
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(-rx * 0.45), Math.round(-ry * 0.55), 4, 2);
      ctx.fillRect(Math.round(-rx * 0.6), Math.round(-ry * 0.35), 2, 3);
      ctx.restore();
    }
  }

  _drawKeyItems(ctx, zone, game) {
    const t = this.time;
    const bob = Math.round(Math.sin(t * 4.2) * 3.5);
    for (const ki of zone.keyItems || []) {
      if (game.flags[ki.flag]) continue;
      // Golden rotating pixel starlight halo
      ctx.fillStyle = "rgba(253, 224, 71, 0.30)";
      ctx.beginPath();
      ctx.arc(Math.round(ki.x), Math.round(ki.y + bob), 18 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const ang = t * 2.6 + (i * Math.PI) / 2;
        ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#ffffff";
        ctx.fillRect(Math.round(ki.x + Math.cos(ang) * 15 - 1), Math.round(ki.y + bob + Math.sin(ang) * 15 - 1), 3, 3);
      }
      const ico = PIXEL_ICON_CANVASES[ki.icon];
      if (ico) {
        ctx.drawImage(ico, Math.round(ki.x - 12), Math.round(ki.y - 12 + bob), 24, 24);
      }
    }
  }

  _drawSonarWaves(ctx, waves) {
    for (const w of waves) {
      const prog = 1 - w.life / w.maxLife;
      const r = 16 + prog * w.maxR;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(Math.round(w.x), Math.round(w.y), r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(w.x), Math.round(w.y), Math.max(4, r - 10), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawBenches(ctx, zone) {
    const benchImg = this.sprites.custom.bench;
    for (const b of zone.benches) {
      ctx.fillStyle = "rgba(253, 224, 71, 0.14)";
      ctx.beginPath();
      ctx.arc(b.x, b.y - 16, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(benchImg, Math.round(b.x - 28), Math.round(b.y - 32));
    }
  }

  _drawInspectables(ctx, zone, game) {
    const bob = Math.round(Math.sin(this.time * 3.8) * 3);
    for (const ins of zone.inspectables || []) {
      const read = game.inspectedLore.has(ins.id);
      // Hand-pixelled carved stone tablet / wooden signpost with bevels & moss
      ctx.fillStyle = "#0b0d17";
      ctx.fillRect(ins.x - 10, ins.y - 25, 20, 25);
      ctx.fillStyle = "#334155";
      ctx.fillRect(ins.x - 8, ins.y - 23, 16, 23);
      ctx.fillStyle = "#475569";
      ctx.fillRect(ins.x - 7, ins.y - 22, 12, 18);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(ins.x - 8, ins.y - 24, 16, 2);
      // Carved rune lines on tablet
      ctx.fillStyle = read ? "#64748b" : "#fde047";
      ctx.fillRect(ins.x - 4, ins.y - 18, 8, 2);
      ctx.fillRect(ins.x - 5, ins.y - 14, 10, 2);
      ctx.fillRect(ins.x - 3, ins.y - 10, 6, 2);
      // Base plinth
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(ins.x - 11, ins.y - 4, 22, 4);
      // Shimmering floating lore star above tablet
      ctx.fillStyle = read ? "rgba(148, 163, 184, 0.25)" : "rgba(253, 224, 71, 0.28)";
      ctx.beginPath();
      ctx.arc(ins.x, ins.y - 34 + bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = read ? "#94a3b8" : "#fef08a";
      ctx.fillRect(ins.x - 4, ins.y - 35 + bob, 8, 2);
      ctx.fillRect(ins.x - 1, ins.y - 38 + bob, 2, 8);
    }
  }

  _drawPickups(ctx, zone, game) {
    const bob = Math.round(Math.sin(this.time * 4.2) * 3);
    const m = this.sprites.mon;
    for (const pk of zone.pickups) {
      if (game.collectedPickups.has(pk.id)) continue;
      const strip = pk.kind === "tart" ? m.food_tart : pk.kind === "mantou" ? m.food_mantou : m.food_taiyaki;
      ctx.fillStyle = "rgba(253, 224, 71, 0.28)";
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      if (strip) {
        // Draw frame 0 (Whole gourmet pixel snack!) at crisp 1.25x (20x20)
        ctx.drawImage(strip, 0, 0, 16, 16, Math.round(pk.x - 10), Math.round(pk.y - 10 + bob), 20, 20);
      }
    }
  }

  _drawExits(ctx, zone, game) {
    for (const ex of zone.exits) {
      const locked = ex.requireFlag && !game.flags[ex.requireFlag];
      const pulse = 0.22 + 0.14 * Math.sin(this.time * 3.5);
      ctx.fillStyle = locked ? "rgba(244, 63, 94, 0.22)" : `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
      ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
    }
  }

  // ===========================================================================
  // Animated Glowing Pixel Star-Butterfly (Opening Chase & Dawn Epilogue!)
  // ===========================================================================
  _drawButterfly(ctx, game) {
    const b0 = PIXEL_ICON_CANVASES.butterfly_0;
    const b1 = PIXEL_ICON_CANVASES.butterfly_1;
    if (!b0 || !b1) return;

    let bx = null;
    let by = null;
    if (game.zone.id === "sunlit_cliffs" && game.butterfly) {
      bx = game.butterfly.x;
      by = game.butterfly.y + Math.sin(this.time * 5.2) * 6;
    } else if (game.zone.id === "abyssal_sanctuary" && game.flags.dawnCleared) {
      bx = game.player.x + Math.sin(this.time * 1.4) * 76;
      by = game.player.y - 68 + Math.cos(this.time * 3.1) * 14;
    }
    if (bx === null) return;

    const frame = Math.floor(this.time * 10) % 2 === 0 ? b0 : b1;
    // Soft glowing pixel halo around the butterfly
    ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
    ctx.beginPath();
    ctx.arc(Math.round(bx), Math.round(by), 16 + Math.sin(this.time * 6) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(253, 224, 71, 0.25)";
    ctx.fillRect(Math.round(bx - 10 + Math.sin(this.time * 8) * 4), Math.round(by + 8), 2, 2);
    ctx.fillRect(Math.round(bx + 8 - Math.cos(this.time * 7) * 4), Math.round(by - 8), 2, 2);

    ctx.drawImage(frame, Math.round(bx - frame.width / 2), Math.round(by - frame.height / 2));
  }

  // ===========================================================================
  // Story Actors — Sequential Companion Unlocks!
  //   Zone 1 (abbey_cloister): Claude酱 FIRST (No Dafeiyu here!)
  //   Zone 3 (sea_cave OCEAN): 大肥鱼 SECOND right inside the sunken ocean ruins!
  // ===========================================================================
  _drawStoryActors(ctx, game) {
    const z = game.zone.id;
    const f = this.time * 5.5;
    const darioIdle = this.sprites.mon.dario_idle;
    if (z === "abbey_cloister") {
      if (!game.flags.darioLeftBelfry) {
        this.sprites.drawStrip(ctx, darioIdle, 6, this.time * 5, 515, 296, { flipX: true, anchorY: 91 });
        this.sprites.drawHero(ctx, "claude", "idle", -1, f, 585, 296);
      }
      if (!game.flags.reefCrabDefeated) {
        this.sprites.drawHero(ctx, "claude", "idle", -1, f, 1310, 184);
      } else if (!game.flags.claudeJoined) {
        this.sprites.drawHero(ctx, "claude", "idle", -1, f, 1760, 296);
      } else if (!game.flags.darioGateCleared) {
        this.sprites.drawStrip(ctx, darioIdle, 6, this.time * 5, 2145, 296, { anchorY: 91 });
      }
    }
    if (z === "sea_cave" && !game.flags.dafeiyuJoined) {
      // 大肥鱼 waiting in the sunken ocean ruins!
      const dfx = 1445;
      const dfy = 296;
      const eating = game.dafeiyuStoryEatTimer > 0;
      const chompBob = eating ? Math.sin(this.time * 22) * 1.2 : 0;
      this.sprites.drawHero(ctx, "dafeiyu", "idle", -1, f, dfx, dfy + chompBob);
      if (eating) {
        const el = 2.4 - game.dafeiyuStoryEatTimer;
        const stage = el < 0.7 ? 0 : el < 1.45 ? 1 : 2;
        const hp = 0.35 + Math.sin(((el % 0.42) / 0.42) * Math.PI) * 0.65;
        this._drawHandHeldEating(ctx, "dafeiyu", dfx, dfy + chompBob, -1, "mantou", stage, hp);
      }
    }
    if (z === "abyssal_sanctuary" && !game.flags.finalDarioStarted && !game.boss) {
      this.sprites.drawStrip(ctx, darioIdle, 6, this.time * 5, 780, 296, { anchorY: 91 });
    }
  }

  _drawStatusAura(ctx, e) {
    if (e.markedTimer > 0) {
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 1.5;
      const cy = e.y - e.h / 2;
      ctx.beginPath();
      ctx.arc(Math.round(e.x), Math.round(cy), 16 + Math.sin(this.time * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (e.wetTimer > 0) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(Math.round(e.x - 10), Math.round(e.y - e.h - 4 + Math.sin(this.time * 7) * 2), 3, 3);
      ctx.fillRect(Math.round(e.x + 8), Math.round(e.y - e.h - 2 + Math.cos(this.time * 7) * 2), 3, 3);
    }
  }

  _drawRegularEnemies(ctx, enemies) {
    const m = this.sprites.mon;
    for (const e of enemies) {
      if (e.dead) continue;
      const flash = e.flashTimer > 0;
      const f = e.animFrame;
      const jx = e.hurtJitter > 0 ? Math.sin(this.time * 75) * 4.5 : 0;
      const sx = e.squashX || 1;
      const sy = e.squashY || 1;
      const ex = e.x + jx;

      if (e.type === "hermit_crab") {
        this.sprites.drawStrip(ctx, m.hermit_crab, 4, f, ex, e.y, { flipX: e.facing > 0, scaleX: sx, scaleY: sy, flashWhite: flash, anchorY: 31 });
      } else if (e.type === "volt_eel") {
        ctx.fillStyle = e.sparkFlash > 0 ? "rgba(253, 224, 71, 0.34)" : "rgba(253, 224, 71, 0.14)";
        ctx.beginPath();
        ctx.ellipse(Math.round(ex), Math.round(e.y - 10), 22, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        this.sprites.drawStrip(ctx, m.volt_dart, 4, f * 1.2, ex, e.y, { flipX: e.facing > 0, scaleX: sx, scaleY: sy, flashWhite: flash, anchorY: 19 });
        // Crisp pixel lightning arcs synchronized with sound.playElectricSpark()!
        if (e.sparkFlash > 0 || Math.floor(this.time * 12 + e.id) % 5 === 0) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(Math.round(ex - 16), Math.round(e.y - 12));
          ctx.lineTo(Math.round(ex - 6), Math.round(e.y - 18));
          ctx.lineTo(Math.round(ex + 2), Math.round(e.y - 6));
          ctx.lineTo(Math.round(ex + 15), Math.round(e.y - 14));
          ctx.stroke();
        }
      } else if (e.type === "spiky_puffer") {
        if (e.puffed) {
          const pulse = (1 + Math.sin(this.time * 18) * 0.06);
          ctx.fillStyle = "rgba(244, 63, 94, 0.24)";
          ctx.beginPath();
          ctx.arc(Math.round(ex), Math.round(e.y - 18), 24, 0, Math.PI * 2);
          ctx.fill();
          this.sprites.drawStrip(ctx, m.puffer_mine, 1, 0, ex, e.y + 3, { scaleX: pulse * sx, scaleY: pulse * sy, flashWhite: flash, anchorY: 44 });
        } else {
          this.sprites.drawStrip(ctx, m.puffer_fish, 4, f, ex, e.y, { flipX: e.facing > 0, scaleX: sx, scaleY: sy, flashWhite: flash, anchorY: 32 });
        }
      } else if (e.type === "abyss_manta") {
        this.sprites.drawStrip(ctx, m.abyss_manta, 4, f, ex, e.y, { flipX: e.facing > 0, scaleX: sx, scaleY: sy, flashWhite: flash, anchorY: 30 });
      } else if (e.type === "coral_brute") {
        this.sprites.drawStrip(ctx, m.coral_brute, 4, f * 0.75, ex, e.y + 2, { flipX: e.facing > 0, scaleX: sx, scaleY: sy, flashWhite: flash, anchorY: 48 });
        if (e.guarding) {
          // Faceted crystal coral shield matching metal/shell guard clang SFX!
          const shieldX = Math.round(ex + e.facing * 22);
          const shieldY = Math.round(e.y - 22);
          ctx.fillStyle = "#140e24";
          ctx.fillRect(shieldX - 4, shieldY - 15, 8, 30);
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(shieldX - 3, shieldY - 13, 6, 26);
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(shieldX - 1, shieldY - 11, 2, 22);
        }
      }
      this._drawStatusAura(ctx, e);
    }
  }

  _drawKraken(ctx, boss) {
    const t = this.time;
    for (const sh of boss.shackles) {
      if (sh.broken) continue;
      for (let seg = 0; seg < 14; seg++) {
        const ty = 320 - seg * 13;
        const sway = Math.sin(t * 3.2 + sh.sway + seg * 0.35) * (6 + seg * 0.6);
        const r = Math.max(5, 16 - seg * 0.75);
        ctx.fillStyle = "#1e1038";
        ctx.beginPath();
        ctx.arc(sh.x + sway, ty, r + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#6d28d9";
        ctx.beginPath();
        ctx.arc(sh.x + sway, ty, r, 0, Math.PI * 2);
        ctx.fill();
        if (seg % 2 === 0) {
          ctx.fillStyle = "#c084fc";
          ctx.fillRect(Math.round(sh.x + sway - r * 0.6), Math.round(ty), 3, 3);
        }
      }
      ctx.save();
      if (sh.flashTimer > 0) ctx.filter = "brightness(3)";
      ctx.fillStyle = "rgba(253, 224, 71, 0.25)";
      ctx.beginPath();
      ctx.arc(sh.x, sh.y - 16, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(Math.round(sh.x - 18), Math.round(sh.y - 28), 36, 22);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(Math.round(sh.x - 16), Math.round(sh.y - 26), 32, 18);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(Math.round(sh.x - 14), Math.round(sh.y - 24), 28, 4);
      const pct = Math.max(0, sh.hp / sh.maxHp);
      ctx.fillStyle = "#090a14";
      ctx.fillRect(Math.round(sh.x - 18), Math.round(sh.y - 38), 36, 5);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(Math.round(sh.x - 17), Math.round(sh.y - 37), Math.round(34 * pct), 3);
      ctx.restore();
    }
  }

  _drawDarioPillars(ctx, pillars) {
    for (const p of pillars) {
      if (p.warnTimer > 0) {
        const blink = Math.floor(this.time * 18) % 2 === 0;
        ctx.fillStyle = blink ? "rgba(253, 224, 71, 0.26)" : "rgba(249, 115, 22, 0.14)";
        ctx.fillRect(Math.round(p.x - p.w / 2), 24, p.w, 272);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(Math.round(p.x - p.w / 2), 292, p.w, 4);
      } else {
        ctx.fillStyle = "rgba(245, 158, 11, 0.65)";
        ctx.fillRect(Math.round(p.x - p.w / 2), 24, p.w, 272);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(Math.round(p.x - p.w / 4), 24, p.w / 2, 272);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(p.x - 3), 24, 6, 272);
      }
    }
  }

  _drawBoss(ctx, boss) {
    if (boss.kind === "kraken_rescue") return;
    const m = this.sprites.mon;
    const flash = boss.flashTimer > 0;
    const f = boss.animFrame;
    const jx = boss.hurtJitter > 0 ? Math.sin(this.time * 80) * 5 : 0;
    const bx = boss.x + jx;
    const bsx = boss.squashX || 1;
    const bsy = boss.squashY || 1;

    // Boss dash/charge/lunge kinetic afterimages!
    if (boss.afterimages && boss.afterimages.length > 0) {
      const aImg = boss.kind === "reef_crab" ? m.reef_crab : boss.kind === "angler_king" ? m.angler_king : boss.kind === "leviathan" ? m.leviathan : null;
      const aAnchor = boss.kind === "reef_crab" ? 75 : boss.kind === "angler_king" ? 78 : 86;
      if (aImg) {
        for (const ai of boss.afterimages) {
          this.sprites.drawStrip(ctx, aImg, 1, 0, ai.x, ai.y, {
            flipX: ai.facing > 0,
            alpha: (ai.life / ai.maxLife) * 0.36,
            flashWhite: true,
            anchorY: aAnchor,
          });
        }
      }
    }

    if (boss.kind === "reef_crab" && m.reef_crab) {
      const bob = Math.sin(this.time * 6) * 2;
      const sx = (boss.state === "windup_charge" ? 1.12 : 1 + Math.sin(this.time * 5) * 0.03) * bsx;
      const sy = (boss.state === "windup_charge" ? 0.88 : 1 - Math.sin(this.time * 5) * 0.03) * bsy;
      if (boss.state === "windup_charge") {
        ctx.fillStyle = "rgba(244, 63, 94, 0.28)";
        ctx.beginPath();
        ctx.arc(Math.round(bx), Math.round(boss.y - 34), 48, 0, Math.PI * 2);
        ctx.fill();
      }
      this.sprites.drawStrip(ctx, m.reef_crab, 1, 0, bx, boss.y + bob, {
        flipX: boss.facing > 0,
        scaleX: sx,
        scaleY: sy,
        flashWhite: flash,
        anchorY: 75,
      });
    } else if (boss.kind === "angler_king" && m.angler_king) {
      const tilt = boss.state === "swoop" ? boss.facing * 0.16 : Math.sin(this.time * 3.5) * 0.05;
      const lanternX = Math.round(bx + boss.facing * 46);
      const lanternY = Math.round(boss.y - 44);
      const lanternGlow = boss.state === "lantern_windup" ? 38 : 22 + Math.sin(this.time * 8) * 4;
      ctx.fillStyle = boss.state === "lantern_windup" ? "rgba(253, 224, 71, 0.46)" : "rgba(253, 224, 71, 0.22)";
      ctx.beginPath();
      ctx.arc(lanternX, lanternY, lanternGlow, 0, Math.PI * 2);
      ctx.fill();
      this.sprites.drawStrip(ctx, m.angler_king, 1, 0, bx, boss.y, {
        flipX: boss.facing > 0,
        scaleX: bsx,
        scaleY: bsy,
        rotate: tilt,
        flashWhite: flash,
        anchorY: 78,
      });
    } else if (boss.kind === "father_dario") {
      if (boss.roastWindow > 0) {
        ctx.fillStyle = `rgba(253, 224, 71, ${(0.22 + 0.12 * Math.sin(this.time * 12)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(Math.round(bx), Math.round(boss.y - 44), 48, 0, Math.PI * 2);
        ctx.fill();
        for (let r = 0; r < 5; r++) {
          const ang = this.time * 3.2 + (r * Math.PI * 2) / 5;
          const rx = Math.round(bx + Math.cos(ang) * 44);
          const ry = Math.round(boss.y - 44 + Math.sin(ang) * 14);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(rx - 2, ry - 4, 4, 8);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(rx - 1, ry - 2, 2, 4);
        }
      }
      if (boss.explodedTimer > 0 && m.dario_exploded) {
        this.sprites.drawStrip(ctx, m.dario_exploded, 4, f * 1.4, bx, boss.y, {
          flipX: boss.facing > 0,
          scaleX: bsx,
          scaleY: bsy,
          flashWhite: flash,
          anchorY: 91,
        });
      } else if ((boss.state === "pompous_channel" || boss.state === "pillars" || boss.state === "chains") && m.dario_cast) {
        this.sprites.drawStrip(ctx, m.dario_cast, 9, f * 1.35, bx, boss.y, {
          flipX: boss.facing > 0,
          scaleX: bsx,
          scaleY: bsy,
          flashWhite: flash,
          anchorY: 91,
        });
      } else if (m.dario_idle) {
        this.sprites.drawStrip(ctx, m.dario_idle, 6, f * 0.9, bx, boss.y, {
          flipX: boss.facing > 0,
          scaleX: bsx,
          scaleY: bsy,
          flashWhite: flash,
          anchorY: 91,
        });
      }
    } else if (boss.kind === "leviathan" && m.leviathan) {
      const img = boss.soothed ? m.leviathan_soothed : m.leviathan;
      const sway = Math.sin(this.time * 2.8) * 0.04;
      const auraCol = boss.soothed ? "rgba(56, 189, 248, 0.22)" : "rgba(168, 85, 247, 0.22)";
      ctx.fillStyle = auraCol;
      ctx.beginPath();
      ctx.ellipse(Math.round(bx), Math.round(boss.y - 44), 96, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      this.sprites.drawStrip(ctx, img, 1, 0, bx, boss.y, {
        scaleX: bsx,
        scaleY: bsy,
        rotate: sway,
        flashWhite: flash,
        anchorY: 86,
      });
    }
    this._drawStatusAura(ctx, boss);
  }

  // ===========================================================================
  // Helper: True Seated Bench Pose (Sitting ON the velvet bench seat + swinging feet & tail!)
  // ===========================================================================
  _drawSeatedHero(ctx, id, facing, seatX, seatGroundY, benchTimer, animFrame) {
    const h = this.sprites.heroes[id];
    if (!h) return;
    const seatTopY = Math.round(seatGroundY - 10);
    const breathe = Math.round(Math.sin(benchTimer * 3.0) * 0.8);
    const swingA = Math.round(Math.sin(benchTimer * 4.2) * 2.5);
    const swingB = Math.round(Math.sin(benchTimer * 4.2 + Math.PI) * 2.5);

    // Character-specific cute wagging tail behind bench back/armrest!
    if (id === "jiqimao") {
      const tw = Math.round(Math.sin(benchTimer * 5.2) * 3);
      ctx.fillStyle = "#140e24";
      ctx.fillRect(Math.round(seatX - facing * 13), seatTopY - 8 + tw, 10, 5);
      ctx.fillStyle = "#c084fc";
      ctx.fillRect(Math.round(seatX - facing * 12), seatTopY - 7 + tw, 8, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(seatX - facing * 12), seatTopY - 7 + tw, 3, 2);
    } else if (id === "dafeiyu") {
      const tw = Math.round(Math.sin(benchTimer * 4.4) * 3);
      ctx.fillStyle = "#140e24";
      ctx.fillRect(Math.round(seatX + facing * 8), seatTopY - 5 + tw, 12, 6);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(Math.round(seatX + facing * 9), seatTopY - 4 + tw, 10, 4);
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(Math.round(seatX + facing * 15), seatTopY - 5 + tw, 4, 5);
    }

    // Clip upper seated body cleanly so torso rests squarely ON the velvet bench cushion!
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(seatX - 36), Math.round(seatTopY - 56), 72, 57);
    ctx.clip();
    this.sprites.drawHero(ctx, id, "idle", facing, animFrame, seatX, seatTopY + 11 + breathe);
    ctx.restore();

    // Cute dangling pixel legs & boots hanging over the front lip of the velvet cushion!
    const shoeCol = id === "jiqimao" ? "#7c3aed" : id === "claude" ? "#1e293b" : "#0284c7";
    const sockCol = id === "claude" ? "#334155" : "#f8fafc";
    const lx1 = Math.round(seatX - 4 + swingA * 0.4);
    const lx2 = Math.round(seatX + 2 + swingB * 0.4);
    const ly1 = seatTopY + 1;
    const ly2 = seatTopY + 1;
    // Left dangling leg
    ctx.fillStyle = "#140e24";
    ctx.fillRect(lx1 - 1, ly1, 5, 8);
    ctx.fillStyle = sockCol;
    ctx.fillRect(lx1, ly1, 3, 4);
    ctx.fillStyle = shoeCol;
    ctx.fillRect(lx1, ly1 + 4, 4, 3);
    // Right dangling leg
    ctx.fillStyle = "#140e24";
    ctx.fillRect(lx2 - 1, ly2, 5, 8);
    ctx.fillStyle = sockCol;
    ctx.fillRect(lx2, ly2, 3, 4);
    ctx.fillStyle = shoeCol;
    ctx.fillRect(lx2, ly2 + 4, 4, 3);
  }

  // ===========================================================================
  // Helper: Upright Hand-Held Snack Eating Pose (ZERO body rotation/spinning!)
  // ===========================================================================
  _drawHandHeldEating(ctx, heroId, x, y, facing, foodKind, biteStage, handProgress) {
    const m = this.sprites.mon;
    const strip = foodKind === "tart" ? m.food_tart : foodKind === "mantou" ? m.food_mantou : m.food_taiyaki;
    const hp = Math.max(0, Math.min(1, handProgress || 0.6));
    const shoulderX = Math.round(x + facing * 4);
    const shoulderY = Math.round(y - 23);
    const foodX = Math.round(x + facing * (13 - hp * 2));
    const foodY = Math.round(y - 22 - hp * 9);

    // Warm golden delicious aura + cute blush + floating upright sparkles!
    ctx.fillStyle = "rgba(253, 224, 71, 0.24)";
    ctx.beginPath();
    ctx.arc(foodX, foodY, 12, 0, Math.PI * 2);
    ctx.fill();

    // Cute pink pixel cheek blush
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(Math.round(x + facing * 4 - 1), Math.round(y - 31), 3, 2);

    // Sparkling pixel delight stars floating above head
    for (let s = 0; s < 3; s++) {
      const sx = Math.round(x + Math.cos(this.time * 5 + s * 2.1) * 16);
      const sy = Math.round(y - 46 - s * 4 + Math.sin(this.time * 7 + s) * 2.5);
      ctx.fillStyle = s % 2 === 0 ? "#fde047" : "#f472b6";
      ctx.fillRect(sx - 2, sy, 5, 1);
      ctx.fillRect(sx, sy - 2, 1, 5);
    }

    // Extended Pixel Arm holding the snack up to mouth!
    const sleeveCol = heroId === "jiqimao" ? "#7c3aed" : heroId === "dafeiyu" ? "#38bdf8" : "#1e293b";
    const midX = Math.round((shoulderX + foodX) * 0.5);
    const midY = Math.round((shoulderY + foodY) * 0.5 + 3);
    ctx.fillStyle = "#140e24";
    ctx.fillRect(Math.min(shoulderX, midX) - 1, Math.min(shoulderY, midY) - 1, Math.abs(midX - shoulderX) + 5, 5);
    ctx.fillStyle = sleeveCol;
    ctx.fillRect(Math.min(shoulderX, midX), Math.min(shoulderY, midY), Math.abs(midX - shoulderX) + 3, 3);
    // Forearm & cute pixel palm cradling the bottom of the snack!
    ctx.fillStyle = "#140e24";
    ctx.fillRect(foodX - 4, foodY + 3, 8, 5);
    ctx.fillStyle = "#fde6d2";
    ctx.fillRect(foodX - 3, foodY + 4, 6, 3);

    // Draw actual gourmet pixel food getting bitten down stage-by-stage (Frame 0 -> 1 -> 2)!
    if (strip && biteStage < 3) {
      ctx.save();
      ctx.translate(foodX, foodY);
      if (facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(strip, biteStage * 16, 0, 16, 16, -8, -8, 16, 16);
      ctx.restore();
      // Tiny pixel fingers cradling front edge of the bun so it's unmistakably hand-held!
      ctx.fillStyle = "#fde6d2";
      ctx.fillRect(foodX - 2, foodY + 5, 2, 2);
      ctx.fillRect(foodX + 1, foodY + 5, 2, 2);
    }
  }

  _drawCompanions(ctx, game) {
    for (const c of Object.values(game.companions)) {
      if (!c.active) continue;
      if (c.sitting) {
        this._drawSeatedHero(ctx, c.id, c.facing, c.x, c.y, c.benchTimer, c.animFrame);
        continue;
      }
      // Subtle underwater pearl breathing aura for Claude in Ocean!
      if (game.zone.isUnderwater && game.flags.hasTidePearl && c.id === "claude") {
        ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(Math.round(c.x), Math.round(c.y - 24), 22 + Math.sin(this.time * 4) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      const eatBob = c.eatTimer > 0 ? Math.sin(this.time * 20) * 1.2 : 0;
      this.sprites.drawHero(ctx, c.id, c.anim, c.facing, c.animFrame, c.x, c.y + eatBob, {
        flashWhite: c.castTimer > 0.12,
      });
      // Hand-held snacking visual when sharing treats (ZERO spinning!)
      if (c.eatTimer > 0) {
        this._drawHandHeldEating(ctx, c.id, c.x, c.y + eatBob, c.facing, c.eatKind, c.eatBiteStage || 0, c.eatHandProgress || 0.7);
      }
    }
  }

  // ===========================================================================
  // Helper: Draw 3 Parallel Glowing Pixel Cat-Claw Marks Along a Line or Arc!
  // ===========================================================================
  _drawThreeClawLines(ctx, x1, y1, x2, y2, progress, outerCol = "#c084fc", midCol = "#f472b6", spread = 8) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const fade = Math.max(0.15, 1 - progress * 0.72);
    const tipT = Math.min(1, 0.35 + progress * 0.95);
    const tailT = Math.max(0, progress * 0.45);

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.lineCap = "round";
    for (const idx of [-1, 0, 1]) {
      const off = idx * spread;
      const lenMul = idx === 0 ? 1.0 : 0.84;
      const sx = x1 + dx * tailT * lenMul + nx * off;
      const sy = y1 + dy * tailT * lenMul + ny * off;
      const ex = x1 + dx * tipT * lenMul + nx * off;
      const ey = y1 + dy * tipT * lenMul + ny * off;

      // Outer neon violet/gold aura
      ctx.strokeStyle = outerCol;
      ctx.lineWidth = idx === 0 ? 5 : 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Mid pink-ruby claw body
      ctx.strokeStyle = midCol;
      ctx.lineWidth = idx === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Razor-white claw core
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx + dx * 0.08, sy + dy * 0.08);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawThreeClawArc(ctx, cx, cy, baseR, startA, endA, progress, outerCol = "#c084fc", midCol = "#f472b6") {
    const fade = Math.max(0.18, 1 - progress * 0.68);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.lineCap = "round";
    for (const idx of [-1, 0, 1]) {
      const r = baseR + idx * 7;
      const span = endA - startA;
      const a0 = startA + span * Math.max(0, progress * 0.35 - 0.1);
      const a1 = startA + span * Math.min(1, 0.45 + progress * 0.85);
      const anticlockwise = span < 0;

      ctx.strokeStyle = outerCol;
      ctx.lineWidth = idx === 0 ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1, anticlockwise);
      ctx.stroke();

      ctx.strokeStyle = midCol;
      ctx.lineWidth = idx === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1, anticlockwise);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0 + (a1 - a0) * 0.15, a1, anticlockwise);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPlayer(ctx, p, game) {
    for (const ai of p.afterimages) {
      this.sprites.drawHero(ctx, "jiqimao", ai.anim, ai.facing, ai.frame, ai.x, ai.y, {
        alpha: (ai.life / ai.maxLife) * 0.44,
        flashWhite: true,
      });
    }

    // Shimmering Underwater Breathing Bubble Aura from 「避水星珠」!
    if (game && game.zone.isUnderwater && game.flags.hasTidePearl && !p.sittingBench) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.58)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y - 24), 24 + Math.sin(this.time * 5) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(Math.round(p.x - 14), Math.round(p.y - 40), 4, 2);
    }

    if (p.tidalShield) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y - 24), 26 + Math.sin(this.time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.isFocusing) {
      const pct = p.focusTimer / p.focusNeeded;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y - 24), 28 - pct * 14, 0, Math.PI * 2 * pct);
      ctx.stroke();
    }

    // Swirling Cat-Claw Charge Aura while Holding [J] for Star-Claw Cyclone!
    if (p.chargeTimer > 0.16) {
      const full = p.chargeTimer >= 0.44;
      const r = full ? 26 + Math.sin(this.time * 18) * 3 : 28 - (p.chargeTimer / 0.44) * 8;
      ctx.strokeStyle = full ? "#fde047" : "#f472b6";
      ctx.lineWidth = full ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y - 24), r, this.time * 9, this.time * 9 + Math.PI * 1.4);
      ctx.stroke();
    }

    // Cozy Golden Sanctuary Light Beam + TRUE SEATED ON-BENCH POSE!
    if (p.sittingBench) {
      const grad = ctx.createLinearGradient(p.x, p.y - 160, p.x, p.y);
      grad.addColorStop(0, "rgba(253, 224, 71, 0.0)");
      grad.addColorStop(0.55, "rgba(253, 224, 71, 0.16)");
      grad.addColorStop(1, "rgba(254, 240, 138, 0.28)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(p.x - 16, p.y - 160);
      ctx.lineTo(p.x + 16, p.y - 160);
      ctx.lineTo(p.x + 38, p.y);
      ctx.lineTo(p.x - 38, p.y);
      ctx.closePath();
      ctx.fill();
      this._drawSeatedHero(ctx, "jiqimao", p.facing, p.x, p.y, p.benchTimer || this.time, p.animFrame);
      return;
    }

    const blinkDim = p.invulnTimer > 0 && p.diveState === "none" && Math.floor(this.time * 20) % 2 === 0;
    {
      // Full-body expressive choreography (ZERO rotation/spin during eating!)
      let drawFacing = p.facing;
      let drawTilt = p.eatTimer > 0 ? 0 : (p.bodyTilt || 0);
      let drawOffX = p.bodyOffsetX || 0;
      let drawOffY = p.bodyOffsetY || 0;
      if (p.slashTimer > 0 && p.slashKind === "cyclone") {
        drawFacing = Math.floor(this.time * 30) % 2 === 0 ? 1 : -1;
        drawTilt = Math.sin(this.time * 34) * 0.22;
      } else if (p.flipTimer > 0 && p.eatTimer <= 0) {
        const flipProg = 1 - p.flipTimer / 0.22;
        drawTilt = flipProg * Math.PI * 2 * (p.flipDir || p.facing);
      } else if (p.onGround && Math.abs(p.vx) > 55 && p.slashTimer <= 0 && p.eatTimer <= 0) {
        drawOffY += -Math.abs(Math.sin(this.time * 13)) * 2.2;
      }

      // Draw pixel Star-Lance held in hand during throw thrust!
      if (p.lancePoseTimer > 0.08) {
        ctx.save();
        ctx.translate(Math.round(p.x + drawOffX), Math.round(p.y - 24 + drawOffY));
        ctx.rotate(p.lancePoseAngle || 0);
        const thrust = (0.24 - p.lancePoseTimer) * 45;
        ctx.fillStyle = "#581c87";
        ctx.fillRect(-14 + thrust, -2, 26, 4);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(-12 + thrust, -1, 24, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(12 + thrust, -2, 8, 4);
        ctx.restore();
      }

      this.sprites.drawHero(ctx, "jiqimao", p.anim, drawFacing, p.animFrame, p.x + drawOffX, p.y + drawOffY, {
        alpha: blinkDim ? 0.45 : 1,
        squashX: p.squashX,
        squashY: p.squashY,
        tilt: drawTilt,
        flashWhite: p.hurtKnockTimer > 0.1 || p.diveState === "falling",
      });
    }

    // =========================================================================
    // UPRIGHT HAND-HELD 3-STAGE FOOD-EATING POSE (ZERO SPINNING!)
    // =========================================================================
    if (p.eatTimer > 0) {
      this._drawHandHeldEating(ctx, "jiqimao", p.x + (p.bodyOffsetX || 0), p.y + (p.bodyOffsetY || 0), p.facing, p.eatKind, p.eatBiteStage, p.eatHandProgress);
    }

    // STAR-LANCE PLUNGE DIVE (持星枪俯冲下戳!)
    if (p.diveState === "falling" || p.diveState === "windup") {
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - 12));
      ctx.fillStyle = p.diveEmpowered ? "rgba(253, 224, 71, 0.42)" : "rgba(192, 132, 252, 0.42)";
      ctx.beginPath();
      ctx.moveTo(-22, -34);
      ctx.lineTo(22, -34);
      ctx.lineTo(0, 32);
      ctx.closePath();
      ctx.fill();
      // Glowing vertical Star-Lance tip pointing straight down
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-4, -26, 8, 42);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.lineTo(8, 4);
      ctx.lineTo(0, 30);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // =========================================================================
    // FULL 8-DIRECTIONAL CAT-CLAW SCRATCHES (猫爪抓击!)
    // =========================================================================
    if (p.slashTimer > 0) {
      const progress = Math.max(0, Math.min(1, 1 - p.slashTimer / 0.20));
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - 24));
      const f = p.slashFacing;

      if (p.slashKind === "side_1") {
        // 1st Hit: Down-sweeping 3-claw right paw swipe!
        if (f < 0) ctx.scale(-1, 1);
        this._drawThreeClawArc(ctx, 10, 0, 30, -1.05, 0.95, progress, "#c084fc", "#f472b6");
      } else if (p.slashKind === "side_2") {
        // 2nd Hit: Up-sweeping 3-claw left backhand swipe!
        if (f < 0) ctx.scale(-1, 1);
        this._drawThreeClawArc(ctx, 12, 2, 32, 1.05, -0.98, progress, "#a855f7", "#fde047");
      } else if (p.slashKind === "x_finisher") {
        // 3rd Hit: GIANT TWIN X-CLAW REND FINISHER!
        if (f < 0) ctx.scale(-1, 1);
        this._drawThreeClawLines(ctx, 6, -24, 58, 22, progress, "#fde047", "#f472b6", 7);
        this._drawThreeClawLines(ctx, 6, 22, 58, -24, progress, "#c084fc", "#fde047", 7);
      } else if (p.slashKind === "uppercut") {
        // BOTTOM-TO-TOP RISING UPPERCUT CLAW (从下往上挑劈!!)
        if (f < 0) ctx.scale(-1, 1);
        this._drawThreeClawArc(ctx, 10, -8, 36, 1.35, -1.55, progress, "#fde047", "#f472b6");
        this._drawThreeClawLines(ctx, 14, 18, 28, -50, progress, "#c084fc", "#fde047", 6);
      } else if (p.slashKind === "diag_up") {
        // 45-DEGREE DIAGONAL UP-LEFT / UP-RIGHT CLAW RAKE (左上/右上斜抓!)
        if (f < 0) ctx.scale(-1, 1);
        this._drawThreeClawLines(ctx, 4, 4, 52, -44, progress, "#c084fc", "#f472b6", 7);
        this._drawThreeClawArc(ctx, 16, -16, 28, -1.4, 0.15, progress, "#fde047", "#f472b6");
      } else if (p.slashKind === "diag_down") {
        // 45-DEGREE DIAGONAL DOWN-LEFT / DOWN-RIGHT CLAW SLASH (左下/右下斜劈!!)
        if (f < 0) ctx.scale(-1, 1);
        this._drawThreeClawLines(ctx, 4, -8, 52, 40, progress, "#fde047", "#f472b6", 7);
        this._drawThreeClawArc(ctx, 18, 16, 28, -0.2, 1.5, progress, "#c084fc", "#fde047");
      } else if (p.slashKind === "down") {
        // STRAIGHT DOWN 3-CLAW POGO RAKE (正下劈弹跳!)
        this._drawThreeClawArc(ctx, 0, 14, 28, 0.25, Math.PI - 0.25, progress, "#fde047", "#f472b6");
        this._drawThreeClawLines(ctx, 0, 10, 0, 54, progress, "#c084fc", "#fde047", 9);
      } else if (p.slashKind === "dash_claw") {
        // 5-CLAW PIERCING DASH FLURRY!
        if (f < 0) ctx.scale(-1, 1);
        this._drawThreeClawLines(ctx, 2, -10, 74, -4, progress, "#fde047", "#f472b6", 6);
        this._drawThreeClawLines(ctx, 2, 10, 74, 4, progress, "#c084fc", "#fde047", 6);
      } else if (p.slashKind === "cyclone") {
        // CHARGED 360-DEGREE STAR-CLAW CYCLONE (星爪旋风连斩!!)
        const spin = this.time * 24;
        this._drawThreeClawArc(ctx, 0, 0, 44, spin, spin + Math.PI * 1.15, progress * 0.4, "#fde047", "#f472b6");
        this._drawThreeClawArc(ctx, 0, 0, 36, spin + Math.PI, spin + Math.PI * 2.15, progress * 0.4, "#c084fc", "#fde047");
      }
      ctx.restore();
    }
  }

  // ===========================================================================
  // Projectiles — Including Ranged Thrown Pixel STAR-LANCE!
  // ===========================================================================
  _drawProjectiles(ctx, playerProjs, enemyProjs) {
    for (const pr of playerProjs) {
      if (pr.kind === "star_lance") {
        // RANGED THROWN PIXEL STAR-LANCE (挥枪投掷星光长枪!)
        ctx.save();
        ctx.translate(Math.round(pr.x), Math.round(pr.y));
        ctx.rotate(pr.angle || 0);
        // Trailing violet-gold speed wake
        ctx.fillStyle = "rgba(192, 132, 252, 0.35)";
        ctx.fillRect(-34, -5, 42, 10);
        // Star-Lance wooden/violet energy shaft
        ctx.fillStyle = "#581c87";
        ctx.fillRect(-26, -3, 38, 6);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(-24, -1, 36, 2);
        // Golden Star Crossguard
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(6, -8, 4, 16);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(7, -6, 2, 12);
        // Razor Glowing Spearhead
        ctx.fillStyle = "#c084fc";
        ctx.beginPath();
        ctx.moveTo(10, -7);
        ctx.lineTo(28, 0);
        ctx.lineTo(10, 7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(11, -3);
        ctx.lineTo(26, 0);
        ctx.lineTo(11, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (pr.kind === "dive_wave" || pr.kind === "star_wave") {
        ctx.save();
        ctx.translate(Math.round(pr.x), Math.round(pr.y));
        if (pr.facing < 0) ctx.scale(-1, 1);
        ctx.fillStyle = "rgba(253, 224, 71, 0.42)";
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius + 3, -1.25, 1.25);
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-3, 0, pr.radius, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-1, 0, pr.radius, -0.9, 0.9);
        ctx.stroke();
        ctx.restore();
      } else if (pr.kind === "claude_bolt") {
        ctx.fillStyle = "rgba(249, 115, 22, 0.35)";
        ctx.beginPath();
        ctx.arc(Math.round(pr.x), Math.round(pr.y), 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f97316";
        ctx.fillRect(Math.round(pr.x - 5), Math.round(pr.y - 2), 10, 4);
        ctx.fillRect(Math.round(pr.x - 2), Math.round(pr.y - 5), 4, 10);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(Math.round(pr.x - 2), Math.round(pr.y - 2), 4, 4);
      } else if (pr.kind === "whale_wave") {
        ctx.fillStyle = "rgba(56, 189, 248, 0.38)";
        ctx.beginPath();
        ctx.arc(Math.round(pr.x), Math.round(pr.y), pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(Math.round(pr.x), Math.round(pr.y), pr.radius - 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const fxFire = this.sprites.mon.fx_fireball;
    for (const pr of enemyProjs) {
      if (pr.kind === "fireball" && fxFire) {
        this.sprites.drawStrip(ctx, fxFire, 3, this.time * 14, pr.x, pr.y + 13, {
          flipX: pr.vx > 0,
          anchorY: 26,
        });
        continue;
      }
      if (pr.kind === "spine") {
        // Sharp rotated crystal spine matching spiky_puffer!
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.save();
        ctx.translate(Math.round(pr.x), Math.round(pr.y));
        ctx.rotate(ang);
        ctx.fillStyle = "#140e24";
        ctx.beginPath();
        ctx.moveTo(-7, -4);
        ctx.lineTo(10, 0);
        ctx.lineTo(-7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.moveTo(-5, -2.5);
        ctx.lineTo(8, 0);
        ctx.lineTo(-5, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(1, -1, 4, 2);
        ctx.restore();
        continue;
      }
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.arc(Math.round(pr.x), Math.round(pr.y), pr.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pr.color || "#38bdf8";
      ctx.beginPath();
      ctx.arc(Math.round(pr.x), Math.round(pr.y), pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(pr.x - 2), Math.round(pr.y - 2), 4, 4);
    }
  }

  // Crisp Anime Directional Hit-Impact Cross-Star + Expanding Shockwave Ring at exact contact point!
  _drawHitFx(ctx, hitEffects) {
    for (const hx of hitEffects) {
      const prog = 1 - hx.life / hx.maxLife;
      const alpha = Math.max(0, 1 - prog);
      const r = (hx.heavy ? 24 : 15) * (0.45 + prog * 0.95);
      ctx.save();
      ctx.translate(Math.round(hx.x), Math.round(hx.y));
      ctx.globalAlpha = alpha;
      // Expanding crisp shockwave ring
      ctx.strokeStyle = hx.heavy ? "#fde047" : "#f472b6";
      ctx.lineWidth = hx.heavy ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      // Razor directional slash flash cross!
      ctx.rotate(hx.angle || 0);
      const len = (hx.heavy ? 36 : 24) * (1 - prog * 0.3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-len / 2, -2, len, 4);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-2, -len * 0.35, 4, len * 0.7);
      ctx.restore();
    }
  }

  // Genuine 8-Frame Ansimuz GothicVania Pixel Death Explosion FX!
  _drawDeathFx(ctx, deathEffects) {
    const img = this.sprites.mon.fx_death;
    if (!img) return;
    for (const fx of deathEffects) {
      const progress = 1 - fx.life / fx.maxLife;
      const frame = Math.min(7, Math.floor(progress * 8));
      this.sprites.drawStrip(ctx, img, 8, frame, fx.x, fx.y + 16, { anchorY: 66 });
    }
  }

  _drawParticles(ctx, particles) {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  _drawWaterForeground(ctx, zone, camX) {
    const wy = 332;
    ctx.fillStyle = zone.theme === "underwater" ? "rgba(6, 78, 114, 0.46)" : "rgba(14, 116, 144, 0.42)";
    ctx.fillRect(camX, wy, VIEW_W, 36);
    ctx.fillStyle = "rgba(186, 230, 253, 0.48)";
    for (let x = Math.floor(camX / 24) * 24; x < camX + VIEW_W + 24; x += 24) {
      const waveY = wy + Math.round(Math.sin(this.time * 3.5 + x * 0.08) * 2);
      ctx.fillRect(x, waveY, 16, 2);
    }
  }

  _drawAmbientMotes(ctx, zone, game) {
    const col = game.flags.dawnCleared
      ? "rgba(253, 224, 71, 0.55)"
      : zone.theme === "cliffs"
      ? "rgba(254, 249, 195, 0.52)"
      : zone.theme === "underwater"
      ? "rgba(56, 189, 248, 0.45)"
      : "rgba(233, 213, 255, 0.35)";
    ctx.fillStyle = col;
    for (const m of this.motes) {
      const x = ((m.x + Math.sin(this.time + m.phase) * 18 + this.time * m.vx) % VIEW_W + VIEW_W) % VIEW_W;
      const y = ((m.y + this.time * m.vy) % VIEW_H + VIEW_H) % VIEW_H;
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
  }

  _drawVignette(ctx, zone, game) {
    const isBright = zone.theme === "cliffs" || game.flags.dawnCleared;
    const rad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 180, VIEW_W / 2, VIEW_H / 2, 405);
    rad.addColorStop(0, "rgba(0,0,0,0)");
    rad.addColorStop(1, isBright ? "rgba(12, 24, 42, 0.22)" : "rgba(4, 5, 14, 0.48)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
