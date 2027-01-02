# Nathan Florence YouTube vlogs → Facebook (CMO Graph)

**Status:** Live recipe as of 2026-12-23. Cloud only. Do not open or control Garrett's Mac screen.  
**Desk:** CMO only. Garrett opened this lane on 2026-12-23.  
**Schedule:** Daily on timer `cmo-nathan-yt-to-fb-daily`.  
**Failure:** Append a lane line to [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json) and follow the one-digest / notified rules in [`daily-update-language.md`](daily-update-language.md). Do not send a separate Blocked email every day for the same missing video.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Reporting

Follow [`daily-update-language.md`](daily-update-language.md). Tag: `[Nathan FB]`.

- Commit subject examples: `[Nathan FB] Nothing new to post`, `[Nathan FB] Posted: <Short Video Title>`.
- Email: one Pacific-day digest only (`[CMO Graph] Daily: ...`). Append one plain line for this lane when something posted or Garrett needs a new decision. Use the notified list so the same Drive block or stuck upload is not emailed again.
- Stuck upload `PIPELINES SCARIEST DAY OF THE WINTER SO FAR` (reel `1866198305078921`, `video_status` error since 2026-12-25): Garrett approved a repost on 2026-12-30. Errored reel `1866198305078921` was deleted (not live). Live again as reel `1825270299609552`. Do **not** post a second copy while the live Graph id exists.
- If nothing posted and state did not change, skip a state-only commit. Still append the Notion one-liner.

## Goal

Repurpose Nathan Florence's public YouTube long-form vlogs onto his Facebook Page when they are missing. Newest first. Same YouTube thumbnail when Graph accepts a cover. No hashtags, no view counts, no em dashes.

## Source and destination

| Field | Value |
| --- | --- |
| YouTube | `@nathanflorence` / `UC6uX6GF5q2JxLjMkyivM2Og` |
| Pull from | `/videos` only. Skip `/shorts`. |
| Long-form rule | Public uploads on `/videos` with duration **3 minutes or longer**. Skip Shorts and sub-3-minute clips. |
| Facebook Page | Nathan Florence Profesional Surfer, id `325282754559050` |
| State | [`state/nathan-yt-fb-queue.json`](state/nathan-yt-fb-queue.json) |

## Title rule

Set Graph `title` and `description` both to the exact YouTube title. No hashtags. No view counts. No em dashes. Skip if empty. Never ship Meta’s `TikTok video #<id>` placeholder.

## Runbook

1. Do this job on the cloud machine only. Do not open or control Garrett's Mac screen.
2. List public `/videos` on `@nathanflorence`. Keep duration >= 3 minutes. Skip Shorts.
3. List Facebook Page videos/reels on `325282754559050`. Match by title (and length when titles differ). Never post twice. Ignore existing TikTok placeholder titles already on the Page; do not create new ones.
4. Daily check first: any new long-form missing from the Page posts on this run, newest first.
5. Then post the next backlog item from `next_backlog`, newest first, one catch-up video per daily run unless Garrett bumps it.
6. Drive-first from `RM-Monthly-Queue/Nathan`. Download a landscape file at least 1280x720 with matching duration. Never sign into YouTube and never store cookies. No paid proxy. If Drive has no master, try current yt-dlp with default clients **once**. If that hits the bot check or HTTP 403, stop for this run, record the block, and do not retry that same failing path in a way that triggers another email. Do not fall back to the Mac.
7. Publish via Graph with the YouTube title and, when supported, the YouTube maxres thumbnail.
8. Verify published. Append a Notion one-liner. Update the state queue.

## Audit baseline (2026-12-23, Europe/Warsaw)

- Graph access: Page `325282754559050` is managed with `CREATE_CONTENT` / `MANAGE`.
- Newest long-form `tY3BFsGJ-5w` **PIPELINE BIGGEST SET OF THE DAY AND THIS HAPPENS!** is already on the Page.
- Against the first 100 Page videos, **19 of the next 24** newest `/videos` longs (>= 3 min) were not found by title match. Highest-priority missing (newest first):
  1. `pOi--4-Rpz0` WAIMEA BAY HISTORIC DAY THE INSANE CLEAN UP SETS, RIDES AND WIPEOUTS
  2. `gH-xW50rhCE` WAIMEA BAY BIGGEST SWELL IN 10 YEARS!
  3. `kDvDGvcxla4` WORST PIPELINE PADDLE OUT ON THE BEST DAY OF THE SEASON SO FAR!
  4. `sOn_y8IDZqE` PIPELINE OPENING DAY I PADDLE OUT ON MY 7’2!
  5. `Pbhvs17DChE` THE STORM CLEARED AND THE WAVES ARRIVED!
  6. `Ci4EDzp3nM0` SURFING IN HOSSEGOR, FRANCE!
  7. `h0D9lXpFAuI` SURFING THE MENTAWAI ISLANDS NO CROWDS
  8. `-Cgm9_YHiH4` TEAHUPOO PADDLE SESSION WITH JOHN AND NATHAN FLORENCE September 16th, 2026
  9. `RK7FRVygxTc` 1 HOUR OF GIANT EMERALD WAVES AMBIENT STUDY/CAFE/SURF SHOP REEL.
  10. `5pRGPsorknQ` TRYING WAVES IN THE QUIET CORNERS OF THE MENTAWAI
  11. `epcjuOkFev8` THE “SURGEONS TABLE” LANCES RIGHT SCARIEST SECTION OF REEF!
  12. `DHPnNSTX31w` “LANCES RIGHT” CROWD GETS DESTROYED BY HUGE WAVE (HTs)
  13. `y-fjrICTRXQ` SOLO SURFING A NEW WAVE ON A REMOTE ISLAND!
  14. `dGfUSHFPFeY` NATHAN FLORENCE IMPOSSIBLE INTERVAL WORKOUT CHALLENGE FOR SURFING ENDURANCE.
  15. `yuqmJyXl7kU` NATHAN FLORENCE 5 MINUTE WORKOUT FOR STRENGTH, POWER, SPEED SURFING TRAINING.
  16. `MxVtrLWmJdI` 4 HOURS OF INCREDIBLE HUGE TEAHUPO'O WAVES…
  17. `f7ev1Rp1-Tk` HOW I TRAIN FOR WIPEOUTS LIKE THIS…INJURY UPDATE…..
  18. `YNbtk0OTngo` TAKING ON KELLYS WAVE POOL WITH KAI LENNY AND REDBULL SOAP BOX!
  19. `O5I-CFDFRBU` PUERTO ESCONDIDO BIGGEST SWELL IN 10 YEARS!
- Cloud yt-dlp bot check blocked sample `tY3BFsGJ-5w`. Catch-up needs a working cloud stream download or a private Drive stage. Do not use Garrett's Mac screen.

## Run note (2026-12-24, 11:00 AM PT)

- Newest `/videos` long is `1Ig5NlLoxYo` **PIPELINES SCARIEST DAY OF THE WINTER SO FAR, EVERYONE GOT SMOKED!** (1255s). It is not on Page `325282754559050` in the latest 100 videos.
- Cloud yt-dlp is still bot-blocked. TikHub listed a 1920x1080 stream, but the playback URL returned 403 here and did not download. Drive `RM-Monthly-Queue/Nathan` is empty.
- Posted nothing. Backlog `pOi--4-Rpz0` was not attempted. Emailed Garrett at info@.


## Run note (2026-12-25, Garrett GO — Drive batch)

- Preflight: neither title on live Page videos/scheduled. State still listed both as missing.
- Published live `1Ig5NlLoxYo` → Facebook reel `1866198305078921` ([link](https://www.facebook.com/reel/1866198305078921/)). Title+description exact. Thumbnail set from Drive. Length 1254.179s.
- Scheduled `pOi--4-Rpz0` → Facebook reel `1231289372895362` for **2026-12-25 11:00 AM PT** (`2026-12-25T19:00:00Z`). Length 741.993s. Status ready/scheduled.
- Drive masters + `manifest.json` permanently deleted from `RM-Monthly-Queue/Nathan` after Graph confirmation. Next backlog `gH-xW50rhCE`.

## Run note (2026-12-25, 11:00 AM PT)

- No new `/videos` long. Newest remains `1Ig5NlLoxYo`.
- Scheduled reel `1231289372895362` for `pOi--4-Rpz0` published at 2026-12-25 11:00 AM PT. Do not post it again.
- Reel `1866198305078921` for `1Ig5NlLoxYo` is still `video_status` error, publishing not started, and is not on the live Page list. The public reel page has no title. Do not upload a second copy while that Graph id exists.
- Live title and duration check found several older backlog titles already on the Page, including `gH-xW50rhCE` as reel `1180710657729043`. Next missing backlog is `Pbhvs17DChE`.
- Drive `RM-Monthly-Queue/Nathan` is empty. Cloud download failed, so nothing was posted. Backlog was not attempted. Emailed Garrett at info@.

## Run note (2026-12-26, 11:00 AM PT)

- No new `/videos` long. Newest remains `1Ig5NlLoxYo`.
- Reel `1866198305078921` is still `video_status` error and is not on the live Page. Do not upload a second copy while that Graph id exists.
- Waimea historic reel `1231289372895362` is live. `gH-xW50rhCE` remains on the Page as reel `1180710657729043`.
- Drive `RM-Monthly-Queue/Nathan` is empty. Cloud download failed, so nothing was posted. Backlog was not attempted. Emailed Garrett at info@.

## Run note (2026-12-31, 11:00 AM PT)

- No new `/videos` long. Newest remains `1Ig5NlLoxYo`. Short `YVNDpkKTju8` was skipped.
- Live reel `1825270299609552` is ready and published. Old errored id `1866198305078921` is gone. Scheduled queue empty. Did not post a second copy.
- Older catch-up stays on hold. Drive `RM-Monthly-Queue/Nathan` is empty. Posted nothing.
- Sent the single Pacific-day digest to info@.

## Non-goals

- Do not invent Nathan TikTok → Facebook posts here.
- Do not post Shorts or sub-3-minute clips from this recipe.
- Do not control Garrett's Mac screen.
