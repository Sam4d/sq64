# Running sq64

Use Node 22 or newer. Run `npm ci`, then `npm run dev` for the local interface. Run `npm run build` for the static files and offline worker in dist. Host functions alongside the site for public game imports and accounts. Netlify uses netlify.toml and netlify/functions. Vercel uses api directly. The Vite preview server alone does not provide API routes.

## Google accounts and friend games

1. Create a Supabase project and run [supabase.sql](supabase.sql) once in its SQL editor. The tables use row level security and are accessible only to the server role.
2. Follow [Supabase’s Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). Create a Google web OAuth client with the deployed origins and the Supabase provider callback URL. Save its client ID and secret in the Google provider settings in Supabase.
3. In Supabase Auth URL configuration, set the preferred production site and allow the exact return URLs `https://sq64-plum.vercel.app/` and `https://sq64.netlify.app/` if both serve the project.
4. Set VITE_SUPABASE_URL for builds and functions and VITE_SUPABASE_PUBLISHABLE_KEY for builds on each host. Set SUPABASE_SERVICE_ROLE_KEY as a secret for server functions only. Never expose the service key through a VITE variable or a client file. Redeploy after configuring both hosts.
5. Test with two different Google accounts. Choose handles in Profile, add the other handle, accept, invite and play. Check turn enforcement and draw offers. Open Profile on a second device to sync the history and review it under Games.

Until credentials are supplied, accounts stay disabled. Guest archives and signed-in archives are separate. To transfer guest games, export a backup before sign-in and restore it from Games after sign-in. Training preferences and course progress stay in the browser. The profile sync merges missing game records. Move grades are calculated on the device. For conflicts, preserve a backup before switching devices.

## Animation and testing

Saher uses the four illustrated expressions in public/saher-anime.webp. Saher.jsx defines the 320-unit SVG cutouts, facial details and reaction states. saher.css controls timing and parallax. Reduced motion retains static expressions without the animation. Set CHROME to a Chromium executable for Playwright if needed.

Run `npm test` for chess data and rule checks. Run `npx vite preview --port 4196` after building, then set URL to http://localhost:4196 and run `node ui-test.js`, `node extensions-test.js` and the other browser tests. The username import test needs access to the public chess APIs.

## Artwork

The Icy Sea PNGs in public/icy_sea were supplied by the project owner. Move badges in public/grades are adapted from ChessKitty’s MoveBadgeGlyph.svelte, copyright 2026 ChessKitty Contributors, [AGPL-3.0-or-later](https://www.gnu.org/licenses/agpl-3.0.html). The Forced badge is original to sq64.
