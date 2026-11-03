const db = require("../config/database");

const getAllBrands = async () => {
    const [rows] = await db.query(`
        SELECT
            MaHang,
            TenHang,
            Logo
        FROM Hang
        ORDER BY TenHang ASC
    `);

    return rows;
};

module.exports = {
    getAllBrands
};