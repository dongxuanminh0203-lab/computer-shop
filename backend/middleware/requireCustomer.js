const authModel = require("../models/authModel");
const { SESSION_COOKIE, readCookie, verifySessionToken } = require("../utils/auth");

const requireCustomer = async (req, res, next) => {
    const session = verifySessionToken(readCookie(req, SESSION_COOKIE));
    if (!session || session.role !== "khach_hang") {
        return res.status(401).json({
            success: false,
            message: "Bạn cần đăng nhập bằng tài khoản khách hàng."
        });
    }

    try {
        const account = await authModel.findAccountById(session.id);
        if (!account || account.VaiTro !== "khach_hang" ||
            account.TrangThai !== "hoat_dong") {
            return res.status(403).json({
                success: false,
                message: "Tài khoản khách hàng không hoạt động."
            });
        }

        req.account = account;
        next();
    } catch (error) {
        console.error("Lỗi xác thực tài khoản khách hàng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể xác thực quyền truy cập."
        });
    }
};

module.exports = requireCustomer;
