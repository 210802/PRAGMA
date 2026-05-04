"""
PRAGMA Pilot Router — POST /api/pilot/analyze
5-borrower (up to 10) instant risk analysis for NBFCs evaluating new borrowers.
"""

import json
import math
import logging
import os
import uuid as _uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from auth.dependencies import User, get_current_user
from core.limiter import limiter, user_key

logger = logging.getLogger("pragma.pilot")

DEMO_MODE = os.getenv("DEMO_MODE", "true").lower() == "true"

router = APIRouter()

# ── Sector revenue medians ──────────────────────────────────────────────────

SECTOR_MEDIANS = {
    "manufacturing": 400000, "retail": 200000,
    "services": 300000, "logistics": 450000,
    "agriculture": 250000, "textiles": 380000,
    "construction": 500000, "hospitality": 280000,
}

MISSED_SIGNALS_MAP = {
    "sudden_drop":      "Sharp MoM revenue decline not visible in point-in-time bank statements",
    "sustained_decline":"Gradual multi-period revenue erosion masked by average figures",
    "volatility_spike": "Revenue volatility hidden when only latest month is reviewed",
    "filing_gaps":      "GST compliance delays indicating cash stress before bank default",
    "missing_data":     "Incomplete financial footprint — elevated uncertainty",
}

_PROFILE_ORDER = [
    "scaling", "growing", "stable", "seasonal",
    "overleveraged", "stressed", "deteriorating", "distressed",
]


# ── Pydantic models ─────────────────────────────────────────────────────────

class BorrowerInput(BaseModel):
    business_name: str
    gstin: Optional[str] = None
    monthly_revenue: Optional[float] = None
    sector: Optional[str] = None
    state: Optional[str] = None


class PilotRequest(BaseModel):
    borrowers: list[BorrowerInput]


# ── Helpers ─────────────────────────────────────────────────────────────────

def _match_persona_id(sector: str, revenue: float) -> str:
    from services.simulation import PERSONAS
    matches = [p for p in PERSONAS if p["sector"] == sector]
    if not matches:
        matches = list(PERSONAS)
    rev_values = sorted(p["base_revenue"] for p in matches)
    median_rev = rev_values[len(rev_values) // 2]
    ordered = _PROFILE_ORDER if revenue >= median_rev else list(reversed(_PROFILE_ORDER))
    for profile in ordered:
        for p in matches:
            if p["profile"] == profile:
                return p["id"]
    return matches[0]["id"]


def _extract_risk_flags(bvi_out: dict) -> list:
    subs = [
        (name, sub["score"], sub["reason"])
        for name, sub in bvi_out["sub_scores"].items()
    ]
    subs.sort(key=lambda x: x[1])
    below_60 = [(n, s, r) for n, s, r in subs if s < 60]
    chosen = below_60[:3] if len(below_60) >= 3 else subs[:3]
    return [r for _, _, r in chosen]


def _missed_signals(anomalies: list) -> list:
    seen = set()
    result = []
    for a in anomalies:
        msg = MISSED_SIGNALS_MAP.get(a["type"])
        if msg and msg not in seen:
            seen.add(msg)
            result.append(msg)
    return result or ["Sector and geography risk factors not captured in standard checks."]


def _key_insight(high_risk: int, total: int) -> str:
    if high_risk == 0:
        return (
            f"All {total} borrowers appear stable based on available signals. "
            "Continue standard monitoring."
        )
    if high_risk >= math.ceil(total / 2):
        return (
            "Majority of borrowers show elevated risk signals. "
            "Portfolio concentration warrants immediate review."
        )
    return (
        f"{high_risk} of {total} borrowers show early warning signals "
        "that may not surface in traditional underwriting checks."
    )


def _score_borrower_sync(business_data: dict, sector: str, state: str, dm: bool) -> dict:
    from scoring.signals import compute_all_signals
    from scoring.anomalies import run_all_detectors
    from scoring.bvi import compute_bvi
    from scoring.actions import generate_actions

    signals = compute_all_signals(business_data)
    rev = business_data.get("revenue_series") or []
    anomalies = run_all_detectors(signals, rev)
    bvi_out = compute_bvi(
        signals, anomalies, sector, state,
        revenue_series=rev,
        data_source="simulated" if dm else "live",
    )
    actions = generate_actions(bvi_out, anomalies)
    return signals, anomalies, bvi_out, actions


def _build_borrower_result(
    name: str, sector: str, state: str,
    signals, anomalies, bvi_out, actions,
    demo_mode: bool,
) -> dict:
    risk_flags = _extract_risk_flags(bvi_out)
    missed = _missed_signals(anomalies)
    recommended = actions[0]["action"] if actions else "Standard monitoring"
    return {
        "name":               name,
        "bvi":                bvi_out["bvi"],
        "fdp":                bvi_out["fdp"],
        "trajectory":         bvi_out["trajectory"],
        "risk_flags":         risk_flags,
        "missed_signals":     missed,
        "recommended_action": recommended,
        "sub_scores":         bvi_out["sub_scores"],
        "data_source":        "demo" if demo_mode else bvi_out.get("data_source", "live"),
        "error":              False,
    }


def _error_result(name: str) -> dict:
    return {
        "name":               name,
        "bvi":                None,
        "fdp":                None,
        "trajectory":         "UNKNOWN",
        "risk_flags":         ["Analysis failed — insufficient data"],
        "missed_signals":     [],
        "recommended_action": "Request complete financial data",
        "sub_scores":         {},
        "data_source":        "error",
        "error":              True,
    }


# ── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/pilot/analyze")
@limiter.limit("20/hour", key_func=user_key)
async def pilot_analyze(
    request: Request,
    body: PilotRequest,
    user: User = Depends(get_current_user),
):
    from main import db_pool

    if not body.borrowers:
        raise HTTPException(400, "At least 1 borrower required")
    if len(body.borrowers) > 10:
        raise HTTPException(400, "Maximum 10 borrowers per run")

    dm = DEMO_MODE
    results = []

    for b in body.borrowers:
        name = (b.business_name or "").strip()
        if not name:
            results.append(_error_result("(unnamed)"))
            continue

        sector = (b.sector or "services").lower().strip()
        state = (b.state or "MH").upper().strip()
        revenue = b.monthly_revenue if b.monthly_revenue is not None else SECTOR_MEDIANS.get(sector, 300000)

        try:
            if dm:
                from services.simulation import generate_business_profile
                pid = _match_persona_id(sector, revenue)
                profile = generate_business_profile(pid)
                business_data = {
                    "revenue_series": profile["monthly_revenue"],
                    "filing_history": profile["filing_history"],
                    "payment_delays": profile["payment_delays"],
                }
                sector_used = profile["sector"]
                state_used = profile["state"]
            else:
                business_data = {
                    "revenue_series": [revenue] * 12,
                    "filing_history": [],
                    "payment_delays": [],
                }
                sector_used = sector
                state_used = state

            signals, anomalies, bvi_out, actions = _score_borrower_sync(
                business_data, sector_used, state_used, dm
            )
            result = _build_borrower_result(name, sector_used, state_used, signals, anomalies, bvi_out, actions, dm)

        except Exception as exc:
            logger.error("Borrower scoring failed for %s: %s", name, exc)
            result = _error_result(name)

        results.append(result)

    # Compute summary over non-error results
    valid = [r for r in results if not r["error"]]
    high_risk = sum(1 for r in valid if (r["bvi"] or 0) < 40)
    npa_risk = sum(1 for r in valid if (r["fdp"] or 0) > 0.5)
    avg_bvi = round(sum(r["bvi"] for r in valid) / len(valid), 1) if valid else 0.0
    insight = _key_insight(high_risk, len(valid)) if valid else "No borrowers could be analyzed."

    summary = {
        "high_risk_count":       high_risk,
        "avg_bvi":               avg_bvi,
        "potential_npa_flagged": npa_risk,
        "key_insight":           insight,
    }

    # Persist
    run_id = str(_uuid.uuid4())
    try:
        if db_pool:
            async with db_pool.acquire() as conn:
                try:
                    uid = _uuid.UUID(user.id)
                except (ValueError, AttributeError):
                    uid = None
                row_id = await conn.fetchval(
                    """
                    INSERT INTO pilot_results
                      (user_id, nbfc_id, borrower_count, input_snapshot, results, summary, demo_mode)
                    VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7)
                    RETURNING id
                    """,
                    uid,
                    user.nbfc_id,
                    len(body.borrowers),
                    json.dumps(body.model_dump()),
                    json.dumps(results),
                    json.dumps(summary),
                    dm,
                )
                run_id = str(row_id)
    except Exception as exc:
        logger.error("pilot_results insert failed: %s", exc)

    return {
        "run_id":    run_id,
        "results":   results,
        "summary":   summary,
        "demo_mode": dm,
        "run_at":    datetime.now(timezone.utc).isoformat(),
    }


@router.get("/pilot/history")
async def pilot_history(user: User = Depends(get_current_user)):
    from main import db_pool

    if db_pool is None:
        return {"runs": []}

    try:
        uid = _uuid.UUID(user.id)
    except (ValueError, AttributeError):
        return {"runs": []}

    try:
        async with db_pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT id, run_at, borrower_count, summary, demo_mode
                FROM pilot_results
                WHERE user_id = $1
                ORDER BY run_at DESC
                LIMIT 20
                """,
                uid,
            )
    except Exception as exc:
        logger.error("pilot_history DB query failed: %s", exc)
        raise HTTPException(503, "Database temporarily unavailable")

    runs = []
    for r in rows:
        s = r["summary"] if isinstance(r["summary"], dict) else json.loads(r["summary"] or "{}")
        runs.append({
            "run_id":         str(r["id"]),
            "run_at":         r["run_at"].isoformat(),
            "borrower_count": r["borrower_count"],
            "high_risk_count":s.get("high_risk_count", 0),
            "avg_bvi":        s.get("avg_bvi", 0.0),
            "demo_mode":      r["demo_mode"],
        })

    return {"runs": runs}


@router.get("/pilot/history/{run_id}")
async def pilot_history_run(run_id: str, user: User = Depends(get_current_user)):
    from main import db_pool

    if db_pool is None:
        raise HTTPException(404, "Run not found")

    try:
        rid = _uuid.UUID(run_id)
        uid = _uuid.UUID(user.id)
    except (ValueError, AttributeError):
        raise HTTPException(404, "Run not found")

    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT * FROM pilot_results WHERE id = $1", rid
            )
    except Exception as exc:
        logger.error("pilot_history_run DB query failed: %s", exc)
        raise HTTPException(503, "Database temporarily unavailable")

    if not row:
        raise HTTPException(404, "Run not found")
    if str(row["user_id"]) != user.id:
        raise HTTPException(403, "Forbidden")

    def _parse(v):
        return v if isinstance(v, (dict, list)) else json.loads(v or "null")

    return {
        "run_id":         str(row["id"]),
        "run_at":         row["run_at"].isoformat(),
        "borrower_count": row["borrower_count"],
        "results":        _parse(row["results"]),
        "summary":        _parse(row["summary"]),
        "demo_mode":      row["demo_mode"],
    }
