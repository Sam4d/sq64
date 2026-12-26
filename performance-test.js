import { chromium } from "playwright";
import { Chess } from "chess.js";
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
  const game = new Chess();
  const moves =
    "a3 e5 h3 d5 b4 Nf6 Bb2 Bd6 e3 O-O Nf3 Re8 Be2 c5 bxc5 Bxc5 O-O Nc6 d3 h6 Nbd2 a6"
      .split(" ")
      .map((m) => game.move(m).lan);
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
            side: "w",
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
  await p.getByText("Performance", { exact: true }).tap();
  await p.waitForFunction(
    (n) =>
      document.querySelectorAll(".graph button").length === n &&
      !document.querySelector(".summary").innerText.includes("Comparing moves"),
    moves.length,
    { timeout: 60000 },
  );
  const s = await p.locator(".summary").innerText();
  console.log(s.slice(0, 350));
  assert.match(s, /≈\d+/);
  assert(!s.includes("unavailable"));
} finally {
  await browser.close();
}
