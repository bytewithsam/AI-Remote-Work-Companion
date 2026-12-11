"""Pytest fixtures for FastAPI backend tests."""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import create_application


@pytest.fixture(autouse=True)
def reset_settings_cache() -> Generator[None, None, None]:
    """Ensure cached settings do not leak across test cases."""
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    """Return a FastAPI TestClient instance."""
    app = create_application()
    with TestClient(app) as test_client:
        yield test_client
