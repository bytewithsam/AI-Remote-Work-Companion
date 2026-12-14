"""Business service layer."""

from app.services.client_service import (
    add_client_note,
    create_client,
    delete_client,
    get_client_detail,
    list_clients,
    update_client,
)
from app.services.dashboard_service import get_dashboard_overview
from app.services.health_service import get_health_status
from app.services.profile_service import (
    get_my_profile,
    update_my_profile,
    update_my_settings,
)
from app.services.project_service import (
    create_project,
    delete_project,
    get_project_detail,
    list_projects,
    update_project,
)

__all__ = [
    "add_client_note",
    "create_client",
    "create_project",
    "delete_client",
    "delete_project",
    "get_client_detail",
    "get_dashboard_overview",
    "get_health_status",
    "get_my_profile",
    "get_project_detail",
    "list_clients",
    "list_projects",
    "update_client",
    "update_my_profile",
    "update_my_settings",
    "update_project",
]
