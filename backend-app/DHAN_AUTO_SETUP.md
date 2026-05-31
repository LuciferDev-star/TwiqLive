# Dhan 24/7 automatic auth (no browser login)

The live stock ranker needs a new Dhan access token about every **24 hours**.  
With **TOTP** in `.env`, the server renews the token itself and reconnects the WebSocket.

## One-time setup (5 minutes)

### 1. Enable TOTP on Dhan

1. Open [web.dhan.co](https://web.dhan.co)
2. **My Profile** → **Access DhanHQ APIs**
3. Click **Setup TOTP** and finish OTP verification
4. Scan the QR in **Google Authenticator** (or similar)
5. Save the **secret key** (manual entry text) — this is `DHAN_TOTP_SECRET`

### 2. Add to `backend-app/.env`

```env
DHAN_CLIENT_ID=1103927191
DHAN_PIN=your_6_digit_dhan_pin
DHAN_TOTP_SECRET=your_base32_secret_from_authenticator
```

You already have `DHAN_CLIENT_ID` from your profile.  
`DHAN_PIN` is the same PIN you use on Dhan (6 digits).

You can **remove** `DHAN_ACCESS_TOKEN` after TOTP works — the server generates tokens automatically.

### 3. Restart backend

```bash
cd backend-app
npm start
```

Expected log:

```text
⏱️ Dhan auto-refresh loop started (every 20h)
✅ Dhan access token generated automatically (TOTP)
✅ Dhan auto-auth ready (totp) — expires in ~1440 min
✅ Dhan Connected — subscribing in batches...
```

### 4. Verify

```text
GET http://localhost:5000/api/dhan/status
```

`autoMode` should be `"totp"`.

## What runs automatically

| When | Action |
|------|--------|
| Server start | New token via TOTP (if configured) |
| ~30 min before expiry | New token + WebSocket reconnect |
| Every 20 hours | Backup refresh (interval) |
| WebSocket disconnect | Force refresh + reconnect |

No browser, no `/api/dhan/auth/start` on production servers.

## AWS / EC2

Use the same `.env` on the server. Ensure outbound HTTPS to `auth.dhan.co` and `api.dhan.co` is allowed.

## Troubleshooting

| Error | Fix |
|-------|-----|
| `generateAccessToken failed` | Wrong PIN, TOTP secret, or TOTP not enabled on Dhan |
| `TOTP generate failed` | Check secret has no spaces; use the **setup** secret, not the 6-digit code |
| Rankings empty after token OK | Market hours / Dhan data plan for feed API |
