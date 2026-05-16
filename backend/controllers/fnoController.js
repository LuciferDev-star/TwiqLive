const FiiData = require("../models/FiiData");
const { mapFiiToInsights } = require("../services/fiiInsightsMapper");

/** F&O screen — reads only from MongoDB collection `fii_data` (not `fnos`). */
const getFno = async (req, res, next) => {
  try {
    const doc = await FiiData.findOne().sort({ date: -1 }).lean();

    if (!doc) {
      return res.status(404).json({
        message: "No documents in fii_data collection",
      });
    }

    res.json(mapFiiToInsights(doc));
  } catch (error) {
    next(error);
  }
};

module.exports = { getFno };
