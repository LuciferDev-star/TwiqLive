/** Live OI FastAPI service (https://github.com/twiqpro/live-oi-activity) */
export const LIVE_OI_API_BASE = (
  process.env.EXPO_PUBLIC_LIVE_OI_API_BASE ?? "http://192.168.0.100:8000"
).replace(/\/$/, "");

export function getLiveOiWsBase() {
  const explicit = process.env.EXPO_PUBLIC_LIVE_OI_WS_URL?.replace(/\/$/, "");
  if (explicit) return explicit;
  return LIVE_OI_API_BASE.replace(/^http/, "ws");
}

/** Dhan OAuth callback is registered for localhost — use this on your PC. */
export const DHAN_LOGIN_URL_PC = "http://localhost:8000/api/auth/dhan/login";

/** UI chip → backend interval (live-oi supports 1M, 5M, 15M, 1H, 1D). */
export const LIVE_OI_TIMEFRAMES = [
  { id: "1m", label: "1m", api: "1M" },
  { id: "5m", label: "5m", api: "5M" },
  { id: "15m", label: "15m", api: "15M" },
  { id: "30m", label: "30m", api: "15M" },
  { id: "1h", label: "1h", api: "1H" },
  { id: "4h", label: "4h", api: "1H" },
];

export const DEFAULT_LIVE_OI_TF = "5m";

export function apiIntervalForUi(uiId) {
  return LIVE_OI_TIMEFRAMES.find((t) => t.id === uiId)?.api ?? "5M";
}

export const OI_RANGE_STRIKES_OPTIONS = [4, 6, 8, 10, 12];
