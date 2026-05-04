"""
PRAGMA Backtest Router — POST /api/backtest/analyze
Historical loan-book risk scoring for NBFCs evaluating past portfolio decisions.
"""

import asyncio
import json
import logging
import os
import uuid as _uuid
from datetime import datetime, date, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from auth.dependencies import User, get_current_user, require_manager_or_above
from core.limiter import limiter, user_key

logger = logging.getLogger("pragma.backtest")

DEMO_MODE = os.getenv("DEMO_MODE", "true").lower() == "true"

router = APIRouter()

SECTOR_MEDIANS = {
    "manufacturing": 400000, "retail": 200000,
    "services": 300000, "logistics": 450000,
    "agriculture": 250000, "textiles": 380000,
    "construction": 500000, "hospitality": 280000,
}

_PROFILE_ORDER = [
    "scaling", "growing", "stable", "seasonal",
    "overleveraged", "stressed", "deteriorating", "distressed",
]


# ── Pydantic models ─────────────────────────────────────────────────────────

class LoanInput(BaseModel):
    business_name: str
    disbursal_date: str
    loan_amount: float
    gstin: Optional[str] = None
    monthly_revenue: Optional[float] = None
    sector: Optional[str] = None
    state: Optional[str] = None
    defaulted: Optional[int] = None
    default_date: Optional[str] = None


class BacktestRequest(BaseModel):
    loans: list[LoanInput]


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


def _months_since(disbursal_str: str) -> int:
    try:
        d = date.fromisoformat(disbursal_str)
    except (ValueError, TypeError):
        return 0
    today = date.today()
    return max(0, (today.year - d.year) * 12 + (today.month - d.month))


def _time_shift_revenue(revenue: list, months_ago: int) -> list:
    """Rotate the 12-month series so the disbursal aligns to the window end."""
    if months_ago <= 0 or not revenue:
        return revenue
    end_idx = max(0, len(revenue) - months_ago)
    if end_idx == 0:
        return revenue[:min(len(revenue), 12)]
    start_idx = max(0, end_idx - 12)
    return revenue[start_idx:end_idx]


def _score_loan_sync(
    loan: LoanInput, dm: bool
) -> dict:
    from scoring.signals import compute_all_signals
    from scoring.anomalies import run_all_detectors
    from scoring.bvi import compute_bvi
    from scoring.actions import generate_actions

    sector = (loan.sector or "services").lower().strip()
    state = (loan.state or "MH").upper().strip()
    revenue = loan.monthly_revenue if loan.monthly_revenue is not None else SECTOR_MEDIANS.get(sector, 300000)

    try:
        if dm:
            from services.simulation import generate_business_profile
            pid = _match_persona_id(sector, revenue)
            profile = generate_business_profile(pid)
            months_ago = _months_since(loan.disbursal_date)
            rev_series = _time_shift_revenue(profile["monthly_revenue"], months_ago)
            business_data = {
                "revenue_series": rev_series or profile["monthly_revenue"],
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

        signals = compute_all_signals(business_data)
        rev = business_data.get("revenue_series") or []
        anomalies = run_all_detectors(signals, rev)
        bvi_out = compute_bvi(
            signals, anomalies, sector_used, state_used,
            revenue_series=rev,
            data_source="simulated" if dm else "live",
        )
        actions = generate_actions(bvi_out, anomalies)

        bvi = bvi_out["bvi"]
        fdp = bvi_out["fdp"]

        # Risk label
        if fdp > 0.60:
            risk_label = "HIGH RISK"
        elif fdp > 0.30:
            risk_label = "MEDIUM RISK"
        else:
            risk_label = "LOW RISK"

        # Actual outcome
        if loan.defaulted == 1:
            actual_outcome = "Defaulted"
        elif loan.defaulted == 0:
            actual_outcome = "Performing"
        else:
            actual_outcome = None

        # Flag (only when outcome known)
        flag = None
        if actual_outcome is not None:
            if risk_label == "HIGH RISK" and loan.defaulted == 1:
                flag = "correct_flag"
            elif risk_label != "HIGH RISK" and loan.defaulted == 1:
                flag = "missed"
            elif risk_label == "HIGH RISK" and loan.defaulted == 0:
                flag = "false_positive"

        top_risk = [a["reason"] for a in anomalies[:3]] if anomalies else ["No anomalies detected"]

        return {
            "name":            loan.business_name,
            "disbursal_date":  loan.disbursal_date,
            "loan_amount":     loan.loan_amount,
            "bvi":             bvi,
            "fdp":             fdp,
            "risk_label":      risk_label,
            "trajectory":      bvi_out["trajectory"],
            "top_risk_reasons":top_risk,
            "actual_outcome":  actual_outcome,
            "flag":            flag,
            "sub_scores":      bvi_out["sub_scores"],
            "data_source":     "demo" if dm else bvi_out.get("data_source", "live"),
            "error":           False,
        }

    except Exception as exc:
        logger.error("Loan scoring failed for %s: %s", loan.business_name, exc)
        return {
            "name":            loan.business_name,
            "disbursal_date":  getattr(loan, "disbursal_date", ""),
            "loan_amount":     getattr(loan, "loan_amount", 0),
            "bvi":             None,
            "fdp":             None,
            "risk_label":      "UNKNOWN",
            "trajectory":      "UNKNOWN",
            "top_risk_reasons":["Analysis failed — insufficient data"],
            "actual_outcome":  None,
            "flag":            None,
            "sub_scores":      {},
            "data_source":     "error",
            "error":           True,
        }


async def _score_loan_async(loan: LoanInput, dm: bool) -> dict:
    return await asyncio.to_thread(_score_loan_sync, loan, dm)


async def _invalid_row_result() -> dict:
    return {
        "name": "Invalid row", "disbursal_date": "", "loan_amount": 0,
        "bvi": None, "fdp": None, "risk_label": "UNKNOWN",
        "trajectory": "UNKNOWN", "top_risk_reasons": ["Missing required fields"],
        "actual_outcome": None, "flag": None, "sub_scores": {},
        "data_source": "error", "error": True,
    }


def _build_insight(has_outcomes, true_positives, missed_risks, total_defaults) -> str:
    if not has_outcomes:
        return (
            "Upload a loan book with a 'defaulted' column to enable "
            "comparison against actual outcomes."
        )
    if true_positives > 0 and missed_risks == 0:
        return (
            f"PRAGMA flagged all {total_defaults} defaults in this loan book "
            "through revenue and compliance signals."
        )
    if true_positives > 0:
        return (
            f"PRAGMA identified {true_positives} of {total_defaults} defaults early. "
            f"{missed_risks} case(s) had insufficient signal data for early detection."
        )
    return (
        "No defaults were flagged in advance. This may indicate limited "
        "signal data was available at the time of disbursal."
    )


# ── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/backtest/analyze")
@limiter.limit("10/hour", key_func=user_key)
async def backtest_analyze(
    request: Request,
    body: BacktestRequest,
    user: User = Depends(require_manager_or_above),
):
    from main import db_pool

    if not body.loans:
        raise HTTPException(400, "At least 1 loan required")
    if len(body.loans) > 200:
        raise HTTPException(400, "Maximum 200 loans per run")

    # Validate required fields per row; convert invalid rows to error placeholders
    valid_loans = []
    for loan in body.loans:
        if not loan.business_name or not loan.disbursal_date or loan.loan_amount is None:
            valid_loans.append(None)  # placeholder for error row
        else:
            valid_loans.append(loan)

    dm = DEMO_MODE
    results = []

    # Score in batches of 20 using asyncio.gather
    batch_size = 20
    for i in range(0, len(valid_loans), batch_size):
        batch = valid_loans[i:i + batch_size]
        tasks = [
            _invalid_row_result() if loan is None else _score_loan_async(loan, dm)
            for loan in batch
        ]
        batch_results = await asyncio.gather(*tasks, return_exceptions=False)
        results.extend(batch_results)

    # Evaluation layer
    valid_results = [r for r in results if not r["error"]]
    has_outcomes = any(r["actual_outcome"] is not None for r in valid_results)

    true_positives = false_positives = missed_risks = total_defaults = None

    if has_outcomes:
        true_positives  = sum(1 for r in valid_results if r["flag"] == "correct_flag")
        false_positives = sum(1 for r in valid_results if r["flag"] == "false_positive")
        missed_risks    = sum(1 for r in valid_results if r["flag"] == "missed")
        total_defaults  = sum(1 for r in valid_results if r["actual_outcome"] == "Defaulted")

    high_risk = sum(1 for r in valid_results if r["risk_label"] == "HIGH RISK")

    key_insight = _build_insight(has_outcomes, true_positives or 0, missed_risks or 0, total_defaults or 0)

    summary = {
        "total_analyzed":  len(results),
        "high_risk_count": high_risk,
        "has_outcomes":    has_outcomes,
        "true_positives":  true_positives,
        "missed_risks":    missed_risks,
        "false_positives": false_positives,
        "total_defaults":  total_defaults,
        "key_insight":     key_insight,
    }

    disclaimer = (
        "Results are based on available data and rule-based models. "
        "Predictive performance improves with richer historical signal data."
    )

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
                    INSERT INTO backtest_results
                      (user_id, nbfc_id, loan_count, has_outcomes,
                       input_snapshot, results, summary, demo_mode)
                    VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8)
                    RETURNING id
                    """,
                    uid,
                    user.nbfc_id,
                    len(body.loans),
                    has_outcomes,
                    json.dumps(body.model_dump()),
                    json.dumps(results),
                    json.dumps(summary),
                    dm,
                )
                run_id = str(row_id)
    except Exception as exc:
        logger.error("backtest_results insert failed: %s", exc)

    return {
        "run_id":      run_id,
        "results":     results,
        "summary":     summary,
        "disclaimer":  disclaimer,
        "demo_mode":   dm,
        "run_at":      datetime.now(timezone.utc).isoformat(),
    }


@router.get("/backtest/history")
async def backtest_history(user: User = Depends(require_manager_or_above)):
    from main import db_pool

    if db_pool is None:
        return {"runs": []}

    try:
        uid = _uuid.UUID(user.id)
    except (ValueError, AttributeError):
        return {"runs": []}

    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT id, run_at, loan_count, has_outcomes, summary, demo_mode
            FROM backtest_results
            WHERE user_id = $1
            ORDER BY run_at DESC
            LIMIT 20
            """,
            uid,
        )

    runs = []
    for r in rows:
        s = r["summary"] if isinstance(r["summary"], dict) else json.loads(r["summary"] or "{}")
        runs.append({
            "run_id":         str(r["id"]),
            "run_at":         r["run_at"].isoformat(),
            "loan_count":     r["loan_count"],
            "high_risk_count":s.get("high_risk_count", 0),
            "has_outcomes":   r["has_outcomes"],
            "true_positives": s.get("true_positives"),
            "demo_mode":      r["demo_mode"],
        })

    return {"runs": runs}


@router.get("/backtest/history/{run_id}")
async def backtest_history_run(run_id: str, user: User = Depends(require_manager_or_above)):
    from main import db_pool

    if db_pool is None:
        raise HTTPException(404, "Run not found")

    try:
        rid = _uuid.UUID(run_id)
    except (ValueError, AttributeError):
        raise HTTPException(404, "Run not found")

    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT * FROM backtest_results WHERE id = $1", rid
        )

    if not row:
        raise HTTPException(404, "Run not found")
    if str(row["user_id"]) != user.id:
        raise HTTPException(403, "Forbidden")

    def _parse(v):
        return v if isinstance(v, (dict, list)) else json.loads(v or "null")

    return {
        "run_id":      str(row["id"]),
        "run_at":      row["run_at"].isoformat(),
        "loan_count":  row["loan_count"],
        "has_outcomes":row["has_outcomes"],
        "results":     _parse(row["results"]),
        "summary":     _parse(row["summary"]),
        "disclaimer":  (
            "Results are based on available data and rule-based models. "
            "Predictive performance improves with richer historical signal data."
        ),
        "demo_mode":   row["demo_mode"],
    }
