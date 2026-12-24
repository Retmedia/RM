# Yeah You main episodes → Facebook (CMO Graph)

**Status:** Drive-first monthly batch supported 2026-12-24. Cloud only.  
**Desk:** CMO only.  
**Schedule:** Daily check or monthly batch when `RM-Monthly-Queue/YeahYou` has staged main-episode masters.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio. Drive via Composio as info@.

## Goal

Post missing Yeah You full episodes to Facebook. Prefer Drive-staged masters. Support scheduling a full month ahead. Never post twice. Skip Shorts.

## Source and destination

- **Pull from (preferred):** Drive folder `YeahYou` id `1-bnkrVBZcd7YESP3aZlSboVhvHzYunLo`. See [`drive-monthly-queue.md`](drive-monthly-queue.md).
- **Pull from (fallback only):** public YouTube `@YeahYouPodcasts` `/videos`, skip Shorts. Do not attempt yt-dlp while a matching Drive master exists.
- **Post to:** Facebook Page id `790379454169159`.
- State: [`state/yeahyou-main-fb-queue.json`](state/yeahyou-main-fb-queue.json)

## Runbook

1. List Drive masters + optional sidecar metadata/thumbs.
2. Deduplicate against Facebook published and scheduled videos.
3. Download Drive masters. Keep native long-form aspect. Transcode to H.264 if needed.
4. Schedule with `FACEBOOK_CREATE_VIDEO_POST` (`published=false` + `scheduled_publish_time`) or `FACEBOOK_PUBLISH_PAGE_REEL` (`video_state=SCHEDULED` + `scheduled_publish_time`). Caption rules: cleaned title on both `title` and `description`; no hashtags, view counts, or em/en dashes.
5. Read back the scheduled/published id. Record it in state with the Drive `fileId`.
6. Permanent Drive delete only after confirm: `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION`. If the same stem also requires Spotify, wait for that destination too (see clips recipe).

## Non-goals

- Do not open Garrett's Mac screen.
- Do not change Yeah You YouTube.
- Do not store tokens in this repo.
