import { storageKey, changed } from "./progress.js";
import { Chess } from "chess.js";
export const sides = { w: "White", b: "Black" };
export const opposite = (c) => (c === "w" ? "b" : "w");
export function timeout(game, loser) {
  const winner = opposite(loser);
  const pieces = game
    .board()
    .flat()
    .filter((p) => p && p.color === winner && p.type !== "k");
  return !pieces.length || game.isInsufficientMaterial()
    ? "Draw"
    : sides[winner] + " wins on time";
}
export function timeLeft(seconds, start, now = Date.now()) {
  return Math.max(0, seconds - Math.max(0, now - start) / 1000);
}
export function nextClock(seconds, start, increment, now = Date.now()) {
  const rest = timeLeft(seconds, start, now);
  return rest > 0 ? rest + increment : 0;
}
export function read(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(key)));
    if (
      value == null ||
      typeof value !== typeof fallback ||
      Array.isArray(value) !== Array.isArray(fallback)
    )
      return fallback;
    if (Array.isArray(value))
      return [...new Set(value.filter((v) => typeof v === "string"))];
    if (
      (key === "elo" && (value < 200 || value % 50)) ||
      (key === "rating" && value < 200)
    )
      return fallback;
    if (
      key === "pieceSet" &&
      !["flat", "pieces", "polar", "icy_sea"].includes(value)
    )
      return fallback;
    if (
      typeof value === "number" &&
      (!Number.isFinite(value) || value < 0 || value > 2800)
    )
      return fallback;
    return value;
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(storageKey(key));
    else localStorage.setItem(storageKey(key), JSON.stringify(value));
    changed(key);
  } catch {}
}
export function restore(tab) {
  try {
    const s = read("live", {});
    if (
      s.tab !== tab ||
      !["Play", "Coach"].includes(tab) ||
      !["w", "b"].includes(s.side) ||
      !Number.isFinite(s.id) ||
      !Number.isFinite(s.time) ||
      !Number.isFinite(s.inc) ||
      !Number.isFinite(s.stamp) ||
      !Number.isFinite(s.elo) ||
      !Array.isArray(s.timed)
    )
      return null;
    const g = new Chess(s.base);
    for (const m of s.moves) g.move(m);
    if (s.time) {
      const t = g.turn();
      if (!Number.isFinite(s.bank.w) || !Number.isFinite(s.bank.b)) return null;
      if (!s.paused || t === s.side) s.bank[t] = timeLeft(s.bank[t], s.stamp);
    }
    return s;
  } catch {
    return null;
  }
}
export function reviewQueue(missed, schedule, now = Date.now()) {
  return missed.filter((id) => (schedule[id]?.due ?? 0) <= now);
}
export function scheduleAttempt(old, correct, now = Date.now()) {
  const streak = correct ? (old?.streak || 0) + 1 : 0;
  return { streak, due: now + [1, 3, 7, 21][Math.min(3, streak)] * 86400000 };
}

// Target total reply time, including the engine search. Never reserve
// more than 1/20 of the bot's remaining clock for presentation.
export function replyDelay(
  seconds = Infinity,
  random = Math.random,
  pace = "Natural",
) {
  if (pace === "Instant") return 0;
  if (pace === "Quick")
    return Math.round(Math.min(320 + random() * 90, Math.max(0, seconds) * 50));
  return Math.round(Math.min(1000 + random() * 160, Math.max(0, seconds) * 50));
}
