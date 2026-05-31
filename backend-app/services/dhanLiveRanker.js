const path = require("path");
const WebSocket = require("ws");
const dotenv = require("dotenv");
const { parseDhanBinary } = require("./dhanParser");
const { getDhanCredentials, setOnTokenRefreshed } = require("./dhanAuth");
const instruments = require("./instruments.json");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const BATCH_SIZE = 100;
const BATCH_DELAY = 2000;
const TOP_N = 50;

let ioInstance = null;
let pingInterval = null;
let activeWs = null;
let reconnectTimer = null;

const store = {};
instruments.forEach((inst) => {
  store[inst.securityId] = {
    securityId: inst.securityId,
    symbol: inst.symbol,
    name: inst.name,
    openPrice: null,
    ltp: null,
    change: null,
    changePct: null,
    updatedAt: null,
  };
});

async function buildWsUrl() {
  const { accessToken, clientId } = await getDhanCredentials();
  const url = new URL("wss://api-feed.dhan.co");
  url.searchParams.set("version", "2");
  url.searchParams.set("token", accessToken);
  url.searchParams.set("clientId", clientId);
  url.searchParams.set("authType", "2");
  return url.toString();
}

function getRankedStocks() {
  const active = Object.values(store).filter(
    (s) => s.ltp !== null && s.changePct !== null
  );

  const sorted = [...active].sort((a, b) => b.changePct - a.changePct);

  return {
    gainers: sorted.filter((s) => s.changePct > 0).slice(0, TOP_N),
    losers: sorted
      .filter((s) => s.changePct < 0)
      .slice(-TOP_N)
      .reverse(),
    updatedAt: new Date().toISOString(),
  };
}

let emitScheduled = false;

function scheduleEmit() {
  if (emitScheduled) return;
  emitScheduled = true;

  setTimeout(() => {
    if (ioInstance) {
      ioInstance.emit("rankings_update", getRankedStocks());
    }
    emitScheduled = false;
  }, 200);
}

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

function subscribeBatches(ws) {
  const batches = chunkArray(instruments, BATCH_SIZE);
  let totalSent = 0;

  batches.forEach((batch, index) => {
    setTimeout(() => {
      if (ws.readyState !== WebSocket.OPEN) return;

      ws.send(
        JSON.stringify({
          RequestCode: 15,
          InstrumentCount: batch.length,
          InstrumentList: batch.map((i) => ({
            ExchangeSegment: "NSE_EQ",
            SecurityId: i.securityId,
          })),
        })
      );

      totalSent += batch.length;
      console.log(
        `📤 Batch ${index + 1}/${batches.length} — ${totalSent}/${instruments.length} instruments subscribed`
      );
    }, index * BATCH_DELAY);
  });
}

function closeActiveSocket() {
  if (pingInterval) {
    clearInterval(pingInterval);
    pingInterval = null;
  }
  if (activeWs) {
    try {
      activeWs.removeAllListeners();
      activeWs.close();
    } catch {
      /* ignore */
    }
    activeWs = null;
  }
}

function scheduleReconnect(delayMs = 5000) {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (ioInstance) connectDhanRanker(ioInstance);
  }, delayMs);
}

async function openDhanSocket() {
  closeActiveSocket();

  let wsUrl;
  try {
    wsUrl = await buildWsUrl();
  } catch (err) {
    console.error("❌ Dhan auth:", err.message);
    scheduleReconnect(30_000);
    return;
  }

  const ws = new WebSocket(wsUrl);
  activeWs = ws;

  ws.on("open", () => {
    console.log("✅ Dhan Connected — subscribing in batches...");
    subscribeBatches(ws);
  });

  ws.on("message", (data) => {
    try {
      const decoded = parseDhanBinary(data);
      if (!decoded || !decoded.ltp || decoded.ltp === 0) return;

      const id = String(decoded.securityId);
      const stock = store[id];
      if (!stock) return;

      if (stock.openPrice === null) {
        stock.openPrice = decoded.ltp;
      }

      stock.ltp = decoded.ltp;
      stock.change = parseFloat((stock.ltp - stock.openPrice).toFixed(2));
      stock.changePct = parseFloat(
        (((stock.ltp - stock.openPrice) / stock.openPrice) * 100).toFixed(2)
      );
      stock.updatedAt = new Date().toISOString();

      scheduleEmit();
    } catch (err) {
      console.error("Parse error:", err.message);
    }
  });

  ws.on("error", (err) => {
    console.error("❌ Dhan Error:", err.message);
  });

  ws.on("close", async (code) => {
    console.warn(`⚠️ Dhan closed (${code}). Refreshing token & reconnecting...`);
    activeWs = null;
    try {
      const { refreshAccessToken } = require("./dhanAuth");
      await refreshAccessToken({ force: true });
    } catch (err) {
      console.error("❌ Token refresh on disconnect:", err.message);
    }
    scheduleReconnect(5000);
  });

  pingInterval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) ws.ping();
  }, 30000);
}

function connectDhanRanker(io) {
  ioInstance = io;

  setOnTokenRefreshed(() => {
    console.log("🔄 Dhan token refreshed — reconnecting WebSocket...");
    scheduleReconnect(1000);
  });

  openDhanSocket();
}

module.exports = { connectDhanRanker, getRankedStocks };
