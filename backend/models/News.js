const mongoose = require("mongoose");

const newsSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    sentiment: {
      type: String,
      required: true,
      enum: ["Bullish", "Bearish", "Neutral", "Positive", "Negative"],
    },
    source: { type: String, trim: true },
    url: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    publishedDate: { type: String, trim: true },
    insights: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("News", newsSchema, "articles");
