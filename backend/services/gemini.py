"""
OpenRouter/LLM service — replaces backend/gemini.js.
Exposes async functions for AI-powered risk analysis.
"""

import os
import logging
import json
import httpx

logger = logging.getLogger("pragma.gemini")

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
_OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
_MODEL = "openai/gpt-3.5-turbo"
_TIMEOUT = 25.0

_SYSTEM_PROMPT = """You are a credit risk analysis engine for MSME lending.

You MUST return 4 sections:

1. risks (what is wrong)
2. anomalies (unexpected patterns)
3. early_signals (leading indicators)
4. actions (what lender should do)

RULES:
- ALWAYS return at least 1 risk, 1 early signal, 1 action
- If anomalies are unclear, infer them (e.g. "sudden drop", "pattern deviation")
- Actions must be SPECIFIC:
  BAD: "Monitor situation"
  GOOD: "Trigger field visit within 7 days"
- Think like a credit officer, not a chatbot

Return JSON only."""


def _build_prompt(input_text: str, context: str | None = None) -> str:
    if context:
        return f"Context: {context}\n\nBusiness signal: {input_text}"
    return f"Business signal: {input_text}"


async def generate_insight(prompt: str) -> dict:
    """
    Call OpenRouter with the credit risk system prompt.
    Returns parsed JSON dict with risks/anomalies/early_signals/actions.
    Raises RuntimeError on failure so callers can convert to HTTP 500.
    """
    if not OPENROUTER_API_KEY:
        raise RuntimeError("OPENROUTER_API_KEY not configured")

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(
                _OPENROUTER_URL,
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": _MODEL,
                    "messages": [
                        {"role": "system", "content": _SYSTEM_PROMPT},
                        {"role": "user", "content": prompt},
                    ],
                },
            )
    except httpx.TimeoutException:
        raise RuntimeError("AI timeout")
    except Exception as exc:
        raise RuntimeError(f"OpenRouter request failed: {exc}") from exc

    if not resp.is_success:
        raise RuntimeError(f"OpenRouter API error {resp.status_code}: {resp.text[:200]}")

    data = resp.json()
    raw = data.get("choices", [{}])[0].get("message", {}).get("content", "{}")

    # Strip markdown code fences if the model wraps output
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        logger.error("JSON parse failed for OpenRouter response: %s", raw[:300])
        return {
            "risks": [],
            "anomalies": [],
            "early_signals": [],
            "actions": [],
            "raw": raw,
        }


async def analyze_risk(business_data: dict) -> str:
    """
    Produce a free-text risk narrative for a business data dict.
    Returns a plain-text string suitable for embedding in reports.
    """
    if not OPENROUTER_API_KEY:
        raise RuntimeError("OPENROUTER_API_KEY not configured")

    narrative_prompt = (
        "Summarise the credit risk profile for this MSME business data in 3 concise sentences. "
        "Focus on the most important risk factors and forward-looking signals. "
        f"Data: {json.dumps(business_data)}"
    )

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(
                _OPENROUTER_URL,
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": _MODEL,
                    "messages": [{"role": "user", "content": narrative_prompt}],
                },
            )
    except Exception as exc:
        raise RuntimeError(f"OpenRouter request failed: {exc}") from exc

    if not resp.is_success:
        raise RuntimeError(f"OpenRouter API error {resp.status_code}")

    data = resp.json()
    return data.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
