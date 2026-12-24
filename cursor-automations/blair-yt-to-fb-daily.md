# Blair YT to FB 1:1 daily (CMO Graph)

**Status:** Live again 2026-12-19. Drive-first monthly batch supported 2026-12-24. Daily check for new public YouTube long-form, then post any missing long to Blair Facebook. Timer `cmo-blair-yt-to-fb-daily`. Spotify stays on its own timer and is not part of this Facebook job.  
**Desk:** CMO only. Do not touch CFO / CEO / other desks.  
**Standing go:** Garrett 2026-11-01.  
**Schedule:** Daily 9:00 AM America/Los_Angeles, or a monthly batch when Drive has staged masters.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio. Drive via Composio as info@. Cloud only. Do not open Garrett's Mac screen.

## Goal

Every morning, take Blair's new YouTube long-form uploads from the last 7 days and post any that are missing from his Facebook Page as Reels. Prefer Drive-staged masters for media. Support scheduling a full month ahead. Never post twice. Never invent extra posts.

## Source and destination

- **Pull from (preferred):** Drive folder `Blair` id `1urjnTX3lCWxnAG_7vCZHdvmLNFGN13ll` under `RM-Monthly-Queue` (`1WruOc_YBzYR881BbtVot55J0fEgerpdC`). Optional sidecar `.json`/`.txt` + `.jpg`/`.png` thumb. See [`drive-monthly-queue.md`](drive-monthly-queue.md).
- **Pull from (fallback only):** YouTube channel `@SkidKids` (not `@BlairConklin`, that handle 404s). Long-form only. Skip Shorts. Do not attempt yt-dlp while a matching Drive master exists.
- **Post to:** Facebook Page id `128821937198419` (Blair Conklin) via Graph API / Composio.

## Runbook

1. List staged masters in the Blair Drive folder first (`GOOGLEDRIVE_FIND_FILE`). If masters are present, use those bytes and sidecar titles/thumbs. Only if Drive is empty for the needed video, list long-form uploads from the last 7 days on `@SkidKids` (skip Shorts). Prefer YouTube Data API via Composio for listing; if quota is exhausted, use yt-dlp listing. Never sign into YouTube and never store cookies. Do not open Garrett's Mac. If cloud yt-dlp is blocked and Drive has no master, stop and email Garrett.
2. Check Blair's Facebook Page via Graph for reels and scheduled posts. Already posted = same title or clearly the same video, published or scheduled. Match by footage when titles differ. Never post twice.
3. For each missing video, oldest first (or full-month schedule times from sidecars / cadence):
   - Download from Drive with `GOOGLEDRIVE_DOWNLOAD_FILE`, or yt-dlp only when Drive has no master.
   - Encode 1080x1080 H.264/AAC scaled to fill then center-cropped (no black bars, no blur pillars). Check a frame for bars.
   - Schedule or publish as a Facebook Reel. Prefer monthly schedule: `FACEBOOK_PUBLISH_PAGE_REEL` with `video_state=SCHEDULED` and `scheduled_publish_time` (Unix from America/Los_Angeles). Use the YouTube/sidecar thumbnail when provided.
   - Set Graph `title` and `description` both to the exact YouTube/sidecar title. No hashtags. No view counts. No em dashes. Skip if title empty.
   - If posting now instead of scheduling and more than one is missing, post the first now and space the rest 2 hours apart.
4. Verify published or scheduled (read back the video/reel id). Record the id in state. Append a one-line result to Notion Client posting automations under CMO Graph automations.
5. Permanent Drive cleanup only after confirm: if this stem also requires Spotify, wait until Spotify is confirmed too. Then `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION` with the Drive `fileId` (and matching sidecars). Do not Trash. Do not delete `RM-transfer-dec19` files from this job.

## Dry run baseline (2026-12-16)

- Only long in last 7 days (per Garrett/CMO): `CTT96FQuFjI` "A Shovel Made This Wave" (Dec 11).
- Already on the Page (posted Dec 15), including duplicate reel ids `1015084394529311` and `1473715681601649`.
- Correct first run: **posts nothing**.

## Non-goals

- Do not turn on Blair Snapchat, Dylan YT long, Xander, or Trybe (cancelled). Blair TikTok, Shorts, Stories, and Creek Break stay cancelled.
- Do not store passwords, tokens, or cookies in this repo.
- Do not add new Grok server routines.
- Spotify runs on [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md) and its own timer. Do not upload or change anything on Blair's YouTube channel.
