"""Run with `python -m unittest backend.test_diary -v` from the project root."""

import asyncio
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit

from .diary_logic import EMOTIONS, keyword_counts, make_comment, summarize
from .main import create_app


async def request(app, method, url, payload=None):
    """Exercise FastAPI's ASGI interface without a server or an HTTP client dependency."""
    path = urlsplit(url)
    messages = []
    body_sent = False
    hold_connection = asyncio.Event()
    body = json.dumps(payload).encode() if payload is not None else b""

    async def receive():
        nonlocal body_sent
        if body_sent:
            await hold_connection.wait()
            return {"type": "http.disconnect"}
        body_sent = True
        return {"type": "http.request", "body": body, "more_body": False}

    async def send(message):
        messages.append(message)
        if message["type"] == "http.response.body" and not message.get("more_body", False):
            hold_connection.set()

    scope = {
        "type": "http", "asgi": {"version": "3.0", "spec_version": "2.4"},
        "http_version": "1.1", "method": method, "scheme": "http", "path": path.path,
        "query_string": path.query.encode(), "root_path": "", "headers": [(b"content-type", b"application/json")],
    }
    await asyncio.wait_for(app(scope, receive, send), timeout=5)
    raw = b"".join(message.get("body", b"") for message in messages)
    return messages[0]["status"], dict(messages[0]["headers"]), json.loads(raw)


class DiaryApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "test.db"
        self.app = create_app(self.path)
        lifespan = self.app.router.lifespan_context(self.app)
        await lifespan.__aenter__()
        self.addAsyncCleanup(lifespan.__aexit__, None, None, None)

    async def api(self, method, path, payload=None, status=200):
        actual, headers, result = await request(self.app, method, f"/api/{path}", payload)
        self.assertEqual(actual, status, result)
        self.assertEqual(headers.get(b"cache-control"), b"no-store")
        return result

    async def put(self, day, text, emotion, status=200):
        return await self.api("PUT", f"entries/{day}", {"text": text, "emotion": emotion}, status)

    async def test_empty_state_and_validation(self):
        self.assertEqual(await self.api("GET", "entries"), {"entries": []})
        self.assertEqual(await self.api("GET", "insights?today=2026-03-10"), {
            "todaySummary": None, "recommendedEmotion": None,
        })
        stats = await self.api("GET", "stats?days=7&end=2026-03-10")
        self.assertEqual(stats["total"], 0)
        self.assertEqual(stats["streak"], 0)
        self.assertIsNone(stats["topEmotion"])
        self.assertEqual(stats["distribution"], dict.fromkeys(EMOTIONS, 0))
        self.assertEqual(stats["keywords"], [])
        self.assertEqual(len(stats["trend"]), 7)
        self.assertEqual(stats["trend"][0], {"date": "2026-03-04", "emotion": None})
        self.assertEqual(stats["trend"][-1], {"date": "2026-03-10", "emotion": None})

        for malformed in ("2026-02-29", "2026-3-10", "20260310", "0000-01-01"):
            await self.put(malformed, "산책", "평온", status=422)
        for invalid_text in ("   ", "가" * 501, 123, "\0산책"):
            await self.put("2026-03-10", invalid_text, "평온", status=422)
        await self.put("2026-03-10", "산책", "calm", status=422)
        await self.api("GET", "stats?days=8&end=2026-03-10", status=422)
        await self.api("GET", "stats?days=30&end=2026-02-30", status=422)
        await self.api("DELETE", "entries/2026-04-31", status=422)
        self.assertEqual(await self.api("GET", "entries"), {"entries": []})
        accepted = await self.put("2024-02-29", " " + "가" * 500 + " ", "평온")
        self.assertEqual(len(accepted["text"]), 500)
        self.assertTrue(accepted["summary"].endswith("…"))

    async def test_upsert_restart_and_export(self):
        text = "오늘은 산책을 했다."
        first = await self.put("2026-03-09", f"  {text}\n", "평온")
        second = await self.put("2026-03-09", text, "평온")
        self.assertEqual(set(second), {"date", "text", "emotion", "comment", "summary", "created_at", "updated_at"})
        self.assertEqual(second["text"], text)
        self.assertEqual(second["summary"], text)
        self.assertEqual(second["created_at"], first["created_at"])
        self.assertGreaterEqual(second["updated_at"], first["updated_at"])
        self.assertNotEqual(second["comment"], first["comment"])
        new = await self.put("2026-03-10", "친구와 산책하고 마음이 평온했다.", "평온")
        expected = {"entries": [new, second]}
        self.assertEqual(await self.api("GET", "entries"), expected)
        self.assertEqual(await self.api("GET", "insights?today=2026-03-10"), {
            "todaySummary": new["summary"], "recommendedEmotion": "평온",
        })

        # Fresh app instance exercises initialization on the existing SQLite file.
        reopened = create_app(self.path)
        async with reopened.router.lifespan_context(reopened):
            status, headers, exported = await request(reopened, "GET", "/api/export")
            self.assertEqual(status, 200)
            self.assertIn(b"attachment", headers[b"content-disposition"])
            self.assertEqual(exported, expected)
            self.assertEqual((await request(reopened, "GET", "/api/entries"))[2], expected)

    async def test_materialized_stats_follow_edits_and_deletes(self):
        await self.put("2026-02-22", "과일과 점심을 먹었다.", "기쁨")
        await self.put("2026-03-08", "오늘 산책을 하고 커피를 마셨다.", "평온")
        await self.put("2026-03-09", "산책에서 산책을 떠올렸다.", "평온")
        await self.put("2026-03-10", "업무를 마쳤다.", "뿌듯함")
        week_url = "stats?days=7&end=2026-03-10"
        month_url = "stats?days=30&end=2026-03-10"
        week = await self.api("GET", week_url)
        month = await self.api("GET", month_url)
        self.assertEqual(week["total"], 3)
        self.assertEqual(month["total"], 4)
        self.assertEqual(len(month["trend"]), 30)
        self.assertEqual(week["streak"], 3)
        self.assertEqual(month["streak"], 3)
        self.assertEqual(week["topEmotion"], "평온")
        self.assertEqual(week["distribution"]["평온"], 2)
        self.assertEqual(month["distribution"]["기쁨"], 1)
        self.assertEqual(week["keywords"][0], {"word": "산책", "count": 3})
        self.assertEqual(await self.api("GET", week_url), week)  # Cached response agrees.

        await self.put("2026-03-09", "고양이와 고양이랑 시간을 보냈다.", "뿌듯함")
        edited = await self.api("GET", week_url)
        self.assertEqual(edited["streak"], 3)
        self.assertEqual(edited["total"], 3)
        self.assertEqual(edited["topEmotion"], "뿌듯함")
        self.assertEqual(edited["keywords"][0], {"word": "고양이", "count": 2})
        self.assertEqual(next(item["count"] for item in edited["keywords"] if item["word"] == "산책"), 1)
        self.assertEqual((await self.api("GET", month_url))["distribution"]["뿌듯함"], 2)

        self.assertEqual(await self.api("DELETE", "entries/2026-03-09"), {"ok": True})
        self.assertEqual(await self.api("DELETE", "entries/2026-03-09"), {"ok": True})
        deleted = await self.api("GET", week_url)
        self.assertEqual(deleted["streak"], 1)
        self.assertEqual(deleted["total"], 2)
        self.assertEqual(deleted["trend"][-2], {"date": "2026-03-09", "emotion": None})
        self.assertNotIn("고양이", {item["word"] for item in deleted["keywords"]})
        self.assertEqual((await self.api("GET", month_url))["total"], 3)
        self.assertEqual((await self.api("GET", "stats?days=7&end=2026-03-11"))["streak"], 1)
        self.assertEqual((await self.api("GET", "stats?days=7&end=2026-03-12"))["streak"], 0)

        db = sqlite3.connect(self.path)
        try:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM daily_emotion_counts").fetchone()[0], 3)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM daily_keyword_counts WHERE date = ?", ("2026-03-09",)).fetchone()[0], 0)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM period_aggregates WHERE end_date = ?", ("2026-03-10",)).fetchone()[0], 2)
        finally:
            db.close()

    async def test_streak_is_independent_of_selected_window(self):
        for day in range(1, 12):
            await self.put(f"2026-03-{day:02}", "오늘 산책을 했다.", "평온")
        now = await self.api("GET", "stats?days=7&end=2026-03-11")
        self.assertEqual(now["total"], 7)
        self.assertEqual(now["streak"], 11)
        await self.api("DELETE", "entries/2026-03-02")  # Outside the cached seven-day window.
        later = await self.api("GET", "stats?days=7&end=2026-03-11")
        self.assertEqual(later["total"], 7)
        self.assertEqual(later["streak"], 9)


class DiaryLanguageTests(unittest.TestCase):
    def test_cues_length_and_recent_emotions(self):
        short, _ = make_comment("산책", "평온", [], None)
        long, _ = make_comment("산책을 했다. " * 20, "평온", [], None)
        expressed, _ = make_comment("정말 피곤했다.", "평온", [], None)
        self.assertIn("짧은 한 줄", short)
        self.assertIn("찬찬히", long)
        self.assertIn("달라도 괜찮아요", expressed)
        # Control variant selection without making production comments deterministic.
        from unittest.mock import patch
        with patch("backend.diary_logic.choice", side_effect=lambda variants: variants[-1]):
            recurring, key = make_comment("산책", "평온", ["평온", "평온"], None)
            self.assertIn("최근에 자주 만난 감정", recurring)
            self.assertTrue(key.endswith(":repeat"))

    def test_keywords_and_summary(self):
        counts = keyword_counts("오늘은 커피를 정말 좋아했다. 커피와 산책에서 산책을 했다. 바다에도 바다에 갔다. 에서")
        self.assertEqual(counts["커피"], 2)
        self.assertEqual(counts["산책"], 2)
        self.assertEqual(counts["바다"], 2)
        self.assertTrue({"오늘", "정말", "했다", "에서"}.isdisjoint(counts))
        self.assertEqual(summarize("  친구와\n 함께 걸었다.  "), "친구와 함께 걸었다.")
        self.assertLessEqual(len(summarize("기억해 두고 싶은 하루였다. " * 15)), 57)
