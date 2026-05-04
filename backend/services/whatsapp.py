"""WhatsApp Cloud API delivery service."""

import os
import logging
import asyncio
import httpx

logger = logging.getLogger("pragma.whatsapp")

WHATSAPP_TOKEN = os.getenv("WHATSAPP_TOKEN", "")
WHATSAPP_PHONE_NUMBER_ID = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "")
_WA_BASE = "https://graph.facebook.com/v19.0"


async def send_whatsapp_message(to: str, body: str) -> bool:
    """Send a WhatsApp text message. Returns True on 2xx, False on any error."""
    if not WHATSAPP_TOKEN or not WHATSAPP_PHONE_NUMBER_ID:
        logger.warning("WhatsApp credentials not configured — message not sent to %s", to)
        return False

    payload = {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to,
        "type": "text",
        "text": {"body": body},
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"{_WA_BASE}/{WHATSAPP_PHONE_NUMBER_ID}/messages",
                headers={
                    "Authorization": f"Bearer {WHATSAPP_TOKEN}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
        if resp.is_success:
            logger.info("WhatsApp message sent to %s", to[-4:].rjust(len(to), "*"))
            return True
        logger.error(
            "WhatsApp API error %s for %s: %s",
            resp.status_code, to, resp.text[:200],
        )
        return False
    except Exception as exc:
        logger.error("WhatsApp send failed for %s: %s", to, exc)
        return False


# ── MSME alert templates ───────────────────────────────────────────────────

_TEMPLATES = {
    "score_drop": (
        "PRAGMA Alert: {business_name}'s risk score dropped by {drop} points. "
        "Current BVI: {bvi}."
    ),
    "trajectory_change": (
        "PRAGMA Alert: {business_name}'s trajectory changed to {new_trajectory}."
    ),
    "loan_offer_update": (
        "PRAGMA Alert: {business_name} is now eligible for a {tier} loan offer "
        "up to ₹{amount}."
    ),
}


async def send_msme_alert(business_id: str, alert_type: str, payload: dict) -> bool:
    """
    Query msme_alert_subscriptions for matching subscribers and send each one
    a WhatsApp message. Returns True if at least one message succeeded.
    """
    from main import db_pool  # imported lazily to avoid circular import

    if db_pool is None:
        logger.warning(
            "No DB pool — cannot look up alert subscriptions for %s", business_id
        )
        return False

    try:
        async with db_pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT phone_number
                FROM msme_alert_subscriptions
                WHERE business_id = $1
                  AND $2 = ANY(alert_types)
                  AND active = true
                """,
                business_id,
                alert_type,
            )
    except Exception as exc:
        logger.warning(
            "Could not query msme_alert_subscriptions (table may not exist yet): %s",
            exc,
        )
        return False

    if not rows:
        return False

    template = _TEMPLATES.get(alert_type)
    if not template:
        logger.warning("Unknown alert_type '%s' — no template defined", alert_type)
        return False

    try:
        message = template.format(**payload)
    except KeyError as exc:
        logger.error(
            "Alert template for '%s' missing key %s — payload: %s",
            alert_type, exc, payload,
        )
        return False

    sent_any = False
    for row in rows:
        ok = await send_whatsapp_message(row["phone_number"], message)
        if ok:
            sent_any = True

    return sent_any
