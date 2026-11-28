# System architecture

## 1. Overview

```
                         CUSTOMER / STAFF (browser)
                                   │
                  React single-page app (Vite)  ─ hosted on Vercel / Netlify
     pages ─▶ components ─▶ context (cart, auth, toasts) ─▶ services/*.js
                                   │  Fetch API, JSON, HTTPS
                                   │  Authorization: Bearer <JWT> (staff only)
                                   ▼
                     Express.js REST API  ─ hosted on Render
   route ─▶ middleware (CORS, helmet, rate limit, auth, requireDatabase)
         ─▶ controller (read request, validate) ─▶ service (business rules + Redis)
                                   │  redis client (only this layer has REDIS_URL)
                                   ▼
                     Redis Cloud (key-value NoSQL, AOF persistence)
```

| Layer | Responsibility | Never does |
|---|---|---|
| React | Display data, collect input, keep the cart, show loading/empty/error states | Decide prices, talk to Redis, hold secrets |
| Express | Validate input, authenticate staff, calculate totals, enforce status rules, return JSON | Render HTML |
| Redis | Store menu items, orders, indexes, counters, staff accounts | Business logic |

## 2. Repository structure

```
coffee-shop-management-system/
├── backend/
│   ├── src/
│   │   ├── config/        env.js (all environment variables), redis.js (connection), constants.js (categories, statuses)
│   │   ├── db/            keys.js (every Redis key in one place)
│   │   ├── middleware/    auth.js, requireDatabase.js, rateLimits.js, errorHandler.js
│   │   ├── validators/    menuValidator.js, orderValidator.js, authValidator.js
│   │   ├── controllers/   menu, order, auth, stats, health
│   │   ├── services/      menuService, orderService, statsService, authService  (all Redis code)
│   │   ├── routes/        menuRoutes, orderRoutes, authRoutes, statsRoutes
│   │   ├── utils/         ApiError, response, dates, money
│   │   ├── app.js         builds the Express app (used by server and tests)
│   │   └── server.js      connects Redis, starts listening
│   ├── scripts/           seed.js (starter menu), createStaff.js
│   └── tests/             api.test.js (32 tests, real Redis)
├── frontend/
│   └── src/
│       ├── services/      api.js (the only fetch()), menuService, orderService, authService, statsService
│       ├── context/       CartContext (+ cartReducer), AuthContext, ToastContext
│       ├── hooks/         useFetch, useInterval, useCartCheck
│       ├── layouts/       CustomerLayout, StaffLayout
│       ├── pages/         Home, Menu, Cart, Checkout, OrderConfirmation, TrackOrder, NotFound, staff/*
│       ├── components/    common/ (Modal, StatusBadge, ProductArt…), customer/, staff/
│       ├── styles/        tokens.css, base.css, components.css, customer.css, staff.css
│       └── utils/         format, storage, orderStatus
├── docs/                  this documentation
└── screenshots/           application screenshots
```

Frontend and backend are separate folders with separate `package.json` files because they are deployed to different hosts (Vercel/Netlify and Render).

## 3. Backend request flow

```
Request ─▶ helmet / CORS / JSON parser
        ─▶ requireDatabase   (503 if Redis is down)
        ─▶ route             (e.g. PATCH /api/orders/:id/status)
        ─▶ requireStaff      (401/403 without a valid JWT)
        ─▶ controller        (checks the id format, calls the validator)
        ─▶ service           (business rules + Redis commands)
        ─▶ sendSuccess()     { success: true, data }
   any thrown ApiError ─▶ errorHandler ─▶ { success: false, message, errors? }
```

Express 5 forwards errors from `async` handlers to the error handler automatically, so there are no `try/catch` blocks in controllers.

## 4. Data flows

**Customer views the menu**: `MenuPage` → `useFetch(menuService.getAll)` → `apiRequest('/api/menu')` → `fetch` → `menuController.list` → `menuService.listMenuItems` → `SMEMBERS cafe:menu:ids` + `MGET` → JSON → React state → `MenuCard`s. Search and category filters then run in the browser (instant).

**Customer adds to cart**: no network request. `CartContext` updates its reducer state and saves it to `localStorage`.

**Customer places an order**: `CheckoutPage` validates the form → `orderService.create` sends only `{menuItemId, quantity}` pairs → backend validates, loads prices from Redis, checks availability, calculates totals in cents, `INCR`s the daily counter, saves with `MULTI` → 201 with the order → the cart is cleared → confirmation page re-reads the order with `GET /api/orders/:id`.

**Staff views orders**: `OrdersPage` → `GET /api/orders` with `Authorization: Bearer` → `ZRANGE cafe:orders:all … REV` + `MGET` → table. Auto-refreshes every 20 seconds while the tab is visible.

**Staff changes the status**: button → `PATCH /api/orders/:id/status {status:"Preparing"}` → service checks that it is the next allowed step → appends to `statusHistory` → `SET` → updated order → table row and toast update.

**Customer checks the status**: `TrackOrderPage` → `GET /api/orders/track/CAF-…` → `GET cafe:order-number:…` → `GET cafe:order:…` → public view (no contact details) → progress stepper. Re-checks every 15 seconds until Collected.

## 5. Key design decisions

| Decision | Alternatives considered | Why we chose it |
|---|---|---|
| JSON strings + Set/Sorted-set indexes in Redis | Hashes, RedisJSON module, `KEYS *` scanning | Matches "unique keys and JSON values", supports nested items, works on any Redis host, avoids slow scans |
| Server-side price calculation | Trusting the cart total | Prevents price manipulation from the browser |
| Order snapshots (name + price copied into the order) | Looking up the current menu | Past orders stay correct after menu changes or deletion |
| JWT in `Authorization` header | Sessions stored in Redis, cookies | Stateless, simple to explain, works across different domains (Vercel ↔ Render) without cookie/CSRF setup |
| Token saved in `localStorage` | Memory only (logout on refresh), httpOnly cookie | Staff stay logged in on refresh. Trade-off: readable by injected scripts, reduced by React escaping all output, an 8-hour expiry and no third-party scripts |
| React Context + `useReducer` | Redux, Zustand | Only three pieces of shared state (cart, auth, toasts); no extra library needed |
| Status can only move one step forward | Free choice of status | Matches the real workflow, prevents mistakes like Collected → Pending |
| Filtering menu in the browser, orders by date on the server | Everything on the server | The menu is small (instant filtering, counts on the chips); orders grow every day, so date filtering uses the Redis day index |
| Hand-written validators | Joi / Zod | Fewer dependencies, every rule is readable by the team |
| Plain CSS with variables, split by feature | Tailwind, CSS-in-JS | No extra tooling; design tokens in one file |
| SVG illustrations instead of photos | Stock photography | Consistent brand look, no licensing questions, instant loading. Staff can still add a photo URL per item |

## 6. Security summary

| Threat | Protection | Where |
|---|---|---|
| Customer changes prices in the request | Prices always read from Redis | `orderService.createOrder` |
| Unauthorised staff actions | JWT check on every staff route (backend), `ProtectedRoute` (frontend, convenience only) | `middleware/auth.js` |
| Password theft from the database | bcrypt hashes (cost 10), never plain text | `authService.js` |
| Password guessing | 10 failed logins per 15 min per IP; same error for wrong user or password; equal timing | `rateLimits.js`, `authService.login` |
| Order spam | 30 orders per 10 min per IP | `rateLimits.js` |
| Malformed or malicious input | Validators, id format checks, 20 kB body limit, quantities 1–20 | `validators/` |
| Invalid status changes | Only the next status is accepted (409 otherwise) | `orderService.updateOrderStatus` |
| Other websites calling the API from a browser | CORS allow-list from `FRONTEND_URL` | `app.js` |
| Leaking secrets | `.env` git-ignored, `.env.example` without secrets, Redis password never logged | `.gitignore`, `redis.js` |
| Leaking internals | Generic 500/503 messages, stack traces only in server logs | `errorHandler.js` |
| Customer privacy on public tracking | Public view hides phone/email, notes, staff names; shows first name only | `toPublicOrder` |
| XSS | React escapes all output; no `dangerouslySetInnerHTML`; helmet security headers | frontend, `app.js` |

## 7. Known limitations (honest list for the report)

* Two staff members changing the **same** order at the **same** second: the last write wins (Redis `WATCH` optimistic locking could be added).
* Listing orders without a date loads the newest 500, which is plenty for a single café.
* Statistics are calculated on request rather than pre-aggregated; fine for hundreds of orders a day.
* Payment is taken at the counter; online payment is out of scope.
* Real-time updates use polling (15–20 s) rather than WebSockets, which keeps hosting simple on Render's free tier.
