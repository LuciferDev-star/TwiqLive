import React from "react";
import { View, StyleSheet } from "react-native";
import { fnoColors } from "../../constants/fnoTheme";

export default function FnoDarkCard({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: fnoColors.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: fnoColors.cardBorder,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 16,
  },
});
