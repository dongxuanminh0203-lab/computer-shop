const { PayOS } = require("@payos/node");

const clientId = process.env.PAYOS_CLIENT_ID;
const apiKey = process.env.PAYOS_API_KEY;
const checksumKey = process.env.PAYOS_CHECKSUM_KEY;

const configured = Boolean(clientId && apiKey && checksumKey);
const payos = configured ? new PayOS({
    clientId,
    apiKey,
    checksumKey,
    baseURL: "https://api-merchant.payos.vn",
}) : null;

const createPaymentLink = async ({ order, paymentAmount, buyer }) => {
    if (!payos) {
        throw new Error("PayOS chưa được cấu hình.");
    }

    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
    const orderCode = 1000000000 + Number(order.MaDH);

    const paymentLink = await payos.paymentRequests.create({
        orderCode,
        amount: Math.round(paymentAmount),
        description: `DH${String(order.MaDH).padStart(3, "0")}`.slice(0, 25),
        returnUrl: `${frontendUrl}/account?order=${order.MaDH}&payment=success`,
        cancelUrl: `${frontendUrl}/account?order=${order.MaDH}&payment=cancelled`,
        buyerName: buyer.fullName,
        buyerEmail: buyer.email || undefined,
        buyerPhone: buyer.phone,
        buyerAddress: buyer.address,
    });

    return {
        orderCode,
        paymentLinkId: paymentLink.paymentLinkId,
        checkoutUrl: paymentLink.checkoutUrl,
        qrCode: paymentLink.qrCode,
        amount: paymentLink.amount,
        expiresAt: paymentLink.expiredAt,
    };
};

const verifyWebhook = async (body) => {
    if (!payos) {
        throw new Error("PayOS chưa được cấu hình.");
    }
    return payos.webhooks.verify(body);
};

const confirmWebhook = async (webhookUrl) => {
    if (!payos) {
        throw new Error("PayOS chưa được cấu hình.");
    }
    return payos.webhooks.confirm(webhookUrl);
};

const cancelPaymentLink = async (orderCode) => {
    if (!payos) {
        throw new Error("PayOS chưa được cấu hình.");
    }
    return payos.paymentRequests.cancel(Number(orderCode), "Khach dong ma thanh toan");
};

module.exports = {
    createPaymentLink,
    verifyWebhook,
    confirmWebhook,
    cancelPaymentLink,
};
