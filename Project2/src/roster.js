export const CHARACTER_ROSTER = [
  {
    id: "jiqimao",
    name: "极其猫",
    title: "星穹异瞳魔导",
    roleTag: "敏捷暴击",
    themeColor: "#c084fc",
    accentColor: "#fde047",
    auraHex: "#c4b5fd",
    dashTint: "#e9d5ff",
    novaPalette: "gold",
    novaSecondary: "violet",
    minePalette: "violet",
    boltStyle: "starlight",
    castTheme: "starlight",
    deathParticleIdx: 1,
    avatarUrl: "./assets/character/rotations/south.png",
    conceptUrl: "./references/concept_1024.png",
    sheetBaseUrl: "./assets/character/spritesheet",
    sheetJsonFile: "starlight_catgirl.json",
    passiveName: "星穹异瞳 · 极限必暴",
    passiveDesc: "移速 +10%，初始暴击率 24%（2.0× 暴伤）；贴近敌人或弹幕闪避触发极限闪避，下一轮攻击必定暴击",
    statBars: { hp: 3, atk: 4, spd: 5 },
    skillNames: {
      star_bolts: "星辉飞弹",
      dash: "星影闪避",
      nova: "星辰爆发",
      nova_mastery: "星辰新星·极",
      phantom_step: "猫步疾风",
      crit_magnet: "星瞳暴击 & 磁引",
    },
    shortSkillNames: {
      star_bolts: "星辉",
      nova_mastery: "新星",
      phantom_step: "猫步",
      crit_magnet: "星瞳",
    },
    applyInitialBonus(stats) {
      stats.moveSpeed *= 1.1;
      stats.critChance = 0.24;
      stats.critMult = 2.0;
      stats.dashCooldown = 1.65;
    },
  },
  {
    id: "dafeiyu",
    name: "大肥鱼",
    title: "深海鲸歌女仆",
    roleTag: "潮汐控场",
    themeColor: "#38bdf8",
    accentColor: "#bae6fd",
    auraHex: "#60a5fa",
    dashTint: "#bae6fd",
    novaPalette: "ocean",
    novaSecondary: "violet",
    minePalette: "ocean",
    boltStyle: "ocean",
    castTheme: "ocean",
    deathParticleIdx: 2,
    avatarUrl: "./assets/characters/dafeiyu/rotations/south.png",
    conceptUrl: "./references/dafeiyu_concept.png",
    sheetBaseUrl: "./assets/characters/dafeiyu/spritesheet",
    sheetJsonFile: "dafeiyu.json",
    passiveName: "深海鲸歌 · 潮汐聚怪",
    passiveDesc: "生命上限 135，开局自带 Lv.1 寒星结界与大范围磁吸；爆发先聚怪再击退，配合结界打出强力控场",
    statBars: { hp: 5, atk: 3, spd: 3 },
    skillNames: {
      star_bolts: "潮汐飞弹",
      dash: "潜浪闪避",
      nova: "鲸歌潮涌",
      nova_mastery: "鲸歌回响·极",
      phantom_step: "逐浪疾游",
      crit_magnet: "鲸歌共鸣 & 潮引",
    },
    shortSkillNames: {
      star_bolts: "潮汐",
      nova_mastery: "回响",
      phantom_step: "逐浪",
      crit_magnet: "鲸歌",
    },
    applyInitialBonus(stats) {
      stats.maxHp = 135;
      stats.auraLevel = 1;
      stats.auraRadius = 3.2;
      stats.auraDps = 22;
      stats.auraSlow = 0.3;
      stats.magnetRadius = 4.6;
    },
  },
  {
    id: "claude",
    name: "Claude酱",
    title: "晨曦星芒圣女",
    roleTag: "烈阳贯光",
    themeColor: "#f97316",
    accentColor: "#fde047",
    auraHex: "#fb923c",
    dashTint: "#fed7aa",
    novaPalette: "sunburst",
    novaSecondary: "gold",
    minePalette: "sunburst",
    boltStyle: "sunburst",
    castTheme: "sunburst",
    deathParticleIdx: 0,
    avatarUrl: "./assets/characters/claude/rotations/south.png",
    conceptUrl: "./references/claude_concept.png",
    sheetBaseUrl: "./assets/characters/claude/spritesheet",
    sheetJsonFile: "claude.json",
    passiveName: "晨曦星芒 · 日光贯束",
    passiveDesc: "开局 Lv.2 双发晨曦飞弹，爆发冷却 -20%（3.6s）且范围更大；连续命中积攒日光充能，满槽自动释放贯穿光束",
    statBars: { hp: 4, atk: 5, spd: 4 },
    skillNames: {
      star_bolts: "晨曦飞弹",
      dash: "流光闪避",
      nova: "破晓日轮",
      nova_mastery: "日轮新星·极",
      phantom_step: "逐光疾行",
      crit_magnet: "晨星启明 & 光引",
    },
    shortSkillNames: {
      star_bolts: "晨曦",
      nova_mastery: "日轮",
      phantom_step: "逐光",
      crit_magnet: "启明",
    },
    applyInitialBonus(stats) {
      stats.maxHp = 110;
      stats.boltLevel = 2;
      stats.boltCount = 2;
      stats.boltDamage = 25;
      stats.novaCooldown = 3.6;
      stats.novaRadius = 5.4;
      stats.novaDamage = 52;
    },
  },
];

export function getHeroById(id) {
  return CHARACTER_ROSTER.find((c) => c.id === id) || CHARACTER_ROSTER[0];
}

export function getHeroSkillName(hero, key, fallback = "") {
  return hero?.skillNames?.[key] || fallback;
}

export function getHeroShortSkillName(hero, key, fallback = "") {
  return hero?.shortSkillNames?.[key] || fallback;
}
