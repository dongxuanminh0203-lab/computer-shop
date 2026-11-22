const express = require("express");

const {
    createBrand,
    deleteBrand,
    updateBrand,
    getHomeData
} = require("../controllers/homeController");
const requireStaff = require("../middleware/requireStaff");

const router = express.Router();

router.get("/", getHomeData);
router.post("/brands", requireStaff, createBrand);
router.put("/brands/:id", requireStaff, updateBrand);
router.delete("/brands/:id", requireStaff, deleteBrand);

module.exports = router;