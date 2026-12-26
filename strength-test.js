import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import assert from "node:assert/strict";
const puzzles = JSON.parse(readFileSync("public/puzzles.json"));
const sample = [800, 1200, 1600, 2000, 2400]
  .flatMap((level) =>
    puzzles.filter((p) => Math.abs(p[2] - level) < 100).slice(0, 6),
  )
  .map(([fen, moves]) => {
    const g = new Chess(fen),
      [first, answer] = moves.split(" ");
    g.move(first);
    return [g.fen(), answer];
  });
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.on("console", (m) => {
    if (["log", "error"].includes(m.type()))
      console.log(m.text().slice(0, 180));
  });
  await p.goto(process.env.URL);
  const scores = await p.evaluate(async (sample) => {
    const { playStock, human } = await import("/engine.js");
    const { Chess } = await import("/node_modules/chess.js/dist/esm/chess.js");
    const scores = [];
    for (const elo of [400, 1400, 2600]) {
      let hits = 0;
      for (const [fen, answer] of sample) {
        const move = await new Promise((resolve) =>
          playStock(new Chess(fen), 14, elo, resolve),
        );
        if (!move) throw Error("Engine unavailable");
        hits += Number(move === answer);
      }
      console.log(elo, hits, sample.length);
      scores.push(hits);
    }
    const [fen, move] = sample[0];
    const values = await human(new Chess(fen), null, 1200, move);
    console.log(JSON.stringify(values));
    return { scores, values };
  }, sample);
  assert.equal(scores.values?.length, 5);
  assert.ok(scores.values.every(Number.isFinite));
} finally {
  await browser.close();
}
