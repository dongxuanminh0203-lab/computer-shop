const db = require("../config/database");
const { hashPassword } = require("../utils/auth");

let schemaPromise;

const ensureAuthSchema = () => {
    if (!schemaPromise) {
        schemaPromise = initializeAuthSchema().catch((error) => {
            schemaPromise = undefined;
            throw error;
        });
    }

    return schemaPromise;
};

const initializeAuthSchema = async () => {
    await db.query(`
        CREATE TABLE IF NOT EXISTS TaiKhoan (
            MaTK BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            HoTen VARCHAR(150) NOT NULL,
            Email VARCHAR(254) NOT NULL,
            SoDienThoai VARCHAR(20) NULL,
            NgaySinh DATE NULL,
            GioiTinh VARCHAR(20) NULL,
            MatKhau VARCHAR(255) NOT NULL,
            VaiTro ENUM('khach_hang', 'nhan_vien') NOT NULL DEFAULT 'khach_hang',
            TrangThai ENUM('hoat_dong', 'vo_hieu_hoa') NOT NULL DEFAULT 'hoat_dong',
            NgayTao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (MaTK),
            UNIQUE KEY uq_taikhoan_email (Email),
            UNIQUE KEY uq_taikhoan_sodienthoai (SoDienThoai),
            KEY idx_taikhoan_vaitro (VaiTro)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const { INITIAL_STAFF_EMAIL, INITIAL_STAFF_PASSWORD, INITIAL_STAFF_NAME } = process.env;
    const hasStaffSetup = INITIAL_STAFF_EMAIL && INITIAL_STAFF_PASSWORD && INITIAL_STAFF_NAME;

    if (hasStaffSetup) {
        const passwordHash = await hashPassword(INITIAL_STAFF_PASSWORD);
        await db.query(`
            INSERT IGNORE INTO TaiKhoan (HoTen, Email, SoDienThoai, MatKhau, VaiTro)
            VALUES (?, ?, ?, ?, 'nhan_vien')
        `, [
            INITIAL_STAFF_NAME.trim(),
            INITIAL_STAFF_EMAIL.trim().toLowerCase(),
            null,
            passwordHash
        ]);
    }
};

const createCustomer = async ({
    fullName,
    email,
    phone,
    dateOfBirth,
    gender,
    passwordHash
}) => {
    await ensureAuthSchema();
    const [result] = await db.query(`
        INSERT INTO TaiKhoan
            (HoTen, Email, SoDienThoai, NgaySinh, GioiTinh, MatKhau, VaiTro)
        VALUES (?, ?, ?, ?, ?, ?, 'khach_hang')
    `, [fullName, email, phone, dateOfBirth || null, gender || null, passwordHash]);

    return result.insertId;
};

const findCustomerByIdentifier = async (identifier) => {
    await ensureAuthSchema();
    const [rows] = await db.query(`
        SELECT MaTK, HoTen, Email, SoDienThoai, MatKhau, VaiTro, TrangThai
        FROM TaiKhoan
        WHERE VaiTro = 'khach_hang' AND (Email = ? OR SoDienThoai = ?)
        LIMIT 1
    `, [identifier, identifier]);

    return rows[0] || null;
};

const findStaffByIdentifier = async (identifier) => {
    await ensureAuthSchema();
    const [rows] = await db.query(`
        SELECT MaTK, HoTen, Email, SoDienThoai, MatKhau, VaiTro, TrangThai
        FROM TaiKhoan
        WHERE VaiTro = 'nhan_vien' AND (Email = ? OR CAST(MaTK AS CHAR) = ?)
        LIMIT 1
    `, [identifier, identifier]);

    return rows[0] || null;
};

const findAccountById = async (id) => {
    await ensureAuthSchema();
    const [rows] = await db.query(`
        SELECT MaTK, HoTen, Email, SoDienThoai, VaiTro, TrangThai
        FROM TaiKhoan
        WHERE MaTK = ?
        LIMIT 1
    `, [id]);

    return rows[0] || null;
};

module.exports = {
    createCustomer,
    ensureAuthSchema,
    findAccountById,
    findCustomerByIdentifier,
    findStaffByIdentifier
};
