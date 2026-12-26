# Lucas new YouTube long → Facebook (CMO Graph)

**Status:** Cursor cloud timer on this Grok Build agent.  
**Desk:** CMO only.  
**Schedule:** Daily 8:00 AM America/Los_Angeles (check for new long uploads; post only when one exists).  
**Failure:** Email Garrett at info@ using the glance format in [`daily-update-language.md`](daily-update-language.md).  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Reporting

Follow [`daily-update-language.md`](daily-update-language.md). Tag: `[Lucas FB]`.

- Commit subject examples: `[Lucas FB] Nothing new to post`, `[Lucas FB] Posted: <Short Video Title>`, `[Lucas FB] Blocked: need video in Google Drive`.
- Email subject matches the commit subject. Body: 2 to 4 short plain-English lines. No jargon, no em dashes, no raw YouTube ids in the subject.
- If nothing posted and state did not change, skip a state-only commit. Still append the Notion one-liner.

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
4. Do this job on the cloud machine only. Do not open or control Garrett's Mac screen. Download the public YouTube video with yt-dlp (best mp4). Keep native aspect for long-form Page video (do not force 1:1). Never sign into YouTube and never store cookies. If this cloud machine's yt-dlp is blocked by YouTube's bot check, use the cloud stream path and confirm a landscape file at least 1280x720 whose duration matches the YouTube video actually downloads here. If that cloud download fails, stop and email Garrett. Do not fall back to the Mac.
5. Upload as Facebook video/reel per Graph capability for long form. Set Graph `title` to the YouTube title and `description` to title + first paragraph (hashtags/view counts stripped). No em dashes. Never publish with empty title or Meta’s `TikTok video #<id>` placeholder.
6. Verify published, capture link, Notion one-liner.

## Notes (2026-12-18)

- Correct channel confirmed via TikTok bio → `UCtEW8Gt7SXPg9mEHm5G-Pzw`. yt-dlp flat `/videos` works. Per-video download on this cloud machine can hit YouTube's bot check. As of 2026-12-23 this job stays on the cloud machine and does not use Garrett's Mac screen.

## Non-goals

- Do not pull TikTok here (separate recipe).
- Do not store tokens or cookies in this repo.
