"""
PRAGMA FastAPI Backend
Single-server: serves React frontend + all /api/* endpoints.
"""

import os
import sys
import uuid
import logging
import asyncio
from datetime import datetime, timezone, timedelta
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional, Any
from services.claude import generate_field_report
from services.whatsapp import send_whatsapp_message


import mimetypes
import re
import asyncpg
from fastapi import (
    FastAPI, HTTPException, Header, BackgroundTasks,
    UploadFile, File, Request, Depends, Body,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv

# ── Bootstrap — must run before any sub-module imports that call os.getenv ──
# auth/dependencies.py and core/limiter.py read env vars at module level;
# load_dotenv must fire first or those reads return empty strings.
sys.path.insert(0, str(Path(__file__).parent))
load_dotenv(Path(__file__).parent.parent / ".env")

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from core.limiter import limiter
from auth.dependencies import (
    User, get_current_user, require_owner,
    require_manager_or_above, require_field_agent,
)
from auth.sanitise import sanitise_ai_input

logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(name)s  %(message)s")
logger = logging.getLogger("pragma")

# Windows registry can map .js → text/plain; override before any request is served.
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")

UPLOAD_DIR        = Path(os.getenv("UPLOAD_DIR", "./uploads"))
BASE_URL          = os.getenv("BASE_URL", "http://localhost:8000")
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
DATABASE_URL      = os.getenv("DATABASE_URL", "")
DEMO_MODE         = os.getenv("DEMO_MODE", "true").lower() == "true"
SUPABASE_URL      = os.getenv("SUPABASE_URL", "")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# ── Mock data (mirrors data.jsx) ───────────────────────────────────────────

MOCK_BUSINESSES = [
    {"id":"b1","name":"Shree Ganesh Textiles","gstin":"27AABCS1234A1Z5","city":"Surat","sector":"Textiles","bvi":82,"prevBvi":79,"traj":"SCALING","prevTraj":"GROWING","fdp":0.08,"sub":{"fd":17.2,"rm":22.1,"ce":17.8,"os":17.0,"mp":12.4}},
    {"id":"b2","name":"Patel Hardware Mart","gstin":"24AAACP5678B2Z9","city":"Ahmedabad","sector":"Retail","bvi":71,"prevBvi":70,"traj":"GROWING","prevTraj":"STABLE","fdp":0.14,"sub":{"fd":15.0,"rm":19.2,"ce":14.5,"os":15.4,"mp":10.8}},
    {"id":"b3","name":"Chennai Sweets & Namkeen","gstin":"33AACCC9876Z1Z2","city":"Chennai","sector":"F&B","bvi":66,"prevBvi":66,"traj":"STABLE","prevTraj":"STABLE","fdp":0.22,"sub":{"fd":13.1,"rm":16.4,"ce":14.0,"os":13.2,"mp":9.1}},
    {"id":"b4","name":"Delhi Pharma Traders","gstin":"07AABCD4321L1Z7","city":"New Delhi","sector":"Pharma","bvi":58,"prevBvi":60,"traj":"STABLE","prevTraj":"GROWING","fdp":0.34,"sub":{"fd":11.8,"rm":13.9,"ce":12.1,"os":11.6,"mp":8.4}},
    {"id":"b5","name":"Nagpur Auto Components","gstin":"27AACCN2222X1Z8","city":"Nagpur","sector":"Auto","bvi":49,"prevBvi":54,"traj":"DETERIORATING","prevTraj":"STABLE","fdp":0.52,"sub":{"fd":9.4,"rm":11.2,"ce":10.1,"os":10.2,"mp":7.8}},
    {"id":"b6","name":"Kochi Marine Exports","gstin":"32AACCK7777J1Z3","city":"Kochi","sector":"Exports","bvi":41,"prevBvi":45,"traj":"DETERIORATING","prevTraj":"DETERIORATING","fdp":0.61,"sub":{"fd":8.1,"rm":8.8,"ce":9.2,"os":8.4,"mp":6.5}},
    {"id":"b7","name":"Jaipur Handicrafts Co.","gstin":"08AACCJ5555H1Z4","city":"Jaipur","sector":"Handicrafts","bvi":33,"prevBvi":38,"traj":"DISTRESSED","prevTraj":"DETERIORATING","fdp":0.74,"sub":{"fd":5.8,"rm":6.2,"ce":7.6,"os":7.8,"mp":5.6}},
    {"id":"b8","name":"Ludhiana Metal Works","gstin":"03AACCL8888M1Z6","city":"Ludhiana","sector":"Manufacturing","bvi":28,"prevBvi":30,"traj":"DISTRESSED","prevTraj":"DISTRESSED","fdp":0.81,"sub":{"fd":4.6,"rm":5.1,"ce":6.8,"os":6.9,"mp":4.7}},
    {"id":"b9","name":"Bengaluru IT Services","gstin":"29AACCB3333Q1Z1","city":"Bengaluru","sector":"Services","bvi":77,"prevBvi":73,"traj":"GROWING","prevTraj":"STABLE","fdp":0.11,"sub":{"fd":16.1,"rm":20.8,"ce":16.4,"os":15.9,"mp":11.6}},
    {"id":"b10","name":"Pune Logistics Hub","gstin":"27AACCP1111R1Z8","city":"Pune","sector":"Logistics","bvi":69,"prevBvi":69,"traj":"STABLE","prevTraj":"STABLE","fdp":0.18,"sub":{"fd":14.0,"rm":17.8,"ce":13.5,"os":14.8,"mp":10.1}},
]

MOCK_ALERTS = [
    {"biz":"b7","type":"gst_miss","date":"14 Apr 2026","week":11,"action":"Schedule compliance call within 48 hours"},
    {"biz":"b5","type":"revenue_cliff","date":"12 Apr 2026","week":10,"action":"Trigger field officer visit; pre-approve restructure terms"},
    {"biz":"b2","type":"revenue_spike","date":"11 Apr 2026","week":10,"action":"Offer working-capital top-up; raise credit limit"},
    {"biz":"b6","type":"supplier_stress","date":"10 Apr 2026","week":9,"action":"Share supplier-chain liquidity program"},
    {"biz":"b8","type":"sentiment_drop","date":"09 Apr 2026","week":8,"action":"Flag for closure-risk review board"},
    {"biz":"b9","type":"hiring_surge","date":"08 Apr 2026","week":7,"action":"Pitch term-loan for expansion capex"},
]

MOCK_TRAJECTORY_SHIFTS = [
    {"biz":"b1","from":"GROWING","to":"SCALING"},
    {"biz":"b2","from":"STABLE","to":"GROWING"},
    {"biz":"b4","from":"GROWING","to":"STABLE"},
    {"biz":"b5","from":"STABLE","to":"DETERIORATING"},
    {"biz":"b7","from":"DETERIORATING","to":"DISTRESSED"},
    {"biz":"b9","from":"STABLE","to":"GROWING"},
]

MOCK_HISTORY = {
    "b1":[58,61,64,66,68,70,72,74,77,79,80,82],
    "b2":[61,62,63,65,66,67,68,69,70,70,71,71],
    "b5":[62,61,60,58,56,54,52,51,50,49,49,49],
    "b7":[52,49,47,45,44,42,40,38,36,35,34,33],
    "b8":[45,42,40,38,36,33,31,30,29,28,28,28],
}

MOCK_TICKER = [
    {"sev":"crit","text":"GSTIN 27AA••• · Revenue Cliff detected","ago":"4 min ago"},
    {"sev":"pos","text":"GSTIN 29AB••• · Hiring Surge · +5 EPFO","ago":"6 min ago"},
    {"sev":"warn","text":"GSTIN 33AC••• · Sentiment Collapse · 41 negative mentions","ago":"9 min ago"},
    {"sev":"crit","text":"GSTIN 08AA••• · GST Filing Miss · GSTR-3B","ago":"11 min ago"},
    {"sev":"pos","text":"GSTIN 27AD••• · Revenue Spike · +47% MoM","ago":"14 min ago"},
    {"sev":"warn","text":"GSTIN 24AE••• · Supplier Payment Stress · 41 day cycle","ago":"17 min ago"},
    {"sev":"crit","text":"GSTIN 03AF••• · BVI fell to 28 · DISTRESSED","ago":"19 min ago"},
    {"sev":"pos","text":"GSTIN 32AG••• · Revenue Spike · new export contract","ago":"22 min ago"},
    {"sev":"warn","text":"GSTIN 07AH••• · Hiring Freeze · 11-week streak","ago":"24 min ago"},
    {"sev":"pos","text":"GSTIN 09AI••• · BVI crossed 80 · SCALING","ago":"27 min ago"},
]

# ── App lifecycle ──────────────────────────────────────────────────────────

db_pool: Optional[asyncpg.Pool] = None
_scheduler = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global db_pool, _scheduler

    _svc_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    if _svc_key:
        logger.info(f"Supabase key prefix: {_svc_key[:8]}...")
    else:
        logger.warning("SUPABASE_SERVICE_ROLE_KEY not set")

    if not os.getenv("GEMINI_API_KEY"):
        logger.warning(
            "GEMINI_API_KEY not set — report generation will fail"
        )

    if not DATABASE_URL:
        logger.warning(
            "DATABASE_URL not set — db_pool disabled. "
            "All DB writes will be skipped. "
            "Set DATABASE_URL in .env to enable persistence."
        )
    else:
        logger.info(f"Connecting to DB: {DATABASE_URL[:30]}...")
        try:
            db_pool = await asyncpg.create_pool(DATABASE_URL, min_size=2, max_size=10)
            logger.info("Database connected")
        except Exception as e:
            logger.warning(f"DB connection failed ({e}). Mock mode active.")

    if db_pool:
        try:
            from jobs.scheduler import init_scheduler
            _scheduler = init_scheduler(db_pool)
            _scheduler.start()
            logger.info("Scheduler started")
        except Exception as e:
            logger.warning(f"Scheduler failed to start: {e}")

    # Supabase connectivity check — uses service role key via Python SDK.
    # Runs regardless of whether asyncpg pool is available.
    try:
        from supabase import create_client as _sb_create
        _svc_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
        if SUPABASE_URL and _svc_key:
            _sb = _sb_create(SUPABASE_URL, _svc_key)
            _sb.table("nbfc_clients").select("id").limit(1).execute()
            logger.info("Supabase connection OK")
        else:
            logger.warning("Supabase service role key not configured — skipping connectivity check")
    except Exception as e:
        logger.error(f"Supabase connection FAILED: {e}")

    # Train ML adjuster at startup (non-blocking; falls back to rule-based on failure)
    try:
        from scoring.bvi import get_adjuster
        get_adjuster().train()
    except Exception as e:
        logger.warning(f"ML adjuster startup training failed: {e}")

    yield

    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
    if db_pool:
        await db_pool.close()


app = FastAPI(title="PRAGMA API", version="1.0.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

_raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173")
_allowed_origins = [o.strip() for o in _raw_origins.split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Phase 3 Routers ────────────────────────────────────────────────────────

from routers.pilot import router as pilot_router
from routers.backtest import router as backtest_router
app.include_router(pilot_router, prefix="/api")
app.include_router(backtest_router, prefix="/api")

# ── Supabase storage helper ───────────────────────────────────────────────

def _supabase_storage_client():
    """Return a supabase client for Storage operations (uses service role key)."""
    from supabase import create_client
    svc_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", SUPABASE_ANON_KEY)
    if not SUPABASE_URL or not svc_key:
        raise HTTPException(503, "Supabase not configured")
    return create_client(SUPABASE_URL, svc_key)


# ── Pydantic models ────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    api_key: str

class AccessRequest(BaseModel):
    name: str
    email: str
    organisation: str
    aum_cr: Optional[float] = None

class RegisterBusinessRequest(BaseModel):
    gstin: str
    name: str
    owner_name: Optional[str] = None
    sector: str
    address: Optional[str] = None
    city: str
    phone: Optional[str] = None
    registered_on: Optional[str] = None

class RunScoreRequest(BaseModel):
    business_id: str
    weeks_of_history: Optional[int] = 12

class IngestSignalRequest(BaseModel):
    business_id: str
    signal_type: str
    signal_source: str
    numeric_value: Optional[float] = None
    text_value: Optional[str] = None
    json_payload: Optional[dict] = None
    is_mock: bool = False

class InsightRequest(BaseModel):
    business_id: Optional[str] = None
    revenue_series: Optional[list] = None
    filing_history: Optional[list] = None
    payment_delays: Optional[list] = None
    sector: Optional[str] = "services"
    state: Optional[str] = "MH"

class AgentReportApproveRequest(BaseModel):
    edited_text: Optional[str] = None

class PhoneSendRequest(BaseModel):
    phone_number: Optional[str] = None

class AgentSubmitRequest(BaseModel):
    business_id: str
    agent_id: Optional[str] = None
    visit_date: Optional[str] = None
    visit_time: Optional[str] = None
    gps_lat: Optional[float] = None
    gps_lng: Optional[float] = None
    checklist: Optional[list] = None
    checklist_total: Optional[float] = None
    interview_answers: Optional[list] = None
    failure_signal_answers: Optional[list] = None
    photo_urls: Optional[list] = None
    agent_observation: Optional[str] = None


def _require_uuid(value: str, label: str = "ID") -> None:
    """Raise HTTP 400 immediately if value is not a valid UUID."""
    try:
        uuid.UUID(str(value))
    except ValueError:
        raise HTTPException(400, f"Invalid {label} format.")


# ── Helper: DB query with mock fallback ───────────────────────────────────

async def db_fetchall(query: str, *args) -> list:
    if db_pool is None:
        return []
    try:
        async with db_pool.acquire() as conn:
            return await conn.fetch(query, *args)
    except Exception as exc:
        logger.error("DB query failed: %s", exc)
        raise HTTPException(503, "Database temporarily unavailable")


async def db_fetchone(query: str, *args):
    if db_pool is None:
        return None
    try:
        async with db_pool.acquire() as conn:
            return await conn.fetchrow(query, *args)
    except Exception as exc:
        logger.error("DB query failed: %s", exc)
        raise HTTPException(503, "Database temporarily unavailable")


async def db_execute(query: str, *args):
    if db_pool is None:
        return
    try:
        async with db_pool.acquire() as conn:
            await conn.execute(query, *args)
    except Exception as exc:
        logger.error("DB execute failed: %s", exc)
        raise HTTPException(503, "Database temporarily unavailable")


# ── AUTH ───────────────────────────────────────────────────────────────────

@app.post("/api/auth/login")
async def login(body: LoginRequest):
    if db_pool is None:
        if body.api_key:
            return {"client_id": "mock", "name": "Mock Client", "token": body.api_key}
        raise HTTPException(401, "Invalid API key")

    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT id, name FROM nbfc_clients WHERE api_key = $1", body.api_key
        )
        if not row:
            raise HTTPException(401, "Invalid API key")
        return {"client_id": str(row["id"]), "name": row["name"], "token": body.api_key}


@app.post("/api/nbfc/request-access")
async def request_access(body: AccessRequest):
    ref_id = "REF-" + uuid.uuid4().hex[:8].upper()

    if db_pool:
        async with db_pool.acquire() as conn:
            try:
                await conn.execute(
                    """
                    INSERT INTO access_requests (name, email, organisation, aum_cr, reference_id)
                    VALUES ($1,$2,$3,$4,$5)
                    """,
                    body.name, body.email, body.organisation, body.aum_cr, ref_id,
                )
            except Exception:
                pass  # duplicate email — still return success

    logger.info(f"Access request from {body.email} ({body.organisation}), ref={ref_id}")
    return {"message": "Request received. Our team will be in touch within 24 hours.", "reference_id": ref_id}


# ── BUSINESSES ─────────────────────────────────────────────────────────────

@app.get("/api/businesses")
async def list_businesses(user: User = Depends(require_manager_or_above)):
    if db_pool is None:
        return MOCK_BUSINESSES

    try:
        async with db_pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT b.id, b.name, b.gstin, b.city, b.sector,
                       s.bvi_score, s.prev_bvi, s.fdp,
                       s.trajectory, s.prev_trajectory,
                       s.sub_fd, s.sub_rm, s.sub_ce, s.sub_os, s.sub_mp
                FROM businesses b
                LEFT JOIN LATERAL (
                    SELECT * FROM scores_history
                    WHERE business_id = b.id
                    ORDER BY scored_at DESC LIMIT 1
                ) s ON true
                WHERE b.is_active = true
                ORDER BY b.id
                """
            )
    except Exception as exc:
        logger.error("list_businesses DB query failed: %s", exc)
        raise HTTPException(503, "Database temporarily unavailable")

    if not rows:
        return MOCK_BUSINESSES

    result = []
    for r in rows:
        mock = next((m for m in MOCK_BUSINESSES if m["id"] == r["id"]), None)
        result.append({
            "id": r["id"],
            "name": r["name"],
            "gstin": r["gstin"],
            "city": r["city"],
            "sector": r["sector"],
            "bvi":     int(r["bvi_score"])  if r["bvi_score"]  is not None else (mock["bvi"]     if mock else 50),
            "prevBvi": int(r["prev_bvi"])   if r["prev_bvi"]   is not None else (mock["prevBvi"] if mock else 50),
            "traj":    r["trajectory"]      or (mock["traj"]     if mock else "STABLE"),
            "prevTraj":r["prev_trajectory"] or (mock["prevTraj"] if mock else "STABLE"),
            "fdp":     float(r["fdp"])      if r["fdp"]        is not None else (mock["fdp"]     if mock else 0.3),
            "sub": {
                "fd": float(r["sub_fd"]) if r["sub_fd"] is not None else (mock["sub"]["fd"] if mock else 10.0),
                "rm": float(r["sub_rm"]) if r["sub_rm"] is not None else (mock["sub"]["rm"] if mock else 12.5),
                "ce": float(r["sub_ce"]) if r["sub_ce"] is not None else (mock["sub"]["ce"] if mock else 10.0),
                "os": float(r["sub_os"]) if r["sub_os"] is not None else (mock["sub"]["os"] if mock else 10.0),
                "mp": float(r["sub_mp"]) if r["sub_mp"] is not None else (mock["sub"]["mp"] if mock else 7.5),
            },
        })
    return result


@app.get("/api/businesses/trajectory-changes")
async def trajectory_changes(user: User = Depends(require_manager_or_above)):
    if db_pool is None:
        return MOCK_TRAJECTORY_SHIFTS

    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT DISTINCT ON (business_id) business_id, trajectory, prev_trajectory
            FROM scores_history
            WHERE prev_trajectory IS NOT NULL
              AND trajectory <> prev_trajectory
            ORDER BY business_id, scored_at DESC
            """
        )

    if not rows:
        return MOCK_TRAJECTORY_SHIFTS

    return [
        {"biz": r["business_id"], "from": r["prev_trajectory"], "to": r["trajectory"]}
        for r in rows
    ]


@app.post("/api/business/register")
async def register_business(body: RegisterBusinessRequest, user: User = Depends(require_manager_or_above)):
    biz_id = "b" + uuid.uuid4().hex[:8]

    if db_pool:
        async with db_pool.acquire() as conn:
            try:
                registered = None
                if body.registered_on:
                    from datetime import date
                    registered = date.fromisoformat(body.registered_on)

                await conn.execute(
                    """
                    INSERT INTO businesses
                      (id, gstin, name, owner_name, sector, address, city, phone, registered_on)
                    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
                    """,
                    biz_id, body.gstin, body.name, body.owner_name,
                    body.sector, body.address, body.city, body.phone, registered,
                )
            except asyncpg.UniqueViolationError:
                raise HTTPException(409, f"GSTIN {body.gstin} already registered")

    return {"business_id": biz_id}


@app.get("/api/business/{biz_id}/latest-score")
async def latest_score(biz_id: str, user: User = Depends(require_manager_or_above)):
    mock = next((m for m in MOCK_BUSINESSES if m["id"] == biz_id), None)

    if db_pool is None:
        if not mock:
            raise HTTPException(404, "Business not found")
        return mock

    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT b.id, b.name, b.gstin, b.city, b.sector,
                   s.bvi_score, s.prev_bvi, s.fdp,
                   s.trajectory, s.prev_trajectory,
                   s.sub_fd, s.sub_rm, s.sub_ce, s.sub_os, s.sub_mp, s.scored_at
            FROM businesses b
            LEFT JOIN LATERAL (
                SELECT * FROM scores_history
                WHERE business_id = b.id
                ORDER BY scored_at DESC LIMIT 1
            ) s ON true
            WHERE b.id = $1
            """,
            biz_id,
        )

    if not row:
        if mock:
            return mock
        raise HTTPException(404, "Business not found")

    return {
        "id": row["id"],
        "name": row["name"],
        "gstin": row["gstin"],
        "city": row["city"],
        "sector": row["sector"],
        "bvi":     int(row["bvi_score"])     if row["bvi_score"]     is not None else (mock["bvi"]     if mock else 50),
        "prevBvi": int(row["prev_bvi"])      if row["prev_bvi"]      is not None else (mock["prevBvi"] if mock else 50),
        "traj":    row["trajectory"]         or (mock["traj"]     if mock else "STABLE"),
        "prevTraj":row["prev_trajectory"]    or (mock["prevTraj"] if mock else "STABLE"),
        "fdp":     float(row["fdp"])         if row["fdp"]           is not None else (mock["fdp"]     if mock else 0.3),
        "scored_at": row["scored_at"].isoformat() if row["scored_at"] else None,
        "sub": {
            "fd": float(row["sub_fd"]) if row["sub_fd"] is not None else (mock["sub"]["fd"] if mock else 10.0),
            "rm": float(row["sub_rm"]) if row["sub_rm"] is not None else (mock["sub"]["rm"] if mock else 12.5),
            "ce": float(row["sub_ce"]) if row["sub_ce"] is not None else (mock["sub"]["ce"] if mock else 10.0),
            "os": float(row["sub_os"]) if row["sub_os"] is not None else (mock["sub"]["os"] if mock else 10.0),
            "mp": float(row["sub_mp"]) if row["sub_mp"] is not None else (mock["sub"]["mp"] if mock else 7.5),
        },
    }


@app.get("/api/business/{biz_id}/history")
async def bvi_history(biz_id: str, weeks: int = 12, user: User = Depends(require_manager_or_above)):
    if db_pool is None:
        hist = MOCK_HISTORY.get(biz_id, [50] * weeks)
        return [{"scored_at": None, "bvi_score": v, "fdp": 0.3, "trajectory": "STABLE"} for v in hist[-weeks:]]

    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT scored_at, bvi_score, fdp, trajectory
            FROM scores_history
            WHERE business_id = $1
            ORDER BY scored_at ASC
            LIMIT $2
            """,
            biz_id, weeks,
        )

    if not rows:
        hist = MOCK_HISTORY.get(biz_id, [50] * weeks)
        return [{"scored_at": None, "bvi_score": v, "fdp": 0.3, "trajectory": "STABLE"} for v in hist[-weeks:]]

    return [
        {
            "scored_at": r["scored_at"].isoformat() if r["scored_at"] else None,
            "bvi_score": int(r["bvi_score"]),
            "fdp": float(r["fdp"]),
            "trajectory": r["trajectory"],
        }
        for r in rows
    ]


# ── SIGNALS ────────────────────────────────────────────────────────────────

@app.post("/api/signals/ingest")
@limiter.limit("30/minute")
async def ingest_signal(request: Request, body: IngestSignalRequest, user: User = Depends(require_manager_or_above)):
    if db_pool:
        async with db_pool.acquire() as conn:
            import json
            await conn.execute(
                """
                INSERT INTO signal_readings
                  (business_id, signal_type, signal_source, numeric_value, text_value, json_payload, is_mock)
                VALUES ($1,$2,$3,$4,$5,$6,$7)
                """,
                body.business_id, body.signal_type, body.signal_source,
                body.numeric_value, body.text_value,
                json.dumps(body.json_payload) if body.json_payload else None,
                body.is_mock,
            )
    return {"ok": True}


@app.get("/api/signals/live-feed")
async def live_feed():
    if db_pool is None:
        return MOCK_TICKER

    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT a.severity, a.alert_type, b.name, a.created_at
            FROM alerts a
            JOIN businesses b ON b.id = a.business_id
            ORDER BY a.created_at DESC
            LIMIT 10
            """
        )

    if not rows:
        return MOCK_TICKER

    sev_map = {"crit": "crit", "warn": "warn", "pos": "pos"}
    label_map = {
        "revenue_cliff": "Revenue Cliff", "revenue_spike": "Revenue Spike",
        "sentiment_drop": "Sentiment Collapse", "gst_miss": "GST Filing Miss",
        "hiring_surge": "Hiring Surge", "hiring_freeze": "Hiring Freeze",
        "supplier_stress": "Supplier Payment Stress",
    }
    result = []
    for r in rows:
        created = r["created_at"]
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        mins_ago = int((datetime.now(timezone.utc) - created).total_seconds() / 60)
        ago = f"{mins_ago} min ago" if mins_ago < 60 else f"{mins_ago // 60}h ago"
        label = label_map.get(r["alert_type"], r["alert_type"])
        result.append({
            "sev": sev_map.get(r["severity"], "warn"),
            "text": f"{r['name']} · {label}",
            "ago": ago,
        })
    return result


# ── SCORING ────────────────────────────────────────────────────────────────

@app.post("/api/score/run")
async def run_score(body: RunScoreRequest, user: User = Depends(require_manager_or_above)):
    from scoring.rules import SignalBundle, run_scoring_engine

    if db_pool is None:
        mock = next((m for m in MOCK_BUSINESSES if m["id"] == body.business_id), None)
        if mock:
            return mock
        raise HTTPException(404, "Business not found")

    async with db_pool.acquire() as conn:
        signals = await conn.fetch(
            """
            SELECT signal_type, numeric_value, text_value
            FROM signal_readings
            WHERE business_id = $1
            ORDER BY recorded_at DESC
            LIMIT 200
            """,
            body.business_id,
        )
        prev = await conn.fetchrow(
            """
            SELECT bvi_score, trajectory
            FROM scores_history WHERE business_id = $1
            ORDER BY scored_at DESC LIMIT 1
            """,
            body.business_id,
        )

    bundle = SignalBundle(business_id=body.business_id)
    if prev:
        bundle.prev_bvi = float(prev["bvi_score"])
        bundle.prev_trajectory = prev["trajectory"]

    for s in signals:
        t = s["signal_type"]
        v = s["numeric_value"]
        if t == "gst_revenue" and v is not None:
            bundle.gst_revenues.append(float(v))
        elif t == "epfo_count" and v is not None:
            bundle.epfo_counts.append(int(v))
        elif t == "sentiment_score" and v is not None:
            bundle.sentiment_scores.append(float(v))
        elif t == "payment_days" and v is not None:
            bundle.payment_days.append(float(v))
        elif t == "gst_filed":
            bundle.gst_filed.append(s["text_value"] == "true")

    result = run_scoring_engine(bundle)
    week_num = datetime.now(timezone.utc).isocalendar()[1]

    if db_pool:
        async with db_pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO scores_history
                  (business_id, bvi_score, prev_bvi, fdp, trajectory, prev_trajectory,
                   sub_fd, sub_rm, sub_ce, sub_os, sub_mp, week_number)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
                """,
                body.business_id,
                result["bvi"], result["prevBvi"], result["fdp"],
                result["trajectory"], result["prevTrajectory"],
                result["sub"]["fd"], result["sub"]["rm"], result["sub"]["ce"],
                result["sub"]["os"], result["sub"]["mp"],
                week_num,
            )

    return {
        "id": body.business_id,
        "bvi": result["bvi"],
        "prevBvi": result["prevBvi"],
        "traj": result["trajectory"],
        "prevTraj": result["prevTrajectory"],
        "fdp": result["fdp"],
        "sub": result["sub"],
    }


# ── ALERTS ─────────────────────────────────────────────────────────────────

@app.get("/api/alerts")
async def list_alerts(
    severity: Optional[str] = None,
    unresolved_only: bool = True,
    user: User = Depends(require_manager_or_above),
):
    if db_pool is None:
        alerts = MOCK_ALERTS
        if severity:
            # filter by sev using ALERT_TYPES mapping
            sev_types = {
                "crit": {"revenue_cliff", "gst_miss"},
                "warn": {"sentiment_drop", "hiring_freeze", "supplier_stress"},
                "pos":  {"revenue_spike", "hiring_surge"},
            }
            allowed = sev_types.get(severity, set())
            alerts = [a for a in alerts if a["type"] in allowed]
        return alerts

    conditions = []
    params: list[Any] = []

    if unresolved_only:
        conditions.append("a.resolved = false")
    if severity:
        params.append(severity)
        conditions.append(f"a.severity = ${len(params)}")

    where = "WHERE " + " AND ".join(conditions) if conditions else ""

    try:
        async with db_pool.acquire() as conn:
            rows = await conn.fetch(
                f"""
                SELECT a.id, a.business_id, a.alert_type, a.severity,
                       a.date_formatted, a.week_number, a.action_text
                FROM alerts a
                {where}
                ORDER BY a.created_at DESC
                LIMIT 50
                """,
                *params,
            )
    except Exception as exc:
        logger.error("list_alerts DB query failed: %s", exc)
        raise HTTPException(503, "Database temporarily unavailable")

    if not rows:
        return MOCK_ALERTS

    return [
        {
            "id": str(r["id"]),
            "biz": r["business_id"],
            "type": r["alert_type"],
            "date": r["date_formatted"] or "",
            "week": r["week_number"] or 0,
            "action": r["action_text"] or "",
        }
        for r in rows
    ]


@app.patch("/api/alerts/{alert_id}/resolve")
async def resolve_alert(alert_id: str, user: User = Depends(require_manager_or_above)):
    _require_uuid(alert_id, "alert ID")
    if db_pool:
        async with db_pool.acquire() as conn:
            await conn.execute(
                "UPDATE alerts SET resolved = true, resolved_at = NOW() WHERE id = $1",
                alert_id,
            )
    return {"ok": True}


# ── FIELD AGENT ────────────────────────────────────────────────────────────

@app.post("/api/agent/submit")
@limiter.limit("10/minute")
async def agent_submit(request: Request, body: AgentSubmitRequest, bg: BackgroundTasks, user: User = Depends(require_field_agent)):
    import json

    business_id = body.business_id.strip().lower()
    report_id = str(uuid.uuid4())
    scheduled_send_at = datetime.now(timezone.utc) + timedelta(hours=24)

    if db_pool:
        async with db_pool.acquire() as conn:
            visit_date = None
            visit_time = None
            try:
                if body.visit_date:
                    from datetime import date
                    visit_date = date.fromisoformat(body.visit_date)
                if body.visit_time:
                    from datetime import time
                    h, m = body.visit_time[:5].split(":")
                    visit_time = time(int(h), int(m))
            except Exception:
                pass

            await conn.execute(
                """
                INSERT INTO field_agent_reports
                  (id, business_id, agent_id, visit_date, visit_time,
                   gps_lat, gps_lng, checklist, checklist_total,
                   interview_answers, failure_signal_answers, photo_urls,
                   agent_observation, status, scheduled_send_at)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'DRAFT',$14)
                """,
                report_id,
                business_id,
                body.agent_id,
                visit_date,
                visit_time,
                body.gps_lat,
                body.gps_lng,
                json.dumps(body.checklist) if body.checklist else None,
                body.checklist_total,
                json.dumps(body.interview_answers) if body.interview_answers else None,
                json.dumps(body.failure_signal_answers) if body.failure_signal_answers else None,
                json.dumps(body.photo_urls) if body.photo_urls else None,
                body.agent_observation,
                scheduled_send_at,
            )

    if body.agent_observation:
        body.agent_observation = sanitise_ai_input(body.agent_observation)

    bg.add_task(_run_claude_report, report_id, body)


    return {
        "report_id": report_id,
        "scheduled_send_at": scheduled_send_at.isoformat(),
    }


@app.get("/api/agent/report/{report_id}")
async def get_report(report_id: str, user: User = Depends(require_field_agent)):
    _require_uuid(report_id, "report ID")

    if db_pool is None:
        return {
            "report_id": report_id,
            "status": "PENDING",
            "report_text": None,
            "ai_report_draft": None,
            "error_message": None,
            "checklist_total": None,
            "scheduled_send_at": None,
        }

    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                SELECT id, status, ai_report_draft, report_text, error_message,
                       edited_report, checklist_total, scheduled_send_at,
                       completed_at, sent_at, business_id, agent_id
                FROM field_agent_reports WHERE id = $1
                """,
                report_id,
            )
    except Exception as e:
        logger.error(f"DB error fetching report {report_id}: {e}")
        raise HTTPException(503, "Database error — please retry")

    if not row:
        raise HTTPException(404, "Report not found")

    # report_text is canonical; fall back to ai_report_draft for pre-migration rows
    text = row["report_text"] or row["ai_report_draft"]

    return {
        "report_id": str(row["id"]),
        "status": row["status"],
        "report_text": text,
        "ai_report_draft": text,          # backward compat for ReportPreview
        "error_message": row["error_message"],
        "edited_report": row["edited_report"],
        "checklist_total": float(row["checklist_total"]) if row["checklist_total"] else None,
        "scheduled_send_at": row["scheduled_send_at"].isoformat() if row["scheduled_send_at"] else None,
        "completed_at": row["completed_at"].isoformat() if row["completed_at"] else None,
        "sent_at": row["sent_at"].isoformat() if row["sent_at"] else None,
        "business_id": row["business_id"],
        "agent_id": row["agent_id"],
    }


@app.post("/api/agent/report/{report_id}/approve")
async def approve_report(report_id: str, body: AgentReportApproveRequest, user: User = Depends(require_field_agent)):
    _require_uuid(report_id, "report ID")
    if db_pool:
        async with db_pool.acquire() as conn:
            await conn.execute(
                """
                UPDATE field_agent_reports
                SET status = 'SCHEDULED',
                    edited_report = COALESCE($2, edited_report)
                WHERE id = $1
                """,
                report_id, body.edited_text,
            )
    return {"status": "SCHEDULED"}


@app.post("/api/agent/report/{report_id}/send")
async def send_report(
    report_id: str,
    body: Optional[PhoneSendRequest] = Body(default=None),
    user: User = Depends(require_field_agent),
):
    _require_uuid(report_id, "report ID")
    phone = body.phone_number if body else None

    if phone:
        if not re.match(r"^\+[1-9]\d{9,14}$", phone):
            raise HTTPException(422, "Invalid phone number format. Use international format: +91XXXXXXXXXX")

    if not db_pool:
        if phone:
            return {"sent": True, "phone_masked": f"+XX XXXX XXXX{phone[-4:]}"}
        return {"status": "SENT", "sent_at": datetime.now(timezone.utc).isoformat()}

    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT status, report_text, ai_report_draft, edited_report, business_id
            FROM field_agent_reports WHERE id = $1
            """,
            report_id,
        )

    if not row:
        raise HTTPException(404, "Report not found")

    if phone:
        if row["status"] != "COMPLETED":
            raise HTTPException(400, "Report is not ready yet. Wait for generation.")

        report_text = row["edited_report"] or row["report_text"] or row["ai_report_draft"] or ""
        if len(report_text) > 1500:
            report_text = report_text[:1497] + "...\n\n[Full report in PRAGMA dashboard]"

        sent = await send_whatsapp_message(phone, report_text)
        if not sent:
            raise HTTPException(502, "WhatsApp delivery failed. Ensure WHATSAPP_TOKEN is configured in environment.")

        last4 = phone[-4:]
        masked = f"+XX XXXX XXXX{last4}"
        logger.info("Report %s WhatsApp sent to %s", report_id, masked)
        return {"sent": True, "phone_masked": masked}

    # Legacy path: no phone number — mark as SENT
    text = row["edited_report"] or row["report_text"] or row["ai_report_draft"] or ""
    logger.info("[SEND NOW] Report %s for %s:\n%s", report_id, row["business_id"], text[:200])
    async with db_pool.acquire() as conn:
        await conn.execute(
            "UPDATE field_agent_reports SET status='SENT', sent_at=NOW() WHERE id=$1",
            report_id,
        )
    return {"status": "SENT", "sent_at": datetime.now(timezone.utc).isoformat()}


@app.post("/api/agent/report/{report_id}/regenerate", status_code=202)
async def regenerate_report(
    report_id: str,
    bg: BackgroundTasks,
    user: User = Depends(require_field_agent),
):
    _require_uuid(report_id, "report ID")
    import json as _json

    if not db_pool:
        raise HTTPException(503, "Database not available")

    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT status, business_id, agent_id, visit_date, visit_time,
                   gps_lat, gps_lng, checklist, checklist_total,
                   interview_answers, failure_signal_answers, photo_urls,
                   agent_observation
            FROM field_agent_reports WHERE id = $1
            """,
            report_id,
        )

    if not row:
        raise HTTPException(404, "Report not found")

    if row["status"] in ("PENDING", "COMPLETED"):
        raise HTTPException(400, f"Report is already {row['status']} — regeneration not needed")

    async with db_pool.acquire() as conn:
        await conn.execute(
            """
            UPDATE field_agent_reports
            SET status = 'PENDING',
                error_message = NULL,
                report_text = NULL,
                ai_report_draft = NULL,
                completed_at = NULL
            WHERE id = $1
            """,
            report_id,
        )

    def _parse(val):
        if val is None:
            return None
        if isinstance(val, str):
            try:
                return _json.loads(val)
            except Exception:
                return None
        return val

    form_body = AgentSubmitRequest(
        business_id=row["business_id"] or "",
        agent_id=row["agent_id"],
        visit_date=str(row["visit_date"]) if row["visit_date"] else None,
        visit_time=str(row["visit_time"]) if row["visit_time"] else None,
        gps_lat=row["gps_lat"],
        gps_lng=row["gps_lng"],
        checklist=_parse(row["checklist"]),
        checklist_total=row["checklist_total"],
        interview_answers=_parse(row["interview_answers"]),
        failure_signal_answers=_parse(row["failure_signal_answers"]),
        photo_urls=_parse(row["photo_urls"]),
        agent_observation=row["agent_observation"],
    )
    bg.add_task(_run_claude_report, report_id, form_body)
    return {"report_id": report_id, "status": "PENDING", "message": "Regeneration started"}


# ── UPLOAD ─────────────────────────────────────────────────────────────────

@app.post("/api/upload/photo")
@limiter.limit("20/minute")
async def upload_photo(
    request: Request,
    file: UploadFile = File(...),
    user: User = Depends(require_field_agent),
):
    content = await file.read()
    ext = Path(file.filename or "photo.jpg").suffix or ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"
    storage_path = f"reports/{user.id}/{filename}"
    content_type = file.content_type or "image/jpeg"

    try:
        sb = _supabase_storage_client()
        sb.storage.from_("field-agent-photos").upload(
            path=storage_path,
            file=content,
            file_options={"content-type": content_type},
        )
        signed = sb.storage.from_("field-agent-photos").create_signed_url(
            storage_path, expires_in=3600
        )
        url = signed.get("signedURL") or signed.get("signed_url") or ""
        return {
            "url": url,
            "note": "Photos are securely stored and links expire after 1 hour. Re-open the report to get a fresh link.",
        }
    except Exception as exc:
        logger.error("Supabase Storage upload failed: %s", exc)
        # Fallback: local storage
        dest = UPLOAD_DIR / filename
        dest.write_bytes(content)
        return {"url": f"/uploads/{filename}"}


# ── BACKGROUND: Claude report generation ──────────────────────────────────

CLAUDE_SYSTEM = """You are a senior business analyst at PRAGMA, a financial intelligence firm in India.
You write professional field visit reports based on data collected by field agents.
Your reports sound like they were written by an experienced human analyst after a personal visit.
Never mention AI, Claude, algorithms, or technology.
Write in clear, professional English with a warm but authoritative tone.
Be specific — reference actual observations and answers from the data provided.
Be honest about both strengths and concerns.
Structure: opening overview paragraph, 3-4 finding paragraphs, closing recommendation paragraph.
Length: 380-450 words exactly."""


def _build_report_prompt(body: AgentSubmitRequest) -> str:
    parts = [f"FIELD VISIT REPORT — Business ID: {body.business_id}"]

    if body.visit_date:
        parts.append(f"Visit Date: {body.visit_date}  Time: {body.visit_time or 'N/A'}")
    if body.gps_lat and body.gps_lng:
        parts.append(f"GPS: {body.gps_lat:.4f}, {body.gps_lng:.4f}")

    if body.checklist_total is not None:
        parts.append(f"\n22-POINT CHECKLIST SCORE: {body.checklist_total}/22")

    if body.interview_answers:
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
        for i, (q, a) in enumerate(zip(questions, body.interview_answers), 1):
            if a and str(a).strip():
                parts.append(f"Q{i} ({q}): {a}")

    if body.failure_signal_answers:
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
        for i, (q, a) in enumerate(zip(fs_questions, body.failure_signal_answers), 1):
            if a and str(a).strip():
                parts.append(f"FS{i} ({q}): {a}")

    if body.agent_observation:
        parts.append(f"\nAGENT OBSERVATION:\n{body.agent_observation}")

    return "\n".join(parts)


async def _run_claude_report(report_id: str, body: AgentSubmitRequest):
    try:
        report_text = await generate_field_report(body.dict())
        if db_pool:
            async with db_pool.acquire() as conn:
                await conn.execute(
                    """
                    UPDATE field_agent_reports
                    SET status = 'COMPLETED',
                        report_text = $1,
                        ai_report_draft = $1,
                        completed_at = NOW()
                    WHERE id = $2
                    """,
                    report_text, report_id,
                )
        logger.info(f"Claude report generated for {report_id} ({len(report_text)} chars)")

    except Exception as e:
        logger.error(f"Claude report generation failed for {report_id}: {e}")
        if db_pool:
            async with db_pool.acquire() as conn:
                await conn.execute(
                    """
                    UPDATE field_agent_reports
                    SET status = 'FAILED',
                        error_message = $1
                    WHERE id = $2
                    """,
                    str(e), report_id,
                )


# ── INSIGHT PIPELINE ──────────────────────────────────────────────────────

def _run_insight_pipeline(
    revenue_series: list,
    filing_history: list,
    payment_delays: list,
    sector: str,
    state: str,
    data_source: str,
    business_id: str = None,
    live_gst_compliance: float = None,
) -> dict:
    """Execute signals → anomalies → bvi → actions and return full output.

    If live_gst_compliance is provided it overrides the filing-consistency proxy
    inside compute_bvi and upgrades data_source to "live" or "partial".
    """
    from scoring.signals import compute_all_signals
    from scoring.anomalies import run_all_detectors
    from scoring.bvi import compute_bvi
    from scoring.actions import generate_actions

    business_data = {
        "revenue_series": revenue_series,
        "filing_history": filing_history,
        "payment_delays": payment_delays,
    }

    signals = compute_all_signals(business_data)
    anomalies = run_all_detectors(signals, revenue_series)
    bvi_out = compute_bvi(
        signals, anomalies, sector, state,
        revenue_series=revenue_series,
        data_source=data_source,
        _live_gst_compliance=live_gst_compliance,
    )
    actions = generate_actions(bvi_out, anomalies)

    return {
        "signals":     signals,
        "anomalies":   anomalies,
        "score":       {
            "bvi":            bvi_out["bvi"],
            "bvi_rule_based": bvi_out["bvi_rule_based"],
            "fdp":            bvi_out["fdp"],
            "trajectory":     bvi_out["trajectory"],
            "sub_scores":     bvi_out["sub_scores"],
            "ml_adjusted":    bvi_out["ml_adjusted"],
        },
        "actions":     actions,
        "confidence":  signals.get("data_completeness", 0.0),
        "data_source": bvi_out.get("data_source", data_source),
    }


@app.post("/api/insight")
@limiter.limit("5/minute")
async def insight(request: Request, body: InsightRequest, user: User = Depends(require_manager_or_above)):
    from scoring.signals import compute_all_signals
    from scoring.anomalies import run_all_detectors
    from scoring.bvi import compute_bvi
    from scoring.actions import generate_actions

    revenue_series: list = []
    filing_history: list = []
    payment_delays: list = []
    sector = body.sector or "services"
    state = body.state or "MH"
    data_source = "live"
    business_id = body.business_id or "unknown"

    if body.business_id and DEMO_MODE:
        from services.simulation import generate_business_profile
        profile = generate_business_profile(body.business_id)
        revenue_series = profile["monthly_revenue"]
        filing_history = profile["filing_history"]
        payment_delays = profile["payment_delays"]
        sector = profile["sector"]
        state = profile["state"]
        data_source = "simulated"

    elif body.business_id and not DEMO_MODE:
        if db_pool:
            async with db_pool.acquire() as conn:
                rows = await conn.fetch(
                    """
                    SELECT signal_type, numeric_value, text_value, json_payload
                    FROM signal_readings
                    WHERE business_id = $1
                    ORDER BY recorded_at DESC LIMIT 200
                    """,
                    body.business_id,
                )
            for r in rows:
                t = r["signal_type"]
                v = r["numeric_value"]
                if t == "gst_revenue" and v is not None:
                    revenue_series.append(float(v))
                elif t == "payment_days" and v is not None:
                    payment_delays.append(int(v))
                elif t == "gst_filed" and r["text_value"]:
                    import json as _json
                    filing_history.append({
                        "period": "042026",
                        "status": "Filed" if r["text_value"] == "true" else "Not Filed",
                    })
            data_source = "live" if (revenue_series or filing_history) else "partial"

    # Direct data provided overrides everything
    if body.revenue_series:
        revenue_series = body.revenue_series
        data_source = "live" if not body.business_id else data_source

    if body.filing_history:
        filing_history = body.filing_history

    if body.payment_delays:
        payment_delays = body.payment_delays

    # Check for live GST compliance signal in DB
    live_gst = None
    if business_id and db_pool:
        async with db_pool.acquire() as conn:
            gst_row = await conn.fetchrow(
                """
                SELECT numeric_value FROM signal_readings
                WHERE business_id = $1 AND signal_type = 'gst_compliance'
                ORDER BY recorded_at DESC LIMIT 1
                """,
                business_id,
            )
        if gst_row and gst_row["numeric_value"] is not None:
            live_gst = float(gst_row["numeric_value"])
            if data_source == "simulated":
                data_source = "partial"
            else:
                data_source = "live"

    pipeline = _run_insight_pipeline(
        revenue_series, filing_history, payment_delays,
        sector, state, data_source,
        business_id=business_id,
        live_gst_compliance=live_gst,
    )

    return {
        "business_id": business_id,
        **pipeline,
        "demo_mode": DEMO_MODE,
    }


# ── DEMO ENDPOINTS ─────────────────────────────────────────────────────────

@app.get("/api/demo/businesses")
async def demo_businesses():
    from services.simulation import get_all_simulated_businesses

    profiles = get_all_simulated_businesses()
    results = []
    for p in profiles:
        pipeline = _run_insight_pipeline(
            p["monthly_revenue"], p["filing_history"], p["payment_delays"],
            p["sector"], p["state"], "simulated",
        )
        results.append({
            "business_id":   p["business_id"],
            "business_name": p["business_name"],
            "sector":        p["sector"],
            "state":         p["state"],
            "gstin":         p["gstin"],
            "profile_type":  p["profile_type"],
            "bvi":           pipeline["score"]["bvi"],
            "fdp":           pipeline["score"]["fdp"],
            "trajectory":    pipeline["score"]["trajectory"],
            "confidence":    pipeline["confidence"],
            "simulated":     True,
        })
    return results


@app.get("/api/demo/business/{business_id}")
async def demo_business(business_id: str):
    from services.simulation import generate_business_profile

    profile = generate_business_profile(business_id)
    pipeline = _run_insight_pipeline(
        profile["monthly_revenue"], profile["filing_history"], profile["payment_delays"],
        profile["sector"], profile["state"], "simulated",
    )

    return {
        "business_id":   profile["business_id"],
        "business_name": profile["business_name"],
        "sector":        profile["sector"],
        "state":         profile["state"],
        "gstin":         profile["gstin"],
        "profile_type":  profile["profile_type"],
        "monthly_revenue": profile["monthly_revenue"],
        **pipeline,
        "demo_mode": DEMO_MODE,
    }


@app.get("/api/demo/business/{business_id}/history")
async def demo_business_history(business_id: str):
    """Generate 12-week BVI history with seeded noise and anomaly markers."""
    import random as _rng_mod
    from services.simulation import generate_business_profile
    from scoring.signals import compute_all_signals
    from scoring.anomalies import run_all_detectors
    from scoring.bvi import compute_bvi

    profile = generate_business_profile(business_id)
    base_revenue = profile["monthly_revenue"]
    sector = profile["sector"]
    state = profile["state"]
    filing = profile["filing_history"]
    delays = profile["payment_delays"]

    rng = _rng_mod.Random(business_id + "_history")
    weeks = []
    bvi_history = []
    anomaly_markers = []

    for week_idx in range(12):
        # Shift revenue window by ±1-3 values using seeded noise
        shift = rng.randint(0, 3)
        rev_slice = base_revenue[shift:shift + 9] if len(base_revenue) > shift + 1 else base_revenue
        noise_factor = 1 + rng.uniform(-0.03, 0.03)
        rev_shifted = [r * noise_factor for r in rev_slice]

        biz_data = {
            "revenue_series": rev_shifted,
            "filing_history": filing,
            "payment_delays": delays,
        }
        signals = compute_all_signals(biz_data)
        anomalies = run_all_detectors(signals, rev_shifted)
        bvi_out = compute_bvi(signals, anomalies, sector, state,
                              revenue_series=rev_shifted, data_source="simulated")

        week_label = f"W{week_idx + 1}"
        weeks.append(week_label)
        bvi_history.append(round(bvi_out["bvi"], 1))

        if anomalies:
            anomaly_markers.append({
                "week": week_label,
                "type": anomalies[0]["type"],
            })

    return {
        "weeks": weeks,
        "bvi_history": bvi_history,
        "anomaly_markers": anomaly_markers,
    }


@app.get("/api/config")
async def get_config():
    """Returns runtime configuration visible to the frontend."""
    return {"demo_mode": DEMO_MODE}


# ── HEALTH + DB TEST (public) ─────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok", "ts": datetime.now(timezone.utc).isoformat()}


@app.get("/api/db-test")
async def db_test():
    if db_pool is None:
        return {"success": False, "error": "No database configured"}
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"success": True}
    except Exception as exc:
        logger.error("DB test failed: %s", exc)
        return {"success": False, "error": "Database unreachable", "detail": str(exc)}


# ── BUSINESSES (plural path — matches Node.js API shape) ──────────────────

@app.get("/api/businesses/{biz_id}")
async def get_business(biz_id: str, user: User = Depends(require_manager_or_above)):
    """Single business detail (plural path, matches Node /api/businesses/:id)."""
    mock = next((m for m in MOCK_BUSINESSES if m["id"] == biz_id), None)

    if db_pool is None:
        if not mock:
            raise HTTPException(404, "Business not found")
        return mock

    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT b.id, b.name, b.gstin, b.city, b.sector,
                   s.bvi_score, s.prev_bvi, s.fdp,
                   s.trajectory, s.prev_trajectory,
                   s.sub_fd, s.sub_rm, s.sub_ce, s.sub_os, s.sub_mp, s.scored_at
            FROM businesses b
            LEFT JOIN LATERAL (
                SELECT * FROM scores_history
                WHERE business_id = b.id
                ORDER BY scored_at DESC LIMIT 1
            ) s ON true
            WHERE b.id = $1
            """,
            biz_id,
        )

    if not row:
        if mock:
            return mock
        raise HTTPException(404, "Business not found")

    return {
        "id": row["id"], "name": row["name"], "gstin": row["gstin"],
        "city": row["city"], "sector": row["sector"],
        "bvi":     int(row["bvi_score"])  if row["bvi_score"]  is not None else (mock["bvi"]     if mock else 50),
        "prevBvi": int(row["prev_bvi"])   if row["prev_bvi"]   is not None else (mock["prevBvi"] if mock else 50),
        "traj":    row["trajectory"]      or (mock["traj"]     if mock else "STABLE"),
        "prevTraj":row["prev_trajectory"] or (mock["prevTraj"] if mock else "STABLE"),
        "fdp":     float(row["fdp"])      if row["fdp"]        is not None else (mock["fdp"]     if mock else 0.3),
        "scored_at": row["scored_at"].isoformat() if row["scored_at"] else None,
        "sub": {
            "fd": float(row["sub_fd"]) if row["sub_fd"] is not None else 10.0,
            "rm": float(row["sub_rm"]) if row["sub_rm"] is not None else 12.5,
            "ce": float(row["sub_ce"]) if row["sub_ce"] is not None else 10.0,
            "os": float(row["sub_os"]) if row["sub_os"] is not None else 10.0,
            "mp": float(row["sub_mp"]) if row["sub_mp"] is not None else 7.5,
        },
    }


class CreateBusinessRequest(BaseModel):
    gstin: str
    name: str
    city: Optional[str] = None
    sector: Optional[str] = None


@app.post("/api/businesses", status_code=201)
async def create_business(body: CreateBusinessRequest, user: User = Depends(require_manager_or_above)):
    """Create a business (plural path, matches Node POST /api/businesses)."""
    biz_id = "b" + uuid.uuid4().hex[:8]
    if db_pool:
        async with db_pool.acquire() as conn:
            try:
                await conn.execute(
                    "INSERT INTO businesses (id, gstin, name, city, sector) VALUES ($1,$2,$3,$4,$5)",
                    biz_id, body.gstin, body.name, body.city, body.sector,
                )
            except asyncpg.UniqueViolationError:
                raise HTTPException(409, f"GSTIN {body.gstin} already registered")
    return {"business": {"id": biz_id, "gstin": body.gstin, "name": body.name, "city": body.city, "sector": body.sector}}


# ── AI INSIGHT (OpenRouter raw-text — ported from Node insight route) ─────

class AIInsightRequest(BaseModel):
    input: str
    business_id: Optional[str] = None
    context: Optional[str] = None


@app.post("/api/ai/insight")
@limiter.limit("5/minute")
async def ai_insight(request: Request, body: AIInsightRequest, bg: BackgroundTasks):
    """Raw-text AI credit risk analysis via OpenRouter (ported from Node.js)."""
    if not body.input or len(body.input.strip()) < 5:
        raise HTTPException(400, "Invalid input — must be at least 5 characters.")

    clean_input = sanitise_ai_input(body.input)
    logger.info("[ai/insight] business_id=%s length=%d", body.business_id or "none", len(clean_input))

    # Fire-and-forget DB insert
    async def _store_input():
        if db_pool:
            async with db_pool.acquire() as conn:
                try:
                    await conn.execute(
                        "INSERT INTO inputs (content, business_id, context) VALUES ($1,$2,$3)",
                        clean_input, body.business_id, body.context,
                    )
                except Exception as exc:
                    logger.error("inputs insert failed: %s", exc)
    bg.add_task(_store_input)

    from services.gemini import generate_insight
    prompt = f"Context: {body.context}\n\nBusiness signal: {clean_input}" if body.context else f"Business signal: {clean_input}"
    try:
        output = await generate_insight(prompt)
    except Exception as exc:
        logger.error("[ai/insight] failed: %s", exc)
        raise HTTPException(500, "AI analysis failed. Please try again.")

    async def _store_output():
        if db_pool:
            import json as _json
            async with db_pool.acquire() as conn:
                try:
                    await conn.execute(
                        "INSERT INTO outputs (content, business_id) VALUES ($1,$2)",
                        _json.dumps(output), body.business_id,
                    )
                except Exception as exc:
                    logger.error("outputs insert failed: %s", exc)
    bg.add_task(_store_output)

    return {"success": True, "output": output}


# ── REPORTS: delivery status ───────────────────────────────────────────────

@app.get("/api/reports/delivery-status")
async def delivery_status(user: User = Depends(require_owner)):
    """List all field agent reports with WhatsApp delivery status (owner only)."""
    if db_pool is None:
        return []

    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT r.id, r.status, r.updated_at,
                   b.name AS business_name,
                   c.phone AS manager_phone
            FROM field_agent_reports r
            LEFT JOIN businesses b ON b.id = r.business_id
            LEFT JOIN nbfc_clients c ON c.role = 'nbfc_manager'
            ORDER BY r.updated_at DESC
            LIMIT 200
            """
        )

    result = []
    for r in rows:
        phone = r["manager_phone"] or ""
        phone_masked = f"+XX XXXX XXXX{phone[-4:]}" if len(phone) >= 4 else "—"
        result.append({
            "report_id": str(r["id"]),
            "business_name": r["business_name"] or "Unknown",
            "status": r["status"],
            "phone_masked": phone_masked,
            "updated_at": r["updated_at"].isoformat() if r["updated_at"] else None,
        })
    return result


# ── MOBILE: loan offer ────────────────────────────────────────────────────

_LOAN_TIERS = [
    {"bvi_min": 75, "trajectories": ("SCALING", "GROWING"), "tier": "Tier 1",
     "max_amount": 5000000, "interest_rate_pct": 12.0, "label": "Premium Credit"},
    {"bvi_min": 50, "trajectories": ("STABLE",),             "tier": "Tier 2",
     "max_amount": 2500000, "interest_rate_pct": 15.0, "label": "Standard Credit"},
    {"bvi_min": 30, "trajectories": None,                    "tier": "Tier 3",
     "max_amount": 1000000, "interest_rate_pct": 18.0, "label": "Micro Credit"},
]


@app.get("/api/mobile/loan-offer/{business_id}")
async def loan_offer(business_id: str, user: User = Depends(get_current_user)):
    from services.simulation import generate_business_profile

    profile = generate_business_profile(business_id) if DEMO_MODE else {}
    pipeline = _run_insight_pipeline(
        profile.get("monthly_revenue", []),
        profile.get("filing_history", []),
        profile.get("payment_delays", []),
        profile.get("sector", "services"),
        profile.get("state", "MH"),
        "simulated" if DEMO_MODE else "live",
    )
    bvi = pipeline["score"]["bvi"]
    trajectory = pipeline["score"]["trajectory"]

    matched = None
    for tier in _LOAN_TIERS:
        if bvi >= tier["bvi_min"]:
            if tier["trajectories"] is None or trajectory in tier["trajectories"]:
                matched = tier
                break

    if matched:
        return {
            "business_id": business_id,
            "eligible": True,
            "tier": matched["tier"],
            "max_amount": matched["max_amount"],
            "interest_rate_pct": matched["interest_rate_pct"],
            "label": matched["label"],
            "reason_if_ineligible": None,
            "bvi_score": round(bvi, 1),
            "trajectory": trajectory,
        }

    return {
        "business_id": business_id,
        "eligible": False,
        "tier": None,
        "max_amount": None,
        "interest_rate_pct": None,
        "label": None,
        "reason_if_ineligible": (
            f"Current BVI of {bvi:.0f} with {trajectory} trajectory "
            "does not meet minimum credit criteria."
        ),
        "bvi_score": round(bvi, 1),
        "trajectory": trajectory,
    }


# ── MOBILE: WhatsApp alert subscriptions ─────────────────────────────────

_ALLOWED_ALERT_TYPES = {"score_drop", "trajectory_change", "loan_offer_update"}
_PHONE_RE = re.compile(r"^\+[1-9]\d{9,14}$")


class AlertSubscribeRequest(BaseModel):
    business_id: str
    phone_number: str
    alert_types: list[str]


class AlertUnsubscribeRequest(BaseModel):
    business_id: str
    phone_number: str


@app.post("/api/mobile/subscribe-alerts")
async def subscribe_alerts(body: AlertSubscribeRequest, user: User = Depends(get_current_user)):
    if not _PHONE_RE.match(body.phone_number):
        raise HTTPException(400, "phone_number must be in E.164 format: +919876543210")
    invalid = set(body.alert_types) - _ALLOWED_ALERT_TYPES
    if invalid or not body.alert_types:
        raise HTTPException(400, f"alert_types must be non-empty subset of: {sorted(_ALLOWED_ALERT_TYPES)}")

    phone_masked = f"+XX XXXX XXXX{body.phone_number[-4:]}"

    if db_pool:
        async with db_pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO msme_alert_subscriptions
                  (business_id, phone_number, alert_types, active, updated_at)
                VALUES ($1, $2, $3, true, NOW())
                ON CONFLICT (business_id, phone_number)
                DO UPDATE SET alert_types = $3, active = true, updated_at = NOW()
                """,
                body.business_id, body.phone_number, body.alert_types,
            )

    return {"subscribed": True, "alert_types": body.alert_types, "phone_masked": phone_masked}


@app.delete("/api/mobile/unsubscribe-alerts")
async def unsubscribe_alerts(body: AlertUnsubscribeRequest, user: User = Depends(get_current_user)):
    if db_pool:
        async with db_pool.acquire() as conn:
            await conn.execute(
                """
                UPDATE msme_alert_subscriptions
                SET active = false, updated_at = NOW()
                WHERE business_id = $1 AND phone_number = $2
                """,
                body.business_id, body.phone_number,
            )
    return {"unsubscribed": True}


# ── CONTACT ───────────────────────────────────────────────────────────────

class ContactRequest(BaseModel):
    name: str
    organisation: str
    email: str
    phone: str
    source: Optional[str] = "pilot"


@app.post("/api/contact")
async def contact(body: ContactRequest, user: User = Depends(get_current_user)):
    logger.info(
        "Contact form: %s <%s> @ %s [%s]",
        body.name, body.email, body.organisation, body.source,
    )
    if db_pool:
        async with db_pool.acquire() as conn:
            try:
                await conn.execute(
                    """
                    INSERT INTO contact_requests (name, organisation, email, phone, source)
                    VALUES ($1,$2,$3,$4,$5)
                    """,
                    body.name, body.organisation, body.email, body.phone, body.source or "pilot",
                )
            except Exception as exc:
                logger.warning("contact_requests insert failed (table may not exist): %s", exc)
    return {"ok": True, "message": "Thanks — we'll be in touch within 24 hours."}


# ── Static file serving ────────────────────────────────────────────────────
# Serves the Vite production build (frontend/dist/).
# In development, do NOT use this — run `npm run dev` in frontend/ instead.
# The Vite dev server (port 5173) proxies /api/* to FastAPI (port 8000) and
# handles JSX transformation + HMR. Serving raw /src/*.jsx via StaticFiles
# breaks because: (1) browsers reject module scripts with text/plain MIME type,
# (2) browsers cannot execute untransformed JSX syntax regardless of MIME type.
#
# Production flow: npm run build → frontend/dist/ → served here.
# Development flow: uvicorn main:app (port 8000) + npm run dev (port 5173).

DIST_DIR = Path(__file__).parent.parent / "frontend" / "dist"

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

if DIST_DIR.exists():
    # Hashed JS/CSS assets emitted by Vite build — served with correct MIME types.
    app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets")), name="assets")

    # SPA catch-all: any path not matched by an /api/* route or /assets/* returns
    # index.html so React Router can handle client-side navigation.
    @app.get("/{full_path:path}")
    async def spa_fallback(full_path: str):
        candidate = DIST_DIR / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(DIST_DIR / "index.html"))


# ── Entry point ────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
