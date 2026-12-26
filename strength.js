// UCI_Elo in the bundled Stockfish starts at 1320. Below this, mix
// the minimum setting with shallow, capture-biased beginner choices.
export function stockSettings(elo, limit = 14) {
  const beginner = Math.min(1, Math.max(0, (1320 - elo) / 1120));
  return {
    native: Math.max(1320, Math.min(3190, Math.round(elo))),
    depth: Math.min(limit, Math.round(4 + (10 * (elo - 200)) / 2600)),
    lapse: 0.99 * beginner ** 0.78,
  };
}
export function novicePick(game, random = Math.random) {
  const moves = game.moves({ verbose: true });
  const weights = moves.map(
    (m) =>
      1 +
      (m.captured ? 3 : 0) +
      (m.san.includes("+") ? 1 : 0) +
      (m.promotion === "q" ? 4 : 0),
  );
  let x = random() * weights.reduce((a, b) => a + b, 0);
  return moves.find((_, i) => (x -= weights[i]) <= 0)?.lan;
}
export function puzzleUpdate(rating, level, correct) {
  const expected = 1 / (1 + 10 ** ((level - rating) / 400));
  const delta = correct
    ? Math.max(1, Math.round(30 * (1 - expected)))
    : -Math.max(1, Math.round(30 * expected));
  return Math.min(2800, Math.max(200, rating + delta));
}
export function policy(logits, temperature = 1) {
  const peak = Math.max(...logits);
  const weights = logits.map((x) => Math.exp((x - peak) / temperature));
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => w / total);
}
export function temperature(elo) {
  return elo < 1100 ? 1 + (1100 - elo) / 2200 : 1 - (elo - 1100) / 5500;
}
export const bands = [400, 950, 1500, 2050, 2600];
// Relative likelihood of observed legal moves under each Maia rating.
// Ignore book/forced choices and avoid treating one surprising move as decisive.
export function estimate(samples) {
  if (samples.length < 6) return "—";
  const totals = bands.map((_, i) => samples.reduce((sum, s) => sum + s[i], 0));
  if (Math.max(...totals) - Math.min(...totals) < 0.55) return "—";
  const posterior = policy(totals);
  const avg = bands.reduce((a, v, i) => a + v * posterior[i], 0);
  return "≈" + Math.round(avg / 50) * 50;
}
