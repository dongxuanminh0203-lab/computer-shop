const express = require("express");

const {
    getCategories
} = require("../controllers/danhMucController");

const router = express.Router();

router.get("/", getCategories);

module.exports = router;