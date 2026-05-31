import React from "react";
import {
  ScrollView,
  Pressable,
  Text,
  StyleSheet,
  View,
  Platform,
} from "react-native";
import { FNO_TABS } from "../../constants/fnoTabs";

const CHIP_H = 36;

export default function FnoSubNav({ activeId, onChange }) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        style={styles.scroll}
      >
        {FNO_TABS.map((tab) => {
          const active = tab.id === activeId;
          return (
            <Pressable
              key={tab.id}
              onPress={() => onChange(tab.id)}
              style={({ pressed }) => [
                styles.chip,
                active && styles.chipActive,
                pressed && styles.chipPressed,
              ]}
            >
              <Text
                style={[styles.chipText, active && styles.chipTextActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
        <View style={styles.trail} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
    minHeight: CHIP_H + 8,
    justifyContent: "center",
  },
  scroll: {
    flexGrow: 0,
  },
  row: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 10,
    alignItems: "center",
    paddingVertical: 4,
  },
  trail: {
    width: 8,
  },
  chip: {
    height: CHIP_H,
    minWidth: CHIP_H,
    paddingHorizontal: 16,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    overflow: "visible",
  },
  chipActive: {
    backgroundColor: "#ffffff",
  },
  chipPressed: {
    opacity: 0.85,
  },
  chipText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "500",
    textAlign: "center",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : null),
  },
  chipTextActive: {
    color: "#0a0a0a",
    fontWeight: "600",
    lineHeight: 18,
  },
});
