import { defineConfig, loadEnv } from "vite";
// Accept the public credentials provided by the hosting integration, too.
// Never inline a server secret into the client bundle.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const key =
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    "";
  if (key && !key.startsWith("sb_publishable_")) {
    let claims;
    try {
      claims = JSON.parse(Buffer.from(key.split(".")[1], "base64url"));
    } catch {}
    if (claims?.role !== "anon")
      throw Error(
        "Expected a Supabase publishable or anon key for the browser.",
      );
  }
  return {
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(
        env.VITE_SUPABASE_URL ||
          env.NEXT_PUBLIC_SUPABASE_URL ||
          env.SUPABASE_URL ||
          "",
      ),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(key),
    },
  };
});
