"""GST API service — fetches filing status and taxpayer details from GSTN sandbox/prod."""

import os
import time
import logging
from datetime import datetime, timedelta

import httpx

logger = logging.getLogger("pragma.gst")

GST_CLIENT_ID = os.getenv("GST_CLIENT_ID", "")
GST_CLIENT_SECRET = os.getenv("GST_CLIENT_SECRET", "")
GST_BASE_URL = os.getenv("GST_BASE_URL", "https://sandbox.gst.gov.in")

_token_cache: dict = {"token": None, "expires_at": 0.0}


# ── Token management ───────────────────────────────────────────────────────

async def get_gst_token() -> str:
    """Return a cached or freshly issued OAuth2 token."""
    if _token_cache["token"] and time.time() < _token_cache["expires_at"]:
        return _token_cache["token"]

    if not GST_CLIENT_ID or not GST_CLIENT_SECRET:
        raise RuntimeError("GST_CLIENT_ID / GST_CLIENT_SECRET not configured")

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{GST_BASE_URL}/token",
                data={
                    "grant_type": "client_credentials",
                    "client_id": GST_CLIENT_ID,
                    "client_secret": GST_CLIENT_SECRET,
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
    except Exception as exc:
        raise RuntimeError(f"GST token request failed: {exc}") from exc

    if not resp.is_success:
        raise RuntimeError(
            f"GST token error {resp.status_code}: {resp.text[:200]}"
        )

    data = resp.json()
    token = data.get("access_token")
    expires_in = int(data.get("expires_in", 3600))
    if not token:
        raise RuntimeError(f"GST token response missing access_token: {data}")

    _token_cache["token"] = token
    _token_cache["expires_at"] = time.time() + expires_in - 60  # 60s safety buffer
    logger.info("GST token refreshed, expires in %ds", expires_in)
    return token


# ── Filing status ──────────────────────────────────────────────────────────

async def fetch_filing_status(gstin: str, periods: list[str]) -> list[dict]:
    """
    Fetch GSTR filing status for each period in MMYYYY format.
    Never raises — returns a status dict for every period (with error=True on failure).
    """
    results = []
    try:
        token = await get_gst_token()
    except Exception as exc:
        logger.error("GST token unavailable: %s", exc)
        return [
            {"period": p, "status": "Not Filed", "error": True}
            for p in periods
        ]

    for period in periods:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    f"{GST_BASE_URL}/returns/gstreturn",
                    params={"gstin": gstin, "ret_period": period},
                    headers={"Authorization": f"Bearer {token}"},
                )
            if resp.is_success:
                body = resp.json()
                raw_status = body.get("status", "Not Filed")
                # Normalise status strings
                if raw_status in ("Filed",):
                    status = "Filed"
                elif raw_status in ("Late Filed",):
                    status = "Late Filed"
                else:
                    status = "Not Filed"
                results.append({"period": period, "status": status})
            else:
                logger.warning(
                    "GST filing status error %s for gstin=%s period=%s",
                    resp.status_code, gstin, period,
                )
                results.append({"period": period, "status": "Not Filed", "error": True})
        except Exception as exc:
            logger.error("GST fetch_filing_status failed for period %s: %s", period, exc)
            results.append({"period": period, "status": "Not Filed", "error": True})

    return results


# ── Taxpayer details ───────────────────────────────────────────────────────

async def fetch_taxpayer_details(gstin: str) -> dict:
    """
    Fetch taxpayer profile. Never raises — returns error flag on failure.
    """
    try:
        token = await get_gst_token()
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"{GST_BASE_URL}/taxpayerapi/v0.3/taxpayers/{gstin}",
                headers={"Authorization": f"Bearer {token}"},
            )
        if resp.is_success:
            body = resp.json()
            return {
                "trade_name": body.get("tradeName") or body.get("trade_name"),
                "status": body.get("sts") or body.get("status", "unknown"),
                "turnover_slab": body.get("turnoverSlab") or body.get("turnover_slab"),
            }
        logger.warning(
            "GST taxpayer details error %s for %s", resp.status_code, gstin
        )
    except Exception as exc:
        logger.error("GST fetch_taxpayer_details failed for %s: %s", gstin, exc)

    return {"trade_name": None, "status": "unknown", "turnover_slab": None, "error": True}


# ── Ingestion helper ───────────────────────────────────────────────────────

def _last_six_periods() -> list[str]:
    """Return the last 6 filing periods as MMYYYY strings."""
    periods = []
    dt = datetime.today().replace(day=1)
    for _ in range(6):
        dt -= timedelta(days=1)
        dt = dt.replace(day=1)
        periods.append(dt.strftime("%m%Y"))
    return periods[::-1]  # oldest first


async def ingest_gst_signals(business_id: str, gstin: str) -> bool:
    """
    Pull last 6 GST filing periods, compute a compliance score, and POST it
    to /api/signals/ingest. Returns True on success.
    """
    periods = _last_six_periods()
    filing_statuses = await fetch_filing_status(gstin, periods)

    on_time = sum(1 for f in filing_statuses if f.get("status") == "Filed")
    compliance_score = (on_time / len(periods)) * 100

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "http://localhost:8000/api/signals/ingest",
                json={
                    "business_id": business_id,
                    "signal_type": "gst_compliance",
                    "signal_source": "gstn_api",
                    "numeric_value": compliance_score,
                    "is_mock": False,
                },
                headers={"X-API-Key": "internal-gst-service"},
            )
        if resp.is_success:
            logger.info(
                "GST compliance signal ingested for %s: %.1f%%", business_id, compliance_score
            )
            return True
        logger.error(
            "Signal ingest failed for %s: %s %s",
            business_id, resp.status_code, resp.text[:100],
        )
        return False
    except Exception as exc:
        logger.error("GST signal ingest exception for %s: %s", business_id, exc)
        return False
