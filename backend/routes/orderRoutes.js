const express = require("express");
const orderController = require("../controllers/orderController");
const requireCustomer = require("../middleware/requireCustomer");
const requireStaff = require("../middleware/requireStaff");

const router = express.Router();

router.post("/payment/payos/webhook", orderController.payosWebhook);
router.post("/payment/payos/confirm", requireStaff, orderController.confirmPayosWebhook);
router.patch("/payment/payos/pending/:paymentId/cancel", requireCustomer, orderController.cancelPayosPending);
router.get("/payment/payos/pending/:paymentId/status", requireCustomer, orderController.getPayosPendingStatus);
router.post("/checkout", requireCustomer, orderController.checkout);
router.get("/customer", requireCustomer, orderController.getCustomerOrders);
router.get("/customer/:orderId", requireCustomer, orderController.getCustomerOrder);
router.patch("/customer/:orderId/cancel", requireCustomer, orderController.cancelCustomerOrder);
router.delete("/customer/:orderId", requireCustomer, orderController.deleteCustomerOrder);
router.post("/shipping/ghn/webhook", orderController.ghnWebhook);
router.get("/shipping/ghn/provinces", requireStaff, orderController.getGhnProvinces);
router.get("/shipping/ghn/districts/:provinceId", requireStaff, orderController.getGhnDistricts);
router.get("/shipping/ghn/wards/:districtId", requireStaff, orderController.getGhnWards);
router.post("/shipping/ghn/create/:orderId", requireStaff, orderController.createGhnOrder);

router.get("/admin", requireStaff, orderController.getAllOrders);
router.get("/admin/:orderId", requireStaff, orderController.getOrderDetail);
router.patch("/admin/:orderId/status", requireStaff, orderController.updateOrderStatus);
router.delete("/admin/:orderId", requireStaff, orderController.deleteAdminOrder);

module.exports = router;
