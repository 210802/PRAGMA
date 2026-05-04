"""PRAGMA Anomaly Detection Engine
Rule-based detection of meaningful deviations from expected business behaviour.
No ML — pure threshold logic. All thresholds are module-level constants.
"""

import logging

logger = logging.getLogger("pragma.anomalies")

# ── Configurable thresholds ────────────────────────────────────────────────

SUDDEN_DROP_THRESHOLD = 0.30       # 30% MoM decline triggers flag
SUSTAINED_DECLINE_PERIODS = 3      # consecutive declining months to flag
VOLATILITY_SPIKE_THRESHOLD = 0.50  # coefficient of variation threshold
FILING_MISS_THRESHOLD = 2          # missed filings in 6 periods

_SEVERITY_ORDER = {"high": 0, "medium": 1, "low": 2}


# ── Detectors ──────────────────────────────────────────────────────────────

def detect_sudden_drop(signals: dict):
    """Flag if most-recent MoM revenue change is a large drop."""
    mom = signals.get("mom_change_pct")
    if mom is None:
        return None

    drop_fraction = -mom / 100  # positive = drop

    if drop_fraction < SUDDEN_DROP_THRESHOLD:
        return None

    if drop_fraction > 0.50:
        severity = "high"
    else:
        severity = "medium"

    confidence = min(1.0, 0.7 + (drop_fraction - SUDDEN_DROP_THRESHOLD) * 0.6)

    return {
        "type": "sudden_drop",
        "severity": severity,
        "confidence": round(confidence, 3),
        "reason": f"Revenue dropped {abs(mom):.1f}% month-over-month — sudden decline detected",
    }


def detect_sustained_decline(revenue_series: list):
    """Flag if the last N months are all declining."""
    n = SUSTAINED_DECLINE_PERIODS
    if len(revenue_series) < n + 1:
        return None

    tail = revenue_series[-(n + 1):]
    declining_count = sum(
        1 for i in range(1, len(tail)) if tail[i] < tail[i - 1]
    )

    if declining_count < 2:
        return None

    if declining_count >= n:
        severity = "high"
        confidence = 0.85
    else:
        severity = "medium"
        confidence = 0.60

    return {
        "type": "sustained_decline",
        "severity": severity,
        "confidence": confidence,
        "reason": (
            f"Revenue has declined in {declining_count} of the last "
            f"{n} periods — sustained downward trend"
        ),
    }


def detect_volatility_spike(signals: dict):
    """Flag if cashflow volatility is above threshold."""
    vol = signals.get("volatility_score")
    if vol is None:
        return None

    if vol <= VOLATILITY_SPIKE_THRESHOLD:
        return None

    severity = "high" if vol > 0.7 else "medium"

    return {
        "type": "volatility_spike",
        "severity": severity,
        "confidence": 0.75,
        "reason": (
            f"Revenue coefficient of variation is {vol:.2f} — "
            "cashflow is highly unpredictable"
        ),
    }


def detect_filing_gaps(signals: dict):
    """Flag if missed filing count meets or exceeds threshold."""
    missed_rate = signals.get("missed_rate")
    if missed_rate is None:
        return None

    total_periods = signals.get("total_filing_periods") or 6
    missed_count = round(missed_rate * total_periods)

    if missed_count < FILING_MISS_THRESHOLD:
        return None

    severity = "high" if missed_count >= 3 else "medium"

    return {
        "type": "filing_gaps",
        "severity": severity,
        "confidence": 1.0,
        "reason": (
            f"{missed_count} missed GST filing(s) in the last "
            f"{total_periods} periods — compliance risk"
        ),
    }


def detect_missing_data(signals: dict):
    """Flag when data completeness is low, reducing score reliability."""
    completeness = signals.get("data_completeness", 1.0)
    if completeness >= 0.5:
        return None

    return {
        "type": "missing_data",
        "severity": "low",
        "confidence": 0.5,
        "reason": "Insufficient data — score reliability reduced",
    }


def run_all_detectors(signals: dict, revenue_series: list) -> list:
    """
    Run all 5 detectors and return non-None anomalies sorted by severity.
    Logs each detection at WARNING level.
    """
    candidates = [
        detect_sudden_drop(signals),
        detect_sustained_decline(revenue_series),
        detect_volatility_spike(signals),
        detect_filing_gaps(signals),
        detect_missing_data(signals),
    ]

    anomalies = [a for a in candidates if a is not None]

    for a in anomalies:
        logger.warning(
            "Anomaly detected — type=%s severity=%s confidence=%.2f: %s",
            a["type"], a["severity"], a["confidence"], a["reason"],
        )

    anomalies.sort(key=lambda a: _SEVERITY_ORDER.get(a["severity"], 99))
    return anomalies
