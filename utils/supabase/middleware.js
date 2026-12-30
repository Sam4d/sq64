import { createClient } from "./server.js";
// Vite serves a static shell. Refresh cookies and verify identity on the
// authenticated API boundary, before any privileged database access.
export async function requirePlayer(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") {
    res.status(405).end();
    return;
  }
  const bearer = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (
    !bearer &&
    (req.headers["x-sq64"] !== "1" ||
      (req.headers.origin &&
        !["https://" + req.headers.host, "http://" + req.headers.host].includes(
          req.headers.origin,
        )))
  ) {
    res.status(403).json({ error: "Use the rooked app to sign in." });
    return;
  }
  try {
    const client = createClient(req, res);
    const { data, error } = await client.auth.getUser(bearer);
    if (!error && data.user) return data.user;
  } catch {
    res.status(503).json({ error: "Account service unavailable." });
    return;
  }
  res.status(401).json({ error: "Please sign in again." });
}
