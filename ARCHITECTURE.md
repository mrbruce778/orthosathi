# OrthoSathi implementation plan

1. Establish the data boundary. One household per Supabase subject. Store the validated household aggregate (profile, ledger, dated obligations, goals, progress and consent) as authenticated encrypted JSON, with a monotonic revision for concurrent writes. PostgreSQL enforces owner isolation as a second check. Store curriculum overrides, reviewed source choices and policy switches separately. Moderation only receives structured topic codes. Use SQLite for isolated local demonstrations.
2. Implement and test Decimal accounting, period boundaries in Dhaka, schedules, shortfalls and missing-data semantics. Keep starting balances separate from ledger movements. Savings transfers reduce spendable cash but do not count as consumption. New borrowing is financing. Installments are distinct payments.
3. Build FastAPI persistence, token verification, idempotent writes and administrative access. Test ownership and conflicts.
4. Build the bilingual learning library and retrieval policy. Use Gemini to interpret redacted questions, request approved sources and generate a grounded reply. Validate the reply and keep authoritative figures local. Test refusals, unsafe responses and unavailability.
5. Build the Next.js app shell, charts, guided entry, planning tools, lessons, simulator, Sathi and reports. Provide a seeded demonstration without real accounts. Verify the build, UI and offline replay.
6. Package and document deployment. Require HTTPS, Supabase, private PostgreSQL, an external encryption secret and independent content and security review before public deployment.

## Boundaries

Browser → same-origin /api → FastAPI → PostgreSQL. Auth goes directly to Supabase. Gemini is reachable only from FastAPI. The client stores pending offline entries encrypted under a device key scoped by subject. A transaction ID survives retries. A stale change must reload before editing. The admin interface has no household browser or decryption endpoint. Financial records never appear in model-generated prose, logs or analytics.
