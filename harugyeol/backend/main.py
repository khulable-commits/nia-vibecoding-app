import os
import re
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, StrictStr
if __package__:
    from .diary_logic import Emotion
    from .diary_store import DiaryStore
else:
    from diary_logic import Emotion
    from diary_store import DiaryStore
DB_PATH = os.environ.get("DIARY_DB_PATH", "/workspace/data/app.db")
class EntryInput(BaseModel):
    text: StrictStr
    emotion: Emotion
class Entry(BaseModel):
    date: str
    text: str
    emotion: Emotion
    comment: str
    summary: str
    created_at: str
    updated_at: str
class EntryList(BaseModel):
    entries: list[Entry]
def parse_date(value: str) -> date:
    try:
        if re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
            return date.fromisoformat(value)
    except ValueError:
        pass
    raise HTTPException(status_code=422, detail="YYYY-MM-DD 형식의 실제 날짜를 입력해 주세요.")
def create_app(db_path: str | Path = DB_PATH) -> FastAPI:
    store = DiaryStore(db_path)
    @asynccontextmanager
    async def lifespan(_: FastAPI):
        store.initialize()
        yield
    app = FastAPI(lifespan=lifespan)
    @app.middleware("http")
    async def prevent_diary_caching(request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response
    @app.get("/api/health")
    def health():
        return {"ok": True}
    @app.get("/api/entries", response_model=EntryList)
    def list_entries():
        return {"entries": store.list_entries()}
    @app.put("/api/entries/{date}", response_model=Entry)
    def put_entry(date: str, item: EntryInput):
        day = parse_date(date)
        text = item.text.strip()
        if not text or len(text) > 500:
            raise HTTPException(status_code=422, detail="회고를 1자 이상 500자 이내로 입력해 주세요.")
        if "\0" in text:
            raise HTTPException(status_code=422, detail="회고에 올바르지 않은 문자가 있어요.")
        # Reject lone UTF-16 surrogates before binding text into SQLite.
        try:
            text.encode("utf-8")
        except UnicodeEncodeError:
            raise HTTPException(status_code=422, detail="회고에 올바르지 않은 문자가 있어요.") from None
        return store.save_entry(day, text, item.emotion)
    @app.delete("/api/entries/{date}")
    def delete_entry(date: str):
        store.delete_entry(parse_date(date))
        return {"ok": True}
    @app.get("/api/stats")
    def stats(days: str = "7", end: str | None = None):
        if days not in {"7", "30"}:
            raise HTTPException(status_code=422, detail="통계 기간은 7일 또는 30일을 선택해 주세요.")
        return store.stats(int(days), parse_date(end) if end is not None else date.today())
    @app.get("/api/insights")
    def insights(today: str | None = None):
        return store.insights(parse_date(today) if today is not None else date.today())
    @app.get("/api/export")
    def export_entries():
        return JSONResponse(
            {"entries": store.list_entries()},
            headers={"Content-Disposition": 'attachment; filename="harugyeol-records.json"'},
        )
    return app
app = create_app()
