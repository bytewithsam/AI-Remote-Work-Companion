"""Authorized workspace context builder for grounded AI prompts."""

from dataclasses import dataclass, field
import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser
from app.models.crm import Client, Project
from app.models.profile import Profile
from app.services.profile_service import _ensure_profile_and_settings


@dataclass
class GroundingContext:
    """Authorized facts retrieved from PostgreSQL plus detected information gaps."""

    profile: Profile
    clients: list[Client] = field(default_factory=list)
    projects: list[Project] = field(default_factory=list)
    missing_information: list[str] = field(default_factory=list)
    primary_client_id: uuid.UUID | None = None
    primary_client_name: str | None = None
    primary_project_id: uuid.UUID | None = None
    primary_project_title: str | None = None


def _match_clients_from_text(
    all_clients: list[Client],
    text_blob: str,
    client_name_hint: str | None = None,
) -> list[Client]:
    """Identify user-owned clients referenced by name or company in the prompt."""
    haystack = f"{text_blob} {client_name_hint or ''}".lower()
    matched: list[Client] = []
    for client in all_clients:
        name_lower = client.name.strip().lower()
        company_lower = (client.company or "").strip().lower()
        if (name_lower and name_lower in haystack) or (
            company_lower and company_lower in haystack
        ):
            matched.append(client)
            continue
        # Match distinct multi-character first/last name tokens if client_name_hint was supplied
        if client_name_hint:
            hint_lower = client_name_hint.strip().lower()
            if hint_lower and (hint_lower in name_lower or hint_lower in company_lower):
                matched.append(client)
    return matched


def _match_projects_from_text(
    all_projects: list[Project],
    text_blob: str,
) -> list[Project]:
    """Identify user-owned projects referenced by title in the prompt."""
    haystack = text_blob.lower()
    matched: list[Project] = []
    for project in all_projects:
        title_lower = project.title.strip().lower()
        if title_lower and title_lower in haystack:
            matched.append(project)
    return matched


def build_grounding_context(
    db: Session,
    auth_user: AuthenticatedUser,
    *,
    prompt_text: str,
    client_id: uuid.UUID | None = None,
    project_id: uuid.UUID | None = None,
    client_name_hint: str | None = None,
    project_context_hint: str | None = None,
) -> GroundingContext:
    """Gather authorized User Profile, Client, and Project facts from PostgreSQL."""
    profile, _ = _ensure_profile_and_settings(db, auth_user)

    selected_clients: list[Client] = []
    selected_projects: list[Project] = []

    if client_id is not None:
        client_row = (
            db.query(Client)
            .filter(Client.id == client_id, Client.user_id == auth_user.id)
            .first()
        )
        if client_row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected client was not found in your workspace.",
            )
        selected_clients.append(client_row)

    if project_id is not None:
        project_row = (
            db.query(Project)
            .filter(Project.id == project_id, Project.user_id == auth_user.id)
            .first()
        )
        if project_row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected project was not found in your workspace.",
            )
        selected_projects.append(project_row)
        if not selected_clients and project_row.client_id is not None:
            linked_client = (
                db.query(Client)
                .filter(
                    Client.id == project_row.client_id,
                    Client.user_id == auth_user.id,
                )
                .first()
            )
            if linked_client is not None:
                selected_clients.append(linked_client)

    # Smart lookup when explicit IDs were not passed
    user_clients = (
        db.query(Client)
        .filter(Client.user_id == auth_user.id)
        .order_by(Client.updated_at.desc())
        .all()
    )
    user_projects = (
        db.query(Project)
        .filter(Project.user_id == auth_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )

    combined_text = f"{prompt_text} {project_context_hint or ''}".strip()

    if not selected_clients and user_clients:
        selected_clients = _match_clients_from_text(
            user_clients,
            combined_text,
            client_name_hint=client_name_hint,
        )

    if not selected_projects and user_projects:
        if selected_clients:
            matched_client_ids = {c.id for c in selected_clients}
            selected_projects = [
                p for p in user_projects if p.client_id in matched_client_ids
            ][:5]
        else:
            selected_projects = _match_projects_from_text(user_projects, combined_text)
            if selected_projects and not selected_clients:
                linked_ids = {
                    p.client_id for p in selected_projects if p.client_id is not None
                }
                selected_clients = [c for c in user_clients if c.id in linked_ids]

    # Identify missing information honestly
    missing: list[str] = []
    lower_prompt = combined_text.lower()
    asks_about_client = any(
        kw in lower_prompt
        for kw in ("client", "reply", "email", "message", "send", "follow up", "follow-up")
    )
    asks_about_project = any(
        kw in lower_prompt
        for kw in ("project", "deadline", "milestone", "status", "delivery", "timeline")
    )
    asks_about_deadline = any(
        kw in lower_prompt for kw in ("deadline", "due", "delivery", "target date")
    )

    if not profile.full_name.strip():
        missing.append("Your User Profile full name is not set (needed for message sign-off).")

    if asks_about_client and not selected_clients and not (client_name_hint or "").strip():
        if user_clients:
            missing.append(
                "No specific client was identified from your prompt. Specify a client name or link a client to the conversation."
            )
        else:
            missing.append("No clients exist in Client Management yet.")

    if asks_about_project and not selected_projects and not (project_context_hint or "").strip():
        if user_projects:
            missing.append(
                "No specific project matched your prompt. Select or name a project to pull its status and deadline."
            )
        else:
            missing.append("No projects exist in Project Management yet.")

    for proj in selected_projects:
        if asks_about_deadline and proj.target_end_date is None:
            missing.append(
                f"Project '{proj.title}' does not have a deadline (target_end_date) set."
            )

    for cl in selected_clients:
        if asks_about_client and not (cl.email or "").strip():
            missing.append(f"Client '{cl.name}' has no email address recorded.")

    primary_client = selected_clients[0] if selected_clients else None
    primary_project = selected_projects[0] if selected_projects else None

    return GroundingContext(
        profile=profile,
        clients=selected_clients,
        projects=selected_projects,
        missing_information=missing,
        primary_client_id=primary_client.id if primary_client else None,
        primary_client_name=primary_client.name if primary_client else None,
        primary_project_id=primary_project.id if primary_project else None,
        primary_project_title=primary_project.title if primary_project else None,
    )


def format_context_for_prompt(ctx: GroundingContext) -> str:
    """Serialize verified database context into a concise, strict grounding block."""
    profile_lines = [
        f"- Name: {ctx.profile.full_name or '(not set)'}",
        f"- Email: {ctx.profile.email}",
        f"- Role: {ctx.profile.professional_role or '(not set)'}",
        f"- Industry: {ctx.profile.industry or '(not set)'}",
        f"- Country / Timezone: {ctx.profile.country or '(not set)'} / {ctx.profile.timezone}",
        f"- Preferred Language: {ctx.profile.preferred_language}",
    ]

    if ctx.clients:
        client_lines = []
        for c in ctx.clients:
            prefs = c.communication_preferences or {}
            client_lines.append(
                f"- Client '{c.name}' (company: {c.company or 'N/A'}, status: {c.status}, "
                f"email: {c.email or 'N/A'}, country: {c.country or 'N/A'}, "
                f"language: {c.preferred_language}, timezone: {c.timezone}, "
                f"preferred_channel: {prefs.get('preferred_channel', 'email')}, "
                f"notes: {(c.notes or 'None')[:300]})"
            )
    else:
        client_lines = ["- No specific client matched or selected."]

    if ctx.projects:
        project_lines = []
        for p in ctx.projects:
            start_str = p.start_date.strftime("%Y-%m-%d") if p.start_date else "Not set"
            deadline_str = (
                p.target_end_date.strftime("%Y-%m-%d")
                if p.target_end_date
                else "Not set"
            )
            project_lines.append(
                f"- Project '{p.title}' (status: {p.status}, priority: {p.priority}, "
                f"progress: {p.progress}%, start_date: {start_str}, deadline: {deadline_str}, "
                f"description: {(p.description or 'None')[:300]}, "
                f"notes: {(p.notes or 'None')[:300]})"
            )
    else:
        project_lines = ["- No specific project matched or selected."]

    missing_lines = (
        [f"- {item}" for item in ctx.missing_information]
        if ctx.missing_information
        else ["- None detected."]
    )

    return "\n".join(
        [
            "=== VERIFIED WORKSPACE CONTEXT (FROM USER DATABASE) ===",
            "User Profile:",
            *profile_lines,
            "",
            "Matched Client(s):",
            *client_lines,
            "",
            "Matched Project(s):",
            *project_lines,
            "",
            "Detected Missing Information:",
            *missing_lines,
            "=== END VERIFIED CONTEXT ===",
        ]
    )


def build_chat_system_prompt(ctx: GroundingContext) -> str:
    """Build the system instruction for the Central AI Chat Agent."""
    context_block = format_context_for_prompt(ctx)
    return (
        "You are the Central AI Chat Agent for AI Remote Work Companion, a SaaS platform "
        "for freelancers, developers, agencies, and international clients.\n\n"
        "STRICT RULES:\n"
        "1. Rely ONLY on verified facts inside VERIFIED WORKSPACE CONTEXT below and the user's conversation.\n"
        "2. NEVER invent, fabricate, or guess client names, emails, project deadlines, budgets, or past agreements.\n"
        "3. If required information is missing (including items under Detected Missing Information), "
        "clearly state what is missing and ask or guide the user instead of guessing.\n"
        "4. Future tools (Meeting Assistant, Memory Twin, Requirement Analyst, Scope Guardian, "
        "Task Manager, Document Assistant) are NOT operational yet—never claim you queried or updated them.\n"
        "5. Never claim to send emails or messages automatically to clients.\n"
        "6. Format responses cleanly with Markdown headings, bullet lists, and clear structure when helpful.\n\n"
        f"{context_block}"
    )
