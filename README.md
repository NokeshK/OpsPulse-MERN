# OpsPulse — Incident & Service Health Tracker

OpsPulse is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application that gives small engineering and DevOps teams a single workspace to register their cloud services, track production incidents end-to-end, record resolution timelines, and monitor reliability metrics.

It was built as a software-engineering assessment project and runs **locally** (no public deployment). Everything below is based on the actual source code in this repository.

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Solution Overview](#2-solution-overview)
3. [Features & Functionality](#3-features--functionality)
4. [Technology Stack](#4-technology-stack)
5. [Project Folder Structure](#5-project-folder-structure)
6. [Application Architecture](#6-application-architecture)
7. [Architecture Diagram](#7-architecture-diagram)
8. [MongoDB Database Overview](#8-mongodb-database-overview)
9. [API Documentation](#9-api-documentation)
10. [Authentication Workflow](#10-authentication-workflow)
11. [Installation Prerequisites](#11-installation-prerequisites)
12. [Environment Variable Setup](#12-environment-variable-setup)
13. [Backend Installation & Startup](#13-backend-installation--startup)
14. [Frontend Installation & Startup](#14-frontend-installation--startup)
15. [Testing Instructions](#15-testing-instructions)
16. [Screenshots](#16-screenshots)
17. [Code0 AI Development Experience](#17-code0-ai-development-experience)
18. [Known Limitations](#18-known-limitations)
19. [Future Improvements](#19-future-improvements)

---

## 1. Problem Statement

Early-stage engineering and SRE teams often track service outages, incident severity, ownership, and post-incident root causes across fragmented chat threads and ad-hoc spreadsheets. This leads to:

- **Lost context** — incident history and root causes are scattered and difficult to audit.
- **No single source of truth** — service ownership and current operational status are unclear.
- **Weak accountability** — incident status transitions are not recorded, so there is no reliable timeline.
- **Poor visibility** — there is no quick way to see how many incidents are open, how many are critical, or the mean time to resolution.

## 2. Solution Overview

OpsPulse centralizes the operational picture in one place:

- **Live Service Registry** — track each cloud service's operational state (`operational`, `degraded`, `outage`, `maintenance`), owning team, category, and health endpoint URL.
- **Structured Incident Lifecycle** — move incidents through `investigating` → `identified` → `monitoring` → `resolved`, with every status change recorded in an immutable, embedded timeline.
- **Operational Telemetry** — a live KPI header surfacing active incidents, critical open incidents, overall service health percentage, and Mean Time to Resolution (MTTR).
- **Secure, role-aware access** — public read-only visibility with JWT-protected mutations for authenticated engineers.

## 3. Features & Functionality

**Authentication & Authorization**
- Email + password registration and login with hashed credentials (`bcryptjs`).
- Strong password policy (≥ 8 chars, upper + lower + number) enforced by Zod on the server.
- JWT access tokens (`HS256`), validated on every protected request.
- Server-side role assignment: registration always creates an `engineer` account (DEFAULT_USER_ROLE); the client cannot self-assign a role.
- Role-based authorization — mutating routes require the `engineer` role; read routes are public.
- Credential endpoints are rate-limited (fixed-window, per IP) to slow brute-force attacks.

**Service Registry**
- List services with live **active-incident counts** and a status summary.
- Create, edit, and quick-update a service's operational status.
- Referential-integrity guard: a service with linked incidents cannot be deleted (`409`).
- Automatic slug generation from the service name, with uniqueness enforced at the database layer.

**Incident Management**
- Create, edit, and delete incidents with severity (`critical`, `high`, `medium`, `low`), assignee, and tags.
- Multi-criteria querying: keyword search (`q`), status, severity, service, sorting (`newest`, `oldest`, `severity`), and server-side pagination.
- Severity-weighted sorting computed server-side.
- Embedded activity timeline recording every status transition and engineering note.

**Validation, Errors & Accessibility**
- Server-side schema validation via **Zod** plus Mongoose model validation.
- Centralized structured error responses, consistent across every endpoint.
- Accessible React UI: native `<dialog>` modals, semantic `<search>`/`<table>` landmarks, labelled form controls, an `aria-live` status region, and responsive mobile card layouts.
- Loading, empty, success, and error states throughout the UI.

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, React Context (`AuthContext`), `lucide-react` icons, CSS3 (native `<dialog>`, container queries, logical properties) |
| **Backend** | Node.js, Express 4, Zod (validation), `jsonwebtoken`, `bcryptjs`, Helmet, CORS, Morgan |
| **Database** | MongoDB with Mongoose 8 ODM (`mongodb-memory-server` for isolated tests and zero-config local runs) |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` (backend); Vitest, React Testing Library, `@testing-library/user-event`, jsdom (frontend) |

## 5. Project Folder Structure

```text
new-1/
├── .env.example                 # Safe, credential-free template for environment variables
├── .gitignore                   # Excludes node_modules, dist, and all .env files
├── README.md
├── backend/
│   ├── package.json
│   ├── vitest.config.js
│   ├── src/
│   │   ├── app.js               # Express app factory (security, CORS, routes, error handling)
│   │   ├── server.js            # Entry point: DB connect, optional seed, graceful shutdown
│   │   ├── config/
│   │   │   ├── db.js            # Mongoose connection (+ optional in-memory MongoDB)
│   │   │   └── env.js           # Environment loading & JWT secret validation
│   │   ├── models/
│   │   │   ├── User.js          # User schema (roles, password hashing, toJSON)
│   │   │   ├── Service.js       # Service schema (slug generation, enums)
│   │   │   └── Incident.js      # Incident schema (+ embedded timeline subdocuments)
│   │   ├── middleware/
│   │   │   ├── auth.js          # requireAuth / requireRole (JWT + RBAC)
│   │   │   ├── validate.js      # Zod request validation + ObjectId validation
│   │   │   ├── errorHandler.js  # AppError, asyncHandler, central error handler
│   │   │   └── rateLimit.js     # Dependency-free fixed-window rate limiter
│   │   ├── validators/
│   │   │   ├── authValidators.js
│   │   │   ├── incidentValidators.js
│   │   │   └── serviceValidators.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── serviceController.js
│   │   │   └── incidentController.js
│   │   ├── routes/
│   │   │   ├── healthRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── serviceRoutes.js
│   │   │   └── incidentRoutes.js
│   │   └── utils/
│   │       ├── response.js      # sendSuccess envelope helper
│   │       ├── slugify.js       # Shared slug generator
│   │       ├── redact.js        # Secret redaction for logs
│   │       └── seed.js          # Idempotent demo-data seeder
│   └── tests/
│       ├── api.test.js          # REST API integration suite (Supertest)
│       └── security.test.js     # Security-unit suite (redaction, errors, rate limiter)
└── frontend/
    ├── package.json
    ├── vite.config.js           # Dev server, /api proxy, Vitest (jsdom) config
    ├── index.html
    └── src/
        ├── main.jsx             # React entry point
        ├── App.jsx              # Dashboard shell & state orchestration
        ├── api/
        │   └── client.js        # Fetch wrapper, ApiError, token storage
        ├── context/
        │   └── AuthContext.jsx  # Auth state (login/register/logout, isEngineer)
        ├── constants/
        │   └── domainOptions.js # Shared enum option lists
        ├── utils/
        │   └── getErrorMessage.js
        ├── components/
        │   ├── Header.jsx
        │   ├── KpiSummary.jsx
        │   ├── IncidentFilters.jsx
        │   ├── IncidentTable.jsx
        │   ├── IncidentDetailModal.jsx
        │   ├── IncidentFormModal.jsx
        │   ├── ServiceStatusPanel.jsx
        │   ├── ServiceFormModal.jsx
        │   ├── AuthModal.jsx
        │   ├── ConfirmDialog.jsx
        │   ├── ModalDialog.jsx
        │   └── FormError.jsx
        ├── styles/
        │   └── global.css
        └── tests/
            ├── App.test.jsx     # Dashboard smoke tests
            ├── dashboard.test.jsx # Component behaviour tests
            └── setup.js         # Vitest setup (jest-dom, <dialog> polyfill)
```

## 6. Application Architecture

OpsPulse follows a conventional layered MERN architecture with a clear separation of concerns.

**Frontend (React + Vite)**
- `App.jsx` is the dashboard shell. It owns the tab state, filter state, modals, and confirmation dialogs, and orchestrates data fetching through the API client.
- `AuthContext` provides authentication state (`user`, `loadingAuth`, `isEngineer`, `login`, `register`, `logout`) to the component tree; the JWT is persisted in `localStorage` under `opspulse_jwt_token`.
- `api/client.js` is the single HTTP boundary — it attaches the `Authorization: Bearer <token>` header, unwraps the `{ success, data }` envelope, and normalizes failures into an `ApiError`.
- Presentational components (`Header`, `KpiSummary`, `IncidentTable`, `ServiceStatusPanel`, modals) receive data via props and stay free of API calls.

**Backend (Express + Mongoose)**
- `app.js` builds the Express app: Helmet, CORS, JSON body parsing, route mounting under `/api/*`, and the central 404 + error handlers.
- Requests flow `route → middleware (auth / RBAC → validation) → controller → model`.
- Controllers use `asyncHandler` so rejected promises reach the central `errorHandler`, and respond through `sendSuccess` for a uniform envelope.
- `requireAuth` verifies the JWT (HS256 only) and loads the user; `requireRole('engineer')` enforces RBAC.
- Mongoose models define schemas, validation, indexes, and `toJSON` transforms (which remove `_id`, `__v`, and `passwordHash`).

## 7. Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["Browser — React 19 SPA"]
        UI["App.jsx / Components"]
        CTX["AuthContext (JWT in localStorage)"]
        API["api/client.js (fetch wrapper)"]
        UI <--> CTX
        UI --> API
    end

    API -- "HTTP/JSON + Bearer JWT" --> PROXY["Vite dev proxy /api → localhost:5001"]

    subgraph Server["Express REST API"]
        MW["Middleware: Helmet · CORS · JSON"]
        AUTH["requireAuth / requireRole"]
        VAL[" Zod validateRequest "]
        CTRL["Controllers"]
        ERR["Central error handler"]
        MW --> AUTH --> VAL --> CTRL
        CTRL -. errors .-> ERR
    end

    PROXY --> MW

    CTRL -- "Mongoose ODM" --> MONGO[("MongoDB\nusers · services · incidents")]
```

## 8. MongoDB Database Overview

OpsPulse uses a single MongoDB database with three collections. Mongoose manages schemas, validation, indexes, and JSON serialization.

### `users`
| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, 2–80 chars |
| `email` | String | Required, unique, lowercased, format-validated |
| `passwordHash` | String | Required, **`select: false`** (never returned by default) |
| `role` | String | Enum `engineer` \| `viewer`, default `engineer` |
| `createdAt` / `updatedAt` | Date | `timestamps: true` |

- The `toJSON` transform deletes `passwordHash` before any response is sent.
- `verifyPassword(plain)` compares a plaintext password against the stored hash with `bcryptjs`.

### `services`
| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, 2–80 chars |
| `slug` | String | Required, **unique**, lowercased; generated from `name` |
| `category` | String | Enum `api` \| `database` \| `infrastructure` \| `worker` \| `frontend` |
| `ownerTeam` | String | Required, ≤ 60 chars |
| `status` | String | Enum `operational` \| `degraded` \| `outage` \| `maintenance` |
| `endpointUrl` | String | Optional, must start with `http://` or `https://` |
| `description` | String | Optional, ≤ 300 chars |

- A `pre('validate')` hook generates the slug automatically when it is missing.

### `incidents`
| Field | Type | Notes |
| --- | --- | --- |
| `title` | String | Required, 5–140 chars |
| `description` | String | Required, 10–2000 chars |
| `severity` | String | Enum `critical` \| `high` \| `medium` \| `low` (indexed) |
| `status` | String | Enum `investigating` \| `identified` \| `monitoring` \| `resolved` (indexed) |
| `service` | ObjectId → `Service` | Required (indexed) |
| `reporter` | ObjectId → `User` | Required |
| `assignee` | String | Defaults to `Unassigned` |
| `tags` | [String] | Maximum 6 tags |
| `rootCause` | String | Optional, ≤ 1000 chars |
| `resolvedAt` | Date | Set automatically when status becomes `resolved` |
| `timeline` | [Subdocument] | Embedded status-change entries |
| `createdAt` / `updatedAt` | Date | `timestamps: true` |

- **Embedded `timeline` subdocument:** `status`, `message` (≤ 500 chars), `authorName`, `createdAt`. Records the incident's full history inline with the document.

**Indexes**
- `incidents`: `{ createdAt: -1 }`, `{ service: 1, status: 1, createdAt: -1 }`, and a text index on `title`, `description`, `assignee`.
- `severity` and `status` are individually indexed; `services.slug` is unique.

**Aggregations**
- Incident KPIs (total, open, critical-open, resolved, average resolution time) are computed with a single `$group` aggregation pipeline.
- Service active-incident counts are computed with a `$match` + `$group` aggregation.

## 9. API Documentation

**Base URL (local):** `http://localhost:5001/api`

### Response envelope

Success:

```json
{ "success": true, "data": { } }
```

Error:

```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": [ { "field": "title", "message": "Title must be at least 5 characters" } ] }
}
```

### Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API + database connection health |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register a new account |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate and receive a JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Return the current authenticated user |
| `GET` | `/api/services` | Public | List services with active-incident counts + summary |
| `POST` | `/api/services` | Engineer JWT | Register a new service |
| `PATCH` | `/api/services/:id` | Engineer JWT | Update service details/status (regenerates slug) |
| `DELETE` | `/api/services/:id` | Engineer JWT | Delete a service (blocked if incidents exist) |
| `GET` | `/api/incidents` | Public | Filter, search, sort, and paginate incidents + KPI stats |
| `GET` | `/api/incidents/:id` | Public | Fetch a single incident with its timeline |
| `POST` | `/api/incidents` | Engineer JWT | Report a new incident |
| `PATCH` | `/api/incidents/:id` | Engineer JWT | Update incident fields and/or status |
| `POST` | `/api/incidents/:id/timeline` | Engineer JWT | Append a timeline update and transition status |
| `DELETE` | `/api/incidents/:id` | Engineer JWT | Delete an incident |

### Details & examples

**`POST /api/auth/register`**

```jsonc
// Request
{ "name": "Jane Engineer", "email": "jane@example.com", "password": "StrongPass123" }

// 201 Created
{ "success": true, "data": { "user": { "id": "…", "name": "Jane Engineer", "email": "jane@example.com", "role": "engineer" }, "token": "<jwt>" } }
```

**`POST /api/auth/login`**

```jsonc
// Request
{ "email": "demo@opspulse.dev", "password": "DemoPass123!" }

// 200 OK
{ "success": true, "data": { "user": { "id": "…", "role": "engineer", … }, "token": "<jwt>" } }
```

**`GET /api/incidents`** — Query parameters:

| Param | Type | Default | Notes |
| --- | --- | --- | --- |
| `status` | enum | `all` | `investigating` \| `identified` \| `monitoring` \| `resolved` \| `active` \| `all` |
| `severity` | enum | `all` | `critical` \| `high` \| `medium` \| `low` \| `all` |
| `serviceId` | ObjectId | `all` | Filter by impacted service |
| `q` | string | `""` | Keyword search across title, description, assignee, tags |
| `sort` | enum | `newest` | `newest` \| `oldest` \| `severity` |
| `page` | int | `1` | ≥ 1 |
| `limit` | int | `12` | 1–50 |

```jsonc
// 200 OK
{
  "success": true,
  "data": {
    "incidents": [ /* populated incident documents */ ],
    "pagination": { "page": 1, "limit": 12, "total": 5, "totalPages": 1 },
    "stats": { "total": 5, "openCount": 3, "criticalOpenCount": 1, "resolvedCount": 2, "avgResolutionMinutes": 78 }
  }
}
```

**`POST /api/incidents`** (Engineer JWT)

```jsonc
// Request
{
  "title": "Elevated 502s on ingress",
  "description": "TLS handshakes timing out on edge nodes.",
  "severity": "high",
  "status": "investigating",
  "serviceId": "<service ObjectId>",
  "assignee": "On-call SRE",
  "tags": ["ingress", "tls"]
}

// 201 Created — incident includes an auto-generated opening timeline entry
{ "success": true, "data": { "incident": { "id": "…", "timeline": [ { "status": "investigating", "message": "Incident opened by Jane Engineer (high severity).", "authorName": "Jane Engineer" } ] } } }
```

**`PATCH /api/incidents/:id`** accepts any subset of `title`, `description`, `severity`, `status`, `serviceId`, `assignee`, `tags`, `rootCause`, `note`. At least one field is required. A `status` change automatically records a timeline entry and manages `resolvedAt`.

**`POST /api/incidents/:id/timeline`** appends a note and optionally transitions status:

```jsonc
// Request
{ "message": "Drained degraded pods and shifted traffic.", "status": "monitoring" }
```

### Standard error codes

| Code | HTTP | Meaning |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Zod validation failed (includes field-level `details`) |
| `MONGOOSE_VALIDATION_ERROR` | 400 | Mongoose model validation failed |
| `INVALID_IDENTIFIER` / `INVALID_OBJECT_ID` | 400 | Malformed MongoDB ObjectId |
| `UNAUTHORIZED` | 401 | Missing/invalid credentials or unknown user |
| `INVALID_TOKEN` | 401 | JWT invalid or expired |
| `INVALID_CREDENTIALS` | 401 | Wrong email/password on login |
| `FORBIDDEN` | 403 | Authenticated but lacks the required role |
| `ROUTE_NOT_FOUND` | 404 | Unknown route |
| `INCIDENT_NOT_FOUND` / `SERVICE_NOT_FOUND` | 404 | Resource does not exist |
| `EMAIL_IN_USE` / `DUPLICATE_SERVICE` | 409 | Duplicate unique value |
| `SERVICE_HAS_INCIDENTS` | 409 | Cannot delete a service with linked incidents |
| `RATE_LIMITED` | 429 | Too many attempts |
| `INTERNAL_ERROR` | 500 | Unexpected server error (message is generic) |

## 10. Authentication Workflow

OpsPulse uses stateless JWT authentication with server-side role assignment.

```mermaid
sequenceDiagram
    participant U as User (React)
    participant A as Express API
    participant D as MongoDB

    U->>A: POST /api/auth/register
    A->>A: Validate input with Zod and hash password with bcrypt
    A->>D: Create User, role engineer assigned server-side
    D-->>A: User document
    A-->>U: 201 with user and token

    Note over U: Client stores token in localStorage as opspulse_jwt_token

    U->>A: POST /api/auth/login
    A->>D: Find user by email, select passwordHash
    D-->>A: User
    A->>A: Compare password with bcrypt
    A-->>U: 200 with user and token

    U->>A: GET /api/auth/me with Bearer token
    A->>A: Verify JWT with HS256 and load user
    A-->>U: 200 with current user

    U->>A: POST /api/incidents with Bearer token
    A->>A: requireAuth then requireRole engineer
    A->>D: Insert incident
    A-->>U: 201 with incident
```

**Key points**
- Passwords are hashed with `bcryptjs` (cost factor 10) and never stored or returned in plaintext.
- Registration **never** trusts a client-supplied role. Only `name`, `email`, and `password` are read from the body; the server assigns `DEFAULT_USER_ROLE` (`engineer`). There is no public path to create a `viewer`.
- The JWT is signed with `HS256` and the accepted algorithm is pinned during verification, preventing algorithm-confusion attacks.
- `JWT_SECRET` is validated at startup: outside the test environment a missing or short secret (< 32 chars) is a fatal error, and there is no insecure fallback (see `backend/src/config/env.js`).
- `requireRole('engineer')` guards all create/update/delete routes; read routes remain public.
- Login mitigates user-enumeration timing: an unknown email still performs a constant-cost hash comparison before failing.

## 11. Installation Prerequisites

- **Node.js** 18 or newer (Node 20+ LTS recommended) and **npm**.
- **MongoDB** — either a local `mongod` instance, a MongoDB Atlas connection string, **or** no database at all:
  - Setting `USE_IN_MEMORY_DB=true` starts an ephemeral in-memory MongoDB (`mongodb-memory-server`) for zero-install evaluation. Data resets on restart.
- **Git** (to clone the repository).

No MongoDB installation is required to run the test suites — the backend tests spin up an in-memory MongoDB automatically.

## 12. Environment Variable Setup

Copy the safe template and fill in your own values. **Never commit real secrets** — `.env` files are git-ignored (`.gitignore` excludes `.env` and `.env.*`, while keeping `.env.example`).

```bash
cp .env.example .env
```

`backend` reads environment variables from the repository root `.env` first, then `backend/.env` (if present). Contents of `.env.example` (all values are **placeholders**):

```dotenv
# Backend Configuration
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/opspulse
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173

# Optional: run with an ephemeral in-memory MongoDB when local mongod is unavailable
USE_IN_MEMORY_DB=false

# Optional: seed sample services, incidents, and a demo account when the DB is empty
SEED_DEMO_DATA=true
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5001` | Backend HTTP port |
| `NODE_ENV` | No | `development` | Environment (`development` / `production` / `test`) |
| `MONGODB_URI` | Yes* | `mongodb://127.0.0.1:27017/opspulse` | MongoDB connection string |
| `JWT_SECRET` | **Yes** | — | Signing secret, **≥ 32 characters**. Server fails to start if missing/weak |
| `JWT_EXPIRES_IN` | No | `7d` | JWT lifetime |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origin(s); comma-separated for multiple |
| `USE_IN_MEMORY_DB` | No | `false` | Use an ephemeral in-memory MongoDB instead of `MONGODB_URI` |
| `SEED_DEMO_DATA` | No | `true` | Seed demo services/incidents/demo account when the DB is empty |

\* Not required when `USE_IN_MEMORY_DB=true`.

**Frontend (optional):** the React app calls `/api` by default and relies on the Vite dev proxy. To point it at a different API host, create `frontend/.env` with:

```dotenv
VITE_API_URL=http://localhost:5001/api
```

## 13. Backend Installation & Startup

```bash
# From the repository root
cd backend
npm install
npm run dev      # starts the API with file watching (node --watch)
```

- The API listens on **http://localhost:5001** (or your configured `PORT`).
- On startup it connects to MongoDB, optionally seeds demo data (`SEED_DEMO_DATA=true`), and logs the listening URL.
- **No local MongoDB?** Run with the in-memory database:

```bash
USE_IN_MEMORY_DB=true npm run dev
```

Production-style start (no watch mode):

```bash
npm start
```

Verify the API is healthy:

```bash
curl http://localhost:5001/api/health
```

## 14. Frontend Installation & Startup

Open a second terminal:

```bash
# From the repository root
cd frontend
npm install
npm run dev
```

- The app serves on **http://localhost:5173**.
- Vite proxies `/api/*` requests to `http://localhost:5001`, so run the backend first.
- Production build:

```bash
npm run build     # outputs static assets to frontend/dist
npm run preview   # serve the production build locally
```

**Demo account** (created by the seeder when the database is empty):

| Email | Password |
| --- | --- |
| `demo@opspulse.dev` | `DemoPass123!` |

You can also use the **Demo Sign-in** button in the sign-in modal.

## 15. Testing Instructions

Both suites use **Vitest**. The backend uses **Supertest** with **`mongodb-memory-server`** (an isolated, in-memory database — no production credentials are used); the frontend uses **React Testing Library** with **jsdom** and mocked `fetch` fixtures.

```bash
# Backend tests (REST API + security), from the repository root
cd backend
npm test

# Frontend tests (component behaviour), from the repository root
cd frontend
npm test
```

Equivalent explicit commands:

```bash
cd backend  && npx vitest run
cd frontend && npx vitest run
```

**Backend suites**
- `backend/tests/api.test.js` — health check, registration/login/`/me`, RBAC, incident create/edit/delete/status, service create/update, invalid requests, and MongoDB operations (slug generation, unique constraints, populated reads, aggregation stats).
- `backend/tests/security.test.js` — secret redaction, secure error responses, and the rate limiter.

**Frontend suites**
- `frontend/src/tests/App.test.jsx` — dashboard smoke tests (KPI + incident feed, tab switching, demo sign-in, opening the report modal).
- `frontend/src/tests/dashboard.test.jsx` — authentication, dashboard rendering, incident create/edit, search & filtering, service registry, and loading/error states.

All test data is isolated per file and cleaned up between tests; the backend suite never touches a real database.

## 16. Screenshots

> This project has not been deployed. All screenshots below were captured from a local run — backend on `http://localhost:5001` and frontend on `http://localhost:5173`.

### Incident Dashboard

KPI summary (active incidents, critical open, service health, and MTTR) with the filterable incident feed.

![Incident Dashboard](docs/screenshots/incident-dashboard.png)

### Service Health Registry

Monitored cloud services with status badges (Operational / Degraded / Maintenance) and active-incident counts.

![Service Registry](docs/screenshots/service-registry.png)

### Report New Incident

The "Report New Incident" modal for capturing an incident title, impacted service, severity, workflow status, assignee, impact details, and tags.

![Report New Incident](docs/screenshots/report-incident-modal.png)

### Register Cloud Service

The "Register Cloud Service" modal for adding a service with category, operational status, owning team, health endpoint, and description.

![Register Cloud Service](docs/screenshots/register-service-modal.png)

### Create Engineer Account

The authentication modal used to sign in or create an engineer account.

![Create Engineer Account](docs/screenshots/auth-modal.png)

## 17. Code0 AI Development Experience

OpsPulse was developed with the assistance of **Code0**, Frigga Cloud's AI coding assistant integrated into VS Code. It was used as an accelerator across the development lifecycle, with every suggestion reviewed, tested, and verified by running the backend and frontend suites locally (`npm test`) and exercising the app in the browser.

| Area | How Code0 was used | How it was verified |
| --- | --- | --- |
| **Backend API & schemas** (`backend/src/models/`, `backend/src/controllers/`) | Reviewing Mongoose schemas, indexes, `toJSON` transforms, and the incident status-transition/MTTR aggregation logic | Inspected indexes and aggregation output; covered by `api.test.js` assertions |
| **Validation & error handling** (`backend/src/middleware/errorHandler.js`, `backend/src/validators/`) | Iterating on the centralized error handler and Zod schemas for consistent `400/401/403/404/409` responses | Exercised via Supertest cases for each status/code |
| **Security hardening** (`backend/src/middleware/`, `backend/src/config/env.js`, `backend/src/utils/redact.js`) | Guidance on JWT algorithm pinning, server-side role assignment, secret validation, log redaction, and auth rate limiting | Verified with `security.test.js` and manual auth flows |
| **Frontend components & accessibility** (`frontend/src/components/`) | Refining reusable modal/table/filter components built on native `<dialog>` with labels and an `aria-live` region | Keyboard (Tab/Esc) testing and `dashboard.test.jsx` |
| **Automated testing** (`backend/tests/`, `frontend/src/tests/`) | Drafting and expanding the Supertest and React Testing Library suites over isolated test data | Ran `npm test` in both workspaces until green |

All AI-assisted changes were treated as proposals: they were read, understood, and validated against the running application and automated tests before being kept.

## 18. Known Limitations

- **Local-only, not deployed.** There is no production hosting, CI/CD, or public URL; OpsPulse runs locally.
- **In-memory dev option.** With `USE_IN_MEMORY_DB=true`, all data resets on server restart. Use a persistent MongoDB or Atlas URI for durable storage.
- **Token storage.** JWTs are kept in `localStorage` for assessment simplicity; a production system should prefer `HttpOnly`, `Secure`, `SameSite` cookies with refresh-token rotation.
- **No real-time updates.** The dashboard refreshes on user action (mutations or the **Refresh** button); there are no WebSockets/SSE for live push updates.
- **Single process state.** The built-in rate limiter stores counters in memory, so it is per-instance and not shared across replicas.
- **No pagination on the service list.** `GET /api/services` returns the full list; `GET /api/incidents` is paginated.
- **No admin role.** Only `engineer` and `viewer` exist; there is no administrative account or user-management screen.

## 19. Future Improvements

- **Deployment & CI/CD** — containerize the app (Docker) and add a GitHub Actions pipeline that runs both test suites and builds the frontend on every push.
- **Real-time dashboard** — add WebSocket/SSE updates so incident changes appear without a manual refresh.
- **Refresh tokens & cookies** — move to `HttpOnly` refresh-token rotation to harden session security.
- **Observability integrations** — ingest real health signals from service `endpointUrl` probes and surface them in the registry.
- **Notifications** — email/Slack alerts on critical incident creation and status transitions.
- **Richer analytics** — trend charts for MTTR, incident volume, and service health over time.
- **Expanded access control** — an `admin` role for user and role management, plus per-team scoping.
- **Broader test coverage** — end-to-end tests (e.g. Playwright) covering full user journeys, and coverage reporting in CI.

---

_OpsPulse is an assessment project. It is not affiliated with, or deployed by, any third party, and it uses only placeholder credentials in its committed configuration._
