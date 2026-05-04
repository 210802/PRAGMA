"""
PRAGMA BVI + FDP Scoring Engine
Computes Business Vitality Index (0-100), Forward Default Probability (0-1),
and Trajectory classification from a signal bundle.
"""

import math
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class SignalBundle:
    business_id: str
    # 12-week time series (index 0 = oldest, -1 = most recent)
    gst_revenues: list[float] = field(default_factory=list)
    epfo_counts: list[int] = field(default_factory=list)
    sentiment_scores: list[float] = field(default_factory=list)  # 0.0–1.0
    payment_days: list[float] = field(default_factory=list)      # supplier DPO
    gst_filed: list[bool] = field(default_factory=list)
    review_counts: list[int] = field(default_factory=list)
    competitor_count: int = 0
    prev_bvi: Optional[float] = None
    prev_trajectory: Optional[str] = None


def _financial_discipline(bundle: SignalBundle) -> float:
    """GST filing compliance → max 20 pts."""
    if not bundle.gst_filed:
        return 15.0
    rate = sum(1 for f in bundle.gst_filed if f) / len(bundle.gst_filed)
    return round(rate * 20, 1)


def _revenue_momentum(bundle: SignalBundle) -> float:
    """Revenue trend → max 25 pts. 0% growth → 12.5, ±50% → 0 or 25."""
    revs = bundle.gst_revenues
    if len(revs) < 4:
        return 12.5
    recent_avg = sum(revs[-4:]) / 4
    older_avg = sum(revs[:4]) / max(len(revs[:4]), 1)
    if older_avg <= 0:
        return 12.5
    growth = (recent_avg - older_avg) / older_avg  # fraction
    score = 12.5 + growth * 25
    return round(max(0.0, min(25.0, score)), 1)


def _customer_equity(bundle: SignalBundle) -> float:
    """Sentiment (0–1) → max 20 pts."""
    if not bundle.sentiment_scores:
        return 14.0
    avg = sum(bundle.sentiment_scores) / len(bundle.sentiment_scores)
    return round(avg * 20, 1)


def _operational_stability(bundle: SignalBundle) -> float:
    """Supplier payment days → max 20 pts. 0d → 20, 90d → 0."""
    if not bundle.payment_days:
        return 15.0
    avg = sum(bundle.payment_days) / len(bundle.payment_days)
    score = max(0.0, 20.0 - (avg / 90.0) * 20.0)
    return round(score, 1)


def _market_position(bundle: SignalBundle, competitor_count: int) -> float:
    """EPFO headcount trend + competitor penalty → max 15 pts."""
    if not bundle.epfo_counts:
        base = 10.0
    elif len(bundle.epfo_counts) >= 2:
        delta = bundle.epfo_counts[-1] - bundle.epfo_counts[0]
        if delta > 0:
            base = 13.0
        elif delta == 0:
            base = 10.0
        else:
            base = max(0.0, 10.0 + delta * 0.5)
    else:
        base = 10.0
    score = max(0.0, base - competitor_count * 0.5)
    return round(min(15.0, score), 1)


def _compute_fdp(bvi: int) -> float:
    """Exponential decay: high BVI → low default probability."""
    normalized = bvi / 100.0
    fdp = math.exp(-3.5 * normalized) * 0.95
    return round(max(0.01, min(0.99, fdp)), 3)


def _classify_trajectory(bvi: int, prev_bvi: float, fdp: float) -> str:
    if prev_bvi <= 0:
        prev_bvi = bvi
    delta_pct = (bvi - prev_bvi) / max(prev_bvi, 1) * 100

    # Hard overrides first
    if bvi < 35 or fdp > 0.70:
        return "DISTRESSED"
    if bvi < 50 and delta_pct < -10:
        return "DETERIORATING"

    if delta_pct > 40:
        return "SCALING"
    if delta_pct > 10:
        return "GROWING"
    if delta_pct >= -10:
        return "STABLE"
    if delta_pct >= -30:
        return "DETERIORATING"
    return "DISTRESSED"


def run_scoring_engine(bundle: SignalBundle) -> dict:
    """
    Main entry point. Returns a dict matching the BUSINESSES JSON shape
    used by the frontend, plus a 'scored_at' ISO timestamp.
    """
    fd = _financial_discipline(bundle)
    rm = _revenue_momentum(bundle)
    ce = _customer_equity(bundle)
    os_score = _operational_stability(bundle)
    mp = _market_position(bundle, bundle.competitor_count)

    bvi = max(0, min(100, round(fd + rm + ce + os_score + mp)))
    fdp = _compute_fdp(bvi)
    prev_bvi = bundle.prev_bvi if bundle.prev_bvi is not None else bvi
    trajectory = _classify_trajectory(bvi, prev_bvi, fdp)

    return {
        "business_id": bundle.business_id,
        "bvi": bvi,
        "prevBvi": round(prev_bvi),
        "fdp": fdp,
        "trajectory": trajectory,
        "prevTrajectory": bundle.prev_trajectory or trajectory,
        "sub": {
            "fd": fd,
            "rm": rm,
            "ce": ce,
            "os": os_score,
            "mp": mp,
        },
    }
