const sanPhamModel = require("../models/sanPhamModel");

const matchesImageSignature = (buffer, mimeType) => {
    if (mimeType === "image/jpeg") {
        return buffer.length >= 3 &&
            buffer[0] === 0xff &&
            buffer[1] === 0xd8 &&
            buffer[2] === 0xff;
    }

    if (mimeType === "image/png") {
        return buffer.length >= 8 &&
            buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    }

    return mimeType === "image/webp" &&
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP";
};

const getProductPayload = (req) => {
    if (typeof req.body.product !== "string") {
        return req.body;
    }

    try {
        return JSON.parse(req.body.product);
    } catch {
        return null;
    }
};

const getValidatedProductRequest = (req, res) => {
    const body = getProductPayload(req);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        res.status(400).json({
            success: false,
            message: "Dữ liệu sản phẩm không hợp lệ"
        });
        return null;
    }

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
        DuongDanAnh,
        DanhSachAnh
    } = body;

    if (!MaSKU || !MaHang || !MaDM || !TenSP || GiaBan === undefined) {
        res.status(400).json({
            success: false,
            message: "Vui lòng nhập đầy đủ mã sản phẩm, hãng, danh mục, tên sản phẩm và giá bán"
        });
        return null;
    }

    if (
        DanhSachAnh !== undefined &&
        (!Array.isArray(DanhSachAnh) ||
            DanhSachAnh.some((image) => typeof image !== "string"))
    ) {
        res.status(400).json({
            success: false,
            message: "Danh sách đường dẫn hình ảnh không hợp lệ"
        });
        return null;
    }

    const files = req.files || [];
    if (files.some((file) => !matchesImageSignature(file.buffer, file.mimetype))) {
        res.status(400).json({
            success: false,
            message: "Một hoặc nhiều tệp tải lên không phải ảnh hợp lệ"
        });
        return null;
    }

    return {
        productData: {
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
            DuongDanAnh,
            DanhSachAnh
        },
        files
    };
};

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

const getProductImage = async (req, res) => {
    try {
        const image = await sanPhamModel.getProductImage(
            req.params.id,
            req.params.imageId
        );

        if (!image) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy hình ảnh"
            });
        }

        res.set({
            "Content-Type": image.LoaiMime,
            "Content-Length": image.DuLieuAnh.length,
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff"
        });
        res.send(image.DuLieuAnh);
    } catch (error) {
        console.error("Lỗi lấy hình ảnh sản phẩm:", error);
        res.status(500).json({
            success: false,
            message: "Không thể lấy hình ảnh sản phẩm"
        });
    }
};

// POST /api/products
const createProduct = async (req, res) => {
    try {
        const requestData = getValidatedProductRequest(req, res);
        if (!requestData) return;

        const product = await sanPhamModel.createProduct(
            requestData.productData,
            requestData.files
        );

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
                message: "Mã sản phẩm đã tồn tại"
            });
        }

        res.status(500).json({
            success: false,
            message: "Không thể thêm sản phẩm",
            error: error.message
        });
    }
};

const updateProduct = async (req, res) => {
    try {
        const requestData = getValidatedProductRequest(req, res);
        if (!requestData) return;

        const product = await sanPhamModel.updateProduct(
            req.params.id,
            requestData.productData,
            requestData.files
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm"
            });
        }

        res.json({
            success: true,
            message: "Cập nhật sản phẩm thành công",
            data: product
        });
    } catch (error) {
        console.error("Lỗi cập nhật sản phẩm:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(400).json({
                success: false,
                message: "Mã sản phẩm đã tồn tại"
            });
        }

        res.status(500).json({
            success: false,
            message: "Không thể cập nhật sản phẩm",
            error: error.message
        });
    }
};

const updateInventory = async (req, res) => {
    const stock = Number(req.body?.SoLuongTon);
    const status = req.body?.TrangThai;

    if (!Number.isSafeInteger(stock) || stock < 0 ||
        !["ConHang", "SapHet", "NgungBan"].includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Số lượng tồn và trạng thái kho không hợp lệ"
        });
    }

    try {
        const updated = await sanPhamModel.updateInventory(req.params.id, stock, status);
        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm"
            });
        }

        res.json({
            success: true,
            message: "Cập nhật kho hàng thành công"
        });
    } catch (error) {
        console.error("Lỗi cập nhật kho hàng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể cập nhật kho hàng"
        });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const deleted = await sanPhamModel.deleteProduct(req.params.id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm"
            });
        }

        res.json({
            success: true,
            message: "Xóa sản phẩm thành công"
        });
    } catch (error) {
        console.error("Lỗi xóa sản phẩm:", error);

        if (error.code === "ER_ROW_IS_REFERENCED_2" ||
            error.code === "ER_ROW_IS_REFERENCED") {
            return res.status(409).json({
                success: false,
                message: "Không thể xóa sản phẩm đã phát sinh đơn hàng"
            });
        }

        res.status(500).json({
            success: false,
            message: "Không thể xóa sản phẩm",
            error: error.message
        });
    }
};

module.exports = {
    getProducts,
    getProduct,
    getProductImage,
    createProduct,
    updateProduct,
    updateInventory,
    deleteProduct
};