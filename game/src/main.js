// Tidebound Vale — game loop and systems: walking, sprinting, swimming,
// driving the wind-cart, talking to the vale's people, discovering landmarks,
// collecting tide lanterns and following the Sunken Bell quest route.

import { WORLD, LANDMARKS, NPCS, TIDE_LANTERNS, GLOW_RESIN, scatterWorld, biomeAt, clamp } from "./world.js";
import { QUESTS, questState, currentQuest } from "./quests.js";
import { createInput } from "./input.js";
import { sfx, ensureAudio, toggleMute } from "./audio.js";
import { prerenderTerrain, drawWorld, drawHUD, drawMinimap, drawFullMap, drawTitleCard } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const shot = params.get("shot");

const game = {
  t: 0,
  shot,
  terrain: prerenderTerrain(),
  scatter: scatterWorld(seed),
  cam: { x: 620, y: 1980, zoom: 0.82 },
  player: {
    x: 620, y: 2035, dir: 1, faceX: 1, faceY: 0, walkPhase: 0, moving: false,
    riding: false, swimming: false, stamina: 1, distance: 0,
  },
  cart: { x: 735, y: 2085, angle: -0.35, speed: 0 },
  quest: questState(),
  hasLantern: false,
  sailMended: false,
  shrineLit: false,
  discovered: new Set(["port"]),
  tideLanterns: TIDE_LANTERNS.map((l) => ({ ...l })),
  resin: GLOW_RESIN.map((r) => ({ ...r })),
  particles: [],
  toast: null,
  dialogue: null,
  prompt: null,
  waypoint: null,
  mapOpen: false,
  paused: false,
  stepTimer: 0,
};

function toast(text, seconds = 3.2) {
  game.toast = { text, until: game.t + seconds };
  statusEl.textContent = text;
}

function burst(x, y, color, n = 26, power = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * power;
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      r: 2.5 + Math.random() * 4, life: 1, color,
    });
  }
}

function fireworks(x, y) {
  const colors = ["#ffd94d", "#ff8fb0", "#7ee89a", "#8fd8e8", "#f2a03c"];
  colors.forEach((c, i) => {
    setTimeout(() => burst(x + (i - 2) * 150, y - 240 - (i % 3) * 70, c, 44, 280), i * 260);
  });
}

function advanceQuest(line) {
  const done = currentQuest(game.quest);
  game.quest.step += 1;
  sfx.quest();
  if (game.quest.step >= QUESTS.length) {
    game.quest.finished = true;
    toast("🔔 The Sunken Bell rings — the vale answers!", 6);
    fireworks(3080, 1080);
    sfx.bell();
  } else {
    toast(`✓ ${done.title} — ${done.reward}`, 3.6);
  }
  if (line) game.dialogue = { name: "✦ The route", lines: [line], until: game.t + 4.5 };
}

function nearestNpc() {
  let best = null, bd = 120;
  for (const npc of NPCS) {
    const d = Math.hypot(npc.x - game.player.x, npc.y - game.player.y);
    if (d < bd) { bd = d; best = npc; }
  }
  return best;
}

function interact() {
  const { player, quest } = game;
  ensureAudio();
  const npc = nearestNpc();
  const q = currentQuest(quest);

  // Quest interactions first, then plain conversation, then the cart.
  if (!quest.finished && q.id === "lantern" && npc?.id === "mira") {
    game.hasLantern = true;
    game.dialogue = { name: npc.name, lines: npc.lines, until: game.t + 6 };
    sfx.talk();
    advanceQuest(q.doneLine);
    return;
  }
  if (!quest.finished && q.id === "lake" && npc?.id === "juno") {
    game.dialogue = { name: npc.name, lines: npc.lines, until: game.t + 6 };
    sfx.talk();
    advanceQuest(q.doneLine);
    return;
  }
  if (!quest.finished && q.id === "sail" && npc?.id === "sef") {
    game.sailMended = true;
    game.dialogue = { name: npc.name, lines: npc.lines, until: game.t + 6 };
    sfx.talk();
    advanceQuest(q.doneLine);
    return;
  }
  if (!quest.finished && q.id === "shrine" &&
      Math.hypot(player.x - 2720, player.y - 400) < 190) {
    game.shrineLit = true;
    burst(2720, 350, "#ffd94d", 40, 220);
    sfx.shrine();
    advanceQuest(q.doneLine);
    return;
  }
  if (!quest.finished && q.id === "bell" &&
      Math.hypot(player.x - 3080, player.y - 1180) < 230) {
    advanceQuest(q.doneLine);
    return;
  }
  if (npc && !player.riding) {
    game.dialogue = { name: npc.name, lines: npc.lines, until: game.t + 6 };
    sfx.talk();
    return;
  }
  // Mount / dismount the wind-cart
  if (player.riding) {
    player.riding = false;
    player.x = game.cart.x + Math.sin(game.cart.angle) * 70;
    player.y = game.cart.y + 56;
    game.cart.speed = 0;
    sfx.mount();
    toast("On foot again. The cart waits where you left it.", 2.4);
  } else if (Math.hypot(player.x - game.cart.x, player.y - game.cart.y) < 130) {
    player.riding = true;
    sfx.mount();
    toast(game.sailMended ? "Wind-cart away — amber sail flying!" : "Wind-cart away! (Sef can mend this sail.)", 2.6);
  }
}

function updatePrompt() {
  const { player, quest } = game;
  const q = currentQuest(quest);
  const npc = nearestNpc();
  game.prompt = null;
  if (!quest.finished && q.id === "shrine" && Math.hypot(player.x - 2720, player.y - 400) < 190) {
    game.prompt = "E — Light the Frostpeak Shrine 🔥";
  } else if (!quest.finished && q.id === "bell" && Math.hypot(player.x - 3080, player.y - 1180) < 230) {
    game.prompt = "E — Ring the Sunken Bell 🔔";
  } else if (npc && !player.riding) {
    game.prompt = `E — Talk to ${npc.name}`;
  } else if (player.riding) {
    game.prompt = "E — Hop off the wind-cart";
  } else if (Math.hypot(player.x - game.cart.x, player.y - game.cart.y) < 130) {
    game.prompt = "E — Ride the wind-cart ⛵";
  }
}

function collect() {
  const { player, quest } = game;
  if (game.waypoint && Math.hypot(game.waypoint.x - player.x, game.waypoint.y - player.y) < 56) {
    burst(game.waypoint.x, game.waypoint.y, "#ffd94d", 20, 150);
    game.waypoint = null;
    sfx.pickup();
    toast("✦ Waypoint reached — click the world to set another", 2.6);
  }
  for (const l of game.tideLanterns) {
    if (!l.taken && Math.hypot(l.x - player.x, l.y - player.y) < 62) {
      l.taken = true;
      burst(l.x, l.y - 26, "#8fd8e8", 24, 160);
      sfx.pickup();
      const n = game.tideLanterns.filter((x) => x.taken).length;
      toast(`🩵 Tide lantern ${n}/12 found`, 2.6);
    }
  }
  for (const r of game.resin) {
    if (!r.taken && Math.hypot(r.x - player.x, r.y - player.y) < 62) {
      r.taken = true;
      burst(r.x, r.y - 16, "#7ee89a", 24, 160);
      sfx.pickup();
      if (!quest.finished && currentQuest(quest).id === "resin") {
        quest.resin += 1;
        if (quest.resin >= 3) advanceQuest(currentQuest(quest).doneLine);
        else toast(`🌿 Glow Resin ${quest.resin}/3`, 2.6);
      } else {
        toast("🌿 Glow Resin — the lantern drinks it in", 2.6);
      }
    }
  }
  for (const lm of LANDMARKS) {
    if (!game.discovered.has(lm.id) && Math.hypot(lm.x - player.x, lm.y - player.y) < 300) {
      game.discovered.add(lm.id);
      sfx.discover();
      toast(`${lm.icon} Discovered: ${lm.name}`, 3.4);
      game.dialogue = { name: lm.name, lines: [lm.blurb], until: game.t + 4.5 };
    }
  }
}

function movePlayer(dt) {
  const { player, cart } = game;
  const axis = input.axis();
  player.moving = axis.moving;

  if (player.riding) {
    const topSpeed = game.sailMended ? 560 : 400;
    const target = axis.moving ? topSpeed : 0;
    cart.speed += clamp(target - cart.speed, -520 * dt, 380 * dt);
    if (axis.moving) {
      const want = Math.atan2(axis.y, axis.x);
      let diff = want - cart.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cart.angle += clamp(diff, -2.6 * dt, 2.6 * dt);
      player.faceX = Math.cos(cart.angle);
      player.faceY = Math.sin(cart.angle);
      player.dir = player.faceX >= 0 ? 1 : -1;
    }
    const biome = biomeAt(cart.x, cart.y);
    const drag = biome === "lake" || biome === "sea" ? 0.25 : biome === "desert" ? 0.82 : 1;
    cart.x = clamp(cart.x + Math.cos(cart.angle) * cart.speed * drag * dt, 70, WORLD.w - 70);
    cart.y = clamp(cart.y + Math.sin(cart.angle) * cart.speed * drag * dt, 70, WORLD.h - 70);
    player.x = cart.x; player.y = cart.y;
    player.distance += Math.abs(cart.speed) * dt;
    player.stamina = clamp(player.stamina + dt * 0.25, 0, 1);
    if (Math.abs(cart.speed) > 240 && Math.random() < 0.5) {
      game.particles.push({
        x: cart.x - Math.cos(cart.angle) * 60, y: cart.y + 18,
        vx: -Math.cos(cart.angle) * 60, vy: -30, r: 4, life: 0.7, color: "rgba(238,220,170,0.9)",
      });
    }
    return;
  }

  const biome = biomeAt(player.x, player.y);
  player.swimming = biome === "lake" || biome === "sea";
  const sprint = input.sprinting() && player.stamina > 0.02 && axis.moving;
  let speed = player.swimming ? 150 : sprint ? 385 : 248;
  if (biome === "snow") speed *= 0.82;
  if (biome === "desert") speed *= 0.9;
  if (axis.moving) {
    player.x = clamp(player.x + axis.x * speed * dt, 50, WORLD.w - 50);
    player.y = clamp(player.y + axis.y * speed * dt, 50, WORLD.h - 50);
    player.faceX = axis.x; player.faceY = axis.y;
    if (axis.x !== 0) player.dir = axis.x > 0 ? 1 : -1;
    player.walkPhase += dt * (sprint ? 13 : 9.5);
    player.distance += speed * dt;
    game.stepTimer -= dt;
    if (game.stepTimer <= 0) {
      game.stepTimer = sprint ? 0.24 : 0.34;
      if (player.swimming) sfx.splash(); else sfx.step();
    }
  }
  player.stamina = clamp(player.stamina + (sprint ? -dt * 0.32 : dt * 0.22), 0, 1);
}

function updateCamera(dt, view) {
  const { cam, player } = game;
  const lookX = player.x + player.faceX * (player.riding ? 150 : 60);
  const lookY = player.y + player.faceY * (player.riding ? 110 : 40) - 30;
  const k = 1 - Math.exp(-dt * 4.2);
  cam.x += (lookX - cam.x) * k;
  cam.y += (lookY - cam.y) * k;
  const halfW = view.w / cam.zoom / 2, halfH = view.h / cam.zoom / 2;
  cam.x = clamp(cam.x, Math.min(halfW, WORLD.w / 2), Math.max(WORLD.w - halfW, WORLD.w / 2));
  cam.y = clamp(cam.y, Math.min(halfH, WORLD.h / 2), Math.max(WORLD.h - halfH, WORLD.h / 2));
  if (input.mouse.wheel) cam.zoom = clamp(cam.zoom * (input.mouse.wheel > 0 ? 0.9 : 1.11), 0.5, 1.45);
}

// Screenshot staging: ?shot=cover|map|ride|bell places the courier in a real
// moment of the game (same code, same world) so screenshots show it honestly.
function stageShot() {
  const { player, cart, quest } = game;
  game.t = 4;
  if (shot === "cover") {
    player.x = 660; player.y = 2080; player.dir = 1; player.faceX = 1;
    cart.x = 770; cart.y = 2105; cart.angle = -0.3;
    game.hasLantern = true;
    quest.step = 1;
    game.discovered = new Set(["port", "lighthouse"]);
    game.cam = { x: 600, y: 2010, zoom: 0.78 };
    game.dialogue = { name: "Mira the Chandler", lines: NPCS[0].lines, until: 999 };
    toast("⚓ Port Saffron — the lantern route begins", 999);
  } else if (shot === "map") {
    player.x = 1760; player.y = 1120; player.faceX = 0.7; player.faceY = 0.7;
    cart.x = 1690; cart.y = 1180; cart.angle = 0.6;
    game.hasLantern = true;
    quest.step = 2; quest.resin = 3;
    game.discovered = new Set(["port", "lighthouse", "pinewood", "terraces", "kiln"]);
    game.tideLanterns[0].taken = game.tideLanterns[1].taken = game.tideLanterns[3].taken = true;
    game.mapOpen = true;
    game.cam = { x: 1760, y: 1080, zoom: 0.8 };
  } else if (shot === "ride") {
    player.riding = true;
    cart.x = 2305; cart.y = 1935; cart.angle = 0.05; cart.speed = 520;
    player.x = cart.x; player.y = cart.y; player.faceX = 1; player.faceY = 0.12;
    game.hasLantern = true; game.sailMended = true;
    quest.step = 4; quest.resin = 3;
    game.discovered = new Set(["port", "lighthouse", "pinewood", "terraces", "lake", "dunes"]);
    game.tideLanterns.forEach((l, i) => { if (i < 5) l.taken = true; });
    game.cam = { x: 2420, y: 1905, zoom: 0.8 };
    toast("🐪 Amber Dunes — amber sail flying, Frostpeak ahead", 999);
  } else if (shot === "bell") {
    player.x = 3010; player.y = 1265; player.dir = 1; player.faceX = 1;
    cart.x = 2905; cart.y = 1360; cart.angle = -0.7;
    game.hasLantern = true; game.sailMended = true; game.shrineLit = true;
    quest.step = QUESTS.length; quest.finished = true; quest.resin = 3;
    game.discovered = new Set(LANDMARKS.map((l) => l.id));
    game.tideLanterns.forEach((l, i) => { if (i < 9) l.taken = true; });
    game.cam = { x: 3030, y: 1255, zoom: 0.78 };
    toast("🔔 The Sunken Bell rings — the vale answers!", 999);
    const colors = ["#ffd94d", "#ff8fb0", "#7ee89a", "#8fd8e8"];
    colors.forEach((c, i) => burst(3080 + (i - 1.5) * 190, 880 - (i % 2) * 90, c, 40, 240));
    game.dialogue = { name: "✦ The Sunken Bell Route", lines: ["Harbour to shrine to ruins — the whole vale, crossed.", "Free roam: 3 tide lanterns still hide out there."], until: 999 };
  }
}

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  return { w: innerWidth, h: innerHeight, dpr };
}

let view = resize();
addEventListener("resize", () => { view = resize(); });
if (shot) { stageShot(); updatePrompt(); }
else toast("⚓ Port Saffron — talk to Mira, then follow the gold route", 5);

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (input.takePressed("m") || (game.mapOpen && input.takePressed("escape"))) game.mapOpen = !game.mapOpen;
  if (input.takePressed("p")) game.paused = !game.paused;
  if (input.takePressed("r")) location.reload();
  if (input.takePressed("n")) toast(toggleMute() ? "🔇 Sound off" : "🔊 Sound on", 1.6);
  if (input.takePressed("e") && !game.mapOpen) interact();

  if (input.mouse.clicked && !game.mapOpen) {
    ensureAudio();
    const wx = game.cam.x + (input.mouse.x - view.w / 2) / game.cam.zoom;
    const wy = game.cam.y + (input.mouse.y - view.h / 2) / game.cam.zoom;
    game.waypoint = { x: clamp(wx, 50, WORLD.w - 50), y: clamp(wy, 50, WORLD.h - 50) };
    burst(game.waypoint.x, game.waypoint.y, "#ffffff", 12, 110);
  }

  if (!game.paused && !game.mapOpen && !shot) {
    game.t += dt;
    movePlayer(dt);
    collect();
    updatePrompt();
    for (const p of game.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 0.85;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
    if (game.dialogue && game.t > game.dialogue.until) game.dialogue = null;
    updateCamera(dt, view);
  } else if (shot) {
    game.t += dt * 0.35; // staged shots keep water, sails and fireworks alive
    for (const p of game.particles) {
      p.x += p.vx * dt * 0.4; p.y += p.vy * dt * 0.4; p.vy += 120 * dt; p.life -= dt * 0.25;
    }
    game.particles = game.particles.filter((p) => p.life > 0.25);
  }

  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  drawWorld(ctx, game, view);
  drawMinimap(ctx, game, view);
  drawHUD(ctx, game, view);
  drawTitleCard(ctx, game, view);
  if (game.mapOpen) drawFullMap(ctx, game, view);
  if (game.paused) {
    ctx.fillStyle = "rgba(10,22,30,0.55)"; ctx.fillRect(0, 0, view.w, view.h);
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.font = "900 52px Georgia, serif";
    ctx.fillText("⏸ Paused", view.w / 2, view.h / 2);
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillText("P to resume · M map · R restart · N sound", view.w / 2, view.h / 2 + 44);
  }

  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
