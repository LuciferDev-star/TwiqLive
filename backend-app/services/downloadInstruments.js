const https = require("https");
const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");

const outPath = path.join(__dirname, "instruments.json");

console.log("📥 Downloading Dhan instrument master...");

https.get("https://images.dhan.co/api-data/api-scrip-master.csv", (res) => {
  let raw = "";
  res.on("data", (chunk) => (raw += chunk));
  res.on("end", () => {
    const records = parse(raw, { columns: true, skip_empty_lines: true });

    const filtered = records
      .filter(
        (r) =>
          r.SEM_EXM_EXCH_ID === "NSE" &&
          r.SEM_SEGMENT === "E" &&
          r.SEM_INSTRUMENT_NAME === "EQUITY" &&
          r.SEM_SERIES === "EQ"
      )
      .map((r) => ({
        securityId: r.SEM_SMST_SECURITY_ID,
        symbol: r.SEM_TRADING_SYMBOL,
        name: r.SEM_CUSTOM_SYMBOL || r.SEM_TRADING_SYMBOL,
        exchange: r.SEM_EXM_EXCH_ID,
        segment: r.SEM_SEGMENT,
      }));

    fs.writeFileSync(outPath, JSON.stringify(filtered, null, 2));

    console.log(`✅ Done! Total instruments saved: ${filtered.length}`);
    console.log(`📁 Saved to: ${outPath}`);
    console.log("\nSample:");
    console.log(filtered.slice(0, 5));
  });
});
