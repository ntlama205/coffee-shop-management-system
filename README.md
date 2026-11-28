# ☕ Bean & Basalt: Coffee Shop Management System

A full-stack web application for a local coffee shop. **Customers** browse the menu, fill a cart, place orders and track them live. **Staff** log in to manage the menu, process orders through *Pending → Preparing → Ready → Collected*, and view daily sales statistics.

**Stack:** React 19 (Vite) · Express 5 · Fetch API · Redis Cloud (key-value NoSQL) · GitHub · Vercel/Netlify + Render

| | URL |
|---|---|
| Website | `https://<your-frontend>.vercel.app` |
| API | `https://<your-api>.onrender.com` |
| Health check | `https://<your-api>.onrender.com/api/health` |

---

## Features

**Customers**
- Menu of coffee, tea, cold drinks, pastries and food, showing each item's name, description, price and availability
- Instant search, category filters with counts, "available only" switch
- Cart with quantity controls, remove, clear (with confirmation). The cart is saved in the browser and re-checked against live prices and availability
- Checkout with validation (name, phone/email, takeaway or dine-in, notes)
- Confirmation page with a unique order number (`CAF-20261108-007`) and a progress tracker
- Order tracking by order number, refreshing automatically every 15 seconds

**Staff (login required)**
- Dashboard: today's orders, revenue, average order value, items sold, orders per status, 7-day revenue chart, popular items, best-selling category, latest orders. Any day can be chosen for a daily summary
- Order management: status tabs with counts, date filter, search by number/name/phone, details drawer with status history, one-click status updates, auto-refresh
- Menu management: add, edit (name, description, category, price, photo URL), switch availability, delete (with confirmation), search and filters

**Engineering**
- Prices and totals are **calculated by the server** from Redis; the browser cannot change them
- Status changes are validated: only the next step is allowed
- Passwords hashed with bcrypt; JWT-protected staff API; login and order rate limits; CORS allow-list; helmet headers
- Consistent JSON responses and friendly error messages; 503 when the database is unavailable
- 32 automated API tests against real Redis plus 6 frontend unit tests
- Responsive from 360px phones to large desktops; keyboard accessible; respects reduced-motion settings

## Screenshots

| Customer | Staff |
|---|---|
| ![Home](screenshots/desktop-01-home.png) | ![Dashboard](screenshots/desktop-14-dashboard.png) |
| ![Menu](screenshots/desktop-02-menu.png) | ![Orders](screenshots/desktop-08-orders.png) |
| ![Confirmation](screenshots/desktop-06-confirmation.png) | ![Menu management](screenshots/desktop-11-menu-management.png) |

Mobile versions are in [`screenshots/`](screenshots/) (files starting with `mobile-`). *Replace these with screenshots of your deployed site, plus Redis Insight and the Redis Cloud persistence setting.*

---

## Architecture

```
Browser ── React (Vercel/Netlify) ──Fetch API / JSON──▶ Express REST API (Render) ──▶ Redis Cloud
                                                       routes → middleware → controllers → services → Redis
```

Only the Express backend connects to Redis. Details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

```
coffee-shop-management-system/
├── backend/      Express API   (src/config, db, routes, middleware, validators, controllers, services, utils; tests/; scripts/)
├── frontend/     React app     (src/services, context, hooks, layouts, pages, components, styles, utils)
├── docs/         Architecture, database, API, testing, deployment, demo guide, contributions
└── screenshots/
```

## Database (Redis)

| Key | Type | Holds |
|---|---|---|
| `cafe:menu:{id}` | String | Menu item JSON |
| `cafe:menu:ids` | Set | All menu item ids |
| `cafe:order:{id}` | String | Order JSON (with a snapshot of item names and prices) |
| `cafe:orders:all` | Sorted set | Order ids by time |
| `cafe:orders:day:{YYYY-MM-DD}` | Set | Orders per day (daily summaries) |
| `cafe:order-number:{number}` | String | Order number → order id |
| `cafe:counter:order:{YYYYMMDD}` | String | Atomic daily counter for order numbers |
| `cafe:staff:{username}` | String | Staff account with bcrypt hash |

**Persistence:** set Redis Cloud's *Data persistence* to **Append-only file every 1 second**. ⚠️ Redis Cloud's free plan does not support persistence, so a paid Essentials plan is needed for this setting. Full explanation, record examples and the persistence demo: [`docs/DATABASE.md`](docs/DATABASE.md)

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/login` · GET `/api/auth/me` | Public · Staff |
| GET | `/api/menu` · `/api/menu/categories` · `/api/menu/:id` | Public |
| POST / PUT / DELETE | `/api/menu` · `/api/menu/:id` | Staff |
| POST | `/api/orders` | Public |
| GET | `/api/orders/:id` · `/api/orders/track/:orderNumber` | Public (limited view) |
| GET | `/api/orders` | Staff |
| PATCH | `/api/orders/:id/status` | Staff |
| GET | `/api/stats/summary` | Staff |

Request/response details, validation rules and status codes: [`docs/API.md`](docs/API.md)

## Authentication

Staff log in with a username and password. The password is checked against a **bcrypt hash** stored in Redis, and the server returns a **JWT** (valid 8 h) signed with `JWT_SECRET`. The React app sends it as `Authorization: Bearer <token>` on staff requests, and the backend middleware `requireStaff` rejects missing or invalid tokens with 401. The first staff account is created automatically from `STAFF_USERNAME` / `STAFF_PASSWORD` when the server starts.

---

## Running locally

**Requirements:** Node.js 20+ and a Redis database (your Redis Cloud database, or a local Redis server).

```bash
# 1. Backend
cd backend
cp .env.example .env          # then set REDIS_URL, JWT_SECRET, STAFF_PASSWORD
npm install
npm run seed                  # adds the starter menu (only if the menu is empty)
npm run dev                   # http://localhost:5000  → check /api/health

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000
npm install
npm run dev                   # http://localhost:5173
```

Staff area: <http://localhost:5173/staff>, using the `STAFF_USERNAME` / `STAFF_PASSWORD` from `backend/.env`.

### Environment variables

| Backend (`backend/.env`, on Render) | Purpose |
|---|---|
| `REDIS_URL` | Redis Cloud connection string (**secret**) |
| `JWT_SECRET` | Signs staff tokens, 32+ characters (**secret**) |
| `STAFF_USERNAME`, `STAFF_PASSWORD` | First staff account (**secret**) |
| `FRONTEND_URL` | Allowed website address(es) for CORS |
| `TIMEZONE` | Shop time zone for "today" (default `Africa/Maseru`) |
| `KEY_PREFIX`, `JWT_EXPIRES_IN`, `PORT`, `NODE_ENV` | Optional |

| Frontend (`frontend/.env`, on Vercel/Netlify) | Purpose |
|---|---|
| `VITE_API_URL` | Backend address (public, not a secret) |
| `VITE_CURRENCY_SYMBOL` | Currency shown with prices (default `M`) |

Secrets live only in the backend. `.env` files are git-ignored; `.env.example` files contain no real values.

## Testing

```bash
cd backend && npm test        # 32 API tests against real Redis (uses a temporary test: key prefix, then cleans up)
cd frontend && npm test       # cart logic unit tests
```

Full test-case matrix and the browser checklist: [`docs/TESTING.md`](docs/TESTING.md)

## Deployment

1. **Redis Cloud**: create the database, enable AOF persistence, copy the connection string.
2. **Render** (backend): root `backend`, build `npm install`, start `npm start`, health check `/api/health`, set the environment variables.
3. **Vercel/Netlify** (frontend): root `frontend`, build `npm run build`, output `dist`, set `VITE_API_URL`.
4. Set `FRONTEND_URL` on Render to the website address and redeploy.

Step-by-step guide and troubleshooting: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

## GitHub workflow and contributions

Branches `main` ← `develop` ← `feature/*`, pull requests with reviews, conventional commit messages (`feat:`, `fix:`, `docs:`, `test:`). Member contributions: [`docs/CONTRIBUTIONS.md`](docs/CONTRIBUTIONS.md)

## Demonstration

A 20-step script mapped to the marking rubric: [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md)
