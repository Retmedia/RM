# Blair YT to FB 1:1 daily (CMO Graph)

**Status:** Cancelled 2026-12-19 by Garrett. Do not post Blair YouTube longs to Facebook. Timer `cmo-blair-yt-to-fb-daily` is unsubscribed. Spotify posting is a separate timer and is not part of this Facebook job.  
**Desk:** CMO only. Do not touch CFO / CEO / other desks.  
**Standing go:** Garrett 2026-11-01.  
**Schedule:** Daily 9:00 AM America/Los_Angeles.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

Every morning, take Blair's new YouTube long-form uploads from the last 7 days and post any that are missing from his Facebook Page as Reels. Never post twice. Never invent extra posts.

## Source and destination

- **Pull from:** YouTube channel `@SkidKids` (not `@BlairConklin`, that handle 404s). Long-form only. Skip Shorts.
- **Post to:** Facebook Page id `128821937198419` (Blair Conklin) via Graph API / Composio.

## Runbook

1. List long-form uploads from the last 7 days on `@SkidKids` (skip Shorts). Prefer YouTube Data API via Composio; if quota is exhausted, use yt-dlp listing. Downloads must use yt-dlp only (never SnapTik, no watermark). Never sign into YouTube and never store cookies. If this cloud machine's yt-dlp is blocked by YouTube's bot check, download the same public long-form on the approved Mac worker, keep the transfer private through the Ret Media Drive transfer folder, and copy the file onto the machine that uploads to Facebook. Require a landscape file at least 1280x720 whose duration matches the YouTube video. Do not use a Facebook source copy, a 640x360 file, or a square crop as the download. If that download path is unavailable, stop and email Garrett. Do not guess titles or dates.
2. Check Blair's Facebook Page via Graph for reels and scheduled posts. Already posted = same title or clearly the same video, published or scheduled. Match by footage when titles differ. Never post twice.
3. For each missing video, oldest first:
   - Download with yt-dlp.
   - Encode 1080x1080 H.264/AAC scaled to fill then center-cropped (no black bars, no blur pillars). Check a frame for bars.
   - Upload as a Facebook Reel using the YouTube maxres thumbnail.
   - Set Graph `title` and `description` both to the exact YouTube title. No hashtags. No view counts. No em dashes. Skip if title empty.
   - If more than one is missing, post the first now and space the rest 2 hours apart.
4. Verify published or scheduled and capture the reel link. Append a one-line result to Notion Client posting automations under CMO Graph automations.

## Dry run baseline (2026-12-16)

- Only long in last 7 days (per Garrett/CMO): `CTT96FQuFjI` "A Shovel Made This Wave" (Dec 11).
- Already on the Page (posted Dec 15), including duplicate reel ids `1015084394529311` and `1473715681601649`.
- Correct first run: **posts nothing**.

## Non-goals

- Do not turn on Blair Snapchat, Dylan YT long, Xander, or Trybe (cancelled). Stories and Lucas jobs are separate recipes on this agent.
- Do not store passwords, tokens, or cookies in this repo.
- Do not add new Grok server routines.
- The same 9:00 AM PT timer also runs [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md). That Spotify step only reads public YouTube long-form and posts to Spotify. Do not upload or change anything on Blair's YouTube channel.
