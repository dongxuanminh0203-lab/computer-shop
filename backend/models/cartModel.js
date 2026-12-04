const db = require("../config/database");
const { ensureColorTables } = require("./productColorModel");

const createCartError = (code, message) => {
    const error = new Error(message);
    error.code = code;
    return error;
};

const getCustomerId = async (connection, account) => {
    const [rows] = await connection.query(`
        SELECT MaKH
        FROM khachhang
        WHERE LOWER(Email) = LOWER(?) AND TrangThai = 'HoatDong'
        LIMIT 1
    `, [account.Email]);

    if (!rows[0]) {
        throw createCartError(
            "CART_CUSTOMER_NOT_FOUND",
            "Không tìm thấy hồ sơ khách hàng cho tài khoản này.",
        );
    }

    return rows[0].MaKH;
};

const getOrCreateCartId = async (connection, customerId) => {
    await connection.query(`
        INSERT INTO giohang (MaKH, NgayCapNhat)
        VALUES (?, NOW())
        ON DUPLICATE KEY UPDATE MaGH = LAST_INSERT_ID(MaGH)
    `, [customerId]);

    const [rows] = await connection.query(
        "SELECT MaGH FROM giohang WHERE MaKH = ? LIMIT 1",
        [customerId],
    );

    return rows[0].MaGH;
};

const getProductForCart = async (connection, productId) => {
    const [rows] = await connection.query(`
        SELECT MaSP, SoLuongTon, TrangThai
        FROM sanpham
        WHERE MaSP = ?
        FOR UPDATE
    `, [productId]);

    const product = rows[0];
    if (!product) {
        throw createCartError("CART_PRODUCT_NOT_FOUND", "Sản phẩm không tồn tại.");
    }

    if (!["ConHang", "SapHet"].includes(product.TrangThai) ||
        Number(product.SoLuongTon) < 1) {
        throw createCartError("CART_PRODUCT_UNAVAILABLE", "Sản phẩm hiện không còn hàng.");
    }

    return product;
};

const getCart = async (account) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        const customerId = await getCustomerId(connection, account);
        const cartId = await getOrCreateCartId(connection, customerId);
        const [rows] = await connection.query(`
            SELECT
                sp.MaSP,
                sp.TenSP,
                COALESCE(pms.GiaBan, color.GiaBan, sp.GiaBan) AS GiaBan,
                sp.SoLuongTon,
                cgh.SoLuong,
                COALESCE(pms.MaMau, color.MaMau) AS MaMau,
                COALESCE(pms.TenMau, color.TenMau) AS TenMau,
                (
                    SELECT CASE
                        WHEN pms.MaMau IS NOT NULL
                            THEN pms.Anh
                        WHEN color.Anh IS NOT NULL
                            THEN color.Anh
                        WHEN ha.DuLieuAnh IS NOT NULL
                            THEN CONCAT('/api/products/', sp.MaSP, '/images/', ha.MaHA)
                        ELSE ha.DuongDan
                    END
                    FROM hinhanh ha
                    WHERE ha.MaSP = sp.MaSP
                    ORDER BY ha.LaAnhChinh DESC, ha.MaHA ASC
                    LIMIT 1
                ) AS AnhChinh
            FROM chitietgiohang cgh
            INNER JOIN sanpham sp ON sp.MaSP = cgh.MaSP
            LEFT JOIN ChiTietGioHangMauSac color
                ON color.MaGH = cgh.MaGH AND color.MaSP = cgh.MaSP
            LEFT JOIN SanPhamMauSac pms
                ON pms.MaMau = color.MaMau AND pms.MaSP = cgh.MaSP
            WHERE cgh.MaGH = ?
            ORDER BY sp.TenSP
        `, [cartId]);

        return rows.map((item) => ({
            ...item,
            MaSP: Number(item.MaSP),
            GiaBan: Number(item.GiaBan),
            SoLuongTon: Number(item.SoLuongTon),
            SoLuong: Number(item.SoLuong),
            MaMau: item.MaMau == null ? null : Number(item.MaMau),
        }));
    } finally {
        connection.release();
    }
};

const addItem = async (account, productId, quantity, colorId = null) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = await getCustomerId(connection, account);
        const cartId = await getOrCreateCartId(connection, customerId);
        const product = await getProductForCart(connection, productId);
        const [colors] = await connection.query(`
            SELECT MaMau, TenMau, GiaBan, Anh
            FROM SanPhamMauSac
            WHERE MaSP = ?
            ORDER BY MaMau
        `, [productId]);
        const selectedColor = colorId == null
            ? null
            : colors.find((color) => Number(color.MaMau) === colorId);
        if ((colors.length > 0 && !selectedColor) ||
            (colorId != null && !selectedColor)) {
            throw createCartError(
                colorId == null ? "CART_COLOR_REQUIRED" : "CART_COLOR_INVALID",
                colorId == null
                    ? "Vui lòng chọn màu sắc cho sản phẩm."
                    : "Màu sắc đã chọn không còn khả dụng.",
            );
        }
        const [existingItems] = await connection.query(`
            SELECT cgh.SoLuong, selected.MaMau
            FROM chitietgiohang cgh
            LEFT JOIN ChiTietGioHangMauSac selected
                ON selected.MaGH = cgh.MaGH AND selected.MaSP = cgh.MaSP
            WHERE cgh.MaGH = ? AND cgh.MaSP = ?
            FOR UPDATE
        `, [cartId, productId]);
        if (existingItems[0] &&
            (existingItems[0].MaMau == null ? null : Number(existingItems[0].MaMau)) !==
                (selectedColor ? Number(selectedColor.MaMau) : null)) {
            throw createCartError(
                "CART_COLOR_CONFLICT",
                "Giỏ hàng đã có sản phẩm này với màu khác. Hãy xóa sản phẩm cũ trước khi chọn màu mới.",
            );
        }
        const nextQuantity = Number(existingItems[0]?.SoLuong || 0) + quantity;

        if (nextQuantity > Number(product.SoLuongTon)) {
            throw createCartError(
                "CART_STOCK_LIMIT",
                "Số lượng trong giỏ hàng vượt quá số lượng tồn kho.",
            );
        }

        await connection.query(`
            INSERT INTO chitietgiohang (MaGH, MaSP, SoLuong)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE SoLuong = VALUES(SoLuong)
        `, [cartId, productId, nextQuantity]);
        if (selectedColor) {
            await connection.query(`
                INSERT INTO ChiTietGioHangMauSac
                    (MaGH, MaSP, MaMau, TenMau, GiaBan, Anh)
                VALUES (?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    MaMau = VALUES(MaMau),
                    TenMau = VALUES(TenMau),
                    GiaBan = VALUES(GiaBan),
                    Anh = VALUES(Anh)
            `, [cartId, productId, selectedColor.MaMau, selectedColor.TenMau, selectedColor.GiaBan, selectedColor.Anh]);
        } else {
            await connection.query(
                "DELETE FROM ChiTietGioHangMauSac WHERE MaGH = ? AND MaSP = ?",
                [cartId, productId],
            );
        }
        await connection.query(
            "UPDATE giohang SET NgayCapNhat = NOW() WHERE MaGH = ?",
            [cartId],
        );
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return getCart(account);
};

const updateItemQuantity = async (account, productId, quantity) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = await getCustomerId(connection, account);
        const cartId = await getOrCreateCartId(connection, customerId);
        const product = await getProductForCart(connection, productId);

        if (quantity > Number(product.SoLuongTon)) {
            throw createCartError(
                "CART_STOCK_LIMIT",
                "Số lượng trong giỏ hàng vượt quá số lượng tồn kho.",
            );
        }

        const [existingItems] = await connection.query(`
            SELECT MaSP
            FROM chitietgiohang
            WHERE MaGH = ? AND MaSP = ?
            FOR UPDATE
        `, [cartId, productId]);

        if (!existingItems[0]) {
            throw createCartError(
                "CART_ITEM_NOT_FOUND",
                "Không tìm thấy sản phẩm trong giỏ hàng.",
            );
        }

        await connection.query(`
            UPDATE chitietgiohang
            SET SoLuong = ?
            WHERE MaGH = ? AND MaSP = ?
        `, [quantity, cartId, productId]);

        await connection.query(
            "UPDATE giohang SET NgayCapNhat = NOW() WHERE MaGH = ?",
            [cartId],
        );
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return getCart(account);
};

const removeItem = async (account, productId) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = await getCustomerId(connection, account);
        const cartId = await getOrCreateCartId(connection, customerId);
        await connection.query(
            "DELETE FROM chitietgiohang WHERE MaGH = ? AND MaSP = ?",
            [cartId, productId],
        );
        await connection.query(
            "DELETE FROM ChiTietGioHangMauSac WHERE MaGH = ? AND MaSP = ?",
            [cartId, productId],
        );
        await connection.query(
            "UPDATE giohang SET NgayCapNhat = NOW() WHERE MaGH = ?",
            [cartId],
        );
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return getCart(account);
};

const clearCart = async (account) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = await getCustomerId(connection, account);
        const cartId = await getOrCreateCartId(connection, customerId);
        await connection.query(
            "DELETE FROM chitietgiohang WHERE MaGH = ?",
            [cartId],
        );
        await connection.query(
            "DELETE FROM ChiTietGioHangMauSac WHERE MaGH = ?",
            [cartId],
        );
        await connection.query(
            "UPDATE giohang SET NgayCapNhat = NOW() WHERE MaGH = ?",
            [cartId],
        );
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return [];
};

module.exports = {
    addItem,
    clearCart,
    getCart,
    removeItem,
    updateItemQuantity,
};
