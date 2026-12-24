// Rendering Tidebound Vale: a pre-painted terrain canvas (biomes, road, lake,
// sea) with live objects sorted by depth on top — houses, windmills, the
// lighthouse, the shrine, the ruins — plus the HUD, minimap and parchment map.

import { WORLD, BIOMES, LANDMARKS, ROUTE, HOUSES, NPCS, clamp, lerp } from "./world.js";
import { currentQuest } from "./quests.js";

const TAU = Math.PI * 2;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function blob(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
}

// Paint the whole valley once: 3600x2600 of grass, sand, snow, water and road.
export function prerenderTerrain() {
  const c = document.createElement("canvas");
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext("2d");

  const base = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  base.addColorStop(0, "#79b95e"); base.addColorStop(0.55, "#8fc46a"); base.addColorStop(1, "#c9b96a");
  ctx.fillStyle = base; ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  for (const b of BIOMES) if (b.id !== "sea" && b.id !== "lake") blob(ctx, b.x, b.y, b.r, b.color, 0.95);

  // Farmland stripes on the terraces
  ctx.save();
  ctx.translate(1760, 980); ctx.rotate(-0.18);
  for (let i = -7; i < 8; i++) {
    ctx.fillStyle = i % 2 ? "rgba(214,178,84,0.55)" : "rgba(122,168,70,0.55)";
    ctx.fillRect(-560, i * 62, 1120, 34);
  }
  ctx.restore();

  // Dune ridges
  ctx.strokeStyle = "rgba(196,148,64,0.5)"; ctx.lineWidth = 9; ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = 2150 + (i * 173) % 1250, y = 1620 + (i * 211) % 800;
    ctx.beginPath(); ctx.arc(x, y, 90 + (i % 5) * 28, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  // Snow sparkle + volcano ash
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 260; i++) {
    const x = 2050 + ((i * 397) % 1450), y = (i * 281) % 780;
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill();
  }
  blob(ctx, 1120, 470, 430, "#5e4a3e", 0.8);
  blob(ctx, 1120, 470, 250, "#8a5a44", 0.85);

  // The sea, south-west, with a foam shoreline
  const sea = ctx.createLinearGradient(0, 1900, 0, WORLD.h);
  sea.addColorStop(0, "#3f9dbd"); sea.addColorStop(1, "#1d6f96");
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(0, 2320); ctx.quadraticCurveTo(750, 2210, 1500, 2140);
  ctx.lineTo(1500, WORLD.h); ctx.lineTo(0, WORLD.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(0, 2320); ctx.quadraticCurveTo(750, 2210, 1500, 2140); ctx.stroke();
  ctx.strokeStyle = "rgba(255,244,196,0.95)"; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.moveTo(0, 2288); ctx.quadraticCurveTo(750, 2180, 1500, 2112); ctx.stroke();

  // Mirror Lake: an ellipse of still water with a causeway of stones
  const lake = ctx.createRadialGradient(1820, 1760, 60, 1820, 1820, 560);
  lake.addColorStop(0, "#8fd8e8"); lake.addColorStop(0.75, "#4fa8c4"); lake.addColorStop(1, "#357f9e");
  ctx.fillStyle = "#f2e2ac";
  ctx.beginPath(); ctx.ellipse(1820, 1820, 545, 385, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = lake;
  ctx.beginPath(); ctx.ellipse(1820, 1820, 520, 360, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.ellipse(1480 + (i * 173) % 680, 1620 + (i * 131) % 380, 46, 7, 0, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = "#b8a888";
  for (let i = 0; i <= 10; i++) {
    const x = lerp(1460, 2180, i / 10), y = 1905 + Math.sin(i * 1.4) * 26;
    ctx.beginPath(); ctx.ellipse(x, y, 34, 20, 0, 0, TAU); ctx.fill();
  }

  // The lantern route road: pale dirt with a darker worn centre
  const road = (width, style, dash = []) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.setLineDash(dash);
    ctx.beginPath();
    ROUTE.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke(); ctx.setLineDash([]);
  };
  road(58, "rgba(146,110,64,0.85)");
  road(44, "#e3c98f");
  road(5, "rgba(160,120,66,0.8)", [26, 22]);

  // Plaza rings at each landmark
  for (const lm of LANDMARKS) {
    ctx.fillStyle = "rgba(238,220,170,0.75)";
    ctx.beginPath(); ctx.ellipse(lm.x, lm.y + 26, 120, 52, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(160,120,66,0.55)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(lm.x, lm.y + 26, 120, 52, 0, 0, TAU); ctx.stroke();
  }
  // World edge: a soft vignette of wild hills
  ctx.strokeStyle = "rgba(52,84,52,0.65)"; ctx.lineWidth = 46;
  ctx.strokeRect(10, 10, WORLD.w - 20, WORLD.h - 20);
  return c;
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = "rgba(30,45,30,0.28)";
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}

function drawTree(ctx, it, t) {
  const sway = Math.sin(t * 0.9 + it.x * 0.01) * 2;
  shadow(ctx, it.x, it.y + 6, 30 * it.s, 11 * it.s);
  ctx.fillStyle = "#6b4a2f";
  ctx.fillRect(it.x - 5 * it.s, it.y - 26 * it.s, 10 * it.s, 30 * it.s);
  const greens = ["#2f7a3e", "#3d9148", "#57a84e", "#2a6b46"];
  const base = greens[Math.floor(it.hue * greens.length) % greens.length];
  for (const [dx, dy, r] of [[0, -62, 42], [-30, -40, 30], [30, -40, 30], [0, -34, 34]]) {
    ctx.fillStyle = base;
    ctx.beginPath(); ctx.arc(it.x + (dx + sway) * it.s, it.y + dy * it.s, r * it.s, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,220,0.35)";
  ctx.beginPath(); ctx.arc(it.x - 14 * it.s + sway, it.y - 72 * it.s, 17 * it.s, 0, TAU); ctx.fill();
}

function drawPine(ctx, it, snowy) {
  shadow(ctx, it.x, it.y + 6, 26 * it.s, 10 * it.s);
  ctx.fillStyle = "#5a3d28";
  ctx.fillRect(it.x - 4 * it.s, it.y - 20 * it.s, 8 * it.s, 24 * it.s);
  const tiers = [[-88, 30], [-62, 42], [-34, 54]];
  for (const [dy, w] of tiers) {
    ctx.fillStyle = snowy ? "#3a6b5e" : "#245c38";
    ctx.beginPath();
    ctx.moveTo(it.x, it.y + dy * it.s);
    ctx.lineTo(it.x - w * it.s, it.y + (dy + 44) * it.s);
    ctx.lineTo(it.x + w * it.s, it.y + (dy + 44) * it.s);
    ctx.closePath(); ctx.fill();
    if (snowy) {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.moveTo(it.x, it.y + dy * it.s);
      ctx.lineTo(it.x - w * 0.45 * it.s, it.y + (dy + 20) * it.s);
      ctx.lineTo(it.x + w * 0.45 * it.s, it.y + (dy + 20) * it.s);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawScatterItem(ctx, it, t) {
  if (it.kind === "tree") drawTree(ctx, it, t);
  else if (it.kind === "pine") drawPine(ctx, it, false);
  else if (it.kind === "snowpine") drawPine(ctx, it, true);
  else if (it.kind === "cactus") {
    shadow(ctx, it.x, it.y + 5, 20 * it.s, 8 * it.s);
    ctx.fillStyle = "#3e8a5a";
    roundRect(ctx, it.x - 9 * it.s, it.y - 58 * it.s, 18 * it.s, 62 * it.s, 9 * it.s); ctx.fill();
    roundRect(ctx, it.x - 26 * it.s, it.y - 42 * it.s, 12 * it.s, 28 * it.s, 6 * it.s); ctx.fill();
    roundRect(ctx, it.x + 14 * it.s, it.y - 50 * it.s, 12 * it.s, 34 * it.s, 6 * it.s); ctx.fill();
    ctx.fillStyle = "#ff8fb0";
    ctx.beginPath(); ctx.arc(it.x, it.y - 62 * it.s, 6 * it.s, 0, TAU); ctx.fill();
  } else if (it.kind === "rock") {
    shadow(ctx, it.x, it.y + 5, 26 * it.s, 9 * it.s);
    ctx.fillStyle = "#8d9299";
    ctx.beginPath();
    ctx.moveTo(it.x - 28 * it.s, it.y + 4);
    ctx.lineTo(it.x - 12 * it.s, it.y - 30 * it.s);
    ctx.lineTo(it.x + 14 * it.s, it.y - 38 * it.s);
    ctx.lineTo(it.x + 30 * it.s, it.y + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.moveTo(it.x - 12 * it.s, it.y - 30 * it.s);
    ctx.lineTo(it.x + 14 * it.s, it.y - 38 * it.s);
    ctx.lineTo(it.x + 6 * it.s, it.y - 8 * it.s);
    ctx.closePath(); ctx.fill();
  } else { // flower patch
    const cols = ["#ff8fb0", "#ffd94d", "#ffffff", "#b48ce8"];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = cols[(i + Math.floor(it.hue * 9)) % cols.length];
      ctx.beginPath();
      ctx.arc(it.x + Math.sin(i * 2.4) * 22 * it.s, it.y + Math.cos(i * 1.9) * 12 * it.s, 4.5, 0, TAU);
      ctx.fill();
    }
  }
}

function drawHouse(ctx, h) {
  shadow(ctx, h.x, h.y + h.h / 2, h.w * 0.62, 16);
  ctx.fillStyle = h.wall;
  ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.fillStyle = "rgba(120,84,48,0.35)";
  ctx.fillRect(h.x - h.w / 2, h.y + h.h / 2 - 10, h.w, 10);
  // Roof with ridge and warm window glow
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 14, h.y - h.h / 2 + 6);
  ctx.lineTo(h.x, h.y - h.h / 2 - 44);
  ctx.lineTo(h.x + h.w / 2 + 14, h.y - h.h / 2 + 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,40,20,0.45)"; ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(h.x + i * h.w / 5, h.y - h.h / 2 - 40 + Math.abs(i) * 13);
    ctx.lineTo(h.x + i * h.w / 4.2, h.y - h.h / 2 + 6);
    ctx.stroke();
  }
  ctx.fillStyle = "#7a4a2a";
  ctx.fillRect(h.x - 13, h.y + 2, 26, h.h / 2 - 2);
  ctx.fillStyle = "#ffd94d";
  ctx.fillRect(h.x - h.w / 2 + 14, h.y - 14, 20, 20);
  ctx.fillRect(h.x + h.w / 2 - 34, h.y - 14, 20, 20);
  ctx.strokeStyle = "#7a4a2a"; ctx.lineWidth = 2.5;
  ctx.strokeRect(h.x - h.w / 2 + 14, h.y - 14, 20, 20);
  ctx.strokeRect(h.x + h.w / 2 - 34, h.y - 14, 20, 20);
}

function drawWindmill(ctx, x, y, t, phase) {
  shadow(ctx, x, y + 8, 52, 16);
  ctx.fillStyle = "#f4e6c8";
  ctx.beginPath();
  ctx.moveTo(x - 34, y); ctx.lineTo(x - 18, y - 150); ctx.lineTo(x + 18, y - 150); ctx.lineTo(x + 34, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c94f38";
  ctx.beginPath(); ctx.moveTo(x - 26, y - 148); ctx.lineTo(x, y - 188); ctx.lineTo(x + 26, y - 148); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd94d"; ctx.fillRect(x - 9, y - 92, 18, 22);
  const a = t * 0.55 + phase;
  ctx.save(); ctx.translate(x, y - 152); ctx.rotate(a);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "rgba(255,250,235,0.95)";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(13, -16); ctx.lineTo(13, -96); ctx.lineTo(-4, -96);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8a6a48"; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#7a4a2a";
  ctx.beginPath(); ctx.arc(x, y - 152, 9, 0, TAU); ctx.fill();
}

function drawLighthouse(ctx, x, y, t) {
  shadow(ctx, x, y + 10, 56, 16);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#e0483c" : "#fff6e8";
    const wTop = 30 - i * 2.4, wBot = 34 - i * 2.4, yy = y - i * 44;
    ctx.beginPath();
    ctx.moveTo(x - wBot, yy); ctx.lineTo(x - wTop, yy - 44);
    ctx.lineTo(x + wTop, yy - 44); ctx.lineTo(x + wBot, yy);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#33414e"; ctx.fillRect(x - 26, y - 238, 52, 20);
  const glow = ctx.createRadialGradient(x, y - 252, 2, x, y - 252, 90);
  glow.addColorStop(0, "rgba(255,230,140,0.95)"); glow.addColorStop(1, "rgba(255,230,140,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - 252, 90, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffe98a"; ctx.fillRect(x - 14, y - 266, 28, 28);
  ctx.fillStyle = "#e0483c";
  ctx.beginPath(); ctx.moveTo(x - 22, y - 266); ctx.lineTo(x, y - 298); ctx.lineTo(x + 22, y - 266); ctx.closePath(); ctx.fill();
  // Rotating beam over the water
  ctx.save();
  ctx.translate(x, y - 252); ctx.rotate(Math.sin(t * 0.35) * 0.7 + 2.5);
  const beam = ctx.createLinearGradient(0, 0, 520, 0);
  beam.addColorStop(0, "rgba(255,236,160,0.4)"); beam.addColorStop(1, "rgba(255,236,160,0)");
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(520, -52); ctx.lineTo(520, 52); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawVolcano(ctx, x, y, t) {
  shadow(ctx, x, y + 26, 250, 44);
  const g = ctx.createLinearGradient(x, y - 330, x, y + 30);
  g.addColorStop(0, "#9a7a68"); g.addColorStop(1, "#5e463a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 285, y + 30); ctx.lineTo(x - 62, y - 300); ctx.lineTo(x + 62, y - 300); ctx.lineTo(x + 285, y + 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff7a2e";
  ctx.beginPath(); ctx.ellipse(x, y - 300, 64, 20, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffc93c";
  ctx.beginPath(); ctx.ellipse(x, y - 302, 38, 12, 0, 0, TAU); ctx.fill();
  // Lava ribbons
  ctx.strokeStyle = "#ff8a3c"; ctx.lineWidth = 13; ctx.lineCap = "round";
  for (const dx of [-38, 8, 44]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 292);
    ctx.quadraticCurveTo(x + dx * 2.4, y - 170, x + dx * 3.4, y + 18);
    ctx.stroke();
  }
  // Smoke puffs
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.12 + i / 5) % 1;
    ctx.fillStyle = `rgba(240,240,245,${0.55 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(p * 7 + i) * 26 + p * 70, y - 330 - p * 150, 22 + p * 44, 0, TAU);
    ctx.fill();
  }
}

function drawShrine(ctx, x, y, t, lit) {
  shadow(ctx, x, y + 14, 92, 22);
  ctx.fillStyle = "#dfe9f2";
  ctx.beginPath(); ctx.moveTo(x - 190, y + 30); ctx.lineTo(x, y - 230); ctx.lineTo(x + 190, y + 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(x - 72, y - 142); ctx.lineTo(x, y - 230); ctx.lineTo(x + 72, y - 142);
  ctx.lineTo(x + 34, y - 124); ctx.lineTo(x, y - 146); ctx.lineTo(x - 34, y - 124); ctx.closePath(); ctx.fill();
  // Torii-like gate + shrine box
  ctx.fillStyle = "#c94f38";
  ctx.fillRect(x - 62, y - 118, 13, 118); ctx.fillRect(x + 49, y - 118, 13, 118);
  ctx.fillRect(x - 84, y - 134, 168, 16); ctx.fillRect(x - 68, y - 96, 136, 11);
  ctx.fillStyle = "#7a4a2a"; ctx.fillRect(x - 30, y - 62, 60, 62);
  ctx.fillStyle = "#33414e";
  ctx.beginPath(); ctx.moveTo(x - 44, y - 60); ctx.lineTo(x, y - 92); ctx.lineTo(x + 44, y - 60); ctx.closePath(); ctx.fill();
  if (lit) {
    const glow = ctx.createRadialGradient(x, y - 36, 2, x, y - 36, 120 + Math.sin(t * 3) * 12);
    glow.addColorStop(0, "rgba(255,214,90,0.95)"); glow.addColorStop(1, "rgba(255,214,90,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - 36, 130, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = "#ffd94d"; ctx.fillRect(x - 11, y - 48, 22, 26);
}

function drawRuins(ctx, x, y, t, rung) {
  shadow(ctx, x, y + 34, 230, 40);
  // Broken colonnade around a flooded court
  ctx.fillStyle = "rgba(80,160,190,0.75)";
  ctx.beginPath(); ctx.ellipse(x, y + 40, 235, 78, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + 40, 70 + i * 58 + Math.sin(t * 1.6 + i) * 6, 24 + i * 20, 0, 0, TAU);
    ctx.stroke();
  }
  const cols = [[-205, -10, 150], [-140, -46, 210], [-66, -66, 128], [66, -66, 232], [140, -46, 168], [205, -10, 96]];
  for (const [dx, dy, h] of cols) {
    ctx.fillStyle = "#cfc4a4";
    ctx.fillRect(x + dx - 19, y + dy - h, 38, h);
    ctx.fillStyle = "#b8ab88";
    ctx.fillRect(x + dx - 25, y + dy - h - 14, 50, 16);
    ctx.fillRect(x + dx - 25, y + dy - 8, 50, 14);
    ctx.strokeStyle = "rgba(110,96,64,0.5)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + dx - 8, y + dy - h); ctx.lineTo(x + dx - 8, y + dy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx + 9, y + dy - h); ctx.lineTo(x + dx + 9, y + dy); ctx.stroke();
    // Moss
    ctx.fillStyle = "rgba(90,150,80,0.75)";
    ctx.beginPath(); ctx.ellipse(x + dx + 12, y + dy - h + 26, 15, 24, 0.3, 0, TAU); ctx.fill();
  }
  // The Sunken Bell itself, half out of the water, swinging when rung
  const swing = rung ? Math.sin(t * 3.2) * 0.16 : Math.sin(t * 0.8) * 0.03;
  ctx.save(); ctx.translate(x, y - 168); ctx.rotate(swing);
  ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, -8); ctx.stroke();
  const bell = ctx.createLinearGradient(-58, 0, 58, 0);
  bell.addColorStop(0, "#8a6a2e"); bell.addColorStop(0.45, "#e8c95e"); bell.addColorStop(1, "#9a742e");
  ctx.fillStyle = bell;
  ctx.beginPath();
  ctx.moveTo(-34, -12);
  ctx.quadraticCurveTo(-40, 62, -62, 96);
  ctx.lineTo(62, 96);
  ctx.quadraticCurveTo(40, 62, 34, -12);
  ctx.quadraticCurveTo(0, -34, -34, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,246,200,0.75)";
  ctx.fillRect(-62, 88, 124, 10);
  ctx.fillStyle = "#6b4a2f";
  ctx.beginPath(); ctx.arc(0, 108, 13, 0, TAU); ctx.fill();
  ctx.restore();
  // Architrave beam the bell hangs from
  ctx.fillStyle = "#b8ab88"; ctx.fillRect(x - 165, y - 238, 330, 24);
  ctx.fillStyle = "#cfc4a4"; ctx.fillRect(x - 165, y - 238, 330, 9);
}

function drawBoat(ctx, x, y, t, color) {
  const bob = Math.sin(t * 1.7 + x * 0.02) * 4;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = "#8a5a38";
  ctx.beginPath();
  ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.lineTo(34, 24); ctx.lineTo(-34, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -78); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(3, -76); ctx.lineTo(3, -8); ctx.lineTo(46, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath(); ctx.moveTo(-3, -68); ctx.lineTo(-3, -8); ctx.lineTo(-36, -8); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawTents(ctx, x, y) {
  for (const [dx, dy, c] of [[-120, 60, "#e07840"], [40, 92, "#b84a5e"], [170, 40, "#3a7ca8"]]) {
    shadow(ctx, x + dx, y + dy + 8, 66, 15);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x + dx - 64, y + dy + 8); ctx.lineTo(x + dx, y + dy - 78); ctx.lineTo(x + dx + 64, y + dy + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(x + dx - 30, y + dy + 8); ctx.lineTo(x + dx, y + dy - 78); ctx.lineTo(x + dx + 6, y + dy + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#4a3220";
    ctx.beginPath();
    ctx.moveTo(x + dx - 15, y + dy + 8); ctx.lineTo(x + dx, y + dy - 34); ctx.lineTo(x + dx + 15, y + dy + 8);
    ctx.closePath(); ctx.fill();
  }
  // Camels, resting
  for (const [dx, dy] of [[-230, 110], [250, 120]]) {
    ctx.fillStyle = "#c99a5e";
    ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 44, 24, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + dx - 8, y + dy - 24, 17, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + dx + 20, y + dy - 22, 15, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#c99a5e"; ctx.lineWidth = 13; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + dx + 38, y + dy - 8); ctx.quadraticCurveTo(x + dx + 62, y + dy - 34, x + dx + 70, y + dy - 48); ctx.stroke();
    ctx.fillStyle = "#c99a5e";
    ctx.beginPath(); ctx.ellipse(x + dx + 74, y + dy - 50, 15, 10, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = "#b84a5e"; ctx.fillRect(x + dx - 24, y + dy - 34, 48, 14);
  }
}

export function drawCharacter(ctx, x, y, opts) {
  const { dir = 1, walk = 0, moving = false, color = "#2e8a7a", hat = "#e8c93c",
          skin = "#f2c49b", lantern = false, name = null, scale = 1 } = opts;
  const bob = moving ? Math.abs(Math.sin(walk)) * 5 : Math.sin(walk * 0.4) * 1.2;
  const swing = moving ? Math.sin(walk) * 13 : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * scale, scale);
  shadow(ctx, 0, 4, 22, 8);
  // Legs + boots
  ctx.strokeStyle = "#4a3a5e"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-4, -26 - bob); ctx.lineTo(-4 + swing, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -26 - bob); ctx.lineTo(5 - swing, -2); ctx.stroke();
  // Cloak / tunic
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-15, -24 - bob); ctx.lineTo(-11, -62 - bob); ctx.lineTo(12, -62 - bob); ctx.lineTo(16, -24 - bob);
  ctx.quadraticCurveTo(0, -16 - bob, -15, -24 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.fillRect(-11, -62 - bob, 7, 36);
  ctx.fillStyle = "#7a4a2a"; ctx.fillRect(-13, -38 - bob, 27, 7);
  ctx.fillStyle = "#ffd94d"; ctx.fillRect(-3, -38 - bob, 8, 7);
  // Arms
  ctx.strokeStyle = color; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-10, -56 - bob); ctx.lineTo(-18, -32 - bob + swing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, -56 - bob); ctx.lineTo(20, -34 - bob - swing * 0.5); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-18, -31 - bob + swing * 0.5, 5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(20, -33 - bob - swing * 0.5, 5, 0, TAU); ctx.fill();
  if (lantern) {
    const lx = 27, ly = -22 - bob - swing * 0.5;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
    glow.addColorStop(0, "rgba(255,214,90,0.85)"); glow.addColorStop(1, "rgba(255,214,90,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 66, 0, TAU); ctx.fill();
    ctx.fillStyle = "#5e463a"; ctx.fillRect(lx - 8, ly - 12, 16, 24);
    ctx.fillStyle = "#ffd94d"; ctx.fillRect(lx - 5, ly - 8, 10, 15);
  }
  // Head, hair, hat
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -74 - bob, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = "#4a3220";
  ctx.beginPath(); ctx.arc(-2, -80 - bob, 13, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(0, -84 - bob, 21, 6, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12, -84 - bob); ctx.quadraticCurveTo(0, -106 - bob, 12, -84 - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#33414e";
  ctx.beginPath(); ctx.arc(6, -73 - bob, 2.1, 0, TAU); ctx.fill();
  ctx.restore();
  if (name) labelPill(ctx, x, y - 118 * scale, name, "rgba(24,38,46,0.82)", "#fff6e3", 15);
}

export function labelPill(ctx, x, y, text, bg, fg, size = 16) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = bg;
  roundRect(ctx, x - w / 2, y - size * 0.85, w, size * 1.55, size * 0.75); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x, y - size * 0.08);
}

export function drawCart(ctx, cart, t, mended) {
  const { x, y, angle, speed } = cart;
  ctx.save(); ctx.translate(x, y); ctx.scale(1.24, 1.24);
  shadow(ctx, 0, 16, 62, 17);
  ctx.rotate(angle);
  const spin = t * (2 + Math.abs(speed) * 0.05);
  // Wheels
  for (const [dx, dy] of [[-34, 20], [34, 20], [-34, -20], [34, -20]]) {
    ctx.fillStyle = "#5e463a";
    ctx.beginPath(); ctx.arc(dx, dy, 15, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#e3c98f"; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = spin + i * TAU / 3;
      ctx.beginPath();
      ctx.moveTo(dx, dy); ctx.lineTo(dx + Math.cos(a) * 13, dy + Math.sin(a) * 13); ctx.stroke();
    }
  }
  // Hull
  const hull = ctx.createLinearGradient(0, -30, 0, 30);
  hull.addColorStop(0, "#b87a44"); hull.addColorStop(1, "#8a5a30");
  ctx.fillStyle = hull;
  roundRect(ctx, -58, -30, 116, 60, 16); ctx.fill();
  ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = "#e3c98f"; roundRect(ctx, -46, -20, 92, 40, 10); ctx.fill();
  // Cargo: lanterns + crates
  ctx.fillStyle = "#c94f38"; ctx.fillRect(-42, -16, 26, 26);
  ctx.fillStyle = "#3a7ca8"; ctx.fillRect(-42, 8, 22, 16);
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath(); ctx.arc(38, -14, 9, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(38, 12, 9, 0, TAU); ctx.fill();
  // Mast + sail (amber once mended, patched grey before)
  ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -142); ctx.stroke();
  const billow = 16 + Math.sin(t * 2.4) * 5 + Math.abs(speed) * 0.06;
  ctx.fillStyle = mended ? "#f2a03c" : "#cfd4d8";
  ctx.beginPath();
  ctx.moveTo(9, -140);
  ctx.quadraticCurveTo(9 + 74 + billow, -92, 9, -34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(122,74,42,0.6)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = mended ? "#fff3dc" : "#9aa4ac";
  ctx.beginPath();
  ctx.moveTo(9, -122);
  ctx.quadraticCurveTo(9 + 44 + billow * 0.6, -88, 9, -48);
  ctx.closePath(); ctx.fill();
  // Pennant
  ctx.fillStyle = "#e0483c";
  ctx.beginPath();
  ctx.moveTo(6, -142); ctx.lineTo(42 + Math.sin(t * 6) * 4, -133); ctx.lineTo(6, -124);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBoar(ctx, b, t) {
  const x = b.x + Math.sin(t * 0.35 + b.phase) * 90;
  const y = b.y + Math.cos(t * 0.27 + b.phase) * 55;
  const dir = Math.cos(t * 0.35 + b.phase) >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  shadow(ctx, 0, 8, 34, 10);
  ctx.fillStyle = "#7a5a48";
  ctx.beginPath(); ctx.ellipse(0, -14, 36, 22, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#8d6a54";
  ctx.beginPath(); ctx.ellipse(32, -18, 17, 14, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#e8a8b8";
  ctx.beginPath(); ctx.ellipse(47, -15, 7, 6, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#5e463a"; ctx.lineWidth = 6; ctx.lineCap = "round";
  for (const dx of [-22, 20]) {
    ctx.beginPath(); ctx.moveTo(dx, 2); ctx.lineTo(dx + Math.sin(t * 7 + dx) * 5, 12); ctx.stroke();
  }
  ctx.fillStyle = "#fff6e8";
  ctx.beginPath(); ctx.moveTo(38, -8); ctx.lineTo(48, -16); ctx.lineTo(44, -4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#33414e";
  ctx.beginPath(); ctx.arc(36, -23, 2.6, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawQuestBeam(ctx, x, y, t) {
  const g = ctx.createLinearGradient(x, y - 340, x, y);
  g.addColorStop(0, "rgba(255,214,90,0)");
  g.addColorStop(1, "rgba(255,214,90,0.5)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 26, y); ctx.lineTo(x - 7, y - 340); ctx.lineTo(x + 7, y - 340); ctx.lineTo(x + 26, y);
  ctx.closePath(); ctx.fill();
  const bob = Math.sin(t * 2.6) * 9;
  ctx.save(); ctx.translate(x, y - 128 + bob); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#ffd94d";
  ctx.fillRect(-19, -19, 38, 38);
  ctx.strokeStyle = "#b87a1e"; ctx.lineWidth = 4; ctx.strokeRect(-19, -19, 38, 38);
  ctx.restore();
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#7a4a08";
  ctx.fillText("!", x, y - 126 + bob);
}

export function drawWorld(ctx, game, view) {
  const { cam, terrain, scatter, player, cart, t } = game;
  const { w, h } = view;
  ctx.fillStyle = "#79b95e"; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  ctx.drawImage(terrain, 0, 0);

  // Golden route dots from the player toward the quest marker (the way to go)
  const quest = currentQuest(game.quest);
  if (!game.quest.finished) {
    ctx.strokeStyle = "rgba(255,201,60,0.9)"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.setLineDash([2, 26]); ctx.lineDashOffset = -t * 60;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(quest.marker.x, quest.marker.y);
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (game.waypoint) {
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 4;
    ctx.setLineDash([10, 12]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); ctx.moveTo(player.x, player.y); ctx.lineTo(game.waypoint.x, game.waypoint.y); ctx.stroke();
    ctx.setLineDash([]);
    labelPill(ctx, game.waypoint.x, game.waypoint.y - 34, "✦ waypoint", "rgba(24,38,46,0.8)", "#ffffff", 15);
  }

  // Collectibles glow above the ground layer
  for (const l of game.tideLanterns) {
    if (l.taken) continue;
    const pulse = 1 + Math.sin(t * 3 + l.id) * 0.14;
    const glow = ctx.createRadialGradient(l.x, l.y - 26, 2, l.x, l.y - 26, 58 * pulse);
    glow.addColorStop(0, "rgba(140,220,255,0.9)"); glow.addColorStop(1, "rgba(140,220,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(l.x, l.y - 26, 58 * pulse, 0, TAU); ctx.fill();
    ctx.fillStyle = "#33414e"; ctx.fillRect(l.x - 10, l.y - 42, 20, 30);
    ctx.fillStyle = "#aee6ff"; ctx.fillRect(l.x - 6, l.y - 37, 12, 19);
  }
  for (const r of game.resin) {
    if (r.taken) continue;
    const glow = ctx.createRadialGradient(r.x, r.y - 14, 2, r.x, r.y - 14, 52);
    glow.addColorStop(0, "rgba(150,255,170,0.9)"); glow.addColorStop(1, "rgba(150,255,170,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(r.x, r.y - 14, 52, 0, TAU); ctx.fill();
    ctx.fillStyle = "#7ee89a";
    ctx.beginPath(); ctx.moveTo(r.x, r.y - 40); ctx.lineTo(r.x + 15, r.y - 8); ctx.lineTo(r.x - 15, r.y - 8); ctx.closePath(); ctx.fill();
    labelPill(ctx, r.x, r.y - 58, "Glow Resin", "rgba(20,60,36,0.85)", "#c9ffd6", 14);
  }

  // Depth-sorted live objects
  const drawables = [];
  const inView = (x, y, m = 340) =>
    x > cam.x - w / cam.zoom / 2 - m && x < cam.x + w / cam.zoom / 2 + m &&
    y > cam.y - h / cam.zoom / 2 - m && y < cam.y + h / cam.zoom / 2 + m;

  for (const it of scatter.items) if (inView(it.x, it.y)) drawables.push({ y: it.y, fn: () => drawScatterItem(ctx, it, t) });
  for (const house of HOUSES) if (inView(house.x, house.y)) drawables.push({ y: house.y + 30, fn: () => drawHouse(ctx, house) });
  for (const b of scatter.boars) drawables.push({ y: b.y, fn: () => drawBoar(ctx, b, t) });

  drawables.push({ y: 2285, fn: () => drawLighthouse(ctx, 285, 2285, t) });
  drawables.push({ y: 500, fn: () => drawVolcano(ctx, 1120, 470, t) });
  drawables.push({ y: 430, fn: () => drawShrine(ctx, 2720, 400, t, game.shrineLit) });
  drawables.push({ y: 1210, fn: () => drawRuins(ctx, 3080, 1180, t, game.quest.finished) });
  drawables.push({ y: 1010, fn: () => drawWindmill(ctx, 1660, 900, t, 0) });
  drawables.push({ y: 960, fn: () => drawWindmill(ctx, 1860, 830, t, 2.1) });
  drawables.push({ y: 1070, fn: () => drawWindmill(ctx, 1760, 1010, t, 4.2) });
  drawables.push({ y: 2060, fn: () => drawTents(ctx, 2620, 1980) });
  drawables.push({ y: 2260, fn: () => drawBoat(ctx, 430, 2330, t, "#e0483c") });
  drawables.push({ y: 2300, fn: () => drawBoat(ctx, 760, 2300, t, "#f2a03c") });
  drawables.push({ y: 1880, fn: () => drawBoat(ctx, 1960, 1700, t, "#3a7ca8") });

  for (const npc of NPCS) {
    drawables.push({
      y: npc.y,
      fn: () => drawCharacter(ctx, npc.x, npc.y, {
        dir: player.x >= npc.x ? 1 : -1, walk: t * 2 + npc.x, moving: false,
        color: npc.color, hat: npc.hat, name: npc.name, scale: 1.02,
      }),
    });
  }

  if (!player.riding) {
    drawables.push({ y: cart.y, fn: () => drawCart(ctx, cart, t, game.sailMended) });
  }
  drawables.push({
    y: player.y + 2,
    fn: () => {
      if (player.riding) {
        drawCart(ctx, cart, t, game.sailMended);
        drawCharacter(ctx, cart.x - 4, cart.y - 34, {
          dir: Math.cos(cart.angle) >= 0 ? 1 : -1, walk: t * 3, moving: false,
          color: "#2e8a7a", hat: "#e8c93c", lantern: game.hasLantern, scale: 0.98,
        });
        labelPill(ctx, cart.x, cart.y - 168, "You · wind-cart", "rgba(24,38,46,0.85)", "#ffe98a", 16);
      } else {
        drawCharacter(ctx, player.x, player.y, {
          dir: player.dir, walk: player.walkPhase, moving: player.moving,
          color: "#2e8a7a", hat: "#e8c93c", lantern: game.hasLantern, scale: 1.08,
        });
        labelPill(ctx, player.x, player.y - 132, player.swimming ? "You · swimming" : "You · courier",
          "rgba(24,38,46,0.85)", "#ffe98a", 16);
      }
    },
  });

  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.fn());

  // Landmark name plates — the horizon reads at a glance
  for (const lm of LANDMARKS) {
    if (!inView(lm.x, lm.y, 200)) continue;
    const discovered = game.discovered.has(lm.id);
    labelPill(ctx, lm.x, lm.y - (lm.id === "lighthouse" ? 330 : lm.id === "kiln" ? 370 : 190),
      `${lm.icon} ${lm.name}${discovered ? " ✓" : ""}`,
      discovered ? "rgba(30,80,52,0.88)" : "rgba(24,38,46,0.82)", "#fff6e3", 19);
  }

  if (!game.quest.finished) drawQuestBeam(ctx, quest.marker.x, quest.marker.y, t);

  // Particles (pickup sparkles, shrine embers, bell fireworks)
  for (const p of game.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Gulls over the harbour
  ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const gx = 420 + Math.sin(t * 0.22 + i * 1.7) * 340 + i * 40;
    const gy = 1980 + Math.cos(t * 0.3 + i * 2.3) * 130 - i * 12;
    const flap = Math.sin(t * 7 + i * 2) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 15, gy + flap); ctx.quadraticCurveTo(gx, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx, gy - 6, gx + 15, gy + flap);
    ctx.stroke();
  }
  ctx.restore();

  // Golden-hour wash so the valley always looks like late afternoon
  const wash = ctx.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, "rgba(255,190,90,0.10)");
  wash.addColorStop(0.6, "rgba(255,190,90,0)");
  wash.addColorStop(1, "rgba(30,60,90,0.14)");
  ctx.fillStyle = wash; ctx.fillRect(0, 0, w, h);
}

function panel(ctx, x, y, w, h, fill = "rgba(18,32,40,0.86)") {
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  roundRect(ctx, x + 3, y + 5, w, h, 16); ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,120,0.55)"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

export function drawMinimap(ctx, game, view) {
  const mw = 252, mh = 182, x = view.w - mw - 18, y = 18;
  panel(ctx, x - 8, y - 8, mw + 16, mh + 42, "rgba(246,232,196,0.94)");
  ctx.save();
  roundRect(ctx, x, y, mw, mh, 10); ctx.clip();
  ctx.fillStyle = "#a8c95e"; ctx.fillRect(x, y, mw, mh);
  const sx = (wx) => x + (wx / WORLD.w) * mw;
  const sy = (wy) => y + (wy / WORLD.h) * mh;
  for (const b of BIOMES) {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(sx(b.x), sy(b.y), (b.r / WORLD.w) * mw * 0.8, (b.r / WORLD.h) * mh * 0.8, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = "#fff3dc"; ctx.lineWidth = 4; ctx.lineJoin = "round";
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
  ctx.stroke();
  ctx.strokeStyle = "#c94f38"; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
  ctx.stroke(); ctx.setLineDash([]);
  for (const lm of LANDMARKS) {
    ctx.fillStyle = game.discovered.has(lm.id) ? "#1e7a4a" : "#33414e";
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 4.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6; ctx.stroke();
  }
  if (!game.quest.finished) {
    const q = currentQuest(game.quest);
    ctx.font = "17px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("⭐", sx(q.marker.x), sy(q.marker.y) - 2);
  }
  // Cart + player arrow
  ctx.fillStyle = "#8a5a30";
  ctx.fillRect(sx(game.cart.x) - 4, sy(game.cart.y) - 3, 8, 6);
  ctx.save();
  ctx.translate(sx(game.player.x), sy(game.player.y));
  ctx.rotate(Math.atan2(game.player.faceY, game.player.faceX));
  ctx.fillStyle = "#e0483c";
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -6); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = "#4a3220";
  ctx.font = "800 15px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("✦  TIDEBOUND VALE", x + 2, y + mh + 17);
  ctx.textAlign = "right";
  ctx.fillText("N ↑", x + mw - 2, y + mh + 17);
}

export function drawHUD(ctx, game, view) {
  const { player, quest } = game;
  const q = currentQuest(quest);
  // Title + quest card
  panel(ctx, 18, 18, 398, 138);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffd94d";
  ctx.font = "900 27px Georgia, serif";
  ctx.fillText("🏮 Tidebound Vale", 38, 56);
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText("The Sunken Bell Route · open world", 38, 79);
  if (quest.finished) {
    ctx.fillStyle = "#9fe8b0"; ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillText("🔔 The Sunken Bell has rung!", 38, 112);
    ctx.fillStyle = "#ffffff"; ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText("Free roam: find the last tide lanterns.", 38, 136);
  } else {
    ctx.fillStyle = "#ffffff"; ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillText(`⭐ ${q.title}`, 38, 110);
    ctx.fillStyle = "#d8ecf4"; ctx.font = "600 15.5px system-ui, sans-serif";
    const dist = Math.round(Math.hypot(q.marker.x - player.x, q.marker.y - player.y) / 10);
    ctx.fillText(`${q.objective}  ·  ${dist} m`, 38, 136);
  }

  // Compass
  const cw = 340, cx = view.w / 2 - cw / 2;
  panel(ctx, cx, 18, cw, 40, "rgba(18,32,40,0.72)");
  ctx.font = "800 17px system-ui, sans-serif"; ctx.textAlign = "center";
  const dirs = [["W", -1], ["NW", -0.5], ["N", 0], ["NE", 0.5], ["E", 1]];
  for (const [label, off] of dirs) {
    ctx.fillStyle = label === "N" ? "#ffd94d" : "#ffffff";
    ctx.fillText(label, view.w / 2 + off * 130, 45);
  }
  if (!quest.finished) {
    const ang = Math.atan2(q.marker.y - player.y, q.marker.x - player.x);
    const rel = clamp(Math.sin(ang) * 1.4, -1, 1);
    ctx.fillStyle = "#ffd94d";
    ctx.font = "19px system-ui, sans-serif";
    ctx.fillText("◆", view.w / 2 + rel * 145, 45);
  }

  // Inventory + stamina, bottom-left
  panel(ctx, 18, view.h - 118, 372, 100);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff"; ctx.font = "700 16px system-ui, sans-serif";
  const lanterns = game.tideLanterns.filter((l) => l.taken).length;
  ctx.fillText(`${game.hasLantern ? "🏮 Storm Lantern" : "🏮 —"}    🌿 Resin ${quest.resin}/3`, 38, view.h - 84);
  ctx.fillText(`🩵 Tide lanterns ${lanterns}/12    📍 ${game.discovered.size}/9 landmarks`, 38, view.h - 58);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  roundRect(ctx, 38, view.h - 44, 332, 13, 7); ctx.fill();
  ctx.fillStyle = player.stamina > 0.25 ? "#7ee89a" : "#ff9a5e";
  roundRect(ctx, 38, view.h - 44, 332 * clamp(player.stamina, 0, 1), 13, 7); ctx.fill();
  ctx.fillStyle = "#12202a"; ctx.font = "800 11px system-ui, sans-serif";
  ctx.fillText(player.riding ? "WIND-CART" : "STAMINA · SHIFT TO SPRINT", 46, view.h - 33);

  // Controls pill, bottom-centre
  const label = player.riding
    ? "WASD drive cart · E hop off · M map · click set waypoint · wheel zoom"
    : "WASD walk · Shift sprint · E talk / ride cart · M map · click waypoint";
  ctx.font = "700 16px system-ui, sans-serif";
  const tw = ctx.measureText(label).width + 44;
  panel(ctx, view.w / 2 - tw / 2, view.h - 58, tw, 42, "rgba(18,32,40,0.78)");
  ctx.fillStyle = "#fff6e3"; ctx.textAlign = "center";
  ctx.fillText(label, view.w / 2, view.h - 31);

  // Interact prompt
  if (game.prompt) {
    ctx.font = "800 20px system-ui, sans-serif";
    const pw = ctx.measureText(game.prompt).width + 52;
    panel(ctx, view.w / 2 - pw / 2, view.h - 128, pw, 48, "rgba(122,74,8,0.92)");
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.fillText(game.prompt, view.w / 2, view.h - 97);
  }

  // Toast (discovery / quest complete)
  if (game.toast && game.t < game.toast.until) {
    ctx.font = "900 27px Georgia, serif";
    const tw2 = ctx.measureText(game.toast.text).width + 70;
    panel(ctx, view.w / 2 - tw2 / 2, 164, tw2, 60, "rgba(24,54,40,0.92)");
    ctx.fillStyle = "#ffe98a"; ctx.textAlign = "center";
    ctx.fillText(game.toast.text, view.w / 2, 204);
  }

  // Dialogue box
  if (game.dialogue) {
    const dw = Math.min(760, view.w - 80);
    panel(ctx, view.w / 2 - dw / 2, view.h - 232, dw, 92, "rgba(246,232,196,0.96)");
    ctx.textAlign = "left";
    ctx.fillStyle = "#7a3a1e"; ctx.font = "900 19px system-ui, sans-serif";
    ctx.fillText(game.dialogue.name, view.w / 2 - dw / 2 + 28, view.h - 198);
    ctx.fillStyle = "#33414e"; ctx.font = "600 18px system-ui, sans-serif";
    game.dialogue.lines.forEach((line, i) => {
      ctx.fillText(line, view.w / 2 - dw / 2 + 28, view.h - 170 + i * 26);
    });
  }
}

export function drawFullMap(ctx, game, view) {
  ctx.fillStyle = "rgba(10,22,30,0.62)";
  ctx.fillRect(0, 0, view.w, view.h);
  let mh = Math.min(view.h - 36, 900);
  let mw = (mh - 140) * (WORLD.w / WORLD.h) + 68;
  if (mw > view.w - 60) { mw = view.w - 60; mh = (mw - 68) * (WORLD.h / WORLD.w) + 140; }
  const x = view.w / 2 - mw / 2, y = view.h / 2 - mh / 2;
  panel(ctx, x, y, mw, mh, "rgba(246,232,196,0.98)");
  ctx.fillStyle = "#4a3220"; ctx.textAlign = "center";
  ctx.font = "900 34px Georgia, serif";
  ctx.fillText("✦  Tidebound Vale — The Sunken Bell Route", view.w / 2, y + 48);
  const ix = x + 34, iy = y + 66, iw = mw - 68, ih = mh - 140;
  ctx.save();
  roundRect(ctx, ix, iy, iw, ih, 14); ctx.clip();
  ctx.fillStyle = "#a8c95e"; ctx.fillRect(ix, iy, iw, ih);
  const sx = (wx) => ix + (wx / WORLD.w) * iw;
  const sy = (wy) => iy + (wy / WORLD.h) * ih;
  for (const b of BIOMES) {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(sx(b.x), sy(b.y), (b.r / WORLD.w) * iw * 0.8, (b.r / WORLD.h) * ih * 0.8, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = "#fff3dc"; ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
  ctx.stroke();
  ctx.strokeStyle = "#c94f38"; ctx.lineWidth = 3.5; ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
  ctx.stroke(); ctx.setLineDash([]);
  for (const l of game.tideLanterns) {
    if (l.taken) continue;
    ctx.fillStyle = "rgba(90,190,235,0.95)";
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 5, 0, TAU); ctx.fill();
  }
  for (const lm of LANDMARKS) {
    ctx.font = "26px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(lm.icon, sx(lm.x), sy(lm.y) - 8);
    ctx.font = "800 16.5px system-ui, sans-serif";
    const label = lm.name + (game.discovered.has(lm.id) ? " ✓" : "");
    const w = ctx.measureText(label).width + 16;
    const lx = clamp(sx(lm.x), ix + w / 2 + 6, ix + iw - w / 2 - 6);
    ctx.fillStyle = "rgba(255,250,235,0.92)";
    roundRect(ctx, lx - w / 2, sy(lm.y) + 8, w, 24, 12); ctx.fill();
    ctx.fillStyle = "#4a3220";
    ctx.fillText(label, lx, sy(lm.y) + 21);
  }
  if (!game.quest.finished) {
    const q = currentQuest(game.quest);
    ctx.font = "34px system-ui, sans-serif";
    ctx.fillText("⭐", sx(q.marker.x), sy(q.marker.y) - 26);
  }
  ctx.fillStyle = "#8a5a30";
  ctx.fillRect(sx(game.cart.x) - 7, sy(game.cart.y) - 5, 14, 10);
  ctx.save();
  ctx.translate(sx(game.player.x), sy(game.player.y));
  ctx.rotate(Math.atan2(game.player.faceY, game.player.faceX));
  ctx.fillStyle = "#e0483c";
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-11, -10); ctx.lineTo(-11, 10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = "rgba(122,84,48,0.7)"; ctx.lineWidth = 3;
  roundRect(ctx, ix, iy, iw, ih, 14); ctx.stroke();
  ctx.fillStyle = "#4a3220"; ctx.textAlign = "center";
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillText("★ quest   ▲ you   ■ wind-cart   ♥ tide lanterns   - - gold lantern route   ·   M / Esc to close",
    view.w / 2, y + mh - 30);
}

export function drawTitleCard(ctx, game, view) {
  // A slim story ribbon under the compass on the cover shot / first seconds.
  if (game.t > 9 || game.shot || game.dialogue || game.mapOpen) return;
  const text = "Cross the vale on foot or by wind-cart — light the shrine, ring the Sunken Bell.";
  ctx.font = "700 19px Georgia, serif";
  const w = ctx.measureText(text).width + 56;
  panel(ctx, view.w / 2 - w / 2, view.h - 176, w, 46, "rgba(24,38,46,0.8)");
  ctx.fillStyle = "#ffe9b8"; ctx.textAlign = "center";
  ctx.fillText(text, view.w / 2, view.h - 146);
}
