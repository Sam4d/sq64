// Use only with a disposable local PostgREST fixture (see SETUP.md).
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { stringToBase64URL } from "@supabase/ssr";
const { URL: site, POSTGREST } = process.env;
assert(["localhost", "127.0.0.1"].includes(new URL(site).hostname));
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(POSTGREST));
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://sq64test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fixture";
process.env.SUPABASE_SECRET_KEY = "fixture";
const { default: social } = await import("./api/social.js");
const nativeFetch = global.fetch;
const uid = (n) => "00000000-0000-0000-0000-00000000000" + n;
global.fetch = async (input, options = {}) => {
  const u = new URL(input);
  assert.equal(u.origin, process.env.NEXT_PUBLIC_SUPABASE_URL);
  const headers = new Headers(options.headers);
  if (u.pathname === "/auth/v1/user") {
    const token = headers.get("authorization");
    assert.match(token, /^Bearer fixture[12]$/);
    return Response.json({ id: uid(token.at(-1)) });
  }
  assert(u.pathname.startsWith("/rest/v1/"));
  headers.delete("authorization");
  headers.delete("apikey");
  return nativeFetch(POSTGREST + u.pathname.slice(8) + u.search, {
    ...options,
    headers,
  });
};
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
async function player(n) {
  const page = await browser.newPage({
    serviceWorkers: "block",
    isMobile: n === 1,
    hasTouch: true,
    viewport:
      n === 1 ? { width: 360, height: 740 } : { width: 1280, height: 820 },
  });
  page.setDefaultTimeout(10000);
  const session = {
    user: { id: uid(n), email: "player" + n + "@example.invalid" },
    access_token: "fixture" + n,
    refresh_token: "test",
    token_type: "bearer",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
  };
  await page.context().addCookies([
    {
      name: "sb-sq64test-auth-token",
      value: "base64-" + stringToBase64URL(JSON.stringify(session)),
      url: site,
    },
  ]);
  await page.addInitScript(() => {
    localStorage.sound = "false";
  });
  await page.route("https://sq64test.supabase.co/**", (route) =>
    route.fulfill({ json: [{ revision: 1, progress: {} }] }),
  );
  await page.route("**/api/social", async (route) => {
    const r = route.request(),
      req = {
        method: r.method(),
        headers: { host: new URL(r.url()).host, ...(await r.allHeaders()) },
        body: r.postDataJSON(),
      };
    if (req.body.op === "move" && n === 1)
      await new Promise((r) => setTimeout(r, 650));
    let status = 200;
    await social(req, {
      setHeader() {},
      status(s) {
        status = s;
        return this;
      },
      json(json) {
        if (status >= 400) console.log(req.body.op, status, json.error);
        return route.fulfill({ status, json });
      },
    });
  });
  await page.goto(site);
  await page.getByRole("button", { name: "Friends", exact: true }).tap();
  return page;
}
const tap = (p, name) => p.getByRole("button", { name, exact: true }).tap();
async function register(p, name) {
  await p.getByLabel("Your username").fill(name);
  await tap(p, "Claim username");
}
async function challenge(p) {
  await p.getByLabel("Player username").fill("@Tabby");
  await tap(p, "Challenge");
  await p.getByText("Invited", { exact: true }).waitFor();
}
async function move(p, from, to) {
  await p.getByText(/Your turn/).waitFor();
  for (const s of [from, to])
    await p.locator('.friendMatch .square[aria-label^="' + s + '"]').tap();
}
try {
  const [a, b] = await Promise.all([player(1), player(2)]);
  await register(a, "Panther");
  await a.getByText("@panther", { exact: true }).waitFor();
  await register(b, "PANTHER");
  await b.getByText(/username is taken/).waitFor();
  await register(b, "Tabby");
  await b.getByText("@tabby", { exact: true }).waitFor();
  await challenge(a);
  await tap(a, "Withdraw");
  await a.getByText("Invited", { exact: true }).waitFor({ state: "hidden" });
  await a.getByLabel("Player username").fill("Tabby");
  await tap(a, "Add friend");
  await tap(b, "Accept friend");
  await tap(a, "Invite to play");
  await tap(b, "Accept game");
  await tap(a, "Play now");
  for (const p of [a, b]) {
    await p.locator(".friendMatch .board").waitFor();
    const colors = await p
      .locator(".friendMatch .square")
      .evaluateAll((nodes) =>
        nodes.slice(0, 2).map((n) => getComputedStyle(n).backgroundColor),
      );
    assert.notEqual(colors[0], colors[1]);
    assert(
      await p
        .locator(".friendMatch")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  if (process.env.SCREENSHOTS)
    for (const [i, p] of [a, b].entries())
      await p.screenshot({ path: "/tmp/sqgame" + i + ".png" });
  await move(a, "f2", "f3");
  await a.locator('.friendMatch [data-square="f3"]').waitFor({ timeout: 400 });
  await move(b, "e7", "e5");
  await move(a, "g2", "g4");
  await move(b, "d8", "h4");
  for (const p of [a, b])
    await p.getByText(/Black wins by checkmate/).waitFor();
  const games = await (await nativeFetch(POSTGREST + "/sq_history")).json();
  assert.deepEqual(games.map((x) => x.game.side).sort(), ["b", "w"]);
  assert(games.every((x) => x.game.outcome === "Black wins by checkmate"));
  console.log(
    "Both histories, username uniqueness, challenge, withdrawal, acceptance and two-player mate passed",
  );
} catch (e) {
  for (const [i, p] of browser
    .contexts()
    .flatMap((c) => c.pages())
    .entries()) {
    console.log(
      (
        await p
          .locator("[role=dialog]")
          .innerText({ timeout: 1000 })
          .catch(() => "")
      ).slice(0, 450),
    );
    await p.screenshot({ path: "/tmp/match" + i + ".png" });
  }
  throw e;
} finally {
  await browser.close();
}
