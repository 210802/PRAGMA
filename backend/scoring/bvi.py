"""PRAGMA BVI Scoring Engine
Layer 1: Rule-based sub-scores (always runs).
Layer 2: Logistic regression calibration (runs when trained).
Public interface: compute_bvi(signals, anomalies, sector, state, revenue_series)
"""

import math
import logging
import random

logger = logging.getLogger("pragma.bvi")

# ── External risk tables ───────────────────────────────────────────────────

SECTOR_RISK = {
    "manufacturing": 65, "retail": 70, "services": 75,
    "logistics": 60, "agriculture": 55, "textiles": 58,
    "construction": 52, "hospitality": 50,
}

# Scores represent MSME credit environment quality (0–100, higher = better lending
# environment) based on GST compliance rates, MSME density, credit penetration, and
# infrastructure quality. States not listed fall back to 60. See docs/state_risk_methodology.md.
STATE_RISK = {
    # Major industrial states
    "MH": 72,  # Maharashtra — largest MSME economy
    "GJ": 70,  # Gujarat — strong SME exports
    "KA": 71,  # Karnataka — services + manufacturing
    "TN": 70,  # Tamil Nadu — diversified industrial base
    "DL": 69,  # Delhi — high density, mixed risk
    "AP": 65,  # Andhra Pradesh — growing, post-bifurcation recovery
    "TG": 67,  # Telangana — fast growth, Hyderabad anchor
    "HR": 66,  # Haryana — auto/manufacturing corridor
    "UP": 60,  # Uttar Pradesh — large but fragmented MSME base
    "WB": 62,  # West Bengal — moderate compliance, dense clusters
    "RJ": 58,  # Rajasthan — textile/handicraft, seasonal stress
    "MP": 56,  # Madhya Pradesh — improving but below average
    "PB": 65,  # Punjab — agro + manufacturing, good compliance
    "BR": 45,  # Bihar — low credit penetration, high risk
    "OR": 54,  # Odisha — mining-dependent, improving
    "KL": 68,  # Kerala — high literacy, remittance-supported
    "AS": 50,  # Assam — tea/agro, infrastructure gaps
    "JH": 48,  # Jharkhand — mining, low MSME density
    "CT": 52,  # Chhattisgarh — resource-rich but underdeveloped
    "UK": 58,  # Uttarakhand — tourism + pharma clusters
    "HP": 57,  # Himachal Pradesh — horticulture, stable
    "JK": 50,  # Jammu & Kashmir — recovering post-2019
    "GA": 66,  # Goa — tourism-driven, small base
    "MN": 45,  # Manipur — limited MSME data, high uncertainty
    "ML": 44,  # Meghalaya — subsistence economy
    "MZ": 43,  # Mizoram — minimal industrial base
    "NL": 44,  # Nagaland — minimal industrial base
    "TR": 46,  # Tripura — agro, improving connectivity
    "SK": 50,  # Sikkim — tourism, small base
    "AR": 43,  # Arunachal Pradesh — minimal data
    # Union Territories
    "LA": 45,  # Ladakh — nascent economy
    "CH": 68,  # Chandigarh — high compliance, urban
    "PY": 62,  # Puducherry — manufacturing enclave
    "DN": 60,  # Dadra & Nagar Haveli and Daman & Diu — industrial
    "AN": 52,  # Andaman & Nicobar — tourism, isolated
    "LD": 48,  # Lakshadweep — minimal commercial activity
}

_BVI_WEIGHTS = {
    "financial_discipline": 0.30,
    "revenue_stability":    0.25,
    "leverage_stress":      0.20,
    "behavioral_signals":   0.15,
    "external_risk":        0.10,
}


# ── Layer 1: rule-based sub-scores ────────────────────────────────────────

def financial_discipline(signals: dict) -> dict:
    """Filing consistency + payment discipline → 0-100."""
    cs = signals.get("consistency_score")
    ds = signals.get("delay_score")

    if cs is None and ds is None:
        return {"score": 50.0, "reason": "Insufficient data for financial discipline score"}

    cs = cs if cs is not None else 0.5
    ds = ds if ds is not None else 0.5
    score = (cs * 0.6 + ds * 0.4) * 100

    late_count = round((signals.get("late_rate") or 0) * (signals.get("total_filing_periods") or 6))
    avg_delay = signals.get("avg_delay_days") or 0

    if late_count > 0 and avg_delay > 0:
        reason = f"{late_count} late filing(s); average payment delay {avg_delay:.0f} days"
    elif late_count > 0:
        reason = f"{late_count} late filing(s) in last {signals.get('total_filing_periods', 6)} periods"
    elif avg_delay > 0:
        reason = f"Average payment delay of {avg_delay:.0f} days"
    else:
        reason = "Filings current and payments on time"

    return {"score": round(score, 2), "reason": reason}


def revenue_stability(signals: dict) -> dict:
    """Inverted volatility + trend momentum → 0-100."""
    vol = signals.get("volatility_score")
    rolling = signals.get("rolling_3m_change_pct")
    trend = signals.get("trend") or "stable"

    if vol is None and rolling is None:
        return {"score": 50.0, "reason": "Insufficient revenue data for stability assessment"}

    vol = vol if vol is not None else 0.5
    rolling = rolling if rolling is not None else 0.0

    stability_component = 1 - vol
    momentum_component = max(0.0, min(1.0, rolling / 20 + 0.5))
    score = (stability_component * 0.5 + momentum_component * 0.5) * 100

    if vol > 0.5 and trend == "declining":
        reason = "High revenue volatility with declining trend"
    elif vol > 0.5:
        reason = f"High revenue volatility (CV {vol:.2f}) — unpredictable cashflow"
    elif trend == "declining":
        reason = f"Revenue trending down: {rolling:.1f}% rolling change"
    elif trend == "improving":
        reason = f"Revenue growing steadily: +{rolling:.1f}% rolling change"
    else:
        reason = "Revenue relatively stable with low volatility"

    return {"score": round(score, 2), "reason": reason}


def leverage_stress(signals: dict) -> dict:
    """Payment delay as cash-stress proxy → 0-100. Phase 2 enriches with debt data."""
    ds = signals.get("delay_score")
    avg_delay = signals.get("avg_delay_days")

    if ds is None:
        return {"score": 50.0, "reason": "Payment data unavailable — stress proxy not computed"}

    score = ds * 100

    if avg_delay is not None and avg_delay > 30:
        reason = f"Average payment delay of {avg_delay:.0f} days indicates cash stress"
    elif avg_delay is not None and avg_delay > 15:
        reason = f"Average payment delay of {avg_delay:.0f} days — moderate stress signal"
    elif avg_delay is not None:
        reason = f"Payments typically settled within {avg_delay:.0f} days"
    else:
        reason = "Leverage stress based on payment proxy"

    return {"score": round(score, 2), "reason": reason}


def behavioral_signals(anomalies: list) -> dict:
    """Score starts at 100, deducted per anomaly severity."""
    score = 100.0
    deductions = {"high": 20, "medium": 10, "low": 5}

    for a in anomalies:
        score -= deductions.get(a.get("severity", "low"), 5)

    score = max(0.0, score)

    if not anomalies:
        reason = "No behavioural anomalies detected"
    else:
        top = anomalies[:2]
        parts = [a["reason"].split(" — ")[0] for a in top]
        reason = "; ".join(parts)

    return {"score": round(score, 2), "reason": reason}


def external_risk(sector: str, state: str) -> dict:
    """Sector + state risk tables → 0-100."""
    sector_score = SECTOR_RISK.get((sector or "").lower(), 60)
    state_score = STATE_RISK.get((state or "").upper(), 60)
    score = sector_score * 0.6 + state_score * 0.4

    reason = (
        f"{sector.title() if sector else 'Unknown'} sector in "
        f"{state.upper() if state else 'unknown state'} — "
        f"{'low' if score < 55 else 'moderate' if score < 65 else 'manageable'} external risk"
    )

    return {"score": round(score, 2), "reason": reason}


# ── Trajectory classification ──────────────────────────────────────────────

def _classify_trajectory(bvi: float, trend: str) -> str:
    if bvi >= 70 and trend == "improving":
        return "SCALING"
    if bvi >= 55 and trend in ("stable", "improving"):
        return "GROWING"
    if bvi >= 40:
        return "STABLE"
    if bvi >= 25:
        return "DETERIORATING"
    return "DISTRESSED"


# ── Layer 2: logistic regression calibration ──────────────────────────────

class LogisticBVIAdjuster:
    """
    Trains on synthetic data once at startup and applies a small calibration
    adjustment to the rule-based BVI. Does NOT replace the rule-based layer.
    """

    def __init__(self):
        self._model = None
        self._trained = False

    def train(self):
        try:
            from sklearn.linear_model import LogisticRegression
            import numpy as np

            rng = random.Random(42)

            features = []
            labels = []

            for i in range(200):
                seed = f"SYN{i:03d}"
                r = random.Random(seed)

                fd = r.uniform(10, 100)
                rs = r.uniform(10, 100)
                ls = r.uniform(10, 100)
                bs = r.uniform(0, 100)
                er = r.uniform(40, 80)

                bvi = (
                    fd * _BVI_WEIGHTS["financial_discipline"]
                    + rs * _BVI_WEIGHTS["revenue_stability"]
                    + ls * _BVI_WEIGHTS["leverage_stress"]
                    + bs * _BVI_WEIGHTS["behavioral_signals"]
                    + er * _BVI_WEIGHTS["external_risk"]
                )

                features.append([fd, rs, ls, bs, er])
                labels.append(1 if bvi < 40 else 0)

            X = np.array(features)
            y = np.array(labels)

            model = LogisticRegression(max_iter=500, random_state=42)
            model.fit(X, y)
            self._model = model
            self._trained = True
            logger.info("BVI ML adjuster trained on synthetic data — ready")

        except Exception as e:
            logger.warning(f"ML adjuster training failed ({e}) — rule-based fallback active")
            self._trained = False

    def adjust(self, rule_based_bvi: float, sub_scores: dict) -> float:
        """Blend rule-based BVI (80%) with ML calibration (20%)."""
        if not self._trained or self._model is None:
            logger.debug("ML adjuster not trained — returning rule-based BVI")
            return rule_based_bvi

        try:
            import numpy as np
            features = [[
                sub_scores.get("financial_discipline", {}).get("score", 50),
                sub_scores.get("revenue_stability", {}).get("score", 50),
                sub_scores.get("leverage_stress", {}).get("score", 50),
                sub_scores.get("behavioral_signals", {}).get("score", 50),
                sub_scores.get("external_risk", {}).get("score", 60),
            ]]
            # probability of NOT defaulting (class 0)
            proba = self._model.predict_proba(np.array(features))[0]
            p_no_default = proba[0]
            ml_signal = p_no_default

            adjusted = 0.80 * rule_based_bvi + 0.20 * ml_signal * 100
            adjusted = round(max(0.0, min(100.0, adjusted)), 2)
            logger.info(
                "ML adjustment applied: rule=%.1f ml_signal=%.3f adjusted=%.1f",
                rule_based_bvi, ml_signal, adjusted,
            )
            return adjusted

        except Exception as e:
            logger.warning(f"ML adjustment failed ({e}) — returning rule-based BVI")
            return rule_based_bvi

    @property
    def is_trained(self) -> bool:
        return self._trained


# ── Public compute function ────────────────────────────────────────────────

_adjuster: LogisticBVIAdjuster = LogisticBVIAdjuster()


def get_adjuster() -> LogisticBVIAdjuster:
    return _adjuster


def compute_bvi(
    signals: dict,
    anomalies: list,
    sector: str,
    state: str,
    revenue_series: list = None,
    data_source: str = "live",
    _live_gst_compliance: float | None = None,
) -> dict:
    """
    Run both scoring layers and return the full BVI output dict.
    This is the public contract — do not change the return shape.

    _live_gst_compliance: if a real GST compliance score (0-100) is available
    from signal_readings, pass it here to override the filing-consistency proxy.
    When provided, data_source is upgraded to "live" (or "partial" if other signals
    are still simulated).
    """
    revenue_series = revenue_series or []

    # Optionally override the filing-consistency component with a live GST signal
    if _live_gst_compliance is not None:
        # Inject as consistency_score (normalised to 0-1) so financial_discipline
        # uses the real value; keep delay_score from signals unchanged.
        signals = dict(signals)
        signals["consistency_score"] = _live_gst_compliance / 100.0
        if data_source == "simulated":
            data_source = "partial"
        else:
            data_source = "live"

    # Layer 1: rule-based sub-scores
    fd = financial_discipline(signals)
    rs = revenue_stability(signals)
    ls = leverage_stress(signals)
    bs = behavioral_signals(anomalies)
    er = external_risk(sector, state)

    sub_scores = {
        "financial_discipline": fd,
        "revenue_stability":    rs,
        "leverage_stress":      ls,
        "behavioral_signals":   bs,
        "external_risk":        er,
    }

    bvi_rule_based = round(
        fd["score"] * _BVI_WEIGHTS["financial_discipline"]
        + rs["score"] * _BVI_WEIGHTS["revenue_stability"]
        + ls["score"] * _BVI_WEIGHTS["leverage_stress"]
        + bs["score"] * _BVI_WEIGHTS["behavioral_signals"]
        + er["score"] * _BVI_WEIGHTS["external_risk"],
        2,
    )

    # Layer 2: ML calibration
    bvi_adjusted = _adjuster.adjust(bvi_rule_based, sub_scores)
    ml_adjusted = _adjuster.is_trained

    trend = signals.get("trend") or "stable"
    trajectory = _classify_trajectory(bvi_adjusted, trend)
    fdp = round(math.exp(-3.5 * bvi_adjusted / 100), 4)

    return {
        "bvi": round(bvi_adjusted, 2),
        "bvi_rule_based": bvi_rule_based,
        "fdp": fdp,
        "trajectory": trajectory,
        "sub_scores": sub_scores,
        "anomalies": anomalies,
        "ml_adjusted": ml_adjusted,
        "data_source": data_source,
    }
