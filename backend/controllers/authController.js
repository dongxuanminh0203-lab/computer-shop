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
    staffLevel: account.VaiTro === "nhan_vien" ? account.CapDo : null,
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
        const normalizedIdentifier = role === "nhan_vien"
            ? identifier.trim().toLowerCase()
            : identifier.trim().toLowerCase().replace(/[\s()-]/g, "");
        const accounts = role === "all"
            ? [
                await authModel.findStaffByIdentifier(identifier.trim().toLowerCase()),
                await authModel.findCustomerByIdentifier(normalizedIdentifier)
            ].filter(Boolean)
            : [
                role === "nhan_vien"
                    ? await authModel.findStaffByIdentifier(normalizedIdentifier)
                    : await authModel.findCustomerByIdentifier(normalizedIdentifier)
            ].filter(Boolean);
        let account = null;
        for (const candidate of accounts) {
            if (candidate.TrangThai === "hoat_dong" &&
                await verifyPassword(password, candidate.MatKhau)) {
                account = candidate;
                break;
            }
        }

        if (!account) {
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

const normalizeManagedAccount = (account) => ({
    id: account.MaTK,
    name: account.HoTen,
    email: account.Email,
    role: account.VaiTro,
    staffLevel: account.VaiTro === "nhan_vien" ? account.CapDo : null,
    phone: account.SoDienThoai || "",
    dateOfBirth: account.NgaySinh || "",
    gender: account.GioiTinh || "",
    status: account.TrangThai,
    createdAt: account.NgayTao
});

const validateManagedAccount = (body, isCreate = false) => {
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.replace(/[\s()-]/g, "") : "";
    const dateOfBirth = typeof body.dateOfBirth === "string" ? body.dateOfBirth : "";
    const gender = typeof body.gender === "string" ? body.gender : "";

    if (!fullName || fullName.length > 150 ||
        !emailPattern.test(email) || email.length > 254 ||
        (phone && !phonePattern.test(phone)) ||
        (dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
            Number.isNaN(Date.parse(`${dateOfBirth}T00:00:00Z`)))) ||
        (gender && !["Nam", "Nữ", "Khác"].includes(gender))) {
        return { error: "Vui lòng kiểm tra họ tên, email, số điện thoại và ngày sinh." };
    }

    if (isCreate && (typeof body.password !== "string" ||
        body.password.length < 8 || body.password.length > 128)) {
        return { error: "Mật khẩu phải có từ 8 đến 128 ký tự." };
    }

    return {
        value: {
            fullName,
            email,
            phone,
            dateOfBirth,
            gender: gender || null
        }
    };
};

const getManagedAccounts = async (req, res) => {
    const role = req.query.role;
    if (!["khach_hang", "nhan_vien"].includes(role)) {
        return res.status(400).json({ success: false, message: "Vai trò tài khoản không hợp lệ." });
    }
    if (role === "nhan_vien" && req.account.CapDo !== "quan_ly") {
        return res.status(403).json({
            success: false,
            message: "Chỉ quản lý mới có quyền xem danh sách nhân viên."
        });
    }

    try {
        const accounts = await authModel.listAccountsByRole(
            role,
            typeof req.query.search === "string" ? req.query.search : ""
        );
        res.json({
            success: true,
            data: { items: accounts.map(normalizeManagedAccount) }
        });
    } catch (error) {
        console.error("Lỗi tải danh sách tài khoản:", error);
        res.status(500).json({ success: false, message: "Không thể tải danh sách tài khoản." });
    }
};

const createManagedAccount = async (req, res) => {
    const role = req.body?.role;
    if (!["khach_hang", "nhan_vien"].includes(role)) {
        return res.status(400).json({ success: false, message: "Vai trò tài khoản không hợp lệ." });
    }
    const staffLevel = req.body?.staffLevel;
    if (role === "nhan_vien" && req.account.CapDo !== "quan_ly") {
        return res.status(403).json({
            success: false,
            message: "Chỉ quản lý mới có quyền tạo tài khoản nhân viên."
        });
    }
    if (role === "nhan_vien" && !["quan_ly", "nhan_vien"].includes(staffLevel)) {
        return res.status(400).json({
            success: false,
            message: "Cấp quyền nhân viên không hợp lệ."
        });
    }

    const validation = validateManagedAccount(req.body || {}, true);
    if (validation.error) {
        return res.status(400).json({ success: false, message: validation.error });
    }

    try {
        const passwordHash = await hashPassword(req.body.password);
        const id = await authModel.createManagedAccount({
            ...validation.value,
            passwordHash,
            role,
            staffLevel
        });
        const account = await authModel.findAccountById(id);
        res.status(201).json({
            success: true,
            message: role === "khach_hang"
                ? "Đã thêm tài khoản khách hàng."
                : "Đã thêm tài khoản nhân viên.",
            data: { account: normalizeManagedAccount(account) }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email hoặc số điện thoại đã được sử dụng."
            });
        }
        console.error("Lỗi tạo tài khoản quản trị:", error);
        res.status(500).json({ success: false, message: "Không thể tạo tài khoản lúc này." });
    }
};

const updateManagedAccount = async (req, res) => {
    const accountId = Number(req.params.accountId);
    const role = req.body?.role;
    if (!Number.isSafeInteger(accountId) || accountId < 1 ||
        !["khach_hang", "nhan_vien"].includes(role)) {
        return res.status(400).json({ success: false, message: "Thông tin tài khoản không hợp lệ." });
    }
    const staffLevel = req.body?.staffLevel;
    if (role === "nhan_vien" && req.account.CapDo !== "quan_ly") {
        return res.status(403).json({
            success: false,
            message: "Chỉ quản lý mới có quyền cập nhật tài khoản nhân viên."
        });
    }
    if (role === "nhan_vien" && !["quan_ly", "nhan_vien"].includes(staffLevel)) {
        return res.status(400).json({
            success: false,
            message: "Cấp quyền nhân viên không hợp lệ."
        });
    }
    if (accountId === req.account.MaTK && staffLevel !== "quan_ly") {
        return res.status(400).json({
            success: false,
            message: "Không thể tự hạ cấp quyền tài khoản đang đăng nhập."
        });
    }

    const validation = validateManagedAccount(req.body || {});
    if (validation.error) {
        return res.status(400).json({ success: false, message: validation.error });
    }

    try {
        const updated = await authModel.updateManagedAccount(accountId, role, {
            ...validation.value,
            staffLevel: role === "nhan_vien" ? staffLevel : undefined
        });
        if (!updated) {
            return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });
        }
        const account = await authModel.findAccountById(accountId);
        res.json({
            success: true,
            message: "Đã cập nhật tài khoản.",
            data: { account: normalizeManagedAccount(account) }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ success: false, message: "Email hoặc số điện thoại đã được sử dụng." });
        }
        console.error("Lỗi cập nhật tài khoản:", error);
        res.status(500).json({ success: false, message: "Không thể cập nhật tài khoản." });
    }
};

const updateManagedAccountStatus = async (req, res) => {
    const accountId = Number(req.params.accountId);
    const role = req.body?.role;
    const status = req.body?.status;
    if (!Number.isSafeInteger(accountId) || accountId < 1 ||
        !["khach_hang", "nhan_vien"].includes(role) ||
        !["hoat_dong", "vo_hieu_hoa"].includes(status)) {
        return res.status(400).json({ success: false, message: "Thông tin trạng thái không hợp lệ." });
    }
    if (accountId === req.account.MaTK) {
        return res.status(400).json({ success: false, message: "Không thể khóa chính tài khoản đang đăng nhập." });
    }
    if (role === "nhan_vien" && req.account.CapDo !== "quan_ly") {
        return res.status(403).json({
            success: false,
            message: "Chỉ quản lý mới có quyền thay đổi trạng thái nhân viên."
        });
    }

    try {
        const updated = await authModel.updateManagedAccountStatus(accountId, role, status);
        if (!updated) {
            return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });
        }
        res.json({
            success: true,
            message: status === "hoat_dong" ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản."
        });
    } catch (error) {
        console.error("Lỗi cập nhật trạng thái tài khoản:", error);
        res.status(500).json({ success: false, message: "Không thể cập nhật trạng thái." });
    }
};

const deleteManagedStaff = async (req, res) => {
    const accountId = Number(req.params.accountId);
    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return res.status(400).json({ success: false, message: "Mã nhân viên không hợp lệ." });
    }
    if (accountId === req.account.MaTK) {
        return res.status(400).json({ success: false, message: "Không thể xóa chính tài khoản đang đăng nhập." });
    }

    try {
        const deleted = await authModel.deleteManagedStaff(accountId);
        if (!deleted) {
            return res.status(404).json({ success: false, message: "Không tìm thấy nhân viên." });
        }
        res.json({ success: true, message: "Đã xóa nhân viên." });
    } catch (error) {
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "Không thể xóa nhân viên đã có dữ liệu liên quan."
            });
        }
        console.error("Lỗi xóa nhân viên:", error);
        res.status(500).json({ success: false, message: "Không thể xóa nhân viên." });
    }
};

module.exports = {
    createManagedAccount,
    deleteManagedStaff,
    getCurrentAccount,
    getManagedAccounts,
    loginCustomer: login("khach_hang"),
    loginStaff: login("nhan_vien"),
    loginAny: login("all"),
    logout,
    registerCustomer,
    updateCustomerProfile,
    updateManagedAccount,
    updateManagedAccountStatus
};
