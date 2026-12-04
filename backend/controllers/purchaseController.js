const purchaseModel = require("../models/purchaseModel");

const getSuppliers = async (req, res) => {
    try {
        res.json({ success: true, data: await purchaseModel.getSuppliers() });
    } catch (error) {
        console.error("Lỗi tải nhà cung cấp:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tải danh sách nhà cung cấp."
        });
    }
};

const createSupplier = async (req, res) => {
    const body = req.body || {};
    const name = typeof body.TenNCC === "string" ? body.TenNCC.trim() : "";
    const phone = typeof body.SDT === "string" ? body.SDT.trim() : "";
    const address = typeof body.DiaChi === "string" ? body.DiaChi.trim() : "";

    if (!name || name.length > 100 ||
        phone.length > 15 || address.length > 255) {
        return res.status(400).json({
            success: false,
            message: "Tên nhà cung cấp là bắt buộc; vui lòng kiểm tra độ dài số điện thoại và địa chỉ."
        });
    }

    try {
        const supplier = await purchaseModel.createSupplier({ name, phone, address });
        res.status(201).json({
            success: true,
            message: "Đã thêm nhà cung cấp.",
            data: supplier
        });
    } catch (error) {
        console.error("Lỗi thêm nhà cung cấp:", error);
        res.status(500).json({
            success: false,
            message: "Không thể thêm nhà cung cấp."
        });
    }
};

const getSupplierId = (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
        res.status(400).json({
            success: false,
            message: "Mã nhà cung cấp không hợp lệ."
        });
        return null;
    }
    return id;
};

const updateSupplier = async (req, res) => {
    const id = getSupplierId(req, res);
    if (id === null) return;

    const body = req.body || {};
    const name = typeof body.TenNCC === "string" ? body.TenNCC.trim() : "";
    const phone = typeof body.SDT === "string" ? body.SDT.trim() : "";
    const address = typeof body.DiaChi === "string" ? body.DiaChi.trim() : "";
    if (!name || name.length > 100 ||
        phone.length > 15 || address.length > 255) {
        return res.status(400).json({
            success: false,
            message: "Tên nhà cung cấp là bắt buộc; vui lòng kiểm tra độ dài số điện thoại và địa chỉ."
        });
    }

    try {
        const supplier = await purchaseModel.updateSupplier(id, { name, phone, address });
        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy nhà cung cấp."
            });
        }
        res.json({
            success: true,
            message: "Đã cập nhật nhà cung cấp.",
            data: supplier
        });
    } catch (error) {
        console.error("Lỗi cập nhật nhà cung cấp:", error);
        res.status(500).json({
            success: false,
            message: "Không thể cập nhật nhà cung cấp."
        });
    }
};

const deleteSupplier = async (req, res) => {
    const id = getSupplierId(req, res);
    if (id === null) return;

    try {
        const deleted = await purchaseModel.deleteSupplier(id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy nhà cung cấp."
            });
        }
        res.json({
            success: true,
            message: "Đã xóa nhà cung cấp."
        });
    } catch (error) {
        if (error.code === "ER_ROW_IS_REFERENCED_2" ||
            error.code === "ER_ROW_IS_REFERENCED") {
            return res.status(409).json({
                success: false,
                message: "Không thể xóa nhà cung cấp đã có phiếu nhập. Bạn có thể sửa thông tin hoặc giữ lại để bảo toàn lịch sử."
            });
        }
        console.error("Lỗi xóa nhà cung cấp:", error);
        res.status(500).json({
            success: false,
            message: "Không thể xóa nhà cung cấp."
        });
    }
};

const getReceipts = async (req, res) => {
    try {
        res.json({ success: true, data: await purchaseModel.getReceipts() });
    } catch (error) {
        console.error("Lỗi tải phiếu nhập:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tải danh sách phiếu nhập."
        });
    }
};

const getReceipt = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã phiếu nhập không hợp lệ."
        });
    }

    try {
        const receipt = await purchaseModel.getReceiptById(id);
        if (!receipt) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy phiếu nhập."
            });
        }
        res.json({ success: true, data: receipt });
    } catch (error) {
        console.error("Lỗi tải chi tiết phiếu nhập:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tải chi tiết phiếu nhập."
        });
    }
};

const createReceipt = async (req, res) => {
    const body = req.body || {};
    const supplierId = Number(body.MaNCC);
    const note = typeof body.GhiChu === "string" ? body.GhiChu.trim() : "";
    const items = body.items;

    if (!Number.isSafeInteger(supplierId) || supplierId < 1 ||
        note.length > 255 ||
        !Array.isArray(items) || items.length < 1 || items.length > 100) {
        return res.status(400).json({
            success: false,
            message: "Thông tin phiếu nhập không hợp lệ."
        });
    }

    const seenProductIds = new Set();
    let total = 0;
    for (const item of items) {
        const productId = Number(item?.MaSP);
        const quantity = Number(item?.SoLuong);
        const unitCost = Number(item?.GiaNhap);
        const lineTotal = quantity * unitCost;

        if (!Number.isSafeInteger(productId) || productId < 1 ||
            seenProductIds.has(productId) ||
            !Number.isSafeInteger(quantity) || quantity < 1 ||
            !Number.isSafeInteger(unitCost) || unitCost < 1 ||
            !Number.isSafeInteger(lineTotal) ||
            lineTotal > 999999999999999) {
            return res.status(400).json({
                success: false,
                message: "Mỗi dòng hàng cần sản phẩm riêng, số lượng nguyên dương và giá nhập hợp lệ."
            });
        }

        seenProductIds.add(productId);
        total += lineTotal;
        if (!Number.isSafeInteger(total) || total > 999999999999999) {
            return res.status(400).json({
                success: false,
                message: "Tổng tiền phiếu nhập vượt quá giới hạn cho phép."
            });
        }
    }

    try {
        const receiptId = await purchaseModel.createReceipt({
            account: req.account,
            supplierId,
            note,
            items: items.map((item) => ({
                MaSP: Number(item.MaSP),
                SoLuong: Number(item.SoLuong),
                GiaNhap: Number(item.GiaNhap)
            })),
            total
        });
        res.status(201).json({
            success: true,
            message: "Đã tạo phiếu nhập và cập nhật tồn kho.",
            data: { MaPN: receiptId }
        });
    } catch (error) {
        if (["PURCHASE_SUPPLIER_NOT_FOUND", "PURCHASE_PRODUCT_NOT_FOUND"].includes(error.code)) {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.code === "PURCHASE_EMPLOYEE_INACTIVE") {
            return res.status(409).json({ success: false, message: error.message });
        }
        if (error.code === "PURCHASE_STOCK_LIMIT") {
            return res.status(409).json({ success: false, message: error.message });
        }

        console.error("Lỗi tạo phiếu nhập:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tạo phiếu nhập."
        });
    }
};

module.exports = {
    createReceipt,
    createSupplier,
    deleteSupplier,
    getReceipt,
    getReceipts,
    getSuppliers,
    updateSupplier
};
