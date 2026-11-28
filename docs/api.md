# API reference

The FastAPI OpenAPI interface is available locally at `http://localhost:8000/api/docs`.

## Public

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/health` | Service and AI configuration status |
| GET | `/api/v1/helplines` | Search, category, state and coverage filters |
| GET | `/api/v1/helplines/{id}` | One published helpline |
| GET | `/api/v1/emergency` | Verified public emergency contacts |
| GET | `/api/v1/agencies` | Search and issue-based agency matching |
| GET | `/api/v1/agencies/{slug}` | Agency details |
| GET | `/api/v1/lawyers` | Verified, published lawyer profiles |
| GET | `/api/v1/legal-aid` | Published legal-aid locations |
| GET | `/api/v1/rights` | Search/filter educational articles |
| GET | `/api/v1/rights/{slug}` | Article details |
| GET | `/api/v1/resources` | Verified official sources |
| GET | `/api/v1/search?q=...` | Combined public resource search |
| POST | `/api/v1/ai/retrieve` | Search the source-grounded knowledge context |
| POST | `/api/v1/ai/chat` | Structured AI answer and known citations |
| POST | `/api/v1/ai/chat/stream` | Server-sent AI response stream |
| POST | `/api/v1/documents/extract` | Validate and extract PDF/image text |
| POST | `/api/v1/documents/analyze` | Analyze reviewed text after explicit consent |
| DELETE | `/api/v1/documents/session` | Delete temporary extraction session |
| POST | `/api/v1/anonymous/session` | Start an in-memory session |
| POST | `/api/v1/anonymous/chat` | Temporary anonymous conversation |
| DELETE | `/api/v1/anonymous/session` | Clear temporary anonymous session |

## Admin

Admin endpoints use a signed HTTP-only `law_admin_session` cookie, same-site restrictions, an origin check and an `X-Requested-With: LAW-AT-EASE` header for writes.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/v1/admin/login` | Authenticate existing administrator |
| POST | `/api/v1/admin/logout` | Clear administrator cookie |
| GET | `/api/v1/admin/dashboard` | Counts and audit history |
| GET/POST | `/api/v1/admin/resources/{type}` | List or create resource data |
| PATCH/DELETE | `/api/v1/admin/resources/{type}/{id}` | Update or archive/delete resource |
| GET | `/api/v1/admin/sources` | Review official source registry |
| GET | `/api/v1/admin/documents` | Review RAG documents |
| POST | `/api/v1/admin/documents/ingest` | Chunk reviewed official text into pending review |
| POST | `/api/v1/admin/documents/{id}/publish` | Publish a reviewed source-backed document |

Public directories return paginated objects with `items`, `count`, `limit` and `offset`. Sensitive routes use `Cache-Control: no-store`.
