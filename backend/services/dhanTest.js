const path = require("path");
const WebSocket = require("ws");
const dotenv = require("dotenv");
const { parseDhanBinary } = require("./dhanParser");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

console.log("🔌 Connecting to Dhan WebSocket...");
console.log("Token:", process.env.DHAN_ACCESS_TOKEN ? "✅ Found" : "❌ Missing");

const token = process.env.DHAN_ACCESS_TOKEN;
const clientId = process.env.DHAN_CLIENT_ID;

if (!token || !clientId) {
  console.error("Set DHAN_ACCESS_TOKEN and DHAN_CLIENT_ID in backend/.env");
  process.exit(1);
}

const wsUrl = new URL("wss://api-feed.dhan.co");
wsUrl.searchParams.set("version", "2");
wsUrl.searchParams.set("token", token);
wsUrl.searchParams.set("clientId", clientId);
wsUrl.searchParams.set("authType", "2");

console.log("Client ID:", clientId);

const ws = new WebSocket(wsUrl.toString());

ws.on("open", () => {
  console.log("✅ Connected to Dhan!\n");

  // Send subscription — adjust instruments as needed
  const msg = {
    RequestCode: 15,
    InstrumentCount: 1,
    InstrumentList: [
      {
        ExchangeSegment: "NSE_EQ",
        SecurityId: "1333", // HDFC Bank
      },
    ],
  };

  console.log("📤 Sending subscription:", JSON.stringify(msg, null, 2));
  ws.send(JSON.stringify(msg));
});

ws.on("message", (data) => {
  try {
    const parsed = JSON.parse(data);
    console.log("\n📥 JSON:", JSON.stringify(parsed, null, 2));
  } catch (e) {
    const decoded = parseDhanBinary(data);
    console.log("\n📥 Decoded binary:");
    console.log(JSON.stringify(decoded, null, 2));
  }
});

ws.on("error", (err) => {
  console.error("❌ Error:", err.message);
});

ws.on("close", (code, reason) => {
  console.warn("⚠️ Connection closed");
  console.log("Code:", code);
  console.log("Reason:", reason.toString());
});

// Keep alive — ping every 30s
setInterval(() => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.ping();
    console.log("🏓 Ping sent");
  }
}, 30000);
