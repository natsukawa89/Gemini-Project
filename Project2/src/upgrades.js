export const UPGRADES = [
  {
    id: "star_bolts",
    name: "星辉飞弹",
    icon: "✨",
    rarity: "common",
    tag: "主武器",
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? "自动向最近敌人发射追踪星辉飞弹"
        : `飞弹数量 +1（共 ${lv + 1} 枚），伤害 +22%，射速提升`,
    apply(stats) {
      stats.boltLevel++;
      stats.boltCount = 1 + stats.boltLevel;
      stats.boltDamage = Math.round(stats.boltDamage * 1.22);
      stats.boltInterval = Math.max(0.24, stats.boltInterval * 0.9);
      if (stats.boltLevel >= 4) stats.boltPierce = Math.max(stats.boltPierce, 2);
    },
  },
  {
    id: "orbit_blades",
    name: "星环星刃",
    icon: "🌀",
    rarity: "rare",
    tag: "环绕技",
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? "召唤 2 枚旋转星辰水晶环绕护身，切割靠近的怪物"
        : `星刃 +1 枚（共 ${lv + 1} 枚），转速与切割伤害大幅提升`,
    apply(stats) {
      stats.orbitLevel++;
      stats.orbitCount = stats.orbitLevel + 1;
      stats.orbitDamage = Math.round(16 + stats.orbitLevel * 9);
      stats.orbitSpeed = 2.6 + stats.orbitLevel * 0.35;
      stats.orbitRadius = 2.15 + stats.orbitLevel * 0.12;
    },
  },
  {
    id: "celestial_meteor",
    name: "天穹星陨",
    icon: "☄️",
    rarity: "epic",
    tag: "范围轰炸",
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? "周期性召唤金紫陨星砸向怪群，造成高额范围爆炸"
        : `陨星数量 +1，爆炸半径与伤害提升 +35%`,
    apply(stats) {
      stats.meteorLevel++;
      stats.meteorCount = Math.min(4, 1 + Math.floor(stats.meteorLevel / 2));
      stats.meteorDamage = Math.round(48 + stats.meteorLevel * 28);
      stats.meteorInterval = Math.max(2.0, 4.4 - stats.meteorLevel * 0.45);
      stats.meteorRadius = 2.3 + stats.meteorLevel * 0.25;
    },
  },
  {
    id: "astral_chain",
    name: "紫电星链",
    icon: "⚡",
    rarity: "epic",
    tag: "连锁技",
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? "释放霓虹紫电在 3 个敌人之间高速弹射并短暂麻痹"
        : `连锁目标 +2（共 ${lv * 2 + 1} 个），电击伤害提升 +30%`,
    apply(stats) {
      stats.chainLevel++;
      stats.chainBounces = 1 + stats.chainLevel * 2;
      stats.chainDamage = Math.round(24 + stats.chainLevel * 14);
      stats.chainInterval = Math.max(1.2, 2.7 - stats.chainLevel * 0.28);
    },
  },
  {
    id: "frost_aura",
    name: "寒星结界",
    icon: "❄️",
    rarity: "rare",
    tag: "光环",
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? "脚下展开星霜光环，持续减速并灼烧靠近的敌人"
        : `结界范围扩大，减速增强至 ${Math.min(55, 22 + lv * 7)}%，持续伤害提升`,
    apply(stats) {
      stats.auraLevel++;
      stats.auraRadius = 2.7 + stats.auraLevel * 0.45;
      stats.auraDps = 12 + stats.auraLevel * 9;
      stats.auraSlow = Math.min(0.55, 0.22 + stats.auraLevel * 0.07);
    },
  },
  {
    id: "nova_mastery",
    name: "星辰新星·极",
    icon: "💫",
    rarity: "legendary",
    tag: "主动技强化",
    maxLevel: 4,
    desc: (lv) =>
      `强化 Space 主动技：冲击波伤害 +40%，冷却缩短，额外迸发 ${6 + lv * 3} 枚环形星弹`,
    apply(stats) {
      stats.novaLevel++;
      stats.novaDamage = Math.round(stats.novaDamage * 1.4);
      stats.novaCooldown = Math.max(2.2, stats.novaCooldown * 0.84);
      stats.novaShards = 6 + stats.novaLevel * 3;
      stats.novaRadius = Math.min(7.5, stats.novaRadius + 0.7);
    },
  },
  {
    id: "phantom_step",
    name: "猫步疾风",
    icon: "🐾",
    rarity: "common",
    tag: "机动",
    maxLevel: 4,
    desc: (lv) =>
      lv === 1
        ? "移速 +14%，Shift 闪避冷却缩短，闪避时留下星光爆裂印记"
        : "移速 +12%，闪避冷却再缩短，星光印记伤害提升",
    apply(stats) {
      stats.stepLevel++;
      stats.moveSpeed *= 1.12;
      stats.dashCooldown = Math.max(0.85, stats.dashCooldown * 0.82);
      stats.dashMineDamage = 28 + stats.stepLevel * 18;
    },
  },
  {
    id: "crit_magnet",
    name: "星瞳暴击 & 磁引",
    icon: "💎",
    rarity: "rare",
    tag: "增益",
    maxLevel: 4,
    desc: () => "暴击率 +10%，暴击倍率 +25%，经验水晶吸附范围大幅扩大",
    apply(stats) {
      stats.critLevel++;
      stats.critChance = Math.min(0.75, stats.critChance + 0.1);
      stats.critMult += 0.25;
      stats.magnetRadius += 1.6;
    },
  },
  {
    id: "starlight_heal",
    name: "星露祝福",
    icon: "💖",
    rarity: "common",
    tag: "续航",
    maxLevel: 99,
    desc: () => "立即回复 40% 最大生命值，且最大生命值上限 +25",
    apply(stats, player) {
      stats.maxHp += 25;
      player.hp = Math.min(stats.maxHp, player.hp + Math.round(stats.maxHp * 0.4));
    },
  },
];

export function createInitialStats() {
  return {
    maxHp: 100,
    moveSpeed: 5.4,
    dashCooldown: 1.75,
    dashMineDamage: 0,
    magnetRadius: 3.4,
    critChance: 0.14,
    critMult: 1.75,

    boltLevel: 1,
    boltCount: 2,
    boltDamage: 20,
    boltInterval: 0.58,
    boltPierce: 1,

    orbitLevel: 0,
    orbitCount: 0,
    orbitDamage: 0,
    orbitSpeed: 2.6,
    orbitRadius: 2.2,

    meteorLevel: 0,
    meteorCount: 0,
    meteorDamage: 0,
    meteorInterval: 4.0,
    meteorRadius: 2.3,

    chainLevel: 0,
    chainBounces: 0,
    chainDamage: 0,
    chainInterval: 2.4,

    auraLevel: 0,
    auraRadius: 0,
    auraDps: 0,
    auraSlow: 0,

    novaLevel: 1,
    novaDamage: 52,
    novaCooldown: 4.5,
    novaRadius: 4.6,
    novaShards: 8,

    stepLevel: 0,
    critLevel: 0,
  };
}

export function getUpgradeCurrentLevel(id, stats) {
  const map = {
    star_bolts: stats.boltLevel,
    orbit_blades: stats.orbitLevel,
    celestial_meteor: stats.meteorLevel,
    astral_chain: stats.chainLevel,
    frost_aura: stats.auraLevel,
    nova_mastery: stats.novaLevel - 1,
    phantom_step: stats.stepLevel,
    crit_magnet: stats.critLevel,
    starlight_heal: 0,
  };
  return map[id] || 0;
}

export function rollUpgradeChoices(stats, player, count = 3) {
  const pool = UPGRADES.filter((u) => {
    const lv = getUpgradeCurrentLevel(u.id, stats);
    if (lv >= u.maxLevel) return false;
    if (u.id === "starlight_heal" && player.hp >= stats.maxHp * 0.92) return false;
    return true;
  });

  // Weight slightly toward new skills on early levels for fun variety
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((u) => {
    const nextLv = getUpgradeCurrentLevel(u.id, stats) + 1;
    return {
      ...u,
      nextLevel: nextLv,
      description: u.desc(nextLv),
    };
  });
}
