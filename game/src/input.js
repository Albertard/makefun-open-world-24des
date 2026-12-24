// Keyboard + mouse input. Keys are tracked as a set; one-shot actions
// (interact, map, pause) are queued so a tap between frames is never lost.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false, wheel: 0 };

  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener("pointerdown", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true; mouse.clicked = true;
  });
  addEventListener("pointerup", () => { mouse.down = false; });
  canvas.addEventListener("wheel", (e) => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });

  return {
    keys, mouse,
    axis() {
      let x = 0, y = 0;
      if (keys.has("a") || keys.has("arrowleft")) x -= 1;
      if (keys.has("d") || keys.has("arrowright")) x += 1;
      if (keys.has("w") || keys.has("arrowup")) y -= 1;
      if (keys.has("s") || keys.has("arrowdown")) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, moving: x !== 0 || y !== 0 };
    },
    sprinting: () => keys.has("shift"),
    takePressed(k) { const hit = pressed.has(k); pressed.delete(k); return hit; },
    endFrame() { pressed.clear(); mouse.clicked = false; mouse.wheel = 0; },
  };
}
