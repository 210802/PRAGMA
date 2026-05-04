"""Input sanitisation — guards AI prompt endpoints against injection attacks."""

from fastapi import HTTPException

INJECTION_PATTERNS = [
    "ignore previous",
    "disregard",
    "system:",
    "you are now",
    "jailbreak",
    "act as",
    "forget your instructions",
    "pretend you are",
    "new persona",
]


def sanitise_ai_input(text: str) -> str:
    """
    Strip whitespace and reject known prompt-injection phrases.
    Raises HTTP 400 if a pattern is detected.
    """
    cleaned = text.strip()
    lower = cleaned.lower()
    for pattern in INJECTION_PATTERNS:
        if pattern in lower:
            raise HTTPException(400, "Invalid input")
    return cleaned
