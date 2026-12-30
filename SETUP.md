# Running Rooked

Use Node 22 or newer. Run `npm ci`, then `npm run dev` for the local interface. Run `npm run build` for the static files and offline worker in dist. Deploy the main branch of Sam4d/sq64 to the rooked Vite project on Vercel. The API routes are served by Vercel Functions. The old sq64 project stays paused. The Vite preview server alone does not provide API routes.

## Accounts and friend games

1. Apply the SQL files in [supabase/migrations](supabase/migrations) in filename order using Supabase’s GitHub integration or SQL editor. Check the migration history first. The realtime migration lets players receive their own matches and friend requests. The server verifies all social writes. The app also polls while the lobby or game is open if realtime updates are unavailable. A signed-in player can read and write only their own training progress through row-level security.
2. Follow [Supabase’s Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). Register the Supabase callback URL with Google and save the OAuth client ID and secret in Supabase Auth. For passwordless email, enable email and configure outbound mail. Open the link in the same browser that requested it.
3. In Auth URL Configuration, set Site URL to `https://rooked.vercel.app` and allow `https://rooked.vercel.app/` as a redirect. In Google Cloud use `https://rooked.vercel.app` as the JavaScript origin. The Google redirect URI is the Supabase callback.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Rooked’s Vercel project environment for builds and functions. Local Vite builds also read these from .env.local. The equivalent VITE_ names work too. Set `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`) for server functions only. Never prefix a secret with NEXT_PUBLIC_ or VITE_. Redeploy after changes.
5. Test with two accounts. Claim different usernames in Profile. Enter the other username and select Challenge or Add friend. The recipient can accept in Profile. The sender can then choose Play now. Check turn enforcement and draw offers. Open Profile on another device to sync history and review it under Games.

The production profile uses a [Google Identity Services popup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) with the Rooked web client ID. Google returns the credential directly to the app. Supabase verifies it and creates the session. Keep the Google provider enabled with this same client ID and leave nonce verification enabled. Email links still depend on [Supabase redirect settings](https://supabase.com/docs/guides/auth/redirect-urls).

On other origins, set `VITE_GOOGLE_CLIENT_ID` to a Google web client ID registered for that origin to enable the popup. Builds without a registered ID on other origins keep the hosted OAuth flow. To test the popup locally, add `VITE_GOOGLE_CLIENT_ID=fixture` when building the account fixture below and set `GOOGLE_POPUP=1` when running the test.

The Vite browser client handles sign-in and session renewal. The social API refreshes cookies and verifies the player before accessing private tables. Guest progress remains local. Use **Copy guest training to account** in Profile to bring lessons, puzzle progress and repertoire across. Export guest games before signing in and restore them from Games afterwards.

Run `node session-test.js` to test session refresh. To test accounts without real credentials, build with `VITE_SUPABASE_URL=https://sq64test.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_fixture npx vite build --outDir dist-fixture`, run `npx vite preview --outDir dist-fixture --port 4192`, then run `URL=http://localhost:4192 node account-test.js`. Keep fixture builds out of production.

For two-player integration testing, use the same local fixture preview and run `URL=http://localhost:4192 bash test-multiplayer.sh`. Docker runs a disposable PostgreSQL database and PostgREST on loopback. The test supplies two simulated identities, exercises the actual social API in two browsers, and checks that both players receive their game in history. The script removes both containers on exit.

## Animation and testing

Saher uses the four illustrated expressions in public/saher-anime.webp. Saher.jsx defines the 320-unit SVG cutouts, facial details and reaction states. saher.css controls timing and parallax. Reduced motion retains static expressions without the animation. Set CHROME to a Chromium executable for Playwright if needed.

Run `npm test` for chess data and rule checks. Run `npx vite preview --port 4196` after building, then set URL to http://localhost:4196 and run `node ui-test.js`, `node extensions-test.js` and the other browser tests. The username import test needs access to the public chess APIs.

## Artwork

The Icy Sea PNGs in public/icy_sea were supplied by the project owner. Move badges in public/grades are adapted from ChessKitty’s MoveBadgeGlyph.svelte, copyright 2026 ChessKitty Contributors, [AGPL-3.0-or-later](https://www.gnu.org/licenses/agpl-3.0.html). The Forced badge is original to sq64.
