const express = require("express");
const cartController = require("../controllers/cartController");
const requireCustomer = require("../middleware/requireCustomer");

const router = express.Router();

router.use(requireCustomer);
router.get("/", cartController.getCart);
router.post("/items", cartController.addItem);
router.patch("/items/:productId", cartController.updateItem);
router.delete("/items/:productId", cartController.removeItem);
router.delete("/", cartController.clearCart);

module.exports = router;
