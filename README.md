# PRAGMA — SME Future Intelligence Layer

Post-disbursement MSME monitoring and early warning system for NBFCs in India.

## Architecture

Single FastAPI server serves:
- React frontend (static files from `/frontend/`)
- All API endpoints at `/api/*`
- Uploaded photos at `/uploads/`

No build step required. Babel standalone transpiles JSX in the browser.

---

## Setup

### 1. Prerequisites

- Python 3.11+
- PostgreSQL 14+ (or Supabase managed Postgres)

### 2. Clone and configure

```bash
# Edit .env with your credentials
cp .env.example .env
```

Your `.env` must contain:

```env
DATABASE_URL=postgresql://user:password@host:5432/pragma
ANTHROPIC_API_KEY=sk-ant-api03-...
UPLOAD_DIR=./uploads
BASE_URL=http://localhost:8000
```

**Important notes:**
- `DATABASE_URL`: If the password contains special characters (`@`, `#`, `$`), URL-encode them before putting in the connection string. For example `#` → `%23`, `@` → `%40`.
- `ANTHROPIC_API_KEY`: Must start with `sk-ant-`. Get one at [console.anthropic.com](https://console.anthropic.com).

### 3. Install Python dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 4. Initialize the database

Run the schema against your PostgreSQL instance:

```bash
psql "$DATABASE_URL" -f backend/db/schema.sql
```

Or via the Supabase SQL editor — paste the contents of `backend/db/schema.sql` and run.

This seeds:
- A default NBFC client with API key `test-api-key-pragma-2026`
- 10 businesses matching the frontend mock data
- Initial BVI scores and alerts

### 5. Run the server

```bash
cd backend
python main.py
```

Or with uvicorn directly:

```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Open [http://localhost:8000](http://localhost:8000).

---

## Usage

### Sign in

Use the "Sign in" button on the landing page. For the seed demo account:

```
API Key: test-api-key-pragma-2026
```

### Field Agent Form

Click **Field Visit** in the bottom navigation bar. The form:
- Auto-saves to localStorage every 30 seconds (works offline)
- Supports GPS capture via browser geolocation
- Accepts photo uploads (camera capture on mobile)
- Submits to the backend which triggers Claude to generate a field visit report
- Polls every 5 seconds until the report is ready

### Mock mode

If the database is unavailable, the backend runs in mock mode — all read endpoints return the same data as the frontend's `data.jsx`. The app is fully usable for demos without a database.

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | — | Sign in with API key |
| POST | `/api/nbfc/request-access` | — | Submit access request |
| GET | `/api/businesses` | ✓ | List all businesses |
| POST | `/api/business/register` | ✓ | Register new business |
| GET | `/api/business/{id}/latest-score` | ✓ | Latest BVI score |
| GET | `/api/business/{id}/history?weeks=12` | ✓ | BVI history |
| GET | `/api/businesses/trajectory-changes` | ✓ | Trajectory shifts |
| POST | `/api/signals/ingest` | ✓ | Ingest a raw signal |
| GET | `/api/signals/live-feed` | — | Live signal ticker |
| POST | `/api/score/run` | ✓ | Trigger BVI scoring |
| GET | `/api/alerts` | ✓ | List alerts |
| PATCH | `/api/alerts/{id}/resolve` | ✓ | Resolve an alert |
| POST | `/api/agent/submit` | ✓ | Submit field visit |
| GET | `/api/agent/report/{id}` | ✓ | Poll report status |
| POST | `/api/agent/report/{id}/approve` | ✓ | Approve + schedule |
| POST | `/api/agent/report/{id}/send` | ✓ | Send immediately |
| POST | `/api/upload/photo` | — | Upload photo |

All authenticated endpoints require `X-API-Key` header.

---

## Scheduled Jobs

APScheduler runs two background jobs:

| Job | Schedule | Description |
|-----|----------|-------------|
| `weekly_score_all` | Sunday 06:00 IST | Re-score all active businesses |
| `send_scheduled_reports` | Every 5 minutes | Send approved field agent reports |

In MVP: "send" means logging the report text to stdout and updating `status = SENT` in the DB. WhatsApp delivery is Phase 2.

---

## Project Structure

```
PRAGMA/
├── .env                    ← your credentials (gitignore this)
├── .env.example
├── README.md
├── frontend/
│   ├── Pragma.html         ← app entry point
│   ├── components/
│   │   ├── data.jsx        ← mock data + global constants
│   │   ├── effects.jsx     ← BVIGauge, TrajectoryBadge, etc.
│   │   └── ios-frame.jsx
│   └── screens/
│       ├── loading.jsx
│       ├── landing.jsx     ← wired to API
│       ├── dashboard.jsx   ← wired to API
│       ├── mobile.jsx
│       └── agent.jsx       ← field agent form (new)
└── backend/
    ├── main.py             ← FastAPI app + all endpoints
    ├── scoring/
    │   └── rules.py        ← BVI + FDP scoring engine
    ├── jobs/
    │   └── scheduler.py    ← APScheduler weekly batch
    ├── db/
    │   └── schema.sql      ← full DB schema + seed data
    └── requirements.txt
```

---

## Development notes

- **No bundler**: The app uses React UMD + Babel standalone. Every `.jsx` file is loaded via `<script type="text/babel">` and evaluated in the browser. No npm, no webpack.
- **CORS**: All origins allowed in development (`allow_origins=["*"]`). Restrict in production.
- **Auth**: Simple API key in `X-API-Key` header. No OAuth, no JWT.
- **DB**: Raw `asyncpg` queries — no ORM. Every DB operation is async.
- **Scoring**: The BVI engine (`scoring/rules.py`) is stateless and pure Python. Pass a `SignalBundle`, get back a score dict.
