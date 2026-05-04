"""PRAGMA Action Engine
Maps BVI output and anomalies to concrete, prioritised NBFC actions.
"""

# ── Anomaly-triggered actions ──────────────────────────────────────────────

ANOMALY_ACTION_MAP = {
    "sudden_drop": {
        "action": "Reduce credit exposure immediately",
        "priority": "urgent",
        "owner": "nbfc",
    },
    "sustained_decline": {
        "action": "Schedule field visit within 7 days",
        "priority": "high",
        "owner": "field_agent",
    },
    "volatility_spike": {
        "action": "Increase monitoring to weekly",
        "priority": "medium",
        "owner": "nbfc",
    },
    "filing_gaps": {
        "action": "Flag for documentation compliance review",
        "priority": "high",
        "owner": "nbfc",
    },
    "missing_data": {
        "action": "Request updated financials from borrower",
        "priority": "medium",
        "owner": "field_agent",
    },
}

# ── BVI band actions (evaluated in order, first match wins) ────────────────

BVI_ACTIONS = [
    {"bvi_max": 25,  "action": "Initiate recovery process",
     "priority": "urgent", "owner": "nbfc"},
    {"bvi_max": 40,  "action": "Place account on watchlist",
     "priority": "high",   "owner": "nbfc"},
    {"bvi_max": 55,  "action": "Monitor monthly, no new credit",
     "priority": "medium", "owner": "nbfc"},
    {"bvi_max": 70,  "action": "Eligible for standard top-up review",
     "priority": "low",    "owner": "nbfc"},
    {"bvi_max": 100, "action": "Pre-approve for enhanced credit limit",
     "priority": "low",    "owner": "nbfc"},
]

_PRIORITY_ORDER = {"urgent": 0, "high": 1, "medium": 2, "low": 3}


def generate_actions(bvi_output: dict, anomalies: list) -> list:
    """
    Derive actions from anomaly list and BVI score.
    Returns max 5 actions, deduped, sorted by priority (urgent first).
    """
    actions = []
    seen_action_texts = set()

    # Anomaly-driven actions
    for anomaly in anomalies:
        template = ANOMALY_ACTION_MAP.get(anomaly.get("type"))
        if not template:
            continue
        action_text = template["action"]
        if action_text in seen_action_texts:
            continue
        seen_action_texts.add(action_text)
        actions.append({
            "action":   action_text,
            "priority": template["priority"],
            "owner":    template["owner"],
            "trigger":  anomaly["type"],
        })

    # BVI band action
    bvi = bvi_output.get("bvi", 50)
    for band in BVI_ACTIONS:
        if bvi <= band["bvi_max"]:
            action_text = band["action"]
            if action_text not in seen_action_texts:
                seen_action_texts.add(action_text)
                actions.append({
                    "action":   action_text,
                    "priority": band["priority"],
                    "owner":    band["owner"],
                    "trigger":  f"bvi_{int(bvi)}",
                })
            break

    actions.sort(key=lambda a: _PRIORITY_ORDER.get(a["priority"], 99))
    return actions[:5]
