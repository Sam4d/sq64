const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = !!(url && key);
export const authReady = configured
  ? import("@supabase/supabase-js")
      .then(async ({ createClient }) => {
        const client = createClient(url, key, { auth: { flowType: "pkce" } });
        const { data } = await client.auth.getSession();
        return { client, user: data.session?.user };
      })
      .catch(() => ({}))
  : Promise.resolve({});
export async function request(op, body = {}) {
  const { client, user } = await authReady;
  const { data } = await client.auth.getSession();
  if (!user || data.session?.user.id !== user.id)
    throw Error("Please sign in again.");
  const r = await fetch("/api/social", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + data.session.access_token,
    },
    body: JSON.stringify({ ...body, op }),
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.error || "Connection unavailable.");
  return value;
}
