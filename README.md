# Smart Student Productivity Assistant

A full-stack MERN application that helps college students manage academic tasks, deadlines, study sessions and productivity.

> **Live demo:** https://ssp-backend-dflp.onrender.com
> **API health check:** https://ssp-backend-dflp.onrender.com/api/health
>
> Frontend and API are served by one Render web service (free tier): the first request after idle can take ~50 seconds while it wakes up.

---

## Features

| Area | What it does |
|------|--------------|
| **Authentication** | Register / login with JWT, bcrypt-hashed passwords, protected routes, auto-logout on expired token, rate-limited auth endpoints |
| **Dashboard** | Total, pending, completed and overdue counts, productivity %, 7-day completion chart, status donut, priority and category charts, today's tasks |
| **Task management** | Create, edit, delete (with confirmation), mark complete/pending, title, description, priority (Low/Medium/High), due date, category |
| **Search & filters** | Search by title/description, filter by status (incl. overdue), priority and category, sort by due date, priority or newest |
| **Study Planner** | Weekly Mon–Sun overview, study sessions with start time and duration, selected-day schedule, upcoming deadlines (14 days) |
| **Profile** | View profile, update name, see email and join date, secure logout |
| **UI/UX** | Responsive SaaS layout with sidebar (mobile drawer), light/dark mode, loading, empty and error states, toast notifications, client + server validation |

## Tech stack

**Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, react-hot-toast, lucide-react
**Backend:** Node.js, Express, MongoDB Atlas, Mongoose, JWT, bcryptjs, express-validator, helmet, express-rate-limit

## Architecture

```mermaid
flowchart LR
  subgraph Browser["React app (Vite)"]
    P[Pages] --> C[AuthContext / ThemeContext]
    P --> S[services/*.js]
    S --> AX[Axios instance<br/>adds Bearer token]
  end
  AX -- "HTTPS + JSON<br/>Authorization: Bearer JWT" --> R
  subgraph API["Express REST API"]
    R[Routes] --> V[express-validator]
    V --> M[auth middleware<br/>verifies JWT]
    M --> CT[Controllers]
    CT --> MD[Mongoose models]
    CT -.errors.-> EH[Central error handler]
  end
  MD --> DB[(MongoDB Atlas)]
```

**Request flow:** a page calls a service function → Axios attaches the JWT → Express route runs validation → `protect` middleware verifies the token and loads `req.user` → controller queries MongoDB **always filtered by `user: req.user._id`** → JSON response. Any thrown error is turned into `{ success: false, message, errors? }` with the right HTTP status by `errorHandler.js`.

### Folder structure

```
├── backend/
│   ├── scripts/smokeTest.js      # end-to-end API test (npm run smoke)
│   └── src/
│       ├── config/db.js          # MongoDB connection
│       ├── controllers/          # auth, task, user logic
│       ├── middleware/           # auth (JWT), validate, errorHandler
│       ├── models/               # User, Task (Mongoose schemas)
│       ├── routes/               # /api/auth, /api/tasks, /api/users
│       ├── utils/                # ApiError, asyncHandler, generateToken, dates
│       ├── validators/           # express-validator rule sets
│       ├── app.js                # Express app (middleware + routes)
│       └── server.js             # entry point: env, DB, listen
├── frontend/
│   └── src/
│       ├── components/           # Sidebar, TaskItem, TaskFormModal, ConfirmDialog, ...
│       ├── context/              # AuthContext, ThemeContext
│       ├── hooks/useTaskActions.js
│       ├── layouts/              # DashboardLayout, AuthLayout
│       ├── pages/                # Login, Register, Dashboard, Tasks, Planner, Profile
│       ├── services/             # api.js (Axios), authService, taskService
│       └── utils/                # date helpers, constants
└── docs/CODE0_LOG.md
```

## API reference

All endpoints are prefixed with `/api`. 🔒 = requires `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/auth/register` | `{ name, email, password }` → `{ token, user }` (201) |
| POST | `/auth/login` | `{ email, password }` → `{ token, user }` |
| GET 🔒 | `/auth/me` | Current user |
| GET 🔒 | `/tasks` | List tasks. Query: `search, status (pending/completed/overdue), priority, category, type (task/study), from, to (YYYY-MM-DD), sort (dueDate, -dueDate, priority, -priority, -createdAt)` |
| POST 🔒 | `/tasks` | Create. Body: `title*, dueDate* (YYYY-MM-DD), description, priority, category, type, startTime (HH:MM), duration (min)` |
| GET 🔒 | `/tasks/stats` | Dashboard statistics + today's tasks. Query: `today=YYYY-MM-DD` (client's local date) |
| GET 🔒 | `/tasks/:id` | Get one task |
| PUT 🔒 | `/tasks/:id` | Update a task |
| PATCH 🔒 | `/tasks/:id/toggle` | Toggle pending ↔ completed |
| DELETE 🔒 | `/tasks/:id` | Delete a task |
| GET 🔒 | `/users/profile` | Get profile |
| PUT 🔒 | `/users/profile` | Update name `{ name }` |

**Status codes used:** 200, 201, 400 (validation / bad id / bad JSON), 401 (missing, invalid or expired token; wrong credentials), 404 (not found or not owned), 409 (email already registered), 429 (too many auth attempts), 500.

## Security & data isolation

- Passwords hashed with bcrypt (10 salt rounds); `password` has `select: false` and is stripped from every JSON response.
- JWT signed with `JWT_SECRET`, expiry from `JWT_EXPIRES_IN`; the middleware also checks the user still exists.
- Every task query includes `user: req.user._id`. Accessing another user's task returns **404**, so ids can't be probed.
- Only whitelisted fields can be written (no mass assignment of `user`, `completedAt`, ...).
- Input validated twice: in the React forms (fast feedback) and with express-validator on the server (source of truth).
- `helmet` security headers, frontend served from the same origin as the API (CORS only allows the local dev server and optional `CLIENT_URL`), Content-Security-Policy, 10 kB JSON body limit, rate limit on `/auth/login` and `/auth/register`.
- Login returns one generic message for wrong email or password.

## Getting started (local)

**Prerequisites:** Node.js 18+, npm, a free MongoDB Atlas cluster.

### 1. MongoDB Atlas
1. Create a free M0 cluster at <https://cloud.mongodb.com>.
2. **Database Access** → add a database user with a password.
3. **Network Access** → add your IP (or `0.0.0.0/0` for deployment platforms).
4. **Connect → Drivers** → copy the connection string and put a database name in it, e.g. `.../ssp?retryWrites=true&w=majority`.

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
# edit .env: MONGO_URI, JWT_SECRET
npm run dev                 # http://localhost:5000/api/health
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173 (/api is proxied to the backend)
```

Or from the project root: `npm run backend` and `npm run frontend` (two terminals). To test the production setup locally: `npm run build` then `npm start` and open http://localhost:5000.

### Environment variables

| File | Variable | Example / meaning |
|------|----------|-------------------|
| backend/.env | `PORT` | `5000` |
| backend/.env | `NODE_ENV` | `development` / `production` |
| backend/.env | `MONGO_URI` | Atlas connection string (**secret**) |
| backend/.env | `JWT_SECRET` | long random string (**secret**) |
| backend/.env | `JWT_EXPIRES_IN` | `7d` |
| backend/.env | `CLIENT_URL` | optional: extra allowed origins if the frontend is hosted elsewhere |
| frontend/.env | `VITE_API_URL` | optional: only if the API is on another server (default `/api`) |

`.env` files are git-ignored. Never commit real secrets.

## Testing

### Automated API smoke test
With the backend running against your database:
```bash
cd backend
npm run smoke                                   # local
BASE_URL=https://your-api.onrender.com npm run smoke   # deployed
```
It registers two throwaway users and checks: validation errors, duplicate email (409), wrong password (401), missing/invalid token (401), all CRUD operations, search, filters (priority, overdue), sorting, planner date-range query, toggle, dashboard statistics, profile update, **and that user B cannot read, update or delete user A's tasks**. It cleans up the tasks it created.

**Results (19 Dec 2026):** 39 passed, 0 failed, both locally and against the deployed API (`https://ssp-backend-dflp.onrender.com`).

### Manual test checklist
Results as of 20 Dec 2026. “API” rows are proven by `npm run smoke` (39/39 locally and on Render); “live site” rows by the screenshots below.

| # | Scenario | Expected | Result |
|---|----------|----------|--------|
| 1 | Register with mismatched passwords | Inline error, no request | Not yet checked in UI (server rule tested by smoke test) |
| 2 | Register a new account | Redirect to dashboard, toast | ✅ Live site: account created, dashboard shown (screenshots) |
| 3 | Refresh page while logged in | Stay logged in | Not yet checked |
| 4 | Open `/dashboard` in a private window | Redirect to `/login` | ✅ API: requests without a token return 401 (smoke test) |
| 5 | Create task with empty title | "Title is required" | ✅ API: 400 “Title is required” (smoke test) |
| 6 | Create, edit, complete, delete a task | Lists, counts and charts update | ✅ Create + complete on live site (screenshots); update/toggle/delete via API (smoke test) |
| 7 | Search + filter + sort on Tasks page | Correct results / order | ✅ API: search, priority filter, overdue filter, sort (smoke test) |
| 8 | Task with past due date | Red "Overdue" badge, counted on dashboard | ✅ API: overdue filter and dashboard count (smoke test) |
| 9 | Add study session in Planner | Appears on the chosen day, sorted by time | Planner week view, today list and deadlines on live site (screenshots); study-session query via API (smoke test) |
| 10 | Update name on Profile | Name updates in header | ✅ API: name update + empty-name 400 (smoke test) |
| 11 | Logout | Confirmation, then redirect to login | Not yet checked |
| 12 | Mobile width (~390px) | Sidebar becomes drawer, layout readable | Not yet checked |
| 13 | Toggle dark mode, reload | Theme persists | ✅ Dark mode on live site (screenshots); persistence not yet checked |

## Deployment

The whole app runs as **one Render web service**: Express serves the API under `/api` and the built React app for every other path. Same origin means no CORS configuration and a single URL.

Configured in [`render.yaml`](render.yaml) (Render Blueprint):

| Setting | Value |
|---------|-------|
| Build command | `npm run build` (installs backend + frontend, builds React into `frontend/dist`) |
| Start command | `npm start` (starts Express, which serves `frontend/dist`) |
| Health check | `/api/health` (also reports whether MongoDB is connected) |
| Env vars | `MONGO_URI`, `JWT_SECRET` (entered in the Render dashboard), `JWT_EXPIRES_IN=7d`, `NODE_ENV=production` |

In Atlas Network Access allow `0.0.0.0/0` (Render has no fixed IP on the free tier).

If MongoDB is unreachable the server **does not crash**: it keeps retrying every 10 s, API calls return `503`, and `/api/health` shows `"database":"disconnected"` with the reason.

## Future improvements

Suggested during the Code0 architecture review (Activity 1):

- Service layer between controllers and Mongoose models, so business logic can be unit-tested without a database.
- Pagination (`page`, `limit`) for `GET /api/tasks`.
- Compound index `{ user, status, dueDate }` for the overdue filter; combine the dashboard count queries into one aggregation.
- Shared frontend data-fetching hooks (`useTasks`, `useStats`) to remove per-page duplication.
- Short-lived access tokens with an HttpOnly refresh-token cookie; bcrypt cost 12.
- Gradual TypeScript for shared shapes (Task, User, API responses).

## Known limitations

- Free Render instances sleep when idle; the first request can take ~30–50 s.
- JWT is stored in `localStorage` (simple, but readable by injected scripts); an httpOnly cookie would be more secure.
- No password reset / email verification.
- The "completed in the last 7 days" chart groups by UTC day, so completions near midnight IST can land on the neighbouring day.
- Study sessions are single events (no recurring schedules).
- No automated frontend tests; the backend is covered by the smoke test script.

## Code0 usage

Code0 (VS Code extension) was used during development. The full log is in [`docs/CODE0_LOG.md`](docs/CODE0_LOG.md).

### Activity 1 – Architecture analysis and request-flow review (19 Dec 2026)

- **Prompt:** "Analyze this MERN project (backend/src and frontend/src). Explain how a request flows from a React page to MongoDB and suggest structural improvements."
- **What Code0 did:** read the backend and frontend source, traced *create task* end to end (React page → `useTaskActions` → `taskService` → Axios with Bearer JWT → `protect` → express-validator → `taskController` → Mongoose → MongoDB → JSON → toast/reload), listed strengths, and proposed 14 improvements.
- **My verification:** checked each claim against the code. The flow, middleware order, ownership filtering and rate-limit/bcrypt details were correct; it over-counted the dashboard queries (said 8, the code runs 7). Flow confirmed by the smoke test (39/39 passing locally and on Render).
- **Outcome:** architecture confirmed; suggestions recorded under *Future improvements*. No code changes.

### Activity 2 – Security review of authentication (19 Dec 2026)

- **Prompt:** "Review backend/src/middleware/auth.js, controllers/authController.js and models/User.js for security issues in password hashing, JWT handling and user data isolation."
- **What Code0 did:** ran its Security Reviewer agent and reported 12 findings (3 "Critical", 6 "High", 3 Medium/Low).
- **My verification:** checked every finding in the code and with small Node test scripts. **Confirmed:** HS512 tokens signed with the same secret were accepted; bcrypt truncates passwords after 72 bytes; lowercase `bearer` was rejected. **False positives:** duplicate-registration race (unique index + 409 handler already exist), password leaking from `/auth/me` (`select:false` + `toJSON`), logout on failed login (already excluded), 500 on malformed id, password bypass via updates (no such code path).
- **Fixes applied:** pinned JWT to HS256 on sign and verify, case-insensitive Bearer scheme, password max 72 chars.
- **Verified after fix:** HS512 token → 401, `bearer` → 200, 73-char password → 400; existing tokens unaffected. Full details in [`docs/CODE0_LOG.md`](docs/CODE0_LOG.md).

### Activity 3 – Mongoose 8 → 9 upgrade review (20 Dec 2026)

- **Prompt:** "I upgraded Mongoose from 8 to 9 and the app crashed on register. Check backend/src for code that breaks in Mongoose 9 (middleware next(), query options) and explain the fixes."
- **What Code0 did:** searched and read the models, controllers, config and validators. It claimed the async `pre('save')` hook must call `next()` in Mongoose 9 and proposed adding it back; it confirmed the other queries/options are compatible.
- **My verification:** Mongoose 9.13.6's own types show pre-save hooks receive `opts`, not `next`. A runtime test of Code0's version threw **`TypeError: next is not a function`** (the original crash); the current version hashed the password correctly. Smoke test: 39/39.
- **Outcome:** rejected the main suggestion (it would have reintroduced the bug), kept the existing fix, accepted the compatibility check for the rest.

**Summary of AI use:** across three sessions Code0 helped map the architecture, surfaced two real security issues (fixed), and checked Mongoose compatibility. Every answer was verified against the code, tests and package types; incorrect suggestions (5 security false positives and the `next()` advice) were documented and not applied.

## Screenshots

Taken from the live deployment (dark mode).

**Dashboard** – stat cards, productivity %, charts and today's tasks
![Dashboard](docs/screenshots/dashboard.png)
![Dashboard charts](docs/screenshots/dashboard-charts.png)

**Tasks** – search, filter by status / priority / category, sort, edit and delete
![Tasks](docs/screenshots/tasks.png)

**Study Planner** – weekly overview, selected-day schedule and upcoming deadlines (second image: after completing a task)
![Study Planner](docs/screenshots/planner.png)
![Study Planner after completing a task](docs/screenshots/planner-completed.png)

**Profile** – view and update name, email, join date, logout
![Profile](docs/screenshots/profile.png)

## Author

**Chappati Mohan** · chappatimohan@gmail.com · [GitHub: MOHAN1821](https://github.com/MOHAN1821)
# smart-student-productivity-assistan
