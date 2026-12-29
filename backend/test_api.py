from fastapi.testclient import TestClient
from .main import app
from .models import uid, today
from .test_store import sandbox


def test_api():
    c = TestClient(app)
    assert c.get("/api/state").status_code == 401
    c.headers["Authorization"] = "Bearer " + uid()
    state = c.get("/api/state").json()
    assert c.get("/api/admin").status_code == 403
    assert state["report"]["current"]["income"]
    row = dict(id=uid(), amount="50", category="Tea", date=str(today()), kind="expense")
    for _ in range(2):
        assert c.post("/api/sync", json=dict(entries=[row])).json()["revision"] == 1
    assert (
        c.put("/api/state", json={"state": state["state"], "revision": 0}).status_code
        == 409
    )
    assert (
        c.put("/api/state", json={"state": state["state"], "revision": 1}).status_code
        == 200
    )
    assert (
        c.post("/api/practice", json={"choices": [0] * 30}).json()["savings"] == "600"
    )
    assert (
        c.post("/api/ask", json={"text": "expenses"}).json()["status"]
        == "NEEDS_MORE_INFORMATION"
    )
    assert c.delete("/api/account").status_code == 200
