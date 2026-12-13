# VYORA
A mobile-first music discovery PWA designed for Cloudflare Pages.

## Music sources
- **YouTube:** search through the YouTube Data API and play only in the official visible embedded player. VYORA does not provide background playback for YouTube.
- **Independent catalogue:** Jamendo API tracks use an HTML audio element and Media Session controls. Background playback may work while Android/browser permits it; a PWA cannot guarantee playback if the OS suspends the browser. Respect each track's Creative Commons licence and attribution requirements.

Jamendo API terms currently state free API use is for non-commercial applications. Commercial use requires a separate agreement. See https://devportal.jamendo.com/api_terms_of_use.

## Deploy on Cloudflare Pages (mobile-friendly)
1. Upload the contents of this folder to a GitHub repository (keep the `functions` folder at the repository root).
2. In Cloudflare Dashboard, Workers & Pages → Create → Pages → Connect to Git.
3. Select the repository. Framework preset: **None**. Build command: leave blank. Build output directory: `/` (or `.` if the dashboard requires a relative path).
4. In Pages project → Settings → Variables and Secrets, add:
   - `YOUTUBE_API_KEY` (secret)
   - `JAMENDO_CLIENT_ID` (secret; create an app at https://devportal.jamendo.com/)
5. Redeploy after adding secrets.
6. Open the deployed `pages.dev` URL in Chrome on Android → menu → **Add to Home screen** or **Install app**.

## Notes
- No login or cloud account is used. Favourites, playlists and history are stored in this browser's localStorage. Use Export backup before clearing browser data or changing devices.
- Search APIs require credentials and have quotas/rate limits. Do not publish API secrets in frontend files or GitHub.
- The service worker caches only the app shell; it does not cache music streams or YouTube media.
- Google Fonts are loaded from Google Fonts when online; the app uses fallback fonts if unavailable.
- This is an initial build. Test both providers and verify Jamendo API access/track metadata and each track's current licence before wider distribution.
