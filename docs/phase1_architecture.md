# PRAGMA Phase 1 — Architecture Reference

## Overview

Phase 1 establishes the scoring bedrock: a deterministic signal engine, a rule-based BVI scoring layer, a logistic regression calibration layer, an anomaly detector, an action engine, a 15-business simulation engine, and a unified insight API with demo mode.

---

## File Map

```
backend/
  scoring/
    signals.py       ← Part 1: raw data → named, normalised signals
    anomalies.py     ← Part 2: rule-based anomaly detectors
    bvi.py           ← Part 3: BVI rule engine + LogisticBVIAdjuster
    actions.py       ← Part 4: anomaly/BVI → prioritised NBFC actions
    rules.py         ← existing: legacy sub-score engine (GST/EPFO/sentiment)
  services/
    simulation.py    ← Part 5: deterministic MSME profile generator
  main.py            ← Part 6: FastAPI + DEMO_MODE + all endpoints

frontend/
  screens/
    dashboard.jsx    ← Parts 7 & 8: 4 intelligence panels + chart
```

---

## Part 1 — Signal Engine (`scoring/signals.py`)

Four pure functions, no side effects:

| Function | Input | Output keys |
|---|---|---|
| `compute_sales_change` | `revenue_series: list[float]` | `mom_change_pct`, `rolling_3m_change_pct`, `trend` |
| `compute_cashflow_volatility` | `revenue_series` | `volatility_score`, `std_dev`, `mean_revenue`, `label` |
| `compute_filing_consistency` | `filing_history: list[{period, status}]` | `on_time_rate`, `late_rate`, `missed_rate`, `consistency_score`, `label`, `total_filing_periods` |
| `compute_payment_behavior` | `payment_delays: list[int]` | `avg_delay_days`, `max_delay_days`, `chronic_delay`, `delay_score` |
| `compute_all_signals` | `business_data: dict` | all of the above + `data_completeness` |

**Trend rules:** improving > +5% rolling, declining < -5%, else stable.  
**Volatility label:** low < 0.2, high > 0.5, else moderate.  
**Filing label:** good > 0.8, poor < 0.5, else moderate.  
**delay_score:** `max(0, 1 − avg_delay / 60)`.

Missing inputs produce `None` values with a `*_reason: "data_unavailable"` sibling key. `data_completeness` = computed signals / 4.

---

## Part 2 — Anomaly Engine (`scoring/anomalies.py`)

### Thresholds (module constants)

```python
SUDDEN_DROP_THRESHOLD    = 0.30   # 30% MoM drop
SUSTAINED_DECLINE_PERIODS = 3     # consecutive declining months
VOLATILITY_SPIKE_THRESHOLD = 0.50 # coefficient of variation
FILING_MISS_THRESHOLD    = 2      # missed filings in 6 periods
```

### Anomaly shape

```json
{ "type": "snake_case", "severity": "low|medium|high",
  "confidence": 0.0–1.0, "reason": "plain English" }
```

### Detectors

| Detector | Signal used | Severity logic |
|---|---|---|
| `detect_sudden_drop` | `mom_change_pct` | high if >50% drop, medium if 30–50% |
| `detect_sustained_decline` | `revenue_series` | high if all 3 declining, medium if 2 of 3 |
| `detect_volatility_spike` | `volatility_score` | high if >0.7, medium if 0.5–0.7 |
| `detect_filing_gaps` | `missed_rate` | high if ≥3 missed, medium if 2 |
| `detect_missing_data` | `data_completeness` | always low |

`run_all_detectors` returns non-None anomalies sorted high → medium → low.

---

## Part 3 — BVI Engine (`scoring/bvi.py`)

### Layer 1: Rule-based sub-scores (0–100 each)

| Sub-score | Formula |
|---|---|
| `financial_discipline` | `(consistency_score × 0.6 + delay_score × 0.4) × 100` |
| `revenue_stability` | `((1−volatility) × 0.5 + clamp(rolling/20+0.5, 0,1) × 0.5) × 100` |
| `leverage_stress` | `delay_score × 100` |
| `behavioral_signals` | `100 − 20×high − 10×medium − 5×low anomalies` |
| `external_risk` | `SECTOR_RISK×0.6 + STATE_RISK×0.4` |

### BVI formula

```
BVI = fd×0.30 + rs×0.25 + ls×0.20 + bs×0.15 + er×0.10
```

### Layer 2: LogisticBVIAdjuster

- Trains on 200 synthetic businesses at startup (seeded: `Random("SYN000")…`).
- Label = 1 if rule-based BVI < 40 (default proxy).
- `adjust()` blends: `0.80 × rule_based + 0.20 × p_no_default × 100`.
- Silently falls back to rule-based if untrained or on error.

### Trajectory rules

| Condition | Trajectory |
|---|---|
| BVI ≥ 70 and trend improving | SCALING |
| BVI ≥ 55 and trend stable/improving | GROWING |
| BVI ≥ 40 | STABLE |
| BVI ≥ 25 | DETERIORATING |
| BVI < 25 | DISTRESSED |

### FDP formula

```
FDP = exp(−3.5 × BVI / 100)
```

---

## Part 4 — Action Engine (`scoring/actions.py`)

`generate_actions(bvi_output, anomalies)` returns ≤5 actions sorted by priority (urgent → high → medium → low), deduplicated by action text.

Actions come from two sources:
1. **ANOMALY_ACTION_MAP** — one action per anomaly type
2. **BVI_ACTIONS** — one action from the BVI band the score falls in

---

## Part 5 — Simulation Engine (`services/simulation.py`)

15 hardcoded personas (BIZ001–BIZ015) covering all 8 profile types. Each persona has a fixed `base_revenue`, `sector`, `state`, and `profile_type`.

All generation uses `random.Random(business_id)` — a per-call RNG instance that never touches global state.

| Profile | Revenue | Filings | Delays |
|---|---|---|---|
| scaling | +5–8% MoM ±2% | all on time | 0–5 days |
| growing | +2–4% MoM ±3% | 1 late | 5–10 days |
| stable | flat ±3% | 1 missed | 8–15 days |
| seasonal | sine wave (peaks month 3, 9) | 2 late | 5–20 days |
| stressed | −3–6% MoM | 2 late + 1 missed | 20–40 days |
| deteriorating | −8–12% MoM | 4 missed | 35–55 days |
| overleveraged | flat/−2% | 1 late | 45–60 days |
| distressed | −15–25% MoM | 5 missed | 60–90 days |

Unknown business IDs get a generic stable profile seeded by `md5(business_id)`.

---

## Part 6 — Unified Insight API (`main.py`)

### Env vars

| Var | Default | Purpose |
|---|---|---|
| `DEMO_MODE` | `true` | Use simulation engine instead of DB |

### Startup

`LogisticBVIAdjuster.train()` is called inside the FastAPI `lifespan` event. Failure is non-fatal — rule-based scoring continues.

### Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/insight` | Full pipeline for any input |
| `GET` | `/api/demo/businesses` | All 15 personas with BVI pre-computed |
| `GET` | `/api/demo/business/{id}` | Single persona + full insight |
| `GET` | `/api/demo/business/{id}/history` | 12-week BVI history with anomaly markers |
| `GET` | `/api/config` | `{demo_mode: bool}` for frontend |

### `/api/insight` request

```json
{
  "business_id": "BIZ002",
  "revenue_series": [],
  "filing_history": [],
  "payment_delays": [],
  "sector": "textiles",
  "state": "GJ"
}
```

### `/api/insight` response (contract — do not change shape in later phases)

```json
{
  "business_id": "BIZ002",
  "signals": {},
  "anomalies": [],
  "score": {
    "bvi": 38.4,
    "bvi_rule_based": 37.1,
    "fdp": 0.2647,
    "trajectory": "DETERIORATING",
    "sub_scores": {},
    "ml_adjusted": true
  },
  "actions": [],
  "confidence": 1.0,
  "data_source": "simulated",
  "demo_mode": true
}
```

---

## Parts 7 & 8 — Dashboard Intelligence Panels

Four new panels appear in `BusinessDetail` when `insightData` is loaded:

| Panel | Source | Component |
|---|---|---|
| Why This Borrower Is Risky | `score.sub_scores` where score < 60 | `RiskFactorsPanel` |
| What Changed This Week | current BVI vs `prevBvi` | `WhatChangedPanel` |
| Recommended Actions | `actions[]` grouped by owner | `RecommendedActionsPanel` |
| Confidence Level | `confidence` + `data_source` | `ConfidencePanel` |

`AnomalySparkline` replaces the previous `EventSparkline` for demo mode, rendering red dots at weeks where anomalies were detected. Anomaly markers come from `/api/demo/business/{id}/history`.

`DashTopbar` shows an amber "● Demo Mode" button when `DEMO_MODE=true`. Clicking it shows a tooltip explaining env-controlled mode switching.

---

## Determinism Guarantee

All randomness in `simulation.py` flows through `random.Random(seed)` instances — never the global `random` module directly. The seed is always the `business_id` string (or an `md5` hash of it for unknown IDs). The same `business_id` always produces identical output across processes and restarts.

The BVI computation itself has zero randomness: signals and scoring are pure deterministic functions.

---

## Phase 2 Integration Points

- `leverage_stress` sub-score: currently uses payment delay as a proxy. Will be enriched with actual debt-to-revenue ratios when balance sheet ingestion is available.
- `/api/insight` with `DEMO_MODE=false`: reads from `signal_readings` table in Supabase.
- `STATE_RISK` table: TG (Telangana) and other states not listed fall back to 60 — add them when regional data is available.
- GST integration: will populate `signal_readings` with `gst_revenue` and `gst_filed` rows automatically.
