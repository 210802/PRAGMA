"""
FastAPI auth dependencies using Supabase JWT validation.
Replaces the old X-API-Key mock auth.
"""

import os
import logging
from dataclasses import dataclass

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer

logger = logging.getLogger("pragma.auth")

SUPABASE_URL              = os.getenv("SUPABASE_URL", "")
SUPABASE_ANON_KEY         = os.getenv("SUPABASE_ANON_KEY", "")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")


@dataclass
class User:
    id: str
    email: str
    role: str        # owner | nbfc_manager | field_agent | msme_user
    nbfc_id: str | None


async def _validate_supabase_token(token: str) -> dict:
    """Call Supabase REST to validate a JWT and return the user payload.

    Reads env vars at call time (not module-level) so it is immune to import
    order — load_dotenv in main.py must run before any request is served, but
    the module-level constants above may be empty if this file was imported first.

    Uses service role key as apikey so Supabase returns full app_metadata
    (including role). The anon key omits app_metadata, breaking the fallback
    role resolution when the asyncpg pool is unavailable.
    """
    supabase_url = os.getenv("SUPABASE_URL", "")
    api_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "") or os.getenv("SUPABASE_ANON_KEY", "")
    if not supabase_url or not api_key:
        raise HTTPException(503, "Auth service not configured")
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                f"{supabase_url}/auth/v1/user",
                headers={
                    "Authorization": f"Bearer {token}",
                    "apikey": api_key,
                },
            )
        if resp.is_success:
            return resp.json()
        raise HTTPException(401, "Invalid or expired token")
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Token validation request failed: %s", exc)
        raise HTTPException(401, "Invalid or expired token")


async def get_current_user(token: str = Depends(oauth2_scheme)) -> User:
    user_data = await _validate_supabase_token(token)
    uid = user_data.get("id")
    email = user_data.get("email", "")

    # Import db_pool lazily to avoid circular import
    from main import db_pool

    if db_pool is None:
        # No database pool — resolve role from JWT app_metadata.
        # This works correctly only when _validate_supabase_token used the
        # service role key (which returns full app_metadata in the response).
        logger.warning("db_pool unavailable; resolving role from JWT app_metadata")
        meta = user_data.get("app_metadata", {})
        role = meta.get("role", "owner")
        logger.info("Auth resolved (fallback): %s → role=%s", uid, role)
        return User(id=uid or "demo", email=email, role=role, nbfc_id=None)

    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT role, id as nbfc_id FROM nbfc_clients WHERE auth_user_id = $1",
                uid,
            )
    except Exception as e:
        logger.error("Role lookup failed for %s: %s", uid, e)
        raise HTTPException(401, "Could not resolve user role")

    if not row:
        raise HTTPException(403, "Account not configured — contact your administrator")

    logger.info("Auth resolved: %s → role=%s", uid, row["role"])
    return User(
        id=uid,
        email=email,
        role=row["role"],
        nbfc_id=str(row["nbfc_id"]) if row["nbfc_id"] else None,
    )


async def require_owner(user: User = Depends(get_current_user)) -> User:
    if user.role != "owner":
        raise HTTPException(403, "Forbidden")
    return user


async def require_manager_or_above(user: User = Depends(get_current_user)) -> User:
    if user.role not in ("owner", "nbfc_manager"):
        raise HTTPException(403, "Forbidden")
    return user


async def require_field_agent(user: User = Depends(get_current_user)) -> User:
    if user.role not in ("owner", "nbfc_manager", "field_agent"):
        raise HTTPException(403, "Forbidden")
    return user
