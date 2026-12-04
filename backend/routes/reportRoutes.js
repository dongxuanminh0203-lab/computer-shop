const express = require("express");
const reportController = require("../controllers/reportController");
const requireManager = require("../middleware/requireManager");

const router = express.Router();

router.get("/store", requireManager, reportController.getStoreReport);

module.exports = router;
