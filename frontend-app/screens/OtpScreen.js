import React, { useState } from "react";
import {
  View,
  Text,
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
import OtpBoxes from "../components/auth/OtpBoxes";
import { colors } from "../constants/authTheme";
import { useAuth } from "../contexts/AuthContext";
import { requestOtp, verifyOtp, getOtpLength } from "../services/auth";

export default function OtpScreen({ route }) {
  const { signIn } = useAuth();
  const email = route.params?.email || "";
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const otpLength = getOtpLength();

  const onSubmit = async () => {
    if (otp.length < otpLength) {
      setError(`Enter the ${otpLength}-digit code from your email.`);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const session = await verifyOtp(email, otp);
      await signIn(session);
    } catch (e) {
      setError(e.message || "Invalid OTP.");
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    try {
      setError("");
      setOtp("");
      await requestOtp(email);
    } catch (e) {
      setError(e.message);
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
            <Text style={styles.title}>Enter OTP</Text>
            <Text style={styles.sub}>
              We have sent OTP on your entered email ID
            </Text>

            <OtpBoxes
              value={otp}
              onChange={(v) => {
                setOtp(v);
                if (error) setError("");
              }}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            {loading ? (
              <ActivityIndicator color={colors.pink} style={styles.loader} />
            ) : (
              <Pressable onPress={onSubmit} style={styles.submitWrap}>
                <LinearGradient
                  colors={colors.buttonGradient}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.submitBtn}
                >
                  <Text style={styles.submitText}>Submit</Text>
                </LinearGradient>
              </Pressable>
            )}

            <Pressable onPress={onResend} disabled={loading}>
              <Text style={styles.resend}>Resend OTP</Text>
            </Pressable>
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
    paddingHorizontal: 32,
    paddingTop: 72,
    alignItems: "center",
  },
  title: {
    fontSize: 40,
    fontWeight: "700",
    color: colors.white,
    textAlign: "center",
    marginBottom: 16,
  },
  sub: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.white,
    textAlign: "center",
    paddingHorizontal: 8,
    opacity: 0.92,
  },
  error: {
    color: "#f87171",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 12,
    marginTop: -40,
  },
  loader: {
    marginTop: 8,
    marginBottom: 28,
  },
  submitWrap: {
    width: "100%",
    borderRadius: 999,
    overflow: "hidden",
    marginBottom: 28,
  },
  submitBtn: {
    paddingVertical: 16,
    alignItems: "center",
    borderRadius: 999,
  },
  submitText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "500",
  },
  resend: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "400",
    textDecorationLine: "underline",
    textAlign: "center",
  },
});
