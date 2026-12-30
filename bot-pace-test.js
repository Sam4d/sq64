import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const [engine, pace] of [
    ["Stockfish", "Natural"],
    ["Stockfish", "Instant"],
    ["Maia", "Quick"],
    ["Maia", "Instant"],
  ]) {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    await page.addInitScript(
      ({ engine, pace }) => {
        localStorage.engine = JSON.stringify(engine);
        localStorage.botPace = JSON.stringify(pace);
        localStorage.sound = "false";
        localStorage.elo = "1800";
      },
      { engine, pace },
    );
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.URL);
    await page
      .getByRole("button", { name: "Start game", exact: true })
      .waitFor();
    if (engine === "Maia")
      await page.waitForFunction(
        () => !document.querySelector("button.start small"),
        null,
        { timeout: 60000 },
      );
    await page.getByRole("button", { name: "Start game", exact: true }).tap();
    await page.waitForTimeout(500);
    await page.locator('.square[aria-label^="e2"]').tap();
    const t = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(Error("Missing bot reply")),
            12000,
          );
          const timer = performance.now();
          const obs = new MutationObserver(() => {
            if (document.querySelectorAll(".moves button").length === 2) {
              clearTimeout(timeout);
              obs.disconnect();
              resolve(performance.now() - timer);
            }
          });
          obs.observe(document.querySelector(".moves"), { childList: true });
          document.querySelector('.square[aria-label^="e4"]').click();
        }),
    );
    assert.deepEqual(errors, []);
    assert(
      !/Maia unavailable|Using Stockfish instead/.test(
        await page.locator("body").innerText(),
      ),
    );
    assert(t >= (pace === "Natural" ? 990 : pace === "Quick" ? 315 : 0));
    console.log(engine, pace, Math.round(t), "ms");
    await page.close();
  }
} finally {
  await browser.close();
}
