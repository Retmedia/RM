# Lucas TikTok (+ new YT long check) to Facebook daily (CMO Graph)

**Status:** Cursor cloud timer on this Grok Build agent.  
**Desk:** CMO only.  
**Schedule:** Daily 6:00 AM America/Los_Angeles.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

1. Pull from Lucas's TikTok and post missing clips to his Facebook Page as Reels. Never post twice.  
2. In the same run, check for a **new YouTube long** (see also [`lucas-yt-long-to-fb.md`](lucas-yt-long-to-fb.md)) and post it if missing. Folded into this timer because this agent maxes out at 5 live timers.

## Source and destination

- **Pull from:** TikTok `@lucasfinkrj` (verified; `@lucasfink` is a dead/wrong account). Never SnapTik. Prefer yt-dlp; AnyAPI profile-videos as listing fallback.
- **Post to:** Facebook Page id `946028488753049` (Lucas Fink) via Graph / Composio.

## Runbook

1. List recent TikTok posts (oldest-first among not-yet-posted candidates for today's queue; default one clip per morning unless the Mac queue already scheduled more).
2. Check Lucas Facebook reels + scheduled posts. Already posted = same caption/title or clearly the same video. Never post twice.
3. Download with yt-dlp. Encode 1080x1080 H.264/AAC scale-to-fill center-crop (no black bars, no blur pillars).
4. Upload as Facebook Reel. Set **both** Graph `title` and `description` to the exact TikTok caption with hashtags and view counts stripped. No em dashes. If caption is empty after strip, **skip** — never ship Meta’s `TikTok video #<id>` placeholder.
5. Verify published or scheduled, capture reel link, append one line to Notion Client posting automations.
6. Then run the Lucas new-long check from [`lucas-yt-long-to-fb.md`](lucas-yt-long-to-fb.md) (same Page). If no new long, note that and exit.

## Confirmed handles (2026-12-18)

- TikTok: `@lucasfinkrj` (1.1M+, verified). YouTube from that bio: channel `UCtEW8Gt7SXPg9mEHm5G-Pzw` (not `@LucasFink` / `UCXQ_…` which has no Videos tab).
- Prefer CDN `file_url` from AnyAPI when Composio cannot stage a local 1080×1080 encode; still strip hashtags/view counts from caption.
- When the square encode is the file to publish and Composio cannot stage it, a temporary public URL that returns the MP4 bytes directly can be used as Graph `file_url`. Confirm `video/mp4` before publish. Do not store that temporary URL.

## Last run (2026-12-28)

- Posted TikTok `7703724177244638470` “What’s your favorite wave?” as reel `1486826219752210`. State: `cursor-automations/state/lucas-tt-fb-queue.json`.
- Posted YouTube long `tj2id5I19g8` “Quebrei a clavícula no primeiro swell da temporada em Nazaré” as reel `2034347050566515`. Next newer TikTok still needs a same-video check before posting: TikTok `7704072105402453300`.

## Non-goals

- Do not touch Blair Snapchat, Dylan, Xander, Trybe (cancelled).
- Do not store tokens or cookies in this repo.
