const authModel = require("../models/authModel");
const { SESSION_COOKIE, readCookie, verifySessionToken } = require("../utils/auth");

const requireStaff = async (req, res, next) => {
    const session = verifySessionToken(readCookie(req, SESSION_COOKIE));
    if (!session || session.role !== "nhan_vien") {
        return res.status(401).json({
            success: false,
            message: "Bạn cần đăng nhập bằng tài khoản nhân viên."
        });
    }

    try {
        const account = await authModel.findAccountById(session.id);
        if (!account || account.VaiTro !== "nhan_vien" ||
            account.TrangThai !== "hoat_dong") {
            return res.status(403).json({
                success: false,
                message: "Tài khoản nhân viên không hoạt động."
            });
        }

        req.account = account;
        next();
    } catch (error) {
        console.error("Lỗi xác thực quyền nhân viên:", error);
        res.status(500).json({
            success: false,
            message: "Không thể xác thực quyền truy cập."
        });
    }
};

module.exports = requireStaff;
