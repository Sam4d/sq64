// The supplied default theme. Keep one decoded buffer per clip and a fresh
// source per play, so short effects can overlap without restarting each other.
export const theme = {
  "move-check": "Check",
  "move-self": "Your move",
  "move-opponent": "Opponent move",
  capture: "Capture",
  castle: "Castling",
  promote: "Promotion",
  premove: "Premove",
  illegal: "Illegal move",
  "game-start": "Game start",
  "game-end": "Game end / mate",
  drawoffer: "Draw offer",
  tenseconds: "Ten seconds",
};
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
      for (const name of Object.keys(theme)) load(name);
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
  // Select one cue for the resulting position, including compound moves.
  if (m.san.endsWith("#")) return "game-end";
  if (m.san.endsWith("+")) return "move-check";
  if (m.promotion) return "promote";
  if (m.isKingsideCastle() || m.isQueensideCastle()) return "castle";
  if (m.captured) return "capture";
  return own ? "move-self" : "move-opponent";
}
export function soundMove(m, own = true) {
  cue(moveClip(m, own));
}
export async function previewSound(name) {
  unlock();
  if (!context || !Object.hasOwn(theme, name)) return;
  stopSounds();
  const version = generation;
  const clip = await load(name);
  if (clip && version === generation) schedule(clip, context.currentTime);
}
