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

- **Pull from:** TikTok `@lucasfink` (confirm handle if listing fails). Never SnapTik. Prefer yt-dlp; no watermark.
- **Post to:** Facebook Page id `946028488753049` (Lucas Fink) via Graph / Composio.

## Runbook

1. List recent TikTok posts (oldest-first among not-yet-posted candidates for today's queue; default one clip per morning unless the Mac queue already scheduled more).
2. Check Lucas Facebook reels + scheduled posts. Already posted = same caption/title or clearly the same video. Never post twice.
3. Download with yt-dlp. Encode 1080x1080 H.264/AAC scale-to-fill center-crop (no black bars, no blur pillars).
4. Upload as Facebook Reel. Caption = exact TikTok caption text with hashtags and view counts stripped. No em dashes.
5. Verify published or scheduled, capture reel link, append one line to Notion Client posting automations.
6. Then run the Lucas new-long check from [`lucas-yt-long-to-fb.md`](lucas-yt-long-to-fb.md) (same Page). If no new long, note that and exit.

## Blockers known at setup (2026-12-18)

- yt-dlp listing for `@lucasfink` returned no usable video titles from this VM (possible private/embed/handle issue). Confirm the live TikTok handle before first clean post.
- TikHub Composio instant account cannot fetch user posts; do not rely on it until a full TikTok connection exists.

## Non-goals

- Do not touch Blair Snapchat, Dylan, Xander, Trybe (cancelled).
- Do not store tokens or cookies in this repo.
