const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/database");
const homeRoutes = require("./routes/homeRoutes");
const productRoutes = require("./routes/productRoutes");
const danhMucRoutes = require("./routes/danhMucRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

const PORT = process.env.PORT || 5000;

const frontendOrigin = process.env.FRONTEND_URL || "http://localhost:3000";

app.use(cors({
    origin: frontendOrigin,
    credentials: true
}));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", danhMucRoutes);
// =========================
// ROUTES
// =========================

app.get("/", (req, res) => {
    res.json({
        message: "CPTStore API đang hoạt động!",
        status: "success"
    });
});


// Kiểm tra MySQL
app.get("/api/test-db", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT 1 AS result");

        res.json({
            message: "Kết nối MySQL thành công!",
            data: rows
        });
    } catch (error) {
        console.error("Lỗi kết nối MySQL:", error);

        res.status(500).json({
            message: "Kết nối MySQL thất bại!",
            error: error.message
        });
    }
});


// Trang chủ
app.use("/api/home", homeRoutes);


// =========================
// START SERVER
// =========================

app.listen(PORT, () => {
    console.log(`Backend đang chạy tại http://localhost:${PORT}`);
});