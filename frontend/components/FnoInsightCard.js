import React from "react";
import { View, Text, StyleSheet } from "react-native";

const CARD_RADIUS = 22;
const LABEL_COLOR = "#4a5568";
const VALUE_COLOR = "#1a1a1a";

export default function FnoInsightCard({ card, style }) {
  const titleUppercase = Boolean(card.titleAllCaps || card.variant === "options");

  return (
    <View style={[styles.card, style]}>
      <Text style={[styles.title, titleUppercase && styles.titleCaps]} numberOfLines={2}>
        {titleUppercase && card.title ? String(card.title).toUpperCase() : card.title}
      </Text>
      <Text style={styles.mainValue} numberOfLines={1}>
        {card.mainValue}
      </Text>

      <View style={styles.rows}>
        {(card.rows || []).map((row, idx) => (
          <View key={`${row.label}-${idx}`} style={styles.row}>
            <Text
              style={[styles.rowLabel, row.labelMuted ? styles.rowLabelMuted : null]}
              numberOfLines={1}
            >
              {row.label}
            </Text>
            <Text
              style={[
                styles.rowValue,
                row.valueColor ? { color: row.valueColor } : null,
              ]}
              numberOfLines={2}
            >
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        {card.footer?.statusDotColor ? (
          <View style={[styles.statusDot, { backgroundColor: card.footer.statusDotColor }]} />
        ) : null}
        <Text
          style={[styles.footerText, card.footer?.textColor ? { color: card.footer.textColor } : null]}
        >
          {card.footer?.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "column",
    backgroundColor: "#E8F9FC",
    borderRadius: CARD_RADIUS,
    paddingVertical: 16,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
    overflow: "hidden",
  },
  title: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600",
    color: LABEL_COLOR,
  },
  titleCaps: {
    fontSize: 11,
    letterSpacing: 0.7,
    fontWeight: "600",
  },
  mainValue: {
    marginTop: 12,
    textAlign: "center",
    fontSize: 30,
    fontWeight: "800",
    color: VALUE_COLOR,
    letterSpacing: -0.5,
  },
  rows: {
    flex: 1,
    marginTop: 16,
    minHeight: 0,
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowLabel: {
    flexShrink: 0,
    fontSize: 13,
    color: LABEL_COLOR,
    fontWeight: "500",
    maxWidth: "48%",
  },
  rowLabelMuted: {
    color: "#9ca3af",
    fontWeight: "400",
  },
  rowValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 14,
    fontWeight: "700",
    color: VALUE_COLOR,
  },
  divider: {
    alignSelf: "center",
    width: "86%",
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(15,23,42,0.14)",
    marginTop: 16,
    marginBottom: 14,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 2,
  },
  footerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#217CA3",
    textAlign: "center",
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
  },
});
