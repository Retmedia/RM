# Yeah You Podcast Clips midforms → Spotify + Facebook (CMO)

**Status:** Live recipe as of 2026-12-23. Cloud only. Do not open or control Garrett's Mac screen.  
**Desk:** CMO only.  
**Schedule:** Daily on timer `cmo-yeahyou-daily` (folded with the main-channel Facebook check).  
**Failure:** Append a lane line to [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json) and follow the one-digest / notified rules in [`daily-update-language.md`](daily-update-language.md). Do not send a separate Blocked email every day for the same missing clip.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio. Spotify for Creators as the **Yeah You Podcast** account (not Skid Kids / Ret Media Skid Kids show).

## Reporting

Follow [`daily-update-language.md`](daily-update-language.md). Tag: `[Yeah You]`.

- Commit subject examples: `[Yeah You] Nothing new to post`, `[Yeah You] Posted: <Short Video Title>`.
- Email: one Pacific-day digest only. Append one plain line when something posted or a **new** missing clip needs Drive. Do not re-email clips already on the notified list.
- If nothing posted and state did not change, skip a state-only commit. Still append the Notion one-liner.

## Goal

Repurpose public midform videos from `@YeahYouPodcastClip` onto:

1. Yeah You Podcast Spotify show `6PSxU4X3JkRJu1qCAvvexg`
2. Yeah You Podcast Facebook Page `790379454169159`

Newest first. Same YouTube thumbnail where the platform supports it. No hashtags, no view counts, no em dashes on Facebook.

## Source and destinations

| Field | Value |
| --- | --- |
| YouTube | `@YeahYouPodcastClip` / `UCIuRME-4eyD_QDTK_oVylhg` |
| Pull from | `/videos` only. Skip `/shorts`. |
| Midform rule | Public non-Short uploads on `/videos` (duration typically 1 minute or longer). Skip Shorts. |
| Spotify show | Yeah You Podcast, id `6PSxU4X3JkRJu1qCAvvexg`, public https://open.spotify.com/show/6PSxU4X3JkRJu1qCAvvexg |
| Facebook Page | Yeah You Podcast, id `790379454169159` |
| State | [`state/yeahyou-clips-queue.json`](state/yeahyou-clips-queue.json) |

## Facebook title rule

Set Graph `title` and `description` both to the exact YouTube title. No hashtags. No view counts. No em dashes. Skip if the title is empty. Never ship Meta’s `TikTok video #<id>` placeholder.

## Spotify title rule

Use the exact YouTube title and the same YouTube thumbnail (`maxresdefault` / `hqdefault`). Description = the YouTube description. Publish date Now.

## Runbook

1. Do this job on the cloud machine only. Do not open or control Garrett's Mac screen.
2. List public `/videos` on `@YeahYouPodcastClip`. Skip Shorts.
3. List Spotify episode titles on show `6PSxU4X3JkRJu1qCAvvexg`. List Facebook Page videos/reels on `790379454169159`, and also the Graph scheduled queue. Before any Facebook post, also check the Metricool scheduled queue for blog `6818375` (Yeah You Podcast) for the same footage or a matching topic, including a rewritten Facebook title. Match by title, topic, and length when titles were rewritten. If Metricool cannot be read, do not Graph-post a clip whose Facebook side is already marked handled in state.
4. Daily check first: any new midform missing from Spotify or Facebook posts on this run, newest first. A clip already queued on Facebook via Metricool is handled for Facebook. Do not Graph-post it, even if the Drive file later appears. Spotify behavior stays unchanged.
5. Then post the next backlog item from `next_backlog` in the state file (one backlog midform per destination need, newest first). Prefer finishing both destinations for the same video before moving older.
6. Drive-first from `RM-Monthly-Queue/YeahYou`. Download a landscape file at least 1280x720 with matching duration. Never sign into YouTube and never store cookies. No paid proxy. If Drive has no master, try current yt-dlp with default clients **once**. If that hits the bot check or HTTP 403, stop for this run, record the block on the notified list, and do not fall back to the Mac.
7. Spotify: upload as a video episode with the YouTube thumbnail. Facebook: publish as a Reel/video with Graph title and description = YouTube title, and only after the live Page, Graph scheduled queue, and Metricool blog `6818375` queue all show the clip is absent.
8. Verify both destinations when both were required. Append a Notion one-liner. Update the state queue.

## Audit baseline (2026-12-23, Europe/Warsaw)

- Public `/videos` midforms: **12**.
- Already on Facebook (exact title match in first 100 Page videos): 11 of 12.
- Missing on Facebook: `GYqjTE5gJrI` **Why TOP Athletes Are QUITTING Competitions for YouTube (John John Florence)**.
- Already on public Spotify show page: 10 of 12.
- Missing on Spotify: `kyrqnhKVR_k` **Waves VS Million Dollar Homes in California!**, `da2MStG-pnU` **California's Beaches are GONE! Rising Sea Levels Get WORSE**.
- Cloud yt-dlp bot check blocked sample midform `znIPUQLgWr4`. Catch-up uses private Drive stage `yeahyou-catchup-2026-12-23` (`1VA2rCvAHrFo-ZXV4TDcSn1MoePYoBok7`) via Composio download → Graph/file_url.
- 2026-12-23 catch-up: Facebook `GYqjTE5gJrI` published (`https://www.facebook.com/reel/1491925969717344/`). Spotify `kyrqnhKVR_k` + `da2MStG-pnU` still blocked on cloud Creators Google auth.
- 2026-12-24 daily: still 12 public midforms. All 12 already on Facebook. Public Spotify show still missing the same two titles. Cloud Creators is signed in as Ret Media and only shows Skid Kids. Opening the Yeah You show redirects to Skid Kids. Do not publish Yeah You clips on Skid Kids. Grant `info@` access to Yeah You Podcast show `6PSxU4X3JkRJu1qCAvvexg`, or sign the cloud Creators session into the Yeah You account, before the next Spotify upload.

## Facebook queue holds (2026-12-31)

These Clips midforms are already queued on the Yeah You Podcast Facebook Page via Metricool blog `6818375`. The Graph lane must not post them to Facebook, even if the file later appears in Drive. Spotify is separate.

- `CdntLl5UA3s` **Why California's Record-Warm Ocean Is Fueling WORSE Storms**: queued Mon Jan 4, 2027, 9:00 AM PT as **Chief Meteorologist WARNS California About Record King Tides**. Spotify is already live. Do not post this clip to Spotify again.
- `dgpN-KUDdOA` **Why Climate Change Gets People SO Angry**: queued Mon Jan 4, 2027, 1:00 PM PT as **Why Climate Change Became So Political (40-Year Meteorologist)**. Spotify is already live. Do not post this clip to Spotify again.

## Non-goals

- Do not post Shorts.
- Do not Graph-post a Yeah You clip that is already queued on Facebook via Metricool.
- Do not use the Skid Kids Spotify show or account for this job.
- Do not post to Blair Facebook or Nathan Facebook from this recipe.
- Do not control Garrett's Mac screen.
