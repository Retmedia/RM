# Cursor Automations (CMO Graph on this Grok Build agent)

Recipes in this folder are specs. Live means a `subscribe_timer` on this cloud agent.

## Live on this agent

| Recipe | File | Timer | Schedule (America/Los_Angeles) |
| --- | --- | --- | --- |
| Blair YT long → FB 1:1 | [`blair-yt-to-fb-daily.md`](blair-yt-to-fb-daily.md) | `cmo-blair-yt-to-fb-daily` | Daily 9:00 AM PT. New public long-form only. Skip Shorts. Cloud only. Do not use Garrett's Mac screen. |
| Blair Creek Break river → FB | [`blair-creek-break-graph-wave.md`](blair-creek-break-graph-wave.md) | `cmo-blair-creek-break-2d` | Every 2 days 10:00 AM PT (`0 18 */2 * *` UTC). Drive manifest `1YJ7OfjUOWVLmbRaFusRUlkOpDLnkMDtY` in folder `1P5WR5jP8Q6fJDjkJWUyAdRlxJ9yE1oHK`. Meta Graph only to Page `128821937198419`. Never Metricool / TikTok / YouTube. Separate from Blair YT→FB daily. State: [`state/blair-creek-break.json`](state/blair-creek-break.json). Helper: [`scripts/blair_creek_break_assemble.py`](scripts/blair_creek_break_assemble.py). |
| Lucas TikTok → FB (+ new YT long check in same run) | [`lucas-tt-to-fb-daily.md`](lucas-tt-to-fb-daily.md) + [`lucas-yt-long-to-fb.md`](lucas-yt-long-to-fb.md) | `cmo-lucas-tt-to-fb-daily` | Daily 6:00 AM PT (YT long folded here; agent max 5 timers) |
| Yeah You Clips midforms → Spotify + FB | [`yeahyou-clips-to-spotify-fb-daily.md`](yeahyou-clips-to-spotify-fb-daily.md) | `cmo-yeahyou-daily` | Daily 10:00 AM PT. Cloud only. Do not use Garrett's Mac screen. `@YeahYouPodcastClip` `/videos` midforms → Spotify show `6PSxU4X3JkRJu1qCAvvexg` and Facebook Page `790379454169159`. Newest first. Same YouTube thumbnail. Folded with main-channel Facebook check (agent max 5 timers). State: [`state/yeahyou-clips-queue.json`](state/yeahyou-clips-queue.json). |
| Yeah You main → FB | [`yeahyou-main-to-fb-daily.md`](yeahyou-main-to-fb-daily.md) | `cmo-yeahyou-daily` | Daily 10:00 AM PT on the same timer as Clips. `@YeahYouPodcasts` `/videos` non-Shorts → Facebook Page `790379454169159`. Newest first. State: [`state/yeahyou-main-fb-queue.json`](state/yeahyou-main-fb-queue.json). |
| Nathan Florence YT long → FB | [`nathan-yt-to-fb-daily.md`](nathan-yt-to-fb-daily.md) | `cmo-nathan-yt-to-fb-daily` | Daily 11:00 AM PT. Cloud only. Do not use Garrett's Mac screen. `@nathanflorence` `/videos` >= 3 min → Facebook Page `325282754559050`. Newest first. Same YouTube thumbnail. State: [`state/nathan-yt-fb-queue.json`](state/nathan-yt-fb-queue.json). |
| Yeah You longforms → Garrett X (title + thumb) | [`yeahyou-x-to-garrett.md`](yeahyou-x-to-garrett.md) | `cmo-yeahyou-x-catchup` | Paused awaiting X `tweet.write`. Do not restore Creek Break. State: [`state/yeahyou-x-queue.json`](state/yeahyou-x-queue.json). |
| Skid Kids long-form → Spotify (dated title + thumb) | [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md) | `cmo-blair-spotify-daily` | Daily 9:00 AM PT. Cloud only. Do not use Garrett's Mac screen. Does not post to Blair Facebook. New public long-form posts immediately. `California's Ocean is Steaming Hot in December!` is posted. `A Shovel Made This Wave (12.10.26)` is posted. `High Tide VS Low Tide: Where Did The Sand Go in Laguna Beach? (12.6.26)` is posted. Next backlog is `70mph Winds make Perfect Waves for Surfing in Laguna Beach (12.3.26)`, then older public long-form, one backlog video per day. Spotify titles drop today, right now, and this morning, then end with the Pacific YouTube post date as `(M.D.YY)`. Thumbnail stays the YouTube thumbnail. Skip Shorts, private clips, and `Uqsm2KjlPMk`. Do not post to Blair's YouTube. If the cloud download cannot produce a landscape file at least 1280x720, stop and email Garrett. State: [`state/blair-spotify-queue.json`](state/blair-spotify-queue.json). |

## Cancelled (do not restore)

- Blair Snapchat / Spotlight
- Dylan YT → FB
- Xander (all)
- Trybe / Foreign Waters invites
- Blair monthly RM-drive TikTok Studio load. Cancelled again 2026-12-19. Do not upload or schedule videos onto Blair TikTok.
- Blair Facebook Graph automations still cancelled: 15 TikTok + 15 Shorts → FB, and FB Stories 10/day. Blair YT long → FB was restored 2026-12-19 as a daily new-long check only. Creek Break river Graph wave was restored 2026-12-26 on timer `cmo-blair-creek-break-2d` (Drive manifest, every 2 days 10:00 AM PT).

## Out of scope on this desk

- CFO / CEO desks
- Metricool live queues (separate from Graph archive)
- Yeah You → Garrett X stays paused until X `tweet.write` is restored. Do not spend a timer slot on it while the three Facebook/Spotify lanes above are live.

## Rules

- Failures email Garrett (info@).
- Work as info@retmediaagency.com. Facebook Graph via Composio.
- No passwords, tokens, or session files in this repo.
- HQ timezone: America/Los_Angeles.
- No em dashes, hashtags, or view counts in Facebook captions.
- **Daily update language (required):** every GitHub commit and every email to info@ from a daily timer follows [`daily-update-language.md`](daily-update-language.md). Short plain-English one-liner with a client tag (`[Blair FB]`, `[Blair Spotify]`, `[Blair Creek Break]`, `[Lucas FB]`, `[Yeah You]`, `[Nathan FB]`). No "Record ... daily:", no raw YouTube ids in the headline, no em dashes. Email body is 2 to 4 short lines (What / Why if blocked / Next step if needed). If nothing posted and state did not change, skip a state-only commit; still log Notion.
- **Titles are mandatory on every Facebook Reel/video.** Always set Graph `title` **and** `description` to the cleaned source caption (same string). Never publish with an empty title, and never leave Meta’s auto title `TikTok video #<id>` in place. If the source caption is empty after strip, **skip the post** — do not invent a title and do not ship the ID placeholder.
- **Spotify episodes keep the same YouTube thumbnail.** New Spotify titles start from the YouTube title, remove today, right now, and this morning, rework the leftover words, and end with the Pacific date the video was posted on YouTube, as `(M.D.YY)`. Do not change the YouTube title.
- **Skid Kids Spotify posts only public YouTube long-form.** Do not post Shorts or private clips. Do not upload or change anything on Blair's YouTube channel.

## Source

[`../context/ops-snapshot-2026-09-17.md`](../context/ops-snapshot-2026-09-17.md)  
[`../context/commercial-locks.md`](../context/commercial-locks.md)  
Notion: Client posting automations
