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
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [result] = await connection.query(`
            INSERT INTO TaiKhoan
                (HoTen, Email, SoDienThoai, NgaySinh, GioiTinh, MatKhau, VaiTro)
            VALUES (?, ?, ?, ?, ?, ?, 'khach_hang')
        `, [fullName, email, phone, dateOfBirth || null, gender || null, passwordHash]);

        const legacyGender = gender === "Nữ"
            ? "Nu"
            : gender === "Khác"
                ? "Khac"
                : gender || null;
        await connection.query(`
            INSERT INTO khachhang
                (HoTen, Email, SDT, MatKhau, NgaySinh, GioiTinh)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            fullName,
            email,
            phone || null,
            passwordHash,
            dateOfBirth || null,
            legacyGender,
        ]);
        await connection.commit();

        return result.insertId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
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
        SELECT MaTK, HoTen, Email, SoDienThoai,
            DATE_FORMAT(NgaySinh, '%Y-%m-%d') AS NgaySinh,
            GioiTinh, VaiTro, TrangThai
        FROM TaiKhoan
        WHERE MaTK = ?
        LIMIT 1
    `, [id]);

    return rows[0] || null;
};

const updateCustomerProfile = async (id, {
    fullName,
    phone,
    dateOfBirth,
    gender
}) => {
    await ensureAuthSchema();
    await db.query(`
        UPDATE TaiKhoan
        SET HoTen = ?, SoDienThoai = ?, NgaySinh = ?, GioiTinh = ?
        WHERE MaTK = ? AND VaiTro = 'khach_hang'
    `, [fullName, phone, dateOfBirth || null, gender || null, id]);
};

const findCustomerPasswordById = async (id) => {
    await ensureAuthSchema();
    const [rows] = await db.query(`
        SELECT Email, MatKhau
        FROM TaiKhoan
        WHERE MaTK = ? AND VaiTro = 'khach_hang'
        LIMIT 1
    `, [id]);

    return rows[0] || null;
};

const updateCustomerPassword = async (id, email, passwordHash) => {
    await ensureAuthSchema();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query(`
            UPDATE TaiKhoan
            SET MatKhau = ?
            WHERE MaTK = ? AND VaiTro = 'khach_hang'
        `, [passwordHash, id]);
        await connection.query(`
            UPDATE khachhang
            SET MatKhau = ?
            WHERE LOWER(Email) = LOWER(?)
        `, [passwordHash, email]);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = {
    createCustomer,
    ensureAuthSchema,
    findAccountById,
    findCustomerByIdentifier,
    findCustomerPasswordById,
    findStaffByIdentifier,
    updateCustomerPassword,
    updateCustomerProfile
};
