import { chromium } from "playwright";
import assert from "node:assert/strict";
import { withinTolerance } from "./engine.js";
import { changeMatch } from "./online.js";
import { checkGame, fromPgn } from "./imports.js";
const pgn = (i) =>
  '[Event "Trial ' +
  i +
  '"]\n[White "Sam"]\n[Black "Saher"]\n[Date "2019.03.0' +
  i +
  '"]\n\n1. e4 e5 2. Nf3 *';
const game = checkGame(fromPgn(pgn(1), "saher", "PGN", 1));
assert.equal(game.playedAt, Date.UTC(2019, 2, 1));
assert.equal(game.side, "b");
assert.throws(() => checkGame({ ...game, moves: ["e2e5"] }));
assert(withinTolerance(50, -15));
assert(!withinTolerance(50, -14));
const match = {
  sender: "a",
  recipient: "b",
  state: "invited",
  moves: [],
  revision: 0,
};
assert.throws(() => changeMatch(match, "a", "accept"));
Object.assign(match, changeMatch(match, "b", "accept"));
assert.throws(() => changeMatch(match, "b", "move", "e2e4"));
assert.throws(() => changeMatch(match, "c", "resign"));
for (const [u, m] of [
  ["a", "f2f3"],
  ["b", "e7e5"],
  ["a", "g2g4"],
  ["b", "d8h4"],
])
  Object.assign(match, changeMatch(match, u, "move", m));
assert.equal(match.state, "Black wins by checkmate");
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(() =>
    Object.defineProperty(navigator.connection, "saveData", { value: true }),
  );
  await p.goto(process.env.URL);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const requests = await p.evaluate(async () => [
    ...(
      await Promise.all(
        (await caches.keys()).map(async (k) => (await caches.open(k)).keys()),
      )
    )
      .flat()
      .map((r) => r.url),
    ...performance.getEntriesByType("resource").map((r) => r.name),
  ]);
  assert.deepEqual(
    requests.filter((x) => /\.(wasm|onnx)$/.test(x)),
    [],
  );
  const tap = (name) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  await tap("Games");
  const files = () => p.getByText("PGN files and backups").tap();
  await files();
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "test.pgn",
      mimeType: "application/x-chess-pgn",
      buffer: Buffer.from([1, 2].map(pgn).join("\n\n")),
    });
  await p.waitForSelector(".gameRow:nth-last-child(2)");
  assert.match(await p.locator(".gameRow").first().innerText(), /2019/);
  await tap("Grade all");
  await p.getByText("Grading complete.").waitFor();
  const download = p.waitForEvent("download");
  await tap("Export games and progress");
  const path = await (await download).path();
  p.on("dialog", (d) => d.accept());
  await tap("Delete game");
  await p.waitForFunction(
    () => document.querySelectorAll(".gameRow").length === 1,
  );
  await Promise.all([
    p.waitForEvent("load"),
    p.locator('input[accept=".json"]').setInputFiles(path),
  ]);
  await p.waitForSelector(".gameRow:nth-last-child(2)");
  assert.deepEqual(errors, []);
  console.log(
    "Game rules, data saver, upload, dates, grading and restore passed",
  );
} finally {
  await b.close();
}
