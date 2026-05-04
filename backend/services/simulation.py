"""PRAGMA MSME Simulation Engine
Generates deterministic, sector-aware business profiles for DEMO_MODE.
All randomness flows through random.Random(seed) instances — never global random state.
"""

import math
import random
import hashlib

# ── Business personas ──────────────────────────────────────────────────────

PERSONAS = [
    {"id": "BIZ001", "name": "Sharma Kirana Store",        "sector": "retail",        "state": "UP", "base_revenue": 180000, "profile": "growing",       "gstin": "09AAPFS1234B1ZV"},
    {"id": "BIZ002", "name": "Mehta Textiles",             "sector": "textiles",      "state": "GJ", "base_revenue": 420000, "profile": "stressed",      "gstin": "24AAPFM5678C1ZW"},
    {"id": "BIZ003", "name": "Punjab Agro Suppliers",      "sector": "agriculture",   "state": "PB", "base_revenue": 310000, "profile": "seasonal",      "gstin": "03AAPFP9012D1ZX"},
    {"id": "BIZ004", "name": "Nagpur Freight Co.",         "sector": "logistics",     "state": "MH", "base_revenue": 560000, "profile": "overleveraged", "gstin": "27AAPFN3456E1ZY"},
    {"id": "BIZ005", "name": "Bengaluru Tech Services",    "sector": "services",      "state": "KA", "base_revenue": 750000, "profile": "scaling",       "gstin": "29AAPFB7890F1ZZ"},
    {"id": "BIZ006", "name": "Jaipur Handicrafts",         "sector": "manufacturing", "state": "RJ", "base_revenue": 220000, "profile": "stable",        "gstin": "08AAPFJ2345G1ZA"},
    {"id": "BIZ007", "name": "Delhi Street Food Chain",    "sector": "hospitality",   "state": "DL", "base_revenue": 290000, "profile": "deteriorating", "gstin": "07AAPFD6789H1ZB"},
    {"id": "BIZ008", "name": "Chennai Auto Parts",         "sector": "manufacturing", "state": "TN", "base_revenue": 480000, "profile": "growing",       "gstin": "33AAPFC1234I1ZC"},
    {"id": "BIZ009", "name": "Kolkata Cold Storage",       "sector": "logistics",     "state": "WB", "base_revenue": 340000, "profile": "stable",        "gstin": "19AAPFK5678J1ZD"},
    {"id": "BIZ010", "name": "Surat Diamond Polishing",    "sector": "manufacturing", "state": "GJ", "base_revenue": 890000, "profile": "stressed",      "gstin": "24AAPFS9012K1ZE"},
    {"id": "BIZ011", "name": "Lucknow Sweet Shop",         "sector": "retail",        "state": "UP", "base_revenue": 150000, "profile": "seasonal",      "gstin": "09AAPFL3456L1ZF"},
    {"id": "BIZ012", "name": "Hyderabad Pharma Distributor","sector": "services",     "state": "TG", "base_revenue": 620000, "profile": "scaling",       "gstin": "36AAPFH7890M1ZG"},
    {"id": "BIZ013", "name": "Bhopal Construction Co.",    "sector": "construction",  "state": "MP", "base_revenue": 510000, "profile": "overleveraged", "gstin": "23AAPFB2345N1ZH"},
    {"id": "BIZ014", "name": "Amritsar Garment Export",   "sector": "textiles",      "state": "PB", "base_revenue": 390000, "profile": "deteriorating", "gstin": "03AAPFA6789O1ZI"},
    {"id": "BIZ015", "name": "Mumbai Logistics Hub",       "sector": "logistics",     "state": "MH", "base_revenue": 980000, "profile": "growing",       "gstin": "27AAPFM1234P1ZJ"},
]

_PERSONA_MAP = {p["id"]: p for p in PERSONAS}

# ── Periods (6 filing periods, 12 revenue months) ─────────────────────────

_FILING_PERIODS = ["112025", "122025", "012026", "022026", "032026", "042026"]

# ── Revenue generation ─────────────────────────────────────────────────────

def _gen_revenue(rng: random.Random, profile: str, base: float, n: int = 12) -> list:
    revenues = [float(base)]

    for i in range(1, n):
        prev = revenues[-1]

        if profile == "scaling":
            growth = rng.uniform(0.05, 0.08)
            noise = rng.uniform(-0.02, 0.02)
            revenues.append(max(0.0, prev * (1 + growth + noise)))

        elif profile == "growing":
            growth = rng.uniform(0.02, 0.04)
            noise = rng.uniform(-0.03, 0.03)
            revenues.append(max(0.0, prev * (1 + growth + noise)))

        elif profile == "stable":
            noise = rng.uniform(-0.03, 0.03)
            revenues.append(max(0.0, prev * (1 + noise)))

        elif profile == "seasonal":
            # two peaks per year at months 3 and 9 (0-indexed)
            phase = (i / 12) * 2 * math.pi
            # sin(2π·i/6 − π/2) peaks at i=3 and i=9
            wave = math.sin(2 * math.pi * i / 6 - math.pi / 2)
            seasonal_factor = 1 + 0.35 * wave
            noise = rng.uniform(-0.02, 0.02)
            revenues.append(max(0.0, base * seasonal_factor * (1 + noise)))

        elif profile == "stressed":
            decline = rng.uniform(0.03, 0.06)
            revenues.append(max(0.0, prev * (1 - decline)))

        elif profile == "deteriorating":
            decline = rng.uniform(0.08, 0.12)
            revenues.append(max(0.0, prev * (1 - decline)))

        elif profile == "overleveraged":
            change = rng.uniform(-0.02, 0.005)
            revenues.append(max(0.0, prev * (1 + change)))

        elif profile == "distressed":
            decline = rng.uniform(0.15, 0.25)
            revenues.append(max(0.0, prev * (1 - decline)))

        else:  # generic stable fallback
            noise = rng.uniform(-0.03, 0.03)
            revenues.append(max(0.0, prev * (1 + noise)))

    return [round(r, 2) for r in revenues]


# ── Filing history generation ──────────────────────────────────────────────

_FILING_COUNTS = {
    # profile:          (on_time, late, missed)
    "scaling":      (6, 0, 0),
    "growing":      (5, 1, 0),
    "stable":       (5, 0, 1),
    "seasonal":     (4, 2, 0),
    "stressed":     (3, 1, 2),
    "deteriorating":(2, 0, 4),
    "overleveraged":(5, 1, 0),
    "distressed":   (1, 0, 5),
}


def _gen_filing_history(rng: random.Random, profile: str) -> list:
    on_time, late, missed = _FILING_COUNTS.get(profile, (5, 0, 1))
    statuses = (
        ["Filed"] * on_time
        + ["Late Filed"] * late
        + ["Not Filed"] * missed
    )
    rng.shuffle(statuses)

    return [
        {"period": period, "status": status}
        for period, status in zip(_FILING_PERIODS, statuses)
    ]


# ── Payment delay generation ───────────────────────────────────────────────

_DELAY_RANGES = {
    "scaling":      (0,  5),
    "growing":      (5,  10),
    "stable":       (8,  15),
    "seasonal":     (5,  20),
    "stressed":     (20, 40),
    "deteriorating":(35, 55),
    "overleveraged":(45, 60),
    "distressed":   (60, 90),
}


def _gen_payment_delays(rng: random.Random, profile: str, n: int = 6) -> list:
    lo, hi = _DELAY_RANGES.get(profile, (8, 15))
    return [int(rng.uniform(lo, hi)) for _ in range(n)]


# ── Profile builder ────────────────────────────────────────────────────────

def generate_business_profile(business_id: str) -> dict:
    """
    Returns a deterministic business profile seeded by business_id.
    Unknown IDs get a generic stable profile seeded by hash of the ID.
    """
    persona = _PERSONA_MAP.get(business_id)

    if persona is None:
        # Deterministic seed from ID hash for unknown businesses
        seed = int(hashlib.md5(business_id.encode()).hexdigest(), 16) % (2 ** 32)
        rng = random.Random(seed)
        persona = {
            "id": business_id,
            "name": f"Business {business_id}",
            "sector": "services",
            "state": "MH",
            "base_revenue": int(rng.uniform(100000, 500000)),
            "profile": "stable",
            "gstin": "27XXXX" + business_id[-6:].upper(),
        }
    else:
        rng = random.Random(business_id)

    profile = persona["profile"]
    base = persona["base_revenue"]

    return {
        "business_id":    persona["id"],
        "business_name":  persona["name"],
        "sector":         persona["sector"],
        "state":          persona["state"],
        "gstin":          persona["gstin"],
        "monthly_revenue": _gen_revenue(rng, profile, base, n=12),
        "filing_history":  _gen_filing_history(rng, profile),
        "payment_delays":  _gen_payment_delays(rng, profile, n=6),
        "profile_type":   profile,
        "simulated":      True,
    }


def get_all_simulated_businesses() -> list:
    """Returns profiles for all 15 demo personas."""
    return [generate_business_profile(p["id"]) for p in PERSONAS]
