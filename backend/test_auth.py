from types import SimpleNamespace
from time import time
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
import jwt
import pytest
from . import main, store
from .models import uid
from .test_store import sandbox


def test_verified_subject_and_admin_scope(sandbox, monkeypatch):
    key = ec.generate_private_key(ec.SECP256R1())
    monkeypatch.setattr(store, "DEMO", False)
    monkeypatch.setattr(
        main,
        "jwks",
        SimpleNamespace(
            get_signing_key_from_jwt=lambda _: SimpleNamespace(key=key.public_key())
        ),
    )
    a, b = uid(), uid()
    monkeypatch.setenv("ADMIN_IDS", a)
    c = TestClient(main.app)

    def login(subject, **overrides):
        payload = {
            "iss": main.AUTH,
            "aud": "authenticated",
            "exp": int(time()) + 120,
            "sub": subject,
            **overrides,
        }
        c.headers["Authorization"] = "Bearer " + jwt.encode(
            payload, key, algorithm="ES256"
        )

    login(a)
    admin = c.get("/api/admin")
    assert admin.status_code == 200 and "households" not in admin.json()
    lib = admin.json()["library"]
    lib["personal"] = False
    assert c.put("/api/admin", json=lib).status_code == 200
    state = c.get("/api/state").json()["state"]
    assert not state["profile"]["consent"]
    payload = {"revision": 0, "state": state}
    assert c.put("/api/state", json=payload).status_code == 403
    state["profile"].update(consent=True, occupation="Retail")
    assert c.put("/api/state", json=payload).status_code == 200
    assert c.post("/api/ask", json={"text": "income"}).status_code == 403
    login(b)
    assert c.get("/api/admin").status_code == 403
    assert c.get("/api/state").json()["state"]["profile"]["occupation"] is None
    for changes in ({"aud": "wrong"}, {"exp": 0}, {"iss": "different"}):
        login(a, **changes)
        assert c.get("/api/state").status_code == 401


def test_redacted_validation_and_limit(sandbox):
    c = TestClient(main.app)
    c.headers["Authorization"] = "Bearer " + uid()
    secret = "testing-private-" * 100
    res = c.post("/api/ask", json={"text": secret})
    assert res.status_code == 422 and "testing-private" not in res.text
    for _ in range(14):
        assert c.post("/api/ask", json={"text": "unknown"}).status_code == 200
    assert c.post("/api/ask", json={"text": "unknown"}).status_code == 429
