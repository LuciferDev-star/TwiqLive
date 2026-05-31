# Live OI in the Twiq app

Live OI data comes from the **Python service in this repo** — not a separate clone each time.

## Location

```
Twiq/
  live-oi-app/backend/    ← FastAPI (port 8000)
  frontend-app/         ← Expo app → F & O → Live OI tab
```

Full instructions: **`RUN_LOCALLY.md`** (repo root).

## Minimum steps

1. **Redis:** `.\scripts\start-redis.ps1` (from Twiq root, needs Docker)
2. **Live OI:** `.\scripts\start-live-oi.ps1` (creates Python venv on first run)
3. **`.env`:** `EXPO_PUBLIC_LIVE_OI_API_BASE=http://YOUR_LAN_IP:8000` in `frontend-app/.env`
4. **Dhan (required for chart data):** on your PC open `http://localhost:8000/api/auth/dhan/login` and sign in. Without this, the app shows “Dhan login required”. Check: `http://localhost:8000/api/auth/dhan/status` → `"authenticated": true`

## What the Live OI tab uses

| API | UI |
|-----|-----|
| `GET /api/nifty/historical` | Candles + volume |
| `GET /api/nifty/ema` | EMA lines |
| `GET /api/nifty/oi-profile` | OI bars + support/resistance |
| `WS /ws/nifty?interval=5M` | Live updates |

Dropdown **8** = `range_strikes` for the OI profile.

## Twiq main API (port 5000)

News, sectors, and FII-style cards still use `EXPO_PUBLIC_API_BASE` (`backend-app`). Only the **Live OI** chart uses port **8000**.
