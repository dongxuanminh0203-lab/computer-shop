const customerAccountModel = require("../models/customerAccountModel");
const authModel = require("../models/authModel");
const { hashPassword, verifyPassword } = require("../utils/auth");

const phonePattern = /^\+?\d{10,15}$/;

const respondWithError = (res, error, operation) => {
    console.error(`Lỗi ${operation}:`, error);
    return res.status(500).json({
        success: false,
        message: `Không thể ${operation} lúc này.`,
    });
};

const getAddresses = async (req, res) => {
    try {
        const items = await customerAccountModel.getAddresses(req.account.MaTK);
        res.json({ success: true, data: { items } });
    } catch (error) {
        return respondWithError(res, error, "tải sổ địa chỉ");
    }
};

const saveAddress = (isUpdate = false) => async (req, res) => {
    const { recipientName, phone, address, isDefault } = req.body || {};
    const cleanName = typeof recipientName === "string" ? recipientName.trim() : "";
    const cleanPhone = typeof phone === "string" ? phone.replace(/[\s()-]/g, "") : "";
    const cleanAddress = typeof address === "string" ? address.trim() : "";
    const parsedAddressId = isUpdate ? Number(req.params.addressId) : null;

    if ((parsedAddressId !== null &&
        (!Number.isSafeInteger(parsedAddressId) || parsedAddressId < 1)) ||
        !cleanName || cleanName.length > 150 ||
        !phonePattern.test(cleanPhone) ||
        !cleanAddress || cleanAddress.length > 500 ||
        (isDefault !== undefined && typeof isDefault !== "boolean")) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng kiểm tra tên người nhận, số điện thoại và địa chỉ.",
        });
    }

    try {
        const saved = await customerAccountModel.saveAddress(
            req.account.MaTK,
            parsedAddressId,
            {
                recipientName: cleanName,
                phone: cleanPhone,
                address: cleanAddress,
                isDefault: isDefault === true,
            },
        );
        if (!saved) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy địa chỉ cần cập nhật.",
            });
        }

        const items = await customerAccountModel.getAddresses(req.account.MaTK);
        res.json({
            success: true,
            message: "Đã lưu địa chỉ giao hàng.",
            data: { items },
        });
    } catch (error) {
        return respondWithError(res, error, "lưu địa chỉ");
    }
};

const deleteAddress = async (req, res) => {
    const addressId = Number(req.params.addressId);
    if (!Number.isSafeInteger(addressId) || addressId < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã địa chỉ không hợp lệ.",
        });
    }

    try {
        const deleted = await customerAccountModel.deleteAddress(
            req.account.MaTK,
            addressId,
        );
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy địa chỉ cần xóa.",
            });
        }

        const items = await customerAccountModel.getAddresses(req.account.MaTK);
        res.json({
            success: true,
            message: "Đã xóa địa chỉ.",
            data: { items },
        });
    } catch (error) {
        return respondWithError(res, error, "xóa địa chỉ");
    }
};

const getFavoriteProducts = async (req, res) => {
    try {
        const items = await customerAccountModel.getFavoriteProducts(req.account.MaTK);
        res.json({ success: true, data: { items } });
    } catch (error) {
        return respondWithError(res, error, "tải sản phẩm yêu thích");
    }
};

const getFavoriteProduct = async (req, res) => {
    const productId = Number(req.params.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã sản phẩm không hợp lệ.",
        });
    }

    try {
        const favorite = await customerAccountModel.isFavoriteProduct(
            req.account.MaTK,
            productId,
        );
        res.json({ success: true, data: { favorite } });
    } catch (error) {
        return respondWithError(res, error, "kiểm tra sản phẩm yêu thích");
    }
};

const addFavoriteProduct = async (req, res) => {
    const { MaSP } = req.body || {};
    if (!Number.isSafeInteger(MaSP) || MaSP < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã sản phẩm không hợp lệ.",
        });
    }

    try {
        const added = await customerAccountModel.addFavoriteProduct(
            req.account.MaTK,
            MaSP,
        );
        if (!added) {
            return res.status(404).json({
                success: false,
                message: "Sản phẩm không tồn tại.",
            });
        }

        res.json({ success: true, message: "Đã thêm vào sản phẩm yêu thích." });
    } catch (error) {
        return respondWithError(res, error, "thêm sản phẩm yêu thích");
    }
};

const deleteFavoriteProduct = async (req, res) => {
    const productId = Number(req.params.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) {
        return res.status(400).json({
            success: false,
            message: "Mã sản phẩm không hợp lệ.",
        });
    }

    try {
        await customerAccountModel.removeFavoriteProduct(req.account.MaTK, productId);
        res.json({ success: true, message: "Đã xóa khỏi sản phẩm yêu thích." });
    } catch (error) {
        return respondWithError(res, error, "xóa sản phẩm yêu thích");
    }
};

const changePassword = async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (typeof currentPassword !== "string" || !currentPassword ||
        typeof newPassword !== "string" || newPassword.length < 8 ||
        newPassword.length > 128 ||
        typeof confirmPassword !== "string" ||
        newPassword !== confirmPassword) {
        return res.status(400).json({
            success: false,
            message: "Mật khẩu mới phải có từ 8 đến 128 ký tự và nhập lại chính xác.",
        });
    }

    try {
        const account = await authModel.findCustomerPasswordById(req.account.MaTK);
        if (!account || !(await verifyPassword(currentPassword, account.MatKhau))) {
            return res.status(400).json({
                success: false,
                message: "Mật khẩu hiện tại không chính xác.",
            });
        }

        const passwordHash = await hashPassword(newPassword);
        await authModel.updateCustomerPassword(
            req.account.MaTK,
            account.Email,
            passwordHash,
        );
        res.json({ success: true, message: "Đã đổi mật khẩu thành công." });
    } catch (error) {
        return respondWithError(res, error, "đổi mật khẩu");
    }
};

module.exports = {
    addFavoriteProduct,
    changePassword,
    deleteAddress,
    deleteFavoriteProduct,
    getAddresses,
    getFavoriteProduct,
    getFavoriteProducts,
    saveAddress: saveAddress(),
    updateAddress: saveAddress(true),
};
