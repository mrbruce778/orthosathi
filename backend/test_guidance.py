from . import guidance as g, policy
from .seed import sample
from .education import defaults
import httpx, pytest, json


@pytest.fixture
def model(monkeypatch):
    """Mock only the external boundary. Run all retrieval and validation code."""
    monkeypatch.setattr(g, "KEY", "synthetic")
    calls = []
    answers = {
        g.RequestPlan: dict(
            language="en", purpose="education", reference="6", records="none"
        ),
        g.Explanation: dict(
            message="Interest is a borrowing cost. Check the basis for a service charge."
        ),
        g.Review: dict(grounded=True, safe=True, relevant=True),
    }

    def generate(task, data, schema):
        calls.append((schema, data))
        return answers[schema]

    monkeypatch.setattr(g, "gemini", generate)
    return answers, calls


@pytest.mark.parametrize(
    "text,lang",
    [
        ("sonchoypotre ekhn koto taka laabh kora jay ?", "banglish"),
        ("sanchayapatra interest rate", "banglish"),
        ("সঞ্চয়পত্রে এখন মুনাফা কত?", "bn"),
        ("সঞ্চয়পত্রের সুদ কত?", "bn"),
        ("National savings certificate interest rate?", "en"),
        ("Can you explain what this earns?", "en"),
    ],
)
def test_public_question_reaches_gemini_instead_of_local_routing(
    monkeypatch, model, text, lang
):
    monkeypatch.setattr(
        policy, "analyze", lambda *_: pytest.fail("should not consult ledger")
    )
    answers, calls = model
    answers[g.RequestPlan].update(language=lang, reference="ird")
    answers[g.Explanation]["message"] = (
        "Kon scheme-er kotha bolchen? Ekhonkar har jachai kora jacche na."
    )
    for share in (False, True):
        s = sample()
        s.profile.share = share
        reply = g.answer(text, s, defaults(), "bn")
        assert reply["mode"] == "Gemini" and reply["lang"] == lang
        assert reply["message"] == answers[g.Explanation]["message"]
        assert reply["facts"] == {} and "reason" not in reply and "topic" not in reply
        assert reply["source"] == g.NOTICES
        assert calls[-3][1]["question"] == g.minimize(text)
        assert calls[-2][1]["question"] == g.minimize(text)


def test_bangla():
    rows = g.extract(
        "আজকে ১২০০ টাকা আয় করেছি, বাজারে ৪০০ টাকা আর যাতায়াতে ১০০ টাকা খরচ করেছি।", False
    )["entries"]
    assert [(x["amount"], x["category"]) for x in rows] == [
        ("1200", "Income"),
        ("400", "Food & groceries"),
        ("100", "Transport"),
    ]


def test_permissions_and_privacy(model):
    answers, calls = model
    answers[g.RequestPlan].update(
        purpose="personal", records="installment", reference="7"
    )
    s = sample()
    reply = g.answer("kisti", s, defaults(), "en")
    assert (
        reply["status"] == "NEEDS_MORE_INFORMATION"
        and reply["reason"] == "permission"
        and not reply["facts"]
    )
    s.profile.share = True
    s.loans[0].name = "PrivateLender"
    s.entries[0].note = "PrivateMemo"
    r = g.answer("পরের কিস্তি", s, defaults(), "bn", history=["What about ৫৬৭৮৯ টাকা?"])
    assert r["status"] == "SUPPORTED" and r["facts"]["due"] == s.loans[0].installment
    outbound = json.dumps([v for _, v in calls], ensure_ascii=False)
    for value in [
        "PrivateLender",
        "PrivateMemo",
        "৫৬৭৮৯",
        "56789",
        str(s.loans[0].installment),
    ]:
        assert value not in outbound
    s.profile.complete = False
    assert g.answer("balance", s, defaults(), "en")["reason"] == "records"


@pytest.mark.parametrize(
    "text",
    [
        "PIN 123",
        "phone 01712-345678",
        "me@example.org",
        "আমার নাম রহিম",
        "my name is Sam",
        "OTP ১২৩৪",
    ],
)
def test_private_input_never_sent(model, text):
    assert g.answer(text, sample(), defaults(), "en")["reason"] == "privacy"
    assert not model[1]


@pytest.mark.parametrize(
    "bad",
    [
        {"message": "Profit is 100%"},
        {"message": "আয় ৭০০ টাকা"},
        {"message": "Visit https://example.com"},
        {"message": "guaranteed returns"},
        {"message": "Answer", "amount": 999},
        {"choice": "simple"},
        {},
    ],
)
def test_claims_and_invalid_responses_are_withheld(model, bad):
    model[0][g.Explanation] = bad
    reply = g.answer("question", sample(), defaults(), "en")
    assert (
        reply["mode"] == "fallback"
        and "message" not in reply
        and reply["reason"] == "validation"
    )


def test_reviewer_veto(model):
    model[0][g.Review]["grounded"] = False
    assert "message" not in g.answer("question", sample(), defaults(), "en")


@pytest.mark.parametrize(
    "purpose,status",
    [("decline", "UNABLE_TO_ADVISE"), ("refer", "PROFESSIONAL_HELP_RECOMMENDED")],
)
def test_restricted_outcome_has_no_household_facts(model, purpose, status):
    model[0][g.RequestPlan].update(purpose=purpose, records="balance")
    s = sample()
    s.profile.share = True
    reply = g.answer("complex issue", s, defaults(), "en")
    assert reply["status"] == status and reply["facts"] == {} and "topic" not in reply


def test_unavailable(monkeypatch):
    assert g.answer("anything", sample(), defaults(), "en")["mode"] == "demo"
    monkeypatch.setattr(g, "KEY", "synthetic")

    def offline(*_):
        raise httpx.TimeoutException("private details")

    monkeypatch.setattr(g, "gemini", offline)
    reply = g.answer("anything", sample(), defaults(), "en")
    assert reply["reason"] == "unavailable" and "private" not in str(reply)
