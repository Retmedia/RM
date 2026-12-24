# Lucas new YouTube long → Facebook (CMO Graph)

**Status:** Cursor cloud timer on this Grok Build agent.  
**Desk:** CMO only.  
**Schedule:** Daily 8:00 AM America/Los_Angeles (check for new long uploads; post only when one exists).  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

When Lucas publishes a **new long YouTube video**, post that video to his Facebook Page. Skip Shorts. Never post twice.

## Source and destination

- **Pull from (preferred):** Drive folder `Lucas` id `1xbeNjkTP2GzxmTea1A5yXDHYHTsiAtqT` under `RM-Monthly-Queue`. See [`drive-monthly-queue.md`](drive-monthly-queue.md).
- **Pull from (fallback only):** YouTube channel id `UCtEW8Gt7SXPg9mEHm5G-Pzw` (from `@lucasfinkrj` bio). Do **not** use `@LucasFink` / `UCXQ_nUdfsQ7l66cOf_R6xcg` (empty Videos tab). Do not attempt yt-dlp while a matching Drive master exists.
- **Long only:** duration ≥ 3 minutes (or clearly not a Short). Skip Shorts and clips under that floor.
- **Post to:** Facebook Page id `946028488753049` (Lucas Fink) via Graph / Composio.

## Runbook

1. List Drive masters in the Lucas folder first. Otherwise list recent YouTube uploads (YouTube Data API preferred; yt-dlp flat playlist as fallback).
2. Filter to new longs not already on Lucas Facebook (match title / video id in caption when present), including already-scheduled posts.
3. If none, exit clean with Notion note "no new long".
4. Download from Drive with `GOOGLEDRIVE_DOWNLOAD_FILE`, or yt-dlp only when Drive has no master. Keep native aspect for long-form Page video (do not force 1:1). Never sign into YouTube and never store cookies. Cloud only; do not open Garrett's Mac. If cloud yt-dlp is blocked and Drive has no master, stop and email Garrett.
5. Publish now or schedule: `FACEBOOK_PUBLISH_PAGE_REEL` (`video_state=SCHEDULED` + `scheduled_publish_time`) or `FACEBOOK_CREATE_VIDEO_POST` (`published=false` + `scheduled_publish_time`). Set Graph `title` to the YouTube/sidecar title and `description` to title + first paragraph (hashtags/view counts stripped). No em dashes. Never publish with empty title or Meta’s `TikTok video #<id>` placeholder.
6. Verify published or scheduled, capture link, record the id in state, Notion one-liner.
7. Permanent Drive delete only after confirm: `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION`.

## Notes (2026-12-18 / 2026-12-24)

- Correct channel confirmed via TikTok bio → `UCtEW8Gt7SXPg9mEHm5G-Pzw`. yt-dlp flat `/videos` works. Per-video download on this cloud machine can hit YouTube's bot check; Drive-first staging avoids that for monthly batches.

## Non-goals

- Do not pull TikTok here (separate recipe).
- Do not store tokens or cookies in this repo.
