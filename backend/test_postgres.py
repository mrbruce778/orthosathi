"""Only run against an isolated database initialized with the migrations."""

import os
import pytest
from uuid import uuid4
from . import store
from .seed import sample
from .education import defaults


@pytest.mark.skipif(
    os.getenv("ORTHO_TEST_DB") != "yes",
    reason="requires an isolated PostgreSQL database",
)
def test_postgres_runtime(monkeypatch):
    assert store.DSN
    a, b = str(uuid4()), str(uuid4())
    monkeypatch.setattr(store, "DEMO", False)
    assert store.read(a)[1].entries == []
    store.save(a, 0, sample())
    with store.db(b) as query:
        assert query(
            "SELECT NOT rolsuper AND NOT rolbypassrls FROM pg_roles WHERE rolname=current_user"
        ).fetchone()[0]
        assert (
            query("SELECT owner FROM households WHERE owner=?", (a,)).fetchone() is None
        )
    assert len(store.read(a)[1].entries) > 5
    store.event("pass", 1)
    assert store.stats()
    assert store.library(defaults()).ai
    store.delete(a)
    assert store.read(a)[0] == 0
    store.delete(a)
