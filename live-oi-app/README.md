# Live OI service (inside Twiq)

This folder is a copy of **[twiqpro/live-oi-activity](https://github.com/twiqpro/live-oi-activity)**. It stays in your Twiq project so you **do not clone GitHub every time**.

The **React Native app** uses only the **Python backend** here. The Next.js `frontend/` folder is the original web chart (optional; not used by the mobile app).

## Quick start

**From this folder (`live-oi-app`):**

```powershell
.\scripts\start-redis.ps1
.\scripts\start-live-oi.ps1
```

**Or from Twiq repo root:**

```powershell
.\scripts\start-redis.ps1
.\scripts\start-live-oi.ps1
```

See **`RUN_LOCALLY.md`** in the repo root for Twiq API + Expo.

## First-time Dhan setup

1. Ensure `backend\.env` exists with `DHANHQ_APP_ID`, `DHANHQ_APP_SECRET`, `DHANHQ_CLIENT_ID`
2. Optional (recommended for automation): add `DHANHQ_PIN` and `DHANHQ_TOTP_SECRET`
3. If step 2 is set, token is auto-generated at startup (no browser login needed)
4. Otherwise run browser OAuth once: `http://localhost:8000/api/auth/dhan/login`

## Updating from GitHub later (optional)

```powershell
cd live-oi-app
git pull origin main
```

(If you need upstream changes without replacing the whole folder.)
