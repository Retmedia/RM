# Skid Kids YouTube long-form → Spotify video episodes (CMO)

**Status:** Signed in on this agent as Ret Media (`info@retmediaagency.com`). Posted `California's Ocean is Steaming Hot in December!` on 2026-12-19 as a video episode, exact YouTube title, same YouTube thumbnail, length 18:31. That live episode keeps the old title unless Garrett asks to change it. Posted `A Shovel Made This Wave (12.10.26)` on 2026-12-20 as a 17:11 video episode with the YouTube thumbnail. Posted `High Tide VS Low Tide: Where Did The Sand Go in Laguna Beach? (12.6.26)` on 2026-12-23 as episode `3dEyvmPpYfUdBz3CI6IKto`, video, length 32:20, same YouTube thumbnail. Posted `70mph Winds make Perfect Waves for Surfing in Laguna Beach (12.3.26)` on 2026-12-23 as episode `7CjIT6GtkfgStIPubupYKs`, video, length 23:19, same YouTube thumbnail, from the Drive file in `skid-kids-spotify-2026-12-23` (`1RS5yTVOJJ_usoTedHIoahV7nsWtM6iCf`). Next backlog post is `California Experiences 70mph Winds and 9inches of Rain` (`LUxPZK-K1bA`), Spotify title `California Experiences 70mph Winds and 9inches of Rain (12.2.26)`, Drive file `1tvs-mlG2cznzqUC2AJiECISrWgluO0Ob` in that same folder. New public long-form `Waves + King Tides cause Bluff Collapse in Laguna Beach` (`ISTtz9jkyII`, 2026-12-23 PT, about 17:39) is not on Spotify yet because the cloud machine could not download a landscape file. Post it before the next backlog video once that file is available. The earlier Spotify episode `Homes taking it on the cliffs` was a private short clip and is not part of this backlog. Cloud only as of 2026-12-23. Do not open or control Garrett's Mac screen.  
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

- **Pull from:** public YouTube `@SkidKids` long-form, newest first from the ocean video toward older.
- **Post to:** Spotify for Creators show Skid Kids as a video episode.
- Queue state: [`state/blair-spotify-queue.json`](state/blair-spotify-queue.json)

## Runbook

1. Confirm Spotify for Creators is signed in as `info@retmediaagency.com` on Skid Kids. If the dashboard is a login page, stop and do not guess a password. A fresh email code can be read from the info@ inbox.
2. List existing Spotify episode titles. Skip a video if its YouTube title, or its reworked dated Spotify title, is already on the show.
3. Daily check first: list the newest public YouTube uploads. Any public long-form newer than the last check that is not on Spotify and is not the skip video gets posted on this run, newest first. Shorts and private videos are ignored.
4. Then post the next unposted backlog item from `next_backlog`, walking older through the 60. One backlog video per daily run. Skip anything already on the show. Skip `Uqsm2KjlPMk`.
5. Do this job on the cloud machine only. Do not open or control Garrett's Mac screen. Download that public YouTube video and its thumbnail here. Use a landscape file at least 1280x720. Do not post a 640x360 Facebook copy, a square Facebook copy, or a Facebook source file. Do not sign into Blair's YouTube and do not store YouTube cookies. If this cloud machine's yt-dlp is blocked by YouTube's bot check, use the cloud stream path: list public streams, take a landscape stream at least 1280x720, and keep the original audio. Confirm the stream actually downloads on this cloud machine before upload. Confirm the file is landscape at least 1280x720 and the duration matches the YouTube video. If the cloud download path cannot produce that file, stop and email Garrett. Do not fall back to the Mac. Do not post a lower-resolution copy.
6. Upload as a Spotify video episode. Title = the Title rule result. Thumbnail = YouTube thumbnail (`maxresdefault` / `hqdefault`). Description = the YouTube description. Select Publish date Now before clicking Publish.
7. Verify the episode is on the show with that dated title and a video length that matches. Append a Notion one-liner. Move `next_backlog` to the following unposted item.

## Non-goals

- Do not post more than one backlog video per day. New public long-form found on the daily check is extra and posts on that same check.
- Do not post Shorts, private videos, or short private clips.
- Do not upload, publish, or change anything on Blair's YouTube channel.
- Do not delete the earlier `Homes taking it on the cliffs` Spotify episode unless Garrett asks.
- Do not use a different Spotify or Google account than `info@retmediaagency.com`.
- Do not store passwords, tokens, cookies, or login codes in this repo.
