const sanPhamModel = require("../models/sanPhamModel");

// GET /api/products
const getProducts = async (req, res) => {
    try {
        const products = await sanPhamModel.getAllProducts();

        res.json({
            success: true,
            data: products
        });
    } catch (error) {
        console.error("Lỗi lấy danh sách sản phẩm:", error);

        res.status(500).json({
            success: false,
            message: "Không thể lấy danh sách sản phẩm",
            error: error.message
        });
    }
};

// GET /api/products/:id
const getProduct = async (req, res) => {
    try {
        const product = await sanPhamModel.getProductById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm"
            });
        }

        res.json({
            success: true,
            data: product
        });
    } catch (error) {
        console.error("Lỗi lấy sản phẩm:", error);

        res.status(500).json({
            success: false,
            message: "Không thể lấy sản phẩm",
            error: error.message
        });
    }
};

// POST /api/products
const createProduct = async (req, res) => {
    try {
        const {
            MaSKU,
            MaHang,
            MaDM,
            TenSP,
            MoTa,
            GiaNhap,
            GiaBan,
            GiaCu,
            SoLuongTon,
            BaoHanh,
            TrangThai,
            DuongDanAnh
        } = req.body;

        if (!MaSKU || !MaHang || !MaDM || !TenSP || !GiaBan) {
            return res.status(400).json({
                success: false,
                message: "Vui lòng nhập đầy đủ SKU, hãng, danh mục, tên sản phẩm và giá bán"
            });
        }

        const product = await sanPhamModel.createProduct({
            MaSKU,
            MaHang,
            MaDM,
            TenSP,
            MoTa,
            GiaNhap,
            GiaBan,
            GiaCu,
            SoLuongTon,
            BaoHanh,
            TrangThai,
            DuongDanAnh
        });

        res.status(201).json({
            success: true,
            message: "Thêm sản phẩm thành công",
            data: product
        });
    } catch (error) {
        console.error("Lỗi thêm sản phẩm:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(400).json({
                success: false,
                message: "Mã SKU đã tồn tại"
            });
        }

        res.status(500).json({
            success: false,
            message: "Không thể thêm sản phẩm",
            error: error.message
        });
    }
};

module.exports = {
    getProducts,
    getProduct,
    createProduct
};