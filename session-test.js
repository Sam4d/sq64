// Test the HTTP middleware with an expired cookie and a local Auth fixture.
import assert from "node:assert/strict";
import { stringToBase64URL } from "@supabase/ssr";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://sq64test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fixture";
const { requirePlayer } = await import("./utils/supabase/middleware.js");
const user = { id: "local-fixture" };
const session = {
  access_token: "expired",
  refresh_token: "test-refresh",
  token_type: "bearer",
  expires_at: 1,
  user,
};
const cookie =
  "sb-sq64test-auth-token=base64-" + stringToBase64URL(JSON.stringify(session));
let status = 200,
  headers = {};
const response = {
  setHeader(k, v) {
    headers[k] = v;
  },
  status(code) {
    status = code;
    return this;
  },
  json() {},
};
const req = {
  method: "POST",
  headers: {
    cookie,
    host: "sq64.test",
    origin: "https://sq64.test",
    "x-sq64": "1",
    "x-forwarded-proto": "https",
  },
};
const calls = [];
global.fetch = async (input, init) => {
  const url = new URL(input);
  assert.equal(url.host, "sq64test.supabase.co");
  calls.push(url.pathname);
  if (url.pathname.endsWith("/token")) {
    assert.equal(JSON.parse(init.body).refresh_token, "test-refresh");
    return Response.json({
      ...session,
      access_token: "fresh",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
    });
  }
  assert.equal(url.pathname, "/auth/v1/user");
  assert.equal(new Headers(init.headers).get("authorization"), "Bearer fresh");
  return Response.json(user);
};
assert.deepEqual(await requirePlayer(req, response), user);
assert.equal(status, 200);
assert(calls.includes("/auth/v1/token") && calls.includes("/auth/v1/user"));
assert(
  headers["Set-Cookie"].some(
    (s) => s.includes("Secure") && s.includes("sb-sq64test-auth-token="),
  ),
);
req.headers.origin = "https://other.test";
await requirePlayer(req, response);
assert.equal(status, 403);
console.log(
  "Session refresh, verified user, secure cookies and cross-site rejection passed",
);

const { default: social } = await import("./netlify/functions/social.mjs");
const { default: games } = await import("./netlify/functions/games.mjs");
const origin = "https://sq64.netlify.app";
const call = (headers, body = "{}") =>
  social(
    new Request(origin + "/api/social", { method: "POST", headers, body }),
  );
assert.equal((await social(new Request(origin + "/api/social"))).status, 405);
assert.equal((await call({}, "bad")).status, 400);
assert.equal(
  (await call({ "x-sq64": "1", origin: "https://other.test" })).status,
  403,
);
assert.equal((await call({ "x-sq64": "1", origin })).status, 401);
delete process.env.SUPABASE_SECRET_KEY;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
const refreshed = await call({ "x-sq64": "1", origin, cookie });
assert.equal(refreshed.status, 503);
assert(refreshed.headers.getSetCookie().some((s) => s.includes("Secure")));
assert.equal(
  (await games(new Request(origin + "/api/games?site=invalid"))).status,
  400,
);
console.log(
  "Netlify auth responses, HTTPS cookies and game-import validation passed",
);
