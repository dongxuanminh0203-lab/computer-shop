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

const createBrand = async (name) => {
    const connection = await db.getConnection();
    const defaultCategories = ["Ultrabook", "Gaming", "Doanh nhân"];

    try {
        await connection.beginTransaction();

        const [result] = await connection.query(
            "INSERT INTO Hang (TenHang) VALUES (?)",
            [name]
        );
        const maHang = result.insertId;

        for (const category of defaultCategories) {
            await connection.query(
                "INSERT INTO DanhMuc (MaHang, TenDM) VALUES (?, ?)",
                [maHang, category]
            );
        }

        const [categories] = await connection.query(`
            SELECT MaDM, MaHang, TenDM, MoTa, ? AS TenHang
            FROM DanhMuc
            WHERE MaHang = ?
            ORDER BY MaDM ASC
        `, [name, maHang]);

        await connection.commit();

        return {
            brand: {
                MaHang: maHang,
                TenHang: name,
                Logo: null
            },
            categories
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const updateBrand = async (id, name) => {
    await db.query(
        "UPDATE Hang SET TenHang = ? WHERE MaHang = ?",
        [name, id]
    );

    const [rows] = await db.query(`
        SELECT MaHang, TenHang, Logo
        FROM Hang
        WHERE MaHang = ?
    `, [id]);

    return rows[0] || null;
};

const deleteBrand = async (id) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [products] = await connection.query(
            "SELECT COUNT(*) AS total FROM SanPham WHERE MaHang = ?",
            [id]
        );
        if (Number(products[0].total) > 0) {
            const error = new Error("Không thể xóa hãng đang có sản phẩm.");
            error.code = "CATALOG_IN_USE";
            throw error;
        }

        await connection.query("DELETE FROM DanhMuc WHERE MaHang = ?", [id]);
        const [result] = await connection.query(
            "DELETE FROM Hang WHERE MaHang = ?",
            [id]
        );

        await connection.commit();
        return result.affectedRows > 0;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = {
    createBrand,
    deleteBrand,
    getAllBrands,
    updateBrand
};