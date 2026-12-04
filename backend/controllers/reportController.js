const reportModel = require("../models/reportModel");

const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getStoreReport = async (req, res) => {
    const { startDate, endDate } = req.query;
    const groupBy = ["day", "month", "year"].includes(req.query.groupBy)
        ? req.query.groupBy
        : "day";
    if (!isValidDate(startDate) || !isValidDate(endDate) || startDate > endDate) {
        return res.status(400).json({
            success: false,
            message: "Khoảng ngày báo cáo không hợp lệ.",
        });
    }

    try {
        const data = await reportModel.getStoreReport({ startDate, endDate, groupBy });
        res.json({ success: true, data });
    } catch (error) {
        console.error("Lỗi tải báo cáo cửa hàng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tải báo cáo thống kê.",
        });
    }
};

module.exports = { getStoreReport };
