const db = require("../config/database");

const getProductReviews = async (productId) => {
    const [[summary]] = await db.query(`
        SELECT
            COUNT(*) AS SoLuong,
            COALESCE(AVG(SoSao), 0) AS DiemTrungBinh,
            SUM(SoSao = 5) AS NamSao,
            SUM(SoSao = 4) AS BonSao,
            SUM(SoSao = 3) AS BaSao,
            SUM(SoSao = 2) AS HaiSao,
            SUM(SoSao = 1) AS MotSao
        FROM danhgiasanpham
        WHERE MaSP = ?
    `, [productId]);

    const [reviews] = await db.query(`
        SELECT dg.MaDG, dg.SoSao, dg.NoiDung,
            dg.NgayTao, dg.NgayCapNhat,
            tk.HoTen AS TenKhachHang
        FROM danhgiasanpham dg
        INNER JOIN taikhoan tk ON tk.MaTK = dg.MaTK
        WHERE dg.MaSP = ?
        ORDER BY dg.NgayTao DESC, dg.MaDG DESC
        LIMIT 100
    `, [productId]);

    return { summary, reviews };
};

const getCustomerProductReview = async (productId, account) => {
    const [rows] = await db.query(`
        SELECT MaDG, SoSao, NoiDung, NgayTao, NgayCapNhat
        FROM danhgiasanpham
        WHERE MaSP = ? AND MaTK = ?
        ORDER BY NgayTao DESC, MaDG DESC
        LIMIT 1
    `, [productId, account.MaTK]);

    return rows[0] || null;
};

const saveCustomerProductReview = async (
    productId,
    account,
    rating,
    content,
) => {
    await db.query(`
        INSERT INTO danhgiasanpham (MaSP, MaTK, SoSao, NoiDung)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            SoSao = VALUES(SoSao),
            NoiDung = VALUES(NoiDung),
            NgayCapNhat = CURRENT_TIMESTAMP
    `, [productId, account.MaTK, rating, content || null]);

    return getCustomerProductReview(productId, account);
};

const deleteReviewsForProduct = async (connection, productId) => {
    await connection.query(
        "DELETE FROM danhgiasanpham WHERE MaSP = ?",
        [productId]
    );
};

module.exports = {
    deleteReviewsForProduct,
    getCustomerProductReview,
    getProductReviews,
    saveCustomerProductReview
};
