const hangModel = require("../models/hangModel");
const sanPhamModel = require("../models/sanPhamModel");

const getHomeData = async (req, res) => {
    try {
        const brands = await hangModel.getAllBrands();
        const products = await sanPhamModel.getFeaturedProducts();

        res.json({
            success: true,
            data: {
                brands,
                products
            }
        });
    } catch (error) {
        console.error("Lỗi lấy dữ liệu trang chủ:", error);

        res.status(500).json({
            success: false,
            message: "Không thể lấy dữ liệu trang chủ",
            error: error.message
        });
    }
};

module.exports = {
    getHomeData
};