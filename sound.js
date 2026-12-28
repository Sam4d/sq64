// The supplied default theme. Keep one decoded buffer per clip and a fresh
// source per play, so short effects can overlap without restarting each other.
const theme = [
  "move-self",
  "move-opponent",
  "capture",
  "move-check",
  "castle",
  "promote",
  "premove",
  "illegal",
  "game-start",
  "game-end",
  "drawoffer",
  "tenseconds",
];
let context,
  enabled = true,
  generation = 0;
const buffers = new Map(),
  playing = new Set();
export function enableSounds(value) {
  enabled = value;
  if (!enabled) stopSounds();
}
function stopSounds() {
  generation++;
  for (const source of playing) source.stop();
  playing.clear();
}
function load(name) {
  if (!buffers.has(name)) {
    const pending = fetch("/sounds/" + name + ".mp3")
      .then((response) => {
        if (!response.ok) throw Error();
        return response.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .catch(() => {
        buffers.delete(name);
        return null;
      });
    buffers.set(name, pending);
  }
  return buffers.get(name);
}
export function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!context) {
      context = new Audio({ latencyHint: "interactive" });
      for (const name of theme) load(name);
    }
    if (context.state !== "running") context.resume().catch(() => {});
  } catch {
    /* Sound may be unavailable in an embedded browser. */
  }
}
function schedule(buffer, when) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  playing.add(source);
  source.onended = () => {
    playing.delete(source);
    source.disconnect();
  };
  source.start(when);
}
export async function cue(name, delay = 0) {
  if (!enabled || !context) return;
  const version = generation,
    when = context.currentTime + delay;
  const buffer = await load(name);
  if (buffer && version === generation && context.currentTime - when < 1.5)
    schedule(buffer, Math.max(context.currentTime, when));
}
export function moveClip(m, own = true) {
  if (m.promotion) return "promote";
  if (/[+#]$/.test(m.san)) return "move-check";
  if (m.isKingsideCastle() || m.isQueensideCastle()) return "castle";
  if (m.captured) return "capture";
  return own ? "move-self" : "move-opponent";
}
export function soundMove(m, own = true) {
  cue(moveClip(m, own));
}
export async function previewSounds() {
  unlock();
  if (!context) return;
  stopSounds();
  const version = generation;
  const clips = await Promise.all(
    ["move-self", "move-opponent", "capture"].map(load),
  );
  if (version !== generation) return;
  let when = context.currentTime;
  for (const clip of clips)
    if (clip) {
      schedule(clip, when);
      when += clip.duration + 0.04;
    }
}
