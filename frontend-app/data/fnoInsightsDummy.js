/**
 * Placeholder payload until `GET ${BASE_URL}/fno` returns the same shape.
 * Backend: mirror this object; the screen uses `loadFnoInsights()` which
 * prefers the API and falls back to this export when the request fails or
 * the payload is invalid.
 */
export const DUMMY_FNO_INSIGHTS = {
  insightDateLabel: "25 Apr",
  summary:
    "FIIs added +12,400 futures longs (₹8,240 Cr) but bought ₹1,840 Cr in puts — PCR hit 1.42, highest in 3 weeks. They're long but heavily insured. Directional, not confident.",
  cards: [
    {
      id: "fii-futures-nifty",
      variant: "futures",
      title: "FII Futures Nifty",
      mainValue: "12234",
      rows: [
        { label: "Net Value", value: "2300Cr." },
        { label: "Position", value: "Net Long", valueColor: "#16a34a" },
        { label: "OI Change", value: "+380" },
        { label: "vs 30d Avg", value: "1.8x" },
      ],
      footer: {
        text: "FII's are building Long",
        textColor: "#217CA3",
      },
    },
    {
      id: "fii-options",
      variant: "options",
      title: "FII OPTIONS",
      titleAllCaps: true,
      mainValue: "1.42 PCR",
      rows: [
        { label: "Net Put OI", value: "+1.23 L" },
        { label: "---Change", value: "+28k", labelMuted: true },
        { label: "Net Call OI", value: "-2.2L" },
        { label: "----Change", value: "4.8K", labelMuted: true },
      ],
      footer: {
        text: "HEAVY HEDGING",
        textColor: "#2C5F8A",
        statusDotColor: "#ef4444",
      },
    },
    {
      id: "overall-confidence",
      variant: "confidence",
      title: "Overall FII Confidence",
      mainValue: "68/100",
      rows: [
        { label: "Futures", value: "Bullish" },
        { label: "Options", value: "Bearish" },
        { label: "Bias", value: "Mixed" },
        { label: "Conviction", value: "Low" },
      ],
      footer: {
        text: "⚠️ WAIT FOR CLARITY",
        textColor: "#2C5F8A",
      },
    },
  ],
};
