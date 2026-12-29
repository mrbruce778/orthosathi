# API and accounting contract

Interactive endpoints are available at [/api/docs](http://127.0.0.1:3000/api/docs) and the OpenAPI schema at [/api/openapi.json](http://127.0.0.1:3000/api/openapi.json). Send JSON and `Authorization: Bearer <token>`. A synthetic demo UUID only works in demo mode. Production requires a Supabase access token. Do not include account identifiers in request paths.

| Method and path | Behavior |
|---|---|
| GET /api/health | Database reachability and demo flag, public |
| GET /api/state?anchor=2026-12-29&period=monthly | Household, revision, curriculum, recommendation reasons, selected period report and current assessment |
| PUT /api/state | Replace your own aggregate with a validated state and matching revision |
| POST /api/sync | Append confirmed entries by stable ID. Identical retries are safe |
| POST /api/extract | Preview recognized entries for today. No write |
| POST /api/ask | Policy-filtered educational reply and optional calculated evidence |
| POST /api/compare | Hypothetical flat and reducing installment schedules |
| POST /api/practice | Replay zero to thirty binary choices from the initial virtual cash balance |
| POST /api/event | Increment a topic counter for a report, reaction or quiz outcome |
| GET, PUT /api/admin | Administrator-only aggregate overview or replacement curriculum |
| DELETE /api/account | Delete the authenticated user and encrypted aggregate |

## Example confirmed entry

```json
{"entries":[{"id":"8f44463a-7d8a-4517-87de-566258335500","kind":"expense","amount":"400.00","category":"Food & groceries","essential":true,"date":"2026-01-01"}]}
```

Use decimal strings and ISO dates. Valid periods are daily, weekly, monthly and yearly. A week starts Sunday. Dates are interpreted in Asia/Dhaka. Transactions after today are rejected. An unknown input is distinct from zero. Profile answer states are confirmed, estimated, declined and unknown. Only confirmed values enter the assessment. A partial ledger can show recorded amounts but does not support a verified balance. Validation errors omit supplied values. Responses use 401 for authentication, 403 for missing permission, 409 for stale revisions or conflicting identifiers, 422 for invalid input and 429 for rate limiting.

## Calculation conventions

- Cash flow equals income minus consumption, loan payments and net savings deposits. Drawdowns offset deposits. Available cash adds opening cash and financing proceeds. Internal transfers have no effect. Loan fees included in a scheduled amount must not be recorded a second time.
- The legacy `metrics.savingsRate`, `metrics.debtService` and essential spending rate use recorded income as the denominator. Disposable balance subtracts average monthly essentials, scheduled payments and other commitments from current income. Emergency and cash coverage use average monthly essential costs in months.
- Net worth combines liquid cash, savings and other assets, then deducts tracked principal and other liabilities. Without a complete loan inventory or principal allocation the engine withholds affected totals. Mark unlisted principal zero only if all loans are scheduled. The amount originally paid and opening principal precede linked ledger repayments.
- Income variability is the population standard deviation divided by the mean of two to six consecutive prior recorded months. Savings consistency is the share of those months with a positive net deposit. No aggregate score is calculated.
- Scheduled payments use the first due date as the calendar anchor. Repayments are applied oldest first. Readiness is a conservative scenario with no additional income and full monthly reserves including the current month. The chart is a stress case, not a forecast. The loan simulator uses a periodic rate and equal end-of-period payments before fees. Rounding occurs at display precision. Goal contributions round up to the next paisa. The first possible deposit is today.
- A recurring entry is a template. The next unrecorded occurrence is offered for review. Unconfirmed entries and simulated choices never alter the ledger.

### Financial Condition

`report.ratios` follows CST333 Week 2, slides 9, 11 and 14–15. Each entry contains `numerator`, `denominator` and `value` as decimal strings or null. The assessment uses today's balances and the current calendar month in Dhaka. Missing inputs, incomplete records and nonpositive denominators yield a null result. Liquid assets include cash and savings, with emergency savings counted only once.

| Key | Calculation | Unit |
|---|---|---|
| debt | Outstanding principal plus other liabilities divided by net worth | Multiple |
| current | Liquid assets divided by overdue and unpaid installments due in less than a year plus other current liabilities | Multiple |
| liquidity | Liquid assets divided by spending to date plus scheduled payments for the month and positive net savings deposits | Months |
| debtPayments | Scheduled payments for the month excluding mortgages divided by take-home income recorded so far | Percent |
| savings | Deposits minus withdrawals so far divided by confirmed gross monthly income before deductions (`profile.answers.gross`) | Percent |

The worked example supplies one payment as the current liability. The app uses all known short-term obligations. The monthly expense calculation follows the example's inclusion of savings and installments, with Khata expenses added. A loan's `category` defaults to `other`. Mark home loans as `mortgage` to exclude them only from the debt-payments calculation.

## Sathi policy

The chat sends `text`, the preferred UI language in `lang`, and optionally up to two earlier questions in `history`. Gemini identifies the response language and selects a reference or requests the minimum applicable evidence. The server retrieves the approved passage and, with consent, computes the relevant observation. A second Gemini call writes the response. A separate Gemini review checks relevance, safety and grounding. Each full chat exchange can use three generation requests, which count towards provider usage limits.

The server rejects unexpected fields, numerical claims and external links in generated prose. Sathi displays validated plain text from `message` and renders `facts` separately. The response `mode` indicates how the answer was produced.

| Mode | Meaning |
|---|---|
| Gemini | A generated message passed validation and model review |
| demo | No key configured. Quick questions open approved sample lessons |
| local | A local input or privacy check stopped generation |
| fallback | No answer could be verified. The reason indicates configuration, rate limit, connectivity or validation failure |

Free text is normalized and numeric values are masked before transmission. The app blocks common credential and contact formats. Do not enter names, passwords, private codes or account details. Automated filtering cannot detect every identifier in arbitrary prose. Sathi sends no raw ledger entries, account names, category labels, notes or calculated amounts. Server-selected sources can include the [Internal Resources Division notices](https://ird.gov.bd/pages/notices) for Bangladesh government savings products. There is no live rate feed.

| Status | Meaning |
|---|---|
| SUPPORTED | Calculated evidence supports a narrow observation |
| NEEDS_MORE_INFORMATION | Clarification, missing consent or contradictory records |
| EDUCATION_ONLY | A general lesson or hypothetical exercise |
| PROFESSIONAL_HELP_RECOMMENDED | A high-stakes issue needs qualified support |
| UNABLE_TO_ADVISE | Unsafe request or no approved source |

For example, send `{"text":"আমার পরবর্তী কিস্তি কত?","lang":"bn"}` to the ask endpoint in a fresh demo with a configured Gemini key. Expect `NEEDS_MORE_INFORMATION` with reason `permission` and no financial figures. Disabling AI leaves manual tracking, analysis and lessons available.
