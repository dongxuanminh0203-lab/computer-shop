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

module.exports = {
    getAllCategories
};