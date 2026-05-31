import React from "react";
import { View, Text, StyleSheet } from "react-native";
import FnoDarkCard from "./FnoDarkCard";
import FnoCardHeader from "./FnoCardHeader";
import FnoMetricGrid from "./FnoMetricGrid";
import { fnoMock } from "../../data/fnoMockData";

export default function FnoOptionInsightsView() {
  return (
    <FnoDarkCard>
      <FnoCardHeader badge={`PCR : ${fnoMock.pcr} (${fnoMock.pcrSentiment})`} />

      <FnoMetricGrid
        items={[
          { label: "Nifty Spot", value: String(fnoMock.spot) },
          { label: "Nifty Futures", value: String(fnoMock.niftyFutures) },
          { label: "OI Support", value: String(fnoMock.oiSupport) },
          { label: "OI Resistance", value: String(fnoMock.oiResistance) },
          { label: "Max Pain", value: String(fnoMock.maxPain) },
          {
            label: "India Vix",
            value: String(fnoMock.indiaVix),
            change: fnoMock.indiaVixChange,
            changePositive: false,
          },
          {
            label: "ATM IV",
            value: String(fnoMock.atmIv),
            change: fnoMock.atmIvChange,
            changePositive: false,
          },
        ]}
      />

      <View style={styles.block}>
        {fnoMock.optionInsights.map((line, i) => (
          <Text key={i} style={[styles.line, i > 0 && styles.lineGap]}>
            {line}
          </Text>
        ))}
      </View>
    </FnoDarkCard>
  );
}

const styles = StyleSheet.create({
  block: {
    marginTop: 18,
  },
  line: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    lineHeight: 22,
    fontStyle: "italic",
  },
  lineGap: {
    marginTop: 10,
  },
});
