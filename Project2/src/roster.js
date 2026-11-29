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
    boltStyle: "starlight",
    castTheme: "starlight",
    avatarUrl: "./assets/character/rotations/south.png",
    conceptUrl: "./references/concept_1024.png",
    sheetBaseUrl: "./assets/character/spritesheet",
    sheetJsonFile: "starlight_catgirl.json",
    passiveName: "星穹异瞳",
    passiveDesc: "移速 +10%，初始暴击率 24%（2.0× 暴伤），星影闪避冷却更短",
    statBars: { hp: 3, atk: 4, spd: 5 },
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
    roleTag: "潮汐续航",
    themeColor: "#38bdf8",
    accentColor: "#bae6fd",
    auraHex: "#60a5fa",
    dashTint: "#bae6fd",
    novaPalette: "ocean",
    novaSecondary: "violet",
    boltStyle: "ocean",
    castTheme: "ocean",
    avatarUrl: "./assets/characters/dafeiyu/rotations/south.png",
    conceptUrl: "./references/dafeiyu_concept.png",
    sheetBaseUrl: "./assets/characters/dafeiyu/spritesheet",
    sheetJsonFile: "dafeiyu.json",
    passiveName: "深海鲸歌",
    passiveDesc: "生命上限 135，开局自带 Lv.1 寒星潮汐结界与大范围磁吸拾取",
    statBars: { hp: 5, atk: 3, spd: 3 },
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
    roleTag: "烈阳连发",
    themeColor: "#f97316",
    accentColor: "#fde047",
    auraHex: "#fb923c",
    dashTint: "#fed7aa",
    novaPalette: "sunburst",
    novaSecondary: "gold",
    boltStyle: "sunburst",
    castTheme: "sunburst",
    avatarUrl: "./assets/characters/claude/rotations/south.png",
    conceptUrl: "./references/claude_concept.png",
    sheetBaseUrl: "./assets/characters/claude/spritesheet",
    sheetJsonFile: "claude.json",
    passiveName: "晨曦星芒",
    passiveDesc: "开局 Lv.2 双发星芒弹，星辰爆发冷却 -20% 且冲击波范围更大",
    statBars: { hp: 4, atk: 5, spd: 4 },
    applyInitialBonus(stats) {
      stats.maxHp = 110;
      stats.boltLevel = 2;
      stats.boltCount = 3;
      stats.boltDamage = 26;
      stats.novaCooldown = 4.15;
      stats.novaRadius = 5.4;
      stats.novaDamage = 52;
    },
  },
];

export function getHeroById(id) {
  return CHARACTER_ROSTER.find((c) => c.id === id) || CHARACTER_ROSTER[0];
}
