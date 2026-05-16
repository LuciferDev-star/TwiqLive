const mongoose = require("mongoose");

const sectorSchema = new mongoose.Schema(
  {
    sector: { type: String, required: true, trim: true },
    trend: { type: String, required: true, enum: ["Bullish", "Bearish", "Neutral"] },
    strength: { type: Number, required: true, min: 0, max: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Sector", sectorSchema);
