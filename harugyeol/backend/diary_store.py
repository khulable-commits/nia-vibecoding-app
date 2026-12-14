"""SQLite storage and materialized diary statistics."""

import json
import sqlite3
from contextlib import closing, contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

if __package__:
    from .diary_logic import EMOTIONS, Emotion, keyword_counts, make_comment, summarize
else:
    from diary_logic import EMOTIONS, Emotion, keyword_counts, make_comment, summarize

ENTRY_FIELDS = "date, text, emotion, comment, summary, created_at, updated_at"
SCHEMA = """
CREATE TABLE IF NOT EXISTS diary_entries (
    date TEXT PRIMARY KEY NOT NULL,
    text TEXT NOT NULL CHECK(length(text) BETWEEN 1 AND 500),
    emotion TEXT NOT NULL CHECK(emotion IN ('기쁨','평온','지침','불안','짜증','뿌듯함')),
    comment TEXT NOT NULL,
    comment_key TEXT NOT NULL,
    summary TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS daily_emotion_counts (
    date TEXT PRIMARY KEY REFERENCES diary_entries(date) ON DELETE CASCADE,
    emotion TEXT NOT NULL,
    count INTEGER NOT NULL CHECK(count = 1)
);
CREATE TABLE IF NOT EXISTS daily_keyword_counts (
    date TEXT NOT NULL REFERENCES diary_entries(date) ON DELETE CASCADE,
    word TEXT NOT NULL,
    count INTEGER NOT NULL CHECK(count > 0),
    PRIMARY KEY(date, word)
);
CREATE TABLE IF NOT EXISTS period_aggregates (
    days INTEGER NOT NULL CHECK(days IN (7,30)),
    end_date TEXT NOT NULL,
    start_date TEXT NOT NULL,
    payload TEXT NOT NULL,
    PRIMARY KEY(days, end_date)
);
"""


def earlier(anchor: date, days: int) -> date:
    return date.fromordinal(max(date.min.toordinal(), anchor.toordinal() - days))


def top_emotion(distribution: dict[str, int]) -> str | None:
    if not any(distribution.values()):
        return None
    return max(EMOTIONS, key=lambda label: distribution.get(label, 0))


class DiaryStore:
    def __init__(self, path: str | Path):
        self.path = Path(path)

    @contextmanager
    def connect(self, *, write: bool = False):
        with closing(sqlite3.connect(self.path, timeout=5)) as db:
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA foreign_keys = ON")
            with db:
                db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
                yield db

    def initialize(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(self.path, timeout=5)) as db:
            db.executescript(SCHEMA)

    def list_entries(self) -> list[dict]:
        with self.connect() as db:
            return [dict(row) for row in db.execute(f"SELECT {ENTRY_FIELDS} FROM diary_entries ORDER BY date DESC")]

    def save_entry(self, day: date, text: str, emotion: Emotion) -> dict:
        key = day.isoformat()
        with self.connect(write=True) as db:
            old = db.execute("SELECT comment FROM diary_entries WHERE date = ?", (key,)).fetchone()
            recent = [row["emotion"] for row in db.execute(
                """SELECT emotion FROM daily_emotion_counts WHERE date >= ? AND date < ?
                   ORDER BY date DESC LIMIT 5""",
                (earlier(day, 7).isoformat(), key),
            )]
            comment, comment_key = make_comment(text, emotion, recent, old["comment"] if old else None)
            now = datetime.now(timezone.utc).isoformat(timespec="microseconds")
            db.execute(
                """INSERT INTO diary_entries (date, text, emotion, comment, comment_key, summary, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                   ON CONFLICT(date) DO UPDATE SET text = excluded.text, emotion = excluded.emotion,
                       comment = excluded.comment, comment_key = excluded.comment_key,
                       summary = excluded.summary, updated_at = excluded.updated_at""",
                (key, text, emotion, comment, comment_key, summarize(text), now, now),
            )
            db.execute(
                """INSERT INTO daily_emotion_counts(date, emotion, count) VALUES (?, ?, 1)
                   ON CONFLICT(date) DO UPDATE SET emotion = excluded.emotion""", (key, emotion),
            )
            db.execute("DELETE FROM daily_keyword_counts WHERE date = ?", (key,))
            db.executemany(
                "INSERT INTO daily_keyword_counts(date, word, count) VALUES (?, ?, ?)",
                ((key, word, count) for word, count in keyword_counts(text).items()),
            )
            self._invalidate_periods(db, key)
            return dict(db.execute(f"SELECT {ENTRY_FIELDS} FROM diary_entries WHERE date = ?", (key,)).fetchone())

    def delete_entry(self, day: date) -> None:
        key = day.isoformat()
        with self.connect(write=True) as db:
            removed = db.execute("DELETE FROM diary_entries WHERE date = ?", (key,)).rowcount
            if removed:
                self._invalidate_periods(db, key)

    @staticmethod
    def _invalidate_periods(db: sqlite3.Connection, key: str) -> None:
        db.execute("DELETE FROM period_aggregates WHERE start_date <= ? AND end_date >= ?", (key, key))

    @staticmethod
    def _streak(db: sqlite3.Connection, end: date) -> int:
        """Yesterday keeps a streak alive if today's entry hasn't been written yet."""
        expected = end.toordinal()
        streak = 0
        for row in db.execute("SELECT date FROM daily_emotion_counts WHERE date <= ? ORDER BY date DESC", (end.isoformat(),)):
            entry_date = date.fromisoformat(row["date"]).toordinal()
            if streak == 0 and entry_date == expected - 1:
                expected -= 1
            if entry_date != expected:
                break
            streak += 1
            expected -= 1
        return streak

    def stats(self, days: int, end: date) -> dict:
        first = earlier(end, days - 1)
        span = (first.isoformat(), end.isoformat())
        # One transaction keeps the period cache and streak on the same snapshot.
        with self.connect(write=True) as db:
            cached = db.execute(
                "SELECT payload FROM period_aggregates WHERE days = ? AND end_date = ?", (days, span[1]),
            ).fetchone()
            if cached:
                payload = json.loads(cached["payload"])
            else:
                by_day = dict(db.execute(
                    "SELECT date, emotion FROM daily_emotion_counts WHERE date BETWEEN ? AND ?", span,
                ))
                distribution = dict.fromkeys(EMOTIONS, 0)
                distribution.update(dict(db.execute(
                    """SELECT emotion, SUM(count) FROM daily_emotion_counts
                       WHERE date BETWEEN ? AND ? GROUP BY emotion""", span,
                )))
                keywords = [dict(row) for row in db.execute(
                    """SELECT word, SUM(count) AS count FROM daily_keyword_counts WHERE date BETWEEN ? AND ?
                       GROUP BY word ORDER BY count DESC, word ASC LIMIT 10""", span,
                )]
                dates = [(first + timedelta(days=index)).isoformat() for index in range((end - first).days + 1)]
                payload = {
                    "days": days, "total": len(by_day), "topEmotion": top_emotion(distribution),
                    "distribution": distribution, "keywords": keywords,
                    "trend": [{"date": key, "emotion": by_day.get(key)} for key in dates],
                }
                db.execute(
                    "INSERT INTO period_aggregates(days, end_date, start_date, payload) VALUES (?, ?, ?, ?)",
                    (days, span[1], span[0], json.dumps(payload, ensure_ascii=False)),
                )
            return {**payload, "streak": self._streak(db, end)}

    def insights(self, today: date) -> dict:
        key = today.isoformat()
        with self.connect() as db:
            row = db.execute("SELECT summary FROM diary_entries WHERE date = ?", (key,)).fetchone()
            distribution = dict(db.execute(
                """SELECT emotion, SUM(count) FROM daily_emotion_counts
                   WHERE date BETWEEN ? AND ? GROUP BY emotion""", (earlier(today, 29).isoformat(), key),
            ))
            if not distribution:
                distribution = dict(db.execute(
                    """SELECT emotion, SUM(count) FROM (
                           SELECT emotion, count FROM daily_emotion_counts WHERE date <= ? ORDER BY date DESC LIMIT 30
                       ) GROUP BY emotion""", (key,),
                ))
            tag = top_emotion(distribution)
            return {"todaySummary": row["summary"] if row else None, "recommendedEmotion": tag}
