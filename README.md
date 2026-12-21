# BriefSync

Project changes, in sync.

Multi-tenant, AI-powered project change management platform built for real estate design teams to upload revised project briefs, identify changes with Google Gemini, manage reviewer approvals, and notify affected departments.

## Stack

- Frontend: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide React, Axios, Sonner, Zod
- Backend: FastAPI, Python, SQLAlchemy, Alembic, Pydantic Settings, PyJWT, Argon2, Google Gen AI SDK, Pytest
- Database: PostgreSQL (hosted on Supabase)
- Deployment: Vercel (frontend), Render (backend)

## Local Setup

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Fill in required environment variables in backend/.env
alembic upgrade head
python -m scripts.seed
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000` with Swagger documentation at `http://localhost:8000/docs`.

Health check: `GET http://localhost:8000/api/v1/health`

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Frontend runs at `http://localhost:3000`.

## Security Notes

### Token Storage Tradeoff (Assessment Scope)

For this time-boxed assessment, the frontend stores the JWT access token in `sessionStorage` and attaches it via the `Authorization: Bearer <token>` header using Axios.

- **Limitation:** Tokens stored in `sessionStorage` are readable by JavaScript running in the same origin, which creates XSS exposure if an attacker executes script in the browser.
- **Mitigation for production:** Move session tokens to `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`) cookies issued by the backend with CSRF protection, combined with short-lived access tokens and rotating refresh tokens.
