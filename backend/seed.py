from datetime import timedelta

from dateutil.relativedelta import relativedelta

from .finance import bounds
from .models import Answer, Entry, Goal, Loan, Profile, State, today


def sample():
    now = today()
    answers = {
        k: Answer(status="confirmed", value=v)
        for k, v in dict(
            opening=8700,
            savings=10000,
            emergency=8500,
            regular=32000,
            irregular=6000,
            gross=45000,
            essential=16500,
            commitments=1000,
            assets=22000,
            liabilities=0,
            debt=0,
            size=4,
            dependents=2,
        ).items()
    }
    s = State(
        profile=Profile(
            consent=True,
            complete=True,
            occupation="Shopkeeper",
            frequency="irregular",
            goal="Education",
            answers=answers,
            ai=True,
        ),
        progress={0: 3, 1: 3, 2: 2, 9: 3},
    )

    def add(kind, amount, category, d, note=None, **kw):
        s.entries.append(
            Entry(
                kind=kind,
                amount=amount,
                category=category,
                note=note,
                date=d,
                essential=category
                in ("Food & groceries", "Housing", "Transport", "Health"),
                **kw,
            )
        )

    for i in range(4, 0, -1):
        d = now.replace(day=1) - relativedelta(months=i)
        for j in range(4):
            x = d + timedelta(days=7 * j)
            add("income", 8000 + 400 * j - 150 * i, "Business", x, "Shop sales")
            add(
                "expense",
                6600 + 150 * j - 120 * i,
                ["Housing", "Food & groceries", "Education", "Transport"][j],
                x,
            )
        add("saving", 1000, "Savings", x)
    start, end = bounds(now, "monthly")
    for i, (income, expenses) in enumerate(
        zip(
            [2400, 5800, 4100, 7600, 4900, 6500, 3700, 7500],
            [
                [("Food & groceries", 1300)],
                [("Housing", 4500)],
                [("Transport", 900), ("Health", 750)],
                [("Food & groceries", 3200), ("Other", 600)],
                [("Education", 2000)],
                [("Transport", 1800), ("Health", 1300), ("Other", 900)],
                [("Education", 1300), ("Other", 500)],
                [
                    ("Food & groceries", 2250),
                    ("Transport", 450),
                    ("Food & groceries", 850),
                ],
            ],
        )
    ):
        d = min(now, start + timedelta(days=i * end.day // 8))
        add("income", income if i != 7 else income - 1500, "Business", d, "Shop sales")
        for cat, x in expenses:
            add(
                "expense",
                x,
                cat,
                now if x == 850 else d,
                "Grocery shopping" if x == 850 else None,
            )
    s.goals = [
        Goal(
            name=n,
            target=t,
            saved=a,
            date=now + relativedelta(months=i + 4),
            frequency="monthly",
            plan=1500,
        )
        for i, (n, t, a) in enumerate(
            [
                ("Emergency fund", 15000, 8500),
                ("Education", 10000, 3500),
                ("New smartphone", 12000, 2000),
            ]
        )
    ]
    for offset, amount in [
        (1, 150),
        (5, 350),
        (12, 250),
        (16, 550),
        (23, 200),
        (28, 500),
    ]:
        add(
            "saving",
            amount,
            "Savings",
            min(now, start + timedelta(days=offset)),
            "Emergency fund",
            goal=s.goals[0].id,
        )
    add("income", 1500, "Business", now, "Shop sales")
    add("expense", 350, "Food & groceries", now, "Fresh vegetables")
    s.loans = [
        Loan(
            name="Business loan",
            original=20000,
            received=19800,
            principal=12000,
            charges=2000,
            fees=200,
            first=now + timedelta(days=3) - relativedelta(months=4),
            count=10,
            frequency="monthly",
            installment=2200,
            paid=8800,
            basis="flat",
        )
    ]
    return s
