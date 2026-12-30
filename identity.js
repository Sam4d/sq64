export const returning = new URLSearchParams(location.search).has("code");
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = !!(url && key);
let sessionPromise;
export function accountIdentity() {
  return (sessionPromise ??= configured
    ? import("./utils/supabase/client.js")
        .then(async ({ createClient }) => {
          const client = createClient();
          const { data } = await client.auth.getSession();
          const original = data.session?.user?.id;
          client.auth.onAuthStateChange((event, session) => {
            if (
              (event === "SIGNED_OUT" || event === "SIGNED_IN") &&
              original !== session?.user?.id
            )
              location.reload();
          });
          return { client, user: data.session?.user };
        })
        .catch(() => ({}))
    : Promise.resolve({}));
}
// Guests can start playing before the auth bundle loads.
const hasSession =
  returning || /(?:^|; *)sb-[^;=]+-auth-token(?:\.\d+)?=/.test(document.cookie);
export const authReady = hasSession ? accountIdentity() : Promise.resolve({});
export async function request(op, body = {}) {
  const { client, user } = await accountIdentity();
  if (!client) throw Error("Please sign in again.");
  const { data } = await client.auth.getSession();
  if (!user || data.session?.user.id !== user.id)
    throw Error("Please sign in again.");
  const r = await fetch("/api/social", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Sq64": "1",
    },
    body: JSON.stringify({ ...body, op }),
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.error || "Connection unavailable.");
  return value;
}
