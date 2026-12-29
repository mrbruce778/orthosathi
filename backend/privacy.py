"""Keep identifiers, credentials and amounts out of model requests.

This layer has no knowledge of user intents or reply selection.
"""

from unicodedata import category, normalize, decimal


class PrivateInput(ValueError):
    pass


def clean_words(text: str) -> list[str]:
    normalized = normalize("NFKC", text)
    words = []
    token = ""
    for c in normalized:
        if c.isdecimal():
            c = str(decimal(c))
        if c.isalpha() or category(c).startswith("M") or c.isnumeric():
            token += c
        elif category(c) == "Cf":
            continue
        else:
            if token:
                words.append(token)
                token = ""
            if c in "?।!":
                words.append(c)
    if token:
        words.append(token)
    return words


def minimize(text: str) -> str:
    """Redact before the request leaves the server, including on follow-ups."""
    normalized = normalize("NFKC", text)
    if "@" in normalized or "://" in normalized or "www." in normalized.casefold():
        raise PrivateInput
    words = clean_words(normalized)
    folded = [w.casefold() for w in words]
    secret_labels = {
        "pin",
        "otp",
        "password",
        "passcode",
        "পিন",
        "ওটিপি",
        "পাসওয়ার্ড",
        "পাসওয়ার্ড",
        "nid",
        "cvv",
        "iban",
    }
    if any(w in secret_labels for w in folded) and any(
        c.isnumeric() for c in normalized
    ):
        raise PrivateInput
    for marker in (
        "my name",
        "my full name",
        "my password",
        "secret code is",
        "phone is",
        "name is",
        "my email",
        "আমার পাসওয়ার্ড",
        "আমার ঠিকানা",
        "amar password",
        "আমার পিন",
        "i am called",
        "আমার নাম",
        "amar nam",
        "amar naam",
        "password is",
        "account number",
        "ফোন নম্বর",
        "phone number",
        "my address",
        "আমি মোঃ",
        "account no",
    ):
        if marker in " ".join(folded):
            raise PrivateInput
    result = []
    previous_digits = 0
    for w in words:
        if any(c.isnumeric() for c in w):
            previous_digits += sum(c.isnumeric() for c in w)
            if previous_digits >= 9 or any(c.isalpha() for c in w):
                raise PrivateInput
            result.append("[value]")
        else:
            previous_digits = 0
            if len(w) > 45:
                raise PrivateInput
            result.append(w)
    if not result:
        raise PrivateInput
    return " ".join(result)
