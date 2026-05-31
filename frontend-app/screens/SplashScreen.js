import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import OnboardingBackdrop from "../components/onboarding/OnboardingBackdrop";
import { colors } from "../constants/authTheme";

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const t = setTimeout(() => {
      navigation.replace("Onboarding");
    }, 4000);
    return () => clearTimeout(t);
  }, [navigation]);

  return (
    <OnboardingBackdrop>
      <StatusBar style="light" />
      <View style={styles.center}>
        <View style={styles.logoBlock}>
          <Text style={styles.logo}>twiQ</Text>
          <Text style={styles.pro}>.pro</Text>
        </View>
      </View>
    </OnboardingBackdrop>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logoBlock: {
    alignItems: "flex-end",
  },
  logo: {
    color: colors.pink,
    fontSize: 72,
    fontWeight: "800",
    letterSpacing: -2,
  },
  pro: {
    marginTop: -6,
    marginRight: 4,
    color: colors.pinkSoft,
    fontSize: 22,
    fontWeight: "300",
  },
});
