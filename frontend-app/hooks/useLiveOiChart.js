import { useCallback, useEffect, useRef, useState } from "react";
import {
  apiIntervalForUi,
  DEFAULT_LIVE_OI_TF,
} from "../services/liveOi/config";
import {
  checkLiveOiHealth,
  fetchDhanAuthStatus,
  fetchNiftyConfig,
  fetchNiftyEMA,
  fetchNiftyHistorical,
  fetchNiftyOIProfile,
  liveOiErrorKind,
} from "../services/liveOi/api";
import { calculateEMAs } from "../utils/ema";
import { useLiveOiWebSocket } from "./useLiveOiWebSocket";

function mergeCandle(list, candle) {
  const last = list[list.length - 1];
  if (last && last.time === candle.time) {
    const next = [...list];
    next[next.length - 1] = { ...candle, volume: candle.volume ?? 0 };
    return next;
  }
  if (!last || candle.time > last.time) {
    return [...list, { ...candle, volume: candle.volume ?? 0 }];
  }
  return list;
}

function buildInsight(profile, ltp, change) {
  const support = profile?.support?.level;
  const resistance = profile?.resistance?.level;
  const parts = [];
  if (support != null) {
    parts.push(
      `If Open Interest (OI) remains stable, the market may see a short-term bounce near ${Math.round(support)}.`
    );
  }
  if (resistance != null && ltp != null && ltp < resistance) {
    parts.push(`Trend stays weak below resistance at ${Math.round(resistance)}.`);
  }
  if (change != null && change < 0) {
    parts.push("Price action is below the previous session close.");
  }
  return parts.join(" ") || profile?.message || "Waiting for OI profile data…";
}

function trendLabel(change, pcr) {
  if (change != null) {
    if (change > 0) return "Bullish Trend";
    if (change < 0) return "Bearish Trend";
  }
  if (pcr != null) {
    return pcr < 0.7 ? "Bullish Trend" : pcr > 1 ? "Bearish Trend" : "Neutral Trend";
  }
  return "Market Trend";
}

export function useLiveOiChart() {
  const [uiTimeframe, setUiTimeframe] = useState(DEFAULT_LIVE_OI_TF);
  const [rangeStrikes, setRangeStrikes] = useState(8);
  const [candles, setCandles] = useState([]);
  const [emaSeries, setEmaSeries] = useState({ ema_9: [], ema_20: [] });
  const [oiProfile, setOiProfile] = useState(null);
  const [displayName, setDisplayName] = useState("Nifty 50");
  const [ltp, setLtp] = useState(null);
  const [prevClose, setPrevClose] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorKind, setErrorKind] = useState(null);
  const [oiWarning, setOiWarning] = useState(null);

  const apiInterval = apiIntervalForUi(uiTimeframe);
  const candlesRef = useRef([]);

  const fetchOiWithFallback = useCallback(async () => {
    const fallbacks = [rangeStrikes, 10, 8, 6, 4].filter(
      (v, i, arr) => Number.isFinite(v) && arr.indexOf(v) === i
    );

    let lastErr = null;
    for (const n of fallbacks) {
      try {
        const data = await fetchNiftyOIProfile(50, n);
        return { data, used: n };
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("OI profile failed to load");
  }, [rangeStrikes]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setErrorKind(null);
    setOiWarning(null);
    try {
      const health = await checkLiveOiHealth();
      if (!health.ok) {
        setError(health.error);
        setErrorKind(health.kind || "network");
        return;
      }

      const auth = await fetchDhanAuthStatus();
      if (!auth.authenticated) {
        setError(
          auth.message ||
            "Dhan login required. Complete login on your PC, then tap Retry."
        );
        setErrorKind("auth");
        return;
      }

      const config = await fetchNiftyConfig();
      setDisplayName(config.display_name || "Nifty 50");

      const [histResult, emaResult, oiResult, dailyResult] =
        await Promise.allSettled([
          fetchNiftyHistorical(apiInterval, 120),
          fetchNiftyEMA(apiInterval, 120),
          fetchOiWithFallback(),
          fetchNiftyHistorical("1D", 3),
        ]);

      if (histResult.status === "rejected") throw histResult.reason;

      const hist = histResult.value;
      candlesRef.current = hist;
      setCandles(hist);

      if (emaResult.status === "fulfilled") {
        const closes = hist.map((c) => c.close);
        const local = calculateEMAs(closes, [9, 20]);
        const times = hist.map((c) => c.time);
        const series = { ema_9: [], ema_20: [] };
        for (const key of ["ema_9", "ema_20"]) {
          const vals = local[key];
          for (let i = 0; i < vals.length; i++) {
            if (vals[i] != null) {
              series[key].push({ time: times[i], value: vals[i] });
            }
          }
        }
        setEmaSeries(series);
      } else {
        const closes = hist.map((c) => c.close);
        const local = calculateEMAs(closes, [9, 20]);
        const times = hist.map((c) => c.time);
        setEmaSeries({
          ema_9: times
            .map((t, i) =>
              local.ema_9[i] != null ? { time: t, value: local.ema_9[i] } : null
            )
            .filter(Boolean),
          ema_20: times
            .map((t, i) =>
              local.ema_20[i] != null ? { time: t, value: local.ema_20[i] } : null
            )
            .filter(Boolean),
        });
      }

      if (oiResult.status === "fulfilled") {
        setOiProfile(oiResult.value.data);
        if (oiResult.value.used !== rangeStrikes) {
          setRangeStrikes(oiResult.value.used);
          setOiWarning(
            `Adjusted OI range to ${oiResult.value.used} strikes for stable data`
          );
        } else if (!oiResult.value.data.strikes?.length) {
          setOiWarning(
            oiResult.value.data.message || "No OI strikes in option chain"
          );
        }
      } else {
        setOiProfile(null);
        setOiWarning(
          oiResult.reason?.message || "OI profile failed to load"
        );
      }

      if (dailyResult.status === "fulfilled") {
        const daily = dailyResult.value;
        if (daily.length >= 2) {
          setPrevClose(daily[daily.length - 2].close);
        } else if (daily.length > 0) {
          setPrevClose(daily[daily.length - 1].close);
        }
      }

      const last = hist[hist.length - 1];
      if (last) setLtp(last.close);
    } catch (e) {
      setError(e.message || "Failed to load Live OI");
      setErrorKind(liveOiErrorKind(e));
      setCandles([]);
      candlesRef.current = [];
    } finally {
      setLoading(false);
    }
  }, [apiInterval, rangeStrikes, fetchOiWithFallback]);

  useEffect(() => {
    load();
  }, [load]);

  const handleWs = useCallback(
    (msg) => {
      if (msg.type === "error") {
        setError(msg.message || "Live feed error");
        return;
      }
      if (msg.ltp != null) setLtp(msg.ltp);
      if (
        msg.candle &&
        (msg.type === "candle_update" || msg.type === "candle_complete")
      ) {
        const updated = mergeCandle(candlesRef.current, msg.candle);
        candlesRef.current = updated;
        setCandles(updated);
        const closes = updated.map((c) => c.close);
        const local = calculateEMAs(closes, [9, 20]);
        const times = updated.map((c) => c.time);
        setEmaSeries({
          ema_9: times
            .map((t, i) =>
              local.ema_9[i] != null ? { time: t, value: local.ema_9[i] } : null
            )
            .filter(Boolean),
          ema_20: times
            .map((t, i) =>
              local.ema_20[i] != null ? { time: t, value: local.ema_20[i] } : null
            )
            .filter(Boolean),
        });
        if (msg.ltp == null) setLtp(updated[updated.length - 1]?.close ?? null);
      }
    },
    []
  );

  const { connected } = useLiveOiWebSocket({
    apiInterval,
    enabled: !loading && !error,
    onMessage: handleWs,
  });

  const lastPrice = ltp ?? candles[candles.length - 1]?.close ?? null;
  const change =
    lastPrice != null && prevClose != null ? lastPrice - prevClose : null;

  const strikes = oiProfile?.strikes ?? [];
  const callOi = strikes.reduce((s, r) => s + (r.call_oi || 0), 0);
  const putOi = strikes.reduce((s, r) => s + (r.put_oi || 0), 0);
  const pcr = callOi > 0 ? putOi / callOi : null;

  const summary = {
    displayName,
    trend: trendLabel(change, pcr),
    spot: lastPrice != null ? Math.round(lastPrice) : "—",
    spotChange: change != null ? Math.round(change) : null,
    spotChangePositive: change != null ? change >= 0 : true,
    oiSupport: oiProfile?.support?.level ?? "—",
    oiResistance: oiProfile?.resistance?.level ?? "—",
    expiry: oiProfile?.expiry ?? null,
    insight: buildInsight(oiProfile, lastPrice, change),
    high: candles.length
      ? Math.max(...candles.map((c) => c.high))
      : null,
    low: candles.length ? Math.min(...candles.map((c) => c.low)) : null,
  };

  return {
    uiTimeframe,
    setUiTimeframe,
    rangeStrikes,
    setRangeStrikes,
    candles,
    emaSeries,
    oiProfile,
    loading,
    error,
    errorKind,
    oiWarning,
    connected,
    reload: load,
    summary,
    lastPrice,
    ltp,
  };
}
