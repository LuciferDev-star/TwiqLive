import React from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import PrimaryButton from "./PrimaryButton";
import { colors } from "../../constants/authTheme";

export default function OnboardingNav({ showBack, onBack, nextLabel, onNext }) {
  return (
    <View style={styles.row}>
      {showBack ? (
        <Pressable onPress={onBack} hitSlop={16} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color={colors.white} />
        </Pressable>
      ) : (
        <View style={styles.backPlaceholder} />
      )}
      <PrimaryButton label={nextLabel} onPress={onNext} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
    paddingBottom: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  backPlaceholder: {
    width: 44,
  },
});
