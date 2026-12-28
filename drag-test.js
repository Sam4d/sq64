import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
    });
    const cdp = await page.context().newCDPSession(page);
    if (mobile) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      localStorage.setItem("sound", "false");
      localStorage.setItem("engine", '"Stockfish"');
    });
    await page.goto(process.env.URL);
    await page.getByRole("button", { name: "Start game", exact: true }).click();
    await page.waitForTimeout(950);
    const piece = page.locator('[data-square="e2"]');
    const { x, y, width: w } = await piece.boundingBox();
    await page.evaluate(() => {
      const board = document.querySelector(".board"),
        bounds = board.getBoundingClientRect.bind(board);
      window.sample = { moves: [], reads: 0 };
      board.getBoundingClientRect = () => {
        sample.reads++;
        return bounds();
      };
      for (const type of ["pointerdown", "pointermove", "pointerup"]) {
        let start;
        document.addEventListener(
          type,
          () => (start = performance.now()),
          true,
        );
        window.addEventListener(type, () => {
          if (type === "pointermove")
            sample.moves.push(performance.now() - start);
          else sample[type] = performance.now() - start;
        });
      }
    });
    const send = (type, i) =>
      mobile
        ? cdp.send("Input.dispatchTouchEvent", {
            type: "touch" + type,
            touchPoints:
              type === "End"
                ? []
                : [{ x: x + w / 2, y: y + w / 2 - (2 * w * i) / 32 }],
          })
        : type === "Start"
          ? page.mouse.down()
          : type === "End"
            ? page.mouse.up()
            : page.mouse.move(x + w / 2, y + w / 2 - (2 * w * i) / 32);
    if (!mobile) await send("Move", 0);
    await send("Start", 0);
    for (let i = 1; i <= 32; i++) await send("Move", i);
    await send("End", 32);
    await page.waitForSelector('[data-square="e4"]');
    const data = await page.evaluate(() => {
      const { moves, ...rest } = sample;
      moves.sort((a, b) => a - b);
      return {
        ...rest,
        events: moves.length,
        p95: moves[Math.floor(0.95 * moves.length)],
        sum: moves.reduce((a, b) => a + b, 0),
      };
    });
    console.log(mobile ? "touch 4x CPU" : "mouse", data);
    assert(data.events > 15);
    if (process.env.STRICT) assert(data.reads <= 2);
    await page.close();
  }
} finally {
  await browser.close();
}
