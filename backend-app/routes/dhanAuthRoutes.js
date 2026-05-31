const express = require("express");
const {
  startAuth,
  authCallback,
  getStatus,
  manualRefresh,
} = require("../controllers/dhanAuthController");

const router = express.Router();

router.get("/start", startAuth);
router.get("/callback", authCallback);
router.get("/status", getStatus);
router.post("/refresh", manualRefresh);

module.exports = router;
