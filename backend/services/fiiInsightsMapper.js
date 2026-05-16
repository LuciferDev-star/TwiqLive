function findSegment(segments, name) {
  return (segments || []).find((s) => s.name === name);
}

function formatChange(value) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toLocaleString("en-IN")}`;
}

function formatOi(value) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  const abs = Math.abs(n);
  if (abs >= 100) return `${n > 0 ? "+" : "-"}${(abs / 100).toFixed(2)} L`;
  return `${n > 0 ? "+" : ""}${n}`;
}

function formatDateLabel(dateStr) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function sentimentLabel(sentiment) {
  if (!sentiment) return "Neutral";
  if (sentiment.includes("Bullish")) return "Bullish";
  if (sentiment.includes("Bearish")) return "Bearish";
  return "Indecisive";
}

function convictionFromSentiment(futuresSentiment, optionsSentiment) {
  const strong =
    futuresSentiment?.includes("Strong") || optionsSentiment?.includes("Strong");
  const mild =
    futuresSentiment?.includes("Mild") || futuresSentiment?.includes("Medium");
  if (strong && futuresSentiment === optionsSentiment) return "High";
  if (mild || futuresSentiment === "Indecisive" || optionsSentiment === "Indecisive") {
    return "Medium";
  }
  if (sentimentLabel(futuresSentiment) !== sentimentLabel(optionsSentiment)) {
    return "Low";
  }
  return "Medium";
}

function confidenceScore(futuresSentiment, optionsSentiment) {
  const map = {
    "Strong Bullish": 88,
    "Medium Bullish": 74,
    "Mild Bullish": 62,
    Indecisive: 50,
    "Mild Bearish": 38,
    "Medium Bearish": 28,
    "Strong Bearish": 15,
  };
  const f = map[futuresSentiment] ?? 50;
  const o = map[optionsSentiment] ?? 50;
  return Math.round((f + o) / 2);
}

function parsePcr(summary, callOi, putOi) {
  const fromText = summary?.match(/PCR\s*(?:hit|at|:)?\s*([\d.]+)/i);
  if (fromText) return fromText[1];

  if (callOi != null && putOi != null && callOi !== 0) {
    return (Math.abs(putOi) / Math.abs(callOi)).toFixed(2);
  }
  return null;
}

function mapFiiToInsights(doc) {
  const fii = (doc.data || []).find((p) => p.participant === "FII");
  if (!fii) {
    throw new Error("FII participant not found in fii_data");
  }

  const segments = fii.segments || [];
  const indexFutures = findSegment(segments, "Index Futures");
  const nifty = findSegment(segments, "NIFTY");
  const bankNifty = findSegment(segments, "BANKNIFTY");
  const indexOptions = findSegment(segments, "Index Options");
  const callOptions = indexOptions?.children?.find((c) => c.name === "Call Options");
  const putOptions = indexOptions?.children?.find((c) => c.name === "Put Options");

  const summary = (fii.summary || "").replace(/\n/g, " ").trim();
  const futuresSentiment = indexFutures?.sentiment || nifty?.sentiment;
  const optionsSentiment = indexOptions?.sentiment;
  const position = sentimentLabel(futuresSentiment);
  const positionColor =
    position === "Bullish" ? "#16a34a" : position === "Bearish" ? "#dc2626" : "#64748b";

  const pcr = parsePcr(summary, callOptions?.net_oi, putOptions?.net_oi);
  const score = confidenceScore(futuresSentiment, optionsSentiment);
  const futuresBias = sentimentLabel(futuresSentiment);
  const optionsBias = sentimentLabel(optionsSentiment);
  const mixedBias =
    futuresBias !== optionsBias ? "Mixed" : futuresBias === "Indecisive" ? "Neutral" : futuresBias;

  const mainFuturesValue =
    nifty?.change != null
      ? String(Math.abs(nifty.change))
      : indexFutures?.change != null
        ? String(Math.abs(indexFutures.change))
        : "—";

  return {
    insightDateLabel: formatDateLabel(doc.date),
    summary,
    cards: [
      {
        id: "fii-futures-nifty",
        variant: "futures",
        title: "FII Futures Nifty",
        mainValue: mainFuturesValue,
        rows: [
          {
            label: "Net OI",
            value: formatOi(indexFutures?.net_oi ?? nifty?.net_oi),
          },
          {
            label: "Position",
            value: position === "Bullish" ? "Net Long" : position === "Bearish" ? "Net Short" : "Neutral",
            valueColor: positionColor,
          },
          {
            label: "OI Change",
            value: formatChange(nifty?.change ?? indexFutures?.change),
          },
          {
            label: "Bank Nifty Δ",
            value: formatChange(bankNifty?.change),
          },
        ],
        footer: {
          text:
            position === "Bullish"
              ? "FII's are building Long"
              : position === "Bearish"
                ? "FII's are building Short"
                : "FII futures indecisive",
          textColor: "#217CA3",
        },
      },
      {
        id: "fii-options",
        variant: "options",
        title: "FII OPTIONS",
        titleAllCaps: true,
        mainValue: pcr ? `${pcr} PCR` : sentimentLabel(optionsSentiment),
        rows: [
          { label: "Net Put OI", value: formatOi(putOptions?.net_oi) },
          {
            label: "---Change",
            value: formatChange(putOptions?.change),
            labelMuted: true,
          },
          { label: "Net Call OI", value: formatOi(callOptions?.net_oi) },
          {
            label: "----Change",
            value: formatChange(callOptions?.change),
            labelMuted: true,
          },
        ],
        footer: {
          text:
            optionsSentiment?.includes("Bearish") || putOptions?.change > 0
              ? "HEAVY HEDGING"
              : "OPTIONS ACTIVITY",
          textColor: "#2C5F8A",
          statusDotColor: optionsSentiment?.includes("Bearish") ? "#ef4444" : undefined,
        },
      },
      {
        id: "overall-confidence",
        variant: "confidence",
        title: "Overall FII Confidence",
        mainValue: `${score}/100`,
        rows: [
          { label: "Futures", value: futuresBias },
          { label: "Options", value: optionsBias },
          { label: "Bias", value: mixedBias },
          { label: "Conviction", value: convictionFromSentiment(futuresSentiment, optionsSentiment) },
        ],
        footer: {
          text:
            mixedBias === "Mixed" || score < 45
              ? "⚠️ WAIT FOR CLARITY"
              : score >= 65
                ? "TREND ALIGNED"
                : "CAUTIOUS POSITIONING",
          textColor: "#2C5F8A",
        },
      },
    ],
  };
}

module.exports = { mapFiiToInsights };
