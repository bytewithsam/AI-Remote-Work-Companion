# AI Remote Work Companion 🌐

**An AI-powered platform for smarter remote work and collaboration.**

## 📌 About the Project

AI Remote Work Companion is a SaaS platform designed to help freelancers, developers, agencies, and international clients manage their remote work more efficiently.

It brings communication, meetings, project management, and AI-powered assistance together in one place.

## ❗ Problem Statement

Today, freelancers, developers, and international clients often work remotely across different countries, time zones, and languages.

Managing remote projects can be difficult because:

- Communication happens across multiple platforms like emails, chats, and video meetings.
- Language differences create misunderstandings between clients and developers.
- Project requirements are sometimes unclear or incomplete.
- Important meeting discussions and project information can get lost.
- Changes in project requirements can lead to confusion and extra work.
- Managing tasks, deadlines, and documents across different tools is time-consuming.

As a result, remote projects can face communication gaps, delays, misunderstandings, and poor coordination.

## 💡 Proposed Solution

AI Remote Work Companion aims to solve these problems by providing a single platform where users can manage their remote work with the help of Artificial Intelligence.

The platform will assist users with communication, meeting management, language interpretation, requirement analysis, project knowledge management, and task tracking.

Its main goal is to make remote collaboration easier, smarter, and more organized.

## 🎯 Objectives

- Make communication between clients and developers easier.
- Reduce language barriers in international projects.
- Help users understand and organize project requirements.
- Keep important project information in one place.
- Improve task and deadline management.
- Identify changes in project scope.
- Reduce manual work using AI assistance.
- Improve overall remote project collaboration.

## 🚀 Key Features

| Feature             | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| Dashboard           | View important project information in one place.                   |
| Client Management   | Manage client details and project information.                     |
| AI Chat Agent       | Get AI assistance for project-related queries.                     |
| Meetings            | Organize and manage project meetings.                              |
| Live AI Interpreter | Support communication between people speaking different languages. |
| AI Memory Twin      | Maintain and recall important project information.                 |
| Requirement Analyst | Analyze and organize client requirements.                          |
| Scope Guardian      | Identify changes in project requirements and project scope.        |
| Tasks               | Manage tasks, priorities, and deadlines.                           |
| Documents           | Organize project-related documents.                                |
| Notifications       | Receive important updates and reminders.                           |
| Settings            | Manage account and application preferences.                        |

*Note: These are planned features and will be implemented step by step.*

## ⚙️ How It Works

1. Users create an account and access the platform.
2. They add clients and organize their projects.
3. They communicate and manage meetings.
4. AI tools assist with communication and requirement understanding.
5. Important project information is organized and maintained.
6. Users manage tasks, deadlines, and project progress through the dashboard.

## 🛠️ Technology Stack

**Frontend**

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide Icons

**Backend**

- Python
- FastAPI
- REST APIs

**Database**

- PostgreSQL
- Supabase

**Development Tools**

- Git and GitHub
- VS Code / Antigravity

## 📁 Project Architecture (Day 1 Foundation)

```text
AI-Remote-Work-Companion/
├── frontend/                   # Next.js (App Router, TypeScript, Tailwind CSS, shadcn/ui style)
│   ├── src/
│   │   ├── app/                # Landing page, Auth UI, and 12 Dashboard module routes
│   │   ├── components/         # Reusable UI primitives, layout shell, shared components
│   │   ├── lib/                # Typed FastAPI client, navigation config, utilities
│   │   └── types/              # Shared TypeScript API contracts
│   └── .env.example
├── backend/                    # Python FastAPI modular REST API
│   ├── alembic/                # PostgreSQL database migrations
│   ├── app/
│   │   ├── ai/                 # Planned AI module registry
│   │   ├── api/                # Versioned REST routers (/api/v1/health, /api/v1/dashboard/overview)
│   │   ├── core/               # Settings, logging, centralized exception handlers
│   │   ├── database/           # SQLAlchemy base & PostgreSQL session setup
│   │   ├── models/             # ORM models (User foundation)
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   ├── services/           # Business service layer
│   │   └── utils/              # Shared helpers
│   ├── tests/                  # Pytest test suite
│   └── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

## 🚀 Local Setup & Running the Project

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

- API docs: `http://localhost:8000/docs`
- Health endpoint: `http://localhost:8000/api/v1/health`
- Run backend tests: `pytest -v`

### 2. Frontend (Next.js)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

- App URL: `http://localhost:3000`
- Dashboard URL: `http://localhost:3000/dashboard`

## 🗄️ Database Configuration (PostgreSQL via Supabase)

1. Create a project in [Supabase](https://supabase.com/).
2. Copy your PostgreSQL connection string from **Project Settings → Database → Connection string** (URI format).
3. Configure `backend/.env` with your PostgreSQL, Supabase Auth, and AI provider credentials:
   ```env
   DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_ANON_KEY=<your-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
   SUPABASE_JWT_SECRET=<your-jwt-secret>

   # AI Provider (gemini | openai | anthropic)
   AI_PROVIDER=gemini
   GEMINI_API_KEY=<your-gemini-api-key>
   GEMINI_MODEL=gemini-2.5-flash
   ```
4. Configure `frontend/.env.local` (public anon key only — never expose `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_JWT_SECRET` in frontend code):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   ```
5. Apply the Alembic migrations (creating all 18 tables + Row Level Security policies) from `backend/`:
   ```bash
   alembic upgrade head
   ```

## 🔒 Security

- Secure user authentication.
- Environment variables for sensitive information.
- Protected database credentials.
- Secure API communication.
- Input validation and error handling.

## 🎯 Expected Outcome

To build a centralized AI-powered workspace that makes remote collaboration easier by reducing communication gaps, improving project understanding, and helping users manage their projects efficiently.

## 📌 Project Status

**Currently in the initial development stage.**

More features will be added progressively.

## 📄 License

MIT License
