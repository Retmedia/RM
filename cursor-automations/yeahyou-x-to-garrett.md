# Yeah You longforms → Garrett X (title + thumbnail)

**Status:** Cursor cloud timer on this Grok Build agent.  
**Account:** `@garrett_abdulla` (X user id `4741548890`).  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Post via X MCP as the connected Garrett account.

## Goal

Repurpose **longform** videos from both Yeah You YouTube channels onto Garrett's X with the **same title** and **YouTube thumbnail** (plus `youtu.be` link). Never post a title already on his profile.

## Sources

| Channel | Handle | Channel id |
| --- | --- | --- |
| Yeah You Podcast (main) | `@YeahYouPodcasts` | `UCvTssytG0ldW4hZZf3jxKeg` |
| Yeah You Podcast Clips | `@YeahYouPodcastClip` | `UCIuRME-4eyD_QDTK_oVylhg` |

- Pull from each channel's **/videos** tab (not Shorts).
- Longform = anything on `/videos` (main episodes + mid-form clips). Skip `/shorts`.

## Post format (exact)

1. Text = exact YouTube title + space + `https://youtu.be/{id}`
2. Media = YouTube thumbnail (`maxresdefault.jpg`, fallback `hqdefault.jpg`) uploaded as `tweet_image`
3. No hashtags, no view counts, no em dashes

## Dedup (required every run)

Before posting, page `@garrett_abdulla` posts and skip any video whose title already appears (HTML-unescaped match). Known already on X as of 2026-12-18:

- Shane Dorian full episode (`PWvXZwqX2RU`)
- Blair Conklin full episode (`IOnGC8KkEXI`)

## Modes

### Catch-up (every 2 hours)

Timer name: `cmo-yeahyou-x-catchup`  
Cron while PST: `0 */2 * * *` (every 2 hours UTC; fires ~12x/day).

Each fire: post **one** oldest-missing video, then stop. Update `cursor-automations/state/yeahyou-x-queue.json`. When queue is empty, **unsubscribe this catch-up timer**, restore Creek Break timer if it was paused for the 5-timer cap, and leave only the every-3-days checker (folded into daily gate below if no free timer slot).

### Ongoing (every 3 days)

After catch-up: check both channels for uploads not yet on X; post new ones (one per run unless several are overdue — still max one per fire unless Garrett bumps it). Prefer a dedicated timer when a slot is free; otherwise gate inside a daily timer using `state/yeahyou-x-queue.json` → `last_new_check` (act only when ≥ 3 days since last check).

## Runbook

1. Refresh catalogs with yt-dlp flat playlist on both `/videos` URLs.
2. Page Garrett X posts; build posted-title set.
3. Diff → missing queue (oldest first for catch-up).
4. If none: exit clean, Notion one-liner.
5. Else take next: download thumbnail, `media_upload` (`tweet_image`), `create_posts` with title + youtu.be + `media.media_ids`.
6. Append posted id to state; Notion one-liner with X status URL.

## Timer-cap note

This agent maxes at **5** live timers. Catch-up may temporarily pause `cmo-blair-creek-break-wave` (already blocked on missing assets). Restore Creek Break when catch-up completes.

## Non-goals

- Do not post Shorts.
- Do not re-upload full multi-hour video files unless Garrett changes the format away from thumbnail.
- Do not post to client Facebook Pages from this recipe.
