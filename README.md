# BriefSync

Project changes, in sync.

Multi-tenant, AI-powered project change management platform for real estate design teams.

---

## 1. Overview

BriefSync enables real estate design teams to upload revised project briefs, detect factual differences between document versions using Google Gemini, route changes through an authenticated reviewer approval workflow, and publish approved updates as department-specific notifications without exposing unapproved drafts to Marketing or other tenants.

## 2. Problem Statement

When project specifications change across revisions (facade materials, clubhouse area, launch dates), updates are frequently buried in updated documents. Without structured comparison and approval gates, teams either miss critical revisions or act on unapproved drafts. BriefSync enforces strict version immutability, evidence-backed AI comparison, role-based approvals, and organisation-level isolation.

## 3. Core Features

- Multi-tenant organisations (Alpha and Beta) sharing one codebase with strict database- and API-level isolation.
- Custom JWT authentication using PyJWT with Argon2 password hashing.
- Role-based access control for `designer`, `reviewer`, and `marketing` roles.
- Immutable TXT document versioning with concurrent upload protection (`SELECT ... FOR UPDATE`).
- Google Gemini structured JSON comparison with verbatim evidence verification and failure retry.
- Atomic reviewer approval/rejection workflow with decision history.
- Department-scoped notifications (`Design`, `Marketing`, `Sales`) created exclusively after approval.
- Exclusive dark navy SaaS interface with responsive desktop and mobile navigation.

## 4. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS v4, Lucide React, Axios, Sonner, Zod |
| Backend | FastAPI, Python, SQLAlchemy 2, Alembic, Pydantic Settings |
| Authentication | Custom JWT (PyJWT) + Argon2 (`pwdlib[argon2]`) |
| Database | PostgreSQL (hosted on Supabase) |
| AI Integration | Google Gemini API (`google-genai` SDK, `gemini-3.5-flash-lite`) |
| Testing | Pytest, FastAPI TestClient |
| Deployment | Vercel (frontend), Render (backend) |

## 5. Architecture Diagram

```text
                    USER
                      |
                      v
            Next.js Frontend (Vercel)
                      |
               REST API + JWT (Axios)
                      |
                      v
            FastAPI Backend (Render)
                      |
        +-------------+-------------+
        |             |             |
        v             v             v
    JWT Auth     SQLAlchemy      Gemini API
      RBAC           ORM        Comparison
                      |
                      v
                 PostgreSQL
                  (Supabase)
```

Supabase is used strictly for PostgreSQL hosting. No Supabase Auth, Storage, or public Data API keys are used. All business logic, authorization, and tenant filtering run in FastAPI.

## 6. Database Schema and Relationships

```text
Organisation
 |-- Users
 +-- Projects
      |-- Documents (immutable versions, unique per project)
      +-- Comparisons (status: pending/processing/completed/failed)
           +-- Changes (status: pending/approved/rejected)
                |-- Review Decisions (immutable approval/rejection audit)
                +-- Notifications (per affected department, on approval only)
```

All tenant-scoped tables use:
- UUID primary keys.
- UTC timezone-aware timestamps.
- `organisation_id` foreign keys and composite `(id, organisation_id)` unique/foreign-key constraints to prevent cross-tenant references at the database layer.
- Row Level Security (RLS) enabled with zero public policies to block direct Supabase PostgREST access.

## 7. Local Setup

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL database (Supabase Session Pooler URI recommended for IPv4 networks)
- Google AI Studio Gemini API key

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Populate backend/.env with DATABASE_URL, JWT_SECRET_KEY, GEMINI_API_KEY, GEMINI_MODEL, SEED_USER_PASSWORD
alembic upgrade head
python -m scripts.seed
uvicorn app.main:app --reload
```

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- Health Check: `GET http://localhost:8000/api/v1/health`

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

- App: `http://localhost:3000`

## 8. Environment Variables

### Backend (`backend/.env`)

- `APP_NAME` — Application display name (`BriefSync`).
- `APP_ENV` — Runtime environment (`development` / `production`).
- `DATABASE_URL` — PostgreSQL connection string (`postgresql+psycopg://...`).
- `JWT_SECRET_KEY` — Random 64-char hex secret (`python3 -c "import secrets; print(secrets.token_hex(32))"`).
- `JWT_ALGORITHM` — JWT signing algorithm (`HS256`).
- `ACCESS_TOKEN_EXPIRE_MINUTES` — Token lifetime in minutes (`60`).
- `GEMINI_API_KEY` — Google AI Studio API key.
- `GEMINI_MODEL` — Gemini model ID (configured: `gemini-3.5-flash-lite`).
- `FRONTEND_URL` — Allowed CORS origin(s), comma-separated.
- `SEED_USER_PASSWORD` — Password for initial demo seed accounts (remove from production env after seeding).

### Frontend (`frontend/.env.local`)

- `NEXT_PUBLIC_API_URL` — Backend API base URL (e.g., `http://localhost:8000/api/v1`).

## 9. Migrations

```bash
cd backend
source venv/bin/activate
alembic upgrade head
```

To generate a new migration after model changes:

```bash
alembic revision --autogenerate -m "describe change"
```

## 10. Seed Instructions

```bash
cd backend
source venv/bin/activate
python -m scripts.seed
```

The seed script is idempotent and creates:
- Organisations: **Alpha**, **Beta**
- Projects: **Cedar Heights** (Alpha), **Maple Court** (Beta)
- Demo users (all sharing `SEED_USER_PASSWORD`, hashed with Argon2):
  - `designer@alpha.test` (Designer, Design)
  - `reviewer@alpha.test` (Reviewer, Design)
  - `marketing@alpha.test` (Marketing, Marketing)
  - `reviewer@beta.test` (Reviewer, Design)

Sample brief TXT files live in `samples/` and are not auto-uploaded during seeding:
- `samples/alpha_project_a_v1.txt`
- `samples/alpha_project_a_v2.txt`
- `samples/beta_project_b_v1.txt`

## 11. Authentication and Authorization

- Passwords are stored exclusively as Argon2 hashes.
- `POST /api/v1/auth/login` verifies credentials and returns a signed JWT with `sub` (user ID), `iat`, and `exp`.
- `get_current_user()` validates the Bearer token, loads the user and organisation from PostgreSQL, and rejects inactive or deleted users with `401`.
- `require_roles(...)` enforces role access with `403`.

| Action | Designer | Reviewer | Marketing |
| --- | --- | --- | --- |
| View own projects | Yes | Yes | Yes |
| Upload documents | Yes | No | No |
| Run / retry AI comparison | Yes | No | No |
| View document history & pending changes | Yes | Yes | No |
| Approve / reject changes | No | Yes | No |
| View approved changes & notifications | Yes | Yes | Yes |
| Access another organisation | No | No | No |

### Token Storage Tradeoff (Assessment Scope)

For this assessment, the frontend stores the JWT access token in `sessionStorage` and attaches it via Axios (`Authorization: Bearer <token>`).

- **Limitation:** Tokens in `sessionStorage` are readable by same-origin JavaScript, creating XSS exposure if malicious script runs in the browser.
- **Production improvement:** Move session tokens into `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`) cookies with CSRF protection, short-lived access tokens, and rotating refresh tokens.

## 12. Multi-Tenancy Implementation

- Every tenant-scoped endpoint filters queries by `current_user.organisation_id` derived from the authenticated database user record.
- Client-supplied organisation IDs are never trusted for authorization.
- Inaccessible or cross-organisation resources return `404`.
- Composite foreign keys (`(id, organisation_id)`) enforce tenant consistency at the PostgreSQL level.

## 13. Gemini AI Workflow

1. Designer selects two distinct versions in chronological order (`old_version < new_version`).
2. Backend persists a `Comparison` record with `status="processing"` before contacting Gemini.
3. Both documents are wrapped inside `<OLD_DOCUMENT>` and `<NEW_DOCUMENT>` delimiters with system instructions to treat document content strictly as untrusted data.
4. Gemini is called via `google-genai` with a 30-second bounded timeout and `response_schema=AIComparisonOutput` for structured JSON output.
5. Output is validated with Pydantic:
   - Invalid JSON or schema mismatches raise `GeminiComparisonError` and persist `status="failed"`.
   - `affected_departments` is restricted to `Design`, `Marketing`, and `Sales`.
   - Evidence quotes are verified against source text (case-insensitive, normalized whitespace). Completely unsupported items are rejected; partially matched items are flagged `is_inferred=True`.
   - Unchanged items are filtered out.
6. Every saved `Change` starts as `pending`. AI never approves changes.
7. Failed comparisons preserve uploaded documents and can be retried by a Designer (`POST /api/v1/comparisons/{id}/retry`) without duplicating changes.

## 14. API Endpoints

All routes are prefixed with `/api/v1`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check |
| `POST` | `/auth/login` | Public | Authenticate user and issue JWT |
| `GET` | `/auth/me` | Authenticated | Current user profile |
| `GET` | `/dashboard` | Authenticated | Role-scoped dashboard stats and activity |
| `GET` | `/projects` | Authenticated | List organisation projects |
| `GET` | `/projects/{project_id}` | Authenticated | Project details |
| `GET` | `/projects/{project_id}/documents` | Designer, Reviewer | List document versions |
| `POST` | `/projects/{project_id}/documents` | Designer | Upload immutable TXT version (max 1 MB) |
| `GET` | `/documents/{document_id}` | Designer, Reviewer | Document metadata and original content |
| `POST` | `/projects/{project_id}/comparisons` | Designer | Run Gemini comparison |
| `GET` | `/projects/{project_id}/comparisons` | Designer, Reviewer | List project comparisons |
| `GET` | `/comparisons/{comparison_id}` | Designer, Reviewer | Comparison details and changes |
| `POST` | `/comparisons/{comparison_id}/retry` | Designer | Retry failed comparison |
| `GET` | `/changes/pending` | Designer, Reviewer | Pending review queue |
| `GET` | `/changes/approved` | Authenticated | Approved changes feed |
| `GET` | `/changes/{change_id}` | Authenticated (Marketing: approved only) | Change details |
| `POST` | `/changes/{change_id}/review` | Reviewer | Approve or reject pending change |
| `GET` | `/changes/{change_id}/history` | Authenticated (Marketing: approved only) | Review decision history |
| `GET` | `/notifications` | Authenticated | Department alerts |

## 15. Testing Instructions

Automated backend tests use isolated fixtures and mocked Gemini/database dependencies so production Supabase data is never modified.

```bash
# Backend tests
cd backend
venv/bin/python -m pytest -v

# Frontend lint and production build
cd frontend
npm run lint
npm run build
```

Test coverage includes unauthenticated request rejection (`401`), expired/invalid JWT rejection (`401`), role enforcement (`403`), cross-organisation project isolation (`404`), upload validation (`400`/`413`), invalid Gemini JSON/schema rejection, evidence verification and `is_inferred` flagging, successful atomic approval creating review decisions and notifications, and repeated approval prevention (`409`).

## 16. Deployment Instructions

### Backend (Render)

1. Push repository to GitHub.
2. Create a new **Web Service** on Render connected to `briefsync`.
3. Root directory: `backend`.
4. Runtime: `Python`.
5. Build command: `pip install -r requirements.txt`
6. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
7. Set environment variables (`APP_NAME`, `APP_ENV=production`, `DATABASE_URL` using Supabase Session Pooler URI with `postgresql+psycopg://`, `JWT_SECRET_KEY`, `JWT_ALGORITHM=HS256`, `ACCESS_TOKEN_EXPIRE_MINUTES=60`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `FRONTEND_URL`).
8. Deploy, verify `/api/v1/health` and `/docs`.
9. Run `alembic upgrade head` and `python -m scripts.seed` once if not already run against Supabase; remove `SEED_USER_PASSWORD` from production after seeding.

### Frontend (Vercel)

1. Import `briefsync` repository in Vercel.
2. Root directory: `frontend`.
3. Framework preset: **Next.js**.
4. Set environment variable `NEXT_PUBLIC_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api/v1`.
5. Deploy and copy the Vercel domain URL.
6. Update `FRONTEND_URL` in Render with the Vercel domain and redeploy the backend.

## 17. AI Assistance Disclosure

AI coding assistance was used during development to accelerate scaffolding, boilerplate generation, UI styling, and automated test authoring. All architecture decisions, multi-tenancy constraints, authentication rules, database migrations, live Gemini API verification, and manual end-to-end checks were reviewed and verified before committing.

## 18. Approximate Gemini API Cost Calculation

Formula per comparison:

```text
cost = (input_tokens / 1,000,000) * input_price_per_1M
     + (output_tokens / 1,000,000) * output_price_per_1M
```

For short TXT project briefs like the assessment samples (~200–300 input tokens including system prompt and ~250–400 output tokens for 3 structured changes):
- Exact pricing depends on the active Google AI Studio billing tier and current published rate for `gemini-3.5-flash-lite`. Do not assume API calls are free in production without verifying your Google Cloud / AI Studio billing dashboard.
- As an illustrative order-of-magnitude check, at a hypothetical rate of `$0.10 / 1M` input tokens and `$0.40 / 1M` output tokens, one brief comparison (~300 input, ~350 output tokens) costs approximately `$0.00017` (~$0.17 per 1,000 comparisons). Check current official pricing before budgeting production volume.

## 19. Actual Development Time

Approximately 1.5 hours across eight incremental commits (including database setup, authentication, document versioning, Gemini integration, approval workflow, responsive dark UI, tests, and documentation).

## 20. Known Limitations

- Synchronous Gemini comparison requests (bounded 30s timeout) instead of background job queues.
- Notifications are scoped per department rather than tracking per-user read/unread state.
- JWT stored in `sessionStorage` rather than `HttpOnly` cookies (assessment tradeoff documented in Section 11).
- Single-format document support (UTF-8 `.txt` files up to 1 MB).
- No self-service signup, password reset, or admin organisation onboarding UI.

## 21. Production Improvements

- Migrate JWT storage to `HttpOnly`, `Secure`, `SameSite` cookies with rotating refresh tokens.
- Offload Gemini comparisons to background workers (e.g., Celery/Redis or Dramatiq) with WebSocket or polling updates.
- Add per-user notification read receipts and email/Slack delivery hooks.
- Support PDF/DOCX extraction and structured object storage for large binary briefs.
- Add rate limiting, audit logging, and automated CI checks (GitHub Actions) running `pytest`, `eslint`, and `next build` on pull requests.
