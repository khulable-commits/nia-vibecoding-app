import json
import os
import sqlite3
from datetime import datetime
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

DB_PATH = "/workspace/data/app.db"


def get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS timetable_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            period TEXT NOT NULL,
            route TEXT NOT NULL,
            departure TEXT NOT NULL,
            arrival TEXT NOT NULL,
            duration TEXT NOT NULL,
            transfers INTEGER NOT NULL DEFAULT 0,
            transfer_station TEXT NOT NULL DEFAULT '',
            memo TEXT NOT NULL DEFAULT '',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            origin TEXT NOT NULL,
            destination TEXT NOT NULL,
            commute_time TEXT NOT NULL,
            last_train_alert TEXT NOT NULL
        )""")
        conn.execute("""INSERT OR IGNORE INTO settings (id, origin, destination, commute_time, last_train_alert)
            VALUES (1, '서울역', '판교역', '07:30', '23:00')""")


class TimetableItem(BaseModel):
    period: str
    route: str
    departure: str
    arrival: str
    duration: str
    transfers: int = 0
    transfer_station: str = ''
    memo: str = ''


class Settings(BaseModel):
    origin: str
    destination: str
    commute_time: str
    last_train_alert: str


app = FastAPI()
init_db()


@app.get('/api/health')
def health():
    return {'ok': True}


@app.get('/api/timetable')
def list_timetable():
    with get_db() as conn:
        rows = conn.execute('SELECT * FROM timetable_items ORDER BY period, departure').fetchall()
    return [dict(row) for row in rows]


@app.post('/api/timetable', status_code=201)
def create_timetable(item: TimetableItem):
    with get_db() as conn:
        cursor = conn.execute('''INSERT INTO timetable_items
            (period, route, departure, arrival, duration, transfers, transfer_station, memo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
            (item.period, item.route, item.departure, item.arrival, item.duration, item.transfers, item.transfer_station, item.memo))
        row = conn.execute('SELECT * FROM timetable_items WHERE id = ?', (cursor.lastrowid,)).fetchone()
    return dict(row)


@app.put('/api/timetable/{item_id}')
def update_timetable(item_id: int, item: TimetableItem):
    with get_db() as conn:
        cursor = conn.execute('''UPDATE timetable_items SET period=?, route=?, departure=?, arrival=?, duration=?, transfers=?, transfer_station=?, memo=?
            WHERE id=?''', (item.period, item.route, item.departure, item.arrival, item.duration, item.transfers, item.transfer_station, item.memo, item_id))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail='시간표를 찾을 수 없습니다.')
        row = conn.execute('SELECT * FROM timetable_items WHERE id = ?', (item_id,)).fetchone()
    return dict(row)


@app.delete('/api/timetable/{item_id}')
def delete_timetable(item_id: int):
    with get_db() as conn:
        cursor = conn.execute('DELETE FROM timetable_items WHERE id = ?', (item_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail='시간표를 찾을 수 없습니다.')
    return {'ok': True}


@app.get('/api/settings')
def get_settings():
    with get_db() as conn:
        row = conn.execute('SELECT origin, destination, commute_time, last_train_alert FROM settings WHERE id=1').fetchone()
    return dict(row)


@app.put('/api/settings')
def save_settings(settings: Settings):
    with get_db() as conn:
        conn.execute('''UPDATE settings SET origin=?, destination=?, commute_time=?, last_train_alert=? WHERE id=1''',
                     (settings.origin, settings.destination, settings.commute_time, settings.last_train_alert))
    return settings.model_dump()
