import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import FnoDarkCard from "./FnoDarkCard";

export default function FnoFiiDiiView() {
  return (
    <FnoDarkCard style={styles.card}>
      <View style={styles.center}>
        <Ionicons name="analytics-outline" size={48} color="rgba(255,255,255,0.25)" />
        <Text style={styles.title}>Fii DII</Text>
        <Text style={styles.body}>
          FII / DII activity and flow data will appear on this page. Share your
          Live OI GitHub link when ready and we will wire it here.
        </Text>
      </View>
    </FnoDarkCard>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 280,
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 12,
  },
  title: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 10,
  },
  body: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
  },
});
