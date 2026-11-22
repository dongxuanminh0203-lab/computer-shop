const express = require("express");

const {
    createCategory,
    deleteCategory,
    getCategories,
    updateCategory
} = require("../controllers/danhMucController");
const requireStaff = require("../middleware/requireStaff");

const router = express.Router();

router.get("/", getCategories);
router.post("/", requireStaff, createCategory);
router.put("/:id", requireStaff, updateCategory);
router.delete("/:id", requireStaff, deleteCategory);

module.exports = router;