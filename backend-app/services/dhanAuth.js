const fs = require("fs");
const path = require("path");
const { authenticator } = require("otplib");

authenticator.options = { window: 1 };

const SESSION_FILE = path.join(__dirname, "..", ".dhan-session.json");

const RENEW_URL = "https://api.dhan.co/v2/RenewToken";
const GENERATE_TOKEN_URL = "https://auth.dhan.co/app/generateAccessToken";
const GENERATE_CONSENT_URL = "https://auth.dhan.co/app/generate-consent";
const CONSUME_CONSENT_URL = "https://auth.dhan.co/app/consumeApp-consent";
const LOGIN_URL = "https://auth.dhan.co/login/consentApp-login";

/** Refresh before Dhan's ~24h expiry (also used as fallback interval). */
const REFRESH_INTERVAL_MS = 20 * 60 * 60 * 1000;
const EXPIRY_BUFFER_MS = 20 * 60 * 1000;

let sessionCache = null;
let expiryTimer = null;
let intervalTimer = null;
let refreshInFlight = null;
let onTokenRefreshed = null;

function hasAutoTotp() {
  return !!(
    process.env.DHAN_CLIENT_ID &&
    process.env.DHAN_PIN &&
    process.env.DHAN_TOTP_SECRET
  );
}

function readSessionFile() {
  try {
    if (!fs.existsSync(SESSION_FILE)) return null;
    return JSON.parse(fs.readFileSync(SESSION_FILE, "utf8"));
  } catch {
    return null;
  }
}

function writeSession(data) {
  sessionCache = data;
  fs.writeFileSync(SESSION_FILE, JSON.stringify(data, null, 2), "utf8");
}

function decodeJwtExpiryMs(accessToken) {
  try {
    const part = accessToken.split(".")[1];
    if (!part) return null;
    const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    if (payload.exp) return payload.exp * 1000;
  } catch {
    /* ignore */
  }
  return null;
}

function parseExpiry(expiryTime, accessToken) {
  const fromField = expiryTime ? new Date(expiryTime).getTime() : null;
  if (fromField && !Number.isNaN(fromField)) return fromField;
  return decodeJwtExpiryMs(accessToken);
}

function isExpired(expiryMs, bufferMs = EXPIRY_BUFFER_MS) {
  if (!expiryMs) return true;
  return Date.now() >= expiryMs - bufferMs;
}

function getApiHeaders() {
  const appId = process.env.DHAN_API_KEY;
  const appSecret = process.env.DHAN_API_SECRET;
  if (!appId || !appSecret) {
    throw new Error("Set DHAN_API_KEY and DHAN_API_SECRET for OAuth flows");
  }
  return { app_id: appId, app_secret: appSecret };
}

function scheduleExpiryRefresh(expiryMs) {
  if (expiryTimer) clearTimeout(expiryTimer);

  const delay = expiryMs
    ? Math.max(expiryMs - Date.now() - 30 * 60 * 1000, 60_000)
    : REFRESH_INTERVAL_MS;

  expiryTimer = setTimeout(() => {
    refreshAccessToken({ force: true }).catch((err) => {
      console.error("❌ Dhan expiry refresh failed:", err.message);
    });
  }, delay);
}

function startAutoRefreshLoop() {
  if (intervalTimer) clearInterval(intervalTimer);

  intervalTimer = setInterval(() => {
    refreshAccessToken({ force: true }).catch((err) => {
      console.error("❌ Dhan interval refresh failed:", err.message);
    });
  }, REFRESH_INTERVAL_MS);

  console.log("⏱️ Dhan auto-refresh loop started (every 20h)");
}

function notifyTokenChange() {
  if (typeof onTokenRefreshed === "function") {
    onTokenRefreshed();
  }
}

async function renewToken(accessToken, clientId) {
  const res = await fetch(RENEW_URL, {
    method: "GET",
    headers: {
      "access-token": accessToken,
      dhanClientId: String(clientId),
    },
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.errorMessage || body?.message || `RenewToken failed (${res.status})`);
  }

  return {
    accessToken: body.accessToken || accessToken,
    dhanClientId: body.dhanClientId || clientId,
    expiryTime: body.expiryTime,
    source: "renew",
  };
}

async function generateWithTotp() {
  const clientId = process.env.DHAN_CLIENT_ID;
  const pin = process.env.DHAN_PIN;
  const totpSecret = String(process.env.DHAN_TOTP_SECRET || "").trim();

  const totp = authenticator.generate(totpSecret);
  const url = new URL(GENERATE_TOKEN_URL);
  url.searchParams.set("dhanClientId", clientId);
  url.searchParams.set("pin", pin);
  url.searchParams.set("totp", totp);

  const res = await fetch(url.toString(), { method: "POST" });
  const body = await res.json().catch(() => ({}));

  if (!res.ok || !body.accessToken) {
    throw new Error(
      body?.errorMessage || body?.message || `generateAccessToken failed (${res.status})`
    );
  }

  console.log("✅ Dhan access token generated automatically (TOTP)");

  return {
    accessToken: body.accessToken,
    dhanClientId: body.dhanClientId || clientId,
    expiryTime: body.expiryTime,
    source: "totp",
  };
}

async function persistAndSchedule(data) {
  const expiryMs = parseExpiry(data.expiryTime, data.accessToken);
  const stored = {
    accessToken: data.accessToken,
    dhanClientId: String(data.dhanClientId),
    expiryTime: data.expiryTime || null,
    expiryMs,
    source: data.source || "unknown",
    updatedAt: new Date().toISOString(),
  };
  writeSession(stored);
  scheduleExpiryRefresh(expiryMs);
  notifyTokenChange();
  return stored;
}

function seedFromEnvToken() {
  const accessToken = process.env.DHAN_ACCESS_TOKEN;
  const clientId = process.env.DHAN_CLIENT_ID;
  if (!accessToken || !clientId) return null;

  const expiryMs = decodeJwtExpiryMs(accessToken);
  return {
    accessToken,
    dhanClientId: String(clientId),
    expiryTime: expiryMs ? new Date(expiryMs).toISOString() : null,
    expiryMs,
    source: "env",
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Fully automatic refresh — no browser login.
 * Priority: TOTP generate → RenewToken → env token seed.
 */
async function refreshAccessToken(options = {}) {
  const { force = false } = options;

  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const current = sessionCache || readSessionFile();

    if (!force && current?.accessToken && current?.dhanClientId && !isExpired(current.expiryMs)) {
      sessionCache = current;
      return current;
    }

    if (hasAutoTotp()) {
      try {
        const generated = await generateWithTotp();
        return persistAndSchedule(generated);
      } catch (err) {
        console.error("❌ Dhan TOTP generate failed:", err.message);
        if (!current?.accessToken) throw err;
      }
    }

    if (current?.accessToken && current?.dhanClientId) {
      try {
        const renewed = await renewToken(current.accessToken, current.dhanClientId);
        return persistAndSchedule(renewed);
      } catch (err) {
        console.warn("⚠️ Dhan RenewToken failed:", err.message);
      }
    }

    const seeded = seedFromEnvToken();
    if (seeded) {
      if (!isExpired(seeded.expiryMs) && !force) {
        writeSession(seeded);
        scheduleExpiryRefresh(seeded.expiryMs);
        sessionCache = seeded;
        return seeded;
      }
      if (seeded.accessToken && seeded.dhanClientId) {
        try {
          const renewed = await renewToken(seeded.accessToken, seeded.dhanClientId);
          return persistAndSchedule(renewed);
        } catch (err) {
          console.warn("⚠️ Dhan RenewToken (env) failed:", err.message);
          if (!isExpired(seeded.expiryMs)) {
            writeSession(seeded);
            scheduleExpiryRefresh(seeded.expiryMs);
            sessionCache = seeded;
            return seeded;
          }
        }
      }
    }

    throw new Error(
      "Dhan auto-auth failed. Add DHAN_CLIENT_ID + DHAN_PIN + DHAN_TOTP_SECRET to .env (one-time TOTP setup on web.dhan.co)."
    );
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

async function getDhanCredentials() {
  if (!sessionCache) {
    sessionCache = readSessionFile();
  }

  if (sessionCache?.accessToken && sessionCache?.dhanClientId && !isExpired(sessionCache.expiryMs)) {
    return {
      accessToken: sessionCache.accessToken,
      clientId: sessionCache.dhanClientId,
    };
  }

  const refreshed = await refreshAccessToken();
  return {
    accessToken: refreshed.accessToken,
    clientId: refreshed.dhanClientId,
  };
}

function setOnTokenRefreshed(callback) {
  onTokenRefreshed = callback;
}

function getSessionStatus() {
  const s = sessionCache || readSessionFile();
  if (!s?.accessToken) {
    return {
      connected: false,
      autoMode: hasAutoTotp() ? "totp" : "renew-or-env",
      message: "No Dhan session",
    };
  }
  return {
    connected: true,
    autoMode: hasAutoTotp() ? "totp" : s.source,
    dhanClientId: s.dhanClientId,
    expiryTime: s.expiryTime,
    expiresInMinutes: s.expiryMs
      ? Math.max(0, Math.round((s.expiryMs - Date.now()) / 60000))
      : null,
    expired: isExpired(s.expiryMs, 0),
    source: s.source,
    updatedAt: s.updatedAt,
  };
}

async function generateConsent() {
  const clientId = process.env.DHAN_CLIENT_ID;
  if (!clientId) throw new Error("Set DHAN_CLIENT_ID");

  const url = new URL(GENERATE_CONSENT_URL);
  url.searchParams.set("client_id", clientId);

  const res = await fetch(url.toString(), { method: "POST", headers: getApiHeaders() });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.consentAppId) {
    throw new Error(body?.errorMessage || `generate-consent failed (${res.status})`);
  }
  return body.consentAppId;
}

function getLoginUrl(consentAppId) {
  const url = new URL(LOGIN_URL);
  url.searchParams.set("consentAppId", consentAppId);
  return url.toString();
}

async function consumeConsent(tokenId) {
  const url = new URL(CONSUME_CONSENT_URL);
  url.searchParams.set("tokenId", tokenId);

  const res = await fetch(url.toString(), { method: "GET", headers: getApiHeaders() });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.accessToken) {
    throw new Error(body?.errorMessage || `consume-consent failed (${res.status})`);
  }

  return {
    accessToken: body.accessToken,
    dhanClientId: body.dhanClientId,
    expiryTime: body.expiryTime,
    source: "oauth",
  };
}

async function completeOAuthLogin(tokenId) {
  return persistAndSchedule(await consumeConsent(tokenId));
}

async function initDhanAuth() {
  startAutoRefreshLoop();

  try {
    await refreshAccessToken({ force: !!hasAutoTotp() });
    const status = getSessionStatus();
    console.log(
      `✅ Dhan auto-auth ready (${status.autoMode}) — expires in ~${status.expiresInMinutes ?? "?"} min`
    );
  } catch (err) {
    console.error("❌ Dhan auto-auth failed:", err.message);
    if (!hasAutoTotp()) {
      console.error(
        "   → For 24/7 server: enable TOTP on web.dhan.co, then set DHAN_CLIENT_ID, DHAN_PIN, DHAN_TOTP_SECRET in .env"
      );
    }
  }
}

module.exports = {
  initDhanAuth,
  getDhanCredentials,
  refreshAccessToken,
  generateConsent,
  getLoginUrl,
  consumeConsent,
  completeOAuthLogin,
  getSessionStatus,
  setOnTokenRefreshed,
  hasAutoTotp,
};
