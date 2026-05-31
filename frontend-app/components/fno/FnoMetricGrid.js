import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { fnoColors } from "../../constants/fnoTheme";

export default function FnoMetricGrid({ items, columns = 3 }) {
  return (
    <View style={[styles.grid, columns === 2 && styles.gridTwo]}>
      {items.map((item) => (
        <View key={item.label} style={[styles.cell, columns === 2 && styles.cellHalf]}>
          <Text style={styles.label}>{item.label}</Text>
          <View style={styles.valueRow}>
            <Text style={styles.value}>{item.value}</Text>
            {item.change != null ? (
              <Text
                style={[
                  styles.change,
                  item.changePositive ? styles.positive : styles.negative,
                ]}
              >
                ({item.changePositive ? "+" : ""}
                {item.change})
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
    gap: 12,
  },
  gridTwo: {
    gap: 16,
  },
  cell: {
    width: "30%",
    minWidth: 90,
  },
  cellHalf: {
    width: "47%",
  },
  label: {
    color: fnoColors.label,
    fontSize: 12,
    marginBottom: 4,
  },
  valueRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: 4,
  },
  value: {
    color: fnoColors.value,
    fontSize: 17,
    fontWeight: "700",
  },
  change: {
    fontSize: 13,
    fontWeight: "600",
  },
  positive: {
    color: fnoColors.positive,
  },
  negative: {
    color: fnoColors.negative,
  },
});
