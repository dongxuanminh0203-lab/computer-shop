const orderModel = require("../models/orderModel");
const payos = require("../utils/payos");

const phonePattern = /^\+?\d{10,15}$/;

const checkout = async (req, res) => {
    const body = req.body || {};
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.replace(/[\s()-]/g, "") : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const note = typeof body.note === "string" ? body.note.trim() : "";

    if (!fullName || fullName.length > 150 ||
        !phonePattern.test(phone) ||
        !address || address.length > 500 ||
        (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng nhập đầy đủ họ tên, số điện thoại, email và địa chỉ.",
        });
    }

    try {
        const checkoutData = {
            fullName,
            phone,
            email,
            address,
            note,
            shippingMethod: body.shippingMethod,
            paymentMethod: body.paymentMethod,
        };
        if (checkoutData.paymentMethod === "ChuyenKhoan") {
            const pending = await orderModel.createPayosPending(req.account, checkoutData);
            const paymentLink = await payos.createPaymentLink({
                order: { MaDH: pending.paymentId, TongTien: pending.amount },
                paymentAmount: pending.amount,
                buyer: { fullName, phone, email, address },
            });
            await orderModel.savePayosPendingLink(pending.paymentId, paymentLink.paymentLinkId);
            return res.status(201).json({
                success: true,
                message: "Đã tạo yêu cầu thanh toán.",
                data: {
                    order: null,
                    paymentId: pending.paymentId,
                    paymentLink: { ...paymentLink, orderCode: pending.orderCode, amount: pending.amount },
                },
            });
        }
        const order = await orderModel.createOrder(req.account, checkoutData);
        res.status(201).json({
            success: true,
            message: "Đặt hàng thành công.",
            data: { order, paymentLink: null },
        });
    } catch (error) {
        if (["ORDER_CART_EMPTY", "ORDER_STOCK_LIMIT", "ORDER_CUSTOMER_NOT_FOUND"].includes(error.code)) {
            return res.status(error.code === "ORDER_STOCK_LIMIT" ? 409 : 400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Lỗi đặt hàng:", error);
        res.status(500).json({ success: false, message: "Không thể tạo đơn hàng lúc này." });
    }
};

const getCustomerOrders = async (req, res) => {
    try {
        const items = await orderModel.getCustomerOrders(req.account);
        res.json({ success: true, data: { items } });
    } catch (error) {
        console.error("Lỗi tải đơn hàng khách hàng:", error);
        res.status(500).json({ success: false, message: "Không thể tải danh sách đơn hàng." });
    }
};

const getCustomerOrder = async (req, res) => {
    const orderId = Number(req.params.orderId);
    if (!Number.isSafeInteger(orderId) || orderId < 1) {
        return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }
    try {
        const order = await orderModel.getCustomerOrder(req.account, orderId);
        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng." });
        res.json({ success: true, data: { order } });
    } catch (error) {
        console.error("Lỗi tải chi tiết đơn hàng:", error);
        res.status(500).json({ success: false, message: "Không thể tải chi tiết đơn hàng." });
    }
};

const getAllOrders = async (req, res) => {
    try {
        const items = await orderModel.getAllOrders({
            status: typeof req.query.status === "string" ? req.query.status : "",
            payment: typeof req.query.payment === "string" ? req.query.payment : "",
            search: typeof req.query.search === "string" ? req.query.search.trim() : "",
        });
        res.json({ success: true, data: { items } });
    } catch (error) {
        console.error("Lỗi tải quản lý đơn hàng:", error);
        res.status(500).json({ success: false, message: "Không thể tải danh sách đơn hàng." });
    }
};

const getOrderDetail = async (req, res) => {
    const orderId = Number(req.params.orderId);
    if (!Number.isSafeInteger(orderId) || orderId < 1) {
        return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }
    try {
        const order = await orderModel.getOrderById(orderId);
        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng." });
        res.json({ success: true, data: { order } });
    } catch (error) {
        console.error("Lỗi tải chi tiết đơn hàng:", error);
        res.status(500).json({ success: false, message: "Không thể tải chi tiết đơn hàng." });
    }
};

const updateOrderStatus = async (req, res) => {
    const orderId = Number(req.params.orderId);
    const { status, paymentStatus } = req.body || {};
    if (!Number.isSafeInteger(orderId) || orderId < 1) {
        return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }
    try {
        const updated = await orderModel.updateOrderStatus(orderId, status, paymentStatus);
        if (!updated) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng." });
        res.json({ success: true, message: "Đã cập nhật trạng thái đơn hàng." });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message || "Trạng thái không hợp lệ." });
    }
};

const cancelCustomerOrder = async (req, res) => {
    const orderId = Number(req.params.orderId);
    if (!Number.isSafeInteger(orderId) || orderId < 1) {
        return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }
    try {
        const order = await orderModel.cancelCustomerOrder(req.account, orderId);
        try {
            await payos.cancelPaymentLink(1000000000 + orderId);
        } catch (paymentError) {
            console.warn("Không thể hủy link PayOS:", paymentError.message);
        }
        res.json({
            success: true,
            message: "Đã hủy đơn hàng.",
            data: { order },
        });
    } catch (error) {
        if (error.code === "ORDER_NOT_FOUND") {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.code === "ORDER_CANCEL_NOT_ALLOWED") {
            return res.status(409).json({ success: false, message: error.message });
        }
        console.error("Lỗi hủy đơn hàng:", error);
        res.status(500).json({ success: false, message: "Không thể hủy đơn hàng lúc này." });
    }
};

const deleteCustomerOrder = async (req, res) => {
    const orderId = Number(req.params.orderId);
    if (!Number.isSafeInteger(orderId) || orderId < 1) {
        return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }
    try {
        await orderModel.deleteOrder(orderId, req.account);
        res.json({ success: true, message: "Đã xóa đơn hàng." });
    } catch (error) {
        if (error.code === "ORDER_NOT_FOUND") {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.code === "ORDER_DELETE_NOT_ALLOWED") {
            return res.status(409).json({ success: false, message: error.message });
        }
        console.error("Lỗi xóa đơn hàng khách hàng:", error);
        res.status(500).json({ success: false, message: "Không thể xóa đơn hàng lúc này." });
    }
};

const deleteAdminOrder = async (req, res) => {
    const orderId = Number(req.params.orderId);
    if (!Number.isSafeInteger(orderId) || orderId < 1) {
        return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ." });
    }
    try {
        await orderModel.deleteOrder(orderId);
        res.json({ success: true, message: "Đã xóa đơn hàng." });
    } catch (error) {
        if (error.code === "ORDER_NOT_FOUND") {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.code === "ORDER_DELETE_NOT_ALLOWED") {
            return res.status(409).json({ success: false, message: error.message });
        }
        console.error("Lỗi xóa đơn hàng quản trị:", error);
        res.status(500).json({ success: false, message: "Không thể xóa đơn hàng lúc này." });
    }
};

const payosWebhook = async (req, res) => {
    try {
        const webhookData = await payos.verifyWebhook(req.body);
        if (webhookData.code !== "00") {
            return res.status(200).json({ success: true, received: true });
        }

        const result = await orderModel.markPayosPaid({
            orderCode: webhookData.orderCode,
            amount: webhookData.amount,
            reference: webhookData.reference,
        });
        if (!result.matched) {
            if (result.reason === "amount_mismatch") {
                console.error("PayOS amount mismatch:", webhookData.orderCode, webhookData.amount);
            }
            return res.status(200).json({ success: true, received: true, matched: false });
        }
        res.status(200).json({ success: true, received: true, matched: true });
    } catch (error) {
        console.error("Lỗi xác thực webhook PayOS:", error);
        res.status(401).json({ success: false, message: "Webhook PayOS không hợp lệ." });
    }
};

const confirmPayosWebhook = async (req, res) => {
    try {
        const webhookUrl = `${(process.env.BACKEND_PUBLIC_URL || "http://localhost:5000").replace(/\/$/, "")}/api/orders/payment/payos/webhook`;
        const result = await payos.confirmWebhook(webhookUrl);
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message || "Không thể đăng ký webhook PayOS.",
        });
    }
};

const cancelPayosPending = async (req, res) => {
    const paymentId = Number(req.params.paymentId);
    if (!Number.isSafeInteger(paymentId) || paymentId < 1) {
        return res.status(400).json({ success: false, message: "Mã thanh toán không hợp lệ." });
    }
    try {
        const pending = await orderModel.getPayosPendingStatus(req.account, paymentId);
        if (!pending) return res.status(404).json({ success: false, message: "Không tìm thấy thanh toán." });
        await orderModel.cancelPayosPending(req.account, paymentId);
        if (pending.orderCode) {
            try {
                await payos.cancelPaymentLink(pending.orderCode);
            } catch (error) {
                console.warn("Không thể hủy link PayOS:", error.message);
            }
        }
        res.json({ success: true, message: "Đã hủy thanh toán." });
    } catch (error) {
        res.status(500).json({ success: false, message: "Không thể hủy thanh toán." });
    }
};

const getPayosPendingStatus = async (req, res) => {
    const paymentId = Number(req.params.paymentId);
    if (!Number.isSafeInteger(paymentId) || paymentId < 1) {
        return res.status(400).json({ success: false, message: "Mã thanh toán không hợp lệ." });
    }
    try {
        const pending = await orderModel.getPayosPendingStatus(req.account, paymentId);
        if (!pending) return res.status(404).json({ success: false, message: "Không tìm thấy thanh toán." });
        res.json({ success: true, data: pending });
    } catch (error) {
        res.status(500).json({ success: false, message: "Không thể kiểm tra thanh toán." });
    }
};

module.exports = {
    checkout,
    getCustomerOrders,
    getCustomerOrder,
    getAllOrders,
    getOrderDetail,
    updateOrderStatus,
    payosWebhook,
    confirmPayosWebhook,
    cancelPayosPending,
    getPayosPendingStatus,
    cancelCustomerOrder,
    deleteCustomerOrder,
    deleteAdminOrder,
};
