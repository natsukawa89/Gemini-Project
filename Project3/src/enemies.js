// Cohesive Ocean & Coastal Enemy Roster (5 Regular Types + 5 Multi-Phase Story Bosses)
// Soul-ghost wraith & immortal star-jellyfish permanently removed!
// Includes strict 60fps model-VFX-audio alignment (volt sparks, crystal spines, shield clang).

import { sound } from "./audio.js";

const ROAST_LINES = [
  "你的泡面头泡发得极其像一锅糊拉面喵！！",
  "海风一吹你那卷发极其像倒扣的鸡窝喵！！",
  "达里奥老头！你的泡面头煮过头炸毛啦！！",
  "顶着两碗干脆面还装严肃，极其滑稽喵！！",
];

let nextEnemyId = 1;

export function spawnRegularEnemy(def) {
  const id = nextEnemyId++;
  const base = {
    id,
    type: def.type,
    x: def.x,
    y: def.y,
    facing: -1,
    animFrame: 0,
    flashTimer: 0,
    markedTimer: 0, // From Claude's Q assist (+35% crit!)
    wetTimer: 0,    // From Dafeiyu's R assist (triggers Star-Tide burst!)
    hurtJitter: 0,  // Physical recoil jitter on hit!
    knockVx: 0,
    squashX: 1,
    squashY: 1,
    pogoable: true,
    dead: false,
  };

  if (def.type === "hermit_crab") {
    return { ...base, groundY: def.y, vy: 0, w: 32, h: 26, vx: -52, minX: def.minX ?? def.x - 100, maxX: def.maxX ?? def.x + 100, hp: 40, maxHp: 40, material: "shell" };
  }
  if (def.type === "volt_eel") {
    return { ...base, baseY: def.y, w: 46, h: 20, vx: -86, minX: def.minX ?? def.x - 130, maxX: def.maxX ?? def.x + 130, hp: 36, maxHp: 36, material: "water", phase: Math.random() * Math.PI * 2, sparkTimer: 1.2, sparkFlash: 0 };
  }
  if (def.type === "spiky_puffer") {
    return { ...base, baseY: def.y, w: 34, h: 34, hp: 42, maxHp: 42, material: "water", phase: Math.random() * Math.PI * 2, puffed: false, puffTimer: 1.6 };
  }
  if (def.type === "abyss_manta") {
    return { ...base, baseY: def.y, w: 50, h: 24, vx: -92, minX: def.minX ?? def.x - 160, maxX: def.maxX ?? def.x + 160, hp: 44, maxHp: 44, material: "water", phase: Math.random() * Math.PI * 2, swoopCd: 2.2 };
  }
  if (def.type === "coral_brute") {
    return { ...base, groundY: def.y, vy: 0, w: 42, h: 42, vx: -36, minX: def.minX ?? def.x - 95, maxX: def.maxX ?? def.x + 95, hp: 78, maxHp: 78, material: "shell", guarding: true, guardTimer: 1.4 };
  }
  return null;
}

export function createBoss(kind) {
  const id = nextEnemyId++;
  const common = {
    id, isBoss: true, kind, animFrame: 0, flashTimer: 0, markedTimer: 0, wetTimer: 0,
    hurtJitter: 0, squashX: 1, squashY: 1, afterimages: [],
    pogoable: true, dead: false,
  };

  if (kind === "reef_crab") {
    return {
      ...common, name: "礁岩巨钳蟹魔", subtitle: "SHALLOWS GUARDIAN CRAB", material: "shell",
      x: 1185, y: 296, w: 76, h: 52, vx: 0, vy: 0, hp: 200, maxHp: 200, facing: -1,
      arenaMinX: 880, arenaMaxX: 1410, state: "idle", stateTimer: 0.9, patternIdx: 0, claudeSupportTimer: 2.0,
    };
  }
  if (kind === "angler_king") {
    return {
      ...common, name: "深渊灯笼鮟鱇王", subtitle: "ABYSSAL LANTERN MONARCH", material: "water",
      x: 1820, y: 185, w: 92, h: 66, vx: 0, vy: 0, hp: 320, maxHp: 320, facing: -1,
      arenaMinX: 1320, arenaMaxX: 2040, state: "hover", stateTimer: 1.1, patternIdx: 0, chargeDir: -1,
    };
  }
  if (kind === "kraken_rescue") {
    return {
      ...common, name: "沧海巨章 · 魔导锁链", subtitle: "SHATTER THE 3 GOLDEN SHACKLES TO FREE THE KRAKEN", material: "metal",
      x: 1620, y: 296, w: 0, h: 0, hp: 255, maxHp: 255,
      arenaMinX: 1245, arenaMaxX: 1995,
      shackles: [
        { id: nextEnemyId++, x: 1385, y: 210, baseY: 210, w: 40, h: 44, hp: 85, maxHp: 85, broken: false, flashTimer: 0, sway: 0, material: "metal" },
        { id: nextEnemyId++, x: 1622, y: 180, baseY: 180, w: 40, h: 44, hp: 85, maxHp: 85, broken: false, flashTimer: 0, sway: 2.1, material: "metal" },
        { id: nextEnemyId++, x: 1850, y: 210, baseY: 210, w: 40, h: 44, hp: 85, maxHp: 85, broken: false, flashTimer: 0, sway: 4.2, material: "metal" },
      ],
      attackTimer: 1.5,
    };
  }
  if (kind === "father_dario") {
    return {
      ...common, name: "泡面头神父 · 达里奥", subtitle: "ARCHPRIEST OF THE GILDED CAGE", material: "flesh",
      x: 780, y: 296, w: 36, h: 72, vx: 0, vy: 0, hp: 380, maxHp: 380, facing: -1,
      arenaMinX: 290, arenaMaxX: 1030, state: "idle", stateTimer: 1.0, patternIdx: 0,
      explodedTimer: 0, roastWindow: 0, roastCount: 0, pillars: [], speechBubble: null,
    };
  }
  if (kind === "leviathan") {
    return {
      ...common, name: "太古守海巨兽 · 古渊利维坦", subtitle: "ANCIENT GUARDIAN OF THE ABYSS — SING TO SOOTHE!", material: "water",
      x: 800, y: 204, baseX: 800, baseY: 204, w: 120, h: 82, vx: 0, vy: 0, hp: 400, maxHp: 400, facing: -1,
      arenaMinX: 290, arenaMaxX: 1030, state: "hover", stateTimer: 1.2, patternIdx: 0, soothed: false, singTimer: 2.4,
    };
  }
  return null;
}

export function getEnemyBounds(e) {
  return { left: e.x - e.w / 2, right: e.x + e.w / 2, top: e.y - e.h, bottom: e.y };
}

export function updateRegularEnemies(dt, enemies, player, game) {
  for (const e of enemies) {
    if (e.dead) continue;
    if (e.flashTimer > 0) e.flashTimer -= dt;
    if (e.markedTimer > 0) e.markedTimer -= dt;
    if (e.wetTimer > 0) e.wetTimer -= dt;
    if (e.hurtJitter > 0) e.hurtJitter = Math.max(0, e.hurtJitter - dt);
    e.squashX += (1 - e.squashX) * Math.min(1, dt * 14);
    e.squashY += (1 - e.squashY) * Math.min(1, dt * 14);
    if (Math.abs(e.knockVx) > 2) {
      e.x += e.knockVx * dt;
      if (e.minX !== undefined && e.maxX !== undefined) {
        e.x = Math.max(e.minX, Math.min(e.maxX, e.x));
      }
      e.knockVx *= Math.pow(0.06, dt);
    }
    e.animFrame += dt * 7;

    // Ground enemy uppercut juggle gravity!
    if (e.groundY !== undefined && (e.vy !== 0 || e.y < e.groundY)) {
      e.vy += 880 * dt;
      e.y += e.vy * dt;
      if (e.y >= e.groundY) {
        e.y = e.groundY;
        e.vy = 0;
      }
    }

    if (e.type === "hermit_crab") {
      e.x += e.vx * dt;
      if (e.x <= e.minX) { e.x = e.minX; e.vx = Math.abs(e.vx); e.facing = 1; }
      else if (e.x >= e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.vx); e.facing = -1; }
    } else if (e.type === "volt_eel") {
      e.phase += dt * 4;
      e.x += e.vx * dt;
      e.y = e.baseY + Math.sin(e.phase) * 11;
      if (e.x <= e.minX) { e.x = e.minX; e.vx = Math.abs(e.vx); e.facing = 1; }
      else if (e.x >= e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.vx); e.facing = -1; }
      if (e.sparkFlash > 0) e.sparkFlash = Math.max(0, e.sparkFlash - dt);
      e.sparkTimer -= dt;
      if (e.sparkTimer <= 0) {
        e.sparkTimer = 1.65 + Math.random() * 0.7;
        e.sparkFlash = 0.28;
        if (Math.hypot(player.x - e.x, player.y - e.y) < 230) {
          sound.playElectricSpark();
          game.spawnBurst(e.x, e.y - 10, "#fde047", 6, 85);
        }
      }
    } else if (e.type === "spiky_puffer") {
      e.phase += dt * 2.2;
      e.y = e.baseY + Math.sin(e.phase) * 8;
      e.puffTimer -= dt;
      const dist = Math.hypot(player.x - e.x, player.y - 22 - (e.y - 16));
      if (e.puffTimer <= 0 && dist < 240) {
        e.puffed = !e.puffed;
        e.puffTimer = e.puffed ? 1.35 : 2.1;
        if (e.puffed) {
          e.squashX = 1.26;
          e.squashY = 0.80;
          sound.playHitMaterial("water", false);
          // Fires 4 radial glowing crystal spines aligned with puffed puffer_mine state!
          for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2 + Math.PI / 4;
            game.spawnEnemyProjectile({
              kind: "spine",
              x: e.x,
              y: e.y - 16,
              vx: Math.cos(ang) * 145,
              vy: Math.sin(ang) * 145,
              radius: 6,
              color: "#f43f5e",
              life: 1.5,
            });
          }
        }
      }
    } else if (e.type === "abyss_manta") {
      e.phase += dt * 2.8;
      e.x += e.vx * dt;
      e.y = e.baseY + Math.sin(e.phase) * 26;
      if (e.x <= e.minX) { e.x = e.minX; e.vx = Math.abs(e.vx); e.facing = 1; }
      else if (e.x >= e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.vx); e.facing = -1; }
    } else if (e.type === "coral_brute") {
      const dist = Math.abs(player.x - e.x);
      if (dist < 170) {
        e.facing = player.x < e.x ? -1 : 1;
        e.guardTimer -= dt;
        if (e.guardTimer <= 0) {
          e.guarding = !e.guarding;
          e.guardTimer = e.guarding ? 1.8 : 1.1;
        }
        if (!e.guarding) {
          e.x = Math.max(e.minX, Math.min(e.maxX, e.x + e.facing * 52 * dt));
        }
      } else {
        e.guarding = true;
        e.x += e.vx * dt;
        if (e.x <= e.minX) { e.x = e.minX; e.vx = Math.abs(e.vx); e.facing = 1; }
        else if (e.x >= e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.vx); e.facing = -1; }
      }
    }

    // Contact Damage
    const pb = player.getBounds();
    const eb = getEnemyBounds(e);
    if (pb.right > eb.left + 4 && pb.left < eb.right - 4 && pb.bottom > eb.top + 4 && pb.top < eb.bottom - 4) {
      player.takeDamage(1, e.x, game);
    }
  }
}

export function triggerDarioRoast(boss, player, game) {
  if (!boss || boss.kind !== "father_dario" || boss.roastWindow <= 0 || boss.explodedTimer > 0) return false;
  boss.roastWindow = 0;
  boss.explodedTimer = 4.2;
  boss.state = "stunned";
  boss.stateTimer = 4.2;
  boss.pillars = [];
  boss.roastCount++;
  const line = ROAST_LINES[(boss.roastCount - 1) % ROAST_LINES.length];
  player.say(line, 2.8);
  boss.speechBubble = { text: "住、住口！！我的尊贵卷发炸开了！！", timer: 3.6 };
  sound.playRoastPop();
  game.addHitstop(0.09);
  game.addShake(9.5, 0.3);
  game.spawnBurst(boss.x, boss.y - 68, "#eab308", 24, 195);
  game.spawnBurst(boss.x, boss.y - 68, "#fde047", 14, 155);
  game.spawnFloatingText(boss.x, boss.y - 96, "泡面头气炸破防!!", "#fde047");
  player.soul = Math.min(player.maxSoul, player.soul + 30);
  return true;
}

export function updateBoss(dt, boss, player, game) {
  if (!boss || boss.dead) return;
  if (boss.flashTimer > 0) boss.flashTimer -= dt;
  if (boss.markedTimer > 0) boss.markedTimer -= dt;
  if (boss.wetTimer > 0) boss.wetTimer -= dt;
  if (boss.hurtJitter > 0) boss.hurtJitter = Math.max(0, boss.hurtJitter - dt);
  boss.squashX += (1 - boss.squashX) * Math.min(1, dt * 14);
  boss.squashY += (1 - boss.squashY) * Math.min(1, dt * 14);
  if (boss.afterimages) {
    for (let i = boss.afterimages.length - 1; i >= 0; i--) {
      boss.afterimages[i].life -= dt;
      if (boss.afterimages[i].life <= 0) boss.afterimages.splice(i, 1);
    }
  }
  boss.animFrame += dt * 7;
  if (boss.speechBubble) {
    boss.speechBubble.timer -= dt;
    if (boss.speechBubble.timer <= 0) boss.speechBubble = null;
  }

  if (boss.kind === "reef_crab") {
    boss.claudeSupportTimer -= dt;
    if (boss.claudeSupportTimer <= 0) {
      boss.claudeSupportTimer = 3.0;
      const cx = 1310, cy = 160;
      const dx = boss.x - cx, dy = boss.y - 28 - cy;
      const dist = Math.hypot(dx, dy) || 1;
      sound.playClaudeAssist();
      game.spawnPlayerProjectile({
        kind: "claude_bolt", x: cx, y: cy, vx: (dx / dist) * 330, vy: (dy / dist) * 330, radius: 9, damage: 15, marksTarget: true, life: 1.6,
      });
      if (game.companions.claude) game.companions.claude.say("星芒标记破绽！快上！", 1.8);
    }

    boss.stateTimer -= dt;
    if (boss.state === "idle") {
      boss.vx *= 0.85;
      boss.facing = player.x < boss.x ? -1 : 1;
      if (boss.stateTimer <= 0) {
        boss.patternIdx++;
        if (boss.patternIdx % 2 === 1) {
          boss.state = "windup_charge"; boss.stateTimer = 0.55;
          boss.squashX = 1.18; boss.squashY = 0.82;
          sound.playTelegraph();
        } else {
          boss.state = "leap"; boss.vy = -350;
          boss.vx = Math.max(-175, Math.min(175, (player.x - boss.x) * 1.15));
          boss.squashX = 0.84; boss.squashY = 1.24;
          boss.stateTimer = 1.2; sound.playJump(false);
        }
      }
    } else if (boss.state === "windup_charge") {
      boss.facing = player.x < boss.x ? -1 : 1;
      boss.vx = -boss.facing * 24;
      if (boss.stateTimer <= 0) {
        boss.state = "charge"; boss.vx = boss.facing * 260; boss.stateTimer = 0.85;
        boss.squashX = 1.24; boss.squashY = 0.84;
        sound.playDash();
      }
    } else if (boss.state === "charge") {
      if (Math.random() < 0.55) {
        boss.afterimages.push({ x: boss.x, y: boss.y, facing: boss.facing, life: 0.16, maxLife: 0.16 });
      }
      if (boss.stateTimer <= 0 || boss.x <= boss.arenaMinX + 36 || boss.x >= boss.arenaMaxX - 36) {
        boss.state = "idle"; boss.stateTimer = 0.95; boss.vx = 0;
      }
    } else if (boss.state === "leap") {
      boss.vy += 880 * dt;
      boss.y += boss.vy * dt;
      if (boss.y >= 296) {
        boss.y = 296; boss.vy = 0; boss.vx = 0; boss.state = "idle"; boss.stateTimer = 1.1;
        boss.squashX = 1.28; boss.squashY = 0.76;
        game.addShake(6.5, 0.22); sound.playDiveImpact();
        game.spawnBurst(boss.x, 292, "#38bdf8", 16, 150);
        for (const dir of [-1, 1]) {
          game.spawnEnemyProjectile({ kind: "tide_orb", x: boss.x + dir * 30, y: 282, vx: dir * 165, vy: 0, radius: 10, color: "#38bdf8", life: 2.2 });
        }
      }
    }
    boss.x = Math.max(boss.arenaMinX + 36, Math.min(boss.arenaMaxX - 36, boss.x + boss.vx * dt));
    _checkBossBodyContact(boss, player, game);
    return;
  }

  if (boss.kind === "angler_king") {
    boss.stateTimer -= dt;
    if (boss.state === "hover") {
      const targetX = player.x > 1680 ? 1480 : 1860;
      const targetY = 162 + Math.sin(boss.animFrame * 0.5) * 18;
      boss.x += (targetX - boss.x) * Math.min(1, dt * 2.2);
      boss.y += (targetY - boss.y) * Math.min(1, dt * 3.0);
      boss.facing = player.x < boss.x ? -1 : 1;
      if (boss.stateTimer <= 0) {
        boss.patternIdx++;
        if (boss.patternIdx % 3 === 1) { boss.state = "lantern_windup"; boss.stateTimer = 0.55; sound.playTelegraph(); }
        else if (boss.patternIdx % 3 === 2) {
          boss.state = "swoop_windup"; boss.stateTimer = 0.55;
          boss.chargeDir = player.x < boss.x ? -1 : 1; boss.facing = boss.chargeDir;
          sound.playTelegraph();
        } else { boss.state = "slam_rise"; boss.stateTimer = 0.65; sound.playTelegraph(); }
      }
    } else if (boss.state === "lantern_windup") {
      if (boss.stateTimer <= 0) {
        const baseAng = Math.atan2(player.y - 22 - (boss.y - 26), player.x - boss.x);
        sound.playSpell();
        for (let i = -2; i <= 2; i++) {
          const ang = baseAng + i * 0.24;
          game.spawnEnemyProjectile({ kind: "lantern_orb", x: boss.x + boss.facing * 42, y: boss.y - 34, vx: Math.cos(ang) * 170, vy: Math.sin(ang) * 170, radius: 8, color: "#fde047", life: 3.0 });
        }
        boss.state = "hover"; boss.stateTimer = 1.25;
      }
    } else if (boss.state === "swoop_windup") {
      boss.y += (266 - boss.y) * Math.min(1, dt * 6);
      if (boss.stateTimer <= 0) { boss.state = "swoop"; boss.vx = boss.chargeDir * 315; boss.stateTimer = 1.25; boss.squashX = 1.22; boss.squashY = 0.84; sound.playBossRoar(); }
    } else if (boss.state === "swoop") {
      boss.x += boss.vx * dt;
      if (Math.random() < 0.55) boss.afterimages.push({ x: boss.x, y: boss.y, facing: boss.facing, life: 0.16, maxLife: 0.16 });
      if (boss.x < boss.arenaMinX + 55 || boss.x > boss.arenaMaxX - 55 || boss.stateTimer <= 0) {
        boss.vx = 0; boss.state = "hover"; boss.stateTimer = 1.05;
      }
    } else if (boss.state === "slam_rise") {
      boss.x += (player.x - boss.x) * Math.min(1, dt * 4);
      boss.y += (120 - boss.y) * Math.min(1, dt * 5);
      if (boss.stateTimer <= 0) { boss.state = "slam_drop"; boss.vy = 390; }
    } else if (boss.state === "slam_drop") {
      boss.y += boss.vy * dt;
      if (boss.y >= 292) {
        boss.y = 292; boss.vy = 0; boss.state = "hover"; boss.stateTimer = 1.2;
        game.addShake(7, 0.22); sound.playHitMaterial("water", true);
        for (const dir of [-1, 1]) {
          game.spawnEnemyProjectile({ kind: "tide_orb", x: boss.x + dir * 24, y: 280, vx: dir * 200, vy: 0, radius: 11, color: "#22d3ee", life: 2.5 });
        }
      }
    }
    _checkBossBodyContact(boss, player, game);
    return;
  }

  if (boss.kind === "kraken_rescue") {
    let totalHp = 0;
    const aliveList = [];
    for (const sh of boss.shackles) {
      if (sh.flashTimer > 0) sh.flashTimer -= dt;
      if (!sh.broken) {
        sh.sway += dt * 2.5;
        sh.y = sh.baseY + Math.sin(sh.sway) * 14;
        totalHp += sh.hp;
        aliveList.push(sh);
      }
    }
    boss.hp = totalHp;
    if (aliveList.length === 0) {
      boss.dead = true;
      game.onBossDefeated(boss);
      return;
    }
    boss.attackTimer -= dt;
    if (boss.attackTimer <= 0) {
      boss.attackTimer = 1.45 + aliveList.length * 0.25;
      const shooter = aliveList[Math.floor(Math.random() * aliveList.length)];
      const dx = player.x - shooter.x, dy = player.y - 24 - shooter.y;
      sound.playSpell();
      for (const spread of [-0.22, 0, 0.22]) {
        const ang = Math.atan2(dy, dx) + spread;
        game.spawnEnemyProjectile({ kind: "ink_orb", x: shooter.x, y: shooter.y - 10, vx: Math.cos(ang) * 165, vy: Math.sin(ang) * 165, radius: 8, color: "#a855f7", life: 2.6 });
      }
    }
    return;
  }

  if (boss.kind === "father_dario") {
    for (let i = boss.pillars.length - 1; i >= 0; i--) {
      const p = boss.pillars[i];
      if (p.warnTimer > 0) {
        p.warnTimer -= dt;
        if (p.warnTimer <= 0) { sound.playPillarBlast(); game.addShake(4.8, 0.14); }
      } else {
        p.activeTimer -= dt;
        const pb = player.getBounds();
        if (pb.right > p.x - p.w / 2 + 4 && pb.left < p.x + p.w / 2 - 4) {
          player.takeDamage(1, p.x, game);
        }
        if (p.activeTimer <= 0) boss.pillars.splice(i, 1);
      }
    }

    if (boss.explodedTimer > 0) {
      boss.explodedTimer -= dt;
      boss.y += (296 - boss.y) * Math.min(1, dt * 8);
      if (boss.explodedTimer <= 0) { boss.state = "idle"; boss.stateTimer = 0.7; }
      return;
    }
    if (boss.roastWindow > 0) boss.roastWindow -= dt;

    boss.stateTimer -= dt;
    if (boss.state === "idle") {
      boss.facing = player.x < boss.x ? -1 : 1;
      boss.y += (296 - boss.y) * Math.min(1, dt * 8);
      if (boss.stateTimer <= 0) {
        boss.patternIdx++;
        if (boss.patternIdx % 3 === 0) {
          boss.state = "pompous_channel";
          boss.stateTimer = 4.0;
          boss.roastWindow = 4.0;
          boss.speechBubble = { text: "跪下！屈服于本神父至高无上的威严吧！", timer: 3.6 };
          sound.playBossRoar();
        } else if (boss.patternIdx % 3 === 1) {
          boss.state = "pillars";
          boss.x = player.x > 660 ? 380 : 900;
          boss.facing = player.x < boss.x ? -1 : 1;
          boss.stateTimer = 1.65;
          sound.playPillarWarn();
          game.spawnBurst(boss.x, boss.y - 36, "#fde047", 16, 130);
          for (const pxPos of [player.x, Math.max(330, player.x - 140), Math.min(990, player.x + 140)]) {
            boss.pillars.push({ x: pxPos, w: 34, warnTimer: 0.78, activeTimer: 0.42 });
          }
          boss.speechBubble = { text: "接受圣律的惩戒！", timer: 1.5 };
        } else {
          boss.state = "chains";
          boss.stateTimer = 1.3;
          boss.facing = player.x < boss.x ? -1 : 1;
          sound.playSpell();
          const baseAng = Math.atan2(player.y - 22 - (boss.y - 44), player.x - boss.x);
          for (const off of [-0.28, -0.1, 0.1, 0.28]) {
            const ang = baseAng + off;
            game.spawnEnemyProjectile({ kind: "fireball", x: boss.x + boss.facing * 20, y: boss.y - 44, vx: Math.cos(ang) * 205, vy: Math.sin(ang) * 205, radius: 9, color: "#f59e0b", life: 2.6 });
          }
        }
      }
    } else if (boss.state === "pompous_channel") {
      boss.y += (232 - boss.y) * Math.min(1, dt * 4);
      if (Math.random() < 0.08) {
        const ang = Math.random() * Math.PI * 2;
        game.spawnEnemyProjectile({ kind: "chain_orb", x: boss.x, y: boss.y - 44, vx: Math.cos(ang) * 145, vy: Math.sin(ang) * 145, radius: 7, color: "#fbbf24", life: 2.2 });
      }
      if (boss.stateTimer <= 0) { boss.roastWindow = 0; boss.state = "idle"; boss.stateTimer = 0.85; }
    } else if (boss.stateTimer <= 0) {
      boss.state = "idle"; boss.stateTimer = 0.95;
    }
    _checkBossBodyContact(boss, player, game);
    return;
  }

  if (boss.kind === "leviathan") {
    if (boss.soothed) return;
    boss.singTimer -= dt;
    if (boss.singTimer <= 0) {
      boss.singTimer = 4.2;
      if (game.companions.dafeiyu) game.companions.dafeiyu.say("大海听见我的歌声了吗——", 2.0);
      player.soul = Math.min(player.maxSoul, player.soul + 18);
    }
    boss.stateTimer -= dt;
    if (boss.state === "hover") {
      boss.x += (boss.baseX - boss.x) * Math.min(1, dt * 2.5);
      boss.y = boss.baseY + Math.sin(boss.animFrame * 0.45) * 24;
      if (boss.stateTimer <= 0) {
        boss.patternIdx++;
        if (boss.patternIdx % 3 === 1) {
          boss.state = "tidal_wave"; boss.stateTimer = 1.4;
          sound.playBossRoar(); game.addShake(6, 0.25);
          for (let i = 0; i < 3; i++) {
            game.spawnEnemyProjectile({ kind: "mega_wave", x: boss.x - 45 + i * 18, y: 280 - i * 14, vx: -215, vy: 0, radius: 14, color: "#38bdf8", life: 3.4 });
          }
        } else if (boss.patternIdx % 3 === 2) {
          boss.state = "bubble_rain"; boss.stateTimer = 1.65; sound.playSpell();
          for (let i = 0; i < 6; i++) {
            game.spawnEnemyProjectile({ kind: "abyss_bubble", x: 340 + i * 115 + (Math.random() - 0.5) * 35, y: 38, vx: (Math.random() - 0.5) * 28, vy: 135 + Math.random() * 45, radius: 10, color: "#c084fc", life: 2.8 });
          }
        } else { boss.state = "lunge_windup"; boss.stateTimer = 0.65; sound.playTelegraph(); }
      }
    } else if (boss.state === "lunge_windup") {
      boss.x += (920 - boss.x) * Math.min(1, dt * 4);
      boss.y += (238 - boss.y) * Math.min(1, dt * 5);
      if (boss.stateTimer <= 0) { boss.state = "lunge"; boss.vx = -345; boss.stateTimer = 1.35; boss.squashX = 1.18; boss.squashY = 0.86; sound.playBossRoar(); }
    } else if (boss.state === "lunge") {
      boss.x += boss.vx * dt;
      if (Math.random() < 0.55) boss.afterimages.push({ x: boss.x, y: boss.y, facing: -1, life: 0.16, maxLife: 0.16 });
      if (boss.x <= 420 || boss.stateTimer <= 0) { boss.vx = 0; boss.state = "hover"; boss.stateTimer = 1.1; }
    } else {
      boss.y = boss.baseY + Math.sin(boss.animFrame * 0.45) * 20;
      if (boss.stateTimer <= 0) { boss.state = "hover"; boss.stateTimer = 1.1; }
    }
    _checkBossBodyContact(boss, player, game);
  }
}

function _checkBossBodyContact(boss, player, game) {
  if (boss.explodedTimer > 0) return;
  const pb = player.getBounds();
  const bb = getEnemyBounds(boss);
  if (pb.right > bb.left + 8 && pb.left < bb.right - 8 && pb.bottom > bb.top + 8 && pb.top < bb.bottom - 8) {
    player.takeDamage(1, boss.x, game);
  }
}
