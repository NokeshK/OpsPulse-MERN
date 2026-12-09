# OpsPulse — Incident & Service Health Tracker

**OpsPulse** is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application designed for small engineering and DevOps teams to register cloud services, track production incidents end-to-end, manage status timelines, and monitor reliability metrics in one unified workspace.

---

## Practical Problem Solved

Early-stage engineering and SRE teams often track service outages, incident severity, ownership, and post-incident root causes across fragmented chat threads and ad-hoc spreadsheets. OpsPulse centralizes:
- **Live Service Registry** — Track operational state (`operational`, `degraded`, `outage`, `maintenance`), owning teams, and health endpoints.
- **Structured Incident Lifecycle** — Move incidents cleanly from `investigating` → `identified` → `monitoring` → `resolved` with immutable timeline updates and post-incident root-cause summaries.
- **Operational Telemetry** — Surface real-time active incidents, critical open alerts, overall service health percentage, and Mean Time to Resolution (MTTR).

---

## Features & Functionality

1. **Authentication & Role-Aware Access (`JWT` + `bcryptjs`)**
   - Engineer registration and sign-in with strong password validation and hashed credentials.
   - One-click **Demo Sign-in** (`demo@opspulse.dev`) for rapid evaluation alongside seeded cloud services and incidents.
   - Public read-only status feed with JWT-protected mutations (`POST`, `PATCH`, `DELETE`).
2. **Service Health Registry (MongoDB `Service` Collection)**
   - Create, edit, quick-update operational status, and delete monitored cloud services.
   - Referential integrity check prevents deleting services that still have linked incidents (`409 Conflict`).
3. **Incident Management & Activity Timeline (MongoDB `Incident` Collection)**
   - Create, edit, and delete incidents with severity (`critical`, `high`, `medium`, `low`), assignee, and tags.
   - Multi-criteria filtering by keyword search (`q`), status, severity, service, sorting (`newest`, `oldest`, `severity`), and server-side pagination.
   - Embedded activity timeline (`timeline[]`) recording every status transition and engineering note.
4. **Validation, Error Handling & Accessibility**
   - Server-side schema validation via **Zod** + Mongoose validation + centralized structured error responses (`{ success: false, error: { code, message, details } }`).
   - Accessible React UI using native `<dialog>` modals, semantic `<search>` and `<table>` landmarks, container-query responsive mobile cards, and polite `aria-live` status announcements.

---

## Technologies Used

- **Frontend:** React 19, Vite, Lucide React, CSS3 (Container Queries, Logical Properties, Native `<dialog>`)
- **Backend:** Node.js (v22), Express.js, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Morgan
- **Database:** MongoDB + Mongoose ODM (`mongodb-memory-server` supported for isolated testing & zero-config local evaluation)
- **Testing:** Vitest, Supertest, React Testing Library, jsdom

---

## Application Architecture

```text
┌───────────────────────────┐        HTTP / JSON (Vite Proxy)        ┌──────────────────────────────────┐
│     React 19 Frontend     │  ───────────────────────────────────►  │     Express.js REST API          │
│  (Vite + Accessible UI)   │  ◄───────────────────────────────────  │  • Zod Request Validation        │
└───────────────────────────┘        JWT Bearer + Structured JSON    │  • JWT Auth & Role Middleware    │
                                                                     │  • Centralized Error Handler     │
                                                                     └────────────────┬─────────────────┘
                                                                                      │ Mongoose ODM
                                                                                      ▼
                                                                     ┌──────────────────────────────────┐
                                                                     │             MongoDB              │
                                                                     │  • users                         │
                                                                     │  • services                      │
                                                                     │  • incidents (+ timeline subdocs)│
                                                                     └──────────────────────────────────┘
```

### Project Structure

```text
opspulse/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── app.js                 # Express app factory
│   │   ├── server.js              # Entry point & graceful shutdown
│   │   ├── config/                # Env & MongoDB connection
│   │   ├── models/                # User, Service, Incident Mongoose schemas
│   │   ├── middleware/            # JWT auth, Zod validator, central error handler
│   │   ├── validators/            # Zod schemas
│   │   ├── controllers/           # Auth, Service, Incident handlers
│   │   ├── routes/                # /api/health, /api/auth, /api/services, /api/incidents
│   │   └── utils/seed.js          # Idempotent sample data seeder
│   └── tests/api.test.js          # Supertest + MongoDB integration suite
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/client.js          # Fetch API wrapper & error class
        ├── context/AuthContext.jsx
        ├── components/            # Modals, Service Panel, Incident Table, Filters, KPIs
        ├── styles/global.css
        └── tests/App.test.jsx     # React Testing Library UI suite
```

### Key API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API & MongoDB connection health check |
| `POST` | `/api/auth/register` | Public | Register a new engineer/viewer account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user |
| `GET` | `/api/services` | Public | List monitored services + status summary |
| `POST` | `/api/services` | Engineer JWT | Register a new service |
| `PATCH` | `/api/services/:id` | Engineer JWT | Update service details or status |
| `DELETE` | `/api/services/:id` | Engineer JWT | Remove service (blocked if incidents exist) |
| `GET` | `/api/incidents` | Public | Filter, search, sort, paginate incidents + KPI stats |
| `GET` | `/api/incidents/:id` | Public | Inspect single incident & timeline |
| `POST` | `/api/incidents` | Engineer JWT | Report a new incident |
| `PATCH` | `/api/incidents/:id` | Engineer JWT | Update incident fields or status |
| `POST` | `/api/incidents/:id/timeline` | Engineer JWT | Append timeline update & transition status |
| `DELETE` | `/api/incidents/:id` | Engineer JWT | Delete an incident |

---

## Setup & Installation Instructions

### Prerequisites
- **Node.js** v20+ and **npm** v10+
- **MongoDB** (local `mongod` instance or MongoDB Atlas connection string).
  *(If MongoDB is not installed locally, you can set `USE_IN_MEMORY_DB=true` in `.env` for an ephemeral evaluation database.)*

### 1. Clone and Configure Environment

```bash
git clone <your-public-github-repo-url>
cd opspulse
cp .env.example .env
```

Update `.env` with your `MONGODB_URI` and a strong `JWT_SECRET`.

### 2. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

---

## Running the Application

### Start the Backend API (Port `5001`)

```bash
cd backend
npm run dev
```

*(For zero-install MongoDB evaluation without a running `mongod`, run `USE_IN_MEMORY_DB=true npm run dev`.)*

### Start the React Frontend (Port `5173`)

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.
- **Demo Engineer Credentials:** `demo@opspulse.dev` / `DemoPass123!` (or click **Demo Sign-in** in the Sign-in modal).

### Run Automated Tests & Production Build

```bash
# Backend integration tests (Supertest + MongoDB Memory Server)
cd backend && npm test

# Frontend component tests & production bundle
cd frontend && npm test && npm run build
```

---

## Demonstration / Screenshots

> **[Action Required Before Submission]:** Start the app locally (`backend` + `frontend`), capture 2–3 screenshots (Dashboard/Incident Feed, Incident Timeline Modal, Service Health Registry), save them under `docs/screenshots/`, and embed them here.

---

## AI Development Experience (Code0 VS Code Extension)

> **[Action Required Before Submission]:** Use the **Code0 VS Code Extension** (`frigga.code0`) in VS Code on this repository for 3–5 concrete development tasks, verify each suggestion independently, and replace the template below with your genuine observations before submitting.

1. **Task 1 — Backend API & Schema Review (`backend/src/models/Incident.js`, `backend/src/controllers/incidentController.js`)**
   - *How Code0 helped:* [Describe the prompt/interaction you ran in Code0]
   - *What I independently verified:* [Explain how you checked Mongoose indexes, status transitions, and MTTR aggregation]
   - *Outcome:* [Final result]
2. **Task 2 — Validation & Error Handling (`backend/src/middleware/errorHandler.js`, `backend/src/validators/`)**
   - *How Code0 helped:* [Describe how Code0 assisted]
   - *What I independently verified:* [Verified 400/401/404/409 status codes via Supertest]
   - *Outcome:* [Final result]
3. **Task 3 — Frontend Component & Accessibility Refinement (`frontend/src/components/ModalDialog.jsx`, `IncidentTable.jsx`)**
   - *How Code0 helped:* [Describe how Code0 assisted]
   - *What I independently verified:* [Tested keyboard Tab/Esc navigation and responsive layout]
   - *Outcome:* [Final result]
4. **Task 4 — Automated Integration & UI Testing (`backend/tests/api.test.js`, `frontend/src/tests/App.test.jsx`)**
   - *How Code0 helped:* [Describe how Code0 assisted]
   - *What I independently verified:* [Ran `npm test` and confirmed all assertions pass]
   - *Outcome:* [Final result]

---

## Known Limitations

- **In-Memory Dev Option:** When `USE_IN_MEMORY_DB=true` is used without a real `MONGODB_URI`, data resets on server restart. Use a persistent MongoDB / Atlas URI for durable storage.
- **Authentication Storage:** JWTs are stored in `localStorage` for simplicity in this assessment; a production deployment should use `HttpOnly`, `Secure`, `SameSite` cookies with refresh-token rotation.
- **No Real-Time WebSockets:** Dashboard refreshes occur on user mutations or manual **Refresh** rather than live Server-Sent Events / WebSockets.
- **Rate Limiting:** Express rate limiting is not enabled by default and should be added before exposing the API to the public internet.
