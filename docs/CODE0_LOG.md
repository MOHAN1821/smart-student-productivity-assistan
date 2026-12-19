# Code0 Usage Log

Record **real** Code0 sessions here as you do them, then copy the best 3–5 into the README.
Only write what actually happened: the exact prompt, what Code0 produced, what you changed, and how you checked it.
Save a screenshot of each Code0 conversation in `docs/screenshots/code0-N.png`.

---

## Activity 1 – Architecture analysis and request-flow review

- **Date:** 19 December 2026
- **Goal:** Get an independent review of the project structure and confirm how a request travels from a React page to MongoDB, before final submission.
- **Prompt given to Code0 (exact):**

  ```
  Analyze this MERN project (backend/src and frontend/src). Explain how a request flows from a React page to MongoDB and suggest structural improvements.
  ```

- **Files Code0 inspected:** the backend routes, controllers, middleware, models, validators, utils, `app.js`, `server.js`; the frontend `services/api.js`, `taskService.js`, `AuthContext.jsx`, `hooks/useTaskActions.js`, pages. It made no code changes.
- **What Code0 produced:**
  - A step-by-step trace of **creating a task**: `Tasks.jsx` → `useTaskActions.save` → `taskService.createTask` → Axios instance (adds `Authorization: Bearer <jwt>`) → `POST /api/tasks` → `protect` (JWT verify + user lookup) → `createTaskRules` + `validate` → `taskController.createTask` (`pickAllowed`, `Task.create` with `user: req.user._id`) → Mongoose schema validation → MongoDB → JSON response → toast + reload.
  - Strengths it identified: separation into routes/controllers/models/middleware, ownership filtering on every task query, mass-assignment protection, central error handler, auth rate limiting, DB retry instead of crash-looping.
  - 14 improvement suggestions; the main ones: a service layer between controllers and Mongoose, pagination for `GET /api/tasks`, a compound index `{ user, status, dueDate }` for the overdue query, combining the dashboard count queries into one aggregation, shared frontend data-fetching hooks, bcrypt cost 12, shorter JWT + refresh tokens, gradual TypeScript.
- **How I verified it:** checked its claims against the code.
  - Request path, `protect` → validators → controller order, `pickAllowed`, `findOwnedTask` filtering by `{ _id, user }`: **correct**.
  - Rate limit 20 requests / 15 min in production (`authRoutes.js`), bcrypt cost 10 (`User.js`), only two compound indexes (`Task.js`), no pagination in `getTasks`: **correct**.
  - It said `getStats` runs **8** queries; the code runs **7** (one `Promise.all` in `taskController.getStats`). Minor inaccuracy, the suggestion still applies.
  - The flow it described matches the automated smoke test (`npm run smoke`), which passes 39/39 locally and against the deployed API.
- **Outcome:** Confirmed the architecture and data-isolation design. No code changed in this activity; the most relevant suggestions were added to the README under **Future improvements**.
- **Screenshot:** `docs/screenshots/code0-1.png` (add if available)

---

## Activity 2 – Security review of authentication (verified, 3 fixes applied)

- **Date:** 19 December 2026
- **Goal:** Find security weaknesses in password hashing, JWT handling and user data isolation.
- **Prompt given to Code0 (exact):**

  ```
  Review backend/src/middleware/auth.js, controllers/authController.js and models/User.js for security issues in password hashing, JWT handling and user data isolation.
  ```

- **What Code0 did:** delegated to its "Security Reviewer" agent, read the three files plus `package.json`, and returned 12 findings rated Critical/High/Medium/Low, with one-line fixes. It made no code changes.
- **How I verified each finding** (code inspection + small Node test scripts):

  | # | Code0 claim | Verdict | Evidence |
  |---|-------------|---------|----------|
  | 5 | `jwt.verify` accepts any algorithm, incl. `none` | **Partly true** | Test: a `none` token is already rejected by jsonwebtoken v9, but an **HS512** token signed with the same secret was accepted. Fixed. |
  | 3 | bcrypt silently truncates passwords at 72 bytes | **True** | Test: an 80-char password whose first 72 chars match the original passed `bcrypt.compare`. Fixed (max 72). Cost 10 kept (acceptable), listed as future work. |
  | 4 | Lowercase `bearer` scheme rejected | **True (minor)** | RFC 7235: scheme is case-insensitive. Fixed. |
  | 1 | Updates bypass the pre-save hash | **Not exploitable here** | The only update (`updateProfile`) changes `name` only; no code path updates the password. |
  | 2, 6 | Concurrent register → raw duplicate-key error / double accounts | **False** | Unique index on `email` allows only one insert; `errorHandler.js` already maps error 11000 to **409**. |
  | 7 | Malformed id in token → uncaught 500 | **False** | The id comes from our own signed token; a `CastError` would be mapped to 400 by `errorHandler.js`, not 500. |
  | 8 | `getMe` returns the password | **False** | `password` has `select: false` (not loaded) and `toJSON` deletes it; the smoke test asserts the user object has no password. |
  | 11 | Frontend logs out on a failed login (401) | **False** | `api.js` already skips `/auth/login` and `/auth/register` (`isAuthCall`). |
  | 10 | 7-day tokens in localStorage | **Valid trade-off** | Already listed in Known limitations; refresh tokens in Future improvements. |
  | 12 | Index `{ user, status, dueDate }` | **Valid** | Same as Activity 1; in Future improvements. |

- **Changes made:**
  - `middleware/auth.js`: verify with `{ algorithms: ['HS256'] }`; accept the Bearer scheme case-insensitively.
  - `utils/generateToken.js`: sign explicitly with `algorithm: 'HS256'`.
  - `validators/authValidators.js`: password max length 72 (bcrypt limit) with a clear message.
- **Verification after the fix** (test script against the real middleware/validators, DB lookup mocked): `Bearer` token → 200, `bearer` token → 200, HS512 token → **401**, new tokens have header `alg: HS256`, 72-char password accepted, 73-char password → **400** "Password cannot exceed 72 characters". Existing tokens keep working (they were already HS256).
- **Outcome:** 2 real issues and 1 minor issue fixed; 5 findings shown to be false positives for this codebase. Lesson: AI security reviews need line-by-line verification — several "Critical" items did not apply.
- **Screenshot:** `docs/screenshots/code0-2.png` (add if available)

---

## Activity 3 – (title)

- **Date:**
- **Goal:**
- **Prompt given to Code0 (exact):**

  ```
  
  ```

- **Files Code0 inspected / changed:**
- **What Code0 suggested or generated:**
- **What I reviewed, accepted, rejected or changed myself (and why):**
- **How I verified it:**
- **Outcome:**
- **Screenshot:** `docs/screenshots/code0-3.png`
