# Deploy Twiq on Render

This guide deploys **two backends** from [LuciferDev-star/TwiqLive](https://github.com/LuciferDev-star/TwiqLive). The **Expo mobile app** is built separately with EAS (not hosted on Render).

## Architecture

| Component | Folder | Render? | URL example |
|-----------|--------|---------|-------------|
| Twiq API (news, F&O, sectors) | `backend-app/` | Yes — Web Service | `https://twiq-api.onrender.com` |
| Live OI API (chart, WebSocket) | `live-oi-app/backend/` | Yes — Web Service | `https://twiq-live-oi.onrender.com` |
| Mobile app | `frontend-app/` | No — use **EAS Build** | — |
| MongoDB | Atlas | External | `mongodb+srv://...` |

The app uses **two** env vars (not one):

- `EXPO_PUBLIC_API_BASE` → Twiq API
- `EXPO_PUBLIC_LIVE_OI_API_BASE` → Live OI API

---

## Before you start

1. Code is on GitHub: `https://github.com/LuciferDev-star/TwiqLive.git`
2. [Render](https://render.com) account (sign in with GitHub as **LuciferDev-star**)
3. [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster (free tier is fine)
4. Dhan API credentials from [web.dhan.co](https://web.dhan.co) → My Profile → Access DhanHQ APIs
5. TOTP enabled on Dhan (PIN + secret) for 24/7 server login

---

## Part 1 — MongoDB Atlas

1. Create a cluster → **Connect** → **Drivers** → copy connection string.
2. Replace `<password>` with your DB user password.
3. **Network Access** → Add IP `0.0.0.0/0` (allow from anywhere) so Render can connect.
4. Save the string — you will set it as `MONGO_URI` on the Twiq API service.

Example:

```text
MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/twiq?retryWrites=true&w=majority
```

---

## Part 2 — Twiq API (Node) on Render

### Create the service

1. [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service**
2. Connect repository **TwiqLive**
3. Settings:

| Field | Value |
|-------|--------|
| **Name** | `twiq-api` |
| **Region** | Singapore (or closest to India) |
| **Branch** | `main` |
| **Root Directory** | `backend-app` |
| **Runtime** | Node |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance type** | Free (or paid for always-on) |

### Environment variables

Add in **Environment** (never commit these to Git):

| Key | Required | Description |
|-----|----------|-------------|
| `MONGO_URI` | Yes | Atlas connection string |
| `DHAN_API_KEY` | Yes | Dhan app id |
| `DHAN_API_SECRET` | Yes | Dhan app secret |
| `DHAN_CLIENT_ID` | Yes | Numeric Dhan client id |
| `DHAN_PIN` | Yes | Trading PIN (for TOTP auto-login) |
| `DHAN_TOTP_SECRET` | Yes | Base32 TOTP secret, no spaces |
| `FINNEWS_API_URL` | No | Default external news API if unset |

Render sets `PORT` automatically — do not hardcode port 5000.

### Deploy and test

1. Click **Create Web Service** and wait for **Live**.
2. Open `https://YOUR-SERVICE.onrender.com/` → JSON: `Trading Insight Backend is running`
3. Copy the URL (no trailing slash) — this is **`EXPO_PUBLIC_API_BASE`**.

---

## Part 3 — Live OI API (Python) on Render

### Create the service

1. **New +** → **Web Service** → same repo **TwiqLive**
2. Settings:

| Field | Value |
|-------|--------|
| **Name** | `twiq-live-oi` |
| **Root Directory** | `live-oi-app/backend` |
| **Runtime** | Python 3 |
| **Build Command** | `pip install --upgrade pip && pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

**Required:** In Render **Environment**, add `PYTHON_VERSION` = `3.12.8` (stops Render from using Python 3.14, which breaks `pydantic-core`).

`runtime.txt` in `live-oi-app/backend/` must contain only:

```text
3.12.8
```

(not `python-3.12.8` — that format is ignored on Render).

### Environment variables

| Key | Required | Example / notes |
|-----|----------|-----------------|
| `DHANHQ_APP_ID` | Yes | Same value as `DHAN_API_KEY` |
| `DHANHQ_APP_SECRET` | Yes | Same as `DHAN_API_SECRET` |
| `DHANHQ_CLIENT_ID` | Yes | Same as `DHAN_CLIENT_ID` |
| `DHANHQ_PIN` | Yes | Same as `DHAN_PIN` |
| `DHANHQ_TOTP_SECRET` | Yes | Same as `DHAN_TOTP_SECRET` |
| `DHANHQ_REDIRECT_URL` | Yes | `https://twiq-live-oi.onrender.com/api/auth/dhan/callback` |
| `ENVIRONMENT` | No | `production` |
| `CORS_ORIGINS` | No | `*` |

Replace `twiq-live-oi` with your actual Render service name if different.

### Dhan redirect URL (important)

On [web.dhan.co](https://web.dhan.co), register **exactly**:

```text
https://YOUR-LIVE-OI-SERVICE.onrender.com/api/auth/dhan/callback
```

Must match `DHANHQ_REDIRECT_URL` character for character (https, no trailing slash before `/api`).

### Deploy and test

1. Wait until status is **Live**.
2. `https://YOUR-LIVE-OI.onrender.com/health` → `{"status":"ok",...}`
3. Logs should show: `Live OI: Dhan access token ready.` (if TOTP is correct)
4. Optional one-time browser login:  
   `https://YOUR-LIVE-OI.onrender.com/api/auth/dhan/login`
5. Copy URL — this is **`EXPO_PUBLIC_LIVE_OI_API_BASE`**.

### WebSocket

For the mobile chart, also set:

```text
EXPO_PUBLIC_LIVE_OI_WS_URL=wss://YOUR-LIVE-OI.onrender.com
```

Render supports WebSockets on web services.

---

## Part 4 — Mobile app (EAS / Expo)

Render does **not** host the Expo app. Set production URLs before building.

### Option A — EAS secrets (recommended)

```bash
cd frontend-app
npx eas-cli secret:create --scope project --name EXPO_PUBLIC_API_BASE --value https://twiq-api.onrender.com
npx eas-cli secret:create --scope project --name EXPO_PUBLIC_LIVE_OI_API_BASE --value https://twiq-live-oi.onrender.com
npx eas-cli secret:create --scope project --name EXPO_PUBLIC_LIVE_OI_WS_URL --value wss://twiq-live-oi.onrender.com
```

Add Supabase keys the same way if you use auth:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

### Option B — `frontend-app/.env` (local builds only)

```env
EXPO_PUBLIC_API_BASE=https://twiq-api.onrender.com
EXPO_PUBLIC_LIVE_OI_API_BASE=https://twiq-live-oi.onrender.com
EXPO_PUBLIC_LIVE_OI_WS_URL=wss://twiq-live-oi.onrender.com
```

Then:

```bash
cd frontend-app
eas build --platform android --profile production
```

Use your real Render URLs, not `192.168.x.x` or `localhost`.

---

## Part 5 — End-to-end checklist

| Step | Check |
|------|--------|
| Twiq API `/` returns running message | ☐ |
| Live OI `/health` returns ok | ☐ |
| Live OI logs: Dhan token ready | ☐ |
| Atlas allows Render IPs | ☐ |
| Dhan callback URL matches Render | ☐ |
| EAS build has both `EXPO_PUBLIC_*` URLs | ☐ |
| App: News / F&O tabs load (Twiq API) | ☐ |
| App: Live OI chart loads (Live OI API) | ☐ |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `403` / permission denied on git push | Sign in as **LuciferDev-star**, not twiqpro (Credential Manager) |
| Twiq API crashes on start | `MONGO_URI` missing or Atlas IP not allowed |
| Live OI 401 on chart | Check `DHANHQ_*` and TOTP; open `/api/auth/dhan/login` once |
| `Invalid TOTP` in logs | Sync PC/server time; secret has no spaces; use PIN from Dhan |
| App works on Wi‑Fi only | Rebuild app with `https://...onrender.com`, not LAN IP |
| First request very slow | Render free tier cold start (~30–60 s); upgrade or use cron ping |
| WebSocket disconnects | Set `EXPO_PUBLIC_LIVE_OI_WS_URL` to `wss://` |
| Token lost after redeploy | Normal on free disk — TOTP auto-login runs on startup |

---

## Optional — Keep services warm (free tier)

Free web services spin down after inactivity. Use [UptimeRobot](https://uptimerobot.com) or similar to ping every 10 minutes:

- `https://twiq-api.onrender.com/`
- `https://twiq-live-oi.onrender.com/health`

---

## Optional — `render.yaml` (Blueprint)

You can add a `render.yaml` at the repo root and use **New → Blueprint** to create both services at once. See Render docs: [Blueprint Spec](https://render.com/docs/blueprint-spec).

---

## Security reminder

- Never commit `.env`, `.dhan_token.json`, or `.dhan-session.json`
- Store all secrets in **Render Environment** and **EAS Secrets** only
- Rotate Dhan tokens if they were ever pushed to Git by mistake
