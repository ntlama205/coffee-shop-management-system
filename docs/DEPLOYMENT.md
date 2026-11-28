# Deployment guide

```
             GitHub repository
                    │
       ┌────────────┴─────────────┐
       ▼                          ▼
  Frontend (React)          Backend (Express)
  Vercel or Netlify         Render Web Service
       │      Fetch API (HTTPS)    │
       └──────────────────────────▶│
                                   ▼
                            Redis Cloud database
                            (AOF persistence)
```

Deploy in this order: **Redis → backend → frontend → update backend CORS**.

## 1. Redis Cloud

1. Create a free account at redis.io/cloud → **New database** (Essentials).
2. For real persistence choose a **paid** Essentials plan (the free plan cannot enable persistence; see `DATABASE.md`).
3. Database → **Configuration → Edit → Data persistence: Append-only file every 1 sec** → Save.
4. Database → **Connect** → copy the connection string. It looks like:
   `redis://default:<password>@redis-12345.c1.region.cloud.redislabs.com:12345`
   If you enabled TLS, change `redis://` to `rediss://`.
5. Keep this string secret. It goes only into Render's environment variables.

## 2. Backend on Render

1. Render → **New → Web Service** → connect the GitHub repo.
2. Settings:

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Runtime | Node |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check path | `/api/health` |

3. **Environment variables** (Environment tab):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `REDIS_URL` | your Redis Cloud connection string |
| `JWT_SECRET` | a long random string; generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `STAFF_USERNAME` | e.g. `admin` |
| `STAFF_PASSWORD` | a strong password (the account is created with a bcrypt hash on first start) |
| `FRONTEND_URL` | your frontend URL, set after step 3 (e.g. `https://bean-and-basalt.vercel.app`) |
| `TIMEZONE` | `Africa/Maseru` |

Do **not** set `PORT`; Render provides it.

4. Deploy, then open `https://<service>.onrender.com/api/health`. You should see `"status": "connected"`.
5. Add the starter menu once **from your own computer**: put the Redis Cloud URL in `backend/.env` as `REDIS_URL`, then run `cd backend && npm run seed`. It writes straight into Redis Cloud and refuses to run if menu items already exist. (Render's Shell tab also works on paid instances.)

> Render's free web services sleep after inactivity; the first request can take up to about a minute. Open `/api/health` a minute before your demonstration.

## 3. Frontend on Vercel (or Netlify)

**Vercel:** New Project → import the repo →

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variable | `VITE_API_URL` = `https://<service>.onrender.com` (no trailing slash) |
| Environment variable | `VITE_CURRENCY_SYMBOL` = `M` |

`frontend/vercel.json` makes page refreshes on routes like `/menu` work.

**Netlify:** base directory `frontend`, build command `npm run build`, publish directory `frontend/dist`, same environment variables. `frontend/public/_redirects` handles page refreshes.

> `VITE_` variables are built into the public JavaScript. Only put the API **address** there, never secrets. After changing an environment variable you must **redeploy** the frontend.

## 4. Connect them (CORS)

Back in Render, set `FRONTEND_URL` to the exact Vercel/Netlify address (with `https://`, without a trailing slash) and redeploy. For several addresses separate them with commas, e.g. `https://bean-and-basalt.vercel.app,http://localhost:5173`.

## 5. Check the deployment

* [ ] `/api/health` → connected
* [ ] Website menu loads (if not: check `VITE_API_URL`, then `FRONTEND_URL`, then the browser console)
* [ ] Place an order → appears in the staff dashboard
* [ ] Status changes show on the customer tracking page
* [ ] Refreshing `/menu` or `/staff/orders` does not show a 404
* [ ] Restart the Render service → orders still there

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Menu shows "Unable to reach the server" | Wrong `VITE_API_URL`, or Render asleep | Fix the variable and redeploy the frontend; open `/api/health` first |
| Browser console: CORS error / API says "not allowed" | `FRONTEND_URL` does not exactly match the site address | Copy the address from the browser bar, no trailing `/` |
| `/api/health` returns 503 | Wrong `REDIS_URL`, or TLS mismatch | Re-copy the string; try `rediss://` if TLS is on |
| Render log: `Missing required environment variable` | A required variable is not set | Add it in the Environment tab |
| Staff login fails after changing `STAFF_PASSWORD` | The account already existed, so the new value was not applied | With `REDIS_URL` set to Redis Cloud in `backend/.env`, run `npm run create-staff -- admin NewPassword123` |
