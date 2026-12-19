# Blair YouTube → Spotify video episodes (CMO)

**Status:** Recipe ready. Not live until Spotify for Creators is signed in on this agent.  
**Desk:** CMO only.  
**Schedule:** Daily 5:00 AM America/Los_Angeles. One video per day.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as the Spotify account Blair invited, the one signed in on Safari. The invite landed on `info@retmediaagency.com`. Do not use the other Chrome / Yeah You Podcast account. Dashboard: https://creators.spotify.com/pod/show/2OUH82gcqH6EHOjnHpvPlU/episodes  
**Show:** Skid Kids, id `2OUH82gcqH6EHOjnHpvPlU`  
**Hard rule:** Each episode uses the **exact YouTube title** and the **same YouTube thumbnail**. Do not rewrite the title. Do not invent a thumbnail.

## Goal

1. Catch-up: post Blair's last **60** YouTube videos, **newest first**, **one per day**.
2. Stop that catch-up after 60.
3. After that, keep posting **one new** YouTube upload per day at 5:00 AM PT.
4. Each Spotify episode uses the **same title** and **same thumbnail** as the YouTube video.

## Skip forever

- `Uqsm2KjlPMk` — **30ft Waves Break Down a Pier in California** (already on Spotify as "30Ft Waves Break Down The Pacifica Pier"). Do not post it again.

## Source and destination

- **Pull from:** YouTube `@SkidKids` uploads, newest first. Include Shorts and longs.
- **Post to:** Spotify for Creators show Skid Kids as a video episode.
- Queue state: [`state/blair-spotify-queue.json`](state/blair-spotify-queue.json)

## Runbook

1. Confirm Spotify for Creators is signed in on the invited account. If the dashboard is a login page, stop and do not guess credentials.
2. List existing Spotify episode titles. Skip any YouTube title already on the show.
3. Take the next unposted item from the catch-up queue (newest first). After the 60 are done, take the newest YouTube upload that is not already on Spotify and is not the skip video.
4. Download that YouTube video and its thumbnail.
5. Upload as a Spotify video episode. Title = exact YouTube title. Thumbnail = YouTube thumbnail (`maxresdefault` / `hqdefault`).
6. Verify the episode is on the show. Append a Notion one-liner.

## Non-goals

- Do not post more than one Spotify video per day.
- Do not use a different Spotify or Google account than the invite account.
- Do not store passwords, tokens, or cookies in this repo.
