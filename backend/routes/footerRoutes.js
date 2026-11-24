const express = require("express");

const footerController = require("../controllers/footerController");
const requireStaff = require("../middleware/requireStaff");

const router = express.Router();

router.get("/", footerController.getFooterSettings);
router.put("/", requireStaff, footerController.updateFooterSettings);

module.exports = router;
