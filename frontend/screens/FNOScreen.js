import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SvgXml } from "react-native-svg";
import tw from "twrnc";

import DotPattern from "../components/DotPattern";
import FnoInsightCard from "../components/FnoInsightCard";
import { effectiveBottomInset, GAP_ABOVE_SYSTEM_NAV } from "../constants/layout";
import { API_BASE } from "../services/api";
import { loadFnoInsights } from "../services/fnoInsights";

const TAB_BAR_CLEARANCE = 100;
const BLACK_FRACTION = 0.62;
const FADE_END = 1 - BLACK_FRACTION;

/** Figma-style card frame (density-independent px). */
const FNO_CARD_WIDTH = 239;
const FNO_CARD_HEIGHT = 339;

const PROFILE_ICON_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clip-path="url(#clip0_1180_3737)">
<mask id="mask0_fnoscr" style="mask-type:luminance" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
<path d="M24 0H0V24H24V0Z" fill="white"/>
</mask>
<g mask="url(#mask0_fnoscr)">
<path d="M15 2H9C4 2 2 4 2 9V15C2 18.78 3.14 20.85 5.86 21.62C6.08 19.02 8.75 16.97 12 16.97C15.25 16.97 17.92 19.02 18.14 21.62C20.86 20.85 22 18.78 22 15V9C22 4 20 2 15 2ZM12 14.17C10.02 14.17 8.42 12.56 8.42 10.58C8.42 8.60002 10.02 7 12 7C13.98 7 15.58 8.60002 15.58 10.58C15.58 12.56 13.98 14.17 12 14.17Z" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</g>
</g>
<defs>
<clipPath id="clip0_1180_3737">
<rect width="24" height="24" fill="white"/>
</clipPath>
</defs>
</svg>`;

function gradientEnds(tiltDeg) {
  const rad = (tiltDeg * Math.PI) / 180;
  const bx = Math.sin(rad) * 0.5;
  return {
    start: { x: 0.5 + bx, y: 0 },
    end: { x: 0.5 - bx, y: 1 },
  };
}

const fnoGradientEnds = gradientEnds(-1);

function absoluteFillAboveNav(bottomReserve) {
  return {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: bottomReserve,
    overflow: "hidden",
  };
}

export default function FNOScreen() {
  const insets = useSafeAreaInsets();
  const bottomSystemGap = effectiveBottomInset(insets.bottom) + GAP_ABOVE_SYSTEM_NAV;
  const { width: winWidth } = useWindowDimensions();
  const [backdrop, setBackdrop] = useState({ width: winWidth, height: 812 });

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const CARD_GAP = 16;
  const carouselPad = useMemo(
    () => Math.max(Math.round((winWidth - FNO_CARD_WIDTH) / 2), 14),
    [winWidth]
  );

  const snapOffsets = useMemo(() => {
    const cards = payload?.cards ?? [];
    if (cards.length <= 1) return [0];
    return cards.map((_, i) => i * (FNO_CARD_WIDTH + CARD_GAP));
  }, [payload]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await loadFnoInsights();
      setPayload(data);
    } catch (err) {
      setPayload(null);
      setError(
        err?.message?.includes("Network")
          ? `Cannot reach backend at ${API_BASE}. Use your PC LAN IP in services/api.js`
          : err?.message || "Failed to load F&O insights"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onBackdropLayout = useCallback(({ nativeEvent: { layout } }) => {
    setBackdrop({
      width: Math.ceil(layout.width),
      height: Math.ceil(layout.height),
    });
  }, []);

  return (
    <View style={styles.root} onLayout={onBackdropLayout}>
      <StatusBar style="light" translucent />

      <LinearGradient
        pointerEvents="none"
        colors={["#5e193e", "#1a0814", "#000000", "#000000"]}
        locations={[0, 0.18, FADE_END, 1]}
        start={fnoGradientEnds.start}
        end={fnoGradientEnds.end}
        style={absoluteFillAboveNav(bottomSystemGap)}
      />

      <View pointerEvents="none" style={absoluteFillAboveNav(bottomSystemGap)}>
        <DotPattern
          width={backdrop.width}
          height={backdrop.height}
          spacing={13}
          dotSize={2}
          color="#c4b4c0"
          opacity={0.08}
        />
      </View>

      <SafeAreaView
        style={[tw`flex-1 bg-transparent`, { paddingBottom: bottomSystemGap }]}
        edges={["top"]}
      >
        <View style={tw`flex-row items-center justify-between px-6 pb-2 pt-2`}>
          <Pressable
            accessibilityLabel="Profile"
            style={({ pressed }) => [
              tw`h-11 w-11 items-center justify-center rounded-xl`,
              pressed && tw`opacity-70`,
            ]}
          >
            <SvgXml xml={PROFILE_ICON_SVG} width={24} height={24} />
          </Pressable>

          <View style={tw`flex-row items-center`}>
            <Pressable
              accessibilityLabel="Refresh insights"
              onPress={load}
              disabled={loading}
              style={({ pressed }) => [tw`mr-4`, pressed && tw`opacity-60`]}
            >
              <Ionicons name="refresh" size={22} color="#f5e9f8" />
            </Pressable>
            <Text style={tw`text-2xl`} accessibilityLabel="India region">
              🇮🇳
            </Text>
          </View>
        </View>

        {error ? (
          <Text style={tw`px-6 pb-2 text-center text-sm text-red-300`}>{error}</Text>
        ) : null}

        {!payload && loading ? (
          <View style={tw`flex-1 items-center justify-center`}>
            <ActivityIndicator size="large" color="#e8dff5" />
          </View>
        ) : payload ? (
          <ScrollView
            style={tw`flex-1`}
            contentContainerStyle={[
              { paddingBottom: TAB_BAR_CLEARANCE + 24 },
              tw`grow`,
            ]}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={loading} onRefresh={load} tintColor="#e8dff5" />
            }
          >
            <Text style={styles.insightsWordmark}>insights</Text>
            <Text style={styles.insightMeta}>
              {payload.insightDateLabel ?? payload.dateLabel ?? ""}
            </Text>

            <Text style={styles.summary}>{payload.summary}</Text>

            <ScrollView
              horizontal
              snapToOffsets={snapOffsets.length > 1 ? snapOffsets : undefined}
              snapToAlignment="start"
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              nestedScrollEnabled
              contentContainerStyle={{
                paddingLeft: carouselPad,
                paddingRight: carouselPad,
              }}
              style={tw`grow`}
              accessibilityRole="adjustable"
            >
              {(payload.cards || []).map((card, idx) => (
                <View
                  key={card.id || String(idx)}
                  style={{
                    width: FNO_CARD_WIDTH,
                    marginRight: idx === (payload.cards?.length ?? 1) - 1 ? 0 : CARD_GAP,
                  }}
                >
                  <FnoInsightCard
                    card={card}
                    style={{ width: FNO_CARD_WIDTH, height: FNO_CARD_HEIGHT }}
                  />
                </View>
              ))}
            </ScrollView>
          </ScrollView>
        ) : !loading ? (
          <View style={tw`flex-1 items-center justify-center px-8`}>
            <Text style={tw`mb-6 text-center text-white/65`}>
              {error || "No F&O insight data loaded."}
            </Text>
            <Pressable onPress={load} style={tw`rounded-full bg-[#e0d7ff] px-6 py-3`}>
              <Text style={tw`font-semibold text-[#1a1128]`}>Retry</Text>
            </Pressable>
          </View>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000000",
    overflow: "hidden",
  },
  insightsWordmark: {
    paddingHorizontal: 24,
    marginTop: 4,
    color: "#ffffff",
    fontSize: 52,
    lineHeight: 56,
    fontWeight: "400",
    letterSpacing: -1,
    textTransform: "lowercase",
    fontFamily: Platform.select({
      ios: "Georgia",
      android: "serif",
      default: "Georgia",
    }),
  },
  insightMeta: {
    paddingHorizontal: 26,
    marginTop: 4,
    marginBottom: 18,
    color: "rgba(255,255,255,0.88)",
    fontSize: 15,
    fontWeight: "500",
  },
  summary: {
    paddingHorizontal: 24,
    marginBottom: 22,
    color: "rgba(255,255,255,0.92)",
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400",
  },
});
