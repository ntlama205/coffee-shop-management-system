# Lecturer demonstration guide (about 10 minutes)

**Before you start:** open `/api/health` one minute early (Render's free tier sleeps). Have these tabs ready: the website, the staff login (another browser or a private window), Redis Insight, and the Render dashboard.

| # | Show | What it proves | Rubric criterion |
|---|---|---|---|
| 1 | Open the public website URL | Frontend deployed on Vercel/Netlify | Deployment |
| 2 | Home → Menu: items, prices, availability | React reads real data via Fetch from Express/Redis | React UI, Fetch |
| 3 | Search "latte", click the "Pastries" chip, toggle "Available only" | Search and filtering | React UI |
| 4 | Point out an *Unavailable* item (button disabled) | Availability management | Menu & orders |
| 5 | Add Cappuccino ×2 and a Croissant; change quantity in the cart; remove one | Cart, quantities, totals | React UI |
| 6 | Checkout: press *Place order* empty → errors; then fill in and submit | Client + server validation | React UI, REST API |
| 7 | Confirmation: order number `CAF-YYYYMMDD-NNN`, items, total, status | Unique order number, server-calculated total | Menu & orders |
| 8 | Redis Insight: `GET cafe:order-number:<number>` → `GET cafe:order:<id>` | Order stored as JSON under a unique key | Database |
| 9 | Staff login with a wrong password, then the right one | Authentication, safe error message | REST API, security |
| 10 | Orders page: the new order is at the top | Staff see customer orders | Menu & orders |
| 11–13 | *Start preparing* → *Mark ready* → *Mark collected* (open the details drawer to show the history) | Status workflow, PATCH requests | REST API, Fetch |
| 14 | Customer tab: the tracking page shows Collected | End-to-end data flow | Fetch, integration |
| 15 | Menu items → *Add menu item* (show validation, then save) | POST + validation | Menu & orders |
| 16 | Edit its price | PUT | Menu & orders |
| 17 | Toggle its availability; show it on the customer menu | Real-time effect on customers | Menu & orders |
| 18 | Dashboard: today's orders, revenue, status counts, chart, popular items | Statistics calculated from database data | Menu & orders |
| 19 | `https://<api>/api/health` | Backend live, DB connectivity verified with PING | Deployment |
| 20 | Render → *Restart service*, wait, track the same order again | Persistence (data lives in Redis, not in the server) | Database |
| 21 | Redis Cloud console → Data persistence = AOF every 1 sec | Persistence configuration | Database |
| 22 | Optional: delete the new menu item (confirmation dialog) and show the old order still lists it | Order snapshots / data integrity | Code quality |

**Extra evidence if asked:**
* `cd backend && npm test` → 32 passing tests (safe to run against the real database).
* `curl -X PATCH …/status -d '{"status":"Preparing"}'` without a token → 401.
* Browser dev tools → Network: show the JSON responses and the `Authorization` header on staff requests.

## Questions you should be ready to answer

| Question | Short answer | File |
|---|---|---|
| How does React talk to Express? | Every request goes through `apiRequest()`, which calls `fetch` with `VITE_API_URL` and handles errors and the token | `frontend/src/services/api.js` |
| How does Express talk to Redis? | One client created in `config/redis.js`; services call `get/set/mGet/sAdd/zAdd/multi` | `backend/src/services/*.js` |
| How are totals calculated? | On the server from Redis prices, in cents | `orderService.createOrder` |
| How is the order number unique? | Redis `INCR` on a daily counter is atomic | `orderService.createOrder` |
| How does login work? | bcrypt compare → JWT signed with `JWT_SECRET` → sent as Bearer token → `requireStaff` verifies it | `authService.js`, `middleware/auth.js` |
| Why can't a customer skip to "Collected"? | The status endpoint needs a staff token and only accepts the next status | `orderService.updateOrderStatus` |
| What happens if Redis is down? | Health shows 503; other routes return a friendly 503; the client reconnects automatically | `requireDatabase.js`, `redis.js` |
| How are orders found by day? | The `cafe:orders:day:{date}` set | `db/keys.js` |
