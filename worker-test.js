import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.URL);
  const results = await page.evaluate(async () => {
    async function search(url) {
      return new Promise((resolve, reject) => {
        const w = new Worker(url);
        const timeout = setTimeout(() => {
          w.terminate();
          reject(Error("Search timeout"));
        }, 20000);
        let count = 0,
          lines = [];
        w.onerror = (e) => reject(Error(e.message));
        w.onmessage = ({ data }) => {
          if (data === "uciok") {
            w.postMessage("setoption name MultiPV value 3");
            w.postMessage("position startpos");
            w.postMessage("go depth 10");
            return;
          }
          if (typeof data === "string" && !/^(info |bestmove )/.test(data))
            return;
          count++;
          if (data.analysis || data.startsWith("bestmove ")) {
            clearTimeout(timeout);
            w.terminate();
            resolve({
              count,
              move: data.move ?? data.split(" ")[1],
              lines: data.analysis ?? lines,
            });
            return;
          }
          const hit = data.match(
            /^info depth (\d+).* multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/,
          );
          if (hit)
            lines[hit[2] - 1] = {
              depth: +hit[1],
              cp: +hit[4],
              score: (+hit[4] / 100).toFixed(2),
              moves: hit[5].trim().split(" "),
            };
        };
        w.postMessage("uci");
      });
    }
    return [
      await search("/stockfish-19-lite-single.js"),
      await search("/stockfish-worker.js#/stockfish-19-lite-single.wasm"),
    ];
  });
  const [raw, packed] = results;
  assert.equal(packed.count, 1);
  assert.equal(packed.move, raw.move);
  assert.equal(packed.lines.length, 3);
  assert.deepEqual(packed.lines, raw.lines);
  console.log(
    "Identical depth-10 best move and three variations. Search messages",
    raw.count,
    "→",
    packed.count,
  );
} finally {
  await browser.close();
}
