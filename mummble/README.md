# Mummble (working name)

Voice memos from people you follow. The feed ends when you have heard everyone.

## Run it

Needs Node 22.13+, `ffmpeg` and `curl`.

    npm install
    npm run model     # speech-to-text model for captions, about 105 MB
    npm start         # http://localhost:3000

`npm test` runs the server tests. Without the model everything works except captions.
`npm run preview` packs the clickable demo into one `preview.html` file.

## Rules built in

| Rule | Where |
|---|---|
| Memos are 3 seconds or longer; the feed plays the first 60 seconds, the rest is on the person's page | `lib/config.js` |
| Home: only people you follow, plus replies to you, last 7 days, oldest first, then it stops | `/api/home` in `server.js` |
| Everyone: last 24 hours, newest first, at most 30, no ranking | `/api/everyone` |
| Replies stop at 60 seconds | `/api/notes` |
| Memos over 10 minutes go into that person's podcast feed, if they switched it on | `/feed/<username>.xml` |

Spotify and Apple read podcast feeds. Each person submits their feed address once; later episodes appear by themselves.

## Settings (environment variables)

- `APP_NAME`: the name shown in the app. The demo's name is in `demo/demo.js`.
- `PUBLIC_URL`: the https address people use. Needed for secure cookies and podcast links.
- `DATA_DIR`: database, audio, photos and videos. Put it on a disk that survives restarts and back it up.
- `ADMIN`: username that can review reports. Create that account before you set this.
- `TRUST_PROXY=1`: set only behind a host that adds `X-Forwarded-For`.
- `RESEND_API_KEY` and `MAIL_FROM` (for example `Mummble <hello@yourdomain.com>`): sends password reset emails through Resend. Without a key, reset links are printed in the server log.
- `GIPHY_API_KEY`: turns on GIF replies. The key is used from the browser, as GIPHY asks, so it is sent to logged-in people.
- `OPERATOR`, `SUPPORT_EMAIL`: your company name and contact email, shown in the terms and privacy pages.
- `LEGAL_REVIEWED=1`: hides the "draft" banner on /terms, /privacy and /guidelines once a lawyer has checked them.
- `MIN_AGE` (default 13), `BLOCKLIST` (extra comma-separated words for the filter), `BLOCKLIST_FILE`
- `PORT`, `CAPTIONS=off`, `MODEL_DIR`

Microphones only work over https (or on localhost).

## Safety and accounts

| What | How it works |
|---|---|
| Sign up | Name, username, email, password, and a box confirming age (13+) and the terms. Then a two-step welcome: follow a few people, record a first memo. |
| Password reset | "Forgot your password?" emails a one-use link that works for 60 minutes and logs out every other device. It answers the same way whether or not the account exists. |
| Private accounts | Following becomes a request. Only approved followers hear you, your memos leave Everyone, and podcast feeds are off. Going public lets everyone waiting in. |
| Replies | Voice (up to 60 seconds), typed (up to 500 characters) or a GIF. The memo's owner can delete any reply in their thread. Typed replies go through the word filter and can be reported. |
| Reports | Six reasons. Three reports from different people hide a memo until a moderator looks. |
| Word filter | `lib/filter.js` refuses slurs and threats in usernames, names, titles and group names (including spellings like n1gg3r or "k y s"), and flags captions for review. |
| Moderation | The `ADMIN` account gets a Moderation screen: listen, then clear, remove, or suspend the author. Suspended people can't log in and their memos disappear. |
| Rate limits | Sign ups, logins, resets, posts, follows, reports, laughs, searches, clips and photos are all capped per person or per IP. |
| Privacy | Download my data (JSON), delete account, one login cookie, no trackers. |
| Pages | `/terms`, `/privacy`, `/guidelines` are drafts in `lib/legal.js`. Fill the [brackets] and have a lawyer review them. |
| Hosting | `/healthz` answers `ok` for uptime checks. |

Still not built: email verification, push notifications, appeals inside the app, and native iPhone and Android apps (the web app can be added to a home screen). It runs on one machine with SQLite. That is fine for a first few thousand people, not for a big launch.

## Demo

`demo/` is the same interface with a fake server in the page. Sample audio was generated with the Piper LibriTTS-R voice (dataset CC BY 4.0). Sample captions came from this app, with misheard words corrected. Font: Gabarito (SIL OFL, `public/fonts/OFL.txt`). Check the license of the captions model (NVIDIA Parakeet TDT 110M) before a commercial launch.
