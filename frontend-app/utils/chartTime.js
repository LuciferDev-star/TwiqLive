const IST_SHIFT_SEC = (5 * 60 + 30) * 60;
const INTRADAY = new Set(["1M", "5M", "15M", "1H"]);

/** Match live-oi web chart: intraday candles labeled in IST on the axis. */
export function toChartTimeUtc(utcUnixSec, apiInterval) {
  if (!INTRADAY.has(apiInterval)) return utcUnixSec;
  return utcUnixSec + IST_SHIFT_SEC;
}

export function formatChartTime(unixSec) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(unixSec * 1000));
}
