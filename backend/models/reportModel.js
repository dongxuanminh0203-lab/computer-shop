const db = require("../config/database");
const authModel = require("./authModel");

const getStoreReport = async ({ startDate, endDate, groupBy }) => {
    await authModel.ensureAuthSchema();
    const dateFormat = {
        day: "%Y-%m-%d",
        month: "%Y-%m",
        year: "%Y",
    }[groupBy];
    const dateParams = [startDate, endDate];
    const orderDateFilter = "dh.NgayDat >= ? AND dh.NgayDat < DATE_ADD(?, INTERVAL 1 DAY)";

    const [[summaryRows], [trendRows], [brandRows], [productRows], [statusRows], [customerRows], [inventoryRows]] = await Promise.all([
        db.query(`
            SELECT
                COUNT(CASE WHEN dh.TrangThai <> 'DaHuy' THEN 1 END) AS orderCount,
                COALESCE(SUM(CASE WHEN dh.TrangThai <> 'DaHuy' THEN dh.TongTien ELSE 0 END), 0) AS revenue,
                COALESCE(SUM(CASE WHEN dh.TrangThai <> 'DaHuy' THEN dh.PhiVanChuyen ELSE 0 END), 0) AS shippingRevenue,
                SUM(dh.TrangThai = 'DaHuy') AS cancelledOrders
            FROM donhang dh
            WHERE ${orderDateFilter}
        `, dateParams),
        db.query(`
            SELECT
                DATE_FORMAT(dh.NgayDat, '${dateFormat}') AS period,
                COUNT(*) AS orderCount,
                COALESCE(SUM(dh.TongTien), 0) AS revenue
            FROM donhang dh
            WHERE ${orderDateFilter}
                AND dh.TrangThai <> 'DaHuy'
            GROUP BY period
            ORDER BY period
        `, dateParams),
        db.query(`
            SELECT h.TenHang AS brand,
                COALESCE(SUM(ct.SoLuong * ct.DonGia), 0) AS revenue,
                COALESCE(SUM(ct.SoLuong * (ct.DonGia - COALESCE(sp.GiaNhap, 0))), 0) AS profit,
                SUM(ct.SoLuong) AS quantity
            FROM donhang dh
            INNER JOIN chitietdonhang ct ON ct.MaDH = dh.MaDH
            INNER JOIN sanpham sp ON sp.MaSP = ct.MaSP
            INNER JOIN hang h ON h.MaHang = sp.MaHang
            WHERE ${orderDateFilter}
                AND dh.TrangThai <> 'DaHuy'
            GROUP BY h.MaHang, h.TenHang
            ORDER BY revenue DESC
            LIMIT 10
        `, dateParams),
        db.query(`
            SELECT sp.MaSP AS productId, sp.TenSP AS productName,
                h.TenHang AS brand, SUM(ct.SoLuong) AS quantity,
                COALESCE(SUM(ct.SoLuong * ct.DonGia), 0) AS revenue,
                COALESCE(SUM(ct.SoLuong * (ct.DonGia - COALESCE(sp.GiaNhap, 0))), 0) AS profit
            FROM donhang dh
            INNER JOIN chitietdonhang ct ON ct.MaDH = dh.MaDH
            INNER JOIN sanpham sp ON sp.MaSP = ct.MaSP
            INNER JOIN hang h ON h.MaHang = sp.MaHang
            WHERE ${orderDateFilter}
                AND dh.TrangThai <> 'DaHuy'
            GROUP BY sp.MaSP, sp.TenSP, h.TenHang
            ORDER BY quantity DESC, revenue DESC
            LIMIT 10
        `, dateParams),
        db.query(`
            SELECT dh.TrangThai AS status, COUNT(*) AS count
            FROM donhang dh
            WHERE ${orderDateFilter}
            GROUP BY dh.TrangThai
            ORDER BY count DESC
        `, dateParams),
        db.query(`
            SELECT
                COUNT(*) AS totalCustomers,
                SUM(NgayTao >= ? AND NgayTao < DATE_ADD(?, INTERVAL 1 DAY)) AS newCustomers
            FROM TaiKhoan
            WHERE VaiTro = 'khach_hang'
        `, dateParams),
        db.query(`
            SELECT
                COUNT(*) AS productCount,
                COALESCE(SUM(SoLuongTon), 0) AS totalStock,
                SUM(SoLuongTon > 0 AND (SoLuongTon <= 5 OR TrangThai = 'SapHet')) AS lowStock,
                SUM(SoLuongTon <= 0) AS outOfStock
            FROM sanpham
        `),
    ]);

    const [[profitRows]] = await Promise.all([
        db.query(`
            SELECT COALESCE(SUM(ct.SoLuong * (ct.DonGia - COALESCE(sp.GiaNhap, 0))), 0) AS estimatedProfit
            FROM donhang dh
            INNER JOIN chitietdonhang ct ON ct.MaDH = dh.MaDH
            INNER JOIN sanpham sp ON sp.MaSP = ct.MaSP
            WHERE ${orderDateFilter}
                AND dh.TrangThai <> 'DaHuy'
        `, dateParams),
    ]);

    const numericKeys = new Set([
        "orderCount",
        "revenue",
        "shippingRevenue",
        "cancelledOrders",
        "estimatedProfit",
        "totalCustomers",
        "newCustomers",
        "productCount",
        "totalStock",
        "lowStock",
        "outOfStock",
        "profit",
        "quantity",
        "productId",
        "count",
    ]);
    const numericRows = (rows) => rows.map((row) => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
            key,
            numericKeys.has(key) ? Number(value || 0) : value,
        ]),
    ));

    return {
        summary: {
            ...numericRows(summaryRows)[0],
            estimatedProfit: Number(profitRows[0].estimatedProfit || 0),
            totalCustomers: Number(customerRows[0].totalCustomers || 0),
            newCustomers: Number(customerRows[0].newCustomers || 0),
            ...numericRows(inventoryRows)[0],
        },
        trend: numericRows(trendRows),
        brands: numericRows(brandRows),
        topProducts: numericRows(productRows),
        orderStatuses: numericRows(statusRows),
    };
};

module.exports = { getStoreReport };
