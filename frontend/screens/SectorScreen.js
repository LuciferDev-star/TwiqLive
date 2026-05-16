import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { io } from "socket.io-client";
import tw from "twrnc";

import DotPattern from "../components/DotPattern";
import StockRankRow from "../components/StockRankRow";
import { effectiveBottomInset, GAP_ABOVE_SYSTEM_NAV } from "../constants/layout";
import {
  STOCK_LIST_CARD_WIDTH,
  STOCK_LIST_CARD_HEIGHT,
} from "../constants/sectorLayout";
import { API_BASE, getRankings } from "../services/api";

const TAB_BAR_CLEARANCE = 100;

const CATEGORY_TABS = [
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Loosers" },
  { id: "automotive", label: "Automotive" },
  { id: "metal", label: "Metal" },
];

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

export default function SectorScreen() {
  const insets = useSafeAreaInsets();
  const bottomSystemGap = effectiveBottomInset(insets.bottom) + GAP_ABOVE_SYSTEM_NAV;
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const [backdrop, setBackdrop] = useState({ width: winWidth, height: 812 });

  const [activeTab, setActiveTab] = useState("gainers");
  const [gainers, setGainers] = useState([]);
  const [losers, setLosers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const applyRankings = useCallback((data) => {
    if (data?.gainers) setGainers(data.gainers);
    if (data?.losers) setLosers(data.losers);
  }, []);

  const loadRankings = useCallback(async () => {
    try {
      setError("");
      const data = await getRankings();
      applyRankings(data);
    } catch {
      setError("Cannot reach backend. Check API_BASE in services/api.js");
    } finally {
      setLoading(false);
    }
  }, [applyRankings]);

  useEffect(() => {
    loadRankings();

    const socket = io(API_BASE, {
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => {
      setConnected(false);
      if (!gainers.length && !losers.length) {
        setError("Socket failed — is the backend running?");
      }
    });
    socket.on("rankings_update", applyRankings);

    return () => socket.disconnect();
  }, [loadRankings, applyRankings]);

  const displayList = useMemo(() => {
    if (activeTab === "gainers") return gainers;
    if (activeTab === "losers") return losers;
    return [];
  }, [activeTab, gainers, losers]);

  const listVariant = activeTab === "losers" ? "loser" : "gainer";

  const cardWidth = Math.min(STOCK_LIST_CARD_WIDTH, winWidth - 32);
  const reservedVertical = 200 + bottomSystemGap + TAB_BAR_CLEARANCE;
  const maxCardHeight = Math.max(
    280,
    Math.min(STOCK_LIST_CARD_HEIGHT, winHeight - reservedVertical)
  );
  const cardHeight = 556;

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
        colors={["#3a3d48", "#22242c", "#101018", "#000000"]}
        locations={[0, 0.28, 0.62, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={absoluteFillAboveNav(bottomSystemGap)}
      />

      <View pointerEvents="none" style={absoluteFillAboveNav(bottomSystemGap)}>
        <DotPattern
          width={backdrop.width}
          height={backdrop.height}
          spacing={12}
          dotSize={2}
          color="#b8bcc8"
          opacity={0.16}
        />
      </View>

      <SafeAreaView
        style={[tw`flex-1 bg-transparent`, { paddingBottom: bottomSystemGap }]}
        edges={["top"]}
      >
        <View style={styles.headerBlock}>
          <Text style={styles.title}>Realtime</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabRow}
            style={styles.tabScroll}
          >
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const isSoon = tab.id === "automotive" || tab.id === "metal";

              return (
                <Pressable
                  key={tab.id}
                  onPress={() => !isSoon && setActiveTab(tab.id)}
                  style={[styles.tabPill, isActive && styles.tabPillActive]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      isActive && styles.tabLabelActive,
                      isSoon && !isActive && styles.tabLabelSoon,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.cardWrap}>
          <View
            style={[
              styles.card,
              { width: cardWidth, height: cardHeight },
            ]}
          >
          <View style={styles.cardHeader}>
            <Text style={styles.cardHeaderLeft}>Stocks ({displayList.length})</Text>
            <Text style={styles.cardHeaderRight}>LTP (Chg%)</Text>
          </View>

          {loading && displayList.length === 0 ? (
            <View style={styles.centered}>
              <ActivityIndicator color="#64748b" />
              <Text style={styles.hint}>Loading rankings…</Text>
            </View>
          ) : displayList.length === 0 ? (
            <View style={styles.centered}>
              <Text style={styles.hint}>
                {activeTab === "automotive" || activeTab === "metal"
                  ? "Sector filter coming soon."
                  : connected
                    ? "Waiting for market ticks…"
                    : "Start backend and pull to refresh."}
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.cardList}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl refreshing={loading} onRefresh={loadRankings} />
              }
              contentContainerStyle={{ paddingBottom: 8 }}
            >
              {displayList.map((item, index) => (
                <StockRankRow
                  key={String(item.securityId ?? item.symbol)}
                  item={item}
                  variant={listVariant}
                  isLast={index === displayList.length - 1}
                />
              ))}
            </ScrollView>
          )}
          </View>
        </View>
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
  headerBlock: {
    flexShrink: 0,
    zIndex: 2,
  },
  title: {
    fontSize: 40,
    fontWeight: "700",
    color: "#ffffff",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
    fontFamily: "Georgia",
  },
  tabScroll: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: 48,
    marginBottom: 16,
  },
  cardWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    minHeight: 0,
  },
  tabRow: {
    paddingHorizontal: 20,
    gap: 10,
    alignItems: "center",
  },
  tabPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  tabPillActive: {
    backgroundColor: "#ffffff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  tabLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#8d8da6",
  },
  tabLabelActive: {
    color: "#0f172a",
    fontWeight: "700",
  },
  tabLabelSoon: {
    color: "#5c5c6e",
  },
  card: {
    flexShrink: 1,
    marginBottom: TAB_BAR_CLEARANCE,
    backgroundColor: "#eef4fb",
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    overflow: "hidden",
  },
  cardList: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(15, 23, 42, 0.1)",
  },
  cardHeaderLeft: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },
  cardHeaderRight: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  hint: {
    marginTop: 12,
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    paddingHorizontal: 16,
  },
  errorText: {
    color: "#f87171",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 8,
    paddingHorizontal: 24,
  },
});
