import React, { useCallback, useState } from "react";
import { View, StyleSheet, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import DotPattern from "../DotPattern";
import { colors, gradientTop } from "../../constants/authTheme";
import { systemBottomGap } from "../../constants/layout";

export default function OnboardingBackdrop({ iconName, children, bottomGap }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomReserve = bottomGap ?? systemBottomGap(insets.bottom);
  const [layout, setLayout] = useState({ width, height: height || 812 });

  const onLayout = useCallback(({ nativeEvent: { layout: l } }) => {
    setLayout({ width: Math.ceil(l.width), height: Math.ceil(l.height) });
  }, []);

  const contentHeight = Math.max(layout.height - bottomReserve, 0);

  return (
    <View style={styles.root} onLayout={onLayout}>
      <View
        pointerEvents="none"
        style={[styles.aboveNav, { bottom: bottomReserve }]}
      >
        <LinearGradient
          colors={gradientTop.colors}
          locations={gradientTop.locations}
          style={StyleSheet.absoluteFill}
        />
        <DotPattern
          width={layout.width}
          height={contentHeight}
          spacing={13}
          dotSize={2}
          color={colors.dot}
          opacity={1}
        />
        {iconName ? (
          <View style={[styles.iconWrap, { bottom: contentHeight * 0.12 }]}>
            <Ionicons
              name={iconName}
              size={layout.width * 0.55}
              color="rgba(255,255,255,0.06)"
            />
          </View>
        ) : null}
      </View>

      <View style={[styles.content, { paddingBottom: bottomReserve }]}>
        {children}
      </View>

      <View
        pointerEvents="none"
        style={[styles.navBarBlock, { height: bottomReserve }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  aboveNav: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
  },
  content: {
    flex: 1,
  },
  navBarBlock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
  },
  iconWrap: {
    position: "absolute",
    right: -24,
    transform: [{ rotate: "-18deg" }],
  },
});
