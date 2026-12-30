import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const mobile of [true, false]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    await p.addInitScript(() => {
      localStorage.engine = '"Stockfish"';
      localStorage.sound = "false";
    });
    await p.goto(process.env.URL);
    await p.getByRole("button", { name: "Start game", exact: true }).click();
    await p.waitForTimeout(440);
    const cdp = await p.context().newCDPSession(p);
    const pawn = p.locator('[data-square="e2"]');
    const { x, y, width: w } = await pawn.boundingBox();
    const send = async (type, dx, dy) => {
      const a = x + w * (0.5 + dx),
        b = y + w * (0.5 + dy);
      if (mobile)
        return cdp.send("Input.dispatchTouchEvent", {
          type: "touch" + type,
          touchPoints: type === "End" ? [] : [{ x: a, y: b }],
        });
      if (type === "End") return p.mouse.up();
      await p.mouse.move(a, b);
      if (type === "Start") await p.mouse.down();
    };
    await send("Start", 0, 0);
    await send("Move", 0, -1);
    await send("Move", 0.32, -2.2);
    await p.waitForTimeout(65);
    const outline = await p.locator(".dropTarget").boundingBox();
    assert(
      outline &&
        Math.abs(outline.x - x) < 1 &&
        Math.abs(outline.y - (y - 2 * w)) < 1,
    );
    const tracking = await pawn.evaluate((e) => {
      const r = e.getBoundingClientRect(),
        target = document
          .querySelector('.square[aria-label^="e4"]')
          .getBoundingClientRect();
      window.drop = [];
      e.parentNode.addEventListener(
        "pointerup",
        () => {
          let start = performance.now();
          function frame() {
            const pos = e.getBoundingClientRect();
            drop.push([
              Math.round(performance.now() - start),
              +Math.hypot(pos.x - target.x, pos.y - target.y).toFixed(1),
            ]);
            if (performance.now() - start < 210) requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        },
        { once: true },
      );
      return [getComputedStyle(e).transition, Math.round(r.x - target.x)];
    });
    await send("End");
    await p.waitForTimeout(275);
    const frames = await p.evaluate(() => window.drop);
    console.log(
      mobile ? "Touch" : "Mouse",
      tracking,
      JSON.stringify(frames.slice(0, 6)),
    );
    assert(await p.locator('[data-square="e4"]').count());
    assert(await p.locator(".dropTarget").isHidden());
    assert(
      frames.length && frames.every(([, distance]) => distance <= 1),
      "Manual drop glides after release",
    );
    const settings = p
      .getByRole("button", { name: "Settings", exact: true })
      .filter({ visible: true })
      .first();
    await settings.click();
    const speed = p.getByLabel("Piece movement", { exact: true });
    for (const [name, seconds] of [
      ["Fast", "0.1s"],
      ["Instant", "0s"],
      ["Smooth", "0.18s"],
    ]) {
      await speed.selectOption(name);
      await p.waitForFunction(
        (s) =>
          getComputedStyle(document.querySelector(".board .piece"))
            .transitionDuration === s,
        seconds,
        { timeout: 2500 },
      );
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await p
        .locator(".board .piece")
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration),
      "0s",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
