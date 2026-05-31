/** Client-side EMA (matches live-oi backend). */

export function calculateEMA(closes, period) {
  const n = closes.length;
  const result = Array(n).fill(null);
  if (n < period) return result;

  let prev = closes.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result[period - 1] = prev;
  const k = 2 / (period + 1);

  for (let i = period; i < n; i++) {
    prev = (closes[i] - prev) * k + prev;
    result[i] = prev;
  }
  return result;
}

export function calculateEMAs(closes, periods) {
  const out = {};
  for (const p of periods) {
    out[`ema_${p}`] = calculateEMA(closes, p);
  }
  return out;
}
