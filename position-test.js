import { strict as assert } from "node:assert";
import { Chess } from "chess.js";
import { layout, ordinal, whiteSquares } from "./board-layout.js";
import { playUci } from "./coordinates.js";
import { changeMatch } from "./online.js";

// Rebuild from scratch on every ply as an independent check on incremental IDs.
function line(fen, uci) {
  const game = new Chess(fen),
    verbose = [];
  let old = layout(game, []);
  for (const code of uci.split(" ")) {
    const from = old.ids[ordinal[code.slice(0, 2)]];
    const m = playUci(game, code);
    verbose.push(m);
    const current = layout(game, verbose, old);
    assert.deepEqual(current, layout(game, verbose));
    assert.equal(current.ids[ordinal[m.to]], from);
    assert.equal(current.slots[from], m.color + (m.promotion || m.piece));
    const present = new Set();
    for (const s of whiteSquares) {
      const piece = game.get(s);
      if (!piece) continue;
      const id = current.ids[ordinal[s]];
      assert(id < 64 && !present.has(id));
      present.add(id);
      assert.equal(current.slots[id], piece.color + piece.type);
    }
    old = current;
  }
  return old;
}
const castles = line("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "e1g1 e8c8");
assert.equal(castles.ids[ordinal.f1], ordinal.h1);
assert.equal(castles.ids[ordinal.d8], ordinal.a8);
const ep = line(undefined, "e2e4 a7a5 e4e5 d7d5 e5d6");
assert.equal(ep.ids[ordinal.d5], 64);
line("1r5k/P7/8/8/8/8/8/7K w - - 0 1", "a7b8n");
const start = new Chess();
for (const m of ["e2e4q", "--", "e4", "e2e9", null, "e2e5", "a1a8"]) {
  assert.throws(() => playUci(start, m));
  assert.equal(start.fen(), new Chess().fen());
}
const room = {
  id: "game-A",
  sender: "one",
  recipient: "two",
  revision: 0,
  state: "playing",
  moves: [],
};
function advance(match, move) {
  return {
    ...match,
    ...changeMatch(match, match.moves.length % 2 ? "two" : "one", "move", move),
  };
}
// A lost write must not pollute a simultaneous or retried request.
advance(room, "e2e4");
const other = advance(room, "a2a3");
assert.throws(() => advance({ ...other, moves: ["d2d4"] }, "a7a4"));
advance(room, "e2e4");
assert.throws(() => advance({ ...other, moves: ["a2a3", "e7e6"] }, "e4e5"));
const knights = advance(advance(room, "g1f3"), "g8f6");
assert.throws(() => advance({ ...knights, moves: ["d2d4", "d7d5"] }, "f3g5"));
let current = room;
for (const m of "g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8".split(" "))
  current = advance(current, m);
assert.equal(current.state, "Draw");
console.log(
  "Coordinate validation, piece identity, castling, en passant, promotion, stale histories and repetition passed.",
);
