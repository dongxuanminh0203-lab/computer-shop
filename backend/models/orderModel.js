const db = require("../config/database");
const { ensureColorTables } = require("./productColorModel");

const ensureGhnShipmentTable = async () => {
    await db.query(`
        CREATE TABLE IF NOT EXISTS ghn_shipment (
            MaVanDon BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            MaDH BIGINT UNSIGNED NOT NULL,
            OrderCode VARCHAR(100) NOT NULL,
            TrangThaiGHN VARCHAR(50) NULL,
            DuLieuJSON JSON NULL,
            NgayTao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            NgayCapNhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (MaVanDon),
            UNIQUE KEY uniq_ghn_order_code (OrderCode),
            KEY idx_ghn_order (MaDH)
        )
    `);
};

const saveGhnShipment = async (orderId, orderCode, status, data) => {
    await ensureGhnShipmentTable();
    await db.query(`
        INSERT INTO ghn_shipment (MaDH, OrderCode, TrangThaiGHN, DuLieuJSON)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            TrangThaiGHN = VALUES(TrangThaiGHN),
            DuLieuJSON = VALUES(DuLieuJSON)
    `, [orderId, orderCode, status || null, JSON.stringify(data || {})]);
};

const getGhnShipmentByOrder = async (orderId) => {
    await ensureGhnShipmentTable();
    const [rows] = await db.query(`
        SELECT OrderCode, TrangThaiGHN, DuLieuJSON
        FROM ghn_shipment
        WHERE MaDH = ?
        ORDER BY MaVanDon DESC
        LIMIT 1
    `, [orderId]);
    if (!rows[0]) return null;
    return {
        OrderCode: rows[0].OrderCode,
        TrangThaiGHN: rows[0].TrangThaiGHN,
        DuLieuJSON: rows[0].DuLieuJSON,
    };
};

const getGhnShipmentByCode = async (orderCode) => {
    await ensureGhnShipmentTable();
    const [rows] = await db.query(
        "SELECT MaDH, TrangThaiGHN FROM ghn_shipment WHERE OrderCode = ? LIMIT 1",
        [orderCode],
    );
    return rows[0] ? { orderId: Number(rows[0].MaDH), status: rows[0].TrangThaiGHN } : null;
};

const updateGhnWebhookStatus = async ({ orderCode, ghnStatus, payload }) => {
    const shipment = await getGhnShipmentByCode(orderCode);
    if (!shipment) return { matched: false };

    const normalizedStatus = String(ghnStatus || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
    const statusMap = {
        ready_to_pick: "DaDuyet",
        picking: "DangGiao",
        stored: "DangGiao",
        transporting: "DangGiao",
        sorting: "DangGiao",
        delivering: "DangGiao",
        delivered: "HoanThanh",
        delivery_fail: "DangGiao",
        waiting_to_return: "DangGiao",
        return: "DaHuy",
        returned: "DaHuy",
        cancel: "DaHuy",
        cancelled: "DaHuy",
        canceled: "DaHuy",
        exception: "DangGiao",
    };
    const localStatus = statusMap[normalizedStatus];
    await saveGhnShipment(shipment.orderId, orderCode, normalizedStatus, payload);
    if (!localStatus) {
        return { matched: true, orderId: shipment.orderId, status: null };
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [orders] = await connection.query(
            "SELECT TrangThai FROM donhang WHERE MaDH = ? FOR UPDATE",
            [shipment.orderId],
        );
        if (!orders[0]) {
            await connection.commit();
            return { matched: false };
        }

        const isCancellation = ["cancel", "cancelled", "canceled", "return", "returned"].includes(normalizedStatus);
        if (isCancellation && orders[0].TrangThai !== "DaHuy") {
            const [items] = await connection.query(
                "SELECT MaSP, SoLuong FROM chitietdonhang WHERE MaDH = ?",
                [shipment.orderId],
            );
            for (const item of items) {
                await connection.query(
                    "UPDATE sanpham SET SoLuongTon = SoLuongTon + ? WHERE MaSP = ?",
                    [item.SoLuong, item.MaSP],
                );
            }
            await connection.query(
                "UPDATE thanhtoan SET TrangThai = CASE WHEN TrangThai = 'DaThanhToan' THEN 'HoanTien' ELSE TrangThai END WHERE MaDH = ?",
                [shipment.orderId],
            );
        }

        if (orders[0].TrangThai !== localStatus) {
            await connection.query(
                "UPDATE donhang SET TrangThai = ? WHERE MaDH = ?",
                [localStatus, shipment.orderId],
            );
            await connection.query(`
                INSERT INTO lichsudonhang (MaDH, MaNV, TrangThai, GhiChu)
                VALUES (?, NULL, ?, ?)
            `, [shipment.orderId, localStatus, `GHN cập nhật trạng thái: ${normalizedStatus}`]);
        }
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
    return { matched: true, orderId: shipment.orderId, status: localStatus || null };
};

const mapOrder = (order) => ({
    ...order,
    MaDH: Number(order.MaDH),
    MaKH: Number(order.MaKH),
    PhiVanChuyen: Number(order.PhiVanChuyen),
    GiamGia: Number(order.GiamGia || 0),
    TamTinh: Number(order.TongTien) - Number(order.PhiVanChuyen || 0) + Number(order.GiamGia || 0),
    TongTien: Number(order.TongTien),
});

const getCustomerId = async (connection, account) => {
    const [rows] = await connection.query(`
        SELECT MaKH
        FROM khachhang
        WHERE LOWER(Email) = LOWER(?) AND TrangThai = 'HoatDong'
        LIMIT 1
    `, [account.Email]);

    if (!rows[0]) {
        const error = new Error("Không tìm thấy hồ sơ khách hàng.");
        error.code = "ORDER_CUSTOMER_NOT_FOUND";
        throw error;
    }
    return Number(rows[0].MaKH);
};

const getItemsByCart = async (connection, customerId, productIds = null) => {
    const [cartRows] = await connection.query(
        "SELECT MaGH FROM giohang WHERE MaKH = ? LIMIT 1",
        [customerId],
    );
    if (!cartRows[0]) return [];

    const selectedFilter = Array.isArray(productIds) && productIds.length
        ? ` AND cgh.MaSP IN (${productIds.map(() => "?").join(",")})`
        : "";
    const [items] = await connection.query(`
        SELECT cgh.MaSP, cgh.SoLuong, sp.TenSP,
            COALESCE(pms.GiaBan, sp.GiaBan) AS GiaBan,
            sp.SoLuongTon, sp.TrangThai,
            selected.MaMau,
            pms.MaMau AS MaMauHienTai,
            COALESCE(pms.TenMau, selected.TenMau) AS TenMau,
            CASE WHEN pms.MaMau IS NOT NULL THEN pms.Anh ELSE selected.Anh END AS AnhMau,
            (SELECT COUNT(*) FROM SanPhamMauSac colors WHERE colors.MaSP = sp.MaSP) AS SoMau
        FROM chitietgiohang cgh
        INNER JOIN sanpham sp ON sp.MaSP = cgh.MaSP
        LEFT JOIN ChiTietGioHangMauSac selected
            ON selected.MaGH = cgh.MaGH AND selected.MaSP = cgh.MaSP
        LEFT JOIN SanPhamMauSac pms
            ON pms.MaMau = selected.MaMau AND pms.MaSP = cgh.MaSP
        WHERE cgh.MaGH = ?${selectedFilter}
        FOR UPDATE
    `, [cartRows[0].MaGH, ...(Array.isArray(productIds) ? productIds : [])]);
    for (const item of items) {
        if (Number(item.SoMau) > 0 && item.MaMau == null) {
            throw Object.assign(new Error(`Vui lòng chọn màu sắc cho sản phẩm "${item.TenSP}" trong giỏ hàng.`), {
                code: "ORDER_COLOR_REQUIRED",
            });
        }
        if (item.MaMau != null && item.MaMauHienTai == null) {
            throw Object.assign(new Error(`Màu sắc của sản phẩm "${item.TenSP}" không còn khả dụng.`), {
                code: "ORDER_COLOR_INVALID",
            });
        }
    }
    return items;
};

const getItemsBySnapshot = async (connection, snapshots) => {
    const items = [];
    for (const snapshot of snapshots) {
        const [products] = await connection.query(`
            SELECT MaSP, TenSP, SoLuongTon, TrangThai
            FROM sanpham
            WHERE MaSP = ?
            FOR UPDATE
        `, [snapshot.MaSP]);
        if (!products[0]) {
            throw Object.assign(new Error("Một sản phẩm trong yêu cầu thanh toán không còn tồn tại."), {
                code: "ORDER_PRODUCT_NOT_FOUND",
            });
        }
        items.push({
            ...snapshot,
            ...products[0],
            MaSP: Number(products[0].MaSP),
            SoLuong: Number(snapshot.SoLuong),
            GiaBan: Number(snapshot.GiaBan),
            MaMau: snapshot.MaMau == null ? null : Number(snapshot.MaMau),
        });
    }
    return items;
};

const ensurePayosPendingTable = async () => {
    await db.query(`
        CREATE TABLE IF NOT EXISTS payos_pending (
            MaThanhToan BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            MaKH BIGINT UNSIGNED NOT NULL,
            EmailKhachHang VARCHAR(255) NOT NULL,
            PayosOrderCode BIGINT UNSIGNED NULL,
            PaymentLinkId VARCHAR(255) NULL,
            CheckoutData JSON NOT NULL,
            TongTien DECIMAL(12,2) NOT NULL,
            TrangThai VARCHAR(30) NOT NULL DEFAULT 'ChoThanhToan',
            MaDH BIGINT UNSIGNED NULL,
            NgayTao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            NgayCapNhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (MaThanhToan),
            UNIQUE KEY uniq_payos_order_code (PayosOrderCode)
        )
    `);
};

const createPayosPending = async (account, checkout) => {
    await ensurePayosPendingTable();
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = await getCustomerId(connection, account);
        const items = await getItemsByCart(connection, customerId, checkout.productIds);
        if (!items.length) throw Object.assign(new Error("Giỏ hàng của bạn đang trống."), { code: "ORDER_CART_EMPTY" });

        let subtotal = 0;
        for (const item of items) {
            if (!["ConHang", "SapHet"].includes(item.TrangThai) ||
                Number(item.SoLuongTon) < Number(item.SoLuong)) {
                throw Object.assign(new Error(`Sản phẩm "${item.TenSP}" không đủ số lượng tồn kho.`), { code: "ORDER_STOCK_LIMIT" });
            }
            subtotal += Number(item.GiaBan) * Number(item.SoLuong);
        }
        const shipping = checkout.shippingMethod === "HoaToc" ? 60000 : 30000;
        const total = subtotal + shipping;
        const checkoutSnapshot = {
            ...checkout,
            itemsSnapshot: items.map((item) => ({
                MaSP: Number(item.MaSP),
                SoLuong: Number(item.SoLuong),
                GiaBan: Number(item.GiaBan),
                MaMau: item.MaMau == null ? null : Number(item.MaMau),
                TenMau: item.TenMau || null,
                AnhMau: item.AnhMau || null,
            })),
        };
        const [result] = await connection.query(`
            INSERT INTO payos_pending (MaKH, EmailKhachHang, CheckoutData, TongTien)
            VALUES (?, ?, ?, ?)
        `, [customerId, account.Email, JSON.stringify(checkoutSnapshot), total]);
        const paymentId = Number(result.insertId);
        const orderCode = 1000000000 + paymentId;
        await connection.query(`
            UPDATE payos_pending
            SET PayosOrderCode = ?
            WHERE MaThanhToan = ?
        `, [orderCode, paymentId]);
        await connection.commit();
        return { paymentId, orderCode, amount: total };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const savePayosPendingLink = async (paymentId, paymentLinkId) => {
    await ensurePayosPendingTable();
    await db.query(
        "UPDATE payos_pending SET PaymentLinkId = ? WHERE MaThanhToan = ?",
        [paymentLinkId, paymentId],
    );
};

const cancelPayosPending = async (account, paymentId) => {
    await ensurePayosPendingTable();
    const [result] = await db.query(`
        UPDATE payos_pending
        SET TrangThai = 'DaHuy'
        WHERE MaThanhToan = ? AND EmailKhachHang = ? AND TrangThai = 'ChoThanhToan'
    `, [paymentId, account.Email]);
    return result.affectedRows > 0;
};

const getPayosPendingStatus = async (account, paymentId) => {
    await ensurePayosPendingTable();
    const [rows] = await db.query(`
        SELECT MaThanhToan, PayosOrderCode, TongTien, TrangThai, MaDH
        FROM payos_pending
        WHERE MaThanhToan = ? AND EmailKhachHang = ?
        LIMIT 1
    `, [paymentId, account.Email]);
    if (!rows[0]) return null;
    return {
        paymentId: Number(rows[0].MaThanhToan),
        orderCode: rows[0].PayosOrderCode ? Number(rows[0].PayosOrderCode) : null,
        amount: Number(rows[0].TongTien),
        status: rows[0].TrangThai,
        orderId: rows[0].MaDH ? Number(rows[0].MaDH) : null,
    };
};

const createOrder = async (account, checkout) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = await getCustomerId(connection, account);
        const items = Array.isArray(checkout.itemsSnapshot)
            ? await getItemsBySnapshot(connection, checkout.itemsSnapshot)
            : await getItemsByCart(connection, customerId, checkout.productIds);
        if (!items.length) {
            const error = new Error("Giỏ hàng của bạn đang trống.");
            error.code = "ORDER_CART_EMPTY";
            throw error;
        }

        let subtotal = 0;
        for (const item of items) {
            if (!["ConHang", "SapHet"].includes(item.TrangThai) ||
                Number(item.SoLuongTon) < Number(item.SoLuong)) {
                const error = new Error(`Sản phẩm "${item.TenSP}" không đủ số lượng tồn kho.`);
                error.code = "ORDER_STOCK_LIMIT";
                throw error;
            }
            subtotal += Number(item.GiaBan) * Number(item.SoLuong);
        }

        const shipping = checkout.shippingMethod === "HoaToc" ? 60000 : 30000;
        const payment = checkout.paymentMethod === "ChuyenKhoan" ? "ChuyenKhoan" : "COD";
        const total = subtotal + shipping;
        const [result] = await connection.query(`
            INSERT INTO donhang (
                MaKH, NguoiNhan, SDTNhan, DiaChiGiao,
                PhuongThucVC, PhiVanChuyen, GiamGia, TongTien,
                TrangThai, GhiChu
            ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, 'DaDuyet', ?)
        `, [
            customerId,
            checkout.fullName,
            checkout.phone,
            checkout.address,
            checkout.shippingMethod === "HoaToc" ? "HoaToc" : "TieuChuan",
            shipping,
            total,
            checkout.note || null,
        ]);

        const orderId = result.insertId;
        await connection.query(
            "INSERT INTO thanhtoan (MaDH, PhuongThuc, SoTien, TrangThai) VALUES (?, ?, ?, 'ChuaThanhToan')",
            [orderId, payment, total],
        );

        for (const item of items) {
            await connection.query(`
                INSERT INTO chitietdonhang (MaDH, MaSP, SoLuong, DonGia)
                VALUES (?, ?, ?, ?)
            `, [orderId, item.MaSP, item.SoLuong, item.GiaBan]);
            if (item.MaMau != null) {
                await connection.query(`
                    INSERT INTO ChiTietDonHangMauSac (MaDH, MaSP, MaMau, TenMau, Anh)
                    VALUES (?, ?, ?, ?, ?)
                `, [orderId, item.MaSP, item.MaMau, item.TenMau, item.AnhMau]);
            }
            await connection.query(
                "UPDATE sanpham SET SoLuongTon = SoLuongTon - ? WHERE MaSP = ?",
                [item.SoLuong, item.MaSP],
            );
        }

        const productIds = Array.isArray(checkout.productIds)
            ? checkout.productIds
                .map((id) => Number(id))
                .filter((id) => Number.isSafeInteger(id) && id > 0)
            : [];
        if (productIds.length) {
            await connection.query(
                `DELETE selected FROM ChiTietGioHangMauSac selected
                 INNER JOIN giohang gh ON gh.MaGH = selected.MaGH
                 WHERE gh.MaKH = ? AND selected.MaSP IN (${productIds.map(() => "?").join(",")})`,
                [customerId, ...productIds],
            );
            await connection.query(
                `DELETE cgh FROM chitietgiohang cgh
                 INNER JOIN giohang gh ON gh.MaGH = cgh.MaGH
                 WHERE gh.MaKH = ? AND cgh.MaSP IN (${productIds.map(() => "?").join(",")})`,
                [customerId, ...productIds],
            );
        } else {
            await connection.query(
                "DELETE selected FROM ChiTietGioHangMauSac selected INNER JOIN giohang gh ON gh.MaGH = selected.MaGH WHERE gh.MaKH = ?",
                [customerId],
            );
            await connection.query(
                "DELETE cgh FROM chitietgiohang cgh INNER JOIN giohang gh ON gh.MaGH = cgh.MaGH WHERE gh.MaKH = ?",
                [customerId],
            );
        }
        await connection.commit();

        return getOrderById(orderId, customerId);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const getOrderById = async (orderId, customerId = null) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        let sql = `
            SELECT dh.*,
                kh.HoTen AS TenKhachHang, kh.SDT AS SDTKhachHang, kh.Email AS EmailKhachHang,
                tt.PhuongThuc AS PhuongThucThanhToan,
                tt.TrangThai AS TrangThaiThanhToan,
                tt.NgayThanhToan,
                tt.MaGiaoDich
            FROM donhang dh
            LEFT JOIN khachhang kh ON kh.MaKH = dh.MaKH
            LEFT JOIN thanhtoan tt ON tt.MaDH = dh.MaDH
            WHERE dh.MaDH = ?
        `;
        const params = [orderId];
        if (customerId) {
            sql += " AND dh.MaKH = ?";
            params.push(customerId);
        }
        sql += " ORDER BY tt.MaTT DESC LIMIT 1";

        const [orders] = await connection.query(sql, params);
        if (!orders[0]) return null;

        const [items] = await connection.query(`
            SELECT ctdh.MaSP, sp.TenSP AS TenSanPham,
                ctdh.DonGia, ctdh.SoLuong,
                variant.TenMau,
                (ctdh.DonGia * ctdh.SoLuong) AS ThanhTien,
                (
                    SELECT CASE
                        WHEN variant.Anh IS NOT NULL
                            THEN variant.Anh
                        WHEN ha.DuLieuAnh IS NOT NULL
                            THEN CONCAT('/api/products/', sp.MaSP, '/images/', ha.MaHA)
                        ELSE ha.DuongDan
                    END
                    FROM hinhanh ha
                    WHERE ha.MaSP = sp.MaSP
                    ORDER BY ha.LaAnhChinh DESC, ha.MaHA ASC
                    LIMIT 1
                ) AS AnhChinh
            FROM chitietdonhang ctdh
            INNER JOIN sanpham sp ON sp.MaSP = ctdh.MaSP
            LEFT JOIN ChiTietDonHangMauSac variant
                ON variant.MaDH = ctdh.MaDH AND variant.MaSP = ctdh.MaSP
            WHERE ctdh.MaDH = ?
            ORDER BY sp.TenSP
        `, [orderId]);

        const order = mapOrder({
            ...orders[0],
            HoTenNguoiNhan: orders[0].NguoiNhan,
            SDTNguoiNhan: orders[0].SDTNhan,
            DiaChiGiaoHang: orders[0].DiaChiGiao,
            PhuongThucVanChuyen: orders[0].PhuongThucVC,
            EmailNguoiNhan: orders[0].EmailKhachHang || null,
        });

        return {
            ...order,
            GhnShipment: await getGhnShipmentByOrder(orderId),
            Items: items.map((item) => ({
                ...item,
                MaSP: Number(item.MaSP),
                DonGia: Number(item.DonGia),
                SoLuong: Number(item.SoLuong),
                ThanhTien: Number(item.ThanhTien),
            })),
        };
    } finally {
        connection.release();
    }
};

const getCustomerOrders = async (account) => {
    await ensureGhnShipmentTable();
    const connection = await db.getConnection();
    try {
        const customerId = await getCustomerId(connection, account);
        const [orders] = await connection.query(`
            SELECT dh.*,
                tt.PhuongThuc AS PhuongThucThanhToan,
                tt.TrangThai AS TrangThaiThanhToan,
                gs.OrderCode,
                gs.TrangThaiGHN
            FROM donhang dh
            LEFT JOIN (
                SELECT tt1.*
                FROM thanhtoan tt1
                INNER JOIN (
                    SELECT MaDH, MAX(MaTT) AS MaTT
                    FROM thanhtoan
                    GROUP BY MaDH
                ) tt2 ON tt2.MaTT = tt1.MaTT
            ) tt ON tt.MaDH = dh.MaDH
            LEFT JOIN (
                SELECT shipment.MaDH, shipment.OrderCode, shipment.TrangThaiGHN
                FROM ghn_shipment shipment
                INNER JOIN (
                    SELECT MaDH, MAX(MaVanDon) AS MaVanDon
                    FROM ghn_shipment
                    GROUP BY MaDH
                ) latest ON latest.MaVanDon = shipment.MaVanDon
            ) gs ON gs.MaDH = dh.MaDH
            WHERE dh.MaKH = ?
            ORDER BY dh.NgayDat DESC
        `, [customerId]);

        return orders.map((order) => mapOrder({
            ...order,
            HoTenNguoiNhan: order.NguoiNhan,
            SDTNguoiNhan: order.SDTNhan,
            DiaChiGiaoHang: order.DiaChiGiao,
            PhuongThucVanChuyen: order.PhuongThucVC,
            NgayDat: order.NgayDat,
            GhnShipment: order.OrderCode
                ? { OrderCode: order.OrderCode, TrangThaiGHN: order.TrangThaiGHN }
                : null,
        }));
    } finally {
        connection.release();
    }
};

const getCustomerOrder = async (account, orderId) => {
    const connection = await db.getConnection();
    try {
        const customerId = await getCustomerId(connection, account);
        return getOrderById(orderId, customerId);
    } finally {
        connection.release();
    }
};

const getAllOrders = async ({ status, payment, search } = {}) => {
    const conditions = [];
    const params = [];
    if (status) {
        conditions.push("dh.TrangThai = ?");
        params.push(status);
    }
    if (payment) {
        conditions.push("tt.PhuongThuc = ?");
        params.push(payment);
    }
    if (search) {
        conditions.push("(CAST(dh.MaDH AS CHAR) LIKE ? OR dh.NguoiNhan LIKE ?)");
        params.push(`%${search}%`, `%${search}%`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [orders] = await db.query(`
        SELECT dh.*,
            kh.HoTen AS TenKhachHang, kh.SDT AS SDTKhachHang, kh.Email AS EmailKhachHang,
            tt.PhuongThuc AS PhuongThucThanhToan,
            tt.TrangThai AS TrangThaiThanhToan
        FROM donhang dh
        LEFT JOIN khachhang kh ON kh.MaKH = dh.MaKH
        LEFT JOIN (
            SELECT tt1.*
            FROM thanhtoan tt1
            INNER JOIN (
                SELECT MaDH, MAX(MaTT) AS MaTT
                FROM thanhtoan
                GROUP BY MaDH
            ) tt2 ON tt2.MaTT = tt1.MaTT
        ) tt ON tt.MaDH = dh.MaDH
        ${where}
        ORDER BY dh.NgayDat DESC
    `, params);

    return orders.map((order) => mapOrder({
        ...order,
        HoTenNguoiNhan: order.NguoiNhan,
        SDTNguoiNhan: order.SDTNhan,
        DiaChiGiaoHang: order.DiaChiGiao,
        PhuongThucVanChuyen: order.PhuongThucVC,
    }));
};

const updateOrderStatus = async (orderId, status, paymentStatus) => {
    const allowedStatuses = ["ChoXuLy", "DaDuyet", "DangGiao", "HoanThanh", "DaHuy"];
    const allowedPayments = ["ChuaThanhToan", "DaThanhToan", "HoanTien"];
    if (!allowedStatuses.includes(status) || !allowedPayments.includes(paymentStatus)) {
        throw new Error("Trạng thái đơn hàng không hợp lệ.");
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [result] = await connection.query(
            "UPDATE donhang SET TrangThai = ? WHERE MaDH = ?",
            [status, orderId],
        );
        await connection.query(`
            UPDATE thanhtoan
            SET TrangThai = ?, NgayThanhToan = CASE WHEN ? = 'DaThanhToan' THEN NOW() ELSE NgayThanhToan END
            WHERE MaDH = ?
        `, [paymentStatus, paymentStatus, orderId]);
        await connection.commit();
        return result.affectedRows > 0;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const savePayosOrderCode = async (orderCode, paymentLinkId, orderId) => {
    await db.query(`
        UPDATE thanhtoan
        SET MaGiaoDich = ?
        WHERE MaDH = ? AND PhuongThuc = 'ChuyenKhoan'
    `, [String(orderCode), orderId]);
};

const markPayosPaid = async ({ orderCode, amount, reference }) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [rows] = await connection.query(`
            SELECT MaThanhToan, MaKH, EmailKhachHang, CheckoutData, TongTien, TrangThai
            FROM payos_pending
            WHERE PayosOrderCode = ?
            FOR UPDATE
        `, [String(orderCode)]);

        if (!rows[0]) {
            await connection.commit();
            return { matched: false };
        }
        if (rows[0].TrangThai === "DaThanhToan") {
            await connection.commit();
            return { matched: true, orderId: Number(rows[0].MaDH), duplicate: true };
        }
        if (rows[0].TrangThai === "DaHuy") {
            await connection.commit();
            return { matched: false, reason: "cancelled" };
        }
        if (Number(rows[0].TongTien) !== Number(amount)) {
            await connection.rollback();
            return { matched: false, reason: "amount_mismatch" };
        }
        const checkout = typeof rows[0].CheckoutData === "string"
            ? JSON.parse(rows[0].CheckoutData)
            : rows[0].CheckoutData;

        const order = await createOrder({ Email: rows[0].EmailKhachHang }, {
            ...checkout,
            paymentMethod: "ChuyenKhoan",
        });

        const [payments] = await db.query(
            "SELECT MaTT FROM thanhtoan WHERE MaDH = ? ORDER BY MaTT DESC LIMIT 1",
            [order.MaDH],
        );
        if (payments[0]) {
            await db.query(`
                UPDATE thanhtoan
                SET TrangThai = 'DaThanhToan',
                    NgayThanhToan = NOW(),
                    MaGiaoDich = ?
                WHERE MaTT = ?
            `, [reference || String(orderCode), payments[0].MaTT]);
        }
        await connection.query(`
            UPDATE payos_pending
            SET TrangThai = 'DaThanhToan', MaDH = ?
            WHERE MaThanhToan = ?
        `, [order.MaDH, rows[0].MaThanhToan]);
        await connection.commit();

        return { matched: true, orderId: order.MaDH };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

const cancelCustomerOrder = async (account, orderId) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = await getCustomerId(connection, account);
        const [orders] = await connection.query(`
            SELECT MaDH, TrangThai
            FROM donhang
            WHERE MaDH = ? AND MaKH = ?
            FOR UPDATE
        `, [orderId, customerId]);
        if (!orders[0]) {
            const error = new Error("Không tìm thấy đơn hàng.");
            error.code = "ORDER_NOT_FOUND";
            throw error;
        }
        if (!["ChoXuLy", "DaDuyet", "DangGiao"].includes(orders[0].TrangThai)) {
            const error = new Error("Chỉ có thể hủy đơn hàng đang chờ xử lý, đã được duyệt hoặc đang giao.");
            error.code = "ORDER_CANCEL_NOT_ALLOWED";
            throw error;
        }

        const [items] = await connection.query(`
            SELECT MaSP, SoLuong
            FROM chitietdonhang
            WHERE MaDH = ?
            FOR UPDATE
        `, [orderId]);
        for (const item of items) {
            await connection.query(
                "UPDATE sanpham SET SoLuongTon = SoLuongTon + ? WHERE MaSP = ?",
                [item.SoLuong, item.MaSP],
            );
        }

        const [carts] = await connection.query(
            "SELECT MaGH FROM giohang WHERE MaKH = ? LIMIT 1",
            [customerId],
        );
        if (carts[0]) {
            for (const item of items) {
                await connection.query(`
                    INSERT INTO chitietgiohang (MaGH, MaSP, SoLuong)
                    VALUES (?, ?, ?)
                    ON DUPLICATE KEY UPDATE SoLuong = SoLuong + VALUES(SoLuong)
                `, [carts[0].MaGH, item.MaSP, item.SoLuong]);
            }
            await connection.query(`
                INSERT INTO ChiTietGioHangMauSac
                    (MaGH, MaSP, MaMau, TenMau, GiaBan, Anh)
                SELECT ?, variant.MaSP, variant.MaMau, variant.TenMau, ctdh.DonGia, variant.Anh
                FROM ChiTietDonHangMauSac variant
                INNER JOIN chitietdonhang ctdh
                    ON ctdh.MaDH = variant.MaDH AND ctdh.MaSP = variant.MaSP
                WHERE variant.MaDH = ?
                ON DUPLICATE KEY UPDATE
                    MaMau = VALUES(MaMau),
                    TenMau = VALUES(TenMau),
                    GiaBan = VALUES(GiaBan),
                    Anh = VALUES(Anh)
            `, [carts[0].MaGH, orderId]);
        }

        await connection.query(
            "UPDATE donhang SET TrangThai = 'DaHuy' WHERE MaDH = ?",
            [orderId],
        );
        await connection.query(`
            UPDATE thanhtoan
            SET TrangThai = CASE
                WHEN TrangThai = 'DaThanhToan' THEN 'HoanTien'
                ELSE TrangThai
            END
            WHERE MaDH = ?
        `, [orderId]);

        await connection.query(`
            INSERT INTO lichsudonhang (MaDH, MaNV, TrangThai, GhiChu)
            VALUES (?, NULL, 'DaHuy', 'Khách hàng hủy đơn')
        `, [orderId]);

        await connection.commit();
        return getOrderById(orderId, customerId);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const deleteOrder = async (orderId, account = null) => {
    await ensureColorTables();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const customerId = account ? await getCustomerId(connection, account) : null;
        const [orders] = await connection.query(`
            SELECT MaDH, TrangThai
            FROM donhang
            WHERE MaDH = ?${customerId ? " AND MaKH = ?" : ""}
            FOR UPDATE
        `, customerId ? [orderId, customerId] : [orderId]);

        if (!orders[0]) {
            throw Object.assign(new Error("Không tìm thấy đơn hàng."), { code: "ORDER_NOT_FOUND" });
        }
        if (orders[0].TrangThai !== "DaHuy") {
            throw Object.assign(new Error("Chỉ có thể xóa đơn hàng đã hủy."), { code: "ORDER_DELETE_NOT_ALLOWED" });
        }

        await connection.query("DELETE FROM lichsudonhang WHERE MaDH = ?", [orderId]);
        await connection.query("DELETE FROM thanhtoan WHERE MaDH = ?", [orderId]);
        await connection.query("DELETE FROM ChiTietDonHangMauSac WHERE MaDH = ?", [orderId]);
        await connection.query("DELETE FROM chitietdonhang WHERE MaDH = ?", [orderId]);
        await connection.query("DELETE FROM donhang WHERE MaDH = ?", [orderId]);
        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = {
    createOrder,
    getCustomerOrders,
    getCustomerOrder,
    getAllOrders,
    getOrderById,
    updateOrderStatus,
    savePayosOrderCode,
    markPayosPaid,
    createPayosPending,
    savePayosPendingLink,
    cancelPayosPending,
    getPayosPendingStatus,
    cancelCustomerOrder,
    deleteOrder,
    saveGhnShipment,
    getGhnShipmentByOrder,
    getGhnShipmentByCode,
    updateGhnWebhookStatus,
};
