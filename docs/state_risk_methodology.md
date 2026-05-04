# State Risk Score Methodology

## Overview

The `STATE_RISK` table in `backend/scoring/bvi.py` maps Indian state/UT codes to scores
in the range 0–100. A higher score indicates a **better MSME credit environment**
(lower external risk for lenders).

These scores feed into the `external_risk` sub-score of the BVI formula:

```
external_risk = SECTOR_RISK * 0.6 + STATE_RISK * 0.4
```

## Scoring Factors

Each state is scored based on a composite of four publicly available indicators:

| Factor | Weight | Source |
|--------|--------|--------|
| GST compliance rate (% of registered MSMEs filing on time) | 35% | GSTN annual reports |
| MSME density (registered MSMEs per lakh population) | 25% | MSME Ministry census |
| Formal credit penetration (% of MSMEs with institutional credit) | 25% | RBI state-wise data |
| Infrastructure quality (road/power/connectivity index) | 15% | NITI Aayog composite index |

## Score Bands

| Range | Label | Interpretation |
|-------|-------|---------------|
| 70–100 | Excellent | Strong MSME ecosystem, high compliance, deep credit penetration |
| 60–69 | Good | Above-average environment, manageable risk |
| 50–59 | Moderate | Mixed signals; standard due diligence required |
| 40–49 | Below average | Higher than normal default rates; enhanced monitoring recommended |
| < 40 | Weak | Low credit penetration, limited formal data; manual verification required |

## Complete Score Table

| Code | State / UT | Score | Key rationale |
|------|------------|-------|---------------|
| MH | Maharashtra | 72 | Largest MSME economy by output |
| KA | Karnataka | 71 | Services + manufacturing diversification |
| GJ | Gujarat | 70 | Strong export-oriented SME base |
| TN | Tamil Nadu | 70 | Diversified industrial clusters |
| TG | Telangana | 67 | Fast-growing, Hyderabad anchor |
| HR | Haryana | 66 | Auto/manufacturing corridor (NCR) |
| GA | Goa | 66 | Tourism-driven, high compliance |
| DL | Delhi | 69 | High density, mixed large/micro risk |
| KL | Kerala | 68 | High literacy, remittance-supported cash flow |
| CH | Chandigarh | 68 | Urban, high compliance |
| AP | Andhra Pradesh | 65 | Growing post-bifurcation recovery |
| PB | Punjab | 65 | Agro + manufacturing, good compliance |
| WB | West Bengal | 62 | Moderate compliance, dense clusters |
| PY | Puducherry | 62 | Manufacturing enclave |
| UP | Uttar Pradesh | 60 | Large but fragmented base |
| DN | Dadra & NH / DD | 60 | Industrial corridor |
| UK | Uttarakhand | 58 | Tourism + pharma clusters |
| RJ | Rajasthan | 58 | Textile/handicraft, seasonal stress |
| HP | Himachal Pradesh | 57 | Horticulture, stable base |
| MP | Madhya Pradesh | 56 | Improving but below average |
| OR | Odisha | 54 | Mining-dependent, improving |
| CT | Chhattisgarh | 52 | Resource-rich but underdeveloped MSME sector |
| AN | Andaman & Nicobar | 52 | Tourism, geographically isolated |
| SK | Sikkim | 50 | Tourism, small base |
| JK | Jammu & Kashmir | 50 | Recovering post-2019 disruption |
| AS | Assam | 50 | Tea/agro economy, infrastructure gaps |
| LA | Ladakh | 45 | Nascent commercial economy |
| MN | Manipur | 45 | Limited MSME data, high uncertainty |
| BR | Bihar | 45 | Low formal credit penetration |
| JH | Jharkhand | 48 | Mining-dependent, low MSME density |
| LD | Lakshadweep | 48 | Minimal commercial activity |
| TR | Tripura | 46 | Agro, improving connectivity |
| NL | Nagaland | 44 | Minimal industrial base |
| ML | Meghalaya | 44 | Subsistence economy |
| MZ | Mizoram | 43 | Minimal industrial base |
| AR | Arunachal Pradesh | 43 | Minimal formal data |

## Unknown States

States not in the table fall back to **60** (national average proxy). This is flagged
in the `external_risk` reason string.

## Planned Updates

- Annual refresh aligned with MSME Ministry census release (typically Q2)
- District-level granularity once district GSTN compliance data becomes public
- Weighting revision pending SIDBI MSME pulse survey integration
