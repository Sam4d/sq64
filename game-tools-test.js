import { chromium } from "playwright";
import assert from "node:assert/strict";
import games from "./api/games.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 667 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(20000);
  if (process.env.URL.includes("localhost")) {
    await p.route("**/api/games?*", async (route) => {
      const query = Object.fromEntries(
        new URL(route.request().url()).searchParams,
      );
      let status;
      await games(
        { query },
        {
          setHeader() {},
          status(n) {
            status = n;
            return this;
          },
          json: (json) => route.fulfill({ status, json }),
        },
      );
    });
  }
  await p.addInitScript(() => {
    localStorage.setItem("rating", "bad");
    localStorage.setItem("seen", "{}");
    localStorage.setItem("live", '"corrupted"');
  });
  await p.goto(process.env.URL);
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  await btn("Games").tap();
  await p.getByText("Import by username", { exact: true }).tap();
  for (const [site, user] of [
    ["Lichess", "thibault"],
    ["Chess.com", "hikaru"],
  ]) {
    await p.locator(".importer select").selectOption(site);
    await p.locator(".importer input[name=player]").fill(user);
    await btn("Import last 5 games").tap();
    await p.waitForFunction(
      () => !document.querySelector(".importer button").disabled,
    );
    console.log(site, await p.getByRole("status").textContent());
    assert((await p.locator(".gameRow").filter({ hasText: site }).count()) > 0);
  }
  const download = p.waitForEvent("download");
  await btn("Export games and progress").tap();
  assert.equal((await download).suggestedFilename(), "rooked-backup.json");
  p.on("dialog", (d) => d.accept());
  const n = await p.locator(".gameRow").count();
  await btn("Delete game").tap();
  await p.waitForFunction(
    (n) => document.querySelectorAll(".gameRow").length === n - 1,
    n,
  );
  await p.locator(".gameRow button").first().tap();
  await p.waitForSelector(".graph button:nth-child(2)");
  assert.deepEqual(errors, []);
  console.log("Imports, export, deletion and review passed");
} finally {
  await browser.close();
}
