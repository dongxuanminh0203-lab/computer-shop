const db = require("../config/database");

// Lấy tất cả sản phẩm
const getAllProducts = async () => {
    const [rows] = await db.query(`
        SELECT
            sp.MaSP,
            sp.MaSKU,
            sp.MaHang,
            sp.MaDM,
            sp.TenSP,
            sp.MoTa,
            sp.GiaNhap,
            sp.GiaBan,
            sp.GiaCu,
            sp.SoLuongTon,
            sp.BaoHanh,
            sp.TrangThai,
            sp.NgayTao,
            h.TenHang,
            dm.TenDM,
            (
                SELECT ha.DuongDan
                FROM HinhAnh ha
                WHERE ha.MaSP = sp.MaSP
                ORDER BY ha.LaAnhChinh DESC, ha.MaHA ASC
                LIMIT 1
            ) AS AnhChinh
        FROM SanPham sp
        INNER JOIN Hang h ON sp.MaHang = h.MaHang
        INNER JOIN DanhMuc dm ON sp.MaDM = dm.MaDM
        ORDER BY sp.MaSP DESC
    `);

    return rows;
};


// Lấy sản phẩm nổi bật cho trang chủ
const getFeaturedProducts = async () => {
    const [rows] = await db.query(`
        SELECT
            sp.MaSP,
            sp.MaSKU,
            sp.MaHang,
            sp.MaDM,
            sp.TenSP,
            sp.MoTa,
            sp.GiaNhap,
            sp.GiaBan,
            sp.GiaCu,
            sp.SoLuongTon,
            sp.BaoHanh,
            sp.TrangThai,
            sp.NgayTao,
            h.TenHang,
            dm.TenDM,
            (
                SELECT ha.DuongDan
                FROM HinhAnh ha
                WHERE ha.MaSP = sp.MaSP
                ORDER BY ha.LaAnhChinh DESC, ha.MaHA ASC
                LIMIT 1
            ) AS AnhChinh
        FROM SanPham sp
        INNER JOIN Hang h ON sp.MaHang = h.MaHang
        INNER JOIN DanhMuc dm ON sp.MaDM = dm.MaDM
        WHERE sp.TrangThai IN ('ConHang', 'SapHet')
        ORDER BY sp.MaSP DESC
        LIMIT 8
    `);

    return rows;
};


// Lấy sản phẩm theo ID
const getProductById = async (id) => {
    const [rows] = await db.query(`
        SELECT
            sp.*,
            h.TenHang,
            dm.TenDM,
            (
                SELECT ha.DuongDan
                FROM HinhAnh ha
                WHERE ha.MaSP = sp.MaSP
                ORDER BY ha.LaAnhChinh DESC, ha.MaHA ASC
                LIMIT 1
            ) AS AnhChinh
        FROM SanPham sp
        INNER JOIN Hang h ON sp.MaHang = h.MaHang
        INNER JOIN DanhMuc dm ON sp.MaDM = dm.MaDM
        WHERE sp.MaSP = ?
    `, [id]);

    return rows[0];
};


// Thêm sản phẩm
const createProduct = async (productData) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const {
            MaSKU,
            MaHang,
            MaDM,
            TenSP,
            MoTa,
            GiaNhap,
            GiaBan,
            GiaCu,
            SoLuongTon,
            BaoHanh,
            TrangThai,
            DuongDanAnh
        } = productData;

        const [result] = await connection.query(
            `
            INSERT INTO SanPham
            (
                MaSKU,
                MaHang,
                MaDM,
                TenSP,
                MoTa,
                GiaNhap,
                GiaBan,
                GiaCu,
                SoLuongTon,
                BaoHanh,
                TrangThai
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                MaSKU,
                MaHang,
                MaDM,
                TenSP,
                MoTa || null,
                GiaNhap || 0,
                GiaBan,
                GiaCu || null,
                SoLuongTon || 0,
                BaoHanh || null,
                TrangThai || "ConHang"
            ]
        );

        const maSP = result.insertId;

        if (DuongDanAnh) {
            await connection.query(
                `
                INSERT INTO HinhAnh
                (MaSP, DuongDan, LaAnhChinh)
                VALUES (?, ?, 1)
                `,
                [maSP, DuongDanAnh]
            );
        }

        await connection.commit();

        return {
            MaSP: maSP
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
};


module.exports = {
    getAllProducts,
    getFeaturedProducts,
    getProductById,
    createProduct
};