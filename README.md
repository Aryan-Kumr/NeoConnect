# NeoConnect — Staff Feedback & Complaint Management

Production-ready MERN platform with **AI-powered triage** (OpenAI function calling), JWT-over-httpOnly-cookie auth, role-based access control, and Docker-first deployment.

---

## Table of Contents

- [What's New in v2](#whats-new-in-v2)
- [The 401 Login Bug — Root Cause & Fix](#the-401-login-bug--root-cause--fix)
- [Quick Start](#quick-start)
- [Default Credentials](#default-credentials)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [AI Features](#ai-features)
- [Environment Variables](#environment-variables)
- [Production Deployment](#production-deployment)

---

## What's New in v2

| Area | v1 | v2 |
|---|---|---|
| Auth | JWT in JS-readable cookie via `js-cookie` | JWT in **httpOnly cookie**, set by server |
| Backend layout | Logic mixed into routes | **controllers / services / validators / middleware** split |
| Validation | `express-validator` chains | **Zod** schemas with field-level errors |
| Errors | `try/catch` + `res.status` per route | Central `errorHandler` + `AppError` + `asyncHandler` |
| Login enumeration | Different timing for "no user" vs "wrong password" | **Constant-time** — bcrypt compare always runs |
| Frontend layout | One 160-line `AppLayout.tsx` | `Sidebar` + `Topbar` + `AppLayout` (composition) |
| UI primitives | Tailwind utility soup | Reusable `Button`, `Input`, `Card`, `Modal`, `Spinner`, `Toast` |
| Login page | Generic centred card | Split-screen marketing + form, field-level errors, password show/hide |
| First-run UX | Hand-typed (broken) bcrypt hashes in `mongo-init.js` | **Auto-seed** on empty users collection |
| Docker | Single-stage dev image | Multi-stage `dev` + `prod`, non-root, Next.js `standalone` |

---

## The 401 Login Bug — Root Cause & Fix

### Symptom
`POST /api/auth/login` returned `401` for every credential pair, even the documented demo accounts. Logs showed two timing patterns:

```
POST /api/auth/login 401 81.140 ms   ← user found, bcrypt ran, returned false
POST /api/auth/login 401 4.108 ms    ← user not found, short-circuit
```

### Root cause
`mongo-init.js` was seeding users with this "bcrypt hash" on its first run:
```
"$2b$10$rOzJqSjLuBQQ5J5eOk7XAOqjQ3kQxkW5ZpQkGxH4XJwFV5yB6e3qW"
```
The comment claimed it was the hash of `Password123!`. **It wasn't.** It was a placeholder string that *looked* like a bcrypt hash — right algorithm prefix (`$2b$10$`), correct length, base64-ish characters. MongoDB accepted it. `bcrypt.compare("Password123!", <fake_hash>)` ran (~80ms in the logs ✓), then returned `false` because the stored hash didn't actually correspond to any password.

Hand-typed bcrypt hashes are a recurring footgun — bcrypt salts are randomly generated, so there's no way to author a valid hash without running the library.

### Fix

Three changes:

1. **`mongo-init.js`** — stripped to just creating the database. No more hand-typed user data.
2. **`backend/utils/seed.js`** — refactored to expose `seedFirstRun()` for programmatic use, plus the original CLI entry point (`npm run seed`). Always uses real `bcrypt.hash()`.
3. **`backend/utils/autoSeed.js`** — runs at backend startup. If `User.estimatedDocumentCount() === 0`, it calls `seedFirstRun()`. Idempotent; safe on every boot.

Now `docker compose up` → MongoDB starts → backend connects → sees zero users → seeds with valid hashes → login works on the first try.

### Bonus security improvement
Login is now **timing-safe**. Before, bcrypt only ran when the user existed (~80ms response), and was skipped when they didn't (~4ms). That timing gap let an attacker enumerate registered emails. The new `authService.login()` always runs `bcrypt.compare` — against a dummy hash when the user is missing — so both paths take the same time.

---

## Quick Start

```bash
# 1. Clone and configure
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. (Optional) Add your OpenAI key in .env to enable AI features
#    OPENAI_API_KEY=sk-...

# 3. Boot
docker compose up --build
```

That's it. The backend will auto-seed users on first start. Open:

- App: http://localhost:3001
- API: http://localhost:5000
- Mongo Express: http://localhost:8081

### Manual (no Docker)

```bash
# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev

# MongoDB: bring it up however you like (local install, Atlas, Docker)
```

---

## Default Credentials

All seeded accounts use **`Password123!`**:

| Email | Role |
|---|---|
| `admin@neoconnect.com` | Admin (IT) |
| `secretariat@neoconnect.com` | Secretariat |
| `sarah@neoconnect.com` | Case Manager |
| `marcus@neoconnect.com` | Case Manager |
| `staff@neoconnect.com` | Staff |

The login page has buttons that prefill these — click and submit.

---

## Architecture

### Backend request flow

```
HTTP request
   │
   ▼
helmet → cors → rate-limit → cookieParser → express.json
   │
   ▼
ROUTE   ───> validate(zodSchema)  ───>  CONTROLLER  ───>  SERVICE
                                            │                │
                                            │                ▼
                                            │            MODEL (Mongoose)
                                            ▼
                                     res.json(...)
   │
   ▼ on any throw
errorHandler  ───>  AppError-aware JSON response
```

- **Routes** = wiring only. No `try/catch`, no business logic.
- **Controllers** = HTTP shape. Read req, call service, set cookies/status, return.
- **Services** = business logic. Pure functions, throw `AppError` for expected failures.
- **Validators** = Zod schemas. Schemas are reusable and self-documenting.
- **Middleware** = `validate`, `authenticate`, `authorize`, `errorHandler`, `asyncHandler`.

### Frontend layers

```
app/                  ←  Next.js routes (thin)
features/auth/        ←  Login form + useLogin hook (state + API)
components/layout/    ←  AppLayout, Sidebar, Topbar (composition)
components/ui/        ←  Button, Input, Card, Modal, Spinner, Toast (primitives)
services/api/         ←  Axios client + domain APIs
lib/                  ←  auth-context, utils
```

**Rule:** UI primitives in `components/ui/` know about styling. Feature folders know about domain. Routes know about routing. Don't cross those lines.

### Auth flow (httpOnly cookie)

```
1. Frontend POSTs /api/auth/login with { email, password }
2. Backend validates with Zod, looks up user, runs bcrypt.compare
3. On success: signs JWT, sets `neo_token` cookie with httpOnly + sameSite=lax
   + secure=true in prod. Returns user JSON.
4. Browser stores cookie. JS cannot read it (httpOnly).
5. Every subsequent request: browser auto-sends cookie because the axios
   client has `withCredentials: true`.
6. authenticate middleware extracts cookie OR Authorization header,
   verifies, attaches req.user.
7. Logout: POST /api/auth/logout → server clears cookie.
```

Why httpOnly: an XSS payload that runs in your domain cannot exfiltrate the token. With JS-readable cookies, one `document.cookie` read steals the session.

---

## Project Structure

```
neoconnect/
├── backend/
│   ├── controllers/         # HTTP layer (auth refactored; others to migrate)
│   │   └── authController.js
│   ├── services/            # Business logic
│   │   └── authService.js
│   ├── validators/          # Zod schemas
│   │   └── authSchema.js
│   ├── middleware/
│   │   ├── auth.js          # authenticate + authorize
│   │   ├── errorHandler.js  # AppError + asyncHandler + handler
│   │   ├── upload.js        # multer
│   │   └── validate.js      # generic Zod runner
│   ├── routes/              # Thin wiring
│   ├── models/              # Mongoose
│   ├── utils/
│   │   ├── aiClassifier.js  # Agentic OpenAI triage
│   │   ├── escalationJob.js # 7-day SLA cron
│   │   ├── autoSeed.js      # Run seed if users empty
│   │   ├── seed.js          # Seeded users + cases
│   │   └── db.js
│   ├── server.js
│   └── Dockerfile           # multi-stage: dev + prod
│
├── frontend/
│   ├── app/                 # Next.js routes
│   │   ├── auth/login/
│   │   ├── dashboard/
│   │   ├── cases/
│   │   ├── submit/
│   │   └── ...
│   ├── components/
│   │   ├── ui/              # Button, Input, Card, Modal, Spinner, Toast
│   │   └── layout/          # Sidebar, Topbar, AppLayout
│   ├── features/
│   │   └── auth/            # LoginForm + useLogin
│   ├── services/api/        # Axios instance + domain clients
│   ├── lib/                 # auth-context, utils, api shim
│   └── Dockerfile           # multi-stage: dev + builder + prod
│
├── docker-compose.yml       # dev orchestration
├── mongo-init.js            # creates DB only (no broken seed)
└── README.md
```

---

## API Reference

### Auth
| Method | Endpoint | Body | Auth | Notes |
|---|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | – | Sets httpOnly cookie + returns `{ token, user }` |
| GET | `/api/auth/me` | – | ✓ | Returns `{ user }` |
| POST | `/api/auth/logout` | – | – | Clears cookie |
| POST | `/api/auth/register` | `{ name, email, password, role, department }` | Admin | Create user |

### Cases
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/cases` | ✓ | Role-filtered list |
| GET | `/api/cases/:id` | ✓ | Single case |
| POST | `/api/cases` | ✓ | Submit (multipart). AI runs async after response |
| PATCH | `/api/cases/:id/assign` | Sec/Admin | Assign case manager |
| PATCH | `/api/cases/:id/status` | CM | Update status |
| POST | `/api/cases/:id/note` | CM | Add note |
| GET | `/api/cases/track/:trackingId` | – | Public tracking |

### AI (agentic triage)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/ai/status` | ✓ | Whether AI is configured |
| POST | `/api/ai/classify` | ✓ | Pre-fill submit form |
| POST | `/api/ai/summarize/:id` | CM | 3-4 bullet brief |
| POST | `/api/ai/suggest-response/:id` | CM | Draft a reply |

(Plus existing `/api/polls`, `/api/hub`, `/api/users`, `/api/analytics`.)

---

## AI Features

NeoConnect uses an **OpenAI agent with function calling** (`gpt-4o-mini` by default) to triage every submitted complaint:

- The LLM has 5 tools: `classify_category`, `assess_severity`, `suggest_department`, `generate_summary`, `flag_urgent`.
- Classification runs **fire-and-forget after submission** — the user gets their tracking ID instantly, the agent runs in the background and updates the case.
- Case managers can call **AI Brief Summary** and **AI Draft Response** on demand.
- Submit form has a **Get AI Suggestions** button that pre-fills category/severity/department.

Code: `backend/utils/aiClassifier.js` (agent definition) + `backend/routes/ai.js` (HTTP).

**Graceful degradation:** if `OPENAI_API_KEY` is not set, AI buttons hide themselves and the rest of the app works unchanged.

---

## Environment Variables

### Root `.env` (used by docker compose)
```
MONGO_ROOT_USER=admin
MONGO_ROOT_PASS=secret
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Leave OPENAI_API_KEY blank to disable AI features
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

### `backend/.env` (manual / non-Docker run)
```
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://admin:secret@localhost:27017/neoconnect?authSource=admin
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3001
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

### `frontend/.env`
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## Production Deployment

### Build prod images

```bash
docker build --target prod -t neoconnect-backend ./backend
docker build --target prod \
  --build-arg NEXT_PUBLIC_API_URL=https://api.your-domain.com/api \
  -t neoconnect-frontend ./frontend
```

### Production checklist

- [ ] Set `NODE_ENV=production` on backend (enables `secure: true` cookies)
- [ ] Use a long random `JWT_SECRET` (e.g. `openssl rand -base64 64`)
- [ ] Serve over HTTPS — without it, `secure: true` cookies won't be sent
- [ ] Set `CLIENT_URL` to your real frontend origin (not `http://localhost:*`)
- [ ] Replace local `MONGO_URI` with a managed cluster (Atlas, etc.) and use a non-root DB user
- [ ] Enable MongoDB authentication and TLS
- [ ] Move `uploads/` from local disk to S3 or equivalent (current setup is fine for dev/demo, breaks horizontal scaling)
- [ ] Mount a real reverse proxy (Nginx/Caddy) terminating TLS in front of the frontend container
- [ ] Set `OPENAI_API_KEY` from your secrets manager — never commit it
- [ ] Increase rate limit thresholds in `server.js` for your traffic profile, or move to a CDN-level rate limiter
- [ ] Wire structured logs (e.g., pino) and ship to a log aggregator
- [ ] Add an APM / error tracker (Sentry)

### Why each Docker stage exists

- **deps** — caches `npm ci` independently of source so code changes don't reinstall
- **dev** — bind-mount source, run nodemon / `next dev`, fast iteration
- **builder** (frontend) — runs `next build`, produces `.next/standalone`
- **prod** — minimal final image, runs as non-root, no dev deps, no build tooling

The frontend prod image uses Next.js's `output: "standalone"`, which produces a self-contained server in `.next/standalone/server.js`. Final image is ~150MB instead of ~1GB.

---

## Stopping & Resetting

```bash
docker compose down              # stop containers, keep data
docker compose down -v           # stop + delete MongoDB volume (forces re-seed on next up)
docker compose exec backend npm run seed   # manually re-seed
```
