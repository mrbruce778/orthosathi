import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from cryptography.fernet import Fernet
from fastapi import HTTPException

from .models import State
from .seed import sample

DSN = os.getenv("DATABASE_URL")
DEMO = (
    os.getenv(
        "DEMO_MODE", "false" if DSN or os.getenv("SUPABASE_URL") else "true"
    ).lower()
    == "true"
)
if DEMO and (os.getenv("SUPABASE_URL") or os.getenv("SUPABASE_SERVICE_KEY")):
    raise RuntimeError("Keep demo and Supabase environments separate")
FILE = os.getenv("DEMO_FILE", "demo.sqlite")
KEY = os.getenv("DATA_KEY")
if not DEMO and not (
    DSN and KEY and os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_SERVICE_KEY")
):
    raise RuntimeError("Missing production configuration")
if not KEY:
    path = Path(".demo.key")
    if not path.exists():
        path.write_bytes(Fernet.generate_key())
    KEY = path.read_bytes()
cipher = Fernet(KEY)


@contextmanager
def db(owner):
    if DSN:
        import psycopg

        # Render's original connection URL references a dashboard secret file.
        # Use the public CA shipped with the image for that specific setting.
        dsn = DSN.replace(
            "sslrootcert=/etc/secrets/prod-ca-2021.crt",
            f"sslrootcert={Path(__file__).with_name('supabase-ca.crt')}",
        )
        with psycopg.connect(dsn) as c:
            c.execute("SELECT set_config('app.subject',%s,true)", (owner,))
            yield lambda q, p=(): c.execute(q.replace("?", "%s"), p)
    else:
        c = sqlite3.connect(FILE, timeout=8)
        try:
            with c:
                c.executescript("""CREATE TABLE IF NOT EXISTS households(owner TEXT PRIMARY KEY,revision INTEGER,payload BLOB);
                CREATE TABLE IF NOT EXISTS curriculum(id INTEGER PRIMARY KEY,content TEXT);
                CREATE TABLE IF NOT EXISTS events(kind TEXT,topic INTEGER,total INTEGER,PRIMARY KEY(kind,topic));""")
                yield c.execute
        finally:
            c.close()


def read(owner):
    with db(owner) as run:
        q = "SELECT revision,payload FROM households WHERE owner=?"
        row = run(q, (owner,)).fetchone()
        if not row:
            state = sample() if DEMO else State()
            run(
                "INSERT INTO households VALUES (?,0,?) ON CONFLICT DO NOTHING",
                (owner, seal(owner, state)),
            )
            row = run(q, (owner,)).fetchone()
        rev, blob = row
        data = json.loads(cipher.decrypt(bytes(blob)))
        if data["subject"] != owner:
            raise HTTPException(403)
        return rev, State.model_validate(data["state"])


def seal(owner, state):
    return cipher.encrypt(
        json.dumps({"subject": owner, "state": state.model_dump(mode="json")}).encode()
    )


def save(owner, rev, state):
    with db(owner) as run:
        if not run(
            "UPDATE households SET revision=revision+1,payload=? WHERE owner=? AND revision=?",
            (seal(owner, state), owner, rev),
        ).rowcount:
            raise HTTPException(409, "Revision conflict")


def delete(owner):
    with db(owner) as run:
        run("DELETE FROM households WHERE owner=?", (owner,))


def event(kind, topic):
    with db("") as run:
        run(
            "INSERT INTO events VALUES (?,?,1) ON CONFLICT(kind,topic) DO UPDATE SET total=events.total+1",
            (kind, topic),
        )


def stats():
    with db("") as run:
        return run("SELECT kind,topic,total FROM events ORDER BY kind,topic").fetchall()


def library(content=None):
    from .education import Library, defaults

    with db("") as run:
        if content:
            run(
                "INSERT INTO curriculum VALUES (1,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content",
                (content.model_dump_json(),),
            )
        row = run("SELECT content FROM curriculum WHERE id=1").fetchone()
        return Library.model_validate_json(row[0]) if row else defaults()
