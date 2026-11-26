const API_URL = (process.env.GHN_API_URL || "https://dev-online-gateway.ghn.vn/shiip/public-api").replace(/\/$/, "");

const request = async (path, body = {}) => {
    if (!process.env.GHN_TOKEN || !process.env.GHN_SHOP_ID) {
        throw Object.assign(new Error("Chưa cấu hình GHN_TOKEN hoặc GHN_SHOP_ID."), { code: "GHN_NOT_CONFIGURED" });
    }
    const response = await fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Token: process.env.GHN_TOKEN,
            ShopId: process.env.GHN_SHOP_ID,
        },
        body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok || result.code !== 200) {
        throw Object.assign(new Error(result.message || result.message_display || "GHN từ chối yêu cầu."), {
            code: "GHN_API_ERROR",
            details: result,
        });
    }
    return result.data;
};

module.exports = {
    getProvinces: () => request("/master-data/province"),
    getDistricts: (provinceId) => request("/master-data/district", { province_id: Number(provinceId) }),
    getWards: (districtId) => request("/master-data/ward", { district_id: Number(districtId) }),
    calculateFee: (payload) => request("/v2/shipping-order/fee", payload),
    createOrder: (payload) => request("/v2/shipping-order/create", payload),
    cancelOrders: (orderCodes) => request("/v2/switch-status/cancel", { order_codes: orderCodes }),
};
