const express = require("express");

const {
    getProducts,
    getProduct,
    getProductImage,
    createProduct,
    updateProduct,
    updateInventory,
    deleteProduct
} = require("../controllers/productController");
const requireStaff = require("../middleware/requireStaff");
const requireCustomer = require("../middleware/requireCustomer");
const { uploadProductImages } = require("../middleware/productImageUpload");
const {
    getMyProductReview,
    getProductReviews,
    saveProductReview
} = require("../controllers/productReviewController");

const router = express.Router();

router.get("/", getProducts);
router.get("/:id/images/:imageId", getProductImage);
router.get("/:id/reviews/mine", requireCustomer, getMyProductReview);
router.get("/:id/reviews", getProductReviews);
router.post("/:id/reviews", requireCustomer, saveProductReview);
router.get("/:id", getProduct);

router.post("/", requireStaff, uploadProductImages, createProduct);
router.put("/:id", requireStaff, uploadProductImages, updateProduct);
router.patch("/:id/inventory", requireStaff, updateInventory);
router.delete("/:id", requireStaff, deleteProduct);

module.exports = router;