import { Platform } from "react-native";

/** Extra px so UI reads as visibly separate from the OS nav / gesture bar. */
export const GAP_ABOVE_SYSTEM_NAV = 12;

/**
 * Safe-area bottom is often 0 on Android while the classic nav bar is still drawn (~48dp).
 * Clamp so backgrounds and taps clear that zone when the OS under-reports inset.
 */
export function effectiveBottomInset(insetsBottom) {
  const floor = Platform.OS === "android" ? 48 : 8;
  return Math.max(insetsBottom ?? 0, floor);
}

/** Bottom padding so UI ends above the OS gesture / navigation bar. */
export function systemBottomGap(insetsBottom) {
  return effectiveBottomInset(insetsBottom) + GAP_ABOVE_SYSTEM_NAV;
}
