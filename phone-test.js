import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  await p.goto(process.env.URL + "/#puzzles");
  await p.waitForSelector(".puzzleLevel");
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [375, 667],
    [390, 844],
    [430, 932],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(170);
    const [board, bubble, bar, cta, nav] = await Promise.all(
      [
        ".board",
        ".speechBubble",
        ".frame .eval",
        ".practiceBtns",
        ".phoneNav",
      ].map((s) => p.locator(s).boundingBox()),
    );
    console.log(width, board.width, cta.y + cta.height, nav.y);
    await p.screenshot({ path: "/tmp/layout" + width + ".png" });
    assert(
      board.y >= bubble.y + bubble.height &&
        bar.y >= board.y + board.height + 6 &&
        Math.abs(bar.width + 16 - board.width) < 1 &&
        bar.height >= 22,
    );
    assert(cta.y + cta.height <= nav.y + 1);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
  }
  await click("Settings");
  await click("Preview");
  await p.keyboard.press("Escape");
  await click("Play");
  await click("Stockfish");
  await click("Start game");
  await p.evaluate(() => {
    const container = document.querySelector(".moves");
    window.timings = [];
    const observer = new MutationObserver(() => {
      if (container.querySelectorAll("button").length > window.timings.length)
        window.timings.push(performance.now());
    });
    observer.observe(container, { childList: true, subtree: true });
  });
  for (const square of ["e2", "e4"])
    await p.locator('.square[aria-label^="' + square + '"]').tap();
  await p.waitForFunction(() => window.timings.length >= 2);
  const elapsed = await p.evaluate(() => timings[1] - timings[0]);
  console.log("Stockfish response", elapsed);
  assert(elapsed >= 950);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
