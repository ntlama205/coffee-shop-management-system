# REST API reference

Base URL: local `http://localhost:5000` · production `https://<your-service>.onrender.com`

## Response format (every endpoint)

```json
{ "success": true,  "message": "optional text", "data": { } }
{ "success": false, "message": "Menu item not found", "errors": [ { "field": "price", "message": "Price must be a number" } ] }
```

`errors` appears only for validation problems (400), so the frontend can show each message next to the right input.

## Authentication

Staff log in with `POST /api/auth/login` and receive a **JWT** (valid 8 hours). Staff-only requests send it as:

```
Authorization: Bearer <token>
```

| Situation | Status |
|---|---|
| No token / invalid / expired token | `401 Unauthorized` |
| Valid token but not a staff role | `403 Forbidden` |

## Endpoints

| Method | Endpoint | Purpose | Auth | Request body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/health` | Is the API running and is Redis reachable? | Public | – | 200 | 503 database down |
| POST | `/api/auth/login` | Staff login | Public (rate-limited: 10 failed tries / 15 min) | `{ username, password }` | 200 `{ token, user }` | 400, 401, 429 |
| GET | `/api/auth/me` | Check a saved token | Staff | – | 200 `{ user }` | 401 |
| GET | `/api/menu` | All menu items. Optional `?category=Coffee&available=true&search=latte` | Public | – | 200 `[items]` | 503 |
| GET | `/api/menu/categories` | Allowed categories | Public | – | 200 `[names]` | – |
| GET | `/api/menu/:id` | One menu item | Public | – | 200 | 404 |
| POST | `/api/menu` | Add a menu item | Staff | `{ name, description, category, price, available, imageUrl? }` | 201 | 400, 401, 409 duplicate name |
| PUT | `/api/menu/:id` | Replace a menu item's details (name, price, availability…) | Staff | same as POST | 200 | 400, 401, 404, 409 |
| DELETE | `/api/menu/:id` | Delete a menu item (past orders keep their copy) | Staff | – | 200 | 401, 404 |
| GET | `/api/orders` | List orders, newest first. Optional `?status=Pending&date=2026-11-08&search=CAF` | Staff | – | 200 `[orders]` | 400 bad status/date, 401 |
| GET | `/api/orders/:id` | One order (customers get a public view without contact details; staff get everything) | Public / Staff | – | 200 | 404 |
| GET | `/api/orders/track/:orderNumber` | Track an order by its number (public view) | Public | – | 200 | 400 bad format, 404 |
| POST | `/api/orders` | Place an order. **Prices are calculated by the server.** | Public (rate-limited: 30 / 10 min) | `{ customerName, customerContact, orderType, notes?, items: [{ menuItemId, quantity }] }` | 201 | 400, 429 |
| PATCH | `/api/orders/:id/status` | Move an order one step: Pending → Preparing → Ready → Collected | Staff | `{ status }` | 200 | 400 invalid status, 401, 404, 409 invalid transition |
| GET | `/api/stats/summary` | Dashboard figures for a day (default today) + last 7 days. Optional `?date=YYYY-MM-DD&days=7` | Staff | – | 200 | 400, 401 |

## Validation rules

**Menu item**
* `name` 2–60 characters, unique (case-insensitive)
* `description` 5–240 characters
* `category` one of `Coffee, Tea, Cold Drinks, Pastries, Food`
* `price` number, > 0, ≤ 10 000, at most 2 decimals
* `available` `true` / `false`
* `imageUrl` optional, must start with `https://`

**Order**
* `customerName` 2–60 characters
* `customerContact` a phone number (`+266 5800 0000`) or email
* `orderType` `Takeaway` or `Dine-in`
* `notes` optional, ≤ 200 characters
* `items` 1–30 lines; `menuItemId` must look like `menu_<uuid>`; `quantity` a whole number 1–20
* Every item must exist and be **available**. Any price sent by the browser is ignored.

**Status update**
* `status` must be one of `Pending, Preparing, Ready, Collected`
* Only the **next** status is allowed (no skipping, no going back): otherwise `409`

## How the server calculates an order total

1. Validate the request body (above).
2. Load every requested menu item from Redis with one `MGET`.
3. Reject missing or unavailable items (400, listing each one).
4. Use the **Redis price**, never a price from the browser.
5. Calculate line totals and the total **in cents** (whole numbers) to avoid rounding errors.
6. `INCR` today's counter → order number `CAF-YYYYMMDD-NNN`; generate id `ord_<uuid>`.
7. Save the order + indexes in one `MULTI` transaction.
8. Return the confirmation (public view).

A customer who edits the request in the browser's developer tools to send `"unitPrice": 0.01` still pays the real price. An automated test checks exactly this.

## Example requests (curl)

```bash
API=http://localhost:5000

curl $API/api/health

curl "$API/api/menu?category=Coffee"

TOKEN=$(curl -s -X POST $API/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"ChangeMe123!"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.token')

curl -X POST $API/api/menu -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Hazelnut Latte","description":"Espresso, milk and hazelnut syrup","category":"Coffee","price":45,"available":true}'

curl -X POST $API/api/orders -H 'Content-Type: application/json' \
  -d '{"customerName":"Thabo","customerContact":"+266 5800 0000","orderType":"Takeaway","items":[{"menuItemId":"menu_<id>","quantity":2}]}'

curl -X PATCH $API/api/orders/ord_<id>/status -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"status":"Preparing"}'
```
