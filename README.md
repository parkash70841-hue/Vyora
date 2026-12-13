# VYORA — Render edition

This is the complete VYORA project adapted from the previously supplied Cloudflare project for a single Render Node.js Web Service.

## Render setup

Create a **New → Web Service** and connect this GitHub repository (or upload these files to a repository).

- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/`

Add these environment variables in Render → Environment:

- `YOUTUBE_API_KEY` — YouTube Data API key
- Audius public discovery API — no API key required for this integration

Do not put API keys in source files or GitHub. Save the variables and redeploy.

The app serves the static PWA and the `/api/search` endpoint from the same Node server. Existing local favourites, playlists and history remain browser-local.

## Notes

- YouTube uses the official embedded player and does not provide background playback in VYORA.
- Audius playback uses the track's supplied audio URL. Playback in the background depends on Android/browser behaviour. Check each track's licence and attribution requirements.
- Audius's free API terms may restrict free use to non-commercial applications; verify the current terms before commercial use.
- Render's free web services may spin down after inactivity and take time to wake.
