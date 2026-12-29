from . import store
import pytest
from fastapi import HTTPException


@pytest.fixture(autouse=True)
def sandbox(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "FILE", str(tmp_path / "test.sqlite"))
    monkeypatch.setattr(store, "DSN", None)
    monkeypatch.setattr(store, "DEMO", True)


def test_isolation():
    rev, s = store.read("a")
    s.entries[0].note = "private"
    store.save("a", rev, s)
    assert store.read("b")[1].entries[0].note != "private"
    assert store.read("a")[1].entries[0].note == "private"
    with pytest.raises(HTTPException):
        store.save("a", rev, s)
    with store.db("b") as run:
        assert (
            b"private"
            not in run(
                "SELECT payload FROM households WHERE owner=?", ("a",)
            ).fetchone()[0]
        )
    store.delete("b")
    assert store.read("a")[0] == 1
