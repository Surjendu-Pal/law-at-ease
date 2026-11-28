# Law At Ease

Law At Ease is a local-first legal information and access-to-services application for India. It brings together emergency contacts, public service directories, rights education, document text extraction and an optional AI explainer. It is an information tool, not a law firm or a substitute for advice from a qualified lawyer.

## What is included

- **Emergency support:** verified national contacts, situation filters and safe first steps. The app does not place calls or dispatch help.
- **AI legal information:** streaming chat with citations from published, reviewed sources when an AI provider is configured. Without a provider, the API reports that the feature is unavailable.
- **Helplines and agency finder:** searchable official contacts, complaint portals and agency responsibilities.
- **Lawyer and legal aid directories:** verified records only. No sample or invented lawyer profiles are shown.
- **Document analyzer:** PDF text extraction and image/scanned-page OCR, page references, editable text, optional redaction and structured explanation after explicit consent.
- **Anonymous assistance:** temporary conversation state without database persistence.
- **Rights and duties:** plain-language summaries with links to official material.
- **Admin workspace:** protected source review, resource management, legal text ingestion and audit history.

The interface includes English, Hindi and Bengali UI translations, responsive layouts, and light/dark themes.

## Technology

- Frontend: Next.js, React, TypeScript and CSS.
- API: FastAPI and Pydantic.
- Data: SQLite for local development; PostgreSQL with pgvector for containerized or production use.
- Document processing: PyMuPDF, Pillow and Tesseract OCR.
- AI: optional server-side OpenAI or Gemini integration. Keys are never sent to the browser.

See [architecture](docs/architecture.md), [API notes](docs/api.md), [privacy notes](docs/privacy.md), [data sources](docs/data-sources.md), and [deployment](docs/deployment.md).

## Run locally on Windows

Prerequisites: Node.js 24, Python 3.13, and (for OCR) Tesseract with the language packs you need. OCR is optional; text-based PDFs and the rest of the app work without it.

1. Create the environment file from the repository root:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Set up the API in a PowerShell terminal:

   ```powershell
   cd backend
   py -3.13 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   python -m alembic upgrade head
   python -m app.scripts.seed
   python -m uvicorn app.main:app --reload
   ```

3. In a second terminal, install and run the web app:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

4. Visit <http://localhost:3000>. The API documentation is at <http://localhost:8000/api/docs>.

For a local production preview, run `npm run build` followed by `npm run start` in the frontend directory. The start script adds the standalone assets before launching the server.

The root `.env` file is read by the API. The default database is `backend/law_at_ease.db` for the documented commands. If Tesseract is not on `PATH`, set `TESSERACT_CMD` to its executable path. Set `OCR_LANGUAGES` to installed trained data (for example `eng` or `eng+hin+ben`).

## Configure AI

AI features are disabled until configured. In the root `.env`, choose one provider and set a model and key:

```dotenv
AI_PROVIDER=openai
AI_MODEL=your-current-openai-model-name
OPENAI_API_KEY=...
```

Or use `AI_PROVIDER=gemini`, set `GOOGLE_API_KEY`, and choose a Gemini model supported by your account. Model names and API availability can change; use the provider's current model catalog. Keep keys on the backend and out of source control. Embeddings are optional and currently use OpenAI when `EMBEDDING_PROVIDER=openai` is selected.

Document text is sent to the configured AI provider only after the user checks the explicit consent control. Chat messages may also be processed by the configured provider. Review [privacy notes](docs/privacy.md) before enabling a provider for other users.

## Database, admin and containers

For Docker Compose, install Docker Desktop, set a URL-safe local `POSTGRES_PASSWORD` in `.env`, then run. Generate a value with `python -c "import secrets; print(secrets.token_hex(24))"`:

```powershell
docker compose up --build
```

The Compose stack uses PostgreSQL with pgvector. Local admin accounts are created explicitly after the API schema is ready:

```powershell
cd backend
python -m app.scripts.create_admin --email admin@example.org
```

The password is requested through a hidden prompt. No default admin account or password is seeded. The admin page is at `/admin`.

For deployments, configure secrets and service URLs as documented in [deployment](docs/deployment.md), use HTTPS, and run migrations as a release step. Public deployment or paid infrastructure is not part of this repository setup.

Generate a production `SECRET_KEY` with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. The API refuses to start in production with a blank, short or obvious placeholder secret.

On a locked-down Windows machine that blocks SQLAlchemy's optional native extension, run this from `backend` after installing requirements:

```powershell
$env:DISABLE_SQLALCHEMY_CEXT = "1"
python -m pip install --force-reinstall --no-binary=sqlalchemy "sqlalchemy>=2.0.36,<3"
```

## Checks

Run these from the repository root after installing dependencies:

```powershell
cd backend
python -m pytest
cd ..\frontend
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

The end-to-end checks use Playwright and may require its Chromium browser to be installed with `npx playwright install chromium`.

## Safety and data limitations

- Legal explanations are informational and can be incomplete or out of date. Check the linked official source and consult a qualified lawyer for decisions that affect your rights.
- Emergency contact availability and state-level arrangements can vary. The emergency page identifies national fallback resources and links to official pages.
- The directory intentionally shows no individual lawyer listings until real profiles and credentials have been reviewed.
- Anonymous conversations and extracted document text are temporary, in-memory data. Uploaded files and private chat transcripts are not stored as database records. Operational logs and third-party AI processing may still apply; see the privacy notes.
- AI answers are unavailable if provider credentials are missing. Retrieved sources and answer schemas do not guarantee legal correctness.
- The app does not file complaints, contact agencies, call emergency services, or provide legal representation.

## Project structure

```text
backend/       FastAPI service, data models, migrations, seed records and API tests
frontend/      Next.js application and browser checks
data/          Empty locations for reviewed sources and sample documents
docs/          Architecture, API, data source, privacy and deployment notes
```
