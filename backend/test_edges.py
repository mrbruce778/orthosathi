from .test_finance import profile, row, report, val
from .models import Answer, Entry, State, Loan, Goal, Profile, advance, today
from .finance import analyze, compare, goal
from datetime import date, timedelta
from dateutil.relativedelta import relativedelta
from decimal import Decimal as D
from .guidance import answer, extract
from .policy import verified
from .education import defaults
from .seed import sample
import pytest


def test_pre_history_and_empty():
    s = State(profile=profile())
    assert report(s)["current"]["expense"] is None
    assert answer("balance", s, defaults(), "en")["status"] != "SUPPORTED"
    s.entries.append(row())
    assert (
        analyze(s, today() - relativedelta(months=1), "monthly")["current"]["balance"]
        is None
    )


def test_recurring():
    a = row(date=today() - timedelta(days=13), repeat="weekly")
    s = State(entries=[a])
    when = report(s)["reminders"][0]["date"]
    assert when == today() - timedelta(days=6)
    s.entries.append(row(date=when, series=a.id))
    assert report(s)["reminders"][0]["date"] == today() + timedelta(days=1)
    with pytest.raises(ValueError):
        State(entries=s.entries + [row(date=when, series=a.id)])


def test_conflicting_records():
    s = sample()
    s.profile.share = True
    s.profile.answers["emergency"] = val(100000)
    assert verified(s, defaults(), "balance")[0] == "records"
    assert report(s)["metrics"]["netWorth"] is None


def test_disabled_source():
    lib = defaults()
    lib.sources[2] = False
    assert answer("সুদ", sample(), lib, "bn", lesson=6)["status"] == "UNABLE_TO_ADVISE"


def test_shortfall():
    s = sample()
    s.profile.answers["commitments"] = val(50000)
    s.profile.share = True
    assert verified(s, defaults(), "installment")[2] == "shortfall"


def test_parser_declines_codes():
    for raw in ("PIN 1234", "spent -120", "yesterday 90 bus", "income 456789123"):
        assert not extract(raw, False)["entries"]


def test_each_frequency():
    for f, days in [("weekly", 7), ("fortnightly", 14)]:
        assert (advance(today(), f) - today()).days == days
    assert compare(D("1000"), D(0), 10, D(50))["reducing"]["after"] == -50
    assert report(sample())["metrics"]["consistency"] == 100
