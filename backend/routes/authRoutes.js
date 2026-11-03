const express = require("express");
const {
    getCurrentAccount,
    loginCustomer,
    loginStaff,
    logout,
    registerCustomer
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", registerCustomer);
router.post("/login/customer", loginCustomer);
router.post("/login/staff", loginStaff);
router.get("/me", getCurrentAccount);
router.post("/logout", logout);

module.exports = router;
