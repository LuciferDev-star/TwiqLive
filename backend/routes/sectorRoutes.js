const express = require("express");
const {
  createSector,
  getSectors,
  getRankings,
} = require("../controllers/sectorController");

const router = express.Router();

router.post("/", createSector);
router.get("/", getSectors);
router.get("/rankings", getRankings);

module.exports = router;
