import React, { useRef } from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { colors } from "../../constants/authTheme";
import { getOtpLength } from "../../services/auth";

export default function OtpBoxes({ value, onChange }) {
  const length = getOtpLength();
  const refs = useRef([]);

  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const setDigit = (index, text) => {
    const clean = text.replace(/\D/g, "").slice(-1);
    const next = digits.map((d, i) => (i === index ? clean : d)).join("");
    onChange(next);
    if (clean && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const onKeyPress = (index, key) => {
    if (key === "Backspace" && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.row}>
      {digits.map((digit, i) => (
        <TextInput
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          style={styles.box}
          value={digit}
          onChangeText={(t) => setDigit(i, t)}
          onKeyPress={({ nativeEvent }) => onKeyPress(i, nativeEvent.key)}
          keyboardType="number-pad"
          maxLength={1}
          selectTextOnFocus
          caretHidden
          autoFocus={i === 0}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 18,
    width: "100%",
    marginTop: 56,
    marginBottom: 56,
  },
  box: {
    width: 40,
    color: colors.white,
    fontSize: 26,
    fontWeight: "600",
    textAlign: "center",
    borderBottomWidth: 2,
    borderBottomColor: colors.white,
    paddingBottom: 10,
    paddingTop: 4,
  },
});
