# Skid Kids YouTube long-form → Spotify video episodes (CMO)

**Status:** Signed in on this agent as Ret Media (`info@retmediaagency.com`). Posted `California's Ocean is Steaming Hot in December!` on 2026-12-19 as a video episode, exact YouTube title, same YouTube thumbnail, length 18:31. Next backlog post is `A Shovel Made This Wave` (`CTT96FQuFjI`). The earlier Spotify episode `Homes taking it on the cliffs` was a private short clip and is not part of this backlog.  
**Desk:** CMO only.  
**Schedule:** Daily 9:00 AM America/Los_Angeles on timer `cmo-blair-spotify-daily`. This job does not post to Blair Facebook. New public long-form uploads post to Spotify on that check. The backlog posts the next older public long-form on that same daily run, one backlog video per day.  
**Failure:** Email Garrett at info@.  
**Identity:** Spotify account Ret Media, `info@retmediaagency.com`, already a member of Skid Kids. Do not use the Yeah You Podcast account. Dashboard: https://creators.spotify.com/pod/show/2OUH82gcqH6EHOjnHpvPlU/episodes  
**Show:** Skid Kids, id `2OUH82gcqH6EHOjnHpvPlU`  
**Hard rule:** Each episode uses the **exact YouTube title** and the **same YouTube thumbnail**. Do not rewrite the title. Do not invent a thumbnail.  
**Hard rule:** Do not upload, publish, edit, or delete anything on Blair's YouTube channel. This job only reads public YouTube and posts to Spotify.

## Goal

1. Backlog: start with `California's Ocean is Steaming Hot in December!` (`Emopy6D_z2A`) and keep going toward older public long-form. The backlog is the 60 public long-form videos from that start through `POV Skimboarding The Dreamland: Perfect mini Wedge in Crystal Clear water` (`KrHrIAjSlog`).
2. Daily check: look at public `@SkidKids` uploads. If a new public long-form is up and it is not already on Spotify, post it immediately on that check.
3. A new public long-form does not wait behind the backlog.
4. Each Spotify episode uses the same title and the same thumbnail as the YouTube video.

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
2. List existing Spotify episode titles. Skip any YouTube title already on the show.
3. Daily check first: list the newest public YouTube uploads. Any public long-form newer than the last check that is not on Spotify and is not the skip video gets posted on this run, newest first. Shorts and private videos are ignored.
4. Then post the next unposted backlog item from `next_backlog`, walking older through the 60. One backlog video per daily run. Skip anything already on the show. Skip `Uqsm2KjlPMk`.
5. Download that public YouTube video and its thumbnail. Use a landscape file at least 1280x720. Do not post a 640x360 Facebook copy, a square Facebook copy, or a Facebook source file. Do not sign into Blair's YouTube and do not store YouTube cookies. If this cloud machine's yt-dlp is blocked by YouTube's bot check, download the same public video with yt-dlp on the approved Mac worker, upload it privately to the Ret Media Drive transfer folder, and copy the file onto the machine that uploads to Spotify. Confirm the file is landscape at least 1280x720 and the duration matches the YouTube video before upload. If that download path is unavailable, stop and email Garrett. Do not post a lower-resolution copy.
6. Upload as a Spotify video episode. Title = exact YouTube title. Thumbnail = YouTube thumbnail (`maxresdefault` / `hqdefault`). Description = the YouTube description. Select Publish date Now before clicking Publish.
7. Verify the episode is on the show with that title and a video length that matches. Append a Notion one-liner. Move `next_backlog` to the following unposted item.

## Non-goals

- Do not post more than one backlog video per day. New public long-form found on the daily check is extra and posts on that same check.
- Do not post Shorts, private videos, or short private clips.
- Do not upload, publish, or change anything on Blair's YouTube channel.
- Do not delete the earlier `Homes taking it on the cliffs` Spotify episode unless Garrett asks.
- Do not use a different Spotify or Google account than `info@retmediaagency.com`.
- Do not store passwords, tokens, cookies, or login codes in this repo.
