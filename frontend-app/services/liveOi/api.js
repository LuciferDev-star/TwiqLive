import { LIVE_OI_API_BASE } from "./config";
import { toChartTimeUtc } from "../../utils/chartTime";

const TIMEOUT_MS = 25_000;

function parseDetail(text) {
  try {
    const body = JSON.parse(text);
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail.map((d) => d.msg || String(d)).join("; ");
    }
  } catch {
    /* plain text */
  }
  return text.slice(0, 220) || "Request failed";
}

export function liveOiErrorKind(err) {
  if (!err) return "unknown";
  if (err.code) return err.code;
  const msg = String(err.message || "");
  if (/not authenticated|login at|dhan login/i.test(msg)) return "auth";
  if (/network request failed|failed to fetch|aborted/i.test(msg)) {
    return err.name === "AbortError" ? "timeout" : "network";
  }
  return "unknown";
}

function makeLiveOiError(message, code, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

async function fetchJson(path, params) {
  const qs = params ? `?${new URLSearchParams(params)}` : "";
  const url = `${LIVE_OI_API_BASE}${path}${qs}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const text = await res.text();
      const detail = parseDetail(text);
      if (res.status === 401) {
        throw makeLiveOiError(
          "Dhan is not linked to the Live OI server yet.",
          "auth",
          401
        );
      }
      throw makeLiveOiError(
        `Live OI ${res.status}: ${detail}`,
        "http",
        res.status
      );
    }
    return res.json();
  } catch (e) {
    if (e?.code) throw e;
    if (e?.name === "AbortError") {
      throw makeLiveOiError(
        `Live OI timed out (${TIMEOUT_MS / 1000}s). Is the server running at ${LIVE_OI_API_BASE}?`,
        "timeout"
      );
    }
    throw makeLiveOiError(
      `Cannot reach Live OI at ${LIVE_OI_API_BASE}. Same Wi‑Fi as this phone?`,
      "network"
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function checkLiveOiHealth() {
  try {
    const body = await fetchJson("/health");
    return { ok: true, body };
  } catch (e) {
    return { ok: false, error: e.message, kind: liveOiErrorKind(e) };
  }
}

export async function fetchDhanAuthStatus() {
  return fetchJson("/api/auth/dhan/status");
}

export async function fetchNiftyConfig() {
  return fetchJson("/api/nifty/config");
}

export function mapHistoricalCandles(data, apiInterval) {
  return (data.candles || []).map((c) => ({
    time: toChartTimeUtc(c.timestamp, apiInterval),
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
    volume: c.volume ?? 0,
  }));
}

export async function fetchNiftyHistorical(apiInterval, limit = 120) {
  const data = await fetchJson("/api/nifty/historical", {
    interval: apiInterval,
    limit: String(limit),
  });
  return mapHistoricalCandles(data, apiInterval);
}

export async function fetchNiftyEMA(apiInterval, limit = 120) {
  return fetchJson("/api/nifty/ema", {
    interval: apiInterval,
    limit: String(limit),
  });
}

export async function fetchNiftyOIProfile(step = 50, rangeStrikes = 8) {
  return fetchJson("/api/nifty/oi-profile", {
    step: String(step),
    range_strikes: String(rangeStrikes),
  });
}

export async function fetchNiftyOILevels(apiInterval, limit = 120) {
  return fetchJson("/api/nifty/oi-levels", {
    interval: apiInterval,
    limit: String(limit),
  });
}
