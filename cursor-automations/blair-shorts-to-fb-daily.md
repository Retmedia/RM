# Blair 15 TikTok + 15 YT Shorts → Facebook daily (CMO Graph)

**Status:** Cancelled 2026-12-19 by Garrett. Do not run. Timer `cmo-blair-shorts-to-fb-daily` is unsubscribed.  
**Desk:** CMO only.  
**Schedule:** Daily 7:00 AM America/Los_Angeles.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

Each day, land up to **15 TikTok** clips and **15 YouTube Shorts** from Blair onto Facebook Page `128821937198419` (Blair Conklin) as Reels. Skip anything already on the Page. Prefer `@solaglocal` clips when present in either source feed (title/caption match only — never invent that handle).

## Sources

- TikTok: `@blairconklin`
- YouTube Shorts: `@SkidKids` Shorts tab / recent Shorts uploads
- Prefer solaglocal when the title or caption already contains that handle; otherwise post normal Blair clips
- Never SnapTik. Prefer yt-dlp; no watermark

## Destination

- Facebook Page id `128821937198419` via Graph / Composio

## Runbook

1. List recent TikTok posts from `@blairconklin` and recent Shorts from `@SkidKids` (newest-first inventory, then take oldest-not-yet-posted up to 15 each).
2. Check Blair Facebook reels + scheduled posts. Already posted = same caption/title or clearly the same video. Never post twice.
3. Build today's queue: up to 15 TikTok + up to 15 Shorts. Prefer solaglocal-tagged items first within each bucket, then fill remaining slots.
4. Resolve a Facebook-fetchable MP4 URL (prefer AnyAPI TikTok source `anonymous-armadillo` CDN `v19.tiktokcdn-*`; for Shorts use a public yt-dlp download, itag 18 when available). Aweme play redirects often 422 on Graph — skip them. Never watermark. Never sign into YouTube and never store cookies. If this cloud machine's yt-dlp is blocked by YouTube's bot check, download the same public Short on the approved Mac worker with yt-dlp and a Node JS runtime, upload the file privately to the Ret Media Drive transfer folder, then give Graph the Composio download URL for that private file. Confirm the file has audio and matches the Short before posting. Do not post a Facebook copy when the public YouTube file is available.
5. Upload as Facebook Reels via `FACEBOOK_PUBLISH_PAGE_REEL` (`file_url` + `video_state=PUBLISHED`). Set **both** `title` and `description` to the exact source title/caption with hashtags and view counts stripped. No em dashes. If that string is empty, **skip** (never publish with blank title or Meta’s `TikTok video #<id>` placeholder).
6. Space posts across the day when the Graph schedule API allows; otherwise publish sequentially and note schedule gaps.
7. Append a one-line Notion run note with counts posted / skipped / failed.

## Non-goals

- Do not pull Creek Break long-form waves here (separate recipe).
- Do not post to Lucas or Nathan Pages.
- Do not store tokens or cookies in this repo.
