# Testing

Three layers of tests are used. All results below were produced by actually running them.

| Layer | Tool | Where | Command |
|---|---|---|---|
| Backend API + database | Node's built-in test runner + Supertest, against a **real Redis** | `backend/tests/api.test.js` | `cd backend && npm test` |
| Frontend logic (cart) | Vitest | `frontend/src/context/cartReducer.test.js` | `cd frontend && npm test` |
| End-to-end in a browser | Manual checklist below (we also ran it automatically with Playwright at 1366px and 390px widths) | – | – |

## Running the backend tests

The tests need a Redis server. They use `REDIS_URL` from `backend/.env` (or `redis://localhost:6379`).

**Safety:** every key the tests create starts with a unique `test:<timestamp>:` prefix and is deleted afterwards. Real `cafe:` data is never read or changed, so it is safe to run them against your Redis Cloud database.

Latest result: **32 tests, 32 passed, 0 failed.**

```
✔ Health check (2)        ✔ Authentication (6)     ✔ Menu API (7)
✔ Orders API (12)         ✔ Dashboard statistics (2)
✔ Persistence and database failures (2)
```

Frontend unit tests: **6 passed** (adding, max quantity, removing at 0, remove/clear, price sync with the live menu, totals in cents).

## Test case matrix

| ID | Feature | Test | Expected result | Result |
|---|---|---|---|---|
| H-01 | Health | `GET /api/health` with Redis up | 200, `database.status = connected` | Pass |
| H-02 | Health | `GET /api/health` with Redis down | 503, `database.status = disconnected` (not falsely "connected") | Pass |
| A-01 | Auth | Wrong password | 401 "Incorrect username or password" | Pass |
| A-02 | Auth | Missing username/password | 400 with field errors | Pass |
| A-03 | Auth | Password stored in Redis | bcrypt hash (`$2…`), never plain text | Pass |
| A-04 | Auth | Staff endpoints without token (`GET /orders`, `POST /menu`, `GET /stats`) | 401 | Pass |
| A-05 | Auth | Forged token | 401 | Pass |
| A-06 | Auth | Status update without token | 401 | Pass |
| M-01 | Menu | Create valid item | 201, JSON stored at `cafe:menu:{id}`, id added to `cafe:menu:ids` | Pass |
| M-02 | Menu | Missing required fields | 400 listing name, description, category, price, available | Pass |
| M-03 | Menu | Duplicate name | 409 | Pass |
| M-04 | Menu | List, filter by category, search | Correct items | Pass |
| M-05 | Menu | Invalid / unknown menu ID | 404 | Pass |
| M-06 | Menu | Update price and availability | 200, `updatedAt` changes, `createdAt` kept | Pass |
| M-07 | Menu | Delete | 200, key removed from Redis, then 404 | Pass |
| O-01 | Orders | Successful order | 201, order number `CAF-YYYYMMDD-NNN`, status Pending | Pass |
| O-02 | Orders | Price manipulation (`unitPrice: 0.01` sent) | Ignored: total uses Redis prices (2×35.50 + 28.25 = 99.25) | Pass |
| O-03 | Orders | Stored in Redis with all 4 index keys | Present | Pass |
| O-04 | Orders | 10 orders placed simultaneously | 10 unique order numbers | Pass |
| O-05 | Orders | Invalid quantity (0, −1, 1.5, 21, "2") | 400 | Pass |
| O-06 | Orders | Unavailable product | 400 "… is currently unavailable" | Pass |
| O-07 | Orders | Unknown / malformed menu ID | 400 | Pass |
| O-08 | Orders | Empty cart / missing customer details | 400 with field errors | Pass |
| O-09 | Orders | Invalid JSON body | 400 | Pass |
| O-10 | Orders | Public view hides customer contact | `customerContact` absent; staff view shows it | Pass |
| O-11 | Orders | Track by order number (any case) / unknown / malformed | 200 / 404 / 400 | Pass |
| O-12 | Orders | Staff filter by status, search, bad status, bad date | Correct / 400 / 400 | Pass |
| S-01 | Status | Pending → Preparing → Ready → Collected | 200 each, history recorded | Pass |
| S-02 | Status | Collected → Pending | 409 | Pass |
| S-03 | Status | Pending → Ready (skipping) | 409 | Pass |
| S-04 | Status | Invalid value "Burnt" | 400 | Pass |
| D-01 | Data integrity | Delete a menu item that was ordered | Old order still shows its name and price | Pass |
| ST-01 | Statistics | Day orders & revenue equal the stored orders | Match | Pass |
| ST-02 | Statistics | Invalid date `2026-02-30` | 400 | Pass |
| P-01 | Persistence | Backend reconnects (simulated restart) and reads data | Data still there | Pass |
| P-02 | DB failure | API call while Redis is down | 503 "Database unavailable…" (no stack trace) | Pass |

## End-to-end browser checklist

Run on the deployed site before submission. E-01 to E-17 were run automatically on the local build at desktop (1366px) and mobile (390px) widths:

| ID | Steps | Expected | Result |
|---|---|---|---|
| E-01 | Open home page | Featured items load from the API | Pass |
| E-02 | Menu → search "latte" | Only matching items | Pass |
| E-03 | Menu → click "Pastries" chip | Only pastries | Pass |
| E-04 | Unavailable item | Greyed out, "Unavailable", cannot be added | Pass |
| E-05 | Add Cappuccino, + quantity, add Croissant | Cart badge updates, toast appears | Pass |
| E-06 | Cart → increase croissant | Total M 122.00 (2×35 + 2×26) | Pass |
| E-07 | Checkout with empty form | Field errors shown | Pass |
| E-08 | Checkout valid | Confirmation with order number and progress | Pass |
| E-09 | Staff login wrong password | Error message | Pass |
| E-10 | Staff login correct | Orders page | Pass |
| E-11 | Search the new order, move to Preparing / Ready / Collected | Badge updates, toast | Pass |
| E-12 | Open order details | Customer, items, history | Pass |
| E-13 | Customer tracking page | Shows "Collected" | Pass |
| E-14 | Add menu item with empty form | Validation errors | Pass |
| E-15 | Add, edit price, toggle availability, delete with confirmation | All work | Pass |
| E-16 | Dashboard | Figures match orders | Pass |
| E-17 | Every page at 390px width | No horizontal scrolling | Pass |
| E-18 | Keyboard only (Tab / Enter / Escape) | Visible focus, dialogs close with Escape | To do: check manually |

## Manual checks still to do after deployment

* [ ] `https://<api>.onrender.com/api/health` shows `connected`.
* [ ] Production site loads the menu (proves `VITE_API_URL` and CORS are right).
* [ ] Persistence demo: place order → restart the Render service → order still trackable.
* [ ] Screenshot the Redis Cloud persistence setting and a record in Redis Insight.
