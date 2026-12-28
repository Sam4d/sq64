import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const mobile of [true, false]) {
    const p = await b.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    p.setDefaultTimeout(9500);
    await p.addInitScript(() => {
      localStorage.engine = '"Stockfish"';
      localStorage.sound = "false";
    });
    await p.goto(process.env.URL);
    await p.getByRole("button", { name: "Start game", exact: true }).click();
    const cdp = await p.context().newCDPSession(p);
    const square = (s) => p.locator('.square[aria-label^="' + s + '"]');
    const pos = async (s) => {
      const { x, y, width } = await square(s).boundingBox();
      return { x: x + width / 2, y: y + width / 2 };
    };
    const pointer = async (type, s) => {
      const pt = s ? await pos(s) : null;
      if (mobile)
        return cdp.send("Input.dispatchTouchEvent", {
          type: "touch" + type,
          touchPoints: pt ? [pt] : [],
        });
      if (pt) await p.mouse.move(pt.x, pt.y);
      if (type === "Start") await p.mouse.down();
      if (type === "End") await p.mouse.up();
    };
    await square("e2").click();
    await square("e4").click();
    await pointer("Start", "g1");
    await pointer("Move", "f3");
    await p.waitForSelector('[data-square="g1"].held');
    await p.waitForSelector(".moves button:nth-child(2)");
    await p.waitForTimeout(210);
    await pointer("Move", "h3");
    assert.equal(await p.locator(".held,.queued,.chosen").count(), 0);
    const home = await pos("g1");
    const knight = await p.locator('[data-square="g1"]').boundingBox();
    assert(
      Math.abs(home.x - knight.x - knight.width / 2) < 1 &&
        Math.abs(home.y - knight.y - knight.height / 2) < 1,
    );
    await pointer("End");
    assert.equal(await p.locator(".moves button").count(), 2);
    await pointer("Start", "g1");
    await pointer("Move", "f3");
    await pointer("End");
    await p.waitForSelector('[data-square="f3"]');
    assert.deepEqual(errors, []);
    console.log(
      mobile ? "Touch" : "Mouse",
      "interrupted drag reset and fresh drop passed",
    );
    await p.close();
  }
} finally {
  await b.close();
}
