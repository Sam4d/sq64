// Run against a local fixture build, never a live Supabase project.
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mergeProgress } from "./progress.js";
const url = process.env.URL;
assert(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
const merged = mergeProgress(
  { done: ["a"], missed: ["a"], rating: 950 },
  { done: ["a", "b"], rating: 950, missed: [] },
  { done: ["a", "c"], rating: 960, missed: ["a", "c"] },
);
assert.deepEqual(merged.done.sort(), ["a", "b", "c"]);
assert.deepEqual(merged.missed, ["c"]);
assert.equal(merged.rating, 960);
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const user = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "test@example.invalid",
};
let missingTable = false;
let row = {
    owner: user.id,
    revision: 1,
    progress: { done: ["First moves"], rating: 1250 },
  },
  friends = [],
  rooms = [];
async function device(signed) {
  const p = await b.newPage({
    serviceWorkers: "block",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => console.log(e.message));
  await p.addInitScript(
    ({ user, signed }) => {
      localStorage.rating = "777";
      localStorage.done = JSON.stringify(["Guest course"]);
      if (signed) {
        const value = JSON.stringify({
          user,
          access_token: "fixture",
          refresh_token: "test",
          token_type: "bearer",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
        });
        document.cookie =
          "sb-sq64test-auth-token=base64-" +
          btoa(value)
            .replaceAll("+", "-")
            .replaceAll("/", "_")
            .replace(/=+$/, "") +
          "; path=/";
      }
    },
    { user, signed },
  );
  if (process.env.GOOGLE_POPUP)
    await p.route("https://accounts.google.com/gsi/client", (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `
    window.google={accounts:{id:{
      initialize(options){this.options=options},
      renderButton(el){
        const b=document.createElement("button");
        b.textContent="Sign in with Google";
        b.onclick=()=>this.options.callback({credential:this.options.ux_mode+"."+this.options.nonce});
        el.appendChild(b);
      }
    }}};
  `,
      }),
    );
  await p.route("https://sq64test.supabase.co/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 200 });
    if (req.url().includes("grant_type=id_token")) {
      const { nonce, provider, id_token } = req.postDataJSON();
      assert.equal(provider, "google");
      assert.equal(
        id_token,
        "popup." + createHash("sha256").update(nonce).digest("hex"),
      );
      return route.fulfill({
        json: {
          user,
          access_token: "fixture",
          refresh_token: "test",
          expires_in: 3600,
          token_type: "bearer",
        },
      });
    }
    if (req.url().includes("/auth/v1/token?grant_type=pkce")) {
      assert.equal(req.postDataJSON().auth_code, "sample");
      assert(req.postDataJSON().code_verifier);
      return route.fulfill({
        json: {
          user,
          access_token: "fixture",
          refresh_token: "test",
          expires_in: 3600,
          token_type: "bearer",
        },
      });
    }
    if (req.url().includes("/auth/v1/otp")) {
      assert.equal(req.postDataJSON().email, "test@example.invalid");
      return route.fulfill({ json: {} });
    }
    if (req.url().includes("/auth/v1/settings"))
      return route.fulfill({ json: { external: { google: true } } });
    if (req.url().includes("authorize"))
      return route.fulfill({ status: 200, body: "Redirected" });
    assert(req.url().includes("/rest/v1/sq_progress"));
    assert.equal(req.headers().authorization, "Bearer fixture");
    if (missingTable)
      return route.fulfill({
        status: 404,
        json: { code: "PGRST205", message: "Table missing" },
      });
    if (req.method() === "POST") {
      assert.equal(req.postDataJSON().owner, user.id);
      row = req.postDataJSON();
    }
    if (req.method() === "PATCH") {
      assert(req.url().includes("revision=eq." + row.revision));
      row = { ...row, ...req.postDataJSON() };
    }
    await route.fulfill({ json: row ? [row] : [] });
  });
  await p.route("**/api/social", async (route) => {
    const { op, handle } = route.request().postDataJSON();
    if (op === "friend") {
      assert.equal(handle, "cattwo");
      friends = [
        { sender: user.id, recipient: "2", id: "pair", accepted: false },
      ];
    }
    if (op === "invite")
      rooms = [
        { sender: user.id, recipient: "2", id: "game", state: "invited" },
      ];
    await route.fulfill({
      json:
        op === "history"
          ? []
          : {
              profile: { id: user.id, handle: "catone" },
              people: [{ id: "2", handle: "cattwo" }],
              friends,
              rooms,
            },
    });
  });
  await p.goto(url);
  await p.getByRole("button", { name: "Navigation", exact: true }).tap();
  await p.getByRole("button", { name: "Profile", exact: true }).tap();
  return p;
}
try {
  const guest = await device(false);
  await guest.getByLabel("Email address").fill("test@example.invalid");
  await guest.getByText("Email me a link").tap();
  await guest.getByText(/Open the sign-in link/).waitFor();
  if (process.env.GOOGLE_POPUP) {
    await guest.getByText("Sign in with Google").tap();
    await guest.getByText("Progress synced").waitFor();
    assert.equal(new URL(guest.url()).origin, new URL(url).origin);
    console.log("Popup nonce, token exchange and same-origin session passed");
  } else {
    const auth = guest.waitForRequest((r) => r.url().includes("/authorize?"));
    await guest.getByText("Sign in with Google").tap();
    const params = new URL((await auth).url()).searchParams;
    assert.equal(params.get("provider"), "google");
    assert(params.has("code_challenge"));
    await guest.waitForURL(/authorize/);
    await guest.goto(url + "/?code=sample");
  }
  await guest.getByText("Progress synced").waitFor();
  assert(!guest.url().includes("code="));
  await guest.reload();
  await guest.locator(".playerInitial").waitFor({ state: "attached" });
  await guest.close();
  const p = await device(true);
  await p.getByText("Progress synced").waitFor();
  assert.equal(await p.evaluate(() => localStorage.rating), "777");
  p.once("dialog", (d) => d.accept());
  await p.getByText("Copy guest training to account").tap();
  await p.getByText("Guest training copied.").waitFor();
  assert(row.progress.done.includes("Guest course"));
  assert.equal(
    await p.evaluate((id) => localStorage["sq64:" + id + ":rating"], user.id),
    "1250",
  );
  await p.getByLabel("Player username").fill("CatTwo");
  await p.getByText("Add friend", { exact: true }).tap();
  await p.getByText("Pending", { exact: true }).waitFor();
  friends[0].accepted = true;
  await p.getByText("Refresh lobby").tap();
  await p.getByText("Invite to play").tap();
  await p.getByText("Invited", { exact: true }).waitFor();
  const rating = p.locator('[role="dialog"] input[type=range]').first();
  await rating.evaluate((e) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(e, 1400);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  });
  // Wait for automatic saving without opening another dialog.
  await p.waitForTimeout(1200);
  assert.equal(row.progress.rating, 1400);
  const second = await device(true);
  await second.getByText("Progress synced").waitFor();
  assert.equal(
    await second
      .locator('[role="dialog"] input[type=range]')
      .first()
      .inputValue(),
    "1400",
  );
  await p.close();
  await second.close();
  row = null;
  missingTable = true;
  const offline = await device(true);
  await offline.getByText(/Cloud storage isn’t set up/).waitFor();
  offline.once("dialog", (d) => d.accept());
  await offline.getByText("Copy guest training to account").tap();
  await offline.getByText(/Copied to this account/).waitFor();
  missingTable = false;
  await offline.getByText("Sync now").tap();
  await offline.getByText("Progress synced").waitFor();
  assert.equal(row.progress.rating, 777);
  assert(row.progress.done.includes("Guest course"));
  console.log(
    "Account login, offline recovery, initial cloud save, scoped progress, two devices and friend invitations passed using fixture responses",
  );
} finally {
  await b.close();
}
