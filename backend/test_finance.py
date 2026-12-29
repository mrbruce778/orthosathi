from datetime import date, timedelta
from decimal import Decimal as D

import pytest
from dateutil.relativedelta import relativedelta
from pydantic import ValidationError

from .finance import analyze, compare, financial_ratios, goal
from .models import Answer, Entry, Goal, Loan, Profile, State, today


def val(x):
    return Answer(status="confirmed", value=x)


def row(k="income", x="100", **kw):
    return Entry(kind=k, amount=x, date=kw.pop("date", today()), category="Food", **kw)


def report(s):
    return analyze(s, today(), "monthly")


def profile():
    return Profile(
        complete=True,
        answers={
            k: val(0)
            for k in ("opening", "savings", "debt", "commitments", "essential")
        },
    )


def test_unknown():
    r = report(State())
    assert r["current"]["income"] is None and r["metrics"]["flow"] is None
    assert (
        Profile(answers={"opening": Answer(status="estimated", value=0)}).get("opening")
        is None
    )
    with pytest.raises(ValidationError):
        Answer(status="declined", value=0)


def test_zero():
    r = report(State(profile=profile(), entries=[row("expense", "0.12")]))
    assert r["metrics"]["flow"] == D("-0.12") and r["metrics"]["savingsRate"] is None


@pytest.mark.parametrize(
    "owed, liquid, payment, income, savings, gross, expected",
    [
        (
            500000,
            60000,
            14000,
            65000,
            9000,
            85000,
            ("0.71", "4.29", "2.61", "21.54", "10.59"),
        ),
        (
            250000,
            90000,
            8000,
            60000,
            12000,
            75000,
            ("0.36", "11.25", "4.50", "13.33", "16"),
        ),
    ],
)
def test_week_two_examples(owed, liquid, payment, income, savings, gross, expected):
    # The exercise supplies just one monthly payment as the current liability.
    ratios = financial_ratios(
        liabilities=D(owed),
        net_worth=D(700000),
        liquid=D(liquid),
        current=D(payment),
        expenses=D(payment + savings),
        payments=D(payment),
        take_home=D(income),
        saved=D(savings),
        gross=D(gross),
    )
    keys = ["debt", "current", "liquidity", "debtPayments", "savings"]
    assert [ratios[k]["value"] for k in keys] == list(map(D, expected))


def test_condition_uses_remaining_dues_and_separate_income_bases():
    p = profile()
    p.answers.update(gross=val(2000), liabilities=val(50), assets=val(2000))
    loan = Loan(
        name="Shop",
        first=today(),
        installment=50,
        frequency="monthly",
        count=13,
        principal=650,
        paid=0,
    )
    mortgage = Loan(
        name="Home",
        first=today() - timedelta(days=2),
        installment=100,
        frequency="monthly",
        count=2,
        principal=200,
        paid=0,
        category="mortgage",
    )
    s = State(
        profile=p,
        loans=[loan, mortgage],
        entries=[
            row(x=1000),
            row("expense", 150),
            row("saving", 100),
            row("withdrawal", 20),
            row("repayment", 20, loan=loan.id, principal=20),
        ],
    )
    ratios = report(s)["ratios"]
    assert ratios["debt"] == {"numerator": 880, "denominator": 1950, "value": D("0.45")}
    assert ratios["current"] == {"numerator": 830, "denominator": 830, "value": 1}
    assert (
        ratios["liquidity"]["denominator"]
        == 150 + 80 + report(s)["metrics"]["scheduled"]
    )
    assert ratios["debtPayments"]["value"] == 5
    assert ratios["savings"]["value"] == 4
    p.answers["gross"] = Answer(status="estimated", value=2000)
    assert report(s)["ratios"]["savings"]["value"] is None
    p.complete = False
    assert all(item["value"] is None for item in report(s)["ratios"].values())


def test_condition_undefined_and_negative_values():
    p = profile()
    p.answers.update(gross=val(0), liabilities=val(0), assets=val(0))
    s = State(profile=p, entries=[row("transfer")])
    assert all(item["value"] is None for item in report(s)["ratios"].values())
    p.answers.update(gross=val(500), liabilities=val(200), savings=val(100))
    s.entries.append(row("withdrawal", 50))
    ratios = report(s)["ratios"]
    assert ratios["debt"]["value"] is None
    assert ratios["savings"]["value"] == -10
    assert ratios["liquidity"]["denominator"] == 0


def test_movements():
    r = report(
        State(
            profile=profile(),
            entries=[
                row(),
                row("expense", 20),
                row("saving", 10),
                row("transfer"),
                row("borrowing", 30),
                row("repayment", 5),
            ],
        )
    )
    assert (
        r["current"]["balance"] == 95
        and r["metrics"]["flow"] == 65
        and r["metrics"]["savingsRate"] == 10
    )
    assert r["metrics"]["debtService"] is None


def test_variation():
    r = report(
        State(
            profile=profile(),
            entries=[
                row(x=x, date=today() - relativedelta(months=i))
                for i, x in enumerate([20, 50, 150])
            ],
        )
    )
    assert r["metrics"]["stability"] == 50


def test_loan():
    l = Loan(
        name="loan",
        installment=100,
        count=3,
        paid=110,
        first=date(2024, 1, 31),
        frequency="monthly",
        principal=160,
    )
    p = row("repayment", 40, loan=l.id, principal=30)
    r = report(State(profile=profile(), loans=[l], entries=[p]))
    assert (
        r["dues"][0]["date"] == date(2024, 2, 29)
        and r["dues"][0]["amount"] == 50
        and r["metrics"]["debt"] == 130
    )
    assert r["dues"][0]["after"] == -90
    with pytest.raises(ValidationError):
        State(loans=[l], entries=[row("repayment", 200, loan=l.id)])
    assert compare(D(1000), D(1), 10, D(200))["flat"]["payment"] == 110


def test_duplicate_and_contradiction():
    e = row()
    with pytest.raises(ValidationError):
        State(entries=[e, e])
    with pytest.raises(ValidationError):
        row(date=today() + timedelta(days=1))
    assert report(State(profile=profile(), entries=[row("withdrawal")]))["issues"]


def test_goal():
    g = Goal(
        name="School",
        saved=0,
        target=100,
        plan=20,
        date=today() + timedelta(days=14),
        frequency="weekly",
    )
    assert (
        goal(g, [], today())["required"] == D("33.34")
        and goal(g, [], today())["gap"] == 40
    )
