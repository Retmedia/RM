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

- **Pull from (preferred for staged encodes / YT longs):** Drive folder `Lucas` id `1xbeNjkTP2GzxmTea1A5yXDHYHTsiAtqT` under `RM-Monthly-Queue`. See [`drive-monthly-queue.md`](drive-monthly-queue.md) and [`state/lucas-tt-fb-queue.json`](state/lucas-tt-fb-queue.json).
- **Pull from (TikTok listing):** TikTok `@lucasfinkrj` (verified; `@lucasfink` is a dead/wrong account). Never SnapTik. Prefer yt-dlp; AnyAPI profile-videos as listing fallback. Prefer a Drive-staged 1080×1080 encode when present for that clip.
- **Post to:** Facebook Page id `946028488753049` (Lucas Fink) via Graph / Composio.

## Runbook

1. List Drive masters in the Lucas folder first for any staged monthly batch. Otherwise list recent TikTok posts (oldest-first among not-yet-posted candidates for today's queue; default one clip per morning).
2. Check Lucas Facebook reels + scheduled posts. Already posted = same caption/title or clearly the same video. Never post twice.
3. Download from Drive when staged; otherwise download with yt-dlp. Encode 1080x1080 H.264/AAC scale-to-fill center-crop (no black bars, no blur pillars).
4. Publish now or schedule a month ahead: `FACEBOOK_PUBLISH_PAGE_REEL` with `video_state=PUBLISHED` or `SCHEDULED` + `scheduled_publish_time` (Unix from America/Los_Angeles). Set **both** Graph `title` and `description` to the exact TikTok/sidecar caption with hashtags and view counts stripped. No em dashes. If caption is empty after strip, **skip** — never ship Meta’s `TikTok video #<id>` placeholder.
5. Verify published or scheduled, capture reel link, record the id in state, append one line to Notion Client posting automations.
6. After confirm, permanently delete any Drive master used for that post with `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION`.
7. Then run the Lucas new-long check from [`lucas-yt-long-to-fb.md`](lucas-yt-long-to-fb.md) (same Page). If no new long, note that and exit.

## Confirmed handles (2026-12-18)

- TikTok: `@lucasfinkrj` (1.1M+, verified). YouTube from that bio: channel `UCtEW8Gt7SXPg9mEHm5G-Pzw` (not `@LucasFink` / `UCXQ_…` which has no Videos tab).
- Prefer CDN `file_url` from AnyAPI when Composio cannot stage a local 1080×1080 encode and Drive has no master; still strip hashtags/view counts from caption.
- Cloud only. Do not open Garrett's Mac screen.

## Non-goals

- Do not touch Blair Snapchat, Dylan, Xander, Trybe (cancelled).
- Do not store tokens or cookies in this repo.
