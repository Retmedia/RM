# Cursor Automations (CMO Graph on this Grok Build agent)

Recipes in this folder are specs. Live means a `subscribe_timer` on this cloud agent.

## Drive-first monthly batch (default media path)

Garrett approved 2026-12-24: Graph posting automations read staged masters from Drive before any YouTube `yt-dlp` download, can schedule a full month of posts in one batch, and permanently delete each Drive file only after every required destination id is verified and recorded.

Shared recipe: [`drive-monthly-queue.md`](drive-monthly-queue.md)  
Folder pointer: [`state/rm-monthly-queue.json`](state/rm-monthly-queue.json)

| Client folder | Drive id |
| --- | --- |
| `RM-Monthly-Queue` | `1WruOc_YBzYR881BbtVot55J0fEgerpdC` |
| `Blair` | `1urjnTX3lCWxnAG_7vCZHdvmLNFGN13ll` |
| `Nathan` | `1-I27o51zqVF_UmIjgJ7XlpKFobtmTEjT` |
| `YeahYou` | `1-bnkrVBZcd7YESP3aZlSboVhvHzYunLo` |
| `Lucas` | `1xbeNjkTP2GzxmTea1A5yXDHYHTsiAtqT` |

## Live on this agent

| Recipe | File | Timer | Schedule (America/Los_Angeles) |
| --- | --- | --- | --- |
| Blair YT long → FB 1:1 | [`blair-yt-to-fb-daily.md`](blair-yt-to-fb-daily.md) | `cmo-blair-yt-to-fb-daily` | Daily 9:00 AM PT. Prefer Drive masters in `RM-Monthly-Queue/Blair`. New public long-form only when Drive is empty. Skip Shorts. |
| Lucas TikTok → FB (+ new YT long check in same run) | [`lucas-tt-to-fb-daily.md`](lucas-tt-to-fb-daily.md) + [`lucas-yt-long-to-fb.md`](lucas-yt-long-to-fb.md) | `cmo-lucas-tt-to-fb-daily` | Daily 6:00 AM PT. Prefer Drive masters in `RM-Monthly-Queue/Lucas` for YT longs and staged TikTok encodes. |
| Yeah You longforms → Garrett X (title + thumb) | [`yeahyou-x-to-garrett.md`](yeahyou-x-to-garrett.md) | `cmo-yeahyou-x-catchup` | Every 2h until queue empty, then every 3 days for new uploads. State: [`state/yeahyou-x-queue.json`](state/yeahyou-x-queue.json). Needs X `tweet.write` scope. Do not restore Creek Break. |
| Skid Kids long-form → Spotify (dated title + thumb) | [`blair-spotify-video-daily.md`](blair-spotify-video-daily.md) | `cmo-blair-spotify-daily` | Daily 9:00 AM PT. Prefer Drive masters in `RM-Monthly-Queue/Blair`. Supports future Creators Publish date for monthly batch. Does not post to Blair Facebook. Spotify titles drop today, right now, and this morning, then end with the Pacific YouTube post date as `(M.D.YY)`. Thumbnail stays the YouTube thumbnail. Skip Shorts, private clips, and `Uqsm2KjlPMk`. Do not post to Blair's YouTube. State: [`state/blair-spotify-queue.json`](state/blair-spotify-queue.json). |

## Client Graph lanes (Drive-first)

| Client | Facebook Page | Drive folder | Recipes / state |
| --- | --- | --- | --- |
| Blair | `128821937198419` | `1urjnTX3lCWxnAG_7vCZHdvmLNFGN13ll` | FB + Spotify recipes; [`state/blair-spotify-queue.json`](state/blair-spotify-queue.json) |
| Nathan | `325282754559050` | `1-I27o51zqVF_UmIjgJ7XlpKFobtmTEjT` | [`nathan-yt-to-fb-daily.md`](nathan-yt-to-fb-daily.md); [`state/nathan-yt-fb-queue.json`](state/nathan-yt-fb-queue.json) |
| Yeah You | `790379454169159` | `1-bnkrVBZcd7YESP3aZlSboVhvHzYunLo` | [`yeahyou-clips-to-spotify-fb-daily.md`](yeahyou-clips-to-spotify-fb-daily.md), [`yeahyou-main-to-fb-daily.md`](yeahyou-main-to-fb-daily.md); [`state/yeahyou-clips-queue.json`](state/yeahyou-clips-queue.json), [`state/yeahyou-main-fb-queue.json`](state/yeahyou-main-fb-queue.json) |
| Lucas | `946028488753049` | `1xbeNjkTP2GzxmTea1A5yXDHYHTsiAtqT` | Lucas TT + YT long recipes; [`state/lucas-tt-fb-queue.json`](state/lucas-tt-fb-queue.json) |

## Cancelled (do not restore)

- Blair Snapchat / Spotlight
- Dylan YT → FB
- Xander (all)
- Trybe / Foreign Waters invites
- Blair monthly RM-drive TikTok Studio load. Cancelled again 2026-12-19. Do not upload or schedule videos onto Blair TikTok.
- Blair Facebook Graph automations still cancelled: 15 TikTok + 15 Shorts → FB, FB Stories 10/day, and Creek Break Graph wave. Blair YT long → FB was restored 2026-12-19 as a daily new-long check only.

## Rules

- Failures email Garrett (info@).
- Work as info@retmediaagency.com. Facebook Graph via Composio. Drive via Composio as info@.
- Cloud only. Do not control Garrett's Mac screen.
- No passwords, tokens, or session files in this repo.
- HQ timezone: America/Los_Angeles.
- No em dashes, hashtags, or view counts in Facebook captions.
- **Titles are mandatory on every Facebook Reel/video.** Always set Graph `title` **and** `description` to the cleaned source caption (same string). Never publish with an empty title, and never leave Meta’s auto title `TikTok video #<id>` in place. If the source caption is empty after strip, **skip the post** — do not invent a title and do not ship the ID placeholder.
- **Facebook monthly schedule:** Reels use `FACEBOOK_PUBLISH_PAGE_REEL` with `video_state=SCHEDULED` + `scheduled_publish_time` (Unix). Page videos use `FACEBOOK_CREATE_VIDEO_POST` with `published=false` + `scheduled_publish_time` (Unix, ≥ ~10 minutes ahead).
- **Spotify monthly schedule:** Creators UI Publish date can be a future date instead of Now. No Composio Spotify publish tool on this desk.
- **Drive cleanup:** Never delete before confirm. After destination id readback and `state/*.json` record, permanently delete with `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION` (`fileId`). Multi-destination files wait until all destinations are confirmed. Do not leave large masters in Trash.
- **Spotify episodes keep the same YouTube thumbnail.** New Spotify titles start from the YouTube title, remove today, right now, and this morning, rework the leftover words, and end with the Pacific date the video was posted on YouTube, as `(M.D.YY)`. Do not change the YouTube title.
- **Skid Kids Spotify posts only public YouTube long-form.** Do not post Shorts or private clips. Do not upload or change anything on Blair's YouTube channel.

## Source

[`../context/ops-snapshot-2026-09-17.md`](../context/ops-snapshot-2026-09-17.md)  
[`../context/commercial-locks.md`](../context/commercial-locks.md)  
Notion: Client posting automations  
Drive workflow: [`drive-monthly-queue.md`](drive-monthly-queue.md)
