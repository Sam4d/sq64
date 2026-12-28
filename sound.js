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
    // A short rim click over a lower wooden knock. Filter the noise
    // with sample-rate independent coefficients for 44.1 and 48 kHz.
    low += (1 - Math.exp(-21700 / rate)) * (white - low);
    prev += (1 - Math.exp(-5900 / rate)) * (low - prev);
    const contact =
      (low - prev) *
      grain *
      (0.87 * Math.exp(-415 * t) + 0.21 * Math.exp(-96 * t));
    const shell =
      0.29 * Math.sin(phase) * Math.exp(-77 * t) +
      0.25 * Math.sin(phase * 1.66 + 0.3) * Math.exp(-99 * t) +
      0.17 * Math.sin(phase * 3.31) * Math.exp(-137 * t) +
      0.09 * Math.sin(phase * 5.13) * Math.exp(-250 * t);
    const board =
      (0.21 * Math.sin(2 * Math.PI * 208 * t) +
        0.1 * Math.sin(2 * Math.PI * 321 * t)) *
      Math.exp(-52 * t);
    out[i] =
      0.85 *
      Math.tanh((contact + shell + board) * weight) *
      Math.min(1, t * 5200);
  }
  samples.set(name, buffer);
}
export function unlock() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext({ latencyHint: "interactive" });
    impact("tap", 438, 1.3, 1.5);
    impact("reply", 397, 1.32, 1.56);
    impact("clack", 715, 1.35, 2.2);
    impact("drop", 313, 1.5, 1.72);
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
    hit("drop", 0.043);
  } else if (m.isKingsideCastle() || m.isQueensideCastle()) {
    hit("tap");
    hit("reply", 0.112);
  } else hit(own ? "tap" : "reply");
  if (/[+#]$/.test(m.san) || m.promotion) hit("check", 0.087, 0.7);
}
export function soundResult(type) {
  hit(type === "Defeat" ? "drop" : "tap", 0.08);
  hit(type === "Victory" ? "check" : type === "Draw" ? "tap" : "drop", 0.19);
}

export function previewSounds() {
  unlock();
  hit("tap");
  hit("reply", 0.34);
  hit("clack", 0.71, 0.8);
  hit("drop", 0.753);
}
