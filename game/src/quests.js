// The Sunken Bell Route — a seven-step quest chain that teaches the whole valley:
// harbour, forest, lake, dunes, shrine, ruins. Each step names its marker on the
// map, what the player carries away, and the line that closes it.

export const QUESTS = [
  { id: "lantern", title: "1 · The Storm Lantern", marker: { x: 585, y: 1990 },
    objective: "Talk to Mira in Port Saffron (E)",
    reward: "Storm Lantern", doneLine: "Mira: “Follow the gold route. Ring it true.”" },
  { id: "resin", title: "2 · Glow Resin", marker: { x: 1010, y: 1450 },
    objective: "Collect 3 Glow Resin in Pinewood",
    reward: "Lantern burns gold", doneLine: "The lantern flares gold. The route pulls east." },
  { id: "lake", title: "3 · The Mirror Crossing", marker: { x: 1505, y: 2010 },
    objective: "Meet Juno at Mirror Lake",
    reward: "Causeway blessing", doneLine: "Juno: “The lake shows you the bell, see?”" },
  { id: "sail", title: "4 · Amber Sailcloth", marker: { x: 2565, y: 1945 },
    objective: "Reach Sef at Amber Dunes",
    reward: "Wind-cart sail mended — faster cart", doneLine: "Sef: “Now she flies. North, to the snow.”" },
  { id: "shrine", title: "5 · Frostpeak Shrine", marker: { x: 2720, y: 400 },
    objective: "Light the Frostpeak shrine (E)",
    reward: "Shrine lit", doneLine: "Aya: “The whole vale can see you now.”" },
  { id: "bell", title: "6 · The Sunken Bell", marker: { x: 3080, y: 1180 },
    objective: "Ring the Sunken Bell (E)",
    reward: "The vale answers", doneLine: "The bell rings under water — and the vale rings back." },
];

export function questState() {
  return { step: 0, resin: 0, finished: false, startedAt: performance.now() };
}

export function currentQuest(state) {
  return QUESTS[Math.min(state.step, QUESTS.length - 1)];
}
