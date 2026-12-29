# Daily update language (Garrett glance format)

Use this for every GitHub commit and every email to `info@retmediaagency.com` from a CMO daily timer. Goal: Garrett can see what happened in one glance. No technical jargon. No em dashes. No raw YouTube / TikTok / Graph ids in the headline.

## Client / channel tags

| Lane | Tag |
| --- | --- |
| Blair YouTube long → Facebook | `[Blair FB]` |
| Skid Kids long → Spotify | `[Blair Spotify]` |
| Blair Creek Break river → Facebook | `[Blair Creek Break]` |
| Lucas TikTok / YT long → Facebook | `[Lucas FB]` |
| Yeah You clips / main | `[Yeah You]` |
| Nathan YouTube long → Facebook | `[Nathan FB]` |
| Cross-lane instruction / tooling changes | `[CMO Graph]` |

## GitHub commit messages

One short plain-English line. Tag at the front. Prefer title words over ids.

Examples:

- `[Blair FB] Nothing new to post`
- `[Blair FB] Nothing new to post (recent vlogs already live)`
- `[Blair FB] Posted: King Tides and LARGE Waves Slam Northern California`
- `[Blair Spotify] Posted: A Shovel Made This Wave (12.10.26)`
- `[Blair Creek Break] Posted: February Creek Trench on a Bluebird Day`
- `[Blair Creek Break] Queue empty: need next 15 videos in Drive`
- `[Nathan FB] Posted: PIPELINES SCARIEST DAY OF THE WINTER SO FAR`
- `[Nathan FB] Nothing new to post`
- `[Yeah You] Nothing new to post`
- `[Lucas FB] Posted: Back to my Portuguese backyard`
- `[CMO Graph] Daily digest rules: one email, no repeat Blocked`

Do **not** write:

- `Record Blair Facebook daily: ...`
- `posted_nothing_download_blocked`
- headlines that lead with YouTube ids like `oXW29iKz83k`

Body of the commit (if any) can keep ids for the repo. The subject line Garrett sees in email must stay clean.

## One daily digest (required)

Do **not** send a separate Blocked email per client lane on the same day.

Shared state: [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json).

Rules:

1. **At most one email per Pacific calendar day** to `info@retmediaagency.com` from all CMO timers combined.
2. **Subject:** `[CMO Graph] Daily: <N> posted, <M> waiting on Drive` (or the closest plain summary). Examples:
   - `[CMO Graph] Daily: 2 posted, 3 waiting on Drive`
   - `[CMO Graph] Daily: nothing posted, 1 needs a decision`
3. **Body:** one plain-English line per lane that needs Garrett, or that posted. No jargon. No em dashes. No raw YouTube / Graph ids in the line (title words only).
4. **If nothing posted and nothing new needs Garrett:** send **no email**. Still append the Notion one-liner for each lane that ran.
5. **Who sends the digest:** the last CMO timer fire of that Pacific day that has something to say should send it (usually Nathan at 11:00 AM PT). Earlier lanes only append lines into `cmo-garrett-digest.json` for that day. If an earlier lane is the only one with news and later lanes have already finished with nothing to add, that earlier lane may send the digest once.
6. **New day:** if `today_pacific` is an earlier date and `today_email_sent` is true, set `today_pacific` to today, clear `today_lines`, reset the counts to 0, and set `today_email_sent` to false before adding lines. If an earlier day still has unsent lines, carry them into today's digest.
7. Creek Break (every 2 days) uses the same digest file. If it posts or needs Garrett on a day with no other news, it may send the single digest for that day.

## Notified list (no repeat Blocked emails)

Keep a `notified` list in [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json).

- Email about a missing / blocked video **once**, the first day it is missing or blocked.
- After that, send **nothing** about that same item until one of these happens:
  - it posts successfully, or
  - the Drive master arrives and a new post attempt is possible, or
  - the **reason** changes (for example: waiting on Drive → stuck Facebook upload needs a decision).
- When any of those happens, clear or update that notified entry so the next digest can mention it once again if needed.
- Do **not** re-email the same "need video in Google Drive" / "download blocked" story every morning.

## Drive first and cloud download (required)

1. Always check `RM-Monthly-Queue/<Client>` on info@ Drive first.
2. Never add a paid download proxy.
3. Never sign into YouTube and never store cookies.
4. Cloud fallback: try current yt-dlp with its default clients **once** for that video on that run. If it hits the bot check or HTTP 403, stop trying for that run and record `cloud_download_blocked` (or the same meaning) on the item / digest state.
5. Do **not** retry the same failing download path every day in a way that triggers another email. The notified list covers the email side; still skip burning the same blocked path when state already says it is blocked and Drive is still empty.

## Duplicate guards (unchanged)

- Never post a video that is already live or scheduled on the destination Page / show.
- Match by normalized title and duration (within the lane's existing tolerance).
- Never invent extra posts. Never post Blair or Nathan TikTok (paused / cancelled).

## When to commit state

- Prefer **one** open PR / branch for CMO daily state and recipe updates. Update that PR instead of opening a new PR for each daily state commit.
- Commit after a real publish, a real lock / notified change, or a blocked run that changes what the next run must know.
- If the daily run posted nothing and **state did not change**, skip a state-only commit. Still append the Notion one-liner.
- If you do commit a no-post day because state notes changed, keep the subject clean (`[Blair FB] Nothing new to post` or `[CMO Graph] ...`).

## Timer renewals

Live CMO timers on this agent expire. Renew each timer (unsubscribe then re-subscribe with the same name and schedule) **at least 24 hours before** `expiresAt`. Check all five: `cmo-lucas-tt-to-fb-daily`, `cmo-blair-yt-to-fb-daily`, `cmo-blair-creek-break-2d`, `cmo-yeahyou-daily`, `cmo-nathan-yt-to-fb-daily`.
