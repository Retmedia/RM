# Nathan Florence posting

Scheduled GitHub Actions for Nathan Florence (`@NathanFlorence` on YouTube). Nothing posts until this is merged to the default branch and `METRICOOL_USER_TOKEN` is set. Manual runs default to dry run.

Lane 1 and lane 3 are separate workflows. Lane 2 is a plan only. See [LANE2_PLAN.md](LANE2_PLAN.md).

Times below are America/Los_Angeles, labelled PT.

## Phase 0 (2026-12-01, 11:30am PT)

YouTube videos tab, `yt-dlp --flat-playlist` on `https://www.youtube.com/@NathanFlorence/videos`, dates from each watch page `dateText`:

| | |
| --- | --- |
| Rows on the videos tab | 468 |
| Shorts (3 minutes or less) | 16 (45 to 177 seconds) |
| Long-form | 452 |
| Oldest long-form | 2019-03-07, ONE WINTER DAY \| Surfing Pipeline and Sunset |
| Newest long-form | 2026-11-29, WORST PIPELINE PADDLE OUT ON THE BEST DAY OF THE SEASON SO FAR! |
| Long-form from 2025-12-01 through 2026-12-01 | 38 |
| In the lane 1 window at 11:30am PT | 1 (the Nov 29 video) |
| Lane 3 backlog | 451 |

The streams tab has 17 livestreams (Pipe Pro, Pipe Masters, a Q&A, and similar). None of those ids are on the videos tab. Four videos tab items say "Premiered" and are edited films, so they stay in the 452.

Instagram: blocked without a login. No count. Details in [LANE2_PLAN.md](LANE2_PLAN.md).

Metricool: userId `5223263`. This environment could not read Actions secret names (HTTP 403) and no workflow in the repo names a Metricool token, so the brand list was not called. blogId and connected networks are unknown until `METRICOOL_USER_TOKEN` is set. The live job looks up the brand whose name contains Nathan Florence and logs the blogId plus Facebook, Instagram, TikTok, and YouTube.

Reprint the YouTube table with `python summarize_catalog.py` from this folder.

## Lane 3 cadence

Backlog 451 videos, before any Facebook dedupe (the real queue is this number or smaller):

| Pace | How long it lasts |
| --- | --- |
| 1/day | 451 days (more than 12 months) |
| 1 every 2 days | 902 days |
| 2/week | 1578.5 days |

Chosen pace: **1/day**, the single value `CADENCE = "1/day"` in `nathan_lib.py`. The backlog cron still runs daily. The script posts one video only when that value says the day is due. One a day was Garrett's proposal, and it does not run out inside 12 months.

If many of these are already on the Facebook page, the queue ends sooner. Change `CADENCE` to slow it down. Allowed values: `1/day`, `1/2days`, `2/week` (Monday and Thursday PT), or `1/Ndays`.

## What gets posted

Lane 1, daily at 17:00 UTC (9:00am PT standard, 10:00am PT daylight): long-form uploads from the last 7 days that are not already on the Facebook page. Oldest first. Extra videos in the same run are scheduled 2 hours apart.

Lane 3, daily at 19:00 UTC (11:00am PT standard, 12:00pm PT daylight): the next older long-form video, newest first. It skips the last 7 days, anything lane 1 or lane 3 already recorded, and anything already on the page.

Both lanes:

- Facebook title and description are the YouTube title.
- Hashtags and a trailing view count are removed. An em dash or en dash becomes a hyphen.
- Cover image is the official YouTube `maxresdefault.jpg` when that file is a real image, otherwise `sddefault.jpg`, then `hqdefault.jpg`.
- The video file is downloaded with yt-dlp (up to 1080p) and uploaded to Metricool. Facebook type is `POST`, not a Reel.
- Shorts are 180 seconds or less. Livestream ids from the streams tab are skipped.
- A Metricool HTTP 504 or `ERROR` is not retried. The job checks the Metricool post list and, when the Graph secrets are set, the Facebook page. If the post is already there, it is logged. If it is not, the video is held in the state file until that hold is deleted by hand.

State files: `lane1_posted.json`, `lane3_posted.json`. Log: `post_log.csv` with lane, source id, title, Metricool id, time PT, and live URL. The workflow commits those files after a live run.

Dry run lists the plan and does not download, upload, post, or change state.

## Secrets

Add these under Settings, Secrets and variables, Actions. Do not commit them.

Blair's workflow already uses `FB_PAGE_ID` and `FB_PAGE_ACCESS_TOKEN` for Blair's page. Those names are not reused here.

| Name | Required | Purpose |
| --- | --- | --- |
| `METRICOOL_USER_TOKEN` | Yes, for a live post | Metricool `X-Mc-Auth` token. No existing workflow in this repo uses a Metricool secret name. |
| `NATHAN_FB_PAGE_ID` | Optional | Nathan's Facebook page id, for the Graph check after a 504 or ERROR. |
| `NATHAN_FB_PAGE_ACCESS_TOKEN` | Optional | Page token with `pages_read_engagement` and `pages_show_list`. Set both Graph secrets or neither. |
| `NATHAN_IG_SESSIONID` | Lane 2 only | Instagram session cookie. Not read by the scheduled jobs. |
| `YOUTUBE_COOKIES` | Optional | Netscape cookie file if YouTube asks yt-dlp to sign in. Listing works without it. A refused download is not marked posted, so a later run retries. |

Optional variable, not a secret: `NATHAN_METRICOOL_BLOG_ID`. Set it if the brand name does not contain "Nathan Florence". userId `5223263` is in the code.

The token needs a Metricool plan with API access. The brand needs Facebook connected for lanes 1 and 3. TikTok has to be connected before lane 2 can be built.

## Manual run

1. Open Actions.
2. Choose Nathan YouTube to Facebook daily, or Nathan YouTube backlog to Facebook.
3. Run workflow. Leave Dry run on.
4. Turn Dry run off only after the merge and the token are in place.

Pull requests run the unit tests and do not post. The schedule runs only on the repository default branch.

## Tests

`python -m unittest test_nathan_florence.py` from this folder.
