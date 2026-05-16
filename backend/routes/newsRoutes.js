const express = require("express");
const { createNews, getNews, syncExternalNews } = require("../controllers/newsController");

const router = express.Router();

router.post("/", createNews);
router.get("/", getNews);
router.post("/sync", syncExternalNews);

module.exports = router;
