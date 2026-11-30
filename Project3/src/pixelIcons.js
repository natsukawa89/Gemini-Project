// 100% Pure Hand-Pixelled UI Icons, Key Items, Ocean Props & Animated Butterfly (ZERO OS Emojis!)
// Cohesive 32-bit Starlit Anime Pixel Palette matching 极其猫, Claude酱 & 大肥鱼!

const PAL = {
  ".": null,
  "K": "#140e24", // cohesive dark-indigo pixel outline (matches hero sprites!)
  "W": "#ffffff", // crisp white
  "L": "#e2e8f0", // light silver
  "S": "#94a3b8", // mid silver
  "D": "#475569", // dark slate
  "Y": "#fde047", // bright gold
  "O": "#f97316", // sunburst orange
  "A": "#b45309", // amber dark
  "V": "#c084fc", // star violet
  "P": "#7c3aed", // deep purple
  "M": "#f472b6", // ruby pink
  "C": "#38bdf8", // ocean cyan
  "B": "#0284c7", // deep blue
  "I": "#bae6fd", // ice cyan
  "R": "#f43f5e", // crimson
  "T": "#fef3c7", // parchment cream
  "N": "#92400e", // wood brown
  "G": "#4ade80", // emerald highlight
  "E": "#15803d", // deep leaf green
};

const GRIDS = {
  // Hollow Knight-inspired Star-Cat Health Mask (Full / Empty / Shield)
  mask_full: [
    "..KK........KK..",
    ".KVLK......KLVK.",
    ".KVWLKKKKKKLWVK.",
    "..KWWLLLLLLWWK..",
    ".KWLWWWWWWWWLWK.",
    ".KWWWWWWWWWWWWK.",
    ".KWWKKWWWWKKWWK.",
    ".KWWKMKKKKMYWWK.",
    ".KWWKKWWWWKKWWK.",
    ".KWLWWWWWWWWLWK.",
    "..KWLWWYYWWLWK..",
    "...KWLLWWLLWK...",
    "....KKLLLLKK....",
    "......KKKK......",
  ],
  mask_empty: [
    "..KK........KK..",
    ".KDDK......KDDK.",
    ".KDSDKKKKKKDSDK.",
    "..KDDDDDDDDDDK..",
    ".KDSSDDDDDDSSDK.",
    ".KDDKDDDDDDKDDK.",
    ".KDDKKDDDDKKDDK.",
    ".KDDDDKDDKDDDDK.",
    ".KDDKKDDDDKKDDK.",
    ".KDDDDDDDDDDDDK.",
    "..KDSDDDDDDSDK..",
    "...KDDDDDDDDK...",
    "....KKDDDDKK....",
    "......KKKK......",
  ],
  mask_shield: [
    ".....KKKKKK.....",
    "...KKIIIIIIKK...",
    "..KICCCCCCCCIK..",
    ".KICCWCCCCWCCIK.",
    ".KICCWWCCWWCCIK.",
    ".KIBCCWWWWCCBIK.",
    ".KIBCCCWWCCCBIK.",
    "..KIBCCCCCCBIK..",
    "..KIBBCCCCBBIK..",
    "...KIBBCCBBIK...",
    "....KIBBBBIK....",
    ".....KIBBIK.....",
    "......KIIK......",
    ".......KK.......",
  ],
  heart_claude: [
    "..KKK....KKK..",
    ".KOOOK..KOOOK.",
    "KOYWWOKKOOOOOK",
    "KOWOOOOOOOOOOK",
    "KOOOOOOOOOOOOK",
    "KOOOOOOOOOAAOK",
    ".KOOOOOOOOAAK.",
    "..KOOOOOOAAK..",
    "...KOOOOAAK...",
    "....KOOAAK....",
    ".....KOAK.....",
    "......KK......",
  ],
  heart_dafeiyu: [
    "..KKK....KKK..",
    ".KCCCK..KCCCK.",
    "KCIWWCKKCCCCCK",
    "KIWCCCCCCCCCCK",
    "KCCCCCCCCCCCCK",
    "KCCCCCCCCCBBCK",
    ".KCCCCCCCCBBK.",
    "..KCCCCCCBBK..",
    "...KCCCCBBK...",
    "....KCCBBK....",
    ".....KCBK.....",
    "......KK......",
  ],
  heart_empty: [
    "..KKK....KKK..",
    ".KDDDK..KDDDK.",
    "KDSDDKKKDDDDDK",
    "KDDDDDDDDDDDDK",
    "KDDDDDDDDDDDDK",
    "KDDDDDDDDDDDDK",
    ".KDDDDDDDDDDK.",
    "..KDDDDDDDDK..",
    "...KDDDDDDK...",
    "....KDDDDK....",
    ".....KDDK.....",
    "......KK......",
  ],

  // 4 Metroidvania Progression Key Items!
  key_abbey: [
    ".....KKKKKK.....",
    "...KKYYYYYYKK...",
    "..KYYWWKKYYYYK..",
    "..KYWKK..KKYYK..",
    "..KYYKK..KKAAK..",
    "...KKYYYYAAKK...",
    ".....KYYAAK.....",
    ".....KYYAAK.....",
    ".....KYYAAKKK...",
    ".....KYYAAAAK...",
    ".....KYYAAKKK...",
    ".....KYYAAKK....",
    ".....KYYAAAK....",
    "......KKKKK.....",
  ],
  crest_harbor: [
    "......KKKK......",
    "....KKYYYYKK....",
    "..KKYOOOOOOYKK..",
    ".KYOOWWOOOOOOYK.",
    ".KYOWWYYYYOOOYK.",
    ".KYOOYYWWYYOAYK.",
    ".KYOOYYYYYYOAYK.",
    "..KYOOOOOOOAYK..",
    "..KKYOOOOOAYKK..",
    "...KKYOOOAYKK...",
    "....KKYOAYKK....",
    ".....KKYYKK.....",
    ".......KK.......",
    "................",
  ],
  pearl_tide: [
    ".....KKKKKK.....",
    "...KKIIIIIIKK...",
    "..KIIWWCCCCIIK..",
    ".KIIWWCCCCCCCIK.",
    ".KIWCCCCCCCCCWK.",
    ".KICCCCCCCBBCCK.",
    ".KICCCCCCBBBBBK.",
    ".KIBCCCCCBBBBBK.",
    "..KIBBBBCCBBBK..",
    "..KKIBBBBBBBKK..",
    "...KKYYYYYYKK...",
    "....KKYYYYKK....",
    "......KKKK......",
    "................",
  ],
  conch_abyss: [
    "........KKKK....",
    "......KKVVVVKK..",
    "....KKVVWWVVVVK.",
    "...KVVWVVVPPPVVK",
    "..KVVVVVPPVVPPVK",
    ".KVVVVPPVVYYPPVK",
    ".KVVPPVVYYYYPPK.",
    ".KVPVVYYWWYYPK..",
    "..KPVVYYYYPPK...",
    "..KKPPVPPPKK....",
    "...KKPPPPKK.....",
    "....KPPPK.......",
    ".....KKK........",
    "................",
  ],

  // UI Pixel Icons (ZERO Emojis!)
  map_scroll: [
    "..KKKKKKKKKK..",
    ".KTTTTTTTTTTK.",
    ".KTNTTTTTTNTK.",
    ".KTTNTTTTNTTK.",
    ".KTTTNTTNTTTK.",
    ".KTTTTYYTTTTK.",
    ".KTTTYYYYTTTK.",
    ".KTTNTYYTNTTK.",
    ".KTNTTNNTTNTK.",
    ".KTTTTTTTTTTK.",
    ".KNNNNNNNNNNK.",
    "..KKKKKKKKKK..",
  ],
  sound_on: [
    "......KK..K...",
    ".....KLLK..K..",
    "....KLLLK.K.K.",
    ".KKKLLLLK..K.K",
    "KLLLLLLLK.K..K",
    "KLLLLLLLK..K.K",
    "KLLLLLLLK.K..K",
    ".KKKLLLLK..K.K",
    "....KLLLK.K.K.",
    ".....KLLK..K..",
    "......KK..K...",
  ],
  sound_off: [
    "......KK......",
    ".....KDDK.....",
    "....KDDDK.K..K",
    ".KKKDDDDK.RK.R",
    "KDDDDDDDK..RR.",
    "KDDDDDDDK..RR.",
    "KDDDDDDDK.R..R",
    ".KKKDDDDK.K..K",
    "....KDDDK.....",
    ".....KDDK.....",
    "......KK......",
  ],
  cat_marker: [
    ".KK......KK.",
    "KVVK....KVVK",
    "KVVVKKKKVVVK",
    "KVVVVVVVVVVK",
    "KVMKVVVVKYVK",
    "KVVVVVVVVVVK",
    ".KVVVWWVVVK.",
    "..KKKKKKKK..",
  ],
  boss_skull: [
    "..KKKKKKKK..",
    ".KLLLLLLLLK.",
    "KLLWWLLWWLLK",
    "KLLKKLLKKLLK",
    "KLLLLKKLLLLK",
    ".KLLLLLLLLK.",
    "..KLLKKLLK..",
    "..KKKKKKKK..",
  ],
  bench_marker: [
    "..KKKKKKKK..",
    ".KYYSSSSYYK.",
    "KKKKKKKKKKKK",
    ".KSS....SSK.",
    ".KK......KK.",
  ],
  butterfly_0: [
    "..KKK......KKK..",
    ".KCCCK....KCCCK.",
    "KCIWWCK..KCWWICK",
    "KCCIIICKKCIIICCK",
    "KBBCCCKYYKCCCBBK",
    ".KBBBBKYYKBBBBK.",
    "..KKKVKYYKVKKK..",
    "..KVWVKYYKVWVK..",
    "...KKK.KK.KKK...",
  ],
  butterfly_1: [
    "....KK....KK....",
    "...KCCK..KCCK...",
    "..KCIWCKKCWICK..",
    "..KCCIIKKIICCK..",
    "...KBBCYYCBBK...",
    "...KBBKYYKBBK...",
    "....KKVYYVKK....",
    "....KVWKKWVK....",
    ".....KK..KK.....",
  ],

  // Interactive Ocean Props: Closed Giant Clam, Open Pearl Clam, Resonance Conch Pedestal!
  clam_closed: [
    "......KKKKKKKK......",
    "....KKVVVVVVVVKK....",
    "..KKVVWWVVVVVVVVKK..",
    ".KVVWVVPPVPPVVPPVVk.".replace("k", "K"),
    ".KVVVVPPVVVPPVVPPVK.",
    "KVVVVPPVVVVVPPVVPPVK",
    "KVPPVVVPPVVVPPVVPPVK",
    "KPPPPPPPPPPPPPPPPPPK",
    ".KKKKKKKKKKKKKKKKKK.",
    ".KBBBBBBBBBBBBBBBBK.",
    "..KKKKKKKKKKKKKKKK..",
  ],
  clam_open: [
    "....KKKKKKKKKKKK....",
    "..KKVVWWVVVVVVVVKK..",
    ".KVVVVVVPPPPVVVVVVK.",
    ".KPPVVVVVVVVVVVVPPK.",
    "..KKKKKKIIIIKKKKKK..",
    ".KBBBBKIWWWWIKBBBBK.",
    "KBBBBKIIWWWWIIKBBBBK",
    "KBBBBKIIWCCWIIKBBBBK",
    "KPPPPPIIICCCIIIPPPPK",
    ".KPPPPPPKKKKPPPPPPK.",
    "..KKKKKKKKKKKKKKKK..",
  ],
};

function renderGridToCanvas(grid) {
  const h = grid.length;
  const w = grid[0].length;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const col = PAL[row[x]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

export const PIXEL_ICONS = {};
export const PIXEL_ICON_CANVASES = {};

export function initPixelIcons() {
  if (PIXEL_ICONS.mask_full) return;
  for (const [key, grid] of Object.entries(GRIDS)) {
    const canvas = renderGridToCanvas(grid);
    PIXEL_ICON_CANVASES[key] = canvas;
    PIXEL_ICONS[key] = canvas.toDataURL("image/png");
  }
}

export function iconImgHtml(key, cls = "px-ico") {
  return `<img class="${cls}" src="${PIXEL_ICONS[key]}" alt="${key}" />`;
}
