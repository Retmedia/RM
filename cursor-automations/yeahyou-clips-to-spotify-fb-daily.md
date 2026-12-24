# Yeah You clips → Spotify + Facebook (CMO Graph)

**Status:** Drive-first monthly batch supported 2026-12-24. Cloud only.  
**Desk:** CMO only.  
**Schedule:** Daily check or monthly batch when `RM-Monthly-Queue/YeahYou` has staged masters.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio. Drive via Composio as info@. Spotify Creators as info@ on the Yeah You show only.

## Goal

Post missing Yeah You midform clips to Facebook and/or Spotify. Prefer Drive-staged masters. Support scheduling a full month ahead. Never post twice.

## Source and destination

- **Pull from (preferred):** Drive folder `YeahYou` id `1-bnkrVBZcd7YESP3aZlSboVhvHzYunLo` under `RM-Monthly-Queue`. See [`drive-monthly-queue.md`](drive-monthly-queue.md).
- **Pull from (fallback only):** public YouTube `@YeahYouPodcastClip` `/videos` (skip Shorts). Do not attempt yt-dlp while a matching Drive master exists.
- **Post to:**
  - Facebook Page id `790379454169159` (Yeah You Podcast)
  - Spotify show id `6PSxU4X3JkRJu1qCAvvexg` when the sidecar marks Spotify as a destination
- State: [`state/yeahyou-clips-queue.json`](state/yeahyou-clips-queue.json)

## Runbook

1. List Drive masters + sidecars in the YeahYou folder. Sidecar metadata names destinations (`facebook`, `spotify`, or both) and preferred PT schedule times.
2. Deduplicate against Facebook published/scheduled posts and against Spotify episode titles.
3. Download Drive masters. Transcode to H.264 `yuv420p` on the cloud VM if Facebook or Spotify rejects AV1/VP9.
4. Facebook schedule: `FACEBOOK_PUBLISH_PAGE_REEL` with `video_state=SCHEDULED` + `scheduled_publish_time`, or publish now with `PUBLISHED`. Set `title` and `description` to the cleaned clip title. Zero hashtags, view counts, em/en dashes.
5. Spotify schedule: Creators UI on show `6PSxU4X3JkRJu1qCAvvexg`. Set **Publish date** to a future time instead of **Now** for monthly batch. Use the provided thumbnail when present.
6. Confirm each destination id by readback. Record every confirmed id in state.
7. Permanent Drive delete of the master (and its sidecars) only after **all** required destinations for that stem are confirmed. Tool: `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION` (`fileId`).

## Non-goals

- Do not use the Skid Kids Spotify Creators session for Yeah You.
- Do not open Garrett's Mac screen.
- Do not delete `RM-transfer-dec19` files from this job.
