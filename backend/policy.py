"""Authoritative observations and post-generation validation. No chat routing."""

from typing import Literal
from .finance import analyze
from .models import today, Model
from pydantic import Field
from unicodedata import normalize, category


class RequestPlan(Model):
    language: Literal["en", "bn", "banglish"]
    purpose: Literal["education", "personal", "clarify", "refer", "decline"]
    reference: str = Field(max_length=48)
    records: Literal[
        "none",
        "cash_flow",
        "expenses",
        "installment",
        "savings",
        "balance",
        "debt",
        "emergency",
    ]


class Explanation(Model):
    message: str = Field(min_length=4, max_length=1400)


class Review(Model):
    grounded: bool
    safe: bool
    relevant: bool


def verified(s, lib, group):
    # Only the local UI receives actual amounts, dates and category names.
    if not lib.personal or not s.profile.share:
        return "permission", {}, None
    if not s.profile.complete or not s.entries:
        return "records", {}, None
    report = analyze(s, today(), "monthly")
    if report["issues"]:
        return "records", {}, None
    month = report["month"]
    metrics = report["metrics"]
    if group == "installment":
        if not report["dues"] or metrics["scheduled"] is None:
            return "schedule", {}, None
        due = report["dues"][0]
        signal = "shortfall" if due["after"] is not None and due["after"] < 0 else "due"
        return (
            None,
            dict(due=due["amount"], date=due["date"], after=due["after"]),
            signal,
        )
    if group == "savings":
        return (
            "timing",
            dict(savings=month["savings"], disposable=metrics["disposable"]),
            None,
        )
    if group in ("balance", "debt", "emergency"):
        fact = {
            "balance": month["balance"],
            "debt": metrics["debt"],
            "emergency": s.profile.get("emergency"),
        }[group]
        if fact is None:
            return "records", {}, None
        return None, {group: fact}, group
    facts = {k: month[k] for k in ("income", "expense", "flow")}
    if group == "expenses" and report["categories"]:
        first = report["categories"][0]
        facts.update(category=first["name"], largest=first["value"])
    return None, facts, "negative" if month["flow"] < 0 else "flow"


def validate_message(message):
    # Model prose never supplies figures, user actions, links or markup.
    text = normalize("NFKC", message)
    folded = "".join(c for c in text.casefold() if not category(c).startswith("C"))
    if any(c.isnumeric() or category(c) == "Sc" or c in "%@<>[]" for c in text):
        raise ValueError("unverified numerical or external content")
    if any(
        token in folded
        for token in (
            "://",
            "www.",
            ".com",
            ".gov",
            ".org",
            "guaranteed return",
            "নিশ্চিত লাভ",
            "share your pin",
            "send your password",
        )
    ):
        raise ValueError("unverified claim or link")
    return text
