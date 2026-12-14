import os
import re
import sqlite3
from contextlib import closing, contextmanager
from datetime import datetime, timezone
from typing import Annotated, Literal
from urllib.parse import urlsplit
from uuid import UUID, uuid4
from fastapi import FastAPI, Header, HTTPException, Query
from pydantic import BaseModel, Field, StrictBool, field_validator
DB_PATH = "/workspace/data/app.db"
Category = Literal["대화", "개인비서", "검색", "창작"]
SortOrder = Literal["recent", "name"]
CategoryFilter = Literal["all", "전체", "", "대화", "개인비서", "검색", "창작"]
WorkspaceId = Annotated[UUID, Header(alias="X-Workspace-Id")]
# Stable keys let clients map the default cards to their bundled illustrations.
DEFAULT_CARDS = (
    ("chatgpt", "ChatGPT", "아이디어부터 문제 해결까지, 다재다능한 AI 파트너", "대화", "https://chatgpt.com"),
    ("claude", "Claude", "긴 문서 분석과 섬세한 글쓰기를 돕는 AI", "대화", "https://claude.ai"),
    ("gemini", "Gemini", "일상 질문부터 복잡한 작업까지 돕는 AI 비서", "개인비서", "https://gemini.google.com"),
    ("perplexity", "Perplexity", "출처와 함께 답을 찾는 AI 검색 서비스", "검색", "https://www.perplexity.ai"),
    ("grok", "Grok", "시사 이슈를 탐색하고 질문에 답하는 AI", "검색", "https://grok.com"),
    ("pickle", "Pickle", "일상과 업무를 돕는 AI 비서", "개인비서", ""),
    ("muse", "Muse", "아이디어를 콘텐츠로 만드는 AI 창작 도구", "창작", ""),
)
def get_db():
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn
def init_db():
    with closing(get_db()) as conn, conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS ai_workspaces (
                id TEXT PRIMARY KEY,
                category TEXT NOT NULL DEFAULT 'all',
                sort TEXT NOT NULL DEFAULT 'recent' CHECK (sort IN ('recent', 'name'))
            );
            CREATE TABLE IF NOT EXISTS ai_cards (
                owner_id TEXT NOT NULL REFERENCES ai_workspaces(id) ON DELETE CASCADE,
                id TEXT NOT NULL,
                name TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL CHECK (category IN ('대화', '개인비서', '검색', '창작')),
                logo TEXT NOT NULL,
                url TEXT NOT NULL,
                deeplink TEXT NOT NULL DEFAULT '',
                favorite INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
                uses INTEGER NOT NULL DEFAULT 0,
                last_used TEXT,
                position INTEGER NOT NULL,
                PRIMARY KEY (owner_id, id)
            );
            CREATE TABLE IF NOT EXISTS ai_prompts (
                owner_id TEXT NOT NULL REFERENCES ai_workspaces(id) ON DELETE CASCADE,
                text TEXT NOT NULL,
                used_at TEXT NOT NULL,
                PRIMARY KEY (owner_id, text)
            );
            CREATE INDEX IF NOT EXISTS ai_prompts_recent
            ON ai_prompts (owner_id, used_at DESC, text);
        """)
@contextmanager
def workspace_db(workspace_id: UUID):
    owner = str(workspace_id)
    with closing(get_db()) as conn, conn:
        if conn.execute("SELECT 1 FROM ai_workspaces WHERE id = ?", (owner,)).fetchone() is None:
            inserted = conn.execute(
                "INSERT INTO ai_workspaces (id) VALUES (?) ON CONFLICT(id) DO NOTHING", (owner,)
            )
            if inserted.rowcount:
                conn.executemany(
                    """INSERT INTO ai_cards (owner_id, id, name, description, category, logo, url, position)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    [(owner, key, name, description, category, key, url, position)
                     for position, (key, name, description, category, url) in enumerate(DEFAULT_CARDS)],
                )
        yield conn, owner
BLOCKED_DEEPLINK_SCHEMES = frozenset({
    "about", "blob", "chrome", "chrome-extension", "data", "edge", "file", "filesystem", "intent",
    "jar", "javascript", "moz-extension", "ms-browser-extension", "opera", "resource", "vbscript", "view-source",
})
def validated_link(value: str, *, deep: bool = False):
    value = value.strip()
    if not value:
        return ""
    message = "올바른 앱 링크를 입력해 주세요." if deep else "http:// 또는 https://로 시작하는 웹 주소를 입력해 주세요."
    if "\\" in value or any(ch.isspace() or ord(ch) < 32 or ord(ch) == 127 for ch in value):
        raise ValueError(message)
    try:
        parts = urlsplit(value)
        if parts.scheme in ("http", "https"):
            # Accessing .port also rejects malformed or out-of-range ports.
            if not parts.hostname or parts.username is not None or parts.port == 0:
                raise ValueError(message)
            return value
        if deep and parts.scheme and parts.scheme not in BLOCKED_DEEPLINK_SCHEMES and value.split(":", 1)[1]:
            return value
    except ValueError:
        raise ValueError(message) from None
    raise ValueError(message)
class CardInput(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=400)
    category: Category
    url: str = Field(default="", max_length=2048)
    deeplink: str = Field(default="", max_length=2048)
    logo: str | None = Field(default=None, max_length=64)
    @field_validator("name", "description", mode="before")
    @classmethod
    def trim_text(cls, value):
        return value.strip() if isinstance(value, str) else value
    @field_validator("url")
    @classmethod
    def check_url(cls, value):
        return validated_link(value)
    @field_validator("deeplink")
    @classmethod
    def check_deeplink(cls, value):
        return validated_link(value, deep=True)
    @field_validator("logo")
    @classmethod
    def check_logo(cls, value):
        if not value:
            return None
        if re.fullmatch(r"[a-z0-9][a-z0-9_-]*", value) is None:
            raise ValueError("등록 가능한 이미지 이름을 입력해 주세요.")
        return value
class FavoriteInput(BaseModel):
    favorite: StrictBool
class LaunchInput(BaseModel):
    prompt: str = Field(max_length=20_000)
class PromptInput(BaseModel):
    text: str = Field(min_length=1, max_length=20_000)
    @field_validator("text", mode="before")
    @classmethod
    def trim_prompt(cls, value):
        return value.strip() if isinstance(value, str) else value
class SettingsInput(BaseModel):
    category: CategoryFilter
    sort: SortOrder
CARD_COLUMNS = "id, name, description, category, logo, url, deeplink, favorite, uses, last_used"
def serialize_card(row):
    card = dict(row)
    card["favorite"] = bool(card["favorite"])
    return card
def read_card(conn, owner, card_id):
    row = conn.execute(
        f"SELECT {CARD_COLUMNS} FROM ai_cards WHERE owner_id = ? AND id = ?", (owner, card_id)
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="카드를 찾을 수 없어요.")
    return serialize_card(row)
def read_cards(conn, owner, sort, *, category="all", limit=-1, offset=0):
    order = "name COLLATE NOCASE ASC" if sort == "name" else "last_used DESC"
    where = "owner_id = ?"
    params = [owner]
    if category not in ("all", "전체", ""):
        where += " AND category = ?"
        params.append(category)
    total = conn.execute(f"SELECT COUNT(*) FROM ai_cards WHERE {where}", params).fetchone()[0]
    rows = conn.execute(
        f"""SELECT {CARD_COLUMNS} FROM ai_cards WHERE {where}
            ORDER BY favorite DESC, {order}, position ASC, id ASC LIMIT ? OFFSET ?""",
        (*params, limit, offset),
    )
    return [serialize_card(row) for row in rows], total
def read_settings(conn, owner):
    settings = dict(conn.execute("SELECT category, sort FROM ai_workspaces WHERE id = ?", (owner,)).fetchone())
    if settings["category"] in ("all", ""):
        settings["category"] = "전체"
    return settings
def timestamp():
    return datetime.now(timezone.utc).isoformat(timespec="microseconds").replace("+00:00", "Z")
def save_prompt(conn, owner, text, used_at):
    conn.execute(
        """INSERT INTO ai_prompts (owner_id, text, used_at) VALUES (?, ?, ?)
           ON CONFLICT(owner_id, text) DO UPDATE SET used_at = excluded.used_at""",
        (owner, text, used_at),
    )
    conn.execute(
        """DELETE FROM ai_prompts WHERE owner_id = ? AND text IN (
               SELECT text FROM ai_prompts WHERE owner_id = ? ORDER BY used_at DESC, text LIMIT -1 OFFSET 5
           )""",
        (owner, owner),
    )
    return {"text": text, "used_at": used_at}
app = FastAPI()
init_db()
@app.get("/api/health")
def health():
    return {"ok": True}
@app.get("/api/workspace")
def workspace(workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        if not conn.in_transaction:
            conn.execute("BEGIN")
        settings = read_settings(conn, owner)
        cards, _ = read_cards(conn, owner, settings["sort"])
        prompts = conn.execute(
            "SELECT text, used_at FROM ai_prompts WHERE owner_id = ? ORDER BY used_at DESC, text LIMIT 5", (owner,)
        )
        return {"cards": cards, "prompts": [dict(row) for row in prompts], "settings": settings}
@app.get("/api/cards")
def list_cards(
    workspace_id: WorkspaceId,
    offset: Annotated[int, Query(ge=0, le=2_147_483_647)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    category: CategoryFilter | None = None,
    sort: SortOrder | None = None,
):
    with workspace_db(workspace_id) as (conn, owner):
        if not conn.in_transaction:
            conn.execute("BEGIN")
        settings = read_settings(conn, owner)
        cards, total = read_cards(
            conn, owner, sort if sort is not None else settings["sort"],
            category=category if category is not None else settings["category"], limit=limit, offset=offset,
        )
        end = offset + len(cards)
        return {"cards": cards, "total": total, "next_offset": end if end < total else None}
@app.post("/api/cards", status_code=201)
def add_card(body: CardInput, workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        card_id = str(uuid4())
        conn.execute(
            """INSERT INTO ai_cards (owner_id, id, name, description, category, logo, url, deeplink, position)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?,
                       (SELECT COALESCE(MAX(position), -1) + 1 FROM ai_cards WHERE owner_id = ?))""",
            (owner, card_id, body.name, body.description, body.category, body.logo or "custom", body.url, body.deeplink, owner),
        )
        return read_card(conn, owner, card_id)
@app.put("/api/cards/{card_id}")
def edit_card(card_id: str, body: CardInput, workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        conn.execute(
            """UPDATE ai_cards SET name = ?, description = ?, category = ?, logo = COALESCE(?, logo),
               url = ?, deeplink = ? WHERE owner_id = ? AND id = ?""",
            (body.name, body.description, body.category, body.logo, body.url, body.deeplink, owner, card_id),
        )
        return read_card(conn, owner, card_id)
@app.patch("/api/cards/{card_id}/favorite")
def set_favorite(card_id: str, body: FavoriteInput, workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        conn.execute("UPDATE ai_cards SET favorite = ? WHERE owner_id = ? AND id = ?", (body.favorite, owner, card_id))
        return read_card(conn, owner, card_id)
@app.delete("/api/cards/{card_id}")
def delete_card(card_id: str, workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        removed = conn.execute("DELETE FROM ai_cards WHERE owner_id = ? AND id = ?", (owner, card_id))
        if not removed.rowcount:
            raise HTTPException(status_code=404, detail="카드를 찾을 수 없어요.")
        return {"id": card_id, "deleted": True}
@app.post("/api/cards/{card_id}/launch")
def launch_card(card_id: str, body: LaunchInput, workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        used_at = timestamp()
        conn.execute(
            """UPDATE ai_cards SET uses = uses + 1, last_used = MAX(COALESCE(last_used, ''), ?)
               WHERE owner_id = ? AND id = ?""", (used_at, owner, card_id),
        )
        card = read_card(conn, owner, card_id)
        prompt = body.prompt.strip()
        if prompt:
            save_prompt(conn, owner, prompt, used_at)
        return card
@app.post("/api/prompts")
def add_prompt(body: PromptInput, workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        return save_prompt(conn, owner, body.text, timestamp())
@app.put("/api/settings")
def update_settings(body: SettingsInput, workspace_id: WorkspaceId):
    with workspace_db(workspace_id) as (conn, owner):
        conn.execute("UPDATE ai_workspaces SET category = ?, sort = ? WHERE id = ?", (body.category, body.sort, owner))
        return read_settings(conn, owner)
