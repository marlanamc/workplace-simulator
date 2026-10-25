# Authentication rollout

Apply these migrations before serving this revision:

- `20261024-identity-uniqueness.sql`: normalized name/class identity and badge uniqueness.
  Follow [identity reconciliation](identity-migration.md) first if duplicate rows exist.
- `20261024-login-attempts.sql`: shared sign-in reservation windows.
- `20261024-sessions.sql`: expiring, individually revocable sessions.

The build migration runner applies them automatically and stops on failure. Do not
skip a failed migration to deploy code that depends on these tables.

Every existing user must sign in again: legacy signed ID-only cookies are rejected.
New cookies retain the existing six-month maximum lifetime, enforced by signed
timestamps AND the server session row. Sessions are not sliding; each new sign-in
issues a separate random session ID. Logout deletes that individual server session
before clearing the browser cookie, invalidating captured copies of it. Other devices'
sessions remain valid until their expiry or explicit revocation. Deleting a learner
cascades to their sessions. Deleting all of a learner's session rows revokes all their
devices; rotating `SESSION_SECRET` invalidates all signed tokens. Never log tokens.

Authentication and logout fail closed if the session database is unavailable.
Expired session rows are pruned when a new session is issued.

Sign-in reserves at most five attempts per normalized name/class identity in a
fifteen-minute window, including successful attempts and teacher accounts.
Changing server instance or browser does not reset the window. Incorrect PINs and
throttling share one bilingual recovery message. No PIN or raw name/class is stored
in the limiter: its key is an HMAC of the normalized identity. Windows older than a
day are pruned during later attempts. The limit is deliberately per identity so a
shared classroom IP does not lock out the entire class. Targeted account lockout
remains a tradeoff; after the window ends another attempt is allowed. Signup remains
automatic and its success can reveal that an identity was unused.

Verification uses mocked request cookies/actions and a disposable local PostgreSQL
schema, never the configured learner database. Run:
`SAVE_TEST_PG_PORT=<local-port> npm run check` and
`npx playwright test --config playwright.component.config.ts`.
Authenticated browser tests still require a dedicated test environment.
