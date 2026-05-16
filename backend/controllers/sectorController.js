const Sector = require("../models/Sector");
const { getRankedStocks } = require("../services/dhanLiveRanker");

const createSector = async (req, res, next) => {
  try {
    const sector = await Sector.create(req.body);
    res.status(201).json(sector);
  } catch (error) {
    next(error);
  }
};

const getSectors = async (req, res, next) => {
  try {
    const data = await Sector.find().sort({ createdAt: -1 });
    res.json(data);
  } catch (error) {
    next(error);
  }
};

const getRankings = async (req, res, next) => {
  try {
    const { gainers, losers } = getRankedStocks();
    const type = req.query.type;

    if (type === "gainers") return res.json(gainers);
    if (type === "losers") return res.json(losers);

    res.json({ gainers, losers });
  } catch (error) {
    next(error);
  }
};

module.exports = { createSector, getSectors, getRankings };
