# Privacy architecture

- No account is required for public information, emergency resources, anonymous chat or document extraction.
- Anonymous conversation history exists only in a process-memory dictionary with an expiry. It is cleared when the service restarts or when the session is deleted.
- Anonymous messages are not stored in PostgreSQL, browser localStorage or analytics.
- Upload files are validated and processed from in-memory bytes. The application does not write uploaded files to an application-managed directory or database.
- Extracted text is held in short-lived process memory so the visitor can review it. AI analysis is disabled until the visitor checks a separate consent box.
- A hosting provider and an AI provider may process submitted text under their own terms. The application does not promise that an external provider retains nothing.
- Request bodies and prompts are not deliberately logged. Admin audit records contain resource actions, not anonymous messages or document text.
- Admin accounts are created explicitly through a command-line workflow. Passwords use Argon2id; sessions use a signed HTTP-only cookie.
- Production requires HTTPS, a unique secret key, secure cookies, restricted CORS, rate limits and an external secret store.

This architecture reduces application-side retention; it is not a guarantee of absolute anonymity.
