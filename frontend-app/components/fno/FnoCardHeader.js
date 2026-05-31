import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { fnoColors } from "../../constants/fnoTheme";
import { fnoMock } from "../../data/fnoMockData";

export default function FnoCardHeader({ badge, badgeTone = "bearish" }) {
  return (
    <View style={styles.row}>
      <View style={[styles.badge, badgeTone === "bearish" && styles.badgeBearish]}>
        <Text style={styles.badgeText} numberOfLines={1}>
          {badge}
        </Text>
      </View>
      <Text style={styles.expiry}>Expiry : {fnoMock.expiryLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 10,
    width: "100%",
  },
  badge: {
    flexShrink: 0,
    maxWidth: "58%",
    backgroundColor: fnoColors.badgePink,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeBearish: {
    backgroundColor: fnoColors.badgePink,
  },
  badgeText: {
    color: fnoColors.badgePinkText,
    fontSize: 12,
    fontWeight: "600",
  },
  expiry: {
    flex: 1,
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "right",
  },
});
