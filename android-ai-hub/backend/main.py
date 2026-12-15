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
        conn.execute("""CREATE TABLE IF NOT EXISTS simulator_state (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            payload TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")


app = FastAPI()
init_db()


class SimulatorState(BaseModel):
    payload: str


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/state")
def get_state():
    with get_db() as conn:
        row = conn.execute("SELECT payload, updated_at FROM simulator_state WHERE id = 1").fetchone()
    return {"payload": row["payload"] if row else None, "updated_at": row["updated_at"] if row else None}


@app.put("/api/state")
def save_state(state: SimulatorState):
    with get_db() as conn:
        conn.execute(
            "INSERT INTO simulator_state (id, payload) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=CURRENT_TIMESTAMP",
            (state.payload,),
        )
    return {"ok": True}
