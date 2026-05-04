"""
PRAGMA Weekly Batch Scheduler — APScheduler
- Sunday 00:30 UTC (06:00 IST): re-score all active businesses + BVI-drop alerts
- Sunday 01:30 UTC (07:00 IST): GST compliance ingestion for all businesses with GSTIN
- Every 5 minutes: send field agent reports that are past their scheduled send time
"""

import logging
import asyncio
from datetime import datetime, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

logger = logging.getLogger("pragma.scheduler")

_db_pool = None


def init_scheduler(db_pool) -> AsyncIOScheduler:
    global _db_pool
    _db_pool = db_pool

    scheduler = AsyncIOScheduler(timezone="UTC")
    scheduler.add_job(
        weekly_score_all,
        CronTrigger(day_of_week="sun", hour=0, minute=30),  # 06:00 IST
        id="weekly_score",
        replace_existing=True,
    )
    scheduler.add_job(
        run_gst_ingestion,
        CronTrigger(day_of_week="sun", hour=1, minute=30, timezone="Asia/Kolkata"),  # 07:00 IST
        id="gst_weekly_ingestion",
        replace_existing=True,
    )
    scheduler.add_job(
        send_scheduled_reports,
        "interval",
        minutes=5,
        id="send_reports",
        replace_existing=True,
    )
    return scheduler


# ── Weekly scoring + BVI-drop alerts ──────────────────────────────────────

async def weekly_score_all():
    """Score every active business, persist results, fire BVI-drop WhatsApp alerts."""
    if _db_pool is None:
        logger.warning("No DB pool — skipping weekly score run")
        return

    from scoring.rules import SignalBundle, run_scoring_engine

    logger.info("Weekly score run starting")
    try:
        async with _db_pool.acquire() as conn:
            businesses = await conn.fetch(
                "SELECT id, name FROM businesses WHERE is_active = true"
            )

        scored = 0
        for row in businesses:
            biz_id = row["id"]
            biz_name = row["name"] or biz_id
            try:
                prev_bvi = await _score_one_business(biz_id)
                scored += 1

                # Check for BVI drop > 10 and trigger WhatsApp alert
                if prev_bvi is not None:
                    async with _db_pool.acquire() as conn:
                        latest = await conn.fetchrow(
                            """
                            SELECT bvi_score FROM scores_history
                            WHERE business_id = $1
                            ORDER BY scored_at DESC LIMIT 1
                            """,
                            biz_id,
                        )
                    if latest:
                        new_bvi = float(latest["bvi_score"])
                        drop = prev_bvi - new_bvi
                        if drop > 10:
                            try:
                                from services.whatsapp import send_msme_alert
                                await send_msme_alert(
                                    biz_id,
                                    "score_drop",
                                    {
                                        "business_name": biz_name,
                                        "drop": round(drop, 1),
                                        "bvi": round(new_bvi, 1),
                                    },
                                )
                            except Exception as wa_err:
                                logger.warning(
                                    "WhatsApp alert failed for %s: %s", biz_id, wa_err
                                )
            except Exception as e:
                logger.error("Score failed for %s: %s", biz_id, e)

        logger.info(
            "Weekly score run complete: %d/%d businesses", scored, len(businesses)
        )
    except Exception as e:
        logger.error("Weekly score run failed: %s", e)


async def _score_one_business(business_id: str) -> float | None:
    """Score one business, persist result, fire threshold alerts. Returns previous BVI."""
    from scoring.rules import SignalBundle, run_scoring_engine

    async with _db_pool.acquire() as conn:
        signals = await conn.fetch(
            """
            SELECT signal_type, numeric_value, text_value, recorded_at
            FROM signal_readings
            WHERE business_id = $1
            ORDER BY recorded_at DESC
            LIMIT 200
            """,
            business_id,
        )
        prev_score = await conn.fetchrow(
            """
            SELECT bvi_score, trajectory
            FROM scores_history
            WHERE business_id = $1
            ORDER BY scored_at DESC LIMIT 1
            """,
            business_id,
        )

        bundle = SignalBundle(business_id=business_id)
        prev_bvi = None
        if prev_score:
            bundle.prev_bvi = float(prev_score["bvi_score"])
            bundle.prev_trajectory = prev_score["trajectory"]
            prev_bvi = bundle.prev_bvi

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

        for attr in ["gst_revenues", "epfo_counts", "sentiment_scores", "payment_days", "gst_filed"]:
            lst = getattr(bundle, attr)
            if len(lst) > 12:
                setattr(bundle, attr, lst[:12])

        result = run_scoring_engine(bundle)
        week_num = datetime.now(timezone.utc).isocalendar()[1]

        await conn.execute(
            """
            INSERT INTO scores_history
              (business_id, bvi_score, prev_bvi, fdp, trajectory, prev_trajectory,
               sub_fd, sub_rm, sub_ce, sub_os, sub_mp, week_number)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
            """,
            business_id,
            result["bvi"],
            result["prevBvi"],
            result["fdp"],
            result["trajectory"],
            result["prevTrajectory"],
            result["sub"]["fd"],
            result["sub"]["rm"],
            result["sub"]["ce"],
            result["sub"]["os"],
            result["sub"]["mp"],
            week_num,
        )

        await _maybe_fire_alerts(conn, business_id, result)

    return prev_bvi


async def _maybe_fire_alerts(conn, business_id: str, score: dict):
    fdp = score["fdp"]
    traj = score["trajectory"]

    alert_type = None
    if fdp > 0.70 or traj == "DISTRESSED":
        alert_type = "revenue_cliff"
        severity = "crit"
        action = "Trigger field officer visit; pre-approve restructure terms"
    elif fdp > 0.40 or traj == "DETERIORATING":
        alert_type = "sentiment_drop"
        severity = "warn"
        action = "Flag for review — trajectory declining"
    else:
        return

    now = datetime.now(timezone.utc)
    date_str = now.strftime("%d %b %Y")
    week_num = now.isocalendar()[1]

    await conn.execute(
        """
        INSERT INTO alerts (business_id, alert_type, severity, date_formatted, week_number, action_text)
        VALUES ($1, $2, $3, $4, $5, $6)
        """,
        business_id,
        alert_type,
        severity,
        date_str,
        week_num,
        action,
    )


# ── GST ingestion job ─────────────────────────────────────────────────────

async def run_gst_ingestion():
    """Every Sunday 07:00 IST — pull GST compliance signals for all businesses."""
    if _db_pool is None:
        logger.warning("No DB pool — skipping GST ingestion")
        return

    from services.gst import ingest_gst_signals

    logger.info("GST weekly ingestion starting")
    try:
        async with _db_pool.acquire() as conn:
            businesses = await conn.fetch(
                "SELECT id, name, gstin FROM businesses WHERE gstin IS NOT NULL AND is_active = true"
            )

        for row in businesses:
            biz_id = row["id"]
            biz_name = row["name"] or biz_id
            gstin = row["gstin"]
            try:
                success = await ingest_gst_signals(biz_id, gstin)
                logger.info(
                    "%s: GST ingestion %s", biz_name, "OK" if success else "FAILED"
                )
            except Exception as exc:
                logger.error("%s: GST ingestion error: %s", biz_name, exc)
                continue  # one failure must not stop others

        logger.info("GST ingestion complete for %d businesses", len(businesses))
    except Exception as exc:
        logger.error("GST ingestion job failed: %s", exc)


# ── Report delivery job ───────────────────────────────────────────────────

async def send_scheduled_reports():
    """Send field agent reports past their scheduled send time via WhatsApp."""
    if _db_pool is None:
        return

    from services.whatsapp import send_whatsapp_message

    async with _db_pool.acquire() as conn:
        due = await conn.fetch(
            """
            SELECT r.id, r.business_id, r.ai_report_draft, r.edited_report,
                   r.retry_count,
                   b.name AS business_name,
                   c.phone AS manager_phone
            FROM field_agent_reports r
            LEFT JOIN businesses b ON b.id = r.business_id
            LEFT JOIN nbfc_clients c ON c.role = 'nbfc_manager'
            WHERE r.status = 'SCHEDULED'
              AND r.scheduled_send_at <= NOW()
            LIMIT 50
            """
        )

        for report in due:
            report_id = report["id"]
            biz_name = report["business_name"] or report["business_id"]
            phone = report["manager_phone"]
            report_text = report["edited_report"] or report["ai_report_draft"] or ""

            if not phone:
                logger.warning(
                    "Report %s: no manager phone found — marking FAILED", report_id
                )
                await conn.execute(
                    """
                    UPDATE field_agent_reports
                    SET status = 'FAILED',
                        retry_count = COALESCE(retry_count, 0) + 1
                    WHERE id = $1
                    """,
                    report_id,
                )
                continue

            phone_masked = f"+XX XXXX XXXX{phone[-4:]}" if len(phone) >= 4 else phone
            sent = await send_whatsapp_message(phone, report_text[:4096])

            if sent:
                await conn.execute(
                    "UPDATE field_agent_reports SET status = 'SENT', sent_at = NOW() WHERE id = $1",
                    report_id,
                )
                logger.info(
                    "Report %s for %s: SENT to %s", report_id, biz_name, phone_masked
                )
            else:
                await conn.execute(
                    """
                    UPDATE field_agent_reports
                    SET status = 'FAILED',
                        retry_count = COALESCE(retry_count, 0) + 1
                    WHERE id = $1
                    """,
                    report_id,
                )
                logger.error(
                    "Report %s for %s: FAILED to %s", report_id, biz_name, phone_masked
                )
