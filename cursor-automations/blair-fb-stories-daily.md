# Blair Facebook Stories 10/day (CMO Graph)

**Status:** Cancelled 2026-12-19 by Garrett. Do not run. Timer `cmo-blair-fb-stories-daily` is unsubscribed.  
**Desk:** CMO only.  
**Schedule:** Daily 9:30 PM America/Los_Angeles (after that day's long + short FB posts have landed).  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

Each day, publish **10 Facebook Stories** on Blair's Page using media from **that same day's** Blair Facebook long + short posts. No Snapchat. No cross-day reuse unless the day produced fewer than 10 posts (then stop at available count — do not invent filler).

## Source and destination

- **Pull from:** Blair Facebook Page `128821937198419` posts published since midnight America/Los_Angeles today (Reels + long videos from Job1 / Shorts recipe / Creek Break if any landed today).
- **Post to:** Same Page as Stories via Graph / Composio Stories APIs.

## Runbook

1. List today's Blair Page video/reel posts (published after local midnight).
2. Cap at 10. Prefer a mix of long + short when both exist; if fewer than 10 posts today, post Stories for all available and stop.
3. For each selected post, create a Story from that post's media (reuse the already-uploaded asset when Graph allows; otherwise re-upload the same file used for the feed post).
4. Verify each Story is live. Append Notion one-liner with count.

## Cancelled prior definition

- Snapchat Stories lane is cancelled. Do not restore Snapchat posting from this recipe.

## Non-goals

- Do not pull fresh TikTok/YouTube solely for Stories — Stories reuse that day's FB posts only.
- Do not store tokens or cookies in this repo.
