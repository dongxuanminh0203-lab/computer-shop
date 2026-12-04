const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const db = require("./config/database");
const homeRoutes = require("./routes/homeRoutes");
const productRoutes = require("./routes/productRoutes");
const danhMucRoutes = require("./routes/danhMucRoutes");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");
const customerAccountRoutes = require("./routes/customerAccountRoutes");
const orderRoutes = require("./routes/orderRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");
const footerRoutes = require("./routes/footerRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();

const PORT = process.env.PORT || 5000;

const frontendOrigin = process.env.FRONTEND_URL || "http://localhost:3000";

app.use(cors({
    origin: frontendOrigin,
    credentials: true
}));
app.use("/uploads/product-images", express.static(
    path.join(__dirname, "uploads", "product-images"),
    {
        fallthrough: false,
        index: false,
        setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff")
    }
));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/customer", customerAccountRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", danhMucRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/footer", footerRoutes);
app.use("/api/reports", reportRoutes);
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