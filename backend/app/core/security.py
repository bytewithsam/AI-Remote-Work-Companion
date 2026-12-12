"""Supabase JWT authentication verification and user dependency."""

from dataclasses import dataclass, field
from functools import lru_cache
from typing import Any
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import httpx
import jwt
from jwt import InvalidTokenError, PyJWKClient

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    """Verified identity extracted from a Supabase Auth access token."""

    id: uuid.UUID
    email: str
    role: str = "authenticated"
    user_metadata: dict[str, Any] = field(default_factory=dict)


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    """Cache JWKS keys per Supabase project URL."""
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=300)


def _unauthorized(detail: str = "Invalid or expired authentication token.") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def _extract_user_from_claims(claims: dict[str, Any]) -> AuthenticatedUser:
    sub = claims.get("sub")
    if not sub:
        raise _unauthorized("Authentication token is missing subject claim.")

    try:
        user_id = uuid.UUID(str(sub))
    except ValueError as exc:
        raise _unauthorized("Authentication token contains an invalid user ID.") from exc

    email = str(claims.get("email") or "").strip()
    if not email:
        raise _unauthorized("Authentication token is missing user email.")

    role = str(claims.get("role") or "authenticated")
    metadata = claims.get("user_metadata")
    user_metadata = metadata if isinstance(metadata, dict) else {}

    return AuthenticatedUser(
        id=user_id,
        email=email,
        role=role,
        user_metadata=user_metadata,
    )


def _verify_via_supabase_user_endpoint(token: str, supabase_url: str, anon_key: str) -> AuthenticatedUser:
    """Verify opaque or remote token directly with Supabase Auth /user endpoint."""
    endpoint = f"{supabase_url.rstrip('/')}/auth/v1/user"
    try:
        response = httpx.get(
            endpoint,
            headers={
                "apikey": anon_key,
                "Authorization": f"Bearer {token}",
            },
            timeout=5.0,
        )
    except httpx.HTTPError as exc:
        logger.warning("Failed to contact Supabase Auth endpoint: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is temporarily unreachable.",
        ) from exc

    if response.status_code != 200:
        raise _unauthorized("Authentication session is invalid or expired.")

    payload = response.json()
    return _extract_user_from_claims(
        {
            "sub": payload.get("id"),
            "email": payload.get("email"),
            "role": payload.get("role", "authenticated"),
            "user_metadata": payload.get("user_metadata") or {},
        }
    )


def verify_supabase_jwt(token: str) -> AuthenticatedUser:
    """Validate a Supabase Auth JWT using JWKS, HS256 secret, or Supabase Auth API."""
    settings = get_settings()
    if not settings.is_supabase_auth_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase authentication is not configured on the backend.",
        )

    try:
        header = jwt.get_unverified_header(token)
    except InvalidTokenError as exc:
        raise _unauthorized("Malformed authentication token.") from exc

    alg = str(header.get("alg") or "")

    # 1. Symmetric HS256 verification (standard Supabase JWT secret)
    if alg == "HS256" and settings.supabase_jwt_secret.strip():
        try:
            claims = jwt.decode(
                token,
                settings.supabase_jwt_secret.strip(),
                algorithms=["HS256"],
                audience="authenticated",
            )
            return _extract_user_from_claims(claims)
        except InvalidTokenError as exc:
            raise _unauthorized("Invalid or expired authentication token.") from exc

    # 2. Asymmetric RS256 / ES256 verification via Supabase JWKS endpoint
    if alg in ("RS256", "ES256") and settings.supabase_url.strip():
        jwks_url = f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
        try:
            signing_key = _get_jwk_client(jwks_url).get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience="authenticated",
            )
            return _extract_user_from_claims(claims)
        except InvalidTokenError as exc:
            raise _unauthorized("Invalid or expired authentication token.") from exc
        except Exception as exc:  # pragma: no cover - network/JWKS fetch edge
            logger.warning("JWKS verification failed, checking fallback: %s", exc)

    # 3. Fallback to Supabase Auth /auth/v1/user if URL + anon key are configured
    if settings.supabase_url.strip() and settings.supabase_anon_key.strip():
        return _verify_via_supabase_user_endpoint(
            token,
            settings.supabase_url.strip(),
            settings.supabase_anon_key.strip(),
        )

    raise _unauthorized("Token verification method is not configured for this token.")


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AuthenticatedUser:
    """FastAPI dependency that enforces Bearer token authentication."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("Authentication credentials were not provided.")
    return verify_supabase_jwt(credentials.credentials)
