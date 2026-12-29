from datetime import date, datetime, timedelta
from decimal import Decimal as D
from typing import Annotated, Literal
from uuid import uuid4
from zoneinfo import ZoneInfo

from dateutil.relativedelta import relativedelta
from pydantic import BaseModel, ConfigDict, Field, model_validator


def today():
    return datetime.now(ZoneInfo("Asia/Dhaka")).date()


def uid():
    return str(uuid4())


def advance(day, freq, i=1):
    if freq == "monthly":
        return day + relativedelta(months=i)
    return day + timedelta(days={"weekly": 7, "fortnightly": 14, "daily": 1}[freq] * i)


Money = Annotated[D, Field(ge=0, max_digits=14, decimal_places=2)]
Positive = Annotated[Money, Field(gt=0)]
Text = Annotated[str, Field(min_length=1, max_length=100, pattern=r"^[^\r\n]+$")]
Freq = Literal["weekly", "fortnightly", "monthly"]
Kind = Literal[
    "income", "expense", "saving", "withdrawal", "borrowing", "repayment", "transfer"
]


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Answer(Model):
    status: Literal["confirmed", "estimated", "unknown", "declined"] = "unknown"
    value: Money | None = None

    @model_validator(mode="after")
    def check(self):
        if (self.status in ("confirmed", "estimated")) != (self.value is not None):
            raise ValueError("answer")
        return self


class Profile(Model):
    consent: bool = False
    lang: Literal["en", "bn"] = "en"
    occupation: Text | None = None
    frequency: Literal["daily", "weekly", "monthly", "seasonal", "irregular"] | None = (
        None
    )
    goal: Text | None = None
    knowledge: Literal["unsure", "correct", "incorrect"] = "unsure"
    complete: bool = False
    ai: bool = False
    share: bool = False
    answers: dict[
        Literal[
            "size",
            "dependents",
            "regular",
            "irregular",
            "gross",
            "essential",
            "other",
            "opening",
            "savings",
            "emergency",
            "commitments",
            "assets",
            "liabilities",
            "debt",
        ],
        Answer,
    ] = {}

    def get(self, key):
        a = self.answers.get(key, Answer())
        return a.value if a.status == "confirmed" else None

    @model_validator(mode="after")
    def check(self):
        for key in ("size", "dependents"):
            n = self.get(key)
            if n is not None and (n != int(n) or (key == "size" and n < 1)):
                raise ValueError("size")
        if (
            self.get("size") is not None
            and self.get("dependents") is not None
            and self.get("dependents") >= self.get("size")
        ):
            raise ValueError("dependents")
        if self.share and not self.ai:
            raise ValueError("permission")
        return self


class Entry(Model):
    id: Text = Field(default_factory=uid)
    kind: Kind
    amount: Positive
    category: Text
    note: Text | None = None
    date: date
    essential: bool = False
    series: Text | None = None
    repeat: Freq | Literal["daily"] | None = None
    loan: Text | None = None
    goal: Text | None = None
    principal: Money | None = None

    @model_validator(mode="after")
    def check(self):
        if self.date > today() or self.date.year < 1900:
            raise ValueError("date")
        if self.loan and self.kind not in ("borrowing", "repayment"):
            raise ValueError("link")
        if self.goal and self.kind not in ("saving", "withdrawal"):
            raise ValueError("goal")
        if self.principal is not None and (
            self.kind != "repayment" or not self.loan or self.principal > self.amount
        ):
            raise ValueError("principal")
        return self


class Loan(Model):
    id: Text = Field(default_factory=uid)
    name: Text
    category: Literal["other", "mortgage"] = "other"
    original: Positive | None = None
    received: Money | None = None
    principal: Money | None = None
    charges: Money | None = None
    fees: Money | None = None
    basis: Literal["flat", "reducing", "unknown"] = "unknown"
    first: date
    count: int = Field(ge=1, le=600)
    frequency: Freq
    installment: Positive
    paid: Money

    @model_validator(mode="after")
    def check(self):
        if (
            not 1900 <= self.first.year <= 9500
            or self.paid > self.installment * self.count
        ):
            raise ValueError("schedule")
        if (
            self.original is not None
            and self.principal is not None
            and self.principal > self.original
        ):
            raise ValueError("terms")
        return self


class Goal(Model):
    id: Text = Field(default_factory=uid)
    name: Text
    target: Positive
    saved: Money
    date: date
    frequency: Freq | Literal["daily"]
    plan: Money | None = None


class State(Model):
    profile: Profile = Profile()
    entries: list[Entry] = Field(default_factory=list, max_length=20000)
    loans: list[Loan] = Field(default_factory=list, max_length=100)
    goals: list[Goal] = Field(default_factory=list, max_length=100)
    progress: dict[Annotated[int, Field(ge=0, lt=15)], Literal[1, 2, 3]] = {}
    retry: list[Annotated[int, Field(ge=0, lt=15)]] = []

    @model_validator(mode="after")
    def check(self):
        for group in (self.entries, self.loans, self.goals):
            if len(group) != len(set(x.id for x in group)):
                raise ValueError("duplicate")
        repeats = [(e.series, e.date) for e in self.entries if e.series]
        if len(repeats) != len(set(repeats)):
            raise ValueError("duplicate occurrence")
        for e in self.entries:
            if e.loan and not any(x.id == e.loan for x in self.loans):
                raise ValueError("loan")
            if e.goal and not any(x.id == e.goal for x in self.goals):
                raise ValueError("goal")
        for l in self.loans:
            payments = [
                e for e in self.entries if e.loan == l.id and e.kind == "repayment"
            ]
            if sum(e.amount for e in payments) + l.paid > l.count * l.installment:
                raise ValueError("overpaid")
            if (
                l.principal is not None
                and sum(e.principal or 0 for e in payments) > l.principal
            ):
                raise ValueError("principal")
        return self
