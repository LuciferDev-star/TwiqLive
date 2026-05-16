import React from "react";
import { View, Pressable, Text, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";

import { effectiveBottomInset, GAP_ABOVE_SYSTEM_NAV } from "../constants/layout";

const LABELS = {
  "Fin News": "Fin News",
  "F&O": "F&O",
  Sectors: "Stocks",
};

const BAR_WIDTH = 237;
const TRACK_INNER_H = 56;

const colors = {
  /** Dark glass tint over blur */
  glassTint: "rgba(14, 17, 28, 0.2)",
  border: "rgba(255,255,255,0.2)",
  innerStroke: "rgba(255,255,255,0.06)",
  segmentActiveBg: "#e1bee7",
  segmentActiveText: "#2a1b4e",
  segmentInactiveText: "#a39eb0",
};

export default function MainTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.screenWrap,
        {
          bottom:
            effectiveBottomInset(insets.bottom) + GAP_ABOVE_SYSTEM_NAV,
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.trackShell}>
        <BlurView
          intensity={Platform.OS === "ios" ? 55 : 42}
          tint="dark"
          experimentalBlurMethod={
            Platform.OS === "android" ? "dimezisBlurView" : undefined
          }
          style={StyleSheet.absoluteFill}
        />

        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.darkVeil]} />

        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.innerStroke]} />

        <View style={styles.trackInner}>
          <View style={styles.segmentTrack}>
            {state.routes.map((route, index) => {
              const isFocused = state.index === index;
              const { options } = descriptors[route.key];
              const label = LABELS[route.name] ?? options.title ?? route.name;

              const onPress = () => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              };

              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="button"
                  accessibilityState={isFocused ? { selected: true } : {}}
                  onPress={onPress}
                  style={styles.segmentPress}
                >
                  <View
                    style={[styles.segmentInner, isFocused && styles.segmentInnerActive]}
                  >
                    <Text
                      style={[
                        styles.label,
                        isFocused ? styles.labelActive : styles.labelInactive,
                      ]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 24,
  },
  trackShell: {
    width: BAR_WIDTH,
    borderRadius: 9999,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: TRACK_INNER_H,
  },
  darkVeil: {
    backgroundColor: colors.glassTint,
  },
  innerStroke: {
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.innerStroke,
  },
  trackInner: {
    position: "relative",
    minHeight: TRACK_INNER_H,
    paddingHorizontal: 6,
    paddingVertical: 6,
    width: BAR_WIDTH,
    justifyContent: "center",
    zIndex: 2,
  },
  segmentTrack: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexGrow: 1,
  },
  segmentPress: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentInner: {
    borderRadius: 9999,
    overflow: "hidden",
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentInnerActive: {
    backgroundColor: colors.segmentActiveBg,
    borderRadius: 9999,
    overflow: "hidden",
  },
  label: {
    fontSize: 12,
    letterSpacing: 0.15,
    textAlign: "center",
  },
  labelActive: {
    color: colors.segmentActiveText,
    fontWeight: "700",
  },
  labelInactive: {
    color: colors.segmentInactiveText,
    fontWeight: "500",
  },
});
