# GST API Integration Guide

## Overview

PRAGMA integrates with the GSTN (GST Network) API to pull real-time filing compliance
data for MSMEs. This enriches the `financial_discipline` sub-score with actual GSTR
filing status rather than simulated proxies.

## 1. Register as a Developer

1. Visit [developer.gst.gov.in](https://developer.gst.gov.in)
2. Register with your business PAN and email
3. Create a new **application** under your account
4. Receive `client_id` and `client_secret` for sandbox access

Add to `backend/.env`:

```
GST_CLIENT_ID=your-client-id
GST_CLIENT_SECRET=your-client-secret
GST_BASE_URL=https://sandbox.gst.gov.in   # Change to prod when live
```

## 2. Sandbox Access

- The sandbox provides **test GSTINs** listed in the developer portal under "Test Data"
- Sandbox base URL: `https://sandbox.gst.gov.in`
- Token endpoint: `https://sandbox.gst.gov.in/token`
- **Rate limit**: 100 API calls per day in sandbox

## 3. Computing MMYYYY Period Strings

The GST filing API uses period strings in `MMYYYY` format (e.g. `042026` for April 2026).

The `_last_six_periods()` function in `backend/services/gst.py` computes the last 6
months automatically from today's date:

```python
from datetime import datetime, timedelta

def _last_six_periods() -> list[str]:
    periods = []
    dt = datetime.today().replace(day=1)
    for _ in range(6):
        dt -= timedelta(days=1)
        dt = dt.replace(day=1)
        periods.append(dt.strftime("%m%Y"))
    return periods[::-1]  # oldest first
```

## 4. API Endpoints Used

| Endpoint | Purpose |
|----------|---------|
| `POST /token` | OAuth2 client_credentials token |
| `GET /returns/gstreturn?gstin=&ret_period=` | Filing status for a period |
| `GET /taxpayerapi/v0.3/taxpayers/{gstin}` | Taxpayer profile |

## 5. Production Requirements

Production GSTN API access requires **GSP (GST Suvidha Provider) empanelment**:

1. Apply through the GSTN portal — requires a registered company with a valid PAN
2. Submit technical integration documentation
3. Pass GSTN's mandatory security audit
4. Receive production credentials (typically 45–90 days)

This is a formal, regulated process. The GSTN does not provide direct production
access to end-applications — all production calls must route through an empanelled GSP.

**Planned approach for Pragma:** partner with an existing empanelled GSP (e.g. ClearTax,
Tally, or IRIS) via their reseller API, avoiding the direct empanelment process.

## 6. Data Flow

```
GST Scheduler (Sunday 07:00 IST)
  → fetch_filing_status(gstin, last 6 periods)
  → compliance_score = (on_time / 6) * 100
  → POST /api/signals/ingest { signal_type: "gst_compliance", value: score }
  → stored in signal_readings table

compute_bvi() (any time)
  → queries signal_readings for latest gst_compliance row
  → if found: overrides filing-consistency proxy with real score
  → sets data_source = "live" (or "partial" if other signals are still simulated)
```

## 7. Error Handling

- Token failures: `ingest_gst_signals()` returns `False`, logs at ERROR level
- Per-period HTTP errors: returns `{ status: "Not Filed", error: true }` for that period
- The scheduler catches all exceptions per-business — one failure does not stop others
