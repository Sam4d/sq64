import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/maia3-5m.fp16.onnx", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3500));
    await route.continue();
  });
  await p.goto(process.env.URL);
  const move = async (m) => {
    for (const s of [m.slice(0, 2), m.slice(2, 4)])
      await p.locator('.square[aria-label^="' + s + '"]').tap();
  };
  await p.getByLabel("Time control").selectOption("1+0");
  await move("e2e4");
  await move("g1f3");
  assert.equal(await p.locator(".queued").count(), 2);
  await p.waitForTimeout(1100);
  assert.equal(await p.locator(".clock").first().innerText(), "1:00");
  assert.equal(await p.locator(".moves button").count(), 1);
  await p.waitForSelector(".moves button:nth-child(3)");
  assert.match(
    await p.locator(".moves button:nth-child(3)").innerText(),
    /Nf3/,
  );
  assert(!/fallback/.test(await p.locator(".engineNote").innerText()));
  assert.deepEqual(errors, []);
  console.log("Delayed Maia startup and premove passed");
} finally {
  await browser.close();
}
