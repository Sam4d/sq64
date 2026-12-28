import { chromium } from "playwright";
import { Chess } from "chess.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(12000);
  const errors = [],
    packs = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.log(e.message);
  });
  page.on("request", (r) => {
    if (r.url().match(/puzzles(\/\d+)?\.json/))
      packs.push(new URL(r.url()).pathname);
  });
  const url = process.env.URL;
  await page.goto(
    url + "/?fen=" + encodeURIComponent(new Chess().fen()) + "#coach",
  );
  await page.locator(".continuation").nth(1).waitFor();
  await page.getByLabel("Engine lines", { exact: true }).selectOption("3");
  await page.locator(".continuation").nth(2).waitFor();
  assert.equal(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    true,
  );
  await page.screenshot({ path: "/tmp/study-mobile.png", fullPage: true });
  await page.locator(".scorePreview").first().tap();
  await page.locator(".arrow.route").waitFor();
  await page
    .locator(".continuation")
    .first()
    .locator("button:not(.scorePreview)")
    .nth(1)
    .tap();
  const history = page.locator(".moves button");
  assert.equal(await history.count(), 2);
  const before = await history.allTextContents();
  await page.getByRole("button", { name: "Previous move" }).tap();
  await page.locator(".continuation").nth(1).waitFor();
  const alt = page.locator(".continuation button:not(.scorePreview)");
  for (const m of await alt.all()) {
    if ((await m.innerText()) !== before[1]) {
      await m.tap();
      break;
    }
  }
  await page.locator(".branches button").first().tap();
  assert.deepEqual(await history.allTextContents(), before);
  await page.getByRole("switch", { name: "Stockfish analysis" }).tap();
  assert.equal(await page.locator(".continuation,.eval").count(), 0);
  await page.getByRole("switch", { name: "Stockfish analysis" }).tap();
  await page.waitForSelector(".continuation");
  await page.getByText("Board tools", { exact: true }).tap();
  const pending = page.waitForEvent("download");
  await page.getByText("Export PGN", { exact: true }).tap();
  const g = new Chess();
  g.loadPgn(readFileSync(await (await pending).path(), "utf8"));
  assert.equal(g.history().length, 2);
  const row = JSON.parse(readFileSync("public/puzzles/19.json"))[0];
  await page.goto(url + "/?puzzle=" + row[4] + "#puzzles");
  await page
    .getByText("Puzzle · " + row[2] + " Elo", { exact: true })
    .waitFor();
  assert.deepEqual(packs, ["/puzzles/19.json"]);
  assert.deepEqual(errors, []);
  console.log(
    "MultiPV, branch restore, PGN download and direct puzzle loading passed",
  );
} finally {
  await browser.close();
}
