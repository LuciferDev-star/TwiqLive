import React, { useCallback, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";

import DotPattern from "../components/DotPattern";
import FnoSubNav from "../components/fno/FnoSubNav";
import FnoLiveOiView from "../components/fno/FnoLiveOiView";
import FnoOptionInsightsView from "../components/fno/FnoOptionInsightsView";
import FnoFutureVsSpotView from "../components/fno/FnoFutureVsSpotView";
import FnoFiiDiiView from "../components/fno/FnoFiiDiiView";
import { FNO_DEFAULT_TAB } from "../constants/fnoTabs";
import { fnoTitleFont } from "../constants/fnoTheme";
import { fnoMock } from "../data/fnoMockData";
import { effectiveBottomInset, GAP_ABOVE_SYSTEM_NAV } from "../constants/layout";

const TAB_BAR_CLEARANCE = 100;
const BLACK_FRACTION = 0.62;
const FADE_END = 1 - BLACK_FRACTION;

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

function FnoTabPanel({ tabId }) {
  switch (tabId) {
    case "liveOi":
      return <FnoLiveOiView />;
    case "optionInsights":
      return <FnoOptionInsightsView />;
    case "futureVsSpot":
      return <FnoFutureVsSpotView />;
    case "fiiDii":
      return <FnoFiiDiiView />;
    default:
      return <FnoLiveOiView />;
  }
}

export default function FNOScreen() {
  const insets = useSafeAreaInsets();
  const bottomSystemGap =
    effectiveBottomInset(insets.bottom) + GAP_ABOVE_SYSTEM_NAV;
  const { width: winWidth } = useWindowDimensions();
  const [backdrop, setBackdrop] = useState({ width: winWidth, height: 812 });
  const [activeTab, setActiveTab] = useState(FNO_DEFAULT_TAB);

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
        style={[styles.safe, { paddingBottom: bottomSystemGap }]}
        edges={["top"]}
      >
        <Text
          style={[
            fnoTitleFont,
            styles.title,
            Platform.OS === "android" && { fontFamily: "serif" },
          ]}
        >
          {fnoMock.symbol}
        </Text>

        <FnoSubNav activeId={activeTab} onChange={setActiveTab} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: TAB_BAR_CLEARANCE + 24,
          }}
        >
          <FnoTabPanel tabId={activeTab} />
        </ScrollView>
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
  safe: {
    flex: 1,
    backgroundColor: "transparent",
  },
  title: {
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 12,
    alignSelf: "stretch",
  },
});
