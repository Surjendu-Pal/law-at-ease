# Law At Ease architecture

## Request flow

```mermaid
flowchart LR
  Person[Visitor] --> Web[Next.js app]
  Web -->|HTTPS REST / SSE| API[FastAPI service]
  API --> DB[(PostgreSQL + pgvector)]
  API --> OCR[PyMuPDF + Tesseract]
  API -->|Only after explicit consent| LLM[Configured Gemini or OpenAI API]
  API --> Sources[Reviewed official resource records]
  Sources --> Web
```

The frontend never receives an AI API key. Public resource pages use a small verified emergency fallback when the backend is unavailable. Admin routes require a signed, HTTP-only session and server-side authorization.

## Document analysis flow

```mermaid
flowchart TD
  A[Visitor selects PDF or image] --> B[Check size, extension and file signature]
  B --> C{PDF?}
  C -->|Yes| D[PyMuPDF extracts text per page]
  C -->|No| E[Tesseract OCR]
  D --> F{Little or no text?}
  F -->|Yes| E
  F -->|No| G[Display page-numbered extraction]
  E --> G
  G --> H[Visitor reviews and edits text]
  H --> I[Optional redaction]
  I --> J{Explicit consent?}
  J -->|No| K[Keep analysis disabled]
  J -->|Yes| L[Send reviewed text to configured AI provider]
  L --> M[Validate structured result]
  M --> N[Display report in current page session]
  N --> O[Delete temporary extraction or expire it]
```

## Retrieval flow

```mermaid
flowchart LR
  Official[Verified official text] --> Review[Administrator review]
  Review --> Chunk[Split into overlapping text chunks]
  Chunk --> Embedding[Optional OpenAI embedding]
  Embedding --> Vector[(pgvector)]
  Question[Visitor question] --> QueryEmbed[Query embedding when configured]
  QueryEmbed --> Search[Retrieve published chunks]
  Search --> Prompt[Server-side safety prompt + source context]
  Prompt --> Model[Gemini or OpenAI]
  Model --> Output[Validated answer]
  Search --> Citations[Known official source records only]
  Citations --> Output
```

When embeddings are not configured, retrieval uses keyword matching against the reviewed built-in resource facts. If nothing matches, the assistant receives no source context and must disclose that it cannot independently verify the answer.

## Database relationships

```mermaid
erDiagram
  OFFICIAL_SOURCES ||--o{ HELPLINES : supports
  OFFICIAL_SOURCES ||--o{ GOVERNMENT_AGENCIES : supports
  OFFICIAL_SOURCES ||--o{ LEGAL_AID_CENTERS : supports
  OFFICIAL_SOURCES ||--o{ LEGAL_ARTICLES : supports
  OFFICIAL_SOURCES ||--o{ LEGAL_DOCUMENTS : supports
  LEGAL_DOCUMENTS ||--o{ LEGAL_DOCUMENT_CHUNKS : contains
  ADMIN_USERS ||--o{ AUDIT_LOGS : performs
  ADMIN_USERS {
    int id
    string email
    string password_hash
    string role
  }
  OFFICIAL_SOURCES {
    int id
    string key
    string url
    string verification_status
  }
  LEGAL_DOCUMENTS {
    int id
    string title
    string ingestion_status
  }
```

There are no database tables for anonymous chat messages or private document uploads.
