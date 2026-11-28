# Local and production deployment

## Local development

1. Install Node.js 24 and Python 3.13.
2. Copy .env.example to .env. The default local database is SQLite.
3. In one terminal:

   ```powershell
   cd backend
   py -3.13 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python -m alembic upgrade head
   python -m app.scripts.seed
   uvicorn app.main:app --reload
   ```

4. In another terminal:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

5. Open http://localhost:3000. FastAPI docs: http://localhost:8000/api/docs.

Scanned-page OCR requires Tesseract and the configured language packs installed on the host. On Windows, set TESSERACT_CMD to the installed tesseract.exe path if it is not on PATH.

## PostgreSQL and containers

Docker Compose uses PostgreSQL with pgvector and starts the migrations and seed process before the API:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Set a local POSTGRES_PASSWORD in .env before use. For a real deployment, use managed database credentials and a secret manager instead.

## AI configuration

Select AI_PROVIDER=openai with OPENAI_API_KEY and AI_MODEL, or AI_PROVIDER=gemini with GOOGLE_API_KEY and AI_MODEL. Embeddings are optional; EMBEDDING_PROVIDER=openai enables OpenAI text-embedding-3-small vectors for reviewed ingested legal text. Without provider credentials, emergency and directory modules work, while AI chat and document analysis return an explicit configuration error.

## First administrator

After migrations, create an administrator in a terminal. The password is entered through a hidden prompt and is not placed in command history:

```powershell
cd backend
python -m app.scripts.create_admin --email admin@example.org
```

There is no built-in or default admin password.

## Production requirements

- Use HTTPS and set COOKIE_SECURE=true.
- If the frontend and API use different sites, the secure admin cookie uses `SameSite=None`; admin writes still require the configured origin and CSRF header. Add the exact frontend origin to `ALLOWED_ORIGINS`.
- Set a long, random SECRET_KEY using a secret manager.
- Set APP_ENV=production, DATABASE_URL, FRONTEND_URL, BACKEND_URL, NEXT_PUBLIC_API_URL and exact allowed origins. Set `NEXT_PUBLIC_API_URL` in the frontend build environment; its origin is included in the frontend Content Security Policy.
- Run Alembic migrations as a release step; do not run multiple automatic schema creators.
- Configure a managed PostgreSQL instance with pgvector installed.
- Keep AI keys server-side; rotate them if exposed.
- Configure Tesseract OCR separately on the Python backend.
- Do not publish or provision a paid service from this repository without authorization.

The Next.js app can be deployed to Vercel. Deploy the FastAPI service and PostgreSQL database separately; heavy OCR runs in the Python service, not the frontend serverless runtime.
