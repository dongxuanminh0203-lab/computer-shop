const express = require("express");

const {
    getProducts,
    getProduct,
    createProduct
} = require("../controllers/productController");
const requireStaff = require("../middleware/requireStaff");

const router = express.Router();

router.get("/", getProducts);

router.get("/:id", getProduct);

router.post("/", requireStaff, createProduct);

module.exports = router;