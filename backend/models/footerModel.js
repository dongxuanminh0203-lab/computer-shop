const db = require("../config/database");

const defaultLinks = [
    { TieuDe: "Trang chủ", DuongDan: "/" },
    { TieuDe: "Sản phẩm", DuongDan: "/products" },
    { TieuDe: "Giỏ hàng", DuongDan: "/cart" },
    { TieuDe: "Đăng nhập", DuongDan: "/login" }
];

let schemaPromise;

const ensureFooterSchema = () => {
    if (!schemaPromise) {
        schemaPromise = initializeFooterSchema().catch((error) => {
            schemaPromise = undefined;
            throw error;
        });
    }

    return schemaPromise;
};

const initializeFooterSchema = async () => {
    await db.query(`
        CREATE TABLE IF NOT EXISTS CauHinhFooter (
            MaCauHinh TINYINT UNSIGNED NOT NULL,
            TenCuaHang VARCHAR(100) NOT NULL,
            MoTa VARCHAR(500) NOT NULL,
            Email VARCHAR(254) NOT NULL,
            DienThoai VARCHAR(50) NOT NULL,
            DiaChi VARCHAR(255) NOT NULL,
            BanQuyen VARCHAR(200) NOT NULL,
            LienKet JSON NOT NULL,
            NgayCapNhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (MaCauHinh)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
        INSERT IGNORE INTO CauHinhFooter
            (MaCauHinh, TenCuaHang, MoTa, Email, DienThoai, DiaChi, BanQuyen, LienKet)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?)
    `, [
        "ComputerShop",
        "Website bán máy tính, laptop và phụ kiện công nghệ.",
        "support@computershop.vn",
        "0123 456 789",
        "Việt Nam",
        "© 2026 ComputerShop. All rights reserved.",
        JSON.stringify(defaultLinks)
    ]);
};

const normalizeSettings = (row) => ({
    TenCuaHang: row.TenCuaHang,
    MoTa: row.MoTa,
    Email: row.Email,
    DienThoai: row.DienThoai,
    DiaChi: row.DiaChi,
    BanQuyen: row.BanQuyen,
    LienKet: typeof row.LienKet === "string"
        ? JSON.parse(row.LienKet)
        : row.LienKet
});

const getFooterSettings = async () => {
    await ensureFooterSchema();
    const [rows] = await db.query(`
        SELECT TenCuaHang, MoTa, Email, DienThoai, DiaChi, BanQuyen, LienKet
        FROM CauHinhFooter
        WHERE MaCauHinh = 1
    `);

    if (!rows[0]) {
        throw new Error("Không tìm thấy cấu hình footer mặc định.");
    }

    return normalizeSettings(rows[0]);
};

const updateFooterSettings = async (settings) => {
    await ensureFooterSchema();
    await db.query(`
        UPDATE CauHinhFooter
        SET TenCuaHang = ?, MoTa = ?, Email = ?, DienThoai = ?,
            DiaChi = ?, BanQuyen = ?, LienKet = ?
        WHERE MaCauHinh = 1
    `, [
        settings.TenCuaHang,
        settings.MoTa,
        settings.Email,
        settings.DienThoai,
        settings.DiaChi,
        settings.BanQuyen,
        JSON.stringify(settings.LienKet)
    ]);
    return settings;
};

module.exports = {
    getFooterSettings,
    updateFooterSettings
};
