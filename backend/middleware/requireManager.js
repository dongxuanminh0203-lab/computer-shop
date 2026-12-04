const requireStaff = require("./requireStaff");

const requireManager = async (req, res, next) => {
    let authenticated = false;

    await requireStaff(req, res, () => {
        authenticated = true;
    });

    if (!authenticated) {
        return;
    }

    if (req.account.CapDo !== "quan_ly") {
        return res.status(403).json({
            success: false,
            message: "Chỉ quản lý mới có quyền truy cập chức năng này."
        });
    }

    return next();
};

module.exports = requireManager;
