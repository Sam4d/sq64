import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text());
});
p.setDefaultTimeout(10000);
const click = (t) => p.getByText(t, { exact: true }).first().tap();
const icon = (t) =>
  p.getByRole("button", { name: t, exact: true }).first().tap();
const shot = async (name) => {
  await p.screenshot({ path: "/tmp/" + name + ".png", fullPage: true });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
};
await p.goto(process.env.URL || "http://localhost:4174/");
if ((await p.locator("html").getAttribute("data-mode")) !== "dark") {
  await icon("Navigation");
  await icon("Dark mode");
}
await icon("Coach");
await shot("dark");
await click("Stockfish");
await click("Start game");
for (let i = 0; i < 4; i++) {
  const srcs = ["e2", "g1", "d2", "b1"];
  await p.locator('[aria-label^="' + srcs[i] + '"]').tap();
  if (!(await p.locator(".legalTarget,.captureTarget").count())) {
    for (const piece of await p.locator('.square[aria-label*="white"]').all()) {
      await piece.tap();
      if (await p.locator(".legalTarget,.captureTarget").count()) break;
    }
  }
  await p.locator(".legalTarget,.captureTarget").first().tap();
  const a = Date.now();
  await p.waitForSelector(".moves button:nth-child(" + (i * 2 + 2) + ")");
  console.log("reply", Date.now() - a);
  await p.waitForSelector(
    ".moves button:nth-child(" + (i * 2 + 1) + ") .grade",
  );
}
await shot("playing");
await click("Review game");
await p.waitForSelector(".graph button:nth-child(8)");
await shot("report");
await icon("Next move");
await click("Retry");
await click("Hint");
await p.waitForSelector(".arrow.source");
await click("Show move");
await p.waitForSelector(".arrow.route");
await p
  .locator(".review .panel button")
  .filter({ hasText: "Show line" })
  .first()
  .tap();
const download = p.waitForEvent("download");
await icon("Save PGN");
assert.match((await download).suggestedFilename(), /\.pgn$/);
await click("Back");
await p.reload();
await icon("Navigation");
await icon("Saved games");
await p.locator(".saved button").first().tap();
await p.waitForSelector(".graph button:nth-child(8)");
await p.setViewportSize({ width: 1280, height: 850 });
await shot("review-wide");
await click("Performance");
await shot("performance");
assert.deepEqual(errors, []);
await browser.close();
