import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import OnboardingBackdrop from "../components/onboarding/OnboardingBackdrop";
import { colors } from "../constants/authTheme";
import { requestOtp } from "../services/auth";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onContinue = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      await requestOtp(trimmed);
      navigation.navigate("Otp", { email: trimmed });
    } catch (e) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <OnboardingBackdrop>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
        >
          <View style={styles.content}>
            <Text style={styles.hello}>Hello 👋</Text>
            <Text style={styles.sub}>
              We will send a 6-digit OTP to your email. Enter it on the next screen.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="rgba(255,255,255,0.45)"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            {loading ? (
              <ActivityIndicator color={colors.pink} style={styles.loader} />
            ) : (
              <Pressable onPress={onContinue} style={styles.fullBtn}>
                <LinearGradient
                  colors={colors.buttonGradient}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.fullBtnInner}
                >
                  <Text style={styles.fullBtnText}>Continue</Text>
                </LinearGradient>
              </Pressable>
            )}

          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </OnboardingBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    // paddingTop: 4,
    justifyContent: "center",
    // paddingBottom: 2,
  },
  hello: {
    fontSize: 40,
    fontWeight: "700",
    color: colors.white,
    marginBottom: 12,
  },
  sub: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
    marginBottom: 40,
  },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: colors.inputLine,
    color: colors.white,
    fontSize: 18,
    paddingVertical: 12,
    marginBottom: 28,
  },
  error: {
    color: "#f87171",
    marginBottom: 12,
    fontSize: 14,
  },
  loader: { marginVertical: 20 },
  fullBtn: {
    borderRadius: 999,
    overflow: "hidden",
    marginBottom: 20,
  },
  fullBtnInner: {
    paddingVertical: 16,
    alignItems: "center",
    borderRadius: 999,
  },
  fullBtnText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "600",
  },
  or: {
    textAlign: "center",
    color: colors.muted,
    marginBottom: 16,
    fontSize: 15,
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.buttonBorder,
    borderRadius: 999,
    paddingVertical: 14,
    gap: 10,
  },
  googleG: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4285F4",
  },
  googleText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "500",
  },
});
