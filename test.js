import { Chess } from "chess.js";
import { courses } from "./courses.js";
import fs from "node:fs";
for (let [title, , line, pre, fen] of courses) {
  let g = new Chess(fen);
  for (let m of [pre, line].filter(Boolean).join(" ").split(" "))
    g.move(m, { strict: true });
}
for (const [fen, moves] of JSON.parse(fs.readFileSync("public/puzzles.json"))) {
  let g = new Chess(fen);
  for (let m of moves.split(" ")) g.move(m);
}

import assert from "node:assert/strict";
import { grade, timeline, stats } from "./analysis.js";
const root = new Chess().fen();
const sequence = timeline(root, ["e2e4", "e7e5", "g1f3"]);
const changed = timeline(root, ["e2e4", "c7c5"], sequence);
assert.equal(changed[0], sequence[0]);
assert.equal(changed[1].san, "c5");
const assess = (cp, reply, best = "d2d4", opening) =>
  grade(
    sequence[0],
    { cp, pv: [best] },
    { cp: reply, pv: ["c7c5"] },
    opening,
    0,
  );
assert.equal(assess(0, 0, "e2e4").label, "Best");
assert.equal(assess(0, 0, "e2e4", ["B00", "Test opening"]).label, "Book");
assert.equal(assess(0, 600).label, "Blunder");
assert.equal(assess(240, 0).label, "Miss");
assert.equal(assess(0, 100).label, "Inaccuracy");
assert.equal(assess(0, 200).label, "Mistake");
assert.equal(assess(0, 50).label, "Good");
assert.equal(assess(0, 10).label, "Excellent");
assert.deepEqual(stats([]), ["—", "—"]);
assert.deepEqual(stats([assess(0, 0, "e2e4")]), ["100.0%", "—"]);
import {
  stockSettings,
  puzzleUpdate,
  estimate,
  temperature,
  novicePick,
} from "./strength.js";
assert.equal(stockSettings(200).native, 1320);
assert.equal(stockSettings(2400).native, 2400);
assert.equal(stockSettings(1400).lapse, 0);
assert(stockSettings(400).lapse > stockSettings(900).lapse);
assert(temperature(400) > temperature(2000));
assert.equal(puzzleUpdate(1200, 1200, true), 1215);
assert(puzzleUpdate(1200, 1600, true) > puzzleUpdate(1200, 800, true));
assert(puzzleUpdate(1200, 1600, false) > puzzleUpdate(1200, 800, false));
assert.equal(puzzleUpdate(200, 200, false), 200);
assert.equal(estimate(Array(8).fill([-1, -1, -1, -1, -1])), "—");
assert.equal(estimate(Array(5).fill([-5, -4, -3, -2, -1])), "—");
assert.equal(estimate(Array(10).fill([-5, -4, -3, -2, -1])), "≈2600");
assert(
  new Chess()
    .moves({ verbose: true })
    .some((m) => m.lan === novicePick(new Chess(), () => 0.5)),
);
