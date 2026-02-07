"""Rate limiting middleware for Discord MVP API"""
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi import Request
from fastapi.responses import JSONResponse
import logging

logger = logging.getLogger(__name__)

# Create limiter instance
limiter = Limiter(key_func=get_remote_address)

# Define rate limit strategies
RATE_LIMITS = {
    "auth": "5 per minute",           # Strict for auth endpoints
    "messages": "30 per minute",      # Normal for messages
    "search": "10 per minute",        # Moderate for search
    "api": "100 per minute",          # Default API limit
}

async def rate_limit_error_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """Handle rate limit exceeded errors"""
    logger.warning(f"Rate limit exceeded for {request.client.host}")
    return JSONResponse(
        status_code=429,
        content={
            "error": "Too many requests",
            "detail": str(exc.detail),
            "retry_after": 60
        }
    )
