import React, { useMemo, useRef, useState } from "react";
import { View, Text, Pressable, Image, ScrollView, StyleSheet, Animated, Easing } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import tw from "twrnc";

/** Fixed card dimensions (design spec) — locked with min/max so parents cannot resize */
export const NEWS_CARD_WIDTH = 304;
export const NEWS_CARD_HEIGHT = 577;

const IMAGE_HEIGHT = 228;
const TEXT_AREA_HEIGHT = NEWS_CARD_HEIGHT - IMAGE_HEIGHT;

const fixedCardShell = StyleSheet.create({
  box: {
    width: NEWS_CARD_WIDTH,
    height: NEWS_CARD_HEIGHT,
    minWidth: NEWS_CARD_WIDTH,
    maxWidth: NEWS_CARD_WIDTH,
    minHeight: NEWS_CARD_HEIGHT,
    maxHeight: NEWS_CARD_HEIGHT,
    flexShrink: 0,
    flexGrow: 0,
  },
});

export default function NewsCard({ item }) {
  const [showInsights, setShowInsights] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const formatDateLabel = (value) => {
    if (!value) return "Date: —";
    return value.startsWith("Date:") ? value : `Date: ${value}`;
  };

  const imageUri = item.imageUrl || item.image_url;
  const backendInsights = Array.isArray(item.insights)
    ? item.insights.filter((line) => typeof line === "string" && line.trim())
    : [];

  const fallbackInsights = useMemo(
    () => [
      `Sentiment: ${item.sentiment || "Neutral"}`,
      `Source check: ${item.source ? "Published by " + item.source : "Source unknown"}`,
      "Use this as context only, not financial advice.",
    ],
    [item.sentiment, item.source]
  );
  const insightsToRender = backendInsights.length ? backendInsights : fallbackInsights;

  const frontRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });
  const backRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["180deg", "360deg"],
  });

  const flipCard = () => {
    const nextShowInsights = !showInsights;
    setShowInsights(nextShowInsights);
    Animated.timing(rotateAnim, {
      toValue: nextShowInsights ? 1 : 0,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={tw`flex-1 items-center justify-center self-stretch`}>
      <View style={[tw`relative z-10 items-center`, { flexShrink: 0 }]}>
        <View
          pointerEvents="none"
          style={[
            tw`absolute rounded-full bg-fuchsia-500/20`,
            {
              width: 260,
              height: 260,
              top: -24,
            },
          ]}
        />

        <View style={[tw`relative`, { flexShrink: 0 }]}>
          <View style={[tw`rounded-[2rem]`, fixedCardShell.box]}>
            <Animated.View
              style={[
                styles.flipFace,
                tw`overflow-hidden rounded-[2rem] bg-[#f5f3ff]`,
                { transform: [{ perspective: 1200 }, { rotateY: frontRotate }] },
              ]}
            >
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  style={{ width: NEWS_CARD_WIDTH, height: IMAGE_HEIGHT }}
                  resizeMode="cover"
                />
              ) : (
                <View style={[tw`bg-[#e8dff5]`, { width: NEWS_CARD_WIDTH, height: IMAGE_HEIGHT }]} />
              )}

              <ScrollView
                style={{
                  width: NEWS_CARD_WIDTH,
                  height: TEXT_AREA_HEIGHT,
                  flexShrink: 0,
                }}
                contentContainerStyle={tw`px-4 pb-3 pt-3`}
                showsVerticalScrollIndicator={false}
              >
                <Text style={tw`mb-2 text-lg font-bold leading-6 text-slate-900`}>
                  {item.title}
                </Text>

                <Text style={tw`mb-4 text-sm leading-[20px] text-slate-800`}>
                  {item.description || item.summary || ""}
                </Text>

                <View style={tw`flex-row items-center justify-between pb-2`}>
                  <Text style={[tw`text-[11px] text-slate-500`, { maxWidth: 140 }]} numberOfLines={1}>
                    Source: {item.source || "N/A"}
                  </Text>
                  <Text style={[tw`text-[11px] text-slate-500`, { maxWidth: 130 }]} numberOfLines={1}>
                    {formatDateLabel(item.publishedDate)}
                  </Text>
                </View>
              </ScrollView>
            </Animated.View>

            <Animated.View
              style={[
                styles.flipFace,
                styles.proCardFace,
                tw`overflow-hidden rounded-[2rem]`,
                { transform: [{ perspective: 1200 }, { rotateY: backRotate }] },
              ]}
            >
              <LinearGradient
                colors={["#6E0050", "#670049", "#620046"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={tw`px-5 pb-5 pt-6`}>
                <View style={tw`mb-4 flex-row items-center`}>
                  <Ionicons name="sparkles" size={18} color="#D4A8B8" style={tw`mr-2`} />
                  <Text style={tw`text-3xl font-bold text-[#E5C4CC]`}>Pro Insights</Text>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={tw`pb-2`}>
                  {insightsToRender.map((insight, index) => (
                    <View key={`${item._id || item.title}-insight-${index}`} style={tw`mb-3 flex-row pr-1`}>
                      <Text style={tw`mr-2 text-base leading-5 text-[#D39AAE]`}>•</Text>
                      <Text style={tw`flex-1 text-sm leading-5 text-[#F0D9E2]`}>{insight}</Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </Animated.View>
          </View>

          <View
            style={[
              tw`absolute -bottom-5 left-0 right-0 items-center`,
              { width: NEWS_CARD_WIDTH },
            ]}
          >
            <Pressable
              onPress={flipCard}
              style={({ pressed }) => [pressed && tw`opacity-90`]}
              android_ripple={{ color: "rgba(255,255,255,0.2)" }}
            >
              <LinearGradient
                colors={["#d81b60", "#880e4f"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={tw`flex-row items-center rounded-full px-8 py-3 shadow-lg`}
              >
                <Ionicons name="sparkles" size={18} color="#fff" style={tw`mr-2`} />
                <Text style={tw`text-sm font-semibold text-white`}>
                  {showInsights ? "Show News" : "AI Insights"}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flipFace: {
    ...StyleSheet.absoluteFillObject,
    width: NEWS_CARD_WIDTH,
    height: NEWS_CARD_HEIGHT,
    backfaceVisibility: "hidden",
  },
  proCardFace: {
    backgroundColor: "#670049",
    borderWidth: 6,
    borderColor: "#B76996",
  },
});
