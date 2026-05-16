const mongoose = require("mongoose");

const fnoSchema = new mongoose.Schema(
  {
    stock: { type: String, required: true, trim: true },
    signal: { type: String, required: true, enum: ["BUY", "SELL", "HOLD"] },
    target: { type: Number, required: true },
    stoploss: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FNO", fnoSchema);
