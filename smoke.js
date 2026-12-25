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
let click = (s) => p.getByText(s, { exact: true }).first().click();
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
await p.waitForSelector(".arrow");
console.log(await p.locator("aside").innerText());
p.on("dialog", (d) => d.accept());
await click("Puzzles");
await click("Leave game");
await click("Hint");
await p.waitForSelector(".arrow");
await click("Courses");
await click("First moves");
await square("e2").dragTo(square("e4"));
await p.waitForTimeout(800);
await square("g1").click();
await square("f3").click();
await click("Continue");
await click("Play");
await p.setViewportSize({ width: 390, height: 844 });
await p.screenshot({ path: "/tmp/m.png", fullPage: true });
await click("Stockfish");
await click("Black");
await click("Start game");
await p.waitForSelector(".moves button");
console.log(await p.locator("aside").innerText());
await browser.close();
