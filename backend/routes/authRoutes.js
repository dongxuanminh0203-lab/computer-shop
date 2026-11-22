const express = require("express");
const {
    getCurrentAccount,
    loginCustomer,
    loginStaff,
    logout,
    registerCustomer,
    updateCustomerProfile
} = require("../controllers/authController");
const requireCustomer = require("../middleware/requireCustomer");

const router = express.Router();

router.post("/register", registerCustomer);
router.post("/login/customer", loginCustomer);
router.post("/login/staff", loginStaff);
router.get("/me", getCurrentAccount);
router.patch("/profile", requireCustomer, updateCustomerProfile);
router.post("/logout", logout);

module.exports = router;
