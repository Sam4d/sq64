// 0..63 identify the original square of each chessman, even after a
// promotion. Fixed slots keep the same DOM image when its square changes.
export const whiteSquares = Array.from(
  { length: 64 },
  (_, i) => "abcdefgh"[i % 8] + (8 - (i >> 3)),
);
export const blackSquares = whiteSquares.slice().reverse();
export const ordinal = Object.fromEntries(whiteSquares.map((s, i) => [s, i]));
export const transforms = whiteSquares.map(
  (_, i) => "translate3d(" + (i % 8) * 100 + "%," + (i >> 3) * 100 + "%,0)",
);
const vacant = 64;
function step(ids, m) {
  const from = ordinal[m.from],
    to = ordinal[m.to];
  ids[to] = ids[from];
  ids[from] = vacant;
  if (m.isEnPassant()) ids[(from & 56) + (to & 7)] = vacant;
  if (m.isKingsideCastle() || m.isQueensideCastle()) {
    const rook = (from & 56) + (to > from ? 7 : 0);
    ids[(from + to) >> 1] = ids[rook];
    ids[rook] = vacant;
  }
}
const startingIds = Uint8Array.from(whiteSquares, (_, i) => i);
export function layout(game, moves, previous) {
  const history = moves ?? game.history({ verbose: true });
  const n = history.length,
    last = history[n - 1];
  // A branch or a backwards jump falls back to walking just the move list.
  const extend =
    n > 0 && previous?.length === n - 1 && previous.last === history[n - 2];
  const ids = (extend ? previous.ids : startingIds).slice();
  for (let i = extend ? n - 1 : 0; i < n; i++) step(ids, history[i]);
  const slots = new Array(64);
  for (let i = 0; i < 64; i++) {
    const p = game.get(whiteSquares[i]);
    if (p) slots[ids[i]] = p.color + p.type;
  }
  return { ids, slots, last, length: n };
}
