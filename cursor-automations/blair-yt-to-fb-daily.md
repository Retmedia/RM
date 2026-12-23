# Blair YT to FB 1:1 daily (CMO Graph)

**Status:** Live again 2026-12-19. Daily check for new public YouTube long-form, then post any missing long to Blair Facebook. Timer `cmo-blair-yt-to-fb-daily`. Spotify stays on its own timer and is not part of this Facebook job. Cloud only as of 2026-12-23. Do not open or control Garrett's Mac screen.  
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

1. List long-form uploads from the last 7 days on `@SkidKids` (skip Shorts). Prefer YouTube Data API via Composio; if quota is exhausted, use yt-dlp listing. Do this job on the cloud machine only. Do not open or control Garrett's Mac screen. Downloads must use yt-dlp only (never SnapTik, no watermark). Never sign into YouTube and never store cookies. If this cloud machine's yt-dlp is blocked by YouTube's bot check, use the same cloud stream path that posted the Dec 18 ocean reel: list public streams with TikHub, take a landscape stream at least 1280x720, and keep the original audio. Confirm the stream actually downloads on this cloud machine before posting. Do not hand Facebook a 640x360 progressive file. Require a landscape file at least 1280x720 whose duration matches the YouTube video. Do not use a Facebook source copy, a 640x360 file, or a square crop as the download. If the cloud download path cannot produce that file, stop and email Garrett. Do not fall back to the Mac. Do not guess titles or dates.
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

- Do not turn on Blair Snapchat, Dylan YT long, Xander, or Trybe (cancelled). Blair TikTok, Shorts, Stories, and Creek Break stay cancelled.
- Do not store passwords, tokens, or cookies in this repo.
- Do not add new Grok server routines.
- Spotify runs on [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md) and its own timer. Do not upload or change anything on Blair's YouTube channel.
