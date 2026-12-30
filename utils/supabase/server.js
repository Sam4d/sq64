import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";
export const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL;
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY;
export function createClient(req, res) {
  const jar = new Map(
    parseCookieHeader(req.headers.cookie || "").map((c) => [c.name, c.value]),
  );
  const pending = new Map();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll(changes) {
        for (const { name, value, options } of changes) {
          jar.set(name, value);
          pending.set(
            name,
            serializeCookieHeader(name, value, {
              ...options,
              secure:
                req.headers["x-forwarded-proto"] === "https" || options.secure,
            }),
          );
        }
        res.setHeader("Set-Cookie", [...pending.values()]);
      },
    },
  });
}
