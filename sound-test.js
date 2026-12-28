import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { chromium } from "playwright";
import { moveClip, theme } from "./sound.js";
const board = new Chess();
for (const [move, clip] of [
  ["e4", "move-self"],
  ["d5", "move-opponent"],
  ["exd5", "capture"],
  ["Qxd5", "capture"],
  ["Bb5+", "move-check"],
  ["Nc6", "move-opponent"],
  ["Nf3", "move-self"],
  ["a6", "move-opponent"],
  ["O-O", "castle"],
]) {
  const m = board.move(move);
  assert.equal(moveClip(m, m.color === "w"), clip);
}
for (const [fen, move, san, clip] of [
  ["7k/P7/8/8/8/8/8/4K3 w - - 0 1", "a8=Q", "a8=Q+", "move-check"],
  ["8/P6k/8/8/8/8/8/4K3 w - - 0 1", "a8=Q", "a8=Q", "promote"],
  ["5k2/8/8/8/8/8/8/4K2R w K - 0 1", "O-O", "O-O+", "move-check"],
  ["4k3/4n3/8/8/8/8/4R3/K7 w - - 0 1", "Rxe7", "Rxe7+", "move-check"],
  ["7k/8/5KQ1/8/8/8/8/8 w - - 0 1", "Qg7", "Qg7#", "game-end"],
]) {
  const m = new Chess(fen).move(move);
  assert.equal(m.san, san);
  assert.equal(moveClip(m), clip);
}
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
        : { width: 1280, height: 800 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(15000);
    await p.addInitScript(() => {
      localStorage.setItem("engine", JSON.stringify("Stockfish"));
      const names = new WeakMap();
      window.decoded = [];
      window.hits = [];
      const bytes = Response.prototype.arrayBuffer;
      Response.prototype.arrayBuffer = async function () {
        const data = await bytes.call(this);
        if (this.url.includes("/sounds/"))
          names.set(data, this.url.split("/").pop().slice(0, -4));
        return data;
      };
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = async function (data, ...args) {
        const clip = await decode.call(this, data, ...args);
        names.set(clip, names.get(data));
        if (clip.getChannelData(0).some((v) => Math.abs(v) > 0.01))
          decoded.push(names.get(data));
        return clip;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        hits.push(names.get(this.buffer));
        return start.apply(this, args);
      };
    });
    await p.goto(process.env.URL);
    const click = async (el) => (mobile ? el.tap() : el.click());
    const button = (name) =>
      click(
        p
          .getByRole("button", { name, exact: true })
          .filter({ visible: true })
          .first(),
      );
    const sq = (name) =>
      click(p.locator('.square[aria-label^="' + name + '"]'));
    await p.getByLabel("Time control").selectOption("1+0");
    await button("Start game");
    await p.waitForFunction(() => decoded.length === 12 && hits.length);
    assert.equal(await p.evaluate(() => new Set(decoded).size), 12);
    assert.deepEqual(await p.evaluate(() => hits), ["game-start"]);
    await sq("e2");
    await sq("e5");
    await sq("e2");
    await sq("e4");
    await sq("g1");
    await sq("f3");
    await p.waitForFunction(() => hits.length >= 5);
    assert.deepEqual(await p.evaluate(() => hits.slice(0, 5)), [
      "game-start",
      "illegal",
      "move-self",
      "premove",
      "move-opponent",
    ]);
    await p.waitForFunction(
      () => document.querySelectorAll(".moves button").length >= 4,
    );
    await button("Settings");
    const menu = p.getByLabel("Sound effect", { exact: true });
    assert.equal(await menu.inputValue(), "move-check");
    const mark = await p.evaluate(() => hits.length);
    for (const name of Object.keys(theme)) {
      await menu.selectOption(name);
      await button("Preview");
      await p.waitForFunction((name) => hits.at(-1) === name, name);
    }
    assert.deepEqual(
      await p.evaluate((n) => hits.slice(n), mark),
      Object.keys(theme),
    );
    await p.getByRole("checkbox", { name: "Move sounds" }).uncheck();
    await p.keyboard.press("Escape");
    const count = await p.evaluate(() => hits.length);
    if (!(await p.getByText("Offer draw").isVisible()))
      await p.locator(".extraActions summary").click();
    await button("Offer draw");
    assert.equal(await p.evaluate(() => hits.length), count);
    await button("Settings");
    await p.getByRole("checkbox", { name: "Move sounds" }).check();
    await p.keyboard.press("Escape");
    await button("Offer draw");
    await p.waitForFunction(() => hits.at(-1) === "drawoffer");
    // Advance just the wall clock used by the game, keeping audio time real.
    await p.evaluate(() => {
      const now = Date.now;
      const live = JSON.parse(localStorage.getItem("live"));
      const offset = live.stamp + live.bank.w * 1000 - 9000 - now();
      Date.now = () => now() + offset;
    });
    await p.waitForFunction(() => hits.includes("tenseconds"));
    await p.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 12000;
    });
    await p.waitForFunction(() => hits.includes("game-end"));
    assert.equal(
      await p.evaluate(() => hits.filter((n) => n === "tenseconds").length),
      1,
    );
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    const cached = await p.evaluate(async () => {
      const key = (await caches.keys()).find((k) => k.startsWith("sq64-"));
      return (await (await caches.open(key)).keys()).filter((r) =>
        r.url.includes("/sounds/"),
      ).length;
    });
    assert.equal(cached, 12);
    for (const [fen, from, to, clip] of [
      ["4k3/4n3/8/8/8/8/4R3/K7 w - - 0 1", "e2", "e7", "move-check"],
      ["7k/8/5KQ1/8/8/8/8/8 w - - 0 1", "g6", "g7", "game-end"],
    ]) {
      await p.goto(
        process.env.URL + "/?fen=" + encodeURIComponent(fen) + "#coach",
      );
      await p.waitForSelector(".study .board");
      await sq(from);
      await sq(to);
      await p.waitForFunction(() => hits.length > 0);
      await p.waitForTimeout(250);
      assert.deepEqual(await p.evaluate(() => hits), [clip]);
    }
    assert.deepEqual(errors, []);
    console.log(
      mobile ? "Phone" : "Desktop",
      "passed",
      await p.evaluate(() => hits),
    );
    await p.close();
  }
} finally {
  await b.close();
}
