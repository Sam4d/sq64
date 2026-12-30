import { Chess } from "chess.js";
import { courses, order } from "./courses.js";
import fs from "node:fs";
assert.deepEqual(
  [...order].sort((a, b) => a - b),
  courses.map((_, i) => i),
);
assert.equal(new Set(courses.map(([title]) => title)).size, courses.length);
for (let [title, , line, pre, fen] of courses) {
  let g = new Chess(fen);
  assert.equal(line.split(" ").length % 2, 1, title);
  assert(
    !g.isAttacked(
      g.findPiece({ type: "k", color: g.turn() === "w" ? "b" : "w" })[0],
      g.turn(),
    ),
    title,
  );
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
import {
  timeout,
  nextClock,
  timeLeft,
  scheduleAttempt,
  reviewQueue,
} from "./rules.js";
assert.equal(nextClock(30, 1000, 3, 2500), 31.5);
assert.equal(nextClock(1, 1000, 3, 2000), 0);
assert.equal(timeLeft(0.5, 1000, 2000), 0);
assert.equal(timeout(new Chess("k7/8/8/8/8/8/R7/3K4 w - - 0 1"), "w"), "Draw");
assert.equal(
  timeout(new Chess("k7/8/8/8/8/8/R7/3K4 b - - 0 1"), "b"),
  "White wins on time",
);
assert.equal(timeout(new Chess("k7/8/8/8/8/8/N7/3K4 b - - 0 1"), "b"), "Draw");
assert.equal(assess(0, 600, "d2d4", ["A00", "Named"]).label, "Blunder");
assert.equal(puzzleUpdate(1200, 1200, false), 1185);
const missed = scheduleAttempt(null, false, 0);
assert.deepEqual(reviewQueue(["a", "b"], { a: missed }, 500), ["b"]);
assert.deepEqual(reviewQueue(["a"], { a: missed }, 86400000), ["a"]);
assert.equal(scheduleAttempt(missed, true, 0).due, 3 * 86400000);
import { replyDelay } from "./rules.js";
assert.equal(
  replyDelay(Infinity, () => 0),
  1000,
);
assert.equal(
  replyDelay(60, () => 0.5),
  1080,
);
assert.equal(replyDelay(5), 250);
assert.equal(replyDelay(0), 0);
assert.equal(
  replyDelay(60, () => 0.5, "Quick"),
  365,
);
assert.equal(
  replyDelay(60, () => 0.5, "Instant"),
  0,
);

// Give Saher positions where the named tactic really exists.
import { comment, explanation } from "./dialogue.js";
const fork = new Chess("3k3r/8/8/4N3/8/8/8/4K3 w - - 0 1");
assert.match(explanation(fork, "e5f7"), /king on d8 and the rook on h8.+fork/i);
assert.equal(fork.turn(), "w");
const rooks = new Chess("4k3/8/8/8/8/8/R6R/4K3 w - - 0 1");
assert.match(explanation(rooks, "a2b2"), /rooks protect each other/);
assert.match(explanation(new Chess(), "g1f3"), /off the back rank/);
const fools = new Chess();
for (const san of ["f3", "e5"]) fools.move(san);
const g4 = fools.move("g4");
const blunder = {
  label: "Blunder",
  best: "e2e4",
  bestSan: "e4",
  loss: 0.8,
  reply: "d8h4",
  note: "Mate in one.",
};
assert.match(comment(blunder, g4, 2), /mate with Qh4#.+e2–e4/);
assert.match(comment(blunder, g4, 2, false), /Mate in one/);
assert.match(explanation(fools, "d8h4"), /Checkmate/);
