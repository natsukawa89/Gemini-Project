// Expressive Full-Body Action Combat Controller for 极其猫 (v5)
// - Every single action drives real physical body choreography (tilt, offset, squash/stretch,
//   rising uppercut hop, double-jump somersault, cyclone spin, spear throw windup/lunge,
//   3-bite chomp head-dip, skid-turn, terrain-synced footsteps & landing thuds)!
// - 0ms-synced audio hooks on every physical contact, swing, bite, step, and landing!

import { sound } from "./audio.js";

const GRAVITY = 1040;
const MAX_FALL = 460;
const WALL_SLIDE_MAX = 80;
const MOVE_SPEED = 216;
const JUMP_VEL = -412;
const DOUBLE_JUMP_VEL = -372;
const POGO_VEL = -408;
const DASH_SPEED = 476;
const DASH_DURATION = 0.16;
const DASH_COOLDOWN = 0.38;
const SLASH_DURATION = 0.18;
const SLASH_COOLDOWN = 0.20;

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.lastGroundX = x;
    this.lastGroundY = y;
    this.w = 22;
    this.h = 44;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;

    this.onGround = false;
    this.wallDir = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.doubleJumpReady = true;
    this.wallJumpLock = 0;

    // Dash
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.airDashReady = true;
    this.afterimages = [];

    // 8-Directional Cat-Claw Moveset + Charged Cyclone!
    this.slashTimer = 0;
    this.slashMaxDur = 0.18;
    this.slashCooldown = 0;
    this.slashKind = "side_1";
    this.slashFacing = 1;
    this.slashHitIds = new Set();
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.hitComboCount = 0;
    this.hitComboTimer = 0;
    this.chargeTimer = 0;
    this.chargeReadyNotified = false;
    this.cyclonePulseIdx = 0;

    // Star-Lance Throw Body Pose (visible held spear windup -> forward thrust!)
    this.lancePoseTimer = 0;
    this.lancePoseAngle = 0;
    this.lanceCd = 0;

    // Star-Lance Plunge Dive
    this.diveState = "none";
    this.diveTimer = 0;
    this.diveEmpowered = false;
    this.diveHitIds = new Set();

    // Expressive 3-Bite Eating Animation + Snack Pouch ([G] Eat Anytime!)
    this.snackBag = [
      { kind: "mantou", label: "热呼呼石烤甜馒头" },
      { kind: "taiyaki", label: "黄金蜂蜜鲷鱼烧" },
    ];
    this.eatTimer = 0;
    this.eatDuration = 1.05;
    this.eatKind = null;
    this.eatLabel = "";
    this.eatBiteStage = 0;
    this.eatBitesDone = 0;
    this.eatChompPulse = 0;
    this.eatHandProgress = 0;

    // Full-Body Procedural Animation State!
    this.bodyTilt = 0;
    this.bodyOffsetX = 0;
    this.bodyOffsetY = 0;
    this.flipTimer = 0;
    this.flipDir = 1;
    this.stepTimer = 0;
    this.skidCd = 0;
    this.swimBubbleCd = 0;
    this.benchTimer = 0;
    this.squashX = 1;
    this.squashY = 1;

    // Health (Masks) & Star-Soul Vessel
    this.maxHp = 5;
    this.hp = 5;
    this.soul = 66;
    this.maxSoul = 100;
    this.invulnTimer = 0;
    this.hurtKnockTimer = 0;
    this.tidalShield = false;

    // Focus Heal
    this.focusTimer = 0;
    this.focusNeeded = 0.66;
    this.isFocusing = false;

    // Companion Cooldowns
    this.claudeCd = 0;
    this.dafeiyuCd = 0;
    this.triComboCd = 0;

    this.sittingBench = null;
    this.anim = "idle";
    this.animFrame = 0;
    this.castAnimTimer = 0;
    this.speechBubble = null;
  }

  getBounds() {
    return {
      left: this.x - this.w / 2,
      right: this.x + this.w / 2,
      top: this.y - this.h,
      bottom: this.y,
    };
  }

  say(text, duration = 2.6) {
    this.speechBubble = { text, timer: duration, maxTimer: duration };
  }

  fullHeal() {
    this.hp = this.maxHp;
    this.soul = Math.max(this.soul, 66);
  }

  registerComboHit(game) {
    this.hitComboCount++;
    this.hitComboTimer = 2.8;
    if (game && game.triggerComboPop) game.triggerComboPop();
  }

  isDownwardAttack() {
    return this.slashTimer > 0 && (this.slashKind === "down" || this.slashKind === "diag_down");
  }

  getSlashDamage() {
    switch (this.slashKind) {
      case "x_finisher": return 30;
      case "dash_claw": return 26;
      case "uppercut": return 24;
      case "diag_down": return 22;
      case "diag_up": return 21;
      case "down": return 20;
      case "side_2": return 20;
      case "cyclone": return 18;
      default: return 18;
    }
  }

  startEating(kind, label, game) {
    this.eatKind = kind || "mantou";
    this.eatLabel = label || "热呼呼石烤甜馒头";
    this.eatTimer = this.eatDuration;
    this.eatBiteStage = 0;
    this.eatBitesDone = 0;
    this.eatChompPulse = 0;
    this.eatHandProgress = 0.25;
    this.flipTimer = 0;
    this.bodyTilt = 0;
    this.isFocusing = false;
    this.focusTimer = 0;
    this.chargeTimer = 0;
    this.vx *= 0.2;
    this.squashX = 0.94;
    this.squashY = 1.06;
    sound.playSnackLift();
    game.spawnBurst(this.x + this.facing * 12, this.y - 30, "#fde047", 8, 65);
    this.say(`哇，${this.eatLabel}！开动喵！`, 1.5);
    if (game.companions && game.companions.dafeiyu && game.companions.dafeiyu.active) {
      game.companions.dafeiyu.eatTimer = 1.05;
      game.companions.dafeiyu.eatDuration = 1.05;
      game.companions.dafeiyu.eatKind = this.eatKind;
      game.companions.dafeiyu.eatBiteStage = 0;
      game.companions.dafeiyu.say("啊呜！我也捧着一起吃！", 2.0);
    }
    if (game.companions && game.companions.claude && game.companions.claude.active) {
      game.companions.claude.say("慢些吃，别噎着。", 1.8);
    }
  }

  getSlashBox() {
    if (this.diveState === "falling") {
      return { left: this.x - 24, right: this.x + 24, top: this.y - this.h, bottom: this.y + 20 };
    }
    if (this.slashTimer <= 0) return null;
    if (this.slashKind === "cyclone") {
      return { left: this.x - 62, right: this.x + 62, top: this.y - this.h - 18, bottom: this.y + 10 };
    }
    const f = this.slashFacing;
    if (this.slashKind === "down") {
      return { left: this.x - 30, right: this.x + 30, top: this.y - 8, bottom: this.y + 46 };
    }
    if (this.slashKind === "diag_down") {
      return f > 0
        ? { left: this.x - 4, right: this.x + 58, top: this.y - 26, bottom: this.y + 40 }
        : { left: this.x - 58, right: this.x + 4, top: this.y - 26, bottom: this.y + 40 };
    }
    if (this.slashKind === "diag_up") {
      return f > 0
        ? { left: this.x - 4, right: this.x + 58, top: this.y - this.h - 40, bottom: this.y - 12 }
        : { left: this.x - 58, right: this.x + 4, top: this.y - this.h - 40, bottom: this.y - 12 };
    }
    if (this.slashKind === "uppercut") {
      return f > 0
        ? { left: this.x - 16, right: this.x + 48, top: this.y - this.h - 44, bottom: this.y + 2 }
        : { left: this.x - 48, right: this.x + 16, top: this.y - this.h - 44, bottom: this.y + 2 };
    }
    if (this.slashKind === "dash_claw") {
      return f > 0
        ? { left: this.x - 6, right: this.x + 76, top: this.y - this.h - 6, bottom: this.y + 4 }
        : { left: this.x - 76, right: this.x + 6, top: this.y - this.h - 6, bottom: this.y + 4 };
    }
    if (this.slashKind === "x_finisher") {
      return f > 0
        ? { left: this.x - 16, right: this.x + 68, top: this.y - this.h - 10, bottom: this.y + 4 }
        : { left: this.x - 68, right: this.x + 16, top: this.y - this.h - 10, bottom: this.y + 4 };
    }
    return f > 0
      ? { left: this.x - 2, right: this.x + 56, top: this.y - this.h - 4, bottom: this.y + 2 }
      : { left: this.x - 56, right: this.x + 2, top: this.y - this.h - 4, bottom: this.y + 2 };
  }

  triggerPogo(game, diagDir = 0) {
    this.vy = diagDir !== 0 ? POGO_VEL * 0.94 : POGO_VEL;
    if (diagDir !== 0) this.vx = -diagDir * 148;
    this.doubleJumpReady = true;
    this.airDashReady = true;
    this.diveState = "none";
    this.squashX = 0.78;
    this.squashY = 1.28;
    this.flipTimer = 0.16;
    this.flipDir = diagDir !== 0 ? -diagDir : this.facing;
    sound.playPogo();
    game.addHitstop(0.044);
    game.addShake(3.6, 0.11);
    game.spawnHitFx(this.x + diagDir * 16, this.y + 10, Math.PI / 2, false);
    game.spawnBurst(this.x + diagDir * 16, this.y + 10, "#fde047", 10, 145);
    game.spawnBurst(this.x + diagDir * 16, this.y + 10, "#f472b6", 7, 100);
    game.spawnFloatingText(this.x, this.y - 52, diagDir !== 0 ? "斜劈弹跃!" : "下劈弹跳!", "#fde047");
  }

  takeDamage(amount, sourceX, game) {
    if (this.invulnTimer > 0 || this.dashTimer > 0 || this.sittingBench || (this.diveState !== "none" && this.diveEmpowered)) {
      return false;
    }
    if (this.tidalShield) {
      this.tidalShield = false;
      this.invulnTimer = 0.9;
      this.squashX = 1.24; this.squashY = 0.82;
      sound.playPogo();
      game.spawnHitFx(this.x, this.y - 22, 0, true);
      game.spawnBurst(this.x, this.y - 22, "#38bdf8", 16, 160);
      game.spawnFloatingText(this.x, this.y - 54, "潮汐护盾抵挡!", "#bae6fd");
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1.25;
    this.hurtKnockTimer = 0.22;
    this.diveState = "none";
    this.eatTimer = 0;
    this.isFocusing = false;
    this.focusTimer = 0;
    this.chargeTimer = 0;
    this.hitComboCount = 0;
    const pushDir = this.x >= sourceX ? 1 : -1;
    this.vx = pushDir * 215;
    this.vy = -235;
    this.squashX = 1.28; this.squashY = 0.78;
    this.bodyTilt = -pushDir * 0.35;
    sound.playHurt();
    game.addHitstop(0.08);
    game.addShake(7.8, 0.24);
    game.spawnHitFx(this.x, this.y - 22, 0, true);
    game.spawnBurst(this.x, this.y - 22, "#f43f5e", 14, 170);
    game.spawnFloatingText(this.x, this.y - 54, `-${amount}`, "#fda4af");
    return true;
  }

  _startDive(empowered, game) {
    this.diveState = "windup";
    this.diveTimer = 0.11;
    this.diveEmpowered = empowered;
    this.diveHitIds.clear();
    this.dashTimer = 0;
    this.eatTimer = 0;
    this.vx = 0;
    this.vy = -78;
    this.squashX = 1.22;
    this.squashY = 0.80;
    this.castAnimTimer = 0.42;
    if (empowered) {
      this.soul = Math.max(0, this.soul - 22);
      this.invulnTimer = Math.max(this.invulnTimer, 0.55);
      game.spawnBurst(this.x, this.y - 22, "#fde047", 14, 120);
      game.spawnFloatingText(this.x, this.y - 56, "星枪俯冲下戳!!", "#fde047");
    } else {
      game.spawnFloatingText(this.x, this.y - 52, "星枪下戳!", "#c084fc");
    }
    sound.playDiveStart();
  }

  _throwStarLance(input, moveInput, game) {
    this.soul = Math.max(0, this.soul - 16);
    this.lanceCd = 0.34;
    this.castAnimTimer = 0.26;
    if (moveInput !== 0) this.facing = moveInput;

    let dx = this.facing;
    let dy = 0;
    if (input.upAim && moveInput !== 0) {
      dx = moveInput * 0.72; dy = -0.72;
    } else if (input.upAim) {
      dx = 0; dy = -1;
    } else if (!this.onGround && input.down && moveInput !== 0) {
      dx = moveInput * 0.72; dy = 0.72;
    } else {
      dx = this.facing; dy = 0;
    }

    const speed = 475;
    const angle = Math.atan2(dy, dx);
    // Physical throwing body lunge + recoil!
    this.lancePoseTimer = 0.24;
    this.lancePoseAngle = angle;
    this.bodyTilt = dx * 0.28;
    this.bodyOffsetX = dx * 6;
    this.squashX = 1.24;
    this.squashY = 0.84;
    this.vx -= dx * 65;

    sound.playLanceThrow();
    game.addShake(3.2, 0.1);
    game.spawnPlayerProjectile({
      kind: "star_lance",
      x: this.x + dx * 22,
      y: this.y - 24 + dy * 14,
      vx: dx * speed,
      vy: dy * speed,
      angle,
      radius: 14,
      damage: 32,
      pierce: true,
      life: 0.78,
    });
    game.spawnHitFx(this.x + dx * 20, this.y - 24 + dy * 14, angle, false);
    game.spawnBurst(this.x + dx * 18, this.y - 24 + dy * 14, "#fde047", 10, 125);
  }

  _spawnTerrainDust(zone, game, count = 3, dir = 0) {
    const col = zone.theme === "cliffs"
      ? (Math.random() < 0.5 ? "#bbf7d0" : "#fef08a")
      : zone.theme === "underwater"
      ? "#7dd3fc"
      : zone.theme === "town"
      ? "#fde68a"
      : "#cbd5e1";
    for (let i = 0; i < count; i++) {
      game.spawnParticle({
        x: this.x + (Math.random() - 0.5) * 10,
        y: this.y - 2,
        vx: dir * (22 + Math.random() * 42) + (Math.random() - 0.5) * 32,
        vy: -18 - Math.random() * 34,
        color: col,
        size: Math.random() < 0.4 ? 3 : 2,
        life: 0.22 + Math.random() * 0.16,
      });
    }
  }

  update(dt, input, zone, game) {
    // Elastic recovery of squash, offset & tilt
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 16);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 16);
    this.bodyOffsetX += (0 - this.bodyOffsetX) * Math.min(1, dt * 18);
    this.bodyOffsetY += (0 - this.bodyOffsetY) * Math.min(1, dt * 18);

    if (this.speechBubble) {
      this.speechBubble.timer -= dt;
      if (this.speechBubble.timer <= 0) this.speechBubble = null;
    }
    if (this.hitComboTimer > 0) {
      this.hitComboTimer -= dt;
      if (this.hitComboTimer <= 0) this.hitComboCount = 0;
    }
    if (this.flipTimer > 0) this.flipTimer = Math.max(0, this.flipTimer - dt);
    if (this.lancePoseTimer > 0) this.lancePoseTimer = Math.max(0, this.lancePoseTimer - dt);
    if (this.skidCd > 0) this.skidCd -= dt;
    if (this.eatChompPulse > 0) this.eatChompPulse = Math.max(0, this.eatChompPulse - dt * 5);

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hurtKnockTimer > 0) this.hurtKnockTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.slashCooldown > 0) this.slashCooldown -= dt;
    if (this.slashTimer > 0) {
      this.slashTimer -= dt;
      if (this.slashKind === "cyclone") {
        // Rapid tornado afterimages during spinning Star-Claw Cyclone!
        if (Math.random() < 0.72) {
          this.afterimages.push({ x: this.x, y: this.y, facing: Math.random() < 0.5 ? 1 : -1, anim: "star_cast", frame: 3, life: 0.14, maxLife: 0.14 });
        }
        const expectedPulse = Math.floor((0.34 - Math.max(0, this.slashTimer)) / 0.108);
        if (expectedPulse > this.cyclonePulseIdx) {
          this.cyclonePulseIdx = expectedPulse;
          this.slashHitIds.clear();
        }
      }
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.wallJumpLock > 0) this.wallJumpLock -= dt;
    if (this.castAnimTimer > 0) this.castAnimTimer -= dt;
    if (this.claudeCd > 0) this.claudeCd -= dt;
    if (this.dafeiyuCd > 0) this.dafeiyuCd -= dt;
    if (this.triComboCd > 0) this.triComboCd -= dt;
    if (this.lanceCd > 0) this.lanceCd -= dt;

    // On-demand Snack Eating [G] from 极其猫's Snack Pouch!
    if (input.eatPressed && this.eatTimer <= 0 && !this.sittingBench && this.diveState === "none" && this.snackBag.length > 0) {
      const snack = this.snackBag.shift();
      this.startEating(snack.kind, snack.label, game);
    }

    // Active 3-Bite Hand-Held Eating Animation (ZERO body rotation/spinning!)
    if (this.eatTimer > 0) {
      if (input.dashPressed || input.jumpPressed || input.slashPressed || this.hurtKnockTimer > 0) {
        this.eatTimer = 0;
        this.eatHandProgress = 0;
      } else {
        this.eatTimer -= dt;
        const elapsed = this.eatDuration - this.eatTimer;
        this.vx *= 0.72;
        this.flipTimer = 0;
        this.bodyTilt = 0;
        // Smooth 3-bite hand lift to mouth curve (0 = chest, 1 = touching mouth)
        const cycle = (elapsed % 0.28) / 0.28;
        this.eatHandProgress = elapsed < 0.84 ? 0.35 + Math.sin(cycle * Math.PI) * 0.65 : Math.max(0, 1 - (elapsed - 0.84) * 4.5);
        const mouthX = this.x + this.facing * 11;
        const mouthY = this.y - 32;
        const spawnCrumbs = (cnt) => {
          const cols = this.eatKind === "tart" ? ["#f472b6", "#f8fafc", "#fde047"] : ["#f59e0b", "#fde68a", "#fef3c7"];
          for (let i = 0; i < cnt; i++) {
            game.spawnParticle({
              x: mouthX,
              y: mouthY,
              vx: this.facing * (24 + Math.random() * 48) + (Math.random() - 0.5) * 38,
              vy: -32 - Math.random() * 52,
              color: cols[i % cols.length],
              size: Math.random() < 0.45 ? 3 : 2,
              life: 0.36 + Math.random() * 0.24,
            });
          }
        };
        if (elapsed >= 0.26 && this.eatBitesDone === 0) {
          this.eatBitesDone = 1;
          this.eatBiteStage = 1;
          this.eatChompPulse = 1.0;
          this.bodyOffsetX = this.facing * 2;
          this.bodyOffsetY = 1;
          this.squashX = 1.12; this.squashY = 0.90;
          sound.playBite(0);
          spawnCrumbs(8);
        } else if (elapsed >= 0.54 && this.eatBitesDone === 1) {
          this.eatBitesDone = 2;
          this.eatBiteStage = 2;
          this.eatChompPulse = 1.0;
          this.bodyOffsetX = this.facing * 2;
          this.bodyOffsetY = 1;
          this.squashX = 1.12; this.squashY = 0.90;
          sound.playBite(1);
          spawnCrumbs(9);
        } else if (elapsed >= 0.82 && this.eatBitesDone === 2) {
          this.eatBitesDone = 3;
          this.eatBiteStage = 3;
          this.eatChompPulse = 0.5;
          sound.playBite(2);
          this.hp = Math.min(this.maxHp, this.hp + 1);
          this.soul = Math.min(this.maxSoul, this.soul + 35);
          // Upright delighted mini-hop — ZERO somersault / ZERO spinning!
          this.squashX = 0.90; this.squashY = 1.16;
          if (this.onGround) this.vy = -118;
          spawnCrumbs(7);
          game.spawnBurst(this.x, this.y - 28, "#fde047", 14, 110);
          game.spawnBurst(this.x, this.y - 28, "#f472b6", 9, 90);
          game.spawnFloatingText(this.x, this.y - 56, `啊呜！极其美味喵！+1血`, "#fef08a");
          const happyLines = {
            mantou: "啊呜——捧着吃热石烤甜馒头极其香甜喵！！",
            tart: "草莓奶油塔入口即化，甜得极其犯规喵！！",
            taiyaki: "热乎乎的黄金鲷鱼烧极其好吃喵！！",
          };
          this.say(happyLines[this.eatKind] || "极其好吃喵！！", 2.4);
        }
      }
    } else {
      this.eatHandProgress = 0;
    }

    if (this.sittingBench) {
      this.x = this.sittingBench.x;
      this.y = this.sittingBench.y;
      this.vx = 0; this.vy = 0;
      this.bodyTilt = 0; this.bodyOffsetX = 0; this.bodyOffsetY = 0; this.flipTimer = 0;
      this.benchTimer += dt;
      this.anim = "idle"; this.animFrame += dt * 5;
      if (Math.random() < 0.14) {
        game.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 34, y: this.y - 10,
          vx: (Math.random() - 0.5) * 8, vy: -24 - Math.random() * 18,
          color: "#fde047", size: 2, life: 0.65,
        });
      }
      if (input.left || input.right || input.jumpPressed || input.slashPressed || input.dashPressed) {
        this.sittingBench = null;
        this.benchTimer = 0;
        this.vy = -135;
        this.squashX = 0.86; this.squashY = 1.18;
        sound.playJump(false);
      }
      return;
    }

    const moveInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    // =========================================================================
    // STAR-LANCE PLUNGE DIVE (持枪垂直下戳!)
    // =========================================================================
    if (this.diveState !== "none") {
      if (this.diveState === "windup") {
        this.diveTimer -= dt;
        this.vx = 0; this.vy *= 0.8;
        this.bodyTilt = this.facing * 0.25;
        if (this.diveTimer <= 0) {
          this.diveState = "falling";
          this.vy = this.diveEmpowered ? 660 : 560;
          this.squashX = 0.72; this.squashY = 1.36;
          this.bodyTilt = 0;
        }
      } else if (this.diveState === "falling") {
        this.vx = 0; this.vy = this.diveEmpowered ? 660 : 560;
        if (Math.random() < 0.75) {
          this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, anim: "star_cast", frame: 4, life: 0.16, maxLife: 0.16 });
        }
        const prevB = this.y;
        this.y += this.vy * dt;
        let landed = false;
        const by = this.getBounds();
        for (const s of zone.solids) {
          if (s.gateFlag && game.flags[s.gateFlag]) continue;
          if (by.right <= s.x + 2 || by.left >= s.x + s.w - 2) continue;
          if (prevB <= s.y + 18 && by.bottom >= s.y) {
            this.y = s.y; this.vy = 0; this.onGround = true; landed = true; break;
          }
        }
        if (landed || this.y > zone.height) {
          if (this.y > zone.height) { this.y = zone.safeY; this.x = zone.safeX; }
          this.diveState = "recover"; this.diveTimer = 0.15;
          this.squashX = 1.42; this.squashY = 0.66;
          this.bodyOffsetY = 4;
          sound.playDiveImpact();
          game.addHitstop(0.055);
          game.addShake(this.diveEmpowered ? 9.0 : 5.5, 0.24);
          game.spawnHitFx(this.x, this.y - 6, Math.PI / 2, true);
          game.spawnBurst(this.x, this.y - 6, "#fde047", this.diveEmpowered ? 26 : 14, 215);
          game.spawnBurst(this.x, this.y - 6, "#c084fc", this.diveEmpowered ? 18 : 10, 175);
          this._spawnTerrainDust(zone, game, 10, 0);
          const dmg = this.diveEmpowered ? 38 : 22;
          const life = this.diveEmpowered ? 0.45 : 0.24;
          for (const dir of [-1, 1]) {
            game.spawnPlayerProjectile({
              kind: "dive_wave", x: this.x + dir * 16, y: this.y - 14,
              vx: dir * 320, vy: 0, radius: this.diveEmpowered ? 20 : 14,
              damage: dmg, pierce: true, clearsBullets: this.diveEmpowered, life, facing: dir,
            });
          }
        }
      } else if (this.diveState === "recover") {
        this.diveTimer -= dt;
        if (this.diveTimer <= 0) this.diveState = "none";
      }
      this.anim = "star_cast";
      this.animFrame += dt * 18;
      return;
    }

    // Focus Heal (Hold C / H)
    if (input.focusHeld && this.onGround && Math.abs(moveInput) === 0 && this.soul >= 33 && this.hp < this.maxHp && this.hurtKnockTimer <= 0 && this.dashTimer <= 0) {
      this.isFocusing = true; this.vx = 0; this.focusTimer += dt;
      this.bodyOffsetY = 2;
      if (Math.random() < 0.5) {
        const ang = Math.random() * Math.PI * 2, rad = 24 + Math.random() * 14;
        game.spawnParticle({
          x: this.x + Math.cos(ang) * rad, y: this.y - 22 + Math.sin(ang) * rad,
          vx: -Math.cos(ang) * 44, vy: -Math.sin(ang) * 44,
          color: Math.random() < 0.5 ? "#e9d5ff" : "#fde047", size: 2, life: 0.34,
        });
      }
      if (this.focusTimer >= this.focusNeeded) {
        this.focusTimer = 0; this.soul = Math.max(0, this.soul - 33);
        this.hp = Math.min(this.maxHp, this.hp + 1); this.castAnimTimer = 0.25;
        this.squashX = 0.84; this.squashY = 1.24;
        sound.playHeal();
        game.spawnBurst(this.x, this.y - 22, "#fde047", 18, 125);
        game.spawnFloatingText(this.x, this.y - 54, "星魂凝聚 +1", "#fef08a");
      }
    } else {
      this.isFocusing = false;
      this.focusTimer = Math.max(0, this.focusTimer - dt * 2.5);
    }

    if (input.jumpPressed) this.jumpBufferTimer = 0.13;
    else if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    // Trigger Star-Lance Plunge Dive (`V` in midair OR `Air straight S + U`)
    if (!this.onGround && !this.isFocusing && (input.divePressed || (input.lancePressed && input.down && moveInput === 0))) {
      this._startDive(this.soul >= 22, game);
      return;
    }

    // Dash
    if (input.dashPressed && this.dashCooldown <= 0 && this.dashTimer <= 0 && (this.onGround || this.airDashReady) && !this.isFocusing) {
      if (moveInput !== 0) this.facing = moveInput;
      this.dashTimer = DASH_DURATION; this.dashCooldown = DASH_COOLDOWN;
      if (!this.onGround) this.airDashReady = false;
      this.vx = this.facing * DASH_SPEED; this.vy = 0;
      this.squashX = 1.32; this.squashY = 0.74;
      this.bodyTilt = this.facing * 0.28;
      sound.playDash();
      this._spawnTerrainDust(zone, game, 6, -this.facing);
      game.spawnBurst(this.x - this.facing * 8, this.y - 22, "#c084fc", 10, 105);
    }

    // Movement & Gravity
    if (this.dashTimer > 0) {
      this.dashTimer -= dt; this.vy = 0; this.vx = this.facing * DASH_SPEED;
      if (Math.floor(this.dashTimer * 100) % 2 === 0) {
        this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, anim: "running", frame: this.animFrame, life: 0.18, maxLife: 0.18 });
      }
    } else if (!this.isFocusing) {
      if (this.hurtKnockTimer <= 0 && this.wallJumpLock <= 0) {
        // Skid-turn detection on ground!
        if (this.onGround && moveInput !== 0 && Math.abs(this.vx) > 120 && Math.sign(this.vx) !== moveInput && this.skidCd <= 0) {
          this.skidCd = 0.24;
          this.squashX = 1.16; this.squashY = 0.86;
          this.bodyTilt = -moveInput * 0.16;
          sound.playSkid(zone.theme);
          this._spawnTerrainDust(zone, game, 5, Math.sign(this.vx));
        }
        const targetVx = moveInput * MOVE_SPEED;
        const accel = this.onGround ? 1980 : 1420;
        if (this.vx < targetVx) this.vx = Math.min(targetVx, this.vx + accel * dt);
        else if (this.vx > targetVx) this.vx = Math.max(targetVx, this.vx - accel * dt);
        if (moveInput !== 0 && this.slashTimer <= 0) this.facing = moveInput;
      }

      if (this.onGround) { this.coyoteTimer = 0.12; this.doubleJumpReady = true; this.airDashReady = true; }
      else if (this.coyoteTimer > 0) this.coyoteTimer -= dt;

      const inWater = !!zone.isUnderwater;
      const effGravity = inWater ? GRAVITY * 0.45 : GRAVITY;
      const effMaxFall = inWater ? MAX_FALL * 0.46 : MAX_FALL;

      if (this.jumpBufferTimer > 0) {
        if (this.coyoteTimer > 0) {
          this.vy = inWater ? JUMP_VEL * 0.74 : JUMP_VEL;
          this.onGround = false; this.coyoteTimer = 0; this.jumpBufferTimer = 0;
          this.squashX = 0.80; this.squashY = 1.26;
          if (inWater) sound.playWaterSwim(); else sound.playJump(false);
          this._spawnTerrainDust(zone, game, 6, 0);
        } else if (this.wallDir !== 0) {
          this.vy = (inWater ? JUMP_VEL * 0.76 : JUMP_VEL * 0.96);
          this.vx = -this.wallDir * 258; this.facing = -this.wallDir;
          this.wallJumpLock = 0.13; this.jumpBufferTimer = 0; this.doubleJumpReady = true; this.airDashReady = true;
          this.squashX = 0.80; this.squashY = 1.26;
          this.flipTimer = 0.20; this.flipDir = -this.wallDir;
          sound.playWallJump();
          game.spawnBurst(this.x + this.wallDir * 10, this.y - 22, "#fde047", 9, 95);
        } else if (inWater) {
          // SPECIAL OCEAN MECHANIC: Infinite Buoyant Underwater Swim-Kicks!
          this.vy = -268;
          this.jumpBufferTimer = 0;
          this.airDashReady = true;
          this.squashX = 0.84; this.squashY = 1.22;
          sound.playWaterSwim();
          for (let i = 0; i < 5; i++) {
            game.spawnParticle({
              x: this.x + (Math.random() - 0.5) * 14,
              y: this.y - 8,
              vx: (Math.random() - 0.5) * 34,
              vy: -36 - Math.random() * 48,
              color: i % 2 === 0 ? "#bae6fd" : "#ffffff",
              size: i % 3 === 0 ? 3 : 2,
              life: 0.42 + Math.random() * 0.22,
            });
          }
        } else if (this.doubleJumpReady) {
          this.vy = DOUBLE_JUMP_VEL; this.doubleJumpReady = false; this.jumpBufferTimer = 0;
          this.squashX = 0.78; this.squashY = 1.28;
          // Playful 360-degree midair cat somersault!
          this.flipTimer = 0.22;
          this.flipDir = this.facing;
          sound.playJump(true);
          game.spawnBurst(this.x, this.y - 4, "#c084fc", 10, 108);
          game.spawnBurst(this.x, this.y - 4, "#fde047", 6, 78);
        }
      }

      if (input.jumpReleased && this.vy < -120) this.vy *= 0.5;

      this.vy += effGravity * dt;
      const pressingWall = this.wallDir !== 0 && moveInput === this.wallDir && !this.onGround && this.vy > 0;
      if (pressingWall) {
        this.vy = Math.min(this.vy, WALL_SLIDE_MAX);
        if (Math.random() < 0.3) {
          game.spawnParticle({ x: this.x + this.wallDir * 10, y: this.y - 18, vx: -this.wallDir * 18, vy: -24, color: "#e2e8f0", size: 2, life: 0.22 });
        }
      } else {
        this.vy = Math.min(this.vy, effMaxFall);
      }

      // Passive gentle rising underwater oxygen bubbles!
      if (inWater) {
        this.swimBubbleCd -= dt;
        if (this.swimBubbleCd <= 0) {
          this.swimBubbleCd = 0.34;
          game.spawnParticle({
            x: this.x + this.facing * 5, y: this.y - 34,
            vx: (Math.random() - 0.5) * 14, vy: -32 - Math.random() * 20,
            color: "#e0f2fe", size: 2, life: 0.65,
          });
        }
      }
    }

    // =========================================================================
    // FULL 8-DIRECTIONAL CAT-CLAW ATTACKS WITH REAL PHYSICAL BODY LUNGES!
    // =========================================================================
    if ((input.slashPressed || input.uppercutPressed) && this.slashCooldown <= 0 && !this.isFocusing) {
      if (moveInput !== 0) this.facing = moveInput;
      this.slashFacing = this.facing;
      this.slashHitIds.clear();
      this.castAnimTimer = 0.22;

      if (this.dashTimer > 0) {
        this.slashKind = "dash_claw";
        this.slashTimer = 0.20; this.slashMaxDur = 0.20; this.slashCooldown = 0.28;
        this.bodyTilt = this.facing * 0.34; this.bodyOffsetX = this.facing * 8;
        this.squashX = 1.34; this.squashY = 0.74;
        sound.playClawAttack("dash_claw");
        game.spawnBurst(this.x + this.facing * 26, this.y - 22, "#f472b6", 10, 145);
      } else if (input.uppercutPressed) {
        // Dedicated [I] Bottom-to-Top Rising Uppercut Claw (real rising hop + stretch!)
        this.slashKind = "uppercut";
        this.slashTimer = 0.22; this.slashMaxDur = 0.22; this.slashCooldown = 0.26;
        this.vy = this.onGround ? -185 : Math.min(this.vy, -165);
        this.onGround = false;
        this.vx += this.facing * 45;
        this.bodyTilt = -this.facing * 0.24; this.bodyOffsetY = -5;
        this.squashX = 0.74; this.squashY = 1.34;
        sound.playClawAttack("uppercut");
        this._spawnTerrainDust(zone, game, 6, -this.facing);
        game.spawnBurst(this.x + this.facing * 14, this.y - 12, "#f472b6", 9, 130);
      } else if (input.down && moveInput !== 0) {
        this.slashKind = "diag_down";
        this.slashTimer = 0.19; this.slashMaxDur = 0.19; this.slashCooldown = 0.22;
        this.bodyTilt = this.facing * 0.34; this.bodyOffsetX = this.facing * 6; this.bodyOffsetY = 3;
        this.squashX = 1.18; this.squashY = 0.84;
        if (this.onGround) this.vx += this.facing * 65;
        sound.playClawAttack("diag_down");
      } else if (!this.onGround && input.down) {
        this.slashKind = "down";
        this.slashTimer = 0.18; this.slashMaxDur = 0.18; this.slashCooldown = 0.22;
        this.bodyTilt = this.facing * 0.16; this.bodyOffsetY = 4;
        this.squashX = 0.84; this.squashY = 1.24;
        sound.playClawAttack("down");
      } else if (input.upAim && moveInput !== 0) {
        this.slashKind = "diag_up";
        this.slashTimer = 0.18; this.slashMaxDur = 0.18; this.slashCooldown = 0.22;
        this.bodyTilt = -this.facing * 0.18; this.bodyOffsetX = this.facing * 4; this.bodyOffsetY = -4;
        this.squashX = 0.84; this.squashY = 1.22;
        sound.playClawAttack("diag_up");
      } else if (input.upAim) {
        this.slashKind = "uppercut";
        this.slashTimer = 0.22; this.slashMaxDur = 0.22; this.slashCooldown = 0.26;
        this.vy = this.onGround ? -185 : Math.min(this.vy, -165);
        this.onGround = false;
        this.vx += this.facing * 45;
        this.bodyTilt = -this.facing * 0.24; this.bodyOffsetY = -5;
        this.squashX = 0.74; this.squashY = 1.34;
        sound.playClawAttack("uppercut");
        this._spawnTerrainDust(zone, game, 6, -this.facing);
        game.spawnBurst(this.x + this.facing * 14, this.y - 12, "#f472b6", 9, 130);
      } else if (this.comboStep === 2) {
        // 3rd Hit: Explosive Forward Pounce X-Claw Rend!
        this.slashKind = "x_finisher";
        this.comboStep = 0; this.comboResetTimer = 0;
        this.slashTimer = 0.22; this.slashMaxDur = 0.22; this.slashCooldown = 0.27;
        this.vx += this.facing * (this.onGround ? 135 : 70);
        this.bodyTilt = this.facing * 0.28; this.bodyOffsetX = this.facing * 8;
        this.squashX = 1.28; this.squashY = 0.80;
        sound.playClawAttack("x_finisher");
        this._spawnTerrainDust(zone, game, 6, -this.facing);
        game.spawnBurst(this.x + this.facing * 26, this.y - 24, "#f472b6", 12, 145);
      } else {
        const isFirst = this.comboStep === 0;
        this.slashKind = isFirst ? "side_1" : "side_2";
        this.bodyTilt = isFirst ? this.facing * 0.22 : -this.facing * 0.16;
        this.bodyOffsetX = this.facing * 5;
        this.squashX = isFirst ? 1.18 : 0.90;
        this.squashY = isFirst ? 0.86 : 1.14;
        if (this.onGround) this.vx += this.facing * 58;
        sound.playClawAttack(this.slashKind);
        this.comboStep++;
        this.comboResetTimer = 0.56;
        this.slashTimer = SLASH_DURATION;
        this.slashMaxDur = SLASH_DURATION;
        this.slashCooldown = SLASH_COOLDOWN;
      }
    }

    // Charged Star-Claw Cyclone [Hold J 0.44s -> Release]!
    if (input.slashHeld && !this.isFocusing && this.eatTimer <= 0 && this.diveState === "none") {
      this.chargeTimer += dt;
      if (this.chargeTimer >= 0.44) {
        if (!this.chargeReadyNotified) {
          this.chargeReadyNotified = true;
          this.squashX = 1.18; this.squashY = 0.86;
          sound.playChargeReady();
          game.spawnBurst(this.x, this.y - 22, "#fde047", 12, 105);
        }
        if (Math.random() < 0.45) {
          const ang = Math.random() * Math.PI * 2;
          game.spawnParticle({
            x: this.x + Math.cos(ang) * 24, y: this.y - 22 + Math.sin(ang) * 24,
            vx: -Math.cos(ang) * 45, vy: -Math.sin(ang) * 45,
            color: Math.random() < 0.5 ? "#f472b6" : "#fde047", size: 2, life: 0.22,
          });
        }
      }
    } else if (input.slashReleased) {
      if (this.chargeTimer >= 0.44 && this.slashCooldown <= 0 && !this.isFocusing) {
        this.slashKind = "cyclone";
        this.slashFacing = this.facing;
        this.slashTimer = 0.34;
        this.slashMaxDur = 0.34;
        this.slashCooldown = 0.38;
        this.cyclonePulseIdx = 0;
        this.slashHitIds.clear();
        this.castAnimTimer = 0.36;
        this.vy = Math.min(this.vy, -110);
        this.squashX = 1.24; this.squashY = 0.84;
        sound.playClawAttack("cyclone");
        game.addShake(4.8, 0.18);
        game.spawnBurst(this.x, this.y - 22, "#f472b6", 18, 175);
        game.spawnBurst(this.x, this.y - 22, "#fde047", 12, 145);
        game.spawnFloatingText(this.x, this.y - 58, "星爪旋风连斩!!", "#fde047");
      }
      this.chargeTimer = 0;
      this.chargeReadyNotified = false;
    } else {
      this.chargeTimer = 0;
      this.chargeReadyNotified = false;
    }

    // RANGED ATTACK: Throw Star-Lance [U / X / Right Click]!
    if (input.lancePressed && this.lanceCd <= 0 && this.soul >= 16 && !this.isFocusing) {
      this._throwStarLance(input, moveInput, game);
    }

    // Companion Assists
    if (input.claudePressed && this.claudeCd <= 0 && game.flags.claudeJoined && !this.isFocusing) {
      this.claudeCd = 4.6; game.triggerClaudeAssist();
    }
    if (input.dafeiyuPressed && this.dafeiyuCd <= 0 && game.flags.dafeiyuJoined && !this.isFocusing) {
      this.dafeiyuCd = 6.8; game.triggerDafeiyuAssist();
    }
    if (input.triComboPressed && this.triComboCd <= 0 && this.soul >= 75 && game.flags.claudeJoined && game.flags.dafeiyuJoined && !this.isFocusing) {
      this.soul -= 75; this.triComboCd = 10.0; game.triggerTriCombo();
    }

    // Collide X
    const prevGround = this.onGround;
    const prevVy = this.vy;
    this.x += this.vx * dt;
    this.wallDir = 0;
    const bx = this.getBounds();
    for (const s of zone.solids) {
      if (s.oneWay || (s.gateFlag && game.flags[s.gateFlag])) continue;
      if (bx.right > s.x && bx.left < s.x + s.w && bx.bottom > s.y + 2 && bx.top < s.y + s.h - 2) {
        if (this.vx > 0) { this.x = s.x - this.w / 2; this.vx = 0; this.wallDir = 1; }
        else if (this.vx < 0) { this.x = s.x + s.w + this.w / 2; this.vx = 0; this.wallDir = -1; }
        break;
      }
    }
    if (!this.onGround && this.wallDir === 0) {
      const bProbe = this.getBounds();
      for (const s of zone.solids) {
        if (s.oneWay || (s.gateFlag && game.flags[s.gateFlag])) continue;
        if (bProbe.bottom > s.y + 6 && bProbe.top < s.y + s.h - 6) {
          if (Math.abs(bProbe.right - s.x) <= 3) this.wallDir = 1;
          else if (Math.abs(bProbe.left - (s.x + s.w)) <= 3) this.wallDir = -1;
        }
      }
    }
    if (this.x < 14) this.x = 14;
    if (this.x > zone.width - 14) this.x = zone.width - 14;

    // Collide Y
    const prevBottom = this.y;
    this.y += this.vy * dt;
    this.onGround = false;
    const by = this.getBounds();
    for (const s of zone.solids) {
      if (s.gateFlag && game.flags[s.gateFlag]) continue;
      if (by.right <= s.x + 2 || by.left >= s.x + s.w - 2) continue;
      if (s.oneWay) {
        if (this.vy >= 0 && prevBottom <= s.y + 7 && by.bottom >= s.y && !(input.down && input.jumpPressed)) {
          this.y = s.y; this.vy = 0; this.onGround = true;
        }
      } else {
        if (this.vy >= 0 && prevBottom <= s.y + 12 && by.bottom >= s.y && by.top < s.y) {
          this.y = s.y; this.vy = 0; this.onGround = true;
        } else if (this.vy < 0 && by.top <= s.y + s.h && prevBottom - this.h >= s.y + s.h - 12) {
          this.y = s.y + s.h + this.h; this.vy = 0;
        }
      }
    }

    if (this.onGround) { this.lastGroundX = this.x; this.lastGroundY = this.y; }

    // Crisp velocity-scaled Landing Squash + Terrain Dust + Real Zoom H2n Landing Sound!
    if (!prevGround && this.onGround) {
      const impact = Math.min(1, Math.max(0.25, prevVy / 430));
      this.squashX = 1 + impact * 0.30;
      this.squashY = 1 - impact * 0.26;
      this.bodyOffsetY = Math.round(impact * 3);
      if (prevVy > 95) {
        sound.playLand(zone.theme, prevVy);
        this._spawnTerrainDust(zone, game, Math.round(4 + impact * 6), 0);
      }
    }

    // Terrain-Synced Footsteps & Dust Puffs While Running!
    if (this.onGround && Math.abs(this.vx) > 55 && this.dashTimer <= 0 && this.eatTimer <= 0) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.24;
        sound.playFootstep(zone.theme);
        this._spawnTerrainDust(zone, game, 2, -Math.sign(this.vx));
      }
    } else {
      this.stepTimer = Math.min(this.stepTimer, 0.08);
    }

    // Compute smooth target procedural body tilt when not locked by an attack or somersault
    if (this.slashTimer <= 0 && this.lancePoseTimer <= 0 && this.hurtKnockTimer <= 0 && this.dashTimer <= 0) {
      let targetTilt = 0;
      if (this.eatTimer > 0) {
        targetTilt = 0; // Upright steady eating — ZERO leaning or rotating!
      } else if (!this.onGround) {
        if (this.wallDir !== 0 && this.vy > 0) targetTilt = -this.wallDir * 0.16;
        else targetTilt = (this.vx / MOVE_SPEED) * 0.14;
      } else if (Math.abs(this.vx) > 35) {
        targetTilt = Math.sign(this.vx) * 0.08;
      }
      this.bodyTilt += (targetTilt - this.bodyTilt) * Math.min(1, dt * 14);
    }

    if (this.y > zone.height + 55) {
      this.takeDamage(1, this.x, game);
      this.x = this.lastGroundX || zone.safeX;
      this.y = this.lastGroundY || zone.safeY;
      this.vx = 0; this.vy = 0;
    }

    if (this.castAnimTimer > 0) { this.anim = "star_cast"; this.animFrame += dt * 22; }
    else if (!this.onGround) { this.anim = "running"; this.animFrame = this.vy < 0 ? 2 : 5; }
    else if (Math.abs(this.vx) > 22) { this.anim = "running"; this.animFrame += dt * 13; }
    else { this.anim = "idle"; this.animFrame += dt * 6; }
  }
}
