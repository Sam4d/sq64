import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(16000);
p.on("pageerror", (e) => console.log(e.message));
p.on("console", (e) => console.log(e.text().slice(0, 200)));
await p.goto(process.env.URL || "http://localhost:4173/");
let click = (s) =>
  p.getByRole("button", { name: s, exact: true }).first().click();
let square = (s) => p.locator('[aria-label^="' + s + '"]').first();
await p.waitForSelector(".board");
await p.screenshot({ path: "/tmp/sq.png" });
await square("e2").click();
await square("e4").click();
await p.waitForSelector(".moves button:nth-child(2)");
console.log(
  await p.locator("section").innerText(),
  await p.locator(".moves").innerText(),
);
await click("Get a hint");
await p.waitForSelector(".arrow.source");
assert.equal(await p.locator(".variation").count(), 0);
assert.equal(
  (await p.locator(".saher p").innerText()).includes(
    (await p.locator(".arrow.source").getAttribute("aria-label")).split(" ")[2],
  ),
  true,
);
await p.screenshot({ path: "/tmp/piece-hint.png" });
await click("Show move");
await p.waitForSelector(".arrow.route");
const first = await p.locator(".arrow.route").getAttribute("aria-label");
await click("Flip board");
assert.equal(await p.locator(".arrow.route").getAttribute("aria-label"), first);
await click("Hide hint");
assert.equal(await p.locator(".arrow").count(), 0);
console.log(await p.locator("aside").innerText());
p.on("dialog", (d) => d.accept());
await click("Puzzles");
await click("Leave game");
await click("Hint");
await p.waitForSelector(".arrow.source");
await click("Courses");
await click("First moves");
await square("e2").dragTo(square("e4"));
await p.waitForTimeout(800);
await click("Hint");
await p.waitForSelector(".arrow.source");
assert.match(await p.locator(".saher p").innerText(), /knight on g1/);
await click("Show move");
await p.waitForSelector(".arrow.knight");
assert.equal(
  await p.locator(".arrow.knight").getAttribute("aria-label"),
  "Suggested move g1f3",
);
await p.screenshot({ path: "/tmp/knight-hint.png" });
await square("g1").click();
await square("f3").click();
await click("Continue");
await click("Play");
await p.setViewportSize({ width: 390, height: 844 });
await p.screenshot({ path: "/tmp/m.png", fullPage: true });
const opponents = await p.locator("input[type=range]").evaluate(async (e) => {
  const names = [];
  for (let i = 200; i <= 2800; i += 50) {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(e, i);
    e.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((r) => requestAnimationFrame(r));
    names.push(document.querySelector(".matchName b").textContent);
  }
  return names;
});
assert.equal(new Set(opponents).size, 53);
assert.equal(opponents.at(-1), "Meowmageddon");
await click("Stockfish");
await click("Black");
await click("Start game");
await p.waitForSelector(".moves button");
console.log(await p.locator("aside").innerText());
await browser.close();
