"""
Google Gemini-based field visit report generation service.
Model: gemini-1.5-flash (free tier via AI Studio key)
"""

import os
import logging
import httpx

logger = logging.getLogger("pragma.claude")

GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-2.5-flash:generateContent"
)

_SYSTEM = (
    "You are a professional credit analyst writing field visit reports for an Indian NBFC. "
    "Write clear, structured, professional reports in English. Be concise and factual."
)


def _build_prompt(form_data: dict) -> str:
    parts = [f"FIELD VISIT REPORT — Business ID: {form_data.get('business_id', 'N/A')}"]

    visit_date = form_data.get("visit_date")
    if visit_date:
        parts.append(f"Visit Date: {visit_date}  Time: {form_data.get('visit_time') or 'N/A'}")

    gps_lat = form_data.get("gps_lat")
    gps_lng = form_data.get("gps_lng")
    if gps_lat and gps_lng:
        parts.append(f"GPS: {float(gps_lat):.4f}, {float(gps_lng):.4f}")

    checklist_total = form_data.get("checklist_total")
    if checklist_total is not None:
        parts.append(f"\n22-POINT CHECKLIST SCORE: {checklist_total}/22")

    interview_answers = form_data.get("interview_answers")
    if interview_answers:
        questions = [
            "Business age and location history",
            "Main products/services mix",
            "Total staff including family",
            "Customer profile",
            "Daily active hours",
            "Monthly sales range",
            "Busiest day of week",
            "Peak sales time within month",
            "Slow vs fast months",
            "Payment methods (cash/UPI mix)",
            "Regular vs new customers",
            "Customer acquisition channels",
            "Most common customer question",
            "Lost sale reasons",
            "Customer age group",
            "Most time-consuming daily task",
            "Repetitive/wasteful task",
            "Supplier payment terms",
            "Customer payment punctuality",
            "Single change they would make",
            "Slow-moving inventory",
            "Fastest-selling item stock-out frequency",
            "Restocking lead time",
            "Seasonal inventory",
            "Current stock level assessment",
            "1-year business goals",
            "Online presence platforms",
            "New product/service plans",
            "Biggest current challenge",
            "Primary help needed",
        ]
        parts.append("\nBUSINESS INTERVIEW:")
        for i, (q, a) in enumerate(zip(questions, interview_answers), 1):
            if a and str(a).strip():
                parts.append(f"Q{i} ({q}): {a}")

    failure_signal_answers = form_data.get("failure_signal_answers")
    if failure_signal_answers:
        fs_questions = [
            "Customer acquisition pitch",
            "Business continuity in owner absence",
            "Staff autonomy with customers",
            "Staff training approach",
            "Order-to-delivery process",
            "New customer acquisition attempts",
            "Repeat customer frequency and referrals",
        ]
        parts.append("\nFAILURE SIGNAL ASSESSMENT:")
        for i, (q, a) in enumerate(zip(fs_questions, failure_signal_answers), 1):
            if a and str(a).strip():
                parts.append(f"FS{i} ({q}): {a}")

    agent_observation = form_data.get("agent_observation")
    if agent_observation:
        parts.append(f"\nAGENT OBSERVATION:\n{agent_observation}")

    parts.append(
        "\nWrite a concise field visit report of 200-250 words covering:\n"
        "1. Business overview and current condition\n"
        "2. Key risk observations from the visit\n"
        "3. Recommended next action for the NBFC\n\n"
        "Use professional language. Structure with clear paragraphs. "
        "Do not use bullet points — write in prose."
    )

    return "\n".join(parts)


async def generate_field_report(form_data: dict) -> str:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise Exception("GEMINI_API_KEY not configured")

    prompt = f"{_SYSTEM}\n\n{_build_prompt(form_data)}"

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            f"{GEMINI_URL}?key={api_key}",
            headers={"Content-Type": "application/json"},
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "maxOutputTokens": 600,
                    "temperature": 0.3,
                },
            },
        )

    data = response.json()

    if response.status_code != 200:
        raise Exception(
            f"Gemini API error {response.status_code}: "
            f"{data.get('error', {}).get('message', 'Unknown error')}"
        )

    report_text = data["candidates"][0]["content"]["parts"][0]["text"]
    logger.info("Report generated using model: gemini-1.5-flash")
    return report_text.strip()
