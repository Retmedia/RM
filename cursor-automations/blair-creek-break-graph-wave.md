# Creek Break merged Graph wave (CMO Graph)

**Status:** Cursor cloud timer subscribed on this Grok Build agent. First clean cloud run is BLOCKED until plan/logs/clips are available on this VM (see Unblock).  
**Desk:** CMO only. Do not touch CFO / CEO / other desks.  
**Locked cadence (Garrett 2026-10-30):** one Creek Break post every 2 days at 10:00 AM PT, Nov 1 2026 through Apr 30 2027, no double days, from a merged plan of 91 clips (Batch 1 + Batch 2).  
**Cloud timer schedule:** Mon and Thu 9:00 AM America/Los_Angeles (window fill / reschedule run). Do not invent a different publish cadence.  
**Failure:** Email Garrett at info@.  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio.

## Goal

Each Mon/Thu run: schedule the unlogged, non-held clips whose slot falls in Meta's ~28 day scheduling window, and reschedule already-uploaded posts into their slot once in window. Idempotent. Cap about 30 submits/day. Stop on rate limits.

## Hold outs (never post)

Three green-tagged Batch 1 clips stay out:

- Racing a Bottle Down the Creek Break
- One Shovel vs the Whole Lagoon
- The Sand Dam Didn't Stand a Chance

## Caption rules

Facebook titles and descriptions never carry hashtags or view counts. Never use em dashes anywhere. Always set Graph `title` and `description` on publish; never ship empty title or Meta’s `TikTok video #<id>` placeholder.

## Page source of truth (always readable)

Facebook Page id `128821937198419`. Use Graph scheduled posts + published reels as the other source of truth even when local plan files are missing.

## Unblock (required before first clean cloud run)

Today the plan (`merged_plan.tsv`), logs, hold file, and uploader (`up_batch2.py`) live on the Grok Bot box at `~/blair-creek-fb`. Source clips live only on Garrett's Mac at `/Volumes/RM/Blair Conklin/Archive/Raw Footage/<title>.mp4`. This cloud VM cannot reach either.

Need all of the following on a path this agent can read (repo under `cursor-automations/blair-creek/` preferred for plan/logs; Dropbox or Drive for mp4s):

1. `merged_plan.tsv` (91-clip merged Batch 1 + Batch 2 plan with slot times)
2. Run / posted logs used by the box job
3. Hold file listing the three green-tagged holds (or confirm holds are only the three titles above)
4. `up_batch2.py` (or a Composio Graph equivalent of that uploader)
5. Source clips for unlogged titles in the next ~28 day window (Dropbox/Drive mirror of `/Volumes/RM/Blair Conklin/Archive/Raw Footage/`)

Do not guess slot order or invent cadence from Page history alone.

## Page queue snapshot (2026-12-16 PT)

Last Grok box run failed Dec 14. Graph scheduled list on the Page after that:

- Exactly **1** scheduled post: "Early February Creek Break Then Shorebreak Barrels" → Dec 17, 2026 10:00 AM PT (`128821937198419_1707911007632031`, reel https://www.facebook.com/reel/2210279979920849/)
- Recent published Creek Break example: "Early December Creek Break Trench Session" published Dec 15, 2026 10:00 AM PT

Queue is effectively empty beyond that single Dec 17 slot. Do not refill until the plan and clips are on this agent.

## Non-goals

- Do not turn on Blair Snapchat, Dylan YT long, Xander, or Trybe (cancelled). Stories and Lucas jobs are separate recipes on this agent.
- Do not store passwords or tokens in this repo.
- Do not add new Grok server routines.
