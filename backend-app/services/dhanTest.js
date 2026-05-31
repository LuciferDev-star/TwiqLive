const path = require("path");
const WebSocket = require("ws");
const dotenv = require("dotenv");
const { parseDhanBinary } = require("./dhanParser");
const { initDhanAuth, getDhanCredentials } = require("./dhanAuth");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

async function main() {
  console.log("🔌 Dhan WebSocket test...");
  await initDhanAuth();

  const { accessToken, clientId } = await getDhanCredentials();
  console.log("Client ID:", clientId);
  console.log("Token:", accessToken ? "✅ loaded" : "❌ missing");

  const wsUrl = new URL("wss://api-feed.dhan.co");
  wsUrl.searchParams.set("version", "2");
  wsUrl.searchParams.set("token", accessToken);
  wsUrl.searchParams.set("clientId", clientId);
  wsUrl.searchParams.set("authType", "2");

  const ws = new WebSocket(wsUrl.toString());

  ws.on("open", () => {
    console.log("✅ Connected to Dhan!\n");
    ws.send(
      JSON.stringify({
        RequestCode: 15,
        InstrumentCount: 1,
        InstrumentList: [{ ExchangeSegment: "NSE_EQ", SecurityId: "1333" }],
      })
    );
  });

  ws.on("message", (data) => {
    try {
      const parsed = JSON.parse(data);
      console.log("\n📥 JSON:", JSON.stringify(parsed, null, 2));
    } catch {
      console.log("\n📥 Decoded:", JSON.stringify(parseDhanBinary(data), null, 2));
    }
  });

  ws.on("error", (err) => console.error("❌ Error:", err.message));
  ws.on("close", (code, reason) => {
    console.warn("⚠️ Closed", code, reason?.toString());
  });
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
