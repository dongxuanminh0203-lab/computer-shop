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

const createBrand = async (req, res) => {
    const name = typeof req.body?.TenHang === "string"
        ? req.body.TenHang.trim()
        : "";

    if (!name || name.length > 50) {
        return res.status(400).json({
            success: false,
            message: "Tên hãng phải có từ 1 đến 50 ký tự."
        });
    }

    try {
        const data = await hangModel.createBrand(name);
        res.status(201).json({
            success: true,
            message: "Đã thêm hãng và danh mục mẫu.",
            data
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Hãng này đã tồn tại."
            });
        }

        console.error("Lỗi thêm hãng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể thêm hãng lúc này."
        });
    }
};

const updateBrand = async (req, res) => {
    const id = Number(req.params.id);
    const name = typeof req.body?.TenHang === "string"
        ? req.body.TenHang.trim()
        : "";

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã hãng không hợp lệ."
        });
    }

    if (!name || name.length > 50) {
        return res.status(400).json({
            success: false,
            message: "Tên hãng phải có từ 1 đến 50 ký tự."
        });
    }

    try {
        const brand = await hangModel.updateBrand(id, name);
        if (!brand) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy hãng."
            });
        }

        res.json({
            success: true,
            message: "Đã cập nhật hãng.",
            data: brand
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Tên hãng này đã tồn tại."
            });
        }

        console.error("Lỗi cập nhật hãng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể cập nhật hãng lúc này."
        });
    }
};

const deleteBrand = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã hãng không hợp lệ."
        });
    }

    try {
        const deleted = await hangModel.deleteBrand(id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy hãng."
            });
        }

        res.json({
            success: true,
            message: "Đã xóa hãng và các danh mục không còn sản phẩm."
        });
    } catch (error) {
        if (error.code === "CATALOG_IN_USE" ||
            error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: error.code === "CATALOG_IN_USE"
                    ? error.message
                    : "Không thể xóa hãng vì dữ liệu khác đang sử dụng."
            });
        }

        console.error("Lỗi xóa hãng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể xóa hãng lúc này."
        });
    }
};

module.exports = {
    createBrand,
    deleteBrand,
    getHomeData,
    updateBrand
};