# Cursor Automations (Mine)

Recipes in this folder are **not live** until they are **Created in Cursor Mine**. Markdown here is the spec. Mine Create is the deploy.

As of 2026-09-17 several HQ jobs were still RECIPE ONLY (not Created in Mine), including Trybe Daily Invites.

## Required

| Recipe | File | Status |
| --- | --- | --- |
| Blair YT to FB 1:1 daily (CMO Graph) | [`blair-yt-to-fb-daily.md`](blair-yt-to-fb-daily.md) | **LIVE on this Grok Build cloud agent** via `subscribe_timer` `cmo-blair-yt-to-fb-daily` (daily 9:00 AM PT / 17:00 UTC in PST). |
| Creek Break merged Graph wave (CMO Graph) | [`blair-creek-break-graph-wave.md`](blair-creek-break-graph-wave.md) | **Timer live, first clean run BLOCKED** until plan/logs/clips land on this VM. Timer `cmo-blair-creek-break-wave` Mon+Thu 9:00 AM PT. |
| Trybe Daily Invites (15/day, midnight ET refresh) | [`trybe-daily-15.md`](trybe-daily-15.md) | **CANCELLED on CMO Graph inventory** (not this desk). Recipe left in repo only. |

**fill_loop (Blair/Lucas TikTok to Facebook Graph archive):** Not a Cursor Automation in this repo or on this agent. Snapshot still listed it as needing Mine Create. Leave it alone. Do not invent it here.

Other HQ lanes from the snapshot (Lucas YT→FB, Dylan lanes, Xander) are out of CMO Graph scope for this pack. Do not invent new Grok routines for them.

## Rules

- Prefer Cursor Mine timers. Grok may direct; Grok must not grow new server routines.
- Failures email Garrett (info@).
- No passwords, tokens, or session files in this repo.
- HQ timezone for calendars is America/Los_Angeles. Trybe credits refresh midnight ET.

## Source

[`../context/ops-snapshot-2026-09-17.md`](../context/ops-snapshot-2026-09-17.md)  
[`../context/commercial-locks.md`](../context/commercial-locks.md)
