import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function StockRankRow({ item, variant = "gainer", isLast }) {
  const isGainer = variant === "gainer";
  const change = item.change ?? 0;
  const pct = item.changePct ?? 0;
  const sign = change >= 0 ? "+" : "";
  const pctSign = pct >= 0 ? "+" : "";

  const changeColor = isGainer ? "#16a34a" : "#dc2626";

  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <View style={styles.left}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name || item.symbol}
        </Text>
        <Text style={styles.exchange}>{item.exchange || "NSE"}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.ltp}>
          {item.ltp != null ? item.ltp.toFixed(2) : "—"}
        </Text>
        <Text style={[styles.change, { color: changeColor }]}>
          {sign}
          {Math.abs(change).toFixed(2)} ({pctSign}
          {Math.abs(pct).toFixed(1)}%)
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(15, 23, 42, 0.12)",
  },
  left: {
    flex: 1,
    paddingRight: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  exchange: {
    fontSize: 13,
    color: "#94a3b8",
    fontWeight: "500",
  },
  right: {
    alignItems: "flex-end",
  },
  ltp: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  change: {
    fontSize: 13,
    fontWeight: "600",
  },
});
