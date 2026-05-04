# Phase 3 — Pilot & Backtest Sales Flows

## Overview

Phase 3 adds two demo-friendly, sales-facing flows on top of the core scoring engine:

1. **Pilot Flow** (`/pilot`) — score up to 5 prospective borrowers in real time, before disbursal
2. **Historical Backtest** (`/backtest`) — upload a loan book, get scores at time of disbursal, compare against recorded outcomes

Both flows are gated behind auth (`Depends(get_current_user)`). Backtest additionally requires `manager_or_above`.

---

## Endpoint Contracts

### POST /api/pilot/analyze

**Auth:** Bearer token required (all roles)
**Rate limit:** 20/hour per user (keyed on SHA-256 of token prefix)

Request body:
```json
{
  "borrowers": [
    {
      "business_name": "Sharma Kirana Store",
      "gstin": null,
      "monthly_revenue": 180000,
      "sector": "retail",
      "state": "UP"
    }
  ]
}
```

All fields except `business_name` are optional. Up to 5 borrowers per request.

Response:
```json
{
  "run_id": "uuid",
  "demo_mode": true,
  "results": [
    {
      "name": "Sharma Kirana Store",
      "bvi": 52.4,
      "fdp": 0.31,
      "trajectory": "STABLE",
      "risk_flags": ["GST filing gaps in last 3 months"],
      "missed_signals": ["Filing gaps indicate cash stress before bank default"],
      "recommended_action": "Approve with monthly review",
      "sub_scores": {
        "financial_discipline": 9.2,
        "revenue_momentum": 13.1,
        "customer_equity": 11.0,
        "operational_stability": 10.5,
        "market_position": 8.6
      },
      "data_source": "GSTIN simulation · revenue pattern matched",
      "error": false
    }
  ],
  "summary": {
    "total": 1,
    "high_risk": 0,
    "medium_risk": 1,
    "low_risk": 0,
    "avg_bvi": 52.4,
    "avg_fdp": 0.31
  },
  "key_insight": "1 of 1 borrowers shows medium risk — review GST compliance history before approving.",
  "comparison": {
    "nbfc_avg_bvi": 54.0,
    "nbfc_high_risk_pct": 28.0
  }
}
```

Risk thresholds:
- `fdp > 0.60` → HIGH RISK
- `fdp > 0.30` → MEDIUM RISK
- `fdp ≤ 0.30` → LOW RISK

### GET /api/pilot/history

Returns the 20 most recent pilot runs for the authenticated user.

```json
{ "runs": [{ "id": "uuid", "run_at": "...", "borrower_count": 5, "summary": {...}, "demo_mode": true }] }
```

### GET /api/pilot/history/{run_id}

Returns the full result snapshot for a single run (input_snapshot + results + summary).

---

### POST /api/backtest/analyze

**Auth:** Bearer token required
**Role:** `nbfc_manager` or `owner` only (`require_manager_or_above`)
**Rate limit:** 10/hour per user

Request body:
```json
{
  "loans": [
    {
      "business_name": "Mehta Textiles",
      "gstin": "24AAPFM5678C1ZW",
      "loan_amount": 336000,
      "disbursal_date": "2024-12-01",
      "monthly_revenue": 420000,
      "sector": "textiles",
      "state": "GJ",
      "defaulted": 1
    }
  ]
}
```

`defaulted` (0/1) is optional. When present for any row, comparison mode activates.

Response:
```json
{
  "run_id": "uuid",
  "has_outcomes": true,
  "demo_mode": true,
  "results": [
    {
      "name": "Mehta Textiles",
      "bvi": 38.1,
      "fdp": 0.67,
      "loan_amount": 336000,
      "trajectory": "DECLINING",
      "risk_flags": ["Sustained revenue erosion", "Sector stress: textiles"],
      "missed_signals": ["Gradual multi-period revenue erosion masked by average figures"],
      "recommended_action": "Decline or require collateral",
      "sub_scores": { ... },
      "flag": "correct_flag",
      "defaulted": true,
      "error": false
    }
  ],
  "summary": {
    "total": 20,
    "high_risk": 7,
    "medium_risk": 8,
    "low_risk": 5,
    "true_positives": 5,
    "missed": 2,
    "false_positives": 1,
    "correct_flag": 5
  },
  "key_insight": "PRAGMA flagged 5 of 7 eventual defaults as HIGH RISK at disbursal. 2 were missed — both in sectors with limited GST signal.",
  "disclaimer": "Scores are reconstructed at point-in-time of disbursal using simulated historical revenue patterns. Results are indicative, not audited."
}
```

Flag values:
- `"correct_flag"` — model scored HIGH RISK, loan defaulted (`defaulted=1`)
- `"missed"` — model scored LOW/MEDIUM risk, loan defaulted (`defaulted=1`)
- `"false_positive"` — model scored HIGH RISK, loan did not default (`defaulted=0`)
- `null` — no outcome data for this row

### GET /api/backtest/history / GET /api/backtest/history/{run_id}

Same pattern as pilot history.

---

## DB Schema

### pilot_results
```sql
CREATE TABLE pilot_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL,
  nbfc_id         TEXT,
  run_at          TIMESTAMPTZ DEFAULT now(),
  borrower_count  INT NOT NULL,
  input_snapshot  JSONB NOT NULL,
  results         JSONB NOT NULL,
  summary         JSONB NOT NULL,
  demo_mode       BOOLEAN DEFAULT false
);
```

### backtest_results
```sql
CREATE TABLE backtest_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL,
  nbfc_id         TEXT,
  run_at          TIMESTAMPTZ DEFAULT now(),
  loan_count      INT NOT NULL,
  has_outcomes    BOOLEAN DEFAULT false,
  input_snapshot  JSONB NOT NULL,
  results         JSONB NOT NULL,
  summary         JSONB NOT NULL,
  demo_mode       BOOLEAN DEFAULT false
);
```

### contact_requests
```sql
CREATE TABLE contact_requests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  organisation TEXT NOT NULL,
  email        TEXT NOT NULL,
  phone        TEXT NOT NULL,
  source       TEXT DEFAULT 'pilot',
  created_at   TIMESTAMPTZ DEFAULT now()
);
```

---

## Frontend View States

### /pilot

| View | Trigger |
|------|---------|
| `upload` | Default on load |
| `processing` | After submit (pre-response) |
| `results` | Successful API response |
| `history` | "View past runs" clicked |

**Upload view:** Two tabs — CSV (PapaParse drag-drop + "Try sample data") and Manual (up to 10 rows). Preview table shows first 5 columns.

**Processing view:** Pulsing dots + cycling messages every 900ms.

**Results view:** Summary panel (4 stats), comparison block (portfolio avg BVI / high-risk %), key_insight string, BorrowerCard per result with "Explain Score" collapse. Conversion section at bottom uses `ContactForm` with `source="pilot"`.

**BorrowerCard risk coloring:**
- BVI ≥ 60 → green
- BVI 40–59 → amber
- BVI < 40 → red
- FDP > 0.60 → HIGH RISK (red)
- FDP > 0.30 → MEDIUM RISK (amber)
- FDP ≤ 0.30 → LOW RISK (green)

### /backtest

| View | Trigger |
|------|---------|
| `upload` | Default on load |
| `processing` | After submit |
| `results` | Successful API response |
| `history` | "View past runs" clicked |

**Upload view:** CSV only (no manual entry). Column mapping UI with fuzzy auto-fill for mismatched headers. Required: `business_name, loan_amount, disbursal_date, monthly_revenue, sector, state`. Optional: `gstin, defaulted`. Row count shows how many rows have outcome data.

**Results view:** Summary strip (3 or 5 stats depending on `has_outcomes`), key_insight block, disclaimer in italic, sortable table (BVI/FDP/loan_amount). Rows with `flag` values are color-coded. Expandable rows show risk_flags, missed_signals, recommended_action. "Why Layer" section shows detail for all `correct_flag` rows. Conversion section uses `ContactForm` with `source="backtest"`.

**Access restriction:** `field_agent` and `msme_user` roles see an "Access Restricted" message at the screen level (not a redirect).

---

## key_insight Logic

`key_insight` is a deterministic rule-based string — not generated by ML.

**Pilot:**
- All low risk → "All {n} borrowers show low default probability. Portfolio looks clean."
- Mix → "PRAGMA flagged {high} of {total} borrowers as high risk — review before proceeding."
- All high → "All {n} borrowers show elevated default probability. Recommend portfolio review."

**Backtest (with outcomes):**
- "PRAGMA flagged {tp} of {total_defaulted} eventual defaults as HIGH RISK at disbursal. {missed} were missed."
- If missed > tp → "Missed signals were concentrated in {top_sector} — sector with limited GST signal coverage."

**Backtest (without outcomes):**
- "PRAGMA scored {high} of {total} loans as HIGH RISK at disbursal time — {pct}% of the portfolio."

No ML metrics (AUC, ROC, accuracy, precision, recall, F1) appear anywhere in responses or frontend.

---

## DEMO_MODE

`DEMO_MODE=true` (default) activates simulated scoring via persona matching:

1. Match submitted sector to `PERSONAS` dict
2. Within matching personas, pick best profile based on revenue vs sector median
3. Run full scoring pipeline on matched persona's 12-month revenue series
4. For backtest: time-shift revenue series so disbursal month aligns to window end

`DEMO_MODE=false` → live GST/EPFO data pipeline (not yet wired; falls back to demo gracefully).

---

## Rate Limiting

Rate limits are keyed on `SHA-256(bearer_token)[:20]` — effectively per-user without needing to resolve the user object before the key_func fires.

Implemented via `slowapi` with a shared `Limiter` instance in `backend/core/limiter.py` to avoid circular imports with `main.py`.

| Endpoint | Limit |
|----------|-------|
| POST /api/pilot/analyze | 20/hour |
| POST /api/backtest/analyze | 10/hour |
| All other endpoints | No limit (IP-based default) |
