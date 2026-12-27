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
- `[Blair Spotify] Blocked: need video in Google Drive`
- `[Blair Spotify] Posted: A Shovel Made This Wave (12.10.26)`
- `[Blair Creek Break] Posted: February Creek Trench on a Bluebird Day`
- `[Blair Creek Break] Blocked: file check failed`
- `[Blair Creek Break] Queue empty: need next 15 videos in Drive`
- `[Nathan FB] Posted: PIPELINES SCARIEST DAY OF THE WINTER SO FAR`
- `[Nathan FB] Nothing new to post`
- `[Yeah You] Nothing new to post`
- `[Lucas FB] Posted: Back to my Portuguese backyard`

Do **not** write:

- `Record Blair Facebook daily: ...`
- `posted_nothing_download_blocked`
- headlines that lead with YouTube ids like `oXW29iKz83k`

Body of the commit (if any) can keep ids for the repo. The subject line Garrett sees in email must stay clean.

## Emails to info@

Same tag + short status as the subject.

- **Subject:** `[Client Channel] Short plain-English status`
  - Example: `[Blair Spotify] Blocked: need video in Google Drive`
- **Body:** 2 to 4 short lines:
  1. What happened
  2. Why (only if blocked or skipped for a reason)
  3. Next step (only if Garrett needs to do something)
  4. Optional one-line link when something posted

No jargon. No stack traces. No em dashes. No raw signed URLs or tokens.

## When to commit state

- Commit after a real publish, a real lock change, or a blocked run that changes what the next run must know.
- If the daily run posted nothing and **state did not change**, skip a state-only commit. Still append the Notion one-liner.
- If you do commit a no-post day because state notes changed, keep the subject as clean as `[Blair FB] Nothing new to post`.
