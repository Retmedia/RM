#!/usr/bin/env python3
"""Unit tests for the Nathan Florence lanes. No network and no posting."""

from __future__ import annotations

import json
import os
import tempfile
import unittest
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import nathan_lib as lib

PT = ZoneInfo("America/Los_Angeles")
ROOT = Path(__file__).resolve().parents[2]


def video(video_id: str, title: str, published: datetime, duration: int = 900, livestream: bool = False) -> lib.Video:
    return lib.Video(video_id, title, published, duration, livestream=livestream)


class CopyAndCadenceTests(unittest.TestCase):
    def test_facebook_copy_keeps_a_plain_title(self):
        title = "WORST PIPELINE PADDLE OUT ON THE BEST DAY OF THE SEASON SO FAR!"
        self.assertEqual(lib.fb_text(title), title)

    def test_facebook_copy_strips_hashtags_views_and_dashes(self):
        raw = "Surf day #pipeline #hawaii \u2014 12000 views"
        self.assertEqual(lib.fb_text(raw), "Surf day -")
        self.assertNotIn("#", lib.fb_text("Session #surf"))
        self.assertEqual(lib.fb_text("Session (12,000 views)"), "Session")

    def test_tiktok_caption_keeps_hashtags(self):
        caption = "Opening day #pipeline #surf"
        self.assertEqual(lib.tiktok_caption(caption), caption)
        self.assertIn("#pipeline", lib.tiktok_caption(caption))

    def test_tiktok_slots_are_five_pacific_hours(self):
        day = date(2026, 12, 1)
        hours = [lib.tiktok_slot(day, index).hour for index in range(5)]
        self.assertEqual(hours, [7, 10, 13, 16, 19])
        self.assertEqual(lib.tiktok_slot(day, 5).date(), date(2026, 11, 30))
        self.assertTrue(lib.in_ig_window(date(2025, 12, 1)))
        self.assertTrue(lib.in_ig_window(date(2026, 12, 1)))
        self.assertFalse(lib.in_ig_window(date(2025, 11, 30)))

    def test_cadence_lasts_more_than_a_year(self):
        self.assertEqual(lib.choose_cadence(366), "1/day")
        self.assertEqual(lib.choose_cadence(365), "1/2days")
        self.assertEqual(lib.choose_cadence(183), "1/2days")
        self.assertEqual(lib.choose_cadence(182), "2/week")
        self.assertEqual(lib.choose_cadence(104), "1/4days")
        self.assertEqual(lib.CADENCE, "1/day")

    def test_lane3_due_rules(self):
        tuesday = datetime(2026, 12, 1, 11, 30, tzinfo=PT)
        self.assertEqual(tuesday.strftime("%A"), "Tuesday")
        self.assertTrue(lib.lane3_due("1/day", tuesday, None))
        self.assertFalse(lib.lane3_due("1/day", tuesday, tuesday))
        self.assertTrue(lib.lane3_due("1/2days", tuesday, tuesday - timedelta(days=2)))
        self.assertFalse(lib.lane3_due("1/2days", tuesday, tuesday - timedelta(days=1)))
        self.assertFalse(lib.lane3_due("2/week", tuesday, None))
        thursday = tuesday + timedelta(days=2)
        self.assertTrue(lib.lane3_due("2/week", thursday, None))
        self.assertFalse(lib.lane3_due("2/week", thursday, thursday))


class YoutubeTests(unittest.TestCase):
    def test_watch_page_premiere_is_not_a_livestream(self):
        parsed = lib.parse_watch_html('{"dateText":{"simpleText":"Premiered May 10, 2021"}}')
        self.assertFalse(parsed["livestream"])
        self.assertTrue(parsed["premiere"])
        self.assertEqual(parsed["published"], date(2021, 5, 10))

    def test_watch_page_stream_is_a_livestream(self):
        parsed = lib.parse_watch_html('{"dateText":{"simpleText":"Streamed live on Mar 3, 2024"}}')
        self.assertTrue(parsed["livestream"])
        self.assertEqual(parsed["published"], date(2024, 3, 3))

    def test_rss_and_flat_parse(self):
        xml = """<?xml version="1.0" encoding="UTF-8"?>
        <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
          <entry>
            <yt:videoId>kDvDGvcxla4</yt:videoId>
            <title>WORST PIPELINE PADDLE OUT</title>
            <published>2026-11-29T19:33:17+00:00</published>
            <link rel="alternate" href="https://www.youtube.com/watch?v=kDvDGvcxla4"/>
          </entry>
        </feed>"""
        rows = lib.parse_rss(xml)
        self.assertEqual(rows[0]["id"], "kDvDGvcxla4")
        self.assertEqual(rows[0]["published"].tzinfo, PT)
        flat = lib.parse_flat_json(json.dumps({"entries": [
            {"id": "kDvDGvcxla4", "title": " WORST ", "duration": 1315.2},
            {"id": "shortvid123", "title": "clip", "duration": 45},
        ]}))
        self.assertEqual(flat[0]["duration"], 1315)
        self.assertEqual(flat[0]["title"], "WORST")

    def test_stream_ids_are_excluded_and_lanes_stay_apart(self):
        now = lib.INVENTORY_NOW
        fresh = video("aaaaaaaaaaa", "New long form vlog today", now - timedelta(days=1))
        old = video("bbbbbbbbbbb", "Older long form vlog here", now - timedelta(days=30))
        live = video("ccccccccccc", "Pipe pro live day", now - timedelta(days=30), duration=8000, livestream=True)
        short = video("ddddddddddd", "Short clip", now - timedelta(days=1), duration=90)
        lane1, problems = lib.select_lane1([fresh, old, live, short], now, set())
        self.assertEqual([item.video_id for item in lane1], ["aaaaaaaaaaa"])
        self.assertEqual(problems, [])
        lane3, problems = lib.select_lane3([fresh, old, live, short], now, set(), True)
        self.assertEqual([item.video_id for item in lane3], ["bbbbbbbbbbb"])
        self.assertEqual(problems, [])
        built = lib.video_from_parts(
            {"id": "ccccccccccc", "title": "Pipe pro live day", "duration": 8000},
            {},
            None,
            {"ccccccccccc"},
        )
        self.assertTrue(built.livestream)

    def test_youtube_cookies_are_optional(self):
        previous = os.environ.pop("YOUTUBE_COOKIES", None)
        try:
            self.assertEqual(lib.youtube_cookie_args(), [])
        finally:
            if previous is not None:
                os.environ["YOUTUBE_COOKIES"] = previous

    def test_thumbnail_prefers_maxres(self):
        def fetch(url):
            if url.endswith("maxresdefault.jpg"):
                return 200, b"x" * 2000
            return 404, b""
        chosen = lib.choose_thumbnail("kDvDGvcxla4", fetch)
        self.assertTrue(chosen.endswith("/kDvDGvcxla4/maxresdefault.jpg"))

    def test_phase0_catalog_numbers(self):
        catalog = json.loads(lib.CATALOG_PATH.read_text(encoding="utf-8"))
        numbers = lib.phase0_numbers(catalog, lib.INVENTORY_NOW)
        self.assertEqual(numbers["videos_tab"], 468)
        self.assertEqual(numbers["shorts"], 16)
        self.assertEqual(numbers["longform"], 452)
        self.assertEqual(numbers["oldest"], "2019-03-07")
        self.assertEqual(numbers["newest"], "2026-11-29")
        self.assertEqual(numbers["last_12_months"], 38)
        self.assertEqual(numbers["lane1_window"], 1)
        self.assertEqual(numbers["backlog"], 451)
        self.assertEqual(numbers["chosen_cadence"], "1/day")
        self.assertGreater(numbers["days_1_per_day"], 365)
        self.assertEqual(numbers["days_1_every_2_days"], 902)
        self.assertEqual(numbers["days_2_per_week"], 1578.5)


class MetricoolTests(unittest.TestCase):
    def test_brand_match_and_networks(self):
        profiles = [
            {"id": 111, "label": "Blair", "facebook": "blair"},
            {"id": 222, "label": "Nathan Florence", "facebook": "nf", "tiktok": "nf", "instagram": "", "youtube": "nf"},
        ]
        brand = lib.select_nathan_brand(profiles)
        self.assertEqual(lib.blog_id_of(brand), "222")
        self.assertEqual(lib.connected_networks(brand), ["Facebook", "TikTok", "YouTube"])
        with self.assertRaises(LookupError):
            lib.select_nathan_brand([profiles[0]])

    def test_facebook_body_uses_the_title_twice_and_no_hashtags(self):
        when = datetime(2026, 12, 1, 19, 5, tzinfo=PT)
        body = lib.facebook_post_body(
            "Pipeline opening day",
            "https://cdn.example/video.mp4",
            "https://i.ytimg.com/vi/bbbbbbbbbbb/maxresdefault.jpg",
            when,
        )
        self.assertEqual(body["text"], "Pipeline opening day")
        self.assertEqual(body["facebookData"]["title"], body["text"])
        self.assertEqual(body["facebookData"]["type"], "POST")
        self.assertEqual(body["providers"], [{"network": "facebook"}])
        self.assertEqual(body["publicationDate"]["timezone"], "America/Los_Angeles")
        self.assertEqual(body["publicationDate"]["dateTime"], "2026-12-01T19:05:00")
        self.assertNotIn("#", json.dumps(body))
        self.assertTrue(body["autoPublish"])
        self.assertFalse(body["draft"])

    def test_classify_504_is_a_hold_and_success_is_posted(self):
        held = lib.classify_create(504, {"status": "ERROR"})
        self.assertEqual(held["outcome"], "hold")
        posted = lib.classify_create(200, {"data": {"id": 77, "providers": [
            {"network": "facebook", "status": "PENDING", "publicUrl": "https://facebook.com/posts/1"}
        ]}})
        self.assertEqual(posted["outcome"], "posted")
        self.assertEqual(posted["id"], "77")
        self.assertEqual(posted["live_url"], "https://facebook.com/posts/1")
        errored = lib.classify_create(200, {"data": {"id": 8, "providers": [{"network": "facebook", "status": "ERROR"}]}})
        self.assertEqual(errored["outcome"], "hold")
        self.assertEqual(errored["id"], "8")

    def test_page_match_is_exact_title_or_video_id(self):
        item = video("abc12345678", "Pipeline opening day", lib.INVENTORY_NOW)
        posts = [{"text": "something else", "link": "https://facebook.com/x"}]
        self.assertIsNone(lib.find_match(posts, item))
        posts.append({"text": "Pipeline opening day", "permalink_url": "https://facebook.com/p/1"})
        self.assertEqual(lib.public_url_of(lib.find_match(posts, item)), "https://facebook.com/p/1")

    def test_upload_and_create_use_one_post_call(self):
        calls = []

        def http(method, url, headers, body, timeout):
            calls.append((method, url.split("?")[0]))
            self.assertNotIn("X-Mc-Auth", headers or {}) if "metricool.com" not in url else self.assertEqual(
                headers.get("X-Mc-Auth"), "token-value"
            )
            if method == "PUT" and url.startswith("https://app.metricool.com") and "upload-transactions" in url:
                payload = {
                    "data": {
                        "presignedUrl": "https://uploads.example/file",
                        "fileUrl": "https://cdn.example/file.mp4",
                    }
                }
                return 200, json.dumps(payload).encode(), {}
            if method == "PUT" and url.startswith("https://uploads.example"):
                return 200, b"", {"ETag": "\"abc\""}
            if method == "PATCH":
                return 200, json.dumps({"data": {"fileUrl": "https://cdn.example/file.mp4"}}).encode(), {}
            if method == "POST" and url.endswith("/v2/scheduler/posts") or "/v2/scheduler/posts?" in url:
                return 504, b"<html>gateway</html>", {}
            if method == "GET" and "stats/facebook/posts" in url and "from=" in url:
                return 400, b"{}", {}
            if method == "GET" and "stats/facebook/posts" in url:
                return 200, json.dumps([{"text": "Old post"}]).encode(), {}
            return 500, b"{}", {}

        client = lib.MetricoolClient("token-value", "5223263", "999", http)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "clip.mp4"
            path.write_bytes(b"x" * 32)
            media = client.upload(path)
        self.assertEqual(media, "https://cdn.example/file.mp4")
        result = client.create_post({"text": "hi"})
        self.assertEqual(result["outcome"], "hold")
        post_calls = [call for call in calls if call[0] == "POST"]
        self.assertEqual(len(post_calls), 1)
        rows = client.list_facebook_posts(date(2019, 1, 1), date(2026, 12, 1))
        self.assertEqual(rows, [{"text": "Old post"}])

    def test_part_ranges_split_large_files(self):
        self.assertEqual(lib.plan_ranges(100), [(0, 100)])
        six = 6 * 1024 * 1024
        ranges = lib.plan_ranges(six)
        self.assertEqual(len(ranges), 2)
        self.assertGreaterEqual(ranges[0][1] - ranges[0][0], 5 * 1024 * 1024)
        twenty = 20 * 1024 * 1024
        ranges = lib.plan_ranges(twenty)
        self.assertGreater(len(ranges), 1)
        self.assertEqual(ranges[0][0], 0)
        self.assertEqual(ranges[-1][1], twenty)


class RunTests(unittest.TestCase):
    def test_504_does_not_retry_and_a_live_page_wins(self):
        now = lib.INVENTORY_NOW
        item = video("abc12345678", "Pipeline opening day", now - timedelta(days=20))
        calls = []

        def poster(found, when):
            calls.append(found.video_id)
            return {"outcome": "hold", "id": "", "live_url": "", "detail": "HTTP 504"}

        with tempfile.TemporaryDirectory() as tmp:
            log_path = Path(tmp) / "post_log.csv"
            state = lib.empty_state()
            first = lib.execute_lane(
                "lane3", [item], now, state, lib.empty_state(), [], False, poster, lambda: [], log_path,
            )
            self.assertEqual(first.held, ["abc12345678"])
            self.assertEqual(calls, ["abc12345678"])
            later = lib.execute_lane(
                "lane3", [item], now + timedelta(days=1), state, lib.empty_state(), [], False, poster, lambda: [], log_path,
            )
            self.assertEqual(later.planned, [])
            self.assertEqual(calls, ["abc12345678"])

            state = lib.empty_state()
            calls.clear()

            def reload():
                return [{"text": "Pipeline opening day", "permalink_url": "https://facebook.com/posts/9", "id": "9"}]

            second = lib.execute_lane(
                "lane3", [item], now, state, lib.empty_state(), [], False, poster, reload, log_path,
            )
            self.assertEqual(second.posted, ["abc12345678"])
            self.assertEqual(second.held, [])
            self.assertEqual(calls, ["abc12345678"])
            self.assertEqual(state["posts"][0]["live_url"], "https://facebook.com/posts/9")

    def test_dry_run_does_not_post_or_write_state(self):
        now = lib.INVENTORY_NOW
        item = video("abc12345678", "Pipeline opening day", now - timedelta(days=20))
        calls = []
        state = lib.empty_state()
        with tempfile.TemporaryDirectory() as tmp:
            outcome = lib.execute_lane(
                "lane3", [item], now, state, lib.empty_state(), [], True,
                lambda video, when: calls.append(video.video_id),
                lambda: [], Path(tmp) / "log.csv",
            )
        self.assertEqual(outcome.planned, ["abc12345678"])
        self.assertEqual(calls, [])
        self.assertEqual(state["posts"], [])
        self.assertEqual(state["holds"], [])

    def test_lane1_schedules_two_hours_apart_oldest_first(self):
        now = datetime(2026, 12, 1, 9, 0, tzinfo=PT)
        older = video("aaaaaaaaaaa", "Older new vlog title", now - timedelta(days=2))
        newer = video("bbbbbbbbbbb", "Newer new vlog title", now - timedelta(hours=3))
        chosen, _problems = lib.select_lane1([newer, older], now, set())
        self.assertEqual([item.video_id for item in chosen], ["aaaaaaaaaaa", "bbbbbbbbbbb"])
        times = lib.schedule_times("lane1", now, 2)
        self.assertEqual(times[1] - times[0], timedelta(hours=2))
        self.assertEqual(times[0].tzinfo, PT)


class RepoTests(unittest.TestCase):
    def test_workflows_default_to_dry_run_and_stay_separate(self):
        daily = (ROOT / ".github/workflows/nathan-yt-fb-daily.yml").read_text(encoding="utf-8")
        backlog = (ROOT / ".github/workflows/nathan-yt-fb-backlog.yml").read_text(encoding="utf-8")
        for text in (daily, backlog):
            self.assertIn("workflow_dispatch", text)
            self.assertIn("default: true", text)
            self.assertIn("DRY_RUN:", text)
            self.assertNotIn("\u2014", text)
        self.assertIn("0 17 * * *", daily)
        self.assertIn("0 19 * * *", backlog)
        self.assertIn("lane1_yt_fb_daily.py", daily)
        self.assertIn("lane3_yt_fb_backlog.py", backlog)
        self.assertNotIn("lane3_yt_fb_backlog.py", daily)
        self.assertNotIn("lane1_yt_fb_daily.py", backlog)

    def test_source_has_no_em_dash(self):
        roots = [Path(__file__).resolve().parent, ROOT / ".github/workflows"]
        for folder in roots:
            for path in folder.rglob("*"):
                if not path.is_file():
                    continue
                if path.suffix not in {".py", ".md", ".yml", ".json", ".csv", ".gitignore"}:
                    continue
                text = path.read_text(encoding="utf-8")
                self.assertNotIn("\u2014", text, str(path))
                self.assertNotIn("\u2013", text, str(path))


if __name__ == "__main__":
    unittest.main()
