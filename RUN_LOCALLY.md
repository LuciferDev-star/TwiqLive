# Run everything from this folder (Twiq)

You do **not** need to clone GitHub again. Live OI code is already in **`live-oi-app/`** (from [twiqpro/live-oi-activity](https://github.com/twiqpro/live-oi-activity)).

## What runs where

| Service | Folder | Port | Start command |
|---------|--------|------|----------------|
| Redis (Live OI) | `live-oi-app/` | 6379 | `.\scripts\start-redis.ps1` |
| **Live OI API** | `live-oi-app/backend/` | **8000** | `.\scripts\start-live-oi.ps1` |
| Twiq API | `backend-app/` | 5000 | `.\scripts\start-backend.ps1` |
| Mobile app | `frontend-app/` | Expo | `.\scripts\start-frontend.ps1` |

Use **4 terminals** (or run Redis + backends in background).

## Why we do not run `live-oi-app/frontend`

The upstream [live-oi-activity](https://github.com/twiqpro/live-oi-activity) repo includes a **Next.js web app** in `live-oi-app/frontend/` (browser + `lightweight-charts`). Twiq does **not** use that for day-to-day development.

| | `live-oi-app/frontend` | `frontend-app/` (what we use) |
|--|------------------------|-------------------------------|
| Platform | Web (Next.js) | Mobile (Expo / React Native) |
| Purpose | Standalone Live OI chart in a browser | Full Twiq app: login, news, F & O, Live OI tab |
| UI | Original web layout | Your F & O mockups (`FnoLiveOiView`, native chart) |
| How it talks to Live OI | Usually `localhost:8000` in the browser | `EXPO_PUBLIC_LIVE_OI_API_BASE` (LAN IP) so a **phone** on Wi‑Fi can reach your PC |

**What we actually use from `live-oi-app/`:** only **`backend/`** (FastAPI on port 8000) plus Redis. The mobile app calls the same REST and WebSocket APIs (`/api/nifty/historical`, `/ws/nifty`, etc.) via `frontend-app/services/liveOi/` and `hooks/useLiveOiChart.js`.

**Why not wire the Next.js app into Twiq?** It is a separate stack (web vs native), a second UI to maintain, and it does not fit inside one Expo install with Supabase auth and the rest of the product. Reusing the **backend** avoids duplicating Dhan/market logic; rebuilding the **chart in React Native** keeps one app and one design system.

You can still run the web frontend optionally to debug the API in a desktop browser:

```powershell
cd live-oi-app\frontend
npm install
npm run dev
```

That does not replace `frontend-app` for the Twiq mobile app.

## One-time setup

### 1. Redis (Docker)

```powershell
.\scripts\start-redis.ps1
```

### 2. Live OI backend env

`live-oi-app\backend\.env` should contain your Dhan credentials (same as `backend-app\.env`, different names):

| backend-app | live-oi-app/backend |
|-------------|---------------------|
| `DHAN_API_KEY` | `DHANHQ_APP_ID` |
| `DHAN_API_SECRET` | `DHANHQ_APP_SECRET` |
| `DHAN_CLIENT_ID` | `DHANHQ_CLIENT_ID` |

Optional auto-login (no browser every restart):

| backend-app | live-oi-app/backend |
|-------------|---------------------|
| `DHAN_PIN` | `DHANHQ_PIN` |
| `DHAN_TOTP_SECRET` | `DHANHQ_TOTP_SECRET` |

Then open in a browser (with Live OI running):

`http://localhost:8000/api/auth/dhan/login`

Complete Dhan login once; token is saved in `live-oi-app/backend/.dhan_token.json`.

If `DHANHQ_PIN` + `DHANHQ_TOTP_SECRET` are configured, Live OI now auto-generates
a fresh token on startup, so browser login is not required each run.

**If callback shows `consumeApp-consent failed (401)`:**
- Restart Live OI after updating `.env` (code fix uses GET for consume, not POST).
- Redirect URL on web.dhan.co must be exactly `http://localhost:8000/api/auth/dhan/callback`.
- `DHANHQ_CLIENT_ID` = your numeric Dhan client ID (same as `DHAN_CLIENT_ID` in `backend-app`).
- `DHANHQ_APP_ID` / `DHANHQ_APP_SECRET` = API key + secret from Dhan (not the old access token).
- Always start from a **new** login: `http://localhost:8000/api/auth/dhan/login` — each `tokenId` works once only.

### 3. Frontend `.env`

In `frontend-app/.env` (use your PC LAN IP so the phone can reach your PC):

```env
EXPO_PUBLIC_API_BASE=http://192.168.0.100:5000
EXPO_PUBLIC_LIVE_OI_API_BASE=http://192.168.0.100:8000
```

### 4. Twiq backend `.env`

Keep your existing `backend-app/.env` (MongoDB, Dhan TOTP, etc.) for news / FII / sectors.

## Daily start (after setup)

```powershell
.\scripts\start-redis.ps1          # terminal 1 — or leave Docker running
.\scripts\start-live-oi.ps1        # terminal 2
.\scripts\start-backend.ps1        # terminal 3
.\scripts\start-frontend.ps1       # terminal 4 — press c for clear cache if needed
```

Open the app → **F & O** → **Live OI**.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Live OI chart error | Live OI terminal running? `.env` has Dhan keys? Dhan login done? |
| Phone cannot reach API | Same Wi‑Fi; use LAN IP in `.env`, not `localhost` |
| Redis error | Run `.\scripts\start-redis.ps1` |
| Port 8000 in use | Stop other app on 8000 or change port in `start-live-oi.ps1` |

More detail: `frontend-app/LIVE_OI_SETUP.md` and `live-oi-app/README.md`.
