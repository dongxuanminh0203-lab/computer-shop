const db = require("../config/database");

let schemaPromise;

const ensureCustomerAccountSchema = () => {
    if (!schemaPromise) {
        schemaPromise = initializeCustomerAccountSchema().catch((error) => {
            schemaPromise = undefined;
            throw error;
        });
    }

    return schemaPromise;
};

const initializeCustomerAccountSchema = async () => {
    await db.query(`
        CREATE TABLE IF NOT EXISTS DiaChiKhachHang (
            MaDC BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            MaTK BIGINT UNSIGNED NOT NULL,
            HoTenNguoiNhan VARCHAR(150) NOT NULL,
            SoDienThoai VARCHAR(20) NOT NULL,
            DiaChi VARCHAR(500) NOT NULL,
            MacDinh TINYINT(1) NOT NULL DEFAULT 0,
            NgayTao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (MaDC),
            KEY idx_diachi_taikhoan (MaTK, MacDinh, MaDC)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await db.query(`
        CREATE TABLE IF NOT EXISTS SanPhamYeuThich (
            MaTK BIGINT UNSIGNED NOT NULL,
            MaSP BIGINT UNSIGNED NOT NULL,
            NgayTao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (MaTK, MaSP),
            KEY idx_yeuthich_sanpham (MaSP)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
};

const getAddresses = async (accountId) => {
    await ensureCustomerAccountSchema();
    const [rows] = await db.query(`
        SELECT MaDC, HoTenNguoiNhan, SoDienThoai, DiaChi, MacDinh
        FROM DiaChiKhachHang
        WHERE MaTK = ?
        ORDER BY MacDinh DESC, MaDC DESC
    `, [accountId]);

    return rows.map((address) => ({
        ...address,
        MaDC: Number(address.MaDC),
        MacDinh: Boolean(address.MacDinh),
    }));
};

const saveAddress = async (accountId, addressId, {
    recipientName,
    phone,
    address,
    isDefault,
}) => {
    await ensureCustomerAccountSchema();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        if (addressId) {
            const [existing] = await connection.query(`
                SELECT MaDC
                FROM DiaChiKhachHang
                WHERE MaTK = ? AND MaDC = ?
                FOR UPDATE
            `, [accountId, addressId]);
            if (!existing[0]) {
                await connection.rollback();
                return false;
            }
        }

        const [countRows] = await connection.query(
            "SELECT COUNT(*) AS Total FROM DiaChiKhachHang WHERE MaTK = ?",
            [accountId],
        );
        const shouldBeDefault = Boolean(isDefault) || Number(countRows[0].Total) === 0;
        if (shouldBeDefault) {
            await connection.query(
                "UPDATE DiaChiKhachHang SET MacDinh = 0 WHERE MaTK = ?",
                [accountId],
            );
        }

        if (addressId) {
            await connection.query(`
                UPDATE DiaChiKhachHang
                SET HoTenNguoiNhan = ?, SoDienThoai = ?, DiaChi = ?,
                    MacDinh = IF(?, 1, MacDinh)
                WHERE MaTK = ? AND MaDC = ?
            `, [
                recipientName,
                phone,
                address,
                shouldBeDefault,
                accountId,
                addressId,
            ]);
        } else {
            await connection.query(`
                INSERT INTO DiaChiKhachHang
                    (MaTK, HoTenNguoiNhan, SoDienThoai, DiaChi, MacDinh)
                VALUES (?, ?, ?, ?, ?)
            `, [
                accountId,
                recipientName,
                phone,
                address,
                shouldBeDefault,
            ]);
        }

        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const deleteAddress = async (accountId, addressId) => {
    await ensureCustomerAccountSchema();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [rows] = await connection.query(`
            SELECT MaDC, MacDinh
            FROM DiaChiKhachHang
            WHERE MaTK = ? AND MaDC = ?
            FOR UPDATE
        `, [accountId, addressId]);
        if (!rows[0]) {
            await connection.rollback();
            return false;
        }

        await connection.query(
            "DELETE FROM DiaChiKhachHang WHERE MaTK = ? AND MaDC = ?",
            [accountId, addressId],
        );

        if (rows[0].MacDinh) {
            const [nextAddress] = await connection.query(`
                SELECT MaDC
                FROM DiaChiKhachHang
                WHERE MaTK = ?
                ORDER BY MaDC DESC
                LIMIT 1
            `, [accountId]);
            if (nextAddress[0]) {
                await connection.query(
                    "UPDATE DiaChiKhachHang SET MacDinh = 1 WHERE MaDC = ?",
                    [nextAddress[0].MaDC],
                );
            }
        }

        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const getFavoriteProducts = async (accountId) => {
    await ensureCustomerAccountSchema();
    const [rows] = await db.query(`
        SELECT sp.MaSP, sp.MaSKU, sp.TenSP, sp.GiaBan, sp.SoLuongTon,
            (
                SELECT CASE
                    WHEN ha.DuLieuAnh IS NOT NULL
                        THEN CONCAT('/api/products/', sp.MaSP, '/images/', ha.MaHA)
                    ELSE ha.DuongDan
                END
                FROM HinhAnh ha
                WHERE ha.MaSP = sp.MaSP
                ORDER BY ha.LaAnhChinh DESC, ha.MaHA ASC
                LIMIT 1
            ) AS AnhChinh
        FROM SanPhamYeuThich sy
        INNER JOIN SanPham sp ON sp.MaSP = sy.MaSP
        WHERE sy.MaTK = ?
        ORDER BY sy.NgayTao DESC, sy.MaSP DESC
    `, [accountId]);

    return rows.map((product) => ({
        ...product,
        MaSP: Number(product.MaSP),
        GiaBan: Number(product.GiaBan),
        SoLuongTon: Number(product.SoLuongTon),
    }));
};

const isFavoriteProduct = async (accountId, productId) => {
    await ensureCustomerAccountSchema();
    const [rows] = await db.query(`
        SELECT 1
        FROM SanPhamYeuThich
        WHERE MaTK = ? AND MaSP = ?
        LIMIT 1
    `, [accountId, productId]);

    return Boolean(rows[0]);
};

const addFavoriteProduct = async (accountId, productId) => {
    await ensureCustomerAccountSchema();
    const [products] = await db.query(
        "SELECT MaSP FROM SanPham WHERE MaSP = ? LIMIT 1",
        [productId],
    );
    if (!products[0]) {
        return false;
    }

    await db.query(`
        INSERT IGNORE INTO SanPhamYeuThich (MaTK, MaSP)
        VALUES (?, ?)
    `, [accountId, productId]);
    return true;
};

const removeFavoriteProduct = async (accountId, productId) => {
    await ensureCustomerAccountSchema();
    await db.query(
        "DELETE FROM SanPhamYeuThich WHERE MaTK = ? AND MaSP = ?",
        [accountId, productId],
    );
};

module.exports = {
    addFavoriteProduct,
    deleteAddress,
    getAddresses,
    getFavoriteProducts,
    isFavoriteProduct,
    removeFavoriteProduct,
    saveAddress,
};
