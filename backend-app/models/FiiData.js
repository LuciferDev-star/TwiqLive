const mongoose = require("mongoose");

const fiiDataSchema = new mongoose.Schema(
  {
    date: { type: String },
    data: { type: mongoose.Schema.Types.Mixed },
  },
  { collection: "fii_data" }
);

module.exports = mongoose.model("FiiData", fiiDataSchema);
