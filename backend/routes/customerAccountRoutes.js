const express = require("express");
const customerAccountController = require("../controllers/customerAccountController");
const requireCustomer = require("../middleware/requireCustomer");

const router = express.Router();

router.use(requireCustomer);
router.get("/addresses", customerAccountController.getAddresses);
router.post("/addresses", customerAccountController.saveAddress);
router.patch("/addresses/:addressId", customerAccountController.updateAddress);
router.delete("/addresses/:addressId", customerAccountController.deleteAddress);
router.get("/favorites", customerAccountController.getFavoriteProducts);
router.get("/favorites/:productId", customerAccountController.getFavoriteProduct);
router.post("/favorites", customerAccountController.addFavoriteProduct);
router.delete("/favorites/:productId", customerAccountController.deleteFavoriteProduct);
router.post("/password", customerAccountController.changePassword);

module.exports = router;
