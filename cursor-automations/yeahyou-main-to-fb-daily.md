# Yeah You Podcast main channel → Facebook (CMO Graph)

**Status:** Live recipe as of 2026-12-23. Cloud only. Do not open or control Garrett's Mac screen.  
**Desk:** CMO only.  
**Schedule:** Daily on timer `cmo-yeahyou-daily` (folded with the Clips midform Spotify + Facebook check).  
**Failure:** Append a lane line to [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json) and follow the one-digest / notified rules in [`daily-update-language.md`](daily-update-language.md).  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Reporting

Follow [`daily-update-language.md`](daily-update-language.md). Tag: `[Yeah You]`.

- Commit subject examples: `[Yeah You] Nothing new to post`, `[Yeah You] Posted: <Short Video Title>`.
- Email: one Pacific-day digest only. No repeat Blocked emails for the same missing video.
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
3. List Facebook Page videos/reels on `790379454169159`, and also the Graph scheduled queue. Before any Facebook post, also check the Metricool scheduled queue for blog `6818375` for the same footage or a matching topic, including a rewritten Facebook title. Match by title, topic, and length when the live Facebook title was rewritten. Never post twice. If Metricool cannot be read, do not Graph-post an item whose Facebook side is already marked handled in state.
4. Daily check first: any new non-Short missing from the Page posts on this run, newest first.
5. Then post the next backlog item from `next_backlog`, newest first, one catch-up video per daily run unless Garrett bumps it.
6. Drive-first from `RM-Monthly-Queue/YeahYou`. Download a landscape file at least 1280x720 with matching duration. Never sign into YouTube and never store cookies. No paid proxy. If Drive has no master, try current yt-dlp with default clients **once**. If that hits the bot check or HTTP 403, stop for this run, record the block on the notified list, and do not fall back to the Mac.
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
- Do not Graph-post a Yeah You video that is already queued on Facebook via Metricool blog `6818375`.
- Do not post Clips-channel midforms here (see [`yeahyou-clips-to-spotify-fb-daily.md`](yeahyou-clips-to-spotify-fb-daily.md)).
- Do not post to Garrett X from this recipe.
- Do not control Garrett's Mac screen.
