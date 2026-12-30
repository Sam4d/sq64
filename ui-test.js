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
  if (mobile) {
    await page.evaluate(() => {
      localStorage.setItem("pieceSet", JSON.stringify("flat"));
      localStorage.removeItem("icySeaInstalled");
    });
    await page.reload();
    await page.waitForSelector('.board .piece[src^="/icy_sea/"]');
    for (const set of ["flat", "pieces", "polar", "icy_sea"]) {
      await page
        .getByRole("button", { name: "Settings", exact: true })
        .filter({ visible: true })
        .first()
        .tap();
      await page.getByLabel("Pieces", { exact: true }).selectOption(set);
      await page.waitForFunction(
        (set) => JSON.parse(localStorage.getItem("pieceSet")) === set,
        set,
      );
      await page.reload();
      await page.waitForSelector('.board .piece[src^="/' + set + '/"]');
      assert.equal(await page.locator(".piece").count(), 32);
    }
  }
  await click("Stockfish");
  await click("Start game");
  await shot("play");
  if (mobile) await click("Navigation");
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
