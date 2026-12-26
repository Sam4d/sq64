import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
for (const mobile of [true, false]) {
  const p = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL || "http://localhost:4173");
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  const sq = (s) => p.locator('[aria-label^="' + s + '"]').first();
  const center = async (s) => {
    let a = await sq(s).boundingBox();
    return { x: a.x + a.width / 2, y: a.y + a.height / 2 };
  };
  await p.waitForSelector(".piece");
  await p.evaluate(() => document.fonts.ready);
  if (mobile) {
    await p.screenshot({ path: "/tmp/newsetup.png" });
    await btn("Choose cat").tap();
    await p.waitForSelector(".roster img");
    assert.equal(await p.locator(".roster img").count(), 53);
    await p.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll(".roster img")].map((m) => m.decode()),
      ),
    );
    await p.screenshot({ path: "/tmp/roster.png" });
    await p.locator(".roster button").last().tap();
    await btn("Plan").tap();
    await sq("f6").tap();
    const cdp = await p.context().newCDPSession(p);
    for (const [type, s] of [
      ["touchStart", "g1"],
      ["touchMove", "f3"],
      ["touchEnd", null],
    ]) {
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: s ? [await center(s)] : [],
      });
      // Space touch events like a finger gesture so Chromium does not suppress the next tap as a fling.
      await p.waitForTimeout(type === "touchEnd" ? 350 : 85);
    }
  } else {
    await sq("f6").click({ button: "right" });
    const a = await center("g1"),
      b = await center("f3");
    await p.mouse.move(a.x, a.y);
    await p.mouse.down({ button: "right" });
    await p.mouse.move(b.x, b.y, { steps: 6 });
    await p.mouse.up({ button: "right" });
  }
  await p.waitForSelector(".planRoute.knight");
  assert.equal(await p.locator(".planRoute circle").count(), 0);
  assert.equal(await p.locator(".marked").count(), 1);
  assert.equal(await p.locator("[data-square=g1]").count(), 1);
  await p.screenshot({
    path: mobile ? "/tmp/phoneplan.png" : "/tmp/desktopplan.png",
  });
  if (mobile) await btn("Clear markings").tap();
  else await btn("Clear markings").click();
  assert.equal(await p.locator(".marked,.planRoute").count(), 0);
  if (mobile) {
    await btn("Done").tap();
    await p.waitForSelector(".start", { state: "visible" });
    for (const [width, height] of [
      [360, 740],
      [375, 667],
      [390, 844],
      [430, 932],
      [320, 568],
      [768, 1024],
      [844, 390],
    ]) {
      await p.setViewportSize({ width, height });
      const m = await p.evaluate(() => {
        const b = document.querySelector(".start").getBoundingClientRect();
        return [
          document.documentElement.scrollWidth <= innerWidth,
          b.bottom,
          document.querySelector("aside").getBoundingClientRect().bottom,
        ];
      });
      console.log(width, m);
      assert(m[0] && m[1] > 0 && m[1] <= m[2] + 1);
    }
  }
  assert.deepEqual(errors, []);
  await p.close();
}
await browser.close();
