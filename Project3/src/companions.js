// Rock-Solid Grounded Companion AI for Claude酱 & 大肥鱼
// Uses real gravity + floor collision + player's last-grounded anchor so companions
// NEVER bounce or jitter up-and-down when 极其猫 jumps or pogo-bounces!

const COMP_GRAVITY = 960;

export class Companion {
  constructor(id, x, y, followOffset) {
    this.id = id; // "claude" | "dafeiyu"
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.followOffset = followOffset;
    this.anim = "idle";
    this.animFrame = 0;
    this.castTimer = 0;
    this.eatTimer = 0;
    this.eatDuration = 1.05;
    this.eatKind = "mantou";
    this.eatBiteStage = 0;
    this.eatHandProgress = 0;
    this.sitting = false;
    this.benchTimer = 0;
    this.jumpCooldown = 0;
    this.bubble = null;
    this.active = false;
  }

  say(text, duration = 2.8) {
    this.bubble = { text, timer: duration, maxTimer: duration };
  }

  snapTo(x, y, facing = 1) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.sitting = false;
    this.facing = facing;
  }

  update(dt, player, zone, game) {
    if (this.bubble) {
      this.bubble.timer -= dt;
      if (this.bubble.timer <= 0) this.bubble = null;
    }
    if (this.castTimer > 0) this.castTimer -= dt;
    if (this.eatTimer > 0) {
      this.eatTimer -= dt;
      const elapsed = Math.max(0, this.eatDuration - this.eatTimer);
      this.eatBiteStage = elapsed < 0.30 ? 0 : elapsed < 0.62 ? 1 : 2;
      const cyc = (elapsed % 0.30) / 0.30;
      this.eatHandProgress = 0.35 + Math.sin(cyc * Math.PI) * 0.65;
      if (Math.random() < 0.24) {
        game.spawnParticle({
          x: this.x + this.facing * 10,
          y: this.y - 30,
          vx: (Math.random() - 0.5) * 40,
          vy: -28 - Math.random() * 32,
          color: "#fde68a",
          size: 2,
          life: 0.28,
        });
      }
    } else {
      this.eatHandProgress = 0;
    }
    if (this.jumpCooldown > 0) this.jumpCooldown -= dt;

    if (!this.active) {
      this.sitting = false;
      this.anim = "idle";
      this.animFrame += dt * 5.5;
      return;
    }

    // Bench Resting: Companions sit calmly right beside 极其猫 on the bench!
    if (player.sittingBench) {
      const b = player.sittingBench;
      const seatOffset = this.id === "claude" ? -16 : 16;
      const seatX = b.x + seatOffset;
      const dxSeat = seatX - this.x;
      if (Math.abs(dxSeat) > 3 && !this.sitting) {
        this.x += Math.sign(dxSeat) * Math.min(Math.abs(dxSeat), 145 * dt);
        this.y += (b.y - this.y) * Math.min(1, dt * 10);
        this.facing = Math.sign(dxSeat);
        this.anim = "walking";
        this.animFrame += dt * 9;
      } else {
        this.sitting = true;
        this.x = seatX;
        this.y = b.y;
        this.vx = 0;
        this.vy = 0;
        this.facing = this.id === "claude" ? 1 : -1;
        this.benchTimer += dt;
        this.anim = "idle";
        this.animFrame += dt * 5;
      }
      return;
    }
    this.sitting = false;
    this.benchTimer = 0;

    // Underwater buoyant swimming follow when in Ocean zone!
    if (zone.isUnderwater) {
      const targetX = Math.max(28, Math.min(zone.width - 28, player.x - player.facing * this.followOffset));
      const targetY = Math.max(58, Math.min(zone.height - 40, player.y - 8));
      const dx = targetX - this.x;
      const dy = targetY - this.y;
      if (Math.hypot(dx, dy) > 260) {
        this.x = targetX;
        this.y = targetY;
        this.vx = 0;
        this.vy = 0;
      } else {
        this.vx += (dx * 3.4 - this.vx) * Math.min(1, dt * 7);
        this.vy += (dy * 3.2 - this.vy) * Math.min(1, dt * 7);
        this.x = Math.max(22, Math.min(zone.width - 22, this.x + this.vx * dt));
        this.y = Math.max(50, Math.min(zone.height - 24, this.y + this.vy * dt));
      }
      if (Math.abs(dx) > 8) this.facing = Math.sign(dx);
      else if (Math.abs(player.x - this.x) > 8) this.facing = Math.sign(player.x - this.x);
      this.onGround = false;
      this.anim = Math.abs(this.vx) > 22 ? "walking" : "idle";
      this.animFrame += dt * (Math.abs(this.vx) > 22 ? 9 : 5.5);
      return;
    }

    // Follow player's LAST GROUNDED position — zero oscillation when player jumps!
    const anchorX = player.lastGroundX;
    const anchorY = player.lastGroundY;
    const targetX = Math.max(28, Math.min(zone.width - 28, anchorX - player.facing * this.followOffset));
    const dx = targetX - this.x;
    const dy = anchorY - this.y;
    const dist = Math.hypot(dx, dy);

    // If far behind (e.g. player crossed a huge pogo chasm), cleanly starlight-teleport to player's grounded ledge!
    if (dist > 250 || this.y > zone.height + 20) {
      const safeGround = this._findFloorAt(targetX, anchorY, zone);
      const landX = safeGround !== null ? targetX : anchorX;
      const landY = safeGround !== null ? safeGround : anchorY;
      this.x = landX;
      this.y = landY;
      this.vx = 0;
      this.vy = 0;
      this.onGround = true;
      if (game) {
        game.spawnBurst(this.x, this.y - 22, this.id === "claude" ? "#f97316" : "#38bdf8", 10, 90);
      }
      return;
    }

    // Horizontal run toward grounded target
    if (Math.abs(dx) > 14) {
      const maxSpd = Math.abs(dx) > 90 ? 215 : 155;
      const desiredVx = Math.sign(dx) * Math.min(maxSpd, Math.abs(dx) * 3.2);
      this.vx += (desiredVx - this.vx) * Math.min(1, dt * 12);
      this.facing = Math.sign(dx);
    } else {
      this.vx *= Math.max(0, 1 - dt * 14);
      if (Math.abs(player.x - this.x) > 10) {
        this.facing = Math.sign(player.x - this.x);
      }
    }

    // Only jump cleanly ONCE when player actually landed on a higher ledge or across a small pit!
    const aheadFloor = this._findFloorAt(this.x + Math.sign(dx) * 26, this.y, zone);
    const needGapHop = Math.abs(dx) > 26 && (aheadFloor === null || aheadFloor > this.y + 42);
    const needClimbHop = player.onGround && dy < -32 && Math.abs(dx) < 160;
    if (this.onGround && this.jumpCooldown <= 0 && (needGapHop || needClimbHop)) {
      this.vy = -375;
      this.onGround = false;
      this.jumpCooldown = 0.72;
    }

    // Integrate X with solid wall stop
    this.x += this.vx * dt;
    this.x = Math.max(22, Math.min(zone.width - 22, this.x));

    // Integrate Y with real gravity & crisp floor landing!
    const prevY = this.y;
    this.vy = Math.min(460, this.vy + COMP_GRAVITY * dt);
    this.y += this.vy * dt;
    this.onGround = false;

    for (const s of zone.solids) {
      if (s.gateFlag && game.flags[s.gateFlag]) continue;
      if (this.x + 8 <= s.x || this.x - 8 >= s.x + s.w) continue;
      if (this.vy >= 0 && prevY <= s.y + 10 && this.y >= s.y) {
        this.y = s.y;
        this.vy = 0;
        this.onGround = true;
        break;
      }
    }

    if (this.castTimer > 0) {
      this.anim = "idle";
      this.animFrame += dt * 13;
    } else if (!this.onGround) {
      this.anim = "walking";
      this.animFrame = 2;
    } else if (Math.abs(this.vx) > 20) {
      this.anim = "walking";
      this.animFrame += dt * 10;
    } else {
      this.anim = "idle";
      this.animFrame += dt * 5.5;
    }
  }

  _findFloorAt(x, refY, zone) {
    let best = null;
    for (const s of zone.solids) {
      if (s.style === "coral_gate") continue;
      if (x >= s.x + 8 && x <= s.x + s.w - 8 && s.y >= refY - 26 && s.y <= refY + 90) {
        if (best === null || Math.abs(s.y - refY) < Math.abs(best - refY)) {
          best = s.y;
        }
      }
    }
    return best;
  }
}
