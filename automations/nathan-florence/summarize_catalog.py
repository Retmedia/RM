#!/usr/bin/env python3
"""Print the Phase 0 YouTube counts from yt_catalog.json."""

import json

from nathan_lib import CATALOG_PATH, INVENTORY_NOW, phase0_numbers

def main() -> int:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    numbers = phase0_numbers(catalog, INVENTORY_NOW)
    print(f"inventory clock: {INVENTORY_NOW.strftime('%Y-%m-%d %H:%M PT')}")
    print(f"videos tab rows: {numbers['videos_tab']}")
    print(f"shorts (3 minutes or less): {numbers['shorts']}")
    print(f"long-form: {numbers['longform']}")
    print(f"premieres kept in the long-form count: {numbers['premieres']}")
    print(f"oldest: {numbers['oldest']} {numbers['oldest_title']}")
    print(f"newest: {numbers['newest']} {numbers['newest_title']}")
    print(f"long-form from 2025-12-01 through 2026-12-01: {numbers['last_12_months']}")
    print(f"lane 1 window at the inventory clock: {numbers['lane1_window']}")
    print(f"lane 3 backlog: {numbers['backlog']}")
    print(f"days at 1/day: {numbers['days_1_per_day']:.0f}")
    print(f"days at 1 every 2 days: {numbers['days_1_every_2_days']:.0f}")
    print(f"days at 2/week: {numbers['days_2_per_week']:.1f}")
    print(f"chosen cadence: {numbers['chosen_cadence']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
