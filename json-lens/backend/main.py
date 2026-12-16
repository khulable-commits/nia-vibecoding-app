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

# Each browser keeps its own unguessable workspace identifier.
from uuid import UUID

class Workspace(BaseModel):
    a: str
    b: str
    theme: str = 'light'

with get_db() as conn:
    conn.execute('CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, theme TEXT NOT NULL)')

@app.get('/api/workspace/{workspace_id}')
def load_workspace(workspace_id: UUID):
    with get_db() as conn:
        row = conn.execute('SELECT a, b, theme FROM workspaces WHERE id = ?', (str(workspace_id),)).fetchone()
    return dict(row) if row else None

@app.put('/api/workspace/{workspace_id}')
def save_workspace(workspace_id: UUID, workspace: Workspace):
    with get_db() as conn:
        conn.execute('INSERT INTO workspaces (id, a, b, theme) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET a=excluded.a, b=excluded.b, theme=excluded.theme',
                     (str(workspace_id), workspace.a, workspace.b, 'dark' if workspace.theme == 'dark' else 'light'))
    return {'ok': True}
