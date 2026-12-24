# Nathan Florence YouTube long → Facebook (CMO Graph)

**Status:** Drive-first monthly batch supported 2026-12-24. Cloud only.  
**Desk:** CMO only.  
**Schedule:** Daily check or monthly batch when `RM-Monthly-Queue/Nathan` has staged masters.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio. Drive via Composio as info@.

## Goal

Post missing Nathan YouTube long-form videos to his Facebook Page. Prefer Drive-staged masters. Support scheduling a full month ahead. Never post twice.

## Source and destination

- **Pull from (preferred):** Drive folder `Nathan` id `1-I27o51zqVF_UmIjgJ7XlpKFobtmTEjT` under `RM-Monthly-Queue` (`1WruOc_YBzYR881BbtVot55J0fEgerpdC`). See [`drive-monthly-queue.md`](drive-monthly-queue.md).
- **Pull from (fallback only):** public YouTube `@nathanflorence` / channel `UC6uX6GF5q2JxLjMkyivM2Og` `/videos`, duration ≥ 3 minutes. Skip Shorts. Do not attempt yt-dlp while a matching Drive master exists.
- **Post to:** Facebook Page id `325282754559050` (Nathan Florence Profesional Surfer).
- State: [`state/nathan-yt-fb-queue.json`](state/nathan-yt-fb-queue.json)

## Runbook

1. List Drive masters in the Nathan folder (`GOOGLEDRIVE_FIND_FILE`). Pair optional `.json`/`.txt` metadata and `.jpg`/`.png` thumbs by stem.
2. Check Facebook published videos/reels and scheduled posts. Already posted = same title or clearly the same video. Never post twice.
3. For monthly batch: assign America/Los_Angeles publish times across the month per cadence. Convert each wall time to a Unix `scheduled_publish_time`.
4. Download each Drive master with `GOOGLEDRIVE_DOWNLOAD_FILE`. Keep native long-form aspect (do not force 1:1). Prefer landscape ≥ 1280x720.
5. Schedule with Graph:
   - Reels: `FACEBOOK_PUBLISH_PAGE_REEL` — `video_state=SCHEDULED`, `scheduled_publish_time=<unix>`, `title` and `description` = cleaned YouTube/sidecar title. No hashtags, view counts, or em/en dashes.
   - Page videos: `FACEBOOK_CREATE_VIDEO_POST` — `published=false`, `scheduled_publish_time=<unix>` (≥ ~10 minutes ahead), same caption rules.
6. Read back the scheduled/published video id. Record it in state together with the Drive `fileId`.
7. Permanent Drive cleanup only after confirm: `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION` with that `fileId`. Do not Trash. Do not delete before state is written.

## Non-goals

- Do not open Garrett's Mac screen.
- Do not delete files under `RM-transfer-dec19` from this job.
- Do not store tokens or cookies in this repo.
