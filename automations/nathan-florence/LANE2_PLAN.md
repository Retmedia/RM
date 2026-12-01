# Lane 2 plan: Instagram to TikTok

This lane is not scheduled. Instagram would not return posts without a login, so there is no count and no downloader.

## What was tried on 2026-12-01

- `yt-dlp` on `https://www.instagram.com/nathanflorence/reels/` redirected to the Instagram login page.
- `yt-dlp` could not extract `@nathanflorence` or `@nathan_florence`. The extractor is marked broken.
- `instaloader` raised `LoginRequiredException` for both handles: redirected to the login page.
- The public web profile endpoint returned the logged-out HTML shell.

His YouTube description links `https://www.instagram.com/nathan_florence/`. Both that handle and `@nathanflorence` were blocked. No post count was invented.

## When a session exists

Garrett adds the secret `NATHAN_IG_SESSIONID` (the Instagram sessionid cookie). A later job can then:

1. List Reels and video posts from 2025-12-01 through 2026-12-01, newest first.
2. Download the file with yt-dlp and that cookie. The CDN file is the clean video, not the watermarked save-from-app copy.
3. Skip anything already on his TikTok. Match the caption plus the calendar date. A footage hash can be added once downloads work. Do not guess a match.
4. Post 5 a day through Metricool to TikTok only, at 7:00am, 10:00am, 1:00pm, 4:00pm, and 7:00pm PT, working backward to 2025-12-01.
5. Use the exact Instagram caption, including hashtags. Replace an em dash or en dash with a hyphen. Do not trim a caption to fit a limit. If TikTok or Metricool rejects the length, hold that post and do not retry it.
6. Keep a separate state file from lane 1 and lane 3. Append the same `post_log.csv` columns.
7. Default `workflow_dispatch` to dry run. A Metricool 504 or ERROR is checked against the TikTok post list once and is never posted again automatically.

Metricool body when this is built: `providers: [{"network": "tiktok"}]`, `autoPublish: true`, `tiktokData.privacyOption: PUBLIC_TO_EVERYONE`, `text` and `tiktokData.title` set to the caption above, media uploaded the same way as the Facebook lanes.

Do not turn this into a cron until a dry run with the session secret prints a real post count.
