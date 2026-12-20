# Lucas new YouTube long → Facebook (CMO Graph)

**Status:** Cursor cloud timer on this Grok Build agent.  
**Desk:** CMO only.  
**Schedule:** Daily 8:00 AM America/Los_Angeles (check for new long uploads; post only when one exists).  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

When Lucas publishes a **new long YouTube video**, post that video to his Facebook Page. Skip Shorts. Never post twice.

## Source and destination

- **Pull from:** YouTube channel id `UCtEW8Gt7SXPg9mEHm5G-Pzw` (from `@lucasfinkrj` bio). Do **not** use `@LucasFink` / `UCXQ_nUdfsQ7l66cOf_R6xcg` (empty Videos tab).
- **Long only:** duration ≥ 3 minutes (or clearly not a Short). Skip Shorts and clips under that floor.
- **Post to:** Facebook Page id `946028488753049` (Lucas Fink) via Graph / Composio.

## Runbook

1. List recent uploads (YouTube Data API preferred; yt-dlp flat playlist as fallback).
2. Filter to new longs not already on Lucas Facebook (match title / video id in caption when present).
3. If none, exit clean with Notion note "no new long".
4. Download the public YouTube video with yt-dlp (best mp4). Keep native aspect for long-form Page video (do not force 1:1). Never sign into YouTube and never store cookies. If this cloud machine's yt-dlp is blocked by YouTube's bot check, download the same public video on the approved Mac worker, keep the transfer private through the Ret Media Drive transfer folder, and use a landscape file at least 1280x720 whose duration matches the YouTube video. If that path is unavailable, stop and email Garrett.
5. Upload as Facebook video/reel per Graph capability for long form. Set Graph `title` to the YouTube title and `description` to title + first paragraph (hashtags/view counts stripped). No em dashes. Never publish with empty title or Meta’s `TikTok video #<id>` placeholder.
6. Verify published, capture link, Notion one-liner.

## Notes (2026-12-18)

- Correct channel confirmed via TikTok bio → `UCtEW8Gt7SXPg9mEHm5G-Pzw`. yt-dlp flat `/videos` works. Per-video download on this cloud machine can hit YouTube's bot check; the approved Mac worker yt-dlp path downloads the public file without cookies.

## Non-goals

- Do not pull TikTok here (separate recipe).
- Do not store tokens or cookies in this repo.
