import json
import os
from collections import defaultdict, deque
from datetime import date
from decimal import Decimal as D
from threading import Lock
from time import monotonic
from typing import Annotated, Literal
from uuid import UUID

import httpx
import jwt
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import Field

from . import guidance, store
from .education import SOURCES, Library, recommend
from .finance import analyze, compare
from .models import Entry, Model, Money, Positive, State, today

app = FastAPI(
    title="OrthoSathi",
    version="1.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
)
AUTH = os.getenv("SUPABASE_URL", "").rstrip("/") + "/auth/v1"
jwks = jwt.PyJWKClient(AUTH + "/.well-known/jwks.json") if not store.DEMO else None
buckets = defaultdict(deque)
lock = Lock()


@app.middleware("http")
async def protect(request: Request, call_next):
    if int(request.headers.get("content-length", "0")) > 5000000:
        return JSONResponse({}, 413)
    response = await call_next(request)
    response.headers["cache-control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request, error):
    return JSONResponse(
        {
            "detail": "Invalid input",
            "fields": [list(e["loc"]) for e in error.errors()[:5]],
        },
        422,
    )


def limit(key, n):
    now = monotonic()
    with lock:
        if len(buckets) > 5000:
            for k in list(buckets):
                if buckets[k][-1] < now - 60:
                    del buckets[k]
        q = buckets[key]
        while q and q[0] < now - 60:
            q.popleft()
        if len(q) >= n:
            raise HTTPException(429)
        q.append(now)


def user(request: Request, authorization: str = Header("")):
    limit((request.client.host if request.client else "unknown", "requests"), 1200)
    if not authorization.startswith("Bearer "):
        raise HTTPException(401)
    token = authorization[7:]
    try:
        if store.DEMO:
            owner = "demo-" + str(UUID(token))
        else:
            key = jwks.get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                key.key,
                algorithms=["ES256", "RS256"],
                audience="authenticated",
                issuer=AUTH,
                options={"require": ["exp", "sub"]},
            )
            owner = str(UUID(claims["sub"]))
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(401)
    limit((owner, "all"), 120)
    if request.url.path in ("/api/ask", "/api/extract"):
        limit((owner, "ai"), 15)
    return owner


def admin(owner=Depends(user)):
    if store.DEMO or owner not in os.getenv("ADMIN_IDS", "").split(","):
        raise HTTPException(403)
    return owner


@app.get("/api/health")
def health():
    with store.db("") as run:
        run("SELECT 1")
    return {"ok": True, "demo": store.DEMO}


class View(Model):
    anchor: date | None = None
    period: Literal["daily", "weekly", "monthly", "yearly"] = "monthly"


@app.get("/api/state")
def state(view: View = Depends(), owner=Depends(user)):
    view.anchor = view.anchor or today()
    if not 1901 <= view.anchor.year <= 9500:
        raise HTTPException(422)
    rev, s = store.read(owner)
    r = analyze(s, view.anchor, view.period)
    lib = store.library()
    return json.loads(
        json.dumps(
            dict(
                revision=rev,
                state=s.model_dump(mode="json"),
                report=r,
                today=today(),
                demo=store.DEMO,
                ai=bool(guidance.KEY and lib.ai),
                library=lib.model_dump(),
                sources=SOURCES,
                reasons=recommend(s, r),
                admin=not store.DEMO and owner in os.getenv("ADMIN_IDS", "").split(","),
            ),
            default=str,
        )
    )


class Update(Model):
    revision: int = Field(ge=0)
    state: State


@app.put("/api/state")
def replace(update: Update, owner=Depends(user)):
    if not update.state.profile.consent:
        raise HTTPException(403)
    store.save(owner, update.revision, update.state)
    return {"revision": update.revision + 1}


class Sync(Model):
    entries: list[Entry] = Field(min_length=1, max_length=500)


@app.post("/api/sync")
def sync(data: Sync, owner=Depends(user)):
    rev, s = store.read(owner)
    if not s.profile.consent:
        raise HTTPException(403)
    index = {e.id: e for e in s.entries}
    for e in data.entries:
        if e.id in index and index[e.id] != e:
            raise HTTPException(409)
        index[e.id] = e
    if len(s.entries) != len(index):
        try:
            updated = State(**{**s.model_dump(), "entries": list(index.values())})
        except ValueError:
            raise HTTPException(422)
        store.save(owner, rev, updated)
        rev += 1
    return {"revision": rev}


@app.delete("/api/account")
def remove(owner=Depends(user)):
    if not store.DEMO:
        key = os.environ["SUPABASE_SERVICE_KEY"]
        res = httpx.delete(
            AUTH + "/admin/users/" + owner,
            headers={"apikey": key, "Authorization": "Bearer " + key},
        )
        if res.status_code not in (200, 204):
            raise HTTPException(502)
    store.delete(owner)
    return {"deleted": True}


class Question(Model):
    text: Annotated[str, Field(min_length=1, max_length=600)]
    history: list[Annotated[str, Field(min_length=1, max_length=600)]] = Field(
        default_factory=list, max_length=2
    )
    lang: Literal["en", "bn", "banglish"] = "en"
    lesson: int | None = Field(default=None, ge=0, le=14)
    outcome: Literal["negative", "positive", "unchanged"] | None = None


@app.post("/api/ask")
def ask(q: Question, owner=Depends(user)):
    _, s = store.read(owner)
    lib = store.library()
    if not s.profile.ai or not lib.ai:
        raise HTTPException(403)
    ans = guidance.answer(q.text, s, lib, q.lang, q.lesson, q.outcome, q.history)
    store.event("question", ans.get("topic", -1))
    return ans


@app.post("/api/extract")
def extract(q: Question, owner=Depends(user)):
    _, s = store.read(owner)
    return guidance.extract(q.text, s.profile.ai and store.library().ai)


class Scenario(Model):
    amount: Positive
    rate: Money = Field(le=100)
    count: int = Field(ge=1, le=600)
    budget: Money


@app.post("/api/compare")
def comparison(q: Scenario, owner=Depends(user)):
    return json.loads(json.dumps(compare(**q.model_dump()), default=str))


class Practice(Model):
    choices: list[Literal[0, 1]] = Field(max_length=30)


# Income, baseline daily cost, option A, option B. Virtual taka only.
SCENES = [
    (750, 300, 0, -150),
    (400, 300, -500, -650),
    (0, 300, 350, 0),
    (600, 300, -400, -600),
    (0, 300, 900, 650),
    (900, 300, -350, -500),
    (600, 300, -450, -450),
    (750, 300, -200, 0),
    (550, 300, 0, -800),
    (500, 350, 0, -100),
]


@app.post("/api/practice")
def practice(q: Practice, owner=Depends(user)):
    cash = D(2000)
    savings = D(0)
    for i, c in enumerate(q.choices):
        pay, cost, a, b = SCENES[i % 10]
        cash += D(pay - cost + (b if c else a))
        if i % 10 == 7 and c == 0:
            savings += 200
    return dict(
        cash=str(cash),
        savings=str(savings),
        day=len(q.choices),
        scene=SCENES[len(q.choices) % 10],
    )


class Feedback(Model):
    kind: Literal["helpful", "unclear", "report", "pass", "retry"]
    topic: int = Field(ge=-1, lt=15)


@app.post("/api/event")
def feedback(q: Feedback, owner=Depends(user)):
    store.event(q.kind, q.topic)
    return {"ok": True}


@app.get("/api/admin")
def panel(owner=Depends(admin)):
    return {
        "events": store.stats(),
        "library": store.library(),
        "sources": SOURCES,
        "database": True,
        "gemini": bool(guidance.KEY),
    }


@app.put("/api/admin")
def publish(lib: Library, owner=Depends(admin)):
    return store.library(lib)
