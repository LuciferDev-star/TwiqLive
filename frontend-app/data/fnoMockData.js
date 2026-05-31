/** Placeholder metrics until Live OI / API wiring (GitHub source TBD). */
export const fnoMock = {
  symbol: "Nifty 50",
  spot: 23450,
  spotChange: 245,
  expiryLabel: "26th June",
  pcr: "0.5",
  pcrSentiment: "Bearish",
  trend: "Bearish Trend",
  oiSupport: 23450,
  oiResistance: 23450,
  indiaVix: 19.3,
  indiaVixChange: 1.3,
  atmIv: 13.8,
  atmIvChange: 1.3,
  maxPain: 25670,
  niftyFutures: 23450,
  chartHigh: 23835.6,
  chartLow: 23698.95,
  chartLast: 23748.85,
  liveOiInsight:
    "If Open Interest (OI) remains stable, the market may see a short-term bounce near 23450.",
  optionInsights: [
    "ATM IV at 13 suggests option premiums are moderately priced.",
    "India VIX at 17 indicates slightly elevated volatility expectations.",
    "Market remains cautious with chances of small-medium bounce near support. Trend stays weak below resistance.",
  ],
};

export const CHART_TIMEFRAMES = ["1m", "5m", "15m", "30m", "1h", "4h"];
