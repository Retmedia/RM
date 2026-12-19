# Cursor Automations (CMO Graph on this Grok Build agent)

Recipes in this folder are specs. Live means a `subscribe_timer` on this cloud agent.

## Live on this agent

| Recipe | File | Timer | Schedule (America/Los_Angeles) |
| --- | --- | --- | --- |
| Blair YT long → FB 1:1 (+ Skid Kids Spotify daily check) | [`blair-yt-to-fb-daily.md`](blair-yt-to-fb-daily.md) + [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md) | `cmo-blair-yt-to-fb-daily` | Daily 9:00 AM PT (Spotify folded here; agent max 5 timers) |
| Creek Break merged Graph wave | [`blair-creek-break-graph-wave.md`](blair-creek-break-graph-wave.md) | `cmo-blair-creek-break-wave` | Mon + Thu 9:00 AM PT (blocked until plan/clips on VM) |
| Lucas TikTok → FB (+ new YT long check in same run) | [`lucas-tt-to-fb-daily.md`](lucas-tt-to-fb-daily.md) + [`lucas-yt-long-to-fb.md`](lucas-yt-long-to-fb.md) | `cmo-lucas-tt-to-fb-daily` | Daily 6:00 AM PT (YT long folded here; agent max 5 timers) |
| Blair 15 TikTok + 15 YT Shorts → FB | [`blair-shorts-to-fb-daily.md`](blair-shorts-to-fb-daily.md) | `cmo-blair-shorts-to-fb-daily` | Daily 7:00 AM PT |
| Blair FB Stories 10/day | [`blair-fb-stories-daily.md`](blair-fb-stories-daily.md) | `cmo-blair-fb-stories-daily` | Daily 9:30 PM PT (from that day's FB long+short posts) |
| Yeah You longforms → Garrett X (title + thumb) | [`yeahyou-x-to-garrett.md`](yeahyou-x-to-garrett.md) | `cmo-yeahyou-x-catchup` | Every 2h until queue empty, then every 3 days for new uploads. **Temporarily paused Creek Break** for the 5-timer cap. State: [`state/yeahyou-x-queue.json`](state/yeahyou-x-queue.json). Needs X `tweet.write` scope. |
| Skid Kids long-form → Spotify (title + thumb) | [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md) | folded into `cmo-blair-yt-to-fb-daily` | Daily 9:00 AM PT check. New public long-form posts immediately. `California's Ocean is Steaming Hot in December!` is posted. Next backlog is `A Shovel Made This Wave`, then older public long-form, one backlog video per day. Skip Shorts, private clips, and `Uqsm2KjlPMk`. Do not post to Blair's YouTube. If cloud yt-dlp is blocked, download on the approved Mac worker and move the file privately through the Ret Media Drive transfer folder. State: [`state/blair-spotify-queue.json`](state/blair-spotify-queue.json). |

## Cancelled (do not restore)

- Blair Snapchat / Spotlight
- Dylan YT → FB
- Xander (all)
- Trybe / Foreign Waters invites
- Blair monthly RM-drive TikTok Studio load

## Out of scope on this desk

- **Nathan Florence:** Facebook Page `325282754559050` is Graph-managed and actively posting (TikTok + YouTube titles match live Reels). No recipe/timer on this CMO Graph agent. Not in Accounts DB. Do not invent a Nathan job here unless Garrett adds one.
- CFO / CEO desks
- Metricool live queues (separate from Graph archive)

## Rules

- Failures email Garrett (info@).
- Work as info@retmediaagency.com. Facebook Graph via Composio.
- No passwords, tokens, or session files in this repo.
- HQ timezone: America/Los_Angeles.
- No em dashes, hashtags, or view counts in Facebook captions.
- **Titles are mandatory on every Facebook Reel/video.** Always set Graph `title` **and** `description` to the cleaned source caption (same string). Never publish with an empty title, and never leave Meta’s auto title `TikTok video #<id>` in place. If the source caption is empty after strip, **skip the post** — do not invent a title and do not ship the ID placeholder.
- **Spotify episodes use the same YouTube title and the same YouTube thumbnail.** Do not rewrite either one.
- **Skid Kids Spotify posts only public YouTube long-form.** Do not post Shorts or private clips. Do not upload or change anything on Blair's YouTube channel.

## Source

[`../context/ops-snapshot-2026-09-17.md`](../context/ops-snapshot-2026-09-17.md)  
[`../context/commercial-locks.md`](../context/commercial-locks.md)  
Notion: Client posting automations
