# Yeah You Podcast main channel → Facebook (CMO Graph)

**Status:** Live recipe as of 2026-12-23. Cloud only. Do not open or control Garrett's Mac screen.  
**Desk:** CMO only.  
**Schedule:** Daily on timer `cmo-yeahyou-daily` (folded with the Clips midform Spotify + Facebook check).  
**Failure:** Email Garrett at info@ using the glance format in [`daily-update-language.md`](daily-update-language.md).  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Reporting

Follow [`daily-update-language.md`](daily-update-language.md). Tag: `[Yeah You]`.

- Commit subject examples: `[Yeah You] Nothing new to post`, `[Yeah You] Posted: <Short Video Title>`, `[Yeah You] Blocked: need video in Google Drive`.
- Email subject matches the commit subject. Body: 2 to 4 short plain-English lines (What / Why if blocked / Next step if needed). No jargon, no raw stack traces, no em dashes, no raw YouTube ids in the subject.
- If nothing posted and state did not change, skip a state-only commit. Still append the Notion one-liner.

## Goal

Post public main-channel videos/episodes from `@YeahYouPodcasts` to the Yeah You Podcast Facebook Page when they are missing. Newest first. Same YouTube thumbnail when Graph accepts a cover. No hashtags, no view counts, no em dashes.

## Source and destination

| Field | Value |
| --- | --- |
| YouTube | `@YeahYouPodcasts` / `UCvTssytG0ldW4hZZf3jxKeg` |
| Pull from | `/videos` only. Skip `/shorts`. |
| Episode rule | Public non-Short uploads on `/videos` (full episodes and any non-Short midforms that land on the main channel). |
| Facebook Page | Yeah You Podcast, id `790379454169159` |
| State | [`state/yeahyou-main-fb-queue.json`](state/yeahyou-main-fb-queue.json) |

## Title rule

Set Graph `title` and `description` both to the exact YouTube title. No hashtags. No view counts. No em dashes. Skip if empty. Never ship Meta’s `TikTok video #<id>` placeholder.

## Runbook

1. Do this job on the cloud machine only. Do not open or control Garrett's Mac screen.
2. List public `/videos` on `@YeahYouPodcasts`. Skip Shorts.
3. List Facebook Page videos/reels on `790379454169159`. Match by title (and length when the live Facebook title was rewritten). Never post twice.
4. Daily check first: any new non-Short missing from the Page posts on this run, newest first.
5. Then post the next backlog item from `next_backlog`, newest first, one catch-up video per daily run unless Garrett bumps it.
6. Download a landscape file at least 1280x720 with matching duration. Never sign into YouTube and never store cookies. If cloud yt-dlp is bot-blocked, use the cloud stream path and confirm the file actually downloads here before posting. Do not use a Facebook source copy. If that fails, stop, email Garrett, and do not fall back to the Mac.
7. Publish via Graph. Prefer the YouTube maxres thumbnail as cover when the tool allows it.
8. Verify published. Append a Notion one-liner. Update the state queue.

## Audit baseline (2026-12-23, Europe/Warsaw)

- Public `/videos` non-Shorts: **6**.
- Already on Facebook in the first 100 Page videos (title/length match):  
  - `PWvXZwqX2RU` Shane Dorian on Surf Longevity…  
  - `ayZ702JXBDY` #1 FPV Pilot Hired by Marines…  
  - `K1cxo1_w_Mw` Austin Keen (Facebook title currently “Austin Keen on Kim Kardashian & the $100k Deal He Lost”)  
  - `9JL4BYDLkBQ` Parker Seidel (Facebook title currently “Parker Seidel: Cancelled in Hawaii & Hospitalized Over a Sunscreen Video”)
- Catch-up published 2026-12-23 from Drive `yeahyou-catchup-2026-12-23` (`1VA2rCvAHrFo-ZXV4TDcSn1MoePYoBok7`):  
  1. `unTxp7F823M` → `https://www.facebook.com/reel/1198461616303151/`  
  2. `IOnGC8KkEXI` → `https://www.facebook.com/reel/1811494210074948/`  
- Cloud yt-dlp remains bot-blocked; prefer Drive stage + Composio `GOOGLEDRIVE_DOWNLOAD_FILE` → Graph `file_url`.

## Non-goals

- Do not post Shorts from this channel.
- Do not post Clips-channel midforms here (see [`yeahyou-clips-to-spotify-fb-daily.md`](yeahyou-clips-to-spotify-fb-daily.md)).
- Do not post to Garrett X from this recipe.
- Do not control Garrett's Mac screen.
