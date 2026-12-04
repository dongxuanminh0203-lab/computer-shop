const footerModel = require("../models/footerModel");

const validLink = (link) => {
    if (!link || typeof link !== "object" || Array.isArray(link)) return false;
    const title = typeof link.TieuDe === "string" ? link.TieuDe.trim() : "";
    const href = typeof link.DuongDan === "string" ? link.DuongDan.trim() : "";
    if (!title || title.length > 50 || !href || href.length > 500) return false;

    return (href.startsWith("/") && !href.startsWith("//")) ||
        /^https?:\/\/\S+$/i.test(href) ||
        /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(href) ||
        /^tel:\+?[0-9()\s.-]{3,30}$/i.test(href);
};

const getFooterSettings = async (req, res) => {
    try {
        res.json({ success: true, data: await footerModel.getFooterSettings() });
    } catch (error) {
        console.error("Lỗi tải cấu hình footer:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tải nội dung cuối trang."
        });
    }
};

const updateFooterSettings = async (req, res) => {
    const body = req.body || {};
    const settings = {
        TenCuaHang: typeof body.TenCuaHang === "string" ? body.TenCuaHang.trim() : "",
        MoTa: typeof body.MoTa === "string" ? body.MoTa.trim() : "",
        Email: typeof body.Email === "string" ? body.Email.trim() : "",
        DienThoai: typeof body.DienThoai === "string" ? body.DienThoai.trim() : "",
        DiaChi: typeof body.DiaChi === "string" ? body.DiaChi.trim() : "",
        BanQuyen: typeof body.BanQuyen === "string" ? body.BanQuyen.trim() : "",
        LienKet: body.LienKet
    };

    if (!settings.TenCuaHang || settings.TenCuaHang.length > 100 ||
        settings.MoTa.length > 500 ||
        settings.Email.length > 254 ||
        (settings.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.Email)) ||
        settings.DienThoai.length > 50 ||
        settings.DiaChi.length > 255 ||
        settings.BanQuyen.length > 200 ||
        !Array.isArray(settings.LienKet) ||
        settings.LienKet.length > 12 ||
        !settings.LienKet.every(validLink)) {
        return res.status(400).json({
            success: false,
            message: "Thông tin footer hoặc danh sách liên kết không hợp lệ."
        });
    }

    settings.LienKet = settings.LienKet.map((link) => ({
        TieuDe: link.TieuDe.trim(),
        DuongDan: link.DuongDan.trim()
    }));

    try {
        const data = await footerModel.updateFooterSettings(settings);
        res.json({
            success: true,
            message: "Đã cập nhật nội dung cuối trang.",
            data
        });
    } catch (error) {
        console.error("Lỗi cập nhật cấu hình footer:", error);
        res.status(500).json({
            success: false,
            message: "Không thể cập nhật nội dung cuối trang."
        });
    }
};

module.exports = {
    getFooterSettings,
    updateFooterSettings
};
