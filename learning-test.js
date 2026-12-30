import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const url = process.env.URL;
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage(),
    errors = [];
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 125));
  });
  page.setDefaultTimeout(6500);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().tap();
  const move = async (m) => {
    for (const s of [m.slice(0, 2), m.slice(2, 4)])
      await page.locator('.square[aria-label^="' + s + '"]').tap();
  };
  const shot = async (name) => {
    await page.screenshot({ path: "/tmp/" + name + ".png" });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  };
  const value = (key) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  await page.goto(url + "/#courses");
  await page.waitForSelector(".shelf");
  assert.equal(await page.locator(".board").count(), 0);
  await shot("catalog64");
  await click("First moves");
  await move("d2d4");
  await page.waitForSelector(".wrong");
  await page.waitForSelector(".wrong", { state: "hidden" });
  await click("All courses");
  await click("Drills");
  await page.getByText("Queen vs king").tap();
  await move("e1e5");
  await page.waitForFunction(
    () => !document.querySelector('[aria-label^="g7 black king"]'),
  );
  await click("All courses");
  await click("Repertoire");
  await page.getByText("Italian Game").tap();
  await move("e2e4");
  await page.waitForSelector('[data-square="e5"]');
  await click("Puzzles");
  await page.waitForSelector(".puzzleLevel");
  await shot("puz64");
  const rating = await value("rating");
  await click("Hint");
  const lower = await value("rating");
  assert(lower < rating);
  const [id] = await value("missed");
  const originalSchedule = (await value("schedule"))[id];
  const [fen, line] = JSON.parse(readFileSync("public/puzzles.json")).find(
    (row) => row[4] === id,
  );
  const game = new Chess(fen);
  const [first, best] = line.split(" ");
  game.move(first);
  const bad = game
    .moves({ verbose: true })
    .find((m) => m.lan !== best && !m.promotion && !m.san.endsWith("#"));
  await move(bad.lan);
  await page.waitForSelector(".wrong");
  assert.equal(await value("rating"), lower);
  await page.waitForSelector(".wrong", { state: "hidden" });
  if (!new Chess(bad.after).isGameOver())
    await page.getByText(/They can reply/).waitFor({ timeout: 12000 });
  await click("Next puzzle");
  await click("Hint");
  assert.equal((await value("missed")).length, 2);
  await page.getByText(/Retry missed puzzles/).tap();
  assert.equal((await value("missed")).at(-1), id);
  assert.deepEqual((await value("schedule"))[id], originalSchedule);
  await click("Coach");
  await page.getByText(/Analysis board/).tap();
  await move("e2e4");
  await move("e7e5");
  await page.keyboard.press("ArrowLeft");
  await move("c7c5");
  assert.equal(await page.locator(".moves button").last().innerText(), "c5");
  await click("Play");
  await click("Stockfish");
  await page.getByLabel("Time control").selectOption("5+3");
  await click("Start game");
  await move("e2e4");
  await page.waitForSelector(".moves button:nth-child(2)");
  assert((await value("live")).bank.w > 300);
  await page.reload();
  await page.waitForSelector(".moves button:nth-child(2)");
  await shot("resume64");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector(".moves button:nth-child(2)");
  await click("Navigation");
  await click("Puzzles");
  await click("Leave game");
  await page.waitForSelector(".puzzleLevel");
  assert.equal(errors.length, 0);
  console.log(
    "Catalogue, lessons, drills, repertoire, puzzle rating, branching, clocks, refresh and offline passed",
  );
} finally {
  await browser.close();
}
