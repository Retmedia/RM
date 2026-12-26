#!/usr/bin/env python3
"""Assemble Creek Break Drive parts into one mp4 and verify size + sha256.

Usage:
  python3 blair_creek_break_assemble.py \\
    --parts /tmp/creek/aa /tmp/creek/ab /tmp/creek/ac \\
    --out /tmp/creek/out.mp4 \\
    --expected-size 253019625 \\
    --expected-sha256 4614bb55...

Exit codes:
  0  ok (size and sha256 match)
  1  usage / IO error
  2  size or sha256 mismatch (do not upload)
"""

from __future__ import annotations

import argparse
import hashlib
import os
import sys


def concat(parts: list[str], out_path: str) -> int:
    total = 0
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    with open(out_path, "wb") as out:
        for path in parts:
            with open(path, "rb") as src:
                while True:
                    chunk = src.read(8 * 1024 * 1024)
                    if not chunk:
                        break
                    out.write(chunk)
                    total += len(chunk)
    return total


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while True:
            chunk = f.read(8 * 1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--parts",
        nargs="+",
        required=True,
        help="Local part files in exact manifest drive_file_ids order",
    )
    p.add_argument("--out", required=True, help="Output .mp4 path")
    p.add_argument("--expected-size", type=int, required=True)
    p.add_argument("--expected-sha256", required=True)
    args = p.parse_args(argv)

    for path in args.parts:
        if not os.path.isfile(path):
            print(f"missing part: {path}", file=sys.stderr)
            return 1

    try:
        wrote = concat(args.parts, args.out)
    except OSError as exc:
        print(f"concat failed: {exc}", file=sys.stderr)
        return 1

    actual_size = os.path.getsize(args.out)
    if actual_size != args.expected_size or wrote != args.expected_size:
        print(
            f"size mismatch: expected {args.expected_size}, got {actual_size} (wrote {wrote})",
            file=sys.stderr,
        )
        return 2

    digest = sha256_file(args.out)
    expected = args.expected_sha256.strip().lower()
    if digest != expected:
        print(
            f"sha256 mismatch: expected {expected}, got {digest}",
            file=sys.stderr,
        )
        return 2

    print(f"ok size={actual_size} sha256={digest} out={args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
