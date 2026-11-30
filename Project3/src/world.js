// 5 Interconnected Metroidvania Zones with Sequential Companion Unlocks & Key-Item Gates:
// Zone 0: sunlit_cliffs      -> SOLO 极其猫 chases butterfly -> finds [圣堂侧窗旧钥匙] to unlock Abbey!
// Zone 1: abbey_cloister     -> Meet & UNLOCK Claude酱 (#1) -> get [白崖港通行徽章] to enter Harbor!
// Zone 2: whitecliff_harbor  -> Explore with Claude -> defeat Angler King -> get [避水星珠] to dive into Sea!
// Zone 3: sea_cave (OCEAN!)  -> Buoyant swimming, Thermal Geysers, Giant Pearl Clams, Coral Conch puzzle
//                               -> Meet & UNLOCK 大肥鱼 (#2) IN THE OCEAN -> get [深海共鸣海螺]!
// Zone 4: abyssal_sanctuary  -> Full Trio Final Showdown (Father Dario + Ancient Leviathan)!

export const ZONE_ORDER = [
  "sunlit_cliffs",
  "abbey_cloister",
  "whitecliff_harbor",
  "sea_cave",
  "abyssal_sanctuary",
];

export function createZones() {
  return {
    // =========================================================================
    // ZONE 0: 晴空海崖 · 蝴蝶草坪 (Solo Butterfly Chase -> Key Item: 圣堂旧钥匙!)
    // =========================================================================
    sunlit_cliffs: {
      id: "sunlit_cliffs",
      name: "晴空海崖 · 蝴蝶草坪",
      subtitle: "SUNLIT CLIFFS — CHASING THE STAR BUTTERFLY",
      theme: "cliffs",
      isUnderwater: false,
      width: 1740,
      height: 360,
      safeX: 90,
      safeY: 296,
      mapPos: { x: 16, y: 20, w: 48, h: 24 },
      solids: [
        { x: 0, y: 296, w: 690, h: 64, style: "cliff_grass" },
        { x: 0, y: 0, w: 20, h: 296, style: "invisible_wall" },
        { x: 690, y: 292, w: 164, h: 16, oneWay: true, style: "cliff_bridge" },
        { x: 854, y: 296, w: 886, h: 64, style: "cliff_grass" },
        { x: 250, y: 232, w: 96, h: 20, oneWay: true, style: "cliff_island" },
        { x: 430, y: 178, w: 96, h: 20, oneWay: true, style: "cliff_island" },
        { x: 1060, y: 232, w: 96, h: 20, oneWay: true, style: "cliff_island" },
        { x: 1245, y: 180, w: 96, h: 20, oneWay: true, style: "cliff_island" },
      ],
      spikes: [],
      benches: [
        { id: "bench_cliffs", x: 155, y: 296, label: "海崖木椅" },
      ],
      inspectables: [
        { id: "lore_cliff_sign", x: 540, y: 296, label: "[F] 检视海崖路标", sceneId: "lore_cliff_rumor" },
      ],
      pickups: [
        { id: "mantou_cliffs", kind: "mantou", x: 298, y: 214, label: "热呼呼石烤甜馒头" },
        { id: "tart_cliffs", kind: "tart", x: 478, y: 160, label: "草莓奶油塔" },
      ],
      keyItems: [
        { id: "key_abbey", flag: "hasAbbeyKey", icon: "key_abbey", x: 1293, y: 160, name: "圣堂侧窗旧钥匙", sceneId: "scene_get_abbey_key" },
      ],
      props: [
        { kind: "cliff_tree", x: 340, y: 296 },
        { kind: "cliff_tree", x: 1180, y: 296 },
        { kind: "cliff_arch_rock", x: 1560, y: 296 },
      ],
      butterflyWaypoints: [
        { x: 240, y: 235 },
        { x: 590, y: 220 },
        { x: 960, y: 225 },
        { x: 1293, y: 148 },
        { x: 1675, y: 215 },
      ],
      enemySpawns: [
        { id: "cl_crab1", type: "hermit_crab", x: 460, y: 296, minX: 350, maxX: 640 },
        { id: "cl_manta1", type: "abyss_manta", x: 775, y: 185, minX: 660, maxX: 930 },
        { id: "cl_crab2", type: "hermit_crab", x: 1090, y: 296, minX: 930, maxX: 1240 },
        { id: "cl_puffer1", type: "spiky_puffer", x: 1465, y: 215 },
      ],
      triggers: [
        { id: "scene_butterfly_chase_mid", x: 890, y: 296, radius: 90, once: true },
        { id: "scene_butterfly_enters_abbey", x: 1575, y: 296, radius: 95, once: true },
      ],
      exits: [
        { x: 1696, y: 196, w: 44, h: 100, toZone: "abbey_cloister", toX: 64, toY: 296, requireFlag: "hasAbbeyKey", lockHint: "需先在上方悬崖浮岛取得「圣堂侧窗旧钥匙」", label: "用旧钥匙打开教堂侧门 →" },
      ],
    },

    // =========================================================================
    // ZONE 1: 圣日教堂 (Meet & Unlock Claude酱 FIRST -> Key Item: 白崖港通行徽章!)
    // =========================================================================
    abbey_cloister: {
      id: "abbey_cloister",
      name: "圣日教堂 · 钟楼与回廊",
      subtitle: "SUNLIT ABBEY — MEETING CLAUDE",
      theme: "church",
      isUnderwater: false,
      width: 2260,
      height: 360,
      safeX: 70,
      safeY: 296,
      mapPos: { x: 82, y: 20, w: 58, h: 24 },
      solids: [
        { x: 0, y: 296, w: 2260, h: 64, style: "church_stone" },
        { x: 0, y: 0, w: 2260, h: 22, style: "church_ceiling" },
        { x: 210, y: 234, w: 128, h: 16, oneWay: true, style: "church_ledge" },
        { x: 760, y: 232, w: 128, h: 16, oneWay: true, style: "church_ledge" },
        { x: 1240, y: 184, w: 144, h: 16, oneWay: true, style: "church_ledge" },
        { x: 1040, y: 232, w: 112, h: 16, oneWay: true, style: "church_ledge" },
        { x: 1450, y: 22, w: 32, h: 154, style: "church_wall" },
        { x: 1540, y: 232, w: 112, h: 16, oneWay: true, style: "church_ledge" },
        { x: 1920, y: 230, w: 112, h: 16, oneWay: true, style: "church_ledge" },
      ],
      spikes: [],
      benches: [
        { id: "bench_abbey", x: 135, y: 296, label: "圣堂长椅" },
      ],
      inspectables: [
        { id: "lore_rules", x: 274, y: 234, label: "[F] 检视严厉院规石碑", sceneId: "lore_abbey_rules" },
        { id: "lore_bookmark", x: 824, y: 232, label: "[F] 检视干枯雏菊书签", sceneId: "lore_claude_bookmark" },
        { id: "lore_pearls", x: 960, y: 296, label: "[F] 检视神秘海潮笔记", sceneId: "lore_three_pearls" },
      ],
      pickups: [
        { id: "mantou_abbey", kind: "mantou", x: 1595, y: 214, label: "食堂偷藏的石烤馒头" },
      ],
      keyItems: [],
      props: [
        { kind: "church_window", x: 180, y: 104 },
        { kind: "church_altar", x: 460, y: 104 },
        { kind: "church_column", x: 690, y: 106 },
        { kind: "church_balustrade", x: 860, y: 244 },
        { kind: "church_window", x: 1140, y: 104 },
        { kind: "church_torch", x: 1640, y: 104 },
        { kind: "church_altar", x: 1750, y: 104 },
        { kind: "church_column", x: 2030, y: 106 },
      ],
      // ZERO spooky ghost-soul wraiths! Replaced with cohesive sea-intrusion crabs & armored brutes!
      enemySpawns: [
        { id: "ab_crab1", type: "hermit_crab", x: 760, y: 296, minX: 660, maxX: 900 },
        { id: "ab_manta1", type: "abyss_manta", x: 1560, y: 186, minX: 1495, maxX: 1680 },
        { id: "ab_brute1", type: "coral_brute", x: 1960, y: 296, minX: 1890, maxX: 2040 },
      ],
      triggers: [
        { id: "scene_dario_scold", x: 460, y: 296, radius: 100, once: true },
        { id: "scene_abbey_crab", x: 1030, y: 296, radius: 95, once: true },
        { id: "scene_claude_joins", x: 1690, y: 296, radius: 95, once: true, requireFlag: "reefCrabDefeated" },
        { id: "scene_dario_gate", x: 2060, y: 296, radius: 95, once: true, requireFlag: "claudeJoined" },
      ],
      exits: [
        { x: 0, y: 200, w: 36, h: 96, toZone: "sunlit_cliffs", toX: 1645, toY: 296, label: "← 返回晴空海崖" },
        { x: 2218, y: 200, w: 42, h: 96, toZone: "whitecliff_harbor", toX: 64, toY: 296, requireFlag: "hasHarborCrest", lockHint: "需先与 Claude 结伴并取得「白崖港通行徽章」", label: "凭通行徽章前往白崖港 →" },
      ],
    },

    // =========================================================================
    // ZONE 2: 白崖港 (Explore with Claude -> Defeat Angler King -> Key Item: 避水星珠!)
    // =========================================================================
    whitecliff_harbor: {
      id: "whitecliff_harbor",
      name: "白崖港 · 暮色集市与栈桥",
      subtitle: "WHITECLIFF HARBOR — SEEKING THE TIDE PEARL",
      theme: "town",
      isUnderwater: false,
      width: 2120,
      height: 360,
      safeX: 90,
      safeY: 296,
      mapPos: { x: 82, y: 74, w: 58, h: 24 },
      solids: [
        { x: 0, y: 296, w: 840, h: 64, style: "town_cobble" },
        { x: 915, y: 274, w: 114, h: 86, style: "town_pier" },
        { x: 1105, y: 256, w: 114, h: 104, style: "town_pier" },
        { x: 1295, y: 296, w: 825, h: 64, style: "town_pier" },
        { x: 245, y: 222, w: 128, h: 14, oneWay: true, style: "town_wood" },
        { x: 470, y: 176, w: 128, h: 14, oneWay: true, style: "town_wood" },
        { x: 1430, y: 222, w: 116, h: 14, oneWay: true, style: "town_wood" },
        { x: 1710, y: 222, w: 116, h: 14, oneWay: true, style: "town_wood" },
      ],
      spikes: [],
      benches: [
        { id: "bench_harbor", x: 165, y: 296, label: "古镇长椅" },
      ],
      inspectables: [
        { id: "lore_harbor_board", x: 625, y: 296, label: "[F] 检视渔民告示板", sceneId: "lore_fisherman_notice" },
      ],
      pickups: [
        { id: "taiyaki_harbor", kind: "taiyaki", x: 534, y: 158, label: "热乎乎的黄金鲷鱼烧" },
      ],
      keyItems: [],
      // Elastic floating ocean bounce-bubbles over pier gaps!
      bubbles: [
        { x: 878, y: 242, r: 14, bounce: 0 },
        { x: 1066, y: 224, r: 14, bounce: 0 },
        { x: 1258, y: 234, r: 14, bounce: 0 },
      ],
      props: [
        { kind: "town_house_a", x: 70, y: 296 },
        { kind: "town_house_b", x: 290, y: 296 },
        { kind: "town_wagon", x: 375, y: 296 },
        { kind: "town_lamp", x: 485, y: 296 },
        { kind: "town_house_c", x: 530, y: 296 },
        { kind: "town_well", x: 740, y: 296 },
        { kind: "town_lamp", x: 1360, y: 296 },
        { kind: "town_sign", x: 1960, y: 296 },
        { kind: "town_lamp", x: 1910, y: 296 },
      ],
      enemySpawns: [
        { id: "hb_crab1", type: "hermit_crab", x: 750, y: 296, minX: 660, maxX: 820 },
        { id: "hb_manta1", type: "abyss_manta", x: 1020, y: 148, minX: 880, maxX: 1200 },
        { id: "hb_puffer1", type: "spiky_puffer", x: 1164, y: 196 },
      ],
      triggers: [
        { id: "scene_harbor_market", x: 410, y: 296, radius: 90, once: true },
        { id: "scene_harbor_pier", x: 1440, y: 296, radius: 95, once: true },
      ],
      exits: [
        { x: 0, y: 200, w: 36, h: 96, toZone: "abbey_cloister", toX: 2165, toY: 296, label: "← 返回圣日教堂" },
        { x: 2078, y: 200, w: 42, h: 96, toZone: "sea_cave", toX: 64, toY: 296, requireFlag: "hasTidePearl", lockHint: "海压过强！需先击败鮟鱇王取得「避水星珠」方可入海", label: "开启避水星珠 · 潜入蔚蓝深海 →" },
      ],
    },

    // =========================================================================
    // ZONE 3: 蔚蓝深海秘境 (OCEAN SPECIAL GAMEPLAY + Meet & Unlock 大肥鱼 #2!!)
    // =========================================================================
    sea_cave: {
      id: "sea_cave",
      name: "蔚蓝深海 · 珊瑚秘境",
      subtitle: "AZURE ABYSS — BUOYANT SWIM & MEETING DAFEIYU",
      theme: "underwater",
      isUnderwater: true, // Special low-gravity swimming + infinite swim-kick bubbles!
      width: 2060,
      height: 360,
      safeX: 90,
      safeY: 296,
      mapPos: { x: 162, y: 74, w: 60, h: 24 },
      solids: [
        { x: 0, y: 0, w: 2060, h: 24, style: "sea_ceiling" },
        { x: 0, y: 296, w: 510, h: 64, style: "sea_coral" },
        { x: 590, y: 256, w: 96, h: 20, oneWay: true, style: "sea_island" },
        { x: 765, y: 274, w: 210, h: 86, style: "sea_coral" },
        { x: 1055, y: 246, w: 96, h: 20, oneWay: true, style: "sea_island" },
        // Destructible Coral Barrier Gate (shattered by activating Coral Resonance Conch at x=910!)
        { x: 1152, y: 24, w: 28, h: 272, style: "coral_gate", gateFlag: "oceanReefOpened" },
        { x: 1230, y: 296, w: 830, h: 64, style: "sea_coral" },
        { x: 1330, y: 230, w: 112, h: 20, oneWay: true, style: "sea_island" },
        { x: 1565, y: 196, w: 116, h: 20, oneWay: true, style: "sea_island" },
        { x: 1795, y: 230, w: 112, h: 20, oneWay: true, style: "sea_island" },
      ],
      spikes: [
        { x: 512, y: 338, w: 250, h: 16, kind: "coral_spikes" },
        { x: 978, y: 338, w: 250, h: 16, kind: "coral_spikes" },
      ],
      benches: [
        { id: "bench_cave", x: 145, y: 296, label: "海底珍珠椅" },
      ],
      inspectables: [
        { id: "lore_dario_log", x: 855, y: 274, label: "[F] 检视达里奥的深海实验日志", sceneId: "lore_dario_lab" },
      ],
      pickups: [
        { id: "tart_cave", kind: "tart", x: 638, y: 170, label: "海盐星光奶油塔" },
      ],
      keyItems: [],
      // SPECIAL OCEAN INTERACTIVE GAMEPLAY ELEMENTS!!
      geysers: [
        { id: "geyser_1", x: 548, y: 325, w: 38, h: 210, boostVy: -360 },
        { id: "geyser_2", x: 1016, y: 325, w: 38, h: 220, boostVy: -380 },
        { id: "geyser_3", x: 1470, y: 296, w: 36, h: 185, boostVy: -350 },
      ],
      clams: [
        { id: "clam_1", x: 425, y: 296, opened: false, rewardKind: "mantou", rewardLabel: "海贝藏着的石烤馒头" },
        { id: "clam_2", x: 795, y: 274, opened: false, rewardKind: "soul", rewardLabel: "深海璀璨星魂 +50" },
        { id: "clam_3", x: 1275, y: 296, opened: false, rewardKind: "taiyaki", rewardLabel: "海贝藏着的蜜糖鲷鱼烧" },
      ],
      conches: [
        { id: "conch_reef", x: 925, y: 274, activated: false, targetFlag: "oceanReefOpened", label: "[F / 挥爪] 吹响珊瑚共鸣海螺 · 震碎前方暗礁墙" },
      ],
      bubbles: [
        { x: 724, y: 228, r: 14, bounce: 0 },
        { x: 1192, y: 228, r: 14, bounce: 0 },
      ],
      props: [
        { kind: "sea_ruin_arches", x: 160, y: 296 },
        { kind: "wanted_poster", x: 345, y: 296 },
        { kind: "sea_statue", x: 810, y: 274 },
        { kind: "sea_flora", x: 455, y: 296 },
        { kind: "sea_ruin_arches", x: 1320, y: 296 },
        { kind: "sea_statue_coral", x: 1880, y: 296 },
      ],
      enemySpawns: [
        { id: "sc_eel1", type: "volt_eel", x: 640, y: 156, minX: 520, maxX: 780 },
        { id: "sc_brute1", type: "coral_brute", x: 830, y: 274, minX: 780, maxX: 950 },
        { id: "sc_puffer1", type: "spiky_puffer", x: 1095, y: 168 },
        { id: "sc_manta1", type: "abyss_manta", x: 1040, y: 118, minX: 900, maxX: 1125 },
      ],
      triggers: [
        { id: "scene_claude_heart", x: 345, y: 296, radius: 95, once: true },
        { id: "scene_meet_dafeiyu_ocean", x: 1335, y: 296, radius: 95, once: true },
      ],
      exits: [
        { x: 0, y: 200, w: 36, h: 96, toZone: "whitecliff_harbor", toX: 2020, toY: 296, label: "← 上浮返回白崖港" },
        { x: 2018, y: 200, w: 42, h: 96, toZone: "abyssal_sanctuary", toX: 72, toY: 296, requireFlag: "hasAbyssConch", lockHint: "需先解救并结识大肥鱼，取得「深海共鸣海螺」", label: "吹响共鸣海螺 · 踏入地下海天圣坛 →" },
      ],
    },

    // =========================================================================
    // ZONE 4: 地下海天圣坛 (Full Trio Final Showdown!)
    // =========================================================================
    abyssal_sanctuary: {
      id: "abyssal_sanctuary",
      name: "地下海天圣坛",
      subtitle: "THE SEA-CLIFF SANCTUARY — FINAL SHOWDOWN",
      theme: "sanctuary",
      isUnderwater: false,
      width: 1120,
      height: 360,
      safeX: 100,
      safeY: 296,
      mapPos: { x: 162, y: 20, w: 60, h: 24 },
      solids: [
        { x: 0, y: 296, w: 1120, h: 64, style: "church_stone" },
        { x: 0, y: 0, w: 1120, h: 22, style: "church_ceiling" },
        { x: 1094, y: 0, w: 26, h: 296, style: "church_wall" },
        { x: 360, y: 230, w: 120, h: 16, oneWay: true, style: "church_ledge" },
        { x: 560, y: 184, w: 130, h: 16, oneWay: true, style: "church_ledge" },
        { x: 760, y: 230, w: 120, h: 16, oneWay: true, style: "church_ledge" },
      ],
      spikes: [],
      benches: [
        { id: "bench_sanctuary", x: 145, y: 296, label: "圣坛最终长椅" },
      ],
      inspectables: [],
      pickups: [
        { id: "mantou_final", kind: "mantou", x: 245, y: 280, label: "决战前的热石烤馒头" },
      ],
      keyItems: [],
      props: [
        { kind: "church_window", x: 380, y: 104 },
        { kind: "church_altar", x: 580, y: 104 },
        { kind: "church_window", x: 740, y: 104 },
        { kind: "church_column", x: 250, y: 106 },
        { kind: "church_column", x: 930, y: 106 },
      ],
      enemySpawns: [],
      triggers: [
        { id: "scene_final_dario", x: 420, y: 296, radius: 110, once: true },
      ],
      exits: [
        { x: 0, y: 200, w: 36, h: 96, toZone: "sea_cave", toX: 1965, toY: 296, label: "← 返回蔚蓝深海" },
      ],
    },
  };
}
