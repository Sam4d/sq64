import { chromium } from "playwright";
import { Chess } from "chess.js";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.addInitScript(() => {
    window.commands = [];
    const WorkerBase = window.Worker;
    let count = 0;
    window.Worker = class extends WorkerBase {
      constructor(url, opts) {
        super(url, opts);
        if (String(url).includes("stockfish-worker")) this.id = ++count;
      }
      postMessage(value, ...rest) {
        if (this.id) commands.push([this.id, value]);
        return super.postMessage(value, ...rest);
      }
    };
  });
  await page.goto(
    process.env.URL +
      "/?fen=" +
      encodeURIComponent(new Chess().fen()) +
      "#coach",
  );
  await page.waitForSelector(".continuation");
  const depth = page.getByLabel("Depth limit", { exact: true });
  await depth.selectOption("24");
  await page.waitForFunction(() =>
    commands.some(([, c]) => c.startsWith("go depth 24 ")),
  );
  await depth.selectOption("8");
  await page.waitForSelector(".continuation");
  const commands = await page.evaluate(() => window.commands);
  const go = commands.filter(([, c]) => c.startsWith("go ") || c === "stop");
  console.log(go);
  assert.equal(go.at(-2)[1], "stop");
  assert.match(go.at(-1)[1], /^go depth 8 /);
  assert.equal(go.at(-1)[0], go.at(-3)[0]);
  assert.equal(commands.filter(([, c]) => c === "uci").length, 1);
  assert.match(
    await page.locator(".scorePreview").first().getAttribute("title"),
    /depth 8\b/,
  );
} finally {
  await browser.close();
}
