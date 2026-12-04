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
            CapDo ENUM('quan_ly', 'nhan_vien') NOT NULL DEFAULT 'nhan_vien',
            TrangThai ENUM('hoat_dong', 'vo_hieu_hoa') NOT NULL DEFAULT 'hoat_dong',
            NgayTao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (MaTK),
            UNIQUE KEY uq_taikhoan_email (Email),
            UNIQUE KEY uq_taikhoan_sodienthoai (SoDienThoai),
            KEY idx_taikhoan_vaitro (VaiTro)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [staffLevelColumns] = await db.query(`
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'TaiKhoan'
            AND COLUMN_NAME = 'CapDo'
    `);
    if (staffLevelColumns.length === 0) {
        await db.query(`
            ALTER TABLE TaiKhoan
            ADD COLUMN CapDo ENUM('quan_ly', 'nhan_vien') NOT NULL DEFAULT 'nhan_vien'
        `);
        if (!process.env.INITIAL_STAFF_EMAIL) {
            await db.query(`
                UPDATE TaiKhoan
                SET CapDo = 'quan_ly'
                WHERE VaiTro = 'nhan_vien'
                ORDER BY MaTK
                LIMIT 1
            `);
        }
    }

    const { INITIAL_STAFF_EMAIL, INITIAL_STAFF_PASSWORD, INITIAL_STAFF_NAME } = process.env;
    const hasStaffSetup = INITIAL_STAFF_EMAIL && INITIAL_STAFF_PASSWORD && INITIAL_STAFF_NAME;

    if (hasStaffSetup) {
        const passwordHash = await hashPassword(INITIAL_STAFF_PASSWORD);
        await db.query(`
            INSERT IGNORE INTO TaiKhoan (HoTen, Email, SoDienThoai, MatKhau, VaiTro, CapDo)
            VALUES (?, ?, ?, ?, 'nhan_vien', 'quan_ly')
        `, [
            INITIAL_STAFF_NAME.trim(),
            INITIAL_STAFF_EMAIL.trim().toLowerCase(),
            null,
            passwordHash
        ]);
    }
    if (INITIAL_STAFF_EMAIL) {
        await db.query(`
            UPDATE TaiKhoan
            SET CapDo = 'quan_ly'
            WHERE LOWER(Email) = LOWER(?) AND VaiTro = 'nhan_vien'
        `, [INITIAL_STAFF_EMAIL.trim()]);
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
        SELECT MaTK, HoTen, Email, SoDienThoai, MatKhau, VaiTro, CapDo, TrangThai
        FROM TaiKhoan
        WHERE VaiTro = 'khach_hang' AND (Email = ? OR SoDienThoai = ?)
        LIMIT 1
    `, [identifier, identifier]);

    return rows[0] || null;
};

const findStaffByIdentifier = async (identifier) => {
    await ensureAuthSchema();
    const [rows] = await db.query(`
        SELECT MaTK, HoTen, Email, SoDienThoai, MatKhau, VaiTro, CapDo, TrangThai
        FROM TaiKhoan
        WHERE VaiTro = 'nhan_vien' AND (Email = ? OR CAST(MaTK AS CHAR) = ?)
        LIMIT 1
    `, [identifier, identifier]);

    return rows[0] || null;
};

const findAccountById = async (id) => {
    await ensureAuthSchema();
    const [rows] = await db.query(`
        SELECT MaTK, HoTen, Email, SoDienThoai, CapDo,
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

const listAccountsByRole = async (role, search = "") => {
    await ensureAuthSchema();
    const cleanSearch = search.trim();
    const conditions = ["VaiTro = ?"];
    const params = [role];

    if (cleanSearch) {
        conditions.push("(HoTen LIKE ? OR Email LIKE ? OR SoDienThoai LIKE ? OR CAST(MaTK AS CHAR) LIKE ?)");
        const keyword = `%${cleanSearch}%`;
        params.push(keyword, keyword, keyword, keyword);
    }

    const [rows] = await db.query(`
        SELECT MaTK, HoTen, Email, SoDienThoai, CapDo,
            DATE_FORMAT(NgaySinh, '%Y-%m-%d') AS NgaySinh,
            GioiTinh, VaiTro, TrangThai, NgayTao
        FROM TaiKhoan
        WHERE ${conditions.join(" AND ")}
        ORDER BY NgayTao DESC, MaTK DESC
    `, params);

    return rows;
};

const createManagedAccount = async ({
    fullName,
    email,
    phone,
    dateOfBirth,
    gender,
    passwordHash,
    role,
    staffLevel
}) => {
    await ensureAuthSchema();
    const [result] = await db.query(`
        INSERT INTO TaiKhoan
            (HoTen, Email, SoDienThoai, NgaySinh, GioiTinh, MatKhau, VaiTro, CapDo)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        fullName,
        email,
        phone || null,
        dateOfBirth || null,
        gender || null,
        passwordHash,
        role,
        role === "nhan_vien" ? staffLevel : "nhan_vien",
    ]);

    if (role === "khach_hang") {
        await db.query(`
            INSERT INTO khachhang
                (HoTen, Email, SDT, MatKhau, NgaySinh, GioiTinh)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            fullName,
            email,
            phone || null,
            passwordHash,
            dateOfBirth || null,
            gender === "Nữ" ? "Nu" : gender === "Khác" ? "Khac" : gender || null,
        ]);
    }

    return result.insertId;
};

const updateManagedAccount = async (id, role, {
    fullName,
    email,
    phone,
    dateOfBirth,
    gender,
    staffLevel
}) => {
    await ensureAuthSchema();
    const [result] = await db.query(`
        UPDATE TaiKhoan
        SET HoTen = ?, Email = ?, SoDienThoai = ?, NgaySinh = ?, GioiTinh = ?,
            CapDo = COALESCE(?, CapDo)
        WHERE MaTK = ? AND VaiTro = ?
    `, [
        fullName,
        email,
        phone || null,
        dateOfBirth || null,
        gender || null,
        staffLevel || null,
        id,
        role,
    ]);

    return result.affectedRows > 0;
};

const updateManagedAccountStatus = async (id, role, status) => {
    await ensureAuthSchema();
    const [result] = await db.query(`
        UPDATE TaiKhoan
        SET TrangThai = ?
        WHERE MaTK = ? AND VaiTro = ?
    `, [status, id, role]);

    return result.affectedRows > 0;
};

const deleteManagedStaff = async (id) => {
    await ensureAuthSchema();
    const [result] = await db.query(`
        DELETE FROM TaiKhoan
        WHERE MaTK = ? AND VaiTro = 'nhan_vien'
    `, [id]);

    return result.affectedRows > 0;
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
    createManagedAccount,
    createCustomer,
    deleteManagedStaff,
    ensureAuthSchema,
    findAccountById,
    findCustomerByIdentifier,
    findCustomerPasswordById,
    findStaffByIdentifier,
    listAccountsByRole,
    updateCustomerPassword,
    updateCustomerProfile,
    updateManagedAccount,
    updateManagedAccountStatus
};
