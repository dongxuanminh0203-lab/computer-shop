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

const getValidatedCategory = (body, res) => {
    const MaHang = Number(body?.MaHang);
    const TenDM = typeof body?.TenDM === "string"
        ? body.TenDM.trim()
        : "";
    const MoTa = typeof body?.MoTa === "string"
        ? body.MoTa.trim()
        : "";

    if (!Number.isSafeInteger(MaHang) || MaHang < 1) {
        res.status(400).json({
            success: false,
            message: "Vui lòng chọn hãng hợp lệ."
        });
        return null;
    }

    if (!TenDM || TenDM.length > 100) {
        res.status(400).json({
            success: false,
            message: "Tên danh mục phải có từ 1 đến 100 ký tự."
        });
        return null;
    }

    if (MoTa.length > 500) {
        res.status(400).json({
            success: false,
            message: "Mô tả danh mục không được vượt quá 500 ký tự."
        });
        return null;
    }

    return { MaHang, TenDM, MoTa: MoTa || null };
};

const createCategory = async (req, res) => {
    const categoryData = getValidatedCategory(req.body, res);
    if (!categoryData) {
        return;
    }

    try {
        const category = await danhMucModel.createCategory(categoryData);
        res.status(201).json({
            success: true,
            message: "Đã thêm danh mục.",
            data: category
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Danh mục này đã tồn tại trong hãng."
            });
        }
        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy hãng được chọn."
            });
        }

        console.error("Lỗi thêm danh mục:", error);
        res.status(500).json({
            success: false,
            message: "Không thể thêm danh mục lúc này."
        });
    }
};

const updateCategory = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã danh mục không hợp lệ."
        });
    }

    const categoryData = getValidatedCategory(req.body, res);
    if (!categoryData) {
        return;
    }

    try {
        const category = await danhMucModel.updateCategory(id, categoryData);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy danh mục."
            });
        }

        res.json({
            success: true,
            message: "Đã cập nhật danh mục.",
            data: category
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Danh mục này đã tồn tại trong hãng."
            });
        }
        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy hãng được chọn."
            });
        }
        if (error.code === "CATALOG_IN_USE") {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        console.error("Lỗi cập nhật danh mục:", error);
        res.status(500).json({
            success: false,
            message: "Không thể cập nhật danh mục lúc này."
        });
    }
};

const deleteCategory = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã danh mục không hợp lệ."
        });
    }

    try {
        const deleted = await danhMucModel.deleteCategory(id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy danh mục."
            });
        }

        res.json({
            success: true,
            message: "Đã xóa danh mục."
        });
    } catch (error) {
        if (error.code === "CATALOG_IN_USE" ||
            error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: error.code === "CATALOG_IN_USE"
                    ? error.message
                    : "Không thể xóa danh mục vì dữ liệu khác đang sử dụng."
            });
        }

        console.error("Lỗi xóa danh mục:", error);
        res.status(500).json({
            success: false,
            message: "Không thể xóa danh mục lúc này."
        });
    }
};

module.exports = {
    createCategory,
    deleteCategory,
    getCategories,
    updateCategory
};