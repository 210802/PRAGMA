# Known Gaps and Planned Enrichments

## leverage_stress sub-score — Proxy Limitation

**Current implementation** uses `payment_delay_score` as a proxy for leverage stress.
This underestimates risk for businesses that are current on payments but carrying
high debt loads (e.g. rolling over short-term debt, high revolving credit utilisation).

**Planned enrichment:**
- Source: balance sheet data from NBFC's own loan management system (LMS)
- Signal: `estimated_debt_to_revenue_ratio`
- Formula update:
  ```
  leverage_stress = delay_score * 0.40 + debt_ratio_score * 0.60
  ```
  where `debt_ratio_score = max(0, 1 - debt_to_revenue / 3.0) * 100`
- Timeline: available when NBFC LMS data integration is implemented (Phase 3)

**Interpretation note:** Until then, `leverage_stress` scores should be read as
"payment behaviour stress" rather than true leverage stress.

---

## external_risk — District-Level Granularity

**Current implementation** uses state-level risk scores.

**Planned enrichment:**
- District-level GSTN compliance heat maps (public quarterly release)
- Urban/rural classification overlay
- Timeline: when GSTN makes district-level public data available

---

## BVI History — Insufficient Data Window

**Current limitation:** the 12-week BVI history chart in the dashboard uses simulated
noise rather than real scoring runs during the DEMO_MODE period.

**Planned fix:** run historical backfill at first DEMO_MODE → live transition,
computing BVI from available signal history.

---

## STATE_RISK — Missing Northeast States

States with scores ≤ 45 (AR, MZ, NL, ML, MN) have minimal MSME transaction data.
Scores are conservative estimates based on NITI Aayog composite indexes.
These will be refined as GSTN filing data improves in these regions.

---

## GST Integration — GSP Empanelment Required for Production

Direct GSTN API access requires GSP empanelment (45–90 day process).
Current plan: partner with an empanelled GSP for production. See `docs/gst_integration.md`.
