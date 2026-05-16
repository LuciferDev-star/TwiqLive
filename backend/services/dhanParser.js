function parseDhanBinary(buffer) {
  const buf = Buffer.from(buffer);

  if (buf.length < 16) return null;

  // Byte 0: Message type
  const msgType = buf.readUInt8(0);

  // Byte 1: Exchange segment
  const exchangeSegment = buf.readUInt8(1);

  // Bytes 4-7: Security ID — Little Endian
  const securityId = buf.readUInt32LE(4);

  // Bytes 8-11: LTP — Float32 Little Endian
  const ltp = buf.readFloatLE(8);

  // Bytes 12-15: extra field
  const extra = buf.readUInt32LE(12);

  const msgTypeMap = {
    0x02: "TICKER",
    0x06: "QUOTE",
    0x11: "INDEX",
  };

  const exchangeMap = {
    16: "NSE_EQ",
    17: "NSE_FO",
    18: "BSE_EQ",
  };

  // Map SecurityId → Sector name
  const securitySectorMap = {
    1333: { name: "HDFC Bank", sector: "BANKING" },
    3045: { name: "Infosys", sector: "IT" },
    2885: { name: "TCS", sector: "IT" },
    1594: { name: "ICICI Bank", sector: "BANKING" },
    11536: { name: "Nifty 50", sector: "INDEX" },
  };

  const instrument = securitySectorMap[securityId] || {
    name: `ID:${securityId}`,
    sector: "UNKNOWN",
  };

  return {
    type: msgTypeMap[msgType] || `UNKNOWN(${msgType})`,
    exchange: exchangeMap[exchangeSegment] || `SEG:${exchangeSegment}`,
    securityId,
    name: instrument.name,
    sector: instrument.sector,
    ltp: parseFloat(ltp.toFixed(2)),
    extra,
    raw: buf.toString("hex"),
  };
}

module.exports = { parseDhanBinary };
