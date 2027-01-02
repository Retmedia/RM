# Blair Creek Break river → Facebook Graph (CMO Graph)

**Status:** Live 2026-12-26. Garrett voice-call approval. Drive-manifest monthly queue. Cloud only. Do not open or control Garrett's Mac screen.  
**Desk:** CMO only. Do not touch CFO / CEO / other desks.  
**Timer:** `cmo-blair-creek-break-2d` (live; subscription id assigned 2026-12-26).  
**Schedule:** Every 2 days at 10:00 AM America/Los_Angeles (`0 18 */2 * *` UTC). One video per fire. Do not publish off-timer. First post is the next scheduled 10:00 AM PT slot after setup (no publish during setup).  
**Failure:** Append a lane line to [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json) and follow the one-digest / notified rules in [`daily-update-language.md`](daily-update-language.md).  
**Identity:** Work as info@retmediaagency.com. Facebook Graph via Composio. Drive via Composio as info@.  
**State:** [`state/blair-creek-break.json`](state/blair-creek-break.json)

## Reporting

Follow [`daily-update-language.md`](daily-update-language.md). Tag: `[Blair Creek Break]`.

- Commit subject examples:
  - `[Blair Creek Break] Posted: <Title>`
  - `[Blair Creek Break] Queue empty: need next 15 videos in Drive`
- Email: one Pacific-day digest only. Append one plain line for a post, a file-check failure, or a queue-empty need. Do not repeat the same Blocked reason every fire while it stays on the notified list.
- If nothing posted and state did not change, skip a state-only commit. Still append the Notion one-liner.

## Goal

Post the next unposted Creek Break river clip from the Drive manifest to Blair's Facebook Page via Meta Graph. Never post twice. Never touch Metricool, TikTok (hard stop), or YouTube (hard stop). Keep completely separate from [`blair-yt-to-fb-daily.md`](blair-yt-to-fb-daily.md) / timer `cmo-blair-yt-to-fb-daily`.

## Source and destination

| Field | Value |
| --- | --- |
| Drive folder | `RM-Monthly-Queue/Blair/Creek-Break` id `1P5WR5jP8Q6fJDjkJWUyAdRlxJ9yE1oHK` |
| Manifest | `manifest.json` Drive file id `1YJ7OfjUOWVLmbRaFusRUlkOpDLnkMDtY` |
| Queue size | 15 videos in order (`index` 1..15) |
| Facebook Page | Blair Conklin, id `128821937198419` |
| Helper | [`scripts/blair_creek_break_assemble.py`](scripts/blair_creek_break_assemble.py) |

Each manifest entry has `index`, `filename`, `title` (already clean), `sha256`, `size_bytes`, and `drive_file_ids` (1 whole-file id for index 1, or ordered ~95 MB `.part_aa..` chunk ids for indexes 2..15).

## Title rule

Set Graph `title` and `description` both to the exact `title` from `manifest.json`. No hashtags. No view counts. No em dashes. Skip if empty. Never ship Meta’s `TikTok video #<id>` placeholder.

## Hard stops

- Never Metricool.
- Never TikTok (Blair TikTok is a hard stop: 3/5 strikes).
- Never YouTube (do not upload, schedule, or change anything on Blair's YouTube).
- Never fold into `cmo-blair-yt-to-fb-daily`.
- Never publish during a setup-only run. First post fires on the next scheduled 10:00 AM PT slot.

## Leftover index-1 parts (delete after index 1 is live)

Index 1 publishes from whole-file Drive id `1Bv-4RAyEsZ7aKVypi0NjY1-vGfXLZOyk`. After that publish is confirmed live, also permanently delete these leftover chunks still in folder `1P5WR5jP8Q6fJDjkJWUyAdRlxJ9yE1oHK`:

- `01_February Creek Trench on a Bluebird Day.mp4.part_aa` → `1ptD8__CLcgvUGDOYEYwVa5RiHXADQGc_`
- `01_February Creek Trench on a Bluebird Day.mp4.part_ab` → `1DUeLXl9-5yXh3W6-BBfgHdZK2bA-iYMY`
- `01_February Creek Trench on a Bluebird Day.mp4.part_ac` → `1xlmefXyhCmZ8TiedJaQtieY9aF798IFq`

## Runbook (every timer fire)

1. Do this job on the cloud machine only. Do not open or control Garrett's Mac screen.
2. Download `manifest.json` from Drive id `1YJ7OfjUOWVLmbRaFusRUlkOpDLnkMDtY` via Composio `GOOGLEDRIVE_DOWNLOAD_FILE`.
3. Read [`state/blair-creek-break.json`](state/blair-creek-break.json). Build the set of already-posted `index` values from `posted`.
4. Pick the lowest `index` in the manifest that is not in `posted`. If every index 1..15 is posted (or the manifest has no remaining unposted rows):
   - Add one digest line (once, via the notified list) saying the queue is empty and asking for the next 15 masters and a refreshed `manifest.json` in the Drive folder Creek-Break. No Facebook post this run.
   - Update `last_run` in state, commit only if state notes changed, stop cleanly.
5. **Live Facebook dedupe (mandatory before download):** list recent Page videos on `128821937198419` via `FACEBOOK_GET_PAGE_VIDEOS` (paginate). If the candidate `title` (normalized: lowercase, strip punctuation/extra spaces) is already live, treat as already posted: record the live Facebook video id in state, do **not** re-upload, add a digest line only if this was unexpected and not already notified, stop for this fire.
6. Download every id in that entry's `drive_file_ids` **in exact array order** via `GOOGLEDRIVE_DOWNLOAD_FILE`. Keep parts on local disk.
7. Assemble with the helper:
   ```bash
   python3 cursor-automations/scripts/blair_creek_break_assemble.py \
     --parts /tmp/creek/part_* \
     --out /tmp/creek/out.mp4 \
     --expected-size <size_bytes> \
     --expected-sha256 <sha256>
   ```
   The helper concatenates parts in the given order, then verifies exact `size_bytes` and `sha256`. On mismatch: abort, do not upload, append a digest line for the file-check failure (once via the notified list), stop.
8. Publish to Page `128821937198419` via Meta Graph / Composio `FACEBOOK_PUBLISH_PAGE_REEL` (or Page video publish when Reels reject the file). Pass the assembled local mp4. Set `title` and `description` to the exact manifest `title`. Prefer `video_state=PUBLISHED` for this lane (timer already owns the 10:00 AM PT cadence).
9. Confirm live: non-error Graph response **and** a live Facebook video/post id readable back from Page videos/reels. If uncertain or timed out: **do not retry** until live preflight proves the first attempt did not land.
10. Only after confirmed live:
    - Permanently delete every id in that entry's `drive_file_ids` with `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION` (`supportsAllDrives=true` when needed).
    - If `index` is 1, also permanently delete the three leftover `.part_aa..ac` ids listed above.
    - Append to `posted` in [`state/blair-creek-break.json`](state/blair-creek-break.json): `index`, `title`, `facebook_video_id`, `facebook_url` when known, `posted_at` (UTC ISO).
    - Commit with subject `[Blair Creek Break] Posted: <Title>`.
    - Add one plain line with the title and Facebook link to [`state/cmo-garrett-digest.json`](state/cmo-garrett-digest.json) for the daily digest. Do not send a separate email.
    - Append a Notion one-liner on page `4380026d2f3481b78a9adb9649c2db2c`.

## Upload / retry rules

- One video per timer fire.
- Write state immediately after a confirmed live publish, before any Drive deletes finish if deletes are slow.
- Never auto-retry a Graph upload solely because the client timed out.
- Never delete Drive parts before the Facebook id is confirmed live.

## Non-goals

- Do not restore the old Mon/Thu plan/`merged_plan.tsv` / Mac `/Volumes/RM` path.
- Do not post the three historical hold titles from the cancelled wave unless they appear as new manifest rows with Garrett's explicit go.
- Do not store passwords, tokens, or cookies in this repo.
- Do not control Garrett's Mac screen.
