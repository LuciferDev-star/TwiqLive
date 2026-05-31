# Supabase — OTP-only login (6-digit code)

The app uses **email + 6-digit OTP only**. No magic links, no Google sign-in.

**Important:** The number of boxes in the app must match what Supabase sends. If your email shows 8 digits but the app expects 6, login will fail until you change Supabase (Step 1b).

---

## Step 1a — Turn OFF confirm email

1. [Supabase Dashboard](https://supabase.com/dashboard) → your project  
2. **Authentication** → **Providers** → **Email**  
3. **Confirm email** → **OFF**  
4. **Save**

If this is ON, users get “Confirm your email address” with a **link** instead of a code.

---

## Step 1b — Set email OTP length to **6**

On the same **Email** provider page:

1. Find **Email OTP length** (sometimes labeled **OTP length**).  
2. Set it to **6** (allowed range: 6–10).  
3. **Save**

Supabase’s default is **6**. If you previously received **8-digit** codes, this setting was likely **8** — change it to **6** so it matches the app UI.

If you do not see this field in the dashboard, your project may still default to 6; request a new OTP after saving other settings and count the digits in the email.

---

## Step 2 — Magic Link template = OTP template

Supabase sends the code using the **Magic Link** template.

1. **Authentication** → **Email Templates** → **Magic Link**  
2. **Subject:** `Your twiQ login code`  
3. **Body** — use **only** `{{ .Token }}`. **Remove** `{{ .ConfirmationURL }}` completely.

Example:

```html
<h2>Your login code</h2>
<p>Enter this code in the twiQ app:</p>
<p style="font-size: 32px; font-weight: bold; letter-spacing: 6px;">{{ .Token }}</p>
<p>This code expires in 1 hour.</p>
```

4. **Save**

---

## Step 3 — Confirm signup template (do not use for login)

**Authentication** → **Email Templates** → **Confirm signup**  

Leave as-is; it should **not** be sent when Confirm email is OFF.

---

## Step 4 — Test

```bash
cd frontend-app
npx expo start -c
```

1. Login → email → **Continue**  
2. Email must show **6 digits** (not a link)  
3. Enter all 6 digits → **Submit** → main app  

---

## App flow

```
Login (email) → OTP screen (6 digits) → Main app
```

To change digit count in the app later, edit `OTP_LENGTH` in `services/auth.js` and keep Supabase’s **Email OTP length** in sync.

---

## Troubleshooting

| You receive | Fix |
|-------------|-----|
| “Confirm email address” + link | Step 1a: Confirm email still ON |
| **8 digits** in email, app has 6 boxes | Step 1b: Set Email OTP length to **6**, request a **new** code |
| Link, no digits | Step 2: `{{ .ConfirmationURL }}` still in Magic Link template |
| Invalid OTP | New code via **Resend OTP**; use latest email; check digit count matches |
| No email | Spam folder; **Authentication** → rate limits |
