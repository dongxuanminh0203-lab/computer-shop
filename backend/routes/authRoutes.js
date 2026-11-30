const express = require("express");
const {
    getCurrentAccount,
    loginCustomer,
    loginStaff,
    loginAny,
    logout,
    registerCustomer,
    updateCustomerProfile,
    getManagedAccounts,
    createManagedAccount,
    updateManagedAccount,
    updateManagedAccountStatus,
    deleteManagedStaff
} = require("../controllers/authController");
const requireCustomer = require("../middleware/requireCustomer");
const requireStaff = require("../middleware/requireStaff");
const requireManager = require("../middleware/requireManager");

const router = express.Router();

router.post("/register", registerCustomer);
router.post("/login/customer", loginCustomer);
router.post("/login/staff", loginStaff);
router.post("/login", loginAny);
router.get("/me", getCurrentAccount);
router.patch("/profile", requireCustomer, updateCustomerProfile);
router.post("/logout", logout);
router.get("/admin/accounts", requireStaff, getManagedAccounts);
router.post("/admin/accounts", requireStaff, createManagedAccount);
router.patch("/admin/accounts/:accountId", requireStaff, updateManagedAccount);
router.patch("/admin/accounts/:accountId/status", requireStaff, updateManagedAccountStatus);
router.delete("/admin/accounts/:accountId/staff", requireManager, deleteManagedStaff);

module.exports = router;
