// A felted wood hit has a brief noisy contact and a handful of damped modes.
// Pre-render the impulses once so playing a move only schedules buffers.
let audio;
const samples = new Map();
function impact(name, pitch, weight, grain) {
  const rate = audio.sampleRate,
    buffer = audio.createBuffer(1, Math.ceil(rate * 0.16), rate);
  const out = buffer.getChannelData(0);
  let low = 0,
    prev = 0,
    seed = 12357;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate,
      phase = 2 * Math.PI * pitch * t;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const white = seed / 2147483648 - 1;
    low += 0.24 * (white - low);
    const contact =
      (low * 0.85 + (white - prev) * 0.13) * grain * Math.exp(-235 * t);
    prev = white;
    const shell =
      0.25 * Math.sin(phase) * Math.exp(-63 * t) +
      0.23 * Math.sin(phase * 1.76) * Math.exp(-91 * t) +
      0.13 * Math.sin(phase * 3.58) * Math.exp(-123 * t) +
      0.07 * Math.sin(phase * 6.3) * Math.exp(-205 * t);
    const board = 0.19 * Math.sin(2 * Math.PI * 196 * t) * Math.exp(-44 * t);
    out[i] =
      Math.tanh((contact + shell + board) * weight) * Math.min(1, t * 7600);
  }
  samples.set(name, buffer);
}
export function unlock() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    impact("tap", 504, 1.18, 1.2);
    impact("reply", 458, 1.2, 1.25);
    impact("clack", 774, 1.25, 1.8);
    impact("drop", 355, 1.45, 1.42);
    impact("check", 934, 1.1, 0.88);
  }
  if (audio.state === "suspended") audio.resume();
}
function hit(name, delay = 0, volume = 1) {
  if (!audio) return;
  const source = audio.createBufferSource(),
    gain = audio.createGain();
  source.buffer = samples.get(name);
  gain.gain.value = volume;
  source.connect(gain).connect(audio.destination);
  source.start(audio.currentTime + delay);
}
export function soundMove(m, own = true) {
  if (m.captured) {
    hit("clack", 0, 0.8);
    hit("drop", 0.036);
  } else if (m.isKingsideCastle() || m.isQueensideCastle()) {
    hit("tap");
    hit("reply", 0.09);
  } else hit(own ? "tap" : "reply");
  if (m.san.endsWith("+") || m.promotion) hit("check", 0.087, 0.7);
}
export function soundResult(type) {
  hit(type === "Defeat" ? "drop" : "tap", 0.08);
  hit(type === "Victory" ? "check" : type === "Draw" ? "tap" : "drop", 0.19);
}
