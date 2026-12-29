from calendar import monthrange
from collections import defaultdict
from datetime import date, timedelta
from decimal import ROUND_CEILING, ROUND_HALF_UP
from decimal import Decimal as D

from dateutil.relativedelta import relativedelta

from .models import Money, Positive, advance, today

ZERO = D(0)


def rounded(v):
    return v.quantize(D(".01"), rounding=ROUND_HALF_UP) if v is not None else None


def ratio(a, b, m=100):
    return rounded(a * m / b) if a is not None and b and b > 0 else None


def financial_ratios(
    *,
    liabilities,
    net_worth,
    liquid,
    current,
    expenses,
    payments,
    take_home,
    saved,
    gross,
):
    # Send the inputs with each result so the UI can explain the exact calculation.
    def measure(a, b, scale=1):
        return {"numerator": a, "denominator": b, "value": ratio(a, b, scale)}

    return {
        "debt": measure(liabilities, net_worth),
        "current": measure(liquid, current),
        "liquidity": measure(liquid, expenses),
        "debtPayments": measure(payments, take_home, 100),
        "savings": measure(saved, gross, 100),
    }


def plus(*xs):
    return sum(xs, ZERO) if None not in xs else None


def minus(a, *xs):
    return a - sum(xs, ZERO) if a is not None and None not in xs else None


def schedule(loan, entries):
    payments = [e for e in entries if e.loan == loan.id and e.kind == "repayment"]
    paid = loan.paid + sum(e.amount for e in payments)
    principal = minus(loan.principal, plus(*(e.principal for e in payments)))
    total = loan.installment * loan.count
    dues = []
    for i in range(loan.count):
        due = advance(loan.first, loan.frequency, i)
        left = min(loan.installment, max(ZERO, (i + 1) * loan.installment - paid))
        dues.append(
            dict(
                date=due,
                amount=left,
                missed=due < today() and left > 0,
                name=loan.name,
                id=loan.id,
            )
        )
    return dict(
        total=total,
        paid=paid,
        left=total - paid,
        principal=principal,
        dues=dues,
        percent=ratio(paid, total),
    )


def ledger(rows):
    t = defaultdict(lambda: ZERO, essential=ZERO)
    for e in rows:
        t[e.kind] += e.amount
        if e.kind == "expense" and e.essential:
            t["essential"] += e.amount
    t["saved"] = t["saving"] - t["withdrawal"]
    t["flow"] = t["income"] - t["expense"] - t["repayment"] - t["saved"]
    t["cash"] = t["flow"] + t["borrowing"]
    return dict(t)


def goal(g, rows, now):
    saved = g.saved + ledger([e for e in rows if e.goal == g.id])["saved"]
    remaining = max(ZERO, g.target - saved)
    days = (g.date - now).days
    if g.frequency == "monthly":
        n = (g.date.year - now.year) * 12 + g.date.month - now.month
        periods = max(0, n + int(advance(now, "monthly", n) <= g.date))
    else:
        periods = max(
            0, days // {"weekly": 7, "fortnightly": 14, "daily": 1}[g.frequency] + 1
        )
    required = (
        (remaining / periods).quantize(D(".01"), rounding=ROUND_CEILING)
        if periods
        else None
    )
    gap = max(ZERO, remaining - g.plan * periods) if g.plan is not None else None
    return dict(
        saved=saved,
        remaining=remaining,
        periods=periods,
        required=required,
        gap=gap,
        percent=ratio(saved, g.target),
    )


def bounds(anchor, period):
    if period == "daily":
        return anchor, anchor
    if period == "weekly":
        start = anchor - timedelta(days=(anchor.weekday() + 1) % 7)
        return start, start + timedelta(days=6)
    if period == "yearly":
        return date(anchor.year, 1, 1), date(anchor.year, 12, 31)
    return anchor.replace(day=1), anchor.replace(
        day=monthrange(anchor.year, anchor.month)[1]
    )


def analyze(s, anchor, period):
    now = today()
    start, end = bounds(anchor, period)
    p = s.profile
    get = p.get
    entries = s.entries
    schedules = {l.id: schedule(l, entries) for l in s.loans}
    dues = sorted(
        [d for x in schedules.values() for d in x["dues"] if d["amount"]],
        key=lambda d: d["date"],
    )
    linked = all(e.loan for e in entries if e.kind in ("borrowing", "repayment"))
    debt_known = get("debt") == 0 and linked
    first = min((e.date for e in entries), default=None)
    complete = p.complete and first is not None

    def select(a, b):
        return [e for e in entries if a <= e.date <= b]

    def summary(a, b):
        rows = select(a, b)
        t = ledger(rows)
        known = complete and b >= first and a <= now
        if not known:
            for k in ("income", "expense", "saved", "repayment", "essential", "flow"):
                if (
                    not rows
                    or k in ("flow", "essential")
                    or not any(
                        e.kind == k
                        or (k == "saved" and e.kind in ("saving", "withdrawal"))
                        for e in rows
                    )
                ):
                    t[k] = None
        all_rows = ledger(select(date.min, b))
        t["balance"] = plus(get("opening"), all_rows["cash"]) if known else None
        t["savings"] = plus(get("savings"), all_rows["saved"]) if known else None
        return t

    current = summary(start, end)
    prev = summary(*bounds(start - timedelta(days=1), period))
    changes = {
        k: ratio(minus(current[k], prev[k]), abs(prev[k]) if prev[k] else None)
        for k in ("balance", "income", "expense", "savings")
    }
    cats = defaultdict(lambda: ZERO)
    for e in select(start, end):
        if e.kind == "expense":
            cats[e.category] += e.amount
    categories = [
        dict(name=k, value=v, percent=ratio(v, current["expense"]))
        for k, v in sorted(cats.items(), key=lambda x: -x[1])
    ]
    buckets = []
    length = (end - start).days + 1
    count = {"monthly": min(length, 8), "daily": 1, "weekly": 7, "yearly": 12}[period]
    for i in range(count):
        if period == "yearly":
            a, b = bounds(start.replace(month=i + 1), "monthly")
        else:
            a, b = (
                start + timedelta(days=i * length // count),
                start + timedelta(days=(i + 1) * length // count - 1),
            )
        if a <= now:
            buckets.append(dict(date=a, until=min(b, now), **summary(a, b)))
    # Only use a full, attested ledger for ratios and commitments.
    m0, m1 = bounds(now, "monthly")
    m = summary(m0, m1)
    scheduled = payments = current_due = None
    if debt_known:
        scheduled = payments = ZERO
        for loan in s.loans:
            for due in schedules[loan.id]["dues"]:
                if m0 <= due["date"] <= m1:
                    scheduled += loan.installment
                    if loan.category != "mortgage":
                        payments += loan.installment
        cutoff = now + relativedelta(years=1)
        current_due = sum((d["amount"] for d in dues if d["date"] < cutoff), ZERO)
    debt = plus(*(x["principal"] for x in schedules.values())) if debt_known else None
    history = []
    saved_months = 0
    for i in range(1, 7):
        a, b = bounds(m0 - relativedelta(months=i), "monthly")
        if complete and select(a, b):
            recorded = summary(a, b)
            history.append(recorded["income"])
            saved_months += int(recorded["saved"] > 0)
        else:
            break
    mean = sum(history, ZERO) / len(history) if len(history) >= 2 else None
    variation = (
        ratio((sum((v - mean) ** 2 for v in history) / len(history)).sqrt(), mean)
        if mean
        else None
    )
    available = m["balance"]
    emergency = get("emergency")
    issues = []
    if m["savings"] is not None and (
        m["savings"] < 0 or (emergency is not None and emergency > m["savings"])
    ):
        issues.append("savings")
    goals = {g.id: goal(g, entries, now) for g in s.goals}
    if any(g["saved"] < 0 for g in goals.values()) or (
        m["savings"] is not None
        and sum(g["saved"] for g in goals.values()) > m["savings"]
    ):
        issues.append("goals")
    if any(
        x["principal"] is not None and x["principal"] > x["left"]
        for x in schedules.values()
    ):
        issues.append("principal")
        debt = None
    if issues:
        available = None
    liquid = plus(available, m["savings"])
    liabilities = plus(debt, get("liabilities"))
    net_worth = minus(plus(liquid, get("assets")), liabilities)
    saved = m["saved"] if complete and not issues else None
    # The course example budgets savings alongside debt payments. Withdrawals
    # are not negative living costs. Scheduled installments count only once.
    expenses = (
        plus(m["expense"], scheduled, max(saved, ZERO)) if saved is not None else None
    )
    ratios = financial_ratios(
        liabilities=liabilities,
        net_worth=net_worth,
        liquid=liquid if liquid is not None and liquid >= 0 else None,
        current=plus(current_due, get("liabilities")),
        expenses=expenses,
        payments=payments,
        take_home=m["income"] if complete and not issues else None,
        saved=saved,
        gross=get("gross"),
    )
    metrics = dict(
        flow=m["flow"] if complete else None,
        savingsRate=ratio(m["saved"], m["income"]) if complete else None,
        debtService=ratio(scheduled, m["income"]) if complete else None,
        essentialRatio=ratio(m["essential"], m["income"]) if complete else None,
        coverage=ratio(emergency, get("essential"), 1) if not issues else None,
        netWorth=net_worth,
        disposable=minus(m["income"], get("essential"), scheduled, get("commitments"))
        if complete
        else None,
        consistency=ratio(D(saved_months), D(len(history)))
        if len(history) >= 2
        else None,
        stability=variation,
        essentialCover=ratio(available, get("essential"), 1),
        debt=debt,
        scheduled=scheduled,
    )
    # Stress case: no new earnings, reserve full essential and other budgets from today.
    reserve = plus(get("essential"), get("commitments"))
    paid_later = ZERO
    for d in dues:
        paid_later += d["amount"]
        when = max(now, d["date"])
        months = (when.year - now.year) * 12 + when.month - now.month + 1
        d["after"] = (
            rounded(available - paid_later - reserve * months)
            if available is not None and reserve is not None and debt_known
            else None
        )
    projection = []
    if available is not None and reserve is not None and debt_known:
        for i in range(4):
            day = now + relativedelta(months=i)
            projection.append(
                dict(
                    date=day,
                    balance=available
                    - reserve * (i + 1)
                    - sum(d["amount"] for d in dues if d["date"] <= day),
                )
            )
    reminders = []
    posted = defaultdict(set)
    for e in entries:
        if e.series:
            posted[e.series].add(e.date)
    for e in entries:
        if e.repeat:
            # Offer the earliest unrecorded repeat. A confirmed copy carries its source ID.
            done = posted.get(e.id, set())
            i = 1
            while advance(e.date, e.repeat, i) in done:
                i += 1
            reminders.append(dict(id=e.id, date=advance(e.date, e.repeat, i)))
    return dict(
        start=start,
        end=end,
        current=current,
        changes=changes,
        categories=categories,
        chart=buckets,
        month=m,
        metrics=metrics,
        ratios=ratios,
        dues=dues,
        schedules=schedules,
        goals=goals,
        projection=projection,
        issues=issues,
        reminders=reminders,
        months=len(history),
    )


def compare(amount: Positive, rate: Money, count: int, budget: Money):
    r = rate / 100
    flat = amount * (1 + count * r) / count
    reducing = amount * r / (1 - (1 + r) ** (-count)) if r else amount / count
    return {
        key: dict(
            payment=rounded(x), total=rounded(x * count), after=rounded(budget - x)
        )
        for key, x in (("flat", flat), ("reducing", reducing))
    }
