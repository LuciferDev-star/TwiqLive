import React, { useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { systemBottomGap } from "../constants/layout";
import { StatusBar } from "expo-status-bar";
import OnboardingBackdrop from "../components/onboarding/OnboardingBackdrop";
import OnboardingNav from "../components/onboarding/OnboardingNav";
import { ONBOARDING_SLIDES } from "../constants/onboardingSlides";
import { colors } from "../constants/authTheme";
import { setOnboardingDone } from "../utils/storage";

function SlideTitle({ slide }) {
  if (slide.titleParts) {
    return (
      <Text style={styles.title}>
        {slide.titleParts.map((part, i) => (
          <Text
            key={i}
            style={part.strike ? styles.titleStrike : styles.titlePlain}
          >
            {part.text}
          </Text>
        ))}
      </Text>
    );
  }

  return <Text style={styles.title}>{slide.title}</Text>;
}

function SlideContent({ slide, width, bottomGap }) {
  return (
    <OnboardingBackdrop iconName={slide.icon} bottomGap={bottomGap}>
      <SafeAreaView style={[styles.slide, { width }]} edges={["top"]}>
        <View style={styles.textBlock}>
          <SlideTitle slide={slide} />
          <Text style={styles.subtitle}>{slide.subtitle}</Text>
        </View>
      </SafeAreaView>
    </OnboardingBackdrop>
  );
}

export default function OnboardingScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomSystemGap = systemBottomGap(insets.bottom);
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);

  const finishOnboarding = async () => {
    await setOnboardingDone();
    navigation.replace("Login");
  };

  const goNext = () => {
    if (index >= ONBOARDING_SLIDES.length - 1) {
      finishOnboarding();
      return;
    }
    const next = index + 1;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setIndex(next);
  };

  const goBack = () => {
    if (index <= 0) return;
    const prev = index - 1;
    listRef.current?.scrollToIndex({ index: prev, animated: true });
    setIndex(prev);
  };

  const slide = ONBOARDING_SLIDES[index];

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <FlatList
        ref={listRef}
        data={ONBOARDING_SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          setIndex(i);
        }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <SlideContent slide={item} width={width} bottomGap={bottomSystemGap} />
        )}
      />
      <View style={[styles.navOverlay, { bottom: bottomSystemGap }]}>
        <OnboardingNav
          showBack={index > 0}
          onBack={goBack}
          nextLabel={slide.nextLabel}
          onNext={goNext}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  slide: {
    flex: 1,
    justifyContent: "flex-start",
  },
  textBlock: {
    paddingHorizontal: 28,
    paddingTop: 72,
    maxWidth: 340,
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: "700",
    color: colors.white,
    marginBottom: 16,
  },
  titlePlain: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 34,
    lineHeight: 42,
  },
  titleStrike: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 34,
    lineHeight: 42,
    textDecorationLine: "line-through",
    textDecorationColor: "rgba(255,255,255,0.55)",
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 26,
    color: colors.muted,
    fontWeight: "400",
  },
  navOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
  },
});
