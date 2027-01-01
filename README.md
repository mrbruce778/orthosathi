# অর্থসাথী · OrthoSathi

A bilingual personal Khata, learning library and planning app for Bangladeshi households. See [architecture and roadmap](ARCHITECTURE.md) and [API and accounting contract](API.md).

## Quick start with PostgreSQL

Install Docker with Compose v2 or later and a current Node LTS release. Start Docker and run the following in the project root.

```powershell
npm.cmd run demo
```

Open [the dashboard](http://127.0.0.1:3000) or [API explorer](http://127.0.0.1:3000/api/docs). On Linux and macOS use `npm` in place of `npm.cmd`. The command generates a local `.env.demo` once, builds both images and starts the database, API and web server. Keep this file private. Losing its encryption key makes the data unreadable. Run `npm.cmd run demo:stop` to stop the stack while retaining its volume.

The local demo uses a browser-specific UUID and rolling sample data for a fictional shopkeeper. It deliberately skips initial onboarding and does not authenticate identity. **Use synthetic data only.** Open Settings → Edit profile to walk through onboarding. Reset demo deletes that browser’s demo household. The PostgreSQL demo and the development SQLite database are separate.

### Try the flows

- Use the language control for বাংলা and the eye icon for privacy. Click a summary card or pick a different date and period. A chart dropdown switches between spending, savings, repayments, cash flow and a hypothetical balance.
- In Add transaction → Describe in words, try “আজকে ১২০০ টাকা আয় করেছি, বাজারে ৪০০ টাকা আর যাতায়াতে ১০০ টাকা খরচ করেছি।” Check the three rows, then review and confirm. Nothing is posted by the parser. Select any row to edit. The bell lists installments and recurring entries awaiting review.
- Explore a goal, compare equal-installment loans, run the 30-day simulator, or finish a lesson and print a certificate. Reports can be printed to PDF. The Khata exports its filtered rows to CSV.
- With a configured key, ask Sathi about your next installment before granting records access. It should request permission. Enable sharing in Settings and try again. A weekly savings request still declines to prescribe an amount without a verified future schedule. Product endorsements and guaranteed returns are unsupported.
- Install the PWA from a supporting browser after visiting online. Confirmed new entries can be queued offline. Keep the same browser profile and reopen the app online to sync. Retry sync in Settings if necessary. Edits, reports, lessons and the assistant require a connection on a cold start. Speech recognition and synthesis depend on browser and language support. Browser speech services may process audio remotely.

## Local development without Docker

Use Node 24+ and Python 3.14. With no environment file the backend creates `demo.sqlite` and `.demo.key`. Stop the Docker demo first to release port 3000.

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install -r backend/requirements.lock
.venv/Scripts/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload --no-access-log
```

In another terminal run the following.

```powershell
npm.cmd ci
npm.cmd run dev
```

Use `npm.cmd run build` followed by `npm.cmd start` to test the service worker. Clear old application caches when switching builds on the same origin. On Unix the virtual environment interpreter is `.venv/bin/python`.

## Hosting on Supabase, Render and Vercel

Use a fresh Supabase project for this deployment. Keep the local demo database, keys and environment file on the development machine.

1. **Supabase** · Use a free project with asymmetric Auth signing keys. Run `backend/migrations/001.sql` as the schema owner, then run `backend/migrations/002-role.sql` once with psql and a new URL-safe `APP_DB_PASSWORD` in its environment. The second file uses a psql command and cannot run in the dashboard SQL editor. The first file revokes direct browser access to all three tables.
2. **Render** · Create a Blueprint from this repository's `render.yaml`. It selects a free Docker web service in Singapore. For `DATABASE_URL`, use the Supabase **session pooler** on port 5432 with user `orthosathi_app.<project-ref>`, the application password above, the project’s pooler host, database `postgres`, and TLS with certificate verification. Set `SUPABASE_URL`, the server-only `SUPABASE_SERVICE_KEY` and a new Fernet `DATA_KEY` as described below. Keep this key stable across deployments. The optional Gemini key belongs only on Render.
3. **Vercel** · Import the same repository as Next.js from the repository root. Set `API_ORIGIN` to the Render HTTPS origin without a trailing slash or `/api`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_KEY` to the project URL and publishable key. Redeploy after any of these values change.
4. **Sign-in and checks** · In Supabase Auth, set the Site URL and allowed redirect to the deployed Vercel HTTPS URL. Visit `/api/health` at that URL and verify `ok` is true and `demo` is false. An unauthenticated request to `/api/state` should return 401. Check sign-in and persistence with a test account before using any real data.

## Production configuration

Use an isolated deployment and a **new database**. Copy `.env.example` to `.env`. Never reuse demonstration keys, volumes or browser origins.

1. Set `DEMO_MODE=false`. Configure Supabase Auth email links, the HTTPS site URL and allowed redirects. Use asymmetric signing keys (ES256 or RS256). Set `SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_URL` to the project URL, `NEXT_PUBLIC_SUPABASE_KEY` to its publishable key, and `SUPABASE_SERVICE_KEY` to the server-only service-role key used for Auth user deletion. Rebuild after changing public variables. Set `ADMIN_IDS` to comma-separated Supabase subject UUIDs without spaces. Admin access is disabled in the demo.
2. Generate a separate strong URL-safe password for each database role. Set `POSTGRES_PASSWORD` and `APP_DB_PASSWORD`. Generate `DATA_KEY` with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"` in the virtual environment. Store it in a secret manager and rehearse backup recovery. The server encrypts household payloads. Identifiers, revisions, curriculum and aggregate counters are stored separately.
3. Optionally set `GEMINI_API_KEY` and `GEMINI_API_KEY_2` as a fallback, plus a supported `GEMINI_MODEL`. The API tries the first key and then the second if the first request fails. Without a key quick questions show demo lessons. For the local Docker demo, add the keys and model to `.env.demo` and rerun `npm.cmd run demo`. Keep keys private and personal data out of this environment. Only enable a live model after validating its responses, privacy terms and regional availability. The knowledge base is an initial editorial draft and needs independent Bangla and financial review. Source links are teaching references, not interpretations of Bangladeshi law.
4. Run `docker compose -p orthosathi up -d --build --wait`. Place a TLS reverse proxy in front of the loopback web port. The provided Compose network is for a single trusted host. Require verified TLS on remote database connections and encrypted disks and backups. Do not log request bodies or authorization headers. Apply shared gateway limits when scaling beyond one API worker.
5. On an external PostgreSQL instance use `backend/migrations/001.sql` as a schema owner and provision a dedicated unprivileged application role using the grants in `002-role.sql`. The latter script expects `APP_DB_PASSWORD` in the psql environment and runs once. Set `DATABASE_URL` for a standalone API. The bundled Compose service constructs its own connection string. The container initialization scripts run only for a new volume. Apply subsequent migrations explicitly.
6. Test sign-in, revocation, account deletion, admin permissions, encrypted recovery, accessibility, synchronization and model fallback on staging before a public rollout. Account deletion spans Supabase and PostgreSQL. Reconcile failures between these services. JWTs are checked locally until expiration. Use short lifetimes and external revocation controls where immediate invalidation is required.

## Testing

```powershell
.venv/Scripts/python -m pytest backend -q
npm.cmd test
npm.cmd run check
npm.cmd run build
# With the Docker demo running on 127.0.0.1:3000
node scripts/smoke.mjs
```

The local test suite uses temporary SQLite files and signed synthetic JWTs. The TypeScript suite runs the SQL migration twice against PGlite, exercises its access policy and tests encrypted replay in a simulated IndexedDB. For the live role test use a **disposable** database. The test writes curriculum defaults and a sample event. Never set `ORTHO_TEST_DB` against a deployed database.

```powershell
node scripts/setup-demo.mjs
docker compose --env-file .env.demo -p orthosathi_test up -d --build --wait api
docker compose --env-file .env.demo -p orthosathi_test exec -T -e ORTHO_TEST_DB=yes api python -m pytest backend -q -p no:cacheprovider
docker compose --env-file .env.demo -p orthosathi_test down
```

## Design limits

A single encrypted aggregate per household keeps edits atomic and is bounded to 20,000 entries and 5 MB requests. A revision conflict requires a reload. The browser key is non-exportable but is accessible to same-origin app code. Device compromise, malicious scripts and shared unlocked profiles remain risks. Sync runs while the app is open. The service worker caches public assets only.

Loan management supports equal installments and user-supplied payment allocations. Reminders are in-app. Goal feasibility compares planned deposits with the target and does not infer affordable savings. The simulator repeats ten scenarios with alternative choices. Certificates indicate in-app completion and are not accredited credentials. Chat history is session-only. Admin moderation uses aggregated report counts by topic without raw transcripts. The admin edits the fixed course catalog and enables or disables reviewed links. New source URLs and hard safety rules require code review. Gemini detects Bangla, Banglish and English from the question. Sathi sends the redacted question and up to two previous questions to Gemini. Avoid including any identifying information. A full answer can use three generation calls for interpretation, writing and review. The model review can miss errors. See [API.md](API.md) for privacy and validation limits. Voice support and some technical labels depend on browser locale.

## Sources and implementation references

- Budget, cash flow, debt and goal topics use the [CFPB education toolkit](https://www.consumerfinance.gov/consumer-tools/educator-tools/your-money-your-goals/toolkit/).
- Mobile safety content uses [bKash security tips](https://www.bkash.com/en/page/security-tips) and [Bangla fraud awareness](https://www.bkash.com/page/fraud-awareness).
- The flat-rate exercise uses the [Investor and Financial Education Council explanation](https://www.ifec.org.hk/web/en/moneyessentials/debts-and-borrowing/take-new-loan/Monthly-flat-rate.page).
- Integration references include [Supabase JWTs](https://supabase.com/docs/guides/auth/jwts), [Auth account deletion](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser) and [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output).
