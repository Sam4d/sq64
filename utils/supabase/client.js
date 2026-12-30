import { createBrowserClient } from "@supabase/ssr";
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export function createClient() {
  return createBrowserClient(url, key, {
    cookieOptions: { secure: location.protocol === "https:" },
  });
}
// Keep the player on their current page if the provider is not enabled yet.
export async function signIn(client) {
  const response = await fetch(url + "/auth/v1/settings", {
    headers: { apikey: key },
    cache: "no-store",
  });
  if (!response.ok) throw Error("Sign-in is unavailable. Try again later.");
  const { external } = await response.json();
  if (!external?.google)
    throw Error(
      "Google sign-in isn’t enabled yet. Your progress is safe on this device.",
    );
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: location.origin + "/" },
  });
  if (error) throw error;
}

export async function sendLink(client, email) {
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + "/" },
  });
  if (error) throw error;
}
