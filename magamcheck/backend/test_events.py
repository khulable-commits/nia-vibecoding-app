import unittest
from datetime import date, datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from fastapi import HTTPException
from pydantic import ValidationError
from backend import main
class EventStorageTests(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        db_path = patch.object(main, "DB_PATH", str(Path(directory.name) / "test.db"))
        db_path.start()
        self.addCleanup(db_path.stop)
        with patch.object(main, "kst_today", return_value=date(2026, 6, 1)):
            main.init_events()
    def payload(self, **overrides):
        return main.EventPayload(**{
            "title": "  테스트 이벤트  ",
            "organizer": "  주최 기관  ",
            "prize": "  경품  ",
            "deadline": "2026-06-01",
            "announcement": "2026-06-01",
            "status": "응모함",
            **overrides,
        })
    def test_today_changes_at_korean_midnight(self):
        before = datetime(2026, 5, 31, 14, 59, tzinfo=timezone.utc)
        after = datetime(2026, 5, 31, 15, 0, tzinfo=timezone.utc)
        instants = iter((before, after))
        with patch.object(main, "datetime") as clock:
            clock.now.side_effect = lambda tz: next(instants).astimezone(tz)
            self.assertEqual(main.kst_today(), date(2026, 5, 31))
            self.assertEqual(main.kst_today(), date(2026, 6, 1))
    def test_seed_uses_korean_today_and_only_runs_once(self):
        events = main.list_events()
        self.assertEqual([(e["deadline"], e["announcement"], e["status"], e["artwork"]) for e in events], [
            ("2026-06-01", "2026-06-06", "응모함", "plant"),
            ("2026-06-03", "2026-06-08", "응모함", "coffee"),
            ("2026-06-06", "2026-06-11", "응모함", "book"),
            ("2026-06-12", "2026-06-16", "응모함", "bag"),
            ("2026-05-26", "2026-05-31", "당첨", "headphones"),
        ])
        main.init_events()
        self.assertEqual(main.list_events(), events)
        for event in events:
            self.assertEqual(main.delete_event(event["id"]).status_code, 204)
        main.init_events()
        self.assertEqual(main.list_events(), [])
    def test_mutations_persist_and_edit_preserves_artwork(self):
        event = main.create_event(self.payload())
        self.assertEqual((event["title"], event["organizer"], event["prize"], event["artwork"]),
                         ("테스트 이벤트", "주최 기관", "경품", "gift"))
        event_id = event["id"]
        main.update_event(event_id, self.payload(artwork="book"))
        edited = main.update_event(event_id, self.payload(title="편집한 이벤트"))
        self.assertEqual((edited["title"], edited["artwork"]), ("편집한 이벤트", "book"))
        won = main.update_event_status(event_id, main.StatusPayload(status="당첨"))
        self.assertEqual(won, {**edited, "status": "당첨"})
        main.init_events()
        self.assertIn(won, main.list_events())
        main.delete_event(event_id)
        self.assertNotIn(won, main.list_events())
    def test_invalid_text_dates_and_status_are_rejected(self):
        for overrides, label in [({"title": "  \t"}, "이벤트 이름"),
                                 ({"organizer": ""}, "주최"),
                                 ({"prize": " "}, "경품"),
                                 ({"deadline": "2026-02-30"}, "응모 마감일"),
                                 ({"announcement": "20260602"}, "발표일"),
                                 ({"announcement": "2026-05-31"}, "발표일")]:
            with self.subTest(overrides=overrides):
                with self.assertRaises(HTTPException) as error:
                    main.create_event(self.payload(**overrides))
                self.assertEqual(error.exception.status_code, 422)
                self.assertIn(label, error.exception.detail)
        with self.assertRaises(ValidationError):
            main.StatusPayload(status="대기")
        self.assertEqual(len(main.list_events()), 5)
    def test_missing_events_return_korean_not_found(self):
        for update in (lambda: main.update_event(999, self.payload()),
                       lambda: main.update_event_status(999, main.StatusPayload(status="당첨")),
                       lambda: main.delete_event(999)):
            with self.assertRaises(HTTPException) as error:
                update()
            self.assertEqual((error.exception.status_code, error.exception.detail),
                             (404, "이벤트를 찾을 수 없어요."))
if __name__ == "__main__":
    unittest.main()
