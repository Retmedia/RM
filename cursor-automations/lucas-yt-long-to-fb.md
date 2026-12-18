# Lucas new YouTube long → Facebook (CMO Graph)

**Status:** Cursor cloud timer on this Grok Build agent.  
**Desk:** CMO only.  
**Schedule:** Daily 8:00 AM America/Los_Angeles (check for new long uploads; post only when one exists).  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

When Lucas publishes a **new long YouTube video**, post that video to his Facebook Page. Skip Shorts. Never post twice.

## Source and destination

- **Pull from:** YouTube channel `@LucasFink` / channel id `UCXQ_nUdfsQ7l66cOf_R6xcg` (confirm uploads playlist if API returns empty).
- **Long only:** duration ≥ 3 minutes (or clearly not a Short). Skip Shorts and clips under that floor.
- **Post to:** Facebook Page id `946028488753049` (Lucas Fink) via Graph / Composio.

## Runbook

1. List recent uploads (YouTube Data API preferred; yt-dlp flat playlist as fallback).
2. Filter to new longs not already on Lucas Facebook (match title / video id in caption when present).
3. If none, exit clean with Notion note "no new long".
4. Download with yt-dlp (best mp4). Keep native aspect for long-form Page video (do not force 1:1).
5. Upload as Facebook video/reel per Graph capability for long form. Caption = YouTube title + description first paragraph, hashtags/view counts stripped. No em dashes.
6. Verify published, capture link, Notion one-liner.

## Blockers known at setup (2026-12-18)

- `@LucasFink` channel exists but had no Videos/Shorts tabs and uploads playlist `UU…` returned 404 from this VM. Confirm the live long-form channel before first clean post.

## Non-goals

- Do not pull TikTok here (separate recipe).
- Do not store tokens or cookies in this repo.
