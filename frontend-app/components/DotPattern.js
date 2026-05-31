import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";

/** Upper bound so very large screens stay performant */
const HARD_CAP = 3200;

/**
 * Fine grid of dots over a gradient (pin-prick texture).
 * By default fills the full width × height up to HARD_CAP dots.
 */
export default function DotPattern({
  width,
  height,
  spacing = 14,
  dotSize = 2,
  color = "#ffffff",
  opacity = 0.11,
  /** Omit or pass a high number; default fills full area up to HARD_CAP dots */
  maxDots,
}) {
  const dots = useMemo(() => {
    if (width <= 0 || height <= 0) return [];
    const cols = Math.ceil(width / spacing);
    const rows = Math.ceil(height / spacing);
    const totalSlots = rows * cols;
    const limit =
      typeof maxDots === "number"
        ? Math.min(maxDots, totalSlots)
        : Math.min(totalSlots, HARD_CAP);
    const items = [];
    let n = 0;
    for (let row = 0; row < rows && n < limit; row += 1) {
      for (let col = 0; col < cols && n < limit; col += 1) {
        items.push(
          <View
            key={`${row}-${col}`}
            style={[
              styles.dot,
              {
                left: col * spacing,
                top: row * spacing,
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                backgroundColor: color,
                opacity,
              },
            ]}
          />
        );
        n += 1;
      }
    }
    return items;
  }, [width, height, spacing, dotSize, color, opacity, maxDots]);

  return (
    <View pointerEvents="none" style={[styles.wrap, { width, height }]}>
      {dots}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
  },
  dot: {
    position: "absolute",
  },
});
