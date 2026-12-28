# Mummble (working name)

Voice memos from people you follow. The feed ends when you have heard everyone.

## Run it

Needs Node 22.13+, `ffmpeg` and `curl`.

    npm install
    npm run model     # speech-to-text model for captions, about 105 MB
    npm start         # http://localhost:3000

`npm test` runs the server tests. Without the model everything works except captions.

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
- `PORT`, `CAPTIONS=off`, `MODEL_DIR`

Microphones only work over https (or on localhost).

## Before strangers use it

Not built: password reset, email verification, push notifications, private accounts, automatic moderation, terms and privacy pages. It runs on one machine with SQLite. That is fine for a first group, not for a big launch.

## Demo

`demo/` is the same interface with a fake server in the page. Sample audio was generated with the Piper LibriTTS-R voice (dataset CC BY 4.0). Sample captions came from this app, with misheard words corrected. Font: Gabarito (SIL OFL, `public/fonts/OFL.txt`). Check the license of the captions model (NVIDIA Parakeet TDT 110M) before a commercial launch.
