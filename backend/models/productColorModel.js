const db = require("../config/database");

let colorTablesReady;

const ensureColorTables = () => {
    if (!colorTablesReady) {
        colorTablesReady = (async () => {
            await db.query(`
        CREATE TABLE IF NOT EXISTS SanPhamMauSac (
            MaMau BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            MaSP BIGINT UNSIGNED NOT NULL,
            TenMau VARCHAR(50) NOT NULL,
            GiaBan DECIMAL(12,2) NOT NULL,
            Anh VARCHAR(1000) NULL,
            PRIMARY KEY (MaMau),
            KEY idx_sanpham_mausac_product (MaSP)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            `);
            await db.query(`
        CREATE TABLE IF NOT EXISTS ChiTietGioHangMauSac (
            MaGH BIGINT UNSIGNED NOT NULL,
            MaSP BIGINT UNSIGNED NOT NULL,
            MaMau BIGINT UNSIGNED NULL,
            TenMau VARCHAR(50) NULL,
            GiaBan DECIMAL(12,2) NULL,
            Anh VARCHAR(1000) NULL,
            PRIMARY KEY (MaGH, MaSP)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            `);
            await db.query(`
        CREATE TABLE IF NOT EXISTS ChiTietDonHangMauSac (
            MaDH BIGINT UNSIGNED NOT NULL,
            MaSP BIGINT UNSIGNED NOT NULL,
            MaMau BIGINT UNSIGNED NULL,
            TenMau VARCHAR(50) NOT NULL,
            Anh VARCHAR(1000) NULL,
            PRIMARY KEY (MaDH, MaSP)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            `);
        })().catch((error) => {
            colorTablesReady = undefined;
            throw error;
        });
    }
    return colorTablesReady;
};

const listColorOptions = async (productId, connection = db) => {
    const [rows] = await connection.query(`
        SELECT MaMau, MaSP, TenMau, GiaBan, Anh
        FROM SanPhamMauSac
        WHERE MaSP = ?
        ORDER BY MaMau
    `, [productId]);
    return rows.map((row) => ({
        ...row,
        MaMau: Number(row.MaMau),
        MaSP: Number(row.MaSP),
        GiaBan: Number(row.GiaBan),
    }));
};

const syncColorOptions = async (connection, productId, options, uploadedImageUrls) => {
    const [existingRows] = await connection.query(
        "SELECT MaMau FROM SanPhamMauSac WHERE MaSP = ?",
        [productId],
    );
    const existingIds = new Set(existingRows.map((row) => Number(row.MaMau)));
    const savedOptions = [];
    for (const option of options) {
        let image = option.Anh || null;
        const uploadMatch = typeof image === "string" && image.match(/^upload:(\d+)$/);
        if (uploadMatch) {
            image = uploadedImageUrls[Number(uploadMatch[1])];
            if (!image) {
                throw Object.assign(new Error("Ảnh màu được chọn không còn trong danh sách ảnh sản phẩm tải lên."), {
                    code: "PRODUCT_COLOR_IMAGE_INVALID",
                });
            }
        }

        if (option.MaMau) {
            if (!existingIds.has(Number(option.MaMau))) {
                throw Object.assign(new Error("Màu sản phẩm không hợp lệ."), {
                    code: "PRODUCT_COLOR_INVALID",
                });
            }
            await connection.query(`
                UPDATE SanPhamMauSac
                SET TenMau = ?, GiaBan = ?, Anh = ?
                WHERE MaMau = ? AND MaSP = ?
            `, [option.TenMau, option.GiaBan, image, option.MaMau, productId]);
            savedOptions.push(option.MaMau);
        } else {
            const [result] = await connection.query(`
                INSERT INTO SanPhamMauSac (MaSP, TenMau, GiaBan, Anh)
                VALUES (?, ?, ?, ?)
            `, [productId, option.TenMau, option.GiaBan, image]);
            savedOptions.push(result.insertId);
        }
    }

    if (savedOptions.length) {
        await connection.query(
            `DELETE FROM SanPhamMauSac WHERE MaSP = ? AND MaMau NOT IN (${savedOptions.map(() => "?").join(",")})`,
            [productId, ...savedOptions],
        );
    } else {
        await connection.query("DELETE FROM SanPhamMauSac WHERE MaSP = ?", [productId]);
    }
};

module.exports = {
    ensureColorTables,
    listColorOptions,
    syncColorOptions,
};
