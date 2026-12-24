// Procedural sound: no audio files, just WebAudio oscillators shaped into
// footsteps, cart wheels, pickups, shrine chimes and one very deep bell.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensureAudio()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  step: () => tone(90 + Math.random() * 40, 0.07, "triangle", 0.03),
  splash: () => tone(300, 0.18, "sine", 0.05, 140),
  pickup: () => { tone(880, 0.12, "sine", 0.1); tone(1318, 0.18, "sine", 0.08, null, 0.07); },
  talk: () => tone(520, 0.09, "triangle", 0.07, 640),
  quest: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.1, null, i * 0.09)),
  discover: () => { tone(784, 0.2, "sine", 0.09); tone(1174, 0.3, "sine", 0.07, null, 0.1); },
  mount: () => tone(220, 0.16, "square", 0.04, 330),
  shrine: () => [1046, 1318, 1568].forEach((f, i) => tone(f, 0.5, "sine", 0.08, null, i * 0.14)),
  bell: () => {
    tone(98, 2.6, "sine", 0.22);
    tone(147, 2.2, "sine", 0.14, null, 0.02);
    tone(196, 1.8, "sine", 0.1, null, 0.04);
    tone(392, 1.2, "sine", 0.05, null, 0.06);
  },
};
