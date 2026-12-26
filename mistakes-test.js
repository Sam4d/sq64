import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.on("pageerror", (e) => console.log(e.message.slice(0, 160)));
  await p.goto(process.env.URL);
  await p.waitForSelector(".piece");
  const moves = ["e2e4", "e7e5", "g1f3", "f7f6"];
  await p.evaluate(
    (moves) =>
      new Promise((resolve, reject) => {
        const db = indexedDB.open("sq64", 1);
        db.onsuccess = () => {
          const tx = db.result.transaction("games", "readwrite");
          tx.objectStore("games").put({
            id: Date.now(),
            base: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
            moves,
            side: "b",
            opponent: "Test cat",
            engine: "Maia",
            elo: 1200,
            stored: true,
            tab: "Play",
            outcome: "",
            rows: [],
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject();
        };
      }),
    moves,
  );
  await p.getByRole("button", { name: "Games", exact: true }).tap();
  await p.locator(".saved button").first().tap();
  await p.waitForSelector(".graph button:nth-child(4)");
  await p.waitForFunction(async () => {
    const g = await new Promise((resolve) => {
      const db = indexedDB.open("sq64", 1);
      db.onsuccess = () => {
        const a = db.result.transaction("games").objectStore("games").getAll();
        a.onsuccess = () => resolve(a.result[0]);
      };
    });
    return (
      g?.rows?.length === 4 &&
      g.rows[3].label !== "Book" &&
      g.rows[3].loss > 0.075
    );
  });
  await p.getByRole("button", { name: "Puzzles", exact: true }).tap();
  await p.waitForSelector(".puzzleLevel");
  await p.getByLabel("Puzzle theme").selectOption("My mistakes");
  await p.getByText("Game review · Unrated").waitFor();
  await p.getByText("Hint", { exact: true }).tap();
  await p.getByText("Show move", { exact: true }).tap();
  const best = (await p.locator(".arrow.route").getAttribute("aria-label"))
    .split(" ")
    .at(-1);
  for (const sq of [best.slice(0, 2), best.slice(2, 4)])
    await p.locator('.square[aria-label^="' + sq + '"]').tap();
  await p.getByText("Completed with help").waitFor();
  assert.equal(await p.evaluate(() => localStorage.rating), "1000");
  console.log(
    "Damiano graded as an error, converted to a puzzle and solved",
    best,
  );
} finally {
  await browser.close();
}
