const productReviewModel = require("../models/productReviewModel");
const db = require("../config/database");

const getProductId = (req, res) => {
    const productId = Number(req.params.id);
    if (!Number.isSafeInteger(productId) || productId < 1) {
        res.status(400).json({
            success: false,
            message: "Mã sản phẩm không hợp lệ."
        });
        return null;
    }

    return productId;
};

const productExists = async (productId) => {
    const [rows] = await db.query(
        "SELECT MaSP FROM SanPham WHERE MaSP = ? LIMIT 1",
        [productId]
    );
    return rows.length > 0;
};

const getProductReviews = async (req, res) => {
    const productId = getProductId(req, res);
    if (productId === null) {
        return;
    }

    try {
        if (!(await productExists(productId))) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm."
            });
        }

        const data = await productReviewModel.getProductReviews(productId);
        res.json({ success: true, data });
    } catch (error) {
        console.error("Lỗi lấy đánh giá sản phẩm:", error);
        res.status(500).json({
            success: false,
            message: "Không thể lấy đánh giá sản phẩm lúc này."
        });
    }
};

const getMyProductReview = async (req, res) => {
    const productId = getProductId(req, res);
    if (productId === null) {
        return;
    }

    try {
        if (!(await productExists(productId))) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm."
            });
        }

        const review = await productReviewModel.getCustomerProductReview(
            productId,
            req.account
        );
        res.json({ success: true, data: review });
    } catch (error) {
        console.error("Lỗi lấy đánh giá của khách hàng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tải đánh giá của bạn lúc này."
        });
    }
};

const saveProductReview = async (req, res) => {
    const productId = getProductId(req, res);
    if (productId === null) {
        return;
    }

    const rating = Number(req.body?.SoSao);
    const content = typeof req.body?.NoiDung === "string"
        ? req.body.NoiDung.trim()
        : "";

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
            success: false,
            message: "Số sao đánh giá phải từ 1 đến 5."
        });
    }

    if (content.length > 2000) {
        return res.status(400).json({
            success: false,
            message: "Nội dung đánh giá không được vượt quá 2000 ký tự."
        });
    }

    try {
        if (!(await productExists(productId))) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm."
            });
        }

        const review = await productReviewModel.saveCustomerProductReview(
            productId,
            req.account,
            rating,
            content
        );
        res.json({
            success: true,
            message: "Đã lưu đánh giá của bạn.",
            data: review
        });
    } catch (error) {
        console.error("Lỗi lưu đánh giá sản phẩm:", error);
        res.status(500).json({
            success: false,
            message: "Không thể lưu đánh giá lúc này."
        });
    }
};

module.exports = {
    getMyProductReview,
    getProductReviews,
    saveProductReview
};
