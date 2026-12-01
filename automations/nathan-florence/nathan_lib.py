#!/usr/bin/env python3
"""Nathan Florence YouTube to Facebook posting.

Lane 1 posts new long-form uploads from the last 7 days.
Lane 3 posts the older backlog. Lane 2 (Instagram to TikTok) is parked.
See LANE2_PLAN.md. Posting goes through Metricool. The Facebook title and
description are the YouTube title, with the YouTube thumbnail as the cover.
"""

from __future__ import annotations

import base64
import csv
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Callable
from zoneinfo import ZoneInfo

CHANNEL_ID = "UC6uX6GF5q2JxLjMkyivM2Og"
CHANNEL_HANDLE = "@NathanFlorence"
CHANNEL_VIDEOS_URL = "https://www.youtube.com/@NathanFlorence/videos"
CHANNEL_STREAMS_URL = "https://www.youtube.com/@NathanFlorence/streams"
RSS_URL = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"
USER_ID = "5223263"
TZ_NAME = "America/Los_Angeles"
PT = ZoneInfo(TZ_NAME)
MIN_DURATION_SECONDS = 180
LOOKBACK_DAYS = 7
# Single lane 3 cadence. 451 backlog videos last 451 days at 1/day,
# which is more than 12 months, so the pace is one a day.
CADENCE = "1/day"
# Phase 0 clock. Lane counts below were measured at this Pacific time.
INVENTORY_NOW = datetime(2026, 12, 1, 11, 30, tzinfo=PT)
LEAD = timedelta(minutes=5)
LANE1_GAP = timedelta(hours=2)
METRICOOL_BASE = "https://app.metricool.com/api"
GRAPH_VERSION = "v23.0"
PART_BYTES = 8 * 1024 * 1024
SIMPLE_MAX = 5 * 1024 * 1024
MIN_FREE_BYTES = 3 * 1024 * 1024 * 1024
YTDLP_FORMAT = (
    "bv*[ext=mp4][height<=1080]+ba[ext=m4a]/"
    "bv*[height<=1080][ext=mp4]+ba/"
    "b[ext=mp4][height<=1080]/"
    "bv*[height<=1080]+ba/"
    "b[height<=1080]"
)
TIKTOK_HOURS_PT = (7, 10, 13, 16, 19)
IG_WINDOW_START = date(2025, 12, 1)
IG_WINDOW_END = date(2026, 12, 1)
CSV_FIELDS = ["lane", "source_id", "title", "metricool_id", "time_pt", "live_url"]

ROOT = Path(__file__).resolve().parent
CATALOG_PATH = ROOT / "yt_catalog.json"
LOG_PATH = ROOT / "post_log.csv"
STATE_PATHS = {
    "lane1": ROOT / "lane1_posted.json",
    "lane3": ROOT / "lane3_posted.json",
}

ATOM = "{http://www.w3.org/2005/Atom}"
YT_NS = "{http://www.youtube.com/xml/schemas/2015}"
MONTHS = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
}
_SECRETS: list[str] = []
Http = Callable[[str, str, dict, bytes | None, float], tuple[int, bytes, dict]]


def log(level: str, message: str) -> None:
    text = str(message)
    for secret in _SECRETS:
        if secret:
            text = text.replace(secret, "[redacted]")
    stamp = datetime.now(PT).strftime("%Y-%m-%d %H:%M:%S PT")
    print(f"{stamp} {level} {text}", flush=True)


def remember_secret(value: str | None) -> None:
    if value and value not in _SECRETS:
        _SECRETS.append(value)


def env_flag(name: str) -> bool:
    return os.environ.get(name, "").strip().lower() in {"1", "true", "yes", "y"}


def now_pt() -> datetime:
    return datetime.now(PT)


def format_pt(moment: datetime) -> str:
    return moment.astimezone(PT).strftime("%Y-%m-%d %H:%M:%S PT")


def noon_pt(day: date) -> datetime:
    return datetime(day.year, day.month, day.day, 12, 0, tzinfo=PT)


def is_youtube_id(value: str) -> bool:
    if len(value) != 11:
        return False
    return all(char.isalnum() or char in "-_" for char in value)


def fb_text(title: str) -> str:
    """Facebook title and description. The YouTube title, without hashtags."""
    if title is None or not str(title).strip():
        raise ValueError("YouTube title is empty")
    text = str(title).replace("\u2014", "-").replace("\u2013", "-")
    text = re.sub(r"(?<!\S)#\w+", " ", text)
    text = re.sub(
        r"\s*[\(\[]?\d[\d,\.]*\s*[kKmM]?\s+views[\)\]]?\s*$",
        "",
        text,
        flags=re.IGNORECASE,
    )
    text = " ".join(text.split())
    if not text:
        raise ValueError("YouTube title is empty after cleanup")
    if "#" in text:
        raise ValueError("Facebook copy still has a hashtag")
    return text


def norm_title(value: str | None) -> str:
    text = unicodedata.normalize("NFKC", value or "")
    text = text.replace("\u2014", "-").replace("\u2013", "-")
    text = text.replace("\u2018", "'").replace("\u2019", "'")
    text = re.sub(r"(?<!\S)#\w+", " ", text)
    text = " ".join(text.casefold().split())
    return text


def tiktok_caption(caption: str) -> str:
    """Keep the Instagram caption, including hashtags."""
    if caption is None:
        raise ValueError("Instagram caption is missing")
    text = str(caption).replace("\u2014", "-").replace("\u2013", "-")
    if text.strip() == "" and caption.strip() != "":
        raise ValueError("Instagram caption is empty after cleanup")
    return text


def in_ig_window(day: date) -> bool:
    return IG_WINDOW_START <= day <= IG_WINDOW_END


def tiktok_slot(day: date, index: int) -> datetime:
    """5 posts a day at 7am, 10am, 1pm, 4pm, and 7pm PT. index 0 is newest."""
    if index < 0:
        raise ValueError("slot index is negative")
    hour = TIKTOK_HOURS_PT[index % 5]
    extra_days = index // 5
    slot_day = day - timedelta(days=extra_days)
    return datetime(slot_day.year, slot_day.month, slot_day.day, hour, 0, tzinfo=PT)


def runway_days(count: int, cadence: str) -> float:
    if cadence == "1/day":
        return float(count)
    if cadence == "1/2days":
        return float(count * 2)
    if cadence == "2/week":
        return count * 7 / 2
    match = re.fullmatch(r"1/(\d+)days", cadence)
    if not match:
        raise ValueError(f"unknown cadence {cadence}")
    return float(count * int(match.group(1)))


def choose_cadence(count: int) -> str:
    """Fastest listed pace that still lasts more than 12 months."""
    if count <= 0:
        raise ValueError("backlog is empty")
    for cadence in ("1/day", "1/2days", "2/week"):
        if runway_days(count, cadence) > 365:
            return cadence
    interval = max(1, (365 + count - 1) // count)
    if count * interval <= 365:
        interval += 1
    return f"1/{interval}days"


def lane3_due(cadence: str, now: datetime, last_post: datetime | None) -> bool:
    today = now.astimezone(PT).date()
    if last_post is not None:
        last_day = last_post.astimezone(PT).date()
    else:
        last_day = None
    if cadence == "1/day":
        return last_day != today
    if cadence == "1/2days":
        return last_day is None or (today - last_day).days >= 2
    if cadence == "2/week":
        if today.weekday() not in (0, 3):
            return False
        return last_day != today
    match = re.fullmatch(r"1/(\d+)days", cadence)
    if not match:
        raise ValueError(f"unknown cadence {cadence}")
    interval = int(match.group(1))
    return last_day is None or (today - last_day).days >= interval


def in_lane1_window(published: datetime, now: datetime) -> bool:
    return published >= now - timedelta(days=LOOKBACK_DAYS)


def parse_date_text(text: str, today: date | None = None) -> date | None:
    match = re.search(r"([A-Za-z]{3,9})\s+(\d{1,2}),\s+(\d{4})", text or "")
    if match:
        month = MONTHS.get(match.group(1)[:3].lower())
        if month:
            return date(int(match.group(3)), month, int(match.group(2)))
    relative = re.search(
        r"(\d+)\s+(minute|hour|day|week|month|year)s?\s+ago",
        (text or "").lower(),
    )
    if relative and today is not None:
        amount = int(relative.group(1))
        unit = relative.group(2)
        if unit in {"minute", "hour"}:
            return today
        if unit == "day":
            return today - timedelta(days=amount)
        if unit == "week":
            return today - timedelta(days=7 * amount)
        if unit == "month":
            return today - timedelta(days=30 * amount)
        return today - timedelta(days=365 * amount)
    return None


def parse_watch_html(html: str, today: date | None = None) -> dict:
    match = re.search(r'"dateText":\{"simpleText":"([^"]+)"\}', html or "")
    date_text = match.group(1) if match else ""
    low = date_text.lower()
    return {
        "date_text": date_text,
        "published": parse_date_text(date_text, today),
        "livestream": ("stream" in low) or ("was live" in low),
        "premiere": "premier" in low,
    }


def parse_rss(xml_text: str) -> list[dict]:
    import xml.etree.ElementTree as ET

    root = ET.fromstring(xml_text)
    videos = []
    for entry in root.findall(f"{ATOM}entry"):
        video_id = (entry.findtext(f"{YT_NS}videoId") or "").strip()
        title = (entry.findtext(f"{ATOM}title") or "").strip()
        published_raw = (entry.findtext(f"{ATOM}published") or "").strip()
        link = ""
        for node in entry.findall(f"{ATOM}link"):
            if node.attrib.get("rel", "alternate") == "alternate":
                link = node.attrib.get("href") or ""
                break
        if not video_id or not published_raw:
            continue
        published = datetime.fromisoformat(published_raw.replace("Z", "+00:00"))
        if published.tzinfo is None:
            published = published.replace(tzinfo=PT)
        videos.append({
            "id": video_id,
            "title": title,
            "published": published.astimezone(PT),
            "link": link,
            "shorts_link": "/shorts/" in link,
        })
    return videos


def parse_flat_json(text: str) -> list[dict]:
    payload = json.loads(text)
    entries = payload.get("entries") or []
    rows = []
    for entry in entries:
        if not isinstance(entry, dict) or not entry.get("id"):
            continue
        duration = entry.get("duration")
        rows.append({
            "id": str(entry["id"]),
            "title": (entry.get("title") or "").strip(),
            "duration": None if duration is None else int(round(float(duration))),
        })
    return rows


def thumbnail_url(video_id: str, name: str) -> str:
    if not is_youtube_id(video_id):
        raise ValueError(f"bad YouTube id {video_id}")
    return f"https://i.ytimg.com/vi/{video_id}/{name}"


def choose_thumbnail(video_id: str, fetch) -> str:
    """fetch(url) -> (status, body). Prefer the official maxres image."""
    for name in ("maxresdefault.jpg", "sddefault.jpg", "hqdefault.jpg"):
        url = thumbnail_url(video_id, name)
        status, body = fetch(url)
        if status == 200 and body and len(body) >= 2000:
            return url
    raise RuntimeError(f"no YouTube thumbnail for {video_id}")


def plan_ranges(size: int) -> list[tuple[int, int]]:
    if size <= 0:
        raise ValueError("empty video file")
    if size < SIMPLE_MAX:
        return [(0, size)]
    ranges: list[tuple[int, int]] = []
    start = 0
    while start < size:
        remaining = size - start
        if remaining <= PART_BYTES:
            if not ranges and remaining >= SIMPLE_MAX:
                ranges.append((0, SIMPLE_MAX))
                if size > SIMPLE_MAX:
                    ranges.append((SIMPLE_MAX, size))
            else:
                ranges.append((start, size))
            break
        ranges.append((start, start + PART_BYTES))
        start += PART_BYTES
    return ranges


def file_sha256_b64(blob: bytes) -> str:
    return base64.b64encode(hashlib.sha256(blob).digest()).decode("ascii")


@dataclass
class Video:
    video_id: str
    title: str
    published: datetime | None
    duration: int | None
    livestream: bool = False
    premiere: bool = False


def video_from_parts(row: dict, catalog: dict, rss: dict | None, stream_ids: set[str]) -> Video:
    video_id = row["id"]
    title = (row.get("title") or catalog.get("title") or "").strip()
    duration = row.get("duration")
    if duration is None and catalog.get("duration_seconds") is not None:
        duration = int(catalog["duration_seconds"])
    published = rss["published"] if rss else None
    if published is None and catalog.get("published"):
        published = noon_pt(date.fromisoformat(catalog["published"]))
    date_text = catalog.get("date_text") or ""
    low = date_text.lower()
    livestream = video_id in stream_ids or ("stream" in low) or ("was live" in low)
    premiere = bool(catalog.get("premiere")) or ("premier" in low)
    return Video(video_id, title, published, duration, livestream, premiere)


def assemble_videos(flat: list[dict], catalog_rows: list[dict], rss_rows: list[dict],
                    stream_ids: set[str]) -> list[Video]:
    catalog = {row["id"]: row for row in catalog_rows}
    rss = {row["id"]: row for row in rss_rows}
    seen: set[str] = set()
    videos: list[Video] = []
    for row in flat:
        video_id = row["id"]
        if video_id in seen or not is_youtube_id(video_id):
            continue
        seen.add(video_id)
        videos.append(video_from_parts(row, catalog.get(video_id, {}), rss.get(video_id), stream_ids))
    return videos


def eligible(video: Video) -> str | None:
    """Return a skip reason, or None when the video can be posted."""
    if video.livestream:
        return "livestream"
    if video.duration is None:
        return "duration missing"
    if video.duration <= MIN_DURATION_SECONDS:
        return "short"
    if "/shorts/" in (video.title or "").lower():
        return "short"
    if video.published is None:
        return "date missing"
    if not video.title.strip():
        return "title missing"
    return None


def select_lane1(videos: list[Video], now: datetime, skip_ids: set[str]) -> tuple[list[Video], list[str]]:
    chosen = []
    problems = []
    for video in videos:
        if video.video_id in skip_ids:
            continue
        reason = eligible(video)
        if reason in {"duration missing", "date missing", "title missing"} and (
            video.published is None or (video.published is not None and in_lane1_window(video.published, now))
        ):
            problems.append(f"{video.video_id} {reason}")
            continue
        if reason:
            continue
        if in_lane1_window(video.published, now):
            chosen.append(video)
    chosen.sort(key=lambda item: item.published or datetime.min.replace(tzinfo=PT))
    return chosen, problems


def select_lane3(videos: list[Video], now: datetime, skip_ids: set[str], due: bool) -> tuple[list[Video], list[str]]:
    if not due:
        return [], []
    ranked = []
    problems = []
    for video in videos:
        if video.video_id in skip_ids:
            continue
        reason = eligible(video)
        if reason in {"duration missing", "date missing", "title missing"}:
            if video.duration is not None and video.duration <= MIN_DURATION_SECONDS:
                continue
            recent = video.published is None or (now - video.published) <= timedelta(days=60)
            if recent:
                problems.append(f"{video.video_id} {reason}")
            continue
        if reason:
            continue
        if in_lane1_window(video.published, now):
            continue
        ranked.append(video)
    ranked.sort(key=lambda item: item.published or datetime.min.replace(tzinfo=PT), reverse=True)
    return ranked, problems


def schedule_times(lane: str, now: datetime, count: int) -> list[datetime]:
    first = now.astimezone(PT) + LEAD
    if lane == "lane3":
        return [first]
    return [first + LANE1_GAP * index for index in range(count)]


def facebook_post_body(title: str, media_url: str, thumbnail_url_value: str, when: datetime) -> dict:
    text = fb_text(title)
    local = when.astimezone(PT).replace(tzinfo=None)
    return {
        "publicationDate": {
            "dateTime": local.strftime("%Y-%m-%dT%H:%M:%S"),
            "timezone": TZ_NAME,
        },
        "text": text,
        "providers": [{"network": "facebook"}],
        "media": [media_url],
        "autoPublish": True,
        "saveExternalMediaFiles": False,
        "shortener": False,
        "draft": False,
        "videoThumbnailUrl": thumbnail_url_value,
        "facebookData": {"type": "POST", "title": text},
    }


def brand_label(profile: dict) -> str:
    return " ".join(str(profile.get(key) or "") for key in ("label", "title", "name")).casefold()


def select_nathan_brand(profiles: list[dict]) -> dict:
    matches = [
        profile for profile in profiles
        if "nathan" in brand_label(profile) and "florence" in brand_label(profile)
    ]
    if len(matches) == 1:
        return matches[0]
    if not matches:
        seen = [brand_label(profile) or str(profile.get("id")) for profile in profiles]
        raise LookupError("No Metricool brand matches Nathan Florence. Brands seen: " + "; ".join(seen[:30]))
    ids = [str(profile.get("id")) for profile in matches]
    raise LookupError("Multiple Metricool brands match Nathan Florence: " + ", ".join(ids))


def connected_networks(profile: dict) -> list[str]:
    nested = profile.get("networksData") if isinstance(profile.get("networksData"), dict) else {}
    found = []
    for key, label in (
        ("facebook", "Facebook"),
        ("instagram", "Instagram"),
        ("tiktok", "TikTok"),
        ("youtube", "YouTube"),
    ):
        direct = str(profile.get(key) or "").strip()
        extra = str(nested.get(key + "Data") or nested.get(key) or "").strip()
        if direct or extra:
            found.append(label)
    return found


def blog_id_of(profile: dict) -> str:
    return str(profile.get("id") or profile.get("blogId") or "")


def unwrap_data(payload):
    if isinstance(payload, dict) and isinstance(payload.get("data"), (dict, list)):
        return payload["data"]
    return payload


def as_list(payload) -> list:
    data = unwrap_data(payload)
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        for key in ("posts", "items", "results"):
            if isinstance(data.get(key), list):
                return data[key]
    return []


def collect_texts(post: dict) -> list[str]:
    texts = []
    for key in ("text", "title", "message", "description", "name"):
        value = post.get(key)
        if isinstance(value, str) and value.strip():
            texts.append(value)
    facebook = post.get("facebookData")
    if isinstance(facebook, dict):
        title = facebook.get("title")
        if isinstance(title, str) and title.strip():
            texts.append(title)
    return texts


def public_url_of(post: dict) -> str:
    if not isinstance(post, dict):
        return ""
    for key in ("publicUrl", "permalink_url", "link", "plannerUrl", "live_url"):
        value = post.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    providers = post.get("providers")
    if isinstance(providers, list):
        for provider in providers:
            if not isinstance(provider, dict):
                continue
            url = provider.get("publicUrl")
            if isinstance(url, str) and url.strip():
                return url.strip()
    return ""


def find_match(posts: list[dict], video: Video) -> dict | None:
    want = norm_title(fb_text(video.title))
    raw = norm_title(video.title)
    if not want:
        return None
    for post in posts:
        blob = json.dumps(post, ensure_ascii=False)
        if re.search(rf"(?<![A-Za-z0-9_-]){re.escape(video.video_id)}(?![A-Za-z0-9_-])", blob):
            return post
        for text in collect_texts(post):
            folded = norm_title(text)
            if folded and folded in {want, raw}:
                return post
    return None


def classify_create(status: int, payload) -> dict:
    data = unwrap_data(payload)
    post_id = ""
    live_url = ""
    providers = []
    if isinstance(data, dict):
        if data.get("id") is not None:
            post_id = str(data.get("id"))
        live_url = public_url_of(data)
        providers = data.get("providers") or []
    error = status >= 400
    if isinstance(payload, dict) and str(payload.get("status") or "").upper() == "ERROR":
        error = True
    if isinstance(payload, dict) and payload.get("error"):
        error = True
    if isinstance(data, dict) and str(data.get("status") or "").upper() == "ERROR":
        error = True
    for provider in providers:
        if isinstance(provider, dict) and str(provider.get("status") or "").upper() == "ERROR":
            error = True
    if error or not post_id:
        return {"outcome": "hold", "id": post_id, "live_url": live_url, "status": status}
    return {"outcome": "posted", "id": post_id, "live_url": live_url, "status": status}


def empty_state() -> dict:
    return {"posts": [], "holds": []}


def load_state(path: Path) -> dict:
    if not path.exists():
        return empty_state()
    payload = json.loads(path.read_text(encoding="utf-8"))
    payload.setdefault("posts", [])
    payload.setdefault("holds", [])
    return payload


def save_state(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    temporary.replace(path)


def posted_ids(states: list[dict]) -> set[str]:
    found = set()
    for state in states:
        for row in state.get("posts") or []:
            if row.get("video_id"):
                found.add(row["video_id"])
        for row in state.get("holds") or []:
            if row.get("video_id"):
                found.add(row["video_id"])
    return found


def last_post_time(state: dict) -> datetime | None:
    latest = None
    for row in state.get("posts") or []:
        raw = row.get("posted_at")
        if not raw:
            continue
        moment = datetime.fromisoformat(raw)
        if moment.tzinfo is None:
            moment = moment.replace(tzinfo=PT)
        if latest is None or moment > latest:
            latest = moment
    return latest


def ensure_csv(path: Path) -> None:
    if path.exists():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as handle:
        csv.DictWriter(handle, fieldnames=CSV_FIELDS).writeheader()


def append_log(path: Path, row: dict) -> None:
    ensure_csv(path)
    with path.open("a", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_FIELDS)
        writer.writerow({key: row.get(key, "") for key in CSV_FIELDS})


def record_post(state: dict, video: Video, metricool_id: str, live_url: str, when: datetime) -> None:
    state["posts"].append({
        "video_id": video.video_id,
        "title": fb_text(video.title),
        "metricool_id": str(metricool_id or ""),
        "live_url": live_url or "",
        "posted_at": when.astimezone(PT).isoformat(),
    })


def record_hold(state: dict, video: Video, reason: str, metricool_id: str, when: datetime) -> None:
    state["holds"] = [row for row in state["holds"] if row.get("video_id") != video.video_id]
    state["holds"].append({
        "video_id": video.video_id,
        "title": fb_text(video.title),
        "reason": reason,
        "metricool_id": str(metricool_id or ""),
        "held_at": when.astimezone(PT).isoformat(),
    })


def drop_hold(state: dict, video_id: str) -> None:
    state["holds"] = [row for row in state["holds"] if row.get("video_id") != video_id]


def phase0_numbers(catalog: dict, now: datetime) -> dict:
    rows = catalog.get("videos") or []
    shorts = [row for row in rows if int(row["duration_seconds"]) <= MIN_DURATION_SECONDS]
    longs = [row for row in rows if int(row["duration_seconds"]) > MIN_DURATION_SECONDS]
    dated = [row for row in longs if row.get("published")]
    oldest = min(dated, key=lambda row: row["published"])
    newest = max(dated, key=lambda row: row["published"])
    last12 = [row for row in dated if "2025-12-01" <= row["published"] <= "2026-12-01"]
    lane1 = []
    backlog = []
    for row in dated:
        published = noon_pt(date.fromisoformat(row["published"]))
        if in_lane1_window(published, now):
            lane1.append(row)
        else:
            backlog.append(row)
    count = len(backlog)
    return {
        "videos_tab": len(rows),
        "shorts": len(shorts),
        "longform": len(longs),
        "oldest": oldest["published"],
        "oldest_title": oldest["title"],
        "newest": newest["published"],
        "newest_title": newest["title"],
        "last_12_months": len(last12),
        "lane1_window": len(lane1),
        "backlog": count,
        "days_1_per_day": runway_days(count, "1/day"),
        "days_1_every_2_days": runway_days(count, "1/2days"),
        "days_2_per_week": runway_days(count, "2/week"),
        "chosen_cadence": choose_cadence(count),
        "premieres": sum(1 for row in longs if row.get("premiere")),
    }


def default_http(method: str, url: str, headers: dict, body: bytes | None, timeout: float):
    request = urllib.request.Request(url, data=body, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, response.read(), dict(response.headers.items())
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read(), dict(exc.headers.items() if exc.headers else [])


class MetricoolClient:
    def __init__(self, token: str, user_id: str, blog_id: str | None = None, http: Http | None = None):
        self.token = token
        self.user_id = str(user_id)
        self.blog_id = str(blog_id or "")
        self.http = http or default_http
        remember_secret(token)

    def _url(self, path: str, params: dict | None = None) -> str:
        query = {"userId": self.user_id}
        if self.blog_id:
            query["blogId"] = self.blog_id
        if params:
            query.update({key: value for key, value in params.items() if value is not None})
        return METRICOOL_BASE + path + "?" + urllib.parse.urlencode(query)

    def _json(self, method: str, path: str, params: dict | None = None, payload: dict | None = None,
              timeout: float = 90):
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        headers = {"Accept": "application/json"}
        if body is not None:
            headers["Content-Type"] = "application/json"
        headers["X-Mc-Auth"] = self.token
        status, raw, resp_headers = self.http(method, self._url(path, params), headers, body, timeout)
        if not raw:
            parsed = {}
        else:
            try:
                parsed = json.loads(raw.decode("utf-8"))
            except json.JSONDecodeError:
                parsed = {"_raw": raw.decode("utf-8", "replace")[:500]}
        return status, parsed, resp_headers

    def list_brands(self) -> list[dict]:
        status, payload, _headers = self._json("GET", "/admin/simpleProfiles")
        if status >= 400:
            raise RuntimeError(f"Metricool brand list HTTP {status}")
        brands = payload if isinstance(payload, list) else as_list(payload)
        if not brands and isinstance(payload, dict):
            brands = as_list(payload)
        return [brand for brand in brands if isinstance(brand, dict)]

    def list_scheduled(self, start: datetime, end: datetime) -> list[dict]:
        status, payload, _headers = self._json("GET", "/v2/scheduler/posts", {
            "start": start.astimezone(PT).strftime("%Y-%m-%dT%H:%M:%S"),
            "end": end.astimezone(PT).strftime("%Y-%m-%dT%H:%M:%S"),
            "timezone": TZ_NAME,
        })
        if status >= 400:
            raise RuntimeError(f"Metricool scheduled posts HTTP {status}")
        return [row for row in as_list(payload) if isinstance(row, dict)]

    def list_facebook_posts(self, start: date, end: date) -> list[dict]:
        attempts = [
            {"from": start.isoformat(), "to": end.isoformat()},
            {"start": start.strftime("%Y%m%d"), "end": end.strftime("%Y%m%d")},
        ]
        last = 0
        for params in attempts:
            status, payload, _headers = self._json("GET", "/stats/facebook/posts", params)
            last = status
            if status < 400:
                return [row for row in as_list(payload) if isinstance(row, dict)]
        raise RuntimeError(f"Metricool Facebook posts HTTP {last}")

    def normalize_image(self, url: str) -> str:
        status, payload, _headers = self._json("GET", "/actions/normalize/image/url", {
            "url": url,
            "detailedErrors": "true",
        })
        if status >= 400:
            raise RuntimeError(f"Metricool thumbnail normalize HTTP {status}")
        if isinstance(payload, str) and payload.startswith("http"):
            return payload
        data = unwrap_data(payload)
        if isinstance(data, str) and data.startswith("http"):
            return data
        if isinstance(data, dict):
            for key in ("url", "fileUrl", "normalizedUrl"):
                value = data.get(key)
                if isinstance(value, str) and value.startswith("http"):
                    return value
        if isinstance(payload, dict):
            raw = payload.get("_raw") or ""
            if raw.startswith("http"):
                return raw.strip()
        return url

    def create_post(self, body: dict) -> dict:
        try:
            status, payload, _headers = self._json("POST", "/v2/scheduler/posts", payload=body, timeout=180)
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            return {"outcome": "hold", "id": "", "live_url": "", "status": 0, "detail": f"transport {exc}"}
        result = classify_create(status, payload)
        result["detail"] = f"HTTP {status}"
        return result

    def upload(self, path: Path) -> str:
        size = path.stat().st_size
        ranges = plan_ranges(size)
        parts = []
        with path.open("rb") as handle:
            for start, end in ranges:
                handle.seek(start)
                blob = handle.read(end - start)
                parts.append({
                    "size": len(blob),
                    "startByte": start,
                    "endByte": end,
                    "hash": file_sha256_b64(blob),
                })
        status, payload, _headers = self._json("PUT", "/v2/media/s3/upload-transactions", payload={
            "resourceType": "planner",
            "contentType": "video/mp4",
            "fileExtension": "mp4",
            "parts": parts,
        }, timeout=120)
        if status >= 400:
            raise RuntimeError(f"Metricool upload start HTTP {status}")
        data = unwrap_data(payload)
        if not isinstance(data, dict):
            raise RuntimeError("Metricool upload start returned no data")
        file_url = self._send_parts(path, ranges, data)
        return file_url

    def _send_parts(self, path: Path, ranges: list[tuple[int, int]], data: dict) -> str:
        if data.get("presignedUrl") and not data.get("parts"):
            self._put_file(data["presignedUrl"], path, 0, ranges[0][1])
            complete_body = {"simple": {"fileUrl": data.get("fileUrl") or data["presignedUrl"].split("?")[0]}}
        else:
            remote_parts = data.get("parts") or []
            if len(remote_parts) != len(ranges):
                raise RuntimeError("Metricool upload part count does not match the file")
            completed = []
            for index, remote in enumerate(remote_parts, start=1):
                start, end = ranges[index - 1]
                etag = self._put_file(remote["presignedUrl"], path, start, end)
                completed.append({"partNumber": remote.get("partNumber") or index, "etag": etag})
            complete_body = {"multipart": {
                "uploadId": data.get("uploadId"),
                "key": data.get("key"),
                "parts": completed,
            }}
        status, payload, _headers = self._json(
            "PATCH", "/v2/media/s3/upload-transactions", payload=complete_body, timeout=180,
        )
        if status >= 400:
            raise RuntimeError(f"Metricool upload complete HTTP {status}")
        done = unwrap_data(payload)
        if isinstance(done, dict):
            return done.get("convertedFileUrl") or done.get("fileUrl") or ""
        if data.get("fileUrl"):
            return data["fileUrl"]
        raise RuntimeError("Metricool upload did not return a file URL")

    def _put_file(self, url: str, path: Path, start: int, end: int) -> str:
        with path.open("rb") as handle:
            handle.seek(start)
            blob = handle.read(end - start)
        headers = {"Content-Type": "video/mp4"}
        status, _raw, resp_headers = self.http("PUT", url, headers, blob, 300)
        if status >= 400:
            raise RuntimeError(f"video upload PUT HTTP {status}")
        etag = ""
        for key, value in resp_headers.items():
            if key.lower() == "etag":
                etag = value
        return etag or "\"uploaded\""


def graph_posts(page_id: str, token: str, http: Http | None = None) -> list[dict]:
    remember_secret(token)
    transport = http or default_http
    found = []
    for edge in ("videos", "feed"):
        next_url = (
            f"https://graph.facebook.com/{GRAPH_VERSION}/{page_id}/{edge}?"
            + urllib.parse.urlencode({
                "fields": "id,title,description,message,permalink_url,created_time",
                "limit": "100",
                "access_token": token,
            })
        )
        for _page in range(5):
            if not next_url:
                break
            status, raw, _headers = transport("GET", next_url, {}, None, 60)
            if status >= 400:
                raise RuntimeError(f"Graph {edge} HTTP {status}")
            payload = json.loads(raw.decode("utf-8") or "{}")
            for item in payload.get("data") or []:
                if isinstance(item, dict):
                    found.append(item)
            next_url = ((payload.get("paging") or {}).get("next")) or ""
    return found


def load_page_posts(client: MetricoolClient, now: datetime, graph: list[dict] | None = None) -> list[dict]:
    scheduled = client.list_scheduled(now - timedelta(days=120), now + timedelta(days=60))
    facebook = client.list_facebook_posts(date(2019, 1, 1), now.astimezone(PT).date() + timedelta(days=2))
    return list(scheduled) + list(facebook) + list(graph or [])


def promote_holds(state: dict, posts: list[dict], log_path: Path, when: datetime) -> int:
    promoted = 0
    for hold in list(state.get("holds") or []):
        video = Video(
            hold["video_id"],
            hold.get("title") or "",
            when,
            MIN_DURATION_SECONDS + 1,
        )
        match = find_match(posts, video)
        if not match:
            continue
        drop_hold(state, video.video_id)
        record_post(state, video, hold.get("metricool_id") or str(match.get("id") or ""), public_url_of(match), when)
        append_log(log_path, {
            "lane": "reconcile",
            "source_id": video.video_id,
            "title": fb_text(video.title),
            "metricool_id": hold.get("metricool_id") or str(match.get("id") or ""),
            "time_pt": format_pt(when),
            "live_url": public_url_of(match),
        })
        promoted += 1
    return promoted


def youtube_cookie_args() -> list[str]:
    """Optional Netscape cookie file stored in YOUTUBE_COOKIES."""
    raw = os.environ.get("YOUTUBE_COOKIES", "")
    if not raw.strip():
        return []
    path = Path(tempfile.gettempdir()) / "nathan-youtube-cookies.txt"
    path.write_text(raw, encoding="utf-8")
    path.chmod(0o600)
    return ["--cookies", str(path)]


def download_video(video_id: str, work: Path) -> Path:
    if not is_youtube_id(video_id):
        raise ValueError(f"bad YouTube id {video_id}")
    usage = shutil.disk_usage(work if work.exists() else Path("/tmp"))
    if usage.free < MIN_FREE_BYTES:
        raise RuntimeError("less than 3 GiB free, refusing to download")
    target = work / f"{video_id}.mp4"
    command = [
        "yt-dlp",
        "--no-playlist",
        "--js-runtimes", "node",
        "--merge-output-format", "mp4",
        "-f", YTDLP_FORMAT,
        "-o", str(target),
        *youtube_cookie_args(),
        f"https://www.youtube.com/watch?v={video_id}",
    ]
    proc = subprocess.run(command, capture_output=True, text=True, timeout=3600)
    if proc.returncode != 0:
        detail = (proc.stderr or proc.stdout or "").strip()[-1500:]
        raise RuntimeError(f"yt-dlp failed for {video_id}: {detail}")
    if target.exists():
        return target
    matches = list(work.glob(f"{video_id}.*"))
    if not matches:
        raise RuntimeError(f"yt-dlp produced no file for {video_id}")
    return matches[0]


def run_cmd(args: list[str], timeout: float = 180) -> str:
    proc = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
    if proc.returncode != 0:
        detail = (proc.stderr or proc.stdout or "").strip()[-1500:]
        raise RuntimeError(f"{args[0]} failed: {detail}")
    return proc.stdout


def fetch_flat(url: str) -> list[dict]:
    text = run_cmd(["yt-dlp", "--flat-playlist", "-J", "--ignore-errors", url], timeout=300)
    return parse_flat_json(text)


def fetch_text(url: str, timeout: float = 60) -> str:
    status, raw, _headers = default_http("GET", url, {"User-Agent": "RET-Media-Nathan/1.0"}, None, timeout)
    if status >= 400:
        raise RuntimeError(f"GET {url} HTTP {status}")
    return raw.decode("utf-8", "replace")


def fetch_inputs() -> tuple[list[dict], list[dict], set[str]]:
    flat = fetch_flat(CHANNEL_VIDEOS_URL)
    try:
        rss_rows = parse_rss(fetch_text(RSS_URL))
    except Exception as exc:
        log("WARN", f"YouTube RSS failed, catalog dates will be used: {exc}")
        rss_rows = []
    try:
        stream_ids = {row["id"] for row in fetch_flat(CHANNEL_STREAMS_URL)}
    except Exception as exc:
        raise RuntimeError(f"Could not list the livestreams tab, so nothing was posted: {exc}") from exc
    return flat, rss_rows, stream_ids


def merge_catalog(catalog: dict, flat: list[dict], rss_rows: list[dict], watch_html) -> bool:
    """Add new videos tab rows. Returns True when the catalog changed."""
    by_id = {row["id"]: row for row in catalog.get("videos") or []}
    changed = False
    today = datetime.now(PT).date()
    rss_dates = {row["id"]: row["published"].astimezone(PT).date().isoformat() for row in rss_rows}
    ordered = []
    for row in flat:
        current = by_id.get(row["id"])
        if current is None:
            published = rss_dates.get(row["id"])
            date_text = ""
            premiere = False
            if published is None and watch_html is not None:
                parsed = parse_watch_html(watch_html(row["id"]), today)
                if parsed["published"] is not None:
                    published = parsed["published"].isoformat()
                date_text = parsed["date_text"]
                premiere = parsed["premiere"]
            current = {
                "id": row["id"],
                "title": row.get("title") or "",
                "duration_seconds": row.get("duration"),
                "published": published,
                "date_text": date_text,
                "premiere": premiere,
            }
            changed = True
        else:
            if not current.get("title") and row.get("title"):
                current["title"] = row["title"]
                changed = True
            if current.get("duration_seconds") is None and row.get("duration") is not None:
                current["duration_seconds"] = row["duration"]
                changed = True
            if not current.get("published") and rss_dates.get(row["id"]):
                current["published"] = rss_dates[row["id"]]
                changed = True
        ordered.append(current)
    known = {row["id"] for row in ordered}
    for row in catalog.get("videos") or []:
        if row["id"] not in known:
            ordered.append(row)
    catalog["videos"] = ordered
    return changed


@dataclass
class RunResult:
    code: int = 0
    posted: list[str] = field(default_factory=list)
    held: list[str] = field(default_factory=list)
    planned: list[str] = field(default_factory=list)


def execute_lane(lane: str, videos: list[Video], now: datetime, own_state: dict, other_state: dict,
                 page_posts: list[dict], dry_run: bool, poster, reload_page, log_path: Path,
                 persist: Callable[[], None] | None = None) -> RunResult:
    result = RunResult()
    skip = posted_ids([own_state, other_state])
    due = True
    if lane == "lane3":
        due = lane3_due(CADENCE, now, last_post_time(own_state))
        chosen, problems = select_lane3(videos, now, skip, due)
    elif lane == "lane1":
        chosen, problems = select_lane1(videos, now, skip)
    else:
        raise ValueError(lane)
    for problem in problems:
        log("ERROR", problem)
        result.code = 1
    fresh = []
    for video in chosen:
        match = find_match(page_posts, video)
        if match:
            log("INFO", f"skip {video.video_id} already on Facebook ({public_url_of(match) or 'title match'})")
            if not dry_run and video.video_id not in {row.get("video_id") for row in own_state["posts"]}:
                record_post(own_state, video, str(match.get("id") or ""), public_url_of(match), now)
            continue
        fresh.append(video)
    if lane == "lane3":
        fresh = fresh[:1]
    chosen = fresh
    result.planned = [video.video_id for video in chosen]
    if not due:
        log("INFO", f"{lane} not due at cadence {CADENCE}")
    if not chosen:
        log("INFO", f"{lane} has nothing to post")
        if persist and not dry_run:
            persist()
        return result
    times = schedule_times(lane, now, len(chosen))
    for video, when in zip(chosen, times):
        text = fb_text(video.title)
        log("INFO", f"{lane} {video.video_id} at {format_pt(when)} title: {text}")
        if dry_run:
            continue
        outcome = poster(video, when)
        if outcome.get("outcome") != "posted":
            try:
                page_posts = reload_page() or []
            except Exception as exc:
                log("ERROR", f"page check after Metricool error failed: {exc}")
                page_posts = []
            match = find_match(page_posts, video)
            if match:
                outcome = {
                    "outcome": "posted",
                    "id": outcome.get("id") or str(match.get("id") or ""),
                    "live_url": public_url_of(match) or outcome.get("live_url") or "",
                    "detail": "found on the page after an error response",
                }
                log("INFO", f"{video.video_id} is already on the page, no retry")
            else:
                reason = outcome.get("detail") or "Metricool error, not retried"
                record_hold(own_state, video, reason, outcome.get("id") or "", now)
                result.held.append(video.video_id)
                result.code = 1
                log("ERROR", f"held {video.video_id}: {reason}. No automatic retry.")
                if persist:
                    persist()
                if lane == "lane3":
                    break
                continue
        record_post(own_state, video, outcome.get("id") or "", outcome.get("live_url") or "", when)
        append_log(log_path, {
            "lane": lane,
            "source_id": video.video_id,
            "title": text,
            "metricool_id": outcome.get("id") or "",
            "time_pt": format_pt(when),
            "live_url": outcome.get("live_url") or "",
        })
        result.posted.append(video.video_id)
        log("INFO", f"logged {video.video_id} metricool {outcome.get('id') or ''}")
        if persist:
            persist()
    return result


def make_poster(client: MetricoolClient, work: Path):
    def poster(video: Video, when: datetime) -> dict:
        work.mkdir(parents=True, exist_ok=True)
        path = None
        try:
            path = download_video(video.video_id, work)
            media_url = client.upload(path)
            def fetch(url: str):
                status, raw, _headers = default_http("GET", url, {"User-Agent": "RET-Media-Nathan/1.0"}, None, 30)
                return status, raw
            thumb = choose_thumbnail(video.video_id, fetch)
            try:
                thumb = client.normalize_image(thumb)
            except Exception as exc:
                log("WARN", f"thumbnail host copy failed, using the YouTube image: {exc}")
            body = facebook_post_body(video.title, media_url, thumb, when)
            return client.create_post(body)
        finally:
            if path is not None and path.exists():
                path.unlink()
            cache = work / "yt-dlp"
            if cache.exists():
                shutil.rmtree(cache, ignore_errors=True)
    return poster


def missing_secrets() -> list[str]:
    missing = []
    if not os.environ.get("METRICOOL_USER_TOKEN", "").strip():
        missing.append("METRICOOL_USER_TOKEN")
    return missing


def optional_graph() -> tuple[str, str]:
    return (
        os.environ.get("NATHAN_FB_PAGE_ID", "").strip(),
        os.environ.get("NATHAN_FB_PAGE_ACCESS_TOKEN", "").strip(),
    )


def main(lane: str) -> int:
    if lane not in STATE_PATHS:
        raise SystemExit(f"unknown lane {lane}")
    dry_run = env_flag("DRY_RUN")
    token = os.environ.get("METRICOOL_USER_TOKEN", "").strip()
    remember_secret(token)
    page_id, page_token = optional_graph()
    remember_secret(page_token)
    now = now_pt()
    log("INFO", f"{lane} start dry_run={dry_run} cadence={CADENCE}")
    if not dry_run and missing_secrets():
        log("ERROR", "Missing secrets: " + ", ".join(missing_secrets())
            + ". Optional: NATHAN_FB_PAGE_ID, NATHAN_FB_PAGE_ACCESS_TOKEN, NATHAN_METRICOOL_BLOG_ID.")
        return 1
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    try:
        flat, rss_rows, stream_ids = fetch_inputs()
    except Exception as exc:
        log("ERROR", str(exc))
        return 1
    changed = merge_catalog(catalog, flat, rss_rows, None)
    videos = assemble_videos(flat, catalog.get("videos") or [], rss_rows, stream_ids)
    own_path = STATE_PATHS[lane]
    other_lane = "lane3" if lane == "lane1" else "lane1"
    own_state = load_state(own_path)
    other_state = load_state(STATE_PATHS[other_lane])
    page_posts: list[dict] = []
    client = None
    if token:
        pinned = os.environ.get("NATHAN_METRICOOL_BLOG_ID", "").strip()
        client = MetricoolClient(token, USER_ID, pinned or None)
        try:
            if not client.blog_id:
                profile = select_nathan_brand(client.list_brands())
                client.blog_id = blog_id_of(profile)
                log("INFO", f"Metricool blogId {client.blog_id} networks: {', '.join(connected_networks(profile)) or 'none'}")
            else:
                log("INFO", f"Metricool blogId pinned to {client.blog_id}")
            graph = []
            if page_id and page_token:
                graph = graph_posts(page_id, page_token)
            elif page_id or page_token:
                log("ERROR", "Set both NATHAN_FB_PAGE_ID and NATHAN_FB_PAGE_ACCESS_TOKEN, or neither.")
                return 1
            page_posts = load_page_posts(client, now, graph)
            log("INFO", f"page check saw {len(page_posts)} Facebook or scheduled posts")
        except Exception as exc:
            log("ERROR", f"Metricool or Facebook check failed: {exc}")
            if not dry_run:
                return 1
            page_posts = []
    elif dry_run:
        log("WARN", "METRICOOL_USER_TOKEN is not set. Dry run cannot check the Facebook page.")

    def persist() -> None:
        save_state(own_path, own_state)
        if changed:
            CATALOG_PATH.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    if token and not dry_run:
        if promote_holds(own_state, page_posts, LOG_PATH, now):
            persist()
    if dry_run or client is None:
        poster = None
        reload_page = lambda: page_posts
    else:
        work = Path(tempfile.gettempdir()) / f"nathan-{lane}"
        poster = make_poster(client, work)

        def reload_page():
            graph = graph_posts(page_id, page_token) if page_id and page_token else []
            return load_page_posts(client, now_pt(), graph)

    outcome = execute_lane(
        lane, videos, now, own_state, other_state, page_posts, dry_run or client is None,
        poster or (lambda video, when: {"outcome": "hold"}),
        reload_page, LOG_PATH, None if dry_run else persist,
    )
    log("INFO", f"{lane} done posted={len(outcome.posted)} held={len(outcome.held)} planned={len(outcome.planned)}")
    return outcome.code
