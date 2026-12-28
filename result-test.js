import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(6000);
// Script only the opponent so the same legal endings can be reproduced.
await p.addInitScript(() => {
  const WorkerImpl = window.Worker;
  window.Worker = class extends WorkerImpl {
    constructor(url, ...rest) {
      super(url, ...rest);
      this.mock = String(url).includes("/maia-");
    }
    postMessage(msg, ...rest) {
      if (!this.mock) return super.postMessage(msg, ...rest);
      if (msg.warm) return;
      const move = window.replies.shift();
      if (!msg.moves.includes(move)) throw new Error("Bad reply " + move);
      queueMicrotask(() => this.onmessage({ data: { id: msg.id, move } }));
    }
  };
});
await p.goto(process.env.URL || "http://localhost:4190");
const click = (t) => p.getByText(t, { exact: true }).first().click();
async function play(moves, replies, outcome) {
  await p.evaluate((a) => (window.replies = a), replies);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    if (i) await p.waitForSelector(".moves button:nth-child(" + i * 2 + ")");
    for (const square of [m.slice(0, 2), m.slice(2)])
      await p.locator('[aria-label^="' + square + '"]').click();
  }
  const dialog = p.getByRole("dialog");
  await dialog.getByRole("heading", { name: outcome }).waitFor();
  console.log(await dialog.innerText());
  await p.waitForTimeout(240);
  await p.screenshot({ path: "/tmp/" + outcome + ".png" });
}
await p.waitForSelector(".board .piece");
assert.equal(
  await p.locator(".piece").evaluateAll(async (list) => {
    await Promise.all(list.map((el) => el.decode()));
    return new Set(
      list.filter((el) => el.src.includes("/icy_sea/")).map((el) => el.src),
    ).size;
  }),
  12,
);
await play(
  ["e2e4", "f1c4", "d1h5", "h5f7"],
  ["e7e5", "b8c6", "g8f6"],
  "Victory",
);
await p.setViewportSize({ width: 375, height: 667 });
await p.screenshot({ path: "/tmp/finishphone.png" });
await click("Rematch");
await play(["f2f3", "g2g4"], ["e7e5", "d8h4"], "Defeat");
await click("Rematch");
await play(
  ["g1f3", "f3g1", "g1f3", "f3g1"],
  ["g8f6", "f6g8", "g8f6", "f6g8"],
  "Draw",
);
await p.getByRole("dialog").getByText("Review game").click();
await p.waitForSelector(".graph button:nth-child(8)");
assert.equal(
  await p.locator(".summary .classRow .grade").evaluateAll(async (list) => {
    await Promise.all(list.map((el) => el.decode()));
    return list.length;
  }),
  11,
);
await click("Performance");
for (let [width, height] of [
  [1440, 900],
  [1366, 768],
  [1024, 768],
  [900, 700],
  [851, 1024],
  [768, 1024],
  [844, 390],
  [390, 844],
  [360, 740],
  [320, 568],
]) {
  await p.setViewportSize({ width, height });
  await p.locator(".summary").evaluate((box) => (box.scrollTop = 0));
  await p.waitForTimeout(120);
  if ([1366, 390, 320].includes(width))
    await p.screenshot({ path: "/tmp/summary" + width + ".png" });
  const dims = await p.evaluate(() =>
    [".board", ".review aside", ".summary"].map((s) => {
      let e = document.querySelector(s);
      return [e.clientWidth, e.clientHeight, e.scrollHeight, e.scrollWidth];
    }),
  );
  assert(dims[2][1] >= 145, "Performance pane too small");
  assert(
    dims.every((d) => d[0] >= d[3]),
    "Horizontal overflow",
  );
  const scroll = await p.evaluate(() => {
    const box = document.querySelector(".summary");
    const board = document.querySelector(".board");
    const top = board.getBoundingClientRect().top;
    box.scrollTop = 0;
    box.scrollTop = box.scrollHeight;
    return (
      box.scrollTop > 0 &&
      window.scrollY === 0 &&
      board.getBoundingClientRect().top === top
    );
  });
  assert(scroll, "Performance must scroll independently");
  console.log(width, dims[2]);
}
await p.locator(".classRow button:enabled").first().click();
await p.waitForSelector(".board .marker .grade");
assert.deepEqual(errors, []);
await browser.close();
