# Code0 AI-Assisted Development — OpsPulse

This document records how **Code0** (the AI coding assistant used in this project) contributed to the development of **OpsPulse – Incident & Service Health Tracker**, prepared for the Frigga Cloud Software Developer Intern technical assessment.

## Scope & honesty statement

- Every activity below corresponds to work that was actually performed on this repository.
- **Verified** markers mean the detail is grounded in the repository state (files, code) or in an automated command that was actually executed. Test totals reflect real runs of the suites described in [README.md](../README.md).
- **Template — complete this** markers are placeholders. Code0 chat transcripts are **not stored inside this repository**, so the exact prompts and responses are unknown to this document. Fill these in from your own recollection or the assistant's history if you have it. Do not invent details.
- Nothing here claims that the application is deployed, and no performance metrics are asserted.

**Legend**

| Marker | Meaning |
| --- | --- |
| `[Verified]` | Confirmed from repository files or an executed command |
| `[Template]` | Placeholder for you to complete — not recorded in the repo |

---

## Activity 1 — Server-side role assignment & JWT secret validation (security fixes S1 + S2)

### 1. Development task
Two priority security issues identified during the audit:
- **S1:** Registration must never trust a client-supplied `role`; the server assigns the default role so a user cannot self-register as `admin`.
- **S2:** Remove any insecure fallback JWT secret; require a valid `JWT_SECRET` (≥ 32 chars) and fail startup with a clear error if it is missing or weak.

### 2. How Code0 assisted
- Inspected the registration and authentication controllers, the user model, and the auth validators to locate where a role could be influenced.
- Proposed and implemented the server-side role assignment and the startup-time JWT secret validation, keeping existing login/registration behaviour intact.

`[Template] Paste the Code0 prompt(s) and key Code0 response(s) for this task here.`

### 3. Files or components involved `[Verified]`
- [authController.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/controllers/authController.js) — registration reads only `name`, `email`, `password`; assigns `DEFAULT_USER_ROLE`.
- [User.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/models/User.js) — role enum and `DEFAULT_USER_ROLE`.
- [env.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/config/env.js) — `resolveJwtSecret()` throws when the secret is missing/short outside the test environment.
- [authValidators.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/validators/authValidators.js) — register schema contains no `role` field.
- [api.test.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/tests/api.test.js) — tests asserting a `role: "admin"` payload cannot create an admin, and covering secret resolution.

### 4. What I independently reviewed or tested
- `[Verified]` Ran the backend suite (`cd backend && npm test`); the authorization and JWT-secret test cases passed.
- `[Template]` Describe the manual check you performed, e.g. confirming a registration request with `role: "admin"` returns an `engineer` account, and that starting the server without a valid `JWT_SECRET` exits with a clear error.

### 5. Final outcome `[Verified]`
Registration always creates an `engineer` account regardless of client input, and a missing/short `JWT_SECRET` is a fatal startup error. Existing login/registration flows and the full backend suite remained green.

---

## Activity 2 — Professional-standards refactor (consistency, error handling, query efficiency)

### 1. Development task
Bring the codebase up to professional standards: consistent API response shapes, centralized error handling, improved validation, more efficient database queries, and consistent loading/success/error states — **without** changing the UI design or removing working functionality.

### 2. How Code0 assisted
- Introduced a single success-response helper and a central error handler so every endpoint returns one predictable envelope.
- Refactored controllers to use `asyncHandler`, added shared validation middleware, and moved KPI/placement computations into MongoDB aggregation pipelines.
- Consolidated reusable React components (shared modal shell, form-error component) and standardized naming.

`[Template] Paste the Code0 prompt(s) and key Code0 response(s) for this task here.`

### 3. Files or components involved `[Verified]`
- [response.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/utils/response.js) — `sendSuccess` uniform envelope.
- [errorHandler.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/middleware/errorHandler.js) — `AppError`, `asyncHandler`, `notFoundHandler`, centralized `errorHandler`.
- [validate.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/middleware/validate.js) — Zod `validateRequest` + `validateObjectId`.
- [incidentController.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/controllers/incidentController.js) — aggregation-based KPI stats, page-scoped `populate`.
- [serviceController.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/controllers/serviceController.js) — active-incident count aggregation.
- Frontend: [ModalDialog.jsx](file:///Users/nokeshkothagundla/Desktop/new-1/frontend/src/components/ModalDialog.jsx), [FormError.jsx](file:///Users/nokeshkothagundla/Desktop/new-1/frontend/src/components/FormError.jsx), [domainOptions.js](file:///Users/nokeshkothagundla/Desktop/new-1/frontend/src/constants/domainOptions.js).

### 4. What I independently reviewed or tested
- `[Verified]` Ran the backend and frontend suites after the change; both passed.
- `[Template]` Describe the manual checks you performed, e.g. confirming response envelopes are consistent across endpoints and that loading/success/error states still render correctly in the browser.

### 5. Final outcome `[Verified]`
A consistent response envelope and centralized error handling across the API, aggregation-based queries for KPIs, and shared frontend components — with existing UI and behaviour preserved.

---

## Activity 3 — Security review (10-point checklist)

### 1. Development task
Review password hashing, JWT handling, protected routes, role-based authorization, input validation/injection risk, CORS, environment handling, and sensitive-data exposure; fix verified issues without exposing credentials.

### 2. How Code0 assisted
- Audited the auth/JWT flow, CORS configuration, and error responses; pinned the JWT algorithm to `HS256`.
- Added a dependency-free per-IP rate limiter for the credential endpoints, a secret-redaction utility so connection strings/credentials never reach logs, and confirmed `.env` files are git-ignored.

`[Template] Paste the Code0 prompt(s) and key Code0 response(s) for this task here.`

### 3. Files or components involved `[Verified]`
- [auth.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/middleware/auth.js) — `requireAuth` verifies HS256 only; `requireRole` enforces RBAC.
- [rateLimit.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/middleware/rateLimit.js) — fixed-window limiter (skipped in test env).
- [redact.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/utils/redact.js) — `redactSecrets` / `redactError`.
- [app.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/src/app.js) — Helmet, configurable CORS origin, JSON body limits.
- [.gitignore](file:///Users/nokeshkothagundla/Desktop/new-1/.gitignore) — excludes `.env`/`.env.*`, keeps `.env.example`.
- [security.test.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/tests/security.test.js) — redaction, error masking, rate limiter.

### 4. What I independently reviewed or tested
- `[Verified]` Ran the security suite; the redaction, error-handler, and rate-limiter tests passed.
- `[Template]` Describe the manual checks you performed, e.g. confirming `.env` is not tracked by Git and that a 500 response body contains only a generic message.

### 5. Final outcome `[Verified]`
JWT verification is algorithm-pinned, credential routes are rate-limited, sensitive values are redacted from logs, no secrets appear in committed files, and error responses expose no internal details.

---

## Activity 4 — Automated test coverage (backend + frontend)

### 1. Development task
Create/improve automated tests for registration, login, auth middleware, incident CRUD + status updates, service create/update, invalid requests, and MongoDB operations (backend); and for login/registration, dashboard rendering, create/edit, search/filtering, service registry, and error/loading states (frontend) — using the frameworks already installed and **without** deleting existing tests.

### 2. How Code0 assisted
- Drafted and expanded the Supertest-based API/security suites and the React Testing Library suite for the dashboard.
- Diagnosed and corrected test-side assertion failures without altering application behaviour.

`[Template] Paste the Code0 prompt(s) and key Code0 response(s) for this task here.`

### 3. Files or components involved `[Verified]`
- [api.test.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/tests/api.test.js)
- [security.test.js](file:///Users/nokeshkothagundla/Desktop/new-1/backend/tests/security.test.js)
- [dashboard.test.jsx](file:///Users/nokeshkothagundla/Desktop/new-1/frontend/src/tests/dashboard.test.jsx)
- [App.test.jsx](file:///Users/nokeshkothagundla/Desktop/new-1/frontend/src/tests/App.test.jsx) (pre-existing, preserved)
- [setup.js](file:///Users/nokeshkothagundla/Desktop/new-1/frontend/src/tests/setup.js) — jest-dom + `<dialog>` polyfill.

### 4. What I independently reviewed or tested
- `[Verified]` Executed the suites and observed the results:
  - Backend: `cd backend && npm test` → **45 passed** (37 in `api.test.js`, 8 in `security.test.js`).
  - Frontend: `cd frontend && npm test` → **14 passed** (2 in `App.test.jsx`, 12 in `dashboard.test.jsx`).
- `[Verified]` Backend tests use `mongodb-memory-server` (isolated in-memory database); no production credentials are used. Frontend tests mock `fetch` with fixtures.
- `[Template]` Note the assertion fixes you reviewed (the three success-message assertions that matched both the banner and the `aria-live` region) and any test you personally adjusted.

### 5. Final outcome `[Verified]`
Backend 45/45 and frontend 14/14 tests pass; all test data is isolated; no existing tests were removed.

---

## Activity 5 — Repository documentation (README)

### 1. Development task
Produce a comprehensive, professional `README.md` covering problem statement, solution, features, tech stack, folder structure, architecture (with a diagram), MongoDB overview, API documentation, authentication workflow, setup, testing, screenshots, Code0 experience, limitations, and future work — using only accurate, source-verified information and no secrets.

### 2. How Code0 assisted
- Inspected the actual routes, controllers, models, validators, config, and test files to document endpoints, fields, and commands accurately.
- Drafted the README with a Mermaid architecture diagram and an authentication sequence diagram, excluding real credentials.

`[Template] Paste the Code0 prompt(s) and key Code0 response(s) for this task here.`

### 3. Files or components involved `[Verified]`
- [README.md](file:///Users/nokeshkothagundla/Desktop/new-1/README.md) — the generated deliverable.
- [.env.example](file:///Users/nokeshkothagundla/Desktop/new-1/.env.example) — safe, credential-free template referenced by the README.

### 4. What I independently reviewed or tested
- `[Template]` Describe your review, e.g. confirming the endpoint list matches the routes and that no secret from `.env` appears in the README.
- `[Verified]` The README states the app is local-only/not deployed and uses only placeholder credentials.

### 5. Final outcome `[Verified]`
A complete README documenting the real endpoints, database collections, architecture, and exact setup/test commands, with no secrets and no deployment claims.

---

## Benefits and limitations of AI-assisted development

### Benefits observed
- **Speed on boilerplate and structure:** schema, route, middleware, and test scaffolding were produced quickly, leaving more time for review and design decisions.
- **Consistency:** a single response envelope, one error handler, and shared components were easier to apply uniformly with AI assistance.
- **Breadth of review:** the assistant surfaced issues (e.g. client-controlled role, weak JWT fallback) across many files that are easy to overlook manually.
- **Test generation:** expanding coverage across endpoints and UI states was faster.

### Limitations observed
- **Suggestions need verification.** AI output is a proposal, not a guarantee — every change had to be read and confirmed against the running application and tests.
- **No access to your intent or history.** The assistant does not know your prior decisions unless told, so context must be provided.
- **Can be confidently wrong.** Correct-looking code (or tests) may still fail; the automated suites and manual checks are what actually validated behaviour.
- **Interaction transcripts are not self-documenting.** As noted above, Code0 chat history is not stored in the repository, so prompt-level provenance must be captured separately.
- **Not a substitute for engineering judgment.** Architecture, security trade-offs, and final decisions remained human responsibilities.

### Working practice used
Treat AI output as a first draft: review it, run the tests, exercise the app in the browser, and keep a change only once it is understood and verified.

---

## Summary

| # | Activity | Key files | Verified outcome |
| --- | --- | --- | --- |
| 1 | Role assignment (S1) + JWT secret validation (S2) | `authController.js`, `env.js`, `User.js`, `api.test.js` | Server-assigned role; fatal error on weak secret; suite green |
| 2 | Professional-standards refactor | `response.js`, `errorHandler.js`, controllers | Uniform envelope, centralized errors, aggregation queries |
| 3 | Security review (10 checks) | `auth.js`, `rateLimit.js`, `redact.js`, `app.js` | Algorithm-pinned JWT, rate limiting, redacted logs, no committed secrets |
| 4 | Automated testing | `api.test.js`, `security.test.js`, `dashboard.test.jsx` | Backend 45/45, frontend 14/14 passing |
| 5 | Repository documentation | `README.md`, `.env.example` | Source-accurate, secret-free, no deployment claims |

> **Next step for the author:** replace every `[Template]` block above with your genuine Code0 prompts/responses and personal review notes, or delete any you cannot substantiate.
