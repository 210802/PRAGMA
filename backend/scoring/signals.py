"""PRAGMA Signal Engine
Computes normalized, named signals from raw business data.
Same input always produces same output — no randomness.
"""

import logging
import math
from statistics import stdev, mean

logger = logging.getLogger("pragma.signals")


def compute_sales_change(revenue_series: list) -> dict:
    """Month-over-month and rolling 3-month revenue change."""
    if len(revenue_series) < 2:
        return None

    prev = revenue_series[-2]
    curr = revenue_series[-1]
    mom_change_pct = ((curr - prev) / max(abs(prev), 1)) * 100

    if len(revenue_series) >= 4:
        changes = []
        for i in range(-3, 0):
            p = revenue_series[i - 1]
            c = revenue_series[i]
            if p != 0:
                changes.append(((c - p) / abs(p)) * 100)
            else:
                changes.append(0.0)
        rolling_3m_change_pct = sum(changes) / len(changes)
    else:
        rolling_3m_change_pct = mom_change_pct

    if rolling_3m_change_pct > 5:
        trend = "improving"
    elif rolling_3m_change_pct < -5:
        trend = "declining"
    else:
        trend = "stable"

    return {
        "mom_change_pct": round(mom_change_pct, 2),
        "rolling_3m_change_pct": round(rolling_3m_change_pct, 2),
        "trend": trend,
    }


def compute_cashflow_volatility(revenue_series: list) -> dict:
    """Coefficient of variation (std / mean) of revenue series."""
    if len(revenue_series) < 2:
        return None

    mean_rev = mean(revenue_series)
    std_dev = stdev(revenue_series)

    if mean_rev == 0:
        volatility_score = 1.0
    else:
        volatility_score = min(1.0, std_dev / abs(mean_rev))

    if volatility_score < 0.2:
        label = "low"
    elif volatility_score > 0.5:
        label = "high"
    else:
        label = "moderate"

    return {
        "volatility_score": round(volatility_score, 4),
        "std_dev": round(std_dev, 2),
        "mean_revenue": round(mean_rev, 2),
        "label": label,
    }


def compute_filing_consistency(filing_history: list) -> dict:
    """Filing compliance from list of {period, status} dicts."""
    if not filing_history:
        return None

    total = len(filing_history)
    on_time = sum(1 for f in filing_history if f.get("status") == "Filed")
    late = sum(1 for f in filing_history if f.get("status") == "Late Filed")
    missed = sum(1 for f in filing_history if f.get("status") == "Not Filed")

    on_time_rate = on_time / total
    late_rate = late / total
    missed_rate = missed / total

    consistency_score = max(0.0, min(1.0, on_time_rate - (0.5 * late_rate)))

    if consistency_score > 0.8:
        label = "good"
    elif consistency_score < 0.5:
        label = "poor"
    else:
        label = "moderate"

    return {
        "on_time_rate": round(on_time_rate, 4),
        "late_rate": round(late_rate, 4),
        "missed_rate": round(missed_rate, 4),
        "consistency_score": round(consistency_score, 4),
        "label": label,
        "total_filing_periods": total,
    }


def compute_payment_behavior(payment_delays: list) -> dict:
    """Payment discipline from list of per-event delay days."""
    if not payment_delays:
        return None

    avg_delay = sum(payment_delays) / len(payment_delays)
    max_delay = max(payment_delays)
    chronic_delay = avg_delay > 15
    delay_score = max(0.0, 1 - avg_delay / 60)

    return {
        "avg_delay_days": round(avg_delay, 2),
        "max_delay_days": int(max_delay),
        "chronic_delay": chronic_delay,
        "delay_score": round(delay_score, 4),
    }


def compute_all_signals(business_data: dict) -> dict:
    """
    Orchestrator. Accepts business_data with keys: revenue_series,
    filing_history, payment_delays.
    Returns flat signal dict with data_completeness key.
    """
    result = {}
    computed = 0
    total_expected = 4

    revenue_series = business_data.get("revenue_series") or []
    filing_history = business_data.get("filing_history") or []
    payment_delays = business_data.get("payment_delays") or []

    # Sales change
    if len(revenue_series) >= 2:
        logger.info("Computing sales change signals")
        sales = compute_sales_change(revenue_series)
        result.update(sales)
        computed += 1
    else:
        logger.info("Skipping sales change — insufficient data")
        result["mom_change_pct"] = None
        result["rolling_3m_change_pct"] = None
        result["trend"] = None
        result["sales_change_reason"] = "data_unavailable"

    # Cashflow volatility
    if len(revenue_series) >= 2:
        logger.info("Computing cashflow volatility")
        vol = compute_cashflow_volatility(revenue_series)
        result.update(vol)
        computed += 1
    else:
        logger.info("Skipping cashflow volatility — insufficient data")
        result["volatility_score"] = None
        result["std_dev"] = None
        result["mean_revenue"] = None
        result["volatility_reason"] = "data_unavailable"

    # Filing consistency
    if filing_history:
        logger.info("Computing filing consistency")
        filing = compute_filing_consistency(filing_history)
        result.update(filing)
        computed += 1
    else:
        logger.info("Skipping filing consistency — no data")
        result["on_time_rate"] = None
        result["late_rate"] = None
        result["missed_rate"] = None
        result["consistency_score"] = None
        result["total_filing_periods"] = None
        result["filing_reason"] = "data_unavailable"

    # Payment behavior
    if payment_delays:
        logger.info("Computing payment behavior")
        payment = compute_payment_behavior(payment_delays)
        result.update(payment)
        computed += 1
    else:
        logger.info("Skipping payment behavior — no data")
        result["avg_delay_days"] = None
        result["max_delay_days"] = None
        result["chronic_delay"] = None
        result["delay_score"] = None
        result["payment_reason"] = "data_unavailable"

    result["data_completeness"] = round(computed / total_expected, 4)
    return result
