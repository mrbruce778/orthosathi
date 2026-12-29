import pytest


@pytest.fixture(autouse=True)
def no_live_model_calls(monkeypatch):
    from . import guidance

    monkeypatch.setattr(guidance, "KEY", None)
