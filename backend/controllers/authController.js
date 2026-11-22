const authModel = require("../models/authModel");
const {
    SESSION_COOKIE,
    createSessionToken,
    hashPassword,
    readCookie,
    sessionCookieOptions,
    verifyPassword,
    verifySessionToken
} = require("../utils/auth");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?\d{10,15}$/;

const publicAccount = (account) => ({
    id: account.MaTK,
    name: account.HoTen,
    email: account.Email,
    role: account.VaiTro,
    phone: account.SoDienThoai || "",
    dateOfBirth: account.NgaySinh || "",
    gender: account.GioiTinh || ""
});

const registerCustomer = async (req, res) => {
    const {
        fullName,
        email,
        phone,
        dateOfBirth,
        gender,
        password,
        confirmPassword,
        acceptedTerms
    } = req.body || {};
    const cleanName = typeof fullName === "string" ? fullName.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPhone = typeof phone === "string" ? phone.replace(/[\s()-]/g, "") : "";

    if (!cleanName || cleanName.length > 100 ||
        !emailPattern.test(cleanEmail) || cleanEmail.length > 100 ||
        !phonePattern.test(cleanPhone)) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng kiểm tra họ tên, email và số điện thoại."
        });
    }

    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
        return res.status(400).json({
            success: false,
            message: "Mật khẩu phải có từ 8 đến 128 ký tự."
        });
    }

    if (password !== confirmPassword) {
        return res.status(400).json({
            success: false,
            message: "Mật khẩu nhập lại không khớp."
        });
    }

    if (acceptedTerms !== true) {
        return res.status(400).json({
            success: false,
            message: "Bạn cần đồng ý với điều khoản sử dụng."
        });
    }

    if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
        return res.status(400).json({
            success: false,
            message: "Ngày sinh không hợp lệ."
        });
    }

    if (gender && !["Nam", "Nữ", "Khác"].includes(gender)) {
        return res.status(400).json({
            success: false,
            message: "Giới tính không hợp lệ."
        });
    }

    try {
        const passwordHash = await hashPassword(password);
        await authModel.createCustomer({
            fullName: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            dateOfBirth: dateOfBirth || null,
            gender: gender || null,
            passwordHash
        });

        res.status(201).json({
            success: true,
            message: "Đăng ký thành công. Vui lòng đăng nhập."
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email hoặc số điện thoại đã được sử dụng."
            });
        }

        console.error("Lỗi đăng ký tài khoản khách hàng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể tạo tài khoản lúc này."
        });
    }
};

const login = (role) => async (req, res) => {
    const { identifier, password, rememberMe } = req.body || {};
    if (typeof identifier !== "string" || typeof password !== "string" ||
        !identifier.trim() || !password) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng nhập tài khoản và mật khẩu."
        });
    }

    try {
        const normalizedIdentifier = role === "khach_hang"
            ? identifier.trim().toLowerCase().replace(/[\s()-]/g, "")
            : identifier.trim().toLowerCase();
        const account = role === "nhan_vien"
            ? await authModel.findStaffByIdentifier(normalizedIdentifier)
            : await authModel.findCustomerByIdentifier(normalizedIdentifier);

        if (!account || account.TrangThai !== "hoat_dong" ||
            !(await verifyPassword(password, account.MatKhau))) {
            return res.status(401).json({
                success: false,
                message: "Tài khoản hoặc mật khẩu không chính xác."
            });
        }

        const duration = rememberMe === true ? 30 * 24 * 60 * 60 : 24 * 60 * 60;
        const { token } = createSessionToken(account, duration);
        res.cookie(SESSION_COOKIE, token, sessionCookieOptions(duration * 1000));
        res.json({
            success: true,
            data: { account: publicAccount(account) }
        });
    } catch (error) {
        console.error("Lỗi đăng nhập:", error);
        res.status(500).json({
            success: false,
            message: "Không thể đăng nhập lúc này."
        });
    }
};

const getCurrentAccount = async (req, res) => {
    const session = verifySessionToken(readCookie(req, SESSION_COOKIE));
    if (!session) {
        return res.status(401).json({ success: false, message: "Vui lòng đăng nhập." });
    }

    try {
        const account = await authModel.findAccountById(session.id);
        if (!account || account.TrangThai !== "hoat_dong" ||
            account.VaiTro !== session.role) {
            res.clearCookie(SESSION_COOKIE, sessionCookieOptions(0));
            return res.status(401).json({ success: false, message: "Phiên đăng nhập không còn hợp lệ." });
        }

        res.json({ success: true, data: { account: publicAccount(account) } });
    } catch (error) {
        console.error("Lỗi kiểm tra phiên đăng nhập:", error);
        res.status(500).json({
            success: false,
            message: "Không thể kiểm tra phiên đăng nhập."
        });
    }
};

const updateCustomerProfile = async (req, res) => {
    const { fullName, phone, dateOfBirth, gender } = req.body || {};
    const cleanName = typeof fullName === "string" ? fullName.trim() : "";
    const cleanPhone = typeof phone === "string" ? phone.replace(/[\s()-]/g, "") : "";
    if ((dateOfBirth !== undefined && typeof dateOfBirth !== "string") ||
        (gender !== undefined && typeof gender !== "string")) {
        return res.status(400).json({
            success: false,
            message: "Thông tin cá nhân không hợp lệ."
        });
    }

    const cleanDateOfBirth = dateOfBirth || "";

    if (!cleanName || cleanName.length > 150 || !phonePattern.test(cleanPhone)) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng kiểm tra họ tên và số điện thoại."
        });
    }

    if (cleanDateOfBirth && (
        !/^\d{4}-\d{2}-\d{2}$/.test(cleanDateOfBirth) ||
        Number.isNaN(Date.parse(`${cleanDateOfBirth}T00:00:00Z`)) ||
        new Date(`${cleanDateOfBirth}T00:00:00Z`).toISOString().slice(0, 10) !== cleanDateOfBirth
    )) {
        return res.status(400).json({
            success: false,
            message: "Ngày sinh không hợp lệ."
        });
    }

    if (gender && !["Nam", "Nữ", "Khác"].includes(gender)) {
        return res.status(400).json({
            success: false,
            message: "Giới tính không hợp lệ."
        });
    }

    try {
        await authModel.updateCustomerProfile(req.account.MaTK, {
            fullName: cleanName,
            phone: cleanPhone,
            dateOfBirth: cleanDateOfBirth,
            gender: gender || null
        });

        const account = await authModel.findAccountById(req.account.MaTK);
        res.json({
            success: true,
            message: "Đã cập nhật thông tin cá nhân.",
            data: { account: publicAccount(account) }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Số điện thoại đã được sử dụng."
            });
        }

        console.error("Lỗi cập nhật thông tin khách hàng:", error);
        res.status(500).json({
            success: false,
            message: "Không thể cập nhật thông tin lúc này."
        });
    }
};

const logout = (req, res) => {
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions(0));
    res.json({ success: true, message: "Đã đăng xuất." });
};

module.exports = {
    getCurrentAccount,
    loginCustomer: login("khach_hang"),
    loginStaff: login("nhan_vien"),
    logout,
    registerCustomer,
    updateCustomerProfile
};
