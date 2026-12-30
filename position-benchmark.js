// Repeatable local CPU comparison. Excludes network, server startup and storage.
import { Chess } from "chess.js";
import { changeMatch } from "./online.js";
import { timeline } from "./analysis.js";
import assert from "node:assert/strict";
const game = new Chess();
const base = game.fen(),
  moves = [];
let seed = 236;
for (let i = 0; i < 96; i++) {
  const legal = game.moves({ verbose: true });
  seed = (seed * 16807) % 2147483647;
  const m = legal[seed % legal.length];
  game.move(m);
  moves.push(m.lan);
}
const measure = (fn, n = 25) => {
  const samples = [];
  for (let i = -4; i < n; i++) {
    const start = performance.now();
    fn(i);
    if (i >= 0) samples.push(performance.now() - start);
  }
  return samples
    .sort((a, b) => a - b)
    [Math.floor(samples.length / 2)].toFixed(2);
};
const legacy = () => {
  const g = new Chess();
  for (const m of moves) g.move(m);
  return g;
};
assert.equal(timeline(base, moves).at(-1).after, legacy().fen());
const room = {
  sender: "a",
  recipient: "b",
  state: "playing",
  revision: 95,
  moves: moves.slice(0, -1),
};
const next = (r) => changeMatch(r, "b", "move", moves.at(-1));
console.log("Median time for 96 plies in ms");
console.log("Previous notation replay", measure(legacy));
console.log(
  "Coordinate replay",
  measure(() => timeline(base, moves)),
);
console.log(
  "Fresh match validation",
  measure((i) => next({ ...room, id: String(i) })),
);
// Time only the 96th ply, after seeding the same instance with ply 95.
const samples = [];
for (let i = 0; i < 25; i++) {
  const id = "warm" + i;
  changeMatch(
    { ...room, id, moves: moves.slice(0, -2), revision: 94 },
    "a",
    "move",
    moves.at(-2),
  );
  const start = performance.now();
  const result = next({ ...room, id });
  samples.push(performance.now() - start);
  assert.deepEqual(result.moves, moves);
}
console.log(
  "Warm match validation",
  samples.sort((a, b) => a - b)[12].toFixed(2),
);
