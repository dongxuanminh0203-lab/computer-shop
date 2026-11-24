const express = require("express");

const purchaseController = require("../controllers/purchaseController");
const requireStaff = require("../middleware/requireStaff");

const router = express.Router();

router.use(requireStaff);
router.get("/suppliers", purchaseController.getSuppliers);
router.post("/suppliers", purchaseController.createSupplier);
router.put("/suppliers/:id", purchaseController.updateSupplier);
router.delete("/suppliers/:id", purchaseController.deleteSupplier);
router.get("/", purchaseController.getReceipts);
router.post("/", purchaseController.createReceipt);
router.get("/:id", purchaseController.getReceipt);

module.exports = router;
