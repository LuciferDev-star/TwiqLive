import React from "react";
import FnoDarkCard from "./FnoDarkCard";
import FnoCardHeader from "./FnoCardHeader";
import FnoMetricGrid from "./FnoMetricGrid";
import { fnoMock } from "../../data/fnoMockData";

export default function FnoFutureVsSpotView() {
  return (
    <FnoDarkCard>
      <FnoCardHeader badge={`PCR : ${fnoMock.pcr} (${fnoMock.pcrSentiment})`} />

      <FnoMetricGrid
        columns={3}
        items={[
          { label: "OI Support", value: String(fnoMock.oiSupport) },
          { label: "OI Resistance", value: String(fnoMock.oiResistance) },
          {
            label: "IV",
            value: String(fnoMock.indiaVix),
            change: fnoMock.indiaVixChange,
            changePositive: false,
          },
        ]}
      />
    </FnoDarkCard>
  );
}
