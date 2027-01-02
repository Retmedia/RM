# Blair YT to FB 1:1 daily (CMO Graph)

**Status:** Live again 2026-12-19. Drive-first + hard dedupe lock 2026-12-24. Daily check for new public YouTube long-form, then post any missing long to Blair Facebook. Timer `cmo-blair-yt-to-fb-daily`. As of 2026-12-26 the same timer also runs Skid Kids Spotify after the Facebook step (agent max 5 timers; frees a slot for Creek Break). Cloud only. Do not open or control Garrett's Mac screen.  
**Desk:** CMO only. Do not touch CFO / CEO / other desks.  
**Standing go:** Garrett 2026-11-01.  
**Schedule:** Daily 9:00 AM America/Los_Angeles (Facebook first, then [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md)).  
**Failure:** Append a lane line to [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json) and follow the one-digest / notified rules in [`daily-update-language.md`](daily-update-language.md). Do not send a separate Blocked email every day for the same missing video.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio. Drive via Composio as info@.  
**State:** [`state/blair-yt-fb-queue.json`](state/blair-yt-fb-queue.json) — source of truth for already-posted YouTube ids.

## Reporting

Follow [`daily-update-language.md`](daily-update-language.md). Tag: `[Blair FB]`.

- Commit subject examples: `[Blair FB] Nothing new to post`, `[Blair FB] Posted: <Short Video Title>`.
- Email: one Pacific-day digest only (`[CMO Graph] Daily: ...`). Append one plain line when something posted or a **new** item needs Garrett. No repeat Blocked emails.
- If nothing posted and state did not change, skip a state-only commit. Still append the Notion one-liner.

## Goal

Every morning, take Blair's new YouTube long-form uploads from the last 7 days and post any that are missing from his Facebook Page as Reels. **Never post twice.** Never invent extra posts. Never delete a live Facebook video unless Garrett explicitly asks.

## Source and destination

- **Pull from (preferred):** Drive folder `Blair` id `1urjnTX3lCWxnAG_7vCZHdvmLNFGN13ll` under `RM-Monthly-Queue`. See [`drive-monthly-queue.md`](drive-monthly-queue.md) when present on the branch.
- **Pull from (fallback only):** YouTube channel `@SkidKids` (not `@BlairConklin`). Long-form only. Skip Shorts. Do not attempt yt-dlp while a matching Drive master exists.
- **Post to:** Facebook Page id `128821937198419` (Blair Conklin) via Graph API / Composio.

## Hard dedupe (mandatory before every upload)

Do these checks in order. If any check says the video is already present, **skip**, record it in `state/blair-yt-fb-queue.json` if missing, and move on. Never upload.

1. **State file:** skip if `youtube_id` is in `already_on_facebook` or `facebook_handled`, or if a normalized title matches (lowercase, strip punctuation/extra spaces, ignore trailing date suffixes).
2. **Live Facebook preflight:** list recent Page videos **and** reels on `128821937198419` (paginate far enough to cover the last 7 days of longs). Skip if the same normalized title exists, or the same duration within ±5 seconds with clearly the same footage/title. Also check Graph scheduled posts.
3. **Metricool scheduled queue:** before any Blair Facebook Graph post, also check Blair's Metricool scheduled queue for blog `6817751` for the same YouTube title, video, or matching topic (including a rewritten Facebook title). Match by title, topic, and length when titles were rewritten. If the clip is already in that queue, mark it handled for Facebook and do not Graph-post it, even if the Drive file later appears. If Metricool cannot be read, do not Graph-post an item whose Facebook side is already marked handled in state.
4. **Locked ids (as of 2026-12-26 sync):** never post again:
   - `oXW29iKz83k` → `4637246806590785` (post `128821937198419_1748533106903154`, published 2026-12-25 10:06:05 AM PT). ALREADY LIVE. Never repost.
   - `YdW82RbOyas` → `1941705440578509`
   - `ISTtz9jkyII` → `1883520912796654` (Garrett also reported historical duplicate `1579476023943614`; Graph no longer returns it; still never re-post this YouTube id)
   - `Emopy6D_z2A` → `4636297320020682`
   - `CTT96FQuFjI` → `1015084394529311` and `1473715681601649` (already doubled once)
   - `0hedJQ8xcDA` → `3249450431929733`
   - `NbMy1JVTFOA` → `1488260503236568`
   - `LUxPZK-K1bA` → `2184120268980501`
5. **Facebook queue holds (2027-01-01 evening):** Garrett is posting these via Metricool tonight. Do not Graph-post them, even if Drive files arrive. Spotify stays separate.
   - `sZPMfLAXyXo` **Flash Flooding and Beach Erosion in Laguna Beach**
   - `ujvtrIUoMyo` **160mph Winds at Mammoth Mountain: First Day of Atmospheric River hitting California**

## Upload / retry rules

- Upload **one** video at a time.
- After Graph returns success, **immediately** append the YouTube id + Facebook video id to `state/blair-yt-fb-queue.json` and commit that state before starting the next upload.
- If an upload times out, errors, or looks uncertain: **do not retry** until you re-run the live Page videos/reels preflight and confirm the first attempt did not already land. A timeout after Graph accepted the POST is the Dec 23 double-post failure mode.
- Never auto-retry `POST /videos` or `FACEBOOK_PUBLISH_PAGE_REEL` solely because the client timed out.

## Runbook

1. Read [`state/blair-yt-fb-queue.json`](state/blair-yt-fb-queue.json).
2. List Drive masters and/or last-7-day `@SkidKids` longs (skip Shorts). Cloud only. Never open Garrett's Mac.
3. Run **Hard dedupe** for each candidate, including the live Page check and Metricool blog `6817751` scheduled queue.
4. For each still-missing video, oldest first:
   - Download from Drive or cloud yt-dlp/stream path. Landscape ≥ 1280x720 with matching duration.
   - Encode 1080x1080 H.264/AAC scale-to-fill center-crop for Reels when that is the publish format.
   - Upload as a Facebook Reel only after the live Page, Graph scheduled queue, and Metricool blog `6817751` queue all show the clip is absent. Set Graph `title` and `description` both to the exact YouTube/sidecar title. No hashtags. No view counts. No em dashes. Skip if title empty.
   - Verify published. Write state immediately. Notion one-liner.
5. If more than one is missing, finish state for the first before starting the second. Space remaining publishes if needed; never parallelize two uploads of the same stem.

## Dec 23 double-post note

`ISTtz9jkyII` landed as `1883520912796654` at 10:17 AM PT. Garrett reported a second id `1579476023943614` one minute later. Root cause: no durable `blair-yt-fb-queue.json`, so a second upload path/retry could not skip by `youtube_id`. Same class of bug previously created two `CTT96FQuFjI` reels. Fix: state + live preflight + no retry without live recheck.

## Non-goals

- Do not Graph-post a Blair long that is already in `facebook_handled`, already live on the Page, or already in Metricool blog `6817751` scheduled queue.
- Do not turn on Blair Snapchat, Dylan YT long, Xander, or Trybe (cancelled). Blair TikTok, Shorts, and Stories stay cancelled. Creek Break runs on its own recipe [`blair-creek-break-graph-wave.md`](blair-creek-break-graph-wave.md) / timer `cmo-blair-creek-break-2d`. Do not fold Creek Break into this daily.
- Do not delete live Facebook videos (including any remaining Dec 23 duplicate) unless Garrett explicitly asks.
- Do not store passwords, tokens, or cookies in this repo.
- Spotify runs on [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md) after this Facebook step on the same timer. Do not mix Spotify uploads into the Facebook publish path. Do not upload or change anything on Blair's YouTube channel.
