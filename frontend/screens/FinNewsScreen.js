import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
  StyleSheet,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SvgXml } from "react-native-svg";
import tw from "twrnc";

import NewsCard from "../components/NewsCard";
import DotPattern from "../components/DotPattern";
import { getNews } from "../services/api";
import { effectiveBottomInset, GAP_ABOVE_SYSTEM_NAV } from "../constants/layout";

/** Space for floating segmented tab bar */
const TAB_BAR_CLEARANCE = 100;

/**
 * Vertical gradient: pink top → black; bottom ~60% of screen is solid black.
 * Fade uses top 40%; from 40%→100% stays #000000 (see locations).
 * −1deg tilt via start/end.
 */
const BLACK_FRACTION = 0.6;
const FADE_END = 1 - BLACK_FRACTION; /* 0.4 — black holds from here to bottom */

const FIN_GRADIENT_TILT_DEG = -1;

function verticalGradientEndPoints(tiltDeg) {
  const rad = (tiltDeg * Math.PI) / 180;
  const bx = Math.sin(rad) * 0.5;
  return {
    start: { x: 0.5 + bx, y: 0 },
    end: { x: 0.5 - bx, y: 1 },
  };
}

const finGradientEnds = verticalGradientEndPoints(FIN_GRADIENT_TILT_DEG);
const PROFILE_ICON_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clip-path="url(#clip0_1180_3737)">
<mask id="mask0_1180_3737" style="mask-type:luminance" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
<path d="M24 0H0V24H24V0Z" fill="white"/>
</mask>
<g mask="url(#mask0_1180_3737)">
<path d="M15 2H9C4 2 2 4 2 9V15C2 18.78 3.14 20.85 5.86 21.62C6.08 19.02 8.75 16.97 12 16.97C15.25 16.97 17.92 19.02 18.14 21.62C20.86 20.85 22 18.78 22 15V9C22 4 20 2 15 2ZM12 14.17C10.02 14.17 8.42 12.56 8.42 10.58C8.42 8.60002 10.02 7 12 7C13.98 7 15.58 8.60002 15.58 10.58C15.58 12.56 13.98 14.17 12 14.17Z" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</g>
</g>
<defs>
<clipPath id="clip0_1180_3737">
<rect width="24" height="24" fill="white"/>
</clipPath>
</defs>
</svg>`;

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

export default function FinNewsScreen() {
  const insets = useSafeAreaInsets();
  const bottomSystemGap = effectiveBottomInset(insets.bottom) + GAP_ABOVE_SYSTEM_NAV;
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { width: winWidth } = useWindowDimensions();
  const [backdrop, setBackdrop] = useState({ width: winWidth, height: 812 });

  const loadNews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getNews();
      setNews(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Unable to load news right now.");
      setNews([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const onBackdropLayout = useCallback(({ nativeEvent: { layout } }) => {
    setBackdrop({
      width: Math.ceil(layout.width),
      height: Math.ceil(layout.height),
    });
  }, []);

  return (
    <View style={styles.root} onLayout={onBackdropLayout}>
      <StatusBar style="dark" translucent />

      <LinearGradient
        pointerEvents="none"
        colors={["#FFD7ED", "#000000", "#000000"]}
        locations={[0, FADE_END, 1]}
        start={finGradientEnds.start}
        end={finGradientEnds.end}
        style={absoluteFillAboveNav(bottomSystemGap)}
      />

      <View pointerEvents="none" style={absoluteFillAboveNav(bottomSystemGap)}>
        <DotPattern
          width={backdrop.width}
          height={backdrop.height}
          spacing={13}
          dotSize={2}
          color="#d4c4cf"
          opacity={0.14}
        />
      </View>

      <SafeAreaView
        style={[tw`flex-1 bg-transparent`, { paddingBottom: bottomSystemGap }]}
        edges={["top"]}
      >
        <View style={tw`flex-row items-center justify-between px-6 pb-4 pt-2`}>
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
              accessibilityLabel="Refresh news"
              onPress={loadNews}
              disabled={loading}
              style={({ pressed }) => [tw`mr-4`, pressed && tw`opacity-60`]}
            >
              <Ionicons name="refresh" size={22} color="#e8e0ea" />
            </Pressable>
            <Text style={tw`text-2xl`} accessibilityLabel="India region">
              🇮🇳
            </Text>
          </View>
        </View>

        {error ? (
          <Text style={tw`px-6 pb-2 text-center text-sm text-red-300`}>{error}</Text>
        ) : null}

        {loading && news.length === 0 ? (
          <View style={tw`flex-1 items-center justify-center`}>
            <ActivityIndicator size="large" color="#e8dff5" />
          </View>
        ) : news.length === 0 ? (
          <View style={tw`flex-1 items-center justify-center px-8`}>
            <Text style={tw`text-center text-white/60`}>
              No news yet. Tap refresh or sync your backend.
            </Text>
            <Pressable onPress={loadNews} style={tw`mt-4 rounded-full bg-[#e0d7ff] px-6 py-3`}>
              <Text style={tw`font-semibold text-[#1a1128]`}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={news}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => String(item._id)}
            renderItem={({ item }) => (
              <View style={{ width: winWidth }}>
                <NewsCard item={item} />
              </View>
            )}
            getItemLayout={(_, i) => ({
              length: winWidth,
              offset: winWidth * i,
              index: i,
            })}
            style={tw`flex-1`}
            contentContainerStyle={{ paddingBottom: TAB_BAR_CLEARANCE }}
          />
        )}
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
});
