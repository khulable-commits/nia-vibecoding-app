import os
import sqlite3
from contextlib import asynccontextmanager, closing
from datetime import date, datetime, timedelta, timezone
from typing import Annotated, Literal, Optional
from fastapi import FastAPI, HTTPException, Path, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, StrictStr
DB_PATH = os.environ.get("APP_DB_PATH", "/workspace/data/app.db")
def get_db():
    os.makedirs(os.path.dirname(os.path.abspath(DB_PATH)), mode=0o700, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn
def init_db():
    with closing(get_db()) as conn, conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP)""")
@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    init_events()
    yield
app = FastAPI(lifespan=lifespan)
@app.get("/api/health")
def health():
    return {"ok": True}
Status = Literal["응모함", "당첨", "미당첨"]
Artwork = Literal["plant", "coffee", "book", "bag", "headphones", "gift"]
EventID = Annotated[int, Path(ge=1, le=2**63 - 1)]
KST = timezone(timedelta(hours=9))
EVENT_FIELDS = "id, title, organizer, prize, deadline, announcement, status, artwork"
INSERT_EVENT = """INSERT INTO events
    (title, organizer, prize, deadline, announcement, status, artwork)
    VALUES (?, ?, ?, ?, ?, ?, ?)"""
FIELD_LABELS = {"title": "이벤트 이름", "organizer": "주최", "prize": "경품"}
class StatusPayload(BaseModel):
    status: Status
class EventPayload(StatusPayload):
    title: StrictStr
    organizer: StrictStr
    prize: StrictStr
    deadline: StrictStr
    announcement: StrictStr
    artwork: Optional[Artwork] = None
class Event(EventPayload):
    id: int
    artwork: Artwork
def kst_today():
    return datetime.now(KST).date()
def init_events():
    with closing(get_db()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        conn.execute("""CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            organizer TEXT NOT NULL,
            prize TEXT NOT NULL,
            deadline TEXT NOT NULL,
            announcement TEXT NOT NULL CHECK (announcement >= deadline),
            status TEXT NOT NULL CHECK (status IN ('응모함', '당첨', '미당첨')),
            artwork TEXT NOT NULL CHECK (artwork IN ('plant', 'coffee', 'book', 'bag', 'headphones', 'gift'))
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS event_metadata (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL
        )""")
        if conn.execute("SELECT 1 FROM event_metadata WHERE key = ?", ("seed_v1",)).fetchone():
            return
        today = kst_today()
        examples = (
            ("초록생활 실천 인증 이벤트", "그린시티 환경재단", "친환경 생활용품 키트", 0, 5, "응모함", "plant"),
            ("데일리 커피 신메뉴 체험단", "데일리 커피", "아메리카노 모바일 교환권", 2, 7, "응모함", "coffee"),
            ("책과 함께하는 독서 챌린지", "온새미 도서관", "도서문화상품권 3만 원권", 5, 10, "응모함", "book"),
            ("취향 발견 위시리스트 이벤트", "오브제 스토어", "쇼핑 상품권 5만 원권", 11, 15, "응모함", "bag"),
            ("나만의 플레이리스트 공유 이벤트", "사운드웨이브", "무선 헤드폰", -6, -1, "당첨", "headphones"),
        )
        conn.executemany(INSERT_EVENT, (
            (title, organizer, prize, (today + timedelta(days=due)).isoformat(),
             (today + timedelta(days=result)).isoformat(), status, artwork)
            for title, organizer, prize, due, result, status, artwork in examples
        ))
        conn.execute("INSERT INTO event_metadata (key, value) VALUES (?, ?)", ("seed_v1", today.isoformat()))
@app.exception_handler(RequestValidationError)
async def request_validation_error(_: Request, exc: RequestValidationError):
    loc = exc.errors()[0]["loc"]
    field = loc[-1] if loc else None
    messages = {
        "deadline": "응모 마감일을 YYYY-MM-DD 형식으로 입력해 주세요.",
        "announcement": "발표일을 YYYY-MM-DD 형식으로 입력해 주세요.",
        "status": "응모함, 당첨, 미당첨 중 하나를 선택해 주세요.",
        "artwork": "지원되는 이벤트 그림을 선택해 주세요.",
        "event_id": "이벤트 번호가 올바르지 않아요.",
    }
    detail = (f"{FIELD_LABELS[field]} 항목에 내용을 입력해 주세요." if field in FIELD_LABELS
              else messages.get(field, "이벤트 입력 내용을 다시 확인해 주세요."))
    return JSONResponse(status_code=422, content={"detail": detail})
def validate_date(value: str, label: str):
    try:
        parsed = date.fromisoformat(value)
        if parsed.isoformat() == value:
            return parsed
    except ValueError:
        pass
    raise HTTPException(422, f"올바른 {label}을 YYYY-MM-DD 형식으로 입력해 주세요.")
def event_values(payload: EventPayload):
    values = []
    for field, label in FIELD_LABELS.items():
        value = getattr(payload, field).strip()
        if not value:
            raise HTTPException(422, f"{label} 항목에 내용을 입력해 주세요.")
        values.append(value)
    deadline = validate_date(payload.deadline, "응모 마감일")
    announcement = validate_date(payload.announcement, "발표일")
    if announcement < deadline:
        raise HTTPException(422, "발표일은 응모 마감일과 같거나 그 이후여야 해요.")
    return (*values, deadline.isoformat(), announcement.isoformat(), payload.status)
def require_event(found):
    if not found:
        raise HTTPException(404, "이벤트를 찾을 수 없어요.")
def read_event(conn, event_id):
    row = conn.execute(f"SELECT {EVENT_FIELDS} FROM events WHERE id = ?", (event_id,)).fetchone()
    require_event(row is not None)
    return dict(row)
@app.get("/api/events", response_model=list[Event])
def list_events():
    with closing(get_db()) as conn:
        return [dict(row) for row in conn.execute(f"SELECT {EVENT_FIELDS} FROM events ORDER BY id")]
@app.post("/api/events", response_model=Event, status_code=201)
def create_event(payload: EventPayload):
    values = event_values(payload)
    with closing(get_db()) as conn, conn:
        result = conn.execute(INSERT_EVENT, (*values, payload.artwork or "gift"))
        return read_event(conn, result.lastrowid)
@app.put("/api/events/{event_id}", response_model=Event)
def update_event(event_id: EventID, payload: EventPayload):
    values = event_values(payload)
    with closing(get_db()) as conn, conn:
        result = conn.execute("""UPDATE events SET title = ?, organizer = ?, prize = ?,
            deadline = ?, announcement = ?, status = ?, artwork = COALESCE(?, artwork)
            WHERE id = ?""", (*values, payload.artwork, event_id))
        require_event(result.rowcount == 1)
        return read_event(conn, event_id)
@app.patch("/api/events/{event_id}/status", response_model=Event)
def update_event_status(event_id: EventID, payload: StatusPayload):
    with closing(get_db()) as conn, conn:
        result = conn.execute("UPDATE events SET status = ? WHERE id = ?", (payload.status, event_id))
        require_event(result.rowcount == 1)
        return read_event(conn, event_id)
@app.delete("/api/events/{event_id}", status_code=204)
def delete_event(event_id: EventID):
    with closing(get_db()) as conn, conn:
        result = conn.execute("DELETE FROM events WHERE id = ?", (event_id,))
        require_event(result.rowcount == 1)
    return Response(status_code=204)
