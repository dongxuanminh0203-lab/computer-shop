const db = require("../config/database");

// Lấy danh mục
// Có thể lọc theo hãng bằng MaHang
const getAllCategories = async (maHang = null) => {
    let sql = `
        SELECT
            dm.MaDM,
            dm.MaHang,
            dm.TenDM,
            dm.MoTa,
            h.TenHang
        FROM DanhMuc dm
        INNER JOIN Hang h
            ON dm.MaHang = h.MaHang
    `;

    const params = [];

    if (maHang) {
        sql += ` WHERE dm.MaHang = ?`;
        params.push(maHang);
    }

    sql += ` ORDER BY dm.TenDM ASC`;

    const [rows] = await db.query(sql, params);

    return rows;
};

const getCategoryById = async (id) => {
    const [rows] = await db.query(`
        SELECT
            dm.MaDM,
            dm.MaHang,
            dm.TenDM,
            dm.MoTa,
            h.TenHang
        FROM DanhMuc dm
        INNER JOIN Hang h ON dm.MaHang = h.MaHang
        WHERE dm.MaDM = ?
    `, [id]);

    return rows[0] || null;
};

const createCategory = async ({ MaHang, TenDM, MoTa }) => {
    const [result] = await db.query(
        "INSERT INTO DanhMuc (MaHang, TenDM, MoTa) VALUES (?, ?, ?)",
        [MaHang, TenDM, MoTa]
    );

    return getCategoryById(result.insertId);
};

const updateCategory = async (id, { MaHang, TenDM, MoTa }) => {
    const currentCategory = await getCategoryById(id);
    if (!currentCategory) {
        return null;
    }

    if (Number(currentCategory.MaHang) !== MaHang) {
        const [products] = await db.query(
            "SELECT COUNT(*) AS total FROM SanPham WHERE MaDM = ?",
            [id]
        );
        if (Number(products[0].total) > 0) {
            const error = new Error(
                "Không thể chuyển danh mục sang hãng khác khi đang có sản phẩm sử dụng."
            );
            error.code = "CATALOG_IN_USE";
            throw error;
        }
    }

    await db.query(`
        UPDATE DanhMuc
        SET MaHang = ?, TenDM = ?, MoTa = ?
        WHERE MaDM = ?
    `, [MaHang, TenDM, MoTa, id]);

    return getCategoryById(id);
};

const deleteCategory = async (id) => {
    const [products] = await db.query(
        "SELECT COUNT(*) AS total FROM SanPham WHERE MaDM = ?",
        [id]
    );
    if (Number(products[0].total) > 0) {
        const error = new Error("Không thể xóa danh mục đang có sản phẩm.");
        error.code = "CATALOG_IN_USE";
        throw error;
    }

    const [result] = await db.query(
        "DELETE FROM DanhMuc WHERE MaDM = ?",
        [id]
    );

    return result.affectedRows > 0;
};

module.exports = {
    createCategory,
    deleteCategory,
    getAllCategories,
    getCategoryById,
    updateCategory
};