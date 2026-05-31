import React, { useCallback, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import FnoDarkCard from "./FnoDarkCard";
import FnoMetricGrid from "./FnoMetricGrid";
import LiveOiCandleChart from "./chart/LiveOiCandleChart";
import { fnoColors } from "../../constants/fnoTheme";
import {
  DHAN_LOGIN_URL_PC,
  LIVE_OI_API_BASE,
  LIVE_OI_TIMEFRAMES,
  OI_RANGE_STRIKES_OPTIONS,
} from "../../services/liveOi/config";
import { useLiveOiChart } from "../../hooks/useLiveOiChart";

export default function FnoLiveOiView() {
  const { height: windowHeight } = useWindowDimensions();
  const {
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
    reload,
    summary,
    lastPrice,
  } = useLiveOiChart();

  const autoStrikeTimer = useRef(null);

  // Chart area ≈ 50% of screen height (clamped for small/large devices).
  const chartHeight = Math.max(200, Math.min(Math.round(windowHeight * 0.5), 420));

  const handleViewportChange = useCallback(
    ({ yMin, yMax }) => {
      if (lastPrice == null || !Number.isFinite(yMin) || !Number.isFinite(yMax)) return;

      // Backend uses step=50 by default for NIFTY. Keep aligned with our API call.
      const step = 50;
      const need = Math.ceil(Math.max(Math.abs(yMax - lastPrice), Math.abs(lastPrice - yMin)) / step);

      // Snap to allowed options.
      const options = OI_RANGE_STRIKES_OPTIONS;
      let next = options[0];
      let best = Math.abs(options[0] - need);
      for (const o of options) {
        const d = Math.abs(o - need);
        if (d < best) {
          best = d;
          next = o;
        }
      }
      // Clamp to at least 4, at most 12 strikes.
      next = Math.max(options[0], Math.min(options[options.length - 1], next));

      // Debounce updates so we don't spam the API while panning.
      if (autoStrikeTimer.current) clearTimeout(autoStrikeTimer.current);
      autoStrikeTimer.current = setTimeout(() => {
        if (next !== rangeStrikes) setRangeStrikes(next);
      }, 250);
    },
    [lastPrice, rangeStrikes, setRangeStrikes]
  );

  return (
    <View>
      <FnoDarkCard style={[styles.chartCard, { minHeight: chartHeight + 56 }]}>
        {loading ? (
          <View style={[styles.chartLoading, { height: chartHeight }]}>
            <ActivityIndicator color={fnoColors.pink} />
            <Text style={styles.loadingText}>Loading chart…</Text>
          </View>
        ) : error ? (
          <View style={[styles.chartError, { minHeight: chartHeight }]}>
            <Text style={styles.errorTitle}>
              {errorKind === "auth"
                ? "Dhan login required"
                : errorKind === "network" || errorKind === "timeout"
                  ? "Cannot reach Live OI server"
                  : "Live OI unavailable"}
            </Text>
            <Text style={styles.errorText}>{error}</Text>
            {errorKind === "auth" ? (
              <Text style={styles.errorHint}>
                On your PC (same machine running Live OI), open this URL in a
                browser and finish Dhan login:{"\n\n"}
                {DHAN_LOGIN_URL_PC}
                {"\n\n"}
                Then tap Retry on the phone.
              </Text>
            ) : (
              <Text style={styles.errorHint}>
                1. Terminal: cd live-oi-app then .\scripts\start-live-oi.ps1{"\n"}
                2. PC browser: {LIVE_OI_API_BASE}/health must show ok{"\n"}
                3. Phone and PC on same Wi‑Fi; .env:{"\n"}
                EXPO_PUBLIC_LIVE_OI_API_BASE={LIVE_OI_API_BASE}{"\n"}
                4. Restart Expo: npx expo start -c
              </Text>
            )}
            <Pressable onPress={reload} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <LiveOiCandleChart
            candles={candles}
            emaSeries={emaSeries}
            oiStrikes={oiProfile?.strikes ?? []}
            resistanceLevel={oiProfile?.resistance?.level}
            supportLevel={oiProfile?.support?.level}
            ltp={lastPrice}
            height={chartHeight}
            onViewportChange={handleViewportChange}
          />
        )}

        {oiWarning && !error ? (
          <Text style={styles.warn}>{oiWarning}</Text>
        ) : null}

        <View style={styles.timeRow}>
          {LIVE_OI_TIMEFRAMES.map((tf) => (
            <Pressable
              key={tf.id}
              onPress={() => setUiTimeframe(tf.id)}
              style={[
                styles.tfChip,
                uiTimeframe === tf.id && styles.tfChipActive,
              ]}
            >
              <Text
                style={[
                  styles.tfText,
                  uiTimeframe === tf.id && styles.tfTextActive,
                ]}
              >
                {tf.label}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={reload}
            style={styles.expandBtn}
            accessibilityLabel="Refresh chart"
          >
            <Ionicons name="refresh-outline" size={18} color="#fff" />
          </Pressable>
        </View>
      </FnoDarkCard>

      <FnoDarkCard>
        <View style={styles.summaryHeader}>
          <View style={styles.trendBadge}>
            <Text style={styles.trendText} numberOfLines={1}>
              {summary.trend}
            </Text>
          </View>
          <View style={styles.summaryHeaderRight}>
            <Text style={styles.spotLine} numberOfLines={2}>
              {summary.displayName}: {summary.spot}
              {summary.spotChange != null ? (
                <Text
                  style={
                    summary.spotChangePositive ? styles.spotUp : styles.spotDown
                  }
                >
                  {" "}
                  ({summary.spotChangePositive ? "+" : ""}
                  {summary.spotChange})
                </Text>
              ) : null}
            </Text>
            {summary.expiry ? (
              <Text style={styles.expiryInline} numberOfLines={1}>
                Expiry : {summary.expiry}
              </Text>
            ) : null}
          </View>
        </View>

        <FnoMetricGrid
          items={[
            {
              label: "OI Support",
              value: String(summary.oiSupport),
            },
            {
              label: "OI Resistance",
              value: String(summary.oiResistance),
            },
            {
              label: "Spot",
              value: String(summary.spot),
              change:
                summary.spotChange != null
                  ? Math.abs(summary.spotChange)
                  : undefined,
              changePositive: summary.spotChangePositive,
            },
          ]}
        />

        <Text style={styles.insight}>{summary.insight}</Text>
      </FnoDarkCard>
    </View>
  );
}

const styles = StyleSheet.create({
  chartCard: {
    paddingBottom: 12,
  },
  chartLoading: {
    height: 220,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: fnoColors.chartPlaceholder,
    borderRadius: 10,
    marginBottom: 12,
  },
  loadingText: {
    color: "rgba(255,255,255,0.5)",
    marginTop: 10,
    fontSize: 13,
  },
  chartError: {
    minHeight: 180,
    padding: 16,
    backgroundColor: fnoColors.chartPlaceholder,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 6,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 14,
    marginBottom: 8,
  },
  errorHint: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  retryBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  retryText: {
    color: "#fff",
    fontWeight: "600",
  },
  warn: {
    color: "#fcd34d",
    fontSize: 12,
    marginBottom: 8,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4,
  },
  tfChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  tfChipActive: {
    backgroundColor: fnoColors.chipActiveBg,
  },
  tfText: {
    color: fnoColors.chipInactive,
    fontSize: 13,
    fontWeight: "500",
  },
  tfTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  expandBtn: {
    marginLeft: "auto",
    padding: 6,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
    width: "100%",
  },
  summaryHeaderRight: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "center",
    minWidth: 0,
  },
  trendBadge: {
    flexShrink: 0,
    maxWidth: "42%",
    backgroundColor: fnoColors.badgePink,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  trendText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  spotLine: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "500",
    textAlign: "right",
    lineHeight: 18,
  },
  expiryInline: {
    marginTop: 4,
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "right",
  },
  spotUp: {
    color: fnoColors.positive,
    fontWeight: "600",
  },
  spotDown: {
    color: fnoColors.negative,
    fontWeight: "600",
  },
  insight: {
    marginTop: 16,
    color: "rgba(255,255,255,0.88)",
    fontSize: 14,
    lineHeight: 21,
    fontStyle: "italic",
  },
});
