"""Authentication inspection schemas."""

import uuid

from pydantic import BaseModel


class AuthUserResponse(BaseModel):
    """Current authenticated user summary derived from Supabase JWT."""

    id: uuid.UUID
    email: str
    role: str
    full_name: str = ""
