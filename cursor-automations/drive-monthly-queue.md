# Drive-first monthly batch queue (CMO Graph + Spotify)

**Status:** Approved workflow 2026-12-24. Cloud only. Do not open Garrett's Mac screen.  
**Identity:** Google Drive and Graph work as `info@retmediaagency.com` via Composio.  
**Goal:** Stage master MP4s in Drive, schedule a full month of Facebook (and Spotify where applicable) posts in one batch, then permanently delete each Drive file only after every required destination is verified.

## Drive tree (owned by info@)

| Folder | Drive file id |
| --- | --- |
| `RM-Monthly-Queue` (My Drive root) | `1WruOc_YBzYR881BbtVot55J0fEgerpdC` |
| `Blair` | `1urjnTX3lCWxnAG_7vCZHdvmLNFGN13ll` |
| `Nathan` | `1-I27o51zqVF_UmIjgJ7XlpKFobtmTEjT` |
| `YeahYou` | `1-bnkrVBZcd7YESP3aZlSboVhvHzYunLo` |
| `Lucas` | `1xbeNjkTP2GzxmTea1A5yXDHYHTsiAtqT` |

Shared state pointer: [`state/rm-monthly-queue.json`](state/rm-monthly-queue.json).

## Staged file layout

Under each client folder, stage:

- Master video: `*.mp4` (prefer H.264 `yuv420p` + AAC; if AV1/VP9 is rejected on upload, transcode on the cloud VM first).
- Optional sidecar metadata: same stem as the mp4, `.json` or `.txt` (title, description, destinations, preferred `scheduled_publish_time` America/Los_Angeles).
- Optional thumbnail: same stem, `.jpg` or `.png` (use the YouTube thumbnail when provided).

Example stem `NbMy1JVTFOA`:

- `NbMy1JVTFOA.mp4`
- `NbMy1JVTFOA-description.txt` or `NbMy1JVTFOA.json`
- `NbMy1JVTFOA-thumb.jpg`

## Drive-first source rule

1. List the client folder with Composio `GOOGLEDRIVE_FIND_FILE` (`folder_id` = that client's folder id, `trashed = false`).
2. Download masters with `GOOGLEDRIVE_DOWNLOAD_FILE` (`fileId`).
3. Do **not** attempt YouTube `yt-dlp` while a matching Drive master is present.
4. YouTube listing may still be used to discover titles/ids for dedupe, but media bytes come from Drive first.
5. Never use Garrett's Mac screen for this workflow.

## Monthly batch scheduling

### Facebook Graph (confirmed Composio schemas)

**Reels** — `FACEBOOK_PUBLISH_PAGE_REEL`

| Param | Value for schedule |
| --- | --- |
| `page_id` | Client Facebook Page id |
| `file_url` **or** `video` | Exactly one. Prefer a Facebook-fetchable MP4 URL, or Composio local `video` `{name,mimetype,s3key}` |
| `title` | Cleaned source caption (required by RET Media rule) |
| `description` | Same cleaned caption |
| `video_state` | `SCHEDULED` |
| `scheduled_publish_time` | Unix timestamp (required when `video_state=SCHEDULED`). Compute from America/Los_Angeles wall time. Omit for `PUBLISHED` / `DRAFT` |

**Page videos** — `FACEBOOK_CREATE_VIDEO_POST`

| Param | Value for schedule |
| --- | --- |
| `page_id` | Client Facebook Page id |
| `file_url` **or** `video` | Exactly one |
| `title` / `description` | Cleaned source caption |
| `published` | `false` |
| `scheduled_publish_time` | Unix timestamp (UTC epoch). Required when `published=false`. Must be at least about 10 minutes in the future. Do not combine with `published=true` |

Respect Facebook's scheduling window and each client's cadence. Deduplicate against published **and** already-scheduled posts. Never post twice.

Caption rules (all Facebook posts):

- Zero hashtags
- Zero view counts
- Zero em dashes or en dashes
- Same YouTube thumbnail when a sidecar thumb is provided

### Spotify for Creators (UI path)

There is no Composio Spotify Creators publish tool on this desk. For Skid Kids / Yeah You video episodes:

1. Sign in Creators as `info@retmediaagency.com` on the correct show (cloud session only).
2. Upload the Drive master + YouTube thumbnail.
3. Set **Publish date** to a future calendar date/time instead of **Now** so a full month can be queued in one pass.
4. Apply the show's title rule (Blair dated `(M.D.YY)` titles, etc.).
5. Confirm the episode appears as Scheduled/Published with an episode id before recording state.

## Verified permanent Drive cleanup (strict)

1. **Never** delete a Drive file before scheduling/publishing is confirmed.
2. After the destination API or Creators UI confirms the scheduled/published id:
   - Read the post/episode back (Graph reel/video id or Spotify episode id).
   - Record that id in the client's `state/*.json` (and note the Drive `fileId` that was processed).
3. Only then permanently delete the Drive file with:

   `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION`  
   args: `{ "fileId": "<drive_file_id>" }`  
   optional: `supportsAllDrives: true` when needed.

   This is a **permanent** delete (not Trash). Do **not** use `GOOGLEDRIVE_TRASH_FILE` for quota cleanup; trash still counts against storage until emptied.
4. Multi-destination files (example: Blair vlog → Facebook **and** Spotify, or Yeah You clip → Facebook **and** Spotify): delete the Drive master only after **all** required destinations for that file are confirmed and recorded.
5. Also remove matching sidecar `.json` / `.txt` / thumb files for that stem after the master is cleared, using the same permanent-delete action and the same “all destinations confirmed” gate.
6. Do not delete anything under `RM-transfer-dec19` or other transfer folders from this workflow unless Garrett explicitly asks.

## Verification checklist before deleting

- [ ] Destination returned a video/reel/episode id
- [ ] Readback shows Scheduled or Published with that id
- [ ] Id written into `state/*.json`
- [ ] Every required destination for that stem is complete
- [ ] Only then call permanent Drive delete on that `fileId`

## Scope test (2026-12-24)

Created `_delete_scope_test.txt` (1 byte, Drive id `1SVZGv623C9eKHb0lGJ3aiSkXt_IOxU3Q`) inside `RM-Monthly-Queue` (`1WruOc_YBzYR881BbtVot55J0fEgerpdC`), permanently deleted it with `GOOGLEDRIVE_GOOGLE_DRIVE_DELETE_FOLDER_OR_FILE_ACTION`, then confirmed: metadata GET returns 404, active listing empty, trash listing empty. No client media was scheduled, published, or deleted.

## Non-goals

- Do not publish or schedule real client videos while only validating recipes or Drive delete scope.
- Do not store tokens, cookies, or Page access tokens in this repo.
- Do not change Blair's YouTube channel.
