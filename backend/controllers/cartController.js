const cartModel = require("../models/cartModel");

const respondWithCart = (operation) => async (req, res) => {
    try {
        const items = await operation(req);
        res.json({
            success: true,
            data: { items },
        });
    } catch (error) {
        if (error.code === "CART_CUSTOMER_NOT_FOUND") {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        if (error.code === "CART_PRODUCT_NOT_FOUND" ||
            error.code === "CART_ITEM_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: error.message,
            });
        }

        if (error.code === "CART_PRODUCT_UNAVAILABLE" ||
            error.code === "CART_STOCK_LIMIT" ||
            error.code === "CART_COLOR_REQUIRED" ||
            error.code === "CART_COLOR_INVALID" ||
            error.code === "CART_COLOR_CONFLICT") {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Lỗi xử lý giỏ hàng:", error);
        return res.status(500).json({
            success: false,
            message: "Không thể cập nhật giỏ hàng lúc này.",
        });
    }
};

const isPositiveInteger = (value) =>
    Number.isSafeInteger(value) && value > 0;

const getCart = respondWithCart((req) => cartModel.getCart(req.account));

const addItem = (req, res, next) => {
    const { MaSP, SoLuong, MaMau } = req.body || {};
    if (!isPositiveInteger(MaSP) || !isPositiveInteger(SoLuong)) {
        return res.status(400).json({
            success: false,
            message: "Mã sản phẩm và số lượng phải là số nguyên dương.",
        });
    }
    if (MaMau != null && !isPositiveInteger(MaMau)) {
        return res.status(400).json({
            success: false,
            message: "Mã màu sản phẩm không hợp lệ.",
        });
    }

    return respondWithCart((request) =>
        cartModel.addItem(request.account, MaSP, SoLuong, MaMau),
    )(req, res, next);
};

const updateItem = (req, res, next) => {
    const productId = Number(req.params.productId);
    const { SoLuong } = req.body || {};
    if (!isPositiveInteger(productId) || !isPositiveInteger(SoLuong)) {
        return res.status(400).json({
            success: false,
            message: "Mã sản phẩm và số lượng phải là số nguyên dương.",
        });
    }

    return respondWithCart((request) =>
        cartModel.updateItemQuantity(request.account, productId, SoLuong),
    )(req, res, next);
};

const removeItem = (req, res, next) => {
    const productId = Number(req.params.productId);
    if (!isPositiveInteger(productId)) {
        return res.status(400).json({
            success: false,
            message: "Mã sản phẩm không hợp lệ.",
        });
    }

    return respondWithCart((request) =>
        cartModel.removeItem(request.account, productId),
    )(req, res, next);
};

const clearCart = respondWithCart((req) => cartModel.clearCart(req.account));

module.exports = {
    addItem,
    clearCart,
    getCart,
    removeItem,
    updateItem,
};
