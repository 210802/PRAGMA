"""Shared slowapi limiter instance.

Imported by main.py (registered with app) and by routers (used in decorators).
Both share the same in-memory counter store.
"""

import hashlib
from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address


def user_key(request: Request) -> str:
    """Rate-limit key derived from Bearer token (effectively per-user)."""
    auth = request.headers.get("Authorization", "")
    token = auth.removeprefix("Bearer ").strip()
    if token:
        return "u:" + hashlib.sha256(token.encode()).hexdigest()[:20]
    return get_remote_address(request)


limiter = Limiter(key_func=get_remote_address)
