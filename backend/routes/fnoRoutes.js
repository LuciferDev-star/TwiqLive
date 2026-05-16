const express = require("express");
const { getFno } = require("../controllers/fnoController");

const router = express.Router();

router.get("/", getFno);

module.exports = router;
