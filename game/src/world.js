// Tidebound Vale — world data: one hand-laid valley, seven biomes, a lantern route.
// Everything the map, the renderer and the quest system agree on lives here, so the
// parchment map the player opens is drawn from the same numbers as the ground itself.

export const WORLD = { w: 3600, h: 2600, name: "Tidebound Vale" };

// Seeded random so every visitor walks the same valley and screenshots are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const LANDMARKS = [
  { id: "port",      name: "Port Saffron",        x: 560,  y: 2020, icon: "⚓", biome: "harbor",
    blurb: "Fishing village where the lantern route begins." },
  { id: "lighthouse",name: "First Light Tower",   x: 285,  y: 2285, icon: "✦", biome: "harbor",
    blurb: "Its lamp has never once gone out in a storm." },
  { id: "pinewood",  name: "Pinewood Hollow",     x: 1010, y: 1450, icon: "♠", biome: "forest",
    blurb: "Glow resin weeps from the oldest pines here." },
  { id: "kiln",      name: "Ember Kiln",          x: 1120, y: 470,  icon: "▲", biome: "volcano",
    blurb: "A sleeping volcano the potters borrow heat from." },
  { id: "terraces",  name: "Windmill Terraces",   x: 1760, y: 980,  icon: "✿", biome: "farmland",
    blurb: "Three windmills grind grain for the whole vale." },
  { id: "lake",      name: "Mirror Lake",         x: 1820, y: 1820, icon: "⛵", biome: "lake",
    blurb: "Still water that doubles every mountain." },
  { id: "dunes",     name: "Amber Dunes",         x: 2620, y: 1980, icon: "🐪", biome: "desert",
    blurb: "Caravans rest where the sand turns to glass." },
  { id: "ruins",     name: "Sunken Bell Ruins",   x: 3080, y: 1180, icon: "🔔", biome: "ruins",
    blurb: "A drowned temple; its bell still rings under water." },
  { id: "frostpeak", name: "Frostpeak Shrine",    x: 2720, y: 400,  icon: "▲", biome: "snow",
    blurb: "The highest shrine, above the last pine." },
];

// The lantern route: a real road on the ground, a dotted line on the map,
// and the spine the quest chain follows from harbour to bell.
export const ROUTE = [
  [560, 2020], [760, 1840], [1010, 1450], [1280, 1180], [1760, 980],
  [2050, 1280], [1820, 1820], [2220, 1960], [2620, 1980], [2920, 1600],
  [3080, 1180], [2980, 760], [2720, 400],
];

export const BIOMES = [
  { id: "sea",      x: 0,    y: 2050, r: 900,  color: "#2e7fa8" },
  { id: "harbor",   x: 560,  y: 2020, r: 620,  color: "#8fce6e" },
  { id: "forest",   x: 1010, y: 1450, r: 760,  color: "#4e9a52" },
  { id: "volcano",  x: 1120, y: 470,  r: 600,  color: "#7a6a5e" },
  { id: "farmland", x: 1760, y: 980,  r: 780,  color: "#a8c95e" },
  { id: "lake",     x: 1820, y: 1820, r: 560,  color: "#57b6c9" },
  { id: "desert",   x: 2620, y: 1980, r: 820,  color: "#ecc97e" },
  { id: "ruins",    x: 3080, y: 1180, r: 640,  color: "#9aa578" },
  { id: "snow",     x: 2720, y: 400,  r: 640,  color: "#eef4f8" },
];

export const HOUSES = [
  // Port Saffron — saffron roofs around the quay
  { x: 430, y: 1930, w: 120, h: 92, roof: "#e07840", wall: "#fff3dc", label: "Mira's Chandlery" },
  { x: 640, y: 1905, w: 110, h: 86, roof: "#c94f38", wall: "#ffe9c9", label: "Net Loft" },
  { x: 770, y: 2010, w: 104, h: 82, roof: "#e89a3c", wall: "#fff6e3", label: "Salt Bakery" },
  { x: 500, y: 2140, w: 116, h: 88, roof: "#b84a5e", wall: "#ffedd6", label: "Harbour Office" },
  { x: 700, y: 2165, w: 100, h: 80, roof: "#e07840", wall: "#fff3dc", label: "Tide Inn" },
  // Pinewood Hollow cabins
  { x: 900, y: 1360, w: 96, h: 76, roof: "#6b4a2f", wall: "#e8d3ae", label: "Resin Cabin" },
  { x: 1140, y: 1540, w: 92, h: 72, roof: "#5d7a3a", wall: "#efe0bd", label: "Forester's Hut" },
  // Windmill Terraces farmhouses
  { x: 1620, y: 1080, w: 108, h: 84, roof: "#c96a3a", wall: "#fff1d6", label: "Terrace Farm" },
  { x: 1920, y: 860, w: 100, h: 78, roof: "#a85a78", wall: "#ffeeda", label: "Miller's House" },
  // Mirror Lake + Amber Dunes
  { x: 1405, y: 2075, w: 98, h: 76, roof: "#3a7ca8", wall: "#eaf6ff", label: "Fisher's Dockhouse" },
  { x: 2500, y: 1880, w: 112, h: 84, roof: "#d98a3c", wall: "#fff0d0", label: "Caravan Rest" },
  { x: 2760, y: 2070, w: 96, h: 74, roof: "#b86a3a", wall: "#ffe8c4", label: "Glassblower" },
];

export const NPCS = [
  { id: "mira", name: "Mira the Chandler", x: 585, y: 1990, color: "#e07840", hat: "#7a3a5e",
    lines: ["The Sunken Bell only rings for a lit lantern, courier.",
            "Take my storm lantern. Follow the gold route east."] },
  { id: "tam", name: "Tam the Forester", x: 965, y: 1495, color: "#4e9a52", hat: "#6b4a2f",
    lines: ["Glow resin, three lumps, from the shining pines.",
            "Mind the boars. They mind you back."] },
  { id: "juno", name: "Juno the Fisher", x: 1505, y: 2010, color: "#3a7ca8", hat: "#e8c93c",
    lines: ["Mirror Lake is calmest when the bell is near.",
            "Cross by the causeway stones, courier."] },
  { id: "sef", name: "Sef of the Caravan", x: 2565, y: 1945, color: "#d98a3c", hat: "#fff3dc",
    lines: ["Your wind-cart's sail is torn. Take this amber cloth.",
            "With a whole sail she'll fly over the dunes."] },
  { id: "aya", name: "Aya, Shrine Keeper", x: 2685, y: 455, color: "#7a9ac9", hat: "#ffffff",
    lines: ["Light the Frostpeak shrine and the vale will see you.",
            "Then down to the ruins. The bell is waiting."] },
];

// Twelve tide lanterns hidden off the road — the explorer's side quest.
export const TIDE_LANTERNS = [
  [340, 1720], [820, 1080], [1120, 700], [1420, 1520], [1760, 620], [2100, 980],
  [2280, 1620], [2520, 2280], [2920, 1980], [3260, 900], [2980, 520], [1980, 2260],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

export const GLOW_RESIN = [
  [880, 1280], [1080, 1330], [960, 1620], [1180, 1480],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

// Scatter trees, rocks, cacti, pines and flowers once, seeded, biome-aware.
export function scatterWorld(seed = 7) {
  const rng = makeRng(seed);
  const items = [];
  const nearRoute = (x, y, d) => ROUTE.some(([rx, ry]) => (x - rx) ** 2 + (y - ry) ** 2 < d * d);
  const nearHouse = (x, y) => HOUSES.some((h) => Math.abs(x - h.x) < 110 && Math.abs(y - h.y) < 100);
  const inLake = (x, y) => (x - 1820) ** 2 / 520 ** 2 + (y - 1820) ** 2 / 360 ** 2 < 1;
  const inSea = (x, y) => y > 2320 - x * 0.12 && x < 1500;

  for (let i = 0; i < 900; i++) {
    const x = 60 + rng() * (WORLD.w - 120);
    const y = 60 + rng() * (WORLD.h - 120);
    const nearLandmark = LANDMARKS.some((lm) => (x - lm.x) ** 2 + (y - lm.y) ** 2 < 275 ** 2);
    if (nearRoute(x, y, 95) || nearHouse(x, y) || nearLandmark || inLake(x, y) || inSea(x, y)) continue;
    let kind = "tree";
    if (y < 720 && x > 2050) kind = rng() < 0.7 ? "snowpine" : "rock";
    else if (x > 2250 && y > 1550) kind = rng() < 0.55 ? "cactus" : "rock";
    else if (x < 1550 && y < 850) kind = rng() < 0.5 ? "rock" : "pine";
    else if (x < 1500 && y > 1050 && y < 1900) kind = "pine";
    else if (rng() < 0.18) kind = "rock";
    else if (rng() < 0.3) kind = "flower";
    items.push({ kind, x, y, s: 0.75 + rng() * 0.7, hue: rng() });
  }
  // Boars wander the pinewood; gulls circle the harbour (drawn, not simulated deeply).
  const boars = Array.from({ length: 5 }, (_, i) => ({
    x: 850 + rng() * 420, y: 1250 + rng() * 420, phase: rng() * 9, id: i,
  }));
  return { items, boars };
}

export function biomeAt(x, y) {
  if ((x - 1820) ** 2 / 520 ** 2 + (y - 1820) ** 2 / 360 ** 2 < 1) return "lake";
  if (y > 2320 - x * 0.12 && x < 1500) return "sea";
  let best = "farmland", bd = 1e18;
  for (const b of BIOMES) {
    const d = (x - b.x) ** 2 + (y - b.y) ** 2;
    if (d < bd) { bd = d; best = b.id; }
  }
  return best;
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
