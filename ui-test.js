import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
for (const mobile of [true, false]) {
  const page = await b.newPage({
    isMobile: mobile,
    hasTouch: mobile,
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(6500);
  const shot = async (n) => {
    await page.waitForTimeout(450);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      n,
    );
    await page.screenshot({
      path: "/tmp/ux" + n + (mobile ? "m" : "d") + ".png",
    });
  };
  const click = (n) =>
    page.getByRole("button", { name: n, exact: true }).first().click();
  await page.goto(process.env.URL);
  await shot("setup");
  await click("Stockfish");
  await click("Start game");
  await shot("play");
  await click("Courses");
  await click("Leave game");
  await shot("library");
  await page.getByText(/Training room/).click();
  await shot("modes");
  await click("Placement test");
  await shot("lab");
  await click("Puzzles");
  await page.waitForSelector(".puzzleLevel");
  await shot("puzzle");
  await click(mobile ? "Games" : "Saved games");
  await shot("games");
  assert.deepEqual(errors, []);
  await page.close();
}
await b.close();
