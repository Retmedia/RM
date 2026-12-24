# Skid Kids YouTube long-form → Spotify video episodes (CMO)

**Status:** Signed in on this agent as Ret Media (`info@retmediaagency.com`). Posted `California's Ocean is Steaming Hot in December!` on 2026-12-19 as a video episode, exact YouTube title, same YouTube thumbnail, length 18:31. That live episode keeps the old title unless Garrett asks to change it. Posted `A Shovel Made This Wave (12.10.26)` on 2026-12-20 as a 17:11 video episode with the YouTube thumbnail. Next backlog post is `High Tide VS Low Tide: Where Did The Sand Go in Laguna Beach?` (`0hedJQ8xcDA`), Spotify title `High Tide VS Low Tide: Where Did The Sand Go in Laguna Beach? (12.6.26)`. The earlier Spotify episode `Homes taking it on the cliffs` was a private short clip and is not part of this backlog.  
**Desk:** CMO only.  
**Schedule:** Daily 9:00 AM America/Los_Angeles on timer `cmo-blair-spotify-daily`. This job does not post to Blair Facebook. New public long-form uploads post to Spotify on that check. The backlog posts the next older public long-form on that same daily run, one backlog video per day.  
**Failure:** Email Garrett at info@.  
**Identity:** Spotify account Ret Media, `info@retmediaagency.com`, already a member of Skid Kids. Do not use the Yeah You Podcast account. Dashboard: https://creators.spotify.com/pod/show/2OUH82gcqH6EHOjnHpvPlU/episodes  
**Show:** Skid Kids, id `2OUH82gcqH6EHOjnHpvPlU`  
**Hard rule:** Each new Spotify episode uses the **same YouTube thumbnail**. Do not invent a thumbnail. The Spotify title starts from the YouTube title, drops time words that make an older video sound like it is from today, and ends with the date the video was posted on YouTube. See Title rule below.  
**Hard rule:** Do not upload, publish, edit, or delete anything on Blair's YouTube channel. This job only reads public YouTube and posts to Spotify.

## Goal

1. Backlog: start with `California's Ocean is Steaming Hot in December!` (`Emopy6D_z2A`) and keep going toward older public long-form. The backlog is the 60 public long-form videos from that start through `POV Skimboarding The Dreamland: Perfect mini Wedge in Crystal Clear water` (`KrHrIAjSlog`).
2. Daily check: look at public `@SkidKids` uploads. If a new public long-form is up and it is not already on Spotify, post it immediately on that check.
3. A new public long-form does not wait behind the backlog.
4. Each new Spotify episode uses the reworked dated title and the same YouTube thumbnail.

## Title rule

Use this for every Spotify post from 2026-12-20 onward.

1. Start with the YouTube title.
2. Remove `today`, `right now`, and `this morning`, including different capitalization. Rework the leftover words so the title still reads as a normal sentence. Do not leave a dangling word, a double space, or a title that still claims the video is current.
3. Append the YouTube publish date at the end, in America/Los_Angeles, as ` (M.D.YY)`. Use the Pacific calendar date of `publishedAt`, not the UTC date. Do not pad the month or day with a leading zero.
4. Keep the YouTube thumbnail unchanged.
5. Do not change a title on Blair's YouTube channel.

Examples:
- `A Shovel Made This Wave` posted on YouTube 2026-12-10 PT becomes `A Shovel Made This Wave (12.10.26)`.
- `Killer Whales Hunting in Laguna Beach Today!` posted 2026-11-22 PT becomes `Killer Whales Hunting in Laguna Beach! (11.22.26)`.
- `High Tide at the Train Tracks! Waves are Big in California Today` posted 2026-10-20 PT becomes `High Tide at the Train Tracks! Waves are Big in California (10.20.26)`.
- `Sea Cliff below Pacific Coast HWY fell in to the water This Morning` posted 2026-10-13 PT becomes `Sea Cliff below Pacific Coast HWY fell in to the water (10.13.26)`.

## What counts as long-form

- Public on `@SkidKids`.
- Duration 8 minutes or longer.
- Skip Shorts, private videos, and the short private clips.

## Skip forever

- `Uqsm2KjlPMk` — **30ft Waves Break Down a Pier in California** (already on Spotify as "30Ft Waves Break Down The Pacifica Pier"). Do not post it again.
- Shorts and private clips, including `Homes taking it on the cliffs`, `The tower got ripped out`, and `The pier did not hold`.

## Source and destination

- **Pull from (preferred):** Drive folder `Blair` id `1urjnTX3lCWxnAG_7vCZHdvmLNFGN13ll` under `RM-Monthly-Queue` (`1WruOc_YBzYR881BbtVot55J0fEgerpdC`). Optional sidecar metadata + thumb. See [`drive-monthly-queue.md`](drive-monthly-queue.md).
- **Pull from (fallback only):** public YouTube `@SkidKids` long-form, newest first from the ocean video toward older. Do not attempt yt-dlp while a matching Drive master exists.
- **Post to:** Spotify for Creators show Skid Kids as a video episode.
- Queue state: [`state/blair-spotify-queue.json`](state/blair-spotify-queue.json)

## Runbook

1. Confirm Spotify for Creators is signed in as `info@retmediaagency.com` on Skid Kids (cloud session only). If the dashboard is a login page, stop and do not guess a password. A fresh email code can be read from the info@ inbox.
2. List existing Spotify episode titles. Skip a video if its YouTube title, or its reworked dated Spotify title, is already on the show.
3. List staged masters in the Blair Drive folder first. Prefer those for monthly batch scheduling. If Drive is empty: daily check lists newest public YouTube uploads; any public long-form newer than the last check that is not on Spotify and is not the skip video gets posted on this run, newest first. Shorts and private videos are ignored.
4. Then post the next unposted backlog item from `next_backlog`, walking older through the 60. One backlog video per daily run when not running a monthly batch. Skip anything already on the show. Skip `Uqsm2KjlPMk`.
5. Download the Drive master with `GOOGLEDRIVE_DOWNLOAD_FILE` (or yt-dlp only when Drive has no master) and its thumbnail. Use a landscape file at least 1280x720. Do not post a 640x360 Facebook copy, a square Facebook copy, or a Facebook source file. Do not sign into Blair's YouTube and do not store YouTube cookies. Do not open Garrett's Mac. If cloud yt-dlp is blocked and Drive has no master, stop and email Garrett.
6. Upload as a Spotify video episode. Title = the Title rule result. Thumbnail = YouTube/sidecar thumbnail (`maxresdefault` / `hqdefault` when from YouTube). Description = the YouTube/sidecar description. For monthly batch, set Creators **Publish date** to a future date/time instead of **Now**. For a single daily post, Publish date Now is fine.
7. Verify the episode is on the show (Scheduled or Published) with that dated title and a video length that matches. Record the Spotify episode id in state. Append a Notion one-liner. Move `next_backlog` to the following unposted item when applicable.
8. Permanent Drive cleanup only after confirm: if this stem also requires Facebook, wait until Facebook is confirmed too. Then permanently delete the Drive master and matching sidecars with `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION` (`fileId`). Do not Trash. Do not delete `RM-transfer-dec19` files from this job.

## Non-goals

- Do not post more than one backlog video per day. New public long-form found on the daily check is extra and posts on that same check.
- Do not post Shorts, private videos, or short private clips.
- Do not upload, publish, or change anything on Blair's YouTube channel.
- Do not delete the earlier `Homes taking it on the cliffs` Spotify episode unless Garrett asks.
- Do not use a different Spotify or Google account than `info@retmediaagency.com`.
- Do not store passwords, tokens, cookies, or login codes in this repo.
