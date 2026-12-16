import os
import sqlite3
from fastapi import FastAPI
from pydantic import BaseModel
DB_PATH = "/workspace/data/app.db"
def get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn
def init_db():
    with get_db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP)""")
app = FastAPI()
init_db()
@app.get("/api/health")
def health():
    return {"ok": True}
# your /api CRUD routes here — open a connection per request via get_db()


# Each browser has an independent, opaque workspace key.
import json
from contextlib import closing
from typing import Literal
from uuid import UUID
from pydantic import Field

with closing(get_db()) as conn:
    conn.execute('''CREATE TABLE IF NOT EXISTS subscription_workspaces (
        id TEXT PRIMARY KEY, snapshot TEXT NOT NULL)''')
    conn.commit()

class SubscriptionEntry(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    name: str = Field(min_length=1, max_length=100)
    category: Literal['영상', '음악', '클라우드', 'AI', '멤버십', '뉴스']
    amount: int = Field(gt=0, le=9007199254740991)
    cycle: Literal['월간', '연간', '주간']
    nextDate: str = Field(min_length=10, max_length=10)
    trialEnd: str = Field(max_length=10)
    memo: str = Field(max_length=1000)
    cancelled: bool

class WorkspaceSnapshot(BaseModel):
    items: list[SubscriptionEntry]
    theme: Literal['light', 'dark']
    revision: int = Field(ge=0)

@app.get('/api/workspaces/{key}')
def load_workspace(key: UUID):
    with closing(get_db()) as conn:
        row = conn.execute('SELECT snapshot FROM subscription_workspaces WHERE id = ?', (str(key),)).fetchone()
        return json.loads(row['snapshot']) if row else None

@app.put('/api/workspaces/{key}')
def save_workspace(key: UUID, snapshot: WorkspaceSnapshot):
    content = snapshot.model_dump() if hasattr(snapshot, 'model_dump') else snapshot.dict()
    with closing(get_db()) as conn:
        conn.execute('BEGIN IMMEDIATE')
        row = conn.execute('SELECT snapshot FROM subscription_workspaces WHERE id = ?', (str(key),)).fetchone()
        if row and json.loads(row['snapshot'])['revision'] > content['revision']:
            conn.rollback()
            return json.loads(row['snapshot'])
        conn.execute('INSERT OR REPLACE INTO subscription_workspaces (id, snapshot) VALUES (?, ?)',
                     (str(key), json.dumps(content, ensure_ascii=False)))
        conn.commit()
    return content
