import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const tab of ["play", "coach"]) {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    await p.addInitScript(() => {
      localStorage.engine = '"Stockfish"';
      localStorage.gameMeter = "true";
      localStorage.sound = "false";
    });
    p.setDefaultTimeout(7500);
    await p.goto(process.env.URL + "/#" + tab);
    await p.getByRole("button", { name: "Start game", exact: true }).tap();
    assert(!(await p.locator(".phoneNav").isVisible()));
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [430, 932],
      [768, 1024],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(120);
      const [board, meter] = await Promise.all(
        [".board", ".eval"].map((s) => p.locator(s).boundingBox()),
      );
      const dy = board.y + board.height / 2 - height / 2;
      console.log(tab, width, board.width, dy);
      assert(Math.abs(board.x + board.width / 2 - width / 2) < 1);
      assert(Math.abs(dy) < 2);
      assert(meter.height >= 22 && meter.y - board.y - board.height >= 7);
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      if (width === 390 || width === 320)
        await p.screenshot({ path: "/tmp/mob29-" + tab + width + ".png" });
    }
    await p.getByRole("button", { name: "Navigation", exact: true }).tap();
    await p.getByRole("button", { name: "Courses", exact: true }).tap();
    await p.getByText("Leave game", { exact: true }).tap();
    await p.locator(".phoneNav").waitFor();
    await p.close();
  }
} finally {
  await b.close();
}
