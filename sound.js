// Short wood impacts. Inharmonic resonances decay independently of the attack.
let audio;
export function unlock() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
}
function knock(hz, volume, delay = 0) {
  if (!audio) return;
  const rate = audio.sampleRate,
    buf = audio.createBuffer(1, Math.floor(rate * 0.13), rate),
    out = buf.getChannelData(0);
  const w = Math.PI * 2 * hz * (0.98 + 0.04 * Math.random());
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    out[i] =
      volume *
      Math.min(1, t * 4500) *
      ((0.52 * Math.sin(w * t) + 0.24 * Math.sin(w * 2.68 * t)) *
        Math.exp(-75 * t) +
        0.36 * Math.sin(w * 4.32 * t) * Math.exp(-170 * t) +
        0.53 * (Math.random() * 2 - 1) * Math.exp(-320 * t));
  }
  const source = audio.createBufferSource();
  source.buffer = buf;
  source.connect(audio.destination);
  source.start(audio.currentTime + delay);
}
export function soundMove(m) {
  if (m.captured) {
    knock(754, 0.62);
    knock(291, 0.84, 0.042);
  } else if (m.isKingsideCastle() || m.isQueensideCastle()) {
    knock(380, 0.73);
    knock(473, 0.67, 0.095);
  } else knock(m.color === "w" ? 452 : 382, 0.72);
  if (m.san.endsWith("+") || m.promotion) knock(1050, 0.49, 0.11);
}
export function soundResult(type) {
  knock(type === "Defeat" ? 262 : 527, 0.75);
  knock(type === "Victory" ? 942 : type === "Draw" ? 527 : 191, 0.74, 0.13);
}
