const danhMucModel = require("../models/danhMucModel");

const getCategories = async (req, res) => {
    try {
        const { MaHang } = req.query;

        const categories = await danhMucModel.getAllCategories(
            MaHang || null
        );

        res.json({
            success: true,
            data: categories
        });
    } catch (error) {
        console.error("Lỗi lấy danh mục:", error);

        res.status(500).json({
            success: false,
            message: "Không thể lấy danh mục",
            error: error.message
        });
    }
};

module.exports = {
    getCategories
};