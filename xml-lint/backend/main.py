import os
import sqlite3
from datetime import datetime, timezone
from fastapi import FastAPI
from pydantic import BaseModel

DB_PATH = '/workspace/data/app.db'
def get_db():
    os.makedirs('/workspace/data', exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn
with get_db() as conn:
    conn.execute('CREATE TABLE IF NOT EXISTS xml_history (id INTEGER PRIMARY KEY AUTOINCREMENT, source_xml TEXT NOT NULL, summary_json TEXT NOT NULL, created_at TEXT NOT NULL)')
app = FastAPI()
class HistoryEntry(BaseModel):
    source_xml: str
    summary_json: str
@app.get('/api/health')
def health(): return {'ok': True}
@app.get('/api/history')
def history():
    with get_db() as conn: return [dict(row) for row in conn.execute('SELECT * FROM xml_history ORDER BY id DESC LIMIT 5')]
@app.post('/api/history')
def add_history(entry: HistoryEntry):
    created_at = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        item_id = conn.execute('INSERT INTO xml_history(source_xml, summary_json, created_at) VALUES (?, ?, ?)', (entry.source_xml, entry.summary_json, created_at)).lastrowid
    return {'id': item_id, 'created_at': created_at}
